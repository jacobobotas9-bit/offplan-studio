// Visor 360 con fundido de un 360 a otro: un solo lienzo WebGL, dos texturas y la mezcla en el shader
// (skill web-fluida § 6). Solo repinta cuando algo cambia.
const VS = `attribute vec2 p; varying vec2 v; void main(){ v = p; gl_Position = vec4(p, 0.0, 1.0); }`;
const FS = `precision highp float;
varying vec2 v;
uniform sampler2D uno, otro;
uniform float giroUno, giroOtro, mezcla, yaw, pitch, tanX, tanY;
const float PI = 3.14159265;
void main(){
  vec3 d = normalize(vec3(v.x * tanX, v.y * tanY, 1.0));
  float cp = cos(pitch), sp = sin(pitch);
  d = vec3(d.x, d.y * cp + d.z * sp, -d.y * sp + d.z * cp);
  float cy = cos(yaw), sy = sin(yaw);
  d = vec3(d.x * cy + d.z * sy, d.y, -d.x * sy + d.z * cy);
  float lon = atan(d.x, d.z), lat = asin(clamp(d.y, -1.0, 1.0));
  float u = 0.5 + lon / (2.0 * PI), w = 0.5 - lat / PI;
  gl_FragColor = mix(texture2D(uno, vec2(fract(u + giroUno), w)), texture2D(otro, vec2(fract(u + giroOtro), w)), mezcla);
}`;

// Con fetch y blob, no con <img src>: si la web va dentro de un marco aislado (el enlace de prueba de Claude), WebGL rechaza
// la imagen por ser «de otro origen» y el 360 se quedaba en una foto quieta que no gira (Jacobo, 2026-12-10)
const traidas = new Map();
export function traer(url) {
  if (!traidas.has(url)) {
    const p = (async () => {
      const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`);
      const u = URL.createObjectURL(await r.blob()), i = new Image(); i.src = u;
      try {
        await new Promise((ok, mal) => { i.onload = ok; i.onerror = () => mal(new Error(url)); });
        await Promise.race([i.decode(), new Promise((ok) => setTimeout(ok, 500))]);   // decode() no acaba si el navegador no pinta
      } finally { URL.revokeObjectURL(u); }
      return i;
    })();
    p.catch(() => traidas.delete(url)); traidas.set(url, p);
    if (traidas.size > 4) traidas.delete(traidas.keys().next().value);   // cada 360 ocupa 32 MB ya abierto
  }
  return traidas.get(url);
}

export class Panorama {
  constructor(lienzo) {
    this.c = lienzo;
    this.yaw = 0; this.pitch = 0; this.fov = 75; this.mezcla = 0;
    const gl = (this.gl = lienzo.getContext("webgl", { antialias: false, alpha: false }));
    if (!gl) throw new Error("sin WebGL");
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    const pr = (this.pr = gl.createProgram());
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    this.u = {}; for (const n of ["uno", "otro", "giroUno", "giroOtro", "mezcla", "yaw", "pitch", "tanX", "tanY"]) this.u[n] = gl.getUniformLocation(pr, n);
    gl.uniform1i(this.u.uno, 0); gl.uniform1i(this.u.otro, 1);
    this.giros = [0, 0]; this.activa = 1; this.pedido = 0;
    this.maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE); // se lee una sola vez
    this.tex = [gl.createTexture(), gl.createTexture()];
    lienzo.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.perdido = true; this.alPerder?.(); });
    this._gestos();
    this._ro = new ResizeObserver(() => this.pinta());
    this._ro.observe(lienzo);
  }

  // Pone otro 360 mirando hacia «giro» (grados) y funde desde el que haya. Si se pide otro antes de acabar, manda el último.
  async poner(url, giro = 0, ms = 450) {
    const id = ++this.pedido; let img = await traer(url);
    if (id !== this.pedido) return false;
    if (img.width > this.maxTex) { const c = document.createElement("canvas"); c.width = this.maxTex; c.height = this.maxTex / 2; c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); img = c; }
    const gl = this.gl, k = 1 - this.activa;
    gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, this.tex[k]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    for (const [p, v] of [["MIN_FILTER", "LINEAR"], ["MAG_FILTER", "LINEAR"], ["WRAP_S", "CLAMP_TO_EDGE"], ["WRAP_T", "CLAMP_TO_EDGE"]]) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${p}`], gl[v]);
    this.giros[k] = giro / 360 - this.yaw / (2 * Math.PI); this.activa = k;
    if (!ms) { this.mezcla = k; this._dibuja(); return true; }
    const desde = 1 - k, t0 = performance.now();
    await new Promise((ok) => {
      const paso = (t) => {
        if (id !== this.pedido) { this.mezcla = k; return ok(); }
        const s = Math.min(1, Math.max(0, (t - t0) / ms)), e = s * s * (3 - 2 * s);
        this.mezcla = desde + (k - desde) * e; this._dibuja();
        s < 1 ? requestAnimationFrame(paso) : ok();
      };
      requestAnimationFrame(paso);
    });
    return true;
  }

  // Entrar en la habitación: el campo de visión se cierra de «desde» a «hasta», como si se avanzara
  entrar(desde = 112, hasta = 78, ms = 900) {
    const t0 = performance.now(), id = (this.entrada = (this.entrada || 0) + 1);
    const paso = (t) => {
      if (id !== this.entrada) return;
      const s = Math.min(1, Math.max(0, (t - t0) / ms)); this.fov = hasta + (desde - hasta) * (1 - s) ** 3; this._dibuja();
      if (s < 1) requestAnimationFrame(paso);
    };
    this.fov = desde; requestAnimationFrame(paso);
  }

  pinta() { if (!this._pend) { this._pend = true; requestAnimationFrame(() => { this._pend = false; this._dibuja(); }); } }

  _dibuja() {
    if (this.perdido) return;
    const gl = this.gl, c = this.c, dpr = Math.min(devicePixelRatio || 1, this.dprMax || 2);
    const w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
    if (!w || !h) return;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    gl.viewport(0, 0, w, h);
    const ty = Math.tan((this.fov * Math.PI) / 360), tx = ty * (w / h);
    gl.uniform1f(this.u.tanX, tx); gl.uniform1f(this.u.tanY, ty);
    gl.uniform1f(this.u.yaw, this.yaw); gl.uniform1f(this.u.pitch, this.pitch);
    gl.uniform1f(this.u.mezcla, this.mezcla); gl.uniform1f(this.u.giroUno, this.giros[0]); gl.uniform1f(this.u.giroOtro, this.giros[1]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  _gestos() {
    const c = this.c; let x0, y0, activo = false;
    c.addEventListener("pointerdown", (e) => { activo = true; x0 = e.clientX; y0 = e.clientY; c.setPointerCapture(e.pointerId); this.alTocar?.(); });
    c.addEventListener("pointermove", (e) => {
      if (!activo) return;
      const k = (this.fov * Math.PI) / 180 / c.clientHeight;
      this.yaw -= (e.clientX - x0) * k; this.pitch = Math.max(-1.4, Math.min(1.4, this.pitch + (e.clientY - y0) * k));
      x0 = e.clientX; y0 = e.clientY; this.pinta();
    });
    const fin = () => { activo = false; };
    c.addEventListener("pointerup", fin); c.addEventListener("pointercancel", fin);
    c.addEventListener("wheel", (e) => { e.preventDefault(); this.entrada++; this.fov = Math.max(40, Math.min(95, this.fov + e.deltaY * 0.04)); this.pinta(); }, { passive: false });
  }
}

// Lays one picture over another along a map: outwards from the house, or board by board along its walls.
import { still } from "../config.js";
import { gsap } from "./motion.js";

const VERTEX = `#version 300 es
in vec2 p; out vec2 v; void main(){ v=p*.5+.5; v.y=1.-v.y; gl_Position=vec4(p,0,1); }`;
const FRAGMENT = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uA,uB,uM; uniform vec4 uF; uniform float uK,uFold,uDrop;
void main(){
  vec2 uv=uF.xy+v*uF.zw; uv.y=max(uv.y-uDrop,.002); vec3 a=texture(uA,uv).rgb; if(uK<=0.){ o=vec4(a,1.); return; }
  vec3 b=texture(uB,uv).rgb; vec3 m=texture(uM,uv).rgb; float at=m.r*.88+m.g*.12; float k=uK*1.04-at;
  float on=smoothstep(0.,.006,k)*step(.5,m.b); float edge=smoothstep(uFold,0.,abs(k-uFold*.55))*step(.5,m.b)*step(uK,.999);
  vec3 c=mix(a,b,uK>=1.?mix(0.,1.,step(.5,m.b)):on); if(uK>=1.) c=b; c=mix(c,vec3(1.,.995,.97),edge*.62); o=vec4(c,1.);
}`;

/** How a picture fills a box. @param {number} iw @param {number} ih @param {number} w @param {number} h @param {number} fx @param {number} fy @returns {[number,number,number,number]} */
export function cover(iw, ih, w, h, fx = 0.5, fy = 0.5) {
  const s = Math.max(w / iw, h / ih);
  const sw = w / (iw * s);
  const sh = h / (ih * s);
  return [(1 - sw) * fx, (1 - sh) * fy, sw, sh];
}

export class Blend {
  /** @param {HTMLCanvasElement} canvas @param {{x:number,y:number}} [focus] @param {number} [fold] width of the lit edge */
  constructor(canvas, focus = { x: 0.5, y: 0.5 }, fold = 0.02, drop = 0) {
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
    if (!gl) throw new Error("no webgl2");
    this.gl = gl;
    this.canvas = canvas;
    this.focus = focus;
    this.k = 0;
    this.dims = { w: 16, h: 9 };
    /** @type {Record<string,WebGLTexture>} */
    this.tex = {};
    const p = gl.createProgram();
    for (const [t, s] of /** @type {[number,string][]} */ ([
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, FRAGMENT],
    ])) {
      const sh = /** @type {WebGLShader} */ (gl.createShader(t));
      gl.shaderSource(sh, s);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS))
        throw new Error(gl.getShaderInfoLog(sh) ?? "shader");
      gl.attachShader(p, sh);
    }
    gl.linkProgram(p);
    gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(p, "p");
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    ["uA", "uB", "uM"].forEach((n, i) => gl.uniform1i(gl.getUniformLocation(p, n), i));
    this.uK = gl.getUniformLocation(p, "uK");
    this.uF = gl.getUniformLocation(p, "uF");
    gl.uniform1f(gl.getUniformLocation(p, "uFold"), fold);
    gl.uniform1f(gl.getUniformLocation(p, "uDrop"), drop);
    new ResizeObserver(() => this.resize()).observe(canvas);
    this.resize();
  }
  resize() {
    const d = Math.min(devicePixelRatio || 1, innerWidth < 800 ? 2 : 1.5);
    this.canvas.width = Math.max(1, Math.round(this.canvas.clientWidth * d));
    this.canvas.height = Math.max(1, Math.round(this.canvas.clientHeight * d));
    this.draw();
  }
  /** @param {"a"|"b"|"m"} slot @param {HTMLImageElement|HTMLVideoElement|HTMLCanvasElement} pic */
  put(slot, pic) {
    const gl = this.gl;
    const [w, h] =
      pic instanceof HTMLVideoElement
        ? [pic.videoWidth, pic.videoHeight]
        : pic instanceof HTMLImageElement
          ? [pic.naturalWidth, pic.naturalHeight]
          : [pic.width, pic.height];
    this.tex[slot] ??= /** @type {WebGLTexture} */ (gl.createTexture());
    gl.activeTexture(gl.TEXTURE0 + ["a", "b", "m"].indexOf(slot));
    gl.bindTexture(gl.TEXTURE_2D, this.tex[slot]);
    const f = slot === "m" ? gl.NEAREST : gl.LINEAR;
    for (const [n, v] of [
      [gl.TEXTURE_MIN_FILTER, f],
      [gl.TEXTURE_MAG_FILTER, f],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, n, v);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic);
    if (slot === "a") this.dims = { w, h };
    this.draw();
  }
  draw() {
    const gl = this.gl;
    if (!this.tex.a) return;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.uniform4fv(
      this.uF,
      cover(
        this.dims.w,
        this.dims.h,
        this.canvas.width,
        this.canvas.height,
        this.focus.x,
        this.focus.y,
      ),
    );
    gl.uniform1f(this.uK, this.k);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  /** Lays picture b over picture a, then keeps it. @param {HTMLImageElement|HTMLCanvasElement} pic @param {number} seconds @param {string} [ease] */
  async lay(pic, seconds, ease = "power1.inOut") {
    this.turn = (this.turn ?? 0) + 1;
    const me = this.turn;
    this.put("b", pic);
    this.k = 0;
    await gsap.to(this, {
      k: 0.9995,
      duration: still ? 0 : seconds,
      ease,
      onUpdate: () => this.draw(),
    });
    if (me !== this.turn) return;
    this.put("a", pic);
    this.k = 0;
    this.draw();
  }
}

// A film made of pictures, moved by scroll or by hand. Coarse frames load first, then the gaps fill in.
import { clamp, near } from "./dom.js";
import { cover } from "./blend.js";

export class Frames {
  /** @param {HTMLCanvasElement} canvas @param {(i:number)=>string} url @param {number} count @param {{focus?:{x:number,y:number}, margin?:string, onfirst?:()=>void}} [opt] */
  constructor(canvas, url, count, opt = {}) {
    this.canvas = canvas;
    this.g = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d", { alpha: false }));
    this.url = url;
    this.count = count;
    this.focus = opt.focus ?? { x: 0.5, y: 0.5 };
    this.onfirst = opt.onfirst;
    /** @type {(ImageBitmap|undefined)[]} */
    this.list = new Array(count);
    this.want = 0;
    this.shown = -1;
    /** @type {{w:number,h:number}} */
    this.dims = { w: 16, h: 9 };
    new ResizeObserver(() => this.resize()).observe(canvas);
    this.resize();
    near(canvas, () => this.load(), opt.margin ?? "1400px");
  }
  resize() {
    const d = Math.min(devicePixelRatio || 1, 1.5);
    this.canvas.width = Math.max(1, Math.round(this.canvas.clientWidth * d));
    this.canvas.height = Math.max(1, Math.round(this.canvas.clientHeight * d));
    this.shown = -1;
    this.draw();
  }
  /** @param {number} p from 0 to 1 */
  at(p) {
    this.want = Math.round(clamp(p) * (this.count - 1));
    this.draw();
  }
  /** The part of the picture on show: left, top, width and height, as fractions. */
  fit() {
    return cover(
      this.dims.w,
      this.dims.h,
      this.canvas.width,
      this.canvas.height,
      this.focus.x,
      this.focus.y,
    );
  }
  draw() {
    let best = -1;
    for (let d = 0; d < this.count && best < 0; d++)
      best = this.list[this.want - d]
        ? this.want - d
        : this.list[this.want + d]
          ? this.want + d
          : -1;
    if (best < 0 || best === this.shown) return;
    const f = /** @type {ImageBitmap} */ (this.list[best]);
    this.dims = { w: f.width, h: f.height };
    const c = this.fit();
    this.g.drawImage(
      f,
      c[0] * f.width,
      c[1] * f.height,
      c[2] * f.width,
      c[3] * f.height,
      0,
      0,
      this.canvas.width,
      this.canvas.height,
    );
    if (this.shown < 0) this.onfirst?.();
    this.shown = best;
  }
  async load() {
    /** @type {number[]} */
    const order = [this.want];
    for (const step of [16, 8, 4, 2, 1])
      for (let i = 0; i < this.count; i += step) if (!order.includes(i)) order.push(i);
    const work = async () => {
      for (let i = order.shift(); i !== undefined; i = order.shift())
        try {
          const r = await fetch(this.url(i));
          if (!r.ok) continue;
          this.list[i] = await createImageBitmap(await r.blob());
          if (Math.abs(i - this.want) <= Math.abs(this.shown - this.want)) {
            if (this.shown !== this.want) this.draw();
          }
        } catch {
          // A neighbour stands in for a missing frame.
        }
    };
    await Promise.all(Array.from({ length: 6 }, work));
  }
}

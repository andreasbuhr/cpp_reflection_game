// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// @ts-nocheck  (plain drawing code; the game checks its own files only)
// A tiny hand-drawn SVG renderer. Every stroke is drawn twice with a little
// wobble, fills sit slightly off their outline, and all randomness comes from
// a seed, so the same symbol always comes out identical.

export const INK = '#2b2a33';
export const PAPER = '#fbf7ee';
// Never Comic Sans or one of its relatives (Chalkboard, Comic Neue), and no generic
// "cursive", which is Comic Sans on Windows.
// Patrick Hand is shipped with the game (game/fonts/). A drawing that is opened as
// a file of its own cannot load it and falls back to the next font a device has.
export const FONT = `"Patrick Hand","Noteworthy","Segoe Print","Ink Free",system-ui,sans-serif`;

const f = (n) => (Math.round(n * 10) / 10).toString();

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export class Sketch {
  constructor(seed, w, h) {
    this.w = w; this.h = h; this.out = [];
    let a = hash(String(seed));
    this.rnd = () => {               // mulberry32
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  j(a) { return (this.rnd() * 2 - 1) * a; }

  // One wobbly pass of a straight line, as a cubic Bezier.
  _seg(x1, y1, x2, y2, o) {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    const bow = this.j(Math.min(len * 0.035, 2.2));
    const nx = -dy / len, ny = dx / len;
    const t1 = 0.3 + this.j(0.1), t2 = 0.7 + this.j(0.1);
    return `M${f(x1 + this.j(o))} ${f(y1 + this.j(o))}C${f(x1 + dx * t1 + nx * bow + this.j(o))} ${f(y1 + dy * t1 + ny * bow + this.j(o))} ${f(x1 + dx * t2 + nx * bow + this.j(o))} ${f(y1 + dy * t2 + ny * bow + this.j(o))} ${f(x2 + this.j(o))} ${f(y2 + this.j(o))}`;
  }

  _emit(d, { color = INK, width = 1.7, dash, opacity } = {}) {
    // Stroke defaults live on the root <g> (see svg()); only differences are written.
    this.out.push(`<path d="${d}"${color !== INK ? ` stroke="${color}"` : ''}${width !== 1.7 ? ` stroke-width="${width}"` : ''}${dash ? ` stroke-dasharray="${dash}"` : ''}${opacity ? ` opacity="${opacity}"` : ''}/>`);
  }

  line(x1, y1, x2, y2, st = {}) {
    const len = Math.hypot(x2 - x1, y2 - y1);
    const o = Math.min(1.1, len / 14);
    const passes = st.dash || st.single ? 1 : 2;
    let d = '';
    for (let i = 0; i < passes; i++) d += this._seg(x1, y1, x2, y2, o);
    this._emit(d, st);
    return this;
  }

  // Polygon or polyline. opts.fill paints a slightly misregistered fill first.
  poly(pts, st = {}) {
    if (st.fill) {
      const ox = this.j(1.2), oy = this.j(1.2);
      const p = pts.map(([x, y]) => `${f(x + ox + this.j(0.8))},${f(y + oy + this.j(0.8))}`).join(' ');
      this.out.push(`<polygon points="${p}" stroke="none" fill="${st.fill}"${st.fillOpacity ? ` fill-opacity="${st.fillOpacity}"` : ''}/>`);
    }
    if (st.stroke === false) return this;
    const n = pts.length, last = st.open ? n - 1 : n;
    for (let i = 0; i < last; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % n];
      this.line(x1, y1, x2, y2, st);
    }
    return this;
  }

  rect(x, y, w, h, st = {}) { return this.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], st); }

  // Smooth closed or open curve through points (Catmull-Rom).
  curve(pts, st = {}) {
    const closed = !!st.closed, n = pts.length;
    const build = (o) => {
      const P = pts.map(([x, y]) => [x + this.j(o), y + this.j(o)]);
      const at = (i) => closed ? P[(i + n) % n] : P[Math.max(0, Math.min(n - 1, i))];
      let d = `M${f(P[0][0])} ${f(P[0][1])}`;
      const segs = closed ? n : n - 1;
      for (let i = 0; i < segs; i++) {
        const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
        d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
      }
      return d;
    };
    if (st.fill && st.merge && closed) {
      // One path for fill and outline: half the data, for animation frames.
      const { color = INK, width = 1.7 } = st;
      this.out.push(`<path d="${build(st.rough ?? 0.7)}Z" fill="${st.fill}"${color !== INK ? ` stroke="${color}"` : ''}${width !== 1.7 ? ` stroke-width="${f(width)}"` : ''}/>`);
      return this;
    }
    if (st.fill) {
      this.out.push(`<path d="${build(0.6)}${closed ? 'Z' : ''}" stroke="none" fill="${st.fill}"${st.fillOpacity ? ` fill-opacity="${st.fillOpacity}"` : ''} transform="translate(${f(this.j(1))} ${f(this.j(1))})"/>`);
    }
    if (st.stroke === false) return this;
    const o = st.rough ?? 0.7;
    this._emit(build(o) + (st.dash || st.single ? '' : build(o)), st);
    return this;
  }

  ellipse(cx, cy, rx, ry, st = {}) {
    const k = 9, a0 = this.rnd() * 6.28, pts = [];
    for (let i = 0; i < k; i++) {
      const a = a0 + (i / k) * 6.283;
      pts.push([cx + Math.cos(a) * rx * (1 + this.j(0.025)), cy + Math.sin(a) * ry * (1 + this.j(0.025))]);
    }
    return this.curve(pts, { ...st, closed: true, rough: Math.min(0.8, rx / 12) });
  }

  circle(cx, cy, r, st = {}) { return this.ellipse(cx, cy, r, r, st); }

  // Rounded rectangle as a smooth closed curve.
  rrect(x, y, w, h, r, st = {}) {
    const c = r * 0.3;
    return this.curve([
      [x + r, y], [x + w / 2, y], [x + w - r, y], [x + w - c, y + c], [x + w, y + r], [x + w, y + h / 2], [x + w, y + h - r],
      [x + w - c, y + h - c], [x + w - r, y + h], [x + w / 2, y + h], [x + r, y + h], [x + c, y + h - c], [x, y + h - r], [x, y + h / 2], [x, y + r], [x + c, y + c],
    ], { ...st, closed: true, rough: 0.45 });
  }

  arc(cx, cy, r, a0, a1, st = {}) {
    const k = Math.max(3, Math.ceil(Math.abs(a1 - a0) / 0.6)), pts = [];
    for (let i = 0; i <= k; i++) {
      const a = a0 + ((a1 - a0) * i) / k;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    return this.curve(pts, { rough: 0.4, ...st });
  }

  // Arrow with a hand-drawn open head.
  arrow(x1, y1, x2, y2, st = {}) {
    this.line(x1, y1, x2, y2, st);
    const a = Math.atan2(y2 - y1, x2 - x1), s = st.head ?? 6;
    this.line(x2, y2, x2 - Math.cos(a - 0.5) * s, y2 - Math.sin(a - 0.5) * s, { ...st, single: true });
    this.line(x2, y2, x2 - Math.cos(a + 0.5) * s, y2 - Math.sin(a + 0.5) * s, { ...st, single: true });
    return this;
  }

  text(x, y, str, { size = 13, anchor = 'middle', color = INK, weight = 400, rot, mono } = {}) {
    const esc = String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const r = (rot ?? this.j(2.5));
    this.out.push(`<text x="${f(x)}" y="${f(y)}" font-size="${size}" text-anchor="${anchor}" dominant-baseline="central" stroke="none" fill="${color}"${weight !== 400 ? ` font-weight="${weight}"` : ''}${mono ? ` font-family="ui-monospace,Menlo,Consolas,monospace"` : ''} transform="rotate(${f(r)} ${f(x)} ${f(y)})">${esc}</text>`);
    return this;
  }

  raw(svg) { this.out.push(svg); return this; }

  svg({ title, bg } = {}) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${this.w} ${this.h}" width="${this.w}" height="${this.h}" role="img">${title ? `<title>${title.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</title>` : ''}${bg ? `<rect width="${this.w}" height="${this.h}" rx="10" fill="${bg}"/>` : ''}<g fill="none" stroke="${INK}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" font-family='${FONT}'>${this.out.join('')}</g></svg>`;
  }
}

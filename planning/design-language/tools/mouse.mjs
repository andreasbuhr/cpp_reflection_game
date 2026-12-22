// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// @ts-nocheck  (plain drawing code; the game checks its own files only)
// The mouse of the workshop: small, grey, and seldom seen. It is drawn in its
// own units: about 30 long from the root of the tail to the nose, feet on the
// ground at y = 0, y growing downwards, nose to the right. Whoever draws it
// turns it round.
import { INK } from './sketch.mjs';
import { C } from './glyphs.mjs';

export const MC = { fur: '#bdb5ad', ear: C.sticker, nose: '#ef8fa6' };

// pose: 'run' (four frames of a gallop), 'sit' (up on the hind legs, sniffing),
// 'hop' (startled, all four feet off the ground). f is the frame.
export function drawMouse(s, x, y, u, { pose = 'run', f = 0 } = {}) {
  const w = (base) => Math.max(1, base * u);
  const fur = { fill: MC.fur, single: true, merge: true, rough: 0.25, width: w(1.3) };
  const thin = { single: true, width: w(1), rough: 0.2 };
  const hop = pose === 'hop' ? 6 : 0;
  const up = pose === 'run' && f % 2 ? 1 : 0;
  const q = ([px, py]) => [x + px * u, y + (py - hop - up) * u];
  const g = ([px, py]) => [x + px * u, y + (py - hop) * u];     // the feet do not bounce
  const wave = [0, 2, 0, -2][f % 4];
  // Eye, nose and the inside of the ear are too small for a wobbling fill.
  const dot = ([cx, cy], r, fill) => s.raw(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(r * u).toFixed(2)}" fill="${fill}" stroke="none"/>`);
  s.ellipse(x, y + 0.8 * u, (pose === 'sit' ? 9 : 14) * u * (hop ? 0.7 : 1), 1.8 * u, { fill: INK, fillOpacity: 0.12, stroke: false });

  if (pose === 'sit') {
    const tw = f % 2 ? -0.8 : 0.4;                        // the nose twitches
    s.curve([[-6.5, -1.5], [-14, -0.6], [-21, -2 + wave * 0.6], [-27, -1 - wave * 0.4]].map(g), thin);
    s.curve([[-7, -1], [-8.5, -8], [-5.5, -15], [-1, -19.5], [4, -21], [8, -19.5], [11.5, -16.5 + tw], [7.5, -13.5], [4.5, -10], [5.5, -4], [4, -0.4], [-3, 0]].map(g), { ...fur, closed: true });
    s.circle(...g([0.5, -21.5]), 3.7 * u, fur);
    dot(g([0.5, -21.5]), 1.8, MC.ear);
    dot(g([6.3, -17.8]), 0.95, INK);
    dot(g([11.5, -16.5 + tw]), 1.25, MC.nose);
    for (const dy of [-2.6, 1.6]) s.line(...g([10, -15.6 + tw]), ...g([14.5, -16 + dy + tw]), { single: true, width: w(0.6) });
    // the front paws, held up
    for (const py of [-11.5, -9.3]) s.line(...g([4.8, py]), ...g([8.2, py + 0.9 + (f % 2 ? 0.4 : 0)]), thin);
    return;
  }

  // running, or in the air
  const out = pose === 'hop' || f % 2 === 0;               // legs stretched out, or gathered under the body
  s.curve([[-12, -5], [-20, -8 + wave], [-27, -6 - wave], [-33, -9 + wave * 0.5]].map(q), thin);
  for (const [hip, far, near] of [[[-8, -2.5], [-14, 0], [-5.5, 0]], [[8, -2.5], [13, 0], [6, 0]]]) s.line(...q(hip), ...g(out ? far : near), thin);
  s.curve([[-13, -4.5], [-10.5, -10], [-3, -12.5], [6, -11], [12, -7], [15.5, -3.8], [11, -1.6], [0, -1], [-9, -1.6]].map(q), { ...fur, closed: true });
  s.circle(...q([4.5, -12]), 3.7 * u, fur);
  dot(q([4.5, -12]), 1.8, MC.ear);
  dot(q([10.2, -7.3]), 0.95, INK);
  dot(q([15.5, -3.8]), 1.25, MC.nose);
  for (const dy of [-2.4, 1.2]) s.line(...q([13.6, -3.6]), ...q([18, -4.6 + dy]), { single: true, width: w(0.6) });
}

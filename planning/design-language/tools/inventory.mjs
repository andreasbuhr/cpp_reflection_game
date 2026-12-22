// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// Lists every function GCC's <meta> header declares in namespace std::meta.
// usage: node tools/inventory.mjs <path to the meta header>  > data/meta-functions.tsv
import { readFileSync } from 'node:fs';
const src = readFileSync(process.argv[2], 'utf8').replace(/\/\/.*$/gm, '').replace(/\s+/g, ' ');
const seen = new Map();
const re = /(?:static )?(?:constexpr|consteval) ((?:const )?[\w:]+(?:<[^>]*>)?(?: ?[*&])?) (\w+) ?\(([^)]*)\)(?: const)?(?: noexcept)? ?[;{]/g;
for (const m of src.matchAll(re)) {
  const [, ret, name, params] = m;
  if (name.startsWith('_') || ret.startsWith('_') && ret !== '_Tp') continue;
  const sig = `${name}(${params.replace(/\b__\w+/g, '').replace(/ +,/g, ',').replace(/_Rg ?&&/g, 'R&&').replace(/_Tp/g, 'T').replace(/ = [^,]+/g, '').trim()})`;
  const r = ret.replace(/_Tp/g, 'T').replace(/ranges::range_value_t<_Rg>/, 'CharT');
  if (!seen.has(name)) seen.set(name, [r, sig, 1]); else seen.get(name)[2]++;
}
for (const [name, [ret, sig, n]] of seen) console.log([name, ret, sig, n].join('\t'));

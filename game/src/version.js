// @ts-check
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// The version of the game that a player sees.
//
// Nobody keeps this number by hand. When the website is assembled,
// spike/scripts/build-site.sh writes this file anew: the number is 0. and the
// count of commits, the date is that of the last commit. So every published
// state of the game has its own number, and a later one has a higher number.
// What stands here is what a copy straight from the repository shows.

/** @type {{ number: string, date: string, commit: string }} */
export const VERSION = { number: 'dev', date: '', commit: '' };

/** "v0.27", or "dev" for a copy that was not assembled by the build. */
export const versionLabel = () => (VERSION.number === 'dev' ? 'dev' : `v${VERSION.number}`);
/** "Version 0.27 of 2026-12-22", for the places with room. */
export const versionLine = () => (VERSION.number === 'dev' ? 'Development copy, without a version number'
  : `Version ${VERSION.number}${VERSION.date ? ` of ${VERSION.date}` : ''}`);

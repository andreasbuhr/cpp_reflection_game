// @ts-check
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// What the game hands to the compiler besides the arguments of the toolchain
// (spike/out/toolchain.json). The browser and the checking tools both use it,
// so that they compile in the same way.

/**
 * -fconstexpr-depth: how deep calls may go while the compiler computes. GCC
 * allows 512. A function that calls itself without end then takes so much of
 * the stack that the compiler, which here runs as WebAssembly, breaks down
 * before it can say anything (seen 2026-12-23 with a to_text that called
 * itself). With 128 it says so in time. Nothing in the game goes deeper than
 * 32: every sample solution compiles with that.
 */
export const MORE_ARGS = ['-fconstexpr-depth=128'];

#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
"""Spike: pack the headers cc1plus needs into one file for the browser.

Reads what build-native-reference.sh left in spike/work/native/ and writes

  out/sysroot.pack    4 bytes   little-endian length N of the index
                      N bytes   JSON index: [[path, offset, size], ...]
                      rest      file contents, concatenated
  out/toolchain.json  compiler version and the cc1plus arguments to use

Usage: pack-sysroot.py
"""
import json
import struct
import subprocess
from pathlib import Path

spike = Path(__file__).resolve().parent.parent
native = spike / "work" / "native"
out = spike / "out"
sysroot = native / "sysroot"

index, blobs, offset = [], [], 0
for line in (native / "closure.txt").read_text().split():
    data = (sysroot / line.lstrip("/")).read_bytes()
    index.append([line, offset, len(data)])
    blobs.append(data)
    offset += len(data)

head = json.dumps(index, separators=(",", ":")).encode()
out.mkdir(parents=True, exist_ok=True)
with (out / "sysroot.pack").open("wb") as f:
    f.write(struct.pack("<I", len(head)))
    f.write(head)
    for b in blobs:
        f.write(b)

# Only keep include directories that actually contain packed headers.
dirs = [d for d in (native / "include-dirs.txt").read_text().split()
        if any(path.startswith(d + "/") for path, _, _ in index)]
args = ["-quiet", "-nostdinc"]
for d in dirs:
    args += ["-isystem", d]
args += ["-D_GNU_SOURCE", "-mlittle-endian", "-mabi=lp64",
         "-std=c++26", "-freflection", "-fsyntax-only",
         "-fdiagnostics-color=never", "-fmessage-length=0"]
src = spike / "work" / "src" / "gcc-trunk"
commit = subprocess.run(["git", "-C", str(src), "rev-parse", "HEAD"],
                        capture_output=True, text=True).stdout.strip()
toolchain = {"version": (native / "version.txt").read_text().strip(),
             "commit": commit or None,
             "args": args}
(out / "toolchain.json").write_text(json.dumps(toolchain, indent=2) + "\n")

print(f"{toolchain['version']}")
print(f"{len(index)} files, {offset / 1e6:.1f} MB of headers, "
      f"{len(dirs)} include directories")

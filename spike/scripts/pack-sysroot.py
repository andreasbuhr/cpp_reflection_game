#!/usr/bin/env python3
"""Spike: pack the headers cc1plus needs into one file for the browser.

Format of out/sysroot.pack:
    4 bytes   little-endian length N of the index
    N bytes   JSON index: [[path, offset, size], ...]  (offset into the data)
    rest      file contents, concatenated

Usage: pack-sysroot.py <sysroot dir> <list of absolute header paths> <out file>
"""
import json
import struct
import sys
from pathlib import Path

sysroot, listing, out = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])

index, blobs, offset = [], [], 0
for line in listing.read_text().split():
    data = (sysroot / line.lstrip("/")).read_bytes()
    index.append([line, offset, len(data)])
    blobs.append(data)
    offset += len(data)

head = json.dumps(index, separators=(",", ":")).encode()
out.parent.mkdir(parents=True, exist_ok=True)
with out.open("wb") as f:
    f.write(struct.pack("<I", len(head)))
    f.write(head)
    for b in blobs:
        f.write(b)

print(f"{len(index)} files, {offset / 1e6:.1f} MB of headers -> {out}")

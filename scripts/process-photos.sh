#!/bin/sh
# Resize + compress photos for the web using macOS `sips` + Python EXIF orientation normalization.
#
# Usage:
#   1. Drop original photos into ./photos-inbox/   (git-ignored)
#   2. npm run photos            -> writes to ./public/images/work/
#      npm run photos -- <in> <out>   (custom folders)
#
# Each image is upright-normalized (EXIF Orientation baked into pixels), downscaled so its
# long edge is at most 2400px, and saved as an 82%-quality JPEG with a web-safe lowercase name.
set -eu

IN_DIR="${1:-photos-inbox}"
OUT_DIR="${2:-public/images/work}"
MAX=2400
QUALITY=82

if ! command -v sips >/dev/null 2>&1; then
  echo "This script needs macOS 'sips'." >&2
  exit 1
fi
if [ ! -d "$IN_DIR" ]; then
  echo "Input folder '$IN_DIR' not found. Create it and add photos first." >&2
  exit 1
fi
mkdir -p "$OUT_DIR"

python3 - "$IN_DIR" "$OUT_DIR" "$MAX" "$QUALITY" <<'PY'
import os, re, struct, subprocess, sys

in_dir, out_dir, max_dim, quality = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
exts = {".jpg", ".jpeg", ".png", ".heic", ".webp", ".tif", ".tiff"}
count = 0

for entry in sorted(os.listdir(in_dir)):
    src = os.path.join(in_dir, entry)
    if not os.path.isfile(src):
        continue
    stem, ext = os.path.splitext(entry)
    if ext.lower() not in exts:
        continue
    slug = re.sub(r"[^a-z0-9]+", "-", stem.lower()).strip("-") or f"photo-{count}"
    dst = os.path.join(out_dir, f"{slug}.jpg")

    data = open(src, "rb").read(65536)
    orient = 1
    idx = data.find(b"Exif\x00\x00")
    if idx != -1:
        tiff = data[idx + 6:]
        endian = "<" if tiff[:2] == b"II" else ">"
        ifd_off = struct.unpack(endian + "I", tiff[4:8])[0]
        num = struct.unpack(endian + "H", tiff[ifd_off:ifd_off + 2])[0]
        for i in range(num):
            e = tiff[ifd_off + 2 + i * 12 : ifd_off + 2 + (i + 1) * 12]
            if struct.unpack(endian + "H", e[:2])[0] == 0x0112:
                orient = struct.unpack(endian + "H", e[8:10])[0]
                break

    rot = {3: 180, 6: 90, 8: 270}.get(orient, 0)
    info = subprocess.check_output(["sips", "-g", "pixelWidth", "-g", "pixelHeight", src], text=True)
    dims = [int(line.split(":")[1]) for line in info.splitlines() if "pixel" in line]
    cmd = ["sips", "-s", "format", "jpeg", "-s", "formatOptions", str(quality)]
    if rot:
        cmd += ["-r", str(rot)]
    if dims and max(dims) > max_dim:
        cmd += ["-Z", str(max_dim)]
    cmd += [src, "--out", dst]
    subprocess.check_call(cmd, stdout=subprocess.DEVNULL)

    full = bytearray(open(dst, "rb").read())
    idx2 = full.find(b"Exif\x00\x00")
    if idx2 != -1:
        ts = idx2 + 6
        endian = "<" if full[ts:ts + 2] == b"II" else ">"
        ifd_off = struct.unpack(endian + "I", full[ts + 4:ts + 8])[0]
        num = struct.unpack(endian + "H", full[ts + ifd_off:ts + ifd_off + 2])[0]
        for i in range(num):
            pos = ts + ifd_off + 2 + i * 12
            if struct.unpack(endian + "H", full[pos:pos + 2])[0] == 0x0112:
                full[pos + 8:pos + 10] = struct.pack(endian + "H", 1)
                open(dst, "wb").write(full)
                break

    out_info = subprocess.check_output(["sips", "-g", "pixelWidth", "-g", "pixelHeight", dst], text=True)
    w, h = [int(line.split(":")[1]) for line in out_info.splitlines() if "pixel" in line]
    print(f"  {dst}  ({w}x{h})")
    count += 1

print(f"Processed {count} photo(s) into {out_dir}")
PY

#!/bin/sh
# Cuts Patrick Hand down to what the pages use. Needs npm and uv (https://docs.astral.sh/uv/).
# The licence (SIL OFL 1.1, no reserved font name) is copied next to the published site.
set -eu
root=$(cd "$(dirname "$0")/.." && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
(cd "$work" && npm pack --quiet @fontsource/patrick-hand@5.3.1 >/dev/null && tar xzf ./*.tgz)
out="$root/src/shared/fonts"
mkdir -p "$out"

cut() {
  uvx --from 'fonttools[woff]==4.60.1' pyftsubset "$work/package/files/patrick-hand-$1-400-normal.woff2" \
    --unicodes="$2" --flavor=woff2 --no-hinting --desubroutinize \
    --layout-features=ccmp,locl,mark,mkmk,kern,liga,calt --output-file="$out/patrick-hand-$1.woff2"
}

# Keep these three lists the same as the ranges in src/shared/fonts.js. No combining marks: the font
# lacks some of Vietnamese's, so text is normalised to NFC and anything left over falls back whole.
cut latin U+0020-007E,U+00A0-00FF,U+0131,U+0152-0153,U+2013-2014,U+2018-2019,U+201C-201D,U+2022,U+2026,U+20AC
cut vietnamese U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+1EA0-1EF9,U+20AB
cut latin-ext U+0100-0101,U+0104-010F,U+0112-0127,U+012A-0130,U+0132-0151,U+0154-0167,U+016A-017F

cp "$work/package/LICENSE" "$root/public/patrick-hand-OFL.txt"
ls -l "$out"

// SPDX-License-Identifier: MIT
// Whitespace Squeezer: branchless class-table byte compaction in place.
// A blank is only 0x20/0x09 and a line end only 0x0A; every other byte
// (all bytes >= 0x80 of multibyte UTF-8, BOM, VT, FF, ...) is ordinary.
// Class bits per byte: blank=1, LF=2, ordinary=4. A blank writes a
// tentative space at the output cursor without advancing it; the next
// ordinary byte commits that space, an LF overwrites it, and EOF drops
// it, so trailing blanks never reach the output.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";

const CLS = new Uint8Array(256);
const OUT = new Uint8Array(256);
for (let c = 0; c < 256; c++) {
  CLS[c] = c === 32 || c === 9 ? 1 : c === 10 ? 2 : 4;
  OUT[c] = c === 9 ? 32 : c;
}

const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const name = readdirSync(inDir)[0];
const buf = readFileSync(inDir + "/" + name);
const n = buf.length;

// Clean fast path: already normalized iff no tab, no double space, and
// no space beside an LF (plus no leading/trailing space). A 64 KiB head
// probe bounds the scan cost on dirty files, whose first blemish is
// almost always near the start; only a clean head pays full scans.
let clean = false;
if (n === 0 || (buf[0] !== 32 && buf[n - 1] !== 32)) {
  const lim = n < 65536 ? n : 65536;
  const head = lim === n ? buf : buf.subarray(0, lim);
  clean =
    head.indexOf(9) === -1 &&
    head.indexOf("  ") === -1 &&
    head.indexOf("\n ") === -1 &&
    head.indexOf(" \n") === -1 &&
    (lim === n ||
      (buf.indexOf(9, lim) === -1 &&
        buf.indexOf("  ", lim - 1) === -1 &&
        buf.indexOf("\n ", lim - 1) === -1 &&
        buf.indexOf(" \n", lim - 1) === -1));
}
if (clean) {
  writeFileSync(outDir + "/" + name.slice(0, name.length - 2) + "out", buf);
} else {
  const cls = CLS, out = OUT;
  let o = 0, has = 0, pend = 0;
  for (let i = 0; i < n; i++) {
    const c = buf[i];
    const k = cls[c];
    const blank = k & 1;
    const ord = k >> 2;
    o += pend & ord;
    buf[o] = out[c];
    o += 1 - blank;
    pend = blank & has;
    has = ord | pend;
  }
  writeFileSync(outDir + "/" + name.slice(0, name.length - 2) + "out", buf.subarray(0, o));
}

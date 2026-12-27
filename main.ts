// SPDX-License-Identifier: MIT
// Whitespace Squeezer: byte-wise single pass, compacting in place.
// Only 0x20/0x09 are blanks and only 0x0A ends a line; every other byte
// (including all bytes >= 0x80 of multibyte UTF-8, BOM, VT, FF) is ordinary.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";

const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const name = readdirSync(inDir)[0];
const buf = readFileSync(inDir + "/" + name);
const n = buf.length;

// Fast path: the input is already normalized iff it has no tab, no double
// space, no space beside an LF, and no leading/trailing space. Native
// indexOf scans stop at the first sign of dirt, which is early in dirty
// files; for an already-clean file this skips the byte loop entirely.
if (
  n === 0 ||
  (buf[0] !== 32 &&
    buf[n - 1] !== 32 &&
    buf.indexOf(9) === -1 &&
    buf.indexOf("  ") === -1 &&
    buf.indexOf("\n ") === -1 &&
    buf.indexOf(" \n") === -1)
) {
  writeFileSync(outDir + "/" + name.slice(0, name.length - 2) + "out", buf);
} else {
  let o = 0;
  let has = 0;
  let pend = 0;
  for (let i = 0; i < n; i++) {
    const c = buf[i];
    if (c === 10) {
      pend = 0;
      buf[o++] = 10;
      has = 0;
    } else if (c === 32 || c === 9) {
      if (has) pend = 1;
    } else {
      if (pend) {
        buf[o++] = 32;
        pend = 0;
      }
      buf[o++] = c;
      has = 1;
    }
  }
  writeFileSync(outDir + "/" + name.slice(0, name.length - 2) + "out", buf.subarray(0, o));
}

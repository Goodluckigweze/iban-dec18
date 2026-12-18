import { readdirSync, readFileSync, writeFileSync } from "fs";

// Byte scan: only ASCII matters. Spaces are dropped and a-z upper-cased
// while collecting the cleaned line; any other byte (including UTF-8
// continuation bytes) simply fails the pattern checks below, which gives
// the same verdict as decoding first.
function solve(buf) {
  const cleaned = new Uint8Array(34);
  const out = [];
  let pos = 0;
  const len = buf.length;
  while (pos < len) {
    let end = buf.indexOf(10, pos);
    if (end === -1) end = len;
    let count = 0;
    for (let i = pos; i < end; i++) {
      let c = buf[i];
      if (c === 32) continue;
      if (c >= 97 && c <= 122) c -= 32;
      if (count < 34) cleaned[count] = c;
      count++;
      if (count > 34 && count > 2) {
        // Too long to be valid; the country code is already known.
        // (Keep scanning only if the first two bytes are not settled,
        // which they are once count passes 34.)
        break;
      }
    }
    const a = cleaned[0];
    const b = cleaned[1];
    if (count < 2 || a < 65 || a > 90 || b < 65 || b > 90) {
      out.push("XX INVALID\n");
    } else {
      const cc = String.fromCharCode(a, b);
      let valid = count >= 15 && count <= 34 &&
        cleaned[2] >= 48 && cleaned[2] <= 57 &&
        cleaned[3] >= 48 && cleaned[3] <= 57;
      if (valid) {
        let rem = 0;
        // Rearranged order: positions 4..end, then 0..3. Letters expand
        // to two digits (A=10 .. Z=35), hence the *100 step.
        for (let k = 4; k < count && valid; k++) {
          const c = cleaned[k];
          if (c >= 48 && c <= 57) rem = (rem * 10 + c - 48) % 97;
          else if (c >= 65 && c <= 90) rem = (rem * 100 + c - 55) % 97;
          else valid = false;
        }
        for (let k = 0; k < 4 && valid; k++) {
          const c = cleaned[k];
          if (c >= 48 && c <= 57) rem = (rem * 10 + c - 48) % 97;
          else rem = (rem * 100 + c - 55) % 97; // positions 0-1 are letters
        }
        valid = valid && rem === 1;
      }
      out.push(cc + (valid ? " VALID\n" : " INVALID\n"));
    }
    pos = end + 1;
  }
  return out.join("");
}

let name = null;
try {
  name = readdirSync("/input")[0] ?? null;
} catch {
  name = null;
}

if (name === null) {
  process.stdout.write(solve(readFileSync(0)));
} else {
  const stem = name.endsWith(".in") ? name.slice(0, -3) : name;
  writeFileSync("/output/" + stem + ".out", solve(readFileSync("/input/" + name)));
}

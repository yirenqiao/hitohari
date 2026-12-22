// A small ZIP writer (stored, not compressed), so the audit pack needs no library.
const T = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
export const crc32 = (b) => { let c = ~0; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };

export function zip(files, date) {
  const enc = new TextEncoder(), parts = [], dir = [];
  const d = ((+date.slice(0, 4) - 1980) << 9) | (+date.slice(5, 7) << 5) | +date.slice(8, 10);
  let at = 0;
  const pack = (sig, vals) => { // vals: [value, bytes]
    const b = new Uint8Array(4 + vals.reduce((s, v) => s + v[1], 0)), v = new DataView(b.buffer);
    v.setUint32(0, sig, true); let o = 4;
    for (const [x, n] of vals) { n === 2 ? v.setUint16(o, x, true) : v.setUint32(o, x, true); o += n; }
    return b;
  };
  for (const [name, body] of Object.entries(files)) {
    const nm = enc.encode(name), data = typeof body === "string" ? enc.encode(body) : body, crc = crc32(data);
    const common = [[20, 2], [0x800, 2], [0, 2], [0, 2], [d, 2], [crc, 4], [data.length, 4], [data.length, 4], [nm.length, 2], [0, 2]];
    const h = pack(0x04034b50, common);
    parts.push(h, nm, data);
    dir.push(pack(0x02014b50, [[20, 2], ...common, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]]), nm);
    at += h.length + nm.length + data.length;
  }
  const size = dir.reduce((s, b) => s + b.length, 0), n = Object.keys(files).length;
  const all = [...parts, ...dir, pack(0x06054b50, [[0, 2], [0, 2], [n, 2], [n, 2], [size, 4], [at, 4], [0, 2]])];
  const out = new Uint8Array(all.reduce((s, b) => s + b.length, 0));
  let o = 0; for (const b of all) { out.set(b, o); o += b.length; }
  return out;
}

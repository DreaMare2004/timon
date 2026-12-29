/**
 * A QR code for a short address (ISO/IEC 18004): bytes, error correction level
 * M, versions 1 to 6. That holds 106 bytes, more than the longest link the
 * plugin accepts, and stops before the versions that need more tables.
 */

/** By version: data codewords, error correction codewords per block, blocks. Blocks of one version have one size. */
const VERSIONS = [[16, 10, 1], [28, 16, 1], [44, 26, 1], [64, 18, 2], [86, 24, 2], [108, 16, 4]] as const;

/** The eight masks: `true` turns the module over. */
const MASKS: readonly ((row: number, column: number) => boolean)[] = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

/** Rows of modules, `true` for a dark one, without the quiet zone. Throws when the text is too long. */
export function qrCode(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  // The mode and the length take 12 bits.
  const version = VERSIONS.findIndex(([data]) => bytes.length + 2 <= data) + 1;
  if (!version) throw new Error('Too long for this QR code');
  const codewords = interleaved(bytes, VERSIONS[version - 1]!);
  let best: boolean[][] = [];
  let least = Infinity;
  for (let mask = 0; mask < MASKS.length; mask++) {
    const modules = drawn(version, codewords, mask);
    const score = penalty(modules);
    if (score < least) { best = modules; least = score; }
  }
  return best;
}

// --- Codewords ----------------------------------------------------------------

function interleaved(bytes: Uint8Array, [size, ecSize, blocks]: (typeof VERSIONS)[number]): number[] {
  const data = [0x40 | (bytes.length >> 4), (bytes.length & 15) << 4];
  for (const byte of bytes) {
    data[data.length - 1]! |= byte >> 4;
    data.push((byte & 15) << 4);
  }
  for (let pad = 0xec; data.length < size; pad ^= 0xec ^ 0x11) data.push(pad);
  const length = size / blocks;
  const parts = Array.from({ length: blocks }, (_, block) => data.slice(block * length, (block + 1) * length));
  const corrections = parts.map((part) => correction(part, ecSize));
  const across = (rows: number[][]): number[] => rows[0]!.flatMap((_, at) => rows.map((row) => row[at]!));
  return [...across(parts), ...across(corrections)];
}

/** Product in the field of 256 elements the standard names (0x11d). */
function times(a: number, b: number): number {
  let product = 0;
  for (let bit = 7; bit >= 0; bit--) product = (product << 1) ^ ((product >> 7) * 0x11d) ^ (((b >> bit) & 1) * a);
  return product;
}

/** Reed-Solomon: what is left of the block divided by (x - 1)(x - 2)(x - 4)… */
function correction(block: readonly number[], size: number): number[] {
  let generator = [1];
  for (let step = 0, root = 1; step < size; step++, root = times(root, 2)) {
    generator = [...generator, 0].map((value, at) => value ^ (at ? times(generator[at - 1]!, root) : 0));
  }
  const rest = [...block, ...Array<number>(size).fill(0)];
  for (let at = 0; at < block.length; at++) {
    const factor = rest[at]!;
    generator.forEach((value, step) => { rest[at + step]! ^= times(value, factor); });
  }
  return rest.slice(block.length);
}

// --- Modules --------------------------------------------------------------------

function drawn(version: number, codewords: readonly number[], mask: number): boolean[][] {
  const size = 17 + 4 * version;
  const modules: (boolean | undefined)[][] = Array.from({ length: size }, () => Array<boolean | undefined>(size).fill(undefined));
  const set = (row: number, column: number, dark: boolean): void => { if (row >= 0 && column >= 0 && row < size && column < size) modules[row]![column] = dark; };
  /** Squares inside one another around a centre, dark unless their distance is in `light`. */
  const squares = (row: number, column: number, reach: number, light: readonly number[]): void => {
    for (let r = -reach; r <= reach; r++) for (let c = -reach; c <= reach; c++) set(row + r, column + c, !light.includes(Math.max(Math.abs(r), Math.abs(c))));
  };

  for (let at = 0; at < size; at++) { set(6, at, at % 2 === 0); set(at, 6, at % 2 === 0); }
  for (const [row, column] of [[3, 3], [3, size - 4], [size - 4, 3]] as const) squares(row, column, 4, [2, 4]);
  if (version > 1) squares(size - 7, size - 7, 2, [1]);

  // The mask and the level, twice. Level M is 00.
  let rest = mask << 10;
  for (let bit = 14; bit >= 10; bit--) if ((rest >> bit) & 1) rest ^= 0x537 << (bit - 10);
  const format = ((mask << 10) | rest) ^ 0x5412;
  for (let bit = 0; bit < 15; bit++) {
    const dark = ((format >> bit) & 1) === 1;
    // Around the first corner, over the timing line; then along the two others.
    if (bit < 8) set(bit < 6 ? bit : bit + 1, 8, dark); else set(8, bit === 8 ? 7 : 14 - bit, dark);
    if (bit < 8) set(8, size - 1 - bit, dark); else set(size - 15 + bit, 8, dark);
  }
  set(size - 8, 8, true);

  // Two columns at a time from the right, up then down, around what is there. The bits left over are light.
  let next = 0;
  let up = true;
  for (let right = size - 1; right > 0; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++) {
      const row = up ? size - 1 - step : step;
      for (const column of [right, right - 1]) {
        if (modules[row]![column] !== undefined) continue;
        const bit = ((codewords[next >> 3] ?? 0) >> (7 - (next & 7))) & 1;
        next += 1;
        modules[row]![column] = (bit === 1) !== MASKS[mask]!(row, column);
      }
    }
    up = !up;
  }
  return modules as boolean[][];
}

/** How hard the code is to read: long runs, plain squares, false corners, too dark or too light. */
function penalty(modules: readonly (readonly boolean[])[]): number {
  const size = modules.length;
  const lines = [...modules, ...modules.map((_, column) => modules.map((row) => row[column]!))].map((line) => line.map((dark) => (dark ? '1' : '0')).join(''));
  let score = 0;
  for (const line of lines) {
    for (const [run] of line.matchAll(/0{5,}|1{5,}/g)) score += run.length - 2;
    for (const corner of ['10111010000', '00001011101']) for (let at = line.indexOf(corner); at >= 0; at = line.indexOf(corner, at + 1)) score += 40;
  }
  let dark = 0;
  modules.forEach((row, r) => row.forEach((value, c) => {
    if (value) dark += 1;
    if (r && c && value === row[c - 1] && value === modules[r - 1]![c] && value === modules[r - 1]![c - 1]) score += 3;
  }));
  return score + 10 * Math.floor(Math.abs(dark / size ** 2 - 0.5) * 20);
}

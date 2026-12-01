// Builds the zip a maintainer uploads to the Chrome Web Store (nothing is published from here).
//
//   node extensions/chrome/store/package.mjs [output.zip]      (default: ./timon-chrome-<version>.zip)
//
// What goes in: the manifest, the locales, the fonts (with their licence), the icons and `src/`. What stays out: `e2e/`, `test/`,
// `store/`, every Markdown document except the fonts' notice, and hidden files. The manifest's `key` is dropped: the store gives
// the published item its own key and id (`WEB_STORE_EXTENSION_ID`, see PUBLISHING.md); a `key` in an upload is refused.
// No dependency: the zip is written here with node:zlib.
import { deflateRawSync } from 'node:zlib';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, join, posix, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));

/** Top-level entries that ship. Anything else in the folder (docs, tests, e2e, store) does not. */
export const SHIPPED = ['manifest.json', '_locales', 'fonts', 'icons', 'src'];

/** Whether a file inside a shipped folder is left out. */
export function excluded(path) {
  const name = basename(path);
  if (name.startsWith('.')) return true;
  if (/\.(test|spec)\.[cm]?js$/.test(name)) return true;
  // Documentation stays in the repository; the fonts' licence notice is the one text that must ship with them.
  return name.endsWith('.md') && !path.split('/').includes('fonts');
}

function walk(dir, out) {
  for (const entry of readdirSync(dir).sort()) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
}

/** The files of the package, as forward-slash paths relative to the extension folder, sorted. */
export function packageFiles(folder = root) {
  const files = [];
  for (const entry of SHIPPED) {
    const full = join(folder, entry);
    if (statSync(full).isDirectory()) walk(full, files); else files.push(full);
  }
  return files.map((f) => relative(folder, f).split(sep).join(posix.sep)).filter((f) => !excluded(f)).sort();
}

/** The manifest as it ships: without `key`. */
export function shippedManifest(folder = root) {
  const manifest = JSON.parse(readFileSync(join(folder, 'manifest.json'), 'utf8'));
  delete manifest.key;
  return `${JSON.stringify(manifest, null, 2)}\n`;
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
export function crc32(buffer) {
  let c = 0xffffffff;
  for (const byte of buffer) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

// A fixed date keeps the archive reproducible: the same sources give the same bytes.
const DOS_TIME = 0;
const DOS_DATE = ((2024 - 1980) << 9) | (1 << 5) | 1;

/** A zip archive of `[{ name, data }]`, deflated, with UTF-8 names. */
export function buildZip(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const { name, data } of entries) {
    const nameBytes = Buffer.from(name, 'utf8');
    const deflated = deflateRawSync(data, { level: 9 });
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6); local.writeUInt16LE(8, 8);
    local.writeUInt16LE(DOS_TIME, 10); local.writeUInt16LE(DOS_DATE, 12); local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(deflated.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(nameBytes.length, 26);
    locals.push(local, nameBytes, deflated);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6); central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10); central.writeUInt16LE(DOS_TIME, 12); central.writeUInt16LE(DOS_DATE, 14); central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(deflated.length, 20); central.writeUInt32LE(data.length, 24); central.writeUInt16LE(nameBytes.length, 28);
    central.writeUInt32LE(offset, 42);
    centrals.push(central, nameBytes);
    offset += 30 + nameBytes.length + deflated.length;
  }
  const centralSize = centrals.reduce((n, b) => n + b.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralSize, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, ...centrals, end]);
}

/** The package: every shipped file, the manifest rewritten. */
export function buildPackage(folder = root) {
  const entries = packageFiles(folder).map((name) => ({
    name,
    data: name === 'manifest.json' ? Buffer.from(shippedManifest(folder)) : readFileSync(join(folder, name)),
  }));
  return { entries, zip: buildZip(entries) };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const version = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8')).version;
  const out = resolve(process.argv[2] ?? `timon-chrome-${version}.zip`);
  const { entries, zip } = buildPackage();
  writeFileSync(out, zip);
  console.log(`${out}: ${entries.length} files, ${zip.length} bytes (not published: upload it in the Chrome Web Store dashboard, see store/PUBLISHING.md)`);
}

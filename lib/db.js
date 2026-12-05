// Tiny JSON-file database. Fine for a personal server with a handful of users; no native deps.
// Writes are debounced and atomic (write temp file, then rename).
import fs from 'node:fs';
import path from 'node:path';

const DIR = path.resolve(process.env.DATA_DIR || './data');
const FILE = path.join(DIR, 'db.json');

const empty = () => ({ version: 1, users: {}, sessions: {}, invites: {}, libraries: {} });
let data = empty();
let timer = null;

export function load() {
  fs.mkdirSync(DIR, { recursive: true });
  try { data = { ...empty(), ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; }
  catch (e) { if (e.code !== 'ENOENT') { console.error(`Could not read ${FILE}:`, e.message); throw e; } }
  return data;
}
export const db = () => data;

export function save() {
  clearTimeout(timer);
  timer = setTimeout(flush, 250);
}
export function flush() {
  clearTimeout(timer); timer = null;
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data));
  fs.renameSync(tmp, FILE);
}
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { try { if (timer) flush(); } finally { process.exit(0); } });
process.on('beforeExit', () => { if (timer) flush(); });

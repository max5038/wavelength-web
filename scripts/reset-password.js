// Usage: node scripts/reset-password.js <username> [new-password]
// Resets a user's password (and signs them out everywhere). Stop the server first, or restart it afterwards.
import crypto from 'node:crypto';
import { load, db, flush } from '../lib/db.js';
import { hashPassword } from '../lib/auth.js';

const [username, given] = process.argv.slice(2);
if (!username) { console.error('Usage: node scripts/reset-password.js <username> [new-password]'); process.exit(1); }
load();
const u = Object.values(db().users).find((x) => x.username.toLowerCase() === username.toLowerCase());
if (!u) { console.error(`No user named "${username}". Users: ${Object.values(db().users).map((x) => x.username).join(', ') || '(none)'}`); process.exit(1); }
const pw = given || crypto.randomBytes(9).toString('base64url');
Object.assign(u, await hashPassword(pw));
for (const [k, s] of Object.entries(db().sessions)) if (s.userId === u.id) delete db().sessions[k];
flush();
console.log(`Password for ${u.username} reset to: ${pw}`);
process.exit(0);

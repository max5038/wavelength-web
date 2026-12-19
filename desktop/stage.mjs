// Puts together desktop/app/: the Wavelength server and both looks (from the repo root) plus the app's main.js.
// The server code is used as is; the app only starts it in local mode (WL_LOCAL=1).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const app = path.join(here, 'app');
fs.rmSync(app, { recursive: true, force: true });
fs.mkdirSync(app, { recursive: true });
for (const f of ['server.js', 'mock.js', 'lib', 'public', 'package-lock.json']) fs.cpSync(path.join(root, f), path.join(app, f), { recursive: true });
fs.copyFileSync(path.join(here, 'main.js'), path.join(app, 'main.js'));
fs.copyFileSync(path.join(here, 'build', 'icon.png'), path.join(app, 'icon.png'));
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
fs.writeFileSync(path.join(app, 'package.json'), JSON.stringify({
  name: pkg.name, productName: 'Wavelength', version: pkg.version, description: 'Wavelength music and podcasts',
  author: { name: 'Wavelength', email: 'wavelength@users.noreply.github.com' }, homepage: 'https://github.com/max5038/wavelength-web', main: 'main.js', type: 'module', dependencies: pkg.dependencies,
}, null, 2));
console.log(`staged Wavelength ${pkg.version} in ${app}`);

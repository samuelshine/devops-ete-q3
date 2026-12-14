// Build check: every source file must parse, then the app is copied to dist/ with build info.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
const files = fs.readdirSync(path.join(root, 'src')).map((f) => path.join('src', f))
  .concat(fs.readdirSync(path.join(root, 'public')).filter((f) => f.endsWith('.js')).map((f) => path.join('public', f)));
for (const f of files) { execFileSync(process.execPath, ['--check', path.join(root, f)]); console.log(`syntax ok  ${f}`); }
fs.rmSync(dist, { recursive: true, force: true });
for (const d of ['src', 'public']) fs.cpSync(path.join(root, d), path.join(dist, d), { recursive: true });
fs.copyFileSync(path.join(root, 'package.json'), path.join(dist, 'package.json'));
const info = { version: require('../package.json').version, builtAt: new Date().toISOString(), files: files.length };
fs.writeFileSync(path.join(dist, 'build-info.json'), JSON.stringify(info, null, 2));
console.log(`build ok   dist/ (${info.files} files checked, version ${info.version})`);

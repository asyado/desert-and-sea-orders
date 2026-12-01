/* Run only against a clean local installation without an existing administrator. */
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const root = path.resolve(__dirname, '..');
process.chdir(root);
const run = (args) => cp.execFileSync('docker', ['exec', '--user', 'www-data', 'desert-sea-web', 'php', ...args], {encoding:'utf8'});
function browser(command) {
 const result = cp.spawnSync(process.platform === 'win32' ? 'cmd.exe' : 'sh',
  process.platform === 'win32' ? ['/d','/s','/c','playwright-cli.cmd -s=desert-qa ' + command] : ['-c','playwright-cli -s=desert-qa ' + command],
  {encoding:'utf8',timeout:180000});
 if (result.status !== 0 || result.stdout.includes('### Error')) throw new Error((result.stdout.split('### Ran')[0] + result.stderr).slice(0,4000));
 return result.stdout.split('### Ran')[0];
}
function findAxe() {
 if (process.env.AXE_PATH) return process.env.AXE_PATH;
 try { return require.resolve('axe-core/axe.min.js'); } catch {}
 const cache = process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA,'npm-cache','_npx') : path.join(require('node:os').homedir(),'.npm','_npx');
 for (const directory of fs.existsSync(cache) ? fs.readdirSync(cache) : []) {
  const candidate=path.join(cache,directory,'node_modules','axe-core','axe.min.js');
  if(fs.existsSync(candidate)) return candidate;
 }
 throw new Error('Install axe-core or set AXE_PATH to its axe.min.js');
}
let created = false;
const generated = [];
try {
 const axe = findAxe();
 console.log(run(['tests/admin.php']).trim());
 console.log(run(['tests/prepare-admin.php']).trim()); created = true;
 const credentials=fs.readFileSync('tests/.runtime/credentials.json','utf8');
 fs.copyFileSync('assets/icons/icon-192.png','tests/.runtime/upload.png');
 browser('open http://localhost:8080/');
 for (const name of ['admin','admin-extra','admin-quality']) {
  const target='tests/.runtime/'+name+'.browser.js';
  const source=fs.readFileSync('tests/'+name+'.browser.js','utf8').replace('__CREDENTIALS__',credentials).replace('__AXE_PATH__',JSON.stringify(axe));
  fs.writeFileSync(target,source);generated.push(target);
  const report=browser('run-code --filename='+target);
  console.log(name+': '+report.trim());
 }
} finally {
 if (created) {
  console.log(run(['tests/reset-fixtures.php']).trim());
  console.log(run(['tests/cleanup-admin.php']).trim());
 }
 for (const file of generated) if (fs.existsSync(file)) fs.unlinkSync(file);
 try { browser('close'); } catch (error) { console.error('Close QA browser:',error.message); }
}

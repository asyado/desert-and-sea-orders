const fs=require('node:fs');
const path=require('node:path');
const cp=require('node:child_process');
const root=path.resolve(__dirname,'..');process.chdir(root);
const target=path.join(root,'qa-customer-orders-preview');
const storage=path.join(root,'tests/.runtime/orders-preview');
const generated=path.join(root,'tests/.runtime/orders.browser.js');
const credentials=path.join(root,'tests/.runtime/orders-credentials.json');
const emailProof=path.join(root,'tests/.runtime/email-design-proof.json');
function removeOwnedDirectory(directory,expected){
 if(!fs.existsSync(directory))return;
 if(fs.lstatSync(directory).isSymbolicLink()||fs.realpathSync(directory)!==expected)throw new Error('Unsafe test cleanup');
 const entries=fs.readdirSync(directory,{withFileTypes:true});
 for(const entry of entries){const file=path.join(directory,entry.name);if(entry.isSymbolicLink())throw new Error('Symlink in test output');if(entry.isDirectory())removeOwnedDirectory(file,path.join(expected,entry.name));else fs.unlinkSync(file);}
 fs.rmdirSync(directory);
}
function cleanup(){
 if(fs.existsSync(target)){
  if(fs.readFileSync(path.join(target,'.qa-order-marker'),'utf8')!=='owned-by-order-tests')throw new Error('Preview not owned');
  removeOwnedDirectory(target,path.join(fs.realpathSync(root),'qa-customer-orders-preview'));
  removeOwnedDirectory(storage,path.join(fs.realpathSync(root),'tests/.runtime/orders-preview'));
 }
 for(const file of [generated,credentials,emailProof])if(fs.existsSync(file))fs.unlinkSync(file);
}
function php(file){return cp.execFileSync('docker',['exec','--user','www-data','desert-sea-web','php',file],{encoding:'utf8',timeout:180000}).trim();}
function browser(command){
 const result=cp.spawnSync('cmd.exe',['/d','/s','/c','playwright-cli.cmd -s=orders '+command],{encoding:'utf8',timeout:180000});
 if(result.status!==0||result.stdout.includes('### Error'))throw new Error((result.stdout.split('### Ran')[0]+result.stderr).slice(0,4000));
 return result.stdout.split('### Ran')[0].trim();
}
function axePath(){
 const cache=path.join(process.env.LOCALAPPDATA,'npm-cache/_npx');
 for(const entry of fs.readdirSync(cache)){const file=path.join(cache,entry,'node_modules/axe-core/axe.min.js');if(fs.existsSync(file))return file;}
 throw new Error('axe-core is required for accessibility checks');
}
if(process.argv.includes('--cleanup-only')){cleanup();process.exit();}
const reports=[];
try{
 cleanup();
 for(const file of ['tests/customer-orders-lint.php','tests/customer-orders.php','tests/admin.php','tests/catalog.php','tests/admin-dates-order.php','tests/product-gallery.php']){const result=php(file);reports.push(result);console.log(result);}
 console.log(php('tests/customer-orders-preview.php'));
 const login=fs.readFileSync(credentials,'utf8');
 browser('open http://localhost:8080/qa-customer-orders-preview/');
 for(const file of ['customer-orders.browser.js','order-board-open.browser.js','customer-orders-board.browser.js','customer-orders-retry.browser.js','customer-orders-a11y.browser.js','order-ux.browser.js','order-board-fit.browser.js','admin-navigation-mail.browser.js','mail-design.browser.js','smtp-test-dialog.browser.js']){
  const source=fs.readFileSync(path.join(root,'tests',file),'utf8').replaceAll('__CREDENTIALS__',login).replaceAll('__AXE_PATH__',JSON.stringify(axePath())).replaceAll('__EMAIL_PROOF__',fs.readFileSync(emailProof,'utf8'));
  fs.writeFileSync(generated,source);const result=browser('run-code --filename=tests/.runtime/orders.browser.js');reports.push(file+': '+result);console.log(file+': '+result);
 }
 fs.writeFileSync(path.join(root,'docs/modules/customer-orders-audit.json'),JSON.stringify({checkedAt:new Date().toISOString(),environment:'Isolated SQLite + local Mailpit, Chromium',reports},null,2)+'\n');
}finally{try{browser('close');}catch(error){console.error(error.message);}if(!process.env.ORDERS_TEST_KEEP)cleanup();}

const fs=require('node:fs');
const path=require('node:path');
const cp=require('node:child_process');
const root=path.resolve(__dirname,'..');
process.chdir(root);
const target=path.join(root,'qa-catalog-preview');
const generated=path.join(root,'tests/.runtime/catalog.browser.js');
const credentialsFile=path.join(root,'tests/.runtime/catalog-credentials.json');
function cleanup(){
 if(fs.existsSync(target)){
  const expected=path.join(fs.realpathSync(root),'qa-catalog-preview');
  if(fs.lstatSync(target).isSymbolicLink() || fs.realpathSync(target)!==expected || fs.readFileSync(path.join(target,'.qa-catalog-marker'),'utf8')!=='owned-by-catalog-tests')throw new Error('Refuse unsafe preview removal');
  fs.rmSync(target,{recursive:true});
 }
 for(const file of [generated,credentialsFile])if(fs.existsSync(file))fs.unlinkSync(file);
}
function php(file){return cp.execFileSync('docker',['exec','--user','www-data','desert-sea-web','php',file],{encoding:'utf8'}).trim();}
function browser(command){
 const result=cp.spawnSync(process.platform==='win32'?'cmd.exe':'sh',process.platform==='win32'?['/d','/s','/c','playwright-cli.cmd -s=admin-dates-order '+command]:['-c','playwright-cli -s=admin-dates-order '+command],{encoding:'utf8',timeout:180000});
 if(result.status!==0 || result.stdout.includes('### Error'))throw new Error((result.stdout.split('### Ran')[0]+result.stderr).slice(0,4000));
 return result.stdout.split('### Ran')[0].trim();
}
function findAxe(){
 if(process.env.AXE_PATH)return process.env.AXE_PATH;
 const cache=process.env.LOCALAPPDATA?path.join(process.env.LOCALAPPDATA,'npm-cache','_npx'):path.join(require('node:os').homedir(),'.npm','_npx');
 for(const directory of fs.readdirSync(cache)){
  const file=path.join(cache,directory,'node_modules','axe-core','axe.min.js');
  if(fs.existsSync(file))return file;
 }
 throw new Error('Set AXE_PATH to axe.min.js');
}
try{
 if(fs.existsSync(target))throw new Error('Preview already exists; clean up the previous owned preview first.');
 console.log(php('tests/admin-dates-order.php'));
 console.log(php('tests/catalog-preview.php'));
 const credentials=fs.readFileSync(credentialsFile,'utf8');
 fs.copyFileSync('assets/icons/icon-192.png','tests/.runtime/upload.png');
 fs.writeFileSync(generated,fs.readFileSync('tests/admin-dates-order.browser.js','utf8').replace('__CREDENTIALS__',credentials).replace('__AXE_PATH__',JSON.stringify(findAxe())));
 browser('open http://localhost:8080/qa-catalog-preview/');
 console.log(browser('run-code --filename=tests/.runtime/catalog.browser.js'));
}finally{
 try{browser('close');}catch(error){console.error(error.message);}
 cleanup();
}

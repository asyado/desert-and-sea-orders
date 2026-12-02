const fs=require('node:fs');const path=require('node:path');const cp=require('node:child_process');
const root=path.resolve(__dirname,'..');process.chdir(root);
const sessionFile=path.join(root,'tests/.runtime/local-order-cycle-session.json');const generated=path.join(root,'tests/.runtime/local-order-cycle.browser.js');
function php(args){return cp.execFileSync('docker',['exec','--user','www-data','desert-sea-web','php','tests/local-order-cycle-session.php',...args],{encoding:'utf8'}).trim();}
function browser(command){const result=cp.spawnSync('cmd.exe',['/d','/s','/c','playwright-cli.cmd -s=local-order-cycle '+command],{encoding:'utf8',timeout:240000});const output=result.stdout.split('### Ran')[0].trim();if(result.status!==0||output.includes('### Error'))throw new Error(output+'\n'+result.stderr);return output;}
try{
 console.log(php([]));
 fs.writeFileSync(generated,fs.readFileSync('tests/local-order-cycle.browser.js','utf8').replace('__SESSION__',fs.readFileSync(sessionFile,'utf8')));
 browser('open http://localhost:8080/');const output=browser('run-code --filename=tests/.runtime/local-order-cycle.browser.js');console.log(output);
 const data=JSON.parse(output.replace(/^### Result\s*/,''));
 fs.writeFileSync('docs/modules/local-order-cycle-audit.json',JSON.stringify({checkedAt:new Date().toISOString(),...data},null,2)+'\n');
}finally{try{browser('close');}catch(error){console.error(error.message);}if(fs.existsSync(sessionFile))console.log(php(['--cleanup']));if(fs.existsSync(generated))fs.unlinkSync(generated);}
const databaseProof=JSON.parse(cp.execFileSync('docker',['exec','--user','www-data','desert-sea-web','php','tests/local-order-cycle-verify.php'],{encoding:'utf8'}));
const report=JSON.parse(fs.readFileSync('docs/modules/local-order-cycle-audit.json','utf8'));report.database=databaseProof;report.authentication='Temporary local session for the existing administrator; password unchanged; session revoked after test';fs.writeFileSync('docs/modules/local-order-cycle-audit.json',JSON.stringify(report,null,2)+'\n');
console.log('Database history, item snapshots and exactly-once mail queue verified.');

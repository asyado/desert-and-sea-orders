/* Development proxy: PHP remains the only application server. */
const http = require('node:http');
const port = Number(process.argv[2] || 8765);
const upstream = new URL(process.env.DS_PREVIEW_ORIGIN || 'http://127.0.0.1:8080');
if (!Number.isInteger(port) || port < 1024 || port > 65535 || upstream.protocol !== 'http:') throw new Error('Invalid preview settings');
http.createServer((request, response) => {
 const target = request.url === '/' ? '/customizer.html' : request.url;
 const proxy = http.request({hostname:upstream.hostname,port:upstream.port || 80,path:upstream.pathname.replace(/\/$/, '')+target,method:request.method,headers:{...request.headers,host:upstream.host}}, result => {
  response.writeHead(result.statusCode,result.headers); result.pipe(response);
 });
 proxy.on('error', error => { console.error(error.message); response.writeHead(502); response.end('Start PHP first; see ADMIN-README.md'); });
 request.pipe(proxy);
}).listen(port,'127.0.0.1',()=>console.log('Customizer: http://127.0.0.1:'+port+'/customizer.html'));

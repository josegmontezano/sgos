import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import auth from './api/auth-proxy.js';
import completion from './api/send-completion.js';
const dir=resolve('dist'), origin=new URL(process.env.SIGST_PUBLIC_ORIGIN||'https://sigst.vercel.app');
if(origin.protocol!=='https:'||origin.origin!==process.env.SIGST_PUBLIC_ORIGIN)throw Error('Configure SIGST_PUBLIC_ORIGIN como URL HTTPS sem barra final.');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.avif':'image/avif','.png':'image/png','.ico':'image/x-icon','.webmanifest':'application/manifest+json'};
function respond(res,n,body){res.statusCode=n;res.setHeader('Content-Type','application/json; charset=utf-8');res.end(JSON.stringify(body))}
const server=createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
 res.setHeader('Cache-Control','no-store');
 try{
 const u=new URL(req.url,'http://localhost');
 if(u.pathname==='/healthz'&&req.method==='GET')return respond(res,200,{service:'SIGST',status:'ok'});
 if(String(req.headers.host||'').toLowerCase()!==origin.host)return respond(res,403,{message:'Endereço não autorizado.'});
 if(u.pathname.startsWith('/api/')){
  const route=u.pathname.startsWith('/api/auth/')?u.pathname.slice('/api/auth/'.length):null;
  const handler=route?auth:u.pathname==='/api/send-completion'?completion:null;
  if(!handler)return respond(res,404,{message:'Rota não encontrada.'});
  if(!['GET','POST'].includes(req.method))return respond(res,405,{message:'Método não permitido.'});
  if(req.method==='POST'){if(!String(req.headers['content-type']||'').startsWith('application/json'))return respond(res,415,{message:'Formato não permitido.'});let len=0;const chunks=[];for await(const chunk of req){len+=chunk.length;if(len>262144){respond(res,413,{message:'Requisição muito grande.'});return}chunks.push(chunk)}try{req.body=JSON.parse(Buffer.concat(chunks).toString()||'{}')}catch{return respond(res,400,{message:'JSON inválido.'})}}
  req.query={route};res.status=n=>{res.statusCode=n;return res};res.json=v=>{respond(res,res.statusCode,v);return res};res.send=v=>{res.end(v);return res};await handler(req,res);return;
 }
 if(!['GET','HEAD'].includes(req.method))return respond(res,405,{message:'Método não permitido.'});
 const path=resolve(dir,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));
 if(!path.startsWith(dir+sep))return respond(res,404,{message:'Não encontrado.'});
 let file;try{file=await stat(path)}catch{return respond(res,404,{message:'Não encontrado.'})}
 if(!file.isFile()||!mime[extname(path)])return respond(res,404,{message:'Não encontrado.'});
 res.setHeader('Content-Type',mime[extname(path)]);res.setHeader('Content-Length',file.size);
 res.setHeader('Cache-Control',u.pathname.startsWith('/assets/')?'public, max-age=31536000, immutable':'no-cache');
 if(req.method==='HEAD')return res.end();const stream=createReadStream(path);stream.on('error',()=>res.destroy());stream.pipe(res);
 }catch{if(!res.headersSent)respond(res,500,{message:'Falha interna do SIGST.'});else res.destroy()}
});
server.requestTimeout=70000;server.headersTimeout=10000;server.listen(Number(process.env.PORT||8080),'0.0.0.0');

import postgres from 'postgres';
async function recordAuth(route,status,content){
 if(route!=='sign-in/email'&&route!=='sign-out')return;
 if(!process.env.CTIS_MAIL_DATABASE_URL)return;
 let uid=null;try{if(status>=200&&status<300&&route==='sign-in/email'){const parsed=JSON.parse(content);const id=parsed?.user?.id||parsed?.data?.user?.id;if(typeof id==='string'&&/^[a-f0-9-]{36}$/i.test(id))uid=id}}catch{}
 const action=status>=500?'Falha no serviço de autenticação':route==='sign-out'?(status>=200&&status<300?'Logout':null):status>=200&&status<300?'Login aceito':'Login recusado';
 if(!action)return;
 const sql=postgres(process.env.CTIS_MAIL_DATABASE_URL,{max:1,connect_timeout:2,idle_timeout:2,prepare:false,ssl:'require',connection:{statement_timeout:1500}});
 try{await sql`select private.record_auth_event(${action}::text,${status}::integer,${uid}::text)`}catch{console.warn('SIGST: registro de auditoria de autenticação indisponível')}finally{await sql.end({timeout:1}).catch(()=>{})}
}
const BASE='https://ep-lucky-lake-b6fhroyi.neonauth.c-2.sa-east-1.aws.neon.tech/sgos/auth';
const allowedOrigins=new Set(['https://sigst.vercel.app','https://sgos-eta.vercel.app','https://sgos-josegmontezano.vercel.app']);

if(process.env.SIGST_PUBLIC_ORIGIN){const u=new URL(process.env.SIGST_PUBLIC_ORIGIN);if(u.protocol!=='https:'||u.origin!==process.env.SIGST_PUBLIC_ORIGIN)throw Error('SIGST_PUBLIC_ORIGIN deve ser uma origem HTTPS exata, sem barra final');allowedOrigins.add(u.origin)}
const routes=new Map([
 ['get-session','GET'],['token','GET'],['sign-in/email','POST'],['sign-up/email','POST'],
 ['sign-out','POST'],['email-otp/request-password-reset','POST'],['email-otp/reset-password','POST'],
 ['email-otp/send-verification-otp','POST'],['email-otp/verify-email','POST'],
 ['request-password-reset','POST'],['reset-password','POST']
]);
function cookieForApp(cookie){
 // Preserve the upstream signed cookie value and security flags; make it first-party.
 let value=cookie.replace(/;\s*Domain=[^;]*/ig,'').replace(/;\s*Path=[^;]*/ig,'').replace(/;\s*SameSite=[^;]*/ig,'').replace(/;\s*Partitioned\b/ig,'');
 if(!/;\s*Secure\b/i.test(value))value+='; Secure';
 return value+'; Path=/; SameSite=Lax';
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store, max-age=0');
 res.setHeader('Pragma','no-cache');
 res.setHeader('X-Content-Type-Options','nosniff');
 const route=Array.isArray(req.query?.route)?req.query.route.join('/'):req.query?.route;
 const method=String(req.method||'GET').toUpperCase();
 if(typeof route!=='string'||routes.get(route)!==method)return res.status(404).json({message:'Rota de autenticação não disponível.'});
 const host=String(req.headers.host||'').toLowerCase();
 const origin='https://'+host;
 if(!allowedOrigins.has(origin))return res.status(403).json({message:'Abra o endereço oficial do SIGST.'});
 if(req.headers.origin&&req.headers.origin!==origin)return res.status(403).json({message:'Origem não autorizada.'});
 if(req.headers['sec-fetch-site']==='cross-site')return res.status(403).json({message:'Origem não autorizada.'});
 if(method==='POST'&&req.headers.origin!==origin)return res.status(403).json({message:'Origem não autorizada.'});
 const headers={Accept:'application/json',Origin:origin,Referer:origin+'/'};
 if(req.headers.cookie)headers.Cookie=req.headers.cookie;
 if(req.headers['user-agent'])headers['User-Agent']=req.headers['user-agent'];
 if(method==='POST')headers['Content-Type']='application/json';
 try{
  const upstream=await fetch(BASE+'/'+route,{
   method,headers,redirect:'manual',cache:'no-store',
   ...(method==='POST'?{body:typeof req.body==='string'?req.body:JSON.stringify(req.body??{})}:{})
  });
  if(upstream.status>=300&&upstream.status<400)return res.status(502).json({message:'Resposta de autenticação inesperada.'});
  const cookies=upstream.headers.getSetCookie();
  if(cookies.length)res.setHeader('Set-Cookie',cookies.map(cookieForApp));
  const type=upstream.headers.get('content-type');
  if(type)res.setHeader('Content-Type',type);
  const content=await upstream.text();
  await recordAuth(route,upstream.status,content).catch(()=>{});
  return res.status(upstream.status).send(content);
 }catch{
  await recordAuth(route,502,'').catch(()=>{});
  return res.status(502).json({message:'Serviço de autenticação indisponível. Tente novamente.'});
 }
}

import {betterAuth} from 'better-auth';
import {emailOTP,admin} from 'better-auth/plugins';
import {fromNodeHeaders} from 'better-auth/node';
import pg from 'pg';
import postgres from 'postgres';
import {createHmac,timingSafeEqual} from 'node:crypto';
const origin=process.env.SIGST_PUBLIC_ORIGIN;
const secret=process.env.SIGST_JWT_SECRET;
if(!origin||new URL(origin).origin!==origin||!origin.startsWith('https://')||!secret||secret.length<48||!process.env.BETTER_AUTH_SECRET||process.env.BETTER_AUTH_SECRET.length<48||!process.env.SIGST_AUTH_DATABASE_URL)throw Error('Configuração de autenticação local incompleta.');
const pool=new pg.Pool({connectionString:process.env.SIGST_AUTH_DATABASE_URL,max:5,options:'-c search_path=neon_auth',connectionTimeoutMillis:5000});
export async function sendCode({email,otp,type}){
 if(!process.env.RESEND_API_KEY||!process.env.CTIS_EMAIL_FROM)throw Error('Serviço de e-mail não configurado.');
 const res=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:process.env.CTIS_EMAIL_FROM,to:[email],subject:'SIGST | Código de segurança',text:'Seu código de segurança do SIGST: '+otp+'. Válido por 5 minutos. Não compartilhe o código. Se não solicitou, ignore a mensagem.'}),signal:AbortSignal.timeout(10000)});
 if(!res.ok)throw Error('Falha ao enviar código de segurança.');
}
const auth=betterAuth({baseURL:origin,basePath:'/api/auth',secret:process.env.BETTER_AUTH_SECRET,database:pool,trustedOrigins:[origin],
 emailAndPassword:{enabled:true,minPasswordLength:6,maxPasswordLength:128,revokeSessionsOnPasswordReset:true},
 advanced:{useSecureCookies:true,database:{generateId:'uuid'},ipAddress:{ipAddressHeaders:['x-real-ip']}},
 session:{expiresIn:86400*7,updateAge:86400,cookieCache:{enabled:false}},
 rateLimit:{enabled:true,window:60,max:100,storage:'database',customRules:{'/sign-in/email':{window:60,max:8},'/sign-up/email':{window:60,max:4},'/email-otp/request-password-reset':{window:60,max:3},'/email-otp/reset-password':{window:60,max:5}}},
 plugins:[admin(),emailOTP({otpLength:6,expiresIn:300,allowedAttempts:5,storeOTP:'hashed',sendVerificationOTP:sendCode})]});
export async function identity(req){
 const s=await auth.api.getSession({headers:fromNodeHeaders(req.headers)});
 if(!s?.user?.id)return null;
 const r=await pool.query('select id,coalesce(banned,false) as banned from neon_auth."user" where id=$1',[s.user.id]);
 return r.rows.length&&!r.rows[0].banned?s.user:null;
}
export function issueToken(user){
 const iat=Math.floor(Date.now()/1000),header=Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url'),payload=Buffer.from(JSON.stringify({sub:user.id,role:'authenticated',iat,exp:iat+90})).toString('base64url'),value=header+'.'+payload;
 return value+'.'+createHmac('sha256',secret).update(value).digest('base64url');
}
export function tokenMatches(token,user){
 try{
  const parts=token.split('.');if(parts.length!==3)return false;
  const [h,p,sig]=parts,header=JSON.parse(Buffer.from(h,'base64url')),payload=JSON.parse(Buffer.from(p,'base64url'));
  const expected=createHmac('sha256',secret).update(h+'.'+p).digest(),got=Buffer.from(sig,'base64url'),now=Math.floor(Date.now()/1000);
  return got.length===expected.length&&timingSafeEqual(got,expected)&&header.alg==='HS256'&&payload.role==='authenticated'&&payload.sub===user.id&&Number.isInteger(payload.exp)&&payload.exp>now&&payload.exp<=now+100;
 }catch{return false}
}
export async function ready(){
 try{const r=await pool.query("select exists(select 1 from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname='profiles') as profiles, exists(select 1 from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname='stock_items') as stock, exists(select 1 from neon_auth.\"user\") as users, exists(select 1 from neon_auth.migration_state where id=1 and ready) as restored");return r.rows[0].profiles&&r.rows[0].stock&&r.rows[0].users&&r.rows[0].restored}catch{return false}
}
async function audit(route,status,uid){
 if(!['sign-in/email','sign-out'].includes(route)||!process.env.CTIS_MAIL_DATABASE_URL)return;
 const action=status>=500?'Falha no serviço de autenticação':route==='sign-out'?(status<400?'Logout':null):status<400?'Login aceito':'Login recusado';if(!action)return;
 const sql=postgres(process.env.CTIS_MAIL_DATABASE_URL,{max:1,connect_timeout:2,idle_timeout:2,ssl:false});
 try{await sql`select private.record_auth_event(${action}::text,${status}::integer,${uid||null}::text)`}catch{console.warn('SIGST: auditoria de autenticação indisponível')}finally{await sql.end({timeout:1}).catch(()=>{})}
}
const routes=new Map([['get-session','GET'],['token','GET'],['sign-in/email','POST'],['sign-up/email','POST'],['sign-out','POST'],['email-otp/request-password-reset','POST'],['email-otp/reset-password','POST'],['email-otp/send-verification-otp','POST'],['email-otp/verify-email','POST']]);
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');
 const route=req.query.route,method=req.method;
 if(routes.get(route)!==method)return res.status(404).json({message:'Rota indisponível.'});
 if((req.headers.origin&&req.headers.origin!==origin)||req.headers['sec-fetch-site']==='cross-site'||(method==='POST'&&req.headers.origin!==origin))return res.status(403).json({message:'Origem não autorizada.'});
 if(!await ready())return res.status(503).json({message:'Banco SIGST ainda não homologado.'});
 if(route==='token'){const user=await identity(req);return user?res.status(200).json({token:issueToken(user)}):res.status(401).json({message:'Autenticação necessária.'})}
 const headers=fromNodeHeaders(req.headers);headers.delete('content-length');headers.delete('connection');headers.delete('transfer-encoding');
 const response=await auth.handler(new Request(origin+'/api/auth/'+route,{method,headers,...(method==='POST'?{body:JSON.stringify(req.body||{})}:{})}));
 const content=await response.text();let uid=null;try{uid=JSON.parse(content)?.user?.id||null}catch{}
 await audit(route,response.status,uid);
 const cookies=response.headers.getSetCookie();if(cookies.length)res.setHeader('Set-Cookie',cookies);
 for(const key of ['content-type','x-retry-after','retry-after']){const v=response.headers.get(key);if(v)res.setHeader(key,v)}
 return res.status(response.status).send(content);
}

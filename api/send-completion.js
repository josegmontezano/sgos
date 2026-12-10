import postgres from 'postgres';
import {timingSafeEqual} from 'node:crypto';
const originList=new Set(['https://sigst.vercel.app','https://sgos-eta.vercel.app','https://sgos-josegmontezano.vercel.app']);

if(process.env.SIGST_PUBLIC_ORIGIN){const u=new URL(process.env.SIGST_PUBLIC_ORIGIN);if(u.protocol!=='https:'||u.origin!==process.env.SIGST_PUBLIC_ORIGIN)throw Error('SIGST_PUBLIC_ORIGIN deve ser uma origem HTTPS exata, sem barra final');originList.add(u.origin)}
const authBase='https://ep-lucky-lake-b6fhroyi.neonauth.c-2.sa-east-1.aws.neon.tech/sgos/auth';
const dataBase='https://ep-lucky-lake-b6fhroyi.apirest.c-2.sa-east-1.aws.neon.tech/sgos/rest/v1';
const officialUrl=process.env.SIGST_PUBLIC_ORIGIN||'https://sigst.vercel.app';
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
function sameSecret(a,b){const x=Buffer.from(a||''),y=Buffer.from(b||'');return y.length>0&&x.length===y.length&&timingSafeEqual(x,y)}
async function authorized(req,orderId){
 const origin='https://'+String(req.headers.host||'').toLowerCase();
 if(!originList.has(origin)||req.headers.origin!==origin||!req.headers.cookie)return false;
 const r=await fetch(authBase+'/token',{headers:{Cookie:req.headers.cookie,Origin:origin,Referer:origin+'/',Accept:'application/json'},cache:'no-store',signal:AbortSignal.timeout(8000)});
 if(!r.ok)return false;
 const tokenResponse=await r.json(),token=tokenResponse.token||tokenResponse.data?.token;
 if(typeof token!=='string')return false;
 const x=await fetch(dataBase+'/orders?select=id,status&id=eq.'+encodeURIComponent(orderId),{headers:{Authorization:'Bearer '+token,Accept:'application/json'},cache:'no-store',signal:AbortSignal.timeout(8000)});
 if(!x.ok)return false;
 const rows=await x.json();return Array.isArray(rows)&&rows.some(o=>o.id===orderId&&o.status==='Concluída');
}
async function deliver(sql,orderId){
 const [q]=await sql`select * from private.claim_completion_email(${orderId}::uuid)`;
 if(!q)return 'empty';
 let ok=false,providerId=null,failure='Falha no envio';
 try{
 const date=new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Sao_Paulo'}).format(new Date(q.closed_at));
 const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'ctis-completion-'+q.id},body:JSON.stringify({from:process.env.CTIS_EMAIL_FROM,to:[q.recipient],subject:'SIGST – Saúde Meriti | Chamado concluído: '+q.protocol,text:['Olá,','Seu chamado foi concluído pela equipe responsável.','Protocolo: '+q.protocol,'Serviço: '+q.category,'Unidade: '+q.unit,'Conclusão: '+date,'Situação: Concluída','Consulte o histórico da ordem no SIGST: '+officialUrl,'','Sistema Integrado de Gestão de Serviços Tecnológicos','Secretaria Municipal de Saúde de São João de Meriti'].join('\n')}),signal:AbortSignal.timeout(10000)});
 const result=await r.json().catch(()=>({}));ok=r.ok&&typeof result.id==='string';providerId=ok?result.id:null;failure=ok?null:'Provedor retornou HTTP '+r.status;
 }catch{failure='Falha na comunicação com o provedor'}
 const [saved]=await sql`select private.finish_completion_email(${q.id}::uuid,${q.lease_token}::uuid,${ok}::boolean,${providerId}::text,${failure}::text) as recorded`;
 return ok&&saved?.recorded?'sent':'pending';
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 const isCron=req.method==='GET';
 if(isCron){if(!sameSecret(req.headers.authorization,'Bearer '+(process.env.CRON_SECRET||''))||!process.env.CRON_SECRET)return res.status(401).json({state:'unauthorized'})}
 else if(req.method!=='POST')return res.status(405).json({state:'method_not_allowed'});
 const orderId=isCron?null:req.body?.order_id;
 try{
 if(!isCron&&(!uuid.test(orderId||'')||!(await authorized(req,orderId))))return res.status(403).json({state:'unauthorized'});
 if(!process.env.CTIS_MAIL_DATABASE_URL||!process.env.RESEND_API_KEY||!process.env.CTIS_EMAIL_FROM)return res.status(202).json({state:'pending',reason:'email_provider_not_configured'});
 const sql=postgres(process.env.CTIS_MAIL_DATABASE_URL,{max:1,connect_timeout:8,idle_timeout:5,prepare:false,ssl:'require'});
 try{if(!isCron){const state=await deliver(sql,orderId);return res.status(200).json({state:state==='empty'?'pending':state})}
 let sent=0,attempted=0;for(let i=0;i<5;i++){const state=await deliver(sql,null);if(state==='empty')break;attempted++;if(state==='sent')sent++}return res.status(200).json({state:'processed',sent,attempted});
 }finally{await sql.end({timeout:2})}
 }catch{return res.status(202).json({state:'pending',reason:'retry_required'})}
}

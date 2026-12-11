import postgres from 'postgres';
import {sendGoogleMail,googleMailConfigured} from './google-mail.js';
import {identity,issueToken,ready} from './local-auth.js';
const originList=new Set([process.env.SIGST_PUBLIC_ORIGIN]);
const dataBase='http://rest:3000';
const officialUrl=process.env.SIGST_PUBLIC_ORIGIN;
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
async function authorized(req,orderId){
 const origin='https://'+String(req.headers.host||'').toLowerCase();
 if(!originList.has(origin)||req.headers.origin!==origin||!req.headers.cookie)return false;
 const user=await identity(req);if(!user)return false;const token=issueToken(user);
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
 const provider=await sendGoogleMail({to:q.recipient,subject:'SIGST – Saúde Meriti | Chamado concluído: '+q.protocol,text:['Olá,','Seu chamado foi concluído pela equipe responsável.','Protocolo: '+q.protocol,'Serviço: '+q.category,'Unidade: '+q.unit,'Conclusão: '+date,'Situação: Concluída','Consulte o histórico da ordem no SIGST: '+officialUrl,'','Sistema Integrado de Gestão de Serviços Tecnológicos','Secretaria Municipal de Saúde de São João de Meriti'].join('\n'),messageId:'<sigst-completion-'+q.id+'@'+new URL(officialUrl).hostname+'>'});
 ok=true;providerId=provider;failure=null;
 }catch{failure='Falha na comunicação com o provedor'}
 const [saved]=await sql`select private.finish_completion_email(${q.id}::uuid,${q.lease_token}::uuid,${ok}::boolean,${providerId}::text,${failure}::text) as recorded`;
 return ok&&saved?.recorded?'sent':'pending';
}
// The SQL lease prevents concurrent claims. SMTP cannot guarantee exactly-once
// delivery if the provider accepts a message but the DB acknowledgement fails.
const enabled=()=>process.env.SIGST_MAIL_WORKER_ENABLED==='true'&&googleMailConfigured()&&!!process.env.CTIS_MAIL_DATABASE_URL;
let busy=false;
async function processQueue(orderId=null){
 if(!enabled()||!await ready())return {state:'pending',reason:'mail_worker_disabled_or_not_ready'};
 if(busy)return {state:'pending',reason:'worker_busy'};
 busy=true;
 let sql;
 try{
 sql=postgres(process.env.CTIS_MAIL_DATABASE_URL,{max:1,connect_timeout:8,idle_timeout:5,prepare:false,ssl:false});
 if(orderId){const state=await deliver(sql,orderId);return {state:state==='empty'?'pending':state}}
 let sent=0,attempted=0;
 for(let i=0;i<5;i++){const state=await deliver(sql,null);if(state==='empty')break;attempted++;if(state==='sent')sent++}
 return {state:'processed',sent,attempted};
 }catch{return {state:'pending',reason:'retry_required'}}
 finally{try{if(sql)await sql.end({timeout:2})}catch{}busy=false}
}
export function startMailWorker(){
 if(!enabled()){console.info('SIGST: fila de e-mail desativada ou SMTP não configurado.');return ()=>{}}
 const tick=()=>processQueue().catch(()=>console.warn('SIGST: fila temporariamente indisponível.'));
 const timer=setInterval(tick,60000);timer.unref();
 return ()=>clearInterval(timer);
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST')return res.status(405).json({state:'method_not_allowed'});
 try{const orderId=req.body?.order_id;if(!uuid.test(orderId||'')||!await authorized(req,orderId))return res.status(403).json({state:'unauthorized'});
 // The permanent worker handles all sends; a request never waits for SMTP.
 return res.status(202).json({state:'pending',reason:enabled()?'queued':'mail_worker_disabled'});
 }catch{return res.status(202).json({state:'pending',reason:'retry_required'})}
}

// Only imported by the server. Never bundle into public/app.js.
import nodemailer from 'nodemailer';
let transport;
const user=()=>String(process.env.GOOGLE_SMTP_USER||'').trim();
const password=()=>String(process.env.GOOGLE_APP_PASSWORD||'').replace(/\s/g,'');
export function googleMailConfigured(){return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user())&&/^[A-Za-z0-9]{16}$/.test(password())}
function smtp(){
 if(!googleMailConfigured())throw Error('SMTP Google não configurado.');
 if(!transport)transport=nodemailer.createTransport({
  host:'smtp.gmail.com',port:465,secure:true,
  auth:{user:user(),pass:password()},
  connectionTimeout:10000,greetingTimeout:10000,socketTimeout:20000,
  tls:{minVersion:'TLSv1.2',rejectUnauthorized:true},
  logger:false,debug:false
 });
 return transport;
}
export async function verifyGoogleMail(){await smtp().verify();return true}
export async function sendGoogleMail({to,subject,text,messageId}){
 if(typeof to!=='string'||!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(to))throw Error('Destinatário inválido.');
 const result=await smtp().sendMail({from:{name:'SIGST – Saúde Meriti',address:user()},to:{address:to,name:''},subject,text,...(messageId?{messageId}:{})});
 if(!Array.isArray(result.accepted)||!result.accepted.length)throw Error('Mensagem não aceita pelo SMTP.');
 return result.messageId||'SMTP accepted';
}

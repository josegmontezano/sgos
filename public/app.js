import {createAuthClient} from '@neon/auth';
import {NEON_DATA_URL} from './config.js';
const authClient=createAuthClient(window.location.origin+'/api/auth');
const $=id=>document.getElementById(id), root=$('app');
const brandLogo='<img class="municipal-logo" src="/logo-sjm.webp" alt="Prefeitura de São João de Meriti — Rumo a uma nova história" width="320" height="123">';
const glyphs={home:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',new:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M12 8v8m-4-4h8"/>',mine:'<path d="M9 5H5v16h14V5h-4"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="m8 13 2 2 5-5"/>',sector:'<rect x="3" y="3" width="7" height="6" rx="1"/><rect x="14" y="15" width="7" height="6" rx="1"/><path d="M6.5 9v9H14m0-12h7m-3.5-3v6"/>',agenda:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h4m-4 3h7"/>',team:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-3a6 6 0 0 1 12 0v3m2-15a3 3 0 0 1 0 6m1 3c2 1 3 2 3 5"/>',logout:'<path d="M10 3H4v18h6m4-14 5 5-5 5m5-5H9"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>',check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',alert:'<path d="m12 3 10 18H2zM12 9v4m0 4h.01"/>',arrow:'<path d="m9 18 6-6-6-6"/>',lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'};
Object.assign(glyphs,{menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',protocols:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 12h8m-8 4h8"/>',services:'<path d="m12 3 9 5-9 5-9-5zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',reports:'<path d="M4 3v18h17M8 16v-4m5 4V8m5 8V5"/>',pie:'<path d="M11 3a9 9 0 1 0 10 10H11zM14 2v8h8a9 9 0 0 0-8-8z"/>',eye:'<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.5"/>',pin:'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="2.5"/>',left:'<path d="m15 18-6-6 6-6"/>',building:'<path d="M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6M8 11h1m6 0h1M12 2v2"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 4m0 4h.01"/>'});
const iconSvg=name=>'<svg class="ui-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(glyphs[name]||glyphs.mine)+'</svg>';
function decorateAuth(){
 root.className='';
 const section=root.querySelector('.login');if(!section)return;
 const frame=document.createElement('div');frame.className='auth-layout';
 const brand=document.createElement('div');brand.className='auth-brand';
 brand.innerHTML='<div class="auth-brand-inner"><div class="auth-logo-card">'+brandLogo+'</div><div class="eyebrow">GESTÃO MUNICIPAL</div><h2>Central de<br>serviços municipais</h2><p>Organize solicitações, acompanhe os atendimentos e fortaleça a comunicação entre unidades e setores.</p><div class="auth-services"><span>Dados e Informações</span><span>Tecnologia da Informação</span></div><div class="auth-bottom">São João de Meriti · Sistema de Gestão de Ordens de Serviço</div></div>';
 const right=document.createElement('div');right.className='auth-content';
 const mobile=document.createElement('div');mobile.className='auth-mobile-logo';mobile.innerHTML=brandLogo;right.append(mobile);
 const foot=document.createElement('div');foot.className='auth-foot';foot.innerHTML=iconSvg('lock')+'<span>Acesso restrito a usuários autorizados</span>';
 section.querySelector('h1')?.classList.add('auth-title');
 right.append(section,foot);frame.append(brand,right);root.replaceChildren(frame);
}

const catalog={'Dados e Informações':['CNES','Produção','PEC — Treinamento','PEC — Inconsistência'],'TI':['Rede de internet — Queda','Rede de internet — Instabilidade','Rede de internet — Lentidão','Infraestrutura de rede','Problemas nos computadores']};
const sectors=Object.keys(catalog), states=['Aberta','Em análise','Agendada','Em execução','Aguardando retorno','Aguardando material','Concluída','Cancelada'], priorities=['Baixa','Normal','Alta','Urgente'], routines=['','Visita única','Diária','Semanal','Quinzenal','Mensal','Conforme necessidade'];
const titles={home:'Dashboard',new:'Nova ordem de serviço',mine:'Minhas ordens',protocols:'Protocolos',sector:'Ordens por setor',agenda:'Agenda e rotinas',services:'Serviços',reports:'Relatórios',team:'Usuários e permissões'};
let dashboardDays=30,tablePage=0,navCollapsed=false,navMobile=false,remoteSearch='',dashboardTruncated=false;
const dayKey=v=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(v));
const dayList=n=>{const today=dayKey(Date.now());const base=new Date(today+'T12:00:00Z');return Array.from({length:n},(_,i)=>new Date(base.getTime()-(n-1-i)*86400000).toISOString().slice(0,10))};
const nf=n=>Number(n).toLocaleString('pt-BR');
const statusClass=o=>o.status==='Concluída'?'success':o.status==='Cancelada'?'muted':late(o)?'danger':o.status==='Agendada'?'blue':'pending';
const statusLabel=o=>late(o)?'Atrasada':o.status;
const searchMatch=(o,q)=>[protocol(o),o.title,o.unit,o.location,o.category,codeOf(o),systemOf(o),o.requester_name,o.sector].join(' ').toLocaleLowerCase('pt-BR').includes(q.toLocaleLowerCase('pt-BR'));
let session=null,profile=null,orders=[],page='home',selected=null,message='',good=false,filter={search:'',sector:'',status:'',month:''},more=false,offset=0;
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=v=>v?new Date(v).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Sao_Paulo'}):'Não definido';
const localDate=v=>v?new Date(new Date(v).getTime()-3*3600000).toISOString().slice(0,16):'';
const protocol=o=>o.protocol_code||'OS-'+String(o.protocol).padStart(6,'0');
const serviceMeta={'CNES':['DI-CNES','CNES'],'Produção':['DI-PROD','Produção assistencial'],'PEC — Treinamento':['DI-PEC-TRE','e-SUS APS / PEC'],'PEC — Inconsistência':['DI-PEC-INC','e-SUS APS / PEC'],'Rede de internet — Queda':['TI-NET-QUE','Rede de internet'],'Rede de internet — Instabilidade':['TI-NET-INS','Rede de internet'],'Rede de internet — Lentidão':['TI-NET-LEN','Rede de internet'],'Infraestrutura de rede':['TI-INF-RED','Infraestrutura de rede'],'Problemas nos computadores':['TI-COMP','Computadores']};
const codeOf=o=>o.service_code||serviceMeta[o.category]?.[0]||'';
const systemOf=o=>o.target_system||serviceMeta[o.category]?.[1]||'';
const opts=(a,v='')=>a.map(x=>'<option value="'+e(x)+'" '+(x===v?'selected':'')+'>'+e(x||'Não definida')+'</option>').join('');
const closed=o=>['Concluída','Cancelada'].includes(o.status),late=o=>!closed(o)&&o.next_visit&&new Date(o.next_visit)<new Date();
const staff=()=>['staff','admin'].includes(profile?.role),admin=()=>profile?.role==='admin';
const accessType=m=>m.role==='admin'?'Administrador geral':m.role==='requester'?'Gestor de Unidade':m.role==='staff'?(m.sector==='TI'?'Gestão de TI':'Gestão de Dados'):'';
const accessOptions=['Gestor de Unidade','Gestão de TI','Gestão de Dados'];
const visibleSectors=()=>profile?.role==='staff'?[profile.sector]:sectors;
const visibleCatalog=()=>Object.entries(catalog).filter(([s])=>visibleSectors().includes(s));
const scopeText=()=>admin()?'Todos os setores e unidades':profile?.role==='requester'?'Unidade: '+(profile.unit||'Não vinculada'):'Setor: '+(profile.sector||'Não vinculado');

const notice=()=>message?'<div class="message '+(good?'ok':'')+'" role="status">'+e(message)+'</div>':'';
function notify(m,ok=false){message=m;good=ok;if($('notice'))$('notice').innerHTML=notice()}
async function restoreSession(){const r=await authClient.getSession();if(r.error)throw Error(r.error.message||'Não foi possível verificar a sessão.');session=r.data?.user?r.data:null;return session}
async function request(path,{method='GET',body,prefer}={}){
 const jwtResponse=await fetch('/api/auth/token',{method:'GET',credentials:'same-origin',cache:'no-store',headers:{Accept:'application/json'}});
 const jwtData=await jwtResponse.json().catch(()=>null);
 const jwt=jwtData?.token||jwtData?.data?.token;
 if(!jwtResponse.ok||typeof jwt!=='string'||jwt.split('.').length!==3){
   if(jwtResponse.status===401||jwtResponse.status===403)throw Error('A sessão não foi reconhecida. Saia e entre novamente.');
   throw Error('Não foi possível obter o token de acesso (HTTP '+jwtResponse.status+').');
 }
 const headers={Authorization:'Bearer '+jwt,'Content-Type':'application/json'};
 if(prefer)headers.Prefer=prefer;
 const r=await fetch(NEON_DATA_URL+path.replace(/^\/rest\/v1/,''),{method,headers,...(body!==undefined?{body:JSON.stringify(body)}:{})});
 const raw=await r.text();let result;try{result=raw?JSON.parse(raw):null}catch{result=raw}
 if(!r.ok)throw Error(result?.message||'Falha na comunicação ('+r.status+').');
 return result;
}
async function getProfile(){await request('/rest/v1/rpc/ensure_profile',{method:'POST',body:{}});const rows=await request('/rest/v1/profiles?select=*&id=eq.'+encodeURIComponent(session.user.id));profile=rows[0]||null}
async function load(append=false){
 if(!append)offset=0;
 const params=new URLSearchParams({select:'*',order:'created_at.desc,id.desc',limit:'100'});
 if(page==='mine'&&profile.role!=='requester')params.set('requester','eq.'+profile.id);
 if(profile.role==='staff')params.set('sector','eq.'+profile.sector);
 if(page==='home')params.set('created_at','gte.'+dayList(dashboardDays)[0]+'T00:00:00-03:00');
 if(remoteSearch&&page==='protocols'){
   // PostgREST quoted values: search across all authorized records, not just current page.
   const escaped=remoteSearch.replace(/\\/g,'\\\\').replace(/"/g,'\\"').replace(/[%_*]/g,' ');
   const pattern='"%'+escaped+'%"';
   params.set('or','('+['protocol_code','title','unit','location','category','service_code','target_system','requester_name','sector'].map(k=>k+'.ilike.'+pattern).join(',')+')');
 }
 const fetchPage=async()=>{params.set('offset',String(offset));return request('/rest/v1/orders?'+params.toString())};
 let data=await fetchPage();
 orders=append?[...orders,...data]:data;offset+=data.length;more=data.length===100;
 if(page==='home'){
  while(more&&offset<3000){data=await fetchPage();orders.push(...data);offset+=data.length;more=data.length===100}
  dashboardTruncated=more;
 }
}
function resetPassword(email='',sent=false){
 root.innerHTML='<section class="panel login"><h1>SGOS</h1><h2>Definir ou recuperar senha</h2><p>Confirme o acesso ao seu e-mail por código de segurança.</p><div id="notice">'+notice()+'</div><form id="resetForm" class="fields"><label class="wide">E-mail<input name="email" type="email" required autocomplete="email" value="'+e(email)+'" '+(sent?'readonly':'')+'></label>'+(sent?'<label class="wide">Código recebido<input name="otp" required inputmode="numeric" autocomplete="one-time-code"></label><label class="wide">Nova senha<input name="password" type="password" minlength="12" required autocomplete="new-password"></label>':'')+'<div class="wide"><button>'+(sent?'Definir senha':'Enviar código')+'</button></div></form><p><button id="backLogin" class="secondary">Voltar ao login</button>'+(sent?' <button id="resendCode" class="secondary">Solicitar outro código</button>':'')+'</p></section>';
 decorateAuth();
 $('backLogin').onclick=()=>{message='';login()};
 if(sent)$('resendCode').onclick=()=>{message='';resetPassword(email,false)};
 $('resetForm').onsubmit=async ev=>{ev.preventDefault();const b=ev.submitter;b.disabled=true;const f=Object.fromEntries(new FormData(ev.target));try{
 const r=sent?await authClient.emailOtp.resetPassword({email:f.email,otp:f.otp,password:f.password}):await authClient.emailOtp.requestPasswordReset({email:f.email});
 if(r.error)throw Error(r.error.message||'Não foi possível concluir.');
 if(sent){message='Senha definida. Entre com suas novas credenciais.';good=true;login()}else{message='Se o endereço estiver cadastrado, você receberá um código por e-mail.';good=true;resetPassword(f.email,true)}
 }catch(x){notify(x.message||'Não foi possível concluir.');b.disabled=false}};
}
function login(signup=false){
 root.innerHTML='<section class="panel login"><h1>SGOS</h1><h2>Sistema de Gestão de Ordens de Serviço</h2><p>Acesso individual à central de atendimento.</p><div id="notice">'+notice()+'</div><form id="auth" class="fields">'+(signup?'<label class="wide">Nome completo<input name="name" required maxlength="200" autocomplete="name"></label>':'')+'<label class="wide">E-mail<input name="email" type="email" required autocomplete="email"></label><label class="wide">Senha<input type="password" name="password" minlength="8" required autocomplete="'+(signup?'new-password':'current-password')+'"></label><div class="wide"><button>'+(signup?'Solicitar cadastro':'Entrar')+'</button></div></form><p><button id="switch" class="secondary">'+(signup?'Já tenho cadastro':'Solicitar acesso')+'</button></p><p class="muted">O administrador aprova os cadastros e define as permissões. Não registre dados de pacientes.</p></section>';
 decorateAuth();
 $('switch').onclick=()=>{message='';login(!signup)};
 if(!signup){const reset=document.createElement('button');reset.type='button';reset.className='secondary';reset.textContent='Definir / recuperar senha';reset.onclick=()=>{const email=$('auth').elements.email.value;message='';resetPassword(email)};$('switch').parentElement.append(' ',reset)}
 $('auth').onsubmit=async ev=>{
  ev.preventDefault();const b=ev.submitter;b.disabled=true;const f=Object.fromEntries(new FormData(ev.target));
  try{
   const r=signup?await authClient.signUp.email({email:f.email,password:f.password,name:f.name}):await authClient.signIn.email({email:f.email,password:f.password});
   if(r.error)throw Error(r.error.message||'Não foi possível autenticar.');
   await restoreSession();
   if(session)await initialize();else{message=signup?'Cadastro solicitado. Entre com suas credenciais e aguarde aprovação.':'Não foi possível confirmar a sessão após o login. Tente novamente.';good=signup;login()}
  }catch(x){notify(x.message);b.disabled=false}
 };
}
async function logout(){try{const r=await authClient.signOut();if(r.error)throw Error(r.error.message)}catch(x){notify(x.message);return}session=null;profile=null;orders=[];message='';login()}
function shell(html){
 const pages=['home','new','mine','protocols',...(staff()?['sector','agenda']:[]),'services','reports',...(admin()?['team']:[])];
 const navLabel=p=>p==='mine'&&profile.role==='requester'?'Ordens da minha unidade':titles[p];
 const navItem=p=>'<button data-page="'+p+'" title="'+navLabel(p)+'" class="'+(page===p?'active':'')+'" '+(page===p?'aria-current="page"':'')+'>'+iconSvg(p)+'<span>'+navLabel(p)+'</span></button>';
 const initials=String(profile.name||'SGOS').trim().split(/\s+/).slice(0,2).map(n=>n[0]||'').join('').toUpperCase();
 root.className='app-shell'+(navCollapsed?' nav-collapsed':'')+(navMobile?' nav-mobile-open':'');
 root.innerHTML='<aside><div class="sidebar-brand"><div class="sidebar-monogram">SG</div><div class="sidebar-name"><h2>SGOS</h2><p>Sistema de Gestão<br>de Ordens de Serviço</p></div></div><div class="nav-caption">MENU PRINCIPAL</div><nav>'+pages.map(navItem).join('')+'</nav><footer><div class="municipal-footer">'+iconSvg('building')+'<div><b>Prefeitura de São João de Meriti</b><span>Gestão municipal de serviços</span></div></div><div class="cityline" aria-hidden="true"><svg viewBox="0 0 250 68" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M0 66h250M8 66V28h20v38M13 35h5m-5 10h5m-5 10h5M37 66V43l17-15 17 15v23M45 66V51h17v15M80 66V16h26v50M86 23h6m5 0h4m-15 12h6m5 0h4m-15 12h6m5 0h4M116 66V39h28v27M122 45h5m7 0h5m-17 10h5m7 0h5M151 66V26l19-10 18 10v40M159 35h6m10 0h6m-22 11h6m10 0h6M200 66V35h20v31M230 66V42m-9 0c-7-9 0-20 9-20s16 11 9 20z"/></svg></div><div class="sidebar-stripe"></div><span class="version">SGOS · v1.4.2</span></footer></aside><button class="nav-overlay" id="navOverlay" aria-label="Fechar menu"></button><main><header class="topbar"><div class="topbar-brand"><button id="toggleNav" class="icon-button secondary" title="Alternar menu" aria-label="Alternar menu" aria-expanded="'+(!navCollapsed)+'">'+iconSvg('menu')+'</button><div class="header-municipal">'+brandLogo+'</div></div><form id="globalSearchForm" class="global-search"><div>'+iconSvg('search')+'<input id="globalSearch" name="q" aria-label="Pesquisar protocolos" placeholder="Pesquisar protocolo, unidade ou serviço..." maxlength="100" value="'+e(page==='protocols'?remoteSearch:'')+'"><kbd>Ctrl K</kbd></div></form><div class="header-actions"><button id="help" class="icon-button secondary" aria-label="Ajuda" title="Ajuda">'+iconSvg('help')+'</button><div class="user-card"><div class="avatar">'+e(initials)+'</div><div><b>'+e(profile.name)+'</b><span>' +e(accessType(profile))+' · '+e(scopeText())+'</span></div></div><button id="logout" class="secondary" title="Sair">'+iconSvg('logout')+'<span>Sair</span></button></div></header><div class="workspace"><div class="workspace-title"><div><div class="eyebrow">GESTÃO MUNICIPAL / SGOS</div><h1>'+(selected?'Detalhes da ordem':navLabel(page))+'</h1></div></div><div id="notice">'+notice()+'</div>'+html+'<div class="page-footer no-print"><span>SGOS · São João de Meriti</span><span>Gestão de Ordens de Serviço</span></div></div></main>';
 root.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>navigate(b.dataset.page));$('logout').onclick=logout;
 $('toggleNav').onclick=()=>{if(window.innerWidth<=800){navMobile=!navMobile;root.classList.toggle('nav-mobile-open',navMobile)}else{navCollapsed=!navCollapsed;root.classList.toggle('nav-collapsed',navCollapsed)}$('toggleNav').setAttribute('aria-expanded',String(window.innerWidth<=800?navMobile:!navCollapsed))};
 $('navOverlay').onclick=()=>{navMobile=false;root.classList.remove('nav-mobile-open')};
 $('globalSearchForm').onsubmit=async ev=>{ev.preventDefault();const q=$('globalSearch').value.trim();await navigate('protocols',q)};
 document.onkeydown=ev=>{if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==='k'&&$('globalSearch')){ev.preventDefault();$('globalSearch').focus()}if(ev.key==='Escape'&&navMobile){navMobile=false;root.classList.remove('nav-mobile-open')}};
 $('help').onclick=()=>notify('Use Nova ordem de serviço para registrar uma demanda. Consulte Protocolos para pesquisar os registros, Agenda para acompanhar visitas e Serviços para consultar os códigos.',true);
}

async function navigate(p,q=''){page=p;selected=null;message='';navMobile=false;remoteSearch=p==='protocols'?String(q||'').trim():'';tablePage=0;filter={search:remoteSearch,sector:'',status:'',month:''};try{if(['home','mine','sector','agenda','protocols','reports'].includes(p))await load();await render()}catch(x){notify(x.message)}}

function listHTML(items){return items.length?items.map(o=>'<article class="order"><div><span class="muted">'+e(protocol(o))+' · '+fmt(o.created_at)+'</span><h3>'+e(o.title)+'</h3><div>'+e(o.unit)+' · '+e(o.category)+'</div><div class="muted">'+e(codeOf(o))+' · '+e(systemOf(o))+'</div><span class="tag">'+e(o.sector)+'</span><span class="tag">'+e(o.status)+'</span><span class="tag '+(o.priority==='Urgente'?'urgent':'')+'">'+e(o.priority)+'</span>'+(late(o)?'<span class="late"> Atrasada</span>':'')+(o.next_visit?'<p class="muted">Acompanhamento: '+fmt(o.next_visit)+' · '+e(o.routine)+'</p>':'')+'</div><button class="secondary" data-order="'+e(o.id)+'">Abrir</button></article>').join(''):'<div class="empty-state">'+iconSvg('mine')+'<b>Nenhuma ordem encontrada</b><span>Os registros disponíveis aparecerão aqui.</span></div>'}
const moreHTML=()=>more?'<button id="more" class="secondary">Carregar mais ordens</button>':'';
function wire(){root.querySelectorAll('[data-order]').forEach(b=>b.onclick=async()=>{selected=b.dataset.order;try{await render()}catch(x){notify(x.message)}});if($('more'))$('more').onclick=async()=>{try{await load(true);await render()}catch(x){notify(x.message)}}}
function statusPill(o){return '<span class="status-pill '+statusClass(o)+'">'+iconSvg(o.status==='Concluída'?'check':late(o)?'alert':'clock')+e(statusLabel(o))+'</span>'}
function protocolTable(items,{agenda=false}={}){
 if(!items.length)return '<div class="empty-state">'+iconSvg('protocols')+'<b>Nenhum protocolo encontrado</b><span>As ordens disponíveis aparecerão aqui.</span></div>';
 return '<div class="table-scroll"><table class="protocol-table"><thead><tr><th>Protocolo</th><th>Serviço</th><th>Solicitante</th><th>Unidade / local</th><th>Situação</th><th>'+(agenda?'Acompanhamento':'Data da solicitação')+'</th><th>Ações</th></tr></thead><tbody>'+items.map(o=>'<tr><td><button class="protocol-link" data-order="'+e(o.id)+'">'+e(protocol(o))+'</button></td><td><b>'+e(o.category)+'</b><small>'+e(codeOf(o))+' · '+e(systemOf(o))+'</small></td><td>'+e(o.requester_name||'Não informado')+'</td><td><span class="location-cell">'+iconSvg('pin')+'<span>'+e(o.unit)+(o.location?'<small>'+e(o.location)+'</small>':'')+'</span></span></td><td>'+statusPill(o)+'</td><td class="date-cell">'+fmt(agenda?o.next_visit:o.created_at)+'</td><td><button class="table-action secondary" data-order="'+e(o.id)+'" title="Abrir ordem" aria-label="Abrir '+e(protocol(o))+'">'+iconSvg('eye')+'</button></td></tr>').join('')+'</tbody></table></div>';
}
function pagination(items,size=5){
 const pages=Math.max(1,Math.ceil(items.length/size));tablePage=Math.max(0,Math.min(tablePage,pages-1));const nums=[...new Set([0,Math.max(0,tablePage-1),tablePage,Math.min(pages-1,tablePage+1),pages-1])].sort((a,b)=>a-b);
 let numbers='',last=-1;for(const n of nums){if(last>=0&&n-last>1)numbers+='<span class="page-ellipsis">…</span>';numbers+='<button data-table-page="'+n+'" class="page-button '+(n===tablePage?'active':'secondary')+'" '+(n===tablePage?'aria-current="page"':'')+'>'+nf(n+1)+'</button>';last=n}
 return '<div class="table-footer"><span>Mostrando '+(items.length?nf(tablePage*size+1):'0')+'–'+nf(Math.min((tablePage+1)*size,items.length))+' de '+nf(items.length)+' protocolos'+(more?' carregados':'')+'</span><div class="page-buttons"><button class="page-button secondary" data-table-page="'+(tablePage-1)+'" '+(tablePage===0?'disabled':'')+' aria-label="Página anterior">'+iconSvg('left')+'</button>'+numbers+'<button class="page-button secondary" data-table-page="'+(tablePage+1)+'" '+(tablePage===pages-1?'disabled':'')+' aria-label="Próxima página">'+iconSvg('arrow')+'</button></div></div>';
}
function wireTable(refresh){wire();root.querySelectorAll('[data-table-page]').forEach(b=>b.onclick=()=>{if(b.disabled)return;tablePage=Number(b.dataset.tablePage);refresh()})}
function trendChart(items){
 const days=dayList(dashboardDays),counts=new Map(days.map(d=>[d,0]));for(const o of items){const key=dayKey(o.created_at);if(counts.has(key))counts.set(key,counts.get(key)+1)}
 const values=days.map(d=>counts.get(d)),peak=Math.max(1,...values),step=Math.max(1,Math.ceil(peak/4)),max=step*4,W=740,H=220,L=44,R=18,T=13,B=32,iw=W-L-R,ih=H-T-B;
 const X=i=>L+i*iw/Math.max(1,values.length-1),Y=n=>T+ih*(1-n/max);
 const points=values.map((v,i)=>X(i).toFixed(1)+','+Y(v).toFixed(1)),area='M'+X(0)+','+Y(0)+' L'+points.join(' L')+' L'+X(values.length-1)+','+Y(0)+' Z';
 const grid=Array.from({length:5},(_,i)=>{const v=i*step,y=Y(v);return '<line x1="'+L+'" y1="'+y+'" x2="'+(W-R)+'" y2="'+y+'" stroke="#e1e7f1"/><text x="'+(L-9)+'" y="'+(y+4)+'" text-anchor="end">'+nf(v)+'</text>'}).join('');
 const tickIndexes=[...new Set(Array.from({length:Math.min(7,days.length)},(_,i)=>Math.round(i*(days.length-1)/Math.max(1,Math.min(7,days.length)-1))))];
 const ticks=tickIndexes.map(i=>'<text x="'+X(i)+'" y="'+(H-9)+'" text-anchor="'+(i===0?'start':i===days.length-1?'end':'middle')+'">'+days[i].slice(8)+'/'+days[i].slice(5,7)+'</text>').join('');
 return '<svg class="trend-chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Quantidade diária de ordens no período"><defs><linearGradient id="chartArea" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#287be2" stop-opacity=".42"/><stop offset="100%" stop-color="#287be2" stop-opacity=".05"/></linearGradient></defs>'+grid+'<path d="'+area+'" fill="url(#chartArea)"/><polyline points="'+points.join(' ')+'" fill="none" stroke="#0956c0" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>'+values.map((v,i)=>'<circle cx="'+X(i)+'" cy="'+Y(v)+'" r="'+(days.length>35?2:3.5)+'" fill="#fff" stroke="#0956c0" stroke-width="1.6"><title>'+days[i].slice(8)+'/'+days[i].slice(5,7)+': '+v+' ordens</title></circle>').join('')+ticks+'</svg>';
}
function dashboard(){
 const rows=orders,total=rows.length,done=rows.filter(o=>o.status==='Concluída').length,overdue=rows.filter(late).length,cancelled=rows.filter(o=>o.status==='Cancelada').length,open=total-done-overdue-cancelled;
 const pct=n=>total?Math.round(n/total*100):0;
 const cards=[['Ordens de serviço',total,'mine','blue','Total no período'],['Concluídas',done,'check','green',pct(done)+'% das ordens'],['Em andamento',open,'clock','yellow',pct(open)+'% das ordens'],['Atrasadas',overdue,'alert','red',pct(overdue)+'% das ordens']];
 const groups=[['Concluídas',done,'#0758c4'],['Em andamento',open,'#36a7e8'],['Atrasadas',overdue,'#e4a914'],['Canceladas',cancelled,'#9ba8ba']];
 let cursor=0;const stops=groups.filter(g=>g[1]>0).map(([_,n,color])=>{const start=cursor;cursor+=100*n/Math.max(1,total);return color+' '+start+'% '+cursor+'%'});const gradient=total?'conic-gradient('+stops.join(',')+')':'#e7edf5';
 const ring='<div class="donut-layout"><div class="donut" style="background:'+gradient+'" role="img" aria-label="Distribuição das ordens por situação"><div><strong>'+nf(total)+'</strong><span>OS</span></div></div><div class="donut-legend">'+groups.map(([label,n,color])=>'<div><i style="background:'+color+'"></i><span>'+label+'</span><b>'+nf(n)+' ('+pct(n)+'%)</b></div>').join('')+'</div></div>';
 const recent=()=>{const pager=pagination(rows,5);return protocolTable(rows.slice(tablePage*5,tablePage*5+5))+pager+(dashboardTruncated?'<p class="muted">Limite de 3.000 registros no painel. Escolha um período menor para obter o total completo.</p>':'')};
 shell('<div class="dashboard-intro"><p>Bem-vindo ao SGOS! '+e(scopeText())+'. Acompanhe os registros autorizados para seu perfil.</p><label class="period-control">'+iconSvg('agenda')+'<select id="dashboardPeriod" aria-label="Período do painel"><option value="7" '+(dashboardDays===7?'selected':'')+'>Últimos 7 dias</option><option value="30" '+(dashboardDays===30?'selected':'')+'>Últimos 30 dias</option><option value="90" '+(dashboardDays===90?'selected':'')+'>Últimos 90 dias</option></select></label></div><div class="stats dashboard-stats">'+cards.map(([k,n,i,color,sub])=>'<div class="stat stat-'+color+'"><div class="stat-icon">'+iconSvg(i)+'</div><div class="stat-copy"><span>'+e(k)+'</span><strong>'+nf(n)+'</strong><small>'+e(sub)+'</small></div></div>').join('')+'</div><div class="analytics-grid"><section class="panel analytics-card"><div class="chart-heading">'+iconSvg('reports')+'<div><h2>Evolução de ordens de serviço</h2><p>Quantidade de ordens abertas por dia</p></div></div>'+trendChart(rows)+'</section><section class="panel analytics-card"><div class="chart-heading">'+iconSvg('pie')+'<div><h2>Ordens por situação</h2><p>Distribuição no período selecionado</p></div></div>'+ring+'</section></div><section class="panel protocol-panel"><div class="protocol-heading"><div class="chart-heading">'+iconSvg('mine')+'<div><h2>Protocolos recentes</h2><p>Últimas ordens de serviço registradas no período</p></div></div><button data-page="new">'+iconSvg('new')+' Nova ordem de serviço</button></div><div id="recentTable">'+recent()+'</div></section>');
 const refresh=()=>{$('recentTable').innerHTML=recent();wireTable(refresh)};wireTable(refresh);
 $('dashboardPeriod').onchange=async ev=>{dashboardDays=Number(ev.target.value);tablePage=0;ev.target.disabled=true;try{await load();dashboard()}catch(x){notify(x.message);ev.target.disabled=false}};
}
function serviceCatalog(){
 shell('<section class="panel"><div class="panel-heading"><h2>Catálogo dos '+visibleCatalog().reduce((n,[,a])=>n+a.length,0)+' serviços</h2><span class="muted">Encaminhamento automático por setor</span></div><div class="service-catalog">'+visibleCatalog().map(([sector,items],i)=>'<div class="service-group"><h3>'+iconSvg('services')+e(sector)+'</h3>'+items.map(name=>'<div class="service-row"><span class="service-code">'+e(serviceMeta[name][0])+'</span><div><b>'+e(name)+'</b><small>'+e(serviceMeta[name][1])+'</small></div></div>').join('')+'</div>').join('')+'</div><button data-page="new">'+iconSvg('new')+' Abrir ordem de serviço</button></section>');
}

function newOrder(){
 shell('<section class="panel"><h2>Identificação da demanda</h2><p>O sistema gera um protocolo único e encaminha automaticamente a solicitação.</p><form id="create" class="fields"><label>Unidade / estabelecimento *<input name="unit" required maxlength="200" value="'+e(profile.unit||'')+'" '+(profile.role==='requester'&&profile.unit?'readonly':'')+'></label><label>Local específico<input name="location" maxlength="200" placeholder="Sala, setor ou endereço"></label><label class="wide">Tipo de solicitação *<select id="category" name="category" required><option value="">Selecione</option>'+visibleCatalog().map(([s,a])=>'<optgroup label="'+e(s)+'">'+opts(a)+'</optgroup>').join('')+'</select></label><div class="wide protocol-preview" id="dest">Sistema de gestão: SGOS · Selecione o tipo de serviço.</div><label>Assunto *<input name="title" required maxlength="200"></label><label>Prioridade<select name="priority">'+opts(priorities,'Normal')+'</select></label><label class="wide">Descrição da situação *<textarea name="description" required maxlength="4000" placeholder="Não inclua dados de pacientes."></textarea></label><div class="wide"><button id="submitOrder">Registrar ordem de serviço</button></div></form></section>');
 $('category').onchange=ev=>{const cat=ev.target.value,meta=serviceMeta[cat];$('dest').textContent=meta?'SGOS · '+(sectors.find(s=>catalog[s].includes(cat))||'')+' · Serviço: '+meta[0]+' · Sistema afetado: '+meta[1]:'Sistema de gestão: SGOS · Selecione o tipo de serviço.'};
 $('create').onsubmit=async ev=>{ev.preventDefault();const b=ev.submitter;b.disabled=true;try{
 const d=Object.fromEntries(new FormData(ev.target));const result=await request('/rest/v1/rpc/open_order',{method:'POST',body:{p_unit:d.unit,p_location:d.location,p_category:d.category,p_title:d.title,p_description:d.description,p_priority:d.priority}});
 const o=Array.isArray(result)?result[0]:result;if(!o?.id)throw Error('Registro sem confirmação de protocolo. Consulte Minhas ordens antes de repetir.');
 page='mine';await load();if(!orders.some(x=>x.id===o.id))orders.unshift(o);selected=o.id;message='Ordem registrada: '+protocol(o);good=true;await render();
 }catch(x){notify(x.message);b.disabled=false}};
}
function filtered(){return orders.filter(o=>(!filter.status||o.status===filter.status)&&(!filter.sector||o.sector===filter.sector)&&(!filter.month||o.created_at.slice(0,7)===filter.month)&&(!filter.search||searchMatch(o,filter.search))&&(page!=='agenda'||o.next_visit&&!closed(o))).sort((a,b)=>page==='agenda'?a.next_visit.localeCompare(b.next_visit):b.created_at.localeCompare(a.created_at))}
function csv(){const columns=['Protocolo','Sistema de gestão','Código do serviço','Sistema afetado','Unidade','Solicitante','Setor','Tipo','Assunto','Prioridade','Situação','Abertura','Retorno','Responsável','Rotina'];const safe=v=>{let s=String(v??'');if(/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};const content=[columns,...filtered().map(o=>[protocol(o),'SGOS',codeOf(o),systemOf(o),o.unit,o.requester_name,o.sector,o.category,o.title,o.priority,o.status,fmt(o.created_at),fmt(o.next_visit),o.assigned_to,o.routine])].map(row=>row.map(safe).join(';')).join('\r\n');const url=globalThis.URL.createObjectURL(new Blob(['\uFEFF'+content],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='sgos-ordens.csv';a.click();setTimeout(()=>globalThis.URL.revokeObjectURL(url),1000)}
function listing(){
 const items=()=>filtered(),size=10;
 const content=()=>{const list=items(),pager=pagination(list,size);return protocolTable(list.slice(tablePage*size,tablePage*size+size),{agenda:page==='agenda'})+pager+moreHTML()};
 shell('<section class="panel protocol-panel"><div class="protocol-heading"><div class="chart-heading">'+iconSvg(page==='reports'?'reports':page==='agenda'?'agenda':'protocols')+'<div><h2>'+e(page==='mine'&&profile.role==='requester'?'Ordens da minha unidade':titles[page])+'</h2><p>'+(page==='agenda'?'Acompanhamentos programados por data.':page==='reports'?'Consulte, filtre e exporte os registros autorizados.':'Consulte os protocolos disponíveis no seu perfil.')+'</p></div></div><button data-page="new">'+iconSvg('new')+' Nova ordem de serviço</button></div><div class="tools list-filters"><input id="search" aria-label="Pesquisar" placeholder="Protocolo, serviço, unidade ou assunto" value="'+e(filter.search)+'"><select id="status"><option value="">Todas as situações</option>'+opts(states,filter.status)+'</select><select id="sector"><option value="">Todos os setores</option>'+opts(visibleSectors(),filter.sector)+'</select><input id="month" type="month" aria-label="Mês de abertura" value="'+e(filter.month)+'"><button id="csv" class="secondary">Exportar CSV</button></div>'+(remoteSearch?'<p class="muted">Busca geral: '+e(remoteSearch)+'. <button id="clearRemote" class="protocol-link">Limpar busca geral</button></p>':'')+'<p class="muted">Os filtros e o CSV consideram os registros carregados. Use a pesquisa superior para buscar em todos os protocolos autorizados.</p><div id="list">'+content()+'</div></section>');
 const refresh=()=>{$('list').innerHTML=content();wireTable(refresh)};
 for(const k of Object.keys(filter))$(k).oninput=()=>{filter[k]=$(k).value;tablePage=0;refresh()};
 $('csv').onclick=csv;if($('clearRemote'))$('clearRemote').onclick=()=>navigate('protocols');wireTable(refresh)
}
async function detail(o){
 let history=[];
 for(let offset=0;;offset+=100){const batch=await request('/rest/v1/evolutions?select=*&order_id=eq.'+encodeURIComponent(o.id)+'&order=created_at.desc,id.desc&limit=100&offset='+offset);history.push(...batch);if(batch.length<100)break}
const can=(admin()||profile.role==='staff'&&profile.sector===o.sector)&&o.status!=='Cancelada';const fields=[['Protocolo',protocol(o)],['Sistema de gestão','SGOS — Ordens de Serviço'],['Código do serviço',codeOf(o)],['Sistema / recurso afetado',systemOf(o)],['Solicitante',o.requester_name],['Unidade',o.unit],['Local',o.location],['Setor',o.sector],['Tipo',o.category],['Prioridade',o.priority],['Situação',o.status],['Abertura',fmt(o.created_at)],['Responsável',o.assigned_to],['Retorno',fmt(o.next_visit)],['Rotina',o.routine],['Encerramento',fmt(o.closed_at)]];shell('<div class="tools no-print"><button class="secondary" id="back">Voltar</button><button class="secondary" id="print">Imprimir / salvar PDF</button><button class="secondary" id="share">Preparar e-mail</button></div><section class="panel print-order"><div class="print-heading">'+brandLogo+'<div class="print-heading-text"><small>SGOS · Gestão de serviços</small><span>ORDEM DE SERVIÇO</span><b>'+e(protocol(o))+'</b></div></div><h2>'+e(o.title)+'</h2><div class="details">'+fields.map(([k,v])=>'<div><b>'+k+'</b>'+e(v||'Não informado')+'</div>').join('')+'</div><h3>Descrição original</h3><p class="bodytext">'+e(o.description)+'</p></section>'+(can?'<section class="panel no-print"><h2>Registrar evolução</h2><form id="evolution" class="fields"><label>Responsável técnico *<input name="assigned_to" required maxlength="200" value="'+e(o.assigned_to||'')+'"></label><label>Nova situação *<select name="status">'+opts(o.status==='Concluída'?['Em análise']:states.slice(1),o.status)+'</select></label><label>Data e hora do próximo acompanhamento (Brasília)<input name="next_visit" type="datetime-local" value="'+e(localDate(o.next_visit))+'"></label><label>Rotina / frequência<select name="routine">'+opts(routines,o.routine||'')+'</select></label><label class="wide">O que foi encontrado<textarea name="findings" maxlength="4000"></textarea></label><label class="wide">Providências / evolução *<textarea name="action" required maxlength="4000"></textarea></label><label class="wide">Pendências e próximas ações<textarea name="pending" maxlength="4000"></textarea></label><div class="wide"><button>Salvar evolução</button></div></form></section>':'')+'<section class="panel"><h2>Histórico de evoluções</h2><div class="timeline">'+history.map(h=>'<article><span class="tag">'+e(h.status)+'</span> <span class="muted">'+fmt(h.created_at)+' · '+e(h.author_name)+'</span>'+(h.findings?'<p><b>Encontrado:</b> '+e(h.findings)+'</p>':'')+'<p><b>Providências:</b> '+e(h.action)+'</p>'+(h.pending?'<p><b>Pendências:</b> '+e(h.pending)+'</p>':'')+(h.next_visit?'<p>Retorno: '+fmt(h.next_visit)+' · '+e(h.routine)+'</p>':'')+(h.assigned_to?'<p>Responsável: '+e(h.assigned_to)+'</p>':'')+'</article>').join('')+'</div></section><section class="panel print-only signatures"><div>____________________________________<br>Responsável pelo recebimento / equipe</div><div>____________________________________<br>Responsável pela execução / assinatura</div><p>Data: ____/____/________ &nbsp;&nbsp; Hora: ________</p><p>Documento emitido em '+fmt(new Date().toISOString())+' · '+e(protocol(o))+'</p></section>');$('back').onclick=()=>{selected=null;message='';render()};$('print').onclick=async()=>{const prev=document.title;document.title=protocol(o);await Promise.all([...document.querySelectorAll('.print-heading img')].map(i=>i.decode().catch(()=>{})));window.print();document.title=prev};$('share').onclick=()=>{const subject='Ordem de serviço '+protocol(o);const body='Protocolo: '+protocol(o)+'\\nSistema: SGOS\\nServiço: '+codeOf(o)+' - '+o.category+'\\nSistema afetado: '+systemOf(o)+'\\nUnidade: '+o.unit+'\\nSetor: '+o.sector+'\\nSituação: '+o.status+'\\n\\nSegue ordem de serviço. Anexe o PDF gerado na opção Imprimir / salvar PDF.';location.href='mailto:?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body)};if($('evolution'))$('evolution').onsubmit=async ev=>{ev.preventDefault();const d=Object.fromEntries(new FormData(ev.target));if(['Concluída','Cancelada'].includes(d.status)&&!confirm('Confirmar encerramento?'))return;d.order_id=o.id;d.next_visit=d.next_visit?d.next_visit+':00-03:00':null;const b=ev.submitter;b.disabled=true;try{await request('/rest/v1/evolutions',{method:'POST',body:d});const [updated]=await request('/rest/v1/orders?select=*&id=eq.'+encodeURIComponent(o.id));orders=orders.map(x=>x.id===o.id?updated:x);message='Evolução registrada.';good=true;await render()}catch(x){notify(x.message);b.disabled=false}}}
async function team(){
 if(!admin())return navigate('home');
 const members=await request('/rest/v1/profiles?select=*&order=name.asc&limit=200');
 const master=members.find(m=>m.role==='admin'),users=members.filter(m=>m.role!=='admin');
 shell('<section class="panel"><h2>Controle de acesso</h2><p>Existem três perfis operacionais. Somente o administrador geral pode liberar, alterar ou bloquear acessos.</p>'+(master?'<div class="master-account"><div class="stat-icon">'+iconSvg('lock')+'</div><div><b>Administrador geral — acesso exclusivo</b><p>'+e(master.name)+' · '+e(master.email)+'</p><span class="status-pill success">Ativo · perfil protegido</span></div></div>':'')+'<div class="access-profiles">'+accessOptions.map((name,i)=>'<div><b>'+e(name)+'</b><p>'+['Abre e acompanha ordens de TI e Dados exclusivamente da unidade vinculada.','Consulta e executa exclusivamente os serviços de TI, em todas as unidades.','Consulta e executa exclusivamente os serviços de Dados e Informações, em todas as unidades.'][i]+'</p></div>').join('')+'</div><h2>Usuários e aprovações</h2>'+(users.length?'':'<p>Nenhuma solicitação de acesso pendente.</p>')+users.map(m=>'<form class="panel fields user-permission" data-user="'+e(m.id)+'"><div class="wide user-permission-header"><div><b>'+e(m.name)+'</b><div class="muted">'+e(m.email)+'</div></div><span class="status-pill '+(m.role==='pending'?'pending':m.active?'success':'muted')+'">'+(m.role==='pending'?'Pendente':m.active?'Aprovado':'Bloqueado')+'</span></div><label>Tipo de acesso<select name="access" required><option value="">Selecione o perfil</option>'+opts(accessOptions,accessType(m))+'</select></label><label>Situação<select name="approval">'+opts(['Pendente','Aprovado','Bloqueado'],m.role==='pending'?'Pendente':m.active?'Aprovado':'Bloqueado')+'</select></label><label class="unit-field wide">Unidade vinculada<input name="unit" maxlength="200" placeholder="Nome da unidade" value="'+e(m.unit||'')+'"></label><div class="wide"><button>Salvar permissões</button></div></form>').join('')+'</section>');
 root.querySelectorAll('[data-user]').forEach(f=>{
 const access=f.elements.access,approval=f.elements.approval,unit=f.elements.unit;
 const sync=()=>{const manager=access.value==='Gestor de Unidade';f.querySelector('.unit-field').hidden=!manager;unit.required=manager&&approval.value!=='Pendente';access.required=approval.value!=='Pendente'};
 access.onchange=sync;approval.onchange=sync;sync();
 f.onsubmit=async ev=>{ev.preventDefault();const b=ev.submitter;b.disabled=true;try{
 let d={role:'pending',sector:null,unit:null,active:false};
 if(approval.value!=='Pendente'){
 if(!accessOptions.includes(access.value))throw Error('Selecione um dos três tipos de acesso.');
 if(access.value==='Gestor de Unidade'){if(!unit.value.trim())throw Error('Informe a unidade vinculada.');d={role:'requester',sector:null,unit:unit.value.trim(),active:approval.value==='Aprovado'}}
 else d={role:'staff',sector:access.value==='Gestão de TI'?'TI':'Dados e Informações',unit:null,active:approval.value==='Aprovado'};
 }
 await request('/rest/v1/profiles?id=eq.'+encodeURIComponent(f.dataset.user),{method:'PATCH',body:d});message='Permissões salvas.';good=true;await team();
 }catch(x){notify(x.message);b.disabled=false}};
 });
}
async function render(){const o=orders.find(x=>x.id===selected);if(o)return detail(o);selected=null;if(page==='home')return dashboard();if(page==='new')return newOrder();if(page==='team')return team();if(page==='services')return serviceCatalog();return listing()}
async function initialize(){if(!session)return login();try{await getProfile();if(!profile||!profile.active||profile.role==='pending'){root.innerHTML='<section class="panel login"><h1>Cadastro em análise</h1><p>Seu acesso depende da aprovação do administrador.</p><button id="check">Verificar aprovação</button> <button class="secondary" id="logout">Sair</button></section>';decorateAuth();$('check').onclick=initialize;$('logout').onclick=logout;return}page='home';selected=null;remoteSearch='';tablePage=0;await load();await render()}catch(x){message=x.message;good=false;session=null;login()}}
async function startup(){try{await restoreSession();await initialize()}catch(x){message=x.message;good=false;login()}}
startup();

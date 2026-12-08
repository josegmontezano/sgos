
const blue=[8,38,107],green=[8,116,67],gray=[92,105,121],paper=[243,247,252];
const fmtDate=s=>s?String(s).slice(0,10).split('-').reverse().join('/'):'-';
const dt=s=>s?new Date(s).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Sao_Paulo'}):'-';
const dateNow=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const number=v=>Number(v||0);
const count=(a,k)=>a.reduce((n,r)=>n+(r[k]===true?1:number(r[k])),0);
const snapshotStatus=r=>r.forwarded_at?'Etapa encaminhada':r.status;
const safeText=v=>String(v??'-').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/[\u2013\u2014]/g,'-').replace(/\u2022/g,'-');
function events(r){return [r.opened?'Abertura':'',r.received?'1ª resposta':'',r.handoff_received?'Recebimento de encaminhamento':'',r.evolutions?number(r.evolutions)+' evolução(ões)':'',r.resolved?number(r.resolved)+' resolução(ões) técnica(s)':'',r.forwarded?'Encaminhamento':'',r.completed?number(r.completed)+' encerramento(s)':'',r.cancelled?number(r.cancelled)+' cancelamento(s)':'',r.reopened?number(r.reopened)+' reabertura(s)':''].filter(Boolean).join('; ')||'-'}
const metrics=a=>[count(a,'opened'),count(a,'received'),a.filter(r=>r.moved).length,count(a,'resolved'),count(a,'completed'),count(a,'forwarded'),count(a,'handoff_received'),count(a,'reopened'),count(a,'cancelled'),a.filter(r=>r.pending_now).length,a.filter(r=>r.overdue_now).length,a.filter(r=>r.status==='Resolvido — aguardando validação').length];
const metricNames=['Abertas no dia','Primeira resposta no dia','Ordens movimentadas','Resoluções técnicas','Encerramentos definitivos','Etapas encaminhadas','Encaminhamentos recebidos','Reaberturas','Cancelamentos','Pendências atuais','Atrasadas atualmente','Aguardando validação agora'];
const keys=[['sector','Setor'],['unit','Unidade'],['category','Serviço'],['priority','Prioridade'],['status','Situação atual']];
function breakdown(rows,key){const m=new Map();for(const r of rows){const k=(key==='status'?snapshotStatus(r):r[key])||'Não informado';if(!m.has(k))m.set(k,[]);m.get(k).push(r)}return [...m].sort((a,b)=>a[0].localeCompare(b[0],'pt-BR')).map(([label,items])=>[label,count(items,'opened'),items.filter(r=>r.moved).length,count(items,'resolved'),count(items,'completed'),count(items,'forwarded'),items.filter(r=>r.pending_now).length,items.filter(r=>r.overdue_now).length])}
const aggregateHeaders=['Estrato','Abertas','Movimentadas','Resolvidas','Encerradas','Encaminhadas','Pendentes agora','Atrasadas agora'];
const movementHeaders=['Protocolo','Unidade','Setor / serviço','Prioridade','Movimentações do dia','Situação atual'];
const backlogHeaders=['Protocolo','Unidade','Setor / serviço','Prioridade','Situação atual','Prazo de resolução'];
function movementRows(a){return a.filter(r=>r.moved).map(r=>[r.protocol_code,r.unit,r.sector+'\n'+r.category,r.priority,events(r),snapshotStatus(r)])}
function backlogRows(a){return a.filter(r=>r.pending_now).sort((a,b)=>Number(b.overdue_now)-Number(a.overdue_now)||String(a.resolution_due||'').localeCompare(String(b.resolution_due||''))).map(r=>[r.protocol_code,r.unit,r.sector+'\n'+r.category,r.priority,snapshotStatus(r)+(r.overdue_now?' | SLA excedido':''),dt(r.resolution_due)])}

export async function makeDailyReportPdf(data,meta){
 const {jsPDF}=await import('jspdf');
 const doc=new jsPDF({orientation:'landscape',unit:'mm',format:'a4',compress:true});
 const loadLogo=async src=>{try{const img=new Image();img.src=src;await img.decode();const canvas=document.createElement('canvas');canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0);return {data:canvas.toDataURL('image/png'),width:canvas.width,height:canvas.height}}catch{return null}};
 const [municipal,sigst]=await Promise.all([loadLogo('/logo-sjm-transparente.svg'),loadLogo('/sigst-completa.png')]);
 doc.setProperties({title:'SIGST - Relatório diário '+fmtDate(data.date),author:'Secretaria Municipal de Saúde de São João de Meriti',subject:'Gestão de serviços tecnológicos'});
 const W=297,H=210,M=12,usable=W-2*M;let y=0;
 const tx=(v,x,z,size=9,color=[33,45,60],bold=false,options={})=>{doc.setFont('helvetica',bold?'bold':'normal');doc.setFontSize(size);doc.setTextColor(...color);doc.text(safeText(v),x,z,options)};
 function header(){
  doc.setFillColor(255,255,255);doc.rect(0,0,W,39,'F');
  const logo=(img,x,w)=>{if(!img)return false;const scale=Math.min(w/img.width,32/img.height);doc.addImage(img.data,'PNG',x,3+(32-img.height*scale)/2,img.width*scale,img.height*scale);return true};
  if(!logo(municipal,M,48))tx('SÃO JOÃO DE MERITI',M,12,9,blue,true);
  if(!logo(sigst,M+54,32))tx('SIGST - SAÚDE MERITI',M+54,12,10,blue,true);
  tx('RELATÓRIO DIÁRIO | '+fmtDate(data.date),W-M,10,11,blue,true,{align:'right'});
  tx('Secretaria Municipal de Saúde de São João de Meriti',W-M,15,8,gray,false,{align:'right'});
  tx('Emissão: '+dt(data.generated_at),W-M,20,8,gray,false,{align:'right'});
  doc.setFillColor(...blue);doc.rect(0,39,W/3,1.5,'F');doc.setFillColor(...green);doc.rect(W/3,39,W/3,1.5,'F');doc.setFillColor(255,184,0);doc.rect(W*2/3,39,W/3,1.5,'F');y=48
 }
 function next(){doc.addPage();header()}
 function need(h){if(y+h>H-16)next()}
 function paragraph(text,size=9){doc.setFont('helvetica','normal');doc.setFontSize(size);const lines=doc.splitTextToSize(safeText(text),usable);need(lines.length*4.5+2);doc.setTextColor(...gray);doc.text(lines,M,y);y+=lines.length*4.5+3}
 function title(text){need(14);tx(text,M,y,12,blue,true);y+=7}
 function table(headers,rows,widths,section){
  title(section);if(!rows.length){paragraph('Nenhum registro no recorte selecionado.');return}
  const head=()=>{doc.setFont('helvetica','bold');doc.setFontSize(8);let x=M;let lines=headers.map((h,i)=>doc.splitTextToSize(safeText(h),widths[i]-4));let height=Math.max(9,Math.max(...lines.map(l=>l.length))*3.8+4);need(height);doc.setFillColor(...blue);doc.rect(M,y,usable,height,'F');doc.setTextColor(255,255,255);for(let i=0;i<headers.length;i++){doc.text(lines[i],x+2,y+4);x+=widths[i]}y+=height};
  head();
  rows.forEach((row,idx)=>{doc.setFont('helvetica','normal');doc.setFontSize(8);let lines=row.map((v,i)=>String(v??'-').split('\n').flatMap(s=>doc.splitTextToSize(safeText(s),widths[i]-4)));let rh=Math.max(8,Math.max(...lines.map(l=>l.length))*3.8+4);if(y+rh>H-16){next();tx(section+' (continuação)',M,y,11,blue,true);y+=7;head()}doc.setFillColor(...(idx%2===0?paper:[255,255,255]));doc.rect(M,y,usable,rh,'F');doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(34,46,60);let x=M;lines.forEach((l,i)=>{doc.text(l,x+2,y+4);x+=widths[i]});doc.setDrawColor(219,227,237);doc.line(M,y+rh,W-M,y+rh);y+=rh});y+=7
 }
 header();title('1. Recorte e resumo executivo');paragraph('Escopo: '+meta.scope+' | Setor: '+meta.sector+' | Unidade: '+meta.unit+' | Situação atual: '+meta.status+' | Prioridade atual: '+meta.priority);
 paragraph('Movimentações: eventos registrados no dia selecionado, no horário de Brasília. Pendências, situação, prioridade e SLA são a posição atual na emissão, inclusive ordens de outras datas. Cada protocolo representa uma etapa; encaminhamentos não são encerramentos definitivos.');
 const values=metrics(data.rows);
 const cw=(usable-9)/4;for(let i=0;i<values.length;i++){if(i%4===0)need(25);const x=M+(i%4)*(cw+3);doc.setFillColor(...paper);doc.roundedRect(x,y,cw,20,2,2,'F');tx(metricNames[i],x+3,y+6,8,gray,true);tx(String(values[i]),x+3,y+15,17,blue,true);if(i%4===3)y+=23}y+=3;
 paragraph('Contagens de eventos podem superar o número de protocolos distintos. O relatório não contém CPF, CNS, e-mail, descrição original nem conteúdo de mensagens.');
 const ordered=[...keys].sort((a,b)=>Number(b[0]===meta.group)-Number(a[0]===meta.group));for(const [key,label] of ordered)table([label,...aggregateHeaders.slice(1)],breakdown(data.rows,key),[91,23,28,25,25,27,27,27],'2. Estratificação por '+label.toLowerCase());
 if(meta.detail){table(movementHeaders,movementRows(data.rows),[42,63,52,20,57,39],'3. Protocolos movimentados no dia');table(backlogHeaders,backlogRows(data.rows),[42,69,55,23,51,33],'4. Pendências atuais e prazos')}
 const total=doc.getNumberOfPages();for(let p=1;p<=total;p++){doc.setPage(p);doc.setDrawColor(210,221,235);doc.line(M,H-12,W-M,H-12);tx('Uso institucional restrito | SIGST - relatório emitido sob as permissões do usuário',M,H-6,8,gray);tx(p+' / '+total,W-M,H-6,8,gray,false,{align:'right'})}return doc;
}

export function makeDailyReports(x){
 const {$,e,opts,ops,profile,admin,loadUnits,visibleSectors,notify,shell,auditTable,scopeText}=x;
 let filter={date:dateNow(),sector:'',unit:'',status:'',priority:'',group:'sector',detail:true};let data=null;
 const statuses=['Aberta','Em análise','Agendada','Em execução','Aguardando retorno','Aguardando material','Resolvido — aguardando validação','Concluída','Cancelada'];
 const priorities=['Baixa','Normal','Alta','Urgente'];
 const meta=()=>({scope:scopeText(),sector:filter.sector||'Todos autorizados',unit:filter.unit||'Todas autorizadas',status:filter.status||'Todas',priority:filter.priority||'Todas',group:filter.group,detail:filter.detail});
 const select=(name,values,current,placeholder)=>'<select name="'+name+'"><option value="">'+e(placeholder)+'</option>'+opts(values,current)+'</select>';
 async function fetchReport(){data=await ops.rpc('daily_order_report',{p_date:filter.date,p_sector:filter.sector||null,p_unit:filter.unit||null,p_status:filter.status||null,p_priority:filter.priority||null});if(!data||!Array.isArray(data.rows))throw Error('Não foi possível obter o consolidado diário.')}
 function readFilters(form){const v=Object.fromEntries(new FormData(form));filter={date:v.date,sector:v.sector||'',unit:v.unit||'',status:v.status||'',priority:v.priority||'',group:v.group||'sector',detail:!!v.detail}}
 function draw(){if(!data||!$('dailyResults'))return;const vals=metrics(data.rows);$('dailyResults').innerHTML='<section class="panel"><h2>Resumo de '+e(fmtDate(data.date))+'</h2><p>Emissão: '+e(dt(data.generated_at))+' · '+e(scopeText())+'</p><div class="stats dashboard-stats">'+vals.map((v,i)=>'<div class="stat"><div class="stat-copy"><span>'+e(metricNames[i])+'</span><strong>'+v+'</strong></div></div>').join('')+'</div></section>'+keys.map(([k,label])=>'<section class="panel"><h2>Por '+e(label.toLowerCase())+'</h2>'+(data.rows.length?auditTable([label,...aggregateHeaders.slice(1)],breakdown(data.rows,k)):'<p class="muted">Sem registros neste recorte.</p>')+'</section>').join('');}
 async function page(){const units=await loadUnits(),p=profile();if(p.role==='requester')filter.unit=p.unit;else if(p.role==='staff')filter.sector=p.sector;
 const unitNames=units.filter(u=>p.role!=='requester'||u.name===p.unit).map(u=>u.name);
 shell('<section class="panel"><h2>Relatório geral diário em PDF</h2><p>Consulte todas as ordens autorizadas diretamente na base, sem depender dos registros carregados na tela. Selecione a data e os filtros para estratificar a produção e o passivo.</p><form class="fields" id="dailyForm"><label>Data de referência<input type="date" name="date" required max="'+dateNow()+'" value="'+e(filter.date)+'"></label><label>Setor'+(p.role==='staff'?'<input name="sector" readonly value="'+e(p.sector)+'">':select('sector',visibleSectors(),filter.sector,'Todos os setores autorizados'))+'</label><label class="wide">Unidade'+(p.role==='requester'?'<input name="unit" readonly value="'+e(p.unit)+'">':select('unit',unitNames,filter.unit,'Todas as unidades autorizadas'))+'</label><label>Situação atual'+select('status',statuses,filter.status,'Todas as situações')+'</label><label>Prioridade atual'+select('priority',priorities,filter.priority,'Todas as prioridades')+'</label><label>Estratificação principal<select name="group">'+keys.map(([k,l])=>'<option value="'+k+'" '+(filter.group===k?'selected':'')+'>'+e(l)+'</option>').join('')+'</select></label><label><span>Detalhamento</span><span><input type="checkbox" name="detail" '+(filter.detail?'checked':'')+'> Incluir protocolos e pendências</span></label><div class="wide tools"><button type="submit">Consultar relatório</button><button type="button" id="dailyPdf" class="secondary">Baixar PDF diário</button></div></form><p class="muted">Eventos do dia selecionado; pendências e SLA refletem a posição atual da base. O PDF contém apenas informações institucionais autorizadas, sem identificadores cadastrais de profissionais ou pacientes.</p></section><div id="dailyResults"></div>');
 const form=$('dailyForm');const run=async()=>{readFilters(form);await fetchReport();draw()};
 form.onsubmit=async ev=>{ev.preventDefault();const b=ev.submitter;b.disabled=true;try{await run()}catch(err){notify(err.message)}finally{b.disabled=false}};
 $('dailyPdf').onclick=async()=>{const b=$('dailyPdf');if(!form.reportValidity())return;b.disabled=true;try{await run();await ops.auditExport('Relatório diário PDF');(await makeDailyReportPdf(data,meta())).save('SIGST-Relatorio-Diario-'+data.date+'.pdf')}catch(err){notify(err.message)}finally{b.disabled=false}};
 try{await run()}catch(err){notify(err.message)}
 }
 return {page};
}

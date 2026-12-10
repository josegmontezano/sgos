const automaticRecord='Registro automático da movimentação pelo SIGST';
// Shared formal movement RPCs; never write custody fields directly.
export function bindInlineStockMovement({node,e,ops,notify,items,units,movementData,canEdit,admin,active,hasDraft,busy,reload}){
 const index=new Map(items.map(r=>[r.id,r])),pending=new Map((movementData?.movements||[]).filter(m=>['Reservado','Em trânsito','Divergência'].includes(m.state)).map(m=>[m.item_id,m]));
 const code=r=>'EST-'+String(r.item_number).padStart(6,'0');
 let running=false;
 node.innerHTML='<p class="muted sheet-movement-help">'+(movementData?'Clique em Situação ou Unidade, ou selecione várias linhas.':'Movimentações indisponíveis no momento. Atualize a página; o cadastro permanece acessível.')+'</p>';
 function open(ids){
  if(!movementData||busy()||running)return;
  ids=[...new Set(ids)];const rows=ids.map(id=>index.get(id));
  if(!ids.length||ids.length>100||rows.some(r=>!r||!canEdit(r.owner_sector))){notify('Selecione de 1 a 100 equipamentos autorizados.');return}
  const current=rows.map(r=>pending.get(r.id)).filter(Boolean);
  const heading='<div class="panel-heading"><div><h3>Movimentar na planilha</h3><p class="muted">'+e(rows.length+' equipamento(s) · '+rows.map(code).slice(0,8).join(', ')+(rows.length>8?'…':''))+'</p></div><button type="button" class="secondary" data-close>Fechar</button></div>';
  const actions=m=>[[m.state==='Reservado','dispatch','Despachar'],[m.state==='Divergência','retry','Reenviar'],[m.state==='Em trânsito'&&(admin()||!m.target_cnes),'accept','Confirmar recebimento'],[m.state==='Em trânsito'&&(admin()||!m.target_cnes),'reject','Registrar divergência'],[true,'cancel','Cancelar']].filter(v=>v[0]).map(v=>'<button type="button" class="secondary" data-mid="'+e(m.id)+'" data-decision="'+v[1]+'">'+v[2]+'</button>').join('');
  const form='<form class="fields"><label>Ação<select name="action"><option value="send">Enviar / transferir para unidade</option><option value="return">Devolver ao estoque central</option><option value="regularize">Confirmar presença no estoque central</option><option value="reserve">Reservar para unidade</option><option value="maintenance">Registrar manutenção</option><option value="retire">Registrar baixa autorizada</option></select></label><label data-target>Unidade de destino<select name="target"><option value="">Selecione a unidade</option>'+units.map(u=>'<option value="'+e(u.cnes)+'">'+e(u.name+' — '+u.cnes)+'</option>').join('')+'</select></label><div class="wide tools"><button type="submit">Confirmar movimentação</button><span class="muted" data-hint></span></div></form>';
  node.innerHTML='<section class="sheet-movement-panel">'+heading+(current.length?'<p class="muted">Há movimentações abertas na seleção. Conclua ou cancele antes de iniciar outras.</p>'+current.map(m=>'<article class="sheet-pending-move"><div><b>'+e('EST-'+String(m.code).padStart(6,'0')+' · '+m.state)+'</b><p>'+e(m.target)+(m.reason&&m.reason!==automaticRecord?' · '+e(m.reason):'')+'</p></div><div class="tools">'+actions(m)+'</div></article>').join(''):form)+'</section>';
  node.querySelector('[data-close]').onclick=()=>{if(!running)node.innerHTML='<p class="muted sheet-movement-help">Clique em Situação ou Unidade, ou selecione várias linhas.</p>'};
  const f=node.querySelector('form');
  if(f){const a=f.elements.action,t=f.elements.target,b=f.querySelector('button[type=submit]'),hint=f.querySelector('[data-hint]');
   function sync(){const action=a.value,target=action==='return'?null:t.value||null,needs=['send','reserve'].includes(action);f.querySelector('[data-target]').hidden=!needs;t.required=needs;
    const invalid=rows.filter(r=>r.quantity!==1||r.origin==='A classificar'||r.status==='Baixado'||hasDraft(r.id)||pending.has(r.id)||(['send','return','reserve'].includes(action)&&(!['Em estoque','Em unidade'].includes(r.status)||(r.status==='Em unidade'&&!r.destination_cnes)||(r.status==='Em estoque'&&r.destination_cnes)||((target||action==='return')&&(r.destination_cnes||null)===target)))||(action==='regularize'&&(!['Não informado','Em manutenção'].includes(r.status)||r.destination_cnes||String(r.destination||'').trim())));
    hint.textContent=invalid.length?invalid.map(code).slice(0,5).join(', ')+': confira propriedade, quantidade, situação, localização ou alterações não salvas.':(['send','return','reserve'].includes(action)?'Destino efetivo atualizado após recebimento.':'Situação registrada com histórico.');
    b.disabled=running||busy()||invalid.length>0||(needs&&!target);return !b.disabled;}
   if(rows.every(r=>['Não informado','Em manutenção'].includes(r.status)&&!r.destination_cnes&&!String(r.destination||'').trim()))a.value='regularize';a.onchange=sync;t.onchange=sync;sync();
   f.onsubmit=async ev=>{ev.preventDefault();if(!sync())return;const d=Object.fromEntries(new FormData(f));if(!confirm('Confirmar '+a.options[a.selectedIndex].text+' para '+ids.length+' equipamento(s)?'))return;running=true;b.disabled=true;try{await ops.rpc('stock_movement_start',{p_ids:ids,p_target:['send','reserve'].includes(d.action)?d.target:null,p_action:d.action==='return'?'send':d.action,p_reason:automaticRecord});if(active()){await reload();notify('Movimentação registrada na planilha.',true)}}catch(err){if(active())notify(err.message)}finally{running=false;if(b.isConnected)sync()}};
  }
  node.querySelectorAll('[data-mid]').forEach(b=>b.onclick=async()=>{if(running||busy())return;if(!confirm('Confirmar: '+b.textContent.trim()+'?'))return;running=true;b.disabled=true;try{await ops.rpc('stock_movement_decide',{p_id:b.dataset.mid,p_action:b.dataset.decision,p_reason:automaticRecord});if(active()){await reload();notify('Movimentação atualizada.',true)}}catch(err){if(active())notify(err.message)}finally{running=false;if(b.isConnected)b.disabled=false}});
  node.scrollIntoView({block:'nearest',behavior:'smooth'});
 }
 return {open};
}

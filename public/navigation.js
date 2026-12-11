// Estrutura de navegação por função. As permissões continuam aplicadas no servidor.
export function navigationModel(p){
 const admin=p?.role==='admin', ti=p?.role==='staff'&&p.sector==='TI', dados=p?.role==='staff'&&p.sector==='Dados e Informações', staff=ti||dados, manager=p?.role==='requester';
 if(!admin&&!staff&&!manager)return [];
 const tab=(id,label)=>({id,label});
 const module=(id,label,tabs=[],aliases=[])=>({id,label,tabs,aliases});
 const group=(label,items)=>({label,items});
 const overview=module('home',admin?'Painel gerencial':manager?'Painel da unidade':ti?'Painel de TI':'Painel de Dados',[tab('home','Visão geral'),...((admin||ti||manager)?[tab('internet','Monitoramento de internet')]:[]),...(admin?[tab('executive','Indicadores e produtividade')]:[]),tab('ratings','Avaliação de desempenho')]);
 const orders=module('protocols',admin?'Ordens de serviço':manager?'Solicitações da unidade':ti?'Atendimentos de TI':'Atendimentos de Dados',[
 tab('protocols',admin?'Todos os protocolos':manager?'Ordens da minha unidade':'Ordens do meu setor'),
 tab('new','Abrir ordem de serviço'),
 ...(admin?[tab('orders-ti','Ordens de TI'),tab('orders-data','Ordens de Dados')]:[]),
 ...(staff?[tab('mine','Ordens que solicitei')]:admin?[tab('mine','Minhas solicitações')]:[]),
 ...(manager?[tab('validation','Aguardando avaliação')]:[tab('agenda','Agenda de atendimento')])
 ],[...(manager?['mine']:['sector'])]);
 const communication=module('notices',manager?'Avisos e mensagens':'Comunicação',[
 tab('notices',manager?'Comunicados recebidos':'Publicar e consultar avisos'),
 tab('alerts','Notificações'),...(!manager?[tab('incidents','Publicar incidentes coletivos')]:[]),
 ...(admin?[tab('readings','Controle de leitura')]:[])
 ]);
 const reports=module('daily',admin?'Relatórios gerenciais':manager?'Relatórios da unidade':ti?'Relatórios de TI':'Relatórios de Dados',[
 tab('daily','Estratificação de relatórios')],['monthly','reports']);
 const services=module('services',admin?'Gestão de serviços':'Catálogo de serviços',admin?[tab('services','Catálogo'),tab('settings','Configuração do catálogo'),tab('sla','Prazos de atendimento (SLA)')]:[]);
 if(admin)return [
 group('Gestão municipal',[overview,orders,reports]),
 group('Comunicação e patrimônio',[communication,module('chat','Chat interno'),module('inventory','Inventário de TI e Dados',[],['stock-movements'])]),
 group('Administração',[module('team','Controle de acessos'),services,module('audit','Auditoria')]),
 group('Apoio',[module('knowledge','Manuais')])
 ];
 if(staff)return [
 group(ti?'Operação de TI':'Operação de Dados',[overview,orders,communication,module('chat','Chat interno')]),
 group('Gestão do setor',[module('inventory',ti?'Inventário de TI':'Inventário de Dados',[],['stock-movements']),reports,module('team','Minha equipe')]),
 group('Apoio',[services,module('knowledge','Manuais'),module('mydata','Meus dados')])
 ];
 return [
 group('Minha unidade',[overview,orders,communication,module('chat','Chat interno'),module('stock-movements','Inventário da unidade'),reports]),
 group('Apoio',[services,module('knowledge','Manuais'),module('mydata','Meus dados')])
 ];
}
export function navigationModule(p,route){return navigationModel(p).flatMap(g=>g.items).find(m=>m.id===route||m.tabs.some(t=>t.id===route)||m.aliases.includes(route))}
export function navigationAllowed(p,route){return !!navigationModule(p,route)}

export function inventoryTabs(active){return '<div class="inventory-mode-tabs no-print" role="group" aria-label="Área de inventário"><button type="button" data-page="inventory" class="'+(active==='inventory'?'is-current':'secondary')+'" '+(active==='inventory'?'aria-current="page"':'')+'>Equipamentos</button><button type="button" data-page="stock-movements" class="'+(active==='stock-movements'?'is-current':'secondary')+'" '+(active==='stock-movements'?'aria-current="page"':'')+'>Movimentações e termos</button></div>'}

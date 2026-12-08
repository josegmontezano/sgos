// A navegação agrupa rotas existentes; não concede novas permissões.
export function navigationModel(p){
 const admin=p?.role==='admin', staff=p?.role==='staff', manager=p?.role==='requester';
 if(!admin&&!staff&&!manager)return [];
 const tab=(id,label)=>({id,label});
 const module=(id,label,tabs=[],aliases=[])=>({id,label,tabs,aliases});
 const overview=module('home','Painel gerencial',admin?[tab('home','Visão geral'),tab('executive','Indicadores, produtividade e evolução')]:[]);
 const orders=module('protocols','Ordens de serviço',[
 tab('protocols',manager?'Ordens da unidade':'Todas as ordens'),
 ...(admin?[tab('orders-ti','TI'),tab('orders-data','Dados')]:[]),
 ...(!manager?[tab('mine','Minhas ordens'),tab('agenda','Agenda')]:[]),
 tab('handoffs','Encaminhamentos'),...(!manager?[tab('incidents','Incidentes coletivos')]:[])
 ],['new',...(manager?['mine']:['sector'])]);
 const communication=module('notices','Central de comunicação',[
 tab('notices','Comunicados'),tab('alerts','Notificações'),
 ...(admin?[tab('readings','Controle de leitura')]:[tab('chat','Chat interno')])
 ]);
 const reports=module('daily','Relatórios gerenciais',[tab('daily','Diário PDF'),tab('monthly','Mensal'),tab('reports','Personalizado / CSV'),tab('ratings','Avaliações')]);
 const services=module('services',admin?'Gestão de serviços':'Serviços',admin?[tab('services','Catálogo'),tab('settings','Configuração do catálogo'),tab('sla','SLA')]:[]);
 return [
 {label:'Gestão operacional',items:[overview,orders,communication]},
 ...(!manager?[{label:'Gestão tecnológica',items:[module('inventory','Inventário tecnológico')]}]:[]),
 {label:admin?'Gestão administrativa':'Gestão e acompanhamento',items:[
 ...(!manager?[module('team',admin?'Gestão de cadastros':'Cadastros da minha equipe')]:[]),
 services,reports,...(admin?[module('audit','Auditoria')]:[])
 ]},
 {label:'Suporte',items:[module('knowledge','Manuais'),...(!admin?[module('mydata','Meus dados')]:[])]}
 ];
}
export function navigationModule(p,route){return navigationModel(p).flatMap(g=>g.items).find(m=>m.id===route||m.tabs.some(t=>t.id===route)||m.aliases.includes(route))}
export function navigationAllowed(p,route){return !!navigationModule(p,route)}

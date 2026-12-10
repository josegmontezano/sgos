-- Inventário: fluxo formal, sem migração destrutiva.
begin;
alter policy stock_sector_read on public.stock_items using (private.can_work(owner_sector));
alter policy assets_ti_read on public.technology_assets using (private.can_work(owner_sector));
alter policy asset_links_ti_read on public.asset_orders using (exists(select 1 from public.technology_assets a join public.orders o on o.id=asset_orders.order_id where a.id=asset_orders.asset_id and not o.is_demo and private.can_work(o.sector) and private.can_work(a.owner_sector)));
create or replace function public.stock_history(p_item uuid,p_limit integer default 100) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare a public.stock_items%rowtype;
begin
 select * into a from public.stock_items where id=p_item;
 if not found or not private.can_work(a.owner_sector) then raise exception 'Material não autorizado.' using errcode='42501';end if;
 return (select coalesce(jsonb_agg(to_jsonb(q) order by q.event_at desc,q.id desc),'[]'::jsonb) from (select id,event_at,actor_name,action,details from public.audit_events where object_type='Material' and sector=a.owner_sector and (object_id=p_item::text or details->>'novo_lote'=p_item::text) order by event_at desc,id desc limit least(greatest(coalesce(p_limit,100),1),200)) q);
end $$;
create table if not exists private.stock_movements(
 id uuid primary key default gen_random_uuid(), batch_id uuid not null,
 item_id uuid not null references public.stock_items(id), owner_sector text not null,
 source_cnes text, source_location text not null, source_status text not null,
 target_cnes text references public.units(cnes), target_location text not null,
 state text not null check(state in ('Reservado','Em trânsito','Divergência','Recebido','Cancelado','Regularizado','Em manutenção','Baixado')),
 reason text not null, created_at timestamptz not null default clock_timestamp(), created_by text not null,
 created_by_name text not null, closed_at timestamptz, closed_by_name text, decision_reason text);
create unique index if not exists stock_movement_open_one on private.stock_movements(item_id) where state in ('Reservado','Em trânsito','Divergência');
create index if not exists stock_movement_scope_idx on private.stock_movements(owner_sector,target_cnes,created_at desc);
create table if not exists private.stock_movement_events(
 id bigint generated always as identity primary key, movement_id uuid not null references private.stock_movements(id), event_at timestamptz not null default clock_timestamp(), actor_id text not null, actor_name text not null, previous_state text, next_state text not null, reason text not null);
alter table private.stock_movements enable row level security;
alter table private.stock_movement_events enable row level security;
revoke all on private.stock_movements,private.stock_movement_events from public,anonymous,authenticated;
create or replace function private.guard_stock_location() returns trigger language plpgsql set search_path='' as $$
begin
 if lower(btrim(new.category)) in ('tablet','tablets') and new.origin<>'SOGIMA' then raise exception 'Tablets devem ter propriedade SOGIMA.';end if;
 if tg_op='INSERT' then
  if new.status<>'Em estoque' or new.destination_cnes is not null or new.destination<>'' then raise exception 'Cadastre no estoque central e use Movimentações para destinar.';end if;
 elsif (new.status,new.destination_cnes,new.destination,new.sent_date,new.recipient,new.received_date,new.receiver,new.receiving_sector,new.recipient_role) is distinct from (old.status,old.destination_cnes,old.destination,old.sent_date,old.recipient,old.received_date,old.receiver,old.receiving_sector,old.recipient_role)
 and pg_catalog.current_setting('sigst.formal_stock_move',true) is distinct from 'yes' then
  raise exception 'Alterações de situação, localização e custódia devem passar por Movimentações.';
 end if;
 return new;
end $$;
create trigger stock_guard_location before insert or update on public.stock_items for each row execute function private.guard_stock_location();
create or replace function public.stock_movement_start(p_ids uuid[],p_target text,p_action text,p_reason text) returns uuid language plpgsql security definer set search_path='' as $$
declare p public.profiles%rowtype; r public.stock_items%rowtype; b uuid:=gen_random_uuid(); mid uuid; target_name text; st text; n integer:=0;
begin
 select * into p from public.profiles where id=private.request_user_id() and active;
 if not found or p.role not in ('staff','admin') then raise exception 'Acesso não autorizado' using errcode='42501';end if;
 if coalesce(cardinality(p_ids),0) not between 1 and 100 or cardinality(p_ids)<>(select count(distinct x) from unnest(p_ids) x) or length(btrim(coalesce(p_reason,''))) not between 3 and 1000 or p_action is null or p_action not in ('reserve','send','regularize','maintenance','retire') then raise exception 'Seleção, ação ou justificativa inválida.';end if;
 if p_target is not null then select name into target_name from public.units where cnes=p_target;if not found then raise exception 'CNES inválido';end if;else target_name:='Estoque central';end if;
 if p_action not in ('reserve','send') and p_target is not null then raise exception 'Ação não permite destino.';end if;
 for r in select * from public.stock_items where id=any(p_ids) order by id for update loop
  if not private.can_work(r.owner_sector) then raise exception 'Item não autorizado.' using errcode='42501';end if;
  if r.quantity is distinct from 1 or r.origin='A classificar' or r.status='Baixado' then raise exception 'Regularize identificação e propriedade antes de movimentar.';end if;
  if exists(select 1 from private.stock_movements where item_id=r.id and state in ('Reservado','Em trânsito','Divergência')) then raise exception 'Equipamento já possui movimentação aberta.';end if;
  if p_action in ('reserve','send') and (r.status not in ('Em estoque','Em unidade') or r.destination_cnes is not distinct from p_target or (r.status='Em unidade' and r.destination_cnes is null) or (r.status='Em estoque' and r.destination_cnes is not null)) then raise exception 'Origem ou destino incompatível; regularize a localização.';end if;
  if p_action='regularize' and (r.status not in ('Não informado','Em manutenção') or r.destination_cnes is not null or btrim(r.destination)<>'') then raise exception 'Regularização central exige item sem localização registrada.';end if;
  st:=case p_action when 'reserve' then 'Reservado' when 'send' then 'Em trânsito' when 'regularize' then 'Regularizado' when 'maintenance' then 'Em manutenção' else 'Baixado' end;
  insert into private.stock_movements(batch_id,item_id,owner_sector,source_cnes,source_location,source_status,target_cnes,target_location,state,reason,created_by,created_by_name,closed_at,closed_by_name)
  values(b,r.id,r.owner_sector,r.destination_cnes,r.destination,r.status,case when p_action in ('reserve','send') then p_target else r.destination_cnes end,case when p_action in ('reserve','send') then target_name else r.destination end,st,btrim(p_reason),p.id,p.name,case when p_action not in ('reserve','send') then clock_timestamp() end,case when p_action not in ('reserve','send') then p.name end) returning id into mid;
  insert into private.stock_movement_events(movement_id,actor_id,actor_name,next_state,reason) values(mid,p.id,p.name,st,btrim(p_reason));
  if p_action not in ('reserve','send') then
   perform set_config('sigst.formal_stock_move','yes',true);
   update public.stock_items set status=case p_action when 'regularize' then 'Em estoque' when 'maintenance' then 'Em manutenção' else 'Baixado' end,updated_at=now() where id=r.id;
   perform set_config('sigst.formal_stock_move','no',true);
  end if;
  insert into public.audit_events(actor_id,actor_name,action,object_type,object_id,sector,details) values(p.id,p.name,'Movimentação de estoque','Material',r.id::text,r.owner_sector,jsonb_build_object('movimentacao',mid,'lote',b,'situacao_anterior',r.status,'evento',st,'destino',target_name,'justificativa',p_reason));
  n:=n+1;
 end loop;
 if n<>cardinality(p_ids) then raise exception 'Equipamento não encontrado.';end if;
 return b;
end $$;
create or replace function public.stock_movement_decide(p_id uuid,p_action text,p_reason text) returns text language plpgsql security definer set search_path='' as $$
declare p public.profiles%rowtype; m private.stock_movements%rowtype; r public.stock_items%rowtype; st text; canmanage boolean; canreceive boolean;
begin
 select * into p from public.profiles where id=private.request_user_id() and active;
 if not found then raise exception 'Acesso não autorizado' using errcode='42501';end if;
 select * into m from private.stock_movements where id=p_id;
 if not found then raise exception 'Movimentação não localizada';end if;
 select * into r from public.stock_items where id=m.item_id for update;
 select * into m from private.stock_movements where id=p_id for update;
 canmanage:=private.can_work(m.owner_sector);
 canreceive:=private.is_admin() or (p.role='requester' and exists(select 1 from public.units u where u.name=p.unit and u.cnes=m.target_cnes)) or (canmanage and m.target_cnes is null);
 if length(btrim(coalesce(p_reason,''))) not between 3 and 1000 then raise exception 'Informe justificativa.';end if;
 if p_action='dispatch' and canmanage and m.state='Reservado' then st:='Em trânsito';
 elsif p_action='cancel' and canmanage and m.state in ('Reservado','Em trânsito','Divergência') then st:='Cancelado';
 elsif p_action='retry' and canmanage and m.state='Divergência' then st:='Em trânsito';
 elsif p_action='accept' and canreceive and m.state='Em trânsito' then st:='Recebido';
 elsif p_action='reject' and canreceive and m.state='Em trânsito' then st:='Divergência';
 else raise exception 'Ação não autorizada para esta movimentação.' using errcode='42501';end if;
 if st='Recebido' then
  if (r.status,r.destination_cnes,r.destination) is distinct from (m.source_status,m.source_cnes,m.source_location) then raise exception 'Origem alterada; cancele e revise a movimentação.';end if;
  perform set_config('sigst.formal_stock_move','yes',true);
  update public.stock_items set destination_cnes=m.target_cnes,destination=case when m.target_cnes is null then '' else m.target_location end,status=case when m.target_cnes is null then 'Em estoque' else 'Em unidade' end,recipient=p.name,sent_date=m.created_at::date,received_date=(clock_timestamp() at time zone 'America/Sao_Paulo')::date,receiver=p.name,updated_at=now() where id=m.item_id;
  perform set_config('sigst.formal_stock_move','no',true);
 end if;
 update private.stock_movements set state=st,decision_reason=btrim(p_reason),closed_at=case when st in ('Recebido','Cancelado') then clock_timestamp() end,closed_by_name=case when st in ('Recebido','Cancelado') then p.name end where id=p_id;
 insert into private.stock_movement_events(movement_id,actor_id,actor_name,previous_state,next_state,reason) values(p_id,p.id,p.name,m.state,st,btrim(p_reason));
 insert into public.audit_events(actor_id,actor_name,action,object_type,object_id,sector,details) values(p.id,p.name,'Movimentação de estoque','Material',m.item_id::text,m.owner_sector,jsonb_build_object('movimentacao',p_id,'situacao_anterior',m.state,'evento',st,'justificativa',p_reason));
 return st;
end $$;
create or replace function public.stock_movement_report() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare p public.profiles%rowtype; c text;
begin
 select * into p from public.profiles where id=private.request_user_id() and active;
 if not found or p.role not in ('admin','staff','requester') then raise exception 'Acesso não autorizado' using errcode='42501';end if;
 if p.role='requester' then select cnes into c from public.units where name=p.unit;if not found then raise exception 'Unidade inválida';end if;end if;
 return jsonb_build_object('items',(select coalesce(jsonb_agg(jsonb_build_object('id',r.id,'code',r.item_number,'sector',r.owner_sector,'origin',r.origin,'category',r.category,'brand',r.brand,'model',r.model,'serial',r.serial,'patrimony',r.patrimony,'quantity',r.quantity,'status',r.status,'cnes',r.destination_cnes,'location',r.destination,'pending',m.state) order by r.item_number),'[]') from public.stock_items r left join private.stock_movements m on m.item_id=r.id and m.state in ('Reservado','Em trânsito','Divergência') where private.can_work(r.owner_sector) or (c is not null and r.destination_cnes=c)),
 'movements',(select coalesce(jsonb_agg(jsonb_build_object('id',m.id,'batch',m.batch_id,'item_id',r.id,'code',r.item_number,'category',r.category,'model',r.model,'serial',r.serial,'patrimony',r.patrimony,'origin',r.origin,'sector',m.owner_sector,'source',m.source_location,'source_status',m.source_status,'target',m.target_location,'target_cnes',m.target_cnes,'state',m.state,'reason',m.reason,'created_at',m.created_at,'created_by',m.created_by_name,'closed_at',m.closed_at,'closed_by',m.closed_by_name,'events',(select coalesce(jsonb_agg(jsonb_build_object('date',ev.event_at,'actor',ev.actor_name,'state',ev.next_state,'reason',ev.reason) order by ev.id),'[]') from private.stock_movement_events ev where ev.movement_id=m.id)) order by m.created_at desc),'[]') from private.stock_movements m join public.stock_items r on r.id=m.item_id where private.can_work(m.owner_sector) or (c is not null and (m.target_cnes=c or m.source_cnes=c))),
 'units',(select coalesce(jsonb_agg(jsonb_build_object('cnes',u.cnes,'name',u.name) order by u.name),'[]') from public.units u where p.role<>'requester' or u.cnes=c));
end $$;
revoke all on function private.guard_stock_location(),public.stock_movement_start(uuid[],text,text,text),public.stock_movement_decide(uuid,text,text),public.stock_movement_report() from public,anonymous,authenticated;
grant execute on function public.stock_movement_start(uuid[],text,text,text),public.stock_movement_decide(uuid,text,text),public.stock_movement_report() to authenticated;
notify pgrst,'reload schema';
commit;

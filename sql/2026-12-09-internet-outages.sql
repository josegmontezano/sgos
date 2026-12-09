begin;
create table if not exists private.internet_outages(
 id uuid primary key default gen_random_uuid(), cnes text not null, unit text not null,
 started_at timestamptz not null default clock_timestamp(), ended_at timestamptz,
 opened_by text not null, opened_by_name text not null, closed_by text, closed_by_name text,
 check(ended_at is null or ended_at>=started_at));
create unique index if not exists internet_outages_one_open on private.internet_outages(cnes) where ended_at is null;
create index if not exists internet_outages_time on private.internet_outages(started_at desc,cnes);
alter table private.internet_outages enable row level security;
revoke all on private.internet_outages from public,anonymous,authenticated;
create or replace function public.internet_outage_record(p_offline boolean,p_event uuid default null) returns uuid
language plpgsql security definer set search_path='' as $$
declare p public.profiles%rowtype; u public.units%rowtype; event_id uuid;
begin
 select * into p from public.profiles where id=private.request_user_id() and active and role='requester';
 if not found then raise exception 'Somente gestores ativos da unidade podem registrar a conectividade.' using errcode='42501'; end if;
 select * into u from public.units where name=p.unit;
 if not found then raise exception 'Unidade não localizada.' using errcode='42501'; end if;
 if p_offline is null then raise exception 'Informe a situação da conexão.'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('internet_outage:'||u.cnes,0));
 if p_offline then
  insert into private.internet_outages(cnes,unit,opened_by,opened_by_name) values(u.cnes,u.name,p.id,p.name)
  on conflict(cnes) where ended_at is null do nothing returning id into event_id;
  if event_id is null then select id into event_id from private.internet_outages where cnes=u.cnes and ended_at is null; end if;
 else
  if p_event is null then raise exception 'Selecione a interrupção ativa.'; end if;
  update private.internet_outages set ended_at=greatest(clock_timestamp(),started_at),closed_by=p.id,closed_by_name=p.name where id=p_event and cnes=u.cnes and ended_at is null returning id into event_id;
  if event_id is null then
   select id into event_id from private.internet_outages where id=p_event and cnes=u.cnes and ended_at is not null;
   if not found then raise exception 'Interrupção não localizada para sua unidade.' using errcode='42501'; end if;
  end if;
 end if;
 return event_id;
end $$;
create or replace function public.internet_outage_report(p_month date) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare p public.profiles%rowtype; unit_cnes text; t0 timestamptz; t1 timestamptz; asof timestamptz:=statement_timestamp(); result jsonb;
begin
 select * into p from public.profiles where id=private.request_user_id() and active;
 if not found then raise exception 'Acesso não autorizado.' using errcode='42501'; end if;
 if p.role='requester' then
  select cnes into unit_cnes from public.units where name=p.unit;
  if not found then raise exception 'Unidade não localizada.' using errcode='42501'; end if;
 elsif not (private.is_admin() or (p.role='staff' and p.sector='TI')) then
  raise exception 'Acesso não autorizado.' using errcode='42501';
 end if;
 if p_month is null or extract(day from p_month)<>1 or p_month<date '2000-01-01' or p_month>date_trunc('month',asof at time zone 'America/Sao_Paulo')::date then raise exception 'Competência inválida.'; end if;
 t0:=p_month::timestamp at time zone 'America/Sao_Paulo';
 t1:=least((p_month+interval '1 month') at time zone 'America/Sao_Paulo',asof);
 select jsonb_build_object('now',asof,'from',t0,'to',t1,
 'active',(select coalesce(jsonb_agg(to_jsonb(o)-'opened_by'-'closed_by' order by o.started_at),'[]'::jsonb) from private.internet_outages o where (unit_cnes is null or o.cnes=unit_cnes) and o.ended_at is null),
 'rows',(select coalesce(jsonb_agg(to_jsonb(o)-'opened_by'-'closed_by' order by o.started_at desc),'[]'::jsonb) from private.internet_outages o where (unit_cnes is null or o.cnes=unit_cnes) and o.started_at<t1 and coalesce(o.ended_at,asof)>t0),
 'units',(select coalesce(jsonb_agg(jsonb_build_object('cnes',u.cnes,'name',u.name) order by u.name),'[]'::jsonb) from public.units u where unit_cnes is null or u.cnes=unit_cnes)) into result;
 return result;
end $$;
revoke all on function public.internet_outage_record(boolean,uuid),public.internet_outage_report(date) from public,anonymous,authenticated;
grant execute on function public.internet_outage_record(boolean,uuid),public.internet_outage_report(date) to authenticated;
notify pgrst,'reload schema';
commit;

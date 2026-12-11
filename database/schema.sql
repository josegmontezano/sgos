-- Execute apenas em um projeto Supabase exclusivo do SIGST (script histórico; não executar no Neon).
begin;
create schema if not exists private;
revoke all on schema private from public;
create table public.profiles (
 id uuid primary key references auth.users(id) on delete restrict,
 name text not null, email text not null, role text not null default 'pending' check(role in ('pending','requester','staff','admin')),
 sector text check(sector in ('Dados e Informações','TI','Manutenção')),
 unit text, active boolean not null default true,
 check(role <> 'staff' or sector is not null)
);
create table public.categories (name text primary key, sector text not null);
insert into public.categories values
('CNES','Dados e Informações'),('Produção','Dados e Informações'),('PEC — Treinamento','Dados e Informações'),('PEC — Inconsistência','Dados e Informações'),
('Rede de internet — Queda','TI'),('Rede de internet — Instabilidade','TI'),('Rede de internet — Lentidão','TI'),('Infraestrutura de rede','TI'),('Problemas nos computadores','TI'),
('Obras','Manutenção'),('Reformas','Manutenção'),('Manutenção','Manutenção'),('Remoção de itens avariados','Manutenção');
create table public.orders (
 id uuid primary key default gen_random_uuid(), protocol bigint generated always as identity unique,
 requester uuid not null references public.profiles(id), unit text not null check(length(trim(unit)) between 1 and 200), location text not null default '',
 category text not null references public.categories(name), sector text not null,
 title text not null check(length(trim(title)) between 1 and 200), description text not null check(length(trim(description)) between 1 and 4000),
 priority text not null default 'Normal' check(priority in ('Baixa','Normal','Alta','Urgente')),
 status text not null default 'Aberta' check(status in ('Aberta','Em análise','Agendada','Em execução','Aguardando retorno','Aguardando material','Concluída','Cancelada')),
 assigned_to text, next_visit timestamptz, routine text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), closed_at timestamptz
);
create table public.evolutions (
 id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id) on delete restrict,
 author uuid not null references public.profiles(id), author_name text not null, created_at timestamptz not null default now(),
 status text not null, findings text not null default '', action text not null check(length(trim(action)) between 1 and 4000), pending text not null default '',
 assigned_to text, next_visit timestamptz, routine text
);
create index on public.orders(requester); create index on public.orders(sector,status); create index on public.orders(next_visit); create index on public.evolutions(order_id,created_at);
create function private.is_admin() returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.profiles where id=(select auth.uid()) and active and role='admin') $$;
create function private.can_work(s text) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.profiles where id=(select auth.uid()) and active and (role='admin' or (role='staff' and sector=s))) $$;
create function private.can_read(r uuid,s text) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.profiles where id=(select auth.uid()) and active and role<>'pending' and (id=r or role='admin' or (role='staff' and sector=s))) $$;
create function private.new_profile() returns trigger language plpgsql security definer set search_path='' as $$ begin insert into public.profiles(id,name,email) values(new.id,left(coalesce(nullif(new.raw_user_meta_data->>'name',''),new.email,'Usuário'),200),coalesce(new.email,'')); return new; end $$;
create trigger sgos_new_profile after insert on auth.users for each row execute function private.new_profile();
create function private.prepare_order() returns trigger language plpgsql security definer set search_path='' as $$
declare p public.profiles%rowtype;
begin
 select * into p from public.profiles where id=auth.uid() and active and role<>'pending';
 if not found then raise exception 'Acesso ainda não aprovado'; end if;
 new.requester:=p.id; new.sector:=(select sector from public.categories where name=new.category);
 if p.unit is not null and trim(p.unit)<>'' and p.role='requester' then new.unit:=p.unit; end if;
 new.status:='Aberta'; new.created_at:=now(); new.updated_at:=now(); new.assigned_to:=null; new.next_visit:=null; new.routine:=null; new.closed_at:=null;
 return new;
end $$;
create trigger prepare_order before insert on public.orders for each row execute function private.prepare_order();
create function private.opening_event() returns trigger language plpgsql security definer set search_path='' as $$ begin insert into public.evolutions(order_id,author,author_name,status,action) values(new.id,new.requester,(select name from public.profiles where id=new.requester),'Aberta','Ordem registrada e encaminhada automaticamente.'); return new; end $$;
create trigger opening_event after insert on public.orders for each row execute function private.opening_event();
create function private.apply_evolution() returns trigger language plpgsql security definer set search_path='' as $$
declare o public.orders%rowtype; p public.profiles%rowtype;
begin
 if pg_trigger_depth()>1 then return new; end if;
 select * into o from public.orders where id=new.order_id for update;
 if not found or not private.can_work(o.sector) then raise exception 'Sem acesso ao setor'; end if;
 select * into p from public.profiles where id=auth.uid();
 if new.status not in ('Em análise','Agendada','Em execução','Aguardando retorno','Aguardando material','Concluída','Cancelada') then raise exception 'Situação inválida'; end if;
 if o.status='Cancelada' or (o.status='Concluída' and new.status<>'Em análise') then raise exception 'Ordem encerrada'; end if;
 if trim(coalesce(new.assigned_to,''))='' then raise exception 'Informe responsável'; end if;
 if new.status in ('Agendada','Aguardando retorno') and new.next_visit is null then raise exception 'Informe data de acompanhamento'; end if;
 if new.status='Concluída' and trim(new.findings)='' then raise exception 'Informe o diagnóstico'; end if;
 new.author:=p.id; new.author_name:=p.name; new.created_at:=now();
 update public.orders set status=new.status,assigned_to=new.assigned_to,next_visit=case when new.status in ('Concluída','Cancelada') then null else new.next_visit end,routine=new.routine,updated_at=now(),closed_at=case when new.status in ('Concluída','Cancelada') then now() else null end where id=o.id;
 return new;
end $$;
create trigger apply_evolution before insert on public.evolutions for each row execute function private.apply_evolution();
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.orders enable row level security;
alter table public.evolutions enable row level security;
create policy profile_read on public.profiles for select to authenticated using(id=(select auth.uid()) or (select private.is_admin()));
create policy profile_admin on public.profiles for update to authenticated using((select private.is_admin())) with check((select private.is_admin()));
create policy category_read on public.categories for select to authenticated using(true);
create policy order_read on public.orders for select to authenticated using(private.can_read(requester,sector));
create policy order_create on public.orders for insert to authenticated with check(requester=(select auth.uid()) and private.can_read(requester,sector));
create policy evolution_read on public.evolutions for select to authenticated using(exists(select 1 from public.orders o where o.id=order_id and private.can_read(o.requester,o.sector)));
create policy evolution_create on public.evolutions for insert to authenticated with check(author=(select auth.uid()) and exists(select 1 from public.orders o where o.id=order_id and private.can_work(o.sector)));
revoke all on public.profiles,public.categories,public.orders,public.evolutions from anon,authenticated;
grant select on public.profiles,public.categories,public.orders,public.evolutions to authenticated;
grant update(role,sector,unit,active) on public.profiles to authenticated;
grant insert(unit,location,category,title,description,priority) on public.orders to authenticated;
grant insert(order_id,status,findings,action,pending,assigned_to,next_visit,routine) on public.evolutions to authenticated;
grant usage,select on sequence public.orders_protocol_seq to authenticated;
grant usage on schema private to authenticated;
revoke all on all functions in schema private from public,anon,authenticated;
grant execute on function private.is_admin(),private.can_work(text),private.can_read(uuid,text) to authenticated;
commit;
-- Após criar e confirmar a conta do administrador no Auth, executar MANUALMENTE:
-- update public.profiles set role='admin' where email='EMAIL_DO_ADMINISTRADOR';

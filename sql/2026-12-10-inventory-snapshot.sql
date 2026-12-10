-- Read-only inventory bootstrap: one request, no full movement history.
create or replace function public.stock_inventory_snapshot() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare p public.profiles%rowtype;
begin
 select * into p from public.profiles where id=private.request_user_id() and active;
 if not found or not (p.role='admin' or (p.role='staff' and p.sector in ('TI','Dados e Informações'))) then
  raise exception 'Acesso não autorizado.' using errcode='42501';
 end if;
 return jsonb_build_object(
 'stock',(select coalesce(jsonb_agg(to_jsonb(s) order by s.item_number),'[]'::jsonb) from public.stock_items s where p.role='admin' or s.owner_sector=p.sector),
 'units',(select coalesce(jsonb_agg(jsonb_build_object('cnes',u.cnes,'name',u.name) order by u.name),'[]'::jsonb) from public.units u),
 'movements',(select coalesce(jsonb_agg(jsonb_build_object('id',m.id,'item_id',m.item_id,'code',s.item_number,'state',m.state,'target',m.target_location,'target_cnes',m.target_cnes,'reason',m.reason)),'[]'::jsonb) from private.stock_movements m join public.stock_items s on s.id=m.item_id where m.state in ('Reservado','Em trânsito','Divergência') and (p.role='admin' or (m.owner_sector=p.sector and s.owner_sector=p.sector)))
 );
end $$;
revoke all on function public.stock_inventory_snapshot() from public,anonymous,authenticated;
grant execute on function public.stock_inventory_snapshot() to authenticated;
notify pgrst,'reload schema';

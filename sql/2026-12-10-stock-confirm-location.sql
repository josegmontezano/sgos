-- Confirm existing physical location of legacy stock, never fabricate a receipt.
create or replace function public.stock_confirm_location(p_item uuid,p_cnes text,p_expected_status text,p_expected_cnes text) returns uuid
language plpgsql security definer set search_path='' as $$
declare p public.profiles%rowtype; r public.stock_items%rowtype; dest text; mid uuid; batch uuid:=gen_random_uuid(); new_status text; note text:='Localização física existente conferida na planilha (não é transferência)';
begin
 select * into p from public.profiles where id=private.request_user_id() and active;
 if not found then raise exception 'Acesso não autorizado.' using errcode='42501';end if;
 select * into r from public.stock_items where id=p_item for update;
 if not found or not private.can_work(r.owner_sector) then raise exception 'Equipamento não autorizado.' using errcode='42501';end if;
 if (r.status,r.destination_cnes) is distinct from (p_expected_status,p_expected_cnes) then raise exception 'Equipamento alterado por outro usuário. Atualize a planilha.';end if;
 if not (r.status='Não informado' or (r.status='Em unidade' and r.destination_cnes is null)) then raise exception 'Localização já definida. Utilize transferência ou devolução.';end if;
 if exists(select 1 from private.stock_movements where item_id=r.id and state in ('Reservado','Em trânsito','Divergência')) then raise exception 'Equipamento possui movimentação aberta.';end if;
 if p_cnes is null then dest:='Estoque central';new_status:='Em estoque';else select name into dest from public.units where cnes=p_cnes;if not found then raise exception 'Unidade inválida.';end if;new_status:='Em unidade';end if;
 perform pg_catalog.set_config('sigst.formal_stock_move','yes',true);
 update public.stock_items set status=new_status,destination_cnes=p_cnes,destination=case when p_cnes is null then '' else dest end,updated_at=now() where id=r.id;
 perform pg_catalog.set_config('sigst.formal_stock_move','no',true);
 insert into private.stock_movements(batch_id,item_id,owner_sector,source_cnes,source_location,source_status,target_cnes,target_location,state,reason,created_by,created_by_name,closed_at,closed_by_name)
 values(batch,r.id,r.owner_sector,r.destination_cnes,r.destination,r.status,p_cnes,dest,'Regularizado',note,p.id,p.name,clock_timestamp(),p.name) returning id into mid;
 insert into private.stock_movement_events(movement_id,actor_id,actor_name,next_state,reason) values(mid,p.id,p.name,'Regularizado',note);
 insert into public.audit_events(actor_id,actor_name,action,object_type,object_id,sector,details) values(p.id,p.name,'Conferência de localização','Material',r.id::text,r.owner_sector,jsonb_build_object('movimentacao',mid,'situacao_anterior',r.status,'cnes_anterior',r.destination_cnes,'localizacao_anterior',r.destination,'situacao_nova',new_status,'destino',dest,'cnes_novo',p_cnes,'evento','Regularizado'));
 return mid;
end $$;
revoke all on function public.stock_confirm_location(uuid,text,text,text) from public,anonymous,authenticated;
grant execute on function public.stock_confirm_location(uuid,text,text,text) to authenticated;
notify pgrst,'reload schema';

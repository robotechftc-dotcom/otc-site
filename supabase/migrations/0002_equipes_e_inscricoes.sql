-- =====================================================================
-- OTC · Migração 0002: limite de 4 pessoas por equipe, convites,
-- capitania, saída da equipe e cancelamento de inscrição.
--
-- Rode depois da 0001: Supabase > SQL Editor > cole tudo > Run.
-- =====================================================================

-- Máximo de pessoas por equipe (capitão incluído)
create or replace function public.limite_membros() returns int
language sql immutable as $$ select 4 $$;

-- Barreira no banco: nenhuma equipe passa de 4, venha a entrada de onde vier
create or replace function public.checar_limite_membros() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext(new.equipe_id::text));
  if (select count(*) from public.membros_equipe where equipe_id = new.equipe_id) >= public.limite_membros() then
    raise exception 'equipe_cheia' using errcode = '23514';
  end if;
  return new;
end $$;

drop trigger if exists membros_limite on public.membros_equipe;
create trigger membros_limite
  before insert on public.membros_equipe
  for each row execute function public.checar_limite_membros();

-- Convites: padrão de 3 usos (completa as 4 vagas) e no máximo 10
alter table public.convites alter column max_usos set default 3;
alter table public.convites drop constraint if exists convites_max_usos_check;
update public.convites set max_usos = least(max_usos, 10);
alter table public.convites add constraint convites_max_usos_check check (max_usos between 1 and 10);

-- O capitão não sai por "remover membro": usa transferir capitania ou sair_da_equipe
drop policy if exists "membros: sair ou remover" on public.membros_equipe;
create policy "membros: capitão remove membro" on public.membros_equipe for delete
  using ((papel = 'membro' and public.eh_capitao(equipe_id)) or public.eh_coordenacao());

-- ---------------------------------------------------------------------
-- Ver um convite antes de entrar (funciona sem login, mostra só o necessário)
-- ---------------------------------------------------------------------
create or replace function public.info_convite(p_token text)
returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'equipe',   e.nome,
    'cidade',   e.cidade,
    'uf',       e.uf,
    'membros',  (select count(*) from public.membros_equipe m where m.equipe_id = e.id),
    'limite',   public.limite_membros(),
    'valido',   not c.revogado and c.expira_em > now() and c.usos < c.max_usos
                and (select count(*) from public.membros_equipe m where m.equipe_id = e.id) < public.limite_membros()
  )
  from public.convites c join public.equipes e on e.id = c.equipe_id
  where c.token = p_token
$$;

-- ---------------------------------------------------------------------
-- Aceitar convite: agora com aviso claro de equipe cheia
-- ---------------------------------------------------------------------
create or replace function public.aceitar_convite(p_token text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_conv public.convites;
  v_temp text;
begin
  if auth.uid() is null then
    raise exception 'nao_autenticado' using errcode = '28000';
  end if;

  select * into v_conv from public.convites where token = p_token for update;
  if not found or v_conv.revogado or v_conv.expira_em < now() or v_conv.usos >= v_conv.max_usos then
    raise exception 'convite_invalido' using errcode = 'P0002';
  end if;

  select temporada_id into v_temp from public.equipes where id = v_conv.equipe_id;
  if exists (select 1 from public.membros_equipe where perfil_id = auth.uid() and temporada_id = v_temp) then
    raise exception 'ja_tem_equipe' using errcode = '23505';
  end if;
  if (select count(*) from public.membros_equipe where equipe_id = v_conv.equipe_id) >= public.limite_membros() then
    raise exception 'equipe_cheia' using errcode = '23514';
  end if;

  insert into public.membros_equipe (equipe_id, perfil_id, temporada_id, papel)
  values (v_conv.equipe_id, auth.uid(), v_temp, 'membro');

  update public.convites set usos = usos + 1 where id = v_conv.id;
  return v_conv.equipe_id;
end $$;

-- ---------------------------------------------------------------------
-- Passar a capitania para outro membro
-- ---------------------------------------------------------------------
create or replace function public.transferir_capitania(p_equipe uuid, p_novo uuid)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.eh_capitao(p_equipe) then
    raise exception 'somente_capitao' using errcode = '42501';
  end if;
  if not exists (select 1 from public.membros_equipe where equipe_id = p_equipe and perfil_id = p_novo and papel = 'membro') then
    raise exception 'membro_inexistente' using errcode = 'P0002';
  end if;
  update public.membros_equipe set papel = 'membro'  where equipe_id = p_equipe and perfil_id = auth.uid();
  update public.membros_equipe set papel = 'capitao' where equipe_id = p_equipe and perfil_id = p_novo;
end $$;

-- ---------------------------------------------------------------------
-- Sair da equipe. Capitão com outros membros precisa transferir antes.
-- Capitão sozinho: a equipe é apagada (só se não houver inscrição aprovada).
-- ---------------------------------------------------------------------
create or replace function public.sair_da_equipe(p_equipe uuid)
returns text
language plpgsql security definer set search_path = public as $$
declare
  v_papel public.papel_equipe;
  v_total int;
begin
  select papel into v_papel from public.membros_equipe where equipe_id = p_equipe and perfil_id = auth.uid();
  if not found then
    raise exception 'nao_e_membro' using errcode = '42501';
  end if;

  select count(*) into v_total from public.membros_equipe where equipe_id = p_equipe;

  if v_papel = 'membro' then
    delete from public.membros_equipe where equipe_id = p_equipe and perfil_id = auth.uid();
    return 'saiu';
  end if;

  if v_total > 1 then
    raise exception 'transfira_capitania' using errcode = '22023';
  end if;
  if exists (select 1 from public.inscricoes where equipe_id = p_equipe and status = 'aprovada') then
    raise exception 'inscricao_aprovada' using errcode = '22023';
  end if;

  delete from public.equipes where id = p_equipe;
  return 'equipe_apagada';
end $$;

-- ---------------------------------------------------------------------
-- O capitão cancela uma inscrição que ainda não foi analisada
-- ---------------------------------------------------------------------
create or replace function public.cancelar_inscricao(p_inscricao uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_equipe uuid;
begin
  select equipe_id into v_equipe from public.inscricoes where id = p_inscricao and status = 'enviada';
  if not found then
    raise exception 'inscricao_nao_pendente' using errcode = 'P0002';
  end if;
  if not public.eh_capitao(v_equipe) then
    raise exception 'somente_capitao' using errcode = '42501';
  end if;
  update public.inscricoes set status = 'cancelada', decidida_em = now(), decidida_por = auth.uid()
   where id = p_inscricao;
end $$;

-- Permissões
revoke all on function public.transferir_capitania(uuid, uuid) from public, anon;
revoke all on function public.sair_da_equipe(uuid)            from public, anon;
revoke all on function public.cancelar_inscricao(uuid)        from public, anon;
grant execute on function public.transferir_capitania(uuid, uuid) to authenticated;
grant execute on function public.sair_da_equipe(uuid)            to authenticated;
grant execute on function public.cancelar_inscricao(uuid)        to authenticated;
grant execute on function public.info_convite(text)              to anon, authenticated;

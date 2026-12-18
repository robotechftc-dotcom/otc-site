-- =====================================================================
-- OTC — Online Tech Challenge · Portal de inscrição
-- Migração 0001: esquema inicial, regras de acesso (RLS) e dados base
--
-- Como usar: Supabase > SQL Editor > cole este arquivo inteiro > Run.
-- O mesmo projeto Supabase será usado pelo simulador (login único).
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------
create type public.papel_usuario    as enum ('membro', 'coordenacao');
create type public.papel_equipe     as enum ('capitao', 'membro');
create type public.status_estadual  as enum ('em_preparacao', 'inscricoes_abertas', 'inscricoes_fechadas', 'em_andamento', 'encerrado');
create type public.status_inscricao as enum ('enviada', 'aprovada', 'recusada', 'cancelada');
create type public.fase_partida     as enum ('qualificatoria', 'playoff', 'final');

-- ---------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------
create table public.temporadas (
  id         text primary key,                      -- ex.: '2026-27'
  nome       text not null,
  ativa      boolean not null default false,
  criada_em  timestamptz not null default now()
);
create unique index temporadas_uma_ativa on public.temporadas (ativa) where ativa;

create table public.perfis (
  id                uuid primary key references auth.users (id) on delete cascade,
  nome              text not null check (char_length(nome) between 2 and 120),
  data_nascimento   date check (data_nascimento > date '1900-01-01'),
  cidade            text check (char_length(cidade) <= 120),
  uf                char(2) check (uf ~ '^[A-Z]{2}$'),
  escola            text check (char_length(escola) <= 160),
  papel             public.papel_usuario not null default 'membro',
  aceitou_termos_em timestamptz,
  criado_em         timestamptz not null default now(),
  atualizado_em     timestamptz not null default now()
);

create table public.equipes (
  id           uuid primary key default gen_random_uuid(),
  temporada_id text not null references public.temporadas (id),
  nome         text not null check (char_length(nome) between 2 and 80),
  cidade       text check (char_length(cidade) <= 120),
  uf           char(2) check (uf ~ '^[A-Z]{2}$'),
  escola       text check (char_length(escola) <= 160),
  criada_por   uuid references public.perfis (id) on delete set null,
  criada_em    timestamptz not null default now()
);
create unique index equipes_nome_unico on public.equipes (temporada_id, lower(nome));

create table public.membros_equipe (
  equipe_id    uuid not null references public.equipes (id) on delete cascade,
  perfil_id    uuid not null references public.perfis (id) on delete cascade,
  temporada_id text not null references public.temporadas (id),
  papel        public.papel_equipe not null default 'membro',
  entrou_em    timestamptz not null default now(),
  primary key (equipe_id, perfil_id),
  unique (perfil_id, temporada_id)                  -- uma equipe por pessoa por temporada
);
create index membros_equipe_perfil on public.membros_equipe (perfil_id);

create table public.convites (
  id         uuid primary key default gen_random_uuid(),
  equipe_id  uuid not null references public.equipes (id) on delete cascade,
  token      text not null unique default encode(gen_random_bytes(16), 'hex'),
  criado_por uuid references public.perfis (id) on delete set null,
  expira_em  timestamptz not null default now() + interval '7 days',
  max_usos   int not null default 20 check (max_usos between 1 and 50),
  usos       int not null default 0,
  revogado   boolean not null default false,
  criado_em  timestamptz not null default now()
);

create table public.estaduais (
  id                  uuid primary key default gen_random_uuid(),
  temporada_id        text not null references public.temporadas (id),
  uf                  char(2) not null check (uf ~ '^[A-Z]{2}$'),
  nome                text not null,
  status              public.status_estadual not null default 'em_preparacao',
  data_prevista       date,                         -- sempre com ano; null = "A definir"
  campea_equipe_id    uuid references public.equipes (id) on delete set null,
  finalista_equipe_id uuid references public.equipes (id) on delete set null,
  observacao          text,
  atualizado_em       timestamptz not null default now(),
  unique (temporada_id, uf)
);

create table public.inscricoes (
  id            uuid primary key default gen_random_uuid(),
  equipe_id     uuid not null references public.equipes (id) on delete cascade,
  estadual_id   uuid not null references public.estaduais (id) on delete cascade,
  temporada_id  text not null references public.temporadas (id),
  status        public.status_inscricao not null default 'enviada',
  motivo        text check (char_length(motivo) <= 500),
  enviada_por   uuid references public.perfis (id) on delete set null,
  enviada_em    timestamptz not null default now(),
  decidida_por  uuid references public.perfis (id) on delete set null,
  decidida_em   timestamptz
);
-- uma inscrição ativa por equipe por temporada (pode reenviar depois de recusada/cancelada)
create unique index inscricoes_uma_ativa on public.inscricoes (equipe_id, temporada_id)
  where status in ('enviada', 'aprovada');
create index inscricoes_estadual on public.inscricoes (estadual_id, status);

create table public.partidas (
  id                  uuid primary key default gen_random_uuid(),
  estadual_id         uuid not null references public.estaduais (id) on delete cascade,
  fase                public.fase_partida not null,
  numero              int not null check (numero > 0),
  jogada_em           timestamptz not null default now(),
  fonte               text not null default 'simulador' check (fonte in ('simulador', 'manual')),
  chave_idempotencia  text unique,                  -- Idempotency-Key enviada pelo simulador
  hash_corpo          text,                         -- detecta mesma chave com corpo diferente (409)
  corrigida_por       uuid references public.perfis (id) on delete set null,
  corrigida_em        timestamptz,
  criada_em           timestamptz not null default now(),
  unique (estadual_id, fase, numero)
);
create index partidas_paginacao on public.partidas (estadual_id, jogada_em desc, id desc);

create table public.partida_equipes (
  partida_id uuid not null references public.partidas (id) on delete cascade,
  equipe_id  uuid not null references public.equipes (id) on delete cascade,
  alianca    text check (alianca in ('vermelha', 'azul')),
  pontos     int not null check (pontos >= 0),
  detalhes   jsonb not null default '{}'::jsonb,   -- formato livre até o simulador existir
  primary key (partida_id, equipe_id)
);
create index partida_equipes_equipe on public.partida_equipes (equipe_id);

create table public.cursos (
  id        uuid primary key default gen_random_uuid(),
  titulo    text not null,
  descricao text,
  ordem     int not null default 0,
  publicado boolean not null default false,
  criado_em timestamptz not null default now()
);

create table public.aulas (
  id           uuid primary key default gen_random_uuid(),
  curso_id     uuid not null references public.cursos (id) on delete cascade,
  titulo       text not null,
  youtube_id   text not null check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  duracao_min  int check (duracao_min > 0),
  ordem        int not null default 0,
  publicada    boolean not null default false,
  criada_em    timestamptz not null default now()
);

create table public.progresso_aulas (
  perfil_id    uuid not null references public.perfis (id) on delete cascade,
  aula_id      uuid not null references public.aulas (id) on delete cascade,
  concluida_em timestamptz not null default now(),
  primary key (perfil_id, aula_id)
);

create table public.portfolio_entradas (
  id            uuid primary key default gen_random_uuid(),
  equipe_id     uuid not null references public.equipes (id) on delete cascade,
  autor_id      uuid references public.perfis (id) on delete set null,
  meta          text not null check (char_length(meta) between 2 and 500),
  estrategia    text check (char_length(estrategia) <= 4000),
  resultado     text check (char_length(resultado) <= 4000),
  ajuste        text check (char_length(ajuste) <= 4000),
  partida_id    uuid references public.partidas (id) on delete set null,
  evidencia_url text check (evidencia_url ~ '^https://'),
  criada_em     timestamptz not null default now(),
  atualizada_em timestamptz not null default now()
);
create index portfolio_equipe on public.portfolio_entradas (equipe_id, criada_em desc);

-- ---------------------------------------------------------------------
-- Funções auxiliares (usadas nas regras de acesso)
-- ---------------------------------------------------------------------
create or replace function public.temporada_ativa() returns text
language sql stable security definer set search_path = public as $$
  select id from public.temporadas where ativa limit 1
$$;

create or replace function public.eh_coordenacao() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfis where id = auth.uid() and papel = 'coordenacao')
$$;

create or replace function public.eh_membro(p_equipe uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.membros_equipe where equipe_id = p_equipe and perfil_id = auth.uid())
$$;

create or replace function public.eh_capitao(p_equipe uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.membros_equipe
                 where equipe_id = p_equipe and perfil_id = auth.uid() and papel = 'capitao')
$$;

create or replace function public.mesma_equipe(p_perfil uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.membros_equipe a
                 join public.membros_equipe b on a.equipe_id = b.equipe_id
                 where a.perfil_id = auth.uid() and b.perfil_id = p_perfil)
$$;

-- ---------------------------------------------------------------------
-- Gatilhos
-- ---------------------------------------------------------------------
-- Cria o perfil a partir dos dados enviados no cadastro (auth.signUp options.data)
create or replace function public.criar_perfil_novo_usuario() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  d jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.perfis (id, nome, data_nascimento, cidade, uf, escola, aceitou_termos_em)
  values (
    new.id,
    coalesce(nullif(trim(d->>'nome'), ''), split_part(new.email, '@', 1)),
    nullif(d->>'data_nascimento', '')::date,
    nullif(trim(d->>'cidade'), ''),
    nullif(upper(d->>'uf'), ''),
    nullif(trim(d->>'escola'), ''),
    case when (d->>'aceitou_termos')::boolean then now() end
  );
  return new;
end $$;

create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.criar_perfil_novo_usuario();

-- Ninguém promove a si mesmo a coordenação pelo site.
-- Pelo SQL Editor (sem usuário logado) a mudança é permitida.
create or replace function public.proteger_papel() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.papel is distinct from old.papel and auth.uid() is not null and not public.eh_coordenacao() then
    raise exception 'Somente a coordenação altera papéis' using errcode = '42501';
  end if;
  new.atualizado_em := now();
  return new;
end $$;

create trigger perfis_proteger_papel
  before update on public.perfis
  for each row execute function public.proteger_papel();

create or replace function public.tocar_atualizado_em() returns trigger
language plpgsql as $$
begin
  new.atualizado_em := now();
  return new;
end $$;

create trigger estaduais_tocar before update on public.estaduais
  for each row execute function public.tocar_atualizado_em();
create trigger portfolio_tocar before update on public.portfolio_entradas
  for each row execute function public.tocar_atualizado_em();

-- ---------------------------------------------------------------------
-- Ações do site (RPC). Fazem várias escritas de uma vez, com as regras no banco.
-- ---------------------------------------------------------------------

-- Cria a equipe e coloca quem criou como capitão.
create or replace function public.criar_equipe(p_nome text, p_cidade text, p_uf text, p_escola text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_temp   text := public.temporada_ativa();
  v_equipe uuid;
begin
  if auth.uid() is null then
    raise exception 'nao_autenticado' using errcode = '28000';
  end if;
  if exists (select 1 from public.membros_equipe where perfil_id = auth.uid() and temporada_id = v_temp) then
    raise exception 'ja_tem_equipe' using errcode = '23505';
  end if;

  insert into public.equipes (temporada_id, nome, cidade, uf, escola, criada_por)
  values (v_temp, trim(p_nome), nullif(trim(p_cidade), ''), nullif(upper(p_uf), ''), nullif(trim(p_escola), ''), auth.uid())
  returning id into v_equipe;

  insert into public.membros_equipe (equipe_id, perfil_id, temporada_id, papel)
  values (v_equipe, auth.uid(), v_temp, 'capitao');

  return v_equipe;
end $$;

-- Entra numa equipe pelo link de convite.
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

  insert into public.membros_equipe (equipe_id, perfil_id, temporada_id, papel)
  values (v_conv.equipe_id, auth.uid(), v_temp, 'membro');

  update public.convites set usos = usos + 1 where id = v_conv.id;
  return v_conv.equipe_id;
end $$;

-- O capitão envia a inscrição para um estadual com inscrições abertas.
create or replace function public.enviar_inscricao(p_equipe uuid, p_uf text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_est public.estaduais;
  v_id  uuid;
begin
  if not public.eh_capitao(p_equipe) then
    raise exception 'somente_capitao' using errcode = '42501';
  end if;

  select e.* into v_est from public.estaduais e
  join public.equipes q on q.temporada_id = e.temporada_id
  where q.id = p_equipe and e.uf = upper(p_uf);

  if not found then
    raise exception 'estadual_inexistente' using errcode = 'P0002';
  end if;
  if v_est.status <> 'inscricoes_abertas' then
    raise exception 'inscricoes_fechadas' using errcode = '22023';
  end if;

  insert into public.inscricoes (equipe_id, estadual_id, temporada_id, enviada_por)
  values (p_equipe, v_est.id, v_est.temporada_id, auth.uid())
  returning id into v_id;

  return v_id;
end $$;

-- A coordenação aprova ou recusa (recusa exige motivo).
create or replace function public.decidir_inscricao(p_inscricao uuid, p_status public.status_inscricao, p_motivo text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.eh_coordenacao() then
    raise exception 'somente_coordenacao' using errcode = '42501';
  end if;
  if p_status not in ('aprovada', 'recusada') then
    raise exception 'status_invalido' using errcode = '22023';
  end if;
  if p_status = 'recusada' and coalesce(trim(p_motivo), '') = '' then
    raise exception 'motivo_obrigatorio' using errcode = '22023';
  end if;

  update public.inscricoes
     set status = p_status, motivo = nullif(trim(p_motivo), ''),
         decidida_por = auth.uid(), decidida_em = now()
   where id = p_inscricao and status = 'enviada';

  if not found then
    raise exception 'inscricao_nao_pendente' using errcode = 'P0002';
  end if;
end $$;

-- Números públicos da home. Não conta inscrições recusadas ou canceladas.
create or replace function public.estatisticas_publicas()
returns json
language sql stable security definer set search_path = public as $$
  with ativas as (
    select i.equipe_id from public.inscricoes i
    where i.temporada_id = public.temporada_ativa() and i.status in ('enviada', 'aprovada')
  )
  select json_build_object(
    'equipes',  (select count(*) from ativas),
    'pessoas',  (select count(*) from public.membros_equipe m join ativas a using (equipe_id)),
    'cidades',  (select count(distinct (lower(e.cidade), e.uf)) from public.equipes e join ativas a on a.equipe_id = e.id where e.cidade is not null),
    'escolas',  (select count(distinct lower(e.escola)) from public.equipes e join ativas a on a.equipe_id = e.id where e.escola is not null),
    'estados_abertos', (select count(*) from public.estaduais
                        where temporada_id = public.temporada_ativa() and status = 'inscricoes_abertas')
  )
$$;

-- Quem pode executar cada função
revoke all on function public.criar_equipe(text, text, text, text)                         from public, anon;
revoke all on function public.aceitar_convite(text)                                         from public, anon;
revoke all on function public.enviar_inscricao(uuid, text)                                  from public, anon;
revoke all on function public.decidir_inscricao(uuid, public.status_inscricao, text)        from public, anon;
grant execute on function public.criar_equipe(text, text, text, text)                       to authenticated;
grant execute on function public.aceitar_convite(text)                                      to authenticated;
grant execute on function public.enviar_inscricao(uuid, text)                               to authenticated;
grant execute on function public.decidir_inscricao(uuid, public.status_inscricao, text)     to authenticated;
grant execute on function public.estatisticas_publicas()                                    to anon, authenticated;

-- ---------------------------------------------------------------------
-- Regras de acesso (RLS)
-- ---------------------------------------------------------------------
alter table public.temporadas         enable row level security;
alter table public.perfis             enable row level security;
alter table public.equipes            enable row level security;
alter table public.membros_equipe     enable row level security;
alter table public.convites           enable row level security;
alter table public.estaduais          enable row level security;
alter table public.inscricoes         enable row level security;
alter table public.partidas           enable row level security;
alter table public.partida_equipes    enable row level security;
alter table public.cursos             enable row level security;
alter table public.aulas              enable row level security;
alter table public.progresso_aulas    enable row level security;
alter table public.portfolio_entradas enable row level security;

-- Temporadas e estaduais: leitura pública, escrita da coordenação
create policy "temporadas: leitura pública" on public.temporadas for select using (true);
create policy "temporadas: coordenação edita" on public.temporadas for all
  using (public.eh_coordenacao()) with check (public.eh_coordenacao());

create policy "estaduais: leitura pública" on public.estaduais for select using (true);
create policy "estaduais: coordenação edita" on public.estaduais for all
  using (public.eh_coordenacao()) with check (public.eh_coordenacao());

-- Perfis: a própria pessoa, colegas de equipe e coordenação
create policy "perfis: ver" on public.perfis for select
  using (id = auth.uid() or public.mesma_equipe(id) or public.eh_coordenacao());
create policy "perfis: editar o próprio" on public.perfis for update
  using (id = auth.uid() or public.eh_coordenacao())
  with check (id = auth.uid() or public.eh_coordenacao());

-- Equipes: nomes são públicos (aparecem em resultados). Criação só pela função criar_equipe.
create policy "equipes: leitura pública" on public.equipes for select using (true);
create policy "equipes: capitão ou coordenação edita" on public.equipes for update
  using (public.eh_capitao(id) or public.eh_coordenacao())
  with check (public.eh_capitao(id) or public.eh_coordenacao());
create policy "equipes: coordenação apaga" on public.equipes for delete using (public.eh_coordenacao());

-- Membros: entrada só pelas funções; sair, ou o capitão remover
create policy "membros: ver" on public.membros_equipe for select
  using (perfil_id = auth.uid() or public.eh_membro(equipe_id) or public.eh_coordenacao());
create policy "membros: sair ou remover" on public.membros_equipe for delete
  using (perfil_id = auth.uid() or public.eh_capitao(equipe_id) or public.eh_coordenacao());

-- Convites: o capitão gerencia
create policy "convites: capitão vê" on public.convites for select
  using (public.eh_capitao(equipe_id) or public.eh_coordenacao());
create policy "convites: capitão cria" on public.convites for insert
  with check (public.eh_capitao(equipe_id) and criado_por = auth.uid());
create policy "convites: capitão revoga" on public.convites for update
  using (public.eh_capitao(equipe_id) or public.eh_coordenacao())
  with check (public.eh_capitao(equipe_id) or public.eh_coordenacao());

-- Inscrições: a equipe vê as suas; escrita só pelas funções
create policy "inscricoes: ver" on public.inscricoes for select
  using (public.eh_membro(equipe_id) or public.eh_coordenacao());

-- Partidas: leitura pública; escrita da coordenação (o simulador usa a chave de serviço)
create policy "partidas: leitura pública" on public.partidas for select using (true);
create policy "partidas: coordenação edita" on public.partidas for all
  using (public.eh_coordenacao()) with check (public.eh_coordenacao());
create policy "partida_equipes: leitura pública" on public.partida_equipes for select using (true);
create policy "partida_equipes: coordenação edita" on public.partida_equipes for all
  using (public.eh_coordenacao()) with check (public.eh_coordenacao());

-- Cursos e aulas: publicados para quem tem conta; coordenação vê e edita tudo
create policy "cursos: ver publicados" on public.cursos for select
  using ((publicado and auth.uid() is not null) or public.eh_coordenacao());
create policy "cursos: coordenação edita" on public.cursos for all
  using (public.eh_coordenacao()) with check (public.eh_coordenacao());
create policy "aulas: ver publicadas" on public.aulas for select
  using ((publicada and auth.uid() is not null) or public.eh_coordenacao());
create policy "aulas: coordenação edita" on public.aulas for all
  using (public.eh_coordenacao()) with check (public.eh_coordenacao());

create policy "progresso: o próprio" on public.progresso_aulas for all
  using (perfil_id = auth.uid()) with check (perfil_id = auth.uid());

-- Portfólio: membros da equipe e coordenação
create policy "portfolio: ver" on public.portfolio_entradas for select
  using (public.eh_membro(equipe_id) or public.eh_coordenacao());
create policy "portfolio: membro cria" on public.portfolio_entradas for insert
  with check (public.eh_membro(equipe_id) and autor_id = auth.uid());
create policy "portfolio: membro edita" on public.portfolio_entradas for update
  using (public.eh_membro(equipe_id)) with check (public.eh_membro(equipe_id));
create policy "portfolio: membro apaga" on public.portfolio_entradas for delete
  using (public.eh_membro(equipe_id) or public.eh_coordenacao());

-- ---------------------------------------------------------------------
-- Dados base: temporada 2026-27 e os 27 estaduais
-- ---------------------------------------------------------------------
insert into public.temporadas (id, nome, ativa) values ('2026-27', 'Temporada 2026–27', true);

insert into public.estaduais (temporada_id, uf, nome, status) values
  ('2026-27','AC','Acre','em_preparacao'),
  ('2026-27','AL','Alagoas','em_preparacao'),
  ('2026-27','AP','Amapá','em_preparacao'),
  ('2026-27','AM','Amazonas','em_preparacao'),
  ('2026-27','BA','Bahia','em_preparacao'),
  ('2026-27','CE','Ceará','em_preparacao'),
  ('2026-27','DF','Distrito Federal','em_preparacao'),
  ('2026-27','ES','Espírito Santo','em_preparacao'),
  ('2026-27','GO','Goiás','em_preparacao'),
  ('2026-27','MA','Maranhão','em_preparacao'),
  ('2026-27','MT','Mato Grosso','em_preparacao'),
  ('2026-27','MS','Mato Grosso do Sul','em_preparacao'),
  ('2026-27','MG','Minas Gerais','em_preparacao'),
  ('2026-27','PA','Pará','em_preparacao'),
  ('2026-27','PB','Paraíba','em_preparacao'),
  ('2026-27','PR','Paraná','em_preparacao'),
  ('2026-27','PE','Pernambuco','em_preparacao'),
  ('2026-27','PI','Piauí','em_preparacao'),
  ('2026-27','RJ','Rio de Janeiro','em_preparacao'),
  ('2026-27','RN','Rio Grande do Norte','em_preparacao'),
  ('2026-27','RS','Rio Grande do Sul','em_preparacao'),
  ('2026-27','RO','Rondônia','em_preparacao'),
  ('2026-27','RR','Roraima','em_preparacao'),
  ('2026-27','SC','Santa Catarina','em_preparacao'),
  ('2026-27','SP','São Paulo','em_preparacao'),
  ('2026-27','SE','Sergipe','inscricoes_abertas'),
  ('2026-27','TO','Tocantins','em_preparacao');

-- Para virar coordenação, rode no SQL Editor (troque o e-mail):
-- update public.perfis set papel = 'coordenacao'
--  where id = (select id from auth.users where email = 'seu-email@exemplo.com');

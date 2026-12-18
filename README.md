# OTC — Online Tech Challenge · Portal de inscrição

Portal da OTC: contas, equipes, inscrição nos estaduais, cursos, portfólio e resultados.
As partidas acontecem no simulador, que usa **o mesmo Supabase** (uma conta só para os dois sites).

Stack: Next.js 16 · React 19 · Tailwind 4 · Supabase (Auth + Postgres com RLS) · TypeScript.

## O que já funciona

**Leva 1:** página inicial, criar conta, confirmar e-mail, entrar, esqueci minha senha, nova senha, sair,
banco completo com regras de acesso e identidade Robotech.

**Leva 2:**
- Equipe de até 4 pessoas: criar, convidar por link (vale 7 dias), remover membro, passar a capitania, sair
- Página de convite (`/convite/…`) que funciona mesmo para quem ainda não tem conta
- Mapa clicável dos estaduais (teclado, etiquetas grandes nos estados pequenos, lista como alternativa)
- Inscrição no estadual enviada só pelo capitão, com cancelamento enquanto está em análise
- Visão geral com "próximo passo" no topo e uma única linha do tempo de status
- Painel da coordenação (`/area/coordenacao`): aprovar ou recusar inscrições (recusa exige motivo),
  abrir e fechar estaduais e definir datas com ano

**Leva 3:**
- Cursos: a coordenação cria cursos com aulas do YouTube (não listadas); cada pessoa marca as aulas concluídas.
  A aba Cursos só aparece quando houver curso publicado.
- Portfólio da equipe: meta, estratégia, resultado, o que mudou, partida ligada e link de evidência.
  A coordenação lê todos em `/area/coordenacao/portfolios` (prêmio Portfólio).

**Leva 4:**
- API para o simulador (`docs/api.md`): `GET /api/v1/eu`, `POST /api/v1/partidas` (com Idempotency-Key),
  ranking e lista de partidas com paginação
- Resultados públicos em `/resultados` e por estadual; aba Resultados da equipe
- Coordenação lança partida manualmente, corrige pontos e apaga partida (`/area/coordenacao/partidas`)

**Leva 5:**
- Alianças campeã e finalista (2 equipes cada) por estadual, em `/area/coordenacao/premiacao`
- Etapa Nacional (sigla `BR`): campeãs e finalistas de cada estadual entram sozinhas; partidas, ranking e API iguais aos estaduais
- Editar perfil (`/area/perfil`, inclusive trocar e-mail e senha) e dados da equipe (capitão)
- Página 404 na identidade da equipe
- Ranking oficial da FTC (manual BIOBUZZ 13.6.3): Ranking Score, depois pontos sem faltas, TIPS e AUTO

**Leva 6:**
- Lista de espera: com o estado "em preparação", o capitão coloca a equipe na fila. Quando a coordenação abre as
  inscrições, a inscrição de cada equipe da fila é enviada sozinha, na ordem de chegada, e fica para aprovação

## Rodar no seu computador

### 1. Criar o projeto no Supabase (uma vez)

1. Crie uma conta em https://supabase.com e um projeto novo (região: São Paulo).
2. No painel do projeto, abra **SQL Editor** e rode, nesta ordem, cada arquivo de `supabase/migrations/`
   (cole o arquivo inteiro e clique em **Run**): `0001_inicial.sql`, `0002_equipes_e_inscricoes.sql`, `0003_partidas.sql`, `0004_premiacao_e_nacional.sql`, `0005_ranking_ftc.sql` e `0006_lista_de_espera.sql`.
3. Em **Authentication > URL Configuration**:
   - **Site URL:** `http://localhost:3000`
   - **Redirect URLs:** adicione `http://localhost:3000/auth/confirmar`

### 2. Configurar as chaves

1. Copie `.env.example` para um arquivo novo chamado `.env.local`.
2. Em **Project Settings > API Keys**, copie a **Project URL** e a **Publishable key** para o `.env.local`.

### 3. Instalar e abrir

No PowerShell, dentro da pasta `otc-site`:

```powershell
npm install
npm run dev
```

Abra http://localhost:3000.

### 4. Virar coordenação

Crie sua conta pelo site e depois rode no SQL Editor (trocando o e-mail):

```sql
update public.perfis set papel = 'coordenacao'
 where id = (select id from auth.users where email = 'seu-email@exemplo.com');
```

## Login único com o simulador

- O simulador deve usar a **mesma Project URL e Publishable key** deste portal.
- Com domínio próprio (ex.: `otc.com.br` e `jogar.otc.com.br`), preencha `NEXT_PUBLIC_COOKIE_DOMAIN=.otc.com.br`
  nos dois sites: quem entra em um já está logado no outro.
- Contrato da API entre portal e simulador: [`docs/api.md`](docs/api.md).

## Estrutura

```
app/                 páginas (App Router)
  (conta)/           entrar, cadastro, recuperar e nova senha + ações do servidor
  auth/confirmar/    destino dos links enviados por e-mail
  area/              área logada: visão geral, equipe, estaduais, coordenação
  convite/[token]/   página do link de convite
components/          cabeçalho, rodapé, marca, campos de formulário
lib/                 Supabase, estados, dados públicos
proxy.ts             renova a sessão e protege /area
supabase/migrations/ esquema do banco e regras de acesso
docs/api.md          contrato da API com o simulador
```

## Créditos

Fonte ROBOTECH GP por Gustavo Paz L. (CC BY-SA 4.0). Mapa do Brasil: @svg-maps/brazil (CC BY 4.0). Inter, Montserrat, Anton e JetBrains Mono sob SIL OFL.
Idealizado pela ROBOTECH FTC #26914.

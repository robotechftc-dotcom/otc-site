# API do portal OTC (v1) — contrato com o simulador

Status: **implementada** (leva 4). Rotas em `app/api/v1/`.

## Princípios

- Portal e simulador usam o **mesmo projeto Supabase**. O login é um só.
- Quase tudo é lido direto do Supabase com as regras de acesso (RLS). Só existem rotas próprias onde o simulador precisa falar com o portal.
- Rotas versionadas em `/api/v1`. Mudanças futuras só **adicionam** campos; nada é removido ou renomeado sem `/v2`.
- JSON em UTF-8. Datas em ISO 8601 com fuso (`2027-01-15T14:30:00-03:00`).

## Configuração (variáveis do servidor do portal)

| Variável | Para quê |
|---|---|
| `SUPABASE_SECRET_KEY` | Chave secreta do Supabase (Project Settings > API Keys > Secret). Usada só por `POST /partidas`. |
| `SIMULADOR_API_KEY` | Segredo combinado com o servidor do simulador. Gere com `openssl rand -hex 32`. |
| `SIMULADOR_ORIGEM` | Endereço do simulador (ex.: `https://jogar.otc.com.br`) para liberar chamadas do navegador (CORS). |

## Formato único de erro

```json
{ "error": { "code": "inscricao_nao_aprovada", "message": "Texto em português", "request_id": "req_…", "retryable": false } }
```

| HTTP | code | retryable |
|---|---|---|
| 400 | `corpo_invalido` | não |
| 401 | `nao_autenticado`, `chave_invalida` | não |
| 403 | `inscricao_nao_aprovada`, `sem_permissao` | não |
| 404 | `estadual_inexistente` | não |
| 409 | `idempotency_conflito`, `partida_duplicada`, `estadual_fora_de_jogo` | não |
| 5xx | `erro_interno` | sim |

## `GET /api/v1/eu`

Quem está jogando. Autenticação: `Authorization: Bearer <access_token>` do usuário logado no Supabase
(no simulador: `(await supabase.auth.getSession()).data.session.access_token`).

```json
200
{
  "membro":  { "id": "uuid", "nome": "Ana Souza" },
  "equipe":  { "id": "uuid", "nome": "Hive Hunters", "papel": "capitao" },
  "inscricao": { "estadual": "SE", "status": "aprovada", "etapa": "estadual" },
  "classificada_nacional": false,
  "lista_espera": null,
  "pode_jogar": true
}
```

`inscricao` mostra onde a equipe joga agora: o Nacional (`"estadual": "BR"`, `"etapa": "nacional"`) quando ela está
classificada e o Nacional está em andamento; senão, o estadual. `pode_jogar` é `true` só com inscrição `aprovada`
numa etapa `em_andamento`. `equipe` e `inscricao` podem ser `null`. `lista_espera` traz `{ "estadual": "BA", "posicao": 2 }`
quando a equipe está na fila de um estadual que ainda não abriu.

## Etapa nacional

O Nacional funciona como mais um estadual, com a sigla **`BR`**: as mesmas rotas de partidas e ranking servem para ele
(`POST /api/v1/partidas` com `"estadual": "BR"`, `GET /api/v1/estaduais/br/ranking`). As equipes entram sozinhas
quando a coordenação define as alianças campeã e finalista (2 equipes cada) de cada estadual.

## `POST /api/v1/partidas`

O **servidor** do simulador envia o placar ao fim da partida. Nunca chame do navegador: a chave vazaria.

Cabeçalhos:
- `Authorization: Bearer <SIMULADOR_API_KEY>`
- `Idempotency-Key: <UUID gerado pelo simulador, um por partida>` (8 a 100 caracteres: letras, números, `-` e `_`)

```json
{
  "estadual": "SE",
  "fase": "qualificatoria",
  "numero": 12,
  "jogada_em": "2027-01-15T14:30:00-03:00",
  "equipes": [
    { "equipe_id": "uuid", "alianca": "vermelha", "pontos": 87, "rp": 5, "penalidades": 10, "tips": 5, "auto": 23, "detalhes": { "leave_park": 18 } },
    { "equipe_id": "uuid", "alianca": "vermelha", "pontos": 87, "rp": 5, "penalidades": 10, "tips": 5, "auto": 23 },
    { "equipe_id": "uuid", "alianca": "azul",     "pontos": 64, "rp": 1, "tips": 4, "auto": 15 },
    { "equipe_id": "uuid", "alianca": "azul",     "pontos": 64, "rp": 1, "tips": 4, "auto": 15 }
  ]
}
```

Regras: 1 a 4 equipes (2x2 no formato FTC); `fase` é `qualificatoria`, `playoff` ou `final`; toda equipe precisa ter
inscrição **aprovada** no estadual, e o estadual precisa estar **em andamento**.

Campos por equipe (manual BIOBUZZ, seções 10.5.5 e 13.6.3):

| Campo | Obrigatório | O que é |
|---|---|---|
| `pontos` | sim | Pontos da **aliança** na partida, com faltas (iguais para as 2 equipes da aliança) |
| `rp` | não | RANKING POINTS: vitória 3, empate 1, +1 SWARM, +1 POLLINATOR 1, +1 POLLINATOR 2. **Recomendado enviar.** Se faltar, o portal calcula vitória/empate e POLLINATOR pelos `tips` (SWARM não entra) |
| `penalidades` | não | Pontos de falta incluídos em `pontos` (o ranking usa `pontos - penalidades`) |
| `tips` | não | Número de HIVE TIPS da aliança |
| `auto` | não | Pontos da aliança no AUTO |
| `detalhes` | não | Qualquer outro dado (livre) |

Respostas:
- `201` partida criada. Corpo: a partida salva (`id`, `estadual`, `fase`, `numero`, `jogada_em`, `fonte`, `equipes`)
- **Mesma `Idempotency-Key` e mesmo corpo** → `201` com a mesma partida e o cabeçalho `Idempotent-Replayed: true`. Seguro repetir após timeout.
- **Mesma `Idempotency-Key` e corpo diferente** → `409 idempotency_conflito`
- Mesmo `estadual + fase + numero` com outra chave → `409 partida_duplicada`

A chave fica guardada junto com a partida enquanto ela existir. A coordenação pode corrigir pontos pelo portal;
a partida continua com `fonte: "simulador"` e passa a mostrar "corrigida".

## `GET /api/v1/estaduais/{uf}/ranking`

Público, com cache de 30 s. Critério oficial da FTC (tabela 13-1), só com qualificatórias:
1º `rs` (Ranking Score = média de RP), 2º `media` (pontos sem faltas), 3º `tips`, 4º `auto`.

```json
{ "estadual": "SE", "atualizado_em": "…", "criterio": "FTC 13.6.3: rs, media (pontos sem faltas), tips, auto",
  "data": [ { "posicao": 1, "equipe": { "id": "uuid", "nome": "Hive Hunters", "cidade": "Aracaju" },
              "partidas": 5, "rs": 4.2, "media": 81.4, "tips": 5.6, "auto": 22.0, "melhor": 97 } ] }
```

## `GET /api/v1/estaduais/{uf}/partidas?limit=50&cursor=…`

Público, cache de 15 s. Mais recentes primeiro. `limit` padrão 50, máximo 100. Passe `next_cursor` para a página seguinte.

```json
{ "data": [ { "id": "uuid", "fase": "qualificatoria", "numero": 12, "jogada_em": "…", "fonte": "simulador",
              "equipes": [ { "equipe_id": "uuid", "equipe": "Hive Hunters", "alianca": "vermelha", "pontos": 87, "detalhes": {} } ] } ],
  "next_cursor": "eyJ0IjoiMjAyNy0w…", "has_more": true }
```

## Exemplo (servidor do simulador, Node)

```js
const r = await fetch("https://otc.com.br/api/v1/partidas", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${process.env.SIMULADOR_API_KEY}`,
    "Idempotency-Key": partida.idUnico, // gere uma vez e reutilize nas novas tentativas
    "Content-Type": "application/json",
  },
  body: JSON.stringify(placar),
});
if (r.status >= 500) { /* tente de novo com a MESMA Idempotency-Key, com espera crescente */ }
```

## Ainda não implementado

- Limite de requisições (`429` com `Retry-After`). Hoje só o servidor do simulador escreve, com chave secreta.

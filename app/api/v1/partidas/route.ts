import { z } from "zod";
import { clienteServico, erroApi, hashCorpo, preflight, respostaApi, segredoConfere, tokenBearer } from "@/lib/api";

export const dynamic = "force-dynamic";
export const OPTIONS = preflight;

const corpoSchema = z.object({
  estadual: z.string().regex(/^[A-Za-z]{2}$/),
  fase: z.enum(["qualificatoria", "playoff", "final"]),
  numero: z.number().int().positive(),
  jogada_em: z.iso.datetime({ offset: true }).optional(),
  equipes: z
    .array(
      z.object({
        equipe_id: z.uuid(),
        alianca: z.enum(["vermelha", "azul"]).optional(),
        pontos: z.number().int().min(0).max(100000),
        rp: z.number().int().min(0).max(10).optional(),
        penalidades: z.number().int().min(0).max(100000).optional(),
        tips: z.number().int().min(0).max(1000).optional(),
        auto: z.number().int().min(0).max(100000).optional(),
        detalhes: z.record(z.string(), z.unknown()).optional(),
      }),
    )
    .min(1)
    .max(4),
});

// Erros do banco → status HTTP e código público
const MAPA: [string, number, string, string][] = [
  ["idempotency_conflito", 409, "idempotency_conflito", "Essa Idempotency-Key já foi usada com outro corpo."],
  ["partida_duplicada", 409, "partida_duplicada", "Já existe partida com esse estadual, fase e número."],
  ["inscricao_nao_aprovada", 403, "inscricao_nao_aprovada", "Uma das equipes não tem inscrição aprovada nesse estadual."],
  ["estadual_inexistente", 404, "estadual_inexistente", "Estadual não encontrado na temporada ativa."],
  ["estadual_fora_de_jogo", 409, "estadual_fora_de_jogo", "O estadual não está em andamento."],
  ["corpo_invalido", 400, "corpo_invalido", "Corpo da requisição inválido."],
  ["sem_permissao", 403, "sem_permissao", "Sem permissão."],
];

// POST /api/v1/partidas — o servidor do simulador envia o placar
export async function POST(req: Request) {
  if (!segredoConfere(tokenBearer(req), process.env.SIMULADOR_API_KEY)) {
    return erroApi(401, "chave_invalida", "Chave do simulador ausente ou errada.");
  }

  const chave = req.headers.get("idempotency-key")?.trim() ?? "";
  if (!/^[A-Za-z0-9_-]{8,100}$/.test(chave)) {
    return erroApi(400, "corpo_invalido", "Envie o cabeçalho Idempotency-Key (um UUID por partida).");
  }

  let bruto: unknown;
  try {
    bruto = await req.json();
  } catch {
    return erroApi(400, "corpo_invalido", "O corpo precisa ser JSON.");
  }
  const corpo = corpoSchema.safeParse(bruto);
  if (!corpo.success) {
    const campo = corpo.error.issues[0]?.path.join(".") || "corpo";
    return erroApi(400, "corpo_invalido", `Campo inválido: ${campo}.`);
  }

  const servico = clienteServico();
  if (!servico) return erroApi(503, "erro_interno", "Portal sem SUPABASE_SECRET_KEY configurada.", { retryable: true });

  const { data, error } = await servico.rpc("registrar_partida", {
    p_partida: corpo.data,
    p_chave: chave,
    p_hash: hashCorpo(corpo.data),
  });

  if (error) {
    const achado = MAPA.find(([trecho]) => error.message.includes(trecho));
    if (achado) return erroApi(achado[1], achado[2], achado[3]);
    console.error("[api/v1/partidas]", error.message);
    return erroApi(500, "erro_interno", "Erro ao salvar a partida. Pode repetir com a mesma Idempotency-Key.", {
      retryable: true,
    });
  }

  const { repetida, ...partida } = data as Record<string, unknown> & { repetida?: boolean };
  return respostaApi(partida, {
    status: 201,
    headers: repetida ? { "Idempotent-Replayed": "true" } : {},
  });
}

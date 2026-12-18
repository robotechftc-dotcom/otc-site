"use server";

import { revalidatePath } from "next/cache";
import { traduzir, type Resultado } from "@/app/area/acoes";
import { criarClienteServidor } from "@/lib/supabase/server";

async function coord() {
  const supabase = await criarClienteServidor();
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: p } = await supabase.from("perfis").select("papel").eq("id", data.user.id).single();
  return p?.papel === "coordenacao" ? supabase : null;
}

function atualizar() {
  revalidatePath("/", "layout");
}

const ERROS_PARTIDA: Record<string, string> = {
  partida_duplicada: "Já existe uma partida com essa fase e número neste estadual.",
  inscricao_nao_aprovada: "Uma das equipes escolhidas não tem inscrição aprovada neste estadual.",
  corpo_invalido: "Confira fase, número e pontos.",
};

export async function lancarPartida(uf: string, _: Resultado, form: FormData): Promise<Resultado> {
  const supabase = await coord();
  if (!supabase) return { erro: "Só a coordenação pode fazer isso." };

  const equipes = [0, 1, 2, 3]
    .map((i) => ({
      equipe_id: String(form.get(`equipe_${i}`) ?? ""),
      alianca: String(form.get(`alianca_${i}`) ?? "") || undefined,
      pontos: Number(form.get(`pontos_${i}`)),
      tips: Number(form.get(`tips_${i}`) || 0),
      // RP vazio: o banco calcula (vitória/empate + POLLINATOR pelos TIPS)
      rp: form.get(`rp_${i}`) === "" || form.get(`rp_${i}`) === null ? undefined : Number(form.get(`rp_${i}`)),
    }))
    .filter((e) => e.equipe_id);

  if (equipes.length === 0) return { erro: "Escolha pelo menos uma equipe." };
  if (new Set(equipes.map((e) => e.equipe_id)).size !== equipes.length) return { erro: "A mesma equipe aparece duas vezes." };
  if (equipes.some((e) => !Number.isInteger(e.pontos) || e.pontos < 0 || !Number.isInteger(e.tips) || e.tips < 0))
    return { erro: "Pontos e TIPS precisam ser números inteiros a partir de 0." };
  if (equipes.some((e) => e.rp !== undefined && (!Number.isInteger(e.rp) || e.rp < 0 || e.rp > 10)))
    return { erro: "RP precisa ser um número de 0 a 10, ou vazio para calcular sozinho." };

  const { error } = await supabase.rpc("registrar_partida", {
    p_partida: { estadual: uf, fase: form.get("fase"), numero: Number(form.get("numero")), equipes },
    p_chave: null,
    p_hash: null,
  });
  if (error) {
    const chave = Object.keys(ERROS_PARTIDA).find((k) => error.message.includes(k));
    return { erro: chave ? ERROS_PARTIDA[chave] : await traduzir(error.message) };
  }
  atualizar();
  return { sucesso: "Partida lançada." };
}

export async function corrigirPontos(partidaId: string, equipeId: string, _: Resultado, form: FormData): Promise<Resultado> {
  const supabase = await coord();
  if (!supabase) return { erro: "Só a coordenação pode fazer isso." };
  const pontos = Number(form.get("pontos"));
  const rpBruto = String(form.get("rp") ?? "");
  const rp = rpBruto === "" ? null : Number(rpBruto);
  if (!Number.isInteger(pontos) || pontos < 0 || (rp !== null && (!Number.isInteger(rp) || rp < 0 || rp > 10)))
    return { erro: "Número inválido." };
  const { error } = await supabase.rpc("corrigir_pontos", { p_partida: partidaId, p_equipe: equipeId, p_pontos: pontos, p_rp: rp });
  if (error) return { erro: "Não foi possível corrigir." };
  atualizar();
  return { sucesso: "✓" };
}

export async function apagarPartida(id: string): Promise<Resultado> {
  const supabase = await coord();
  if (!supabase) return { erro: "Só a coordenação pode fazer isso." };
  const { error } = await supabase.from("partidas").delete().eq("id", id);
  if (error) return { erro: "Não foi possível apagar." };
  atualizar();
  return {};
}

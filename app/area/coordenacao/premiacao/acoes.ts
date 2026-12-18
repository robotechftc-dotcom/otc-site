"use server";

import { revalidatePath } from "next/cache";
import type { Resultado } from "@/app/area/acoes";
import { criarClienteServidor } from "@/lib/supabase/server";

const ERROS: Record<string, string> = {
  somente_coordenacao: "Só a coordenação pode fazer isso.",
  alianca_repetida: "Escolha duas equipes diferentes.",
  alianca_maximo_2: "A aliança tem no máximo 2 equipes.",
  inscricao_nao_aprovada: "Só equipes com inscrição aprovada nesta etapa podem ser premiadas.",
  equipe_nas_duas_aliancas: "Uma equipe não pode estar na aliança campeã e na finalista ao mesmo tempo.",
};

export async function definirAlianca(uf: string, colocacao: "campea" | "finalista", _: Resultado, form: FormData): Promise<Resultado> {
  const supabase = await criarClienteServidor();
  if (!supabase) return { erro: "Banco não configurado." };
  const equipes = [form.get("equipe_1"), form.get("equipe_2")].map((v) => String(v ?? "")).filter(Boolean);

  const { error } = await supabase.rpc("definir_alianca", { p_uf: uf, p_colocacao: colocacao, p_equipes: equipes });
  if (error) {
    const chave = Object.keys(ERROS).find((k) => error.message.includes(k));
    return { erro: chave ? ERROS[chave] : "Não foi possível salvar." };
  }
  revalidatePath("/", "layout");
  return {
    sucesso:
      equipes.length === 0
        ? "Aliança removida."
        : uf === "BR"
          ? "Aliança do Nacional salva."
          : "Aliança salva. A classificação para o Nacional foi atualizada.",
  };
}

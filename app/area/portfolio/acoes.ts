"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Resultado } from "@/app/area/acoes";
import { criarClienteServidor } from "@/lib/supabase/server";

const entradaSchema = z.object({
  meta: z.string().trim().min(2, "Escreva qual era a meta.").max(500),
  estrategia: z.string().trim().max(4000).optional(),
  resultado: z.string().trim().max(4000).optional(),
  ajuste: z.string().trim().max(4000).optional(),
  partida_id: z.union([z.uuid(), z.literal("")]).optional(),
  evidencia_url: z
    .union([z.url({ protocol: /^https$/, message: "Use um link que comece com https://" }), z.literal("")])
    .optional(),
});

function lerForm(form: FormData) {
  const dados = entradaSchema.safeParse(Object.fromEntries(form.entries()));
  if (!dados.success) {
    const campos: Record<string, string> = {};
    dados.error.issues.forEach((i) => (campos[String(i.path[0])] ??= i.message));
    return { campos };
  }
  const d = dados.data;
  return {
    valores: {
      meta: d.meta,
      estrategia: d.estrategia || null,
      resultado: d.resultado || null,
      ajuste: d.ajuste || null,
      partida_id: d.partida_id || null,
      evidencia_url: d.evidencia_url || null,
    },
  };
}

async function cliente() {
  const supabase = await criarClienteServidor();
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  return data.user ? { supabase, userId: data.user.id } : null;
}

export async function salvarEntrada(equipeId: string, entradaId: string | null, _: Resultado, form: FormData): Promise<Resultado> {
  const c = await cliente();
  if (!c) return { erro: "Sua sessão expirou. Entre de novo." };
  const lido = lerForm(form);
  if ("campos" in lido) return { erro: "Confira os campos destacados.", campos: lido.campos };

  const { error } = entradaId
    ? await c.supabase.from("portfolio_entradas").update(lido.valores).eq("id", entradaId)
    : await c.supabase.from("portfolio_entradas").insert({ ...lido.valores, equipe_id: equipeId, autor_id: c.userId });

  if (error) return { erro: "Não foi possível salvar. Confira se você ainda faz parte da equipe." };
  revalidatePath("/area/portfolio");
  return { sucesso: entradaId ? "Registro atualizado." : "Registro salvo no Portfólio." };
}

export async function apagarEntrada(id: string): Promise<Resultado> {
  const c = await cliente();
  if (!c) return { erro: "Sua sessão expirou." };
  const { error } = await c.supabase.from("portfolio_entradas").delete().eq("id", id);
  if (error) return { erro: "Não foi possível apagar." };
  revalidatePath("/area/portfolio");
  return {};
}

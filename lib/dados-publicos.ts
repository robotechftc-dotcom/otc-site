import "server-only";
import { ESTADOS, type StatusEstadual } from "@/lib/estados";
import { criarClienteServidor } from "@/lib/supabase/server";

export type Estadual = {
  uf: string;
  nome: string;
  status: StatusEstadual;
  data_prevista: string | null;
  tipo?: "estadual" | "nacional";
};

export type Estatisticas = {
  equipes: number;
  pessoas: number;
  cidades: number;
  escolas: number;
  estados_abertos: number;
};

const ORDEM: StatusEstadual[] = ["inscricoes_abertas", "em_andamento", "inscricoes_fechadas", "em_preparacao", "encerrado"];

/** Os 27 estaduais (sem a etapa nacional). */
export async function listarEstaduais(): Promise<Estadual[]> {
  return (await listarEtapas()).filter((e) => e.tipo !== "nacional");
}

/** A etapa nacional da temporada, se já existir no banco. */
export async function obterNacional(): Promise<Estadual | null> {
  return (await listarEtapas()).find((e) => e.tipo === "nacional") ?? null;
}

/** Estaduais + nacional (nacional primeiro). */
export async function listarEtapas(): Promise<Estadual[]> {
  const supabase = await criarClienteServidor();
  if (supabase) {
    const consultar = (campos: string) =>
      supabase.from("estaduais").select(`${campos}, temporadas!inner(ativa)`).eq("temporadas.ativa", true);
    let { data, error } = await consultar("uf, nome, status, data_prevista, tipo");
    // Banco ainda sem a migração 0004 (sem a coluna tipo): segue só com os estaduais
    if (error) ({ data, error } = await consultar("uf, nome, status, data_prevista"));
    if (!error && data) {
      return data
        .map((linha) => {
          const { uf, nome, status, data_prevista, tipo } = linha as unknown as Estadual;
          return { uf, nome, status, data_prevista, tipo: tipo ?? "estadual" } as Estadual;
        })
        .sort(
          (a, b) =>
            Number(b.tipo === "nacional") - Number(a.tipo === "nacional") ||
            ORDEM.indexOf(a.status) - ORDEM.indexOf(b.status) ||
            a.nome.localeCompare(b.nome, "pt-BR"),
        );
    }
  }
  // Sem banco configurado: mostra os 27 como "em preparação"
  return ESTADOS.map(([uf, nome]) => ({ uf, nome, status: "em_preparacao", data_prevista: null }));
}

export async function obterEstatisticas(): Promise<Estatisticas | null> {
  const supabase = await criarClienteServidor();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("estatisticas_publicas");
  if (error || !data) return null;
  return data as Estatisticas;
}

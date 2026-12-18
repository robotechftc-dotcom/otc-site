import type { Metadata } from "next";
import Link from "next/link";
import { Cartao } from "@/components/ui";
import { dataHora } from "@/lib/equipe";
import { criarClienteServidor } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Portfólios · Coordenação" };

export default async function Portfolios() {
  const supabase = (await criarClienteServidor())!;
  const [{ data: equipes }, { data: entradas }] = await Promise.all([
    supabase.from("equipes").select("id, nome, cidade, uf").order("nome"),
    supabase.from("portfolio_entradas").select("equipe_id, atualizada_em"),
  ]);

  const resumo = new Map<string, { total: number; ultima: string }>();
  for (const e of entradas ?? []) {
    const r = resumo.get(e.equipe_id) ?? { total: 0, ultima: e.atualizada_em };
    r.total += 1;
    if (e.atualizada_em > r.ultima) r.ultima = e.atualizada_em;
    resumo.set(e.equipe_id, r);
  }
  const lista = (equipes ?? [])
    .map((q) => ({ ...q, ...(resumo.get(q.id) ?? { total: 0, ultima: "" }) }))
    .sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome, "pt-BR"));

  return (
    <section>
      <p className="text-sm text-nevoa">Leitura dos portfólios para o prêmio. Só a equipe edita o próprio portfólio.</p>
      <Cartao className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase tracking-wider text-nevoa">
            <tr className="border-b border-aco">
              <th className="p-3 font-semibold">Equipe</th>
              <th className="p-3 font-semibold">Local</th>
              <th className="p-3 text-right font-semibold">Registros</th>
              <th className="p-3 font-semibold">Última atualização</th>
            </tr>
          </thead>
          <tbody>
            {lista.map((q) => (
              <tr key={q.id} className="border-b border-aco/60 last:border-0">
                <td className="p-3">
                  {q.total > 0 ? (
                    <Link href={`/area/coordenacao/portfolios/${q.id}`} className="font-semibold underline decoration-vermelho underline-offset-4">
                      {q.nome}
                    </Link>
                  ) : (
                    <span className="text-nevoa">{q.nome}</span>
                  )}
                </td>
                <td className="p-3 text-nevoa">{[q.cidade, q.uf].filter(Boolean).join(" · ")}</td>
                <td className="p-3 text-right font-mono tabular">{q.total}</td>
                <td className="p-3 font-mono text-xs text-nevoa">{q.ultima ? dataHora(q.ultima) : "—"}</td>
              </tr>
            ))}
            {lista.length === 0 && (
              <tr>
                <td colSpan={4} className="p-3 text-nevoa">
                  Nenhuma equipe ainda.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Cartao>
    </section>
  );
}

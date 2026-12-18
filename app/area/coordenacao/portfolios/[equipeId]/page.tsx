import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RegistroPortfolio } from "@/components/registro-portfolio";
import { listarEntradas } from "@/lib/portfolio";
import { criarClienteServidor } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Portfólio · Coordenação" };

export default async function PortfolioEquipe({ params }: PageProps<"/area/coordenacao/portfolios/[equipeId]">) {
  const { equipeId } = await params;
  const supabase = (await criarClienteServidor())!;
  const { data: equipe } = await supabase.from("equipes").select("nome, cidade, uf").eq("id", equipeId).maybeSingle();
  if (!equipe) notFound();
  const entradas = await listarEntradas(equipeId);

  return (
    <section className="space-y-6">
      <div>
        <Link href="/area/coordenacao/portfolios" className="text-sm text-nevoa hover:text-white">
          ← Todos os portfólios
        </Link>
        <h2 className="mt-3 text-2xl font-bold">{equipe.nome}</h2>
        <p className="text-nevoa">
          {[equipe.cidade, equipe.uf].filter(Boolean).join(" · ")} · {entradas.length} registros
        </p>
      </div>
      <div className="ml-1.5">
        {entradas.map((e) => (
          <RegistroPortfolio key={e.id} e={e} />
        ))}
      </div>
    </section>
  );
}

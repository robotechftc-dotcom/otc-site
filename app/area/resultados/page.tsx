import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ListaPartidas, TabelaRanking } from "@/components/resultados";
import { BotaoLink, Cartao, Sobretitulo } from "@/components/ui";
import { contextoArea, inscricaoAtiva } from "@/lib/equipe";
import { partidasDaEquipe, rankingEstadual } from "@/lib/resultados";

export const metadata: Metadata = { title: "Resultados da equipe" };

export default async function ResultadosEquipe() {
  const ctx = await contextoArea();
  if (!ctx) redirect("/entrar?voltar=/area/resultados");
  const { equipe } = ctx;
  const insc = inscricaoAtiva(equipe);

  const titulo = (
    <div>
      <Sobretitulo>Resultados</Sobretitulo>
      <h1 className="mt-2 text-3xl font-bold">Resultados da equipe</h1>
    </div>
  );

  if (!equipe || insc?.status !== "aprovada")
    return (
      <div className="space-y-6">
        {titulo}
        <Cartao className="border-dashed p-6">
          <p className="text-nevoa">
            {!equipe
              ? "Os resultados aparecem quando sua equipe estiver inscrita e aprovada num estadual."
              : insc
                ? `A inscrição em ${insc.estadual} ainda está em análise. Os resultados aparecem depois da aprovação.`
                : "Envie a inscrição num estadual para ver os resultados aqui."}
          </p>
          <BotaoLink href={equipe ? "/area/estaduais" : "/area/equipe"} className="mt-4">
            {equipe ? "Ver estaduais" : "Montar equipe"}
          </BotaoLink>
        </Cartao>
      </div>
    );

  const [ranking, partidas, rankingNacional] = await Promise.all([
    rankingEstadual(insc.uf),
    partidasDaEquipe(equipe.id),
    equipe.nacional ? rankingEstadual("BR") : Promise.resolve([]),
  ]);
  const minha = ranking.find((l) => l.equipe_id === equipe.id);

  return (
    <div className="space-y-8">
      {titulo}

      <dl className="grid gap-3 sm:grid-cols-3">
        {[
          ["Posição no estadual", minha && minha.partidas > 0 ? `${minha.posicao}º de ${ranking.length}` : "—"],
          ["Ranking Score", minha && minha.partidas > 0 ? minha.rs.toFixed(2) : "—"],
          ["Partidas jogadas", String(partidas.length)],
        ].map(([rotulo, valor]) => (
          <Cartao key={rotulo} className="p-5">
            <dt className="text-sm text-nevoa">{rotulo}</dt>
            <dd className="mt-1 font-mono text-3xl font-bold tabular">{valor}</dd>
          </Cartao>
        ))}
      </dl>

      {equipe.nacional && (
        <section aria-labelledby="ranking-nacional">
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h2 id="ranking-nacional" className="text-xl font-semibold">
              <span className="text-ouro">Nacional</span> · classificação
            </h2>
            <Link href="/resultados/br" className="text-sm text-azul-texto hover:underline">
              Página pública
            </Link>
          </div>
          <TabelaRanking linhas={rankingNacional} destaque={equipe.id} />
        </section>
      )}

      <section aria-labelledby="ranking-equipe">
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 id="ranking-equipe" className="text-xl font-semibold">
            Classificação · {insc.estadual}
          </h2>
          <Link href={`/resultados/${insc.uf.toLowerCase()}`} className="text-sm text-azul-texto hover:underline">
            Página pública
          </Link>
        </div>
        <TabelaRanking linhas={ranking} destaque={equipe.id} />
      </section>

      <section aria-labelledby="partidas-equipe">
        <h2 id="partidas-equipe" className="mb-4 text-xl font-semibold">
          Partidas da equipe
        </h2>
        <ListaPartidas partidas={partidas} destaque={equipe.id} />
        {partidas.length > 0 && (
          <p className="mt-4 text-sm text-nevoa">
            Aprendeu algo numa partida?{" "}
            <Link href="/area/portfolio" className="text-azul-texto underline">
              Registre no Portfólio
            </Link>{" "}
            e ligue o registro a ela.
          </p>
        )}
      </section>
    </div>
  );
}

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RegistroPortfolio } from "@/components/registro-portfolio";
import { BotaoLink, Cartao, Sobretitulo } from "@/components/ui";
import { contextoArea } from "@/lib/equipe";
import { listarEntradas, partidasDaEquipe } from "@/lib/portfolio";
import { AcoesRegistro } from "./editar";
import { FormEntrada } from "./form-entrada";

export const metadata: Metadata = { title: "Portfólio" };

export default async function PaginaPortfolio() {
  const ctx = await contextoArea();
  if (!ctx) redirect("/entrar?voltar=/area/portfolio");
  const { equipe } = ctx;

  if (!equipe)
    return (
      <div className="space-y-6">
        <div>
          <Sobretitulo>Portfólio</Sobretitulo>
          <h1 className="mt-2 text-3xl font-bold">Portfólio da equipe</h1>
        </div>
        <Cartao className="border-dashed p-6">
          <p className="text-nevoa">O Portfólio é da equipe. Crie ou entre numa equipe para começar a registrar.</p>
          <BotaoLink href="/area/equipe" className="mt-4">
            Montar equipe
          </BotaoLink>
        </Cartao>
      </div>
    );

  const [entradas, partidas] = await Promise.all([listarEntradas(equipe.id), partidasDaEquipe(equipe.id)]);

  return (
    <div className="space-y-6">
      <div>
        <Sobretitulo>Portfólio</Sobretitulo>
        <h1 className="mt-2 text-3xl font-bold">Portfólio da {equipe.nome}</h1>
        <p className="mt-2 max-w-3xl text-nevoa">
          Registre cada decisão importante: o que queriam, o que tentaram, o que aconteceu e o que mudaram. Esse histórico
          conta para o prêmio Portfólio. Todos da equipe podem escrever.
        </p>
      </div>

      <Cartao className="p-6">
        <h2 className="mb-4 text-lg font-semibold">Novo registro</h2>
        <FormEntrada equipeId={equipe.id} partidas={partidas} />
      </Cartao>

      <section aria-labelledby="historico">
        <h2 id="historico" className="mb-5 text-sm font-semibold uppercase tracking-widest text-nevoa">
          Histórico · {entradas.length} {entradas.length === 1 ? "registro" : "registros"}
        </h2>
        {entradas.length === 0 ? (
          <p className="text-nevoa">Nenhum registro ainda. O primeiro pode ser a meta da equipe para a temporada.</p>
        ) : (
          <div className="ml-1.5">
            {entradas.map((e) => (
              <RegistroPortfolio
                key={e.id}
                e={e}
                acoes={<AcoesRegistro equipeId={equipe.id} entrada={e} partidas={partidas} />}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

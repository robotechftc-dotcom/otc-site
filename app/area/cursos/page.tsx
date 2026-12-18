import type { Metadata } from "next";
import Link from "next/link";
import { Cartao, Sobretitulo } from "@/components/ui";
import { listarCursos } from "@/lib/cursos";

export const metadata: Metadata = { title: "Cursos" };

export default async function PaginaCursos() {
  const cursos = (await listarCursos()).filter((c) => c.publicado);

  return (
    <div className="space-y-6">
      <div>
        <Sobretitulo>Cursos</Sobretitulo>
        <h1 className="mt-2 text-3xl font-bold">Aprenda antes de entrar na arena</h1>
        <p className="mt-2 text-nevoa">Videoaulas da OTC. Seu progresso fica salvo e cada pessoa da equipe tem o seu.</p>
      </div>

      {cursos.length === 0 ? (
        <Cartao className="border-dashed p-6 text-nevoa">
          Nenhum curso publicado ainda. Quando a coordenação publicar, ele aparece aqui.
        </Cartao>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {cursos.map((c) => {
            const aulas = c.aulas.filter((a) => a.publicada);
            const feitas = aulas.filter((a) => c.concluidas.has(a.id)).length;
            const pct = aulas.length ? Math.round((feitas / aulas.length) * 100) : 0;
            const minutos = aulas.reduce((s, a) => s + (a.duracao_min ?? 0), 0);
            return (
              <li key={c.id}>
                <Link href={`/area/cursos/${c.id}`} className="group block h-full">
                  <Cartao className="flex h-full flex-col p-6 transition-colors group-hover:border-nevoa">
                    <h2 className="text-lg font-semibold">{c.titulo}</h2>
                    {c.descricao && <p className="mt-2 line-clamp-3 text-sm text-nevoa">{c.descricao}</p>}
                    <div className="mt-auto pt-6">
                      <div className="flex justify-between font-mono text-xs text-nevoa tabular">
                        <span>
                          {feitas}/{aulas.length} aulas{minutos ? ` · ${minutos} min` : ""}
                        </span>
                        <span>{pct}%</span>
                      </div>
                      <div
                        className="mt-2 h-1.5 overflow-hidden rounded-full bg-aco"
                        role="progressbar"
                        aria-valuenow={pct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`Progresso em ${c.titulo}`}
                      >
                        <div className="h-full bg-eletrico" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  </Cartao>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

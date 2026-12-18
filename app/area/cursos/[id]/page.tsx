import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BotaoAcao } from "@/components/botao-acao";
import { Cartao, Sobretitulo } from "@/components/ui";
import { listarCursos } from "@/lib/cursos";
import { alternarConclusao } from "../acoes";

export const metadata: Metadata = { title: "Curso" };

export default async function PaginaCurso({ params, searchParams }: PageProps<"/area/cursos/[id]">) {
  const [{ id }, { aula: aulaParam }] = await Promise.all([params, searchParams]);
  const curso = (await listarCursos()).find((c) => c.id === id && c.publicado);
  if (!curso) notFound();

  const aulas = curso.aulas.filter((a) => a.publicada);
  const atual =
    aulas.find((a) => a.id === aulaParam) ?? aulas.find((a) => !curso.concluidas.has(a.id)) ?? aulas[0];
  const indice = atual ? aulas.indexOf(atual) : -1;
  const proxima = indice >= 0 ? aulas[indice + 1] : undefined;
  const feita = atual ? curso.concluidas.has(atual.id) : false;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/area/cursos" className="text-sm text-nevoa hover:text-white">
          ← Todos os cursos
        </Link>
        <div className="mt-4">
          <Sobretitulo>Curso</Sobretitulo>
        </div>
        <h1 className="mt-2 text-3xl font-bold">{curso.titulo}</h1>
        {curso.descricao && <p className="mt-2 max-w-3xl text-nevoa">{curso.descricao}</p>}
      </div>

      {!atual ? (
        <Cartao className="border-dashed p-6 text-nevoa">Este curso ainda não tem aulas publicadas.</Cartao>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[1fr_20rem]">
          <div>
            <div className="aspect-video overflow-hidden rounded-xl border border-aco bg-black">
              <iframe
                key={atual.id}
                src={`https://www.youtube-nocookie.com/embed/${atual.youtube_id}?rel=0&modestbranding=1`}
                title={atual.titulo}
                allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
                loading="lazy"
                className="h-full w-full"
              />
            </div>
            <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="font-mono text-xs text-nevoa tabular">
                  Aula {indice + 1} de {aulas.length}
                  {atual.duracao_min ? ` · ${atual.duracao_min} min` : ""}
                </p>
                <h2 className="mt-1 text-xl font-semibold">{atual.titulo}</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                <BotaoAcao
                  acao={alternarConclusao.bind(null, atual.id, !feita)}
                  rotulo={feita ? "✓ Concluída" : "Marcar como concluída"}
                  variante={feita ? "secundario" : "primario"}
                  mostrarSucesso={false}
                />
                {proxima && (
                  <Link
                    href={`/area/cursos/${curso.id}?aula=${proxima.id}`}
                    className="inline-flex min-h-11 items-center rounded-md border border-aco px-5 text-sm font-semibold hover:border-nevoa"
                  >
                    Próxima aula →
                  </Link>
                )}
              </div>
            </div>
          </div>

          <nav aria-label="Aulas do curso">
            <ol className="space-y-1">
              {aulas.map((a, n) => {
                const ativa = a.id === atual.id;
                const concluida = curso.concluidas.has(a.id);
                return (
                  <li key={a.id}>
                    <Link
                      href={`/area/cursos/${curso.id}?aula=${a.id}`}
                      aria-current={ativa ? "true" : undefined}
                      className={`flex min-h-12 items-center gap-3 rounded-lg border px-3 py-2 text-sm ${
                        ativa ? "border-vermelho bg-vermelho/10" : "border-transparent hover:border-aco"
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-xs ${
                          concluida ? "border-eletrico bg-eletrico text-white" : "border-aco text-nevoa"
                        }`}
                        aria-hidden
                      >
                        {concluida ? "✓" : n + 1}
                      </span>
                      <span className="flex-1">{a.titulo}</span>
                      <span className="sr-only">{concluida ? "concluída" : "não concluída"}</span>
                      {a.duracao_min && <span className="font-mono text-xs text-nevoa">{a.duracao_min}′</span>}
                    </Link>
                  </li>
                );
              })}
            </ol>
          </nav>
        </div>
      )}
    </div>
  );
}

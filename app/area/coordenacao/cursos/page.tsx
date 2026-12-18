import type { Metadata } from "next";
import Link from "next/link";
import { BotaoAcao } from "@/components/botao-acao";
import { Cartao } from "@/components/ui";
import { listarCursos } from "@/lib/cursos";
import { apagarAula, apagarCurso, publicarAula, publicarCurso } from "./acoes";
import { FormNovaAula, FormNovoCurso } from "./formularios";

export const metadata: Metadata = { title: "Cursos · Coordenação" };

export default async function GestaoCursos() {
  const cursos = await listarCursos();

  return (
    <div className="space-y-8">
      <Cartao className="p-6">
        <h2 className="text-lg font-semibold">Novo curso</h2>
        <p className="mb-5 mt-1 text-sm text-nevoa">
          Os vídeos ficam no YouTube como <strong>não listados</strong>. O curso nasce como rascunho e só aparece para as
          equipes depois de publicado.
        </p>
        <FormNovoCurso proximaOrdem={cursos.length} />
      </Cartao>

      {cursos.map((c) => (
        <Cartao key={c.id} className="p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="font-mono text-xs text-nevoa">
                Ordem {c.ordem} · {c.aulas.length} {c.aulas.length === 1 ? "aula" : "aulas"} ·{" "}
                <span className={c.publicado ? "text-azul-texto" : "text-ouro"}>{c.publicado ? "Publicado" : "Rascunho"}</span>
              </p>
              <h2 className="mt-1 text-xl font-semibold">{c.titulo}</h2>
              {c.descricao && <p className="mt-1 text-sm text-nevoa">{c.descricao}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              {c.publicado && (
                <Link href={`/area/cursos/${c.id}`} className="inline-flex min-h-11 items-center px-3 text-sm text-azul-texto hover:underline">
                  Ver como equipe
                </Link>
              )}
              <BotaoAcao
                acao={publicarCurso.bind(null, c.id, !c.publicado)}
                rotulo={c.publicado ? "Voltar a rascunho" : "Publicar curso"}
                variante={c.publicado ? "secundario" : "primario"}
                mostrarSucesso={false}
              />
              <BotaoAcao
                acao={apagarCurso.bind(null, c.id)}
                rotulo="Apagar"
                variante="fantasma"
                confirmar={`Apagar o curso "${c.titulo}" e todas as aulas? O progresso das equipes também some.`}
              />
            </div>
          </div>

          <ol className="mt-5 divide-y divide-aco border-y border-aco">
            {c.aulas.map((a) => (
              <li key={a.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-8 font-mono text-xs text-nevoa">{a.ordem}</span>
                  <div>
                    <p className={a.publicada ? "" : "text-nevoa line-through"}>{a.titulo}</p>
                    <a
                      href={`https://youtu.be/${a.youtube_id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-xs text-azul-texto hover:underline"
                    >
                      youtu.be/{a.youtube_id}
                    </a>
                    {a.duracao_min && <span className="ml-2 font-mono text-xs text-nevoa">{a.duracao_min} min</span>}
                  </div>
                </div>
                <div className="flex gap-1">
                  <BotaoAcao
                    acao={publicarAula.bind(null, a.id, !a.publicada)}
                    rotulo={a.publicada ? "Ocultar" : "Mostrar"}
                    variante="fantasma"
                    mostrarSucesso={false}
                  />
                  <BotaoAcao
                    acao={apagarAula.bind(null, a.id)}
                    rotulo="Apagar"
                    variante="fantasma"
                    confirmar={`Apagar a aula "${a.titulo}"?`}
                  />
                </div>
              </li>
            ))}
            {c.aulas.length === 0 && <li className="py-3 text-sm text-nevoa">Nenhuma aula ainda.</li>}
          </ol>

          <div className="mt-5">
            <FormNovaAula cursoId={c.id} proximaOrdem={c.aulas.length + 1} />
          </div>
        </Cartao>
      ))}
    </div>
  );
}

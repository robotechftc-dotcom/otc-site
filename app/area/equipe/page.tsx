import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BotaoAcao } from "@/components/botao-acao";
import { FormDados } from "@/components/form-dados";
import { Aviso, Cartao, Sobretitulo } from "@/components/ui";
import { SITE_URL } from "@/lib/env";
import { LIMITE_MEMBROS, contextoArea, dataHora, inscricaoAtiva } from "@/lib/equipe";
import { nomeEstado } from "@/lib/estados";
import { gerarConvite, removerMembro, revogarConvite, sairDaEquipe, transferirCapitania } from "../acoes";
import { CopiarLink, FormCriarEquipe, FormEntrarComConvite } from "./formularios";

export const metadata: Metadata = { title: "Equipe" };

export default async function PaginaEquipe({ searchParams }: PageProps<"/area/equipe">) {
  const ctx = await contextoArea();
  if (!ctx) redirect("/entrar?voltar=/area/equipe");
  const { usuario, equipe } = ctx;
  const { criada, entrou } = await searchParams;

  if (!equipe) {
    return (
      <div className="space-y-6">
        <div>
          <Sobretitulo>Equipe</Sobretitulo>
          <h1 className="mt-2 text-3xl font-bold">Monte sua equipe</h1>
          <p className="mt-2 text-nevoa">
            Até {LIMITE_MEMBROS} pessoas por equipe, contando você. Pode começar sozinho e convidar depois.
          </p>
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Cartao className="p-6">
            <h2 className="text-lg font-semibold">Criar uma equipe</h2>
            <p className="mb-5 mt-1 text-sm text-nevoa">Você vira o capitão e envia a inscrição no estadual.</p>
            <FormCriarEquipe ufPadrao={usuario.uf ?? undefined} cidadePadrao={usuario.cidade ?? undefined} />
          </Cartao>
          <Cartao className="p-6">
            <h2 className="text-lg font-semibold">Entrar numa equipe</h2>
            <p className="mb-5 mt-1 text-sm text-nevoa">Recebeu um link do capitão? Cole aqui.</p>
            <FormEntrarComConvite />
          </Cartao>
        </div>
      </div>
    );
  }

  const capitao = equipe.meuPapel === "capitao";
  const vagas = LIMITE_MEMBROS - equipe.membros.length;
  const ativa = inscricaoAtiva(equipe);
  const outros = equipe.membros.filter((m) => m.id !== usuario.id);

  return (
    <div className="space-y-6">
      {criada && <Aviso tipo="sucesso">Equipe criada! Agora convide colegas ou já escolha o estadual.</Aviso>}
      {entrou && <Aviso tipo="sucesso">Você entrou na equipe {equipe.nome}.</Aviso>}

      <div>
        <Sobretitulo>Equipe</Sobretitulo>
        <h1 className="mt-2 text-3xl font-bold">{equipe.nome}</h1>
        <p className="mt-2 text-nevoa">
          {[equipe.cidade, equipe.uf && nomeEstado(equipe.uf), equipe.escola].filter(Boolean).join(" · ")}
        </p>
      </div>

      <Cartao className="p-6">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-lg font-semibold">Membros</h2>
          <span className="font-mono text-sm text-nevoa tabular">
            {equipe.membros.length}/{LIMITE_MEMBROS}
          </span>
        </div>
        <ul className="mt-4 divide-y divide-aco">
          {equipe.membros.map((m) => (
            <li key={m.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold">
                  {m.nome}
                  {m.id === usuario.id && <span className="ml-2 text-sm font-normal text-nevoa">(você)</span>}
                </p>
                <p className="text-sm text-nevoa">
                  {m.papel === "capitao" ? "Capitão" : "Membro"} · entrou em {dataHora(m.entrou_em)}
                </p>
              </div>
              {capitao && m.papel === "membro" && (
                <div className="flex flex-wrap gap-2">
                  <BotaoAcao
                    acao={transferirCapitania.bind(null, equipe.id, m.id)}
                    rotulo="Tornar capitão"
                    variante="fantasma"
                    confirmar={`Passar a capitania para ${m.nome}? Você vira membro e deixa de enviar a inscrição.`}
                  />
                  <BotaoAcao
                    acao={removerMembro.bind(null, equipe.id, m.id)}
                    rotulo="Remover"
                    variante="fantasma"
                    confirmar={`Remover ${m.nome} da equipe?`}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
      </Cartao>

      {capitao && (
        <Cartao className="p-6">
          <details>
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-lg font-semibold">
              Dados da equipe
              <span className="text-sm font-normal text-azul-texto">Editar</span>
            </summary>
            <div className="mt-4">
              <FormDados tipo="equipe" equipeId={equipe.id} valores={equipe} />
            </div>
          </details>
        </Cartao>
      )}

      {capitao && (
        <Cartao className="p-6">
          <h2 className="text-lg font-semibold">Convidar pessoas</h2>
          {vagas > 0 ? (
            <>
              <p className="mt-1 text-sm text-nevoa">
                {vagas === 1 ? "Resta 1 vaga." : `Restam ${vagas} vagas.`} Mande o link pelo WhatsApp. Cada link vale 7 dias.
              </p>
              <div className="mt-5 space-y-4">
                {equipe.convites.map((c) => (
                  <div key={c.id} className="space-y-2">
                    <CopiarLink url={`${SITE_URL}/convite/${c.token}`} />
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-nevoa">
                      <span>
                        Usado {c.usos} de {c.max_usos} · vale até {dataHora(c.expira_em)}
                      </span>
                      <BotaoAcao acao={revogarConvite.bind(null, c.id)} rotulo="Cancelar link" variante="fantasma" mostrarSucesso={false} />
                    </div>
                  </div>
                ))}
                {equipe.convites.length === 0 && (
                  <BotaoAcao acao={gerarConvite} rotulo="Gerar link de convite" variante="primario" mostrarSucesso={false} />
                )}
              </div>
            </>
          ) : (
            <p className="mt-1 text-sm text-nevoa">A equipe está completa ({LIMITE_MEMBROS} pessoas).</p>
          )}
        </Cartao>
      )}

      <Cartao className="border-dashed p-6">
        <h2 className="text-lg font-semibold">Sair da equipe</h2>
        {capitao && outros.length > 0 ? (
          <p className="mt-1 text-sm text-nevoa">Para sair, primeiro passe a capitania para outro membro.</p>
        ) : capitao ? (
          <>
            <p className="mt-1 text-sm text-nevoa">
              Você é o único membro. Sair apaga a equipe
              {ativa ? " e cancela a inscrição enviada" : ""}.
            </p>
            {ativa?.status === "aprovada" ? (
              <p className="mt-3 text-sm text-vermelho-texto">A inscrição já foi aprovada. Fale com a coordenação para sair.</p>
            ) : (
              <BotaoAcao
                className="mt-4"
                acao={sairDaEquipe.bind(null, equipe.id)}
                rotulo="Apagar equipe"
                confirmar={`Apagar a equipe ${equipe.nome}? Isso não pode ser desfeito.`}
              />
            )}
          </>
        ) : (
          <BotaoAcao
            className="mt-4"
            acao={sairDaEquipe.bind(null, equipe.id)}
            rotulo="Sair da equipe"
            confirmar={`Sair da equipe ${equipe.nome}? Você vai precisar de um novo convite para voltar.`}
          />
        )}
      </Cartao>
    </div>
  );
}

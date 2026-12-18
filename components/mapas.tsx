"use client";

import Link from "next/link";
import type { Resultado } from "@/app/area/acoes";
import { BotaoAcao } from "./botao-acao";
import { MapaEstaduais, type EstadualMapa } from "./mapa-estaduais";
import { Aviso, BotaoLink } from "./ui";

/** Mapa da página inicial: leva quem quer se inscrever para o lugar certo. */
export function MapaPublico({ estaduais, logado }: { estaduais: EstadualMapa[]; logado: boolean }) {
  return (
    <MapaEstaduais
      estaduais={estaduais}
      acao={(e) =>
        e.status === "inscricoes_abertas" ? (
          <>
            <BotaoLink href={logado ? `/area/estaduais?uf=${e.uf}` : "/cadastro"} className="w-full">
              Inscrever minha equipe em {e.uf}
            </BotaoLink>
            <p className="mt-3 text-xs text-nevoa">A inscrição é confirmada pela coordenação da OTC.</p>
          </>
        ) : e.status === "em_andamento" || e.status === "encerrado" ? (
          <BotaoLink href={`/resultados/${e.uf.toLowerCase()}`} variante="secundario" className="w-full">
            Ver classificação e partidas
          </BotaoLink>
        ) : e.status === "em_preparacao" ? (
          <>
            <p className="text-sm text-nevoa">
              As inscrições ainda não abriram. Entre na <strong className="text-white">lista de espera</strong>: quando abrir,
              a inscrição da sua equipe é enviada sozinha, na ordem de chegada.
            </p>
            <BotaoLink href={logado ? `/area/estaduais?uf=${e.uf}` : "/cadastro"} variante="secundario" className="mt-4 w-full">
              {logado ? `Entrar na lista de espera de ${e.uf}` : "Criar conta e entrar na lista"}
            </BotaoLink>
          </>
        ) : (
          <p className="text-sm text-nevoa">As inscrições deste estadual estão encerradas.</p>
        )
      }
    />
  );
}

type Contexto = {
  equipeId: string | null;
  capitao: boolean;
  nomeCapitao: string | null;
  inscricao: { id: string; uf: string; estadual: string; status: "enviada" | "aprovada" } | null;
  listaEspera: { uf: string; estadual: string; posicao: number; total: number } | null;
};

/** Mapa da área da equipe: o capitão envia a inscrição direto na ficha do estado. */
export function MapaInscricao({
  estaduais,
  inicial,
  ctx,
  enviar,
  cancelar,
  entrarLista,
  sairLista,
}: {
  estaduais: EstadualMapa[];
  inicial?: string;
  ctx: Contexto;
  enviar: (equipeId: string, uf: string) => Promise<Resultado>;
  cancelar: (inscricaoId: string) => Promise<Resultado>;
  entrarLista: (equipeId: string, uf: string) => Promise<Resultado>;
  sairLista: (equipeId: string) => Promise<Resultado>;
}) {
  return (
    <MapaEstaduais
      estaduais={estaduais}
      inicial={inicial ?? ctx.inscricao?.uf ?? ctx.listaEspera?.uf}
      titulo="Escolha o estadual"
      acao={(e) => {
        if (!ctx.equipeId)
          return (
            <>
              <p className="text-sm text-nevoa">Para se inscrever, primeiro crie ou entre numa equipe.</p>
              <BotaoLink href="/area/equipe" className="mt-4 w-full">
                Montar equipe
              </BotaoLink>
            </>
          );

        if (ctx.inscricao && ctx.inscricao.uf === e.uf)
          return ctx.inscricao.status === "aprovada" ? (
            <Aviso tipo="sucesso">Inscrição aprovada. Sua equipe está confirmada neste estadual.</Aviso>
          ) : (
            <div className="space-y-4">
              <Aviso tipo="info">Inscrição enviada. Em análise pela coordenação.</Aviso>
              {ctx.capitao && (
                <BotaoAcao
                  acao={cancelar.bind(null, ctx.inscricao.id)}
                  rotulo="Cancelar inscrição"
                  variante="fantasma"
                  confirmar={`Cancelar a inscrição em ${e.nome}? Você poderá escolher outro estadual depois.`}
                />
              )}
            </div>
          );

        if (ctx.inscricao)
          return (
            <p className="text-sm text-nevoa">
              Sua equipe já está inscrita em <strong className="text-white">{ctx.inscricao.estadual}</strong>. Cada equipe
              disputa um estadual por temporada.{" "}
              <Link href={`/area/estaduais?uf=${ctx.inscricao.uf}`} className="text-azul-texto underline">
                Ver inscrição
              </Link>
            </p>
          );

        if (e.status === "em_preparacao") {
          const lista = ctx.listaEspera;
          if (lista?.uf === e.uf)
            return (
              <div className="space-y-4">
                <Aviso tipo="info">
                  Sua equipe está na <strong>lista de espera</strong>: posição {lista.posicao} de {lista.total}. Quando as
                  inscrições abrirem, a inscrição é enviada sozinha.
                </Aviso>
                {ctx.capitao && (
                  <BotaoAcao
                    acao={sairLista.bind(null, ctx.equipeId)}
                    rotulo="Sair da lista de espera"
                    variante="fantasma"
                    confirmar={`Sair da lista de espera de ${e.nome}? Se voltar depois, a equipe vai para o fim da fila.`}
                  />
                )}
              </div>
            );
          if (!ctx.capitao)
            return (
              <p className="text-sm text-nevoa">
                As inscrições ainda não abriram. O capitão{ctx.nomeCapitao ? ` (${ctx.nomeCapitao})` : ""} pode colocar a
                equipe na lista de espera deste estadual.
              </p>
            );
          return (
            <>
              <p className="mb-4 text-sm text-nevoa">
                As inscrições ainda não abriram. Na lista de espera, a inscrição é enviada sozinha quando abrir, na ordem
                de chegada.
                {lista && (
                  <>
                    {" "}
                    Sua equipe está hoje na fila de <strong className="text-white">{lista.estadual}</strong>; entrar aqui troca
                    de fila.
                  </>
                )}
              </p>
              <BotaoAcao
                key={`lista-${e.uf}`}
                acao={entrarLista.bind(null, ctx.equipeId, e.uf)}
                rotulo={lista ? `Trocar para a lista de ${e.uf}` : `Entrar na lista de espera de ${e.uf}`}
                variante="primario"
                className="[&_button]:w-full"
                confirmar={
                  lista
                    ? `Sair da fila de ${lista.estadual} e entrar na de ${e.nome}? A equipe vai para o fim da nova fila.`
                    : `Colocar a equipe na lista de espera de ${e.nome}? Quando abrir, a inscrição é enviada sozinha.`
                }
              />
            </>
          );
        }

        if (e.status !== "inscricoes_abertas")
          return <p className="text-sm text-nevoa">As inscrições deste estadual estão encerradas.</p>;

        if (!ctx.capitao)
          return (
            <p className="text-sm text-nevoa">
              Só o capitão{ctx.nomeCapitao ? ` (${ctx.nomeCapitao})` : ""} pode enviar a inscrição da equipe.
            </p>
          );

        return (
          <BotaoAcao
            key={e.uf}
            acao={enviar.bind(null, ctx.equipeId, e.uf)}
            rotulo={`Inscrever equipe em ${e.uf}`}
            rotuloEnviando="Enviando…"
            variante="primario"
            className="[&_button]:w-full"
            confirmar={`Enviar a inscrição da equipe no estadual de ${e.nome}? Cada equipe disputa só um estadual por temporada.`}
          />
        );
      }}
    />
  );
}

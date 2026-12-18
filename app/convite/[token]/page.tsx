import type { Metadata } from "next";
import { MarcaOTC } from "@/components/marca";
import { BotaoLink, Cartao } from "@/components/ui";
import { contextoArea } from "@/lib/equipe";
import { nomeEstado } from "@/lib/estados";
import { criarClienteServidor } from "@/lib/supabase/server";
import { AceitarConvite } from "./aceitar";

export const metadata: Metadata = { title: "Convite de equipe", robots: { index: false } };

type InfoConvite = { equipe: string; cidade: string | null; uf: string | null; membros: number; limite: number; valido: boolean };

export default async function Convite({ params }: PageProps<"/convite/[token]">) {
  const { token } = await params;
  const supabase = await criarClienteServidor();
  const { data } = supabase && /^[a-f0-9]{32}$/i.test(token)
    ? await supabase.rpc("info_convite", { p_token: token.toLowerCase() })
    : { data: null };
  const info = data as InfoConvite | null;
  const ctx = await contextoArea();
  const voltar = encodeURIComponent(`/convite/${token}`);

  return (
    <div className="fundo-colmeia relative overflow-x-clip">
      <div className="brilhos absolute inset-0" aria-hidden />
      <div className="relative mx-auto max-w-lg px-5 py-16">
        <Cartao className="p-8 text-center">
          <div className="flex justify-center">
            <MarcaOTC />
          </div>

          {!info ? (
            <>
              <h1 className="mt-8 text-2xl font-bold">Convite não encontrado</h1>
              <p className="mt-3 text-nevoa">Confira se o link foi copiado inteiro ou peça um novo ao capitão.</p>
            </>
          ) : (
            <>
              <p className="mt-8 text-sm text-nevoa">Você foi convidado para a equipe</p>
              <h1 className="mt-1 text-3xl font-bold">{info.equipe}</h1>
              <p className="mt-2 text-nevoa">
                {[info.cidade, info.uf && nomeEstado(info.uf)].filter(Boolean).join(" · ")} ·{" "}
                <span className="font-mono tabular">
                  {info.membros}/{info.limite}
                </span>{" "}
                membros
              </p>

              <div className="mt-8">
                {!info.valido ? (
                  <p className="text-vermelho-texto">
                    {info.membros >= info.limite
                      ? "A equipe já está completa."
                      : "Esse convite expirou ou foi cancelado. Peça um novo link ao capitão."}
                  </p>
                ) : !ctx ? (
                  <div className="flex flex-col gap-3">
                    <BotaoLink href={`/cadastro?voltar=${voltar}`}>Criar conta e entrar</BotaoLink>
                    <BotaoLink href={`/entrar?voltar=${voltar}`} variante="secundario">
                      Já tenho conta
                    </BotaoLink>
                  </div>
                ) : ctx.equipe ? (
                  <p className="text-nevoa">
                    Você já faz parte da equipe <strong className="text-white">{ctx.equipe.nome}</strong> nesta temporada.
                    Para trocar, saia dela primeiro.
                  </p>
                ) : (
                  <AceitarConvite token={token.toLowerCase()} />
                )}
              </div>
            </>
          )}
        </Cartao>
      </div>
    </div>
  );
}

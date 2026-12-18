import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { sair } from "@/app/(conta)/acoes";
import { ProgressoEquipe } from "@/components/progresso-equipe";
import { Aviso, BotaoLink, Cartao, Sobretitulo } from "@/components/ui";
import { contextoArea, type MinhaEquipe } from "@/lib/equipe";
import { nomeEstado } from "@/lib/estados";

export const metadata: Metadata = { title: "Minha área" };

function proximoPasso(equipe: MinhaEquipe | null) {
  const i = equipe?.inscricao;
  const capitao = equipe?.meuPapel === "capitao";
  if (!equipe) return { texto: "Crie sua equipe ou entre numa equipe pelo link de convite.", cta: "Montar equipe", href: "/area/equipe" };
  if (equipe.nacional)
    return { texto: "Sua equipe está classificada para o Nacional. Acompanhe datas e partidas.", cta: "Ver o Nacional", href: "/resultados/br" };
  if (i?.status === "aprovada")
    return { texto: `Equipe confirmada no estadual de ${i.estadual}. Fique de olho nas datas das partidas.`, cta: "Ver estadual", href: `/area/estaduais?uf=${i.uf}` };
  if (i?.status === "enviada")
    return { texto: `Inscrição em ${i.estadual} em análise pela coordenação.`, cta: "Ver inscrição", href: `/area/estaduais?uf=${i.uf}` };
  if (equipe.listaEspera)
    return {
      texto: `Equipe na lista de espera de ${equipe.listaEspera.estadual} (posição ${equipe.listaEspera.posicao} de ${equipe.listaEspera.total}). Quando abrir, a inscrição é enviada sozinha.`,
      cta: "Ver lista de espera",
      href: `/area/estaduais?uf=${equipe.listaEspera.uf}`,
    };
  if (capitao)
    return {
      texto: i?.status === "recusada" ? "Ajuste o que a coordenação pediu e envie a inscrição de novo." : "Escolha um estadual com inscrições abertas e envie a inscrição.",
      cta: "Escolher estadual",
      href: "/area/estaduais",
    };
  return { texto: "O capitão da equipe é quem envia a inscrição. Combine com ele qual estadual disputar.", cta: "Ver estaduais", href: "/area/estaduais" };
}

export default async function VisaoGeral({ searchParams }: PageProps<"/area">) {
  const ctx = await contextoArea();
  if (!ctx) redirect("/entrar?voltar=/area");
  const { usuario, equipe } = ctx;
  const passo = proximoPasso(equipe);
  const { senha } = await searchParams;

  return (
    <div className="space-y-6">
      {senha === "alterada" && <Aviso tipo="sucesso">Senha alterada. Ela já vale no portal e no simulador.</Aviso>}

      <div>
        <Sobretitulo>Minha OTC</Sobretitulo>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Olá, {usuario.nome.split(" ")[0]}</h1>
      </div>

      {/* Próximo passo sempre no topo, com a ação ao lado */}
      <Cartao className="flex flex-col gap-4 border-vermelho/50 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-vermelho-texto">Próximo passo</p>
          <p className="mt-2 text-lg">{passo.texto}</p>
        </div>
        <BotaoLink href={passo.href} className="shrink-0">
          {passo.cta}
        </BotaoLink>
      </Cartao>

      {equipe?.nacional && (
        <Aviso tipo="sucesso">
          <strong>Classificada para o Nacional!</strong> {equipe.nacional.motivo}
        </Aviso>
      )}

      {equipe?.inscricao?.status === "enviada" && equipe.inscricao.via_lista_espera && (
        <Aviso tipo="info">
          As inscrições de {equipe.inscricao.estadual} abriram e a inscrição da sua equipe foi enviada sozinha pela lista de
          espera. Agora é só aguardar a análise da coordenação.
        </Aviso>
      )}

      {equipe?.inscricao?.status === "recusada" && (
        <Aviso tipo="erro">
          <strong>Inscrição em {equipe.inscricao.estadual} recusada.</strong> Motivo: {equipe.inscricao.motivo}
        </Aviso>
      )}

      <section aria-labelledby="titulo-progresso">
        <h2 id="titulo-progresso" className="mb-3 text-sm font-semibold uppercase tracking-widest text-nevoa">
          Situação da equipe
        </h2>
        <ProgressoEquipe equipe={equipe} />
      </section>

      <Cartao className="p-6">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-lg font-semibold">Seu perfil</h2>
          <Link href="/area/perfil" className="text-sm text-azul-texto hover:underline">
            Editar
          </Link>
        </div>
        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-nevoa">E-mail</dt>
            <dd className="mt-0.5 break-all">{usuario.email}</dd>
          </div>
          <div>
            <dt className="text-nevoa">Cidade</dt>
            <dd className="mt-0.5">
              {usuario.cidade ?? "—"}
              {usuario.uf ? ` · ${nomeEstado(usuario.uf)}` : ""}
            </dd>
          </div>
          <div>
            <dt className="text-nevoa">Escola ou instituição</dt>
            <dd className="mt-0.5">{usuario.escola ?? "Não informada"}</dd>
          </div>
          <div>
            <dt className="text-nevoa">Tipo de conta</dt>
            <dd className="mt-0.5">{usuario.papel === "coordenacao" ? "Coordenação nacional" : "Participante"}</dd>
          </div>
        </dl>
        <form action={sair} className="mt-6 border-t border-aco pt-4 md:hidden">
          <button type="submit" className="min-h-11 text-sm text-nevoa hover:text-white">
            Sair da conta
          </button>
        </form>
      </Cartao>
    </div>
  );
}

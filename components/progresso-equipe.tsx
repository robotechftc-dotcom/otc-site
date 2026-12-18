import type { MinhaEquipe } from "@/lib/equipe";
import { dataHora } from "@/lib/equipe";

type Etapa = { titulo: string; detalhe: string; estado: "feito" | "atual" | "futuro" | "problema" };

/** Linha do tempo da equipe. Tudo sai do mesmo status de inscrição, então nenhuma tela contradiz outra. */
export function etapasDaEquipe(equipe: MinhaEquipe | null): Etapa[] {
  const i = equipe?.inscricao;
  const ativa = i && (i.status === "enviada" || i.status === "aprovada");

  return [
    { titulo: "Conta criada", detalhe: "Login único: portal e simulador", estado: "feito" },
    {
      titulo: "Equipe",
      detalhe: equipe ? `${equipe.nome} · ${equipe.membros.length} de 4` : "Crie ou entre por convite",
      estado: equipe ? "feito" : "atual",
    },
    {
      titulo: "Inscrição enviada",
      detalhe: ativa
        ? `${i.estadual} · ${dataHora(i.enviada_em)}`
        : i?.status === "recusada"
          ? "Recusada. Veja o motivo abaixo"
          : equipe?.listaEspera
            ? `Lista de espera: ${equipe.listaEspera.estadual} (${equipe.listaEspera.posicao}º)`
            : "Escolha um estadual aberto",
      estado: ativa ? "feito" : !equipe ? "futuro" : i?.status === "recusada" ? "problema" : "atual",
    },
    {
      titulo: "Aprovada",
      detalhe:
        i?.status === "aprovada" && i.decidida_em
          ? `Confirmada em ${dataHora(i.decidida_em)}`
          : i?.status === "enviada"
            ? i.via_lista_espera
              ? "Enviada pela lista de espera; em análise"
              : "Em análise pela coordenação"
            : "Depois do envio",
      estado: i?.status === "aprovada" ? "feito" : i?.status === "enviada" ? "atual" : "futuro",
    },
  ];
}

const ICONE = {
  feito: { classe: "border-eletrico bg-eletrico text-white", texto: "✓" },
  atual: { classe: "border-vermelho-texto text-vermelho-texto", texto: "" },
  futuro: { classe: "border-aco text-nevoa", texto: "" },
  problema: { classe: "border-vermelho-texto bg-bordo text-[#ffb3b6]", texto: "!" },
};

export function ProgressoEquipe({ equipe }: { equipe: MinhaEquipe | null }) {
  const etapas = etapasDaEquipe(equipe);
  return (
    <ol className="grid gap-3 sm:grid-cols-4">
      {etapas.map((e, n) => {
        const icone = ICONE[e.estado];
        return (
          <li
            key={e.titulo}
            aria-current={e.estado === "atual" ? "step" : undefined}
            className={`rounded-lg border p-4 ${e.estado === "atual" ? "border-vermelho/60 bg-bordo/30" : "border-aco bg-pista"}`}
          >
            <div className="flex items-center gap-3">
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 font-mono text-xs font-bold ${icone.classe}`}
                aria-hidden
              >
                {icone.texto || n + 1}
              </span>
              <span className="font-semibold">{e.titulo}</span>
            </div>
            <p className="mt-2 text-xs text-nevoa">{e.detalhe}</p>
            <span className="sr-only">
              {e.estado === "feito" ? "concluída" : e.estado === "atual" ? "etapa atual" : e.estado === "problema" ? "precisa de atenção" : "pendente"}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

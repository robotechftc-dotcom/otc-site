import { ROTULO_STATUS, type StatusEstadual } from "@/lib/estados";

// O status nunca depende só da cor: cada um tem forma e texto próprios.
const ESTILO: Record<StatusEstadual, { forma: string; classe: string }> = {
  inscricoes_abertas: { forma: "rounded-full bg-eletrico", classe: "border-eletrico/50 bg-meia-noite text-azul-texto" },
  em_andamento: { forma: "rounded-sm bg-vermelho-brilho", classe: "border-vermelho/50 bg-bordo text-[#ffb3b6]" },
  inscricoes_fechadas: { forma: "rounded-full border border-nevoa", classe: "border-aco bg-pista text-nevoa" },
  em_preparacao: { forma: "rounded-full border border-dashed border-nevoa", classe: "border-aco bg-pista text-nevoa" },
  encerrado: { forma: "rotate-45 bg-ouro", classe: "border-ouro/40 bg-[#2a2000] text-ouro" },
};

export function StatusEstadualSelo({ status }: { status: StatusEstadual }) {
  const e = ESTILO[status];
  return (
    <span className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-semibold ${e.classe}`}>
      <span className={`h-2 w-2 shrink-0 ${e.forma}`} aria-hidden />
      {ROTULO_STATUS[status]}
    </span>
  );
}

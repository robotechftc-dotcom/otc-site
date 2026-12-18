import type { ReactNode } from "react";
import { MarcaOTC } from "@/components/marca";

export default function LayoutConta({ children }: { children: ReactNode }) {
  return (
    <div className="fundo-colmeia relative overflow-x-clip">
      <div className="brilhos absolute inset-0" aria-hidden />
      <div className="relative mx-auto grid max-w-6xl gap-12 px-5 py-14 md:grid-cols-[1fr_minmax(0,30rem)] md:py-20">
        <aside className="hidden flex-col md:sticky md:top-28 md:flex md:self-start md:pt-10">
          <MarcaOTC tamanho="lg" />
          <p className="mt-8 max-w-sm font-impacto text-4xl uppercase leading-none">
            Uma conta. <span className="text-vermelho-texto">Portal e simulador.</span>
          </p>
          <p className="mt-4 max-w-sm text-nevoa">
            O mesmo e-mail e a mesma senha servem para se inscrever aqui e para jogar as partidas.
          </p>
        </aside>
        <div className="rounded-2xl border border-aco bg-grafite/95 p-6 shadow-2xl sm:p-8">{children}</div>
      </div>
    </div>
  );
}

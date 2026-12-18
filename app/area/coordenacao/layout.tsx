import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { Sobretitulo } from "@/components/ui";
import { usuarioAtual } from "@/lib/supabase/server";
import { SubnavCoordenacao } from "./subnav";

export default async function LayoutCoordenacao({ children }: { children: ReactNode }) {
  const usuario = await usuarioAtual();
  if (usuario?.papel !== "coordenacao") notFound();

  return (
    <div className="space-y-8">
      <div>
        <Sobretitulo>Coordenação nacional</Sobretitulo>
        <h1 className="mt-2 text-3xl font-bold">Painel da coordenação</h1>
        <div className="mt-6">
          <SubnavCoordenacao />
        </div>
      </div>
      {children}
    </div>
  );
}

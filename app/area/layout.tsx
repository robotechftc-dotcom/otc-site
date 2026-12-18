import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { sair } from "@/app/(conta)/acoes";
import { contarCursosPublicados } from "@/lib/cursos";
import { usuarioAtual } from "@/lib/supabase/server";
import { NavArea } from "./nav-area";

export default async function LayoutArea({ children }: { children: ReactNode }) {
  const [usuario, cursos] = await Promise.all([usuarioAtual(), contarCursosPublicados()]);
  if (!usuario) redirect("/entrar?voltar=/area");

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 md:grid-cols-[13rem_1fr] md:py-14">
      <aside className="md:sticky md:top-24 md:self-start">
        <p className="truncate text-sm text-nevoa">
          Conectado como <span className="font-semibold text-white">{usuario.nome.split(" ")[0]}</span>
        </p>
        <NavArea coordenacao={usuario.papel === "coordenacao"} temCursos={cursos > 0} />
        <form action={sair} className="mt-6 hidden border-t border-aco pt-4 md:block">
          <button type="submit" className="min-h-11 text-sm text-nevoa hover:text-white">
            Sair da conta
          </button>
        </form>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

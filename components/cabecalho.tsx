import Link from "next/link";
import { usuarioAtual } from "@/lib/supabase/server";
import { LinkMarca } from "./marca";
import { BotaoLink } from "./ui";

const LINKS = [
  { href: "/#estaduais", rotulo: "Estaduais" },
  { href: "/#como-funciona", rotulo: "Como funciona" },
  { href: "/resultados", rotulo: "Resultados" },
  { href: "/#perguntas", rotulo: "Dúvidas" },
];

export async function Cabecalho() {
  const usuario = await usuarioAtual();
  const primeiroNome = usuario?.nome.split(" ")[0];

  const acoes = usuario ? (
    <BotaoLink href="/area" variante="secundario">
      <span className="h-2 w-2 rounded-full bg-eletrico" aria-hidden />
      {primeiroNome} · Minha área
    </BotaoLink>
  ) : (
    <>
      <BotaoLink href="/entrar" variante="fantasma">
        Entrar
      </BotaoLink>
      <BotaoLink href="/cadastro">Criar conta</BotaoLink>
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-aco/70 bg-pista/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-5">
        <LinkMarca />

        <nav aria-label="Principal" className="hidden md:block">
          <ul className="flex items-center gap-7 text-sm font-medium text-nevoa">
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="hover:text-white">
                  {l.rotulo}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="hidden items-center gap-2 md:flex">{acoes}</div>

        {/* Menu do celular, sem JavaScript */}
        <details className="group relative md:hidden">
          <summary className="flex min-h-11 cursor-pointer list-none items-center rounded-md border border-aco px-4 text-sm font-semibold">
            Menu
          </summary>
          <div className="absolute right-0 mt-2 w-64 rounded-xl border border-aco bg-grafite p-3 shadow-2xl">
            <ul className="flex flex-col">
              {LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="block rounded-md px-3 py-3 text-sm hover:bg-aco">
                    {l.rotulo}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex flex-col gap-2 border-t border-aco pt-3">{acoes}</div>
          </div>
        </details>
      </div>
    </header>
  );
}

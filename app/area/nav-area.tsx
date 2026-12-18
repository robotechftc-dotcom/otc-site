"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavArea({ coordenacao, temCursos }: { coordenacao: boolean; temCursos: boolean }) {
  const caminho = usePathname();
  // Abas sem conteúdo não aparecem: Cursos só surge quando houver curso publicado
  const itens = [
    { href: "/area", rotulo: "Visão geral" },
    { href: "/area/equipe", rotulo: "Equipe" },
    { href: "/area/estaduais", rotulo: "Estaduais" },
    ...(temCursos || coordenacao ? [{ href: "/area/cursos", rotulo: "Cursos" }] : []),
    { href: "/area/portfolio", rotulo: "Portfólio" },
    { href: "/area/resultados", rotulo: "Resultados" },
    { href: "/area/perfil", rotulo: "Meu perfil" },
    ...(coordenacao ? [{ href: "/area/coordenacao", rotulo: "Coordenação" }] : []),
  ];

  return (
    <nav aria-label="Área da equipe" className="mt-4">
      <ul className="flex gap-2 overflow-x-auto pb-1 md:flex-col md:gap-1 md:overflow-visible">
        {itens.map((i) => {
          const ativo = i.href === "/area" ? caminho === i.href : caminho.startsWith(i.href);
          return (
            <li key={i.href} className="shrink-0">
              <Link
                href={i.href}
                aria-current={ativo ? "page" : undefined}
                className={`flex min-h-11 items-center rounded-md border px-4 text-sm font-semibold transition-colors ${
                  ativo
                    ? "border-vermelho bg-vermelho/15 text-white"
                    : "border-transparent text-nevoa hover:border-aco hover:text-white"
                }`}
              >
                {i.rotulo}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

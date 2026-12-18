"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITENS = [
  { href: "/area/coordenacao", rotulo: "Inscrições e estaduais" },
  { href: "/area/coordenacao/partidas", rotulo: "Partidas" },
  { href: "/area/coordenacao/premiacao", rotulo: "Premiação" },
  { href: "/area/coordenacao/cursos", rotulo: "Cursos" },
  { href: "/area/coordenacao/portfolios", rotulo: "Portfólios" },
];

export function SubnavCoordenacao() {
  const caminho = usePathname();
  return (
    <nav aria-label="Seções da coordenação" className="-mx-1 overflow-x-auto">
      <ul className="flex gap-1 border-b border-aco px-1">
        {ITENS.map((i) => {
          const ativo = i.href === "/area/coordenacao" ? caminho === i.href : caminho.startsWith(i.href);
          return (
            <li key={i.href} className="shrink-0">
              <Link
                href={i.href}
                aria-current={ativo ? "page" : undefined}
                className={`flex min-h-11 items-center border-b-2 px-4 text-sm font-semibold ${
                  ativo ? "border-vermelho text-white" : "border-transparent text-nevoa hover:text-white"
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

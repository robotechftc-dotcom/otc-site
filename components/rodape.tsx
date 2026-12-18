import Link from "next/link";
import { AssinaturaRobotech, MarcaOTC } from "./marca";

export function Rodape() {
  return (
    <footer className="mt-auto border-t border-aco bg-grafite/60">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="flex flex-col gap-6">
          <MarcaOTC />
          <p className="max-w-sm text-sm text-nevoa">
            Circuito nacional de robótica jogado no simulador. Sem precisar comprar robô para começar.
          </p>
          <AssinaturaRobotech />
        </div>

        <nav aria-label="Competição">
          <h2 className="text-sm font-semibold">Competição</h2>
          <ul className="mt-3 space-y-2 text-sm text-nevoa">
            <li><Link className="hover:text-white" href="/#estaduais">Estaduais</Link></li>
            <li><Link className="hover:text-white" href="/#como-funciona">Como funciona</Link></li>
            <li><Link className="hover:text-white" href="/#premios">Prêmios</Link></li>
            <li><Link className="hover:text-white" href="/resultados">Resultados</Link></li>
            <li><Link className="hover:text-white" href="/#perguntas">Dúvidas frequentes</Link></li>
          </ul>
        </nav>

        <nav aria-label="Conta e contato">
          <h2 className="text-sm font-semibold">Conta e contato</h2>
          <ul className="mt-3 space-y-2 text-sm text-nevoa">
            <li><Link className="hover:text-white" href="/cadastro">Criar conta</Link></li>
            <li><Link className="hover:text-white" href="/entrar">Entrar</Link></li>
            <li><Link className="hover:text-white" href="/privacidade">Uso dos seus dados</Link></li>
            <li>
              <a className="hover:text-white" href="https://www.instagram.com/robotechftc/" target="_blank" rel="noopener noreferrer">
                Instagram @robotechftc
              </a>
            </li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-aco/70">
        <p className="mx-auto max-w-6xl px-5 py-4 text-xs text-nevoa">
          OTC é uma iniciativa independente de equipes FIRST Tech Challenge. Fonte ROBOTECH GP por Gustavo Paz L. (CC BY-SA 4.0). Mapa: svg-maps de Victor Cazanave (CC BY 4.0).
        </p>
      </div>
    </footer>
  );
}

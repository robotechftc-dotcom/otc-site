import Image from "next/image";
import Link from "next/link";

/** "ROBOTECH" sempre na fonte ROBOTECH GP. */
export function NomeRobotech({ className = "" }: { className?: string }) {
  return <span className={`font-robotech tracking-wide ${className}`}>ROBOTECH</span>;
}

/** Marca do projeto: OTC em Montserrat 900 + subtítulo espaçado + barras vermelha e azul. */
export function MarcaOTC({ tamanho = "md" }: { tamanho?: "md" | "lg" }) {
  const grande = tamanho === "lg";
  return (
    <span className="inline-flex flex-col leading-none">
      <span className={`font-marca font-black tracking-tight ${grande ? "text-6xl sm:text-7xl" : "text-2xl"}`}>
        OTC
      </span>
      <span
        className={`font-marca font-semibold uppercase text-nevoa ${
          grande ? "mt-2 text-sm tracking-[0.35em]" : "mt-1 text-[9px] tracking-[0.28em]"
        }`}
      >
        Online Tech Challenge
      </span>
      <span className={`flex gap-1 ${grande ? "mt-3" : "mt-1.5"}`} aria-hidden>
        <span className={`${grande ? "h-1 w-16" : "h-0.5 w-7"} bg-vermelho`} />
        <span className={`${grande ? "h-1 w-16" : "h-0.5 w-7"} bg-escudo`} />
      </span>
    </span>
  );
}

export function LinkMarca() {
  return (
    <Link href="/" aria-label="OTC — página inicial" className="shrink-0">
      <MarcaOTC />
    </Link>
  );
}

/** Assinatura "idealizado por" com escudo e nome na fonte da equipe. */
export function AssinaturaRobotech() {
  return (
    <a
      href="https://www.instagram.com/robotechftc/"
      target="_blank"
      rel="noopener noreferrer"
      className="group inline-flex items-center gap-3"
    >
      <Image src="/marca/escudo-robotech.png" alt="" width={44} height={43} className="h-11 w-auto" />
      <span className="flex flex-col">
        <span className="text-xs text-nevoa">Idealizado por</span>
        <span className="text-base group-hover:text-vermelho-texto">
          <NomeRobotech /> <span className="font-mono text-sm text-nevoa">FTC #26914</span>
        </span>
      </span>
    </a>
  );
}

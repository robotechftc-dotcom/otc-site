import type { Alianca } from "@/lib/premiacao";

/** Alianças campeã e finalista. Some se nenhuma foi definida ainda. */
export function Podio({ campea, finalista }: { campea: Alianca["equipes"]; finalista: Alianca["equipes"] }) {
  if (campea.length === 0 && finalista.length === 0) return null;
  const blocos = [
    { titulo: "Aliança campeã", equipes: campea, classe: "border-ouro/60 bg-[#2a2000]", cor: "text-ouro" },
    { titulo: "Aliança finalista", equipes: finalista, classe: "border-aco bg-grafite", cor: "text-nevoa" },
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {blocos.map((b) =>
        b.equipes.length ? (
          <div key={b.titulo} className={`rounded-xl border p-5 ${b.classe}`}>
            <p className={`flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest ${b.cor}`}>
              <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
                <path d="M12 2 21 7v10l-9 5-9-5V7z" fill="currentColor" />
              </svg>
              {b.titulo}
            </p>
            <ul className="mt-3 space-y-1">
              {b.equipes.map((e) => (
                <li key={e.id} className="text-lg font-semibold">
                  {e.nome}
                  {e.cidade && <span className="ml-2 text-sm font-normal text-nevoa">{e.cidade}</span>}
                </li>
              ))}
            </ul>
          </div>
        ) : null,
      )}
    </div>
  );
}

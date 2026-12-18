"use client";

import { useActionState } from "react";
import type { Resultado } from "@/app/area/acoes";
import { Aviso, Botao } from "@/components/ui";
import { corrigirPontos, lancarPartida } from "./acoes";

const estiloCampo = "mt-1 block min-h-11 w-full rounded-md border border-aco bg-pista px-2 text-sm text-white";

export function FormLancarPartida({
  uf,
  equipes,
  proximoNumero,
}: {
  uf: string;
  equipes: { id: string; nome: string }[];
  proximoNumero: number;
}) {
  const [estado, acao, enviando] = useActionState<Resultado, FormData>(lancarPartida.bind(null, uf), {});

  return (
    <form action={acao} className="space-y-4">
      {estado.erro && <Aviso tipo="erro">{estado.erro}</Aviso>}
      {estado.sucesso && <Aviso tipo="sucesso">{estado.sucesso}</Aviso>}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs text-nevoa">
          Fase
          <select name="fase" defaultValue="qualificatoria" className={estiloCampo}>
            <option value="qualificatoria">Qualificatória</option>
            <option value="playoff">Playoff</option>
            <option value="final">Final</option>
          </select>
        </label>
        <label className="text-xs text-nevoa">
          Número da partida
          <input name="numero" type="number" min={1} defaultValue={proximoNumero} required className={estiloCampo} />
        </label>
      </div>
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">Equipes (até 4)</legend>
        <p className="text-xs text-nevoa">
          Pontos são os da aliança (iguais para as 2 equipes). Deixe RP vazio para calcular: vitória 3, empate 1, +1 com 4 TIPS
          e +1 com 7 TIPS. O bônus SWARM só entra se você digitar o RP.
        </p>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="grid gap-2 sm:grid-cols-[1fr_8rem_6rem_5rem_5rem]">
            <select name={`equipe_${i}`} aria-label={`Equipe ${i + 1}`} defaultValue="" className={estiloCampo}>
              <option value="">{i === 0 ? "Escolha a equipe" : "— (vazio)"}</option>
              {equipes.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nome}
                </option>
              ))}
            </select>
            <select name={`alianca_${i}`} aria-label={`Aliança da equipe ${i + 1}`} defaultValue={i < 2 ? "vermelha" : "azul"} className={estiloCampo}>
              <option value="">Sem aliança</option>
              <option value="vermelha">Vermelha</option>
              <option value="azul">Azul</option>
            </select>
            <input name={`pontos_${i}`} type="number" min={0} placeholder="Pontos" aria-label={`Pontos da aliança da equipe ${i + 1}`} className={estiloCampo} />
            <input name={`tips_${i}`} type="number" min={0} placeholder="TIPS" aria-label={`TIPS da equipe ${i + 1}`} className={estiloCampo} />
            <input name={`rp_${i}`} type="number" min={0} max={10} placeholder="RP" aria-label={`Ranking Points da equipe ${i + 1} (vazio calcula sozinho)`} className={estiloCampo} />
          </div>
        ))}
      </fieldset>
      <Botao type="submit" disabled={enviando}>
        {enviando ? "Lançando…" : "Lançar partida"}
      </Botao>
    </form>
  );
}

export function CorrigirPontos({
  partidaId,
  equipeId,
  pontos,
  rp,
  equipe,
}: {
  partidaId: string;
  equipeId: string;
  pontos: number;
  rp: number | null;
  equipe: string;
}) {
  const [estado, acao, enviando] = useActionState<Resultado, FormData>(corrigirPontos.bind(null, partidaId, equipeId), {});
  return (
    <form action={acao} className="flex items-center gap-2">
      <input
        name="pontos"
        type="number"
        min={0}
        defaultValue={pontos}
        aria-label={`Pontos de ${equipe}`}
        className="min-h-10 w-20 rounded-md border border-aco bg-pista px-2 text-right font-mono text-sm"
      />
      <input
        name="rp"
        type="number"
        min={0}
        max={10}
        defaultValue={rp ?? ""}
        aria-label={`Ranking Points de ${equipe}`}
        title="RP"
        className="min-h-10 w-14 rounded-md border border-aco bg-pista px-2 text-right font-mono text-sm"
      />
      <button type="submit" disabled={enviando} className="min-h-10 rounded-md px-2 text-xs text-nevoa hover:text-white">
        {enviando ? "…" : "Salvar"}
      </button>
      {estado.sucesso && <span className="text-xs text-ouro">{estado.sucesso}</span>}
      {estado.erro && <span className="text-xs text-vermelho-texto">{estado.erro}</span>}
    </form>
  );
}

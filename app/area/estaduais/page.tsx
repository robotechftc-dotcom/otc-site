import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MapaInscricao } from "@/components/mapas";
import { Aviso, Sobretitulo } from "@/components/ui";
import { listarEstaduais } from "@/lib/dados-publicos";
import { contextoArea, inscricaoAtiva } from "@/lib/equipe";
import { cancelarInscricao, entrarListaEspera, enviarInscricao, sairListaEspera } from "../acoes";

export const metadata: Metadata = { title: "Estaduais" };

export default async function PaginaEstaduais({ searchParams }: PageProps<"/area/estaduais">) {
  const ctx = await contextoArea();
  if (!ctx) redirect("/entrar?voltar=/area/estaduais");
  const { equipe } = ctx;
  const [estaduais, { uf }] = await Promise.all([listarEstaduais(), searchParams]);
  const ativa = inscricaoAtiva(equipe);

  return (
    <div className="space-y-6">
      <div>
        <Sobretitulo>Estaduais</Sobretitulo>
        <h1 className="mt-2 text-3xl font-bold">Onde sua equipe vai competir</h1>
        <p className="mt-2 text-nevoa">
          Cada equipe disputa um estadual por temporada. Só o capitão envia a inscrição. Se o estado ainda não abriu, entre na
          lista de espera: a inscrição vai sozinha quando abrir.
        </p>
      </div>

      {equipe?.inscricao?.status === "recusada" && (
        <Aviso tipo="erro">
          A inscrição em {equipe.inscricao.estadual} foi recusada. Motivo: {equipe.inscricao.motivo}
        </Aviso>
      )}

      <MapaInscricao
        estaduais={estaduais}
        inicial={typeof uf === "string" ? uf.toUpperCase() : undefined}
        enviar={enviarInscricao}
        cancelar={cancelarInscricao}
        entrarLista={entrarListaEspera}
        sairLista={sairListaEspera}
        ctx={{
          equipeId: equipe?.id ?? null,
          capitao: equipe?.meuPapel === "capitao",
          nomeCapitao: equipe?.membros.find((m) => m.papel === "capitao")?.nome ?? null,
          inscricao: ativa
            ? { id: ativa.id, uf: ativa.uf, estadual: ativa.estadual, status: ativa.status as "enviada" | "aprovada" }
            : null,
          listaEspera: equipe?.listaEspera ?? null,
        }}
      />
    </div>
  );
}

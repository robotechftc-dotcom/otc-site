import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FormDados, FormTrocarEmail } from "@/components/form-dados";
import { BotaoLink, Cartao, Sobretitulo } from "@/components/ui";
import { usuarioAtual } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Meu perfil" };

export default async function Perfil() {
  const usuario = await usuarioAtual();
  if (!usuario) redirect("/entrar?voltar=/area/perfil");

  return (
    <div className="space-y-6">
      <div>
        <Sobretitulo>Perfil</Sobretitulo>
        <h1 className="mt-2 text-3xl font-bold">Meus dados</h1>
        <p className="mt-2 text-nevoa">Seu nome aparece para os colegas de equipe e para a coordenação. Visitantes não veem.</p>
      </div>

      <Cartao className="p-6">
        <h2 className="mb-5 text-lg font-semibold">Dados pessoais</h2>
        <FormDados tipo="perfil" valores={usuario} />
      </Cartao>

      <div className="grid gap-6 lg:grid-cols-2">
        <Cartao className="p-6">
          <h2 className="text-lg font-semibold">E-mail de acesso</h2>
          <p className="mb-5 mt-1 text-sm text-nevoa">
            Atual: <span className="text-white">{usuario.email}</span>. Vale no portal e no simulador.
          </p>
          <FormTrocarEmail atual={usuario.email} />
        </Cartao>
        <Cartao className="p-6">
          <h2 className="text-lg font-semibold">Senha</h2>
          <p className="mb-5 mt-1 text-sm text-nevoa">A nova senha passa a valer no portal e no simulador.</p>
          <BotaoLink href="/nova-senha" variante="secundario">
            Trocar senha
          </BotaoLink>
        </Cartao>
      </div>
    </div>
  );
}

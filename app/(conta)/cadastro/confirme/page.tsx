import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Confirme seu e-mail" };

export default async function Confirme({ searchParams }: PageProps<"/cadastro/confirme">) {
  const { email } = await searchParams;
  return (
    <>
      <svg viewBox="0 0 24 24" className="h-10 w-10 text-eletrico" aria-hidden>
        <path d="M12 2 21 7v10l-9 5-9-5V7z" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="m8 12 3 3 5-6" fill="none" stroke="currentColor" strokeWidth="1.8" />
      </svg>
      <h1 className="mt-4 text-2xl font-bold">Confirme seu e-mail</h1>
      <p className="mt-3 text-nevoa">
        Enviamos um link de confirmação para{" "}
        <strong className="text-white">{typeof email === "string" ? email : "o seu e-mail"}</strong>. Abra o link
        para ativar a conta.
      </p>
      <ul className="mt-6 space-y-2 text-sm text-nevoa">
        <li>• Não chegou em 2 minutos? Confira o spam e a aba Promoções.</li>
        <li>• Digitou o e-mail errado? Crie a conta de novo com o e-mail certo.</li>
      </ul>
      <p className="mt-8 text-sm">
        <Link href="/entrar" className="font-semibold underline decoration-vermelho underline-offset-4">
          Já confirmei, quero entrar
        </Link>
      </p>
    </>
  );
}

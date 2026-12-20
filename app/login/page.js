import { redirect } from "next/navigation";
import LoginForm from "@/components/LoginForm";
import { getSession, listVendedores } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function Login() {
  if (await getSession()) redirect("/");
  const nomes = (await listVendedores()).filter((v) => v.PIN_Hash).map((v) => v.Nome);
  return (
    <main className="login">
      <h1>LavaiLavem <span style={{ color: "var(--red)" }}>Vouchers</span></h1>
      <LoginForm nomes={nomes} />
    </main>
  );
}

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { isNeonConfigured } from "@/lib/neon/auth-server";
import { NeonForm } from "./neon-form";
export const metadata={title:"Acceso a Maestro OS"};
export const dynamic="force-dynamic";
export default async function LoginPage(){
 if(await getCurrentUser())redirect("/");
 return <main className="auth-shell"><section className="auth-card"><div className="auth-brand" aria-hidden="true">M</div><p className="eyebrow">MAESTRO OS</p><h1>Tu segundo cerebro</h1><p className="auth-copy">Accede con tu cuenta Neon para abrir tus sistemas originales y administrar tus respaldos.</p>{isNeonConfigured()?<NeonForm/>:<p role="alert">El entorno Neon todavía requiere configuración segura en Vercel. No se almacenará información hasta que esté conectado.</p>}</section></main>;
}

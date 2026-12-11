import { getCurrentUser } from "@/lib/auth";
import { isNeonConfigured } from "@/lib/neon/auth-server";
import { NeonForm } from "./neon-form";
import { NeonSignOut } from "@/components/neon-signout";
export const metadata={title:"Acceso a Maestro OS"};
export const dynamic="force-dynamic";
export default async function LoginPage(){
 let user:Awaited<ReturnType<typeof getCurrentUser>>=null;
 try { user=await getCurrentUser(); } catch { /* Keep the recovery screen reachable. */ }
 return <main className="auth-shell"><section className="auth-card"><div className="auth-brand" aria-hidden="true">M</div><p className="eyebrow">MAESTRO OS</p><h1>Tu segundo cerebro</h1><p className="auth-copy">Accede con tu cuenta Neon para administrar tus respaldos.</p>{user?<><p>Tu sesión está activa.</p><a className="primary-button" href="/configuracion">Administrar cuenta</a><NeonSignOut/></>:isNeonConfigured()?<NeonForm/>:<p role="alert">El entorno Neon todavía requiere configuración segura en Vercel.</p>}<a className="secondary-button" href="/seguimientos/prueba-notificaciones/index.html">Crear prueba de notificación sin cuenta</a><a className="secondary-button" href="/seguimientos/index.html#sistemas">Abrir seguimientos originales</a></section></main>;
}

import Link from "next/link";
export const metadata={title:"Acceso a Maestro"};
export default function NoAccessPage(){return <main className="auth-shell"><section className="auth-card"><h1>No pudimos abrir tu cuenta</h1><p>Verifica tu conexión o inicia sesión de nuevo.</p><Link className="auth-action-link" href="/login">Volver al acceso</Link></section></main>}

import Link from "next/link";
export default function PasswordPage(){return <main className="auth-shell"><section className="auth-card"><h1>Recuperar cuenta Neon</h1><p>El enlace anterior ya no corresponde al proveedor de identidad. Inicia sesión con tu cuenta Neon.</p><Link className="auth-action-link" href="/login">Volver al acceso</Link></section></main>}

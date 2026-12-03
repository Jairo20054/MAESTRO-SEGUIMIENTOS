import Link from "next/link";
import styles from "./maestro-os.module.css";

export function AppShell({ children, label }: { children: React.ReactNode; label: string }) {
  return <div className={styles.root}>
    <header className={styles.header}>
      <Link className={styles.brand} href="/">maestro.</Link>
      <Link className={styles.account} href="/configuracion" title={label}>Cuenta</Link>
    </header>
    <main className={styles.main}>
      <Link className={styles.account} href="/">← Volver a mis originales</Link>
      {children}
    </main>
  </div>;
}

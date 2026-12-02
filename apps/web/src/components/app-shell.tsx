"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import styles from "./maestro-os.module.css";

const links = [
  ["/", "◉", "Hoy", "hoy"],
  ["/?vista=espacios", "▤", "Espacios", "espacios"],
  ["/?vista=crear", "+", "Crear", "crear"],
  ["/?vista=agenda", "▦", "Agenda", "agenda"],
  ["/?vista=progreso", "↗", "Progreso", "progreso"],
] as const;

function Navigation() {
  const path = usePathname();
  const params = useSearchParams();
  const view = path === "/" ? params.get("vista") || "hoy" : "espacios";
  return <nav className={styles.nav} aria-label="Navegación principal">
    {links.map(([href, icon, label, key]) => <Link href={href} key={key} aria-current={view === key ? "page" : undefined}><span aria-hidden="true">{icon}</span>{label}</Link>)}
  </nav>;
}

export function AppShell({ children, label }: { children: React.ReactNode; label: string }) {
  return <div className={styles.root}>
    <header className={styles.header}><Link className={styles.brand} href="/">maestro.</Link><Link className={styles.account} href="/configuracion" title={label}>Cuenta · {label}</Link></header>
    <main className={styles.main}>{children}</main>
    <Suspense fallback={null}><Navigation /></Suspense>
  </div>;
}

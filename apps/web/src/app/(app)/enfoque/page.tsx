import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getSessions } from "@/lib/repositories/maestro";
import { FocusTimer } from "@/components/focus-timer";
import styles from "@/components/maestro-os.module.css";
export const metadata={title:"Concentración"};
export default async function FocusPage(){
  const user=await requireUser();
  const sessions=await getSessions(await createClient(),user.id);
  return <div className={styles.page}><Link href="/">← Hoy</Link><h1>Enfoque</h1><p className={styles.muted}>Una actividad a la vez.</p><FocusTimer account={user.id}/><section className={styles.section}><h2>Historial reciente</h2>{sessions.filter(s=>s.status==="completed").map(s=><div className={styles.item} key={s.id}><div><strong>{s.title||"Sesión"}</strong><small>{new Intl.DateTimeFormat("es-CO",{dateStyle:"medium",timeZone:"America/Bogota"}).format(new Date(s.started_at))} · {Math.round((s.duration_seconds??0)/60)} min</small></div></div>)}</section></div>
}

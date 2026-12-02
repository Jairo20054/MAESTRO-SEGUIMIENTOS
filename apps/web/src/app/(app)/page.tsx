import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getDashboardData } from "@/lib/repositories/maestro";
import { createClient } from "@/lib/neon/server";
import { createGoal, createJournal, createHabit, setGoalStatus, toggleHabit } from "@/app/actions";
import styles from "@/components/maestro-os.module.css";

const spaces = [
  ["Mi segundo cerebro", "▤", "/workspace", "Espacios propios, páginas, favoritos y bandeja de entrada"],
  ["Enfoque", "◷", "/enfoque", "Temporizador y sesiones"],
  ["Personal", "◎", "/maestro-nube", "Metas, sesiones y dirección"],
  ["Desarrollo personal", "◇", "/caracter", "Hábitos y carácter"],
  ["Académico", "▤", "/carrera", "Plan de estudio"],
  ["Proyectos", "▦", "/micro-metas", "Acciones y micro metas"],
  ["Camino Bíblico", "✦", "/camino-biblico", "Lectura y reflexión"],
  ["Histórico", "↶", "/seguimientos/index.html", "Seguimientos originales"],
  ["Respaldos", "⇩", "/respaldo", "Recuperación y migración"],
  ["Configuración", "⚙", "/configuracion", "Cuenta y preferencias"],
] as const;
const systems = [
  ["maestro","Personal"],["micro_goals","Proyectos"],["character","Desarrollo personal"],
  ["bible","Camino Bíblico"],["finance","Finanzas"],["learning","Aprendizaje"],["nido","Empresarial"],
] as const;
function SystemSelect(){return <label>Área<select name="systemKey" defaultValue="maestro">{systems.map(([key,title])=><option key={key} value={key}>{title}</option>)}</select></label>}
function systemName(key:string){return systems.find(([id])=>id===key)?.[1]??key}
function Empty({children}:{children:React.ReactNode}){return <p className={styles.empty}>{children}</p>}
function Section({title,children,href}:{title:string;children:React.ReactNode;href?:string}){return <section className={styles.section}><div className={styles.heading}><h2>{title}</h2>{href&&<Link href={href}>Ver más →</Link>}</div>{children}</section>}

export default async function DashboardPage({searchParams}:{searchParams:Promise<{vista?:string|string[];q?:string|string[]}>}){
  const params=await searchParams;
  const view=typeof params.vista==="string"?params.vista:"hoy";
  const search=typeof params.q==="string"?params.q.trim().toLocaleLowerCase("es"): "";
  const user=await requireUser();
  const client=await createClient();
  const today=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Bogota",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  const dateLabel=new Intl.DateTimeFormat("es-CO",{timeZone:"America/Bogota",weekday:"long",day:"numeric",month:"long"}).format(new Date());
  const [data,goalDates,habitLogs]=await Promise.all([
    getDashboardData(client,user.id),
    client.from("goals").select("id,due_on,priority").eq("user_id",user.id).is("archived_at",null),
    client.from("habit_logs").select("habit_id,status").eq("user_id",user.id).eq("occurred_on",today),
  ]);
  if(goalDates.error||habitLogs.error)throw new Error("No se pudieron consultar tus registros.");
  const dates=new Map((goalDates.data??[]).map(g=>[g.id,g]));
  const completedHabits=new Set((habitLogs.data??[]).filter(h=>h.status==="completed").map(h=>h.habit_id));
  const goals=data.goals.map(g=>({...g,due:dates.get(g.id)?.due_on??null}));
  const active=goals.filter(g=>g.status==="active").sort((a,b)=>(a.due??"9999-12-31").localeCompare(b.due??"9999-12-31"));
  const completed=goals.filter(g=>g.status==="completed").length;
  const habitsDone=data.habits.filter(h=>completedHabits.has(h.id)).length;
  const minutes=Math.round(data.sessions.reduce((sum,s)=>sum+(s.duration_seconds??0),0)/60);
  const dated=active.filter(g=>g.due!==null);
  const visibleToday=active.filter(g=>g.due!==null&&g.due<=today);
  const goalRow=(g:typeof goals[number])=><div className={styles.item} key={g.id}><form action={setGoalStatus}><input type="hidden" name="id" value={g.id}/><input type="hidden" name="systemKey" value={g.system_key}/><input type="hidden" name="status" value="completed"/><button aria-label={"Completar "+g.title}>✓</button></form><div><strong>{g.title}</strong><small>{systemName(g.system_key)}{g.due?" · "+g.due:" · Sin fecha"}</small></div></div>;
  const habitRow=(h:typeof data.habits[number])=><div className={styles.item} key={h.id}><form action={toggleHabit}><input type="hidden" name="habitId" value={h.id}/><input type="hidden" name="occurredOn" value={today}/><input type="hidden" name="completed" value={String(completedHabits.has(h.id))}/><button aria-label={(completedHabits.has(h.id)?"Desmarcar ":"Completar ")+h.title} aria-pressed={completedHabits.has(h.id)}>{completedHabits.has(h.id)?"✓":"○"}</button></form><div><strong>{h.title}</strong><small>{systemName(h.system_key)}</small></div></div>;
  return <div className={styles.page}>
    {view==="espacios"?<>
      <p className={styles.muted}>TU ESPACIO PERSONAL</p><h1>Espacios</h1>
      <form className={styles.form} action="/"><input type="hidden" name="vista" value="espacios"/><label>Buscar en tus registros<input name="q" type="search" defaultValue={search} placeholder="Metas, hábitos o notas recientes"/></label><button className={styles.primary}>Buscar</button></form>
      {search? <Section title="Resultados">{goals.filter(g=>g.title.toLocaleLowerCase("es").includes(search)).map(g=><div className={styles.item} key={g.id}><div><strong>{g.title}</strong><small>{systemName(g.system_key)} · {g.status}</small></div></div>)}{data.habits.filter(h=>h.title.toLocaleLowerCase("es").includes(search)).map(habitRow)}{data.journals.filter(j=>(j.title??j.entry_type).toLocaleLowerCase("es").includes(search)).map(j=><div className={styles.item} key={j.id}><div><strong>{j.title??j.entry_type}</strong><small>{j.occurred_on}</small></div></div>)}<p className={styles.muted}>Búsqueda en metas, hábitos activos y los ocho registros recientes.</p></Section>:null}
      <div className={styles.list}>{spaces.map(([name,icon,href,description])=><Link className={styles.item} key={href} href={href}><span className={styles.icon} aria-hidden="true">{icon}</span><div><strong>{name}</strong><small>{description}</small></div><span aria-hidden="true">›</span></Link>)}</div>
    </>:view==="crear"?<>
      <p className={styles.muted}>CAPTURA RÁPIDA</p><h1>Crear</h1><p className={styles.muted}>Guarda directamente en tu cuenta.</p><Link className={styles.button} href="/workspace">+ Página, espacio o captura</Link>
      <details open><summary>Nueva meta o acción</summary><form className={styles.form} action={createGoal}><label>Título<input name="title" required maxLength={200}/></label><SystemSelect/><label>Fecha límite<input type="date" name="dueOn"/></label><label>Descripción<textarea name="description" maxLength={2000}/></label><input type="hidden" name="priority" value="3"/><button className={styles.primary}>Guardar meta</button></form></details>
      <details><summary>Nueva nota, idea o reflexión</summary><form className={styles.form} action={createJournal}><SystemSelect/><label>Tipo<select name="entryType"><option value="note">Nota</option><option value="idea">Idea</option><option value="reflection">Reflexión</option></select></label><label>Título<input name="title" maxLength={200}/></label><label>Contenido<textarea name="content" required maxLength={10000} rows={6}/></label><input type="hidden" name="occurredOn" value={today}/><button className={styles.primary}>Guardar registro</button></form></details>
      <details><summary>Nuevo hábito</summary><form className={styles.form} action={createHabit}><label>Nombre<input name="title" required maxLength={160}/></label><p className={styles.muted}>Se guarda en Desarrollo personal.</p><button className={styles.primary}>Crear hábito</button></form></details>
    </>:view==="agenda"?<>
      <p className={styles.muted}>{dateLabel}</p><h1>Agenda</h1><p className={styles.muted}>Fechas límite de tus metas activas.</p>
      <Section title="Vencidas y de hoy" >{visibleToday.length?visibleToday.map(goalRow):<Empty>No hay metas vencidas ni con fecha de hoy.</Empty>}</Section>
      <Section title="Próximas">{dated.filter(g=>g.due!>today).length?dated.filter(g=>g.due!>today).map(goalRow):<Empty>No hay próximas fechas registradas.</Empty>}</Section>
      <Section title="Sin fecha">{active.filter(g=>!g.due).map(goalRow)}<Link className={styles.button} href="/?vista=crear">Crear meta con fecha</Link></Section>
    </>:view==="progreso"?<>
      <p className={styles.muted}>DATOS DE TU CUENTA</p><h1>Progreso</h1><div className={styles.stats}>
      {[[completed,"Metas completadas"],[active.length,"Metas activas"],[habitsDone+" / "+data.habits.length,"Hábitos hoy"],[minutes,"Minutos últimos 7 días"]].map(([value,label])=><div className={styles.stat} key={label}><strong>{value}</strong><small>{label}</small></div>)}</div>
      <Section title="Revisión"><p>Consulta tus registros y define el siguiente paso.</p><Link className={styles.button} href="/maestro">Revisar metas</Link></Section>
    </>:<>
      <p className={styles.muted}>{dateLabel}</p><h1>Hoy</h1>
      <div className={styles.heading}><p className={styles.muted}>{habitsDone} de {data.habits.length} hábitos activos completados hoy</p><Link href="/?vista=progreso">Progreso →</Link></div>
      <progress className={styles.progress} aria-label="Hábitos completados hoy" value={habitsDone} max={data.habits.length||1}/>
      <div className={styles.heading}><Link className={styles.button} href="/workspace">Captura rápida</Link><Link className={styles.button} href="/enfoque">Iniciar enfoque</Link></div>
      <Section title="Próximas tres metas" href="/?vista=agenda">{active.length?active.slice(0,3).map(goalRow):<Empty>No tienes metas activas. Crea una cuando estés listo.</Empty>}</Section>
      <Section title="Hábitos de hoy">{data.habits.length?data.habits.map(habitRow):<Empty>No hay hábitos activos.</Empty>}</Section>
      <Section title="Bandeja de registros recientes">{data.journals.length?data.journals.map(j=><div className={styles.item} key={j.id}><span className={styles.icon} aria-hidden="true">≡</span><div><strong>{j.title||j.entry_type}</strong><small>{systemName(j.system_key)} · {j.occurred_on}</small></div></div>):<Empty>Tus notas y reflexiones aparecerán aquí.</Empty>}<Link className={styles.button} href="/?vista=crear">+ Capturar algo</Link></Section>
      <Section title="Camino Bíblico"><div className={styles.list}><Link className={styles.item} href="/camino-biblico"><span className={styles.icon}>✦</span><div><strong>Lectura y diario espiritual</strong><small>Continuar tu seguimiento</small></div><span>›</span></Link><a className={styles.item} href="https://www.biblegateway.com/reading-plans/verse-of-the-day/today?version=RVR1960" target="_blank" rel="noreferrer"><div><strong>Versículo del día</strong><small>Reina-Valera 1960 · Bible Gateway</small></div><span>↗</span></a></div></Section>
    </>}
  </div>;
}

import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createSpace,createPage,savePage,captureInbox,organizeInbox } from "@/app/workspace-actions";
import { templateLabels } from "@/lib/workspace-templates";
import styles from "@/components/maestro-os.module.css";
export const metadata={title:"Mi segundo cerebro"};
function meta(v:unknown){return v&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:{}}
export default async function Workspace({searchParams}:{searchParams:Promise<{space?:string;page?:string;q?:string}>}){
  const params=await searchParams;
  const user=await requireUser();
  const client=await createClient();
  const {data,error}=await client.from("journal_entries").select("id,title,content,metadata,entry_type,updated_at").eq("user_id",user.id).in("entry_type",["os_space","os_page","os_inbox"]).order("updated_at",{ascending:false}).limit(1000);
  if(error)throw new Error("No se pudo consultar tu espacio personal.");
  const rows=data??[];
  const spaces=rows.filter(r=>r.entry_type==="os_space");
  const pages=rows.filter(r=>r.entry_type==="os_page");
  const inbox=rows.filter(r=>r.entry_type==="os_inbox");
  const current=pages.find(r=>r.id===params.page);
  const space=spaces.find(r=>r.id===params.space);
  const parent=current?meta(current.metadata).parent:null;
  const currentSpace=current?meta(current.metadata).space:space?.id;
  const q=typeof params.q==="string"?params.q.trim().toLocaleLowerCase("es"):"";
  const filtered=pages.filter(p=>q?(p.title+" "+p.content).toLocaleLowerCase("es").includes(q):space?meta(p.metadata).space===space.id&&!meta(p.metadata).parent:!meta(p.metadata).space&&!meta(p.metadata).parent);
  const pageLink=(p:typeof pages[number])=><Link className={styles.item} href={"/workspace?page="+p.id} key={p.id}><span className={styles.icon}>{meta(p.metadata).favorite?"★":"▤"}</span><div><strong>{p.title}</strong><small>{p.content.slice(0,90)||"Página en blanco"}</small></div><span>›</span></Link>;
  const templateSelect=<label>Plantilla<select name="template">{Object.entries(templateLabels).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>;
  return <div className={styles.page}>
    <Link href="/?vista=espacios">← Espacios</Link>
    <h1>{current?current.title:space?space.title:"Mi segundo cerebro"}</h1>
    {current?<><Link className={styles.button} href={typeof parent==="string"?"/workspace?page="+parent:typeof currentSpace==="string"?"/workspace?space="+currentSpace:"/workspace"}>Volver</Link>
      <form action={savePage} className={styles.form}><input type="hidden" name="id" value={current.id}/><input type="hidden" name="revision" value={current.updated_at}/><label>Título<input name="title" defaultValue={current.title??""} required maxLength={200}/></label><label>Contenido (Markdown)<textarea name="content" defaultValue={current.content} rows={14} maxLength={10000}/></label><label style={{display:"flex",alignItems:"center"}}><input style={{width:20,minHeight:20}} type="checkbox" name="favorite" defaultChecked={meta(current.metadata).favorite===true}/> Favorita</label><button className={styles.primary}>Guardar cambios</button></form>
      <section className={styles.section}><h2>Subpáginas</h2>{pages.filter(p=>meta(p.metadata).parent===current.id).map(pageLink)}<form className={styles.form} action={createPage}><input type="hidden" name="space" value={typeof currentSpace==="string"?currentSpace:""}/><input type="hidden" name="parent" value={current.id}/><label>Nueva subpágina<input name="title" required maxLength={200}/></label>{templateSelect}<button className={styles.primary}>Crear subpágina</button></form></section>
    </>:<>
      {space&&<Link className={styles.button} href="/workspace">Todos los espacios</Link>}
      {!space&&<><form action="/workspace" className={styles.form}><label>Buscar páginas<input type="search" name="q" placeholder="Título o contenido" defaultValue={q}/></label><button className={styles.primary}>Buscar</button></form>
      <section className={styles.section}><h2>Bandeja de entrada · {inbox.length}</h2><form className={styles.form} action={captureInbox}><label>Captura rápida<textarea name="content" rows={2} maxLength={10000} required placeholder="Una idea, enlace o pensamiento"/></label><button className={styles.primary}>Capturar</button></form>{inbox.map(p=><details key={p.id}><summary>{p.title}</summary><p style={{whiteSpace:"pre-wrap"}}>{p.content}</p><form className={styles.form} action={organizeInbox}><input type="hidden" name="id" value={p.id}/><label>Mover a<select name="space"><option value="">Páginas personales</option>{spaces.map(s=><option value={s.id} key={s.id}>{s.title}</option>)}</select></label><button className={styles.primary}>Convertir en página</button></form></details>)}</section>
      <section className={styles.section}><h2>Favoritas</h2>{pages.filter(p=>meta(p.metadata).favorite===true).map(pageLink)}</section>
      <section className={styles.section}><h2>Mis espacios</h2>{spaces.map(s=><Link className={styles.item} key={s.id} href={"/workspace?space="+s.id}><span className={styles.icon}>{String(meta(s.metadata).icon??"▤")}</span><strong>{s.title}</strong><span>›</span></Link>)}<details><summary>+ Nuevo espacio</summary><form className={styles.form} action={createSpace}><label>Nombre<input name="title" required maxLength={200}/></label><label>Icono<input name="icon" maxLength={8} placeholder="▤"/></label><button className={styles.primary}>Crear espacio</button></form></details></section></>}
      <section className={styles.section}><h2>{q?"Resultados":"Páginas"}</h2>{filtered.length?filtered.map(pageLink):<p className={styles.empty}>No hay páginas en esta vista.</p>}<details open={!filtered.length}><summary>+ Nueva página</summary><form action={createPage} className={styles.form}><input type="hidden" name="space" value={space?.id??""}/><label>Título<input name="title" required maxLength={200}/></label>{templateSelect}<button className={styles.primary}>Crear página</button></form></details></section>
    </>}
  </div>
}

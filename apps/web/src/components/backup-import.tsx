"use client";
import { useState } from "react";
import { importStandaloneNotes } from "@/app/backup-actions";
import styles from "./maestro-os.module.css";
type RecordValue=Record<string,unknown>;
const supported=new Set(["note","idea","reflection","bible_daily","bible_library","os_inbox"]);
function object(v:unknown):v is RecordValue{return v!==null&&typeof v==="object"&&!Array.isArray(v)}
export function BackupImport(){
 const [counts,setCounts]=useState<[string,number][]>([]);
 const [notes,setNotes]=useState<RecordValue[]>([]);
 const [message,setMessage]=useState("");
 const [busy,setBusy]=useState(false);
 async function read(file:File|undefined){
  setCounts([]);setNotes([]);setMessage("");
  if(!file)return;
  if(file.size>20*1024*1024){setMessage("El archivo supera el límite de 20 MB.");return}
  try{
   const raw:unknown=JSON.parse(await file.text());
   if(!object(raw)||raw.format!=="maestro-account-backup"||raw.version!==1||!object(raw.tables))throw new Error();
   const tables=raw.tables;
   setCounts(Object.entries(tables).filter(([,v])=>Array.isArray(v)).map(([k,v])=>[k,(v as unknown[]).length]));
   const journal=Array.isArray(tables.journal_entries)?tables.journal_entries:[];
   setNotes(journal.filter((v):v is RecordValue=>object(v)&&typeof v.entry_type==="string"&&supported.has(v.entry_type)));
   setMessage("Vista previa local. Todavía no se ha modificado tu cuenta.");
  }catch{setMessage("Formato no reconocido. Conserva el archivo original. Los respaldos históricos requieren una revisión individual.")}
 }
 async function apply(){
  if(busy||notes.length===0||notes.length>200)return;
  if(!window.confirm("¿Importar únicamente notas independientes a tu cuenta, omitiendo duplicados? No se restaurarán las otras tablas."))return;
  setBusy(true);
  try{const r=await importStandaloneNotes(notes);setMessage(r.message+(r.ok?" Registros nuevos: "+r.inserted+".":""))}
  catch{setMessage("No se pudo confirmar la importación. Conserva el respaldo y vuelve a consultar tu cuenta.")}finally{setBusy(false)}
 }
 return <section className={styles.section}><h2>Importar respaldo</h2><div className={styles.form}><p className={styles.muted}>Revisa un JSON de MAESTRO OS antes de importarlo. Esta versión restaura únicamente notas independientes; no restaura metas, hábitos, relaciones ni configuraciones.</p><label>Seleccionar respaldo JSON<input type="file" accept=".json,application/json" disabled={busy} onChange={e=>void read(e.target.files?.[0])}/></label>{counts.map(([table,count])=><div key={table} className={styles.item}><div>{table}</div><strong>{count}</strong></div>)}{counts.length>0&&<><p>{notes.length} notas compatibles. Máximo 200 por importación.</p><button className={styles.primary} disabled={busy||!notes.length||notes.length>200} onClick={()=>void apply()}>{busy?"Importando…":"Importar notas compatibles"}</button></>}<p role="status" className={styles.muted}>{message}</p></div></section>
}

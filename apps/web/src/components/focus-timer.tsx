"use client";
import { useEffect,useState } from "react";
import { recordFocus } from "@/app/focus-actions";
import styles from "./maestro-os.module.css";
type Timer={id:string;limit:number;elapsed:number;started:number|null};
const empty:Timer={id:"",limit:1500,elapsed:0,started:null};
function elapsed(t:Timer,now:number){return Math.min(t.limit||86400,t.elapsed+(t.started===null?0:Math.max(0,Math.floor((now-t.started)/1000))))}
export function FocusTimer({account}:{account:string}){
  const key="maestro-focus-v2:"+account;
  const [t,setT]=useState<Timer>(empty);
  const [ready,setReady]=useState(false);
  const [now,setNow]=useState(0);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [title,setTitle]=useState("Concentración");
  const [system,setSystem]=useState("maestro");
  useEffect(()=>{
    const initial=window.setTimeout(()=>{
      try{const saved=localStorage.getItem(key);if(saved){const p=JSON.parse(saved) as Timer;if(typeof p.id==="string"&&[0,900,1500,3000].includes(p.limit)&&Number.isFinite(p.elapsed)&&p.elapsed>=0&&(p.started===null||Number.isFinite(p.started)))setT(p)}}catch{}
      setNow(Date.now());setReady(true);
    },0);
    const interval=window.setInterval(()=>setNow(Date.now()),500);
    return()=>{window.clearTimeout(initial);window.clearInterval(interval)};
  },[key]);
  function update(next:Timer){setT(next);try{localStorage.setItem(key,JSON.stringify(next))}catch{setMessage("Este navegador no permite conservar el temporizador al cerrar.")}}
  const seconds=elapsed(t,now);
  const remaining=t.limit?Math.max(0,t.limit-seconds):seconds;
  const clock=[Math.floor(remaining/3600),Math.floor(remaining/60)%60,remaining%60].map(n=>String(n).padStart(2,"0")).join(":");
  async function save(){
    if(!t.id||seconds<1||busy)return;
    const paused={...t,elapsed:seconds,started:null};update(paused);setBusy(true);setMessage("");
    try{const result=await recordFocus({operationId:t.id,seconds,title,systemKey:system});if(!result.ok)throw new Error();update({...empty,limit:t.limit});setMessage("Sesión guardada en tu historial.")}
    catch{setMessage("No se pudo guardar. Conservamos el tiempo para reintentar.")}finally{setBusy(false)}
  }
  return <section className={styles.section}><div className={styles.form}>
    <label>Modo<select disabled={Boolean(t.id)||busy||!ready} value={t.limit} onChange={e=>update({...empty,limit:Number(e.target.value)})}><option value={1500}>Pomodoro · 25 min</option><option value={900}>15 minutos</option><option value={3000}>50 minutos</option><option value={0}>Concentración libre</option></select></label>
    <div style={{fontSize:"clamp(42px,12vw,76px)",fontVariantNumeric:"tabular-nums",textAlign:"center",letterSpacing:"-.05em"}} aria-label="Tiempo">{clock}</div>
    {t.started===null?<button disabled={!ready||busy||seconds>=(t.limit||86400)} className={styles.primary} onClick={()=>update({...t,id:t.id||crypto.randomUUID(),started:Date.now()})}>{t.id?"Continuar":"Iniciar"}</button>:<button className={styles.primary} disabled={busy} onClick={()=>update({...t,elapsed:elapsed(t,Date.now()),started:null})}>Pausar</button>}
    <label>Actividad<input value={title} maxLength={160} onChange={e=>setTitle(e.target.value)}/></label><label>Área<select value={system} onChange={e=>setSystem(e.target.value)}><option value="maestro">Personal</option><option value="learning">Estudio</option><option value="micro_goals">Proyecto</option><option value="character">Desarrollo personal</option><option value="bible">Camino Bíblico</option><option value="finance">Finanzas</option><option value="nido">Empresarial</option></select></label>
    <button className={styles.primary} disabled={busy||!t.id||!seconds||!title.trim()} onClick={()=>void save()}>{busy?"Guardando…":"Finalizar y guardar"}</button>
    <button disabled={busy||!t.id} onClick={()=>{if(window.confirm("¿Descartar esta sesión sin guardarla?"))update({...empty,limit:t.limit})}}>Descartar sesión</button>
    <p className={styles.muted} role="status">{message||"El reloj conserva el tiempo en este dispositivo. Guarda la sesión para sincronizarla con tu cuenta."}</p>
  </div></section>
}

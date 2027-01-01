"use strict";
const $=q=>document.querySelector(q), dialog=$("dialog"), main=$("main"), key="maestro.personal.v1"
const iso=d=>d.toISOString().slice(0,10), today=()=>iso(new Date(Date.now()-18000000)), date=d=>new Date(d+"T12:00:00Z"), shift=(d,n)=>iso(new Date(+date(d)+86400000*n))
const week=d=>Array.from({length:7},(_,i)=>shift(d,i-(date(d).getUTCDay()+6)%7))
const fmt=(d,options={day:"numeric",month:"long",year:"numeric"})=>date(d).toLocaleDateString("es-CO",{...options,timeZone:"UTC"})
const valid=d=>typeof d==="string"&&/^\d{4}-\d\d-\d\d$/.test(d)&&isFinite(+date(d))&&iso(date(d))===d
const id=()=>crypto.randomUUID(), esc=s=>String(s??"").replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]))
const icon=(s,n=21)=>`<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${icons[s]||icons.Target}</svg>`
const areas=["Personal","Espiritual","Física","Familiar","Académica","Financiera","Empresarial","Profesional"],freq=["Cada día","Una vez","Lunes a viernes","Cada semana"]
const directions=["Visión a tres años","Antivisión (lo que quiero dejar atrás)","Identidad que quiero practicar","Propósito","Patrón que me frena","Lo que no voy a sacrificar"]
const pages={hoy:["Hoy","CalendarDays"],metas:["Metas","Target"],revision:["Revisión","BookOpen"],ajustes:["Ajustes","Settings2"],biblioteca:["Biblioteca","LayoutGrid"]}
const modes=["Días","Pasos","Cantidad"],symbols=["BookOpenText","House","Bike","ListChecks","Dumbbell","Target","Flower2","BriefcaseBusiness","GraduationCap","Wallet","Heart"]
const fresh=()=>({format:"maestro-personal-1",goals:[],days:{},weeks:{},direction:[],prefs:{mode:"auto",color:"forest",big:false,compact:false,alerts:false,limit:3}})
let state=fresh(),day=today(),last=today(),route,raw,blocked=false,timeout,archived=false
function check(g){
  if(!g||typeof g.time!=="string"||!areas.includes(g.area)||!freq.includes(g.freq)||!valid(g.start)||!valid(g.end)||g.end<g.start||!modes.includes(g.mode)||!symbols.includes(g.symbol)||!Number.isFinite(g.target)||g.target<=0||!/^([01]\d|2[0-3]):[0-5]\d$/.test(g.time)||![g.title,g.action].every(s=>typeof s==="string"&&s.trim())||!Array.isArray(g.steps)||!g.steps.every(s=>typeof s==="string")||!Array.isArray(g.done)||!g.done.every(s=>g.steps.includes(s))||(g.mode==="Pasos"&&!g.steps.length)||!/^[a-f0-9-]{36}$/.test(g.id)||!Number.isFinite(g.value)||g.value<0)throw Error("Revisa los datos, las fechas y los pasos de cada meta.")
  return g
}
function verify(o){
  const map=x=>x&&typeof x==="object"&&!Array.isArray(x)
  if(o?.format!=="maestro-personal-1"||!Array.isArray(o.goals)||!o.goals.every(check)||new Set(o.goals.map(g=>g.id)).size!==o.goals.length||!map(o.days)||!Object.entries(o.days).every(([d,r])=>valid(d)&&map(r)&&Array.isArray(r.checks)&&r.checks.every(v=>typeof v==="string")&&Array.isArray(r.extra)&&r.extra.every(a=>typeof a?.title==="string"&&(!a.time||typeof a.time==="string"&&/^([01]\d|2[0-3]):[0-5]\d$/.test(a.time))&&/^[a-f0-9-]{36}$/.test(a.id)))||!map(o.weeks)||!Object.keys(o.weeks).every(valid)||!Array.isArray(o.direction)||!map(o.prefs)||!["big","compact","alerts"].every(k=>typeof o.prefs[k]==="boolean")||![1,2,3].includes(o.prefs.limit)||!["forest","blue","iris"].includes(o.prefs.color)||!["auto","dark","light"].includes(o.prefs.mode))throw Error("Esta copia no tiene el formato de Maestro personal.")
  return o
}
try{raw=localStorage.getItem(key);if(raw!==null)state=verify(JSON.parse(raw))}catch{blocked=true}
function toast(msg){
  const el=dialog.open?$("#error"):$("#notice")
  el.textContent=msg;clearTimeout(timeout)
  if(dialog.open)el.scrollIntoView({block:"nearest"})
  timeout=setTimeout(()=>{el.textContent=""},4300)
}
function save(change,msg){
  if(blocked)return toast("Almacenamiento bloqueado. Revisa los permisos del navegador.")
  const freshState=structuredClone(state)
  try{
    if(localStorage.getItem(key)!==raw)throw Error("Hubo cambios en otra ventana. Recarga antes de guardar.")
    change(freshState)
    const data=JSON.stringify(verify(freshState))
    localStorage.setItem(key,data);state=freshState;raw=data
    dialog.close();render();if(msg)toast(msg)
    return true
  }catch(e){toast(e.name==="QuotaExceededError"?"Sin espacio. Exporta una copia y revisa el almacenamiento.":e.message);return false}
}
function record(d=day,s=state){return s.days[d]||{extra:[],checks:[]}}
function changeDay(fn,msg){save(s=>{const r=record(day,s);fn(r);s.days[day]=r},msg)}
const count=g=>Object.entries(state.days).filter(([d,r])=>r.checks.includes(g.id)&&d>=g.start&&d<=g.end).length
function progress(g){
  let n=g.mode==="Pasos"?g.done.length:g.mode==="Días"?count(g):g.value
  const t=g.mode==="Pasos"?g.steps.length:g.target
  return [Math.min(100,Math.floor(n*100/t)),`${n} de ${t} ${g.mode==="Cantidad"?"unidades":g.mode.toLowerCase()}`]
}
function due(g,d){
  if(g.archived&&d>=g.archived||d<g.start||d>g.end||g.finished&&d>g.finished)return false
  return g.freq==="Cada día"||g.freq==="Una vez"&&d===g.start||(g.freq==="Cada semana"&&date(d).getUTCDay()===date(g.start).getUTCDay())||(g.freq==="Lunes a viernes"&&![0,6].includes(date(d).getUTCDay()))
}
function tasks(d){
  const r=record(d)
  let list=state.goals.filter(g=>due(g,d)||r.checks.includes(g.id)).map(g=>({...g,label:g.action}))
  list.push(...r.extra.map(x=>({...x,label:x.title,title:"Acción del día",symbol:"Target"})))
  return list.sort((a,b)=>(a.time||"24").localeCompare(b.time||"24")).sort((a,b)=>Number(b.id===r.focus)-Number(a.id===r.focus))
}
function stats(d){
  const list=tasks(d),n=list.filter(g=>record(d).checks.includes(g.id)).length
  return {list,n,total:list.length,pct:list.length?Math.round(100*n/list.length):0}
}
const btn=(a,t,c="",l="")=>`<button type="button" data-do="${a}" class="${c}" ${l?`aria-label="${esc(l)}" title="${esc(l)}"`:""}>${t}</button>`
const ic=(a,k,l)=>btn(a,icon(k),"icon",l)
const tile=g=>`<span class="tile c${Math.max(0,symbols.indexOf(g.symbol))%5}">${icon(g.symbol)}</span>`
const heading=(text,action="",sub="")=>`<div class="headline flex"><div><h1>${text}</h1>${sub?`<div class="date">${sub}</div>`:""}</div>${action}</div>`
const bar=n=>`<div class="bar"><i style="width:${n}%"></i></div>`
const addGoal=()=>btn("new",icon("Plus",18)+"Nueva meta","primary")
const imp=()=>btn("import",icon("Upload",17)+"Importar ficha","secondary")
function weekStrip(){
  return `<div class="range">${ic("prev","ChevronLeft","Semana anterior")}${week(day).map((d,i)=>`<button type="button" data-do="day:${d}" aria-label="${fmt(d)}" aria-pressed="${d===day}" class="datebtn ${day===d?"on":""} ${d===today()?"today":""}"><small>${["Lun","Mar","Mié","Jue","Vie","Sáb","Dom"][i]}</small>${+d.slice(-2)}</button>`).join("")}${ic("next","ChevronRight","Semana siguiente")}</div>`
}
const empty=()=>`<div class="empty"><h2>Empieza por una meta</h2><p>Importa tus fichas o escribe la primera acción que quieres cumplir.</p><div class="actions">${imp()}${addGoal()}</div></div>`
function chart(){
  const dates=week(day),data=dates.map(stats),n=data.reduce((sum,x)=>sum+x.n,0)
  return `<div class="card"><div class="flex"><h2>Esta semana</h2>${btn("review",icon("ArrowUpRight",20),"icon","Ver revisión semanal")}</div><small>${n} ${n===1?"acción completada":"acciones completadas"}</small><div class="chart">${dates.map((d,i)=>`<button data-do="day:${d}" class="${day===d?"active":""}" aria-label="${fmt(d)}, ${data[i].n} de ${data[i].total}"><span class="column"><i style="height:${data[i].pct}%"></i></span>${"LMXJVSD"[i]}</button>`).join("")}</div></div>`
}
function agenda(){
  try{
    const a=JSON.parse(localStorage.getItem("maestro_agenda_v1")||"[]").filter(x=>x&&!x.deleted&&(x.date===day||x.repeat&&x.date<day))
    return a.length?`<article class="card"><h2>Agenda anterior</h2>${a.map(x=>`<p>${esc(x.time)} · ${esc(x.title)}</p>`).join("")}<a href="./anterior.html#agenda" class="link">Abrir agenda ${icon("ArrowUpRight")}</a></article>`:""
  }catch{return ""}
}
function home(){
  const {n,list,total}=stats(day),r=record(),focus=list[0],max=state.prefs.limit
  const row=g=>`<button type="button" class="row ${r.checks.includes(g.id)?"done":""}" aria-pressed="${r.checks.includes(g.id)}" data-do="tick:${g.id}" ${day>today()?"disabled":""}>${tile(g)}<span class="fill"><span class="task">${esc(g.label)}</span><small>${g.time?esc(g.time)+" · ":""}${esc(g.title)}</small></span><span class="check">${icon("Check",17)}</span></button>`
  return heading(day===today()?"Hoy":btn("today","Volver a hoy","link"),weekStrip(),fmt(day,{weekday:"long",day:"numeric",month:"long"}))+
  `<article class="hero"><canvas aria-hidden="true"></canvas><section><div class="eyebrow">${icon("Sunrise",18)} ${focus?"Prioridad del día":"Tu primer paso"}</div><h2>${esc(focus?.label||"¿Qué quieres lograr hoy?")}</h2>${focus?btn("focus",icon("RefreshCw",15)+"Cambiar prioridad"):btn("extra",icon("Plus",17)+"Añadir acción")}</section></article>
  <div class="cols"><div class="stack"><section class="card"><div class="flex"><h2>Mis acciones</h2><div class="end"><small>${n} de ${total}</small>${ic("extra","Plus","Añadir acción")}</div></div>${total?list.slice(0,max).map(row).join("")+(total>max?`<details><summary class="link" style="cursor:pointer;padding:14px 0 4px">Otras acciones (${total-max})</summary>${list.slice(max).map(row).join("")}</details>`:""):state.goals.length?`<p class="muted">No hay acciones programadas.</p>`:empty()}${r.extra.length?btn("manage","Editar acciones sueltas","link"):""}${day>today()?`<small>Podrás marcarlas cuando llegue la fecha.</small>`:""}</section>${agenda()}</div>
  <aside class="stack">${chart()}<div class="card"><div class="flex"><h2>${r.closed?"Día revisado":"Cierre del día"}</h2>${icon(r.closed?"CircleCheck":"Moon")}</div><p class="muted">${esc(r.learn||"¿Qué aprendiste hoy?")}</p>${btn("close",r.closed?"Ver o editar cierre":"Cerrar el día","secondary wide")}</div></aside></div>`
}
function goals(){
  const rows=state.goals.filter(g=>!!g.archived===archived)
  return heading("Mis metas",addGoal())+`<div class="stack"><div class="card flex" style="padding-block:12px">${btn("direction",icon("Compass")+"Mi dirección","link")}${imp()}</div><div class="cards">${rows.map(g=>{
    const [p,s]=progress(g)
    return `<button class="card fill" data-do="goal:${g.id}"><span class="flex">${tile(g)}<span class="fill"><b>${esc(g.title)}</b><small>${esc(g.area)} · ${fmt(g.end)}</small></span>${icon("ChevronRight",18)}</span>${bar(p)}<span class="flex"><small>${s}</small><b>${p}%</b></span></button>`
  }).join("")}</div>${rows.length?"":archived?"Sin metas archivadas":state.goals.length?'<p>No hay metas activas.</p>':`<div class="card empty"><h2>Tus metas aparecerán aquí</h2><p>Elige «Importar ficha» para revisar tu plan antes de guardarlo.</p></div>`}${state.goals.some(g=>g.archived)?btn("archived",archived?"Ver metas activas":"Ver archivadas","link"):""}</div>`
}
const field=(title,k,v="",type="text",attrs="")=>`<label>${esc(title)}${type==="area"?`<textarea name="${k}" maxlength="1600" ${attrs}>${esc(v)}</textarea>`:`<input type="${type}" name="${k}" value="${esc(v)}" ${attrs}>`}</label>`
const select=(title,k,v,options)=>`<label>${title}<select name="${k}">${options.map(x=>`<option ${v===x?"selected":""}>${esc(x)}</option>`).join("")}</select></label>`
const noteFields=(r,weekly)=>field(weekly?"¿Qué resultado obtuve?":"¿Qué logré?","win",r.win,"area")+field(weekly?"¿Qué esfuerzo me sirvió?":"¿Qué aprendí?","learn",r.learn,"area")+field(weekly?"¿Qué cambiaré la próxima semana?":"¿Qué ajustaré mañana?","next",r.next,"area")
function review(){
  const days=week(day),rows=days.filter(d=>record(d).checks.length||record(d).closed)
  return heading("Revisión",weekStrip(),fmt(day))+`<div class="cols"><section class="card"><div class="flex"><h2>Diario</h2>${btn("close","Revisar día","link")}</div>${rows.length?rows.map(d=>{let r=record(d);return `<button class="row" data-do="log:${d}"><span class="fill"><b>${fmt(d,{weekday:"long",day:"numeric",month:"short"})}</b><small>${stats(d).n} acciones · ${r.closed?"Cierre guardado":"Sin cierre"}</small>${r.win?`<p>${esc(r.win)}</p>`:""}</span>${icon("ChevronRight")}</button>`}).join(""):`<p class="muted">Aún no hay registros esta semana.</p>`}${btn("history","Todo el historial","link")}</section><aside class="stack">${chart()}<section class="card"><h2>Balance semanal</h2><p class="muted">${esc(state.weeks[days[0]]?.next||"¿Qué ajustarás la próxima semana?")}</p>${btn("weekly","Revisar semana","secondary wide")}</section></aside></div>`
}
const menu=(a,s,t,sub="")=>btn(a,icon(s)+`<span class="fill">${t}<small>${sub}</small></span>`+icon("ChevronRight",17),"row")
function settings(){
  const p=state.prefs
  const seg=(k,opts)=>`<div class="seg">${opts.map(([v,label])=>btn(`pref:${k}:${v}`,label,v===p[k]?"on":"")).join("")}</div>`
  const toggle=(k,t,s="")=>`<button class="row" role="switch" aria-checked="${!!p[k]}" data-do="toggle:${k}"><span class="fill">${t}<small>${s}</small></span><span class="toggle"></span></button>`
  return `<div class="setting">${heading("Ajustes")}<div class="stack"><section class="card"><h2>Apariencia</h2>${seg("mode",[["auto","Sistema"],["light","Claro"],["dark","Oscuro"]])}<small>Color de acento</small>${seg("color",[["forest","Bosque"],["blue","Azul"],["iris","Violeta"]])}${toggle("big","Texto grande")}${toggle("compact","Listas compactas")}</section><section class="card"><h2>Acciones visibles en Hoy</h2>${seg("limit",[[1,"Una"],[2,"Dos"],[3,"Tres"]])}${toggle("alerts","Recordatorio del día","Un aviso por hora programada con Maestro abierto · Bogotá")}${p.alerts?btn("test","Probar aviso","link"):""}${menu("calendar","CalendarPlus","Exportar al calendario","Archivo .ics con las acciones programadas")}</section><section class="card"><h2>Datos en este navegador</h2><p class="muted">Tus metas y revisiones están en este dispositivo. Guarda una copia antes de cambiar de navegador o borrar sus datos.</p>${menu("export","Download","Exportar mi seguimiento")}${menu("import","Upload","Importar fichas o restaurar copia")}${menu("previous","ArchiveRestore","Recuperar copia previa a la importación")}</section></div></div>`
}
function library(){
  return `<div class="setting">${heading("Biblioteca")}<div class="stack"><section class="card"><h2>Mis sistemas</h2>${[["anterior.html#sistemas","Todos los sistemas","LayoutGrid"],["maestro-original.html","Centro Maestro","Compass"],["biblia-original.html","Camino Bíblico","BookOpenText"],["caracter-original.html","Carácter y Cultura","Leaf"],["raiz-original.html","Raíz","Flower2"],["/carrera","Ingeniería","GraduationCap"],["neuro-original.html","Neurociencia","Sparkles"],["neuro2-original.html","Manual de neurociencia II","BookOpen"]].map(([url,t,i])=>`<a class="row" href="${url}">${icon(i)}<span class="fill">${t}</span>${icon("ArrowUpRight",18)}</a>`).join("")}</section><section class="card"><h2>Seguimiento anterior</h2>${[["hoy","Inicio anterior"],["agenda","Agenda y enfoque"],["progreso","Historial y progreso"],["datos","Respaldos anteriores"]].map(([a,b])=>`<a class="row" href="./anterior.html#${a}"><span class="fill">${b}</span>${icon("ArrowUpRight",18)}</a>`).join("")}<a class="row" href="/?clasico=1">Panel con cuenta ${icon("ArrowUpRight",18)}</a></section></div></div>`
}
const media=matchMedia("(prefers-color-scheme: dark)")
function render(){
  const hash=location.hash.slice(1)
  if(/^(sistemas|datos|progreso|agenda|mod-[a-z0-9]+)$/.test(hash))return location.replace("./anterior.html#"+hash)
  route=Object.hasOwn(pages,hash)?hash:"hoy"
  const p=state.prefs,b=document.body
  b.dataset.mode=p.mode==="auto"?(media.matches?"dark":"light"):p.mode
  b.dataset.color=p.color
  b.classList.toggle("big",!!p.big);b.classList.toggle("compact",!!p.compact)
  document.querySelector('meta[name="theme-color"]').content=getComputedStyle(b).getPropertyValue("--sheet")
  document.title="Maestro · "+pages[route][0]
  const nav=k=>`<a href="#${k}" ${route===k?'aria-current="page"':""} class="${["biblioteca","ajustes"].includes(k)?"icon":""}" aria-label="${pages[k][0]}" title="${pages[k][0]}">${icon(pages[k][1])}${["biblioteca","ajustes"].includes(k)?"":pages[k][0]}</a>`
  $("nav").innerHTML=["hoy","metas","revision"].map(nav).join("")
  $("#tools").innerHTML=["biblioteca","ajustes"].map(nav).join("")
  main.innerHTML=(blocked?'<p class="notice">El navegador no permite leer el registro o el formato es incompatible. Se ha protegido la copia original. Revisa el almacenamiento.</p>':"")+({hoy:home,metas:goals,revision:review,ajustes:settings,biblioteca:library})[route]()
  if($("canvas"))mountains($("canvas"))
}
function modal(name,html,submit="",label="Guardar"){
  dialog.innerHTML=`<div class="flex"><h2 id="heading">${esc(name)}</h2>${ic("dismiss","X","Cerrar")}</div><form id="editor">${html}<p role="alert" class="err" id="error"></p>${submit?`<button class="primary wide solo" type="submit">${label}</button>`:""}</form>`
  $("#editor").onsubmit=e=>{e.preventDefault();if(submit)submit(Object.fromEntries(new FormData(e.currentTarget)))}
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
}
function editGoal(g){
  g=g||{start:day,end:day.slice(0,4)+"-12-31",time:"12:00",target:100,mode:"Días",area:"Personal",symbol:"Target",steps:[],done:[],value:0,freq:freq[0]}
  modal(g.id?"Editar meta":"Nueva meta",field("Meta","title",g.title,"text","required maxlength=160")+field("Acción concreta","action",g.action,"text","required maxlength=160")+select("Área","area",g.area,areas)+`<div class="pair">${field("Inicio","start",g.start,"date","required")}${field("Fecha límite","end",g.end,"date","required")}</div><div class="pair">${field("Hora · Bogotá","time",g.time,"time","required")}${select("Frecuencia","freq",g.freq,freq)}</div>`+select("Medir por","mode",g.mode,modes)+`<div id="amount">${field("Valor objetivo","target",g.target,"number","min=1 step=any required")}</div><div id="steps">${field("Pasos, uno por línea","steps",g.steps.join("\n"),"area")}</div>`+field("Primer paso","first",g.first,"area")+field("Obstáculo probable","obstacle",g.obstacle)+field("Si aparece, entonces haré","plan",g.plan,"area"),data=>{
    try{
      const steps=[...new Set(data.steps.split("\n").map(s=>s.trim()).filter(Boolean))]
      const next=check({...g,...data,id:g.id||id(),title:data.title.trim(),target:+data.target,steps,done:g.done.filter(s=>steps.includes(s))})
      next.finished=next.mode==="Pasos"&&next.done.length===steps.length?g.finished||today():next.mode==="Cantidad"&&next.value>=next.target?g.finished||today():null
      save(s=>{if(!g.id)s.goals.push(next);else s.goals[s.goals.findIndex(a=>a.id===g.id)]=next},"Meta guardada")
    }catch(e){toast(e.message)}
  })
  const control=$("[name=mode]")
  control.onchange=()=>{$("#amount").hidden=control.value==="Pasos";$("#steps").hidden=control.value!=="Pasos"};control.onchange()
}
function detail(g){
  let [p,s]=progress(g)
  modal(g.title,`<small>${esc(g.area)} · Hasta el ${fmt(g.end)}</small>${bar(p)}<div class="flex"><small>${s}</small><b>${p}%</b></div><div class="line"></div><h3>${esc(g.action)}</h3><small>${esc(g.freq)} · ${esc(g.time)}</small><p>${esc(g.first)}</p>`+(g.mode==="Pasos"?g.steps.map((t,i)=>btn(`step:${g.id}:${i}`,`<span class="check">${icon("Check",16)}</span><span class="fill">${esc(t)}</span>`,g.done.includes(t)?"row done":"row")).join(""):g.mode==="Cantidad"?btn("value:"+g.id,"Actualizar cantidad","link"):"")+`<div class="line"></div><b>Plan ante obstáculos</b><p>${esc(g.obstacle)}</p><p class="muted">${esc(g.plan)}</p><div class="actions">${btn("edit:"+g.id,"Editar meta","secondary")}${btn("archive:"+g.id,g.archived?"Reactivar":"Archivar","secondary")}</div>`)
}
function parseText(text){
  const chunks=text.replace(/\r/g,"").split(/^\s*MI META\s*$/im)
  if(chunks.length<2)throw Error("Elige una ficha MAESTRO en texto UTF-8 o una copia JSON.")
  const fields=block=>Object.fromEntries(block.split("\n").filter(l=>l.includes("=")).map(l=>[l.split("=")[0].trim(),l.slice(l.indexOf("=")+1).trim()]))
  const top=fields(chunks.shift())
  return {direction:directions.map(k=>top[k]||""),goals:chunks.map(chunk=>{
    const f=fields(chunk),steps=(f.Pasos||"").split("|").map(s=>s.trim()).filter(Boolean)
    return check({id:id(),area:f["Área"],title:f["Meta anual"],start:f["Fecha de inicio (AAAA-MM-DD)"],end:f["Fecha límite (AAAA-MM-DD)"],target:Number(f["Valor objetivo"]),obstacle:f["Obstáculo probable"],plan:f["Si aparece, entonces haré"],action:f["Acción concreta"],first:f["Primer paso"]||"",time:f["Hora (HH:MM)"],freq:f.Frecuencia,mode:f.Indicador||"Cantidad",steps,done:[],value:0,symbol:f.Icono||"Target"})
  })}
}
function previewFile(text){
  try{
    const full=text.trim().startsWith("{"),v=full?verify(JSON.parse(text)):parseText(text)
    const seen=new Set(state.goals.map(g=>g.title.toLowerCase().trim()))
    const list=full?v.goals:v.goals.filter(g=>{const k=g.title.toLowerCase().trim();if(seen.has(k))return false;seen.add(k);return true})
    modal(full?"Restaurar seguimiento":"Revisar fichas",`<p>${full?"Esta copia sustituirá el seguimiento actual. Se guardará una copia previa en Ajustes.":list.length+" metas nuevas · "+(v.goals.length-list.length)+" repetidas omitidas."}</p>`+list.map(g=>`<details class="solo"><summary>${esc(g.title)}</summary><p>${esc(g.action)} · ${esc(g.time)} · ${esc(g.freq)}</p><small>${fmt(g.start)} – ${fmt(g.end)} · ${esc(g.mode==="Pasos"?g.steps.length:g.target)} ${esc(g.mode)}</small><p>${esc(g.first)}</p><p>${esc(g.obstacle)} ${esc(g.plan)}</p><p>${g.steps.map(esc).join(" · ")}</p></details>`).join("")+(!full&&v.direction.some(Boolean)?`<label class="inline"><input name="include" type="checkbox" style="width:auto" ${state.direction.some(Boolean)?"":"checked"}>Incorporar mi dirección personal</label><details><summary>Revisar dirección</summary>${v.direction.map(a=>`<p>${esc(a)}</p>`).join("")}</details>`:""),data=>{
      if(!full&&!list.length&&!data.include){dialog.close();return toast("Las metas ya estaban guardadas.")}
      if(save(s=>{
        localStorage.setItem(key+".previous",JSON.stringify(state))
        if(full)Object.assign(s,{format:v.format,goals:v.goals,days:v.days,weeks:v.weeks,direction:v.direction,prefs:{...v.prefs,alerts:false}})
        else{if(data.include)s.direction=v.direction;s.goals.push(...list)}
      },full?"Copia restaurada":"Fichas guardadas")){archived=false;location.hash="hoy";render()}
    },full?"Restaurar copia":"Guardar fichas")
  }catch(e){modal("No se pudo importar",`<p>${esc(e.message)}</p><p>Tus registros están intactos.</p>`)}
}
function download(name,str,type){
  const url=URL.createObjectURL(new Blob([str],{type})),a=document.createElement("a")
  a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),8000)
}
function calendar(){
  let out=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Maestro//ES","CALSCALE:GREGORIAN"]
  const utc=t=>new Date(t).toISOString().replace(/[-:]/g,"").split(".")[0]+"Z"
  for(const g of state.goals){
    if(g.archived||g.finished||g.end<today())continue
    let d=g.start<today()?today():g.start
    if(g.freq==="Una vez"&&d!==g.start)continue
    while(d<=g.end&&!due(g,d))d=shift(d,1)
    if(d>g.end)continue
    const dt=+new Date(d+"T"+g.time+":00-05:00")
    out.push("BEGIN:VEVENT","UID:"+g.id+"@maestro","DTSTAMP:"+utc(Date.now()),"DTSTART:"+utc(dt),"DTEND:"+utc(dt+900000),"SUMMARY:"+g.action.replace(/[\\,;]/g,"\\$&").replace(/[\r\n]/g," "))
    if(g.freq!=="Una vez")out.push("RRULE:FREQ="+(g.freq==="Cada día"?"DAILY":g.freq==="Cada semana"?"WEEKLY":"WEEKLY;BYDAY=MO,TU,WE,TH,FR")+";UNTIL="+utc(g.end+"T23:59:59-05:00"))
    out.push("END:VEVENT")
  }
  if(out.length===4)return toast("No hay metas activas para exportar.")
  download("Maestro.ics",out.concat("END:VCALENDAR","").join("\r\n"),"text/calendar;charset=utf-8")
}
async function alertNow(){
  if(!("Notification" in window)||Notification.permission!=="granted")return toast("Activa los permisos de notificación en tu navegador.")
  try{
    const reg=await navigator.serviceWorker?.getRegistration(location.href)
    const options={body:"Revisa tus acciones del día.",tag:"maestro-hoy",data:{source:"hoy"}}
    if(reg?.active)await reg.showNotification("Maestro",options)
    else new Notification("Maestro",options)
  }catch{toast("No se pudo mostrar el aviso en este dispositivo.")}
}
function closeDay(){
  if(day>today())return toast("Elige hoy o una fecha pasada.")
  modal(fmt(day),`<small>${tasks(day).filter(g=>record().checks.includes(g.id)).map(g=>esc(g.label)).join(" · ")}</small>`+noteFields(record(),false),v=>changeDay(r=>Object.assign(r,v,{closed:true}),"Cierre guardado"))
}
document.addEventListener("click",async e=>{
  const el=e.target.closest("[data-do]")
  if(!el)return
  const [cmd,k,v]=el.dataset.do.split(":"),g=state.goals.find(x=>x.id===k)
  const changeGoal=(fn,msg)=>save(s=>fn(s.goals.find(x=>x.id===k)),msg)
  switch(cmd){
    case "dismiss":dialog.close();break
    case "prev":case "next":case "today":case "day":
      day=cmd==="day"?k:cmd==="today"?today():shift(day,cmd==="next"?7:-7)
      render();break
    case "tick":{
      if(day>today())return
      const expanded=$("main details")?.open
      changeDay(r=>{r.checks=r.checks.includes(k)?r.checks.filter(a=>a!==k):r.checks.concat(k)})
      if(expanded&&$("main details"))$("main details").open=true
      main.querySelector(`[data-do="tick:${k}"]`)?.focus({preventScroll:true})
      break
    }
    case "focus":modal("Prioridad del día",tasks(day).map(g=>btn("focusOn:"+g.id,tile(g)+`<span class="fill">${esc(g.label)}</span>`,"row")).join("")+btn("extra","Añadir acción","link"));break
    case "focusOn":changeDay(r=>r.focus=k);break
    case "manage":modal("Acciones sueltas",record().extra.map(x=>menu("extra:"+x.id,"Pencil",esc(x.title))).join(""));break
    case "extra":{
      const item=record().extra.find(x=>x.id===k)
      modal(item?"Editar acción":"Añadir acción",field("Acción para el "+fmt(day),"title",item?.title,"text","required maxlength=160")+field("Hora opcional","time",item?.time,"time")+(item?btn("remove:"+k,"Retirar esta acción","link"):""),data=>{
        if(!data.title.trim())return toast("Escribe una acción.")
        changeDay(r=>{if(item)Object.assign(r.extra.find(x=>x.id===k),data);else r.extra.push({...data,id:id()})})
      });break
    }
    case "remove":changeDay(r=>{r.extra=r.extra.filter(x=>x.id!==k);r.checks=r.checks.filter(x=>x!==k);if(r.focus===k)delete r.focus});break
    case "direction":modal("Mi dirección",directions.map((l,i)=>field(l,"d"+i,state.direction[i],"area")).join(""),vals=>save(s=>s.direction=directions.map((_,i)=>vals["d"+i]),"Dirección guardada"));break
    case "new":editGoal();break
    case "edit":editGoal(g);break
    case "goal":detail(g);break
    case "archived":archived=!archived;render();break
    case "archive":archived=false;changeGoal(o=>o.archived=o.archived?null:today(),g.archived?"Meta reactivada":"Meta archivada");break
    case "value":modal(g.title,field("Acumulado actual","value",g.value,"number","required step=any min=0"),data=>changeGoal(o=>{o.value=+data.value;o.finished=o.value>=o.target?today():null}));break
    case "step":{
      const step=g.steps[+v]
      if(changeGoal(o=>{o.done=o.done.includes(step)?o.done.filter(t=>t!==step):[...o.done,step];o.finished=o.steps.length===o.done.length?today():null}))detail(state.goals.find(x=>x.id===k))
      break
    }
    case "review":location.hash="revision";break
    case "weekly":{
      const d=week(day)[0]
      modal("Semana del "+fmt(d),noteFields(state.weeks[d]||{},true),vals=>save(s=>s.weeks[d]=vals,"Balance guardado"));break
    }
    case "history":modal("Historial",Object.keys(state.days).sort().reverse().map(d=>menu("log:"+d,"CalendarDays",fmt(d),stats(d).n+" acciones completadas")).join("")+Object.keys(state.weeks).sort().reverse().map(d=>menu("balance:"+d,"BookOpen","Semana del "+fmt(d))).join("")||"Aún no hay registros.");break
    case "balance":day=k;dialog.close();render();main.querySelector('[data-do="weekly"]').click();break
    case "log":day=k;dialog.close();render();if(day>today())location.hash="hoy";else closeDay();break
    case "close":closeDay();break
    case "pref":save(s=>s.prefs[k]=k==="limit"?+v:v);break
    case "toggle":{
      if(k==="alerts"&&!state.prefs.alerts){
        try{if(!("Notification" in window)||await Notification.requestPermission()!=="granted")return toast("El navegador no autorizó los avisos.")}catch{return toast("Tu navegador no permite pedir avisos.")}
      }
      save(s=>s.prefs[k]=!s.prefs[k]);break
    }
    case "test":await alertNow();break
    case "calendar":calendar();break
    case "export":download("Maestro-"+today()+".json",JSON.stringify(state,null,2),"application/json");break
    case "import":
      modal("Importar fichas",btn("pick",icon("Upload")+"Elegir archivo TXT o JSON","secondary wide")+'<label>O pega aquí tus fichas<textarea name="plain" rows="6" required maxlength="100000" placeholder="MAESTRO | Ficha de meta"></textarea></label>',a=>previewFile(a.plain),"Revisar fichas")
      break
    case "pick":$("#file").click();break
    case "previous":{
      const old=localStorage.getItem(key+".previous")
      if(old)previewFile(old);else toast("No hay una copia anterior.")
    }
  }
})
$("#file").onchange=async e=>{
  const f=e.target.files[0];e.target.value=""
  if(!f)return
  if(f.size>5000000)return toast("El archivo supera los 5 MB.")
  try{previewFile(await f.text())}catch{toast("No se pudo leer el archivo.")}
}
addEventListener("hashchange",()=>{dialog.close();render();scrollTo(0,0)})
addEventListener("storage",e=>{
  if((e.key===key||!e.key)&&!dialog.open)location.reload()
})
media.addEventListener("change",render)
function refresh(){
  const now=today()
  if(last!==now&&!dialog.open){if(day===last)day=now;last=now;render()}
  if(state.prefs.alerts&&!blocked){
    if(!("Notification" in window)||Notification.permission!=="granted"){
      if(!dialog.open)save(s=>s.prefs.alerts=false,"Permiso de avisos desactivado.")
      return
    }
    const t=new Date(Date.now()-18000000).toISOString().slice(11,16)
    if(localStorage.getItem(key+".alert")!==now+t&&tasks(now).some(g=>g.time===t&&!record(now).checks.includes(g.id))){
      localStorage.setItem(key+".alert",now+t);alertNow()
    }
  }
}
render();setInterval(refresh,15000);document.addEventListener("visibilitychange",refresh)
if("serviceWorker" in navigator&&location.protocol==="https:")navigator.serviceWorker.register("./sw.js",{scope:"./"}).catch(()=>toast("Modo sin conexión no disponible."))

"use server";
import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { templates } from "@/lib/workspace-templates";
const uuid=z.uuid();
const title=z.string().trim().min(1).max(200);
const body=z.string().max(10000);
function value(form:FormData,key:string){const v=form.get(key);return typeof v==="string"?v:""}
function date(){return new Intl.DateTimeFormat("en-CA",{timeZone:"America/Bogota"}).format(new Date())}
function meta(v:unknown){return v&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:{}}
async function session(){return {user:await requireUser(),client:await createClient()}}
export async function createSpace(form:FormData){
  const {user,client}=await session();
  const name=title.parse(value(form,"title"));
  const icon=z.string().trim().max(8).parse(value(form,"icon")||"▤");
  const {data,error}=await client.from("journal_entries").insert({user_id:user.id,system_key:"maestro",entry_type:"os_space",title:name,content:"",occurred_on:date(),metadata:{icon},operation_id:crypto.randomUUID()}).select("id").single();
  if(error||!data)throw new Error("No se pudo crear el espacio.");
  revalidatePath("/workspace"); redirect("/workspace?space="+data.id);
}
export async function createPage(form:FormData){
  const {user,client}=await session();
  const name=title.parse(value(form,"title"));
  const space=value(form,"space")?uuid.parse(value(form,"space")):null;
  const parent=value(form,"parent")?uuid.parse(value(form,"parent")):null;
  if(space){
    const {data,error}=await client.from("journal_entries").select("id").eq("id",space).eq("user_id",user.id).eq("entry_type","os_space").maybeSingle();
    if(error||!data)throw new Error("Espacio no disponible.");
  }
  if(parent){
    const {data,error}=await client.from("journal_entries").select("metadata").eq("id",parent).eq("user_id",user.id).eq("entry_type","os_page").maybeSingle();
    if(error||!data||(meta(data.metadata).space??null)!==space)throw new Error("Página superior no disponible.");
  }
  const template=z.enum(["blank","daily","weekly","project","work","study","languages","budget","fiveS","phva","bible","decision"]).parse(value(form,"template")||"blank");
  const content=body.parse(value(form,"content")||templates[template]);
  const {data,error}=await client.from("journal_entries").insert({user_id:user.id,system_key:"maestro",entry_type:"os_page",title:name,content,occurred_on:date(),metadata:{space,parent,favorite:false},operation_id:crypto.randomUUID()}).select("id").single();
  if(error||!data)throw new Error("No se pudo guardar la página.");
  revalidatePath("/workspace");redirect("/workspace?page="+data.id);
}
export async function savePage(form:FormData){
  const {user,client}=await session();
  const id=uuid.parse(value(form,"id"));
  const name=title.parse(value(form,"title"));
  const content=body.parse(value(form,"content"));
  const revision=z.iso.datetime({offset:true}).parse(value(form,"revision"));
  const {data,error}=await client.from("journal_entries").select("metadata").eq("id",id).eq("user_id",user.id).eq("entry_type","os_page").eq("updated_at",revision).maybeSingle();
  if(error||!data)throw new Error("La página cambió. Recarga antes de volver a guardar.");
  const old=meta(data.metadata);
  const space=typeof old.space==="string"?old.space:null;
  const parent=typeof old.parent==="string"?old.parent:null;
  const {data:saved,error:saveError}=await client.from("journal_entries").update({title:name,content,metadata:{space,parent,favorite:value(form,"favorite")==="on"}}).eq("id",id).eq("user_id",user.id).eq("entry_type","os_page").eq("updated_at",revision).select("id").maybeSingle();
  if(saveError||!saved)throw new Error("No se guardó: la página fue modificada en otro dispositivo.");
  revalidatePath("/workspace");revalidatePath("/");
}
export async function captureInbox(form:FormData){
  const {user,client}=await session();
  const content=z.string().trim().min(1).max(10000).parse(value(form,"content"));
  const {error}=await client.from("journal_entries").insert({user_id:user.id,system_key:"maestro",entry_type:"os_inbox",title:content.split("\n")[0].slice(0,200),content,occurred_on:date(),metadata:{},operation_id:crypto.randomUUID()});
  if(error)throw new Error("No se pudo capturar la nota.");
  revalidatePath("/workspace");revalidatePath("/");
}
export async function organizeInbox(form:FormData){
  const {user,client}=await session();
  const id=uuid.parse(value(form,"id"));
  const space=value(form,"space")?uuid.parse(value(form,"space")):null;
  if(space){
    const {data,error}=await client.from("journal_entries").select("id").eq("id",space).eq("user_id",user.id).eq("entry_type","os_space").maybeSingle();
    if(error||!data)throw new Error("Espacio no disponible.");
  }
  const {data,error}=await client.from("journal_entries").update({entry_type:"os_page",metadata:{space,parent:null,favorite:false}}).eq("id",id).eq("user_id",user.id).eq("entry_type","os_inbox").select("id").maybeSingle();
  if(error||!data)throw new Error("No se pudo organizar la captura.");
  revalidatePath("/workspace");revalidatePath("/");redirect("/workspace?page="+id);
}

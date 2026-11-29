import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
const namespace = "maestro.daily.v1";
const system = z.enum(["maestro","biblia","caracter","carrera","metas","neuro","bienestar","5s","aquiles","espanol","ingles","portugues","matematicas","nido","finanzas"]);
const record = z.object({
  module: system, date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), checks: z.array(z.string().max(300)).max(100),
  notes: z.string().max(20000), minutes: z.number().min(0).max(1440), updatedAt: z.string().max(64),
  passage: z.string().max(20000).optional(), prayer: z.string().max(20000).optional(), mood: z.string().max(20000).optional(),
  details: z.array(z.string().max(2000)).max(3).optional()
}).passthrough();
const goal = z.object({module:system,id:z.string().max(150),title:z.string().max(300),steps:z.array(z.object({title:z.string().max(3000),done:z.boolean()})).max(50),updatedAt:z.string().max(64)}).passthrough();
const backup = z.object({format:z.literal("maestro-superapp"),version:z.literal(1),scope:z.literal("all"),exportedAt:z.string(),data:z.object({version:z.literal(1),records:z.array(record).max(12000),goals:z.array(goal).max(3000),custom:z.record(z.string(),z.array(z.string().max(200)).max(30)),theme:z.enum(["light","dark"]),archives:z.array(z.object({name:z.string(),raw:z.string()}).passthrough())}).passthrough(),storage:z.record(z.string(),z.string())});
const payload = z.object({revision:z.number().int().nonnegative(),backup});
function reply(body:unknown,status=200){return NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});}
async function session(){const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();return {supabase,user:user&&!user.is_anonymous?user:null};}
export async function GET(){
  const {supabase,user}=await session();
  if(!user)return reply({error:"account_required"},401);
  const {data,error}=await supabase.from("user_settings").select("value,revision").eq("user_id",user.id).eq("namespace",namespace).maybeSingle();
  if(error)return reply({error:"read_failed"},500);
  return reply({backup:data?.value??null,revision:data?.revision??0});
}
export async function PUT(request:Request){
  if(request.headers.get("origin")!==new URL(request.url).origin)return reply({error:"invalid_origin"},403);
  const {supabase,user}=await session();
  if(!user)return reply({error:"account_required"},401);
  const raw=await request.text();
  if(new TextEncoder().encode(raw).byteLength>3000000)return reply({error:"too_large"},413);
  let input:unknown;
  try{input=JSON.parse(raw)}catch{return reply({error:"invalid_json"},400)}
  const parsed=payload.safeParse(input);
  if(!parsed.success)return reply({error:"invalid_backup"},400);
  const {revision,backup:value}=parsed.data;
  // JSON round-trip ensures the validated portable snapshot fits the generated Json type.
  const json=JSON.parse(JSON.stringify(value));
  if(revision===0){
    const {error}=await supabase.from("user_settings").insert({user_id:user.id,namespace,value:json,revision:1});
    if(error)return reply({error:error.code==="23505"?"conflict":"write_failed"},error.code==="23505"?409:500);
  }else{
    const {data,error}=await supabase.from("user_settings").update({value:json,revision:revision+1}).eq("user_id",user.id).eq("namespace",namespace).eq("revision",revision).select("revision").maybeSingle();
    if(error)return reply({error:"write_failed"},500);
    if(!data)return reply({error:"conflict"},409);
  }
  return reply({revision:revision+1});
}

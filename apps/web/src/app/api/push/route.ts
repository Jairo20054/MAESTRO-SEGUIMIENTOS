import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/neon/server";
import { z } from "zod";
export const dynamic="force-dynamic";
const uuid=z.string().uuid();
const section=z.enum(["hub","backup","settings","maestro","biblia","raiz","caracter","carrera","metas","neuro","neuro2"]);
const time=z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const day=z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const schedule=z.object({id:z.string().regex(/^[a-zA-Z0-9-]{1,90}$/),title:z.string().min(1).max(150),message:z.string().max(200),section,time,day,repeat:z.enum(["once","daily","weekdays","weekly"]),on:z.boolean()});
const sub=z.object({endpoint:z.string().url().max(2048),keys:z.object({p256dh:z.string().regex(/^[A-Za-z0-9_-]{87}$/),auth:z.string().regex(/^[A-Za-z0-9_-]{22}$/)})});
const input=z.discriminatedUnion("action",[z.object({action:z.literal("save"),device:uuid,subscription:sub,settings:z.object({enabled:z.boolean(),schedules:z.array(schedule).max(104),quiet:z.object({on:z.boolean(),from:time,to:time})})}),z.object({action:z.literal("pause"),device:uuid})]);
const reply=(value:unknown,status=200)=>Response.json(value,{status,headers:{"Cache-Control":"private, no-store"}});
async function authorized(){try{return await getCurrentUser()}catch{return null}}
export async function GET(req:Request){if(!await authorized())return reply({error:"sign_in_required"},401);const device=uuid.safeParse(new URL(req.url).searchParams.get("device"));if(!device.success)return reply({error:"invalid_device"},400);try{const {data,error}=await(await createClient()).rpc("maestro_push_status",{device:device.data});return error?reply({error:"push_status_unavailable"},503):reply(data)}catch{return reply({error:"push_status_unavailable"},503)}}
export async function POST(req:Request){if(req.headers.get("origin")!==new URL(req.url).origin)return reply({error:"invalid_origin"},403);if(!await authorized())return reply({error:"sign_in_required"},401);const raw=await req.text();if(raw.length>100000)return reply({error:"too_large"},413);let payload:unknown;try{payload=JSON.parse(raw)}catch{return reply({error:"invalid_json"},400)}const parsed=input.safeParse(payload);if(!parsed.success)return reply({error:"invalid_settings"},400);try{const client=await createClient();const p=parsed.data;const {data,error}=p.action==="save"?await client.rpc("maestro_push_save",{device:p.device,subscription:p.subscription,settings:p.settings}):await client.rpc("maestro_push_pause",{device:p.device});return error?reply({error:"push_save_failed"},503):reply(data)}catch{return reply({error:"push_save_failed"},503)}}

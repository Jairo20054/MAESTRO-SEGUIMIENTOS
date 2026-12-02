"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
export async function recordFocus(input:unknown){
  const user=await requireUser();
  const p=z.object({operationId:z.uuid(),seconds:z.number().int().min(1).max(86400),title:z.string().trim().min(1).max(160),systemKey:z.enum(["maestro","character","micro_goals","learning","bible","finance","nido"])}).parse(input);
  const now=new Date();
  const client=await createClient();
  const {error}=await client.from("focus_sessions").upsert({user_id:user.id,operation_id:p.operationId,title:p.title,system_key:p.systemKey,session_type:"focus",started_at:new Date(now.getTime()-p.seconds*1000).toISOString(),ended_at:now.toISOString(),duration_seconds:p.seconds,status:"completed"},{onConflict:"user_id,operation_id",ignoreDuplicates:true});
  if(error)return {ok:false};
  revalidatePath("/");revalidatePath("/maestro");return {ok:true};
}

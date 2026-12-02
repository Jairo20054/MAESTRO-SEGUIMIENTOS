"use server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
const entry=z.object({
 operation_id:z.uuid(),system_key:z.enum(["maestro","micro_goals","character","bible","finance","learning","nido"]),
 entry_type:z.enum(["note","idea","reflection","bible_daily","bible_library","os_inbox"]),
 occurred_on:z.iso.date(),title:z.string().max(200).nullable(),content:z.string().max(10000),
 metadata:z.record(z.string(),z.json()).optional()
});
export async function importStandaloneNotes(input:unknown){
 const user=await requireUser();
 const parsed=z.array(entry).min(1).max(200).safeParse(input);
 if(!parsed.success)return {ok:false,inserted:0,message:"El archivo contiene notas inválidas o supera las 200 notas por lote."};
 const unique=new Map(parsed.data.map(row=>[row.operation_id,row]));
 const client=await createClient();
 const {data,error}=await client.from("journal_entries").upsert([...unique.values()].map(row=>({...row,user_id:user.id,metadata:row.metadata??{}})),{onConflict:"user_id,operation_id",ignoreDuplicates:true}).select("id");
 if(error)return {ok:false,inserted:0,message:"No se pudo importar. No se sobrescribió ningún registro."};
 revalidatePath("/");revalidatePath("/workspace");revalidatePath("/camino-biblico");
 return {ok:true,inserted:data?.length??0,message:"Importación de notas finalizada. Los identificadores repetidos se omitieron."};
}

import "server-only";
import { cache } from "react";
import { createClient as createNeonClient } from "@neon/neon-js";
import type { Database } from "@maestro/database";
import { getNeonAuth } from "./auth-server";
export const createClient=cache(async()=>{
  const {data,error}=await getNeonAuth().token();
  if(error||!data?.token)throw new Error("Sesión Neon no disponible.");
  const token=data.token;
  const client=createNeonClient<Database>({dataApi:{url:process.env.NEON_DATA_API_URL!,getToken:async()=>token}});
  const owner=await client.rpc("maestro_ensure_owner");
  if(owner.error)throw new Error("No se pudo preparar la cuenta en Neon.");
  return client;
});

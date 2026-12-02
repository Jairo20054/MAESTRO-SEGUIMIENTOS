import "server-only";
import { cache } from "react";
import { z } from "zod";
import { createClient as createNeonClient } from "@neon/neon-js";
import type { Database } from "@maestro/database";
import { getNeonAuth } from "./auth-server";
const tokenResponse=z.object({data:z.object({token:z.string().min(1)}),error:z.null().optional()});
export const createClient=cache(async()=>{
  const auth=getNeonAuth();
  // Managed Better Auth exposes the JWT plugin at /token; the dynamic server
  // SDK method may be typed as unknown on this pinned SDK version.
  const tokenMethod:unknown=auth.token;
  if(typeof tokenMethod!=="function")throw new Error("Neon no expone el método de token.");
  const response:unknown=await tokenMethod.call(auth);
  const parsed=tokenResponse.safeParse(response);
  if(!parsed.success)throw new Error("Sesión Neon no disponible.");
  const token=parsed.data.data.token;
  const client=createNeonClient<Database>({dataApi:{url:process.env.NEON_DATA_API_URL!,getToken:async()=>token}});
  const owner=await client.rpc("maestro_ensure_owner");
  if(owner.error)throw new Error("No se pudo preparar la cuenta en Neon.");
  return client;
});

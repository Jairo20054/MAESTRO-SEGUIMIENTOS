import "server-only";
import { createNeonAuth } from "@neon/neon-js/auth/next/server";
export function isNeonConfigured(){
  return Boolean(process.env.NEON_AUTH_BASE_URL && process.env.NEON_DATA_API_URL && (process.env.NEON_AUTH_COOKIE_SECRET?.length??0)>=32);
}
let instance:ReturnType<typeof createNeonAuth>|undefined;
export function getNeonAuth(){
  if(!isNeonConfigured())throw new Error("Configuración de Neon incompleta.");
  return instance??=createNeonAuth({baseUrl:process.env.NEON_AUTH_BASE_URL!,cookies:{secret:process.env.NEON_AUTH_COOKIE_SECRET!,sessionDataTtl:60}});
}

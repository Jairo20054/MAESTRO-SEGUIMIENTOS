import "server-only";
import { createNeonAuth } from "@neon/neon-js/auth/next/server";
export function getNeonConfigurationIssues():string[]{
  const issues:string[]=[];
  function checkUrl(key:string,value:string|undefined){
    if(!value?.trim()){issues.push(key+": ausente");return}
    try { const url=new URL(value.trim());if(url.protocol!=="https:"||!url.hostname.endsWith(".neon.tech"))issues.push(key+": URL inválida"); }
    catch{issues.push(key+": URL inválida")}
  }
  checkUrl("NEON_AUTH_BASE_URL",process.env.NEON_AUTH_BASE_URL);
  checkUrl("NEON_DATA_API_URL",process.env.NEON_DATA_API_URL);
  if(!process.env.NEON_AUTH_COOKIE_SECRET?.trim())issues.push("NEON_AUTH_COOKIE_SECRET: ausente");
  else if(process.env.NEON_AUTH_COOKIE_SECRET.trim().length<32)issues.push("NEON_AUTH_COOKIE_SECRET: debe tener al menos 32 caracteres");
  return issues;
}
export function isNeonConfigured(){return getNeonConfigurationIssues().length===0;}
let instance:ReturnType<typeof createNeonAuth>|undefined;
export function getNeonAuth(){
  if(!isNeonConfigured())throw new Error("Configuración de Neon incompleta.");
  return instance??=createNeonAuth({baseUrl:process.env.NEON_AUTH_BASE_URL!,cookies:{secret:process.env.NEON_AUTH_COOKIE_SECRET!,sessionDataTtl:60}});
}

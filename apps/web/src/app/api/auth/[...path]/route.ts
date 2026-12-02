import { getNeonAuth,isNeonConfigured,getNeonConfigurationIssues } from "@/lib/neon/auth-server";
function configUnavailable(){return Response.json({error:"Configuración Neon pendiente.",...(process.env.VERCEL_ENV==="preview"?{issues:getNeonConfigurationIssues()}: {})},{status:503,headers:{"Cache-Control":"no-store"}});}
type Handlers=ReturnType<ReturnType<typeof getNeonAuth>["handler"]>;
export const GET:Handlers["GET"]=(...args)=>isNeonConfigured()?getNeonAuth().handler().GET(...args):Promise.resolve(configUnavailable());
export const POST:Handlers["POST"]=(...args)=>isNeonConfigured()?getNeonAuth().handler().POST(...args):Promise.resolve(configUnavailable());

import { getNeonAuth,isNeonConfigured } from "@/lib/neon/auth-server";
type Handlers=ReturnType<ReturnType<typeof getNeonAuth>["handler"]>;
export const GET:Handlers["GET"]=(...args)=>isNeonConfigured()?getNeonAuth().handler().GET(...args):Promise.resolve(Response.json({error:"Configuración Neon pendiente."},{status:503}));
export const POST:Handlers["POST"]=(...args)=>isNeonConfigured()?getNeonAuth().handler().POST(...args):Promise.resolve(Response.json({error:"Configuración Neon pendiente."},{status:503}));

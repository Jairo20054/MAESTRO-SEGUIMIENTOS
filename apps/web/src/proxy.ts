import { NextResponse,type NextRequest } from "next/server";
import { getNeonAuth,isNeonConfigured } from "@/lib/neon/auth-server";
export default function proxy(request:NextRequest){
  if(!isNeonConfigured()){
    if(request.nextUrl.pathname==="/login"||request.nextUrl.pathname.startsWith("/api/auth"))return NextResponse.next();
    return NextResponse.redirect(new URL("/login",request.url));
  }
  return getNeonAuth().middleware({loginUrl:"/login",publicRoutes:["/login","/sin-acceso"]})(request);
}
export const config={matcher:["/((?!seguimientos/|_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|offline.html|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"]};

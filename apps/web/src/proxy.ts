import { NextResponse,type NextRequest } from "next/server";
import { getNeonAuth,isNeonConfigured } from "@/lib/neon/auth-server";
export default function proxy(request:NextRequest){
  // Login and the same-origin auth endpoints must remain reachable even if
  // an old cookie cannot be validated. Protected pages still require a session.
  if(request.nextUrl.pathname==="/login"||request.nextUrl.pathname==="/sin-acceso"||request.nextUrl.pathname.startsWith("/api/auth/")||request.nextUrl.pathname==="/api/push")return NextResponse.next();
  if(!isNeonConfigured()){
    if(request.nextUrl.pathname==="/login"||request.nextUrl.pathname.startsWith("/api/auth"))return NextResponse.next();
    return NextResponse.redirect(new URL("/login",request.url));
  }
  return getNeonAuth().middleware({loginUrl:"/login",publicRoutes:["/login","/sin-acceso"]})(request);
}
export const config={matcher:["/((?!seguimientos/|_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|offline.html|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"]};

import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getNeonAuth,isNeonConfigured } from "@/lib/neon/auth-server";
export const getCurrentUser=cache(async()=>{
  if(!isNeonConfigured())return null;
  const {data,error}=await getNeonAuth().getSession();
  if(error||!data?.user)return null;
  return data.user;
});
export async function requireUser(){
  const user=await getCurrentUser();
  if(!user)redirect("/login");
  return user;
}

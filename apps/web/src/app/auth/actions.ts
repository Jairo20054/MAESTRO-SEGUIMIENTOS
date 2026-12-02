"use server";
import { redirect } from "next/navigation";
import { getNeonAuth } from "@/lib/neon/auth-server";
export async function signOut(){await getNeonAuth().signOut();redirect("/login")}

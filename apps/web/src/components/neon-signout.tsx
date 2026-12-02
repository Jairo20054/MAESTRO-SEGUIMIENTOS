"use client";
import { createAuthClient } from "@neon/neon-js/auth/next";
import { useState } from "react";
const auth=createAuthClient();
export function NeonSignOut(){
 const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");
 async function close(){setBusy(true);try{const r=await auth.signOut();if(r.error)throw new Error();window.location.replace("/login")}catch{setMessage("No se pudo cerrar la sesión.");setBusy(false)}}
 return <><button className="primary-button" type="button" disabled={busy} onClick={()=>void close()}>Cerrar sesión</button><p role="status">{message}</p></>
}

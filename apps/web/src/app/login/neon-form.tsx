"use client";
import { useState } from "react";
import { createAuthClient } from "@neon/neon-js/auth/next";
const auth=createAuthClient();
export function NeonForm(){
  const [signup,setSignup]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  async function submit(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();setBusy(true);setError("");
    const form=new FormData(e.currentTarget);
    const email=String(form.get("email")??"").trim();
    const password=String(form.get("password")??"");
    const name=String(form.get("name")??"").trim();
    try{
      const result=signup?await auth.signUp.email({email,password,name}):await auth.signIn.email({email,password});
      if(result.error){setError(result.error.message||"No se pudo iniciar sesión.");return}
      const session=await auth.getSession();
      if(session.data?.user){window.location.assign("/seguimientos/index.html#sistemas");return}
      setError("Revisa el correo de verificación o inicia sesión cuando tu cuenta esté activa.");
    }catch{setError("No se pudo conectar a Neon. Intenta nuevamente.")}finally{setBusy(false)}
  }
  return <><form className="data-form" onSubmit={submit}>{signup&&<label>Nombre<input name="name" required maxLength={120} autoComplete="name"/></label>}<label>Correo<input name="email" type="email" autoComplete="email" required/></label><label>Contraseña<input name="password" type="password" minLength={8} autoComplete={signup?"new-password":"current-password"} required/></label><button type="submit" className="primary-button" disabled={busy}>{busy?"Conectando…":signup?"Crear cuenta":"Iniciar sesión"}</button><p role="status">{error}</p></form><button type="button" disabled={busy} onClick={()=>{setSignup(!signup);setError("")}}>{signup?"Ya tengo una cuenta":"Crear una cuenta"}</button></>
}

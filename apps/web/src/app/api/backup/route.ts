import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
type Batch = {data: unknown[] | null; error: unknown};
async function all(query: (from:number,to:number)=>PromiseLike<Batch>) {
  const rows: unknown[] = [];
  // Continue until an empty page even if the server imposes a lower page limit.
  for(let from=0;;) {
    const {data,error}=await query(from,from+499);
    if(error || !data) throw new Error("No se pudo completar el respaldo.");
    if(data.length===0) return rows;
    rows.push(...data);
    from+=data.length;
    if(rows.length>100000) throw new Error("El respaldo supera el límite de esta versión.");
  }
}
export async function GET() {
  const user=await requireUser();
  const client=await createClient();
  try {
    const tables={
    daily_priorities: await all((from,to)=>client.from("daily_priorities").select("*").eq("user_id",user.id).order("id").range(from,to)),
    focus_sessions: await all((from,to)=>client.from("focus_sessions").select("*").eq("user_id",user.id).order("id").range(from,to)),
    goal_steps: await all((from,to)=>client.from("goal_steps").select("*").eq("user_id",user.id).order("id").range(from,to)),
    goals: await all((from,to)=>client.from("goals").select("*").eq("user_id",user.id).order("id").range(from,to)),
    habit_logs: await all((from,to)=>client.from("habit_logs").select("*").eq("user_id",user.id).order("id").range(from,to)),
    habit_schedules: await all((from,to)=>client.from("habit_schedules").select("*").eq("user_id",user.id).order("id").range(from,to)),
    habits: await all((from,to)=>client.from("habits").select("*").eq("user_id",user.id).order("id").range(from,to)),
    journal_entries: await all((from,to)=>client.from("journal_entries").select("*").eq("user_id",user.id).order("id").range(from,to)),
    legacy_migration_items: await all((from,to)=>client.from("legacy_migration_items").select("*").eq("user_id",user.id).order("id").range(from,to)),
    legacy_migration_runs: await all((from,to)=>client.from("legacy_migration_runs").select("*").eq("user_id",user.id).order("id").range(from,to)),
    profiles: await all((from,to)=>client.from("profiles").select("*").eq("id",user.id).order("id").range(from,to)),
    score_configs: await all((from,to)=>client.from("score_configs").select("*").eq("user_id",user.id).order("id").range(from,to)),
    score_snapshots: await all((from,to)=>client.from("score_snapshots").select("*").eq("user_id",user.id).order("id").range(from,to)),
    sync_operations: await all((from,to)=>client.from("sync_operations").select("*").eq("user_id",user.id).order("id").range(from,to)),
    user_settings: await all((from,to)=>client.from("user_settings").select("*").eq("user_id",user.id).order("namespace").range(from,to)),
    };
    const exportedAt=new Date().toISOString();
    return new Response(JSON.stringify({format:"maestro-account-backup",version:1,exportedAt,tables},null,2),{
      headers:{"Content-Type":"application/json; charset=utf-8","Content-Disposition":'attachment; filename="maestro-'+exportedAt.slice(0,10)+'.json"',"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}
    });
  } catch {
    return Response.json({error:"No se pudo exportar la cuenta completa. No se generó un respaldo parcial."},{status:503,headers:{"Cache-Control":"no-store"}});
  }
}

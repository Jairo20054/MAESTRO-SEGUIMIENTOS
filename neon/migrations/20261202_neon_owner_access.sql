-- Apply after the original schema and after enabling Neon Data API.
-- Fresh accounts own their Neon UUID; old records must be explicitly mapped before import.
BEGIN;
grant usage on schema public to authenticated;

create function public.maestro_ensure_owner() returns uuid language plpgsql security definer set search_path = '' as $$ declare uid uuid := auth.uid(); begin if uid is null then raise exception 'Authentication required' using errcode='42501'; end if; insert into private.maestro_owners(legacy_id,neon_user_id,linked_at) values(uid,uid::text,now()) on conflict (neon_user_id) do nothing; if not exists (select 1 from private.maestro_owners where legacy_id=uid and neon_user_id=uid::text) then raise exception 'Account mapping unavailable' using errcode='42501'; end if; return uid; end; $$;

revoke all on function public.maestro_ensure_owner() from public;

grant execute on function public.maestro_ensure_owner() to authenticated;

grant select, insert, update, delete on public.profiles to authenticated;

create policy maestro_owner_access on public.profiles for all to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

grant select, insert, update, delete on public.user_settings to authenticated;

create policy maestro_owner_access on public.user_settings for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.habits to authenticated;

create policy maestro_owner_access on public.habits for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.habit_schedules to authenticated;

create policy maestro_owner_access on public.habit_schedules for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.habit_logs to authenticated;

create policy maestro_owner_access on public.habit_logs for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.daily_priorities to authenticated;

create policy maestro_owner_access on public.daily_priorities for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.goals to authenticated;

create policy maestro_owner_access on public.goals for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.goal_steps to authenticated;

create policy maestro_owner_access on public.goal_steps for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.focus_sessions to authenticated;

create policy maestro_owner_access on public.focus_sessions for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.journal_entries to authenticated;

create policy maestro_owner_access on public.journal_entries for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.score_configs to authenticated;

create policy maestro_owner_access on public.score_configs for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.score_snapshots to authenticated;

create policy maestro_owner_access on public.score_snapshots for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.legacy_migration_runs to authenticated;

create policy maestro_owner_access on public.legacy_migration_runs for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.legacy_migration_items to authenticated;

create policy maestro_owner_access on public.legacy_migration_items for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.sync_operations to authenticated;

create policy maestro_owner_access on public.sync_operations for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
COMMIT;

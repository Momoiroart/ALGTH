-- P1 review: map imported rooms to the existing catalog; never create free-form rooms.
create or replace function public.import_rooms(p_run uuid, p_rows jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare
 v_org uuid := import_private.require_admin(); v_row jsonb; v_id uuid; v_name text; v_branch text; v_found public.rooms;
 v_created integer := 0; v_existing integer := 0; v_rooms jsonb := '[]'; v_errors jsonb := '[]'; v_state text; v_constraint text;
begin
 perform public.lock_room_schedule(v_org);
 perform import_private.open_run(v_org, p_run);
 perform import_private.check_page(p_rows, array['name','branch','shared','capacity']);
 for v_row in select x.value from jsonb_array_elements(p_rows) x loop
  begin
   v_name := btrim(v_row->>'name'); v_branch := btrim(coalesce(v_row->>'branch',''));
   if jsonb_typeof(v_row->'name') is distinct from 'string' or length(v_name) not between 1 and 60 or v_name ~ '[[:cntrl:]]'
      or (v_row ? 'branch' and jsonb_typeof(v_row->'branch') is distinct from 'string') or length(v_branch)>60 or v_branch ~ '[[:cntrl:]]'
      or (v_row ? 'shared' and jsonb_typeof(v_row->'shared') is distinct from 'boolean')
      or (v_row ? 'capacity' and (jsonb_typeof(v_row->'capacity') is distinct from 'number' or (v_row->>'capacity') !~ '^[1-9][0-9]{0,2}$'
       or (v_row->>'capacity')::integer>200)) then
    raise exception 'Invalid room row' using errcode='22023';
   end if;
   -- The workbook selects the target; only exact catalog names and old dotted aliases are accepted.
   v_name := upper(v_name);
   if v_name ~ '^(PK\.[1-4]|SY\.[1-3]|EK\.[1-3]|Z\.[1-8])$' then
    v_name := replace(v_name,'.','');
   end if;
   if public.school_room_branch(v_name) is null then
    raise exception 'Unknown catalog room' using errcode='22023';
   end if;
   if lower(v_branch)='eakamai' then v_branch := 'Ekkamai'; end if;
   if v_branch<>'' and lower(v_branch)<>lower(public.school_room_branch(v_name)) then
    raise exception 'Room name used at another branch' using errcode='23505';
   end if;
   select * into v_found from public.rooms r where r.org_id=v_org and r.name=v_name;
   if v_found.id is null or not v_found.active then
    raise exception 'Room unavailable' using errcode='55000';
   end if;
   if v_found.branch is distinct from public.school_room_branch(v_name) then
    raise exception 'Room name used at another branch' using errcode='23505';
   end if;
   -- Imports never create, reactivate or change catalog rooms, nor claim them for undo.
   v_id := v_found.id;
   v_existing := v_existing+1;
   v_rooms := v_rooms||jsonb_build_object('row', (v_row->>'row')::integer, 'id', v_id);
  exception when others then
   get stacked diagnostics v_state = returned_sqlstate, v_constraint = constraint_name;
   v_errors := v_errors||jsonb_build_object('row', (v_row->>'row')::integer, 'sqlstate', v_state, 'constraint', nullif(v_constraint,''));
  end;
 end loop;
 insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
 values (v_org, auth.uid(), 'migration.rooms_imported', 'migration_runs', p_run::text,
  jsonb_build_object('created', v_created, 'existing', v_existing, 'errors', jsonb_array_length(v_errors)));
 return jsonb_build_object('created', v_created, 'existing', v_existing, 'rooms', v_rooms, 'errors', v_errors);
end $$;


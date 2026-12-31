create table profils(id uuid primary key references auth.users on delete cascade, nom text default '', prenom text default '', email text not null,
 role text not null default 'adherent' check(role in('admin','adherent')),
 statut text not null default 'en_attente' check(statut in('en_attente','actif','resilie')),
 cle_agenda uuid not null default gen_random_uuid() unique);
create table demandes(id uuid primary key default gen_random_uuid(), nom text not null, prenom text not null, email text not null, cree_le timestamptz default now());
create table fiches(id uuid primary key default gen_random_uuid(), titre text not null, capture_path text, pdf_path text, cree_le timestamptz default now());
create table circuits(id uuid primary key default gen_random_uuid(), fiche_id uuid not null references fiches, rang int not null check(rang between 1 and 3),
 km numeric not null, denivele int not null, roadbook text not null default '', openrunner_url text not null, gpx_path text, unique(fiche_id,rang));
create table evenements(id uuid primary key default gen_random_uuid(), date date not null unique, heure_depart time not null check(heure_depart<'12:00'),
 fiche_id uuid not null references fiches, publie boolean not null default false);

create function est_admin() returns boolean language sql stable security definer set search_path=public as
 $$select exists(select 1 from profils where id=auth.uid() and role='admin' and statut='actif')$$;
create function est_actif() returns boolean language sql stable security definer set search_path=public as
 $$select exists(select 1 from profils where id=auth.uid() and statut='actif')$$;
create function nouveau_profil() returns trigger language plpgsql security definer set search_path=public as
 $$begin insert into profils(id,email) values(new.id,new.email); return new; end$$;
create trigger apres_inscription after insert on auth.users for each row execute function nouveau_profil();

alter table profils enable row level security; alter table demandes enable row level security;
alter table fiches enable row level security; alter table circuits enable row level security; alter table evenements enable row level security;
create policy a on profils for all using(est_admin()) with check(est_admin());
create policy moi on profils for select using(id=auth.uid());
create policy a on demandes for all using(est_admin()) with check(est_admin());
create policy depot on demandes for insert with check(true);
create policy lire on fiches for select using(est_actif());
create policy creer on fiches for insert with check(est_admin());
create policy modifier on fiches for update using(est_admin());
create policy lire on circuits for select using(est_actif());
create policy a on circuits for all using(est_admin()) with check(est_admin());
create policy lire on evenements for select using(est_actif() and publie);
create policy a on evenements for all using(est_admin()) with check(est_admin());

-- droits d'accès à l'API (les règles RLS ci-dessus filtrent ensuite les lignes)
grant usage on schema public to anon, authenticated, service_role;
grant insert on demandes to anon;
grant select, insert, update, delete on profils, demandes, circuits, evenements to authenticated;
grant select, insert, update on fiches to authenticated;
grant all on profils, demandes, fiches, circuits, evenements to service_role;

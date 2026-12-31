# USCV Parcours, étape 1
## Supabase
1. SQL Editor : exécuter `supabase/schema.sql`, puis `supabase/demo.sql`.
2. Authentication : désactiver « Allow new users to sign up » ; URL Configuration : mettre l'adresse Cloudflare en Site URL.
3. Authentication > Users : créer votre compte, puis :
   `update profils set role='admin', statut='actif' where email='VOTRE_MAIL';`
4. Mails : renseigner le SMTP Brevo (Authentication > SMTP).
## GitHub et Cloudflare Pages
Déposer ce dossier sur GitHub, puis relier le dépôt dans Cloudflare Pages : commande `npm run build`, dossier `dist`,
variables `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` (clé publique « anon », jamais « service_role »).
## En local
Copier `.env.example` en `.env`, puis `npm install && npm run dev`.

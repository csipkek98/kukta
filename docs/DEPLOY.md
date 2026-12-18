# Deploying Kukta on a home server

The web app runs as one small Docker container (nginx serving the static Expo web build).
It also needs a Supabase backend. This guide covers both.

```
Browser ──HTTPS──> reverse proxy ──> kukta-web container (static files)
   │
   └──HTTPS──> Supabase API (database, auth)
```

The browser talks to Supabase directly, so the Supabase URL must be reachable from your
users' devices, not only from inside Docker.

## 1. Supabase backend

Pick one:

- **Supabase Cloud (simplest).** Create a free project at supabase.com. You get an HTTPS API URL
  and keys, with backups handled for you.
- **Self-hosted on the same server.** Follow Supabase's self-hosting guide (Docker Compose:
  https://supabase.com/docs/guides/self-hosting/docker). Expose its API gateway (Kong, port
  8000 by default) through your reverse proxy with HTTPS, e.g. `https://supabase.example.com`.
  Change all default secrets in its `.env` before first start.

### Apply the database schema

All schema, security rules, functions and reference data (course types, units, Hungarian texts)
are in `supabase/migrations/`. Apply them from this repository:

```bash
# Supabase Cloud: link once, then push
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push

# Self-hosted: push straight to the database
npx supabase db push --db-url "postgresql://postgres:<password>@<server>:5432/postgres"
```

Run `db push` again after pulling new versions of Kukta; it only applies new migrations.

### Auth settings

In the Supabase dashboard (Cloud: Authentication → URL Configuration; self-hosted: the
`SITE_URL` / `ADDITIONAL_REDIRECT_URLS` / `ENABLE_EMAIL_AUTOCONFIRM` settings in its `.env`):

- **Site URL:** the address of the Kukta web app, e.g. `https://kukta.example.com`.
- **Email confirmation:** on by default. It needs working email (SMTP). Without SMTP, either
  set up SMTP or turn confirmation off (only if your instance is private).
- **Sign-ups: turn them off (required).** Kukta is invite-only, and this setting is what enforces
  it. Cloud: Authentication → Sign In / Providers → *Allow new users to sign up* off.
  Self-hosted: `DISABLE_SIGNUP=true`.

### Invitations

Registered users invite others by e-mail (Settings, or when sharing a cookbook). This needs:

1. **Working SMTP** and the **Site URL** above: the link in the e-mail opens that address.
2. **The `invite-user` Edge Function:**

   ```bash
   # Supabase Cloud
   npx supabase functions deploy invite-user

   # Self-hosted: copy into the Supabase docker folder, then restart the functions service
   cp -r supabase/functions/invite-user <supabase-docker>/volumes/functions/
   sh run.sh restart functions
   ```

3. **The Hungarian e-mail text** (otherwise Supabase sends its English default), subject
   "Meghívó a Kuktába", body from `supabase/templates/invite.html`. Cloud: Authentication →
   Emails → *Invite user*. Self-hosted: add `GOTRUE_MAILER_SUBJECTS_INVITE` and
   `GOTRUE_MAILER_TEMPLATES_INVITE` (a URL the auth container can fetch the file from; use the web app itself, which serves the files from
   `/email-templates/`, e.g. `https://<your-site>/email-templates/invite.html`, and `recovery.html` for
   `GOTRUE_MAILER_TEMPLATES_RECOVERY`. A private GitHub raw URL answers 404 and no e-mail is sent) to the
   `auth` service.

**The first account** has nobody to invite it: create it in the dashboard (Authentication →
Users → *Add user* → *Create new user*, with auto-confirm). Do not use the dashboard's
*Send invitation* for this, as it skips the "choose a password" step.

### Read-only accounts (test / demo users)

A read-only account can browse the cookbooks it is a member of, and nothing else: no recipe
edits, no new cookbooks, no invitations, no cart, no profile changes. The database enforces it
(`profiles.is_read_only`), the app just hides the buttons.

1. Create the account in the dashboard (Authentication → Users → *Add user* → *Create new user*,
   with auto-confirm).
2. Mark it read-only and give it a cookbook to look at (run from the repo, against the database
   container; `supabase_db_kukta` in `scripts/run-sql.mjs` is the local one, on the server use
   `docker exec -i <db-container> psql -U postgres -d postgres -v email=... -v cookbook=... -f -`
   with `supabase/dev/make-read-only.sql` as input):

   ```bash
   node scripts/run-sql.mjs supabase/dev/make-read-only.sql test@example.com "cookbook=Csipke receptkönyv"
   ```

Undo: `update public.profiles set is_read_only = false where email = 'test@example.com';`
After pulling this change also redeploy the `invite-user` Edge Function (it refuses read-only callers).

### Accounts that cannot invite

An account can be allowed to do everything except inviting people (neither to a cookbook nor
to register): it loses the invite cards in the app, the database refuses its invitations and
the `invite-user` Edge Function answers 403. Run against the database:

```sql
update public.profiles set can_invite = false where email = 'test2@example.com';
```

New accounts start with `can_invite = false` (existing ones keep their value); grant it to an account with the same statement and `can_invite = true`. Redeploy the `invite-user` Edge Function after pulling this change.

### Admin accounts

An admin sees **Users and permissions** in Settings and can switch read-only, can_invite and admin per account (the database refuses everybody else; an admin cannot remove their own admin right). Make the first admin against the database:

```sql
update public.profiles set is_admin = true where email = 'you@example.com';
```

or locally: `node scripts/run-sql.mjs supabase/dev/make-admin.sql you@example.com`.

## 2. Kukta web container

On the server, in a clone of this repository:

```bash
cp .env.docker.example .env.docker
# edit .env.docker: SUPABASE_URL and SUPABASE_KEY (the publishable / anon key, never the secret one)
docker compose up -d --build
```

The app listens on port 8080. Put your reverse proxy (Caddy, Traefik, Nginx Proxy Manager…)
in front of it for HTTPS, e.g. with Caddy:

```
kukta.example.com {
    reverse_proxy localhost:8080
}
```

The Supabase settings are read when the container starts (written to `/config.js`), so the
same image works for any backend: change `.env.docker` and run `docker compose up -d`.
The container refuses to start if they are missing.

### Updating

```bash
git pull
npx supabase db push            # new migrations, if any
npx supabase functions deploy invite-user   # Cloud; self-hosted: copy the folder again
docker compose up -d --build    # rebuild and restart the web app
```

### Without Docker Compose

```bash
docker build -t kukta-web .
docker run -d --name kukta-web --restart unless-stopped -p 8080:80 \
  -e SUPABASE_URL=https://supabase.example.com \
  -e SUPABASE_KEY=sb_publishable_xxx \
  kukta-web
```

## 3. Mobile apps

### Android (APK you share yourself)

The app is built in Expo's cloud (EAS) using the `preview` profile in `eas.json`, and uses the
same Supabase backend as the web app. The backend must be reachable over **HTTPS** from the
phones. Invitation e-mails open the web app, so that has to be online too.

Once, after creating a free account at expo.dev:

```bash
npx eas-cli@latest login
npx eas-cli@latest init        # links the project, writes its id to app.json
npx eas-cli@latest env:set --name EXPO_PUBLIC_SUPABASE_URL --value https://supabase.example.com --environment preview --visibility plaintext
npx eas-cli@latest env:set --name EXPO_PUBLIC_SUPABASE_KEY --value sb_publishable_xxx --environment preview --visibility plaintext
```

Use the publishable (anon) key only, never the secret one. Then, for each release:

```bash
npx eas-cli@latest build -p android --profile preview
```

Open the link it prints on a phone and install the APK. Anyone with the link can download it,
but only invited users can sign in. To require an Expo account for the download, turn off
*Unauthenticated access to internal builds* in the project settings on expo.dev.

### iOS

Not released yet.

### Automatic deploys (self-hosted GitHub runner)

Pushes to `main` that pass CI are deployed by a GitHub Actions runner installed on the server
(`deploy` job in `.github/workflows/ci.yml`, which runs `scripts/deploy.sh`). Setup: repo →
Settings → Actions → Runners → *New self-hosted runner*, install it as a service with the
label `kukta`, and add the repository variable `DEPLOY_PATH` (Settings → Secrets and variables
→ Actions → Variables) with the clone's path on the server. Optional migration and Edge
Function settings go in `.env.deploy` (see `scripts/deploy.sh`).

**Security of the runner.** A self-hosted runner executes whatever a workflow tells it to, and a
pull request can change the workflow file. If the repository is public, before using the runner:
- Settings → Actions → General → *Fork pull request workflows*: choose **Require approval for all
  outside collaborators**, and never approve a run from a fork without reading the changed
  files under `.github/`.
- Keep *Workflow permissions* at read-only (the workflows request what they need themselves).
- Run the runner as an unprivileged service account, not as an administrator.
- Keep Settings → Actions → *Runners* restricted to this repository (a personal account has no
  runner groups, so do not register the runner for other repositories).

# SurakshaSetu web app

Citizen and authority UI. Start here:

```bash
npm install
npm run dev
```

Open http://127.0.0.1:3000  
Configure Supabase Auth before signing in. See `supabase/migrations` for the
profile, workflow-state, and rate-limit schema.

Full project README: [../../README.md](../../README.md)

Local operational workflows currently use `data/suraksha-store.json` (gitignored).
The Supabase workflow schema is prepared, but the existing workflow service still
uses that local JSON store and is not yet Vercel-ready. This app does not call 112.

## Supabase setup

1. Apply `supabase/migrations/20261103000000_auth_rate_limit_and_workflow.sql` to your project.
2. Add these environment variables to `.env.local` (and later to Vercel):

   ```text
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_PUBLISHABLE_OR_ANON_KEY
   SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVER_ONLY_SERVICE_ROLE_KEY
   ```

3. Create user accounts in Supabase Auth. Each account needs a matching
   `public.profiles` row. `role` defaults to `public`; assign authority roles
   only through the Supabase SQL editor or trusted admin tooling.
4. Never expose `SUPABASE_SERVICE_ROLE_KEY` to browser code or commit it.

The distributed limiter uses `consume_rate_limit` in Postgres, with limits of
10 incident reports/hour, 5 SOS requests/hour, and 10 streetlight reports/hour
per authenticated account. Local JSON persistence is not suitable for Vercel;
complete the workflow data-layer migration before deploying this app.

- Switch to using zValidator for url params (e.g. ids n stuff)
  > Schema, API
- Setting for who can create/manage invites (currently, all create, host deletes)
  > Schema, API, Middleware
- Move `/users/me` routes above `/users/:user_id` in `app.ts`
  > API: Currently `GET /users/me` matches `:user_id` = `"me"` and returns 404
- Load `.env` in `apps/api` and read `PORT` in `index.ts`
  > API, Env: Add `--env-file=.env` to `dev`/`start` scripts in `package.json` and use `Number(process.env.PORT) || 3000` in `index.ts`
- Add `DATABASE_URL` to `apps/api/.env`
  > Env: Add Supabase Postgres connection string for `pg` / `drizzle-kit`
- Install Drizzle and Postgres dependencies in `apps/api`
  > Dependencies: Install `drizzle-orm` and `pg` (`dependencies`), plus `drizzle-kit` and `@types/pg` (`devDependencies`)
- Write Drizzle schema and `drizzle.config.ts`
  > DB: Define `users`, `classes`, `groups`, `group_members`, `group_member_classes`, `invites`, and `uploads` tables matching `@app/shared`
- Add Supabase `auth.users` sync trigger in Postgres
  > SQL, Supabase: `AFTER INSERT ON auth.users` trigger to auto-create `public.users` row with `id = new.id` and `display_name = 'Guest'`
- Implement `drizzleStorage` against the `Storage` interface
  > API, Storage: Swap in-memory `storage.ts` for Drizzle queries (use transactions for `createGroup` / `useInvite` and atomic decrement on `remaining_uses`)
- Avoid duplicate user DB lookups in `authenticate`
  > Middleware: Either pass fetched user via `c.set` or trust `payload.sub` once the signup trigger is live
- Remove temporary `POST /users` dev endpoint
  > API: Once Supabase Auth + trigger are active, users are created on signup and updated via `PATCH /users/me`

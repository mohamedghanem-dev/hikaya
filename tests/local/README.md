Local test harness (not part of the site build).
Real Postgres (npm embedded-postgres) + real PostgREST, with stub auth/storage schemas (prelude.sql).
Real Supabase Auth (GoTrue) and Storage are NOT in this harness: the admin session is injected as a signed JWT, and photo upload is not tested.
Run: install embedded-postgres + puppeteer-core in a folder, put the postgrest binary next to it, then bash run_api.sh and bash run_ui.sh. The test secret in pgrst.conf is a throwaway value for localhost only.

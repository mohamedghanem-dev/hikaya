set -e
cd ~/sbtest; B=node_modules/@embedded-postgres/linux-x64/native; export LD_LIBRARY_PATH=$PWD/$B/lib
$B/bin/pg_ctl -D pgdata -o "-p 54329 -k /tmp" -l pg.log -w start >/dev/null 2>&1 || true
PS="psql -h /tmp -p 54329 -U postgres -d hk -q"
$PS -c "truncate orders, gifts cascade; delete from auth.users; delete from admins; update settings set value='' where key='whatsapp'"
$PS -c "insert into auth.users(email) values ('mohamedghanemfs99@gmail.com')"
export ADMIN_ID=$(psql -h /tmp -p 54329 -U postgres -d hk -At -c "select id from auth.users limit 1")
export ADMIN_JWT=$(python3 jwt.py auth $ADMIN_ID); ANON=$(python3 jwt.py anon)
(cd ~/hikaya/src/hikaya-main && VITE_SUPABASE_URL=http://localhost:4000 VITE_SUPABASE_ANON_KEY=$ANON npx vite build --outDir ~/sbtest/dist --emptyOutDir 2>&1 | tail -1)
(./postgrest pgrst.conf > pgrst.log 2>&1 &); (node server.mjs dist > srv.log 2>&1 &); sleep 2
node uitest.mjs 2>&1 | tail -60
pkill postgrest || true; pkill -f "server.mjs" || true

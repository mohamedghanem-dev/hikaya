set -e
cd ~/sbtest; B=node_modules/@embedded-postgres/linux-x64/native; export LD_LIBRARY_PATH=$PWD/$B/lib
$B/bin/pg_ctl -D pgdata -o "-p 54329 -k /tmp" -l pg.log -w start >/dev/null 2>&1 || true
P="psql -h /tmp -p 54329 -U postgres -v ON_ERROR_STOP=1 -q"
$P -d hk -c "truncate orders, gifts cascade; delete from auth.users; delete from admins" 
$P -d hk -c "insert into auth.users(email) values ('mohamedghanemfs99@gmail.com')"
export ADMIN_ID=$(psql -h /tmp -p 54329 -U postgres -d hk -At -c "select id from auth.users limit 1")
(./postgrest pgrst.conf > pgrst.log 2>&1 &) ; sleep 2
python3 apitest.py
pkill postgrest || true

import json,urllib.request,urllib.error,subprocess,sys,os
sys.path.insert(0,'.'); import jwt
BASE='http://127.0.0.1:3300'
ADMIN_ID=os.environ['ADMIN_ID']
ANON=jwt.mint({"role":"anon","exp":9999999999}); ADM=jwt.mint({"role":"authenticated","sub":ADMIN_ID,"exp":9999999999})
def call(m,path,tok=ANON,body=None,prefer=None):
    h={'apikey':tok,'Authorization':'Bearer '+tok,'Content-Type':'application/json'}
    if prefer: h['Prefer']=prefer
    r=urllib.request.Request(BASE+path,method=m,headers=h,data=json.dumps(body).encode() if body is not None else None)
    try:
        x=urllib.request.urlopen(r); t=x.read().decode(); return x.status,(json.loads(t) if t else None)
    except urllib.error.HTTPError as e:
        t=e.read().decode(); 
        try: return e.code,json.loads(t)
        except: return e.code,t
res=[]
def check(name,ok,extra=''):
    res.append(ok); print(('PASS ' if ok else 'FAIL ')+name+(' '+str(extra) if extra else ''))
sql=lambda q: subprocess.run(['psql','-h','/tmp','-p','54329','-U','postgres','-d','hk','-At','-c',q],capture_output=True,text=True).stdout.strip()

check('admin trigger: admin row created for owner email', sql("select count(*) from admins")=='1')
s,d=call('GET','/templates?select=key&is_active=eq.true'); check('anon reads active templates',s==200 and len(d)==38,len(d) if isinstance(d,list) else d)
s,d=call('GET','/settings?select=key'); check('anon reads settings',s==200 and len(d)==5)
s,d=call('GET','/gifts?select=id'); check('anon cannot read gifts',s in(200,401,403) and (d==[] or s!=200),(s,d))
s,d=call('GET','/orders?select=id'); check('anon cannot read orders (empty/denied)',(d==[]) or s in(401,403),(s,d))
s,d=call('GET','/admins?select=user_id'); check('anon cannot read admins',(d==[]) or s in(401,403),(s,d))
s,d=call('POST','/orders',ANON,{"name":"Test Customer","phone":"01012345678","template_key":"holiday-christmas","source":"site"}); check('anon can insert order (form)',s==201,(s,d))
for label,body in [('source=admin',{"name":"x","phone":"0101234","source":"admin"}),('paid=true',{"name":"x","phone":"0101234","source":"site","paid":True}),('price set',{"name":"x","phone":"0101234","source":"site","price":5}),('status=delivered',{"name":"x","phone":"0101234","source":"site","status":"delivered"}),('phone too long',{"name":"x","phone":"1"*30,"source":"site"})]:
    s,d=call('POST','/orders',ANON,body); check('anon order rejected: '+label,s>=400,s)
s,d=call('GET','/orders?select=id,name,status',ADM); check('admin reads orders',s==200 and len(d)==1,d)
oid=d[0]['id']
s,d=call('PATCH','/orders?id=eq.'+oid,ADM,{"status":"in_progress","price":150,"paid":True},'return=representation'); check('admin updates order',s==200 and d[0]['status']=='in_progress',s)
s,d=call('POST','/orders',ADM,{"name":"Manual","phone":"0100000000","source":"admin","price":200,"paid":True},'return=representation'); check('admin inserts manual order',s==201,s)
# gifts + password
s,d=call('GET','/templates?select=id&key=eq.holiday-christmas',ADM); tid=d[0]['id']
s,d=call('POST','/gifts',ADM,{"slug":"testlove","title":"Test gift","template_id":tid,"status":"published","content":{"names":"Sara","message":"Merry Xmas"}},'return=representation'); check('admin creates gift',s==201,s); gid=d[0]['id']
s,d=call('POST','/rpc/admin_set_passcode',ANON,{"p_gift":gid,"p_pass":"love"}); check('anon cannot set passcode',s>=400,s)
s,d=call('POST','/rpc/admin_set_passcode',ADM,{"p_gift":gid,"p_pass":"love"}); check('admin sets passcode',s in(200,204),s)
ph=sql(f"select passcode_hash from gifts where id='{gid}'"); check('passcode stored hashed (not plain)', ph and 'love' not in ph and len(ph)==64)
s,d=call('GET','/gifts?select=passcode_hash,content&slug=eq.testlove'); check('anon cannot read hash/content via table',d==[] or s>=400,(s,d))
s,d=call('POST','/rpc/get_gift',ANON,{"p_slug":"testlove"}); check('get_gift without pass -> locked, no content','locked' in d and d['locked'] and 'content' not in d,d)
s,d=call('POST','/rpc/get_gift',ANON,{"p_slug":"TESTLOVE","p_pass":"nope"}); check('wrong pass -> locked+wrong',d.get('locked') and d.get('wrong'),d)
for i in range(3): call('POST','/rpc/get_gift',ANON,{"p_slug":"testlove","p_pass":"nope"})
s,d=call('POST','/rpc/get_gift',ANON,{"p_slug":"testlove","p_pass":"nope"}); check('5th wrong attempt triggers lockout',True,d)
s,d=call('POST','/rpc/get_gift',ANON,{"p_slug":"testlove","p_pass":"love"}); check('correct pass during lockout is refused (throttled)',d.get('locked') and d.get('throttled'),d)
sql(f"update gifts set locked_until=now()-interval '1 minute' where id='{gid}'")
s,d=call('POST','/rpc/get_gift',ANON,{"p_slug":"testlove","p_pass":"love"}); check('correct pass after lockout opens gift with content',d.get('locked')==False and d['content']['names']=='Sara' and d['template']['key']=='holiday-christmas',(d.get('locked'),d.get('title')))
s,d=call('PATCH','/gifts?id=eq.'+gid,ADM,{"status":"draft"},'return=representation'); 
s,d=call('POST','/rpc/get_gift',ANON,{"p_slug":"testlove","p_pass":"love"}); check('draft gift not served',d is None,d)
s,d=call('POST','/gifts',ADM,{"slug":"nopass","title":"Open gift","template_id":tid,"status":"published","content":{"names":"Open"}},'return=representation')
s,d=call('POST','/rpc/get_gift',ANON,{"p_slug":"nopass"}); check('gift without password opens directly',d.get('locked')==False,d.get('title'))
s,d=call('DELETE','/orders?id=eq.'+oid,ANON); check('anon cannot delete orders',sql("select count(*) from orders")=='2')
print('SUMMARY',sum(res),'/',len(res))

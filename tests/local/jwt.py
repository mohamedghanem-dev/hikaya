import hmac,hashlib,base64,json,sys,time
SECRET=b"local-test-secret-local-test-secret-123456"
def b(x): return base64.urlsafe_b64encode(x).rstrip(b'=')
def mint(claims):
    h=b(json.dumps({"alg":"HS256","typ":"JWT"}).encode()); p=b(json.dumps(claims).encode())
    s=b(hmac.new(SECRET,h+b'.'+p,hashlib.sha256).digest()); return (h+b'.'+p+b'.'+s).decode()
if __name__=='__main__':
    kind=sys.argv[1]; exp=int(time.time())+86400*2
    if kind=='anon': print(mint({"role":"anon","iss":"supabase","exp":exp}))
    else: print(mint({"role":"authenticated","sub":sys.argv[2],"aud":"authenticated","email":"mohamedghanemfs99@gmail.com","exp":exp}))

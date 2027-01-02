"""Private interactive, no-network preview using the actual transfer logic and fake accounts."""
import base64,hashlib,mimetypes,re
from pathlib import Path
root=Path(__file__).resolve().parents[1]
html=(root/"index.html").read_text()
assets={}
for p in (root/"assets").iterdir():
    if p.suffix in {".svg",".png",".woff2"}:
        mime="font/woff2" if p.suffix==".woff2" else mimetypes.guess_type(p)[0]
        assets["assets/"+p.name]="data:"+mime+";base64,"+base64.b64encode(p.read_bytes()).decode()
def embed(s):
    for k,v in assets.items():s=s.replace(k,v)
    return s
html=embed(html)
html=re.sub(r'<link rel="stylesheet" href="([^"]+)" />',lambda m:"<style>"+embed((root/m.group(1)).read_text())+"</style>",html)
html=re.sub(r'<link rel="manifest"[^>]*>',"",html)
hashes=[]
def script(s):
    s=embed(s)
    for k in ["orbit-guest-v3","orbit-v2","orbit-theme","orbit-palette","orbit-glass","orbit-language","orbit-tv","orbit-mv","orbit-sleep-shape"]:
        s=s.replace(k,"orbita-transfer-demo-"+k)
    s=s.replace("</script","<\\/script")
    hashes.append("'sha256-"+base64.b64encode(hashlib.sha256(s.encode()).digest()).decode()+"'")
    return "<script>"+s+"</script>"
config="""window.FB_CONFIG={projectId:'orbita-local-simulation'};
window.ORBITA_CLOUD_AGE_NOTICE_ENABLED=false;
let demoAccountChoice='newA';
const demoDate=(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')})();
const demoGuest={tasks:{[demoDate]:[{id:1,t:'Прочитать главу',c:1,d:true},{id:2,t:'Прогулка',c:2,d:false}]},habits:[{id:3,n:'Читать книгу',daily:10,unit:'стр.',start:demoDate}],hab:{['3|'+demoDate]:1},habQty:{['3|'+demoDate]:10},goals:[{id:4,t:'Прочитать 300 страниц',p:0,d:false,criteria:{mode:'mixed',items:[{mode:'quantity',source:3,start:demoDate,target:300,unit:'стр.'}]},due:'2099-12-31'}],notes:{[demoDate]:'Моя гостевая заметка'},sleep:{[demoDate]:8},water:{[demoDate]:500},mood:{[demoDate]:3},id:100,ts:1};
try{if(!localStorage.getItem('orbit-guest-v3'))localStorage.setItem('orbit-guest-v3',JSON.stringify(demoGuest));}catch{}
document.addEventListener('change',e=>{if(e.target.id==='demoAccount')demoAccountChoice=e.target.value});"""
mock="""async function fbInit() {
  const auth={currentUser:null};
  const records=new Map([['users/existingB',{json:JSON.stringify({tasks:{[demoDate]:[{id:1,t:'Личный план аккаунта Б',c:0,d:false}]},habits:[],hab:{},notes:{[demoDate]:'Заметка аккаунта Б'},mood:{},id:100,ts:1}),ts:1}]]);
  const seen=new Set(['existingB']),listeners=new Set();
  const snapshot=ref=>({exists:()=>records.has(ref),data:()=>records.get(ref),metadata:{fromCache:false,hasPendingWrites:false}});
  const notify=ref=>{for(const l of listeners)if(l.ref===ref)queueMicrotask(()=>l.cb(snapshot(ref)));};
  fb={auth,db:{},Au:{
    GoogleAuthProvider:class{setCustomParameters(){}},
    signInWithPopup:async()=>{
      const uid=demoAccountChoice,isNew=!seen.has(uid);seen.add(uid);
      const next={uid,email:uid+'@example.test',displayName:uid==='existingB'?'Аккаунт Б':uid==='newA'?'Аккаунт А':'Аккаунт В'};
      auth.currentUser=next;changeProfile(next);return {user:next,isNew};
    },
    getAdditionalUserInfo:r=>({isNewUser:r.isNew}),
    signOut:async()=>{auth.currentUser=null;changeProfile(null);}
  },F:{
    doc:(_,c,uid)=>c+'/'+uid,
    onSnapshot:(ref,opts,cb)=>{const l={ref,cb};listeners.add(l);queueMicrotask(()=>cb(snapshot(ref)));return()=>listeners.delete(l);},
    runTransaction:async(_,fn)=>{let write;await fn({get:async ref=>snapshot(ref),set:(ref,data)=>{write={ref,data};}});if(write){records.set(write.ref,write.data);notify(write.ref);}}
  }};
  changeProfile(null);view='profile';render();
}"""
def read(m):
    name=m.group(1)
    if name=="config.js":return script(config)
    s=(root/name).read_text()
    if name=="sync.js":
        begin=s.index("async function fbInit() {")
        end=s.index("async function signIn(",begin)
        s=s[:begin]+mock+"\n"+s[end:]
        s=s.replace('const google = `<button','const google = `<label class="mu">Демонстрационный аккаунт<select id="demoAccount"><option value="newA" ${demoAccountChoice==="newA"?"selected":""}>А (сначала новый)</option><option value="existingB" ${demoAccountChoice==="existingB"?"selected":""}>Б (уже существует)</option><option value="newC" ${demoAccountChoice==="newC"?"selected":""}>В (сначала новый)</option></select></label><button')
    if name=="app.js":s=re.sub(r'if \("serviceWorker" in navigator && location.protocol != "file:"\)\s*navigator.serviceWorker.register\("sw.js"\).catch\(\(\) => \{\}\);','// No service worker in offline demo.',s)
    if name=="i18n.js":s=s.replace('let orbitLanguage = "en"','let orbitLanguage = "ru"')
    if name=="theme.js":s=s.replace('return t == "dark" || t == "light" ? t : "auto";','return t == "dark" || t == "light" ? t : "dark";')
    return script(s)
html=re.sub(r'<script src="([^"]+)"></script>',read,html)
html=html.replace("</head>",'<style>#app::before{content:"ORB ITA · ДЕМО РЕГИСТРАЦИИ · тестовые аккаунты, без сети";display:block;padding:6px 16px;text-align:center;font:600 10px/1.5 sans-serif;letter-spacing:.04em;color:var(--mu);background:var(--sf);border-bottom:1px solid var(--bd)}#demoAccount{margin-top:8px;max-width:300px}</style></head>'.replace('ORB ITA','ORBITA'))
html=html.replace("</body>",script("document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(a&&!a.href.startsWith('blob:'))e.preventDefault();},true);")+"</body>")
csp="default-src 'none'; script-src "+" ".join(hashes)+"; style-src 'unsafe-inline'; font-src data:; img-src data:; connect-src 'none'; frame-src 'none'; worker-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"
html=re.sub(r'<meta http-equiv="Content-Security-Policy" content="[^"]*" />',f'<meta http-equiv="Content-Security-Policy" content="{csp}" />',html)
assert len(hashes)==len(re.findall(r'<script>(.*?)</script>',html,re.S))
for s in re.findall(r'<script>(.*?)</script>',html,re.S):assert "'sha256-"+base64.b64encode(hashlib.sha256(s.encode()).digest()).decode()+"'" in hashes
out=root.parent/"Orbita-Guest-Transfer-preview.html";out.write_text(html);print(out)

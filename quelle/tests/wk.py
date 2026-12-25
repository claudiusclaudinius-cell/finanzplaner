# WebKitGTK (gleiche Engine-Familie wie Safari) über WebDriver
import json,subprocess,time,urllib.request,base64,sys
P=subprocess.Popen(['xvfb-run','-a','WebKitWebDriver','--port=4455'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(3)
srv=subprocess.Popen(['python3','-m','http.server','8140','-d','/tmp/t/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
def c(m,u,b=None):
    r=urllib.request.Request('http://127.0.0.1:4455'+u,data=None if b is None else json.dumps(b).encode(),method=m,headers={'content-type':'application/json'})
    try:return json.load(urllib.request.build_opener(urllib.request.ProxyHandler({})).open(r,timeout=40))['value']
    except urllib.error.HTTPError as e: raise SystemExit(e.read().decode()[:600])
try:
    s=c('POST','/session',{'capabilities':{'alwaysMatch':{'webkitgtk:browserOptions':{'binary':'/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser','args':['--automation']}}}});u='/session/'+s['sessionId'];print(s['capabilities'].get('browserVersion'))
    js=lambda x:c('POST',u+'/execute/sync',{'script':x,'args':[]})
    def shot(n):open(f'/tmp/t/W-{n}.png','wb').write(base64.b64decode(c('GET',u+'/screenshot')))
    c('POST',u+'/window/rect',{'width':430,'height':880})
    for name,url in [('web','http://localhost:8140/'),('datei','file:///mnt/project-files/finanzplaner/Finanzplaner.html')]:
        c('POST',u+'/url',{'url':url});time.sleep(1)
        js("window.E=[];addEventListener('error',e=>E.push(e.message));addEventListener('unhandledrejection',e=>E.push(String(e.reason)))")
        print(name,js("return [isSecureContext,!!crypto.subtle,typeof CompressionStream,document.fonts.size,!!navigator.serviceWorker]"))
        js("document.querySelector('[data-k=demo-an]').click()");time.sleep(2.5);shot(name+'-monat')
        js("demo=false;save();document.querySelector('[data-k=h-m-restaurant]').click()");time.sleep(1);shot(name+'-auf')
        for t in ['planung','buchungen','verlauf','einstellungen']:
            js("document.querySelector('[data-k=tab-mehr]').click()");time.sleep(.7)
            if t=='planung':shot(name+'-menu')
            js(f"document.querySelector('[data-k=nav-{t}]').click()");time.sleep(2.2);shot(name+'-'+t)
        n=js("return S.tx.length");c('POST',u+'/refresh',{});time.sleep(1);print('nach Neuladen',n,js("return S.tx.length"),'Fehler',js("return window.E||[]"),'Breite',js("return [document.documentElement.scrollWidth,innerWidth]"))
        if name=='web':
            js("window.R=0;(async()=>{const pw=newPassword(),k=await keysOf(pw);const t='x'.repeat(200000);R=(await unseal(k,await seal(k,t)))===t&&k.id.length})().catch(e=>R=String(e))");time.sleep(2);print('Verschlüsselung',js("return R"))
finally:
    P.terminate();srv.terminate();subprocess.run(['pkill','-P',str(P.pid)])

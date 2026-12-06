"""Contrôle de contraste (WCAG AA, 4,5:1) sur le rendu réel : texte masqué, fond échantillonné sous chaque élément, comparé à sa couleur."""
import os, io, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
LIM = 4.5
def lum(c):
    f = lambda v: (v/255/12.92) if v/255 <= .03928 else (((v/255)+.055)/1.055)**2.4
    return .2126*f(c[0]) + .7152*f(c[1]) + .0722*f(c[2])
JS = """() => { const out=[]; const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 let n; while(n=w.nextNode()){ const t=n.nodeValue.trim(); if(!t) continue; const el=n.parentElement; if(!el||el.closest('#links,script,style')) continue;
  const cs=getComputedStyle(el); if(cs.visibility==='hidden'||cs.display==='none'||+cs.opacity===0) continue;
  const r=document.createRange(); r.selectNodeContents(n); const b=r.getBoundingClientRect(); if(b.width<4||b.height<4||b.bottom<0||b.right<0||b.top>innerHeight||b.left>innerWidth) continue;
  let col=cs.color; if(el instanceof SVGElement){ col=cs.fill&&cs.fill.startsWith('rgb')?cs.fill:cs.color; } let op=1; for(let e=el;e&&e!==document.body;e=e.parentElement){ op*=+getComputedStyle(e).opacity; if(e instanceof SVGElement){ const fo=+getComputedStyle(e).fillOpacity; if(!isNaN(fo)) op*=fo; } } const m=col.match(/[\\d.]+/g).map(Number); const a=m[3]===undefined?1:m[3]; if(a<.5) continue;
  const path=(el.id?'#'+el.id:'')+'.'+[...el.classList].join('.'); out.push({t:t.slice(0,28),op:op,c:m.slice(0,3),x:b.left,y:b.top,w:b.width,h:b.height,fs:parseFloat(cs.fontSize),sel:el.tagName.toLowerCase()+path+' < '+(el.closest('#side')?'side':el.closest('#bot')?'bot':el.closest('#top')?'top':el.closest('#modal')?'modal':el.closest('#cons')?'cons':el.closest('#map')?'map':'app')});
 } return out; }"""
def audit(pg, name):
    items = pg.evaluate(JS)
    if pg.evaluate("!!document.querySelector('#modal .modal')"): items = [i for i in items if i['sel'].endswith('< modal')]  # sous une fenêtre, le reste est assombri
    pg.add_style_tag(content="#app *,#modal *{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important}text,tspan{fill:transparent!important}")
    pg.wait_for_timeout(150)
    im = Image.open(io.BytesIO(pg.screenshot())).convert("RGB")
    pg.evaluate("document.querySelectorAll('style').forEach(s=>{if(s.textContent.startsWith('#app *,#modal *{color:transparent'))s.remove()})")
    bad = []
    for it in items:
        x0,y0,x1,y1 = int(max(0,it['x'])), int(max(0,it['y'])), int(min(im.width,it['x']+it['w'])), int(min(im.height,it['y']+it['h']))
        if x1<=x0 or y1<=y0: continue
        px = sorted(lum(p) for p in im.crop((x0,y0,x1,y1)).getdata())  # noqa
        tl0 = lum(it['c']); lo, hi = px[len(px)//2], px[int(len(px)*.95)-1 if len(px)>20 else -1]
        # pire fond pour le texte : plus proche de la luminance du texte
        bg = px[int(len(px)*.85)] if tl0 > .18 else px[len(px)//2]
        tl = tl0*it['op'] + bg*(1-it['op'])  # opacité cumulée des ancêtres
        r = (max(tl,bg)+.05)/(min(tl,bg)+.05)
        if r < LIM and not it['sel'].endswith('< map'): bad.append((round(r,2), it['sel'], it['t'], round(it['fs'])))
    print(f"[{name}] {len(items)} textes, {len(bad)} sous {LIM}:1")
    seen = {}
    for r, sel, t, fs in sorted(bad):
        k = sel
        if seen.get(k,0) >= 2: continue
        seen[k] = seen.get(k,0)+1; print("   ", r, sel, repr(t), f"{fs}px")
    return len(bad), len(items)
if __name__ == "__main__":
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.getenv("SECTOR_CHROMIUM")); pg = b.new_page(viewport={"width":1440,"height":900})
        pg.goto(Path("/tmp/ui/game/index.html").as_uri()); pg.get_by_role("button",name="Lancer la partie",exact=True).click()
        ev = pg.evaluate
        for i in range(10): ev("endTurn()"); ev("closeReport()")
        tot = [0,0]
        def run(name, js):
            ev(js); pg.wait_for_timeout(250); a,n = audit(pg, name); tot[0]+=a; tot[1]+=n
        run("carte + secteur + recrutement", "UI.tab='sector'; UI.deckOpen=true; render()")
        run("onglet gangs", "UI.tab='gangs'; render()")
        run("onglet recherche", "UI.tab='tree'; render()")
        run("rapport", "endTurn()")
        ev("closeReport()")
        run("fiche de gang", "(myGangs()[0]&&openGang(myGangs()[0].id))")
        ev("closeGang()")
        run("arsenal", "UI.arsOpen=true; render()"); ev("UI.arsOpen=false; render()")
        run("économie", "UI.ecoOpen=true; render()"); ev("UI.ecoOpen=false; render()")
        run("escouades", "UI.sqOpen=true; render()"); ev("UI.sqOpen=false; render()")
        print(f"TOTAL : {tot[0]} sous le seuil sur {tot[1]} textes")
        sys.exit(1 if tot[0] > int(os.getenv('CONTRAST_MAX','0')) else 0)

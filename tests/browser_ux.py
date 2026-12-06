"""UX : configuration conservée, durée conditionnelle, Échap, ciblage persistant, capacité de recrutement, autosave."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv("SECTOR_CHROMIUM")); ctx=b.new_context(viewport={"width":1366,"height":768},offline=True); pg=ctx.new_page()
    errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(Path("/tmp/ui/game/index.html").as_uri())
    ev=lambda s: pg.evaluate(s)
    # durée : visible seulement en mode chronométré
    pg.select_option("#s_m","kill"); assert not ev("$('s_trow').offsetParent"), "durée masquée en Tuez-les tous"
    pg.select_option("#s_m","greed"); assert ev("!!$('s_trow').offsetParent")
    # la configuration survit à l'ouverture de Règles et de Sauvegardes
    pg.select_option("#s_d","3"); pg.select_option("#s_map","square"); pg.fill("#s_name","Zed"); pg.select_option("#s_t","80")
    pg.locator('input[name=overlord]').nth(2).check()
    pg.get_by_role("button",name="Règles",exact=True).click(); ev("UI.helpOpen=false; render()")
    pg.get_by_role("button",name="Sauvegardes…").click()
    pg.keyboard.press("Escape"); assert not ev("!!UI.svOpen"), "Échap ferme Sauvegardes"
    assert ev("$('s_d').value")=="3" and ev("$('s_map').value")=="square" and ev("$('s_name').value")=="Zed" and ev("$('s_t').value")=="80" and ev("$('s_m').value")=="greed"
    assert ev("document.querySelector('input[name=overlord]:checked').value")=="2"
    # bouton de lancement atteignable sans défilement de page à 1366x768
    box=pg.get_by_role("button",name="Lancer la partie",exact=True).bounding_box(); assert box["y"]+box["height"]<=768, box
    pg.get_by_role("button",name="Lancer la partie",exact=True).click()
    # ciblage : un clic invalide ne quitte pas le mode déplacement
    gid=ev("myGangs().find(g=>!g.isNew)?.id ?? myGangs()[0].id")
    ev(f"UI.gsel={gid}; UI.gpop={gid}; UI.move=true; render()")
    far=ev(f"(function(){{const g=G.gangs[{gid}];for(let l=0;l<G.sec.length;l++) if(cheb(g.loc,l)>moveRange(g)) return l; return -1;}})()")
    if far>=0:
        ev(f"clickCell({far})"); assert ev("UI.move")==True and "invalide" in ev("UI.note")
    pg.keyboard.press("Escape"); assert ev("UI.move")==False
    # recrutement : capacité affichée
    ev("UI.deckOpen=true; render()"); assert "Emplacements" in ev("document.getElementById('recruitment-panel').innerText")
    # autosave : échec visible, date écrite avec la sauvegarde
    ev("(function(){window._si=Storage.prototype.setItem; Storage.prototype.setItem=function(){throw new Error('quota')}; save(); })()")
    assert ev("UI.saveFail")==True; ev("render()"); assert "Autosave impossible" in ev("document.getElementById('top').innerText")
    ev("Storage.prototype.setItem=window._si; save()"); assert ev("UI.saveFail")==False
    assert abs(ev("JSON.parse(localStorage.getItem('co_save')).at")-ev("Date.now()"))<5000
    assert not errs, errs
    print("UX : configuration, Échap, ciblage, capacité, autosave OK")

# ---- lot B : écrans retouchés ----
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv("SECTOR_CHROMIUM")); ctx=b.new_context(viewport={"width":1440,"height":1000},offline=True); pg=ctx.new_page()
    errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(Path("/tmp/ui/game/index.html").as_uri()); pg.get_by_role("button",name="Lancer la partie",exact=True).click()
    ev=lambda s: pg.evaluate(s)
    ev("UI.deckOpen=true; render()")
    txt=ev("document.getElementById('recruitment-panel').innerText"); assert "à l'embauche" in txt and "Fur." in txt and "Statistiques des candidats" not in txt
    for tab in ("b","g"):
        ev(f"UI.ecoOpen=true; UI.ecoTab='{tab}'; render()"); assert "Économie" in ev("$('modal').innerText"); ev("UI.ecoOpen=false; render()")
    ev("UI.vehOpen=true; render()"); assert "net prévu après achat" in ev("$('modal').innerText"); ev("UI.vehOpen=false; render()")
    for i in range(4):
        ev("endTurn()")
        rep=ev("$('modal').innerText"); assert "Rapport" in rep and "Cash" in rep and "Ordre de résolution" in rep
        ev("closeReport()")
        assert not ev("!!UI.advOpen"), "plus de seconde fenêtre de conseils après le rapport"
    # escouades : tris, filtre, retour
    ev("UI.sqOpen=true; render()")
    for k in ("force","sec","order","kills"): ev(f"UI.sqSort='{k}'; render()"); assert "Escouade" not in "" and ev("!!$('modal').innerText")
    ev("UI.sqIdle=true; render()"); ev("UI.sqIdle=false; render()")
    gid=ev("myGangs()[0].id"); ev("UI.sqOpen=true; render()"); ev(f"sqOpenGang({gid})"); assert not ev("!!UI.sqOpen") and ev("!!UI.gpop")
    ev("closeGang()"); assert ev("!!UI.sqOpen"), "retour à la liste des escouades"
    ev("UI.sqOpen=false; render()")
    # fiche : groupes d'ordres + ordre prévu
    ev(f"openGang({gid})"); t=ev("document.body.innerText").upper(); assert "TERRAIN" in t and "ORDRE PRÉVU" in t and "SOUTIEN" in t and "RENSEIGNEMENT ET OPÉRATIONS" in t
    # minicarte élargie
    ev("UI.mm2=true; render()"); ev("UI.mm2=false; render()")
    assert not errs, errs
    print("UX lot B : recrutement, économie, machines, rapport, escouades, fiche, minicarte OK")

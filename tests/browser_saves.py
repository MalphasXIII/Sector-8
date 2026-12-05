"""Sauvegardes : emplacements nommés, chargement avec confirmation, export, import, écran de démarrage."""
import os, json
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv("SECTOR_CHROMIUM")); ctx=b.new_context(viewport={"width":1440,"height":1000},offline=True,accept_downloads=True); pg=ctx.new_page()
    errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(Path("/tmp/ui/game/index.html").as_uri()); pg.get_by_role("button",name="Lancer la partie",exact=True).click()
    ev=lambda s: pg.evaluate(s)
    t0=ev("G.turn")
    pg.get_by_role("button",name="Sauvegardes",exact=True).click()
    pg.fill("#sv_name","Avant l'assaut"); pg.get_by_role("button",name="Sauvegarder la partie").click()
    for i in range(3): ev("endTurn()"); ev("UI.report=null; render()")
    t1=ev("G.turn"); assert t1==t0+3
    ev("UI.svOpen=true; render()")
    pg.get_by_role("button",name="Sauvegarder la partie").click()
    # charger le 1er emplacement (le plus ancien = dernier de la liste) avec confirmation
    ids=ev("svIndex().map(x=>x.id+'|'+x.name+'|'+x.turn)"); assert len(ids)==2
    old=[x for x in ids if "Avant" in x][0].split("|")[0]
    ev(f"svLoad('{old}')"); assert ev("G.turn")==3 and ev("UI.svConfirm")=="load:"+old, "le 1er clic ne fait que demander confirmation"
    ev(f"svLoad('{old}')"); assert ev("G.turn")==0 and not ev("!!UI.svOpen")
    # export / import
    with pg.expect_download() as d:
        ev(f"svExport('{old}')")
    path=d.value.path(); txt=open(path).read(); assert len(txt)>1000
    ev("UI.svOpen=true; render()")
    pg.set_input_files("#sv_file", path); pg.wait_for_timeout(300)
    assert len(ev("svIndex()"))==3
    pg.set_input_files("#sv_file", {"name":"x.json","mimeType":"application/json","buffer":b'{"a":1}'}); pg.wait_for_timeout(300); assert "pas une sauvegarde" in ev("UI.svMsg.t")
    # écran de démarrage
    pg.reload(); assert pg.get_by_role("button",name="Sauvegardes…").count()==1
    pg.get_by_role("button",name="Sauvegardes…").click()
    nm=ev("svIndex()[0].id"); ev(f"svLoad('{nm}')"); assert ev("!UI.setup")
    assert errs==[], errs
    print("Sauvegardes : emplacements, confirmation, export, import et démarrage OK")

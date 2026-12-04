import os
from pathlib import Path
from playwright.sync_api import sync_playwright
import json

root = Path(__file__).resolve().parents[1]
url = (root / "game/index.html").as_uri()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("SECTOR_CHROMIUM"))
    context = browser.new_context(viewport={"width":1440,"height":1000}, offline=True)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    for faction in range(6):
        page.goto(url)
        assert page.locator(".operative").count() == 6
        if faction == 0:
            page.screenshot(path="/tmp/sector-setup.png")
        page.locator(f'input[name=overlord][value="{faction}"]').check()
        page.select_option("#s_map","square" if faction % 2 else "cairo")
        page.get_by_role("button", name="Lancer la partie", exact=True).click()
        assert page.evaluate("G.factions[0]") == faction
        assert page.locator(".district-key span").count() == 5
        assert page.locator("#side .district").count() == 1
        assert page.evaluate("DISTRICTS.every(d=>SPR['district_'+d.art])")
        assert page.evaluate("document.fonts.ready.then(() => document.fonts.check('600 18px Barlow'))")
        compact_height = page.locator(".mapw").bounding_box()["height"]
        page.locator('#bot button[aria-expanded="false"]').click()
        assert page.locator(".qc").count() == 3
        assert page.locator(".mapw").bounding_box()["height"] <= compact_height  # le panneau se superpose à la carte
        if faction == 0:
            page.locator(".recruit-details summary").click()
            assert page.locator(".recruit-details .sg").first.is_visible()
            page.screenshot(path="/tmp/sector-deck.png")
        page.get_by_role("button", name="Réduire").click()
        assert page.locator(".qc").count() == 0
        assert abs(page.locator(".mapw").bounding_box()["height"]-compact_height) < 1
        if faction in (0,1):
            page.screenshot(path=f"/tmp/sector-map-{faction}.png")
        for tab in ["gangs","arsenal","tree","rank","log"]:
            page.evaluate("(t)=>{UI.tab=t;render();}",tab)
            assert page.locator("#side").inner_text()
        page.get_by_role("button",name="Gang inactif suivant",exact=True).click()
        page.evaluate("endTurn()")
        assert page.evaluate("G.turn") == 1
        page.reload()
        page.get_by_role("button", name="Reprendre la partie sauvegardée").click()
        assert page.evaluate("G.turn") == 1
        assert page.evaluate("G.factions[0]") == faction
    page.evaluate("""() => {
      const data = JSON.parse(localStorage.getItem('co_save'));
      delete data.G.factions;
      data.G.sec.forEach(s => delete s.district);
      localStorage.setItem('co_save',JSON.stringify(data));
    }""")
    page.reload()
    page.get_by_role("button", name="Reprendre la partie sauvegardée").click()
    assert page.locator(".district-key").count() == 0
    page.evaluate("endTurn()")
    assert page.evaluate("G.turn") == 2
    assert "Rapport" in page.locator("#modal").inner_text()
    page.evaluate("G.alive.fill(false,1); checkVictory(G); render()")
    assert "VOUS RÉGNEZ SUR LES RUINES" in page.locator("#modal").inner_text()
    page.evaluate("G.over=null; G.alive[0]=false; checkVictory(G); render()")
    assert "VOUS ÊTES MORT" in page.locator("#modal").inner_text()
    page.set_viewport_size({"width":390,"height":844})
    page.goto(url)
    page.get_by_role("button",name="Lancer la partie",exact=True).click()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.locator('#bot button[aria-expanded="false"]').click()
    assert page.locator(".qc").count() == 3
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not errors, errors
    print("Chromium hors ligne : six factions, deux cartes, onglets, tours et sauvegardes modernes et anciennes OK")

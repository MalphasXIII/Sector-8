"""Singe d'interface : clics, touches et fins de tour au hasard ; aucune erreur JS, jamais de cash non fini ni d'objet porté sans le niveau tech."""
import os, random, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

url = (Path(__file__).resolve().parents[1] / "game/index.html").as_uri()
STEPS = int(os.getenv("MONKEY_STEPS", "150"))
SKIP = ("Nouvelle partie", "Quitter", "Abandonner")
CHECK = """() => { if (!G) return null; const bad = [];
  G.cash.forEach((c,i) => { if (!Number.isFinite(c)) bad.push('cash '+i+' '+c); });
  for (const g of gl(G)) { const sl = g.items.map(slotOf); if (new Set(sl).size !== sl.length) bad.push('slot double '+g.kind);
    for (const it of g.items) if (!canUse(g,it)) bad.push('objet interdit '+it+' sur '+g.kind); }
  return bad; }"""
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("SECTOR_CHROMIUM"))
    problems = []
    for seed, faction in [(1, 0), (2, 3), (3, 5)]:
        rnd = random.Random(seed)
        page = browser.new_context(viewport={"width":1500,"height":950}, offline=True).new_page()
        page.on("pageerror", lambda e: problems.append("pageerror: " + str(e)))
        page.on("console", lambda m: problems.append("console: " + m.text) if m.type == "error" else None)
        page.goto(url)
        page.locator(f'input[name=overlord][value="{faction}"]').check()
        page.select_option("#s_map", "cairo" if seed % 2 else "square")
        page.get_by_role("button", name="Lancer la partie", exact=True).click()
        for step in range(STEPS):
            r = rnd.random()
            try:
                if r < 0.04: page.evaluate("endTurn()")
                elif r < 0.10: page.keyboard.press(rnd.choice(["Escape", "Enter", "Tab", "ArrowLeft", "ArrowRight", "Space"]))
                elif r < 0.14: page.evaluate("G.cash[me()] += 300; for (const k of Object.keys(ITEMS)) if (Math.random() < .3) G.researched[me()].add(k); render()")
                else:
                    t = page.evaluate("""(pick) => {
                      const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && b.bottom > 0 && b.top < innerHeight && b.right > 0 && b.left < innerWidth && getComputedStyle(e).visibility !== 'hidden'; };
                      const els = [...document.querySelectorAll('#app button:not([disabled]), #modal button:not([disabled]), #app .t, #app .cell, #app select')].filter(vis);
                      if (!els.length) return null;
                      const e = els[Math.floor(pick * els.length)], b = e.getBoundingClientRect(), label = (e.textContent || '').trim().slice(0, 40);
                      if (e.tagName === 'SELECT'){ const o = [...e.options]; if (o.length){ e.value = o[Math.floor(Math.random() * o.length)].value; e.dispatchEvent(new Event('change', {bubbles:true})); } return {sel:true, label}; }
                      return {x: b.left + b.width / 2, y: b.top + b.height / 2, label};
                    }""", rnd.random())
                    if t and not t.get("sel") and not any(sk in t["label"] for sk in SKIP): page.mouse.click(t["x"], t["y"])
            except Exception as ex:
                if "Timeout" not in str(ex) and "detached" not in str(ex) and "not attached" not in str(ex): problems.append(f"action {step}: {str(ex)[:120]}")
            bad = page.evaluate(CHECK)
            if bad: problems.append(f"graine {seed} pas {step}: {bad}"); break
        page.close()
    browser.close()
if problems:
    print("\n".join(problems[:20])); sys.exit(1)
print(f"Singe d'interface : 3 parties, {STEPS} actions chacune, aucune erreur")

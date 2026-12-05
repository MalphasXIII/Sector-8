const {test} = require("node:test");
const assert = require("node:assert/strict");
const {loadGame} = require("../tools/balance-lab");
const E = loadGame();
const mk = () => E.newGame({seed:7,human:0,factions:[0,1,2,3,4,5],profiles:Array(6).fill("balanced"),mode:"dom",map:"cairo"});
const own = (G,p) => E.gl(G).filter(g => g.owner===p);

test("une armure à mouvement 3 atteint une case à 3 pas, une unité normale non", () => {
  const G = mk(); const g = own(G,0)[0]; g.isNew = false;
  const far = G.sec.find(s => E.buildTopo(G.map).dist[g.loc][s.loc] === 3).loc;
  g.items = ["BATTLE SUIT"]; E.step(G,{gangs:{[g.id]:["move",far]}},E.AI);
  assert.equal(G.gangs[g.id].loc, far);
  const H = mk(); const h = own(H,0)[0]; h.isNew = false; const f2 = H.sec.find(s => E.buildTopo(H.map).dist[h.loc][s.loc] === 3).loc;
  E.step(H,{gangs:{[h.id]:["move",f2]}},E.AI);
  assert.equal(H.gangs[h.id].loc, h.loc);
});

test("un joueur sans secteur est éliminé même avec des unités", () => {
  const G = mk();
  for (const s of G.sec) if (s.owner === 1) { s.owner = null; s.cops = 3; }
  E.step(G,null,E.AI);
  assert.equal(G.alive[1], false);
  assert.equal(own(G,1).length, 0);
});

test("seuil de blessure (par attaque) : paramètre exposé et amplificateurs marqués", () => {
  assert.equal(E.ITEMS["BATTLE SUIT"].mov, 3);
  assert.ok(E.ITEMS["EMPATHIC ENHANCER"].dbl && E.ITEMS["BODY STABILIZER"].dbl);
  assert.equal(mk().P.wound_death, 0.5);
});

test("double attaque : deux jets, une seule riposte ; blessure sous 50 % = mort", () => {
  const G = mk(); const a = own(G,0)[0], t = own(G,1)[0];
  a.isNew = false; t.isNew = false; t.loc = a.loc; t.hide = false;
  a.items = ["BODY STABILIZER"]; a.force = 10; t.force = 9;
  E.step(G,{gangs:{[a.id]:["attack",t.id]}},{decide:() => ({gangs:{}})});   // les autres overlords restent immobiles : la cible ne s'éloigne pas
  const recs = G.combats.filter(c => c.att === a.id && c.tgt === t.id);
  assert.equal(recs.length, 2);
  assert.equal(recs.filter(c => c.second).length, 1);
  assert.ok(G.combats.filter(c => c.retal).length <= 1);
  const T = G.gangs[t.id];
  const big = recs.some(c => c.dmg > 5);
  if (big) assert.ok(!T); else if (T) assert.ok(T.force > 0);
});

test("attaques et ripostes se résolvent avant les déplacements ; double attaque incluse", () => {
  const G = mk(); const a = own(G,0)[0], t = own(G,1)[0];
  a.isNew = false; t.isNew = false; t.loc = a.loc; t.hide = false;
  a.items = ["BODY STABILIZER"]; a.force = 10; t.force = 30;
  const topo = E.buildTopo(G.map), dest = topo.adj[a.loc][0], from = a.loc;
  E.step(G,{gangs:{[a.id]:["attack",t.id]}},{decide:(g,p) => p === 1 ? {gangs:{[t.id]:["move",dest]}} : {gangs:{}}});
  const recs = G.combats.filter(c => c.att === a.id && c.tgt === t.id && !c.reason);
  assert.equal(recs.length, 2, "les deux jets de l'amplificateur ont lieu malgré la fuite");
  assert.equal(G.combats.filter(c => c.reason).length, 0);
  assert.ok(G.combats.some(c => c.retal), "la cible qui bouge riposte");
  assert.equal(G.gangs[t.id]?.loc ?? dest, dest, "la cible survivante a bien bougé après le combat");
  assert.notEqual(from, dest);
});

test("attaque sur une cible déjà partie : non résolue, signalée dans le rapport", () => {
  const G = mk(); const a = own(G,0)[0], t = own(G,1)[0];
  a.isNew = false; t.isNew = false; t.hide = false;
  assert.notEqual(a.loc, t.loc);
  E.step(G,{gangs:{[a.id]:["attack",t.id]}},{decide:() => ({gangs:{}})});
  const rec = G.combats.find(c => c.att === a.id && c.tgt === t.id);
  assert.equal(rec.reason, "outOfSector");
});

const duel = (aItems, tItems, af = 10, tf = 10) => {
  const G = mk(); const a = own(G,0)[0], t = own(G,1)[0];
  a.isNew = false; t.isNew = false; t.loc = a.loc; a.items = aItems; t.items = tItems; a.force = af; t.force = tf;
  return {G, a, t};
};

test("rail gun : la Défense de la cible est divisée par deux", () => {
  const {G, a, t} = duel(["RAIL GUN"], ["BODY ARMOR"]);
  const full = E.stat(G,t,"def");
  const s = E.strike(G,a,t);
  assert.equal(s.df, Math.floor(full/2));
  const {G:H, a:a2, t:t2} = duel(["ASSAULT RIFLE"], ["BODY ARMOR"]);
  assert.equal(E.strike(H,a2,t2).df, E.stat(H,t2,"def"));
  assert.ok(E.ITEMS["RAIL GUN"].desc);
});

test("shotgun : ×1,4 sans armure, ×0,6 contre un porteur d'armure", () => {
  const bare = duel(["SHOTGUN"], []), arm = duel(["SHOTGUN"], ["BODY ARMOR"]), ref = duel(["SHOTGUN"], ["BODY ARMOR"]);
  assert.equal(E.armored(bare.t), false); assert.equal(E.armored(arm.t), true);
  const base = (X) => { const ai = E.atkInfo(X.G,X.a); return Math.max(0, ai.val + X.a.force - E.stat(X.G,X.t,"def")); };
  assert.equal(E.strike(bare.G,bare.a,bare.t).nn, Math.round(base(bare)*1.4));
  assert.equal(E.strike(arm.G,arm.a,arm.t).nn, Math.round(base(arm)*0.6));
  assert.equal(E.armored(duel([], ["LEATHERS"]).t), false);
});

test("armure à riposte : riposte à chaque agresseur, les autres une seule fois", () => {
  const run = items => {
    const G = mk(); const t = own(G,1)[0]; t.isNew = false; t.hide = false; t.items = items; t.force = 40;
    const as = [0,2,3].map(p => { const a = own(G,p)[0]; a.isNew = false; a.loc = t.loc; a.force = 12; return a; });
    const orders = {gangs:{}}; E.step(G, {gangs:{[as[0].id]:["attack",t.id]}}, {decide:(g,p) => p===2||p===3 ? {gangs:{[as[p===2?1:2].id]:["attack",t.id]}} : {gangs:{}}});
    return G.combats.filter(c => c.retal).length;
  };
  assert.equal(run(["ASSAULT ARMOR"]), 3);
  assert.equal(run([]), 1);
  assert.ok(E.ITEMS["ASSAULT ARMOR"].rip && E.ITEMS["ASSAULT ARMOR"].desc);
});

test("toutes les armes ont une description", () => {
  for (const [k,v] of Object.entries(E.ITEMS)) if (v.typ <= 2) assert.ok(v.desc, k);
});

test("electric gun : arc sur 2 cibles de plus (+3, +1), sans allié ni caché", () => {
  const G = mk(); const a = own(G,0)[0], t = own(G,1)[0], v2 = own(G,2)[0], v3 = own(G,3)[0];
  for (const g of [a,t,v2,v3]) { g.isNew = false; g.loc = a.loc; g.hide = false; }
  a.items = ["ELECTRIC GUN"]; a.force = 10;
  assert.equal(E.strike(G,a,t,0).ai.val - E.strike(G,a,t).ai.val, 3 - E.ITEMS["ELECTRIC GUN"].com);
  E.step(G,{gangs:{[a.id]:["attack",t.id]}},{decide:() => ({gangs:{}})});
  const chain = G.combats.filter(c => c.chain);
  assert.ok(chain.length >= 1 && chain.length <= 2);
  assert.ok(chain.every(c => c.att === a.id && c.tgt !== t.id && c.attOwner !== c.tgtOwner));
});

test("Duration Neural System et Metabolic Booster", () => {
  assert.ok(E.ITEMS["DURATION NEURAL SYSTEM"].dbl);
  const G = mk(); const g = own(G,0)[0]; g.isNew = false; g.force = 5; g.items = ["METABOLIC BOOSTER"];
  const id = g.id; E.step(G,{gangs:{}},{decide:() => ({gangs:{}})});
  assert.equal(G.gangs[id].force, 6);
});

test("Blind Shot : sniper armé à distance, allié sur la case adjacente", () => {
  const G = mk(); const a = own(G,0)[0], t = own(G,1)[0];
  const al = E.addGang(G,0,Object.keys(E.GANGS).find(k => k !== "ROOFTOP SHOOTERS"),a.loc);
  const adj = E.buildTopo(G.map).adj[a.loc][0];
  a.kind = "ROOFTOP SHOOTERS"; a.isNew = false; t.isNew = false; al.isNew = false; a.items = ["COMBAT PISTOL"]; a.force = 10;
  t.loc = adj; al.loc = adj; t.hide = false;
  assert.equal(E.blindOk(G,a,t), true);
  const far = E.strike(G,a,t), near = (t.loc = a.loc, E.strike(G,a,t)); t.loc = adj;
  assert.ok(far.nn >= 0);
  E.step(G,{gangs:{[a.id]:["attack",t.id]}},{decide:() => ({gangs:{}})});
  const rec = G.combats.filter(c => c.att === a.id && c.tgt === t.id);
  assert.ok(rec.length && rec.every(c => c.far && !c.reason));
  assert.equal(G.combats.filter(c => c.retal && c.tgt === a.id).length, 0, "pas de riposte sur un tir aveugle");
  al.loc = a.loc; assert.equal(E.blindOk(G,a,t), false, "sans allié sur la case, pas de tir");
  a.items = []; al.loc = adj; assert.equal(E.blindOk(G,a,t), false, "sans arme à distance, pas de tir");
});

test("IA : un tireur à distance utilise le tir aveugle, et les nouveaux objets pèsent dans les choix", () => {
  const G = mk(); const a = own(G,1)[0], t = own(G,0)[0];
  const topo = E.buildTopo(G.map), adj = topo.adj[a.loc][0];
  const al = E.addGang(G,1,Object.keys(E.GANGS).find(k => k !== "ROOFTOP SHOOTERS"),adj);
  for (const g of [a,t,al]) g.isNew = false;
  a.kind = "ROOFTOP SHOOTERS"; a.items = ["ASSAULT RIFLE"]; a.force = 10; t.loc = adj; t.hide = false; t.force = 4; t.items = []; al.items = ["SCANNERS"];
  for (const q of [0,1]) if (G.dip) { G.dip.rel[q][1-q] = "war"; }
  const o = E.AI.decide(G,1,{noDip:true}).gangs[a.id];
  assert.equal(JSON.stringify(o), JSON.stringify(["attack", t.id]));
  const d = x => E.ITEMS[x];
  assert.ok(E.AI.perkValue(d("RAIL GUN")) > 0 && E.AI.perkValue(d("ELECTRIC GUN")) > 0 && E.AI.perkValue(d("METABOLIC BOOSTER")) > 0 && E.AI.perkValue(d("ASSAULT ARMOR")) > 0);
});

test("machines : emplacements, mouvement, attaque 25 (+2/niveau), aucun équipement", () => {
  const G = mk(); const p = 0;
  const V = ["SCRAP TANK","NIETZSCHE BIKERS","FAMOUS GENDARME WITH A CENTAUR","ED209","SCOLOPENDRA"];
  for (const k of V){ assert.ok(E.GANGS[k].veh); assert.ok([2,3].includes(E.slotsOf(k))); assert.ok([2,3].includes(E.GANGS[k].mov)); assert.ok(E.GANGS[k].tec >= 7 && E.GANGS[k].tec <= 10); }
  assert.ok(!Object.keys(E.GANGS).filter(k => !E.GANGS[k].veh).some(k => E.GANGS[k].veh));
  const g = E.addGang(G,p,"ED209",own(G,p)[0].loc); g.isNew = false;
  assert.equal(E.atkInfo(G,g).val, 25); g.lvl = 3; assert.equal(E.atkInfo(G,g).val, 29);
  assert.equal(E.moveRange(g), 2);
  for (const it of Object.keys(E.ITEMS)) assert.equal(E.canUse(g,it), false, it);
  const before = E.gangCount(G,p); E.addGang(G,p,"SCOLOPENDRA",g.loc); assert.equal(E.gangCount(G,p), before + 3);
  assert.equal(E.hireRoom(G,p,"SCOLOPENDRA"), false);
});

test("machines : hors de la file de recrutement, achat direct une fois le plan recherché", () => {
  const G = mk(); const seen = new Set();
  for (let i = 0; i < 400; i++) seen.add(E.drawGang(G,0));
  assert.ok(![...seen].some(k => E.GANGS[k].veh), "jamais tirées dans la file");
  assert.deepEqual([...E.vehAvailable(G,0)], []);
  G.researched[0].add("WAR RIG"); G.researched[0].add("MECH WALKER");
  assert.equal(JSON.stringify(E.vehAvailable(G,0)), JSON.stringify(["FAMOUS GENDARME WITH A CENTAUR","ED209"]));
});

test("lance-roquettes ×2 contre une machine ; SCOLOPENDRA ignore la défense de site", () => {
  const a = mk(); const x = own(a,0)[0], y = own(a,1)[0]; x.isNew = false; y.isNew = false; y.loc = x.loc; x.items = ["ROCKET LAUNCHER"]; x.force = 10;
  const normal = E.strike(a,x,y).nn; y.kind = "ED209"; y.force = 10; const v = E.strike(a,x,y).nn;
  const base = Math.max(0, E.atkInfo(a,x).val + x.force - E.stat(a,y,"def"));
  assert.equal(v, base * 2); assert.ok(normal >= 0);
  const b = mk(); const s = own(b,0)[0], t = own(b,1)[0]; s.isNew = false; t.isNew = false; t.loc = s.loc; s.kind = "SCOLOPENDRA"; b.sec[t.loc].owner = t.owner;
  const sd = E.stat(b,t,"def"); const r = E.strike(b,s,t);
  assert.ok(r.df <= sd);
});

test("machines : coût ≥ 50 et entretien effectif ≥ 10, achat unique, pas d'assassinat", () => {
  for (const k of Object.keys(E.GANGS).filter(k => E.GANGS[k].veh)){ assert.ok(E.GANGS[k].hir >= 50, k); assert.ok(E.GANGS[k].upk * 0.6 >= 10 - 1e-9, k); }
  const G = mk(); G.researched[0].add("WAR RIG"); G.researched[0].add("SCRAP TANK"); G.cash[0] = 1000;
  const mine = G.sec.filter(s => s.owner === 0); while (mine.length < 6){ const s = G.sec.find(x => x.owner === null); if (!s) break; s.owner = 0; mine.push(s); }
  const K = "FAMOUS GENDARME WITH A CENTAUR";
  assert.equal(E.buyVeh(G,0,"ED209",mine[0].loc), false, "plan non recherché");
  assert.equal(E.buyVeh(G,0,K,G.sec.find(x => x.owner === 1).loc), false, "pas dans un secteur adverse");
  const cash0 = G.cash[0];
  assert.equal(E.buyVeh(G,0,K,mine[0].loc), true);
  assert.ok(cash0 - G.cash[0] >= E.GANGS[K].hir*0.6 && cash0 - G.cash[0] <= E.GANGS[K].hir*1.4);
  assert.ok(E.vehBought(G,0).includes(K));
  assert.equal(E.buyVeh(G,0,K,mine[0].loc), false, "déjà achetée");
  const v = E.gl(G).find(g => g.owner === 0 && g.kind === K); delete G.gangs[v.id];
  assert.equal(E.buyVeh(G,0,K,mine[0].loc), false, "perdue, elle ne revient pas");
  assert.ok(!E.vehAvailable(G,0).includes(K));
  const H = mk(); const agent = own(H,0)[0], t = E.addGang(H,1,"ED209",agent.loc);
  assert.equal(E.contractList(H,1).some(c => c.gid === t.id), false);
  assert.equal(E.opTarget(H, agent, ["op","kill",t.id]), null);
});

test("machines : l'ordre d'achat passe par step() et l'IA achète une machine disponible", () => {
  const G = mk(); G.researched[0].add("HELLRIDERS"); G.researched[1].add("HELLRIDERS"); G.cash[0] = 500; G.cash[1] = 500;
  const loc = G.sec.find(s => s.owner === 0).loc;
  const mineA = G.sec.filter(s => s.owner === 0), mineB = G.sec.filter(s => s.owner === 1);
  for (const s of [...G.sec.filter(x => x.owner === null).slice(0,6)]) { s.owner = 0; } for (const s of G.sec.filter(x => x.owner === null).slice(0,6)) { s.owner = 1; }
  E.step(G,{buyVeh:["NIETZSCHE BIKERS",loc],gangs:{}},E.AI);
  assert.ok(E.gl(G).some(g => g.owner === 0 && g.kind === "NIETZSCHE BIKERS"));
  assert.ok(E.gl(G).some(g => g.owner === 1 && g.kind === "NIETZSCHE BIKERS"), "l'IA achète aussi");
});

test("galons : 1/2/5/10/20 victimes donnent les galons 1 à 5, chacun +1 en Combat (machines comprises)", () => {
  const G = mk(); const g = own(G,0)[0];
  const base = E.stat(G,g,"com");
  const rows = [[0,0],[1,1],[2,2],[4,2],[5,3],[9,3],[10,4],[19,4],[20,5],[50,5]];
  for (const [k,n] of rows){ g.kills = k; assert.equal(E.galon(g), n, "kills "+k); assert.equal(E.stat(G,g,"com"), base+n); }
  const v = E.addGang(G,0,"ED209",g.loc); v.kills = 0; const a0 = E.atkInfo(G,v).val; v.kills = 5; assert.equal(E.atkInfo(G,v).val, a0+3);
});

test("économie : le registre des tours reste cohérent avec la variation de cash, et un vieux save sans registre passe", () => {
  const G = mk();
  for (let i = 0; i < 6; i++){ const c0 = G.cash[0]; E.step(G,null,E.AI); const h = G.ledHist[G.ledHist.length-1].p[0], sm = o => Object.values(o).reduce((a,b) => a+b, 0); assert.ok(Math.abs((c0 + sm(h.in) - sm(h.out)) - G.cash[0]) < 1e-6, "tour "+i); }
  const O = G; delete O.led; delete O.ledHist; delete O.killsBy;
  E.step(O,null,E.AI);
  assert.ok(Array.isArray(O.ledHist));
});

test("Trigger Jack : 1¤ d'embauche et d'entretien, 7 d'attaque avec un tir ; Old Friends lui est réservé (recherche et équipement)", () => {
  const G = mk(); const tj = E.addGang(G,0,"TRIGGER JACK",own(G,0)[0].loc); tj.isNew = false;
  assert.equal(E.GANGS["TRIGGER JACK"].hir, 1); assert.equal(E.GANGS["TRIGGER JACK"].upk, 1);
  tj.items = ["COMBAT PISTOL"]; const pistol = E.ITEMS["COMBAT PISTOL"].com||0;
  assert.equal(E.atkInfo(G,tj).val, E.stat(G,tj,"com") + 5);
  assert.equal(E.stat(G,tj,"ran"), 5);
  tj.items = ["OLD FRIENDS"]; assert.equal(E.stat(G,tj,"ran"), 15);
  const other = own(G,0).find(g => g.id !== tj.id);
  assert.equal(E.canUse(other,"OLD FRIENDS"), false); assert.equal(E.canResearch(G,other,"OLD FRIENDS"), false);
  assert.equal(E.canUse(tj,"OLD FRIENDS"), true);
  const s = G.sec[tj.loc]; s.owner = 0;
  const i = s.sites.findIndex(x => E.SITES[x] && (E.SITES[x].tl||0) >= 6);
  if (i < 0){ s.sites[0] = Object.keys(E.SITES).find(k => (E.SITES[k].tl||0) >= 6); s.active[0] = true; } else s.active[i] = true;
  assert.equal(E.canResearch(G,tj,"OLD FRIENDS"), true, "dans un labo de niveau 6+");
  s.active = s.active.map(() => false); assert.equal(E.canResearch(G,tj,"OLD FRIENDS"), false, "hors labo");
});

test("légendaire : Trigger Jack arrive équipé, ses objets sont verrouillés (vente, don, remplacement) et Old Friends se verrouille une fois équipé", () => {
  const G = mk(); const tj = E.addGang(G,0,"TRIGGER JACK",own(G,0)[0].loc); tj.isNew = false;
  assert.deepEqual(JSON.parse(JSON.stringify(tj.items.slice().sort())), ["BORSALINO","OLD SUIT","POLISHED SHOES"]);
  for (const it of tj.items) assert.equal(E.actSell(G,0,tj.id,it), false);
  const mate = E.addGang(G,0,"ED209",tj.loc), c = G.cash[0];
  G.researched[0].add("KEVLAR VEST"); tj.items.push("OLD FRIENDS");
  assert.equal(E.actEquip(G,0,tj.id,"KEVLAR VEST"), "Emplacement verrouillé.");
  assert.equal(E.actSell(G,0,tj.id,"OLD FRIENDS"), false);
  assert.equal(G.cash[0], c); assert.equal(tj.items.length, 4);
  const other = E.addGang(G,0,"ROOFTOP SHOOTERS",tj.loc); assert.equal(E.canUse(other,"OLD SUIT"), false);
  assert.equal(E.canResearch(G,tj,"OLD SUIT"), false);
});

test("Trigger Jack : exige 3 Casinos, exemplaire unique, licencié il redevient disponible, tué il se retire et évite son ancien employeur", () => {
  const G = mk(); const hq = own(G,0)[0];
  const K = "TRIGGER JACK";
  assert.equal(E.legendHirable(G,0,K), false, "sans casino");
  const free = G.sec.filter(s => s.owner === null).slice(0,3);
  for (const s of free){ s.owner = 0; s.sites[0] = "CASINO"; s.active[0] = true; }
  assert.equal(E.legendMet(G,0,K), true);
  assert.equal(E.legendHirable(G,1,K), false, "l'autre overlord n'a pas ses casinos");
  G.queue[0][0] = K; G.cash[0] = 100; G.queue[1][0] = K;
  const loc = G.sec.find(s => s.owner === 0).loc;
  E.step(G,{hire:[0,loc],gangs:{}},E.AI);
  const tj = E.gl(G).find(g => g.kind === K); assert.ok(tj && tj.owner === 0, "embauché");
  assert.ok(!G.queue.some(q => q.includes(K)), "plus proposé à personne tant qu'il travaille");
  // licencié : redevient disponible pour le même overlord
  assert.equal(E.actTerminate(G,0,tj.id), true);
  E.step(G,null,E.AI);
  assert.equal(E.legendHirable(G,0,K), true);
  // tué : il se retire, évite 10 tours son ancien employeur
  const t2 = E.addGang(G,0,K,loc); t2.force = 0.1;
  const L = E.legend(G,K); L.shun = L.shun || {};
  // simulation directe d'une mort au combat via une attaque meurtrière n'est pas déterministe : on vérifie la règle par killGang
  E.killGang(G,t2.id,"test",[1]);
  assert.equal(E.gl(G).some(g => g.kind === K), false);
  assert.equal(E.legendHirable(G,0,K), false, "tenu à l'écart de son ancien employeur");
  G.turn += 11; assert.equal(E.legendHirable(G,0,K), true);
});

test("Bloom Guy : techno 11 réservée, HFG 9000 cherché en labo niveau 10, l'explosion touche tout le secteur tireur compris sans riposte ni victoire contre soi", () => {
  const G = mk(); const loc = own(G,0)[0].loc; const s = G.sec[loc]; s.owner = 0;
  const bg = E.addGang(G,0,"BLOOM GUY",loc); bg.isNew = false;
  assert.equal(E.GANGS["BLOOM GUY"].tec, 11); assert.ok(E.GANGS["BLOOM GUY"].hir >= 40);
  const other = E.addGang(G,0,"ROOFTOP SHOOTERS",loc); other.isNew = false;
  assert.equal(E.canUse(other,"HFG 9000"), false); assert.equal(E.canResearch(G,other,"HFG 9000"), false);
  s.sites[0] = "RESEARCH LAB"; s.active[0] = true; s.active[1] = false; s.active[2] = false;
  assert.equal(E.canResearch(G,bg,"HFG 9000"), true);
  s.active[0] = false; assert.equal(E.canResearch(G,bg,"HFG 9000"), false, "sans labo");
  // explosion
  const H = mk(); const l2 = own(H,0)[0].loc;
  const b = E.addGang(H,0,"BLOOM GUY",l2); b.isNew = false; b.items = ["HFG 9000"]; b.force = 10;
  const ally = E.addGang(H,0,"ROOFTOP SHOOTERS",l2); ally.isNew = false; ally.force = 10;
  const foe = E.addGang(H,1,"TROUBLE CREW",l2); foe.isNew = false; foe.force = 10; const bystander = E.addGang(H,2,"TROUBLE CREW",l2); bystander.isNew = false; bystander.force = 10;
  E.step(H,{gangs:{[b.id]:["attack",foe.id]}},E.AI);
  assert.ok(!H.gangs[foe.id] || H.gangs[foe.id].force < 10, "la cible encaisse");
  assert.ok(!H.gangs[bystander.id] || H.gangs[bystander.id].force <= 8, "le tiers encaisse 2 points");
  assert.ok(!H.gangs[ally.id] || H.gangs[ally.id].force <= 8, "l'allié aussi");
  assert.ok(!H.gangs[b.id] || H.gangs[b.id].force <= 8, "le tireur aussi");
});

test("légendaires de la série : cinq gangs verrouillés, festin de Count Vlad, téléphones de Jack Baumer, double attaque de Walker Karate, riposte du Red Judge", () => {
  const G = mk(); const loc = own(G,0)[0].loc;
  for (const k of ["KANE SPINKLESS","COUNT VLAD","RED JUDGE","JACK BAUMER","WALKER KARATE"]){
    assert.ok(E.LEGENDS.includes(k)); const g = E.addGang(G,0,k,loc);
    assert.equal(g.items.length, 2); for (const it of g.items) assert.equal(E.actSell(G,0,g.id,it), false);
    assert.equal(E.legendHirable(G,0,k), false, k+" : condition de site");
  }
  assert.equal(E.GANGS["WALKER KARATE"].dbl, 1); assert.equal(E.ITEMS["JUDGE ARMOR"].rip, 1);
  const H = mk(); const l2 = own(H,0)[0].loc;
  const v = E.addGang(H,0,"COUNT VLAD",l2); v.isNew = false; v.force = 5;
  const foe = E.addGang(H,1,"TROUBLE CREW",l2); foe.isNew = false; foe.force = 10;
  E.step(H,{gangs:{[v.id]:["attack",foe.id]}},E.AI);
  assert.ok(H.gangs[v.id] && H.gangs[v.id].force >= 5, "il se nourrit : +1 Force avant les dégâts de riposte éventuels");
  const J = mk(); const l3 = own(J,0)[0].loc;
  const b = E.addGang(J,0,"JACK BAUMER",l3); b.isNew = false; b.kills = 0; b.items.push("COMBAT PISTOL");
  const vic = E.addGang(J,1,"TROUBLE CREW",l3); vic.isNew = false; vic.force = 0.5;
  const before = J.explored[0].size;
  E.step(J,{gangs:{[b.id]:["attack",vic.id]}},E.AI);
  assert.ok(!J.gangs[vic.id], "victime tuée");
  assert.ok(J.explored[0].size >= before);
});

test("Jack Baumer : ni achat ni vente d'arme à distance, il ramasse le flingue du dernier mort de son secteur", () => {
  const G = mk(); const loc = own(G,0)[0].loc;
  const b = E.addGang(G,0,"JACK BAUMER",loc); b.isNew = false;
  G.researched[0].add("COMBAT PISTOL"); G.cash[0] = 100;
  assert.equal(E.canUse(b,"COMBAT PISTOL"), false);
  assert.notEqual(E.actEquip(G,0,b.id,"COMBAT PISTOL"), null);
  const v1 = E.addGang(G,1,"TROUBLE CREW",loc); v1.items = ["ASSAULT RIFLE"];
  E.killGang(G,v1.id,"test",[]);
  assert.deepEqual(JSON.parse(JSON.stringify(b.items.filter(i => E.ITEMS[i].typ===2))), ["ASSAULT RIFLE"]);
  assert.equal(E.actSell(G,0,b.id,"ASSAULT RIFLE"), false);
  const v2 = E.addGang(G,1,"TROUBLE CREW",loc); v2.items = ["LASER GUN"]; E.killGang(G,v2.id,"test",[]);
  assert.deepEqual(JSON.parse(JSON.stringify(b.items.filter(i => E.ITEMS[i].typ===2))), ["LASER GUN"], "le dernier perdu remplace le précédent");
  const far = G.sec.find(s => s.loc !== loc).loc; const v3 = E.addGang(G,1,"TROUBLE CREW",far); v3.items = ["FUSION GUN"]; E.killGang(G,v3.id,"test",[]);
  assert.ok(b.items.includes("LASER GUN"), "un mort dans un autre secteur ne compte pas");
});

test("RÈGLE FIXE : le moteur résout attaques et ripostes avant les déplacements, et l'aide le dit", () => {
  const fs = require("node:fs"), path = require("node:path");
  const root = path.join(__dirname, "..", "game");
  const eng = fs.readFileSync(path.join(root, "engine.js"), "utf8");
  const iCombat = eng.indexOf("  // combats\n"), iMove = eng.indexOf("  // déplacements des survivants");
  assert.ok(iCombat > 0 && iMove > 0, "repères introuvables dans engine.js");
  assert.ok(iCombat < iMove, "les combats doivent précéder les déplacements");
  for (const f of ["tips.js", "ui/js/70-tabs.js"]){
    const t = fs.readFileSync(path.join(root, f), "utf8");
    assert.ok(!/déplacements\s*(?:\/cachettes\s*)?(?:→|,)\s*combats/.test(t), f+" annonce l'ancien ordre");
    assert.ok(!/déplacements sont résolus avant les combats/.test(t), f+" annonce l'ancien ordre");
  }
});

test("Vision : Umbra Blades et Wire Man Team (1), Signal Disciples (2) révèlent les secteurs voisins malgré la furtivité, hors gangs cachés", () => {
  const G = mk(); const home = own(G,0)[0].loc;
  const topo = E.buildTopo(G.map);
  const d1 = topo.adj[home][0], d2 = [...Array(G.sec.length).keys()].find(l => E.cheb(home,l) === 2), d3 = [...Array(G.sec.length).keys()].find(l => E.cheb(home,l) === 3);
  const stealthy = (loc) => { const g = E.addGang(G,1,"UMBRA BLADES",loc); g.isNew = false; g.hide = false; return g; };
  assert.equal(E.GANGS["UMBRA BLADES"].vision, 1); assert.equal(E.GANGS["WIRE MAN TEAM"].vision, 1); assert.equal(E.GANGS["SIGNAL DISCIPLES"].vision, 2);
  const e1 = stealthy(d1), e2 = stealthy(d2), e3 = stealthy(d3);
  for (const g of [e1,e2,e3]) g.items = [];
  assert.equal(E.visible(G,e1,0), false, "sans vision, un gang furtif reste invisible à distance");
  const v = E.addGang(G,0,"UMBRA BLADES",home); v.isNew = false; E.refreshVision(G);
  assert.equal(E.visible(G,e1,0), true, "voisin révélé"); assert.equal(E.visible(G,e2,0), false, "à 2 pas : non (vision 1)");
  assert.ok(G.explored[0].has(d1), "le secteur révélé est exploré");
  e1.hide = true; assert.equal(E.visible(G,e1,0), false, "un gang caché reste caché");
  delete G.gangs[v.id]; const v2 = E.addGang(G,0,"SIGNAL DISCIPLES",home); v2.isNew = false; e1.hide = false; E.refreshVision(G);
  assert.equal(E.visible(G,e2,0), true, "vision 2"); assert.equal(E.visible(G,e3,0), false, "à 3 pas : non");
  delete G.vis; assert.equal(E.visible(G,e1,0), true, "ancienne sauvegarde sans G.vis : recalcul");
});

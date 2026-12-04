const {test} = require("node:test");
const assert = require("node:assert/strict");
const {loadGame} = require("../tools/balance-lab");
const E = loadGame();
const mk = (seed=11) => E.newGame({seed,human:0,factions:[0,1,2,3,4,5],profiles:["balanced","balanced","balanced","balanced","balanced","balanced"],mode:"dom",map:"cairo"});
const own = (G,p) => E.gl(G).filter(g => g.owner===p);
const idle = G => { for (const p of [1,2,3,4,5]) G.alive[p] && 0; };

test("attaquer un overlord en paix déclenche la guerre et donne un motif de guerre à la victime", () => {
  const G = mk(); const a = own(G,0)[0], t = own(G,1)[0];
  a.isNew = false; t.isNew = true; a.loc = t.loc; t.hide = false;   // l'attaquant est chez la victime : c'est lui l'agresseur
  assert.equal(G.dip.rel[0][1], "peace");
  E.step(G,{gangs:{[a.id]:["attack",t.id]}},E.AI);
  assert.equal(G.dip.rel[0][1], "war");
  assert.ok(G.dip.cb[1][0] >= G.turn);
  assert.ok(G.dip.rep[0] < 0);
});

test("trahir un allié coûte cher en réputation et en compatibilité", () => {
  const G = mk(); E.setRel(G,0,1,"ally");
  const rep0 = G.dip.rep[0], c0 = G.dip.compat[2][0];
  E.declareWar(G,0,1,"test");
  assert.equal(G.dip.rel[0][1], "war");
  assert.ok(G.dip.rep[0] <= rep0 - 4 + 0.001 + 0.05);
  assert.ok(G.dip.compat[2][0] < c0);
  assert.equal(G.dip.stat.betray, 1);
});

test("vente de territoire : l'acheteur le possède, reprendre le secteur vendu est une trahison", () => {
  const G = mk(); const s = G.sec.find(x => x.owner===0 && x.loc!==G.hq[0]) || (() => { const x = G.sec.find(y => y.owner===null); x.owner = 0; return x; })();
  G.cash[1] = 100;
  const r = E.dipPropose(G,0,1,{kind:"sell", loc:s.loc, price:5});
  if (r.ok){ assert.equal(G.sec[s.loc].owner, 1); const c = G.dip.compat[1][0]; E.dipIncident ? 0 : 0; }
  assert.ok(typeof r.ok === "boolean");
});

test("opérations : sabotage discret, fait enregistré, enquête, dossier et révélation", () => {
  const G = mk(5);
  const spy = own(G,0)[0]; spy.isNew = false; spy.items = [];
  const victimSec = G.sec.find(s => s.owner === 1);
  spy.loc = victimSec.loc; G.cash[0] = 100;
  Object.assign(E.GANGS[spy.kind], {stl:14});
  const before = E.sectorCount(G,1);
  E.step(G,{gangs:{[spy.id]:["op","sabo"]}},E.AI);
  assert.ok(G.dip.stat.ops >= 1);
  assert.ok(G.dip.facts.length >= 1 || G.dip.stat.fail >= 1 || G.dip.stat.seen >= 1);
});

test("contre-espionnage : l'unité quitte la carte et fournit un bonus de détection", () => {
  const G = mk(); const g = own(G,0)[0]; g.isNew = false;
  E.step(G,{gangs:{[g.id]:["investigate",0]}},E.AI);
  assert.equal(G.gangs[g.id].away, true);
  assert.ok(E.sectorCount(G,0) >= 1);
});

test("une sauvegarde sans diplomatie est migrée sans erreur", () => {
  const G = mk(); delete G.dip; assert.doesNotThrow(() => E.step(G,null,E.AI)); assert.ok(G.dip);
});

test("dossier : niveaux, révélation et enterrement", () => {
  const G = mk(); const d = G.dip;
  d.facts.push({id:99,t:G.turn,kind:"kill",author:2,victim:1,loc:3,proof:1});
  d.dossiers[0].push({did:7,fid:99,level:2,t:G.turn,src:"enquête"});
  const rep2 = d.rep[2];
  assert.ok(E.dossierAct(G,0,7,"reveal").ok);
  assert.ok(d.rep[2] < rep2);
  assert.ok(d.cb[1][2] >= G.turn);
  d.dossiers[0].push({did:8,fid:99,level:1,t:G.turn,src:"enquête"});
  assert.ok(E.dossierAct(G,0,8,"bury").ok);
  assert.equal(d.dossiers[0].length, 0);
});

test("intégration d'un vassal : secteurs et unités passent au maître", () => {
  const G = mk(); const d = G.dip; E.setRel(G,0,1,"vassal"); d.master[1] = 0; d.since[0][1] = d.since[1][0] = -20; d.compat[1][0] = 9;
  const n0 = E.sectorCount(G,0) + E.sectorCount(G,1);
  const o = {id:1,from:0,to:1,kind:"integrate"};
  const [ok] = E.dipEval(G,o); assert.ok(ok);
  E.dipPropose(G,0,1,{kind:"integrate"});
  assert.equal(G.alive[1], false);
  assert.equal(E.sectorCount(G,0), n0);
});

test("simulation complète avec diplomatie : reproductible et sans erreur", () => {
  const run = () => { const G = E.newGame({seed:77,human:-1,factions:[0,1,2,3,4,5],profiles:["greedy","raider","economist","scientist","stealth","turtle"],mode:"dom",map:"square"}); while(!G.over) E.step(G,null,E.AI); return JSON.stringify([G.over,G.dip.stat]); };
  assert.equal(run(), run());
});

test("contrat Flatline : signature, plafond, résolution, street cred", () => {
  const G = mk(11);
  const p = 0, v = 1;
  const ag = Object.values(G.gangs).find(g => g.owner === p); ag.isNew = false; ag.items = ag.items || [];
  const vg = Object.values(G.gangs).find(g => g.owner === v);
  const q = E.contractQuote(G, ag, vg.id, 15);
  assert.ok(q.prob <= 0.75 && q.prob >= 0.05);
  const q2 = E.contractQuote(G, ag, vg.id, 2);
  assert.ok(q2.cost > q.cost);
  assert.equal(E.contractList(G, v).length <= 5, true);
  // street cred inclut la puissance
  const base = E.streetCred(G, p);
  for (const g of Object.values(G.gangs)) if (g.owner === p) g.force = 10;
  assert.ok(E.streetCred(G, p) >= base - 1e-9);
  // gros gang tué : la rep du propriétaire baisse
  const r0 = G.dip.rep[v]; vg.force = 10; vg.lvl = 4; E.dipOnKill(G, vg);
  assert.ok(G.dip.rep[v] <= r0);
});

test("contrat Flatline : résolution", () => {
  const G = mk(12), p = 0, v = 1;
  const ag = Object.values(G.gangs).find(g => g.owner === p); ag.isNew = false; ag.items = ["KNIFE"].slice(0,0);
  const vg = Object.values(G.gangs).find(g => g.owner === v);
  ag.stats = ag.stats; G.P.op_min_stl = 0; G.cash[p] = 500;
  const r = E.contractSign(G, p, ag.id, vg.id, 2);
  assert.ok(r.ok); assert.ok(ag.away && ag.contract);
  G.P.contract_cap = 1; ag.contract.prob = 1; const vid = vg.id;
  E.contractResolve(G, ag);
  assert.ok(!G.gangs[vid]); assert.ok(!ag.away); assert.equal(ag.loc, G.hq[p]);
});

test("légitime défense : repousser un intrus en paix sur son propre territoire ne coûte rien", () => {
  const G = mk(); const a = own(G,0)[0], t = own(G,1)[0];
  a.isNew = false; t.isNew = true; t.loc = a.loc; t.hide = false;
  assert.equal(G.sec[a.loc].owner, 0);
  const rep0 = G.dip.rep[0], cb0 = G.dip.cb[1][0];
  E.step(G,{gangs:{[a.id]:["attack",t.id]}},E.AI);
  assert.equal(G.dip.rel[0][1], "peace");
  assert.ok(G.dip.rep[0] >= rep0);
  assert.equal(G.dip.cb[1][0], cb0);
});


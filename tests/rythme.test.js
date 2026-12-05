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

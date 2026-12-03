const {test} = require("node:test");
const assert = require("node:assert/strict");
const {loadGame,simulate} = require("../tools/balance-lab");
const E = loadGame();
const fresh = opt => E.newGame({seed:803,players:6,...opt});

test("districts are connected and feature a local site on both maps",()=>{
  for (const map of ["cairo","square"]){
    const G = fresh({map}), topo = E.buildTopo(map);
    E.DISTRICTS.forEach((d,id)=>{
      const cells = G.sec.filter(s=>s.district===id);
      assert.ok(cells.length);
      const reached = new Set([cells[0].loc]), queue = [...reached];
      for (const loc of queue) for (const next of topo.adj[loc]){
        if (G.sec[next].district===id && !reached.has(next)){
          reached.add(next);
          queue.push(next);
        }
      }
      assert.equal(reached.size,cells.length);
      assert.ok(cells.every(s=>s.sites.some(site=>d.sites.includes(site))));
    });
  }
});

test("each selected faction occurs once and uses shared engine modifiers",()=>{
  for (let faction=0;faction<6;faction++){
    const G = fresh({faction});
    assert.equal(G.factions[0],faction);
    assert.equal(new Set(G.factions).size,6);
    const g = E.gl(G)[0], s = G.sec[g.loc];
    const kind = G.queue[0][0], it = Object.keys(E.ITEMS).find(it=>E.ITEMS[it].cos>=10);
    G.factions[0] = undefined;
    delete s.district;
    const base = {hire:E.hireCost(G,0,kind,g.loc),equip:E.itemCost(G,g,it),heal:E.healAmount(G,g),
      stl:E.stat(G,g,"stl"),income:E.sectorIncome(G,s,0)};
    G.factions[0] = faction;
    const rule = E.OVERLORD_RULES[faction];
    assert.equal(E.hireCost(G,0,kind,g.loc),Math.round(base.hire*(rule.hire??1)));
    assert.equal(E.itemCost(G,g,it),Math.floor(base.equip*(rule.equip??1)+1e-8));
    assert.equal(E.healAmount(G,g),base.heal+(rule.heal??0));
    assert.equal(E.stat(G,g,"stl"),base.stl+(rule.stealth??0));
    assert.equal(E.sectorIncome(G,s,0),Math.round(base.income*(rule.income??1)*100)/100);
    const dice = g.force+G.P.inf_mult*E.stat(G,g,"inf");
    assert.equal(E.influenceDice(G,g),Math.round(dice*(rule.influence??1)));
    const research = Math.max(0,E.stat(G,g,"res"))*G.P.research_mult;
    assert.equal(E.researchDice(G,g),Math.round(research*(rule.research??1)));
  }
});

test("district rules compose with faction bonuses and settled expenses",()=>{
  const G = fresh({faction:0}), g=E.gl(G)[0], s=G.sec[g.loc], kind=G.queue[0][0];
  const baseTol=E.tol(G,s)-(E.DISTRICTS[s.district].tolerance??0);
  s.district=3;
  const cost=E.hireCost(G,0,kind,s.loc);
  assert.equal(cost,Math.round(E.GANGS[kind].hir*.9*.8));
  assert.equal(E.tol(G,s),baseTol+3);
  const addedUpkeep = E.GANGS[kind].upk;
  const startingUpkeep = E.GANGS[g.kind].upk;
  const income=E.sectorIncome(G,s,0);
  E.step(G,{hire:[0,s.loc]},{decide:()=>({})});
  const upkeep = [addedUpkeep,startingUpkeep].reduce((sum,k)=>sum+(k>0?k*G.P.upkeep_mult:k),0);
  assert.ok(Math.abs(G.cash[0]-(G.P.start_cash-cost-upkeep+income))<1e-8);
  s.district=1;
  assert.equal(E.tol(G,s),baseTol-3);
  assert.equal(E.sectorIncome(G,s,0),Math.round(income/.85*1.05*100)/100);
  s.district=2;
  assert.equal(E.influenceDice(G,g),Math.round((g.force+G.P.inf_mult*E.stat(G,g,"inf"))*1.10));
  s.district=4;
  const res = Math.max(0,E.stat(G,g,"res"));
  assert.equal(E.researchDice(G,g),Math.round(res*G.P.research_mult*1.25)+Number(res>0));
  s.district=0;
  const item=Object.keys(E.ITEMS).find(it=>E.ITEMS[it].cos>=10);
  const discounted=E.itemCost(G,g,item);
  delete s.district;
  assert.ok(discounted<E.itemCost(G,g,item));
});

test("legacy saves retain neutral rules and malformed orders preserve the board",()=>{
  const G = fresh(), g=E.gl(G)[0];
  delete G.factions;
  for (const s of G.sec) delete s.district;
  E.restore(G);
  const loc=g.loc;
  E.step(G,{hire:[99,loc],gangs:{[g.id]:["move",99]}},{decide:()=>({})});
  assert.equal(g.loc,loc);
  assert.equal(E.gl(G).length,6);
});

test("all ten victory modes evaluate with AI-only participants",()=>{
  for (const mode of Object.keys(E.MODES)){
    const G=fresh({mode,human:-1});
    if (mode==="kill") G.alive.fill(false,1);
    else if (mode==="big40") G.sec.slice(0,40).forEach(s=>s.owner=0);
    else if (mode==="siege") G.hq.forEach(loc=>G.sec[loc].owner=0);
    else if (mode==="elim") G.alive[G.target[0]]=false;
    else if (mode==="bigman") E.buildTopo(G.map).center.forEach(loc=>G.sec[loc].owner=0);
    else { G.turn=G.P.turns; G.cash[0]+=100; }
    E.checkVictory(G);
    assert.ok(G.over,mode);
    assert.ok(G.over.winner>=0,mode);
  }
});

test("headless simulation is reproducible",()=>{
  const game = E.newGame;
  const quick = {...E,newGame:opt=>game({...opt,turns:4})};
  assert.deepEqual(simulate(quick,2,8100,["dom"]),simulate(quick,2,8100,["dom"]));
});

test("equipment charges the quoted stacked price and district synergy requires two active sites",()=>{
  const G=fresh({faction:1}), g=E.gl(G)[0], s=G.sec[g.loc];
  s.district=0;
  s.sites[1]="FACTORY";
  s.sites[2]="WASTE INCINERATOR";
  const it = [...G.researched[0]].find(it=>E.ITEMS[it].tec<=E.GANGS[g.kind].tec && E.ITEMS[it].cos>0);
  const price = E.itemCost(G,g,it), cash = G.cash[0];
  assert.equal(E.actEquip(G,0,g.id,it),null);
  assert.equal(G.cash[0],cash-price);
  s.active[1]=true;
  s.active[2]=true;
  const withSynergy=E.sectorIncome(G,s,0);
  delete s.district;
  assert.equal(withSynergy,E.sectorIncome(G,s,0)+1);
});

test("Nexus adds one support point to the score of its controller",()=>{
  const G=fresh(), s=G.sec[G.hq[0]];
  delete s.district;
  const before=E.scores(G).sup[0];
  s.district=E.DISTRICTS.findIndex(d=>d.name==="Nexus");
  assert.equal(E.scores(G).sup[0],before+1);
});

test("attacks resolve before movement and account for all 20 orders",()=>{
  const G=fresh({players:2,map:"square"}), loc=27, away=28;
  const kind=E.gl(G)[0].kind;
  const gangs={}, rivalOrders={};
  G.r=()=>0;
  for(let i=0;i<20;i++){
    E.addGang(G,0,kind,loc,10);
    const attacker=E.gl(G).at(-1);
    attacker.isNew=false;
    E.addGang(G,1,kind,loc,10);
    const target=E.gl(G).at(-1);
    target.isNew=false;
    gangs[attacker.id]=["attack",i===19 ? -1 : target.id];
    rivalOrders[target.id]=i<4 ? ["heal"] : i<16 ? ["move",away] : ["hide"];
  }
  E.step(G,{gangs},{decide:()=>({gangs:rivalOrders})});
  const attacks=G.combats.filter(c=>c.attOwner===0&&!c.retal);
  assert.equal(attacks.length,20);
  assert.equal(attacks.filter(c=>!c.reason).length,16);
  assert.equal(E.gl(G).filter(g=>g.loc===away).length,0);
  assert.equal(attacks.filter(c=>c.reason==="hidden").length,3);
  assert.equal(attacks.filter(c=>c.reason==="unavailable").length,1);
});


test("a surviving target moves only after combat at its original sector",()=>{
  const G=fresh({players:2,map:"square"});
  const [a,t]=E.gl(G);
  a.loc=t.loc=27;
  G.r=()=>.99;
  E.step(G,{gangs:{[a.id]:["attack",t.id]}},{decide:()=>({gangs:{[t.id]:["move",28]}})});
  const attack=G.combats.find(c=>c.att===a.id);
  assert.equal(attack.reason,undefined);
  assert.equal(attack.loc,27);
  assert.equal(t.loc,28);
});

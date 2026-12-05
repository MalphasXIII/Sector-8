#!/usr/bin/env node
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const {parseArgs} = require("node:util");

function loadGame(){
  const game = path.resolve(__dirname,"../game");
  const read = name => fs.readFileSync(path.join(game,name),"utf8");
  const data = JSON.parse(read("data.min.json"));
  const names = JSON.parse(read("names.json"));
  const context = vm.createContext({
    GANGS:Object.fromEntries(Object.entries(data.gangs).map(([id,value])=>[names[id],value])),
    ITEMS:data.items, SITES:data.sites,
  });
  vm.runInContext(read("engine.js").replaceAll('"RIGHT HANDS"',JSON.stringify(names["RIGHT HANDS"])),context);
  vm.runInContext(read("diplo.js"),context);
  vm.runInContext(read("ai.js"),context);
  return vm.runInContext(`({
    newGame,step,AI,PROFILES,MODES,OVERLORD_RULES,DISTRICTS,gl,buildTopo,checkVictory,
    tol,hireCost,itemCost,sectorIncome,stat,influenceDice,researchDice,healAmount,actEquip,
    dipPropose,dipReply,dossierAct,opPreview,declareWar,setRel,dipEnd,opCheck,opResolve,investigate,dipEval,contractList,contractQuote,contractSign,contractResolve,streetCred,overlordPower,gangPower,dipOnKill,dipInit,DIP_P,OP_KINDS,DIPAI,sectorCount,
    addGang,drawGang,dipEnsure,sellValue,actSell,actGive,actTerminate,canUse,slotOf,hireRoom,countOwner,canResearch,upkeepOf,incomeOf,gangCount,moveRange,bribeCost,cheb,strike,blindOk,armored,visible,atWar,slotsOf,drawGang,vehBought,led,galon,killGang,heldLocked,refreshVision,visible,cheb,buildTopo,legend,legendMet,legendHirable,legendSync,LEGENDS,vehAvailable,buyVeh,opTarget,contractList,atkInfo,
    makeR,restore(G){ TOPO = buildTopo(G.map); G.r = makeR(G); },
    GANGS,ITEMS,SITES
  })`, context);
}

function simulate(game,count,seed,modes){
  const {newGame,step,AI,PROFILES,OVERLORD_RULES,DISTRICTS,gl} = game;
  const profiles = Object.keys(PROFILES);
  const games = [];
  for (let i=0;i<count;i++){
    const mode = modes[Math.floor(i/12)%modes.length];
    const map = i%2 ? "square" : "cairo";
    const factions = Array.from({length:6},(_,p)=>(p+Math.floor(i/2))%6);
    const assigned = factions.map((_,p)=>profiles[(p+Math.floor(i/12)+i%2*3+i*2)%profiles.length]);
    const G = newGame({seed:seed+i,human:-1,factions,profiles:assigned,mode,map,params:process.env.BAL_PARAMS?JSON.parse(process.env.BAL_PARAMS):{}});
    const starts = G.hq.map(loc => DISTRICTS[G.sec[loc].district].name);
    const usage = {gangTurns:{},equipmentTurns:{}};
    const districtTurns = [];
    let police = 0;
    while (!G.over){
      step(G,null,AI);
      police += G.stat.crackdowns;
      for (const g of gl(G)){
        usage.gangTurns[g.kind] = (usage.gangTurns[g.kind] || 0)+1;
        for (const item of g.items) usage.equipmentTurns[item] = (usage.equipmentTurns[item] || 0)+1;
      }
      const ownership = factions.map(()=>DISTRICTS.map(()=>0));
      for (const s of G.sec) if (s.owner !== null) ownership[s.owner][s.district]++;
      districtTurns.push(ownership);
    }
    const winner = G.over.winner;
    games.push({seed:G.seed,mode,map,turns:G.turn,reason:G.over.why,winner,hq:G.hq,starts,police,usage,dip:Object.assign({},G.dip.stat,{allies:G.dip.rel.flat().filter(x=>x==='ally').length/2,vassals:G.dip.rel.flat().filter(x=>x==='vassal').length/2,dossiersHeld:G.dip.dossiers.reduce((a,l)=>a+l.length,0),alive:G.alive.filter(Boolean).length}),
      factions:factions.map(id=>OVERLORD_RULES[id].name),profiles:assigned,history:G.hist,districtTurns});
  }
  return games;
}

function summarize(games){
  const rates = values => Object.fromEntries([...new Set(values.flat())].map(value=>{
    let wins=0, entries=0;
    games.forEach((g,i)=>values[i].forEach((v,p)=>{
      if (v !== value) return;
      entries++;
      if (g.winner === p) wins++;
    }));
    return [value,{wins,entries,rate:wins/entries}];
  }));
  const mean = key => games.reduce((sum,g)=>sum+g[key],0)/games.length;
  return {games:games.length,averageTurns:mean("turns"),averagePolice:mean("police"),
    factions:rates(games.map(g=>g.factions)),profiles:rates(games.map(g=>g.profiles)),
    startDistrict:rates(games.map(g=>g.starts)),startSector:rates(games.map(g=>g.hq)),
    seat:rates(games.map(g=>g.factions.map((_,p)=>p)))};
}

if (require.main === module){
  const game = loadGame();
  const {values} = parseArgs({options:{
    games:{type:"string",default:"24"},seed:{type:"string",default:"8000"},
    modes:{type:"string",default:"dom,greed"},out:{type:"string"},
  }});
  const count = Number(values.games), seed = Number(values.seed), modes = values.modes.split(",");
  if (!Number.isSafeInteger(count) || count<1 || !Number.isSafeInteger(seed) ||
      !modes.every(mode=>Object.hasOwn(game.MODES,mode))){
    throw new Error("Usage: node tools/balance-lab.js --games 24 --seed 8000 --modes dom,greed --out results.json");
  }
  const games = simulate(game,count,seed,modes), summary = summarize(games);
  if (values.out) fs.writeFileSync(values.out,JSON.stringify({summary,games})+"\n");
  console.log(JSON.stringify(summary,null,2));
}
module.exports = {loadGame,simulate,summarize};

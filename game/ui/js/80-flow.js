function botHTML(){
  const p = me();
  const idle = myGangs().filter(g => !g.isNew && !UI.pend.gangs[g.id]).length;
  const hire = UI.pend.hire;
  const rOpen = !!UI.deckOpen, cOpen = UI.cmdOpen !== false;
  const chev = (open, fn, tip) => `<button class="chev" onclick="${fn}" title="${tip}" aria-expanded="${open}">${chevI(open?0:180)}</button>`;
  const capMax = Math.min(G.P.max_gangs, G.sec.reduce((n,s) => n + (s.owner===p ? 1 : 0), 0)), capUsed = gangCount(G,p);
  const status = (UI.hq !== null ? "Choisis un secteur" : hire ? "Recrutement en "+sid(hire[1]) : "Recrutement") + " · Emplacements "+capUsed+"/"+capMax;
  let rc = "";
  if (rOpen){
    const q = G.queue[p].map((k,i) => {
      const g = GANGS[k], sel = hire && hire[0]===i;
      const loc = sel ? hire[1] : G.sec[UI.sel]?.owner === p ? UI.sel : G.hq[p];
      const cost = hireCost(G,p,k,loc), afford = G.cash[p] >= cost;
      const attack = g.com+Math.max(g.str+g.fig,g.mar);
      const room = hireRoom(G,p,k), upE = g.upk > 0 ? Math.round(g.upk*G.P.upkeep_mult*10)/10 : g.upk;
      return `<button type="button" class="qc ${sel?"sel":""} ${g.leg?"legc":""} ${room?"":"full"}" title="${g.leg?esc("Légendaire — exemplaire unique : "+(g.need?g.need.n+" "+g.need.site+" contrôlés requis":"")):""}" onclick="pickHire(${i})" aria-pressed="${!!sel}">
      ${face(k,OC[p],40)}<span class="recruit-info"><strong>${esc(nm(k))}${legTag(k)}</strong>
      <span class="dim">Atq. ${attack} · Déf. ${g.def} · Tech. ${g.tec} · Fur. ${g.stl||0} · Dét. ${g.det||0}</span>
      <span class="dim">¤${cost} à l'embauche · ¤${upE}/tour</span>
      ${g.leg&&g.need?`<span class="${legendMet(G,p,k)?"ph":"red"}">★ Série légendaire · ${esc(g.need.site)} contrôlés : ${Math.min(legCount(G,p,g.need.site),g.need.n)}/${g.need.n}</span>`:g.leg?'<span class="ph">★ Série légendaire</span>':""}
      ${room?"":`<span class="red">Emplacements pleins (${capUsed}/${capMax}${g.slots>1?" · occupe "+g.slots:""})</span>`}
      ${sel?`<span class="amb">Prévu en ${sid(loc)}</span>`:""}</span><b class="${afford?"amb":"red"}">¤${cost}</b></button>`;
    }).join("");
    rc = `<div class="dtop"><span class="dpill"><h3>Recrutement</h3></span><span class="dpill"><button onclick="rerollOne()" ${hire?"disabled":""} title="${esc(TIP.reroll)}">${UI.pend.dismiss!=null?"Écarter le candidat "+(UI.pend.dismiss+1):"Écarter un candidat"}</button></span></div>
      <div class="dc">${UI.hq!==null?'<div class="amb">Choisis un secteur que tu contrôles sur la carte.</div>':""}
      <div class="q">${q}</div>
      ${(() => { const si = hire ? hire[0] : UI.hq !== null ? UI.hq : 0, k = G.queue[p][si]; if (!k) return ""; const g = GANGS[k];
        return `<div class="dpanel recruit-detail"><strong>${esc(nm(k))}</strong>${powTag(k)}${vehTag(k)} <span class="dim">· candidat ${si+1} · ${hire?"placé en "+sid(hire[1]):UI.hq!==null?"choisis un secteur sur la carte":"clique une carte pour recruter"}</span>${statGrid(baseVals(k),g.com+Math.max(g.str+g.fig,g.mar),"Atq*")}</div>`; })()}</div>`;
  }
  const rdock = `<section class="dock rdock" id="recruitment-panel" aria-label="Recrutement">${rOpen?rc.split("<div class=\"dc\">")[0]:""}<div class="dglass">${rOpen?"<div class=\"dc\">"+rc.split("<div class=\"dc\">")[1]:""}<div class="dh">${chev(rOpen,"toggleDeck()",rOpen?"Replier le recrutement":"Déplier le recrutement")}<span class="dim">${status}</span></div></div></section>`;
  let cc = "";
  if (cOpen) cc = `<div class="dtop"><span class="dpill"><h3>Commandement</h3></span><span class="dpill turn-tools"><button onclick="advise()" title="${esc(TIP.advice)}">Conseils</button><button onclick="UI.vehOpen=true;render()" title="Machines : fenêtre d'achat des véhicules, indépendante du recrutement des gangs">Machines${vehAvailable(G,p).filter(k => !(UI.pend.buyVeh && UI.pend.buyVeh[0]===k)).length ? " <b class=\"amb\">"+vehAvailable(G,p).length+"</b>" : ""}</button><button onclick="repeatOrders()" title="${esc(TIP.repeat)}">Répéter les ordres</button><button onclick="menuBtn()" class="${UI.menuAsk?"danger":""}" title="${esc(TIP.menu)}">${UI.menuAsk?"Confirmer le retour":"Menu"}</button></span></div>`;
  const cdock = `<section class="dock cdock" aria-label="Commandement">${cc}<div class="dglass"><div class="dh">${chev(cOpen,"UI.cmdOpen=!(UI.cmdOpen!==false);render()",cOpen?"Replier le commandement":"Déplier le commandement")}<span class="dim">${idle ? idle+" sans ordre" : "Ordres prêts"}</span><button onclick="nextIdle()" ${idle?"":"disabled"} title="Ouvre la prochaine escouade sans ordre">Escouade sans ordre suivante</button><button class="hot" onclick="endTurn()" title="${esc(TIP.end)}">${ic("action_end_turn",18)} Terminer le tour</button></div></div></section>`;
  return rdock + cdock;
}
function toggleDeck(){
  UI.deckOpen = !UI.deckOpen;
  render();
  document.querySelector('#bot .rdock .chev')?.focus({preventScroll:true});
}
function pickHire(i){
  if (!hireRoom(G,me(),G.queue[me()][i])){ UI.note = "Recrutement impossible : emplacements pleins (1 par secteur contrôlé ; les machines en occupent 2 ou 3)"; render(); return; }
  const p = me();
  if (GANGS[G.queue[p][i]].veh && vehBought(G,p).includes(G.queue[p][i])){ UI.note = "Machine déjà achetée : elle ne se rachète pas"; render(); return; }
  if (UI.pend.hire && UI.pend.hire[0]===i){ UI.pend.hire = null; UI.hq = null; render(); return; }
  UI.pend.dismiss = null;
  if (G.sec[UI.sel] && G.sec[UI.sel].owner === p && countOwner(G,UI.sel,p) < G.P.max_per_sector && G.cash[p] >= hireCost(G,p,G.queue[p][i],UI.sel)){ UI.pend.hire = [i, UI.sel]; UI.hq = null; UI.note=""; }
  else { UI.hq = i; UI.pend.hire = null; UI.note = ""; }
  render();
}
function rerollOne(){
  UI.pend.dismiss = UI.pend.dismiss == null ? 0 : (UI.pend.dismiss + 1) % 4;
  if (UI.pend.dismiss === 3) UI.pend.dismiss = null;
  render();
}
function repeatOrders(){
  const L = UI.last || {}; let n = 0;
  for (const id in L){ const g = G.gangs[id]; const o = L[id]; if (!g || g.isNew || g.owner!==me()) continue;
    const t = o[0]; const s = G.sec[g.loc];
    if (["chaos","heal","hide","snitch"].includes(t) || (t==="control" && s.owner!==me()) || (t==="influence" && s.owner===me() && !s.active[o[1]]) || (t==="research" && canResearch(G,g,o[1]) && !G.researched[me()].has(o[1]))){ UI.pend.gangs[id] = o; n++; } }
  UI.note = n + " ordre(s) répété(s)."; render();
}

function keepPlaying(){
  G.free = true; G.over = null; UI.report = null; UI.note = "Partie prolongée : plus de limite de tours.";
  carryOrders(); save(); render();
}
function endTurn(abort){
  const p = me();
  const orders = {hire: UI.pend.hire, buyVeh: UI.pend.buyVeh, dismiss: UI.pend.dismiss, gangs: UI.pend.gangs, bribe:[...UI.pend.bribe]};
  if (!abort){
    const pv = opPreview(G, p, orders).filter(x => x.flagged);
    if (pv.length){ UI.pre = pv.map(x => Object.assign({go:true}, x)); UI.preOpen = true; render(); return; }
  } else orders.opAbort = abort;
  UI.last = Object.assign({}, UI.pend.gangs);
  UI.lastOwn = {}; for (const id in UI.last){ const g = G.gangs[id]; if (g && UI.last[id] && UI.last[id][0]==="control") UI.lastOwn[id] = G.sec[g.loc].owner; }
  const cashBefore = G.cash[p];
  step(G, orders, AI);
  const mine = G.events.filter(e => e.players.includes(p) || ["crack","elim","lost","capture"].includes(e.kind));
  UI.adv = null; UI.advOpen = false; UI.preOpen = false; UI.pre = null;
  UI.report = {turn:G.turn, evs: mine, cash: G.cash[p]-cashBefore, combats: G.combats.filter(c => c.attOwner===p || (!c.reason && c.tgtOwner===p))};
  resetPend(); if (!G.over){ const cx = carryOrders(); for (const t of cx) UI.report.evs.push({turn:G.turn, kind:"info", text:t, loc:null, players:[p]}); } if (!G.over){ try{ UI.adv = adviceCompute(); }catch(e){ UI.adv = null; } } UI.hq = null; UI.move = false; UI.gpop = null; UI.note = G.mode==="elim"?"Cible : "+G.names[G.target[p]]:"";
  if (G.over) { try{ localStorage.removeItem("co_save"); }catch(e){} } else save();
  render();
}

const TLANES = [["Corps à corps", it => ITEMS[it].typ<=1], ["Distance", it => ITEMS[it].typ===2], ["Armure", it => ITEMS[it].typ===3], ["Amplification", it => ITEMS[it].typ===4], ["Machines", it => ITEMS[it].typ===5]];

// ---------- prévisions ----------
function binomTail(N, p, k){ // P(X > k)
  if (k < 0) return 1; if (k >= N) return 0;
  let pm = Math.pow(1-p, N), cdf = pm;
  for (let i=0;i<k;i++){ pm *= (N-i)/(i+1) * p/(1-p); cdf += pm; }
  return Math.max(0, 1-cdf);
}
function chaosForecast(loc){
  const s = G.sec[loc]; const P = G.P;
  const gs = myGangs().filter(g => g.loc===loc && UI.pend.gangs[g.id] && UI.pend.gangs[g.id][0]==="chaos" && !g.isNew);
  if (!gs.length) return null;
  const N = gs.reduce((a,g) => a+chaosDice(G,g), 0);
  const t = tol(G,s);
  const k = s.owner === me() ? 1 : 0.5;
  return {N, t, mean:N/3, risk: binomTail(N, P.p, t), cash: N/3*P.class_mult[s.cls]*k, n:gs.length};
}
function cancelAllOrders(){ for (const g of myGangs()) delete UI.pend.gangs[g.id]; UI.move=false; render(); }
function contactMark(g){
  const en = visEnemies(g.loc); if (!en.length) return "";
  const rel = o => G.dip ? relOf(G,me(),o) : "war";
  const worst = en.some(e => rel(e.owner)==="war") ? "war" : en.some(e => rel(e.owner)==="peace") ? "peace" : "ally";
  const id = {war:"icon_rel_war",peace:"icon_rel_peace",ally:"icon_rel_ally",vassal:"icon_rel_vassal"}[worst];
  const tip = en.map(e => nm(e.kind)+" ("+G.names[e.owner]+", "+(REL_FR[rel(e.owner)]||"")+")").join(", ");
  return ` <span class="ib" title="Troupe adverse sur ce secteur : ${esc(tip)}" style="${worst==="war"?"filter:drop-shadow(0 0 3px #d8604c)":""}">${ic(id,18)}<b class="${worst==="war"?"red":"amb"}">${en.length}</b></span>`;
}
function chaosGauge(g){
  const o = UI.pend.gangs[g.id]; if (!o || o[0]!=="chaos") return "";
  const f = chaosForecast(g.loc); if (!f) return "";
  const r = Math.round(f.risk*100), c = r>=50 ? "red" : r>=20 ? "amb" : "ph";
  return ` <span class="${c}" title="Succès de chaos attendus (tous vos gangs en chaos ici) contre la tolérance de police du secteur. Au-dessus, descente : secteur bouclé. Les autres overlords ajoutent leurs propres succès.">~${fmt(f.mean)} / seuil ${f.t} · ${r}% de descente</span>`;
}
function ctrlForecast(loc){
  const s = G.sec[loc]; const P = G.P;
  if (s.owner === me() || s.cops > 0) return null;
  const gs = myGangs().filter(g => g.loc===loc && UI.pend.gangs[g.id] && UI.pend.gangs[g.id][0]==="control" && !g.isNew);
  if (!gs.length) return null;
  const a = gs.reduce((x,g) => x + g.force + P.ctr_mult*Math.max(0,stat(G,g,"ctr")), 0);
  const d = visEnemies(loc).reduce((x,h) => x + P.ctrl_def_mult*(h.force+P.ctr_mult*Math.max(0,stat(G,h,"ctr"))), 0);
  const dv = ctrlDef(G, s, d);
  const e = P.ctrl_exp;
  return {a, dv, pr: Math.pow(a,e)/(Math.pow(a,e)+Math.pow(dv,e))};
}
function cashForecast(){
  const p = me(); let hire = 0;
  if (UI.pend.hire){ const [slot,loc] = UI.pend.hire; hire = hireCost(G,p,G.queue[p][slot],loc); }
  if (UI.pend.buyVeh){ const [k,loc] = UI.pend.buyVeh; hire += hireCost(G,p,k,loc); }
  let eq = 0;
  for (const gid in UI.pend.gangs){ const o = UI.pend.gangs[gid]; if (o[0]==="equip"){ const g = G.gangs[gid]; if (g) eq += itemCost(G,g,o[1]); } }
  const br = [...UI.pend.bribe].reduce((a,l) => a + bribeCost(G,G.sec[l]), 0);
  return {hire, eq, br, inc: incomeOf(G,p), upk: upkeepOf(G,p)};
}


// ----- conseils
function closeReport(){ UI.report = null; if (G && !G.over && !UI.setup && UI.autoAdv !== false){ UI.advQ = null; advise(); } else render(); }
function advise(){
  const p = me(), rs = G.rs; let od;
  try { od = AI.decide(G, p, {noDip:true}); } finally { G.rs = rs; }
  const gangs = {};
  const hostile = o => { // jamais conseiller une agression contre une faction avec laquelle on n'est pas en guerre
    if (!o || !G.dip) return false;
    let tgt = null;
    if (o[0]==="attack"){ const t = G.gangs[o[1]]; tgt = t ? t.owner : null; }
    else if (o[0]==="control"){ tgt = null; }
    return tgt !== null && tgt !== p && !atWar(G, p, tgt);
  };
  const ctl = (g,o) => o && o[0]==="control" && G.dip && (() => { const t = G.sec[g.loc].owner; return t !== null && t !== p && !atWar(G, p, t); })();
  const taken = {}; // sites déjà visés par un conseil ou un ordre
  for (const g of myGangs()){ const o = UI.pend.gangs[g.id]; if (o && o[0]==="influence") taken[g.loc+":"+o[1]] = 1; }
  for (const g of myGangs()){ if (g.isNew || UI.pend.gangs[g.id]) continue; let o = od.gangs && od.gangs[g.id]; if (hostile(o) || ctl(g,o)) o = null;
    if (o && o[0]==="influence") taken[g.loc+":"+o[1]] = 1;
    if (o) gangs[g.id] = o; }
  // influence : un squad sans mission utile (ou en simple chaos) travaille sur les sites pas encore contrôlés de son secteur
  for (const g of myGangs()){
    if (g.isNew || UI.pend.gangs[g.id]) continue; const o = gangs[g.id];
    if (o && o[0] !== "chaos") continue;
    const s = G.sec[g.loc]; if (s.owner !== p || s.cops > 0 || influenceDice(G,g) <= 0) continue;
    let best = -1, rem = 1e9;
    s.sites.forEach((n,i) => { if (s.active[i] || taken[g.loc+":"+i]) return; const r = SITES[n].resist - (s.prog[i]||0); if (r < rem){ rem = r; best = i; } });
    if (best >= 0){ gangs[g.id] = ["influence", best]; taken[g.loc+":"+best] = 1; }
  }
  UI.adv = {gangs, hire: UI.pend.hire ? null : (od.hire || null)};
  UI.advOpen = true; render();
}
function advLabel(o,id){ const g = G.gangs[id]; return o[0]==="equip" ? "Équiper : "+o[1]+(g?" (¤"+itemCost(G,g,o[1])+")":"") : orderLabel(o); }
function advApply(id){
  const o = UI.adv && UI.adv.gangs[id]; const g = G.gangs[id]; if (!o || !g) return;
  if (o[0]==="equip"){ const err = actEquip(G, me(), id, o[1]); UI.note = err || (o[1]+" équipé."); }
  else if (o[0]==="move" || o[0]==="attack" || validOrder(g,o)) UI.pend.gangs[id] = o;
  delete UI.adv.gangs[id]; render();
}
function advApplyAll(){ for (const id of Object.keys(UI.adv.gangs)) advApply(+id); if (UI.adv.hire){ const [sl,loc] = UI.adv.hire; if (!UI.pend.hire){ const k = G.queue[me()][sl]; if (G.cash[me()] >= hireCost(G,me(),k,loc)){ UI.pend.hire = [sl,loc]; UI.pend.dismiss = null; } } UI.adv.hire = null; } UI.advOpen = false; render(); }
function advRow(id){ const o = UI.adv.gangs[id]; return `<div class="ord" style="border-color:#35574f"><b style="color:#9fd0c4">💡 Conseil :</b> ${esc(advLabel(o,id))} <button onclick="advApply(${id})">Appliquer</button></div>`; }
// ---------- analyses de conseil ----------
const SLOTS4 = ["m","r","a","x"];
function advName(g){ return `<b style="color:${OC[g.owner]}">${esc(nm(g.kind))}</b> <span class="dim">${sid(g.loc)}</span>`; }
function advOrdTxt(g){ const o = UI.pend.gangs[g.id]; return o ? esc(orderLabel(o)) : '<span class="amb">sans ordre</span>'; }
function advResearchers(){
  const p = me(), rows = myGangs().filter(g => !g.isNew).map(g => ({g, d: researchDice(G,g), r: stat(G,g,"res")})).filter(x => x.d > 0).sort((a,b) => b.d - a.d || b.r - a.r);
  return rows.slice(0,5).map(x => {
    const its = Object.keys(ITEMS).filter(it => !G.researched[p].has(it) && canResearch(G,x.g,it)).sort((a,b) => ITEMS[b].tec - ITEMS[a].tec || (ITEMS[a].rc-(G.rprog[p][a]||0)) - (ITEMS[b].rc-(G.rprog[p][b]||0)));
    const t = its[0];
    return {g:x.g, line: `${advName(x.g)} — <b>${x.d} dés</b> de recherche (Rech ${x.r}) · tech ${GANGS[x.g.kind].tec} · ${advOrdTxt(x.g)}`,
      sub: t ? `Recherche possible : <b>${esc(t)}</b> (reste ${ITEMS[t].rc-(G.rprog[p][t]||0)}/${ITEMS[t].rc})${its.length>1?` · ${its.length-1} autre(s)`:""}` : `<span class="dim">Rien de plus à rechercher depuis ${sid(x.g.loc)} (il faut un squad de tech suffisante dans un secteur à labo actif pour les paliers 6+).</span>`, order: t ? ["research", t] : null};
  });
}
function advIce(){
  const rows = myGangs().filter(g => !g.isNew).map(g => ({g, det: stat(G,g,"det")})).sort((a,b) => b.det - a.det);
  const cur = G.dip ? G.dip.csB[me()] : 0, nIce = myGangs().filter(g => g.order && g.order[0]==="investigate" && g.order[1]===me()).length;
  const pendIce = myGangs().filter(g => UI.pend.gangs[g.id] && UI.pend.gangs[g.id][0]==="investigate" && UI.pend.gangs[g.id][1]===me()).length;
  return {cur, pendIce, rows: rows.slice(0,4).map(x => ({g:x.g, line: `${advName(x.g)} — Détection <b>${x.det}</b> → ICE <b>+${2+Math.floor(x.det/6)}</b> de contre-mesure · ${advOrdTxt(x.g)}`}))};
}
function advAgents(){
  const min = G.P.op_min_stl ?? 6;
  return myGangs().filter(g => !g.isNew).map(g => ({g, s: stat(G,g,"stl")})).filter(x => x.s >= min).sort((a,b) => b.s - a.s).slice(0,3);
}
// valeur d'un objet POUR CE squad : profil tireur / martialiste, besoin de furtivité, mobilité
function advWeights(g, items){
  const b = GANGS[g.kind], melee = Math.max(b.bla||0, b.fig||0, b.mar||0), shoot = b.ran||0;
  const hasR = items.some(x => ITEMS[x].ran > 0), hasM = items.some(x => (ITEMS[x].bla||0)+(ITEMS[x].fig||0)+(ITEMS[x].mar||0) > 0);
  let rw = shoot >= melee ? 1.5 : .5, mw = shoot >= melee ? .5 : 1.5;
  if (hasR) rw = Math.max(rw, 1.3); if (hasM) mw = Math.max(mw, 1.3);
  const o = UI.pend.gangs[g.id] || g.order, sneaky = (b.stl||0) >= 6 || (o && (o[0]==="hide" || o[0]==="investigate" || o[0]==="op"));
  const infl = o && o[0]==="influence", res = o && o[0]==="research";
  return {rw, mw, sw: sneaky ? .8 : .12, iw: infl ? .8 : .25, resw: res ? .8 : .2};
}
function advScore(g, it, items){
  const d = ITEMS[it], w = advWeights(g, items);
  const b = GANGS[g.kind], melee = Math.max(b.bla||0, b.fig||0, b.mar||0), shootRole = items.some(x => ITEMS[x].ran > 0) || ((b.ran||0) >= melee && !items.some(x => (ITEMS[x].bla||0)+(ITEMS[x].fig||0)+(ITEMS[x].mar||0) > 0));
  const mel = (d.bla||0)+(d.fig||0)+(d.mar||0), ranV = d.ran||0;
  // un malus dans la spécialité du squad est rédhibitoire (Force Field −Tir sur un tireur)
  const ranS = ranV < 0 ? ranV * (shootRole ? 4 : .5) : ranV * w.rw, melS = mel < 0 ? mel * (shootRole ? .5 : 4) : mel * w.mw;
  return (d.def||0)*1 + (d.mov||0)*1 + (d.com||0)*1.2 + (d.str||0)*.8 + melS + ranS + (d.stl||0)*w.sw + (d.det||0)*.3 + (d.hel||0)*.5 + (d.inf||0)*w.iw + (d.res||0)*w.resw + (d.ctr||0)*.2 + (d.cha||0)*.15;
}
function advWhy(g, it, items){
  const d = ITEMS[it], w = advWeights(g, items), ps = [], ns = [];
  const add = (lab, v, wt) => { if (!v) return; const s = v*wt; (v>0 ? ps : ns).push([Math.abs(s), `${lab}${v>0?"+":"−"}${Math.abs(v)}${v<0&&wt<.3?" (sans importance pour ce squad)":""}`]); };
  add("Déf", d.def, 1); add("Mouv", d.mov, 1); add("Tir", d.ran, w.rw); add("Mêlée", (d.bla||0)+(d.fig||0)+(d.mar||0), w.mw); add("Fur", d.stl, w.sw); add("Soin", d.hel, .5); add("Infl", d.inf, w.iw); add("Combat", d.com, 1.2);
  const best = ps.sort((a,b)=>b[0]-a[0]).slice(0,3).map(x=>x[1]), bad = ns.sort((a,b)=>b[0]-a[0]).slice(0,2).map(x=>x[1]);
  return best.join(", ") + (bad.length ? " · malus : "+bad.join(", ") : " · aucun malus notable");
}
function advUnder(){
  const p = me(), out = [];
  for (const g of myGangs()){
    const virt = g.items.slice(), gaps = [];
    for (const sl of ["m","r","x","a"]){   // armes d'abord, l'armure se juge sur la panoplie obtenue
      const cur = virt.find(x => slotOf(x)===sl), rest = virt.filter(x => slotOf(x)!==sl);
      const base = cur ? advScore(g, cur, rest.concat([cur])) : 0;
      const cands = [...G.researched[p]].filter(it => slotOf(it)===sl && canUse(g,it) && it !== cur)
        .map(it => ({it, s: advScore(g, it, rest.concat([it]))})).sort((a,b) => b.s - a.s);
      const best = cands[0]; if (!best || best.s - base < 1.5) continue;
      gaps.push({sl, cur, best: best.it, gap: best.s - base, cost: itemCost(G,g,best.it), refund: cur ? sellValue(cur) : 0, why: advWhy(g, best.it, rest.concat([best.it]))});
      virt.splice(0, virt.length, ...rest, best.it);
    }
    if (gaps.length) out.push({g, gaps: gaps.sort((a,b) => b.gap-a.gap), total: gaps.reduce((s,x)=>s+x.gap,0) * (1 + g.force/20)});
  }
  return out.sort((a,b) => b.total - a.total).slice(0,8);
}
function advInfluence(){
  const p = me(), out = [], W = G.P.site_cash_mult || 1;
  for (const s of G.sec){
    if (s.owner !== p) continue;
    s.sites.forEach((n,i) => {
      if (s.active[i]) return; const d = SITES[n];
      const rem = Math.max(0, d.resist - (s.prog[i]||0));
      let score = (d.cas||0)*W*3 + (d.sup||0) + Math.max(0,-(d.tol||0))*.5 + (d.tl ? 2 : 0) + (d.ed ? 1.5 : 0);
      for (const st of Object.keys(STAT_LONG)) if (d[st] > 0) score += d[st]*.4;
      score -= rem/12;
      const here = myGangs().filter(g => g.loc===s.loc && !g.isNew && influenceDice(G,g) > 0).sort((a,b) => influenceDice(G,b)-influenceDice(G,a));
      const targeted = myGangs().find(g => UI.pend.gangs[g.id] && UI.pend.gangs[g.id][0]==="influence" && g.loc===s.loc && UI.pend.gangs[g.id][1]===i);
      let who = null; if (!targeted){ const free = here.find(g => !UI.pend.gangs[g.id] || UI.pend.gangs[g.id][0]==="chaos"); who = free || null; }
      let far = null;
      if (!targeted && !who){ far = myGangs().filter(g => !g.isNew && !UI.pend.gangs[g.id] && influenceDice(G,g) > 0).sort((a,b) => cheb(a.loc,s.loc) - cheb(b.loc,s.loc) || influenceDice(G,b)-influenceDice(G,a))[0] || null; }
      out.push({s, i, n, d, rem, score, here, targeted, who, far, forgotten: !targeted});
    });
  }
  return out.sort((a,b) => b.score - a.score).slice(0,8);
}
function advThreats(){
  const p = me(), out = [];
  for (const s of G.sec){ if (s.owner !== p) continue; const en = visEnemies(s.loc); if (en.length) out.push({s, en}); }
  return out;
}
function advChaosRisks(){
  const seen = new Set(), out = [];
  for (const g of myGangs()){ const o = UI.pend.gangs[g.id]; if (!o || o[0] !== "chaos" || seen.has(g.loc)) continue; seen.add(g.loc); const f = chaosForecast(g.loc); if (f) out.push({loc:g.loc, f}); }
  return out.sort((a,b) => b.f.risk - a.f.risk);
}
function advFighters(){ return myGangs().filter(g => !g.isNew).map(g => ({g, a: atk(G,g)+g.force, d: stat(G,g,"def")})).sort((a,b) => b.a - a.a).slice(0,5); }
function advEquip(gid, it){
  const g = G.gangs[gid]; if (!g) return; const cur = g.items.find(x => slotOf(x)===slotOf(it));
  if (cur && G.cash[me()] + sellValue(cur) < itemCost(G,g,it)){ UI.note = "Pas assez de cash."; render(); return; }
  if (cur) actSell(G, me(), gid, cur);
  const err = actEquip(G, me(), gid, it); UI.note = err || (it+" équipé."); render();
}
function advQ(q){ UI.advQ = UI.advQ === q ? null : q; render(); }
function advReport(){
  const p = me(), L = [];
  const f = cashForecast(), net = f.inc - f.upk;
  const idle = myGangs().filter(g => !g.isNew && !UI.pend.gangs[g.id]).length;
  L.push([idle ? "amb" : "ph", idle ? `${idle} squad(s) sans ordre.` : "Tous les squads ont un ordre.", null]);
  L.push([net >= 0 ? "ph" : "red", `Cash ¤${fmt(G.cash[p])} · ${net>=0?"+":""}${fmt(net)}/t (revenus ${fmt(f.inc)}, entretien ${fmt(f.upk)}).`, null]);
  const risks = advChaosRisks().filter(x => x.f.risk >= .2);
  if (risks.length) L.push(["red", `Risque de descente : ${risks.map(x => sid(x.loc)+" "+Math.round(x.f.risk*100)+" %").join(", ")}.`, "risk"]);
  const th = advThreats();
  if (th.length) L.push(["amb", `${th.reduce((n,x)=>n+x.en.length,0)} troupe(s) adverse(s) chez vous (${th.map(x=>sid(x.s.loc)).join(", ")}).`, "threat"]);
  const inf = advInfluence().filter(x => x.forgotten && (x.who || x.far) && x.score > 1);
  if (inf.length) L.push(["amb", `${inf.length} site(s) à influencer sans ordre${inf[0] ? ` — le plus rentable : ${esc(inf[0].n)} en ${sid(inf[0].s.loc)}` : ""}.`, "infl"]);
  const un = advUnder();
  if (un.length) L.push(["amb", `${un.length} squad(s) sous-équipé(s)${un[0] ? ` — priorité : ${esc(nm(un[0].g.kind))} (${esc(nm(un[0].gaps[0].best))})` : ""}.`, "under"]);
  const rs = advResearchers();
  const idleR = rs.filter(x => !UI.pend.gangs[x.g.id] && x.order);
  if (idleR.length) L.push(["amb", `${idleR.length} chercheur(s) disponible(s), dont ${esc(nm(idleR[0].g.kind))} (${researchDice(G,idleR[0].g)} dés).`, "res"]);
  const ice = advIce();
  L.push([ice.cur || ice.pendIce ? "ph" : "dim", ice.cur || ice.pendIce ? `ICE actif : contre-mesure +${ice.cur}${ice.pendIce?` (+${ice.pendIce} ordre(s) en attente)`:""}.` : "Aucun ICE actif : vos technologies sont exposées au Datajack.", "ice"]);
  return L;
}
const ADV_BTNS = [["res","Meilleur chercheur"],["ice","Meilleur ICE"],["under","Sous-équipés"],["infl","À influencer"],["threat","Menaces chez moi"],["risk","Risque de descente"],["fight","Meilleurs combattants"],["orders","Ordres suggérés"]];
function advAnswer(){
  const q = UI.advQ; if (!q) return "";
  const box = h => `<div class="advans">${h}</div>`;
  if (q === "res"){ const r = advResearchers(); return box(`<h3>Meilleurs chercheurs</h3>${r.length ? r.map(x => `<div class="ord">${x.line}<br><span style="font-size:12px">${x.sub}</span> <button onclick="openAdv(${x.g.id})">Fiche</button></div>`).join("") : '<p class="dim">Aucun squad n\'a de dés de recherche.</p>'}<p class="dim" style="font-size:11px">Dés de recherche = Recherche × coefficient × bonus du secteur (sabotage : −70 %).</p>`); }
  if (q === "ice"){ const c = advIce(), ag = advAgents(); return box(`<h3>Meilleur ICE</h3><p class="dim" style="font-size:12px">Un squad en ICE quitte la carte et donne à toute votre faction un bonus de Détection de 2 + Détection/6 (plafond 8) contre les opérations adverses ; il compte double contre un Datajack. Actuellement : <b>+${c.cur}</b>${c.pendIce?` (+${c.pendIce} ordre en attente)`:""}.</p>${c.rows.map(x => `<div class="ord">${x.line} <button onclick="setOrder(${x.g.id},['investigate',${me()}])">Mettre en ICE</button> <button onclick="openAdv(${x.g.id})">Fiche</button></div>`).join("")}${ag.length?`<h3>Meilleurs agents de black ops (Furtivité ≥ ${G.P.op_min_stl})</h3>${ag.map(x => `<div class="ord">${advName(x.g)} — Furtivité <b>${x.s}</b> · ${advOrdTxt(x.g)} <button onclick="openAdv(${x.g.id})">Fiche</button></div>`).join("")}`:""}`); }
  if (q === "under"){ const u2 = advUnder(); return box(`<h3>Squads sous-équipés</h3>${u2.length ? u2.map(x => `<div class="ord">${advName(x.g)} <span class="dim">Force ${x.g.force} · tech ${GANGS[x.g.kind].tec}</span>${x.gaps.map(y => `<div style="font-size:12px;margin:2px 0 2px 10px">${esc(SLOT_NAMES[y.sl])} : ${y.cur?esc(nm(y.cur)):'<span class="red">vide</span>'} → <b>${esc(nm(y.best))}</b> <span class="gold">¤${Math.max(0,y.cost-y.refund)}</span><br><span class="dim">${y.why}</span>${y.refund?` <span class="dim">(ancien revendu ¤${y.refund})</span>`:""} <button ${G.cash[me()]+y.refund>=y.cost?"":"disabled"} onclick='advEquip(${x.g.id},${JSON.stringify(y.best)})'>Équiper</button></div>`).join("")}<button onclick="openAdv(${x.g.id})">Fiche</button></div>`).join("") : '<p class="dim">Tous vos squads portent le meilleur matériel que vous avez recherché pour leur niveau.</p>'}<p class="dim" style="font-size:11px">Chaque objet est jugé pour le squad : un tireur pèse le Tir, un martialiste la mêlée, la Furtivité compte surtout pour les squads furtifs ; les armes sont choisies avant l'armure.</p>`); }
  if (q === "infl"){ const r = advInfluence(); return box(`<h3>Sites à influencer sur votre territoire</h3>${r.length ? r.map(x => { const why = siteEff(x.n).join(" · "); const st = x.targeted ? `<span class="ph">ordre en cours : ${esc(nm(x.targeted.kind))}</span>` : x.who ? `<span class="amb">oublié</span> — ${esc(nm(x.who.kind))} est déjà sur place (${influenceDice(G,x.who)} dés)` : x.far ? `<span class="red">aucun squad sur place</span> — le plus proche libre : ${esc(nm(x.far.kind))} en ${sid(x.far.loc)}` : '<span class="red">aucun squad d\'influence disponible</span>'; return `<div class="ord"><b>${esc(x.n)}</b> <span class="dim">${sid(x.s.loc)}</span> · reste ${x.rem}/${x.d.resist}<br><span style="font-size:12px">Pourquoi : ${esc(why||"aucun effet")}</span><br><span style="font-size:12px">${st}</span> ${x.who ? `<button onclick="advInfl(${x.who.id},${x.i})">Ordonner l'influence</button>` : ""}</div>`; }).join("") : '<p class="dim">Tous les sites de votre territoire sont contrôlés.</p>'}<p class="dim" style="font-size:11px">Classé par intérêt : cash, soutien, tolérance, bonus de stats, labo, moins la résistance restante.</p>`); }
  if (q === "threat"){ const t = advThreats(); return box(`<h3>Troupes adverses sur votre territoire</h3>${t.length ? t.map(x => `<div class="ord"><b>${sid(x.s.loc)}</b> ${esc(x.s.name||"")}${x.en.map(e => { const r = G.dip ? relOf(G,me(),e.owner) : "war"; return `<div style="font-size:12px;margin-left:10px">${esc(nm(e.kind))} — ${esc(G.names[e.owner])} · ${REL_FR[r]||r} · Force ${e.force}</div>`; }).join("")}<div style="font-size:12px" class="dim">Un intrus en paix peut être repoussé sans pénalité (légitime défense).</div></div>`).join("") : '<p class="dim">Aucune troupe adverse repérée chez vous (les squads cachés échappent à votre Détection).</p>'}`); }
  if (q === "risk"){ const r = advChaosRisks(); return box(`<h3>Risque de descente de police</h3>${r.length ? r.map(x => `<div class="ord"><b>${sid(x.loc)}</b> — ~${fmt(x.f.mean)} succès contre tolérance ${x.f.t} · <span class="${x.f.risk>=.5?"red":x.f.risk>=.2?"amb":"ph"}">${Math.round(x.f.risk*100)} %</span> de descente · gain ≈ ¤${fmt(x.f.cash)}</div>`).join("") : '<p class="dim">Aucun ordre de chaos en attente.</p>'}<p class="dim" style="font-size:11px">Ne compte que vos propres squads ; les autres overlords ajoutent leurs succès.</p>`); }
  if (q === "fight"){ const r = advFighters(); return box(`<h3>Meilleurs combattants</h3>${r.map(x => `<div class="ord">${advName(x.g)} — Attaque <b>${x.a}</b> · Défense ${x.d} · Force ${x.g.force} · ${advOrdTxt(x.g)} <button onclick="openAdv(${x.g.id})">Fiche</button></div>`).join("")}`); }
  if (q === "orders") return box(ordersAdviceHTML());
  return "";
}
function advInfl(gid, i){ const g = G.gangs[gid]; if (!g) return; setOrder(gid, ["influence", i]); UI.advOpen = true; }
function ordersAdviceHTML(){
  const rows = Object.keys(UI.adv.gangs).map(id => { const g = G.gangs[id]; if (!g) return ""; const o = UI.adv.gangs[id];
    return `<tr><td><b style="color:${OC[g.owner]}">${esc(nm(g.kind))}</b> <span class="dim">${sid(g.loc)}</span></td><td>${esc(advLabel(o,+id))}</td><td><button onclick="advApply(${id})">Appliquer</button> <button onclick="openAdv(${id})" title="Ouvrir la fiche du squad">Fiche</button></td></tr>`; }).join("");
  let hire = ""; if (UI.adv.hire){ const k = G.queue[me()][UI.adv.hire[0]]; hire = `<div class="ord">Recrutement conseillé : <b>${esc(nm(k))}</b> (¤${hireCost(G,me(),k,UI.adv.hire[1])}) en ${sid(UI.adv.hire[1])}</div>`; }
  return `<h3>Ordres suggérés</h3><div class="dim" style="font-size:12px">Ordres que jouerait l'IA à votre place pour vos squads sans ordre. Rien n'est appliqué tant que vous ne validez pas.</div>${hire}${rows?`<table style="margin-top:6px"><tr><th>Squad</th><th>Conseil</th><th></th></tr>${rows}</table>`:'<p class="dim">Aucun conseil : tous vos squads ont un ordre.</p>'}<p><button class="hot" onclick="advApplyAll()">Tout appliquer</button></p>`;
}
function adviceHTML(){
  const rep = advReport();
  return `<div class="modal" onclick="UI.advOpen=false;render()"><div onclick="event.stopPropagation()" style="max-width:820px"><div class="row" style="justify-content:space-between"><h2 style="margin:0">💡 Conseils · tour ${G.turn+1}</h2><button class="chev" onclick="UI.advOpen=false;render()" title="Fermer">${chevI(0)}</button></div>
   <h3>Rapport du tour</h3>${rep.map(([c,t,q]) => `<div class="advline ${c}">${t}${q?` <button class="lnk" onclick="advQ('${q}')">détail</button>`:""}</div>`).join("")}
   <h3 style="margin-top:10px">Questions</h3><div class="row" style="gap:5px;flex-wrap:wrap">${ADV_BTNS.map(([k,l]) => `<button class="${UI.advQ===k?"on":""}" onclick="advQ('${k}')">${l}</button>`).join("")}</div>
   ${advAnswer()}
   <p class="row" style="margin-top:10px;justify-content:space-between"><label class="dim" style="font-size:12px"><input type="checkbox" ${UI.autoAdv!==false?"checked":""} onchange="UI.autoAdv=this.checked;try{localStorage.setItem('co_autoadv',this.checked?'1':'0')}catch(e){}"> Ouvrir ce rapport à chaque tour</label><button onclick="UI.advOpen=false;render()">Fermer</button></p></div></div>`;
}
function openAdv(id){ UI.advOpen = false; openGang(id); }

function preflightHTML(){
  return `<div class="modal"><div onclick="event.stopPropagation()"><h2>Opérations compromises ?</h2><div class="dim" style="font-size:12px">Vos agents pensent avoir été repérés. Annuler coûte un tiers de l'opération, sans exposition. Poursuivre : le résultat reste incertain.</div>
  ${UI.pre.map((x,i) => { const g = G.gangs[x.gid]; return `<div class="dpanel"><b>${esc(OP_KINDS[x.kind].name)}</b> — ${g?nm(g.kind):"?"} en ${sid(x.loc)} contre <span style="color:${OC[x.victim]}">${esc(G.names[x.victim])}</span> <span class="dim">· risque d'être repéré ${Math.round(x.risk*100)} %</span><br>
  <button class="${x.go?"hot":""}" onclick="UI.pre[${i}].go=true;render()">Poursuivre</button> <button class="${x.go?"":"hot"}" onclick="UI.pre[${i}].go=false;render()">Annuler</button></div>`; }).join("")}
  <p><button class="hot" onclick="endTurn(UI.pre.filter(x=>!x.go).map(x=>x.gid))">Valider et finir le tour</button> <button onclick="UI.preOpen=false;UI.pre=null;render()">Retour</button></p></div></div>`;
}
function renderModal(){
  const m = $("modal");
  if (UI.svOpen){ $("modal").innerHTML = savesHTML(); return; }
  if (UI.helpOpen){ renderHelpModal(); return; }
  if (G && !UI.setup && !G.over && UI.preOpen && UI.pre){ m.innerHTML = preflightHTML(); return; }
  if (G && !UI.setup && !G.over && !UI.report && UI.treeOpen){ m.innerHTML = treeHTML(); return; }
  if (G && !UI.setup && !G.over && !UI.report && UI.advOpen && UI.adv){ m.innerHTML = adviceHTML(); return; }
  if (G && !UI.setup && !G.over && !UI.report && UI.ecoOpen){ m.innerHTML = ecoHTML(); return; }
  if (G && !UI.setup && !G.over && !UI.report && UI.sqOpen){ m.innerHTML = squadsHTML(); return; }
  if (G && !UI.setup && !G.over && !UI.report && UI.vehOpen){ m.innerHTML = vehHTML(); return; }
  if (G && !UI.setup && !G.over && !UI.report && UI.gpop){ m.innerHTML = gangPopupHTML(); return; }
  if (G && !UI.setup && G.over){
    const w = G.over.winner, win = w === me();
    m.innerHTML = `<div class="modal"><div>${typeof IMG!=="undefined"?(G.over.lost?(IMG.splash_defeat?`<img class="splash" alt="" src="${IMG.splash_defeat}">`:""):(IMG["splash_win_"+G.mode]||IMG.victory)?`<img class="splash" alt="" src="${IMG["splash_win_"+G.mode]||IMG.victory}">`:""):""}<div class="title" style="font-size:20px">${G.over.lost?"VOUS ÊTES MORT":win?"VOUS RÉGNEZ SUR LES RUINES":"UN AUTRE RÈGNE"}</div>
      <p>${esc(G.over.why)} ${w!=null&&!win?`Vainqueur : <b style="color:${OC[w]}">${esc(G.names[w])}</b>.`:""} (tour ${G.over.turn})</p>
      ${rankHTML()}${UI.report?`<h3>Dernier tour</h3>${UI.report.evs.map(e=>`<div class="ev k-${e.kind}">${esc(e.text)}</div>`).join("")}`:""}
      <p>${G.over.lost?"":`<button class="hot" onclick="keepPlaying()" title="La victoire est actée, la partie continue sans limite de tours. Seule votre élimination y met fin.">Continuer à jouer</button> `}<button class="${G.over.lost?"hot":""}" onclick="UI.setup=true;G=null;UI.report=null;render()">Nouvelle partie</button></p></div></div>`;
    return;
  }
  if (G && !UI.setup && UI.report){ m.innerHTML = reportHTML(UI.report); return; }
  m.innerHTML = "";
}

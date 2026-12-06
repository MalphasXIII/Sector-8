// ===== DIPLOMATIE · OPÉRATIONS CLANDESTINES · ENQUÊTE =====
const DIP_P = {
  compat_peace:0.07, compat_border:-0.10, compat_ally:0.2, cb_turns:15,
  franchisé_pct:0.2, ally_min:3, integ_min:6, integ_turns:8, dom_share:0.28, coal_mid:0.5,
  sale_memory:20, offer_life:4, war_max:2, spy_mult:1, war_rate:1,
  op_min_stl:6, op_cost:{sabo:3, unrest:9, purge:22, kill:18}, op_cd:3, sabo_turns:6, sabo_mult:0.3, op_abort:0.34,
  big_power:26, contract_cap:0.75, inv_base:2, inv_step:2, inv_risk:0.10, dossier_life:25,
};
const OP_KINDS = {
  sabo:   {name:"Brownout",          sev:1, once:false, desc:"Chute des revenus et de la recherche du secteur et de ses voisins tenus par la cible (6 tours)"},
  unrest: {name:"Coup de force",       sev:2, once:false, desc:"Le secteur devient neutre (hors QG)"},
  kill:   {name:"Flatline",sev:4, once:true, contract:true, desc:"Contrat : élimine un lieutenant adverse"},
  purge:  {name:"Datajack",sev:3, once:true,  desc:"L'adversaire perd une technologie acquise (son matériel porté reste) ; vous la gagnez si vous ne l'aviez pas. Un ICE actif chez la cible compte double contre lui."},
};
const REL_FR = {peace:"Paix", war:"Guerre", ally:"Pacte", vassal:"Franchise"};
// traits diplomatiques par profil d'IA : loy=loyauté, treach=goût de la trahison, spy=appétit d'espionnage, greed=avidité, info=usage des dossiers
const DIPT = {
  greedy:{loy:.4,treach:.5,spy:.3,greed:.9,info:"sell"}, raider:{loy:.3,treach:.6,spy:.2,greed:.5,info:"reveal"},
  economist:{loy:.7,treach:.2,spy:.1,greed:.8,info:"sell"}, scientist:{loy:.6,treach:.3,spy:.5,greed:.5,info:"ransom"},
  stealth:{loy:.3,treach:.7,spy:1.0,greed:.6,info:"ransom"}, balanced:{loy:.5,treach:.4,spy:.4,greed:.5,info:"sell"},
  turtle:{loy:.8,treach:.1,spy:.1,greed:.4,info:"bury"},
};
const dtr = (G,p) => DIPT[(G.prof && G.prof[p]) || "balanced"] || DIPT.balanced;
const clampN = (x,a,b) => Math.max(a, Math.min(b, x));

function dipInit(G){
  const n = G.n, mk = f => Array.from({length:n}, (_,a) => Array.from({length:n}, (_,b) => f(a,b)));
  G.dip = {rel: mk(() => "peace"), compat: mk((a,b) => a===b ? 0 : Math.round((G.r()*4-2)*10)/10), cb: mk(() => -1), since: mk(() => 0),
    rep: Array(n).fill(0), master: Array(n).fill(null), tribs: [], sold: [], inbox: [], facts: [], dossiers: Array.from({length:n}, () => []),
    nf: 0, no: 0, nd: 0, pre: {}, csB: Array(n).fill(0), dom: null, suspLog: [], stat: {wars:0, betray:0, ops:0, hidden:0, seen:0, fail:0, crit:0, deals:0, dossier:0}};
}
const dipEnsure = G => { if (!G.dip) dipInit(G); };
const relOf = (G,a,b) => G.dip.rel[a][b];
const atWar = (G,a,b) => !G.dip || G.dip.rel[a][b] === "war";
const hasCb = (G,a,b) => G.dip && G.dip.cb[a][b] >= G.turn;
const cbSet = (G,a,b) => { G.dip.cb[a][b] = G.turn + G.P.cb_turns; };
const addCompat = (G,a,b,d) => { if (a !== b) G.dip.compat[a][b] = clampN(G.dip.compat[a][b] + d, -10, 10); };
const repAdd = (G,p,d) => { G.dip.rep[p] = clampN(G.dip.rep[p] + d, -10, 5); };
function setRel(G,a,b,st){ G.dip.rel[a][b] = st; G.dip.rel[b][a] = st; G.dip.since[a][b] = G.dip.since[b][a] = G.turn; }
const alive = G => [...Array(G.n).keys()].filter(p => G.alive[p]);
const allyList = (G,p) => alive(G).filter(q => q !== p && G.dip.rel[p][q] === "ally");
const warList = (G,p) => alive(G).filter(q => q !== p && G.dip.rel[p][q] === "war");
function strength(G,p){ return sectorCount(G,p) + 0.15*gangCount(G,p); }
function contacts(G,a,b){ let c = 0; for (const s of G.sec) if (s.owner === a) for (const m of TOPO.adj[s.loc]) if (G.sec[m].owner === b) c++; return c; }
// ---- puissance militaire et street cred ----
function gangPower(G, g, full){ return Math.round((full ? 10 : Math.max(0,g.force)) + Math.max(0,atkInfo(G,g).val)*0.8 + Math.max(0,stat(G,g,"def"))*0.8 + 2*(g.lvl||1) + GANGS[g.kind].tec*0.5); }
function overlordPower(G, p){ return gl(G).filter(g => g.owner === p).reduce((a,g) => a + gangPower(G,g), 0); }
function streetCred(G, p){
  const A = alive(G), avg = A.reduce((a,q) => a + overlordPower(G,q), 0) / Math.max(1, A.length);
  return clampN(G.dip.rep[p] + 3*((avg > 0 ? overlordPower(G,p)/avg : 1) - 1), -10, 8);
}
function dipOnKill(G, g){ // faire sauter un gros coûte de la street cred à son propriétaire
  if (!G.dip) return; const pw = gangPower(G,g,true);
  if (pw >= G.P.big_power){ const loss = clampN((pw - G.P.big_power + 6)/12, 0.3, 2); repAdd(G, g.owner, -loss); ev(G,"dip",`${g.kind} (${pname(G,g.owner)}) était un gros calibre (${pw}) : street cred −${loss.toFixed(1)}`,g.loc,[g.owner]); }
}
// ---- contrats Flatline ----
function contractList(G, victim){
  return gl(G).filter(g => g.owner === victim && !g.away && !GANGS[g.kind].veh).map(g => ({gid:g.id, kind:g.kind, lvl:g.lvl||1, force:g.force, power:gangPower(G,g), items:g.items.length})).sort((a,b) => b.power - a.power).slice(0,5);
}
function contractQuote(G, agent, tgtGid, prep){
  const t = G.gangs[tgtGid]; if (!t || !agent) return null;
  prep = clampN(prep|0, 2, 15);
  const pw = gangPower(G,t), gap = stat(G,agent,"stl") - opDet(G, t.owner, t.loc);
  return {prep, power:pw, gap, prob: clampN(0.25 + 0.04*gap + 0.03*(prep-2) - 0.05*((t.lvl||1)-1), 0.05, G.P.contract_cap), cost: Math.round(4 + pw*0.5 + (15-prep)*0.8)};
}
function contractSign(G, p, agentGid, tgtGid, prep){
  dipEnsure(G); const a = G.gangs[agentGid], t = G.gangs[tgtGid];
  if (!a || !t || a.owner !== p || t.owner === p || !G.alive[t.owner] || GANGS[t.kind].veh) return {ok:false, msg:"Contrat impossible."};
  if (a.isNew || a.contract || a.away || stat(G,a,"stl") < G.P.op_min_stl) return {ok:false, msg:"Agent indisponible ou trop peu furtif."};
  const q = contractQuote(G,a,tgtGid,prep); if (G.cash[p] < q.cost) return {ok:false, msg:"Fonds insuffisants."};
  G.cash[p] -= q.cost; led(G,p,"contract",-q.cost); a.contract = {tgt:tgtGid, victim:t.owner, due:G.turn+q.prep, prob:q.prob, cost:q.cost}; a.away = true; a.order = null;
  ev(G,"dip",`Contrat Flatline signé contre ${t.kind} (${pname(G,t.owner)}) : ${q.prep} tours, ${Math.round(q.prob*100)} %`,null,[p]);
  return {ok:true, msg:`Contrat signé : ${q.prep} tours, ${Math.round(q.prob*100)} % de réussite, ¤${q.cost}.`, q};
}
function contractResolve(G, a){
  const c = a.contract, d = G.dip, p = a.owner, t = G.gangs[c.tgt]; delete a.contract; a.away = false; a.opT = G.turn;
  const home = G.sec[G.hq[p]]?.owner === p ? G.hq[p] : (G.sec.find(s => s.owner === p)?.loc ?? a.loc);
  const loc = t ? t.loc : a.loc; a.loc = home;
  if (!t){ ev(G,"dip",`Contrat Flatline caduc : la cible n'existe plus (${a.kind} rentre au QG)`,null,[p]); return; }
  d.stat.ops++;
  const gap = stat(G,a,"stl") - opDet(G, t.owner, loc), h = clampN(0.5 + 0.07*gap, 0.1, 0.9), me = pname(G,p), vic = pname(G,t.owner), tk = t.kind;
  if (G.r() < c.prob){
    killGang(G, t.id, "contrat", []); giveXp(G, a, 3);
    if (G.r() < h){ d.stat.hidden++; opFact(G,"kill",p,t.owner,loc,0); ev(G,"dip",`Flatline réussi contre ${tk} (${vic}), discret`,loc,[p]); ev(G,"dip",`${tk} éliminé par un contrat : auteur inconnu`,loc,[t.owner]); suspicion(G,t.owner,p,4); }
    else { d.stat.seen++; ev(G,"dip",`Flatline : ${tk} (${vic}) éliminé, ${me} est identifié`,loc,[p,t.owner]); cbSet(G,t.owner,p); repAdd(G,p,-1.6); addCompat(G,t.owner,p,-6); for (const q of alive(G)) if (q!==p&&q!==t.owner) addCompat(G,q,p,-0.6); if (d.rel[p][t.owner] !== "war") declareWar(G,p,t.owner,"contrat découvert"); }
  } else {
    const r = G.r();
    if (r < 0.5){ d.stat.fail++; ev(G,"dip",`Contrat Flatline raté contre ${tk} : ${a.kind} rentre au QG`,null,[p]); opFact(G,"kill",p,t.owner,loc,0); }
    else if (r < 0.85){ d.stat.fail++; ev(G,"dip",`Contrat raté : ${a.kind} (${me}) capturé`,loc,[p,t.owner]); opFact(G,"kill",p,t.owner,loc,1); delete G.gangs[a.id]; addCompat(G,t.owner,p,-3); }
    else { d.stat.crit++; ev(G,"dip",`Contrat raté, ${a.kind} (${me}) grillé, preuves laissées`,loc,[p,t.owner]); opFact(G,"kill",p,t.owner,loc,2); delete G.gangs[a.id]; cbSet(G,t.owner,p); repAdd(G,p,-0.8); addCompat(G,t.owner,p,-4); }
  }
}
const sevOf = k => OP_KINDS[k]?.sev || 1;
const dipLog = (G,text,players) => ev(G,"dip",text,null,players);

// ---- guerre, trahison, incidents ----
function declareWar(G, a, b, why){
  const d = G.dip; if (d.rel[a][b] === "war" || !G.alive[b]) return;
  const was = d.rel[a][b];
  if (was === "vassal"){ if (d.master[a] === b) d.master[a] = null; if (d.master[b] === a) d.master[b] = null; }
  const justified = hasCb(G,a,b);
  setRel(G,a,b,"war"); d.stat.wars++; chr(G,"war",`${pname(G,a)} déclare la guerre à ${pname(G,b)}`,[a,b]);
  d.tribs = d.tribs.filter(t => !((t.from===a&&t.to===b)||(t.from===b&&t.to===a)));
  if (was === "ally"){ d.stat.betray++; repAdd(G,a,-4); for (const q of alive(G)) if (q!==a) addCompat(G,q,a,-3); addCompat(G,b,a,-12); }
  else if (!justified){ repAdd(G,a,-1); addCompat(G,b,a,-5); for (const q of alive(G)) if (q!==a&&q!==b) addCompat(G,q,a,-0.5); }
  else addCompat(G,b,a,-2);
  cbSet(G,b,a);
  dipLog(G,`${pname(G,a)} entre en guerre contre ${pname(G,b)}${was==="ally"?" — DOUBLE-CROSS":justified?" (grief légitime)":""}${why?" : "+why:""}`,[a,b]);
  for (const q of allyList(G,b)) if (q !== a && d.rel[q][a] !== "war" && d.rel[q][a] !== "ally" && G.r() < 0.3 + 0.6*dtr(G,q).loy){
    setRel(G,q,a,"war"); addCompat(G,q,a,-3); cbSet(G,q,a); dipLog(G,`${pname(G,q)} honore son pacte et déclare la guerre à ${pname(G,a)}`,[q,a,b]);
  }
}
// attaque ou prise de secteur : grief
function dipIncident(G, a, b, kind, loc){
  if (!G.dip || a === b || b == null || !G.alive[b]) return;
  const d = G.dip, st = d.rel[a][b];
  for (const s of d.sold) if (s.loc === loc && s.seller === a && s.buyer === b && s.until >= G.turn){
    d.stat.betray++; repAdd(G,a,-4); addCompat(G,b,a,-15); for (const q of alive(G)) if (q!==a&&q!==b) addCompat(G,q,a,-2);
    dipLog(G,`${pname(G,a)} reprend ${sid(loc)} qu'il venait de vendre à ${pname(G,b)} : DOUBLE-CROSS`,[a,b]); s.until = -1;
  }
  // légitime défense : un intrus en paix sur mon territoire peut être attaqué sans grief ni perte de réputation
  if (kind === "attack" && st === "peace" && G.sec[loc].owner === a){ dipLog(G,`${pname(G,a)} repousse un intrus de ${pname(G,b)} en ${sid(loc)} (légitime défense)`,[a,b]); return; }
  if (st !== "war") declareWar(G, a, b, kind === "capture" ? "prise de secteur" : "attaque");
}

// ---- offres ----
function mkOffer(G, from, to, o){ return Object.assign({id: ++G.dip.no, from, to, turn: G.turn}, o); }
function dipValue(G, s){ return 6 + 12*sectorIncome(G,s,s.owner ?? 0) + 3*s.active.filter(Boolean).length; }
function offerText(G,o){
  const f = pname(G,o.from), t = pname(G,o.to);
  switch(o.kind){
    case "peace": return `${f} propose la paix`;
    case "ally": return `${f} propose un pacte`;
    case "vassal": return `${f} propose de devenir votre franchisé`;
    case "demandvassal": return `${f} exige votre franchise`;
    case "tribute": return `${f} offre ${o.amt} ¤/tour pendant ${o.turns} tours contre la paix`;
    case "extort": return `${f} exige ${o.amt} ¤/tour pendant ${o.turns} tours pour ne pas vous attaquer`;
    case "sell": return `${f} vend ${sid(o.loc)} pour ${o.price} ¤`;
    case "buy": return `${f} veut acheter ${sid(o.loc)} pour ${o.price} ¤`;
    case "joint": return `${f} demande de déclarer la guerre à ${pname(G,o.tgt)}`;
    case "integrate": return `${f} propose l'intégration de votre gang`;
    case "ransom": return `${f} détient un dossier sur vous : ${o.price} ¤ pour l'enterrer`;
    case "dsell": return `${f} vend un dossier pour ${o.price} ¤`;
  }
  return o.kind;
}
function dipEval(G, o){ // décision d'une IA (o.to) ; renvoie [accepte, raison]
  const d = G.dip, a = o.from, b = o.to, tr = dtr(G,b), st = d.rel[a][b], cp = d.compat[b][a];
  const sa = strength(G,a), sb = strength(G,b), ratio = sa/Math.max(1,sb);
  switch(o.kind){
    case "peace": { if (st !== "war") return [false,"pas en guerre"]; const w = (G.turn - d.since[a][b])*0.12;
      return [cp*0.4 + w - (sb-sa)*0.15 + streetCred(G,a)*0.1 > 0.5, "refus"]; }
    case "ally": { if (st !== "peace") return [false,"statut"]; const ce = warList(G,a).some(q => warList(G,b).includes(q)) ? 2 : 0;
      return [cp + ce + 3*(tr.loy-0.4) >= G.P.ally_min && streetCred(G,a) > -4 && allyList(G,b).length < 2, "compatibilité insuffisante"]; }
    case "vassal": return [st !== "war" && sb >= sa*1.2 && cp >= -2, "refus"];
    case "demandvassal": return [ratio >= 1.8 && (st === "war" || cp < 4) && !allyList(G,b).includes(a), "refus"];
    case "tribute": return [o.amt >= 1 && (st !== "war" || true), "refus"];
    case "extort": { // exigence acceptée si le rapport de force le permet ET si le montant reste supportable (≤ 25 % des revenus), un seul tribut par couple
      const ok = ratio >= 1.5 && st !== "ally" && o.amt <= 1 + Math.floor(incomeOf(G,b)/4) && !d.tribs.some(t => t.from === b && t.to === a);
      if (!ok) addCompat(G,b,a,-2); return [ok, o.amt > 1 + Math.floor(incomeOf(G,b)/4) ? "montant intenable" : "refus"]; }
    case "sell": { const s = G.sec[o.loc]; return [s && s.owner === a && G.cash[b] >= o.price + 8 && o.price <= dipValue(G,s)*(0.7+0.5*tr.greed) && st !== "war", "prix"]; }
    case "buy": { const s = G.sec[o.loc]; if (!s || s.owner !== b || o.loc === G.hq[b] || st === "war") return [false,"refus"];
      const mine = gl(G).some(g => g.owner===b && g.loc===o.loc);
      return [!mine && o.price >= dipValue(G,s)*(1.1+0.3*tr.greed) && G.cash[a] >= o.price, "prix"]; }
    case "joint": return [st === "ally" && d.rel[b][o.tgt] !== "ally" && d.compat[b][o.tgt] < 2 + 3*tr.loy, "refus"];
    case "integrate": return [st === "vassal" && d.master[b] === a && (G.turn - d.since[a][b]) >= G.P.integ_turns && cp >= G.P.integ_min - 2*tr.loy, "refus"];
    case "ransom": { const f = d.facts.find(x => x.id === o.fid); if (!f) return [false,"?"];
      return [f.author === b && G.cash[b] >= o.price && o.price <= 5*sevOf(f.kind)*(o.level+1) && tr.treach < 0.65, "refus"]; }
    case "dsell": { const f = d.facts.find(x => x.id === o.fid); if (!f) return [false,"?"];
      const val = sevOf(f.kind)*(o.level+1)*2.5*(f.victim === b ? 2 : f.author === b ? 0 : 1) * (tr.greed+0.5);
      return [G.cash[b] >= o.price && o.price <= val, "prix"]; }
  }
  return [false,"?"];
}
function execOffer(G, o){
  const d = G.dip, a = o.from, b = o.to;
  d.stat.deals++;
  switch(o.kind){
    case "peace": setRel(G,a,b,"peace"); addCompat(G,a,b,1); addCompat(G,b,a,1); break;
    case "ally": setRel(G,a,b,"ally"); chr(G,"pact",`${pname(G,a)} et ${pname(G,b)} scellent un pacte`,[a,b]); addCompat(G,a,b,1); addCompat(G,b,a,1);
      for (const x of [a,b]){ const y = x===a ? b : a; for (const s of G.sec) if (s.owner === y) G.explored[x].add(s.loc); } break;
    case "vassal": setRel(G,a,b,"vassal"); d.master[a] = b; break;
    case "demandvassal": setRel(G,a,b,"vassal"); d.master[b] = a; break;
    case "tribute": case "extort": { const [pay,rec] = o.kind === "tribute" ? [a,b] : [b,a];
      if (d.rel[a][b] === "war") setRel(G,a,b,"peace");
      d.tribs.push({from:pay, to:rec, amt:o.amt, until:G.turn+o.turns}); break; }
    case "sell": case "buy": { const seller = o.kind === "sell" ? a : b, buyer = o.kind === "sell" ? b : a, s = G.sec[o.loc];
      G.cash[buyer] -= o.price; G.cash[seller] += o.price; led(G,buyer,"deal",-o.price); led(G,seller,"deal",o.price); setOwner(G, s, buyer);
      d.sold.push({loc:o.loc, seller, buyer, until:G.turn+G.P.sale_memory}); addCompat(G,seller,buyer,0.5); addCompat(G,buyer,seller,0.5); break; }
    case "joint": declareWar(G, b, o.tgt, "à la demande de "+pname(G,a)); break;
    case "integrate": absorb(G, a, b); break;
    case "ransom": G.cash[b] -= o.price; G.cash[a] += o.price; led(G,b,"deal",-o.price); led(G,a,"deal",o.price); dossierDrop(G, a, o.did); addCompat(G,b,a,-1); break;
    case "dsell": { G.cash[b] -= o.price; G.cash[a] += o.price; led(G,b,"deal",-o.price); led(G,a,"deal",o.price); const e = d.dossiers[a].find(x => x.did === o.did);
      if (e) d.dossiers[b].push({did: ++d.nd, fid: e.fid, level: e.level, t: G.turn, src: "achat"}); dossierDrop(G, a, o.did); addCompat(G,b,a,0.5);
      const f = d.facts.find(x => x.id === o.fid); if (f && f.victim === b && e && e.level >= 1) cbSet(G,b,f.author); break; }
  }
  dipLog(G, `Accord : ${offerText(G,o)} — accepté par ${pname(G,b)}`, [a,b]);
}
function absorb(G, m, v){
  const d = G.dip;
  for (const s of G.sec) if (s.owner === v) setOwner(G, s, m);
  const room = Math.max(0, G.P.max_gangs - gangCount(G,m));
  gl(G).filter(g => g.owner === v).forEach((g,i) => { if (i < room) g.owner = m; else delete G.gangs[g.id]; });
  led(G,m,"absorb",Math.max(0, G.cash[v])); G.cash[m] += Math.max(0, G.cash[v]); G.cash[v] = 0; G.alive[v] = false; d.master[v] = null;
  dipLog(G, `${pname(G,v)} est absorbé par ${pname(G,m)}`, [m,v]);
}
// une proposition venue de l'extérieur (interface, script) doit être bien formée : types, bornes, propriété du secteur, fonds
const OFFER_KINDS = new Set(["peace","ally","vassal","demandvassal","tribute","extort","sell","buy","joint","integrate","ransom","dsell"]);
function checkSpec(G, from, to, o){
  if (!o || !OFFER_KINDS.has(o.kind)) return "Proposition invalide.";
  const num = (v, lo, hi) => typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi;
  if (o.kind === "tribute" || o.kind === "extort"){ if (!num(o.amt, 1, 500) || !num(o.turns, 1, 60)) return "Montant ou durée invalide."; }
  if (o.kind === "sell" || o.kind === "buy"){
    if (!num(o.price, 0, 5000) || !Number.isInteger(o.loc) || !G.sec[o.loc]) return "Prix ou secteur invalide.";
    if (G.sec[o.loc].owner !== (o.kind === "sell" ? from : to)) return "Secteur invalide.";
    if (G.cash[o.kind === "sell" ? to : from] < o.price) return "Fonds insuffisants.";
  }
  if (o.kind === "ransom" || o.kind === "dsell"){ if (!num(o.price, 0, 5000)) return "Prix invalide."; if (G.cash[to] < o.price) return "Fonds insuffisants."; }
  if (o.kind === "joint" && !(Number.isInteger(o.tgt) && o.tgt !== from && o.tgt !== to && G.alive[o.tgt])) return "Cible invalide.";
  return null;
}
// proposition d'un overlord à un autre ; renvoie {ok, pending, msg}
function dipPropose(G, from, to, spec){
  dipEnsure(G); const d = G.dip;
  if (from === to || !G.alive[from] || !G.alive[to]) return {ok:false, msg:"Impossible."};
  const bad = checkSpec(G, from, to, spec); if (bad) return {ok:false, msg:bad};
  const o = mkOffer(G, from, to, spec);
  if (to === G.human && from !== G.human){ d.inbox.push(Object.assign(o, {until: G.turn + G.P.offer_life})); return {ok:false, pending:true, msg:"Proposition envoyée."}; }
  if (o.kind === "sell" && (G.sec[o.loc]?.owner !== from || o.loc === G.hq[from])) return {ok:false, msg:"Secteur invalide."};
  if (o.kind === "sell" && gl(G).some(g => g.owner === from && g.loc === o.loc)) return {ok:false, msg:"Retirez vos unités du secteur."};
  const [ok, why] = dipEval(G, o);
  if (ok){ execOffer(G, o); return {ok:true, msg:"Accepté."}; }
  if (from === G.human) ev(G,"dip",`${pname(G,to)} refuse : ${offerText(G,o)}`,null,[from,to]);
  return {ok:false, msg:`${pname(G,to)} refuse (${why}).`};
}
function dipReply(G, p, id, accept){
  const d = G.dip, i = d.inbox.findIndex(o => o.id === id && o.to === p); if (i < 0) return false;
  const o = d.inbox.splice(i,1)[0];
  if (accept){
    if (o.kind === "sell" && (G.sec[o.loc]?.owner !== o.from || G.cash[o.to] < o.price)) return false;
    if (o.kind === "buy" && (G.sec[o.loc]?.owner !== o.to || G.cash[o.from] < o.price)) return false;
    execOffer(G, o);
  } else { addCompat(G,o.from,o.to,-0.5); }
  return true;
}

// ---- dossiers et faits ----
function dossierDrop(G, p, did){ const L = G.dip.dossiers[p], i = L.findIndex(e => e.did === did); if (i >= 0) L.splice(i,1); }
function suspects(G, holder, e){
  const f = G.dip.facts.find(x => x.id === e.fid); if (!f) return [];
  if (e.level >= 2) return [f.author];
  const others = alive(G).filter(q => q !== f.author && q !== f.victim && q !== holder).sort((x,y) => ((x*31+f.id*17)%13) - ((y*31+f.id*17)%13));
  return [f.author].concat(others.slice(0, e.level >= 1 ? 1 : 2)).sort((x,y) => ((x*5+f.id)%7) - ((y*5+f.id)%7));
}
function dossierAct(G, p, did, act, to, price){
  dipEnsure(G); const d = G.dip, e = d.dossiers[p].find(x => x.did === did); if (!e) return {ok:false, msg:"Dossier introuvable."};
  const f = d.facts.find(x => x.id === e.fid); if (!f) return {ok:false, msg:"Dossier périmé."};
  const sev = sevOf(f.kind);
  if (act === "bury"){ dossierDrop(G,p,did); return {ok:true, msg:"Dossier purgé."}; }
  if (act === "reveal"){
    dossierDrop(G,p,did); d.stat.dossier++;
    if (e.level >= 1){
      repAdd(G, f.author, -sev*(e.level >= 2 ? 1.2 : 0.7)); cbSet(G, f.victim, f.author);
      for (const q of alive(G)) if (q !== f.author) addCompat(G, q, f.author, -sev*(e.level >= 2 ? 1.2 : 0.7));
      f.exposed = true;
      dipLog(G, `${pname(G,p)} leake un dossier : ${pname(G,f.author)} serait l'auteur de « ${OP_KINDS[f.kind].name} » contre ${pname(G,f.victim)} (${e.level >= 2 ? "preuve" : "faisceau d'indices"})`, [p, f.author, f.victim]);
    } else dipLog(G, `${pname(G,p)} leake un dossier : suspects ${suspects(G,p,e).map(q => pname(G,q)).join(", ")} (simples indices)`, [p, f.victim]);
    return {ok:true, msg:"Dossier leaké."};
  }
  if (act === "share"){
    if (d.rel[p][to] !== "ally") return {ok:false, msg:"Réservé aux alliés."};
    d.dossiers[to].push({did: ++d.nd, fid: e.fid, level: e.level, t: G.turn, src: "partage"}); addCompat(G,to,p,1); return {ok:true, msg:"Partagé."};
  }
  if (act === "ransom"){
    if (e.level < 1 || f.author === p) return {ok:false, msg:"Preuves insuffisantes."};
    const r = dipPropose(G, p, f.author, {kind:"ransom", did, fid:f.id, level:e.level, price:price|0});
    return r;
  }
  if (act === "sell"){
    if (to == null || to === p || to === f.author) return {ok:false, msg:"Acheteur invalide."};
    return dipPropose(G, p, to, {kind:"dsell", did, fid:f.id, level:e.level, price:price|0});
  }
  return {ok:false, msg:"Action inconnue."};
}

// ---- black ops ----
function csBonus(G, v){ return G.dip.csB[v] || 0; }
function opDet(G, v, loc){ return Math.max(2, bestDet(G, loc, v)) + csBonus(G, v); }
function opOdds(G, g, kind, loc, victim){
  const stl = stat(G,g,"stl"), det = opDet(G, victim, loc), gap = stl - det;
  const gapV = kind === "purge" ? gap - csBonus(G, victim) : gap;   // l'ICE compte double contre un Datajack : c'est son rôle
  let s = clampN(0.55 + 0.06*gapV, 0.12, 0.92);
  const h = clampN(0.5 + 0.07*gapV, 0.1, 0.9);
  const sec = G.sec[loc];
  if (kind === "unrest") s = clampN(s - 0.03*gl(G).filter(x => x.owner === victim && x.loc === loc && !x.away).length - 0.02*entrench(G,sec).tot, 0.08, 0.92);
  return {s, h, pc: Math.min(0.06, 1-s), gap};
}
function opTarget(G, g, o){ // renvoie {victim, loc, gid} ou null
  const loc = g.loc, s = G.sec[loc];
  if (o[1] === "kill"){ const t = G.gangs[o[2]]; if (!t || t.loc !== loc || t.owner === g.owner || t.away || GANGS[t.kind].veh) return null; return {victim:t.owner, loc, gid:t.id}; }
  if (s.owner == null || s.owner === g.owner) return null;
  if (o[1] === "unrest" && loc === G.hq[s.owner]) return null;
  return {victim:s.owner, loc};
}
function opCheck(G, g, o){
  if (!OP_KINDS[o[1]] || OP_KINDS[o[1]].contract || g.isNew) return false;
  if (stat(G,g,"stl") < G.P.op_min_stl) return false;
  if (OP_KINDS[o[1]].once && g.spent) return false;
  if (!OP_KINDS[o[1]].once && g.opT != null && G.turn - g.opT < G.P.op_cd) return false;
  if (G.cash[g.owner] < G.P.op_cost[o[1]]) return false;
  return !!opTarget(G,g,o);
}
// pré-résolution (option B) : signal "vous pensez avoir été repéré" ; ne modifie pas l'état hors tirage de l'aléa
function opPreview(G, p, orders){
  dipEnsure(G); const out = [];
  for (const gid in (orders.gangs||{})){
    const o = orders.gangs[gid], g = G.gangs[gid]; if (!g || g.owner !== p || o[0] !== "op" || !opCheck(G,g,o)) continue;
    const t = opTarget(G,g,o), od = opOdds(G,g,o[1],t.loc,t.victim);
    const u = G.r(); const flagged = u < (1 - od.s*od.h) + 0.05;
    G.dip.pre[g.id] = {u, flagged, turn: G.turn};
    out.push({gid:+gid, kind:o[1], flagged, risk: 1 - od.s*od.h, cost: G.P.op_cost[o[1]], victim:t.victim, loc:t.loc});
  }
  return out;
}
function opFact(G, kind, author, victim, loc, proof){
  const f = {id: ++G.dip.nf, t: G.turn, kind, author, victim, loc, proof}; G.dip.facts.push(f); return f;
}
function suspicion(G, victim, author, sev){
  // la victime soupçonne un coupable : le vrai auteur avec une probabilité qui dépend de la proximité
  const c = contacts(G,victim,author) + contacts(G,author,victim);
  const pTrue = clampN(0.3 + 0.07*c, 0.3, 0.8);
  const others = alive(G).filter(q => q !== victim);
  let sus = author;
  if (G.r() > pTrue) sus = others.filter(q => q !== author).sort((x,y) => G.dip.compat[victim][x] - G.dip.compat[victim][y] + (G.r()-0.5)*4)[0] ?? author;
  addCompat(G, victim, sus, -sev*1.2);
  G.dip.suspLog.push({t:G.turn, victim, sus, true: sus === author});
}
function opResolve(G, g, o, orders){
  const P = G.P, p = g.owner, d = G.dip, t = opTarget(G,g,o), kind = o[1], K = OP_KINDS[kind];
  if (!t) return;
  const pre = d.pre[g.id];
  if (p === G.human){ if ((orders[p]?.opAbort||[]).includes(g.id)){ G.cash[p] -= Math.round(P.op_cost[kind]*P.op_abort); led(G,p,"ops",-Math.round(P.op_cost[kind]*P.op_abort)); g.opT = G.turn; ev(G,"dip",`${g.kind} annule ${K.name.toLowerCase()} en ${sid(t.loc)}`,t.loc,[p]); return; } }
  const od = opOdds(G,g,kind,t.loc,t.victim);
  const base = pre && pre.turn === G.turn ? pre.u : G.r();
  if (p !== G.human && typeof DIPAI !== "undefined" && !DIPAI.confirm(G,p,g,kind,t,od,pre && pre.turn === G.turn ? pre.flagged : (base < (1-od.s*od.h)+0.05))){
    G.cash[p] -= Math.round(P.op_cost[kind]*P.op_abort); led(G,p,"ops",-Math.round(P.op_cost[kind]*P.op_abort)); g.opT = G.turn; return;
  }
  G.cash[p] -= P.op_cost[kind]; led(G,p,"ops",-P.op_cost[kind]); g.opT = G.turn; if (K.once) g.spent = true; d.stat.ops++;
  const v = clampN(base + (G.r()-0.5)*0.4, 0, 0.9999);
  const where = sid(t.loc), me = pname(G,p), vic = pname(G,t.victim);
  let res;
  if (v < od.pc) res = "crit"; else if (v < 1 - od.s) res = "fail"; else if (v < 1 - od.s*od.h) res = "seen"; else res = "hidden";
  const apply = () => {
    if (kind === "sabo"){ G.sec[t.loc].sabo = G.turn + P.sabo_turns; for (const m of TOPO.adj[t.loc]) if (G.sec[m].owner === t.victim) G.sec[m].sabo = G.turn + P.sabo_turns; }
    else if (kind === "unrest"){ setOwner(G, G.sec[t.loc], null); }
    else if (kind === "purge"){
      const L = [...G.researched[t.victim]].filter(it => ITEMS[it].rc > 0);
      if (!L.length) return false;
      const steal = L.filter(it => !G.researched[p].has(it)).sort((x,y) => ITEMS[y].tec - ITEMS[x].tec);
      L.sort((x,y) => ITEMS[y].tec - ITEMS[x].tec); const it = steal.length ? steal[0] : L[Math.floor(G.r()*Math.min(2,L.length))];
      G.researched[t.victim].delete(it); delete G.rprog[t.victim][it];
      if (!G.researched[p].has(it)){ G.researched[p].add(it); t.gain = it; }
      t.lost = it;
    } else if (kind === "kill"){
      const tg = G.gangs[t.gid]; if (!tg || GANGS[tg.kind].veh) return false;
      if (G.r() < 0.05*((tg.lvl||1)-1)) return false;
      killGang(G, tg.id, "flatline", []); giveXp(G, g, 3);
    }
    return true;
  };
  const sev = K.sev;
  if (res === "hidden" || res === "seen"){
    const ok = apply();
    if (!ok){ ev(G,"dip",`${K.name} avortée en ${where} (rien à frapper)`,t.loc,[p]); return; }
    const txt = `${K.name} en ${where}${t.lost?" : "+t.lost+" perdu"+(t.gain?" (volé par l'auteur)":""):""}`;
    if (res === "hidden"){
      d.stat.hidden++; opFact(G, kind, p, t.victim, t.loc, 0);
      ev(G,"dip",`${txt} contre ${vic} — réussie, discrète`,t.loc,[p]);
      ev(G,"dip",`${txt} : ${pname(G,t.victim)} est visé, auteur inconnu`,t.loc,[t.victim]);
      suspicion(G, t.victim, p, sev);
    } else {
      d.stat.seen++;
      ev(G,"dip",`${txt} : ${me} est repéré par ${vic}`,t.loc,[p,t.victim]);
      cbSet(G,t.victim,p); repAdd(G,p,-0.4*sev); addCompat(G,t.victim,p,-1.5*sev);
      for (const q of alive(G)) if (q!==p&&q!==t.victim) addCompat(G,q,p,-0.15*sev);
      if (d.rel[p][t.victim] === "ally") declareWar(G,p,t.victim,"opération black opse découverte");
      else if (d.rel[p][t.victim] === "peace" && sev >= 3) declareWar(G,p,t.victim,"opération black opse découverte");
    }
    G.stat.ops = (G.stat.ops||0) + 1;
  } else if (res === "fail"){
    d.stat.fail++;
    if (G.r() < 0.5){ ev(G,"dip",`${g.kind} (${me}) capturé en ${where} lors d'un(e) ${K.name.toLowerCase()} raté(e)`,t.loc,[p,t.victim]); opFact(G,kind,p,t.victim,t.loc,1); delete G.gangs[g.id]; addCompat(G,t.victim,p,-sev); }
    else { ev(G,"dip",`${K.name} ratée en ${where} : ${g.kind} récupéré`,t.loc,[p]); opFact(G,kind,p,t.victim,t.loc,0); }
  } else {
    d.stat.crit++; ev(G,"dip",`${K.name} en ${where} : échec critique, ${g.kind} (${me}) détruit, preuves laissées`,t.loc,[p,t.victim]);
    opFact(G,kind,p,t.victim,t.loc,2); delete G.gangs[g.id]; cbSet(G,t.victim,p); repAdd(G,p,-0.4*sev); addCompat(G,t.victim,p,-2*sev);
  }
}

// ---- enquête / ICE ----
function revealLevel(G, g, f){
  const det = stat(G,g,"det"); let L = f.proof;
  if (G.r() < clampN((det-6)/8, 0.1, 0.9)) L++;
  if (G.r() < 0.25) L++;
  return clampN(L, 0, 2);
}
function investigate(G, g, q){
  const P = G.P, p = g.owner, d = G.dip;
  g.invT = (g.invFor === q ? (g.invT||0) : 0) + 1; g.invFor = q;
  if (q === p) return; // ICE : géré par csB et visible()
  const det = Math.max(2, ...gl(G).filter(x => x.owner === q).map(x => stat(G,x,"det")), 2) + csBonus(G,q);
  if (G.r() < clampN(P.inv_risk + 0.04*(det - stat(G,g,"stl")), 0.02, 0.6)){
    ev(G,"dip",`${g.kind} (${pname(G,p)}) surpris à traquer chez ${pname(G,q)} : éliminé`,g.loc,[p,q]); delete G.gangs[g.id]; cbSet(G,q,p); addCompat(G,q,p,-2); return;
  }
  for (const s of G.sec) if (s.owner === q) G.explored[p].add(s.loc);
  const horizon = P.inv_base + P.inv_step*g.invT; let n = 0;
  for (const f of d.facts){
    if (!(f.victim === q || f.author === q) || f.author === p || G.turn - f.t > horizon) continue;
    if (d.dossiers[p].some(e => e.fid === f.id)) continue;
    d.dossiers[p].push({did: ++d.nd, fid: f.id, level: revealLevel(G,g,f), t: G.turn, src: "enquête"}); n++;
  }
  if (n) ev(G,"dip",`Traque sur ${pname(G,q)} : ${n} fait(s) ajouté(s) au dossier`,null,[p]);
}
const csActive = (G,o) => !!G.dip && (G.dip.csB[o]||0) > 0;

// ---- hook de début de résolution (appelé depuis step après tirage des ordres) ----
function dipStepBegin(G, og, orders){
  dipEnsure(G); const d = G.dip;
  for (const g of gl(G)){ g.away = !!g.contract; if (g.contract) g.order = ["contract"]; }
  for (const g of gl(G).filter(x => x.contract && G.turn >= x.contract.due)) contractResolve(G, g);
  d.csB = Array(G.n).fill(0);
  for (const g of og) if (g.order[0] === "investigate" && g.id in G.gangs && !g.isNew){
    g.away = true; if (g.order[1] === g.owner) d.csB[g.owner] += 2 + Math.floor(stat(G,g,"det")/6);
  }
  for (let p = 0; p < G.n; p++) d.csB[p] = Math.min(8, d.csB[p]);
  for (const g of og) if (g.id in G.gangs && g.order[0] === "op" && opCheck(G,g,g.order)) opResolve(G, g, g.order, orders);
  for (const g of og) if (g.id in G.gangs && g.order[0] === "investigate" && g.away) investigate(G, g, g.order[1]);
  d.pre = {};
}

// ---- fin de tour ----
function dipEnd(G){
  const d = G.dip, P = G.P, A = alive(G);
  for (const s of d.sold) if (s.until < G.turn) s.until = -1;
  d.sold = d.sold.filter(s => s.until >= G.turn);
  d.inbox = d.inbox.filter(o => o.until >= G.turn && G.alive[o.from]);
  // taxe de protections et franchise
  for (const t of d.tribs.slice()){
    if (!G.alive[t.from] || !G.alive[t.to] || t.until < G.turn){ d.tribs.splice(d.tribs.indexOf(t),1); continue; }
    if (G.cash[t.from] >= t.amt){ G.cash[t.from] -= t.amt; G.cash[t.to] += t.amt; led(G,t.from,"tribute",-t.amt); led(G,t.to,"tribute",t.amt); }
    else { d.tribs.splice(d.tribs.indexOf(t),1); repAdd(G,t.from,-1); cbSet(G,t.to,t.from); addCompat(G,t.to,t.from,-3); dipLog(G,`${pname(G,t.from)} ne paie plus son taxe de protection à ${pname(G,t.to)}`,[t.from,t.to]); }
  }
  for (const v of A){ const m = d.master[v]; if (m != null && G.alive[m]){ const pay = Math.floor(incomeOf(G,v)*P.franchisé_pct); if (pay > 0 && G.cash[v] >= pay){ G.cash[v] -= pay; G.cash[m] += pay; led(G,v,"franchise",-pay); led(G,m,"franchise",pay); } } else if (m != null) d.master[v] = null; }
  for (const a of A) for (const b of A) if (d.rel[a][b] === "vassal" && d.master[a] !== b && d.master[b] !== a) d.rel[a][b] = "peace";
  // compatibilité
  for (const a of A) for (const b of A){
    if (a === b) continue;
    const r = d.rel[a][b]; let dc = 0;
    if (r === "peace") dc += P.compat_peace; else if (r === "ally") dc += P.compat_ally; else if (r === "vassal") dc += 0.1; else if (r === "war") dc -= 0.1;
    dc += P.compat_border*Math.min(4, contacts(G,a,b)) * (r === "ally" ? 0.2 : 1);
    if (r !== "war" && warList(G,a).some(q => warList(G,b).includes(q))) dc += 0.2;
    dc += d.rep[b] > 0 ? 0 : d.rep[b]*0.01;
    addCompat(G,a,b,dc);
  }
  for (const p of A) d.rep[p] = clampN(d.rep[p] + 0.05, -10, 5);
  // coalition : le hégémon attire la méfiance des moyens, l'allégeance des petits
  const sec = Array.from({length:G.n}, (_,p) => sectorCount(G,p)), tot = sec.reduce((x,y)=>x+y,0) || 1;
  const D = A.reduce((b,p) => (b == null || sec[p] > sec[b]) ? p : b, null);
  d.dom = (D != null && sec[D]/tot >= P.dom_share) ? D : null;
  if (d.dom != null){
    const mids = A.filter(q => q !== D && sec[q] >= sec[D]*P.coal_mid);
    for (const q of A) if (q !== D){
      if (sec[q] >= sec[D]*P.coal_mid){ addCompat(G,q,D,-0.5); for (const r of mids) if (r !== q) addCompat(G,q,r,0.4); }
      else if (sec[q] > 0 && d.rel[q][D] !== "war"){ addCompat(G,q,D,0.35); }
    }
  }
}

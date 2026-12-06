const TABTIP = {dip:"Diplomatie : guerres, pactes, taxe de protections, ventes de territoires, dossiers d'enquête.",sector:"Détails du secteur sélectionné : sites, chaos, contrôle, vos gangs et adversaires.",gangs:"Liste de tous vos gangs avec leur ordre en cours.",arsenal:"Objets : recherchés, coûts et effets.",tree:"Arbre de recherche : filières d'objets par niveau de technologie.",rank:"Classement des overlords et progression vers la victoire.",log:"Journal des événements des tours passés.",help:"Règles du jeu."};
const TABIC = {sector:"tab_sector",gangs:"tab_gangs",arsenal:"tab_arsenal",tree:"tab_research",dip:"icon_tab_backchannels",rank:"tab_ranking",log:"tab_log",help:"tab_rules"};
function sideHTML(){
  const idleN = myGangs().filter(g => !g.isNew && !UI.pend.gangs[g.id]).length;
  const T = [["sector","Secteur"],["gangs","Gangs"+(idleN?`<i class="bdg">${idleN}</i>`:"")],["tree","Recherche"],["dip","Back-channels"+(dipPending()?`<i class="bdg">${dipPending()}</i>`:"")],["rank","Classement"],["log","Journal"],["help","Règles"]];
  let body = "";
  if (UI.tab==="sector") body = sectorHTML();
  else if (UI.tab==="gangs") body = gangsHTML();
  else if (UI.tab==="rank") body = rankHTML();
  else if (UI.tab==="dip") body = dipHTML();
  else if (UI.tab==="tree") body = researchersHTML();
  else if (UI.tab==="log") body = logHTML();
  else body = helpHTML();
  body = bnr({sector:"banner_sector",gangs:"banner_gangs",rank:"banner_ranking",dip:"banner_backchannel",tree:"banner_research",log:"banner_log"}[UI.tab],"sm") + body;
  const nav = ([k,l]) => `<button title="${esc(TABTIP[k])}" aria-pressed="${UI.tab===k}"
    class="${UI.tab===k?"on":""}" onclick="UI.tab='${k}';render()">${ic(TABIC[k],20)}<span>${l}</span></button>`;
  return `<div class="panel side">${sideCtl()}<nav class="tabs" aria-label="Panneaux de jeu">
    <div class="tab-group">${T.slice(0,4).map(nav).join("")}</div>
    <div class="tab-group secondary-tabs">${T.slice(4).map(nav).join("")}</div>
    </nav><div class="sbody">${body}</div></div>`;
}

function gangCard(g, mineFlag){
  const k = GANGS[g.kind], col = OC[g.owner];
  const fl = Math.round(g.force*10);
  const eq = g.items.map(i => `<span class="tag ib${heldLocked(g,i)?" legit":""}" title="${esc(itemTip(i))}">${itemIc(i,16)}${esc(i)}</span>`).join("");
  const o = UI.pend.gangs[g.id];
  return `<div class="gcard ${UI.gpop===g.id?"sel":""} ${mineFlag?"":"en"} ${k.leg?"legc":""}" onclick="openGang(${g.id})">${faceG(g,56)}
   <div><div class="row" style="justify-content:space-between"><b style="color:${col};letter-spacing:.04em">${nm(g.kind)} ${galonTag(g)} <span class="dim" style="font-weight:400" title="Niveau d'expérience">N${g.lvl||1}</span>${powTag(g.kind)}${vehTag(g.kind)}</b><span class="mono"><b class="gold">Atq ${atk(G,g)+g.force}</b> <span class="dim">· Déf ${stat(G,g,"def")} · Force ${g.force}/10 · ent. ${k.upk}</span></span></div>
   <div class="bar ${g.force<=3?"low":""}"><i style="width:${fl}%"></i></div>
   ${statGrid(totVals(g), atk(G,g)+g.force)}
   <div>${eq}${g.isNew?'<span class="tag amb ib">nouveau : inactif ce tour</span>':""}${g.hide?'<span class="tag ib">caché</span>':""}</div>
   ${mineFlag&&!g.isNew?`<div style="margin-top:3px">${orderLabel(o)}</div>`:""}</div></div>`;
}
function selGang(id){ openGang(id); }
function openGang(id){ const g = G.gangs[id]; if (!g) return; UI.sqBack = false; UI.secPop = null; UI.eqSlot = null; UI.itemPop = null; UI.gpop = id; UI.gsel = id; UI.sel = g.loc; UI.move = false; render(); }
function closeGang(){ UI.secPop = null; UI.eqSlot = null; UI.itemPop = null; UI.gpop = null; UI.gsel = null; UI.move = false; const back = UI.sqBack; UI.sqBack = false; if (back) UI.sqOpen = true; render(); if (back){ const sc = document.querySelector("#modal .scroll"); if (sc) sc.scrollTop = UI.sqScroll||0; } }
function nextGang(dir, idleOnly){
  const g = G.gangs[UI.gpop]; if (!g) return;
  let list = gl(G).filter(x => x.owner===g.owner && x.loc===g.loc).sort((a,b)=>a.id-b.id);
  if (idleOnly) list = list.filter(x => x.id===g.id || (!x.isNew && !UI.pend.gangs[x.id]));
  if (list.length < 2) return;
  const i = list.findIndex(x => x.id===g.id); openGang(list[(i+dir+list.length)%list.length].id);
}
function siteEff(n){
  const d = SITES[n], e = [];
  for (const st of Object.keys(STAT_LONG)) if (d[st]) e.push(`${STAT_LONG[st]} ${d[st]>0?"+":""}${d[st]}`);
  if (d.sup) e.push(`Soutien ${d.sup>0?"+":""}${d.sup}`); if (d.tol) e.push(`Tolérance ${d.tol>0?"+":""}${d.tol}`);
  if (d.cas) e.push(`Cash ${d.cas>0?"+":""}${Math.floor(d.cas*G.P.site_cash_mult*10)/10}/t`); if (d.ed) e.push(`Équipement −${d.ed}%`); if (d.tl) e.push(`Labo niv. ${d.tl}`);
  return e;
}
function sectorRecap(loc){
  const s = G.sec[loc], k = known(loc), p = me();
  const own = s.owner !== null ? `<b style="color:${OC[s.owner]}">${esc(G.names[s.owner])}</b>` : '<span class="dim">neutre</span>';
  if (!k) return `<div class="ord" style="margin:8px 0"><b>${sid(loc)}</b> · ${own} · <span class="dim">secteur inexploré</span></div>`;
  const cf = chaosForecast(loc), kf = ctrlForecast(loc);
  return `<div style="margin:8px 0;padding:6px 9px;border:1px solid var(--line);background:#0e0e0d">
    <div class="row" style="justify-content:space-between"><b>${sid(loc)} — ${esc(s.name)}</b><span>${own}</span></div>
    <div class="st" style="margin:3px 0"><span>Classe <b>${CLASS_CODES[s.cls]}</b> ×${G.P.class_mult[s.cls]}</span><span>Tolérance <b>${tol(G,s)}</b>${s.bribe?` (pot-de-vin +${s.bribe})`:""}${s.snitch?` (délateur −${s.snitch})`:""}</span><span>Soutien <b>${support(G,s)}</b></span><span>Revenu <b>${s.owner!==null?fmt(sectorIncome(G,s,s.owner)):0}</b>/t</span>${s.cops?`<span class="red">Police ${s.cops} t.</span>`:""}</div>
    <table style="margin-top:4px">${s.sites.map((n,i)=>{ const d = SITES[n]; const e = siteEff(n); const st = s.active[i] ? '<span class="ph">contrôlé</span>' : (s.owner===p ? `${s.prog[i]}/${d.resist}` : `<span class="dim">résist. ${d.resist}</span>`); return `<tr><td style="white-space:nowrap">${n==="HEADQUARTERS"?"QUARTIER GÉNÉRAL":esc(nm(n))}</td><td style="white-space:nowrap">${st}</td><td class="${s.active[i]?"":"dim"}">${e.join(" · ")||"—"}</td></tr>`; }).join("")}</table>
    <div class="dim" style="font-size:11px">Effets actifs seulement une fois le site contrôlé : stats ajoutées aux gangs du propriétaire présents, cash/soutien/tolérance au secteur.</div>
    ${cf?`<div class="amb" style="margin-top:4px">Chaos prévu : ${cf.n} gang(s), ~${fmt(cf.mean)} succès vs tolérance ${cf.t} · gain ≈ ¤${fmt(cf.cash)} · <b class="${cf.risk>.3?"red":""}">risque de descente ${Math.round(cf.risk*100)}%</b></div>`:""}
    ${anchorHTML(loc)}
    ${kf?`<div class="amb" style="margin-top:4px">Prise de contrôle : ${fmt(kf.a)} vs ${fmt(kf.dv)} → <b>${Math.round(kf.pr*100)}%</b></div>`:""}
  </div>`;
}
function enemiesBlock(g){
  const near = visEnemies(g.loc), s = G.sec[g.loc], o = UI.pend.gangs[g.id];
  const blind = GANGS[g.kind].blind ? TOPO.adj[g.loc].flatMap(l => visEnemies(l)).filter(e => blindOk(G,g,e)) : [];
  const en = near.concat(blind);
  const allEn = here(G,g.loc).filter(x => x.owner !== g.owner);
  const hidden = allEn.length - en.length;
  // adversaires adjacents repérés mais hors de portée du tir aveugle : on dit pourquoi
  const canBlind = !!GANGS[g.kind].blind && g.items.some(it => ITEMS[it].typ === 2);
  const noBlind = canBlind ? TOPO.adj[g.loc].flatMap(l => visEnemies(l)).filter(e => !blindOk(G,g,e)) : [];
  const whyNot = e => { const ally = gl(G).filter(x => x.id !== g.id && x.loc === e.loc && (x.owner === g.owner || (G.dip && G.dip.rel[g.owner][x.owner] === "ally")));
    return !ally.length ? "aucun allié sur place pour donner la position" : ally.every(x => x.away) ? "votre allié sur place est absent (mission)" : "position non confirmée"; };
  const blockedHTML = noBlind.length ? `<div class="dim" style="font-size:12px;margin:6px 0"><b>Hors de portée du tir aveugle (${noBlind.length})</b> : ${noBlind.map(e => `${esc(nm(e.kind))} <span class="amb">${sid(e.loc)}</span> — ${whyNot(e)}`).join(" · ")}. Le tir aveugle exige un allié dans le secteur visé.</div>` : "";
  if (!en.length) return `<div class="dim" style="margin:6px 0">Aucun adversaire repéré ici${hidden>0?` (${hidden} caché(s) : votre Détection ne bat pas leur Furtivité)`:""}.</div>${blockedHTML}`;
  let h = `<h3>Adversaires présents</h3><table><tr><th>Gang</th><th>F</th><th>Atq</th><th>Déf</th><th>Fur</th><th>Dét</th><th>Combat si vous attaquez</th><th></th></tr>`;
  for (const e of en){
    const dice = strike(G,g,e).nn, back = strike(G,e,g).nn;
    const dm = dice/3, bk = back/3, sel = o && o[0]==="attack" && o[1]===e.id;
    const retal = e.hide ? "" : "";
    h += `<tr style="${sel?"background:#2b2416":""}"><td><span class="ib">${face(e.kind,OC[e.owner],32)}<span><b style="color:${OC[e.owner]}">${esc(nm(e.kind))}</b> ${galonTag(e)}<br><span class="dim">${e.loc!==g.loc?`<b class="amb">Tir aveugle · ${sid(e.loc)}</b> · `:""}${esc(G.names[e.owner])}${e.items.length?" · "+e.items.map(i => `<span title="${esc(itemTip(i))}">${esc(i)}</span>`).join(", "):""}</span></span></span></td>
      <td class="${e.force<=3?"red":""}">${e.force}</td><td>${atk(G,e)+e.force}</td><td>${stat(G,e,"def")}</td><td>${stat(G,e,"stl")}</td><td>${stat(G,e,"det")}</td>
      <td class="mono">${dice} dés → <b class="${dm>=e.force?"ph":""}">~${fmt(dm)}</b> dégâts<br><span class="dim">riposte : ${back} dés → <span class="${bk>=g.force?"red":""}">~${fmt(bk)}</span></span></td>
      <td><button class="danger ${sel?"on":""}" onclick="setOrder(${g.id},['attack',${e.id}])">${sel?"✔ ":""}Attaquer</button></td></tr>`;
  }
  h += `</table>${blockedHTML}<div class="dim" style="font-size:11px">Dés = Atq − Déf adverse ; chaque dé réussit 1 fois sur 3, un succès = 1 Force perdue. Tir aveugle : −2 dés, aucune riposte. Un adversaire qui n'attaque pas riposte une fois, sauf s'il porte une armure à riposte (une fois par agresseur).${hidden>0?` ${hidden} autre(s) adversaire(s) non repéré(s).`:""}</div>`;
  return h;
}
function atkParts(g){
  const a = atkInfo(G,g);
  return {com:a.com, sk:a.sk, lab:a.lab, force:g.force, total: a.val+g.force, w:a.w};
}
function atkBox(g){
  const a = atkParts(g), def = stat(G,g,"def");
  return `<div class="row" style="margin:6px 0;padding:6px 10px;border:1px solid #5b5030;background:#17150f;justify-content:space-between">
    <div><span class="dim" style="letter-spacing:.14em;font-size:11px">ATTAQUE TOTALE</span> <b class="gold" style="font-size:22px;font-family:'IBM Plex Mono',monospace">${a.com+a.sk+a.force}</b></div>
    <div class="mono dim" style="font-size:12px">Combat ${a.com} + ${esc(a.lab)} ${a.sk} + Force du gang ${a.force}${a.w?` · arme : ${esc(a.w)}`:" · à mains nues"}</div>
    <div class="mono" style="font-size:12px">Défense <b class="ph">${def}</b></div></div>`;
}
function secStat(l){
  const s = G.sec[l], kn = known(l);
  const n = s.sites.length, a = s.active.filter(Boolean).length;
  return {s, kn, n, a, mine: myGangs().filter(g => g.loc===l).length, en: visEnemies(l).length};
}
function miniMap(g){
  const loc = g.loc, ids = [loc, ...TOPO.adj[loc]];
  const mv = UI.move && g.owner === me() && !g.isNew, rng = mv ? moveRange(g) : 1;
  if (mv && rng > 1 && TOPO.dist) for (let n=0;n<TOPO.adj.length;n++) if (n!==loc && !ids.includes(n) && TOPO.dist[loc][n] <= rng) ids.push(n);
  if (UI.mm2 && TOPO.dist) for (let n=0;n<TOPO.adj.length;n++) if (n!==loc && !ids.includes(n) && TOPO.dist[loc][n] <= 2) ids.push(n);
  const sq = !TOPO.poly, S = 60;
  const poly = l => sq ? [[cc(l)*S,rr(l)*S],[cc(l)*S+S,rr(l)*S],[cc(l)*S+S,rr(l)*S+S],[cc(l)*S,rr(l)*S+S]] : TOPO.poly[l];
  const cen = l => sq ? [cc(l)*S+S/2, rr(l)*S+S/2] : TOPO.cents[l];
  if (sq){ const keep = ids.slice(); ids.length = 0; ids.push(loc); for (const n of TOPO.adj[loc]) ids.push(n); for (const n of keep) if (!ids.includes(n)) ids.push(n); }
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for (const l of ids) for (const p of poly(l)){ x0=Math.min(x0,p[0]); y0=Math.min(y0,p[1]); x1=Math.max(x1,p[0]); y1=Math.max(y1,p[1]); }
  const w = x1-x0, h = y1-y0, f = Math.max(w,h)/20, pad = f;
  let svg = `<svg class="mm" viewBox="${(x0-pad).toFixed(1)} ${(y0-pad).toFixed(1)} ${(w+2*pad).toFixed(1)} ${(h+2*pad).toFixed(1)}">`;
  const order = [...ids].reverse();
  for (const l of order){
    const t = secStat(l), s = t.s, col = s.owner !== null ? OC[s.owner] : "#6b665a", c = l===loc;
    const P = poly(l).map(p => p[0].toFixed(1)+","+p[1].toFixed(1)).join(" "), [cx,cy] = cen(l);
    const sites = t.kn ? `${t.a}/${t.n}` : "??";
    const reach = mv && l !== loc && cheb(loc,l) <= rng;
    svg += `<g class="mmc ${reach?"reach":""}" onclick="mmClick(${l})" style="cursor:pointer"><polygon points="${P}" fill="${reach?"#d9b25a30":s.owner!==null?col+"2b":"#141413"}" stroke="${c?"#d9b25a":reach?"#e2a24a":s.owner!==null?col+"b0":"#3a372f"}" stroke-width="${c?2:reach?1.5:1}" vector-effect="non-scaling-stroke" ${reach?'stroke-dasharray="5 3"':""} stroke-linejoin="round"/>`
      + (s.cops ? `<polygon points="${P}" fill="url(#cop)" pointer-events="none"/>` : "")
      + `<text x="${cx}" y="${(cy-f*.9).toFixed(1)}" text-anchor="middle" font-size="${(f*1.15).toFixed(1)}" fill="${s.owner!==null?col:"#8a8578"}">${sid(l)}${G.hq.includes(l)&&G.alive[G.hq.indexOf(l)]?" ⌂":""}</text>`
      + `<text x="${cx}" y="${(cy+f*.35).toFixed(1)}" text-anchor="middle" font-size="${f.toFixed(1)}" fill="#a8a294">${t.kn?CLASS_CODES[s.cls]:"??"} · ▪${sites}</text>`
      + `<text x="${cx}" y="${(cy+f*1.7).toFixed(1)}" text-anchor="middle" font-size="${f.toFixed(1)}">${t.mine?`<tspan fill="#efe7d6">■${t.mine} </tspan>`:""}${t.en?`<tspan fill="#d8604c">▣${t.en} </tspan>`:""}${s.cops?`<tspan fill="#d8604c">✖${s.cops}</tspan>`:""}</text>`;
    svg += `</g>`;
  }
  svg += `</svg>`;
  const ct = secStat(loc);
  const rows = TOPO.adj[loc].map(l => { const t = secStat(l); const o = t.s.owner !== null ? `<span style="color:${OC[t.s.owner]}">${esc(G.names[t.s.owner])}</span>` : '<span class="dim">neutre</span>'; return `<tr><td>${sid(l)}</td><td>${o}</td><td>${t.kn?`${t.a}/${t.n}`:"??"}</td><td>${t.mine?`■${t.mine}`:""}</td><td class="red">${t.en?`▣${t.en}`:""}</td></tr>`; }).join("");
  const sumSites = ids.reduce((a,l)=>{ const t=secStat(l); return t.kn && t.s.owner===me() ? a+t.a : a; },0);
  const sumMine = ids.reduce((a,l)=>a+secStat(l).mine,0), sumEn = ids.reduce((a,l)=>a+secStat(l).en,0);
  return `<div class="dim" style="font-size:11px;letter-spacing:.08em;margin-bottom:3px">ENVIRONS DE ${sid(loc)} <button class="ib" style="padding:0 6px;margin-left:6px" onclick="UI.mm2=!UI.mm2;render()" title="Afficher aussi les secteurs à deux pas">${UI.mm2?"Voisins directs":"Élargir"}</button></div>${mv?`<div class="amb" style="font-size:12px;margin-bottom:3px">Mode déplacement : cliquez un secteur en pointillés pour y envoyer ce gang.</div>`:`<div class="dim" style="font-size:11px;margin-bottom:3px">Cliquez un secteur pour voir qui s'y trouve.</div>`}${svg}
   <div class="mono" style="font-size:11px;margin-top:4px">Ici : sites contrôlés <b class="gold">${ct.kn?`${ct.a}/${ct.n}`:"??"}</b> · vos gangs <b>${ct.mine}</b> · ennemis <b class="red">${ct.en}</b></div>
   <div class="mono dim" style="font-size:11px">Zone : ${sumSites} site(s) à vous · ${sumMine} gang(s) à vous · ${sumEn} ennemi(s) repéré(s)</div>
   <table class="mmt mono"><tr class="dim"><td>Sect.</td><td>Maître</td><td>Sites</td><td>Vous</td><td>Eux</td></tr>${rows}</table>`;
}
function mmClick(l){
  const g = G.gangs[UI.gpop]; if (!g) return;
  if (UI.move && g.owner === me() && l !== g.loc && cheb(g.loc,l) <= moveRange(g)){ UI.note = ""; setOrder(g.id, ["move", l]); return; }
  if (!known(l)){ UI.note = "Secteur inexploré : brouillard de guerre."; return; }
  UI.secPop = l; render();
}
function secPopHTML(){
  if (UI.secPop == null) return "";
  const l = UI.secPop, s = G.sec[l]; if (!s || !known(l)){ UI.secPop = null; return ""; }
  const p = me(), d = district(s), all = here(G,l), vis = all.filter(g => g.owner===p || visible(G,g,p));
  const hid = all.length - vis.length;
  const rel = o => { if (o===p) return ["vous","#efe7d6"]; const r = G.dip ? relOf(G,p,o) : "war"; return [REL_FR[r]||r, {war:"#d8604c",peace:"#8fb58a",ally:"#6fb4d8",vassal:"#c79adb"}[r]||"#aaa"]; };
  const line = g => { const [lab,c] = rel(g.owner); return `<div class="row" style="gap:8px;margin:3px 0">${face(g.kind,OC[g.owner],34)}<div><b>${esc(nm(g.kind))}</b> <span class="dim">N${g.lvl||1}</span><br><span style="color:${OC[g.owner]}">${esc(G.names[g.owner])}</span> · <span style="color:${c}">${lab}</span> · Force ${g.force}/10 · Atq ${atk(G,g)+g.force}</div></div>`; };
  const mine = vis.filter(g => g.owner===p), allies = vis.filter(g => g.owner!==p && G.dip && ["ally","vassal"].includes(relOf(G,p,g.owner))), others = vis.filter(g => g.owner!==p && !allies.includes(g));
  const sec = (t,a,c) => a.length ? `<h3 style="color:${c||"inherit"}">${t} (${a.length})</h3>${a.map(line).join("")}` : "";
  const own = s.owner !== null ? `<span style="color:${OC[s.owner]}">${esc(G.names[s.owner])}</span> <span class="dim">(${rel(s.owner)[0]})</span>` : '<span class="dim">neutre</span>';
  const sites = s.sites.map((n,i) => `<div class="row" style="gap:6px;margin:2px 0">${ic(SITE_ID(n),24)||""}<span>${esc(n)}</span><span class="dim">${s.active[i]?"activé":"non activé"}</span></div>`).join("");
  return `<div class="modal sub" onclick="UI.secPop=null;render()"><div class="subw" style="max-width:460px;max-height:80vh;overflow:auto" onclick="event.stopPropagation()">
   <div class="row" style="justify-content:space-between"><h2 style="margin:0">${sid(l)} — ${esc(s.name)}</h2><button onclick="UI.secPop=null;render()">✕</button></div>
   <div class="dim" style="margin:3px 0">${d?esc(d.name)+" · ":""}${CLASS_NAMES[s.cls]} (${CLASS_CODES[s.cls]}) · tolérance ${tol(G,s)} · Maître : ${own}</div>
   ${sites?`<h3>Sites</h3>${sites}`:""}
   ${sec("Vos gangs",mine,"#efe7d6")}${sec("Alliés et vassaux",allies,"#6fb4d8")}${sec("Autres overlords",others,"#d8604c")}
   ${!vis.length?'<div class="dim" style="margin:8px 0">Aucun gang repéré ici.</div>':""}${hid>0?`<div class="dim" style="margin:6px 0">${hid} gang(s) caché(s) : votre Détection ne bat pas leur Furtivité.</div>`:""}
   <div class="row" style="margin-top:8px"><button onclick="UI.secPop=null;render()">Fermer</button></div></div></div>`;
}
function gangPopupHTML(){ return gangPopupBase() + itemPopHTML() + secPopHTML(); }
function gangBannerKey(){
  const g = G.gangs[UI.gpop]; if (!g) return ""; const k = GANGS[g.kind] || {};
  const leg = "legend_" + g.kind.toLowerCase().replace(/[^a-z]+/g, "_"); if (k.leg && IMGu(leg)) return leg;
  const a = k.veh ? "vehicle" : k.leg ? "leader" : k.tec >= 6 ? "tech" : k.hel >= 5 ? "medic" : k.stl >= 5 ? "stealth" : k.inf >= 4 ? "mob" : k.com >= 7 ? "ranged" : k.def >= 7 ? "heavy" : "melee";
  return "gang_banner_" + a;
}
function gangPopupBase(){
  const g = G.gangs[UI.gpop]; if (!g){ UI.gpop = null; return ""; }
  const mine = g.owner === me(), col = OC[g.owner], k = GANGS[g.kind];
  const sibs = gl(G).filter(x => x.owner===g.owner && x.loc===g.loc);
  const idleHere = sibs.filter(x => !x.isNew && !UI.pend.gangs[x.id]).length;
  return `<div class="modal gp" onclick="closeGang()"><div class="gpw ${mine?"gpw3":""}" onclick="event.stopPropagation()"><div class="gpm">
   <div class="row" style="justify-content:space-between"><div class="row">${faceG(g,88)}<div><h2 style="color:${col}">${esc(nm(g.kind))}</h2><div class="dim">${esc(G.names[g.owner])} · secteur ${sid(g.loc)} · Force ${g.force}/10 · Atq ${atk(G,g)+g.force} · entretien ${k.upk} · embauche ${k.hir}</div></div></div><button onclick="closeGang()">✕</button></div>
   <div class="bar ${g.force<=3?"low":""}" style="height:6px"><i style="width:${g.force*10}%"></i></div>
   ${sectorRecap(g.loc)}
   ${atkBox(g)}
   ${statGrid(totVals(g), atk(G,g)+g.force)}
   ${bioLine(g.kind)}${powLine(g.kind)}${lvlHTML(g)}${slotsHTML(g)}${g.hide?'<div><span class="tag ib">caché</span></div>':""}${mine && UI.adv && UI.adv.gangs[g.id] ? advRow(g.id) : ""}
   ${mine && g.isNew ? `<div class="ord amb">Recruté ce tour : il ne peut pas agir avant le prochain, mais vous pouvez l'équiper.</div>` : ""}
   ${mine && !g.isNew ? enemiesBlock(g) : ""}
   ${mine ? "" : '<div class="dim" style="margin-top:8px">Gang rival repéré. Pour l\'attaquer, ouvrez l\'un de vos gangs dans ce secteur.</div>'}
   ${mine && sibs.length>1 ? `<div class="row" style="margin-top:10px;justify-content:space-between"><div class="row"><button onclick="nextGang(-1)">◀ Précédent</button><button onclick="nextGang(1)">Suivant ▶</button><button class="hot" onclick="nextGang(1,true)" ${idleHere?"":"disabled"}>Prochain sans ordre (${idleHere})</button></div><label class="dim"><input type="checkbox" ${UI.autonext?"checked":""} onchange="UI.autonext=this.checked"> suivant automatique après un ordre</label></div>` : ""}
  </div><div class="gpa">${miniMap(g)}</div>${mine ? `<div class="gpo">${orderPanel(g)}</div>` : ""}</div></div>`;
}


function sectorHTML(){
  const loc = UI.sel; if (loc == null) return "Sélectionnez un secteur.";
  const s = G.sec[loc], k = known(loc), p = me();
  let h = `<div class="row" style="justify-content:space-between"><div class="row" style="gap:10px">${k?ic("district_"+DIST[s.cls],64,"",CLASS_NAMES[s.cls]):""}<h2>${sid(loc)} — ${k?esc(s.name):"Secteur inconnu"}</h2></div><span>${s.owner!==null?`<b style="color:${OC[s.owner]}">${esc(G.names[s.owner])}</b>`:'<span class="dim">neutre</span>'}</span></div>`;
  const d = district(s);
  if (d) h += `<div class="district" style="--identity:${d.color};${IMGu("district_bg_"+DIST[s.cls])?`background-image:linear-gradient(90deg,rgba(8,13,16,.9),rgba(8,13,16,.35)),url(${IMGu("district_bg_"+DIST[s.cls])});background-size:cover;image-rendering:pixelated`:""}">${ic("district_"+d.art,32)}<div><b>${d.name}</b><div>${d.rule}</div></div></div>`;
  if (d && k) h += `<div class="dim">Synergie locale · ${s.sites.filter((site,i)=>s.active[i] && d.sites.includes(site)).length}/2 sites actifs · +1 ¤/t</div>`;
  if (!k) return h + `<p class="dim">Pas d'information. Envoyez un gang sur place pour cartographier le secteur (sites, classe de revenus).</p>` + gangsInSector(loc);
  { const sk = s.sites.map((n,i) => [n,i]).sort((a,b) => (s.active[b[1]]?1:0)-(s.active[a[1]]?1:0)).map(([n]) => "site_hero_"+n.toLowerCase().replace(/[^a-z]+/g,"_")).find(x => IMGu(x));
    if (sk) h += `<img class="sitehero" alt="" src="${IMGu(sk)}">`; }
  const t = tol(G,s);
  h += `<div class="st" style="margin:3px 0"><span>Classe <b>${CLASS_NAMES[s.cls]}</b> (${CLASS_CODES[s.cls]}) ×${G.P.class_mult[s.cls]} cash</span><span>Tolérance <b>${t}</b> (base ${G.P.class_tol[s.cls]}${s.bribe?`, pot-de-vin +${s.bribe}`:""}${s.snitch?`, délateur −${s.snitch}`:""})</span><span>Soutien <b>${support(G,s)}</b></span><span>Revenu <b>${s.owner!==null?fmt(sectorIncome(G,s,s.owner)):0}</b>/t</span></div>`;
  if (s.cops) h += `<div class="red">⚠ Police dans le secteur : ${s.cops} tour(s). Pas de contrôle possible, patrouilles armées.</div>`;
  if (s.crack.length) h += `<div class="amb">Descentes récentes : ${s.crack.filter(x=>G.turn-x<G.P.crack_window).length}/${G.P.crack_limit} (fenêtre ${G.P.crack_window} tours).</div>`;
  h += `<h3>Sites</h3><table><tr><th>Site</th><th>Résist.</th><th>Effets</th><th></th></tr>` + s.sites.map((n,i)=>{
    const d = SITES[n]; const eff = [];
    for (const st of Object.keys(STAT_LONG)) if (d[st]) eff.push(`${STAT_FR[st]} ${d[st]>0?"+":""}${d[st]}`);
    if (d.mov) eff.push(`Mouvement ${d.mov} cases`); if (d.dbl) eff.push("Double attaque");
    if (d.sup) eff.push(`Soutien ${d.sup>0?"+":""}${d.sup}`); if (d.tol) eff.push(`Tolérance ${d.tol>0?"+":""}${d.tol}`);
    if (d.cas) eff.push(`Cash ${d.cas>0?"+":""}${d.cas}`); if (d.ed) eff.push(`Équip. −${d.ed}%`); if (d.tl) eff.push(`Labo niv. ${d.tl}`);
    const stt = s.active[i] ? `<span class="ph">contrôlé</span>` : (s.owner===p ? `${s.prog[i]}/${d.resist}` : `<span class="dim">${d.resist||"—"}</span>`);
    return `<tr><td><span class="sitei">${ic(SITE_ID(n),44,s.active[i]?"":"off")}${n==="HEADQUARTERS"?"QUARTIER GÉNÉRAL":esc(nm(n))}</span></td><td>${d.resist}</td><td class="dim">${eff.join(" · ")||"—"}</td><td>${stt}</td></tr>`;
  }).join("") + `</table>`;
  // prévisions
  const cf = chaosForecast(loc), kf = ctrlForecast(loc);
  if (cf) h += `<div class="amb" style="margin-top:6px">Chaos prévu : ${cf.n} gang(s), ${cf.N} dés → ~${fmt(cf.mean)} succès pour une tolérance de ${cf.t}. Gain attendu ≈ ¤${fmt(cf.cash)}. <b class="${cf.risk>.3?"red":""}">Risque de descente : ${Math.round(cf.risk*100)}%</b> (hors chaos rival).</div>`;
  h += anchorHTML(loc);
  if (kf) h += `<div class="amb" style="margin-top:6px">Prise de contrôle : attaque ${fmt(kf.a)} vs défense ${fmt(kf.dv)} → <b>${Math.round(kf.pr*100)}%</b> de réussite.</div>`;
  if (s.owner === p){
    const bp = UI.pend.bribe.has(loc);
    h += `<div class="row" style="margin-top:6px"><button class="${bp?"on":""}" onclick="toggleBribe(${loc})">Pot-de-vin ¤${bribeCost(G,s)} → tolérance +${G.P.bribe_bonus} (s'érode, plus cher si répété)</button></div>`;
  }
  h += gangsInSector(loc);
  return h;
}
function toggleBribe(loc){ if (UI.pend.bribe.has(loc)) UI.pend.bribe.delete(loc); else UI.pend.bribe.add(loc); render(); }
function gangsInSector(loc){
  const mine = myGangs().filter(g => g.loc===loc), en = visEnemies(loc);
  let h = `<h3>Vos gangs ici (${mine.length}/${G.P.max_per_sector})</h3>` + (mine.map(g => gangCard(g,true)).join("") || '<div class="dim">Aucun.</div>');
  if (en.length) h += `<h3>Rivaux repérés</h3>` + en.map(e => gangCard(e,false)).join("");
  else if (mine.length) h += `<div class="dim" style="margin-top:6px">Aucun rival détecté (ils peuvent être cachés : Détection ≥ Furtivité requise).</div>`;
  return h;
}

function orderPanel(g){
  const s = G.sec[g.loc], p = me(), o = UI.pend.gangs[g.id];
  const B = (lab, ord, cls) => `<button title="${esc(TIP[ord[0]]||"")}" class="${o&&o[0]===ord[0]&&(ord.length<2||o[1]===ord[1])?"on":""} ${cls||""}" onclick='setOrder(${g.id}, ${JSON.stringify(ord)})'>${ic("action_"+ord[0],20)} ${lab}</button>`;
  let h = `<div class="ord"><b class="amb">ORDRES — ${nm(g.kind)}</b> <span class="dim">(en ${sid(g.loc)})</span><div class="row" style="margin:4px 0;gap:8px">Ordre prévu : <b class="${o?"amb":"dim"}">${o?orderLabel(o):"aucun"}</b><button title="${esc(TIP.cancel)}" onclick="setOrder(${g.id}, null)" ${o?"":"disabled"}>${ic("action_cancel",20)} Annuler l'ordre</button></div>`;
  let T = `<div class="gh">Terrain</div><div class="order-actions">`, S = `<div class="gh">Soutien</div><div class="order-actions">`, R = `<div class="gh">Renseignement et opérations</div><div class="order-actions">`;
  T += `<button title="${esc(TIP.move)}" class="${UI.move?"on":""}" onclick="UI.move=!UI.move;UI.note=UI.move?'Choisissez une destination : secteur en pointillés sur la minicarte ou la carte (Échap annule).':'';render()">${ic("action_move",16)} Déplacer…</button>`;
  if (s.owner !== p) T += B("Prendre le contrôle", ["control"]);
  T += B("Semer le chaos", ["chaos"]);
  S += B(`Se soigner (+${Math.min(10-g.force,healAmount(G,g))} Force)`, ["heal"]) + B("Se cacher", ["hide"]); R += B("Dénoncer", ["snitch"]);

  T += `</div>`; S += `</div>`; R += `</div>`;
  { const canOp = stat(G,g,"stl") >= G.P.op_min_stl;
    R += `<div class="dim" style="margin-top:4px">Black ops${canOp?"":` (furtivité ${stat(G,g,"stl")} < ${G.P.op_min_stl} : opérations impossibles)`}</div><div class="order-actions">`;
    if (canOp){
      const foes = here(G,g.loc).filter(x => x.owner !== p);
      for (const k of Object.keys(OP_KINDS).filter(k => !OP_KINDS[k].contract)){
        const K = OP_KINDS[k], ok = (s.owner != null && s.owner !== p && !(k==="unrest" && g.loc===G.hq[s.owner]));
        const cd = !K.once && g.opT != null && G.turn - g.opT < G.P.op_cd, used = K.once && g.spent, cash = G.cash[p] < G.P.op_cost[k];
        const why = !ok ? "Cible absente" : used ? "Déjà utilisée" : cd ? "En attente" : cash ? "Fonds insuffisants" : "";
        R += `<button ${why?"disabled":""} class="${o&&o[0]==="op"&&o[1]===k?"on":""}" title="${esc(K.desc+" · coût ¤"+G.P.op_cost[k]+(K.once?" · usage unique":"")+(why?" · "+why:""))}" onclick='setOrder(${g.id}, ${JSON.stringify(["op",k])})'>${ic({sabo:"icon_op_brownout",unrest:"icon_op_unrest",purge:"icon_op_datajack",kill:"icon_op_flatline"}[k],20)}${K.name} ¤${G.P.op_cost[k]}</button>`;
      }
    }
    if (stat(G,g,"det") > 0){
      R += `<button class="${o&&o[0]==="investigate"&&o[1]===p?"on":""}" title="L'unité quitte la carte et parcourt votre territoire : révèle les unités furtives adverses et gêne leurs opérations." onclick='setOrder(${g.id}, ["investigate",${p}])'>ICE</button>`;
      R += `<select title="Traquer sur un overlord (hors carte, remonte les faits récents)" onchange="if(this.value!=='')setOrder(${g.id},['investigate',+this.value])"><option value="">Traque…</option>${[...Array(G.n).keys()].filter(q=>q!==p&&G.alive[q]).map(q=>`<option value="${q}" ${o&&o[0]==="investigate"&&o[1]===q?"selected":""}>${esc(G.names[q])}</option>`).join("")}</select>`;
    }
    R += `</div>`; }
  // influence
  if (s.owner === p){
    const io = s.sites.map((n,i)=> s.active[i] ? null : [String(i), `${nm(n)} (${s.prog[i]}/${SITES[n].resist})`]).filter(Boolean);
    if (io.length){ const on = o && o[0]==="influence"; T += `<div class="row" style="margin-top:5px">Influence : ${selHTML(g.id,"inf",io,on?o[1]:null)}<button title="${esc(TIP.influence)}" class="${on?"on":""}" onclick="setOrder(${g.id},['influence',+$('o_inf').value])">${ic("action_influence",16)} ${on?"✔ Influence en cours":"Influencer"}</button><span class="dim">${influenceDice(G,g)} dés</span></div>`; }
  }
  // recherche
  if (stat(G,g,"res") > 0){
    const its = Object.keys(ITEMS).filter(it => !G.researched[p].has(it) && canResearch(G,g,it));
    if (its.length) S += `<div class="row" style="margin-top:5px">Recherche (${researchDice(G,g)} dés) : ${selHTML(g.id,"res",its.map(it=>[it,`${it} — ${(G.rprog[p][it]||0)}/${ITEMS[it].rc}`]),o&&o[0]==="research"?o[1]:null)}<button title="${esc(TIP.research)}" class="${o&&o[0]==="research"?"on":""}" onclick="setOrder(${g.id},['research',$('o_res').value])">${ic("action_research",16)} ${o&&o[0]==="research"?"✔ Recherche en cours":"Lancer la recherche"}</button></div>`;
    else S += `<div class="dim" style="margin-top:5px">Rien à rechercher ici (objets tech ≥6 : site avec niveau de labo suffisant, contrôlé).</div>`;
  }
  const M = g.kind === "RIGHT HANDS" ? "" : `<div class="gh">Gestion</div><div class="row" style="margin-top:2px"><button class="danger" title="${esc(TIP.term)}" onclick="doTerm(${g.id})">${ic("action_terminate",14)} Licencier ce gang</button><span class="dim">immédiat, sans remboursement</span></div>`;
  h += T + S + R + M + `</div>`;
  return h;
}
document.addEventListener("keydown",e=>{ if (!G||UI.setup||UI.helpOpen||/INPUT|SELECT|TEXTAREA/.test((e.target.tagName||""))||e.ctrlKey||e.metaKey||e.altKey) return; const t={"1":"sector","2":"gangs","3":"tree","4":"dip","5":"rank","6":"log"}[e.key]; if (t){ UI.tab=t; render(); } });
function menuBtn(){ if (UI.menuAsk){ UI.menuAsk = false; UI.setup = true; render(); return; } UI.menuAsk = true; render(); setTimeout(()=>{ if (UI.menuAsk){ UI.menuAsk = false; if (!UI.setup) render(); } }, 4000); }
function toggleFS(){
  try{
    if (document.fullscreenElement){ document.exitFullscreen(); return; }
    const p = document.documentElement.requestFullscreen();
    if (p && p.catch) p.catch(() => { UI.note = "Plein écran refusé par la page hôte : essayez F11, ou ouvrez l'artifact dans son propre onglet."; render(); });
  }catch(e){ UI.note = "Plein écran indisponible ici : essayez F11."; render(); }
}
function doTerm(id){ actTerminate(G, me(), id); delete UI.pend.gangs[id]; UI.gsel = null; render(); }

function gangsHTML(){
  const gs = myGangs();
  const st = g => g.isNew ? 2 : (UI.pend.gangs[g.id] ? 0 : 1);   // 0 ordre, 1 inactif, 2 nouveau
  const idle = gs.filter(g => st(g)===1).length, done = gs.filter(g => st(g)===0).length, nw = gs.filter(g => st(g)===2).length;
  const F = UI.gfilter || "all";
  let rows = gs.filter(g => F==="all" || (F==="idle" && st(g)===1) || (F==="done" && st(g)===0));
  rows.sort((a,b) => (UI.gsort==="loc" ? a.loc-b.loc : (st(b)===1)-(st(a)===1) || a.loc-b.loc) || a.id-b.id);
  const badge = g => st(g)===1 ? '<span class="red" title="Sans ordre" style="font-size:16px">■</span>' : st(g)===2 ? '<span class="amb" title="Nouveau : inactif ce tour" style="font-size:12px">NEW</span>' : '<span class="ph" title="Ordre donné">✔</span>';
  const btn = (k,l,c) => `<button class="${F===k?"on":""}" onclick="UI.gfilter='${k}';render()">${l} (${c})</button>`;
  return `<div class="row">${btn("all","Tous",gs.length)}${btn("idle","Sans ordre",idle)}${btn("done","Avec ordre",done)}
    <button class="${UI.gsort==="loc"?"on":""}" onclick="UI.gsort=UI.gsort==='loc'?'':'loc';render()">Tri : ${UI.gsort==="loc"?"secteur":"inactifs d'abord"}</button></div>
    <div class="${idle?"amb":"ph"}" style="margin:6px 0">${idle?`${idle} gang(s) sans ordre`:"Tous les gangs ont un ordre"}${nw?` · ${nw} nouveau(x) (ne peuvent pas agir ce tour)`:""}</div>
    <label class="dim" style="display:inline-flex;gap:5px;align-items:center;margin:0 0 6px"><input type="checkbox" ${UI.links?"checked":""} onchange="UI.links=this.checked;render()"> Relier chaque squad à sa position sur la carte</label>
    <div class="scroll"><table><tr><th></th><th>Gang</th><th>Sect.</th><th>F</th><th>Équip.</th><th>Ordre</th></tr>` + rows.map(g => `<tr class="clk" onclick="UI.tab='sector';selGang(${g.id})"><td>${badge(g)}</td><td style="color:${OC[me()]}"><span class="ib gic" data-loc="${g.loc}" data-col="${powCol(g)}">${faceG(g,24)}${esc(nm(g.kind))}</span></td><td>${sid(g.loc)}${contactMark(g)}</td><td class="${g.force<=3?"red":""}">${g.force}</td><td class="eqi">${g.items.map(i => `<span title="${esc(i)}">${itemIc(i,20)}</span>`).join("") || '<span class="dim">—</span>'}</td><td>${gangQuickHTML(g)}${UI.pend.gangs[g.id]&&!g.isNew?chaosGauge(g):""}</td></tr>`).join("") + `</table></div>`
    + `<div class="row" style="margin-top:6px"><button title="Retire tous les ordres donnés ce tour" onclick="cancelAllOrders()">Annuler tous les ordres</button><button onclick="repeatOrders()">Réappliquer les ordres du tour précédent</button><span class="dim">entretien total ${fmt(upkeepOf(G,me()))}/t</span></div>`;
}

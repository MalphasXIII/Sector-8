function itemState(it){
  const p = me();
  if (G.researched[p].has(it)) return "done";
  if ((G.rprog[p][it]||0) > 0) return "prog";
  if (ITEMS[it].tec > rCap(G,p,it)) return "far";
  if (myGangs().some(g => stat(G,g,"res")>0 && canResearch(G,g,it))) return "avail";
  return "lock";
}
function treeSVG(){
  const NW = 128, NH = 34, CW = 150, GAP = 8, LP = 26, X0 = 122;
  const cols = 11, lanes = [];
  let y = 22;
  for (const [name, f] of TLANES){
    const items = Object.keys(ITEMS).filter(it => !ITEMS[it].gift).filter(f), byT = {};
    for (const it of items) (byT[ITEMS[it].tec] = byT[ITEMS[it].tec] || []).push(it);
    for (const t in byT) byT[t].sort((a,b) => ITEMS[a].rc - ITEMS[b].rc);
    const rows = Math.max(1, ...Object.values(byT).map(a => a.length));
    lanes.push({name, byT, y0: y, h: rows*(NH+GAP) + LP});
    y += rows*(NH+GAP) + LP;
  }
  const W = X0 + cols*CW, H = y + 4, pos = {};
  let svg = `<svg viewBox="0 0 ${W} ${H}" width="100%" style="background:#0a0a09;border:1px solid var(--line)" preserveAspectRatio="xMinYMin meet">`;
  for (let t=0;t<cols;t++) svg += `<text x="${X0+t*CW+NW/2}" y="14" text-anchor="middle" font-size="11" fill="#8a8578">TECH ${t}</text><line x1="${X0+t*CW-11}" y1="20" x2="${X0+t*CW-11}" y2="${H}" stroke="#1b1a17"/>`;
  for (const L of lanes){
    svg += `<rect x="0" y="${L.y0}" width="${W}" height="${L.h-4}" fill="#0f0f0d" opacity=".55"/><text x="6" y="${L.y0+18}" font-size="11" fill="#d9b25a" letter-spacing="1">${L.name.toUpperCase()}</text>`;
    for (const t in L.byT) L.byT[t].forEach((it,i) => { pos[it] = [X0 + t*CW, L.y0 + 8 + i*(NH+GAP) + 6, +t, L]; });
  }
  // filières : chaque objet relié aux objets du palier supérieur le plus proche de sa voie
  for (const L of lanes){
    const ts = Object.keys(L.byT).map(Number).sort((a,b)=>a-b);
    for (let k=0;k<ts.length-1;k++) for (const a of L.byT[ts[k]]) for (const b of L.byT[ts[k+1]]){
      const A = pos[a], B = pos[b], x1 = A[0]+NW, y1 = A[1]+NH/2, x2 = B[0], y2 = B[1]+NH/2, mx = (x1+x2)/2;
      const on = G.researched[me()].has(a);
      svg += `<path d="M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}" fill="none" stroke="${on?"#7a6330":"#2a2823"}" stroke-width="${on?1.6:1}"/>`;
    }
  }
  const col = {done:["#2b2416","#d9b25a","#efe7d6"], prog:["#1a1710","#e2a24a","#d8cfb8"], avail:["#12171a","#78a6c9","#cfd8de"], lock:["#0c0c0b","#3a372f","#a39d8c"], far:["#0a0a09","#2a2823","#8f8a7b"]};
  for (const it in pos){
    const [x,y0] = pos[it], d = ITEMS[it], st = itemState(it), c = col[st], pr = G.rprog[me()][it]||0, sel = UI.treeSel===it;
    const eff = Object.keys(STAT_LONG).filter(k => d[k]).map(k => `${STAT_FR[k]} ${d[k]>0?"+":""}${d[k]}`).join(", ");
    const frac = st==="done" ? 1 : Math.min(1, pr/Math.max(1,d.rc));
    svg += `<g class="tnode" onclick="UI.treeSel='${it.replace(/'/g,"\\'")}';render()"><title>${esc(itemTip(it))} — tech ${d.tec} · recherche ${d.rc} · coût ¤${d.cos}\n${esc(eff)}${st==="far"?"\nTrop avancé : acquérez d'abord un palier plus bas de la filière":st==="lock"&&d.tec>5?"\nNécessite un site de labo contrôlé":""}</title>
      <rect class="nb" x="${x}" y="${y0}" width="${NW}" height="${NH}" fill="${c[0]}" stroke="${sel?"#fff":c[1]}" stroke-width="${sel?2:1.2}" rx="2"/>
      <rect x="${x}" y="${y0+NH-4}" width="${(NW*frac).toFixed(1)}" height="4" fill="${c[1]}" opacity=".8"/>
      <text x="${x+6}" y="${y0+14}" font-size="10.5" fill="${c[2]}">${esc(nm(it).slice(0,15))}</text>${svgIc("item_"+slug(it), x+NW-31, y0+3, 28, st==="far"||st==="lock"?.4:1)}
      <text x="${x+6}" y="${y0+26}" font-size="9" fill="#8a8578">${st==="done"?"✔ acquis":`${st==="lock"?"✖ ":st==="far"?"» ":""}${pr}/${d.rc}`} · ¤${d.cos}</text></g>`;
  }
  return svg + `</svg>`;
}
function treeDetail(){
  const it = UI.treeSel; if (!it || !ITEMS[it]) return '<div class="dim" style="margin-top:6px">Cliquez un objet pour voir ses détails.</div>';
  const d = ITEMS[it], st = itemState(it), p = me();
  const eff = Object.keys(STAT_LONG).filter(k => d[k]).map(k => `${STAT_LONG[k]} ${d[k]>0?"+":""}${d[k]}`).concat(d.mov ? ["Mouvement : "+d.mov+" cases par tour"] : [], d.dbl ? ["Double attaque (une seule riposte)"] : [], d.pen ? ["Divise la Défense de la cible par "+(1/d.pen)] : [], d.arm ? [`Dégâts ×${d.arm} sur armure, ×${d.bare} sans`] : [], d.rip ? ["Riposte à chaque agression"] : [], d.chain ? [`Arc : 2e cible combat +${d.chain[0]}, 3e +${d.chain[1]}`] : [], d.regen ? [`+${d.regen} Force par tour`] : []).join(" · ");
  const cands = myGangs().filter(g => !g.isNew && stat(G,g,"res")>0 && canResearch(G,g,it));
  const who = st==="done" ? "" : cands.map(g => { const o = UI.pend.gangs[g.id], here = o && o[0]==="research" && o[1]===it; const busy = o && !here;
    return `<div class="row" style="justify-content:space-between;margin-top:3px"><span><b>${esc(nm(g.kind))}</b> <span class="dim">${sid(g.loc)} · N${g.lvl||1} · Rech ${researchDice(G,g)} dés${busy?" · ordre : "+esc(orderLabel(o)):""}</span></span><button class="${here?"on":"hot"}" ${here?"disabled":""} title="Assigne ce squad à la recherche de ${esc(it)} pour ce tour" onclick="assignResearch(${g.id},'${it.replace(/'/g,"\\'")}')">${here?"✔ assigné":busy?"Remplacer l'ordre":"Assigner"}</button></div>`; }).join("");
  return `<div class="ord" style="margin-top:6px"><b class="amb">${esc(it)}</b> <span class="dim">· ${ITYPE[d.typ]} · tech ${d.tec} · recherche ${d.rc} · coût ¤${d.cos}</span><div class="mono" style="font-size:12px">${esc(eff)}</div>${d.desc?`<div class="dim" style="margin-top:3px">${esc(d.desc)}</div>`:""}
   <div class="dim" style="margin-top:3px">${st==="done"?"Déjà acquis : achetable et équipable.":st==="lock"?`Verrouillé${d.tec>5?" : il faut un squad avec Recherche>0, de tech ≥ "+d.tec+", dans un secteur contrôlé avec un site de labo suffisant":" : aucun de vos squads (Recherche>0, tech ≥ "+d.tec+") ne peut le chercher"}.`:st==="far"?`Trop avancé : il faut d'abord acquérir un objet de tech ≥ ${d.tec-G.P.research_ahead} dans cette filière (limite : ${G.P.research_ahead} paliers au-dessus du dernier acquis).`:`Recherche ${G.rprog[p][it]||0}/${d.rc}. ${cands.length?"Squads pouvant la chercher :":"Aucun squad disponible."}`}</div>${who}</div>`;
}
function assignResearch(id, it){
  const g = G.gangs[id]; if (!g || g.owner!==me() || g.isNew || !canResearch(G,g,it)) return;
  UI.pend.gangs[id] = ["research", it]; UI.note = nm(g.kind)+" ("+sid(g.loc)+") cherche "+it+"."; render();
}
function treeHTML(){
  return `<div class="modal wide" onclick="UI.treeOpen=false;render()"><div onclick="event.stopPropagation()"><div class="row" style="justify-content:space-between"><h2>Arbre de recherche</h2><button onclick="UI.treeOpen=false;render()">✕</button></div>
   <div class="dim" style="font-size:12px;margin-bottom:6px"><span style="color:#d9b25a">■</span> acquis · <span style="color:#e2a24a">■</span> en cours · <span style="color:#78a6c9">■</span> recherchable maintenant · <span style="color:#4b483f">■</span> verrouillé (squad ou labo manquant) · <span style="color:#2e2c27">■</span> trop avancé. Dans chaque filière, on ne peut chercher que jusqu'à <b>${G.P.research_ahead} paliers de tech</b> au-dessus du dernier objet acquis. Cliquez un objet pour y assigner un squad.</div>
   ${treeSVG()}${treeDetail()}</div></div>`;
}
function treeSummaryHTML(){
  const p = me(), all = Object.keys(ITEMS).filter(i => !ITEMS[i].gift), done = all.filter(i => G.researched[p].has(i)).length;
  const prog = all.filter(i => !G.researched[p].has(i) && (G.rprog[p][i]||0) > 0);
  return `<h3>RECHERCHE</h3><div class="mono">${done}/${all.length} objets acquis</div>
   <p><button class="hot" onclick="UI.treeOpen=true;render()" title="${esc(TABTIP.tree)}">Ouvrir l'arbre de recherche</button></p>
   <div class="dim">En cours :</div>${prog.map(i => `<div class="row" style="justify-content:space-between;cursor:pointer" title="Ouvrir dans l'arbre et assigner un squad" onclick="UI.treeSel='${i.replace(/'/g,"\\'")}';UI.treeOpen=true;render()"><span>${esc(i)}</span><span class="mono">${G.rprog[p][i]}/${ITEMS[i].rc}</span></div>`).join("")||'<div class="dim">Aucune recherche en cours.</div>'}`;
}

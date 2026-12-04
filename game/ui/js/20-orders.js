// ---------- ordres ----------
UI.selv = {};
function selHTML(gid, key, opts, cur){
  const v = UI.selv[gid+key] != null && opts.some(o => o[0]===UI.selv[gid+key]) ? UI.selv[gid+key] : (cur != null && opts.some(o => o[0]===String(cur)) ? String(cur) : opts[0][0]);
  return `<select id="o_${key}" onchange="UI.selv['${gid}${key}']=this.value;render()">${opts.map(o=>`<option value="${esc(o[0])}" ${o[0]===v?"selected":""}>${esc(o[1])}</option>`).join("")}</select>`;
}
function validOrder(g, o){
  const s = G.sec[g.loc], p = me(); if (!o) return false;
  switch(o[0]){
    case "chaos": return s.cops === 0;
    case "hide": return true;
    case "heal": return g.force < 10;
    case "control": return s.owner !== p && s.cops === 0;
    case "influence": return s.owner === p && !s.active[o[1]];
    case "research": return !G.researched[p].has(o[1]) && canResearch(G,g,o[1]);
    case "investigate": return G.alive[o[1]] && stat(G,g,"det") > 0;
  }
  return false;
}
// prise de contrôle sur un secteur dont le propriétaire n'est plus en guerre avec nous : relancerait la guerre
const peaceBlocks = g => { const o = G.sec[g.loc].owner; return G.dip && o !== null && o !== me() && !atWar(G, me(), o); };
function purgePeaceOrders(){
  const out = [];
  for (const id in UI.pend.gangs){ const g = G.gangs[id]; const o = UI.pend.gangs[id];
    if (g && o && o[0]==="control" && peaceBlocks(g)){ delete UI.pend.gangs[id]; out.push(`Ordre de prise de contrôle en ${sid(g.loc)} annulé : plus en guerre avec ${pname(G,G.sec[g.loc].owner)}.`); } }
  return out;
}
function carryOrders(){
  const dropped = [];
  for (const id in UI.last){ const g = G.gangs[id]; if (!(g && g.owner===me() && !g.isNew && validOrder(g, UI.last[id]))) continue;
    // prise de contrôle : si le secteur a changé de main pendant le tour, l'ordre est annulé (sinon on attaquerait le nouveau propriétaire sans l'avoir décidé)
    if (UI.last[id][0]==="control" && UI.lastOwn && id in UI.lastOwn && G.sec[g.loc].owner !== UI.lastOwn[id]){
      const o = G.sec[g.loc].owner; dropped.push(`Ordre de prise de contrôle en ${sid(g.loc)} annulé : le secteur est passé à ${o===null?"personne":pname(G,o)}. À vous de le relancer.`); continue; }
    UI.pend.gangs[id] = UI.last[id]; }
  return dropped.concat(purgePeaceOrders());
}
function setOrder(gid, o){ if (o) UI.pend.gangs[gid] = o; else delete UI.pend.gangs[gid]; UI.move = false;
  if (UI.gpop === gid){ const g = G.gangs[gid]; const idle = (o && UI.autonext && g) ? gl(G).filter(x => x.owner===g.owner && x.id!==gid && !x.isNew && !UI.pend.gangs[x.id]).sort((a,b)=>a.id-b.id) : []; const nx = idle.find(x => x.loc===g.loc) || idle.find(x => x.id>gid) || idle[0] || null; if (nx){ openGang(nx.id); return; } UI.gpop = null; UI.gsel = null; }
  render(); }
function orderLabel(o){
  if (!o) return '<span class="dim">— inactif —</span>';
  const t = o[0];
  if (t==="move") return "Déplacer → "+sid(o[1]);
  if (t==="attack"){ const g = G.gangs[o[1]]; return "Attaquer "+(g?nm(g.kind):"?"); }
  if (t==="control") return "Prendre le contrôle";
  if (t==="influence"){ return "Influence : "+(G.sec[UI.sel]?nm(G.sec[UI.sel].sites[o[1]]):"site"); }
  if (t==="research") return "Recherche : "+o[1];
  if (t==="equip") return "Équiper : "+o[1];
  if (t==="op") return "Opération : "+(OP_KINDS[o[1]]?.name||o[1])+(o[2]&&G.gangs[o[2]]?" → "+nm(G.gangs[o[2]].kind):"");
  if (t==="contract") return "Sous contrat Flatline";
  if (t==="investigate") return o[1]===me() ? "ICE (hors carte)" : "Traque sur "+G.names[o[1]]+" (hors carte)";
  return {chaos:"Semer le chaos",heal:"Se soigner",hide:"Se cacher",snitch:"Dénoncer (tolérance −3)"}[t]||t;
}


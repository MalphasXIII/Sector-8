// Console « cyberdeck » : journal des actions du joueur, assignations rapides, liste des chercheurs, lignes squad → carte
UI.cons = UI.cons || [];
const consPlain = h => String(h).replace(/<[^>]*>/g, "");
function consPush(s, sep){ UI.cons.push({t: G ? G.turn + 1 : 0, s, sep: !!sep}); if (UI.cons.length > 60) UI.cons.shift(); }
function consSnap(){
  const gangs = {}; for (const id in UI.pend.gangs) gangs[id] = JSON.stringify(UI.pend.gangs[id]);
  const items = {}; for (const g of myGangs()) items[g.id] = g.items.slice();
  return {G, turn: G.turn, gangs, hire: JSON.stringify(UI.pend.hire), veh: JSON.stringify(UI.pend.buyVeh), dis: UI.pend.dismiss, bribe: [...UI.pend.bribe], items};
}
function consoleDiff(){
  UI._cnew = 0;
  if (!G || UI.setup){ UI._cs = null; return; }
  const cur = consSnap(), pv = UI._cs; UI._cs = cur;
  if (!pv || pv.G !== cur.G) return;
  const add = (s, sep) => { consPush(s, sep); UI._cnew++; };
  if (pv.turn !== cur.turn){ add("── tour " + (pv.turn + 1) + " validé ──", true); return; }
  const ids = new Set([...Object.keys(pv.gangs), ...Object.keys(cur.gangs)]);
  for (const id of ids){
    const g = G.gangs[id]; if (!g) continue; const a = pv.gangs[id], b = cur.gangs[id]; if (a === b) continue;
    const who = nm(g.kind) + " (" + sid(g.loc) + ")";
    add(b ? who + " ← " + consPlain(orderLabel(JSON.parse(b))) : who + " : ordre retiré");
  }
  if (pv.hire !== cur.hire){
    if (cur.hire !== "null"){ const [i, loc] = JSON.parse(cur.hire); add("Recrutement : " + nm(G.queue[me()][i] || "?") + " → " + sid(loc)); } else add("Recrutement annulé");
  }
  if (pv.veh !== cur.veh){
    if (cur.veh !== "null"){ const [k, loc] = JSON.parse(cur.veh); add("Achat : " + nm(k) + " → " + sid(loc)); } else add("Achat de machine annulé");
  }
  if (pv.dis !== cur.dis && cur.dis != null) add("Candidat " + (cur.dis + 1) + " écarté");
  for (const l of cur.bribe) if (!pv.bribe.includes(l)) add("Pot-de-vin prévu en " + sid(l));
  for (const l of pv.bribe) if (!cur.bribe.includes(l)) add("Pot-de-vin retiré en " + sid(l));
  for (const id in cur.items){
    const o = pv.items[id]; if (!o) continue; const g = G.gangs[id]; if (!g) continue;
    for (const it of cur.items[id]) if (!o.includes(it)) add(nm(g.kind) + " : équipe " + it);
    for (const it of o) if (!cur.items[id].includes(it)) add(nm(g.kind) + " : " + it + " retiré");
  }
}
function consoleHTML(){
  if (!G || UI.setup) return "";
  const open = UI.consOpen !== false, L = UI.cons.slice(-6), nw = UI._cnew || 0;
  return `<div id="cons" class="${open ? "" : "min"}" role="log" aria-live="polite"><div class="ch" onclick="UI.consOpen=${!open};render()" title="${open ? "Replier" : "Déplier"} le journal des actions">› CYBERDECK // ACTIONS <span>${open ? "▾" : "▸"}</span></div>${open ? `<div class="cl">${L.map((e, i) => `<div class="${e.sep ? "sep" : ""} ${i >= L.length - nw ? "new" : ""}"><span class="ts">T${e.t}</span> ${esc(e.s)}</div>`).join("") || '<div class="idle">› en attente de commandes…</div>'}</div>` : ""}</div>`;
}
// ----- assignation rapide depuis l'onglet Gangs
function gangQuickHTML(g){
  if (g.isNew) return '<span class="dim">—</span>';
  const o = UI.pend.gangs[g.id], s = G.sec[g.loc], me_ = me();
  const key = !o ? "" : o[0]==="move" ? "move:"+o[1] : o[0]==="investigate" && o[1]===me_ ? "ice" : ["chaos","heal","hide","snitch","control"].includes(o[0]) ? o[0] : "keep";
  const ok = ord => { try{ return validOrder(g, ord); }catch(e){ return true; } };
  const opt = (v, l) => `<option value="${v}" ${key===v?"selected":""}>${l}</option>`;
  let h = `<select class="qsel ${o?"set":""}" title="Assigner un ordre" onclick="event.stopPropagation()" onchange="gangQuick(${g.id},this.value)">`;
  if (key === "keep") h += `<option value="keep" selected>${esc(consPlain(orderLabel(o)))}</option>`;
  h += opt("", "— aucun ordre —");
  h += `<optgroup label="Terrain">${s.owner !== me_ && ok(["control"]) ? opt("control","Prendre le contrôle") : ""}${opt("chaos","Semer le chaos")}${TOPO.adj[g.loc].filter(l => ok(["move",l])).map(l => opt("move:"+l, "Déplacer → "+sid(l))).join("")}</optgroup>`;
  h += `<optgroup label="Soutien">${opt("heal","Se soigner")}${opt("hide","Se cacher")}</optgroup>`;
  h += `<optgroup label="Renseignement">${stat(G,g,"det") > 0 ? opt("ice","ICE (hors carte)") : ""}${opt("snitch","Dénoncer")}</optgroup></select>`;
  return h;
}
function gangQuick(id, v){
  const g = G.gangs[id]; if (!g || g.isNew || v === "keep") return;
  if (v === "") return setOrder(id, null);
  const o = v.startsWith("move:") ? ["move", +v.slice(5)] : v === "ice" ? ["investigate", me()] : [v];
  setOrder(id, o);
}
// ----- onglet Recherche : tous les squads capables de rechercher
function researchersHTML(){
  const p = me(), all = Object.keys(ITEMS).filter(i => !ITEMS[i].gift), done = all.filter(i => G.researched[p].has(i)).length;
  const rs = myGangs().filter(g => stat(G,g,"res") > 0 && !GANGS[g.kind].veh).sort((a,b) => researchDice(G,b) - researchDice(G,a) || a.loc - b.loc);
  const rows = rs.map(g => {
    const o = UI.pend.gangs[g.id], its = g.isNew ? [] : Object.keys(ITEMS).filter(it => !G.researched[p].has(it) && canResearch(G,g,it)).sort((a,b) => ITEMS[b].tec - ITEMS[a].tec || (ITEMS[a].rc-(G.rprog[p][a]||0)) - (ITEMS[b].rc-(G.rprog[p][b]||0)));
    const cur = o && o[0]==="research" ? `<b class="amb">Recherche : ${esc(o[1])}</b> <span class="dim">${G.rprog[p][o[1]]||0}/${ITEMS[o[1]].rc}</span>` : g.isNew ? '<span class="dim">nouveau : inactif ce tour</span>' : o ? `<span class="ph">${esc(consPlain(orderLabel(o)))}</span>` : '<span class="red">inactif</span>';
    const sel = its.length ? `<select class="qsel" onclick="event.stopPropagation()" onchange="resQuick(${g.id},this.value)"><option value="">${o && o[0]==="research" ? "Changer…" : "Rechercher…"}</option>${its.map(it => `<option value="${esc(it).replace(/"/g,"&quot;")}">${esc(it)} — ${G.rprog[p][it]||0}/${ITEMS[it].rc}</option>`).join("")}</select>` : (g.isNew ? "" : '<span class="dim">rien à rechercher ici</span>');
    return `<tr class="clk" onclick="UI.tab='sector';selGang(${g.id})"><td><span class="ib">${faceG(g,24)}${esc(nm(g.kind))}</span></td><td>${sid(g.loc)}</td><td class="mono">${researchDice(G,g)}</td><td>${cur}<div>${sel}</div></td></tr>`;
  }).join("");
  const prog = all.filter(i => !G.researched[p].has(i) && (G.rprog[p][i]||0) > 0);
  return `<h3>RECHERCHE</h3><div class="row" style="justify-content:space-between"><span class="mono">${done}/${all.length} objets acquis</span><button class="hot" onclick="UI.treeOpen=true;render()" title="${esc(TABTIP.tree)}">Ouvrir l'arbre</button></div>
   <h3>Squads aptes à rechercher (${rs.length})</h3><div class="scroll"><table><tr><th>Squad</th><th>Sect.</th><th>Dés</th><th>Activité</th></tr>${rows || '<tr><td colspan="4" class="dim">Aucun squad avec une compétence de recherche.</td></tr>'}</table></div>
   ${prog.length ? `<h3>Projets entamés</h3>${prog.map(i => `<div class="row" style="justify-content:space-between;cursor:pointer" onclick="UI.treeSel='${i.replace(/'/g,"\\'")}';UI.treeOpen=true;render()"><span>${esc(i)}</span><span class="mono">${G.rprog[p][i]||0}/${ITEMS[i].rc}</span></div>`).join("")}` : ""}`;
}
function resQuick(id, it){ if (!it) return; const g = G.gangs[id]; if (!g || g.isNew) return; setOrder(id, ["research", it]); }
// ----- lignes fines entre l'icône d'un squad et sa position sur la carte
function drawLinks(){
  let svg = document.getElementById("links");
  const on = G && !UI.setup && UI.tab === "gangs" && UI.links && UI.gpop == null && !document.querySelector("#modal .modal");
  if (!on){ if (svg) svg.remove(); return; }
  const side = document.querySelector("#side .sbody"), map = document.getElementById("map");
  if (!side || !map) return;
  const sr = side.getBoundingClientRect(), mr = map.getBoundingClientRect();
  if (!svg){ svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.id = "links"; document.body.appendChild(svg); }
  let h = "";
  document.querySelectorAll("#side .gic").forEach(ic => {
    const a = ic.getBoundingClientRect(); if (a.bottom < sr.top || a.top > sr.bottom) return;
    const cell = map.querySelector(`[data-loc="${ic.dataset.loc}"]`); if (!cell) return;
    const poly = cell.querySelector("polygon.b") || cell, c = poly.getBoundingClientRect();
    const x2 = c.left + c.width/2, y2 = c.top + c.height/2; if (x2 < mr.left || x2 > mr.right || y2 < mr.top || y2 > mr.bottom) return;
    const col = ic.dataset.col || "#9fd0c4", x1 = a.left, y1 = a.top + a.height/2;
    h += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${col}" stroke-width="1" stroke-opacity=".85"/><circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="3" fill="${col}"/>`;
  });
  svg.innerHTML = h;
}
let _linkRaf = 0;
function linksSoon(){ if (_linkRaf) return; _linkRaf = requestAnimationFrame(() => { _linkRaf = 0; try{ drawLinks(); }catch(e){} }); }
window.addEventListener("resize", linksSoon);
document.addEventListener("scroll", linksSoon, true);
document.addEventListener("wheel", linksSoon, {passive:true, capture:true});
document.addEventListener("pointermove", e => { if (e.buttons) linksSoon(); }, {passive:true});

/* Couleur de puissance : attaque du squad relative à la moyenne de mes squads.
   0,5× la moyenne = rouge sombre terne ; 1,5× et plus = jaune doré brillant. */
function powCol(g){
  try{
    const mg = myGangs().filter(x => !GANGS[x.kind].veh), v = atkInfo(G,g).val;
    const avg = mg.length ? mg.reduce((s,x) => s + atkInfo(G,x).val, 0) / mg.length : v;
    const r = avg > 0 ? v/avg : 1, t = Math.max(0, Math.min(1, (r-0.5)/1.0));
    return `hsl(${(2+t*46).toFixed(0)},${(30+t*70).toFixed(0)}%,${(27+t*31).toFixed(0)}%)`;
  }catch(e){ return "#9fd0c4"; }
}
function faceG(g, sz){ return face(g.kind, g.owner===me() ? powCol(g) : OC[g.owner], sz); }

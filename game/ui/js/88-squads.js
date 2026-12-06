// Page Squads : tous les squads connus, leur matériel, leurs stats, et le classement par létalité
const GALON_NAMES = ["Recrue","Galon 1","Galon 2","Galon 3","Galon 4","Galon 5"];
const legCount = (G,p,site) => { let c = 0; for (const s of G.sec) if (s.owner === p) for (let i=0;i<3;i++) if (s.active[i] && s.sites[i] === site) c++; return c; };
const legTag = k => GANGS[k] && GANGS[k].leg ? `<span class="leg" title="Gang légendaire : équipement de départ verrouillé">★</span>` : "";
function galonTag(g){
  const r = galon(g), k = g.kills||0, nxt = GALON_AT.find(n => n > k);
  const tip = `${GALON_NAMES[r]} · ${k} victime${k>1?"s":""}${r ? " · vétéran : +"+r+" en Combat" : ""}${nxt ? " · prochain galon à "+nxt+" victimes" : " · galon maximal"}`;
  return legTag(g.kind) + (r ? `<span class="galon" title="${esc(tip)}">${"▲".repeat(r)}</span>` : "");
}
function squadRow(g, mine){
  const a = atkInfo(G,g), it = g.items;
  const eq = GANGS[g.kind].veh ? '<span class="dim">machine</span>' : it.length ? it.map(i => `<span class="tag ib${heldLocked(g,i)?" legit":""}" title="${esc(itemTip(i))}">${itemIc(i,16)}${esc(i)}</span>`).join(" ") : '<span class="dim">—</span>';
  return `<tr class="clk" onclick="${mine?`UI.sqOpen=false;UI.tab='sector';openGang(${g.id})`:""}"><td><span class="ib">${face(g.kind,OC[g.owner],30)}<span><b style="color:${OC[g.owner]}">${esc(nm(g.kind))}</b> ${galonTag(g)}<br><span class="dim">${esc(G.names[g.owner])} · ${sid(g.loc)} · N${g.lvl||1}</span></span></span></td>
   <td class="${g.force<=3?"red":""}">${g.force}</td><td><b>${g.kills||0}</b></td><td>${a.val}</td><td>${stat(G,g,"def")}</td><td>${stat(G,g,"stl")}</td><td>${stat(G,g,"det")}</td><td>${moveRange(g)}</td><td>${eq}</td></tr>`;
}
function squadsHTML(){
  const p = me(), tab = UI.sqTab || "mine";
  const mineL = gl(G).filter(g => g.owner === p), seen = gl(G).filter(g => g.owner !== p && !g.away && visible(G,g,p));
  const head = `<tr><th>Squad</th><th>F</th><th>Victimes</th><th>Atq</th><th>Déf</th><th>Fur</th><th>Dét</th><th>Mvt</th><th>Matériel</th></tr>`;
  const sortK = (a,b) => (b.kills||0) - (a.kills||0) || galon(b) - galon(a) || (b.lvl||1) - (a.lvl||1) || b.force - a.force;
  let body;
  if (tab === "mine") body = `<table>${head}${mineL.slice().sort(sortK).map(g => squadRow(g,true)).join("") || '<tr><td colspan="9" class="dim">Aucun squad.</td></tr>'}</table>`;
  else if (tab === "seen") body = `<div class="dim" style="margin-bottom:4px">Squads adverses que ta Détection repère en ce moment.</div><table>${head}${seen.sort(sortK).map(g => squadRow(g,false)).join("") || '<tr><td colspan="9" class="dim">Aucun adversaire repéré.</td></tr>'}</table>`;
  else {
    const all = mineL.concat(seen).filter(g => (g.kills||0) > 0).sort(sortK).slice(0,15);
    const kb = G.killsBy || {}, mx = Math.max(1, ...[...Array(G.n).keys()].map(q => kb[q]||0));
    body = `<h3>Squads les plus létaux</h3><table><tr><th>#</th><th>Squad</th><th>Victimes</th><th>Galon</th><th>Force</th></tr>${all.map((g,i) => `<tr><td>${i+1}</td><td><span class="ib">${face(g.kind,OC[g.owner],26)}<span><b style="color:${OC[g.owner]}">${esc(nm(g.kind))}</b><br><span class="dim">${esc(G.names[g.owner])} · ${sid(g.loc)}</span></span></span></td><td><b>${g.kills}</b></td><td>${galonTag(g)||'<span class="dim">—</span>'}</td><td>${g.force}</td></tr>`).join("") || "<tr><td colspan=\"5\" class=\"dim\">Aucune victime pour l'instant.</td></tr>"}</table>
    <h3>Tableau de chasse des overlords</h3><div class="ecl">${[...Array(G.n).keys()].sort((a,b) => (kb[b]||0)-(kb[a]||0)).map(q => `<div style="grid-template-columns:130px 1fr 36px"><span style="color:${OC[q]}">${esc(G.names[q])}</span><span class="bar"><i style="width:${(kb[q]||0)/mx*100}%;background:${OC[q]}"></i></span><b>${kb[q]||0}</b></div>`).join("")}</div>
    <div class="dim" style="font-size:11px;margin-top:6px">Une victime est créditée au squad qui a infligé le plus de dégâts. Galons : 1, 2, 5, 10 et 20 victimes ; chaque galon donne +1 en Combat (vétéran). Le classement ne compte que les squads encore en vie.</div>`;
  }
  const T = (k,l) => `<button class="${tab===k?"on":""}" onclick="UI.sqTab='${k}';render()">${l}</button>`;
  return `<div class="modal" onclick="UI.sqOpen=false;render()"><div onclick="event.stopPropagation()" style="max-width:1000px"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Squads</h2><button class="chev" onclick="UI.sqOpen=false;render()" title="Fermer">${chevI(0)}</button></div>
  <div class="row" style="gap:6px;margin:8px 0">${T("mine","Mes squads ("+mineL.length+")")}${T("seen","Adverses repérés ("+seen.length+")")}${T("rank","Classement par létalité")}</div><div class="scroll" style="max-height:62vh">${body}</div></div></div>`;
}

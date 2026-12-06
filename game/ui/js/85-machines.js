// Fenêtre d'achat des machines : indépendante de la file de recrutement des gangs
function vehPlan(kind){ return Object.keys(ITEMS).find(k => ITEMS[k].unit === kind); }
function vehLoc(){ const p = me(), mine = G.sec.filter(s => s.owner === p).map(s => s.loc); return mine.includes(+UI.vehLoc) ? +UI.vehLoc : (mine.includes(UI.sel) ? UI.sel : (mine.includes(G.hq[p]) ? G.hq[p] : mine[0])); }
function vehPick(kind){
  const p = me(), loc = vehLoc();
  if (UI.pend.buyVeh && UI.pend.buyVeh[0] === kind){ UI.pend.buyVeh = null; UI.note = ""; render(); return; }
  if (loc == null){ UI.note = "Aucun secteur contrôlé pour accueillir la machine."; render(); return; }
  if (!hireRoom(G,p,kind)){ UI.note = "Emplacements pleins : cette machine en occupe "+GANGS[kind].slots; render(); return; }
  if (countOwner(G,loc,p) >= G.P.max_per_sector){ UI.note = "Secteur plein : choisis-en un autre"; render(); return; }
  if (G.cash[p] < hireCost(G,p,kind,loc)){ UI.note = "Fonds insuffisants pour cette machine"; render(); return; }
  UI.pend.buyVeh = [kind, loc]; UI.note = ""; render();
}
function vehHTML(){
  const p = me(), loc = vehLoc(), mine = G.sec.filter(s => s.owner === p), fc = cashForecast(), net = fc.inc - fc.upk;
  const rows = VEH_KINDS.slice().sort((a,b) => GANGS[a].tec - GANGS[b].tec || GANGS[a].hir - GANGS[b].hir).map(k => {
    const g = GANGS[k], plan = vehPlan(k), bought = vehBought(G,p).includes(k), open = vehUnlocked(G,p,k);
    const pend = UI.pend.buyVeh && UI.pend.buyVeh[0] === k, cost = loc != null ? hireCost(G,p,k,loc) : g.hir;
    const bio = typeof GANG_BIO !== "undefined" && GANG_BIO[nm(k)];
    const act = bought ? `<span class="dim">Déjà acquise : ne se rachète pas</span>`
      : !open ? `<span class="dim">Plan à rechercher : <b>${esc(plan)}</b> · tech ${g.tec}</span>`
      : `<button class="${pend?"on":"hot"}" onclick="vehPick(${JSON.stringify(k).replace(/"/g,"&quot;")})">${pend?"✔ Prévue en "+sid(UI.pend.buyVeh[1])+" · annuler":"Acheter ¤"+cost}</button>`;
    return `<div class="cb" style="${open&&!bought?"":"opacity:.62"}"><div class="row" style="gap:10px;align-items:flex-start">${face(k,OC[p],48)}<div style="flex:1">
      <b>${esc(nm(k))}</b> ${vehTag(k)}<div class="mono dim" style="font-size:12px">Déf ${g.def} · Fur ${g.stl} · Dét ${g.det}${g.dbl?" · double attaque":""}${g.siege?" · ignore les défenses de site":""} · entretien ¤${+(g.upk*G.P.upkeep_mult).toFixed(1)}/tour · achat ¤${cost} · net prévu après achat <b class="${net-g.upk*G.P.upkeep_mult<0?"red":"ph"}">${fmt(+(net-g.upk*G.P.upkeep_mult).toFixed(1))}</b>/tour</div>
      ${bio?`<div style="margin:3px 0;font-size:12px">${esc(bio)}</div>`:""}<div>${act}</div></div></div></div>`; }).join("");
  return `<div class="modal" onclick="UI.vehOpen=false;render()"><div onclick="event.stopPropagation()" style="max-width:820px"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Machines</h2><button class="chev" onclick="UI.vehOpen=false;render()" title="Fermer">${chevI(0)}</button></div>
   <div class="dim" style="margin:4px 0 8px">Achat direct, une seule fois par machine : perdue ou renvoyée, elle ne revient pas. Elle occupe 2 ou 3 emplacements de gang, ne porte aucun équipement et échappe aux contrats Flatline. Plan à rechercher dans l'arbre, filière « Machines ».</div>
   <div class="row" style="margin-bottom:8px;gap:8px">Livraison dans <select onchange="UI.vehLoc=+this.value;if(UI.pend.buyVeh)UI.pend.buyVeh[1]=+this.value;render()">${mine.map(s => `<option value="${s.loc}" ${s.loc===loc?"selected":""}>${sid(s.loc)}</option>`).join("")}</select><span class="dim">Cash ¤${fmt(G.cash[p])} · emplacements ${gangCount(G,p)}/${Math.min(G.P.max_gangs, mine.length)}</span></div>
   ${rows}<p class="amb">${esc(UI.note||"")}</p></div></div>`;
}

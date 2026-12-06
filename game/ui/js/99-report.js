function diceHTML(n, k){ n = Math.min(n, 40); const hit = ic("status_dice_hit",20)||"<span class=h>●</span>", miss = ic("status_dice_miss",20)||"<span class=m>○</span>"; return `<span class="dice ib" style="gap:2px;flex-wrap:wrap">${hit.repeat(Math.min(k,n))}${miss.repeat(Math.max(0,n-k))}</span>`; }
function combatCard(c){
  const ca = OC[c.attOwner], ct = OC[c.tgtOwner];
  if (c.reason){
    const why = {unavailable:"Cible indisponible", outOfSector:"La cible a quitté le secteur", hidden:"La cible s’est dissimulée"}[c.reason];
    return `<div class="cb"><b style="color:${ca}">${esc(nm(c.attName))}</b> · ${sid(c.loc)}${c.tgtName?` → <b style="color:${ct}">${esc(nm(c.tgtName))}</b>`:""}<div class="dim">Attaque non résolue · ${why}</div></div>`;
  }
  const arme = c.w ? esc(c.w) : "mains nues";
  return `<div class="cb ${c.retal?"ret":""}">
   <div class="row" style="justify-content:space-between"><div>${c.retal?(ic("status_retaliation",20)||"↩")+" <span class='amb'>Riposte</span> · ":""}${c.second?"<span class='amb'>2e attaque</span> · ":""}${c.chain?"<span class='amb'>Arc électrique</span> · ":""}${c.splash?"<span class='amb'>Explosion</span> · ":""}${c.far?"<span class='amb'>Tir aveugle</span> · ":""}<b style="color:${ca}">${esc(nm(c.attName))}</b> <span class="dim">N${c.lvA||1} · ${esc(G.names[c.attOwner])} · ${sid(c.loc)}</span> → <b style="color:${ct}">${esc(nm(c.tgtName))}</b> <span class="dim">(${esc(G.names[c.tgtOwner])})</span></div>
   <div class="mono">${c.dmg>0?`<b class="red">−${c.dmg} Force</b>`:'<span class="dim">aucun dégât</span>'}${c.killed?` <b class="red ib">${ic("status_destroyed",22)||"☠"} détruit</b>`:""}</div></div>
   <div class="mono dim" style="font-size:12px;margin:3px 0">Attaque ${c.atk} (${arme}) + Force ${c.force} − Défense adverse ${c.df} = <b>${c.dice} dés</b> · 1 chance sur 3 par dé · attendu ≈ ${(c.dice/3).toFixed(1)} · obtenu <b class="${c.dmg>=c.dice/3?"red":""}">${c.dmg}</b></div>
   <div>${diceHTML(c.dice, c.dmg)} <span class="mono dim" style="font-size:12px">Force de la cible : ${c.tf0} → ${c.tf1}</span></div></div>`;
}
const EV_IC = {kill:"icon_ev_kill", elim:"icon_ev_elim", bribe:"icon_ev_bribe", police:"icon_ev_raid", lost:"icon_ev_kill", crack:"icon_ev_crit"};
function evScene(r){
  if (typeof IMG === "undefined") return "";
  const T = r.evs.map(e => e.kind+" "+e.text).join("\n"), pick = [
    [/elim|Flatline.*identifi/i.test(T) && r.evs.some(e=>e.kind==="elim"), "ev_elim_overlord"],
    [/trahi|trahison/i.test(T), "ev_betrayal"], [/coalition/i.test(T), "ev_coalition"],
    [/Datajack|purge/i.test(T), "ev_datajack"], [/dossier.*(divulgu|fuit|leak)|divulgu/i.test(T), "ev_dossier_leak"],
    [/sabot/i.test(T), "ev_sabotage"], [/éliminé par un contrat|discret/i.test(T), "ev_flatline_hidden"], [/est identifié|repéré/i.test(T), "ev_flatline_seen"],
    [r.evs.some(e=>e.kind==="police"), "ev_raid"], [r.evs.some(e=>e.kind==="capture"), "ev_capture"],
    [/pacte|traité|paix signée|franchise/i.test(T), "ev_treaty"], [/taxe de protection|tribut/i.test(T), "ev_tribute"]].find(x => x[0]);
  const k = pick ? pick[1] : (r.combats.length ? "ev_combat" : ""); return k && IMG[k] ? `<img class="evscene" alt="" src="${IMG[k]}">` : "";
}
function reportBilan(r){
  const p = me(), E = r.evs, cap = E.filter(e => e.kind==="capture"), gain = cap.filter(e => e.players[0]===p).length, lost = cap.filter(e => e.players[1]===p).length + E.filter(e => e.kind==="lost").length;
  const dead = r.combats.filter(c => c.killed && c.tgtOwner===p), kills = r.combats.filter(c => c.killed && c.attOwner===p);
  const res = E.filter(e => e.kind==="research" && e.players.includes(p)).length, gal = E.filter(e => e.kind==="level" && /galon/.test(e.text)).length;
  const chip = (lab, v, cls, tip) => `<div class="bchip" ${tip?`title="${esc(tip)}"`:""}><span class="dim">${lab}</span><b class="${cls||""}">${v}</b></div>`;
  return `<div class="bilan">${chip("Cash", (r.cash>=0?"+":"")+fmt(r.cash), r.cash<0?"red":"amb")}${chip("Secteurs", `+${gain} / −${lost}`, lost?"red":"")}${chip("Pertes", dead.length, dead.length?"red":"", dead.map(c=>nm(c.tgtName)).join(", "))}${chip("Victimes", kills.length, "", kills.map(c=>nm(c.tgtName)).join(", "))}${chip("Recherches", res)}${chip("Galons", gal)}</div>
  <div class="dim" style="font-size:12px;margin:4px 0 8px">Ordre de résolution : attaques et ripostes → déplacements → contrôle des secteurs.</div>`;
}
function reportAdvice(){
  if (!UI.adv || !UI.adv.gangs) return "";
  const ids = Object.keys(UI.adv.gangs).filter(id => G.gangs[id]).slice(0,3); if (!ids.length) return "";
  return `<h3>Conseils pour ce tour</h3>${ids.map(id => { const g = G.gangs[id], o = UI.adv.gangs[id];
    return `<div class="ord" style="border-color:#35574f"><b style="color:#9fd0c4">💡</b> ${advName(g)} — ${esc(advLabel(o,id))} <button onclick="advApply(${id})" title="Prépare cet ordre pour le prochain tour">Préparer l'ordre</button><button onclick="reportGo(${g.loc})" title="Ferme le rapport et affiche ce secteur">Voir le secteur</button></div>`; }).join("")}
    <p><button onclick="UI.report=null;advise()" title="Liste complète des conseils">Tous les conseils</button></p>`;
}
function reportGo(loc){ UI.report = null; UI.sel = loc; UI.tab = "sector"; render(); }
function reportCombats(r){
  if (!r.combats.length) return "";
  const sk = r.combats.filter(c => c.reason).length, by = {};
  for (const c of r.combats) (by[c.loc] = by[c.loc] || []).push(c);
  const open = Object.keys(by).length <= 2;
  return `<h3>Combats · ${r.combats.length-sk} résolus${sk?` · ${sk} non résolus`:""}</h3>${Object.keys(by).map(l => { const cs = by[l], k = cs.filter(c => c.killed).length;
    return `<details ${open?"open":""}><summary>${sid(+l)} · ${cs.length} combat${cs.length>1?"s":""}${k?` · <b class="red">${k} détruit${k>1?"s":""}</b>`:""} <button class="ib" onclick="event.preventDefault();reportGo(${l})" title="Ferme le rapport et affiche ce secteur">Voir</button></summary>${cs.map(combatCard).join("")}</details>`; }).join("")}`;
}
function reportHTML(r){
  const cs = reportCombats(r);
  const lv = r.evs.filter(e => e.kind==="level");
  return `<div class="modal"><div><h2>Rapport — tour ${r.turn}</h2>${reportBilan(r)}${reportAdvice()}
  ${evScene(r)}<h3>Événements</h3>${r.evs.map(e=>`<div class="ev k-${e.kind}">${EV_IC[e.kind]?ic(EV_IC[e.kind],20)+" ":""}${esc(e.text)}</div>`).join("")||'<div class="dim">Calme plat.</div>'}${cs}
  <p><button class="hot" onclick="closeReport()">OK</button></p></div></div>`;
}
window.addEventListener("keydown", e => {
  if (e.key === "Enter" && UI.report){ closeReport(); }
  else if (e.key === "Escape"){ if (UI.svOpen){ svClose(); } else if (UI.arsOpen){ UI.arsOpen = false; render(); } else if (UI.ecoOpen){ UI.ecoOpen = false; render(); } else if (UI.sqOpen){ UI.sqOpen = false; render(); } else if (UI.vehOpen){ UI.vehOpen = false; render(); } else if (UI.treeOpen){ UI.treeOpen = false; render(); } else if (UI.advOpen){ UI.advOpen = false; render(); } else if (UI.helpOpen){ UI.helpOpen = false; render(); } else if (UI.move){ UI.move = false; UI.note = ""; render(); } else if (UI.gpop){ closeGang(); } else if (UI.report){ UI.report = null; render(); } }
});
render();

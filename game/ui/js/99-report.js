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
function reportHTML(r){
  const sk = r.combats.filter(c => c.reason).length;
  const cs = r.combats.length ? `<h3>Combats · ${r.combats.length-sk} résolus${sk?` · ${sk} non résolus`:""}</h3>${r.combats.map(combatCard).join("")}` : "";
  const lv = r.evs.filter(e => e.kind==="level");
  return `<div class="modal"><div><h2>Rapport — tour ${r.turn}</h2><div class="dim">Variation de cash : ${r.cash>=0?"+":""}${fmt(r.cash)}</div>
  ${evScene(r)}<h3>Événements</h3>${r.evs.map(e=>`<div class="ev k-${e.kind}">${EV_IC[e.kind]?ic(EV_IC[e.kind],20)+" ":""}${esc(e.text)}</div>`).join("")||'<div class="dim">Calme plat.</div>'}${cs}
  <p><button class="hot" onclick="closeReport()">OK</button></p></div></div>`;
}
window.addEventListener("keydown", e => {
  if (e.key === "Enter" && UI.report){ closeReport(); }
  else if (e.key === "Escape"){ if (UI.svOpen){ svClose(); } else if (UI.ecoOpen){ UI.ecoOpen = false; render(); } else if (UI.sqOpen){ UI.sqOpen = false; render(); } else if (UI.vehOpen){ UI.vehOpen = false; render(); } else if (UI.treeOpen){ UI.treeOpen = false; render(); } else if (UI.advOpen){ UI.advOpen = false; render(); } else if (UI.helpOpen){ UI.helpOpen = false; render(); } else if (UI.move){ UI.move = false; UI.note = ""; render(); } else if (UI.gpop){ closeGang(); } else if (UI.report){ UI.report = null; render(); } }
});
render();

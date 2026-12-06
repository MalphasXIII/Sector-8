function diceHTML(n, k){ n = Math.min(n, 40); const hit = ic("status_dice_hit",20)||"<span class=h>●</span>", miss = ic("status_dice_miss",20)||"<span class=m>○</span>"; return `<span class="dice ib" style="gap:2px;flex-wrap:wrap">${hit.repeat(Math.min(k,n))}${miss.repeat(Math.max(0,n-k))}</span>`; }
const fr1 = x => (+x).toFixed(1).replace(".", ",");
function diceStrip(n, k){
  n = Math.min(n, 60); k = Math.min(k, n);
  return `<span class="dstrip" role="img" aria-label="${k} touches sur ${n} dés">${'<i class="h"></i>'.repeat(k)}${'<i></i>'.repeat(Math.max(0, n-k))}</span>`;
}
function forceBar(t0, t1){
  const n = Math.max(1, Math.min(t0, 24)), keep = Math.max(0, Math.min(n, t1)), lose = n - keep;
  return `<span class="fbar" role="img" aria-label="Force ${t0} vers ${t1}">${'<i class="k"></i>'.repeat(keep)}${'<i class="l"></i>'.repeat(lose)}</span>`;
}
function luckOf(c){
  const ex = c.dice / 3; if (c.dice < 6) return null;
  const r = c.dmg / ex;
  return r >= 1.35 ? ["up", "coup de maître"] : r <= 0.65 ? ["down", "malchance"] : null;
}
function duelNarr(c){
  const A = esc(nm(c.attName)), T = esc(nm(c.tgtName)), arme = c.w ? esc(c.w) : null, h = (c.dice + c.dmg + c.loc) % 3;
  const how = arme ? `à coups de ${arme}` : "à mains nues";
  if (c.retal){
    if (c.dmg <= 0) return h === 0 ? `${A} riposte, sans effet.` : h === 1 ? `${A} répond au feu mais ne touche personne.` : `${A} se défend ; rien ne passe.`;
    return c.killed ? `${A} riposte et achève ${T}.` : `${A} riposte : ${T} perd ${c.dmg} Force.`;
  }
  if (c.dice <= 0) return h === 0 ? `${A} n'a aucune prise sur ${T}.` : h === 1 ? `${T} est hors de portée utile de ${A}.` : `${A} s'y casse les dents : la défense de ${T} est trop haute.`;
  if (c.killed) return c.dmg >= c.tf0 + 4 ? `${A} rase ${T} ${how}. Rien ne reste.` : h === 0 ? `${A} liquide ${T} ${how}.` : h === 1 ? `${T} ne se relèvera pas : ${A} frappe ${how}.` : `${A} balaye ${T}. Plus personne sur le terrain.`;
  if (c.dmg <= 0) return h === 0 ? `${A} tire dans le vide : ${T} encaisse tout.` : h === 1 ? `${T} tient bon, ${A} ne touche pas.` : `${A} attaque ${how}, sans résultat.`;
  const left = c.tf1 / Math.max(1, c.tf0);
  return left <= 0.35 ? `${T} est en lambeaux face à ${A} : il reste ${c.tf1} Force.` : left >= 0.75 ? `${A} égratigne ${T} ${how}.` : `${A} accroche ${T} ${how} : ${c.dmg} Force en moins.`;
}
function combatCard(c){
  const ca = OC[c.attOwner], ct = OC[c.tgtOwner], mineAtt = c.attOwner === me(), mineTgt = c.tgtOwner === me();
  if (c.reason){
    const why = {unavailable:"Cible indisponible", outOfSector:"La cible a quitté le secteur", hidden:"La cible s’est dissimulée"}[c.reason];
    return `<div class="duel skip"><div class="dmid"><b style="color:${ca}">${esc(nm(c.attName))}</b> · ${sid(c.loc)}${c.tgtName?` → <b style="color:${ct}">${esc(nm(c.tgtName))}</b>`:""}<div class="dim">Attaque non résolue · ${why}</div></div></div>`;
  }
  const arme = c.w ? esc(c.w) : "mains nues", lk = luckOf(c);
  const side = (kind, col, owner, dead) => `<div class="dside ${dead?"dead":""}">${face(kind, col, c.retal ? 36 : 56)}${dead ? '<b class="dx">✖</b>' : ""}<small style="color:${col}">${esc(G.names[owner]).split(" ").pop()}</small></div>`;
  const calc = `<details class="dcalc"><summary>Détail du calcul</summary><div class="mono dim">Attaque ${c.atk} (${arme}) + Force ${c.force} − Défense adverse ${c.df} = <b>${c.dice} dés</b> · 1 chance sur 3 par dé · attendu ≈ ${fr1(c.dice/3)} · obtenu <b>${c.dmg}</b></div></details>`;
  const tags = [c.second && "2e attaque", c.chain && "arc électrique", c.splash && "explosion", c.far && "tir aveugle"].filter(Boolean).map(t => `<span class="dtag">${t}</span>`).join("");
  if (c.retal) return `<div class="duel ret ${c.killed?"k":""}">
    <div class="dmid"><div class="dnar">${ic("status_retaliation",18)||"↩"} ${duelNarr(c)} ${tags}</div>
    <div class="dnum"><b class="${c.dmg>0?"red":"dim"}">${c.dmg>0?"−"+c.dmg+" Force":"aucun dégât"}</b><span class="dchip">${c.dice} dé${c.dice>1?"s":""}</span></div>${calc}</div></div>`;
  return `<div class="duel ${c.killed?"k":""} ${mineAtt?"mine":mineTgt?"hit":""}">
    ${side(c.attName, ca, c.attOwner, false)}
    <div class="dmid">
      <div class="dhead"><b style="color:${ca}">${esc(nm(c.attName))}</b> <span class="dim">N${c.lvA||1}</span> <span class="dim">→</span> <b style="color:${ct}">${esc(nm(c.tgtName))}</b> ${tags}</div>
      <div class="dnar">${duelNarr(c)}</div>
      <div class="dnum"><span class="dbig ${c.dmg>0?"red":"dim"}">${c.dmg>0?"−"+c.dmg:"0"}</span><span class="dlab">Force</span><span class="dchip">${c.dice} dés</span><span class="dchip" title="Dés ÷ 3">≈ ${fr1(c.dice/3)} attendus</span>${lk?`<span class="dluck ${lk[0]}">${lk[0]==="up"?"▲":"▼"} ${lk[1]}</span>`:""}</div>
      <div class="dviz">${diceStrip(c.dice, c.dmg)}<span class="dim dsmall">${c.dmg} touche${c.dmg>1?"s":""} sur ${Math.min(c.dice,60)}</span></div>
      <div class="dviz">${forceBar(c.tf0, c.tf1)}<span class="dim dsmall mono">Force ${c.tf0} → ${c.tf1}${c.killed?" · détruit":""}</span></div>
      ${calc}
    </div>
    ${side(c.tgtName, ct, c.tgtOwner, c.killed)}
  </div>`;
}
const EV_IC = {kill:"icon_ev_kill", elim:"icon_ev_elim", bribe:"icon_ev_bribe", police:"icon_ev_raid", lost:"icon_ev_kill", crack:"icon_ev_crit", hire:"log_hire", equip:"log_equip", research:"log_research", capture:"log_capture", level:"log_levelup", chaos:"log_income", broke:"log_upkeep", site:"log_buy"};
function evScene(r){
  if (typeof IMG === "undefined") return "";
  const T = r.evs.map(e => e.kind+" "+e.text).join("\n"), pick = [
    [/elim|Flatline.*identifi/i.test(T) && r.evs.some(e=>e.kind==="elim"), "ev_elim_overlord"],
    [/trahi|trahison/i.test(T), "ev_betrayal"], [/coalition/i.test(T), "ev_coalition"],
    [/Datajack|purge/i.test(T), "ev_datajack"], [/dossier.*(divulgu|fuit|leak)|divulgu/i.test(T), "ev_dossier_leak"],
    [/sabot/i.test(T), "ev_sabotage"], [/éliminé par un contrat|discret/i.test(T), "ev_flatline_hidden"], [/est identifié|repéré/i.test(T), "ev_flatline_seen"],
    [r.evs.some(e=>e.kind==="police"), "ev_raid"], [r.evs.some(e=>e.kind==="capture"), "ev_capture"],
    [/pacte|traité|paix signée|franchise/i.test(T), "ev_treaty"], [/taxe de protection|tribut/i.test(T), "ev_tribute"]].find(x => x[0]);
  const k = pick ? pick[1] : ""; return k && IMG[k] ? `<img class="evscene" alt="" src="${IMG[k]}">` : "";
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
function combatBilan(r){
  const p = me(), R = r.combats.filter(c => !c.reason), mine = R.filter(c => c.attOwner===p), taken = R.filter(c => c.tgtOwner===p);
  const dealt = mine.reduce((s,c) => s + Math.min(c.dmg, c.tf0), 0), recv = taken.reduce((s,c) => s + Math.min(c.dmg, c.tf0), 0);
  const kills = R.filter(c => c.killed && c.attOwner===p).length, lost = R.filter(c => c.killed && c.tgtOwner===p).length;
  const best = R.reduce((b,c) => (!b || c.dmg > b.dmg ? c : b), null);
  const hits = R.reduce((s,c) => s + c.dmg, 0), dice = R.reduce((s,c) => s + c.dice, 0);
  const chip = (lab, v, cls, tip) => `<div class="bchip" ${tip?`title="${esc(tip)}"`:""}><span class="dim">${lab}</span><b class="${cls||""}">${v}</b></div>`;
  return `<div class="bilan">${chip("Combats", R.length)}${chip("Dégâts infligés", dealt, dealt?"amb":"")}${chip("Dégâts subis", recv, recv?"red":"")}${chip("Détruits", kills, kills?"amb":"", "Squads adverses détruits par les vôtres")}${chip("Pertes", lost, lost?"red":"")}${best && best.dmg > 0 ? chip("Meilleur coup", `−${best.dmg}`, "", `${nm(best.attName)} → ${nm(best.tgtName)}`) : ""}${dice ? chip("Précision", Math.round(100*hits/dice)+" %", "", "Touches ÷ dés lancés (théorique : 33 %)") : ""}</div>`;
}
function sectorNarr(cs){
  const p = me(), R = cs.filter(c => !c.reason && !c.retal), k = R.filter(c => c.killed), kp = k.filter(c => c.attOwner===p).length, lp = k.filter(c => c.tgtOwner===p).length;
  if (!R.length) return "Les ordres d'attaque n'ont rien trouvé à frapper.";
  if (kp && !lp) return `Nuit à votre avantage : ${kp} squad${kp>1?"s":""} adverse${kp>1?"s":""} rayé${kp>1?"s":""} de la carte, aucune perte de votre côté.`;
  if (lp && !kp) return `Mauvaise nuit : ${lp} de vos squads ${lp>1?"sont tombés":"est tombé"} sans riposte victorieuse.`;
  if (kp && lp) return `Carnage des deux côtés : ${kp} victime${kp>1?"s":""} chez eux, ${lp} chez vous.`;
  const taken = R.some(c => c.tgtOwner===p), dealt = R.some(c => c.attOwner===p);
  return dealt && taken ? "Échange de coups sans mort : les lignes tiennent." : dealt ? "Vos squads ont tapé, personne n'est tombé." : taken ? "Vous encaissez des coups mais personne ne tombe." : "Des tirs entre rivaux, sans vous.";
}
function sectorBanner(cs, loc){
  const k = cs.some(c => c.far) ? "ev_ambush" : "ev_combat", img = typeof IMG !== "undefined" && IMG[k];
  return `<div class="sbanner" ${img ? `style="background-image:linear-gradient(90deg,rgba(9,14,17,.96) 0,rgba(9,14,17,.55) 55%,rgba(9,14,17,.15) 100%),url(${img})"` : ""}>`;
}
function reportCombats(r){
  if (!r.combats.length) return "";
  const sk = r.combats.filter(c => c.reason).length, by = {};
  for (const c of r.combats) (by[c.loc] = by[c.loc] || []).push(c);
  const open = Object.keys(by).length <= 2;
  return `<h3>Combats · ${r.combats.length-sk} résolus${sk?` · ${sk} non résolus`:""}</h3>${combatBilan(r)}${Object.keys(by).map(l => { const cs = by[l], k = cs.filter(c => c.killed).length;
    return `<details class="csec" ${open?"open":""}><summary>${sectorBanner(cs, +l)}<span class="stitle"><b>${sid(+l)}</b> · ${cs.length} combat${cs.length>1?"s":""}${k?` · <b class="red">${k} détruit${k>1?"s":""}</b>`:""}</span><span class="snar">${sectorNarr(cs)}</span><button class="ib" onclick="event.preventDefault();reportGo(${l})" title="Ferme le rapport et affiche ce secteur">Voir</button></div></summary>${cs.map(combatCard).join("")}</details>`; }).join("")}`;
}
function reportHTML(r){
  const cs = reportCombats(r);
  const lv = r.evs.filter(e => e.kind==="level");
  return withBanner(`<div class="modal"><div><h2>Rapport — tour ${r.turn}</h2>${reportBilan(r)}${reportAdvice()}
  ${evScene(r)}<h3>Événements</h3>${r.evs.map(e=>`<div class="ev k-${e.kind}">${EV_IC[e.kind]?ic(EV_IC[e.kind],20)+" ":""}${esc(e.text)}</div>`).join("")||'<div class="dim">Calme plat.</div>'}${cs}
  <p><button class="hot" onclick="closeReport()">OK</button></p></div></div>`, cs ? "banner_report_fight" : r.evs.some(e => /black op|sabot|datajack|flatline|coup de force/i.test(e.text)) ? "banner_report_op" : "banner_report_quiet");
}
window.addEventListener("keydown", e => {
  if (e.key === "Enter" && UI.report){ closeReport(); }
  else if (e.key === "Escape"){ if (UI.svOpen){ svClose(); } else if (UI.arsOpen){ UI.arsOpen = false; render(); } else if (UI.ecoOpen){ UI.ecoOpen = false; render(); } else if (UI.sqOpen){ UI.sqOpen = false; render(); } else if (UI.vehOpen){ UI.vehOpen = false; render(); } else if (UI.treeOpen){ UI.treeOpen = false; render(); } else if (UI.advOpen){ UI.advOpen = false; render(); } else if (UI.helpOpen){ UI.helpOpen = false; render(); } else if (UI.move){ UI.move = false; UI.note = ""; render(); } else if (UI.gpop){ closeGang(); } else if (UI.report){ UI.report = null; render(); } }
});
render();

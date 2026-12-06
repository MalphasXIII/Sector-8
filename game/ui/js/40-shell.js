// ---------- rendu ----------
function sideMode(){ try{ return localStorage.getItem("co_side") || "right"; }catch(e){ return "right"; } }
function setSide(m){ try{ localStorage.setItem("co_side", m); }catch(e){} render(); }
function sideToggle(){
  const m = sideMode();
  return m==="closed"
    ? `<button class="sidetab" title="Afficher le panneau" onclick="setSide('right')">${chevI(90)} Panneau</button>`
    : "";
}
function chevI(deg){ return `<svg class="cv" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(${deg}deg)"><path d="M4 6l4 4 4-4"/></svg>`; }
const SWAPI = `<svg class="cv" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 5.5h11M10.5 2.5l3 3-3 3M13.5 10.5h-11M5.5 7.5l-3 3 3 3"/></svg>`;
function sideCtl(){
  const m = sideMode();
  return `<div class="sidectl"><button title="Déplacer le panneau de l'autre côté" onclick="setSide('${m==="left"?"right":"left"}')">${SWAPI}</button><button class="chev" title="Replier le panneau" onclick="setSide('closed')">${chevI(m==="left"?90:-90)}</button></div>`;
}

function tipIdx(){ const n = GAME_TIPS.length; return ((Math.max(0,G.turn-1) + (UI.tipOff||0)) % n + n) % n; }
function tipHTML(){
  if (UI.tipHide) return `<div class="tipbox off"><button onclick="UI.tipHide=false;render()" title="Afficher les conseils de jeu">💡 Conseils</button></div>`;
  return `<div class="tipbox"><div class="tn"><b>Conseil ${tipIdx()+1}/${GAME_TIPS.length}</b><span><button onclick="UI.tipOff=(UI.tipOff||0)-1;render()" title="Conseil précédent">${chevI(90)}</button><button onclick="UI.tipOff=(UI.tipOff||0)+1;render()" title="Conseil suivant">${chevI(-90)}</button><button onclick="UI.tipHide=true;render()" title="Masquer cette fenêtre">${chevI(0)}</button></span></div><div class="tt">${esc(GAME_TIPS[tipIdx()])}</div></div>`;
}

const AUTOTIPS = [
 [/doStart/, "Lancer la partie avec ces réglages."],[/load\(\)/, "Recharger la partie sauvegardée dans ce navigateur."],[/helpOpen=true/, "Afficher les règles du jeu."],
 [/helpOpen=false/, "Fermer cette fenêtre."],[/treeOpen=true/, "Ouvrir l'arbre complet des recherches."],[/treeOpen=false/, "Fermer l'arbre de recherche."],
 [/nextGang\(-1\)/, "Gang précédent dans ce secteur."],[/nextGang\(1\)/, "Gang suivant dans ce secteur."],
 [/toggleBribe/, "Payer un pot-de-vin ce tour pour relever la tolérance de police du secteur. Le prix monte si vous répétez."],
 [/UI\.gfilter/, "Filtrer la liste des gangs."],[/UI\.gsort/, "Changer l'ordre de tri de la liste des gangs."],
 [/repeatOrders/, "Rejouer les ordres valides du tour précédent."],[/UI\.filter=/, "Filtrer la liste des objets."],
 [/dipNegotiate/, "Envoyer cette proposition à l'overlord choisi."],[/dipDo\('d'.*reveal/, "Rendre le dossier public : l'adversaire perd de la réputation."],
 [/ransom/, "Faire payer l'adversaire pour garder le dossier secret."],[/dipDo/, "Réaction diplomatique : accepter, refuser ou agir sur ce dossier."],
 [/toggleDeck/, "Replier ou déplier le panneau de recrutement."],[/nextIdle/, "Sélectionner le prochain gang sans ordre."],
 [/endTurn\(UI\.pre/, "Valider vos choix et résoudre le tour."],[/endTurn/, "Terminer le tour : les IA jouent, tout se résout."],
 [/UI\.pre\[\d+\]\.go=true/, "Poursuivre l'action malgré l'avertissement."],[/UI\.pre\[\d+\]\.go=false/, "Annuler cet ordre et le retirer."],
 [/preOpen=false/, "Revenir au plan sans finir le tour."],[/advApplyAll/, "Appliquer tous les conseils d'un coup."],[/advApply/, "Appliquer ce conseil à ce gang."],
 [/advOpen=false/, "Fermer les conseils."],[/advise\(\)/, "Afficher des suggestions d'ordres pour vos gangs."],
 [/keepPlaying/, "Poursuivre après la victoire, sans limite de tours."],[/UI\.report=null/, "Fermer le rapport et passer au tour suivant."],
 [/pickHire/, "Choisir ce candidat, puis cliquer un de vos secteurs pour l'y recruter."],[/rerollOne/, "Remplacer un candidat par un tirage au hasard."],
[/doTerm/, "Licencier ce gang, sans remboursement."],
 [/setOrder\(\d+,\s*null\)/, "Retirer l'ordre en cours de ce gang."],[/clickCell/, "Sélectionner ce secteur."],
 [/setSide\('closed'\)/, "Replier le panneau."],[/setSide/, "Déplacer ou ouvrir le panneau latéral."],[/toggleFS/, "Passer en plein écran."],[/exportSave/, "Télécharger la partie dans un fichier."],
 [/menuBtn/, "Revenir au menu principal (demande une confirmation)."],
];
const TEXTTIPS = [
 [/^Appliquer/i,"Appliquer ce conseil."],[/^Fermer|^OK$|^Retour/i,"Fermer cette fenêtre."],[/^Proposer/i,"Envoyer la proposition."],
 [/^Paix/i,"Proposer la paix."],[/^Pacte/i,"Proposer un pacte d'alliance."],[/Franchise/i,"Proposer ou imposer une franchise (taxe de protection)."],
 [/^Attaquer/i,"Attaquer ce gang adverse."],[/^Vendre/i,"Revendre l'objet pour moitié prix."],[/^Donner/i,"Donner l'objet à un autre gang du secteur."],
 [/^Équiper|^Acheter/i,"Acheter l'objet et l'équiper tout de suite."],[/^Leak/i,"Divulguer le dossier."],[/^Shakedown/i,"Extorquer l'adversaire avec le dossier."],
 [/^Contrôler/i,"Prendre le contrôle du secteur."],[/^Chaos/i,"Semer le chaos pour gagner du cash."],[/^Influence/i,"Influencer un site."],[/^Recherche|^Rechercher/i,"Rechercher l'objet choisi."],
];
function autoTips(root){
  for (const el of (root||document).querySelectorAll("button,select,summary")){
    if (el.getAttribute("title")) continue;
    const oc = el.getAttribute("onclick")||el.getAttribute("onchange")||"", tx = (el.textContent||"").trim();
    let t = null;
    for (const [re,s] of AUTOTIPS) if (re.test(oc)){ t = s; break; }
    if (!t) for (const [re,s] of TEXTTIPS) if (re.test(tx)){ t = s; break; }
    if (t) el.setAttribute("title", t);
  }
}
function render(){
  if (UI.setup){ consoleDiff(); renderSetup(); linksSoon(); return; }
  consoleDiff();
  $("app").className = "hud side-"+sideMode();
  $("app").innerHTML = sideToggle() + topHTML() + `<div id="map">${mapHTML()}</div><div id="side">${sideHTML()}</div><div id="bot">${botHTML()}</div>` + consoleHTML();
  renderModal();
  document.body.classList.toggle("cmove", !!(UI.move && G && !UI.setup));
  autoTips($("app")); autoTips($("modal"));
  // le bandeau Conseil reste au-dessus du panneau de recrutement, qu'il soit replié, ouvert ou déployé
  const rd = document.getElementById("recruitment-panel"), setH = () => $("app").style.setProperty("--deckh", (rd ? Math.ceil(rd.getBoundingClientRect().height) : 44) + "px");
  setH(); { const cd = document.querySelector("#bot .cdock"); $("app").style.setProperty("--cmdh", (cd ? Math.ceil(cd.getBoundingClientRect().height) : 44) + "px"); }
  linksSoon();
  if (rd && window.ResizeObserver){ (window._deckRO = window._deckRO || new ResizeObserver(() => { const r = document.getElementById("recruitment-panel"); if (r) $("app").style.setProperty("--deckh", Math.ceil(r.getBoundingClientRect().height) + "px"); })).disconnect(); window._deckRO.observe(rd); }
}
function cfgGrab(){
  if (!$("s_m")) return;
  const r = document.querySelector('input[name=overlord]:checked');
  UI.cfg = {faction: r ? +r.value : 0, name: $("s_name").value, n: $("s_n").value, d: $("s_d").value, m: $("s_m").value, map: $("s_map").value, t: $("s_t").value};
}
function cfgPut(){
  const c = UI.cfg; if (!c) return;
  const r = document.querySelector('input[name=overlord][value="'+c.faction+'"]'); if (r) r.checked = true;
  for (const [id,v] of [["s_name",c.name],["s_n",c.n],["s_d",c.d],["s_m",c.m],["s_map",c.map],["s_t",c.t]]){ const el = $(id); if (el && v != null) el.value = v; }
}
function cfgMode(){
  const k = $("s_m").value, m = MODES[k];
  $("s_mic").innerHTML = ic("mode_"+k, 36);
  $("s_trow").style.display = m.timed ? "" : "none";
  $("s_end").style.display = "none";
  $("s_mdesc").textContent = m.desc + (m.timed ? " Partie limitée en tours." : " Pas de limite de tours.");
}
function homeBio(){
  const r = document.querySelector('input[name=overlord]:checked'), f = OVERLORD_RULES[r ? +r.value : 0], el = $("ov_bio"); if (!el) return;
  el.style.setProperty("--identity", OC[r ? +r.value : 0]);
  const su = IMGu("setup_" + HUMOR_COL[r ? +r.value : 0]);
  el.style.backgroundImage = su ? `linear-gradient(90deg,rgba(8,13,16,.92) 35%,rgba(8,13,16,.35)),url(${su})` : "";
  el.innerHTML = `${ic("portrait_overlord_"+f.art,64)}<div><b style="color:var(--identity)">${f.name}</b> <span class="dim">${f.title}</span><div class="rule">${f.rule}</div><div class="dim">${f.story}</div></div>`;
}
function renderSetup(){
  cfgGrab();
  $("app").className = "";
  const bgImg = typeof IMG!=="undefined" && IMG.splash_setup_bg ? `<div class="home-bg" style="background-image:url(${IMG.splash_setup_bg})"></div>` : `<div class="home-bg"></div>`;
  let sv = null; try{ const r = JSON.parse(localStorage.getItem("co_save")); if (r && r.G) sv = `${r.G.names[r.G.human]} · tour ${r.G.turn}`; }catch(e){}
  $("app").innerHTML = `<div class="panel setup home">${bgImg}
  <header class="home-head"><div class="title flick">SECTOR 8</div>
    <div class="home-tag">La ville a éteint ses lumières, pas ses dettes.</div></header>
  <fieldset class="roster"><legend>Choisissez votre Overlord</legend>
    ${OVERLORD_RULES.map((f,i)=>`<label class="operative" style="--identity:${OC[i]}">
      <input type="radio" name="overlord" value="${i}" ${i===0?"checked":""} onchange="homeBio()">
      ${ic("portrait_overlord_"+f.art,112)}
      <span class="ovt"><b>${f.name}</b> <small>${f.title}</small><span class="rule">${f.rule}</span></span><i class="ovck" aria-hidden="true">✓</i>
    </label>`).join("")}</fieldset>
  <div class="home-bio" id="ov_bio"></div>
  <aside class="home-cfg"><h3>Votre partie</h3>
  <div class="row"><label for="s_name">Nom</label><input id="s_name" placeholder="Nom de l’Overlord" maxlength="20"></div>
  <div class="row"><label for="s_map">Carte</label><select id="s_map"><option value="cairo" selected>Pentagonale (Cairo, 5 voisins)</option><option value="square">Carrée classique (8 voisins)</option></select></div>
  <div class="row"><label for="s_m">Objectif</label><span id="s_mic" class="ib"></span><select id="s_m" onchange="cfgMode()">${Object.keys(MODES).map(k=>`<option value="${k}" ${k==="dom"?"selected":""}>${MODES[k].name}</option>`).join("")}</select></div>
  <div class="row cond" id="s_cond"><label>Victoire</label><span id="s_mdesc"></span></div>
  <div class="row" id="s_trow"><label for="s_t">Durée</label><select id="s_t"><option value="30">30 tours</option><option value="52" selected>52 tours</option><option value="80">80 tours</option><option value="120">120 tours</option></select></div>
  <div class="row"><label for="s_n">Adversaires</label><select id="s_n">${[1,2,3,4,5].map(i=>`<option value="${i+1}" ${i===5?"selected":""}>${i} IA</option>`).join("")}</select></div>
  <div class="row"><label for="s_d">Difficulté</label><select id="s_d"><option value="0">Voyou (IA hésitante)</option><option value="1">Criminel</option><option value="2" selected>Seigneur du crime</option><option value="3">Maniaque homicide (IA agressive)</option></select></div>
  <div class="row" id="s_end"></div>
  </aside>
  <footer class="home-foot"><div class="home-sub"><button onclick="UI.svOpen=true;render()" title="Charger un emplacement ou importer un fichier de sauvegarde">Sauvegardes…</button><button onclick="UI.helpOpen=true;render()">Règles</button></div>
    <div class="home-go">${sv?`<span class="home-resume dim">${esc(sv)}</span><button class="hot" onclick="load()">Reprendre la partie sauvegardée</button><button class="big" onclick="doStart()">Lancer la partie</button>`:`<button class="hot big" onclick="doStart()">Lancer la partie</button>`}</div></footer>
  </div>`;
  cfgPut(); cfgMode(); homeBio();
  renderModal();
  autoTips($("app")); autoTips($("modal"));
}
function doStart(){ startGame({name:$("s_name").value, faction:+document.querySelector('input[name=overlord]:checked').value, players:+$("s_n").value, diff:+$("s_d").value, mode:$("s_m").value, map:$("s_map").value, turns:+$("s_t").value}); }

const REL_TAG = {war:["Guerre","#d8604c"], peace:["Paix","#8fb58a"], ally:["Pacte","#6fb4d8"], vassal:["Vassal","#c79adb"]};
function powerEst(q){
  // confrontation directe : dégâts attendus (dés = atq + force − déf moyenne adverse, 1 chance sur 3 par dé), pondérés à moitié par la masse de force
  const mine = gl(G).filter(g => g.owner === me()), his = gl(G).filter(g => g.owner === q);
  if (!his.length) return ["Très faible",1];
  if (!mine.length) return ["Écrasant",5];
  const dEf = a => a.reduce((s,g) => s + stat(G,g,"def"), 0) / a.length;
  const off = (a, d) => a.reduce((s,g) => s + Math.max(0, atkInfo(G,g).val + g.force - d) / 3, 0);
  const hp = a => a.reduce((s,g) => s + g.force, 0);
  const r = (off(his, dEf(mine)) / Math.max(1, off(mine, dEf(his)))) * Math.sqrt(hp(his) / Math.max(1, hp(mine)));
  return r < 0.4 ? ["Très faible",1] : r < 0.75 ? ["Plus faible",2] : r < 1.35 ? ["Comparable",3] : r < 2.2 ? ["Plus fort",4] : ["Écrasant",5];
}
function chipStatus(p){
  if (p === me() || !G.dip || !G.alive[p]) return "";
  let st = relOf(G, me(), p); if (st === "vassal" && G.dip.master[p] !== me() && G.dip.master[me()] !== p) st = "peace";
  const t = REL_TAG[st] || REL_TAG.peace, [lab, n] = powerEst(p);
  const rid = {war:"icon_rel_war", peace:"icon_rel_peace", ally:"icon_rel_ally", vassal:"icon_rel_vassal"}[st] || "icon_rel_peace";
  const heg = G.dip && G.dip.dom === p ? ic("icon_rel_hegemon",20,"","Hégémon") : "";
  return `<span class="rel" style="color:${t[1]}">${ic(rid,20)}${t[0]}${heg}</span><span class="pw" title="Puissance militaire estimée par rapport à la vôtre : ${lab}">${"▮".repeat(n)}<i>${"▮".repeat(5-n)}</i> ${lab}</span>`;
}
function topHTML(){
  const sc = scores(G), dr = domRank(G);
  const chips = [...Array(G.n).keys()].map(p => `<div class="chip ${p===me()?"me":""} ${G.alive[p]?"":"dead"}" style="border-left-color:${OC[p]}">${ic("faction_"+(faction(G,p)?.art || OVERLORD_RULES[p].art),24)}<div><b style="color:${OC[p]}">${esc(G.names[p])}</b><span class="dim">${sc.sect[p]} sect.${p===me()?" · "+gangCount(G,p)+" gangs":""}</span>${chipStatus(p)}</div></div>`).join("");
  const f = cashForecast(); const net = f.inc - f.upk;
  const mode = MODES[G.mode];
  const left = G.free ? "partie libre" : mode.timed ? `${Math.max(0,G.P.turns-G.turn)} tours restants` : `limite ${G.P.cap||150}`;
  return `<div id="top"><div class="info"><span class="hb"><button onclick="toggleFS()" title="${esc(TIP.fs)}">${ic("icon_hud_fullscreen",20)||ic("action_fullscreen",14)||"⛶"}</button><button onclick="exportSave()" title="Exporter la partie en cours (fichier JSON)">${ic("icon_hud_export",20)||"⭳"}</button><button onclick="UI.svOpen=true;render()" title="Sauvegardes : emplacements nommés, chargement, import et export de fichiers">Sauvegardes</button>${UI.saveFail?'<button class="danger" onclick="exportSave()" title="Le navigateur refuse l\'écriture de la sauvegarde automatique : exporte la partie en fichier">Autosave impossible · Exporter la partie</button>':""}</span><span class="dim">${mode.name.toUpperCase()} · TOUR ${G.turn+1} · ${left}</span>
   <span class="hb"><button onclick="UI.ecoOpen=true;render()" title="Économie : toutes les sources de revenus et de dépenses, graphiques et camemberts">¤ Économie</button><button onclick="UI.arsOpen=true;render()" title="Arsenal : tous les équipements, leur coût, leurs effets et qui les porte">Arsenal</button><button onclick="UI.sqOpen=true;render()" title="Squads : tous les squads, leur matériel, leurs stats et le classement par létalité">Squads</button></span><span class="cashl"><big class="ib">${ic("res_cash",18)||"¤"} ${fmt(G.cash[me()])}</big> <span class="${net>=0?"ph":"red"}">${net>=0?"+":""}${fmt(net)}/t</span></span>
   <span class="dim">revenus ${fmt(f.inc)} − entretien ${fmt(f.upk)}${f.hire+f.eq+f.br?` · engagé −${f.hire+f.eq+f.br}`:""}</span>
   ${UI.note?`<span class="amb note">${esc(UI.note)}</span>`:""}</div>${leftColHTML(chips)}${tipHTML()}</div>`;
}

const LEG_TXT = "■ vos gangs · ▣ gangs rivaux repérés · ✖ police (tours) · ⌂ QG · carrés = sites (pleins : contrôlés) · molette : zoom · glisser : déplacer la carte";
function lblock(id, title, body){
  const open = !(UI.lhide && UI.lhide[id]);
  return `<div class="lb"><div class="lh" onclick="UI.lhide=UI.lhide||{};UI.lhide['${id}']=${open};render()" title="${open?"Replier":"Déplier"} : ${title}" role="button" aria-expanded="${open}"><span>${title}</span>${chevI(open?0:180)}</div>${open?body:""}</div>`;
}
function leftColHTML(chips){
  const legend = districtLegend() + `<div class="legend">${LEG_TXT}</div>`;
  return `<div class="lcol">${lblock("ovl","Overlords",`<div class="ovl">${chips}</div>`)}${lblock("leg","Légende",`<div class="lgb">${legend}</div>`)}${UI.setup||!G?"":lblock("cons","Cyberdeck",consBodyHTML())}</div>`;
}
function districtLegend(){
  return G.sec.some(district) ? `<div class="district-key">${DISTRICTS.map(d=>`<span style="color:${d.color}" title="${d.rule}">${ic("district_"+d.art,20)}${d.name}</span>`).join("")}</div>` : "";
}
function nextIdle(){
  const idle = myGangs().filter(g => !g.isNew && !UI.pend.gangs[g.id]);
  if (!idle.length) return;
  const g = idle[(idle.findIndex(g=>g.id===UI.gsel)+1)%idle.length];
  UI.tab = "sector"; openGang(g.id);
}

const TERR = ["up","um","mi","lm","lo"];
function terrainDefs(){
  if (!HAS_ART || typeof ATLAS === "undefined" || !ATLAS.terrain) return "";
  return TERR.map(c => { const s = SPR["terrain_"+c]; return s ? `<pattern id="tr_${c}" width="128" height="128" patternUnits="userSpaceOnUse"><image href="${ATLAS.terrain}" x="${-s[1]}" y="${-s[2]}" width="${ATLAS_SZ.terrain[0]}" height="${ATLAS_SZ.terrain[1]}" style="image-rendering:pixelated"/></pattern>` : ""; }).join("");
}
const FLAGC = ["gold","blue","red","green","violet","orange"];
function tokenOf(g){
  const d = GANGS[g.kind]; if (!d) return "melee";
  if (d.hir >= 12) return "leader";
  if (d.hel >= 5) return "medic";
  if (d.tec >= 7) return "tech";
  if (d.inf >= 5) return "psychic";
  if (d.cha >= 3) return "mob";
  if (d.ran >= 3) return "ranged";
  if (d.def >= 9) return "heavy";
  return "melee";
}

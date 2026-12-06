function arsenalHTML(){
  const p = me(), f = UI.filter || "all";
  const F = [["all","Tous"],["have","Acquis"],["todo","À rechercher"],["worn","Équipés"]];
  const by = {}; for (const g of myGangs()) for (const it of g.items) (by[it] = by[it] || []).push(g);
  const rows = Object.keys(ITEMS).filter(it => !ITEMS[it].gift).sort((a,b) => ITEMS[a].tec-ITEMS[b].tec || a.localeCompare(b)).filter(it => f==="all" || (f==="worn" ? !!by[it] : (f==="have")===G.researched[p].has(it)));
  const body = rows.map(it => {
    const d = ITEMS[it], eff = [];
    for (const st of Object.keys(STAT_LONG)) if (d[st]) eff.push(`${STAT_FR[st]} ${d[st]>0?"+":""}${d[st]}`);
    const have = G.researched[p].has(it), pr = G.rprog[p][it]||0, who = by[it] || [];
    return `<tr title="${esc(itemTip(it))}"><td class="${have?"ph":""}"><span class="ib">${itemIc(it,28)}<b>${esc(it)}</b></span>${d.desc?`<div class="dim" style="font-size:12px">${esc(itemNote(it))}</div>`:""}</td><td class="dim">${ITYPE[d.typ]}</td><td>${d.tec}</td><td>${have?"✔":`${pr}/${d.rc}`}</td><td>${d.cos}</td><td class="dim">${eff.join(" · ")}</td><td>${who.length ? who.map(g => `<a class="wlink" onclick="UI.arsOpen=false;UI.tab='sector';selGang(${g.id})"><span class="ib">${face(g.kind,OC[p],20)}${esc(nm(g.kind))}</span> <span class="dim">${sid(g.loc)}</span></a>`).join("<br>") : '<span class="dim">—</span>'}</td></tr>`;
  }).join("");
  return `<div class="modal" onclick="UI.arsOpen=false;render()"><div onclick="event.stopPropagation()" style="max-width:1280px;width:96vw"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Arsenal · ${G.researched[p].size}/${Object.keys(ITEMS).filter(i=>!ITEMS[i].gift).length} objets acquis</h2><button class="chev" onclick="UI.arsOpen=false;render()" title="Fermer">${chevI(0)}</button></div>
  <div class="row" style="gap:6px;margin:8px 0">${F.map(([k,l]) => `<button class="${f===k?"on":""}" onclick="UI.filter='${k}';render()">${l}</button>`).join("")}<span class="dim">${rows.length} objet${rows.length>1?"s":""}</span></div>
  <div class="scroll arsn" style="max-height:76vh"><table class="arst"><tr><th>Objet</th><th>Type</th><th>Tec</th><th>Rech.</th><th>Coût</th><th>Effets</th><th>Équipé par</th></tr>${body}</table></div></div></div>`;
}
function rankHTML(){
  const sc = scores(G), dr = domRank(G);
  let h = `<table><tr><th>Overlord</th><th>Secteurs</th><th>Gangs</th><th>Soutien</th><th>Cash</th><th>Rang dom.</th></tr>` + [...Array(G.n).keys()].map(p => `<tr style="${G.alive[p]?"":"opacity:.4"}"><td style="color:${OC[p]}"><span class="ib">${ic("faction_"+(faction(G,p)?.art || OVERLORD_RULES[p].art),26)}${esc(G.names[p])}${G.alive[p]?"":" ✝"}</span></td><td>${sc.sect[p]}</td><td>${p===me()?gangCount(G,p):"?"}</td><td>${p===me()?sc.sup[p]:"?"}</td><td>${p===me()?fmt(sc.cash[p]):"?"}</td><td>${dr[p]}</td></tr>`).join("") + `</table><div class="dim">Le cash et le soutien des rivaux restent secrets ; le rang de domination, lui, est public.</div>`;
  if (G.hist.length > 1){
    const W = 520, Hh = 120, mx = Math.max(8, ...G.hist.map(x => Math.max(...x.sec)));
    const lines = [...Array(G.n).keys()].map(p => `<polyline fill="none" stroke="${OC[p]}" stroke-width="${p===me()?2.5:1.3}" points="${G.hist.map((x,i)=>`${(i/(G.hist.length-1))*W},${Hh-(x.sec[p]/mx)*Hh}`).join(" ")}"/>`).join("");
    h += `<h3>Secteurs tenus</h3><svg viewBox="0 0 ${W} ${Hh}" width="100%" style="background:#0c0c0b;border:1px solid var(--line)">${lines}</svg>`;
  }
  if (G.mode==="elim") h += `<p class="amb">Cible : ${esc(G.names[G.target[me()]])}</p>`;
  return h;
}
function dipPending(){ try{ return G.dip ? G.dip.inbox.filter(o => o.to===me()).length : 0; }catch(e){ return 0; } }
const LVL_FR = ["fragment","corrélation","source vérifiée"];
function dipHTML(){
  if (!G.dip) return '<div class="dim">Diplomatie indisponible sur cette sauvegarde.</div>';
  const p = me(), d = G.dip, A = [...Array(G.n).keys()];
  let h = `<div class="scroll">`;
  h += `<div class="dgrid"><div class="h">Affinité</div>${A.map(q=>`<div class="h" style="color:${OC[q]}">${esc((G.names[q]||"").split(" ").pop().slice(0,6))}</div>`).join("")}`;
  for (const a of A){ h += `<div class="h" style="color:${OC[a]}">${esc((G.names[a]||"").split(" ").pop().slice(0,7))}</div>`;
    for (const b of A){ if (a===b || !G.alive[a] || !G.alive[b]){ h += `<div>·</div>`; continue; } const c = d.compat[a][b], r = d.rel[a][b];
      h += `<div title="${esc(G.names[a]+" → "+G.names[b]+" : "+REL_FR[r])}" class="${r==="war"?"dbad":r==="ally"?"dgood":""}" style="${r==="vassal"?"color:#b6a6d6":""}">${c>0?"+":""}${c.toFixed(0)}</div>`; } }
  h += `</div><div class="dim" style="font-size:11px">Ligne = ce que pense l'overlord de la colonne. Rouge guerre · vert pacte · violet franchise.${d.dom!=null?` Hégémon : <b style="color:${OC[d.dom]}">${esc(G.names[d.dom])}</b> (les moyens se liguent, les petits se soumettent).`:""}</div>`;
  const inbox = d.inbox.filter(o => o.to===p);
  if (inbox.length) h += `<h3>Propositions reçues</h3>` + inbox.map(o => `<div class="dpanel"><span style="color:${OC[o.from]}">${esc(offerText(G,o))}</span> <span class="dim">(expire T${o.until})</span><br><button class="hot" onclick="dipDo('reply',${o.id},true)">Accepter</button> <button onclick="dipDo('reply',${o.id},false)">Refuser</button></div>`).join("");
  if (!inbox.length) h += emptyArt("empty_offers","Aucune proposition en attente.");
  h += `<h3>Rivaux</h3>`;
  for (const q of A) if (q!==p){
    const r = d.rel[p][q], dead = !G.alive[q];
    h += `<div class="dpanel" style="${dead?"opacity:.4":""}"><div class="row" style="justify-content:space-between"><span>${(u => u ? `<img class="mood" alt="" src="${u}">` : "")(IMGu("overlord_"+HUMOR_COL[q]+"_"+(r==="war"?"hostile":(r==="ally"||d.compat[q][p]>0)?"pleased":"scheming")))}<b style="color:${OC[q]}">${esc(G.names[q])}</b> <span class="${r==="war"?"dbad":r==="ally"?"dgood":"dim"}">${dead?"éliminé":REL_FR[r]}</span>${d.master[q]===p?" · votre franchisé":d.master[p]===q?" · votre franchiseur":""}</span><span class="dim">${sectorCount(G,q)} sect. · ${ic(d.compat[q][p]>=0?"icon_compat_good":"icon_compat_bad",20,"","Affinité")}affinité ${d.compat[q][p].toFixed(1)} · ${ic("icon_street_cred",20)}street cred ${streetCred(G,q).toFixed(1)} · ${ic("icon_military_power",20)}puissance ${overlordPower(G,q)}${hasCbUI(p,q)?" · <span class='dgood'>grief</span>":""}</span></div>`;
    if (!dead) h += `<div class="order-actions" style="margin-top:3px">` + [["peace","Paix",r==="war"],["ally","Pacte",r==="peace"],["vassal","Passer sous franchise",r==="peace"||r==="war"],["demandvassal","Imposer une franchise",r!=="ally"&&r!=="vassal"],["war","Guerre",r!=="war"]].filter(x=>x[2]).map(x => `<button onclick="dipDo('${x[0]==="war"?"war":"p"}',${q},'${x[0]}')">${ic({peace:"icon_dip_treaty",ally:"icon_dip_joint",vassal:"icon_rel_vassal",demandvassal:"icon_dip_tribute",war:"icon_dip_casus_belli"}[x[0]],20)}${x[1]}</button>`).join("") + (d.master[q]===p?`<button onclick="dipDo('p',${q},'integrate')">Fusion-acquisition</button>`:"") + `</div>`;
    h += `</div>`;
  }
  h += `<h3>Négocier</h3><div class="dpanel"><div class="row">Avec <select id="dn_q">${A.filter(q=>q!==p&&G.alive[q]).map(q=>`<option value="${q}">${esc(G.names[q])}</option>`).join("")}</select>
    <select id="dn_k"><option value="tribute">Offrir un taxe de protection</option><option value="extort">Exiger un taxe de protection</option><option value="sell">Céder un secteur</option><option value="buy">Acheter un secteur</option><option value="joint">Contrat conjoint contre…</option></select></div>
    <div class="row" style="margin-top:3px">Montant <input id="dn_a" type="number" min="1" value="3"> ¤ · Durée <input id="dn_t" type="number" min="1" value="8"> tours<br>Secteur <input id="dn_l" placeholder="ex. D5" size="4"> · Cible <select id="dn_g">${A.filter(q=>q!==p).map(q=>`<option value="${q}">${esc(G.names[q])}</option>`).join("")}</select></div>
    <p><button class="hot" onclick="dipNegotiate()">${ic("icon_dip_offer_expiry",20)}Proposer</button> <span id="dn_msg" class="amb">${esc(UI.dmsg||"")}</span></p></div>`;
  h += contractHTML(p, A);
  const dos = d.dossiers[p];
  h += `<h3>Dossiers noirs (${dos.length})</h3>` + (dos.length ? dos.map(e => { const f = d.facts.find(x => x.id === e.fid); if (!f) return ""; const sus = suspects(G,p,e);
    return `<div class="dpanel"><b>${esc(OP_KINDS[f.kind].name)}</b> en ${sid(f.loc)} contre <span style="color:${OC[f.victim]}">${esc(G.names[f.victim])}</span> · T${f.t} · <span class="${e.level>=2?"dgood":"amb"}">${LVL_FR[e.level]}</span><br>Suspect(s) : ${sus.map(q=>`<span style="color:${OC[q]}">${esc(G.names[q])}</span>`).join(", ")}<br>
    <div class="order-actions" style="margin-top:3px"><button onclick="dipDo('d',${e.did},'reveal')">${ic("icon_dossier_leak",20)}Leak</button>${e.level>=1&&f.author!==p?`<button onclick="dipDo('d',${e.did},'ransom')">${ic("icon_dossier_shakedown",20)}Shakedown</button>`:""}<select id="ds_${e.did}">${A.filter(q=>q!==p&&G.alive[q]).map(q=>`<option value="${q}">${esc(G.names[q])}</option>`).join("")}</select><input id="dp_${e.did}" type="number" min="1" value="${Math.max(2,sevOf(f.kind)*(e.level+1)*2)}"><button onclick="dipDo('d',${e.did},'sell')">${ic("icon_dossier_resale",20)}Revendre</button><button onclick="dipDo('d',${e.did},'share')">${ic("icon_dossier_share",20)}Canal sûr (allié)</button><button onclick="dipDo('d',${e.did},'bury')">${ic("icon_dossier_purge",20)}Purge</button></div></div>`; }).join("") : '<div class="dim">Aucun dossier. Envoyez des unités traquer (ordre « Traque… »).</div>');
  return h + `</div>`;
}
function contractHTML(p, A){
  const d = G.dip, foes = A.filter(q => q!==p && G.alive[q]);
  const act = gl(G).filter(g => g.owner===p && g.contract);
  let h = `<h3>Contrats Flatline</h3>`;
  if (act.length) h += act.map(g => { const c = g.contract, t = G.gangs[c.tgt]; return `<div class="dpanel">${nm(g.kind)} → ${t?nm(t.kind):"cible perdue"} (<span style="color:${OC[c.victim]}">${esc(G.names[c.victim])}</span>) · échéance T${c.due} (${Math.max(0,c.due-G.turn)} tours) · ${Math.round(c.prob*100)} %</div>`; }).join("");
  const ags = gl(G).filter(g => g.owner===p && !g.isNew && !g.contract && !g.away && stat(G,g,"stl") >= G.P.op_min_stl);
  if (!foes.length || !ags.length) return h + `<div class="dim">${ags.length ? "Aucun overlord ciblable." : "Aucun agent disponible (furtivité ≥ "+G.P.op_min_stl+")."}</div>`;
  if (!foes.includes(UI.ctV)) UI.ctV = foes[0];
  if (!ags.some(g => g.id===UI.ctA)) UI.ctA = ags[0].id;
  const L = contractList(G, UI.ctV); if (!L.some(x => x.gid===UI.ctT)) UI.ctT = L.length ? L[Math.min(2,L.length-1)].gid : null;
  UI.ctP = Math.min(15, Math.max(2, UI.ctP||6));
  const ag = G.gangs[UI.ctA], q = UI.ctT ? contractQuote(G, ag, UI.ctT, UI.ctP) : null;
  h += `<div class="dpanel"><div class="row">Cible <select onchange="UI.ctV=+this.value;UI.ctT=null;render()">${foes.map(x=>`<option value="${x}" ${x===UI.ctV?"selected":""}>${esc(G.names[x])}</option>`).join("")}</select> · Agent <select onchange="UI.ctA=+this.value;render()">${ags.map(g=>`<option value="${g.id}" ${g.id===UI.ctA?"selected":""}>${nm(g.kind)} (${sid(g.loc)}, fur. ${stat(G,g,"stl")})</option>`).join("")}</select></div>
  <div class="dim" style="margin-top:3px">Ses 5 meilleurs lieutenants</div>${L.map(x=>`<label style="display:block"><input type="radio" name="ctt" ${x.gid===UI.ctT?"checked":""} onchange="UI.ctT=${x.gid};render()"> ${nm(x.kind)} · niv. ${x.lvl} · Force ${x.force} · puissance ${x.power}</label>`).join("")}
  <div class="row" style="margin-top:3px">Préparation <input type="range" min="2" max="15" value="${UI.ctP}" oninput="UI.ctP=+this.value;render()"> <b>${UI.ctP}</b> tours</div>
  ${q?`<div>Réussite <b class="${q.prob>=.5?"dgood":"amb"}">${Math.round(q.prob*100)} %</b> <span class="dim">(plafond ${Math.round(G.P.contract_cap*100)} %)</span> · Coût <b>¤${q.cost}</b> · Retour de l'agent au QG à l'échéance.</div><p><button class="hot" ${G.cash[p]<q.cost?"disabled":""} onclick="contractDo()">Signer le contrat</button> <span class="amb">${esc(UI.dmsg||"")}</span></p>`:""}</div>`;
  return h;
}
function contractDo(){ const r = contractSign(G, me(), UI.ctA, UI.ctT, UI.ctP); UI.dmsg = r.msg; UI.ctT = null; save(); render(); }
function hasCbUI(p,q){ return G.dip && G.dip.cb[p][q] >= G.turn; }
function dipDo(t, a, b){
  const p = me(); let r = null;
  if (t === "reply"){ r = {ok:dipReply(G,p,a,b), msg:b?"Accord conclu.":"Refusé."}; }
  else if (t === "war"){ declareWar(G,p,a,""); r = {ok:true, msg:"Guerre déclarée."}; }
  else if (t === "p"){ const spec = {kind:b}; r = dipPropose(G,p,a,spec); }
  else if (t === "d"){
    const to = +(document.getElementById("ds_"+a)||{}).value, price = +(document.getElementById("dp_"+a)||{}).value;
    r = dossierAct(G,p,a,b,to,price);
  }
  UI.dmsg = r ? r.msg : ""; const cx = purgePeaceOrders(); if (cx.length) UI.dmsg += " " + cx.join(" "); save(); render();
}
function dipNegotiate(){
  const g = id => document.getElementById(id), q = +g("dn_q").value, k = g("dn_k").value, amt = Math.max(1,+g("dn_a").value|0), turns = Math.max(1,+g("dn_t").value|0);
  let spec = {kind:k};
  if (k === "tribute" || k === "extort"){ spec.amt = amt; spec.turns = turns; }
  else if (k === "sell" || k === "buy"){
    const lab = (g("dn_l").value||"").trim().toUpperCase(), loc = TOPO.labels.findIndex(x => x.toUpperCase() === lab);
    if (loc < 0){ UI.dmsg = "Secteur inconnu."; render(); return; } spec.loc = loc; spec.price = amt;
  } else if (k === "joint"){ spec.tgt = +g("dn_g").value; if (spec.tgt === q || spec.tgt === me()){ UI.dmsg = "Cible invalide."; render(); return; } }
  const r = dipPropose(G,me(),q,spec); UI.dmsg = r.msg; const cx = purgePeaceOrders(); if (cx.length) UI.dmsg += " " + cx.join(" "); save(); render();
}
function logHTML(){
  const me_ = me(); const evs = G.evHist.filter(e => e.players.includes(me_) || ["crack","elim","lost"].includes(e.kind) || (e.kind==="capture")).slice(-120).reverse();
  return `<div class="scroll">` + (evs.map(e => `<div class="ev k-${e.kind}"><span class="dim">T${e.turn}</span> ${esc(e.text)}</div>`).join("") || emptyArt("empty_log","Rien à signaler.")) + `</div>`;
}
function rulesStrip(){
  const L = [["turn","Le tour"],["combat","Combat"],["territory","Territoire"],["economy","Économie"],["diplomacy","Diplomatie"],["blackops","Black ops"]].filter(([k]) => IMGu("rules_"+k));
  return L.length ? `<div class="rstrip">${L.map(([k,l]) => `<figure><img alt="" src="${IMGu("rules_"+k)}"><figcaption>${l}</figcaption></figure>`).join("")}</div>` : "";
}
function helpHTML(){
  return `<div class="help scroll">${rulesStrip()}<p><b class="ph">Boucle d'un tour.</b> Vous donnez des ordres à vos gangs, recrutez un des 3 gangs proposés, puis FIN DE TOUR : les IA jouent, tout se résout, vous lisez le rapport.</p>
  <p><b class="ph">Ordre de résolution :</b> recrutement → entretien → pots-de-vin → équipement/cachettes → attaques et ripostes → déplacements → contrôle → influence → recherche → soin → chaos/descentes → police → revenus → faillite → victoire. Un gang recruté ce tour n'agit pas.</p>
  <p><b class="ph">Diplomatie.</b> Attaquer une unité ou prendre un secteur d'un overlord en paix déclenche la guerre et lui donne un grief légitime ; en revanche, repousser sur votre propre territoire une unité d'un overlord en paix (ni guerre, ni pacte) est de la légitime défense : ni guerre, ni perte de réputation, ni grief pour lui ; s'il vous attaque chez vous, c'est lui l'agresseur ; trahir un allié ou reprendre un secteur qu'on vient de vendre coûte réputation et compatibilité. On peut proposer paix, pacte, franchise (taxe de protection automatique de 20 % des revenus, intégration possible), taxe de protection, vente et achat de secteurs, contrat conjoint. Le hégémon attire la méfiance des moyens (qui se liguent) et l'allégeance des petits.</p>
  <p><b class="ph">Black ops.</b> Un gang assez furtif peut saboter (revenus et recherche −50 % 5 tours), lancer un coup de force (le secteur redevient neutre), voler une technologie ou flatliner via contrat (onglet Back-channels : choisissez l'overlord puis l'un de ses 5 meilleurs lieutenants, 2 à 15 tours de préparation, réussite plafonnée à 75 %, l'agent revient au QG ; faire sauter un gros calibre coûte de la street cred à son propriétaire, et la street cred intègre aussi la puissance militaire). Résultat : réussite discrète, réussite repérée (auteur identifié, grief), échec (agent récupéré ou capturé) ou échec critique (agent détruit, preuves). Un avertissement vous prévient si l'agent se croit repéré. « Traque » retire l'unité de la carte et remonte les faits récents en dossier (indices, faisceau, preuve) : à révéler, monnayer, vendre, partager ou enterrer. « ICE » révèle les furtifs adverses sur votre territoire.</p>
  <p><b class="ph">Dés.</b> Chaque dé réussit 1 fois sur 3. Combat : (Combat + arme + Force du gang − Défense adverse) dés, chaque succès retire 1 point de Force. Un gang attaqué qui n'attaquait pas riposte une fois.</p>
  <ul><li><b>Cartes</b> : pentagonale (pavage de Cairo, 5 voisins) ou carrée (8 voisins). Un déplacement = un secteur voisin.</li>
  <li><b>Contrôler</b> : prend un secteur neutre ou rival (attaque A² contre défense : 8 neutre / 6 tenu + 1,5× gangs présents + 2× soutien).</li>
  <li><b>Chaos</b> : extorsion. Dés = Force + 3 + 2×Chaos, cash = succès × multiplicateur de classe. Si le total (tous overlords) dépasse la tolérance du secteur : descente de police (Force perdue). 3 descentes en 5 tours = secteur perdu + police 3 à 5 tours.</li>
  <li><b>Influence</b> : accumule des points (Force + 2×Infl dés) jusqu'à la résistance du site ; il donne alors ses bonus (cash, soutien, tolérance, stats…).</li>
  <li><b>Recherche</b> : Rech dés par tour ; objets tech ≥6 demandent un site de labo contrôlé de niveau suffisant. Le gang doit avoir le niveau tech requis.</li>
  <li><b>Équiper</b> : instantané (cash dépensé tout de suite). 4 emplacements (corps à corps, distance, armure, amplification), un objet par emplacement, max 4. Le squad utilise la meilleure de ses deux armes. Coût réduit dans une usine contrôlée.</li>
  <li><b>Se cacher</b> : on ne peut pas vous attaquer si l'adversaire ne vous détecte pas (Détection du rival vs Furtivité).</li>
  <li><b>Dénoncer</b> : −3 tolérance dans le secteur pour ce tour (sabote le chaos adverse, ou provoque une descente).</li>
  <li><b>Pot-de-vin</b> : ¤3 → +3 tolérance, −1 par tour.</li>
  <li><b>Soin</b> : Soin + 1 Force récupérée (max 10).</li>
  <li><b>Don / Vente / Licenciement</b> : immédiats, dans le panneau d'ordres.</li>
  <li><b>Entretien</b> : payé chaque tour (×0,6). Cash négatif : un gang déserte. Plus aucun gang : éliminé.</li></ul>
  <p>Le terrain : ${CLASS_NAMES.map((c,i)=>`${c} (tolérance ${P0.class_tol[i]}, cash ×${P0.class_mult[i]})`).join(" ; ")}.</p>
  <p class="dim">Les gangs à entretien nul (Signal Disciples, Dead Sun Cult, Unpaid Volunteers, Condemned Squad) sont de bonnes bêtes à chaos.</p></div>`;
}
function renderHelpModal(){ $("modal").innerHTML = withBanner(`<div class="modal" onclick="UI.helpOpen=false;render()"><div onclick="event.stopPropagation()"><h2>Règles</h2><div class="amb" style="margin:0 0 8px"><b>L'essentiel.</b> Tout le monde joue en même temps : vous donnez vos ordres, la ville aussi, et tout se résout d'un coup. Pas de blessés héroïques : un squad qui encaisse plus de la moitié de sa Force en un coup meurt sur place. Les IA jouent sale : elles vendent des secteurs, forment des coalitions et trahissent.</div>${helpHTML()}<p><button onclick="UI.helpOpen=false;render()">Fermer</button></p></div></div>`, "banner_rules"); }


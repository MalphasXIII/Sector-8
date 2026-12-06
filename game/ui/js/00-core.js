// ===================== INTERFACE =====================
const OC = ["#e3b04b","#78a6c9","#c9606b","#93b886","#a58fc8","#d28d5a"];
const STAT_FR = {com:"Cbt",def:"Déf",stl:"Fur",det:"Dét",cha:"Chaos",ctr:"Ctrl",hel:"Soin",inf:"Infl",res:"Rech",str:"For",bla:"Lame",ran:"Tir",fig:"Bag",mar:"Arts M."};
const STAT_LONG = {com:"Combat",def:"Défense",stl:"Furtivité",det:"Détection",cha:"Chaos",ctr:"Contrôle",hel:"Soin",inf:"Influence",res:"Recherche",str:"Force",bla:"Lame",ran:"Tir",fig:"Bagarre",mar:"Arts martiaux"};
const ITYPE = ["Arme contondante","Arme blanche","Arme à distance","Armure","Accessoire","Plan de machine"];
const SITE_FR = {};
let G = null, UI = {autonext:true, gpop:null, tab:"sector", sel:null, gsel:null, move:false, hq:null, pend:null, setup:true, report:null, filter:"all", note:""};
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const H = G_ => G.human;
const nm = k => k.replace(/\//g," / ");
const slug = s => String(s).toLowerCase().replace(/'/g,"").replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"");
const HAS_ART = typeof SPR !== "undefined" && typeof ATLAS !== "undefined";
if (HAS_ART){
  document.head.insertAdjacentHTML("beforeend","<style>"+Object.keys(ATLAS).map(n=>`.a-${n}{background-image:url(${ATLAS[n]})}`).join("")+"</style>");
  if (typeof IMG !== "undefined"){ let c = ""; if (IMG.skyline) c += `body{background:linear-gradient(rgba(10,10,10,.86),rgba(10,10,10,.93)),url(${IMG.skyline}) center bottom/cover no-repeat #0b0b0c;image-rendering:auto}`;
    if (IMG.btnp) c += `button.hot{border:3px solid transparent;border-image:url(${IMG.btnp}) 8 fill/3px stretch;background:none;image-rendering:pixelated;color:#f3dfae}button.hot:hover:not(:disabled){background:none;color:#fff0c8}`;
    if (IMG.cursor_default) c += `body{cursor:url(${IMG.cursor_default}) 2 2,auto}button,select,summary,label,.t,.cell,.chev,.tab{cursor:url(${IMG.cursor_select||IMG.cursor_default}) 9 2,pointer}body.cmove,body.cmove .t,body.cmove .cell{cursor:url(${IMG.cursor_move||IMG.cursor_default}) 16 16,crosshair}body.catk,body.catk .t,body.catk .cell{cursor:url(${IMG.cursor_attack||IMG.cursor_default}) 16 16,crosshair}input,textarea{cursor:text}`;
    if (IMG.favicon) document.head.insertAdjacentHTML("beforeend",`<link rel="icon" type="image/png" href="${IMG.favicon}">`);
    if (c) document.head.appendChild(Object.assign(document.createElement("style"),{textContent:c})); }
  document.body.insertAdjacentHTML("beforeend",`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.keys(ATLAS).map(n=>`<image id="atl-${n}" href="${ATLAS[n]}" width="${ATLAS_SZ[n][0]}" height="${ATLAS_SZ[n][1]}" style="image-rendering:pixelated"/>`).join("")}</defs></svg>`);
}
// sprite HTML (vide si l'image n'existe pas : l'appelant garde son visuel d'origine)
function ic(id, sz, cls, title){
  const s = HAS_ART && SPR[id]; if (!s || sz < 20) return ""; // en dessous de 20 px les icônes deviennent illisibles : on garde le texte
  const k = sz/s[3], z = ATLAS_SZ[s[0]];
  return `<i class="sp a-${s[0]} ${k>=1?"px":""} ${cls||""}" ${title?`title="${esc(title)}"`:""} style="width:${sz}px;height:${sz}px;background-size:${+(z[0]*k).toFixed(2)}px ${+(z[1]*k).toFixed(2)}px;background-position:${+(-s[1]*k).toFixed(2)}px ${+(-s[2]*k).toFixed(2)}px"></i>`;
}
// sprite SVG (carte, arbre) : x,y,taille en unités du viewBox
function svgIc(id, x, y, sz, op, extra){
  const s = HAS_ART && SPR[id]; if (!s) return "";
  return `<svg x="${x}" y="${y}" width="${sz}" height="${sz}" viewBox="${s[1]} ${s[2]} ${s[3]} ${s[3]}" opacity="${op==null?1:op}" ${extra||""} pointer-events="none"><use href="#atl-${s[0]}"/></svg>`;
}
// art v3 : bandeaux, fonds, états vides (chaque helper rend "" si l'image n'existe pas)
const IMGu = k => (typeof IMG !== "undefined" && IMG[k]) || "";
function bnr(k, cls){ const u = IMGu(k); return u ? `<div class="bnr ${cls||""}" style="background-image:url(${u})"></div>` : ""; }
function withBanner(html, k){ const b = bnr(k); if (!b) return html; const m = html.match(/<div class="modal"[^>]*><div[^>]*>/); return m ? html.replace(m[0], m[0]+b) : html; }
function emptyArt(k, text){ const u = IMGu(k); return `<div class="emptyst">${u?`<img alt="" src="${u}">`:""}<div class="dim">${text}</div></div>`; }
const HUMOR_COL = ["gold","blue","red","green","violet","orange"];
// description d'un objet : texte + effets spéciaux calculés depuis les données
function itemNote(it){
  const d = ITEMS[it]; if (!d) return "";
  const x = [];
  if (d.pen) x.push(`Divise la Défense de la cible par ${+(1/d.pen).toFixed(1)}`);
  if (d.arm) x.push(`Dégâts ×${d.arm} sur un porteur d'armure, ×${d.bare} sans armure`);
  if (d.dbl) x.push("Double attaque (une seule riposte)");
  if (d.rip) x.push("Riposte à chaque agression");
  if (d.chain) x.push(`Arc : 2e cible combat +${d.chain[0]}, 3e cible combat +${d.chain[1]}`);
  if (d.splash) x.push(`Explosion : ${d.splash} points de dégâts à tous les gangs du secteur visé, tireur compris`);
  if (d.regen) x.push(`+${d.regen} Force par tour`);
  return [d.desc, x.join(" · ")].filter(Boolean).join(" — ");
}
const itemTip = it => it + (itemNote(it) ? " — " + itemNote(it) : "");
const itemIc = (it, sz, t) => ic("item_"+slug(it), sz, "", t);
const SITE_ID = n => "building_"+slug(n);
const DIST = ["up","um","mi","lm","lo"];
const SLOT_IC = {m:"slot_melee", r:"slot_ranged", a:"slot_armor", x:"slot_amplifier"};
function face(kind, col, sz){
  const b = typeof GANG_BIO !== "undefined" && GANG_BIO[nm(kind)], d = b ? ` data-bn="${esc(nm(kind))}" data-bio="${esc(b)}"` : "";
  const p = ic("portrait_gang_"+slug(kind), sz); if (!p) return `<span class="fw"${d} style="display:inline-block;line-height:0">${sigil(kind, col, sz)}</span>`;
  return `<span class="fw"${d} style="border-color:${col}">${p}</span>`;
}
(function(){
  let tip; const T = () => tip || (tip = Object.assign(document.body.appendChild(document.createElement("div")), {className:"biotip"}));
  const place = (t, f) => { const r = f.getBoundingClientRect(), w = t.offsetWidth, h = t.offsetHeight;
    let x = Math.min(innerWidth - w - 8, Math.max(8, r.left + r.width/2 - w/2)), y = r.top - h - 8; if (y < 8) y = r.bottom + 8;
    t.style.left = x+"px"; t.style.top = y+"px"; };
  document.addEventListener("mouseover", e => {
    if (!e.target.closest) return;
    const f = e.target.closest("[data-bio],[title],[data-tt]"); if (!f){ if (tip) tip.style.display = "none"; return; }
    const t = T();
    if (f.dataset.bio) t.innerHTML = `<b>${f.dataset.bn}</b>${f.dataset.bio}`;
    else { if (f.hasAttribute("title")){ f.dataset.tt = f.getAttribute("title"); f.removeAttribute("title"); } if (!f.dataset.tt){ t.style.display = "none"; return; } t.textContent = f.dataset.tt; }
    t.style.display = "block"; place(t, f); });
  document.addEventListener("mouseout", e => { const f = e.target.closest && e.target.closest("[data-bio],[data-tt]"); if (f && tip && !f.contains(e.relatedTarget)) tip.style.display = "none"; });
  document.addEventListener("mousedown", () => { if (tip) tip.style.display = "none"; });
})();
const fmt = v => (Math.round(v*100)/100).toString().replace(".",",");

function sigil(name, color, sz){
  let h = 2166136261; for (const ch of name){ h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  let r = ""; const c = 5;
  for (let y=0;y<c;y++) for (let x=0;x<3;x++){ h = Math.imul(h ^ (h>>>13), 1274126177); if ((h>>>7)&1){ r += `<rect x="${x}" y="${y}" width="1" height="1"/>`; if (x<2) r += `<rect x="${4-x}" y="${y}" width="1" height="1"/>`; } }
  return `<svg width="${sz||40}" height="${sz||40}" viewBox="0 0 5 5" fill="${color}" style="background:#0c0c0b;border:1px solid #2c2a26;shape-rendering:crispEdges">${r}</svg>`;
}

const TIP = {
  move:"Déplacer le squad vers un secteur voisin. Résolu en début de tour, avant les combats.",
  control:"Prendre le contrôle du secteur : (Force + 2×Contrôle) de vos squads contre la défense du secteur (base, soutien, ancrage, adversaires présents). Plus le secteur est tenu depuis longtemps et influencé, plus c'est dur.",
  chaos:"Semer le chaos : rapporte du cash selon la classe du quartier. Si le total de succès dépasse la tolérance de police, descente : le secteur est bouclé.",
  heal:"Se soigner : regagne (Soin + 1) points de Force, max 10.",
  hide:"Se cacher : invisible pour les adversaires dont la Détection est trop faible. Ne peut pas riposter ni semer le chaos.",
  snitch:"Dénoncer : baisse de 3 la tolérance de police du secteur ce tour, pour provoquer une descente chez l'adversaire.",
  cancel:"Retirer l'ordre persistant de ce squad.",
  influence:"Influencer un site : progression = succès sur (Force + 2×Influence) dés. Le site s'active quand la résistance est atteinte.",
  research:"Rechercher un objet : succès sur (Recherche) dés, cumulés. Objets tech ≥6 : il faut un site de labo contrôlé.",
  equip:"Acheter et équiper : immédiat. Remplace l'objet du même emplacement (corps à corps, distance, armure, amplification).",
  sell:"Revendre l'objet choisi pour 50% de son prix.",
  give:"Donner l'objet à un autre squad présent dans le même secteur.",
  term:"Licencier ce squad, immédiatement et sans remboursement.",
  attack:"Attaquer ce squad : (Atq + Force − Défense adverse) dés, chaque succès (1 chance sur 3) retire 1 Force. S'il n'attaque pas, l'adversaire riposte une fois (à chaque agresseur s'il porte une armure à riposte).",
  reroll:"Remplace un gang de la file de recrutement par un tirage aléatoire (au lieu de recruter ce tour).",
  repeat:"Réappliquer les ordres du tour précédent aux squads qui peuvent encore les exécuter.",
  end:"Terminer le tour : tous les ordres sont résolus simultanément (IA comprise).",
  menu:"Retour au menu : abandonne la partie en cours (confirmation par second clic).",
  advice:"Conseils : propose des ordres pour vos squads inactifs, calculés comme le ferait l'IA. Vous validez ou non.",
  fs:"Plein écran",
};
const STAT_TIP = {com:"Combat : bonus ajouté à l'attaque, notamment via l'arme.",def:"Défense : retranchée à l'attaque adverse (moins de dés pour l'agresseur).",stl:"Furtivité : le squad n'est visible que si la Détection adverse la dépasse (−1 par squad allié sur la case).",det:"Détection : repère les squads adverses de furtivité inférieure ou égale.",tec:"Niveau technologique : objets utilisables et recherches possibles.",cha:"Chaos : dés de chaos supplémentaires (rapporte du cash).",ctr:"Contrôle : renforce la prise de contrôle (×2).",hel:"Soin : Force regagnée en se soignant.",inf:"Influence : dés d'influence sur les sites (×2).",res:"Recherche : dés de recherche par tour.",str:"Force : base des attaques de mêlée.",fig:"Bagarre : s'ajoute à la Force à mains nues.",mar:"Arts martiaux : alternative à Force + Bagarre à mains nues.",bla:"Lame : s'ajoute à la Force avec une arme blanche.",ran:"Tir : base de l'attaque avec une arme à distance."};
function powTag(kind){ const p = GANGS[kind].pow; return p ? `<span class="tag pw" title="${esc(POWERS[p].nom+" — "+POWERS[p].txt)}">${ic("power_"+p,14)||"★"} ${POWERS[p].nom}</span>` : ""; }
function bioLine(kind){ const t = typeof GANG_BIO !== "undefined" && GANG_BIO[nm(kind)]; return t ? `<p class="bio">${esc(t)}</p>` : ""; }
function powLine(kind){ const p = GANGS[kind].pow; return p ? `<div class="mono ib" style="font-size:11px;margin:3px 0;color:#9fd0c4">${ic("power_"+p,22)||"★"} <span>${POWERS[p].nom} : ${esc(POWERS[p].txt)}</span></div>` : ""; }
function lvlHTML(g){
  const L = g.lvl||1, xp = g.xp||0, path = lvlPath(g.kind);
  const nx = L<5 ? XPT[L] : null, pct = nx ? Math.round(100*(xp-XPT[L-1])/(nx-XPT[L-1])) : 100;
  const boxes = [1,2,3,4,5].map(n => { const gain = n===1 ? "base" : (path[n-2] ? "+1 "+(STAT_FR[path[n-2]]||path[n-2]) : "soin"); return `<div class="${n<=L?"ok":""}"><small>NIV ${n}</small>${gain}</div>`; }).join("");
  return `<div title="Les squads gagnent de l'XP en réussissant des actions (dégâts infligés, captures, influence, recherche, chaos). À chaque niveau : +1 dans une de leurs stats fortes (jamais dans une stat nulle ou négative) et Force remise à 10.">
   <div class="row" style="justify-content:space-between;font-size:11px"><span class="dim ib">${ic("rank_level_"+L,20)}NIVEAU <b class="gold">${L}</b>/5</span><span class="mono dim">${nx?`XP ${xp}/${nx}`:"niveau max"}</span></div>
   <div class="bar" style="height:4px"><i style="width:${pct}%;background:#9fd0c4"></i></div><div class="lv">${boxes}</div></div>`;
}
const vehTag = k => GANGS[k].veh ? `<span class="tag" title="Machine : ${GANGS[k].slots} emplacements de gang, ${GANGS[k].mov} cases par tour, Attaque ${GANGS[k].atk} (+2 par niveau), aucun équipement. Dégâts doublés face aux lance-roquettes.">Machine · ${GANGS[k].slots} empl. · mvt ${GANGS[k].mov} · Att ${GANGS[k].atk}</span>` : "";
function slotsHTML(g){
  if (GANGS[g.kind].veh) return `<div class="dim" style="margin:4px 0">Machine : ni arme, ni armure, ni équipement. Attaque ${atkInfo(G,g).val} (+2 par niveau). ${GANGS[g.kind].slots} emplacements.</div>`;
  const mine = g.owner === me();
  return `<div class="slots">${["m","r","a","x"].map(sl => { const it = g.items.find(x => slotOf(x)===sl); const on = mine && UI.eqSlot && UI.eqSlot.gid===g.id && UI.eqSlot.sl===sl;
    const tip = mine ? (it ? itemTip(it)+"\nCliquer : vendre, donner ou ne rien faire" : "Cliquer : choisir un équipement pour cet emplacement") : SLOT_NAMES[sl]+(it?" — "+itemTip(it):"");
    return `<div class="${mine?"slot-b":""} ${on?"on":""} ${it&&heldLocked(g,it)?"legit":""}" ${mine&&!(GANGS[g.kind].scav&&sl==="r"&&!it)?`onclick="slotClick(${g.id},'${sl}')"`:""} title="${esc(tip)}"><small>${ic(SLOT_IC[sl],14,"",SLOT_NAMES[sl])} ${SLOT_NAMES[sl]}${it&&heldLocked(g,it)?" 🔒 Verrouillé":""}</small>${it?`<span class="ib">${itemIc(it,26)}<b>${esc(nm(it))}</b></span>`:'<span class="e">'+(GANGS[g.kind].scav&&sl==="r"?"ramasse le dernier flingue perdu":mine?"+ équiper":"— libre —")+'</span>'}</div>`; }).join("")}</div>${mine ? eqPanelHTML(g) : ""}`;
}
const effsOf = it => { const d = ITEMS[it], e = []; for (const st of Object.keys(STAT_LONG)) if (d[st]) e.push(`${STAT_FR[st]}${d[st]>0?"+":""}${d[st]}`); return e.join(" "); };
function slotReplace(){ const ip = UI.itemPop; if (!ip) return; UI.eqSlot = {gid:ip.gid, sl:slotOf(ip.it), replace:ip.it}; UI.eqSel = null; UI.itemPop = null; render(); }
function slotClick(gid, sl){
  const g = G.gangs[gid]; if (!g || g.owner !== me()) return;
  const it = g.items.find(x => slotOf(x)===sl);
  if (it){ UI.itemPop = {gid, it}; UI.eqSlot = null; }
  else { UI.eqSlot = UI.eqSlot && UI.eqSlot.gid===gid && UI.eqSlot.sl===sl ? null : {gid, sl}; UI.eqSel = null; UI.itemPop = null; }
  render();
}
function eqPanelHTML(g){
  if (!UI.eqSlot || UI.eqSlot.gid !== g.id) return "";
  const p = me(), sl = UI.eqSlot.sl;
  const list = [...G.researched[p]].filter(it => slotOf(it)===sl && canUse(g,it) && !g.items.includes(it)).sort((a,b) => itemCost(G,g,b) - itemCost(G,g,a));   // les plus avancés d'abord
  const old = UI.eqSlot.replace && g.items.includes(UI.eqSlot.replace) ? UI.eqSlot.replace : null, refund = old ? sellValue(old) : 0;
  if (UI.eqSel && !list.includes(UI.eqSel)) UI.eqSel = null;
  const sel = UI.eqSel, cost = sel ? itemCost(G,g,sel) : 0, ok = sel && G.cash[p] + refund >= cost;
  const rows = list.length ? list.map(it => `<div class="eqrow ${it===sel?"on":""}" onclick="UI.eqSel=${JSON.stringify(it).replace(/"/g,"&quot;")};render()" title="${esc(itemTip(it))}">${itemIc(it,26)||""}<b>${esc(nm(it))}</b><span class="dim">${esc(effsOf(it))}</span><span class="gold">¤${itemCost(G,g,it)}</span></div>`).join("")
    : `<div class="dim" style="padding:6px">Aucun objet disponible pour cet emplacement : soit non recherché, soit niveau technologique du gang insuffisant.</div>`;
  return `<div class="eqpanel"><div class="eqlist"><div class="dim" style="font-size:11px;margin-bottom:3px">${esc(SLOT_NAMES[sl])} · ${list.length} objet(s) utilisable(s) par ce gang, du plus avancé au plus basique${old?` · remplace ${esc(nm(old))} (revendu ¤${refund})`:""}</div>${rows}</div>
   <div class="eqpay"><button class="hot" ${ok?"":"disabled"} onclick="eqPay(${g.id})" title="${esc(TIP.equip)}">${sel?`Payer ¤${cost}`:"Payer"}</button>${sel&&!ok?`<div class="red" style="font-size:11px">Pas assez de cash</div>`:""}<button onclick="UI.eqSlot=null;render()">Fermer</button></div></div>`;
}
function eqPay(gid){ if (!UI.eqSel) return; const old = UI.eqSlot && UI.eqSlot.replace; const g = G.gangs[gid]; if (old && g && g.items.includes(old)){ if (G.cash[me()] + sellValue(old) < itemCost(G,g,UI.eqSel)){ UI.note = "Pas assez de cash."; render(); return; } actSell(G, me(), gid, old); } const err = actEquip(G, me(), gid, UI.eqSel); UI.note = err ? err : UI.eqSel+" équipé."; if (!err){ UI.eqSlot = null; UI.eqSel = null; } render(); }
function itemPopHTML(){
  const ip = UI.itemPop; if (!ip) return "";
  const g = G.gangs[ip.gid]; if (!g || !g.items.includes(ip.it)){ UI.itemPop = null; return ""; }
  const mates = myGangs().filter(m => m.id!==g.id && m.loc===g.loc && canUse(m, ip.it));
  const to = UI.giveTo && mates.some(m => String(m.id)===UI.giveTo) ? UI.giveTo : (mates[0] ? String(mates[0].id) : "");
  return `<div class="modal sub" onclick="UI.itemPop=null;render()"><div class="subw" onclick="event.stopPropagation()">
   <h3 style="margin:0 0 6px">${itemIc(ip.it,26)||""} ${esc(nm(ip.it))}</h3><div class="dim" style="margin-bottom:8px">${esc(effsOf(ip.it))} · ${esc(nm(g.kind))}</div>${itemNote(ip.it)?`<div style="margin-bottom:8px">${esc(itemNote(ip.it))}</div>`:""}
   ${heldLocked(g,ip.it)?`<div class="legnote">${isLocked(ip.it)?"Équipement de légende : verrouillé, impossible à vendre, donner ou remplacer.":"Ramassé sur un mort : impossible à vendre, donner ou remplacer. Le prochain flingue perdu le remplacera."}</div>`:`<div class="row" style="margin:5px 0"><button onclick="itemSell()" title="${esc(TIP.sell)}">${ic("action_sell",14)} Vendre pour ¤${sellValue(ip.it)}</button><button onclick="slotReplace()" title="Choisir un autre objet pour cet emplacement : l'actuel est revendu à moitié prix">Remplacer…</button></div>`}
   ${heldLocked(g,ip.it)?"":`<div class="row" style="margin:5px 0">${mates.length?`<select id="o_giveto" onchange="UI.giveTo=this.value">${mates.map(m=>`<option value="${m.id}" ${String(m.id)===to?"selected":""}>${esc(nm(m.kind))}</option>`).join("")}</select><button onclick="itemGive()" title="${esc(TIP.give)}">${ic("action_give",14)} Donner</button>`:`<span class="dim">Donner : aucun gang du secteur ne peut l'utiliser.</span>`}</div>`}
   <div class="row" style="margin:8px 0 0"><button onclick="UI.itemPop=null;render()">Ne rien faire</button></div></div></div>`;
}
function itemSell(){ const ip = UI.itemPop; if (!ip) return; if (actSell(G, me(), ip.gid, ip.it)) UI.note = ip.it+" vendu."; UI.itemPop = null; render(); }
function itemGive(){ const ip = UI.itemPop; if (!ip) return; const to = +($("o_giveto")?.value||0); if (actGive(G, me(), ip.gid, to, ip.it)) UI.note = ip.it+" donné."; else UI.note = "Don impossible (niveau tech ou emplacement)."; UI.itemPop = null; render(); }
function anchorHTML(loc){
  const s = G.sec[loc], p = me(), P = G.P; if (!s || !known(loc)) return "";
  let h = "";
  if (s.owner !== null){ const e = entrench(G,s); h += `<div class="mono dim" style="font-size:11px;margin-top:4px" title="Plus un secteur est tenu longtemps et ses sites influencés, plus il est difficile à prendre.">Ancrage : tenu depuis <b>${s.held||0}</b> tour(s) → <b>+${fmt(e.hold)}</b> défense (plafond ${P.hold_cap}) · sites influencés <b>${Math.round(e.sites/P.site_fort)}</b> → <b>+${fmt(e.sites)}</b> · défense passive <b>${fmt(ctrlDef(G,s,0))}</b></div>`; }
  const m = s.mem && s.mem[p];
  if (s.owner !== p && m && m.some(Boolean)) h += `<div class="amb" style="font-size:11px;margin-top:3px">Mémoire : vous aviez déjà acquis ${s.sites.filter((n,i)=>m[i]).map(esc).join(", ")} ici — repris sans ré-influence si vous reprenez le secteur.</div>`;
  return h;
}
const SG = [["com","Cbt"],["def","Déf"],["stl","Fur"],["det","Dét"],["tec","Tec"],["cha","Chaos"],["ctr","Ctrl"],["hel","Soin"],["inf","Infl"],["res","Rech"],["str","For"],["fig","Bag"],["mar","ArtM"],["bla","Lame"],["ran","Tir"]];
function statGrid(v, atq, lab){
  return `<div class="sg">${SG.map(([k,l]) => { const x = v[k]||0; return `<div class="${x===0?"z":x<0?"n":""}" title="${esc(STAT_TIP[k]||"")}"><small>${ic("stat_"+k,18,"",l)||l}</small><b>${x}</b></div>`; }).join("")}<div style="background:#1a170f" title="${lab==="Atq*"?"Attaque à mains nues, hors Force du gang (+5 à 9 selon la Force)":"Attaque totale = Combat + compétence de l'arme + Force du gang"}"><small style="color:var(--gold,#e3b04b)">${ic("stat_atk",18,"",lab||"Atq")||(lab||"Atq")}</small><b style="color:var(--gold,#e3b04b)">${atq}</b></div></div>`;
}
function baseVals(k){ const g = GANGS[k], o = {}; for (const [s] of SG) o[s] = g[s]; return o; }
function totVals(g){ const o = {}; for (const [s] of SG) o[s] = s==="tec" ? GANGS[g.kind].tec : stat(G,g,s); return o; }


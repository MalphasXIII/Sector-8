// Sauvegardes : emplacements nommés (localStorage), chargement, export et import de fichiers.
const SV_MAX = 10;
function svIndex(){ try{ const a = JSON.parse(localStorage.getItem("co_slots")||"[]"); return Array.isArray(a) ? a : []; }catch(e){ return []; } }
function svSetIndex(a){ localStorage.setItem("co_slots", JSON.stringify(a)); }
function svMeta(raw, name, id){
  const g = raw.G, p = 0, mode = (typeof MODES !== "undefined" && MODES[g.mode]) ? MODES[g.mode].name : "";
  const gangs = Object.values(g.gangs).filter(x => x.owner === p).length, sec = g.sec.filter(s => s.owner === p).length;
  return {id, name, ts:raw.at || Date.now(), turn:g.turn+1, who:(g.names && g.names[p]) || "", mode, cash:Math.round(g.cash[p]), sec, gangs, players:g.cash.length};
}
function svMsg(t, bad){ UI.svMsg = t ? {t, bad:!!bad} : null; }
function svWrite(id, name, raw){
  // écrit les données d'abord : si le navigateur refuse (quota), l'index reste intact
  localStorage.setItem("co_slot_"+id, JSON.stringify(raw));
  const idx = svIndex().filter(x => x.id !== id); idx.unshift(svMeta(raw, name, id)); svSetIndex(idx);
}
function svSaveNew(){
  if (!G || UI.setup) return;
  const idx = svIndex(); if (idx.length >= SV_MAX){ svMsg("Les "+SV_MAX+" emplacements sont pleins : écrase-en un ou supprime-en un.", true); render(); return; }
  const el = document.getElementById("sv_name"), name = ((el && el.value) || "").trim() || ("Tour "+(G.turn+1));
  try{ svWrite(Date.now().toString(36), name.slice(0,48), snapshot()); svMsg("Partie sauvegardée : "+name); }catch(e){ svMsg("Sauvegarde impossible (espace du navigateur plein ?) : "+e.message, true); }
  UI.svConfirm = null; render();
}
function svOver(id){
  if (UI.svConfirm !== "over:"+id){ UI.svConfirm = "over:"+id; render(); return; }
  const m = svIndex().find(x => x.id === id); if (!m || !G) return;
  try{ svWrite(id, m.name, snapshot()); svMsg("Emplacement « "+m.name+" » écrasé."); }catch(e){ svMsg("Sauvegarde impossible : "+e.message, true); }
  UI.svConfirm = null; render();
}
function svLoad(id){
  const live = G && !UI.setup && !G.over;
  if (live && UI.svConfirm !== "load:"+id){ UI.svConfirm = "load:"+id; render(); return; }
  try{
    const raw = id === "auto" ? JSON.parse(localStorage.getItem("co_save")) : JSON.parse(localStorage.getItem("co_slot_"+id));
    if (!restoreFrom(raw)){ svMsg("Ce fichier de sauvegarde est illisible.", true); UI.svConfirm = null; render(); return; }
    UI.svOpen = false; UI.svConfirm = null; svMsg(null); save(); render();
  }catch(e){ svMsg("Chargement impossible : "+e.message, true); UI.svConfirm = null; render(); }
}
function svDel(id){
  if (UI.svConfirm !== "del:"+id){ UI.svConfirm = "del:"+id; render(); return; }
  try{ localStorage.removeItem("co_slot_"+id); svSetIndex(svIndex().filter(x => x.id !== id)); svMsg("Emplacement supprimé."); }catch(e){}
  UI.svConfirm = null; render();
}
function svExport(id){
  try{ const txt = id === "auto" ? localStorage.getItem("co_save") : localStorage.getItem("co_slot_"+id), m = svIndex().find(x => x.id === id);
    downloadText(txt, "sector8-"+(m ? m.name.replace(/[^\w\-]+/g,"_") : "auto")+".json"); }catch(e){ svMsg("Export impossible : "+e.message, true); render(); }
}
function svImport(inp){
  const f = inp.files && inp.files[0]; if (!f) return;
  const rd = new FileReader();
  rd.onload = () => {
    try{
      const raw = JSON.parse(rd.result);
      if (!validSave(raw)){ svMsg("Ce fichier n'est pas une sauvegarde de Sector 8.", true); render(); return; }
      if (svIndex().length >= SV_MAX){ svMsg("Les "+SV_MAX+" emplacements sont pleins : supprime-en un avant d'importer.", true); render(); return; }
      const name = f.name.replace(/\.json$/i,"").slice(0,48);
      svWrite(Date.now().toString(36), name, raw); svMsg("Fichier importé dans un nouvel emplacement : "+name);
    }catch(e){ svMsg("Import impossible : "+e.message, true); }
    render();
  };
  rd.readAsText(f); inp.value = "";
}
function svClose(){ UI.svOpen = false; UI.svConfirm = null; svMsg(null); render(); }
function savesHTML(){
  const live = G && !UI.setup, idx = svIndex(), c = UI.svConfirm || "";
  let auto = null; try{ const a = JSON.parse(localStorage.getItem("co_save")); if (validSave(a)) auto = svMeta(a, "Sauvegarde automatique", "auto"); }catch(e){}
  const dt = ts => new Date(ts).toLocaleString("fr-FR", {day:"2-digit", month:"2-digit", hour:"2-digit", minute:"2-digit"});
  const row = (m, isAuto) => {
    const id = m.id;
    return `<tr><td><b>${esc(m.name)}</b><div class="dim" style="font-size:12px">${isAuto?"à chaque tour · ":""}${dt(m.ts)}</div></td>
    <td class="dim">Tour ${m.turn}${m.mode?" · "+esc(m.mode):""}<br>${esc(m.who)} · ¤${m.cash} · ${m.sec} secteur${m.sec>1?"s":""} · ${m.gangs} gang${m.gangs>1?"s":""}</td>
    <td style="white-space:nowrap;text-align:right"><button class="${c==="load:"+id?"hot":""}" onclick="svLoad('${id}')" title="Charger cette partie${live?" (la partie en cours est remplacée)":""}">${c==="load:"+id?"Confirmer le chargement":"Charger"}</button>
    ${live&&!isAuto?`<button class="${c==="over:"+id?"hot":""}" onclick="svOver('${id}')" title="Remplacer cet emplacement par la partie en cours">${c==="over:"+id?"Confirmer":"Écraser"}</button>`:""}
    <button onclick="svExport('${id}')" title="Télécharger cet emplacement en fichier JSON">Exporter</button>
    ${isAuto?"":`<button class="${c==="del:"+id?"hot":""}" onclick="svDel('${id}')" title="Supprimer définitivement cet emplacement">${c==="del:"+id?"Confirmer":"Supprimer"}</button>`}</td></tr>`;
  };
  const msg = UI.svMsg ? `<p class="${UI.svMsg.bad?"red":"ph"}" style="margin:8px 0">${esc(UI.svMsg.t)}</p>` : "";
  return `<div class="modal" onclick="svClose()"><div onclick="event.stopPropagation()" style="max-width:860px"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Sauvegardes</h2><button class="chev" onclick="svClose()" title="Fermer">${chevI(0)}</button></div>
  ${live?`<div class="row" style="gap:8px;margin:10px 0;flex-wrap:wrap"><input id="sv_name" maxlength="48" value="Tour ${G.turn+1}" style="flex:1;min-width:200px" placeholder="Nom de la sauvegarde" onkeydown="if(event.key==='Enter')svSaveNew()"><button class="hot" onclick="svSaveNew()" title="Enregistrer la partie en cours dans un nouvel emplacement">Sauvegarder la partie</button></div>`:""}
  ${msg}
  <table><tr><th>Emplacement</th><th>Partie</th><th></th></tr>${auto?row(auto,true):""}${idx.map(m => row(m,false)).join("") || `<tr><td colspan="3" class="dim">Aucun emplacement. ${live?"Nomme la partie et sauvegarde-la ci-dessus.":"Importe un fichier ou lance une partie."}</td></tr>`}</table>
  <div class="row" style="margin:12px 0 0;justify-content:space-between;flex-wrap:wrap;gap:8px"><span class="dim" style="font-size:12px">${idx.length}/${SV_MAX} emplacements · stockés dans ce navigateur : exporte un fichier pour les garder ailleurs.</span>
  <span><input type="file" id="sv_file" accept=".json,application/json" style="display:none" onchange="svImport(this)"><button onclick="document.getElementById('sv_file').click()" title="Ajouter un fichier de sauvegarde dans un nouvel emplacement">Importer un fichier…</button></span></div></div></div>`;
}

// ---------- état de partie ----------
function startGame(opt){
  UI.view = null;
  const profs = Object.keys(PROFILES);
  const n = opt.players;
  const pf = []; const bag = profs.slice().sort(()=>Math.random()-.5);
  for (let i=0;i<n;i++) pf.push(i===0?"balanced":bag[(i-1)%bag.length]);
  G = newGame({players:n, mode:opt.mode, map:opt.map, diff:opt.diff, human:0, profiles:pf, turns:opt.turns, faction:opt.faction});
  if (opt.name.trim()) G.names[0] = opt.name.trim();
  UI.note = "";
  if (opt.mode === "elim") UI.note = "Cible désignée : " + G.names[G.target[0]];
  UI.setup = false; UI.sel = G.hq[0]; UI.gsel = null; UI.tab = "sector"; UI.move = false; UI.hq = null; UI.report = null; UI.adv = null; UI.advOpen = false; UI.treeOpen = false;
  resetPend(); UI.last = {}; save(); render();
}
function resetPend(){ UI.pend = {hire:null, buyVeh:null, dismiss:null, gangs:{}, bribe:new Set(), sell:[]}; }
function me(){ return G.human; }
function myGangs(){ return gl(G).filter(g => g.owner === me()); }
function visEnemies(loc){ return here(G,loc).filter(g => g.owner !== me() && visible(G,g,me())); }
function known(loc){ return G.explored[me()].has(loc); }

try{ UI.autoAdv = localStorage.getItem('co_autoadv') === '0' ? false : true; }catch(e){}
function save(){ try{ const s = JSON.parse(JSON.stringify(G, (k,v)=> (k==="r"?undefined: v instanceof Set?{__set:[...v]}:v))); localStorage.setItem("co_save", JSON.stringify({G:s, last:UI.last, note:UI.note})); }catch(e){} }
function load(){
  UI.view = null;
  try{ const raw = JSON.parse(localStorage.getItem("co_save")); if (!raw) return false;
    G = JSON.parse(JSON.stringify(raw.G), (k,v)=> v && v.__set ? new Set(v.__set) : v);
    G.map = G.map || "square"; TOPO = buildTopo(G.map); G.r = makeR(G); UI.setup=false; UI.sel = G.hq[0]; UI.last = raw.last||{}; UI.note = raw.note||""; resetPend(); render(); return true;
  }catch(e){ return false; }
}
function exportSave(){
  try{
    const g = JSON.parse(JSON.stringify(G, (k,v)=> (k==="r"?undefined: v instanceof Set?{__set:[...v]}:v)));
    const blob = new Blob([JSON.stringify({G:g, last:UI.last, note:UI.note})], {type:"application/json"});
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "sector8-tour"+G.turn+".json";
    document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }catch(e){ alert("Export impossible : "+e.message); }
}
function hasSave(){ try{ return !!localStorage.getItem("co_save"); }catch(e){ return false; } }


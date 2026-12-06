// ===== MOTEUR — règles v0.2 (port fidèle du prototype Python) =====
const DIRS = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
const STATS = ["com","def","stl","det","cha","ctr","hel","inf","res","str","bla","ran","fig","mar"];
const POWERS = {
  cmd: {nom:"Commandement", txt:"+1 Combat à chaque autre squad allié sur la case, par commandant présent."},
  med: {nom:"Médic", txt:"Chaque autre squad allié sur la case ou adjacent regagne 1 Force par tour, par médic."},
  sap: {nom:"Sapeur", txt:"Les squads adverses sur la case ont −2 en Défense."},
  sab: {nom:"Saboteur", txt:"Les squads adverses sur la case ont −2 en Combat."},
  jam: {nom:"Brouilleur", txt:"Tous les squads alliés sur la case gagnent +2 en Furtivité."},
  eye: {nom:"Guetteur", txt:"Tous les squads alliés sur la case gagnent +2 en Détection."},
  rack:{nom:"Racketteur", txt:"+2 ¤ par tour tant qu'il est dans un secteur à vous."},
};
const POWER_GANGS = {
  "IRON STEWARDS":   {pow:"cmd", hir:9,  upk:5, tec:4, com:3, def:3, stl:0, det:2, cha:0, ctr:2, hel:0, inf:1, res:0, str:2, bla:0, ran:1, fig:1, mar:0},
  "NIGHT SURGEONS":  {pow:"med", hir:8,  upk:4, tec:6, com:1, def:2, stl:1, det:3, cha:0, ctr:0, hel:5, inf:0, res:2, str:0, bla:0, ran:0, fig:0, mar:0},
  "SLAG MINERS":     {pow:"sap", hir:8,  upk:4, tec:4, com:2, def:3, stl:-2, det:1, cha:2, ctr:0, hel:0, inf:0, res:0, str:3, bla:0, ran:0, fig:2, mar:0},
  "BREAKER CREW":    {pow:"sab", hir:9,  upk:5, tec:5, com:3, def:1, stl:2, det:2, cha:3, ctr:0, hel:0, inf:0, res:1, str:1, bla:2, ran:2, fig:0, mar:1},
  "STATIC CHOIR":    {pow:"jam", hir:7,  upk:3, tec:7, com:0, def:1, stl:4, det:2, cha:1, ctr:1, hel:0, inf:1, res:3, str:0, bla:0, ran:0, fig:0, mar:0},
  "SIGNAL THIEVES":  {pow:"eye", hir:7,  upk:3, tec:6, com:1, def:0, stl:2, det:5, cha:0, ctr:0, hel:0, inf:2, res:2, str:0, bla:0, ran:1, fig:0, mar:0},
  "TOLL COLLECTORS": {pow:"rack",hir:6,  upk:1, tec:3, com:2, def:1, stl:1, det:1, cha:2, ctr:1, hel:0, inf:1, res:0, str:1, bla:1, ran:0, fig:1, mar:0},
};
Object.assign(GANGS, POWER_GANGS);
const GANG_POOL = Object.keys(GANGS).filter(n => n !== "RIGHT HANDS" && !GANGS[n].veh && !GANGS[n].leg);   // les légendaires ne sortent pas du tirage ordinaire   // les machines ne se tirent qu'une fois leur plan recherché
const SITE_POOL = Object.keys(SITES).filter(n => n !== "HEADQUARTERS");
const CLASS_NAMES = ["Haut-quartier","Quartier aisé","Banlieue moyenne","Quartier ouvrier","Bas-fonds"];
const CLASS_CODES = ["UP","UM","MI","LM","LO"];
const COLS = "ABCDEFGH";
const P0 = {
  wound_death: 0.5, snowball_sec: 14,
  p: 1/3, start_cash: 20, turns: 52,
  chaos_base: 3, chaos_cha: 2,
  class_w: [0.10,0.20,0.40,0.20,0.10],
  class_tol: [10,12,14,16,18], class_mult: [1.5,1.25,1.0,0.75,0.5],
  sector_income: 1, bribe_cost: 3, bribe_bonus: 3, snitch_malus: 3,
  crack_window: 5, crack_limit: 3, cops_min: 3, cops_max: 5,
  police_dice: 10, police_hit: [0.95, 0.07],
  inf_mult: 2, ctr_mult: 2, ctrl_base_neutral: 8, ctrl_base_owned: 6, support_mult: 2,
  new_force: [5,9], max_gangs: 80, max_per_sector: 6,
  ctrl_exp: 2.0, ctrl_def_mult: 1.5,
  upkeep_mult: 0.6, equip_floor: 0.6, site_cash_mult: 0.5, capture_keep: 0.5, research_ahead: 2, hold_per_turn: 0.3, hold_cap: 9, site_fort: 1.5, loot_frac: 0.5, research_mult: 1.0, chaos_cash_mult: 1.0,
};
const MODES = {
  kill:  {name:"Tuez-les tous", timed:false, desc:"Dernier overlord debout."},
  big40: {name:"Big 40", timed:false, desc:"Premier à tenir 40 secteurs."},
  siege: {name:"Siège", timed:false, desc:"Tenir les QG de tous les rivaux."},
  elim:  {name:"Élimination ciblée", timed:false, desc:"Éliminer le rival désigné avant les autres."},
  bigman:{name:"Big Man", timed:false, desc:"Tenir les 4 secteurs centraux en même temps."},
  armag: {name:"Armageddon", timed:true, desc:"Tolérance −4 partout, police brutale. Plus de secteurs à la fin."},
  greed: {name:"Cupidité", timed:true, desc:"Plus de cash à la fin."},
  accept:{name:"Acceptation", timed:true, desc:"Plus de soutien (support) à la fin."},
  power: {name:"Pouvoir", timed:true, desc:"Plus de secteurs à la fin."},
  dom:   {name:"Domination", timed:true, desc:"Meilleur classement combiné (cash + secteurs + support)."},
};

function makeR(G){ return function(){ G.rs = (G.rs + 0x6D2B79F5)|0; let a=G.rs; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return((t^t>>>14)>>>0)/4294967296; }; }
const rr = loc => loc >> 3, cc = loc => loc & 7;
let TOPO = null;
const sid = loc => TOPO.labels[loc];
const cheb = (a,b) => TOPO.dist[a][b];   // distance en nombre de pas (graphe d'adjacence)

function finishTopo(T){
  const n = T.adj.length; T.dist = [];
  for (let s=0;s<n;s++){ const d = Array(n).fill(99); d[s]=0; const q=[s];
    for (let h=0;h<q.length;h++) for (const m of T.adj[q[h]]) if (d[m]===99){ d[m]=d[q[h]]+1; q.push(m); }
    T.dist.push(d); }
  return T;
}
function buildSquare(){
  const adj = [];
  for (let loc=0; loc<64; loc++){ const a=[]; for (const [dr,dc] of DIRS){ const r=rr(loc)+dr, c=cc(loc)+dc; if (r>=0&&r<8&&c>=0&&c<8) a.push(r*8+c); } adj.push(a); }
  return finishTopo({kind:"square", adj, labels: Array.from({length:64},(_,i)=>COLS[cc(i)]+(rr(i)+1)), poly:null, center:[27,28,35,36]});
}
// Pavage de Cairo : pentagones (le pentagone régulier ne pave pas le plan). 5 côtés = 5 voisins max.
function buildCairo(){
  const e = (-1+Math.sqrt(7))/6, tiles = [];
  for (let i=-8;i<=8;i++) for (let j=-8;j<=8;j++){
    if (((i+j)%2+2)%2) continue;
    const P1=[i+.5-e,j+.5], P2=[i+.5+e,j+.5];
    tiles.push([[i,j],P1,[i,j+1],[i-.5,j+.5+e],[i-.5,j+.5-e]]);
    tiles.push([[i+1,j],[i+1.5,j+.5-e],[i+1.5,j+.5+e],[i+1,j+1],P2]);
    tiles.push([[i,j],P1,P2,[i+1,j],[i+.5,j-.5+e]]);
    tiles.push([[i,j+1],P1,P2,[i+1,j+1],[i+.5,j+1.5-e]]);
  }
  const cen = t => [t.reduce((a,p)=>a+p[0],0)/5, t.reduce((a,p)=>a+p[1],0)/5];
  const m = t => { const c = cen(t); return Math.round((Math.pow(c[0],4)+Math.pow(c[1],4))*1e5); };
  const ang = t => { const c = cen(t); return Math.atan2(c[1],c[0]); };
  tiles.sort((a,b) => m(a)-m(b) || ang(a)-ang(b));
  const sel = tiles.slice(0,64);
  // étiquettes : 8 bandes horizontales de 8
  sel.sort((a,b) => cen(a)[1]-cen(b)[1] || cen(a)[0]-cen(b)[0]);
  const rows = [];
  for (let r=0;r<8;r++){ const band = sel.slice(r*8,r*8+8).sort((a,b)=>cen(a)[0]-cen(b)[0]); rows.push(band); }
  const ordered = rows.flat();
  const key = p => Math.round(p[0]*1000)+","+Math.round(p[1]*1000);
  const edges = {};
  ordered.forEach((t,idx) => { for (let k=0;k<5;k++){ const a=key(t[k]), b=key(t[(k+1)%5]); const ek = a<b ? a+"|"+b : b+"|"+a; (edges[ek] = edges[ek]||[]).push(idx); } });
  const adj = Array.from({length:64},()=>[]);
  for (const ek in edges) if (edges[ek].length===2){ const [a,b] = edges[ek]; adj[a].push(b); adj[b].push(a); }
  let minx=1e9,miny=1e9,maxx=-1e9,maxy=-1e9;
  for (const t of ordered) for (const p of t){ minx=Math.min(minx,p[0]); miny=Math.min(miny,p[1]); maxx=Math.max(maxx,p[0]); maxy=Math.max(maxy,p[1]); }
  const K = 100, poly = ordered.map(t => t.map(p => [(p[0]-minx)*K+10, (p[1]-miny)*K+10]));
  const cents = poly.map(cen);
  const mx = (maxx-minx)*K/2+10, my = (maxy-miny)*K/2+10;
  const center = cents.map((c,i)=>[i,(c[0]-mx)**2+(c[1]-my)**2]).sort((a,b)=>a[1]-b[1]).slice(0,4).map(x=>x[0]);
  return finishTopo({kind:"cairo", adj, labels: Array.from({length:64},(_,i)=>COLS[i%8]+(Math.floor(i/8)+1)), poly, cents, center, size:[(maxx-minx)*K+20,(maxy-miny)*K+20]});
}
function buildTopo(kind){ return kind==="square" ? buildSquare() : buildCairo(); }
function bv(G, n){ let k=0; for(let i=0;i<n;i++) if(G.r()<G.P.p) k++; return k; }
function pick(G, a){ return a[Math.floor(G.r()*a.length)]; }
function shuffle(G, a){ for(let i=a.length-1;i>0;i--){const j=Math.floor(G.r()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; }
function wchoice(G, w){ let t=w.reduce((x,y)=>x+y,0), x=G.r()*t; for(let i=0;i<w.length;i++){ x-=w[i]; if(x<0) return i;} return w.length-1; }

const DISTRICT_A = ["Rust","Ash","Neon","Vat","Smoke","Concrete","Rubble","Cable","Sulfur","Pane","Slag","Pylon","Scrap","Mist","Soot","Sodium"];
const DISTRICT_B = ["North","South","Upper","Lower","Depots","Passage","Quay","Court","Dead End","Blocks","Slab","Terrace"];

const OVERLORD_RULES = [
  {name:"You", art:"player", title:"Polyvalence", rule:"Recrutement −10 %", story:"Un réseau de rue bâti autour de contrats courts.", hire:.90},
  {name:"Mother Cinder", art:"mother_cinder", title:"Industrie", rule:"Équipement −15 % · recherche −10 %", story:"Les dernières forges tournent sous sa protection.", equip:.85, research:.90},
  {name:"Pastor Sodium", art:"pastor_sodium", title:"Influence", rule:"Influence +20 % · revenus −10 %", story:"Sa congrégation tient les quartiers par les services qu’elle rend.", influence:1.20, income:.90},
  {name:"Doc Rust", art:"doc_rust", title:"Technologie", rule:"Recherche +25 % · recrutement +10 %", story:"Ses techniciens rachètent les brevets des consortiums ruinés.", research:1.25, hire:1.10},
  {name:"Saint Vat", art:"saint_vat", title:"Récupération", rule:"Soin +1 · équipement +10 %", story:"Ses cliniques tiennent grâce aux gangs qui leur doivent la vie.", heal:1, equip:1.10},
  {name:"Vantablack", art:"vantablack", title:"Furtivité", rule:"Furtivité +2 · influence −15 %", story:"Ses patrouilles empruntent les tunnels condamnés de la ville.", stealth:2, influence:.85},
];
const DISTRICTS = [
  {name:"Ironworks", art:"ironworks", color:"#bf805c", rule:"Équipement −15 %", equip:.85, sites:["FACTORY","WASTE INCINERATOR","PARKING LOT"]},
  {name:"Golden Spire", art:"golden_spire", color:"#d0af64", rule:"Revenus +25 % · tolérance −3", income:1.25, tolerance:-3, sites:["CORPORATE TOWERS","OFFICES","CONDOS"]},
  {name:"Neon Row", art:"neon_row", color:"#cc81bc", rule:"Influence +20 %", influence:1.20, sites:["CASINO","BAR/DANCE CLUB","ARENA"]},
  {name:"The Underbelly", art:"underbelly", color:"#8eac8a", rule:"Recrutement −20 % · revenus −20 % · tolérance +3", hire:.80, income:.80, tolerance:3, sites:["BACK ALLEY NETWORK","HOUSING","CLINIC"]},
  {name:"Nexus", art:"nexus", color:"#72bdcf", rule:"Recherche +25 %", research:1.25, sites:["RESEARCH LAB","SCIENCE CENTER"]},
];
const district = s => DISTRICTS[s?.district];
const faction = (G,p) => OVERLORD_RULES[G.factions?.[p]];
const bonus = (G,p,s,key) => (faction(G,p)?.[key] ?? 1) * (district(s)?.[key] ?? 1);

function districtLayout(G, topo){
  const cells = shuffle(G, topo.adj.map((_,i)=>i));
  const seeds = [cells[0]];
  while (seeds.length < DISTRICTS.length){
    const distance = c => Math.min(...seeds.map(seed => topo.dist[seed][c]));
    seeds.push(cells.reduce((best,c) => distance(c) > distance(best) ? c : best));
  }
  return cells.slice().sort((a,b)=>a-b).map(c =>
    seeds.reduce((best,seed,i) => topo.dist[c][seed] < topo.dist[c][seeds[best]] ? i : best, 0));
}

// grand livre : chaque mouvement d'argent est rangé par catégorie (entrées / sorties) pour la fenêtre Économie
function led(G, p, cat, amt){
  if (!amt || p == null || !G.n) return;
  const L = (G.led = G.led || Array.from({length:G.n}, () => ({in:{}, out:{}}))); const side = amt > 0 ? "in" : "out", o = (L[p] = L[p] || {in:{}, out:{}})[side];
  o[cat] = (o[cat]||0) + Math.abs(amt);
}
const slotsOf = kind => GANGS[kind].slots || 1;
const hireRoom = (G,p,kind) => gangCount(G,p) + (kind ? slotsOf(kind) : 1) <= Math.min(G.P.max_gangs, G.sec.reduce((n,s)=>n+(s.owner===p?1:0),0));
function hireCost(G,p,kind,loc){
  return Math.round(GANGS[kind].hir * bonus(G,p,G.sec[loc],"hire"));
}
function influenceDice(G,g){
  return Math.round(Math.max(0,g.force + G.P.inf_mult*stat(G,g,"inf")) *
    bonus(G,g.owner,G.sec[g.loc],"influence"));
}
function researchDice(G,g){
  const s = G.sec[g.loc];
  return Math.round(Math.max(0,stat(G,g,"res")) * G.P.research_mult *
    bonus(G,g.owner,s.owner === g.owner ? s : null,"research") * (s.sabo > G.turn ? G.P.sabo_mult : 1));
}
function healAmount(G,g){
  return Math.max(0,stat(G,g,"hel")+1+(faction(G,g.owner)?.heal ?? 0));
}
function districtSynergy(s){
  const local = district(s)?.sites;
  return !!local && s.sites.filter((site,i)=>s.active[i] && local.includes(site)).length >= 2;
}
function sectorIncome(G,s,p){
  return Math.round(100 * (G.P.sector_income + Math.floor(siteSum(G,s,"cas")*G.P.site_cash_mult) + Number(districtSynergy(s))) *
    bonus(G,p,s,"income") * (s.sabo > G.turn ? G.P.sabo_mult : 1))/100;
}

function newGame(opt){
  opt = opt || {};
  const seed = opt.seed != null ? opt.seed : Math.floor(Math.random()*2**31);
  const G = {seed, rs: seed|0, P: Object.assign({}, P0, typeof DIP_P !== "undefined" ? DIP_P : {}, opt.params||{}), n: opt.players||6,
    map: opt.map || "cairo", mode: opt.mode || "dom", diff: opt.diff != null ? opt.diff : 2, human: opt.human != null ? opt.human : 0,
    turn: 0, nid: 0, gangs: {}, over: null, events: [], evHist: [], combats: [], hist: []};
  G.r = makeR(G);
  TOPO = buildTopo(G.map);
  if (G.mode === "armag") { G.P.class_tol = G.P.class_tol.map(x => x - 4); G.P.police_dice = 12; }
  if (opt.turns) G.P.turns = opt.turns;
  const n = G.n;
  G.cash = Array(n).fill(G.P.start_cash);
  G.alive = Array(n).fill(true);
  G.hq = Array(n).fill(0);
  G.researched = []; G.rprog = []; G.explored = []; G.queue = [];
  const selected = OVERLORD_RULES[opt.faction] ? opt.faction : 0;
  G.factions = opt.factions?.slice() || [selected,...OVERLORD_RULES.keys()].filter((id,i)=>i===0 || id!==selected).slice(0,n);
  G.names = G.factions.map(id => OVERLORD_RULES[id].name);
  const layout = districtLayout(G, TOPO);
  G.sec = [];
  for (let loc=0; loc<64; loc++) {
    const cls = wchoice(G, G.P.class_w);
    const districtId = layout[loc];
    const local = DISTRICTS[districtId].sites.filter(name => SITE_POOL.includes(name));
    const featured = pick(G,local);
    const sites = shuffle(G, SITE_POOL.filter(name => name !== featured)).slice(0,2);
    sites.push(featured);
    const nm = pick(G, DISTRICT_A) + " " + pick(G, DISTRICT_B);
    G.sec.push({loc, cls, district:districtId, sites, name: nm, owner: null, prog:[0,0,0], active:[false,false,false], held:0, mem:{}, crack:[], cops:0, bribe:0, snitch:0});
  }
  // QG espacés
  const cells = shuffle(G, Array.from({length:64},(_,i)=>i));
  const picks = [];
  for (const c of cells) { if (picks.every(p => cheb(c,p) >= 3)) picks.push(c); if (picks.length === n) break; }
  while (picks.length < n) { const x = cells.find(c => !picks.includes(c)); picks.push(x); }
  for (let p=0;p<n;p++){
    G.researched.push(new Set(Object.keys(ITEMS).filter(k => ITEMS[k].rc === 0)));
    G.rprog.push({}); G.explored.push(new Set());
    G.queue.push([drawGang(G),drawGang(G),drawGang(G)]);
    const s = G.sec[picks[p]];
    s.sites[0] = "HEADQUARTERS"; s.owner = p; s.active[0] = true; G.hq[p] = picks[p];
    const g = addGang(G, p, "RIGHT HANDS", picks[p], 10); g.isNew = false;
    G.explored[p].add(picks[p]);
  }
  G.target = null;
  if (G.mode === "elim") { G.target = {}; for (let p=0;p<n;p++){ const o=[...Array(n).keys()].filter(x=>x!==p); G.target[p]=pick(G,o);} }
  G.prof = opt.profiles || [];
  if (typeof dipInit === "function") dipInit(G);
  return G;
}
// une machine ne s'achète qu'une fois par overlord : perdue, elle ne revient pas
const vehBought = (G,p) => (G.vehBought = G.vehBought || [])[p] || (G.vehBought[p] = []);
// gangs légendaires : un seul exemplaire par partie, proposés à un overlord qui remplit la condition (ex. 3 Casinos).
// Licencié ou déserteur, il redevient disponible ; tué, il « se retire » et ne revient pas chez son ancien employeur avant 10 tours.
const LEGENDS = Object.keys(GANGS).filter(k => GANGS[k].leg);
const legend = (G,k) => (G.legend = G.legend || {})[k] || (G.legend[k] = {shun:{}});
function legendMet(G,p,k){
  const n = GANGS[k].need; if (!n) return true; let c = 0;
  for (const s of G.sec) if (s.owner === p) for (let i=0;i<3;i++) if (s.active[i] && s.sites[i] === n.site) c++;
  return c >= n.n;
}
const legendHirable = (G,p,k) => !gl(G).some(g => g.kind === k) && legendMet(G,p,k) && !((legend(G,k).shun||{})[p] > G.turn);
const legendQueued = (G,k) => G.queue.some(q => q.includes(k));
function drawGang(G, p){
  if (p != null){ const L = LEGENDS.find(k => legendHirable(G,p,k) && !legendQueued(G,k)); if (L && G.r() < 0.3) return L; }
  return pick(G, GANG_POOL);
}
function legendSync(G){
  for (const k of LEGENDS){
    const L = legend(G,k), exists = gl(G).some(g => g.kind === k);
    if (L.on && !exists){ ev(G,"level",`${k} quitte son employeur et redevient disponible`, G.hq[L.owner] ?? 0, [L.owner]); }
    const own = exists ? gl(G).find(g => g.kind === k).owner : null; L.on = exists; L.owner = own;
    for (let p=0;p<G.n;p++) G.queue[p].forEach((q,i) => { if (q === k && !legendHirable(G,p,k)) G.queue[p][i] = drawGang(G,p); });
    if (!exists && !legendQueued(G,k)){
      const ok = []; for (let p=0;p<G.n;p++) if (G.alive[p] && legendHirable(G,p,k)) ok.push(p);
      if (ok.length && G.r() < 0.2){ const p = pick(G,ok); G.queue[p][Math.floor(G.r()*G.queue[p].length)] = k; ev(G,"level",`${k} cherche du travail : proposé à ${pname(G,p)}`, G.hq[p], [p]); }
    }
  }
}
// machines : hors de la file de recrutement, achat direct dès que le plan est recherché, une seule fois
const VEH_KINDS = Object.keys(GANGS).filter(k => GANGS[k].veh);
const vehUnlocked = (G,p,kind) => [...G.researched[p]].some(k => ITEMS[k] && ITEMS[k].unit === kind);
const vehAvailable = (G,p) => VEH_KINDS.filter(k => vehUnlocked(G,p,k) && !vehBought(G,p).includes(k));
function buyVeh(G, pi, kind, loc){
  if (!GANGS[kind] || !GANGS[kind].veh || !vehAvailable(G,pi).includes(kind) || G.sec[loc]?.owner !== pi) return false;
  const gh = hireCost(G,pi,kind,loc);
  if (G.cash[pi] < gh || !hireRoom(G,pi,kind) || countOwner(G,loc,pi) >= G.P.max_per_sector) return false;
  G.cash[pi] -= gh; led(G,pi,"veh",-gh); addGang(G, pi, kind, loc); vehBought(G,pi).push(kind);
  ev(G,"hire",`${pname(G,pi)} achète la machine ${kind} en ${sid(loc)} (−${gh})`, loc, [pi]);
  chr(G,"veh",`${pname(G,pi)} achète la machine ${kind}`,[pi],loc);
  return true;
}
function addGang(G, owner, kind, loc, force){
  const g = {id: ++G.nid, owner, kind, loc, force: force != null ? force : G.P.new_force[0] + Math.floor(G.r()*(G.P.new_force[1]-G.P.new_force[0]+1)),
    items: (GANGS[kind].gear||[]).slice(), hide: false, isNew: true, order: null, xp: 0, lvl: 1};
  if (GANGS[kind].pow) G.hasPow = true;
  G.gangs[g.id] = g; return g;
}
const S = (G, loc) => G.sec[loc];
const gl = G => Object.values(G.gangs);
const here = (G, loc) => gl(G).filter(g => g.loc === loc && !g.away);
const slotOf = it => { const t = ITEMS[it].typ; return t<=1 ? "m" : t===2 ? "r" : t===3 ? "a" : "x"; };
// objets verrouillés (équipement de légende) : ni vente, ni don, ni remplacement
const isLocked = it => !!ITEMS[it].lock;
// Jack Baumer ne peut ni acheter ni vendre d'arme à distance : il ramasse celle du dernier mort de son secteur
const scavSlot = (g, it) => !!GANGS[g.kind].scav && slotOf(it) === "r";
const heldLocked = (g, it) => isLocked(it) || scavSlot(g, it);
const slotLocked = (g, it) => scavSlot(g, it) || g.items.some(x => isLocked(x) && x !== it && slotOf(x) === slotOf(it));
const SLOT_NAMES = {m:"Corps à corps", r:"Distance", a:"Armure", x:"Amplification"};
const XPT = [0, 10, 26, 52, 90];

function siteSum(G, s, k){ let v=0; for(let i=0;i<3;i++) if(s.active[i]) v += SITES[s.sites[i]][k]||0; return v; }
const LVL_ST = ["com","def","stl","det","cha","ctr","hel","inf","res","str","bla","ran","fig","mar"];
const _lp = {};
function lvlPath(kind){
  if (_lp[kind]) return _lp[kind];
  const gk = GANGS[kind], c = LVL_ST.filter(k => (gk[k]||0) > 0).sort((a,b) => gk[b]-gk[a]);
  return _lp[kind] = c.length ? [c[0], c[1%c.length], c[2%c.length], c[0]] : [];
}
function lvlBonus(g, k){ const p = lvlPath(g.kind); let v = 0; for (let i=0;i<(g.lvl||1)-1 && i<p.length;i++) if (p[i]===k) v++; return v; }
function aura(G, g, k){
  if (!G.hasPow) return 0;
  let v = 0, jam = 0, eye = 0, nsap = 0, nsab = 0;
  for (const x of Object.values(G.gangs)){
    if (x.loc !== g.loc || x === g) continue;
    const p = GANGS[x.kind].pow; if (!p) continue;
    if (x.owner === g.owner){
      if (p==="cmd" && k==="com") v += 1;
      else if (p==="jam" && k==="stl") jam = 2;
      else if (p==="eye" && k==="det") eye = 2;
    } else {
      if (p==="sap" && k==="def") nsap = 1;
      else if (p==="sab" && k==="com") nsab = 1;
    }
  }
  return v + jam + eye - 2*nsap - 2*nsab;
}
// galons : 1, 2, 5, 10 et 20 victimes donnent les galons 1 à 5 ; chaque galon vaut +1 en Combat (vétéran)
const GALON_AT = [1, 2, 5, 10, 20];
const galon = g => GALON_AT.filter(n => (g.kills||0) >= n).length;
function stat(G, g, k){
  let v = (GANGS[g.kind][k]||0) + lvlBonus(g,k) + (k === "com" ? galon(g) : 0);
  for (const it of g.items) v += ITEMS[it][k]||0;
  const s = G.sec[g.loc];
  if (s.owner === g.owner) v += siteSum(G, s, k);
  return v + aura(G, g, k) + (k === "stl" ? faction(G,g.owner)?.stealth ?? 0 : 0);
}
// meilleure option d'attaque : mains nues, arme de mêlée ou arme à distance (les bonus de Combat d'une arme inutilisée ne comptent pas)
function atkInfo(G, g){
  if (GANGS[g.kind].veh){ const v = GANGS[g.kind].atk + 2*((g.lvl||1)-1) + galon(g); return {val: v, w: null, sk: v, com: 0, lab: "Armement embarqué"}; }
  const com = stat(G,g,"com"), mel = g.items.find(it => ITEMS[it].typ <= 1), ran = g.items.find(it => ITEMS[it].typ === 2);
  const cm = mel ? ITEMS[mel].com||0 : 0, cr = ran ? ITEMS[ran].com||0 : 0;
  const un = Math.max(stat(G,g,"str")+stat(G,g,"fig"), stat(G,g,"mar"));
  let best = {val: com - cm - cr + un, w: null, sk: un, com: com - cm - cr, lab: stat(G,g,"mar") > stat(G,g,"str")+stat(G,g,"fig") ? "Arts martiaux" : "Force + Bagarre"};
  if (mel){ const t = ITEMS[mel].typ, sk = t===0 ? stat(G,g,"str") : stat(G,g,"str")+stat(G,g,"bla"), c = com - cr; if (c+sk > best.val) best = {val:c+sk, w:mel, sk, com:c, lab: t===0 ? "Force (arme contondante)" : "Force + Lame"}; }
  if (ran){ const sk = stat(G,g,"ran"), c = com - cm; if (c+sk > best.val) best = {val:c+sk, w:ran, sk, com:c, lab:"Tir"}; }
  return best;
}
function moveRange(g){ let m = GANGS[g.kind].mov || 1; for (const it of g.items) m = Math.max(m, ITEMS[it].mov||1); return m; }
function dblAtk(g){ return !!GANGS[g.kind].dbl || g.items.some(it => ITEMS[it].dbl); }
function atk(G, g){ return atkInfo(G,g).val; }
// armure portée : une pièce du slot Armure avec au moins 3 de Défense (les vêtements ne comptent pas)
const armored = g => g.items.some(it => ITEMS[it].typ === 3 && (ITEMS[it].def||0) >= 3);
// dés d'une attaque de a sur t : l'arme modifie la Défense adverse (pen) ou le nombre de dés selon l'armure (arm/bare)
function strike(G, a, t, chainIdx){
  const far = a.loc !== t.loc;     // tir en aveugle depuis un secteur adjacent
  const ai = atkInfo(G,a), W = ai.w ? ITEMS[ai.w] : null;
  let val = ai.val;
  if (far){ const mel = a.items.find(it => ITEMS[it].typ <= 1); val = stat(G,a,"com") - (mel ? ITEMS[mel].com||0 : 0) + stat(G,a,"ran"); }
  if (chainIdx != null && W && W.chain) val += W.chain[chainIdx] - (W.com||0);
  let dfFull = stat(G,t,"def");
  if (GANGS[a.kind].siege && G.sec[t.loc].owner === t.owner) dfFull -= siteSum(G, G.sec[t.loc], "def");   // le SCOLOPENDRA ignore les défenses de site
  const df = W && W.pen ? Math.floor(dfFull * W.pen) : dfFull;
  let nn = Math.max(0, val + a.force - df);
  if (W && W.mach && GANGS[t.kind].veh) nn *= W.mach;
  const mult = W && W.arm ? (armored(t) ? W.arm : W.bare) : 1;
  if (mult !== 1) nn = Math.round(nn * mult);
  if (far) nn = Math.max(0, nn - (G.P.blind_pen ?? 2));
  return {ai: far || chainIdx != null ? {...ai, val} : ai, df, nn};
}
// Blind Shot : un tireur à distance peut viser un secteur adjacent où un allié lui donne la position
function blindOk(G, a, t){
  if (!GANGS[a.kind].blind || !a.items.some(it => ITEMS[it].typ === 2)) return false;
  if (!TOPO.adj[a.loc].includes(t.loc)) return false;
  return gl(G).some(x => x.id !== a.id && x.loc === t.loc && !x.away && (x.owner === a.owner || (G.dip && G.dip.rel[a.owner][x.owner] === "ally")));
}
const riposteAll = g => g.items.some(it => ITEMS[it].rip);
// pot-de-vin : plus un secteur est déjà arrosé, plus c'est cher, et l'effet s'érode plus vite
const bribeCost = (G,s) => G.P.bribe_cost + Math.floor((s.bribe||0) / (G.P.bribe_step||3));
function tol(G, s){ return G.P.class_tol[s.cls] + (district(s)?.tolerance ?? 0) + siteSum(G,s,"tol") + s.bribe - s.snitch; }
function support(G, s){ return siteSum(G, s, "sup"); }
function countOwner(G, loc, o){ return gl(G).filter(g => g.loc===loc && g.owner===o).length; }
function stlEff(G, g){ return stat(G,g,"stl") - (countOwner(G,g.loc,g.owner)-1); }
function bestDet(G, loc, o){
  const gs = gl(G).filter(g => g.loc===loc && g.owner===o);
  if (!gs.length) return -99;
  return Math.max(...gs.map(g => stat(G,g,"det"))) + (gs.length-1);
}
// Vision : un gang à « vision N » révèle le contenu des secteurs jusqu'à N pas (gangs visibles malgré leur furtivité, sauf cachés ; secteurs explorés).
function refreshVision(G){
  G.vis = {};
  for (const g of gl(G)){
    const R = GANGS[g.kind].vision; if (!R || g.away) continue;
    const m = G.vis[g.owner] = G.vis[g.owner] || {};
    for (let l=0; l<G.sec.length; l++) if (cheb(g.loc,l) <= R){ m[l] = 1; if (G.explored[g.owner]) G.explored[g.owner].add(l); }
  }
  return G.vis;
}
const seenByVision = (G, g, o) => g.owner !== o && !g.hide && !!(G.vis || refreshVision(G))[o]?.[g.loc];
function visible(G, g, o){ return bestDet(G, g.loc, o) >= stlEff(G, g) || seenByVision(G,g,o) || (typeof csActive === "function" && csActive(G,o) && g.owner !== o && G.sec[g.loc].owner === o); }
function canUse(g, it){ if (scavSlot(g,it)) return false; if (ITEMS[it].only && ITEMS[it].only !== g.kind) return false; return !GANGS[g.kind].veh && ITEMS[it].typ !== 5 && GANGS[g.kind].tec >= ITEMS[it].tec; }   // ni équipement pour les machines, ni plan équipable
function rLane(it){ const t = ITEMS[it].typ; return t<=1 ? 0 : t-1; }
function rCap(G, p, it){
  if (ITEMS[it].typ === 5 || ITEMS[it].only) return 99;   // les machines ne dépendent pas d'un palier : la techno 7-10 et le labo suffisent // tech max recherchable dans la filière : dernier palier acquis + research_ahead
  const ln = rLane(it); let f = 0;
  for (const k of G.researched[p]) if (rLane(k) === ln && ITEMS[k].tec > f) f = ITEMS[k].tec;
  return f + G.P.research_ahead;
}
function canResearch(G, g, it){
  if (!Object.hasOwn(ITEMS,it) || GANGS[g.kind].tec < ITEMS[it].tec) return false;
  if (ITEMS[it].gift || (ITEMS[it].only && ITEMS[it].only !== g.kind)) return false;
  if (ITEMS[it].tec > rCap(G, g.owner, it)) return false;
  const t = ITEMS[it].tec;
  if (t <= 5) return true;
  const s = G.sec[g.loc];
  if (s.owner !== g.owner) return false;
  let tl = 0; for (let i=0;i<3;i++) if (s.active[i]) tl = Math.max(tl, SITES[s.sites[i]].tl||0);
  return tl >= Math.min(t, 10);   // le labo le plus avancé est de niveau 10 : la techno 11 (Bloom Guy) s'y cherche
}
function itemCost(G, g, it){
  const s = G.sec[g.loc];
  const disc = s.owner === g.owner ? siteSum(G, s, "ed") : 0;
  const full = ITEMS[it].cos, v = Math.floor(full * (100 - disc) / 100 * bonus(G,g.owner,s.owner === g.owner ? s : null,"equip") + 1e-8);
  return Math.max(Math.ceil(full * G.P.equip_floor - 1e-8), v);   // plancher : jamais moins cher que la revente (pas de pompe à cash achat/vente)
}
function chaosDice(G, g){ return Math.max(0, g.force + G.P.chaos_base + G.P.chaos_cha * stat(G,g,"cha")); }
function sectorCount(G,p){ let n=0; for (const s of G.sec) if (s.owner===p) n++; return n; }
function gangCount(G,p){ return gl(G).reduce((n,g) => n + (g.owner === p ? slotsOf(g.kind) : 0), 0); }   // les machines occupent 2 ou 3 emplacements
function upkeepOf(G,p){ return gl(G).filter(g=>g.owner===p).reduce((a,g)=>{const u=GANGS[g.kind].upk; return a + (u>0 ? u*G.P.upkeep_mult : u);},0); }
function incomeOf(G,p){ let v=0; for (const s of G.sec) if (s.owner===p) v += sectorIncome(G,s,p); return v; }

function giveXp(G, g, n){ if (g && n > 0) g.xp = (g.xp||0) + n; }
function levelUps(G){
  for (const g of gl(G)){
    let up = false;
    while ((g.lvl||1) < 5 && (g.xp||0) >= XPT[g.lvl||1]){ g.lvl = (g.lvl||1) + 1; g.force = 10; up = true; }
    if (up){ const p = lvlPath(g.kind), gain = p[g.lvl-2]; ev(G,"level",`${g.kind} (${pname(G,g.owner)}) passe niveau ${g.lvl}${gain?" (+1 "+gain.toUpperCase()+")":""} et récupère toute sa Force`, g.loc, [g.owner]); }
  }
}
// chronique de partie : faits marquants conservés pour l'écran de fin (champ optionnel, absent des anciennes sauvegardes)
function chr(G, k, text, players, loc){ const c = G.chron || (G.chron = []); c.push({t:G.turn, k, text, p:players||[], loc:loc==null?null:loc}); if (c.length > 500) c.shift(); }
function ev(G, kind, text, loc, players){ const e = {turn:G.turn, kind, text, loc, players: players||[]}; G.events.push(e); }

// Ancrage : plus un secteur est tenu longtemps et plus ses sites sont influencés, plus il est dur à prendre.
function entrench(G, s){
  if (s.owner === null) return {hold:0, sites:0, tot:0};
  const hold = Math.min(G.P.hold_cap, G.P.hold_per_turn*(s.held||0));
  const n = s.sites.reduce((a,nm,i) => a + (s.active[i] && SITES[nm].resist > 0 ? 1 : 0), 0);
  const sites = G.P.site_fort*n;
  return {hold, sites, tot: hold+sites};
}
function ctrlDef(G, s, ds){
  const P = G.P, base = s.owner !== null ? P.ctrl_base_owned : P.ctrl_base_neutral;
  return base + ds + (s.owner !== null ? P.support_mult*Math.max(0, support(G,s)) + entrench(G,s).tot : 0);
}
function setOwner(G, s, o){
  if (!s.mem) s.mem = {};
  if (s.owner !== null) s.mem[s.owner] = s.sites.map((n,i) => !!s.active[i] && SITES[n].resist > 0);
  const keep = (o !== null && s.owner !== null) ? G.P.capture_keep : 0;
  s.owner = o; s.held = 0;
  s.prog = s.prog.map(x => Math.floor(x*keep));
  s.active = s.sites.map((n,i) => (s.prog[i] >= SITES[n].resist && keep > 0));
  if (o !== null){
    s.sites.forEach((n,i) => { if (SITES[n].resist === 0) s.active[i] = true; });
    const m = s.mem[o];  // sites déjà acquis par ce joueur avant : pas besoin de les ré-influencer
    if (m) s.sites.forEach((n,i) => { if (m[i]){ s.active[i] = true; s.prog[i] = Math.max(s.prog[i], SITES[n].resist); } });
  }
  s.crack = [];
}
function killGang(G, gid, why, killers){
  const g = G.gangs[gid]; if (!g) return;
  delete G.gangs[gid];
  if (!G.firstBlood){ G.firstBlood = 1; chr(G,"first",`Premier sang : ${g.kind} (${pname(G,g.owner)}) tombe ${why}`,[g.owner],g.loc); }
  else if (GANGS[g.kind].leg) chr(G,"legdead",`Le légendaire ${g.kind} (${pname(G,g.owner)}) tombe ${why}`,[g.owner],g.loc);
  {   // le flingue du mort est ramassé par le charognard du secteur (Jack Baumer)
    const w = g.items.find(x => ITEMS[x].typ === 2);
    if (w) for (const b of gl(G)) if (b.id !== g.id && b.loc === g.loc && !b.away && GANGS[b.kind].scav){
      b.items = b.items.filter(x => slotOf(x) !== "r").concat([w]);
      ev(G,"equip",`${b.kind} (${pname(G,b.owner)}) ramasse ${w}, tombé de ${g.kind} en ${sid(g.loc)}`, g.loc, [b.owner]); }
  }
  if (GANGS[g.kind].leg){ legend(G,g.kind).shun[g.owner] = G.turn + 10; legend(G,g.kind).on = false; ev(G, "level", `${g.kind} (${pname(G,g.owner)}) se retire en ${sid(g.loc)} : il ne meurt pas, il ira voir ailleurs`, g.loc, [g.owner].concat(killers||[])); if (G.dip && typeof dipOnKill === "function") dipOnKill(G, g); return; }
  const by = killers && killers.length ? " par " + killers.map(o => pname(G,o)).join(" et ") : (why ? " (" + why + ")" : "");
  ev(G, "kill", `${g.kind} (${pname(G,g.owner)}) détruit en ${sid(g.loc)}${by}`, g.loc, [g.owner].concat(killers||[]));
  if (G.dip && typeof dipOnKill === "function") dipOnKill(G, g);
}
function pname(G,p){ return (G.names && G.names[p]) || ("Overlord "+(p+1)); }

function policeHit(G, s){
  const P = G.P;
  for (const g of here(G, s.loc)) {
    let ph = Math.min(0.9, Math.max(0.1, P.police_hit[0] - P.police_hit[1]*stlEff(G,g)));
    if (g.hide) ph *= 0.6;
    if (G.r() < ph) { const d = bv(G, Math.max(0, P.police_dice - stat(G,g,"def"))); g.force -= d; if (d) ev(G,"police",`La police blesse ${g.kind} (${pname(G,g.owner)}) en ${sid(s.loc)} (−${d})`, s.loc, [g.owner]); }
  }
  for (const g of here(G, s.loc)) if (g.force <= 0) killGang(G, g.id, "police");
}
function crackdown(G, s){
  const P = G.P;
  G.stat.crackdowns++;
  s.crack = s.crack.filter(t => G.turn - t < P.crack_window).concat([G.turn]);
  ev(G,"crack",`DESCENTE DE POLICE en ${sid(s.loc)} (${s.crack.length}/${P.crack_limit} sur ${P.crack_window} tours)`, s.loc, s.owner!==null?[s.owner]:[]);
  policeHit(G, s);
  if (s.crack.length >= P.crack_limit && s.owner !== null) {
    const o = s.owner;
    setOwner(G, s, null);
    s.cops = P.cops_min + Math.floor(G.r()*(P.cops_max-P.cops_min+1));
    ev(G,"lost",`${sid(s.loc)} perdu par ${pname(G,o)} : les flics occupent le secteur (${s.cops} tours)`, s.loc, [o]);
  }
}

// ======= TOUR =======
// ordre reçu de l'extérieur (interface, sauvegarde modifiée, script) : forme et arguments vérifiés, sinon le gang reste inactif
const ORDER_KINDS = new Set(["move","hide","attack","control","influence","research","heal","chaos","snitch","equip","investigate","op"]);
function cleanOrder(G, o){
  if (!Array.isArray(o) || !ORDER_KINDS.has(o[0])) return null;
  switch (o[0]){
    case "move": return Number.isInteger(o[1]) && o[1] >= 0 && o[1] < G.sec.length ? o : null;
    case "attack": return (typeof o[1] === "number" || typeof o[1] === "string") && Object.hasOwn(G.gangs, o[1]) ? o : null;
    case "equip": case "research": return typeof o[1] === "string" && Object.hasOwn(ITEMS, o[1]) ? o : null;
    case "op": return typeof o[1] === "string" && typeof OP_KINDS !== "undefined" && Object.hasOwn(OP_KINDS, o[1]) ? o : null;
    default: return o;
  }
}
function step(G, human, AI){
  const P = G.P, n = G.n;
  G.turn++; G.events = []; G.combats = []; G.stat = G.stat || {};
  if (typeof dipEnsure === "function") dipEnsure(G);
  G.stat = {crackdowns:0, kills:0, attacks:0, captures:0, chaos_cash:0};
  const orders = {};
  for (let p=0;p<n;p++){
    if (!G.alive[p]) continue;
    orders[p] = (p === G.human && human) ? human : AI.decide(G, p);
  }
  // recrutement
  for (const p in orders){
    const od = orders[p]; const pi = +p;
    if (od.hire){
      const [slot, loc] = od.hire; const kind = G.queue[pi][slot];
      if (!GANGS[kind] || G.sec[loc]?.owner !== pi) continue;
      if (GANGS[kind].veh) continue;
      if (GANGS[kind].leg && !legendHirable(G,pi,kind)) continue;
      const gh = hireCost(G,pi,kind,loc);
      if (G.cash[pi] >= gh && hireRoom(G,pi,kind) && G.sec[loc].owner === pi && countOwner(G,loc,pi) < P.max_per_sector){
        G.cash[pi] -= gh; led(G,pi,"hire",-gh); addGang(G, pi, kind, loc); G.queue[pi][slot] = drawGang(G,pi);
        ev(G,"hire",`${pname(G,pi)} recrute ${kind} en ${sid(loc)} (−${gh})`, loc, [pi]);
        if (GANGS[kind].leg) chr(G,"leg",`${pname(G,pi)} recrute le légendaire ${kind}`,[pi],loc);
      }
    } else if (Number.isInteger(od.dismiss) && od.dismiss >= 0 && od.dismiss < G.queue[pi].length) G.queue[pi][od.dismiss] = drawGang(G,pi);
    if (Array.isArray(od.buyVeh)) buyVeh(G, pi, od.buyVeh[0], od.buyVeh[1]);
  }
  // entretien
  for (const g of gl(G)){ const u = GANGS[g.kind].upk, c = u > 0 ? u*P.upkeep_mult : u; G.cash[g.owner] -= c; led(G,g.owner,g.kind && GANGS[g.kind].veh ? "upkeep_veh" : "upkeep",-c); }
  for (const g of gl(G)) g.hide = false;
  for (const s of G.sec) s.snitch = 0;
  const gl0 = gl(G).filter(g => !g.isNew);
  for (const g of gl0) g.order = cleanOrder(G, orders[g.owner] && orders[g.owner].gangs && orders[g.owner].gangs[g.id]);
  for (const p in orders){ for (const loc of (orders[p].bribe||[])){ const s = G.sec[loc]; if (s?.owner === +p && G.cash[+p] >= bribeCost(G,s)){ const bc = bribeCost(G,s); G.cash[+p] -= bc; led(G,+p,"bribe",-bc); s.bribe += P.bribe_bonus; ev(G,"bribe",`${pname(G,+p)} arrose les flics en ${sid(loc)} (−${bc}, +${P.bribe_bonus} tolérance)`, loc, [+p]); } } }
  let og = gl0.filter(g => g.id in G.gangs && g.order);
  shuffle(G, og);
  if (G.dip) dipStepBegin(G, og, orders);
  // équipement
  for (const g of og){
    const o = g.order; if (o[0] !== "equip") continue;
    const it = o[1];
    if (G.researched[g.owner].has(it) && canUse(g,it) && !g.items.includes(it) && !slotLocked(g,it)){
      const cost = itemCost(G,g,it);
      if (G.cash[g.owner] >= cost){
        const keep = g.items.filter(x => slotOf(x) !== slotOf(it));
        { G.cash[g.owner] -= cost; led(G,g.owner,"equip",-cost); g.items = keep.concat([it]); ev(G,"equip",`${g.kind} (${pname(G,g.owner)}) équipé : ${it} (−${cost})`, g.loc, [g.owner]); }
      }
    }
  }
  for (const g of og) if (g.order[0] === "hide") g.hide = true;
  // combats
  const attacks = og.filter(g => g.order[0]==="attack" && g.id in G.gangs).map(g => [g, G.gangs[g.order[1]]]);
  // RÈGLE FIXE : les attaques et ripostes se résolvent TOUJOURS avant les déplacements (fuir ne protège pas du coup déjà porté).
  // Ne jamais déplacer ce bloc après « déplacements des survivants » ; tests/rythme.test.js le verrouille.
  const skip = (a,t,reason) => G.combats.push({loc:a.loc, att:a.id, tgt:t?.id, attName:a.kind, tgtName:t?.kind||null, attOwner:a.owner, tgtOwner:t?.owner, reason});
  const valid = attacks.filter(([a,t]) => {
    if (!t || t.owner === a.owner || t.away || a.away){ skip(a,t,"unavailable"); return false; }
    if (t.loc !== a.loc && !blindOk(G,a,t)){ skip(a,t,"outOfSector"); return false; }
    return true;
  });
  const pend = [];
  for (const [a,t] of valid){
    G.stat.attacks++;
    if (G.dip) dipIncident(G, a.owner, t.owner, "attack", a.loc);
    if (t.hide){
      const hp = Math.min(0.85, Math.max(0.15, 0.5 + 0.05*(stlEff(G,t) - bestDet(G,t.loc,a.owner))));
      if (G.r() < hp){ skip(a,{...t,kind:null},"hidden"); ev(G,"miss",`${a.kind} (${pname(G,a.owner)}) ne trouve pas ${t.kind} (${pname(G,t.owner)}) en ${sid(a.loc)}`, a.loc, [a.owner,t.owner]); continue; }
    }
    const {ai, df, nn} = strike(G,a,t);
    pend.push([t.id, bv(G,nn), a.id, nn, {atk:ai.val, w:ai.w, df, retal:false}]);
    if (dblAtk(a)) pend.push([t.id, bv(G,nn), a.id, nn, {atk:ai.val, w:ai.w, df, retal:false, second:true}]);
    const W = ai.w && ITEMS[ai.w];
    if (W && W.splash){   // explosion : tout le monde dans le secteur visé encaisse, tireur compris s'il y est
      const dm = W.splash; const hit = new Set();
      for (const x of gl(G)) if (x.loc === t.loc && x.id !== t.id && !x.away){ pend.push([x.id, dm, a.id, 0, {atk:0, w:ai.w, df:0, retal:false, splash:true}]); hit.add(x.owner); }
      if (G.dip) for (const o of hit) if (o !== a.owner && o !== t.owner) dipIncident(G, a.owner, o, "attack", a.loc);
    }
    if (W && W.chain){   // arc électrique : jusqu'à deux cibles de plus dans le secteur, sans allié ni gang caché
      const others = gl(G).filter(x => x.loc === t.loc && x.id !== t.id && x.owner !== a.owner && !x.away && !x.hide && !(G.dip && G.dip.rel[a.owner][x.owner] === "ally")).sort((x,y) => y.force - x.force);
      W.chain.forEach((_, i) => { const v = others[i]; if (!v) return; const c = strike(G,a,v,i);
        if (G.dip) dipIncident(G, a.owner, v.owner, "attack", a.loc);
        pend.push([v.id, bv(G,c.nn), a.id, c.nn, {atk:c.ai.val, w:ai.w, df:c.df, retal:false, chain:true}]); });
    }
  }
  const retal = new Set();
  for (const [tid,d,aid,,inf] of pend.slice()){
    const t = G.gangs[tid], a = G.gangs[aid]; if (!t || !a || inf.splash || t.id === a.id) continue;
    const to = t.order;
    const key = riposteAll(t) ? t.id + ":" + a.id : t.id;
    if ((!to || to[0] !== "attack") && !t.hide && a.loc === t.loc && !retal.has(key)){
      retal.add(key);
      const {ai, df, nn} = strike(G,t,a);
      pend.push([a.id, bv(G,nn), t.id, nn, {atk:ai.val, w:ai.w, df, retal:true}]);
    }
  }
  const wound = {}, dmg = {}, hitter = {}, hitters = {}, f0 = {};
  for (const g of Object.values(G.gangs)) f0[g.id] = g.force;
  const crec = [];
  for (const [tid,d,aid,nn,info] of pend){
    dmg[tid] = (dmg[tid]||0) + d;
    if (d > P.wound_death*10) wound[tid] = true; // une seule attaque qui retire plus de la moitié de la force max : mort
    if (d > 0 && G.gangs[aid] && aid !== tid){ hitter[tid] = G.gangs[aid].owner; (hitters[tid] = hitters[tid]||new Set()).add(G.gangs[aid].owner); }
    const A = G.gangs[aid], T = G.gangs[tid];
    if (A && T){ const rec = {loc:A.loc, att:aid, tgt:tid, attName:A.kind, tgtName:T.kind, attOwner:A.owner, tgtOwner:T.owner, dice:nn, dmg:d, atk:info.atk, w:info.w, force:A.force, df:info.df, retal:info.retal, second:!!info.second, chain:!!info.chain, splash:!!info.splash, far:A.loc !== T.loc, tf0:f0[tid], lvA:A.lvl||1}; G.combats.push(rec); crec.push(rec); giveXp(G, A, d); }
  }
  for (const gid in dmg){ const g = G.gangs[gid]; if (g) g.force -= dmg[gid]; }
  {   // festin : un gang qui se nourrit de ses victimes regagne 1 de Force par tour où il a porté une attaque
    const fed = new Set(); for (const [,,aid,,inf] of pend) if (!inf.retal && !inf.splash && !inf.chain && !inf.second) fed.add(aid);
    for (const aid of fed){ const g = G.gangs[aid]; if (g && GANGS[g.kind].feast && g.force > 0 && g.force < 10){ g.force = Math.min(10, g.force + 1); ev(G,"level",`${g.kind} (${pname(G,g.owner)}) se nourrit de sa victime : +1 Force`, g.loc, [g.owner]); } }
  }
  for (const rec of crec){ const T = G.gangs[rec.tgt]; rec.tf1 = T ? Math.max(0, T.force) : 0; }
  for (const gid of Object.keys(G.gangs).filter(i => G.gangs[i].force <= 0 || wound[i])){
    const g = G.gangs[gid];
    if (gid in hitter && P.loot_frac > 0){ const l = Math.floor(GANGS[g.kind].hir*P.loot_frac); G.cash[hitter[gid]] += l; led(G,hitter[gid],"loot",l); }
    for (const rec of crec) if (rec.tgt === +gid) rec.killed = true;
    for (const [tid,d,aid] of pend) if (tid === +gid && d > 0 && aid !== tid) giveXp(G, G.gangs[aid], 2);
    {   // le tueur est le gang qui a infligé le plus de dégâts à la victime : il gagne une victime, et peut-être un galon
      const dd = {}; for (const [tid,d,aid] of pend) if (tid === +gid && d > 0 && aid !== tid) dd[aid] = (dd[aid]||0) + d;
      const top = Object.keys(dd).sort((x,y) => dd[y] - dd[x])[0], K = top != null ? G.gangs[top] : null;
      if (K && GANGS[K.kind].phone && G.explored[K.owner]){   // les téléphones des victimes : leurs secteurs sont repérés
        let nn = 0; for (const s of G.sec) if (s.owner === g.owner && !G.explored[K.owner].has(s.loc)){ G.explored[K.owner].add(s.loc); nn++; }
        ev(G,"level",`${K.kind} (${pname(G,K.owner)}) fouille le téléphone de sa victime : ${nn} secteur${nn>1?"s":""} de ${pname(G,g.owner)} repéré${nn>1?"s":""}`, K.loc, [K.owner]);
      }
      if (K){ const b = galon(K); K.kills = (K.kills||0) + 1; G.killsBy = G.killsBy || {}; G.killsBy[K.owner] = (G.killsBy[K.owner]||0) + 1;
        if (galon(K) > b) ev(G,"level",`${K.kind} (${pname(G,K.owner)}) gagne son galon ${galon(K)} : vétéran, +1 Combat`, K.loc, [K.owner]); }
    }
    G.stat.kills++; killGang(G, +gid, "au combat", hitters[gid] ? [...hitters[gid]] : []);
  }
  // déplacements des survivants
  for (const g of og){
    if (g.id in G.gangs && g.order[0] === "move" && Number.isInteger(g.order[1]) && g.order[1] >= 0 && g.order[1] < TOPO.adj.length && g.order[1] !== g.loc && TOPO.dist[g.loc][g.order[1]] <= moveRange(g)) g.loc = g.order[1];
  }
  // contrôle
  const byloc = {};
  for (const g of og) if (g.id in G.gangs && g.order[0]==="control") (byloc[g.loc] = byloc[g.loc]||[]).push(g);
  for (const loc in byloc){
    const s = G.sec[loc]; if (s.cops > 0) continue;
    const A = {};
    for (const g of byloc[loc]) if (g.owner !== s.owner) A[g.owner] = (A[g.owner]||0) + g.force + P.ctr_mult*Math.max(0, stat(G,g,"ctr"));
    for (const o of Object.keys(A).sort((x,y) => A[y]-A[x])){
      let ds = 0;
      for (const h of here(G, +loc)) if (h.owner !== +o && !h.hide) ds += P.ctrl_def_mult*(h.force + P.ctr_mult*Math.max(0, stat(G,h,"ctr")));
      const dv = ctrlDef(G, s, ds);
      const e = P.ctrl_exp, a = A[o];
      const pr = Math.pow(a,e)/(Math.pow(a,e)+Math.pow(dv,e));
      if (G.r() < pr){
        const prev = s.owner;
        setOwner(G, s, +o); G.stat.captures++;
        if (G.dip && prev !== null) dipIncident(G, +o, prev, "capture", +loc);
        for (const g of byloc[loc]) if (g.owner === +o) giveXp(G, g, 3);
        ev(G,"capture",`${pname(G,+o)} prend ${sid(+loc)}${prev!==null?" à "+pname(G,prev):""} (${Math.round(pr*100)}%)`, +loc, [+o].concat(prev!==null?[prev]:[]));
        if (prev !== null && G.hq[prev] === +loc) chr(G,"hq",`${pname(G,+o)} prend le QG de ${pname(G,prev)} en ${sid(+loc)}`,[+o,prev],+loc);
        break;
      }
    }
  }
  // influence
  for (const g of og){
    if (!(g.id in G.gangs) || g.order[0] !== "influence") continue;
    const s = G.sec[g.loc], i = g.order[1];
    if (s.owner === g.owner && Number.isInteger(i) && i >= 0 && i < s.sites.length && !s.active[i]){
      const sc = bv(G, influenceDice(G,g));
      s.prog[i] += sc; giveXp(G, g, sc);
      if (s.prog[i] >= SITES[s.sites[i]].resist){ s.active[i] = true; giveXp(G, g, 2); ev(G,"site",`${pname(G,g.owner)} contrôle ${s.sites[i]} en ${sid(g.loc)}`, g.loc, [g.owner]); }
    }
  }
  // recherche
  for (const g of og){
    if (!(g.id in G.gangs) || g.order[0] !== "research") continue;
    const it = g.order[1];
    if (G.researched[g.owner].has(it) || !canResearch(G,g,it)) continue;
    const nn = researchDice(G,g);
    const sc = bv(G, nn);
    G.rprog[g.owner][it] = (G.rprog[g.owner][it]||0) + sc; giveXp(G, g, sc);
    if (G.rprog[g.owner][it] >= ITEMS[it].rc){ G.researched[g.owner].add(it); giveXp(G, g, 3); ev(G,"research",`${pname(G,g.owner)} a terminé la recherche : ${it}`, g.loc, [g.owner]); }
  }
  // soin
  for (const g of gl(G)){ const r = g.items.reduce((n,it) => n + (ITEMS[it].regen||0), 0); if (r > 0 && g.force < 10) g.force = Math.min(10, g.force + r); }
  for (const g of og) if (g.id in G.gangs && g.order[0]==="heal") g.force = Math.min(10, g.force + Math.max(0, healAmount(G,g)));
  // pouvoir médic
  if (G.hasPow) for (const m of gl(G)){
    if (GANGS[m.kind].pow !== "med") continue;
    const zone = new Set([m.loc, ...TOPO.adj[m.loc]]);
    for (const x of gl(G)) if (x !== m && x.owner === m.owner && zone.has(x.loc) && x.force < 10) x.force = Math.min(10, x.force + 1);
  }
  // chaos
  const ch = {};
  for (const g of og) if (g.id in G.gangs && g.order[0]==="chaos" && !g.hide) (ch[g.loc] = ch[g.loc]||[]).push([g.owner, bv(G, chaosDice(G,g)), g]);
  for (const g of og) if (g.id in G.gangs && g.order[0]==="snitch") G.sec[g.loc].snitch += P.snitch_malus;
  for (const loc in ch){
    const s = G.sec[loc], tot = ch[loc].reduce((a,x) => a+x[1], 0);
    if (tot > tol(G,s)) crackdown(G, s);
    else for (const [o,c,cg] of ch[loc]){
      if (c > 0) giveXp(G, cg, 1);
      const k = s.owner === o ? 1 : 0.5;
      const cash = Math.floor(c * P.class_mult[s.cls] * k * P.chaos_cash_mult);
      G.cash[o] += cash; led(G,o,"chaos",cash); G.stat.chaos_cash += cash;
      if (o === G.human) ev(G,"chaos",`Chaos en ${sid(+loc)} : +${cash} (${tot}/${tol(G,s)} de tolérance)`, +loc, [o]);
    }
  }
  for (const s of G.sec) if (s.snitch && s.cops===0 && s.owner!==null && tol(G,s) <= 0) crackdown(G, s);
  for (const s of G.sec){ if (s.cops > 0){ policeHit(G,s); s.cops--; } if (s.bribe > 0) s.bribe = Math.max(0, s.bribe - Math.max(1, Math.round(s.bribe*(G.P.bribe_decay ?? 0.12)))); }
  // revenus
  for (const s of G.sec) if (s.owner !== null){ const inc = sectorIncome(G,s,s.owner); G.cash[s.owner] += inc; led(G,s.owner,"sectors",inc); }
  if (G.hasPow) for (const g of gl(G)) if (GANGS[g.kind].pow === "rack" && G.sec[g.loc].owner === g.owner){ G.cash[g.owner] += 2; led(G,g.owner,"rack",2); }
  for (const s of G.sec) if (s.owner !== null) s.held = (s.held||0) + 1;
  levelUps(G);
  for (const g of gl(G)) g.isNew = false;
  // faillite
  for (let p=0;p<n;p++){
    if (G.cash[p] < 0){
      const mine = gl(G).filter(g => g.owner===p && g.kind!=="RIGHT HANDS");
      if (mine.length){ const w = mine.reduce((a,b) => GANGS[b.kind].upk > GANGS[a.kind].upk ? b : a); delete G.gangs[w.id]; ev(G,"broke",`${pname(G,p)} ne peut plus payer : ${w.kind} déserte`, w.loc, [p]); }
    }
  }
  for (const p of Object.keys(G.explored)) for (const g of gl(G)) if (g.owner === +p) G.explored[p].add(g.loc);
  for (const s of G.sec) if (s.owner !== null) G.explored[s.owner].add(s.loc);
  refreshVision(G);
  // élimination
  for (let p=0;p<n;p++) if (G.alive[p] && (!gl(G).some(g => g.owner===p) || sectorCount(G,p) === 0)){
    G.alive[p] = false;
    for (const g of gl(G)) if (g.owner===p) delete G.gangs[g.id];
    for (const s of G.sec) if (s.owner===p) setOwner(G, s, null);
    ev(G,"elim",`${pname(G,p)} EST ÉLIMINÉ`, G.hq[p], [p]); chr(G,"elim",`${pname(G,p)} est éliminé`,[p],G.hq[p]);
  }
  legendSync(G);
  if (G.dip) dipEnd(G);
  // clôture du grand livre du tour (les actions immédiates de la phase de commandement y sont déjà)
  { const L = G.led || Array.from({length:G.n}, () => ({in:{}, out:{}})); (G.ledHist = G.ledHist || []).push({t:G.turn, p:L.map(x => ({in:x.in||{}, out:x.out||{}}))}); if (G.ledHist.length > 150) G.ledHist.shift(); G.led = Array.from({length:G.n}, () => ({in:{}, out:{}})); }
  G.hist.push({t:G.turn, sec:Array.from({length:n},(_,p)=>sectorCount(G,p)), cash:G.cash.slice(), gangs:Array.from({length:n},(_,p)=>gangCount(G,p))});
  G.evHist.push(...G.events);
  checkVictory(G);
}

// ======= VICTOIRE / SCORES =======
function scores(G){
  const sect = Array(G.n).fill(0), sup = Array(G.n).fill(0);
  for (const s of G.sec) if (s.owner !== null){ sect[s.owner]++; sup[s.owner] += support(G,s); }
  return {sect, cash: G.cash.slice(), sup};
}
function ranks(v, alive){ // 1 = meilleur ; éliminés derniers
  return v.map((x,i) => 1 + v.filter((y,j) => (alive[j] && !alive[i]) || (alive[j]===alive[i] && y > x)).length);
}
function domRank(G){
  const sc = scores(G), a = G.alive;
  const r1 = ranks(sc.cash,a), r2 = ranks(sc.sect,a), r3 = ranks(sc.sup,a);
  return r1.map((_,i) => r1[i]+r2[i]+r3[i]);
}
function winnerByScore(G){
  const sc = scores(G); let key;
  if (G.mode === "greed") key = sc.cash;
  else if (G.mode === "accept") key = sc.sup;
  else if (G.mode === "dom") key = domRank(G).map(x => -x*1000 + 0).map((x,i) => x + sc.sect[i]);
  else key = sc.sect.map((x,i) => x*10000 + sc.cash[i]);
  let best = -1, bs = -Infinity;
  for (let p=0;p<G.n;p++) if (G.alive[p] && key[p] > bs){ bs = key[p]; best = p; }
  return best;
}
function checkVictory(G){
  if (G.over) return;
  const alive = [...Array(G.n).keys()].filter(p => G.alive[p]);
  const win = (p, why) => { G.over = {winner:p, why, turn:G.turn}; };
  if (G.human >= 0 && !G.alive[G.human]){ G.over = {winner:null, why:"Vous avez été éliminé.", turn:G.turn, lost:true}; return; }
  if (G.free) return; // partie prolongée : seule la mort du joueur y met fin
  if (!alive.length) return win(null, "Aucun Overlord en jeu.");
  if (alive.length === 1) return win(alive[0], "Dernier overlord debout.");
  const m = G.mode;
  if (m === "big40"){ for (const p of alive) if (sectorCount(G,p) >= 40) return win(p, "40 secteurs tenus."); }
  if (m === "siege"){ for (const p of alive){ if (alive.every(q => q===p || G.sec[G.hq[q]].owner === p)) return win(p, "Tous les QG rivaux sont tenus."); } }
  if (m === "elim"){ for (let p=0;p<G.n;p++){ if (G.alive[p] && !G.alive[G.target[p]]) return win(p, "La cible désignée est éliminée."); } }
  if (m === "bigman"){ const ctr = TOPO.center; const o = G.sec[ctr[0]].owner; if (o !== null && G.alive[o] && ctr.every(c => G.sec[c].owner === o)) return win(o, "Le centre-ville est à vous."); }
  if (MODES[m].timed && G.turn >= G.P.turns) return win(winnerByScore(G), "Fin du temps imparti.");
  if (G.turn >= (G.P.cap||150)) return win(winnerByScore(G), "Limite de "+(G.P.cap||150)+" tours atteinte : classement.");
}

// ======= ACTIONS IMMÉDIATES (phase de commandement) =======
const sellValue = it => Math.floor(ITEMS[it].cos / 2);
function actSell(G, p, gid, it){
  const g = G.gangs[gid]; if (!g || g.owner!==p || !g.items.includes(it) || heldLocked(g,it)) return false;
  g.items = g.items.filter(x => x!==it); G.cash[p] += sellValue(it); led(G,p,"sell",sellValue(it)); return true;
}
function actGive(G, p, from, to, it){
  const a = G.gangs[from], b = G.gangs[to];
  if (!a||!b||a.owner!==p||b.owner!==p||a.loc!==b.loc||!a.items.includes(it)||!canUse(b,it)||heldLocked(a,it)||slotLocked(b,it)) return false;
  const keep = b.items.filter(x => slotOf(x) !== slotOf(it));
  const lost = b.items.find(x => slotOf(x) === slotOf(it));   // l'objet remplacé est revendu, pas détruit en silence
  if (lost){ G.cash[p] += sellValue(lost); led(G,p,"sell",sellValue(lost)); }
  a.items = a.items.filter(x => x!==it); b.items = keep.concat([it]); return true;
}
function actEquip(G, p, gid, it){
  const g = G.gangs[gid];
  if (!g || g.owner!==p) return "Gang introuvable.";
  if (!G.researched[p].has(it)) return "Objet non recherché.";
  if (!canUse(g,it)) return "Niveau tech du gang insuffisant.";
  if (g.items.includes(it)) return "Déjà équipé.";
  if (slotLocked(g,it)) return "Emplacement verrouillé.";
  const cost = itemCost(G,g,it);
  if (G.cash[p] < cost) return "Pas assez de cash.";
  const keep = g.items.filter(x => slotOf(x) !== slotOf(it));
  G.cash[p] -= cost; led(G,p,"equip",-cost); g.items = keep.concat([it]); return null;
}
function actTerminate(G, p, gid){
  const g = G.gangs[gid]; if (!g || g.owner!==p || g.kind==="RIGHT HANDS") return false;
  delete G.gangs[gid]; return true;
}

if (typeof module !== "undefined") module.exports = {rCap, rLane, buildTopo, newGame, step, GANGS, ITEMS, SITES, scores, sectorCount, gangCount, MODES, gl};

const $ = id => document.getElementById(id);
const qs = s => document.querySelector(s);
const qsa = s => [...document.querySelectorAll(s)];

let db = JSON.parse(localStorage.getItem("cipherbox_v6")) || {
  theme: "dark",
  accent: "#2563EB",
  history: [],
  favorites: [],
  total: 0
};

const words = ["nova","shadow","river","tiger","rocket","pixel","storm","cipher","vault","neon","wolf","ocean","alpha","secure","cloud","blue","phantom","matrix","rapid","lunar"];
const chars = {
  upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lower: "abcdefghijklmnopqrstuvwxyz",
  number: "0123456789",
  symbol: "!@#$%^&*()_+-=[]{}<>?/|"
};

function save(){ localStorage.setItem("cipherbox_v6", JSON.stringify(db)); }
function toast(msg){ const t=$("toast"); t.textContent=msg; t.classList.add("show"); setTimeout(()=>t.classList.remove("show"),1800); }
function rand(arr){ return arr[Math.floor(Math.random()*arr.length)]; }
function randomString(len, pool){ let out=""; for(let i=0;i<len;i++) out += pool[Math.floor(Math.random()*pool.length)]; return out; }

function addHistory(type,value){
  if(!value) return;
  db.history.unshift({type,value,date:new Date().toLocaleString()});
  db.history = db.history.slice(0,200);
  db.total++;
  save(); renderAll();
}
function addFavorite(type,value){
  if(!value) return;
  if(db.favorites.some(x=>x.value===value)){ toast("Already in favorites"); return; }
  db.favorites.unshift({type,value,date:new Date().toLocaleString()});
  save(); renderAll(); toast("Added to favorites");
}
async function copy(value){
  if(!value) return;
  try{ await navigator.clipboard.writeText(value); toast("Copied"); }
  catch{ toast("Copy failed"); }
}

function applyTheme(){
  document.body.classList.toggle("light", db.theme==="light");
  $("themeBtn").textContent = db.theme==="light" ? "☀️" : "🌙";
  document.documentElement.style.setProperty("--accent", db.accent || "#2563EB");
}
$("themeBtn").onclick=()=>{ db.theme = db.theme==="dark"?"light":"dark"; save(); applyTheme(); toast("Theme updated"); };

function page(id){
  qsa(".page").forEach(p=>p.classList.remove("active"));
  qsa(".nav-btn").forEach(b=>b.classList.toggle("active", b.dataset.page===id));
  $(id).classList.add("active");
  const titles = {home:["Home","Welcome back, Ricadi 👋"],generator:["Generate","Create secure keys fast"],security:["Security","Analyze and convert safely"],history:["History","Search saved activity"],favorites:["Favorites","Your pinned outputs"],settings:["Settings","Customize CipherBox"]};
  $("pageTitle").textContent = titles[id][0];
  $("pageSub").textContent = titles[id][1];
}
qsa(".nav-btn").forEach(b=>b.onclick=()=>page(b.dataset.page));
qsa("[data-jump]").forEach(b=>b.onclick=()=>page(b.dataset.jump));

function strengthScore(p){
  let s=0;
  if(p.length>=8)s++; if(p.length>=12)s++; if(p.length>=18)s++;
  if(/[A-Z]/.test(p))s++; if(/[a-z]/.test(p))s++; if(/[0-9]/.test(p))s++; if(/[^A-Za-z0-9]/.test(p))s++;
  return s;
}
function setStrength(p){
  const s=strengthScore(p);
  const pct = Math.min(100, Math.round((s/7)*100));
  $("strengthBar").style.width = pct+"%";
  $("strengthBar").style.background = s<=3 ? "#ef4444" : s<=5 ? "#f59e0b" : "#22c55e";
  $("strengthText").textContent = s<=3 ? "Strength: Weak" : s<=5 ? "Strength: Medium" : "Strength: Strong";
}
function makePassword(){
  let pool="";
  if($("useUpper").checked) pool += chars.upper;
  if($("useLower").checked) pool += chars.lower;
  if($("useNumber").checked) pool += chars.number;
  if($("useSymbol").checked) pool += chars.symbol;
  if(!pool){ $("passwordOutput").value="Select at least one option"; return; }
  const p=randomString(Number($("passwordLength").value), pool);
  $("passwordOutput").value=p; setStrength(p); addHistory("Password",p);
}
$("passwordLength").oninput=()=> $("lengthText").textContent=$("passwordLength").value;
$("generatePassword").onclick=makePassword;
$("copyPassword").onclick=()=>copy($("passwordOutput").value);
$("favoritePassword").onclick=()=>addFavorite("Password",$("passwordOutput").value);

function quick(type,value){ $("quickOutput").value=value; addHistory(type,value); toast(type+" generated"); }
$("generatePin").onclick=()=>quick("PIN", randomString(6, chars.number));
$("generatePassphrase").onclick=()=>quick("Passphrase", `${rand(words)}-${rand(words)}-${rand(words)}-${rand(words)}-${Math.floor(10+Math.random()*90)}`);
$("generateApi").onclick=()=>quick("API Key", "cbx_"+randomString(48, chars.upper+chars.lower+chars.number));
$("generateUuid").onclick=()=>quick("UUID", crypto.randomUUID ? crypto.randomUUID() : randomString(8,chars.lower+chars.number)+"-"+randomString(4,chars.lower+chars.number)+"-"+randomString(4,chars.lower+chars.number)+"-"+randomString(12,chars.lower+chars.number));
$("generateWifi").onclick=()=>quick("Wi‑Fi Password", randomString(20, chars.upper+chars.lower+chars.number+chars.symbol));
$("generateUsername").onclick=()=>quick("Username", `${rand(words)}_${rand(words)}${Math.floor(Math.random()*999)}`);
$("generateEmail").onclick=()=>quick("Email", `${rand(words)}${Math.floor(Math.random()*9999)}@example.com`);
$("generateGamer").onclick=()=>quick("Gamer Name", `${rand(words)}${rand(words)}X${Math.floor(Math.random()*99)}`);
$("copyQuick").onclick=()=>copy($("quickOutput").value);

$("analyzeBtn").onclick=()=>{
  const v=$("analyzeInput").value.trim();
  if(!v){ $("analyzeResult").textContent="Paste a password first."; return; }
  const s=strengthScore(v);
  const crack = s<=3 ? "Fast to crack" : s<=5 ? "Moderate protection" : "Strong protection";
  $("analyzeResult").innerHTML = `<b>${s<=3?"Weak":s<=5?"Medium":"Strong"}</b><br>Length: ${v.length}<br>Score: ${s}/7<br>${crack}`;
  addHistory("Analyzer", v);
};
async function digest(text, algo){
  const data = new TextEncoder().encode(text);
  const buf = await crypto.subtle.digest(algo, data);
  return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,"0")).join("");
}
$("sha256Btn").onclick=async()=>{ const v=$("hashInput").value.trim(); if(!v)return; const h=await digest(v,"SHA-256"); $("hashOutput").textContent=h; addHistory("SHA‑256",h); };
$("sha512Btn").onclick=async()=>{ const v=$("hashInput").value.trim(); if(!v)return; const h=await digest(v,"SHA-512"); $("hashOutput").textContent=h; addHistory("SHA‑512",h); };
$("encodeBtn").onclick=()=>{ const v=$("baseInput").value; if(!v)return; const o=btoa(unescape(encodeURIComponent(v))); $("baseOutput").textContent=o; addHistory("Base64 Encode",o); };
$("decodeBtn").onclick=()=>{ try{ const o=decodeURIComponent(escape(atob($("baseInput").value))); $("baseOutput").textContent=o; addHistory("Base64 Decode",o); }catch{ $("baseOutput").textContent="Invalid Base64"; } };
$("qrBtn").onclick=()=>{ const v=$("qrInput").value.trim(); if(!v)return; $("qrOutput").innerHTML=`<img src="https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodeURIComponent(v)}" alt="QR">`; addHistory("QR Code",v); };

function renderHistory(filter=""){
  const list = db.history.filter(x=>(x.type+" "+x.value).toLowerCase().includes(filter.toLowerCase()));
  $("historyList").innerHTML = list.length ? list.map((x,i)=>`<li><div class="li-top"><b>${x.type}</b><button onclick="copy(db.history[${i}].value)">Copy</button></div><small>${x.date}</small><br>${escapeHtml(x.value)}</li>`).join("") : "<li>No history yet</li>";
  $("recentList").innerHTML = db.history.slice(0,5).map(x=>`<li><b>${x.type}</b><br><small>${x.date}</small><br>${escapeHtml(x.value)}</li>`).join("") || "<li>No recent activity</li>";
}
function renderFavorites(filter=""){
  const list = db.favorites.filter(x=>(x.type+" "+x.value).toLowerCase().includes(filter.toLowerCase()));
  $("favoriteList").innerHTML = list.length ? list.map((x,i)=>`<li><div class="li-top"><b>${x.type}</b><button onclick="removeFavorite(${i})">Remove</button></div><small>${x.date}</small><br>${escapeHtml(x.value)}</li>`).join("") : "<li>No favorites yet</li>";
}
function removeFavorite(i){ db.favorites.splice(i,1); save(); renderAll(); toast("Favorite removed"); }
function escapeHtml(s){ return String(s).replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#039;"}[m])); }

$("historySearch").oninput=()=>renderHistory($("historySearch").value);
$("favoriteSearch").oninput=()=>renderFavorites($("favoriteSearch").value);

let pendingAction=null;
function confirmBox(title,text,action){ $("modalTitle").textContent=title; $("modalText").textContent=text; pendingAction=action; $("confirmModal").classList.add("show"); }
$("modalCancel").onclick=()=> $("confirmModal").classList.remove("show");
$("modalDelete").onclick=()=>{ $("confirmModal").classList.remove("show"); if(pendingAction) pendingAction(); pendingAction=null; };
$("clearHistory").onclick=()=>confirmBox("Delete History","Delete all saved activity? This cannot be undone.",()=>{db.history=[];save();renderAll();toast("History deleted");});
$("resetApp").onclick=()=>confirmBox("Reset CipherBox","Delete all local data and restore defaults?",()=>{localStorage.removeItem("cipherbox_v6"); location.reload();});

function download(name, data){ const blob=new Blob([data],{type:"application/json"}); const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=name; a.click(); URL.revokeObjectURL(a.href); }
$("exportHistory").onclick=()=>download("cipherbox-history.json", JSON.stringify(db.history,null,2));
$("exportBackup").onclick=()=>download("cipherbox-backup.json", JSON.stringify(db,null,2));
$("importBackup").onclick=()=> $("importFile").click();
$("importFile").onchange=e=>{ const f=e.target.files[0]; if(!f)return; const r=new FileReader(); r.onload=()=>{ try{ db=JSON.parse(r.result); save(); renderAll(); toast("Backup imported"); }catch{ toast("Invalid backup"); } }; r.readAsText(f); };

qsa(".accent").forEach(b=>b.onclick=()=>{ db.accent=b.dataset.accent; save(); applyTheme(); toast("Accent updated"); });
$("fab").onclick=()=> $("fabMenu").classList.toggle("show");
qsa("#fabMenu button").forEach(b=>b.onclick=()=>{ $("fabMenu").classList.remove("show"); if(b.dataset.action==="password"){page("generator");makePassword();} if(b.dataset.action==="uuid"){page("generator");$("generateUuid").click();} if(b.dataset.action==="qr"){page("security");$("qrInput").focus();} if(b.dataset.action==="hash"){page("security");$("hashInput").focus();} });

function renderAll(){
  $("totalCount").textContent=db.total;
  $("favoriteCount").textContent=db.favorites.length;
  $("historyCount").textContent=db.history.length;
  renderHistory($("historySearch")?.value||"");
  renderFavorites($("favoriteSearch")?.value||"");
}
setTimeout(()=>$("splash").classList.add("hide"),900);
applyTheme(); renderAll(); makePassword();

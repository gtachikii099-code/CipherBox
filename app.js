const $ = id => document.getElementById(id);
const $$ = sel => document.querySelectorAll(sel);

let db = JSON.parse(localStorage.getItem('cipherbox_v6')) || {
  theme: 'dark', total: 0, history: [], favorites: []
};
let pendingAction = null;

const words = ['nova','shadow','tiger','wolf','pixel','storm','rocket','cipher','blue','ghost','river','king','cloud','matrix','alpha','dragon','cyber','lock','vault','swift'];
const domains = ['gmail.com','outlook.com','icloud.com','proton.me','yahoo.com'];

function save(){ localStorage.setItem('cipherbox_v6', JSON.stringify(db)); }
function rnd(arr){ return arr[Math.floor(Math.random()*arr.length)]; }
function toast(msg='Done'){ const t=$('toast'); t.textContent=msg; t.classList.add('show'); setTimeout(()=>t.classList.remove('show'),1700); }
function copy(text){ if(!text) return; navigator.clipboard.writeText(text).then(()=>toast('Copied')).catch(()=>toast('Copy failed')); }
function addHistory(type,value){ if(!value) return; db.history.unshift({type,value,date:new Date().toLocaleString()}); if(db.history.length>200) db.history.pop(); db.total++; save(); renderAll(); }
function addFavorite(type,value){ if(!value) return; if(db.favorites.some(x=>x.value===value)){toast('Already favorite');return;} db.favorites.unshift({type,value,date:new Date().toLocaleString()}); save(); renderAll(); toast('Added to favorites'); }

function openPage(id){
  $$('.screen').forEach(s=>s.classList.remove('active'));
  $$('.tab').forEach(t=>t.classList.remove('active'));
  $(id).classList.add('active');
  const tab=document.querySelector(`.tab[data-page="${id}"]`); if(tab) tab.classList.add('active');
  const titles={home:['CipherBox','Secure Everything. Simply.'],generate:['Generate','Create strong secrets'],security:['Security','Analyze and encode'],smart:['Smart Tools','Names and emails'],history:['History','Saved activity'],favorites:['Favorites','Saved important items'],settings:['Settings','Customize CipherBox']};
  $('pageTitle').textContent=titles[id]?.[0]||'CipherBox'; $('pageSub').textContent=titles[id]?.[1]||'';
  window.scrollTo({top:0,behavior:'smooth'});
}

$$('[data-open]').forEach(b=>b.onclick=()=>openPage(b.dataset.open));
$$('.tab').forEach(b=>b.onclick=()=>openPage(b.dataset.page));
$('themeBtn').onclick=()=>{ db.theme=db.theme==='dark'?'light':'dark'; save(); applyTheme(); toast('Theme updated'); };
function applyTheme(){ document.body.classList.toggle('light',db.theme==='light'); $('themeBtn').textContent=db.theme==='light'?'☀️':'🌙'; }

function strength(pass){
  let score=0; if(pass.length>=8)score++; if(pass.length>=12)score++; if(/[A-Z]/.test(pass))score++; if(/[a-z]/.test(pass))score++; if(/[0-9]/.test(pass))score++; if(/[^A-Za-z0-9]/.test(pass))score++;
  const bar=$('strengthBar'), txt=$('strengthText');
  if(score<=2){bar.style.width='30%';bar.style.background='#ef4444';txt.textContent='Strength: Weak';}
  else if(score<=4){bar.style.width='65%';bar.style.background='#f59e0b';txt.textContent='Strength: Medium';}
  else{bar.style.width='100%';bar.style.background='#22c55e';txt.textContent='Strength: Strong';}
  return score;
}
function genPassword(){
  const sets=[['upper','ABCDEFGHIJKLMNOPQRSTUVWXYZ'],['lower','abcdefghijklmnopqrstuvwxyz'],['nums','0123456789'],['syms','!@#$%^&*()_+-=[]{}<>?/|']];
  let chars=''; sets.forEach(([id,set])=>{ if($(id).checked) chars+=set; });
  if(!chars){$('passwordOutput').value='Select one option';return;}
  let out=''; for(let i=0;i<+$('lengthRange').value;i++) out+=chars[Math.floor(Math.random()*chars.length)];
  $('passwordOutput').value=out; strength(out); addHistory('Password',out);
}
$('lengthRange').oninput=()=> $('lengthValue').textContent=$('lengthRange').value;
$('genPassword').onclick=genPassword; $('copyPassword').onclick=()=>copy($('passwordOutput').value); $('favPassword').onclick=()=>addFavorite('Password',$('passwordOutput').value);
$$('[data-pin]').forEach(b=>b.onclick=()=>{let pin=''; for(let i=0;i<+b.dataset.pin;i++) pin+=Math.floor(Math.random()*10); $('pinOutput').value=pin; addHistory('PIN',pin);});
$('genPhrase').onclick=()=>{const v=`${rnd(words)}-${rnd(words)}-${rnd(words)}-${rnd(words)}-${Math.floor(10+Math.random()*90)}`; $('phraseOutput').value=v; addHistory('Passphrase',v);};
$('genApi').onclick=()=>{const c='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'; let v='cbx_'; for(let i=0;i<48;i++) v+=c[Math.floor(Math.random()*c.length)]; $('apiOutput').value=v; addHistory('API Key',v);};
$('genUuid').onclick=()=>{const v=crypto.randomUUID(); $('uuidOutput').value=v; addHistory('UUID',v);};

$('analyzeBtn').onclick=()=>{const v=$('analyzeInput').value.trim(); if(!v){$('analyzeResult').textContent='Enter a password first.';return;} const s=strength(v); $('analyzeResult').textContent=s<=2?'Weak: use more length, numbers, symbols.':s<=4?'Medium: good, but can be stronger.':'Strong: this password looks secure.'; addHistory('Analyzer',v);};
$('hashBtn').onclick=async()=>{const v=$('hashInput').value.trim(); if(!v)return $('hashOutput').textContent='Enter text first.'; const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)); const h=[...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join(''); $('hashOutput').textContent=h; addHistory('SHA-256',h);};
$('encodeBtn').onclick=()=>{try{const v=btoa($('baseInput').value); $('baseOutput').textContent=v; addHistory('Base64 Encode',v);}catch{$('baseOutput').textContent='Encode failed';}};
$('decodeBtn').onclick=()=>{try{const v=atob($('baseInput').value); $('baseOutput').textContent=v; addHistory('Base64 Decode',v);}catch{$('baseOutput').textContent='Invalid Base64';}};
$('qrBtn').onclick=()=>{const v=$('qrInput').value.trim(); if(!v)return $('qrOutput').innerHTML='<p>Enter text first.</p>'; $('qrOutput').innerHTML=`<img src="https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(v)}" alt="QR">`; addHistory('QR Code',v);};

$('genUsername').onclick=()=>{const v=`${rnd(words)}_${rnd(words)}${Math.floor(Math.random()*999)}`; $('usernameOutput').value=v; addHistory('Username',v);};
$('genEmail').onclick=()=>{const v=`${rnd(words)}${Math.floor(Math.random()*9999)}@${rnd(domains)}`; $('emailOutput').value=v; addHistory('Email',v);};
$('genGamer').onclick=()=>{const v=`${rnd(['Xx','Pro','Dark','Lil','King'])}${rnd(words)}${Math.floor(Math.random()*99)}`; $('gamerOutput').value=v; addHistory('Gamer Name',v);};
$('genCompany').onclick=()=>{const v=`${rnd(words)} ${rnd(['Labs','Systems','Security','Studio','Works','Tech'])}`.replace(/\b\w/g,c=>c.toUpperCase()); $('companyOutput').value=v; addHistory('Company Name',v);};

function renderHistory(filter=''){
  const list=db.history.filter(x=>(x.type+x.value).toLowerCase().includes(filter.toLowerCase()));
  $('historyList').innerHTML=list.length?list.map((x,i)=>`<li><strong>${x.type}</strong><br>${escapeHtml(x.value)}<br><small>${x.date}</small><div class="item-actions"><button onclick="copy(db.history[${i}].value)">Copy</button><button onclick="addFavorite('${escapeAttr(x.type)}', db.history[${i}].value)">⭐</button></div></li>`).join(''):'<li>No history yet.</li>';
  $('recentList').innerHTML=db.history.slice(0,5).map(x=>`<li><strong>${x.type}</strong><br><small>${x.date}</small></li>`).join('') || '<li>No activity yet.</li>';
}
function renderFavorites(){
  $('favoriteList').innerHTML=db.favorites.length?db.favorites.map((x,i)=>`<li><strong>${x.type}</strong><br>${escapeHtml(x.value)}<br><small>${x.date}</small><div class="item-actions"><button onclick="copy(db.favorites[${i}].value)">Copy</button><button class="danger" onclick="removeFav(${i})">Remove</button></div></li>`).join(''):'<li>No favorites yet.</li>';
}
function removeFav(i){db.favorites.splice(i,1);save();renderAll();toast('Removed');}
$('searchHistory').oninput=()=>renderHistory($('searchHistory').value);

function showConfirm(title,text,action){$('modalTitle').textContent=title;$('modalText').textContent=text;pendingAction=action;$('confirmModal').classList.add('show');}
$('modalCancel').onclick=()=>$('confirmModal').classList.remove('show');
$('modalConfirm').onclick=()=>{if(pendingAction)pendingAction();$('confirmModal').classList.remove('show');};
$('clearHistory').onclick=()=>showConfirm('Delete History','Are you sure you want to permanently delete all saved history?',()=>{db.history=[];save();renderAll();toast('History deleted');});
$('resetBtn').onclick=()=>showConfirm('Reset CipherBox','This will delete history, favorites, and settings.',()=>{db={theme:'dark',total:0,history:[],favorites:[]};save();applyTheme();renderAll();toast('App reset');});
$('exportBtn').onclick=()=>{const blob=new Blob([JSON.stringify(db,null,2)],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='cipherbox-backup.json'; a.click(); URL.revokeObjectURL(a.href); toast('Backup exported');};
$('importFile').onchange=e=>{const f=e.target.files[0]; if(!f)return; const r=new FileReader(); r.onload=()=>{try{db=JSON.parse(r.result);save();applyTheme();renderAll();toast('Backup imported');}catch{toast('Invalid backup');}}; r.readAsText(f);};

$('fab').onclick=()=>$('actionSheet').classList.add('show'); $('actionSheet').onclick=e=>{if(e.target.id==='actionSheet')$('actionSheet').classList.remove('show');};
$$('[data-quick]').forEach(b=>b.onclick=()=>{ $('actionSheet').classList.remove('show'); const q=b.dataset.quick; if(q==='password'){openPage('generate'); genPassword();} if(q==='uuid'){openPage('generate'); $('genUuid').click();} if(q==='qr'){openPage('security'); $('qrInput').focus();} if(q==='history')openPage('history'); });

function renderStats(){ $('totalCount').textContent=db.total; $('favCount').textContent=db.favorites.length; $('historyCount').textContent=db.history.length; }
function renderAll(){renderStats();renderHistory($('searchHistory')?.value||'');renderFavorites();}
function escapeHtml(s){return String(s).replace(/[&<>'"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[m]));}
function escapeAttr(s){return String(s).replace(/'/g,"\\'");}

applyTheme(); renderAll(); genPassword(); toast('CipherBox Ready');

/* ChatBox. Copyright (c) 2026 [Alex]. All rights reserved.
   Not licensed for copying, hosting or redistribution. See LICENSE. */

const FB_CFG={apiKey:"AIzaSyDpq2UamrdX7GnsN563X-hkeb9wStWSlMs",authDomain:"chatbox-9d185.firebaseapp.com",projectId:"chatbox-9d185",storageBucket:"chatbox-9d185.firebasestorage.app",messagingSenderId:"1047428105896",appId:"1:1047428105896:web:6d94ea82627a300a05249d"};
const $=id=>document.getElementById(id);
const views=['home','createView','joinView','chatView'];
const show=v=>views.forEach(x=>$(x).classList.toggle('hide',x!==v));
let GROUP='minor';const myGroup=()=>GROUP;
const TAGS={'Pc27rI0M3MPftFkTMDTtyb7RBQk2':['Owner','owner'],'QQxgpgFLnbSgvVdhpkWw3f0KWxE2':['Owner','owner'],'gHfdQxrPWBVeziaG04P0TX8pm6k2':['Beta tester','beta']};
const OWNER_UIDS=new Set(['Pc27rI0M3MPftFkTMDTtyb7RBQk2','QQxgpgFLnbSgvVdhpkWw3f0KWxE2']);
const isOwner=uid=>OWNER_UIDS.has(uid);
const tagEl=uid=>{const t=TAGS[uid];if(!t)return null;const s=document.createElement('span');s.className='tag '+t[1];s.textContent=t[0];return s};
const KICK_MS=3600000; /* a kick lasts one hour */
const kickedNow=(d,u)=>!!(d&&d.kicks&&Number(d.kicks[u])>Date.now());
const CAP=4,GL={minor:'Under 18',adult:'18+'};
const PUBLIC_MINOR=false; /* keep false: under 18 users never get an open room with strangers */
const clean=s=>s.trim().toLowerCase().replace(/[^a-z0-9-]/g,'');
const rnd=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>'abcdefghjkmnpqrstuvwxyz23456789'[b%31]).join('');
const okEmail=e=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);
const fmt=l=>l.startsWith('it ')?l:'it looks like it shares '+l;
/* ---------- automod ---------- */
const NUMW='(zero|oh|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty)';
const RULES=[
 ['age',[/\b(i\s*am|i'?m|im|am)\s+(only\s+|just\s+)?\d{1,2}\s*(y\/?o|yo|yrs?|years?[\s-]*old)\b/i,/\b\d{1,2}\s*(y\/?o|yo|yrs?\s*old|years?[\s-]*old)\b/i,/\b(i\s*am|i'?m|im)\s+(only\s+|just\s+)?\d{1,2}\s*[.!,]?\s*$/i,/\b(my\s+age\s+is|age\s*[:=]\s*\d|turning\s+\d{1,2}|just\s+turned\s+\d{1,2})/i,new RegExp("\\b(i\\s*am|i'?m|im)\\s+(only\\s+|just\\s+)?"+NUMW+"[\\s-]*(\\w+\\s+)?(years?[\\s-]*old|y\\/?o)\\b","i"),/\b(born\s+(in|on)\s+(19|20)\d\d|my\s+birthday\s+is|my\s+dob|date\s+of\s+birth)\b/i,/\b(i'?m|i\s*am|im)\s+in\s+(the\s+)?\w+\s+grade\b|\bgrade\s+\d{1,2}\b/i],'their age or birthday'],
 ['location',[/\b(i\s+live\s+(in|at|on|near)|i'?m\s+from|i\s*am\s+from|im\s+from|i\s+stay\s+(in|at)|i\s+reside|my\s+(address|zip|zipcode|city|town|state|street|neighborhood|house)\b|my\s+school\s+is|i\s+go\s+to\s+.{0,30}(school|academy|college|university|high))/i,/\b\d{1,5}\s+(\w+\s+){1,3}(street|st|avenue|ave|road|rd|lane|ln|drive|dr|court|ct|blvd|boulevard|way|circle|cir|terrace|place|pl)\b\.?/i,/\b\d{5}(-\d{4})?\b(?=\s*$|\s+[A-Z]{2}\b)/,/\b(near|by)\s+(my|the)\s+(school|house|home)\b/i],'a location or address'],
 ['phone',[/(?:\+?\d[\s().\-]*){10,}/,new RegExp("\\b"+NUMW+"(\\W+"+NUMW+"){6,}\\b","i")],'a phone number'],
 ['email',[/[^\s@]+@[^\s@]+\.[a-z]{2,}/i,/\w@\w/,/(\bat|@)\s*(gmail|googlemail|yahoo|hotmail|outlook|icloud|aol|proton(mail)?|live|msn|me)\b/i,/\b(gmail|googlemail|yahoo|hotmail|outlook|icloud|aol|protonmail)\s*(\.|dot|\(dot\)|com\b)/i,/\w+atgmail|\w+atyahoo|\w+athotmail|\w+atoutlook|\w+aticloud/i,/\b\w+\s*(\(at\)|\[at\]|\sat\s)\s*\w+\s*(\(dot\)|\[dot\]|\sdot\s)\s*(com|net|org|edu|io)\b/i],'an email address'],
 ['social',[/@[a-z0-9_.]{3,}/i,/\b(snap(chat)?|insta(gram)?|tiktok|discord|kik|whatsapp|telegram|facebook|fb|twitter|roblox|steam)\b[^.\n]{0,20}(is|:|=|-|@)\s*\S+/i],'a social media username'],
 ['ids',[/\b\d{3}[-\s]?\d{2}[-\s]?\d{4}\b/,/\b(?:\d[ -]?){13,19}\b/,/\b(password|passcode|pin)\s*(is|:|=)\s*\S+/i],'private ID, card or password details'],
];
function automod(text){
 const flat=text.replace(/[\u200b-\u200f\u2060]/g,'');
 for(const [,res,label] of RULES) for(const r of res) if(r.test(flat)) return label;
 return null;
}
/* stricter rules, used in under 18 rooms */
const STRICT=[
 ['it contains a link',[/https?:\/\//i,/\bwww\./i,/\b[a-z0-9-]+\.(com|net|org|io|gg|co|me|tv|ly|xyz|app|dev|edu|gov)\b/i,/discord\.gg|bit\.ly|tinyurl/i]],
 ['it asks to move the chat somewhere else',[/\b(add|dm|text|call|message|msg)\s+me\b/i,/\bhit\s+me\s+up\b/i,/\bmy\s+(number|snap|insta|discord|kik|tiktok|telegram|whatsapp)\b/i,/\bwhat'?s?\s+(is\s+)?your\s+(number|snap|insta|discord|kik|tiktok|address|school)\b/i,/\bgive\s+me\s+your\b/i,/\bprivate\s+chat\b/i,/\bvideo\s*call\b/i,/\bfacetime\b/i]],
 ['it asks to keep a secret',[/\b(keep|our)\s+(this|it|that)?\s*(a\s+)?secret\b/i,/\bdon'?t\s+tell\s+(your\s+)?(mom|dad|mum|parents?|anyone|anybody|teacher)\b/i,/\bdelete\s+(this|the)\s+(chat|messages?)\b/i,/\b(secret\s+between\s+us|just\s+between\s+us)\b/i]],
 ['it asks to meet up or for personal details',[/\b(meet|meeting)\s+(up|me|you|irl)\b/i,/\bmeet\s+in\s+person\b/i,/\bcome\s+(over|to\s+my)\b/i,/\bare\s+you\s+(home\s+)?alone\b/i,/\bhow\s+old\s+are\s+you\b/i,/\bwhat'?s?\s+your\s+age\b/i,/\ba\/s\/l\b|\basl\b/i,/\bwhere\s+do\s+you\s+live\b/i,/\bsend\s+(me\s+)?(a\s+)?(pic|pics|photo|photos|selfie|nudes?)\b/i,/\bwhat\s+are\s+you\s+wearing\b/i]],
];
const BAD=/\b(f+u+c*k+\w*|sh+i+t+\w*|bitch\w*|ass|asses|asshole\w*|dickhead|cunt\w*|bastard\w*|slut\w*|whore\w*|nigg\w*|fagg?\w*|retard\w*|porn\w*|sex|sexy|nude\w*|naked|horny|kys|kill\s+yourself|rape\w*|pussy|penis|vagina|boob\w*)\b/;
const norm=t=>t.toLowerCase().replace(/[@4]/g,'a').replace(/3/g,'e').replace(/[1!|]/g,'i').replace(/0/g,'o').replace(/[$5]/g,'s').replace(/[^a-z\s]/g,'').replace(/(.)\1{2,}/g,'$1$1');
function strictMod(text){
 const flat=text.replace(/[\u200b-\u200f\u2060]/g,'');
 for(const [label,res] of STRICT) for(const r of res) if(r.test(flat)) return label;
 const joined=flat.replace(/\b(?:[a-z0-9][\s.\-_]){2,}[a-z0-9]\b/gi,m=>m.replace(/[\s.\-_]/g,''));
 if(BAD.test(norm(flat))||BAD.test(norm(joined))||BAD.test(flat.toLowerCase())) return 'it uses inappropriate language';
 return null;
}
const modReason=t=>automod(t)||(myGroup()==='minor'?strictMod(t):null);
function badName(n,email){
 const raw=n.toLowerCase(),x=raw.replace(/[^a-z0-9@.]/g,'');
 if(email){const e=email.toLowerCase();if(x===e||x===e.split('@')[0]||x.includes(e)||x.includes(e.split('@')[0])&&e.split('@')[0].length>=5)return true}
 if(/@/.test(raw)||/\w\.\w/.test(raw))return true;
 if(/(gmail|googlemail|yahoo|hotmail|outlook|icloud|aol|protonmail|msn)/.test(x))return true;
 if(/\w+(at|@)\w*\.(c|co|com|net|org|edu|io|me)\b/.test(x)||/(dotcom|dotnet|dotorg)/.test(x))return true;
 if(/(19[3-9]\d|20[0-2]\d)/.test(x))return true;
 if(/\d{5,}/.test(x))return true;
 return !!automod(n)||(BAD.test(norm(n)));
}

const TK=['bg','surf','soft','soft2','line','line2','ink','acc','pri','prih','onpri','mut','mut2','mut3','dis','err','okc'];
const T=(id,name,dark,a)=>({id,name,dark,v:Object.fromEntries(TK.map((k,i)=>[k,a[i]]))});
//        bg        surf      soft      soft2     line      line2     ink       acc       pri       prih      onpri  mut       mut2      mut3      dis       err       okc
const THEMES=[
 {id:'original',name:'Original',dark:false,v:{}},
 T('purple-black','Purple & Black',true, ['#0b0912','#15101f','#1d1730','#261d3d','#33284f','#4a3a78','#f1ecff','#b794ff','#7c3aed','#6d28d9','#ffffff','#c4b8e6','#ab9ed0','#9486bb','#3a3050','#ff9a9a','#6ee7a0']),
 T('red-green','Red & Green',false,      ['#eef7ef','#ffffff','#f5fbf6','#e3f2e6','#cfe6d4','#a9d3b1','#1b2e20','#1b7a3a','#c62828','#a61f1f','#ffffff','#3b6a47','#4f7a5a','#5c8567','#cfe3d3','#c0262d','#12804a']),
 T('forest','Forest',false,              ['#e9f5ee','#ffffff','#f3faf6','#dff0e6','#cbe5d4','#a3cdb4','#11301f','#1f7a4d','#1f7a4d','#17603c','#ffffff','#2f6a4a','#467a5d','#5c8a72','#c9e0d2','#c0262d','#12804a']),
 T('sunset','Sunset',false,              ['#fff1e8','#ffffff','#fff8f3','#ffe6d6','#fbd8c3','#f1b999','#3a1c10','#c2410c','#d9480f','#b83b0a','#ffffff','#8a4a2e','#9a5a3e','#a8694b','#f0d6c6','#b42318','#12804a']),
 T('ocean','Ocean',false,                ['#e6f6f7','#ffffff','#f1fafb','#d9f0f2','#c3e5e8','#9fd2d7','#0c3338','#0e7c86','#0e7c86','#0a6169','#ffffff','#2d6a71','#437d84','#5a8e94','#c3e3e6','#c0262d','#12804a']),
 T('bubblegum','Bubblegum',false,        ['#ffeef5','#ffffff','#fff7fa','#ffe0ec','#fbcfe0','#f2a9c6','#3d1228','#c2255c','#c2255c','#a21c4b','#ffffff','#8c3a5e','#9d4f70','#ad6584','#f3d0de','#b42318','#12804a']),
 T('lavender','Lavender',false,          ['#f2eeff','#ffffff','#f8f5ff','#e9e2ff','#ddd3fa','#c3b4f0','#25164d','#6d4ad8','#6d4ad8','#5738b8','#ffffff','#5a4a94','#6d5ca6','#8173b4','#dcd3f5','#c0262d','#12804a']),
 T('black-white','Black & White',true,   ['#0c0c0d','#17171a','#1f1f23','#2a2a2f','#34343b','#4a4a52','#f2f2f2','#e6e6e6','#f2f2f2','#d8d8d8','#111111','#bdbdc4','#a5a5ad','#8e8e97','#3a3a41','#ff9a9a','#6ee7a0']),
 T('midnight','Midnight',true,           ['#080e20','#101934','#162145','#1d2b57','#2a3a72','#3b4f94','#e8edff','#9db0ff','#4a63e7','#3a52d1','#ffffff','#aab7e8','#94a3d9','#8393c9','#2c3a6b','#ff9a9a','#6ee7a0']),
 T('crimson-black','Crimson & Black',true,['#0e0808','#1a1010','#241616','#2f1c1c','#432727','#5c3636','#fbeaea','#ff8a8a','#c62828','#a61f1f','#ffffff','#e0b4b4','#c99a9a','#b58383','#3d2525','#ffb3b3','#6ee7a0']),
];
function hx(c){return [1,3,5].map(i=>parseInt(c.slice(i,i+2),16))}
function toHex(a){return '#'+a.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('')}
function mix(a,b,t){const x=hx(a),y=hx(b);return toHex(x.map((v,i)=>v+(y[i]-v)*t))}
function lum(c){const [r,g,b]=hx(c).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*r+.7152*g+.0722*b}
function ratio(a,b){const l1=lum(a),l2=lum(b);return (Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05)}
function applyTheme(id,save){
 let t;try{t=id==='custom'?customTheme():(THEMES.find(x=>x.id===id)||THEMES[0])}catch(e){t=THEMES[0]}
 const r=document.documentElement.style;
 TK.forEach(k=>r.removeProperty('--'+k));
 TK.forEach(k=>{if(t.v[k])r.setProperty('--'+k,t.v[k])});
 r.colorScheme=t.dark?'dark':'light';
 const nm=document.getElementById('themeName');if(nm)nm.textContent=t.name;
 document.querySelectorAll('.sw').forEach(b=>{const on=b.dataset.id===t.id;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
 if(save){try{localStorage.setItem('tw-theme',t.id)}catch(e){}}
}
(function(){
 const box=document.getElementById('swatches');
 THEMES.forEach(t=>{
  const v=t.id==='original'?{pri:'#1f6bff',acc:'#1f6bff',surf:'#ffffff'}:t.v;
  const b=document.createElement('button');b.type='button';b.className='sw';b.dataset.id=t.id;b.title=t.name;b.setAttribute('aria-label',t.name+' theme');
  b.style.background='linear-gradient(135deg,'+v.pri+' 50%,'+(t.id==='original'?'#ffffff':v.bg)+' 50%)';
  b.onclick=()=>{applyTheme(t.id,true);document.getElementById('customPanel').classList.add('hide')};box.append(b)});
 let s='original';try{s=localStorage.getItem('tw-theme')||'original'}catch(e){}
 applyTheme(s,false);
})();

function customTheme(){
 let s={};try{s=JSON.parse(localStorage.getItem('tw-custom'))||{}}catch(e){}
 const pri=/^#[0-9a-f]{6}$/i.test(s.pri)?s.pri:'#7c3aed',bg=/^#[0-9a-f]{6}$/i.test(s.bg)?s.bg:'#f2eeff',dark=lum(bg)<.25;
 const W='#ffffff',K='#000000';
 let v;
 if(/^#[0-9a-f]{6}$/i.test(s.panel||'')){
  const sf=s.panel,pd=lum(sf)<.25;
  if(!pd){
   let acc=pri;for(let i=0;i<12&&ratio(acc,sf)<4.5;i++)acc=mix(acc,K,.15);
   let ink=mix(pri,K,.78);for(let i=0;i<8&&ratio(ink,sf)<7;i++)ink=mix(ink,K,.2);
   v={bg,surf:sf,soft:mix(sf,pri,.05),soft2:mix(sf,pri,.1),line:mix(sf,pri,.2),line2:mix(sf,pri,.32),ink,acc,pri,prih:mix(pri,K,.2),
      onpri:ratio(pri,W)>=3?W:K,mut:mix(ink,sf,.3),mut2:mix(ink,sf,.4),mut3:mix(ink,sf,.5),dis:mix(sf,pri,.25),err:'#c0262d',okc:'#12804a'};
  }else{
   let acc=pri;for(let i=0;i<12&&ratio(acc,sf)<4.5;i++)acc=mix(acc,W,.2);
   v={bg,surf:sf,soft:mix(sf,W,.07),soft2:mix(sf,W,.12),line:mix(sf,W,.22),line2:mix(sf,W,.32),ink:mix(pri,W,.9),acc,pri,prih:mix(pri,K,.2),
      onpri:ratio(pri,W)>=3?W:K,mut:mix(pri,W,.7),mut2:mix(pri,W,.6),mut3:mix(pri,W,.5),dis:mix(sf,W,.25),err:'#ff9a9a',okc:'#6ee7a0'};
  }
  return {id:'custom',name:'Custom',dark:pd,v};
 }
 if(!dark){
  let acc=pri;for(let i=0;i<12&&ratio(acc,W)<4.5;i++)acc=mix(acc,K,.15);
  const ink=mix(pri,K,.78);
  v={bg,surf:W,soft:mix(bg,W,.6),soft2:mix(bg,pri,.06),line:mix(bg,pri,.18),line2:mix(bg,pri,.3),ink,acc,pri,prih:mix(pri,K,.2),
     onpri:ratio(pri,W)>=3?W:K,mut:mix(ink,W,.3),mut2:mix(ink,W,.4),mut3:mix(ink,W,.5),dis:mix(bg,pri,.25),err:'#c0262d',okc:'#12804a'};
 }else{
  const acc=(()=>{let a=pri;for(let i=0;i<12&&ratio(a,mix(bg,W,.06))<4.5;i++)a=mix(a,W,.2);return a})();
  v={bg,surf:mix(bg,W,.07),soft:mix(bg,W,.12),soft2:mix(bg,W,.17),line:mix(bg,W,.25),line2:mix(bg,W,.35),ink:mix(pri,W,.9),acc,pri,prih:mix(pri,K,.2),
     onpri:ratio(pri,W)>=3?W:K,mut:mix(pri,W,.7),mut2:mix(pri,W,.6),mut3:mix(pri,W,.5),dis:mix(bg,W,.28),err:'#ff9a9a',okc:'#6ee7a0'};
 }
 return {id:'custom',name:'Custom',dark,v};
}
(function(){
 const box=document.getElementById('swatches'),b=document.createElement('button');
 b.type='button';b.className='sw custom';b.dataset.id='custom';b.title='Custom colours';b.setAttribute('aria-label','Custom theme');
 b.onclick=()=>{applyTheme('custom',true);document.getElementById('customPanel').classList.remove('hide')};box.append(b);
 let s={};try{s=JSON.parse(localStorage.getItem('tw-custom'))||{}}catch(e){}
 const P=document.getElementById('cPri'),B=document.getElementById('cBg'),N=document.getElementById('cPan'),NA=document.getElementById('cPanAuto');
 let usePanel=!!s.panel,lastManual=s.panel||'#fff3d6';
 if(s.pri)P.value=s.pri;if(s.bg)B.value=s.bg;if(s.panel)N.value=s.panel;
 const save=()=>{try{const o={pri:P.value,bg:B.value};if(usePanel)o.panel=N.value;localStorage.setItem('tw-custom',JSON.stringify(o))}catch(e){}};
 const sync=()=>{
  NA.textContent=usePanel?'Auto: off':'Auto: on';
  NA.setAttribute('aria-pressed',String(!usePanel));
  NA.style.background=usePanel?'var(--surf)':'var(--pri)';NA.style.color=usePanel?'var(--acc)':'var(--onpri)';
  N.style.opacity=usePanel?'1':'.45';N.title=usePanel?'Panel colour':'Pick a colour to set the panels yourself';
  if(!usePanel){try{const c=getComputedStyle(document.documentElement).getPropertyValue('--surf').trim();if(/^#[0-9a-f]{6}$/i.test(c))N.value=c}catch(e){}}};
 const upd=()=>{save();applyTheme('custom',true);sync()};
 P.oninput=upd;B.oninput=upd;
 N.oninput=()=>{usePanel=true;lastManual=N.value;upd()};
 NA.onclick=()=>{usePanel=!usePanel;if(usePanel)N.value=lastManual;upd()};
 sync();
 document.getElementById('cReset').onclick=()=>{document.getElementById('customPanel').classList.add('hide');applyTheme('original',true)};
 let cur='original';try{cur=localStorage.getItem('tw-theme')||'original'}catch(e){}
 if(cur==='custom'){document.getElementById('customPanel').classList.remove('hide');applyTheme('custom',false)}
})();


/* ---------- custom background picture ---------- */
(function setupBackgroundPicture(){
 const fileInput=$('bgFile'),off=$('bgOff'),error=$('bgErr');
 if(!fileInput||!off||!error)return;
 const KEY='chatbox-background-picture-v1';
 function apply(data){
  if(data){
   document.body.style.backgroundImage='url("'+data+'")';
   document.body.classList.add('picbg');
   off.classList.remove('hide');
  }else{
   document.body.style.backgroundImage='';
   document.body.classList.remove('picbg');
   off.classList.add('hide');
  }
 }
 try{const saved=localStorage.getItem(KEY);if(saved)apply(saved)}catch(e){}
 fileInput.addEventListener('change',()=>{
  const file=fileInput.files&&fileInput.files[0];error.textContent='';
  if(!file)return;
  if(!/^image\/(png|jpeg|gif)$/.test(file.type)){
   error.textContent='Please choose a PNG, JPEG or GIF image.';fileInput.value='';return;
  }
  if(file.size>15*1024*1024){
   error.textContent='That picture is too large. Please choose an image under 15 MB.';fileInput.value='';return;
  }
  const reader=new FileReader();
  reader.onerror=()=>{error.textContent='Could not read that picture. Try another file.'};
  reader.onload=()=>{
   const img=new Image();
   img.onerror=()=>{error.textContent='That image could not be opened.'};
   img.onload=()=>{
    try{
     const max=1500,scale=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));
     const canvas=document.createElement('canvas');
     canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
     canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
     const ctx=canvas.getContext('2d');
     ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);
     ctx.drawImage(img,0,0,canvas.width,canvas.height);
     // A compact JPEG keeps the saved preference small; GIFs use their first frame.
     const data=canvas.toDataURL('image/jpeg',0.82);
     apply(data);
     try{localStorage.setItem(KEY,data);error.textContent='Background picture applied and saved.'}
     catch(e){error.textContent='Background picture applied, but this browser could not save it for next time.'}
    }catch(e){error.textContent='Could not apply that picture. Try a smaller image.'}
   };
   img.src=String(reader.result);
  };
  reader.readAsDataURL(file);
 });
 off.addEventListener('click',()=>{
  apply('');
  try{localStorage.removeItem(KEY)}catch(e){}
  fileInput.value='';error.textContent='Background picture removed.';
 });
})();

async function boot(){
 let F;
 /*LOAD*/
 try{
  const base='https://www.gstatic.com/firebasejs/10.14.1/';
  const [a,b,c]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')]);
  F={...a,...b,...c};
 }catch(e){$('lErr').textContent='Could not load Firebase. Check your internet connection, or turn off any ad blocker for this page.';$('lGo').disabled=true;return}
 /*ENDLOAD*/
 const app=F.initializeApp(FB_CFG),auth=F.getAuth(app),db=F.getFirestore(app);
 let me=null,profile=null,invites=[],unsubUser=[];
 let V=null;
 let blocked=[],blockedSet=new Set();
 let friends=[],reqIn=[],reqOut=[],invitesU=[];
 let R=null,roomUnsubs=[],reportUnsub=null,hb=null,reports=[],seenMsgs=new Set();
 let ownerReports=[],ownerReportUnsub=null,banWatchUnsub=null;
 const panels=['loginView','verifyView','setupView','peopleView'];
 const panel=p=>panels.forEach(x=>$(x).classList.toggle('hide',x!==p));
 const authErr=x=>{const c=(x&&x.code)||'';
  if(c==='auth/operation-not-allowed')return 'Email/Password sign-in is turned off. Turn it on in Firebase under Authentication > Sign-in method.';
  if(c==='auth/invalid-email')return 'That email address does not look right.';
  if(c==='auth/email-already-in-use')return 'That email already has an account. Press Sign in instead.';
  if(c==='auth/weak-password')return 'Please use a stronger password (8 or more characters).';
  if(c==='auth/invalid-credential'||c==='auth/wrong-password'||c==='auth/user-not-found'||c==='auth/invalid-login-credentials')return 'Wrong email or password. New here? Press Create account.';
  if(c==='auth/too-many-requests')return 'Too many tries right now. Please wait a while and try again.';
  if(c==='auth/network-request-failed')return 'Network problem. Check your connection and try again.';
  return 'Something went wrong ('+(c||'unknown')+'). Please try again.'};
 function refreshHome(){const minor=!!profile&&profile.group==='minor';$('bJoin').classList.toggle('hide',minor);$('bPublic').classList.toggle('hide',minor&&!PUBLIC_MINOR);$('bCreate').textContent=minor?'Start a private room':'Create a room'}

 /* ---------- sign in ---------- */
 const busy=v=>{['lGo','lNew'].forEach(i=>$(i).disabled=v)};
 const creds=()=>{const e=$('lEmail').value.trim().toLowerCase(),p=$('lPass').value;$('lErr').textContent='';$('lOk').textContent='';
  if(!okEmail(e)){$('lErr').textContent='Please enter a valid email.';return null}
  return{e,p}};
 $('lGo').onclick=async()=>{const c=creds();if(!c)return;
  if(!c.p){$('lErr').textContent='Please enter your password.';return}
  busy(true);try{await F.signInWithEmailAndPassword(auth,c.e,c.p)}catch(x){$('lErr').textContent=authErr(x)}busy(false)};
 $('lNew').onclick=async()=>{const c=creds();if(!c)return;
  if(c.p.length<8){$('lErr').textContent='Please choose a password with 8 or more characters.';return}
  busy(true);
  try{const r=await F.createUserWithEmailAndPassword(auth,c.e,c.p);try{await F.sendEmailVerification(r.user)}catch(y){}}
  catch(x){$('lErr').textContent=authErr(x)}busy(false)};
 $('lForgot').onclick=async()=>{const c=creds();if(!c)return;
  try{await F.sendPasswordResetEmail(auth,c.e)}catch(x){}
  $('lOk').textContent='If an account exists for '+c.e+', a password reset link is on its way. Check spam too.'};
 $('lPass').onkeydown=e=>{if(e.key==='Enter')$('lGo').click()};
 $('vGo').onclick=async()=>{if(!me)return;$('vErr').textContent='';$('vOk').textContent='';
  try{await me.reload();
   if(me.emailVerified){await me.getIdToken(true);await afterAuth(me)}
   else $('vErr').textContent='Not verified yet. Open the link in the email first, then press this button again.'}
  catch(x){$('vErr').textContent=authErr(x)}};
 $('vResend').onclick=async()=>{if(!me)return;$('vErr').textContent='';
  try{await F.sendEmailVerification(me);$('vOk').textContent='Sent again. Check your inbox and spam.'}catch(x){$('vErr').textContent=authErr(x)}};
 const signOutNow=()=>F.signOut(auth);
 $('lOut').onclick=signOutNow;$('sOut').onclick=signOutNow;$('vOut').onclick=signOutNow;

 /* ---------- profile ---------- */
 $('sGo').onclick=async()=>{const n=$('sName').value.trim(),pick=document.querySelector('input[name=age]:checked');
  if(!n){$('sErr').textContent='Please enter a nickname.';return}
  if(badName(n,me.email)){$('sErr').textContent='Your nickname can\'t be your email or contain personal info.';return}
  if(!$('age13').checked){$('sErr').textContent='ChatBox is for ages 13 and up. Please confirm you are 13 or older.';return}
  if(!pick){$('sErr').textContent='Please choose your age group.';return}
  const group=pick.value==='minor'?'minor':'adult',data={name:n,group,createdAt:Date.now()};
  try{
   await F.setDoc(F.doc(db,'users',me.uid),data);
   try{await F.setDoc(F.doc(db,'accountEmails',me.uid),{email:String(me.email||'').trim().toLowerCase(),updatedAt:Date.now()},{merge:true})}catch(e){}
   profile=data;$('sErr').textContent='';startUser()
  }catch(x){$('sErr').textContent='Could not save your profile. Check that the Firestore rules are published.'}};

 F.onAuthStateChanged(auth,async u=>{
  stopUser();me=u;profile=null;
  if(!u){panel('loginView');refreshHome();return}
  await afterAuth(u)});
 async function afterAuth(u){
  // The ban registry is checked before any ChatBox area is opened.
  try{
   const email=String(u.email||'').trim().toLowerCase();
   const [emailBan,uidBan]=await Promise.all([
    email?F.getDoc(F.doc(db,'bannedEmails',email)):Promise.resolve({exists:()=>false}),
    F.getDoc(F.doc(db,'bannedAccounts',u.uid))
   ]);
   if(emailBan.exists()||uidBan.exists()){
    await F.signOut(auth);
    panel('loginView');
    $('lErr').textContent='This account has been permanently banned from ChatBox.';
    return;
   }
  }catch(e){
   await F.signOut(auth).catch(()=>{});
   panel('loginView');
   $('lErr').textContent='ChatBox could not check the safety ban list. Please try again later or contact the site owner.';
   return;
  }
  if(!u.emailVerified){$('vEmail').textContent=u.email;$('vErr').textContent='';panel('verifyView');return}
  // Keep email addresses in a private owner-readable collection, not public profiles.
  try{await F.setDoc(F.doc(db,'accountEmails',u.uid),{email:String(u.email||'').trim().toLowerCase(),updatedAt:Date.now()},{merge:true})}catch(e){}
  try{const s=await F.getDoc(F.doc(db,'users',u.uid));profile=s.exists()?s.data():null}
  catch(e){panel('loginView');$('lErr').textContent='Signed in, but your profile could not be read. Check that the Firestore rules are published.';return}
  if(!profile){panel('setupView');return}
  startUser()}

 const kickLeft=d=>Math.max(0,Number(((d&&d.kicks)||{})[me.uid]||0)-Date.now());
 const fmtLeft=ms=>{const m=Math.max(1,Math.ceil(ms/60000));return m>=60?'about an hour':m+' minute'+(m>1?'s':'')};
 function startUser(){
  GROUP=profile.group;
  if(banWatchUnsub){banWatchUnsub();banWatchUnsub=null}
  banWatchUnsub=F.onSnapshot(F.doc(db,'bannedAccounts',me.uid),s=>{
   if(s.exists()){F.signOut(auth).catch(()=>{});$('lErr').textContent='This account has been permanently banned from ChatBox.'}
  },()=>{});
  const owner=isOwner(me.uid);
  $('ownerModWrap').classList.toggle('hide',!owner);
  if(owner){
   if(ownerReportUnsub)ownerReportUnsub();
   ownerReportUnsub=F.onSnapshot(F.query(F.collection(db,'ownerReports'),F.orderBy('at','desc'),F.limit(100)),s=>{
    ownerReports=s.docs.map(d=>({id:d.id,...d.data()}));renderOwnerReports()
   },()=>{$('ownerReports').textContent='Could not load reports. Check the owner-only Firestore rules.'});
  }else{
   ownerReports=[];
   if(ownerReportUnsub){ownerReportUnsub();ownerReportUnsub=null}
  }
  $('meLabel').textContent=profile.name+' · '+me.email;{const old=$('meLabel').querySelector('.tag');if(old)old.remove();const tg=tagEl(me.uid);if(tg)$('meLabel').append(tg)}
  $('groupInfo').textContent='Group: '+GL[profile.group]+'. You can only chat with people in your group.';
  panel('peopleView');refreshHome();
  unsubUser.push(F.onSnapshot(F.query(F.collection(db,'invites'),F.where('toUid','==',me.uid),F.where('group','==',profile.group)),
   s=>{invitesU=s.docs.map(d=>({id:d.id,...d.data()}));mergeInv()},()=>{}));
  unsubUser.push(F.onSnapshot(F.collection(db,'users',me.uid,'blocked'),s=>{blocked=s.docs.map(d=>({id:d.id,...d.data()}));blockedSet=new Set(blocked.map(b=>b.id));mergeInv();renderReqs();renderBlocked();renderMembers();renderPeople()},()=>{}));
  unsubUser.push(F.onSnapshot(F.query(F.collection(db,'friendships'),F.where('users','array-contains',me.uid)),s=>{
   friends=[];reqIn=[];reqOut=[];
   s.docs.forEach(d=>{const x=d.data(),id=x.users.find(u=>u!==me.uid),name=x.names[id];
    if(x.status==='accepted')friends.push({id,name});
    else if(x.from===me.uid)reqOut.push({toUid:id,status:'pending'});
    else reqIn.push({fromUid:id,fromName:name,viaCode:!!x.code})});
   renderPeople();renderReqs();renderMembers();vUI()},()=>{}));
  renderPeople();renderInvites();renderReqs()}
 function stopUser(){
  stopRing();rang.clear();told.clear();GROUP='minor';
  unsubUser.forEach(f=>f());unsubUser=[];
  if(ownerReportUnsub){ownerReportUnsub();ownerReportUnsub=null}
  if(banWatchUnsub){banWatchUnsub();banWatchUnsub=null}
  ownerReports=[];const ownerBox=$('ownerReports');if(ownerBox)ownerBox.innerHTML='';
  $('ownerModWrap').classList.add('hide');
  leaveRoom();invites=[];friends=[];blocked=[];blockedSet=new Set();reqIn=[];reqOut=[];invitesU=[]
 }
 function mergeInv(){const seen=new Set();const seenKey=new Set();invites=[...invitesU].sort((a,b)=>b.at-a.at).filter(i=>Date.now()-i.at<1800000&&!blockedSet.has(i.fromUid)&&!seen.has(i.id)&&seen.add(i.id)&&!seenKey.has(i.fromUid+'|'+i.code)&&seenKey.add(i.fromUid+'|'+i.code));renderInvites()}

 /* ---------- friend codes & friends list ---------- */
 const HOURS2=7200000,dash=c=>c.match(/.{1,4}/g).join('-');
 const myCode=()=>F.doc(db,'users',me.uid,'settings','code');
 let currentQrSvg='';
 function drawFriendQr(code){
  const qrBox=$('qr');
  if(!window.qrcode)throw new Error('The QR code library did not load. Check that qrcode.js is beside index.html.');
  const qr=window.qrcode(0,'M');
  qr.addData(String(code));
  qr.make();
  const svg=qr.createSvgTag({cellSize:6,margin:4,scalable:true,alt:'ChatBox friend code QR code',title:'ChatBox friend code'});
  qrBox.innerHTML=svg;
  const node=qrBox.querySelector('svg');
  if(!node)throw new Error('The QR code could not be drawn.');
  node.setAttribute('width','220');node.setAttribute('height','220');
  currentQrSvg=new XMLSerializer().serializeToString(node);
  qrBox.classList.add('hide');
  $('qrToggle').classList.remove('hide');
  $('qrToggle').textContent='Show QR code';
  $('qrDownload').classList.remove('hide');
 }
 $('qrToggle').onclick=()=>{
  const hidden=$('qr').classList.toggle('hide');
  $('qrToggle').textContent=hidden?'Show QR code':'Hide QR code';
 };
 $('qrDownload').onclick=()=>{
  if(!currentQrSvg){$('pErr').textContent='Make a friend code first.';return}
  const blob=new Blob([currentQrSvg],{type:'image/svg+xml;charset=utf-8'});
  const url=URL.createObjectURL(blob),img=new Image();
  img.onload=()=>{
   const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=1024;
   const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,1024,1024);
   ctx.imageSmoothingEnabled=false;ctx.drawImage(img,0,0,1024,1024);
   canvas.toBlob(png=>{
    URL.revokeObjectURL(url);
    if(!png){$('pErr').textContent='Could not export the QR code as PNG.';return}
    const link=document.createElement('a'),pngUrl=URL.createObjectURL(png);
    link.href=pngUrl;link.download='chatbox-friend-code.png';document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(pngUrl),1000);
   },'image/png');
  };
  img.onerror=()=>{URL.revokeObjectURL(url);$('pErr').textContent='Could not export the QR code as PNG.'};
  img.src=url;
 };
 $('codeMake').onclick=async()=>{
  const c=rnd(12);$('pErr').textContent='';
  try{
   await F.writeBatch(db)
    .set(F.doc(db,'friendCodes',c),{uid:me.uid,name:profile.name,group:profile.group,createdAt:F.serverTimestamp()})
    .set(myCode(),{code:c}).commit();
   $('codeOut').textContent=dash(c);
   drawFriendQr(c);
   $('pErr').textContent='Write it down. It works for 2 hours.';
  }catch(x){$('pErr').textContent=x&&x.message?x.message:'Could not make a code. Try again.'}
 };
 $('codeOff').onclick=async()=>{try{
  const saved=await F.getDoc(myCode());
  if(saved.exists()&&saved.data().code)await F.deleteDoc(F.doc(db,'friendCodes',saved.data().code));
  await F.deleteDoc(myCode());$('codeOut').textContent='';$('qr').innerHTML='';$('qr').classList.add('hide');
  $('qrToggle').classList.add('hide');$('qrDownload').classList.add('hide');currentQrSvg='';
  $('pErr').textContent='Your code is turned off.'
 }catch(x){$('pErr').textContent='Could not turn off the code. Try again.'}};
 $('codeUse').onclick=async()=>{const c=clean($('codeIn').value).replace(/-/g,'');if(!c)return;
  try{const d=(await F.getDoc(F.doc(db,'friendCodes',c))).data();
   if(!d||d.createdAt.toMillis()+HOURS2<Date.now()){$('pErr').textContent='That code is wrong or has expired.';return}
   if(d.uid===me.uid){$('pErr').textContent='That is your own code.';return}
   if(isFriend(d.uid)||isPending(d.uid)){$('pErr').textContent='You are already friends or have a request waiting.';return}
   await sendRequest(d.uid,d.name,{code:c});$('codeIn').value='';$('pErr').textContent='Request sent. They need to accept it.'}
  catch(x){$('pErr').textContent='That code did not work. It may be wrong, expired, turned off or from another age group.'}};
 function renderPeople(){
  if(!me)return;
  const box=$('people');box.innerHTML='';
  if(!friends.length){box.innerHTML='<p class="sm">No friends yet. Add someone from a room, or swap friend codes with someone you know.</p>';return}
  friends.forEach(f=>{
   const d=document.createElement('div');d.className='person';
   const nm=document.createElement('div');nm.className='nm';const b=document.createElement('b');b.textContent=f.name;nm.append(b);
   const btn=document.createElement('button');btn.className='logo';btn.textContent=f.name[0].toUpperCase();btn.title=R?'Invite '+f.name:'Open a room first';btn.disabled=!R;
   btn.onclick=()=>inviteTo({toUid:f.id},btn);
   const x=document.createElement('button');x.className='x';x.textContent='×';x.title='Unfriend';
   x.onclick=()=>{if(confirm('Unfriend '+f.name+'?'))unfriend(f.id)};
   d.append(btn,nm,x);box.append(d)})}
 async function inviteTo(to,btn){
  if(!R)return;
  if(profile.group==='minor'&&!R.host){btn.textContent='!';btn.title='Only the host can invite';return}
  if(R.code==='public'){btn.textContent='!';btn.title='Public room: nothing to invite to';return}
  try{await F.addDoc(F.collection(db,'invites'),{...to,fromUid:me.uid,fromName:profile.name,code:R.code,group:profile.group,at:Date.now()});
   btn.className='logo sent';btn.textContent='Invited ✓'}
  catch(x){btn.textContent='!';btn.title='Could not send, try again'}}
 /* ---------- ringing & notifications ---------- */
 let actx=null,ringT=null,ringId=null,swReg=null;const rang=new Set(),told=new Set();
 if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').then(r=>swReg=r).catch(()=>{});
 document.addEventListener('pointerdown',()=>{try{actx=actx||new(window.AudioContext||window.webkitAudioContext)();actx.resume()}catch(e){}});
 function notify(title,body,tag){
  if(!('Notification' in window)||Notification.permission!=='granted'||document.visibilityState==='visible')return;
  const o={body,tag,icon:'icon.png',vibrate:[400,200,400],requireInteraction:true};
  if(swReg)swReg.showNotification(title,o).catch(()=>{});else{try{new Notification(title,o)}catch(e){}}}
 function beep(){
  if(navigator.vibrate)navigator.vibrate([400,200,400]);
  if(!actx)return;
  [0,.45].forEach(t=>{const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=660;g.gain.value=.15;o.connect(g);g.connect(actx.destination);o.start(actx.currentTime+t);o.stop(actx.currentTime+t+.3)})}
 function stopRing(){clearInterval(ringT);ringId=null;if(navigator.vibrate)navigator.vibrate(0);const el=$('ring');if(el)el.remove()}
 function ringCheck(){
  if(ringId&&!invites.some(i=>i.id===ringId))stopRing();
  const i=invites.find(x=>!rang.has(x.id)&&Date.now()-x.at<60000);
  if(!i||ringId)return;
  rang.add(i.id);ringId=i.id;const who=String(i.fromName||'Someone').slice(0,30);
  const el=document.createElement('div');el.id='ring';el.setAttribute('role','alertdialog');
  el.innerHTML='<div><b></b><p>is inviting you to chat</p><button class="yes">Join</button> <button class="no">Decline</button></div>';
  el.querySelector('b').textContent=who;
  const done=()=>{F.deleteDoc(F.doc(db,'invites',i.id)).catch(()=>{});stopRing()};
  el.querySelector('.yes').onclick=()=>{done();enter(String(i.code))};
  el.querySelector('.no').onclick=done;
  document.body.append(el);beep();let n=0;ringT=setInterval(()=>{if(++n>20)stopRing();else beep()},1500);
  notify(who+' is inviting you','Tap to open ChatBox','invite')}
 $('notifyBtn').onclick=async()=>{const b=$('notifyBtn');
  if(!('Notification' in window)){b.textContent='On iPhone, first add ChatBox to your Home Screen';return}
  const p=await Notification.requestPermission();b.textContent=p==='granted'?'Notifications on':'Notifications are blocked in your settings'};
 $('toFriends').onclick=()=>$('side').scrollIntoView({behavior:'smooth'});
 function renderInvites(){
  ringCheck();
  $('invWrap').classList.toggle('hide',!invites.length);
  const box=$('invList');box.innerHTML='';
  invites.forEach(i=>{
   
   const d=document.createElement('div');d.className='person';
   const nm=document.createElement('div');nm.className='nm';
   const b=document.createElement('b');b.textContent=String(i.fromName||'Someone').slice(0,30);const sm=document.createElement('small');sm.textContent='invited you to chat';nm.append(b,sm);
   const j=document.createElement('button');j.className='logo join';j.textContent='Join';
   j.onclick=()=>{F.deleteDoc(F.doc(db,'invites',i.id)).catch(()=>{});enter(String(i.code))};
   const dn=document.createElement('button');dn.className='x';dn.textContent='Decline';dn.style.cssText='font-size:13px;font-weight:600;color:var(--err);border:2px solid var(--err);border-radius:10px;padding:6px 10px;background:var(--surf)';
   dn.onclick=()=>F.deleteDoc(F.doc(db,'invites',i.id)).catch(()=>{});
   d.append(j,nm,dn);box.append(d)})}

 /* ---------- blocking ---------- */
 async function blockUser(uid,name){
  if(!me||!uid||uid===me.uid)return;
  try{
   await F.setDoc(F.doc(db,'users',me.uid,'blocked',uid),{name:String(name||'Someone').slice(0,30),at:Date.now()});
   unfriend(uid);
   invites.filter(i=>i.fromUid===uid).forEach(i=>F.deleteDoc(F.doc(db,'invites',i.id)).catch(()=>{}))
  }catch(x){$('modNote').textContent='Could not block that person. Try again.'}}
 const unblockUser=uid=>F.deleteDoc(F.doc(db,'users',me.uid,'blocked',uid)).catch(()=>{});
 function renderBlocked(){
  $('blockWrap').classList.toggle('hide',!blocked.length);
  const box=$('blockList');box.innerHTML='';
  blocked.forEach(b=>{
   const d=document.createElement('div');d.className='mem';
   const nm=document.createElement('span');nm.textContent=b.name||'Someone';
   const u=document.createElement('button');u.className='dis';u.textContent='Unblock';u.onclick=()=>unblockUser(b.id);
   d.append(nm,u);box.append(d)})}

 /* ---------- friends (no email needed) ---------- */
 const isFriend=u=>friends.some(f=>f.id===u);
 const isPending=u=>reqOut.some(r=>r.toUid===u&&r.status==='pending')||reqIn.some(r=>r.fromUid===u);
 const pair=u=>[me.uid,u].sort(),fref=u=>F.doc(db,'friendships',pair(u).join('_'));
 const sendRequest=(uid,name,via)=>F.writeBatch(db)
  .delete(F.doc(db,'users',me.uid,'declined',uid))
  .set(fref(uid),{users:pair(uid),from:me.uid,status:'pending',names:{[me.uid]:profile.name,[uid]:name},createdAt:F.serverTimestamp(),...via}).commit();
 const unfriend=uid=>F.deleteDoc(fref(uid)).catch(()=>{});
 async function addFriend(uid,name){
  if(!me||!R||uid===me.uid||isFriend(uid)||isPending(uid))return;
  try{await sendRequest(uid,name,{roomId:R.id});$('modNote').textContent=''}
  catch(x){$('modNote').textContent='Could not send the friend request.'}}
 function renderReqs(){
  const shown=reqIn.filter(r=>!blockedSet.has(r.fromUid));
  shown.forEach(r=>{if(!told.has(r.fromUid)){told.add(r.fromUid);notify('New friend request',String(r.fromName).slice(0,30),'friend')}});
  $('reqWrap').classList.toggle('hide',!shown.length);
  const box=$('reqList');box.innerHTML='';
  shown.forEach(r=>{
   const d=document.createElement('div');d.className='person';
   const nm=document.createElement('div');nm.className='nm';
   const b=document.createElement('b');b.textContent=String(r.fromName||'Someone').slice(0,30);const sm=document.createElement('small');sm.textContent=r.viaCode?'used your friend code. Accept only if you know them':'sent a request from a room';nm.append(b,sm);
   const ok=document.createElement('button');ok.className='logo join';ok.textContent='Accept';
   ok.onclick=()=>F.updateDoc(fref(r.fromUid),{status:'accepted'}).catch(()=>{});
   const no=document.createElement('button');no.className='x';no.textContent='Decline';no.style.cssText='font-size:13px;font-weight:600;color:var(--err);border:2px solid var(--err);border-radius:10px;padding:6px 10px;background:var(--surf)';
   no.onclick=()=>F.writeBatch(db).set(F.doc(db,'users',me.uid,'declined',r.fromUid),{at:Date.now()}).delete(fref(r.fromUid)).commit().catch(()=>{});
   d.append(ok,nm,no);box.append(d)})}

 /* ---------- home buttons ---------- */
 const homeNote=m=>{$('kickNote').textContent=m||''};
 $('bCreate').onclick=()=>{homeNote('');if(!profile){homeNote('Please sign in first (left panel).');return}
  if(profile.group==='minor'){enter(rnd(16));return}
  $('cCode').value=rnd(6);$('cErr').textContent='';show('createView')};
 $('bPublic').onclick=()=>{homeNote('');if(!profile){homeNote('Please sign in first (left panel).');return}
  if(profile.group==='minor'&&!PUBLIC_MINOR){homeNote('Public rooms are for 18+ only.');return}enter('public')};
 $('bJoin').onclick=()=>{homeNote('');if(!profile){homeNote('Please sign in first (left panel).');return}
  $('jCode').value='';$('jErr').textContent='';show('joinView');$('jCode').focus()};
 document.querySelectorAll('[data-back]').forEach(b=>b.onclick=()=>show('home'));
 $('rand').onclick=()=>$('cCode').value=rnd(6);
 $('cGo').onclick=()=>{const c=clean($('cCode').value);if(c.length<3){$('cErr').textContent='Use at least 3 letters or numbers.';return}enter(c)};
 $('jGo').onclick=()=>{const c=clean($('jCode').value);if(!c){$('jErr').textContent='Please enter a room code.';return}enter(c)};
 $('jCode').onkeydown=e=>{if(e.key==='Enter')$('jGo').click()};
 $('cCode').onkeydown=e=>{if(e.key==='Enter')$('cGo').click()};

 /* ---------- rooms ---------- */
 const fresh=m=>m&&Date.now()-(m.seen||0)<70000;
 const beat=()=>{if(!R)return;F.setDoc(F.doc(R.ref,'members',me.uid),{name:profile.name,seen:Date.now()}).catch(()=>{});renderMembers()};
 async function enter(code){
  if(!me||!profile)return;
  leaveRoom();
  const id=profile.group+'_'+code,ref=F.doc(db,'rooms',id),minor=profile.group==='minor';
  try{
   const s=await F.getDoc(ref);
   if(s.exists()){const k=kickLeft(s.data());if(k>0){show('home');homeNote('You were removed from that room. You can rejoin in '+fmtLeft(k)+'.');return}}
   else{try{await F.setDoc(ref,{hostUid:me.uid,kicks:{},createdAt:Date.now()})}catch(e){if(code!=='public')throw e;const s2=await F.getDoc(ref);if(!s2.exists())throw e}}
   if(minor){const ms=await F.getDocs(F.collection(ref,'members'));
    if(ms.docs.filter(d=>d.id!==me.uid&&fresh(d.data())).length>=CAP){show('home');homeNote('That room is full (under 18 rooms hold up to '+CAP+' people).');return}}
  }catch(e){show('home');homeNote(minor?'Could not open the room. You need to be friends with the host.':'Could not open the room. Check your connection.');return}
  R={id,code,ref,host:false,members:{},data:null};seenMsgs=new Set();reports=[];
  $('roomLabel').textContent=code==='public'?'Public room':(minor?'Private room':code);
  $('groupLabel').textContent=GL[profile.group]+' group';
  $('box').innerHTML='<div class="empty" id="empty">No messages yet.'+(minor?' Invite a friend from the left panel.':' Share your room code so someone can join.')+'</div>';
  $('modNote').textContent='';$('status').textContent='Connected as '+profile.name+'.'+(code==='public'?' This is an open room for anyone 18+. Never share personal info. Use Settings to add friends.':'');homeNote('');show('chatView');
  beat();hb=setInterval(beat,25000);
  roomUnsubs.push(F.onSnapshot(ref,s=>{
   if(!R||!s.exists())return;const d=s.data();
   if(kickLeft(d)>0){leaveRoom('You were removed from the room by the host. You can rejoin in about an hour.');return}
   R.data=d;const host=d.hostUid===me.uid;claimHost();
   if(host!==R.host){R.host=host;watchReports()}
   updateSettings();vUI()},()=>leaveRoom('Lost access to the room.')));
  roomUnsubs.push(F.onSnapshot(F.collection(ref,'members'),s=>{if(!R)return;R.members={};s.docs.forEach(d=>{R.members[d.id]=d.data()});claimHost();renderMembers()},()=>{}));
  roomUnsubs.push(F.onSnapshot(F.query(F.collection(ref,'messages'),F.orderBy('ts'),F.limitToLast(100)),s=>{
   s.docChanges().forEach(ch=>{
    if(ch.type!=='added'||seenMsgs.has(ch.doc.id))return;seenMsgs.add(ch.doc.id);
    const m=ch.doc.data(),mine=m.uid===me.uid,text=String(m.text||'').slice(0,500);
    const n=(m.name&&!badName(String(m.name)))?String(m.name):'Anonymous';
    if(!mine&&blockedSet.has(m.uid))return;
    if(!mine&&modReason(text)){add('Message hidden by automod.',false,n,{hidden:true});return}
    add(text,mine,n,{uid:m.uid})})},()=>{$('status').textContent='Could not load messages.'}));
  R.voice={};
  roomUnsubs.push(F.onSnapshot(F.collection(ref,'voice'),s=>{if(!R)return;R.voice={};s.docs.forEach(d=>{R.voice[d.id]=d.data()});
   if(V)Object.keys(V.pcs).forEach(id=>{if(!vfresh(R.voice[id]))vClosePeer(id)});vUI()},()=>{}));
  vErr('');vUI();
  $('msg').focus();renderPeople()}

 /* ---------- voice chat (18+ rooms only) ---------- */
 const ICE={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']}]};
 const VCAP=6,vfresh=m=>m&&Date.now()-(m.at||0)<45000;
 const canVoice=()=>!!profile&&!!R&&(profile.group==='adult'||(!!R.data&&R.data.voiceOn===true&&(R.data.hostUid===me.uid||isFriend(R.data.hostUid))));
 function vUI(){
  const minor=!!profile&&profile.group!=='adult';
  const ok=!!profile&&!!R&&(profile.group==='adult'||(!!R.data&&R.data.voiceOn===true));
  $('voiceBar').classList.toggle('hide',!ok);if(!ok)return;
  $('vTag').textContent=minor?'Friends only':'18+ only';$('vWarn').classList.toggle('hide',!minor);
  const may=canVoice();if(!may&&V)stopVoice(true);
  $('vJoin').disabled=!may;
  $('vJoin').classList.toggle('hide',!!V);$('vMute').classList.toggle('hide',!V);$('vLeave').classList.toggle('hide',!V);
  $('vMute').textContent=V&&V.muted?'Unmute':'Mute';
  const l=$('vList');l.innerHTML='';
  const ids=Object.keys(R.voice||{}).filter(id=>vfresh(R.voice[id]));
  if(!ids.length){l.textContent='No one is in voice yet.';return}
  ids.forEach(id=>{const s=document.createElement('span');const nmv=R.voice[id].name||'Someone';s.textContent=nmv+(id===me.uid?' (you)':'');{const tg=tagEl(id);if(tg)s.append(tg)}
   if(id!==me.uid){const rb=document.createElement('button');rb.className='rep';rb.type='button';rb.textContent='Report';
    rb.onclick=()=>{sendReport({reporterUid:me.uid,targetUid:id,targetName:String(nmv).slice(0,30),text:'Voice chat report',at:Date.now()}).then(()=>{rb.textContent='Reported';rb.disabled=true}).catch(()=>{vErr('Could not send the report. Try again.')})};s.append(rb)}
   l.append(s)});
  if(!may&&minor)vErr('Voice in this room is for friends of the host.');
 }
 const sendReport = (r) => {
  if (!me) {
    return Promise.reject(new Error('Sign in to report a user.'));
  }

  if (!r || !r.targetUid) {
    return Promise.reject(new Error('The reported account could not be identified.'));
  }

  const reporterEmail = String(me.email || '').trim().toLowerCase();

  return F.addDoc(F.collection(db, 'ownerReports'), {
    reporterUid: me.uid,
    reporterName: String(profile?.name || 'User'),
    reporterEmail: reporterEmail,

    targetUid: r.targetUid,
    targetName: String(r.targetName || 'Unknown'),

    text: String(r.text || 'No reason provided').slice(0, 1000),

    roomId: R ? R.id : null,
    at: Date.now(),
    createdAt: F.serverTimestamp()
  });
};
 const vErr=t=>{$('vErr').textContent=t||'';};
 function vSend(ref,to,type,data){return F.addDoc(F.collection(ref,'signals'),{from:me.uid,to,type,data:JSON.stringify(data),at:Date.now()}).catch(()=>{})}
 function vClosePeer(id){
  const pc=V&&V.pcs[id];if(pc){pc.onicecandidate=pc.ontrack=pc.onconnectionstatechange=null;try{pc.close()}catch(e){}delete V.pcs[id]}
  const a=document.getElementById('va-'+id);if(a)a.remove();if(V)delete V.pend[id]}
 function vPeer(id){
  if(V.pcs[id])return V.pcs[id];
  const ref=R.ref,pc=new RTCPeerConnection(ICE);V.pcs[id]=pc;V.pend[id]=[];
  V.stream.getTracks().forEach(t=>pc.addTrack(t,V.stream));
  pc.onicecandidate=e=>{if(e.candidate)vSend(ref,id,'ice',e.candidate.toJSON())};
  pc.ontrack=e=>{let a=document.getElementById('va-'+id);if(!a){a=document.createElement('audio');a.id='va-'+id;a.autoplay=true;$('vAudio').append(a)}a.srcObject=e.streams[0];a.play&&a.play().catch(()=>{})};
  pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed'){const n=(R&&R.voice&&R.voice[id]&&R.voice[id].name)||'someone';vErr('Could not connect voice with '+n+'. Their network or yours may block voice calls.');vClosePeer(id)}};
  return pc}
 async function vHandle(d){
  if(!V||Date.now()-(d.at||0)>60000)return;
  let data;try{data=JSON.parse(d.data)}catch(e){return}
  const from=d.from,ref=R.ref;
  try{
   if(d.type==='offer'){
    vClosePeer(from);const pc=vPeer(from);await pc.setRemoteDescription(data);
    (V.pend[from]||[]).splice(0).forEach(c=>pc.addIceCandidate(c).catch(()=>{}));
    const ans=await pc.createAnswer();await pc.setLocalDescription(ans);await vSend(ref,from,'answer',pc.localDescription.toJSON())}
   else if(d.type==='answer'){const pc=V.pcs[from];if(pc&&pc.signalingState==='have-local-offer'){await pc.setRemoteDescription(data);(V.pend[from]||[]).splice(0).forEach(c=>pc.addIceCandidate(c).catch(()=>{}))}}
   else if(d.type==='ice'){const pc=V.pcs[from];if(pc&&pc.remoteDescription)pc.addIceCandidate(data).catch(()=>{});else if(V.pend[from])V.pend[from].push(data)}
  }catch(e){}}
 async function startVoice(){
  if(V||!R||!canVoice())return;
  vErr('');
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||!window.RTCPeerConnection){vErr('This browser cannot do voice calls.');return}
  const others=Object.keys(R.voice||{}).filter(id=>id!==me.uid&&vfresh(R.voice[id]));
  if(others.length>=VCAP-1){vErr('Voice is full (up to '+VCAP+' people).');return}
  $('vJoin').disabled=true;
  let stream;
  try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})}
  catch(e){$('vJoin').disabled=false;
   vErr(e&&e.name==='NotFoundError'?'No microphone was found.':(window.top!==window?'Voice cannot use the microphone while ChatBox is shown inside Canva. It needs to be hosted on its own web address (for example itch.io, GitHub Pages or Netlify).':'The microphone was blocked. Allow it for this site in your browser settings, then try again.'));return}
  $('vJoin').disabled=false;
  if(!R){stream.getTracks().forEach(t=>t.stop());return}
  const ref=R.ref,vref=F.doc(ref,'voice',me.uid);
  V={stream,pcs:{},pend:{},muted:false,hb:null,unsubs:[],vref};const v0=V;
  const beatV=()=>{F.setDoc(vref,{name:profile.name,at:Date.now()}).catch(()=>{vErr('Voice is not set up in the database yet. The owner needs to add the voice rules in Firebase (Firestore, Rules), then publish.');if(V===v0)stopVoice(true)});
   if(R&&R.voice)Object.keys(V.pcs).forEach(id=>{if(!vfresh(R.voice[id]))vClosePeer(id)})};
  await beatV();V.hb=setInterval(beatV,15000);
  V.unsubs.push(F.onSnapshot(F.query(F.collection(ref,'signals'),F.where('to','==',me.uid)),s=>{
   s.docChanges().forEach(ch=>{if(ch.type!=='added')return;
    F.deleteDoc(F.doc(ref,'signals',ch.doc.id)).catch(()=>{});vHandle(ch.doc.data())})},()=>{vErr('Voice could not start: the database refused it. The owner needs to add the voice rules in Firebase, then publish.')}));
  for(const id of others){
   try{const pc=vPeer(id),off=await pc.createOffer();await pc.setLocalDescription(off);await vSend(ref,id,'offer',pc.localDescription.toJSON())}catch(e){}}
  vUI()}
 function stopVoice(keep){
  if(!V)return;const v=V;
  clearInterval(v.hb);v.unsubs.forEach(f=>f());Object.keys(v.pcs).forEach(vClosePeer);
  v.stream.getTracks().forEach(t=>t.stop());F.deleteDoc(v.vref).catch(()=>{});
  V=null;$('vAudio').innerHTML='';if(!keep)vErr('');vUI()}
 $('vJoin').onclick=startVoice;$('vLeave').onclick=stopVoice;
 $('vMute').onclick=()=>{if(!V)return;V.muted=!V.muted;V.stream.getAudioTracks().forEach(t=>t.enabled=!V.muted);vUI()};
 function claimHost(){
  /* open room: if the host has gone, the next person present takes over */
  if(!R||R.code!=='public'||!R.data||R.claiming)return;
  const hu=R.data.hostUid;if(hu===me.uid||!fresh(R.members[me.uid]))return;
  if(R.members[hu]&&fresh(R.members[hu]))return;
  R.claiming=true;F.updateDoc(R.ref,{hostUid:me.uid}).catch(()=>{}).finally(()=>{if(R)R.claiming=false})}
 function watchReports(){
  // Reports are private to the ChatBox owner dashboard, never room hosts.
  if(reportUnsub){reportUnsub();reportUnsub=null}
  reports=[];
 }
 function leaveRoom(msg){
  stopVoice();clearInterval(hb);hb=null;roomUnsubs.forEach(f=>f());roomUnsubs=[];if(reportUnsub){reportUnsub();reportUnsub=null}
  if(R&&me)F.deleteDoc(F.doc(R.ref,'members',me.uid)).catch(()=>{});
  const was=!!R;R=null;reports=[];
  $('settingsBtn').classList.add('hide');$('settingsPanel').classList.add('hide');
  if(was||msg!==undefined)show('home');
  homeNote(msg||'');renderPeople()}
 $('leave').onclick=()=>leaveRoom();
 function add(text,mine,name,o){
  o=o||{};
  const em=$('empty');if(em)em.remove();
  const d=document.createElement('div');d.className='m '+(mine?'you':'them');
  const h=document.createElement('div');h.className='mh';
  const b=document.createElement('b');b.textContent=mine?name+' (you)':name;h.append(b);{const tg=tagEl(o.uid||(mine&&me?me.uid:''));if(tg)h.append(tg)}
  if(!mine&&!o.hidden&&o.uid){const r=document.createElement('button');r.className='rep';r.textContent='Report';
   r.onclick=()=>{if(!R)return;sendReport({reporterUid:me.uid,targetUid:o.uid,targetName:name.slice(0,30),text:text.slice(0,200),at:Date.now()}).catch(()=>{});
    d.innerHTML='';const s=document.createElement('i');s.textContent='You reported this message. The host has been told.';d.append(s)};
   h.append(r);
   const bb=document.createElement('button');bb.className='rep fr';bb.textContent='Block';bb.onclick=()=>{blockUser(o.uid,name);d.remove()};h.append(bb);
   const fb=document.createElement('button');fb.className='rep fr';fb.textContent=isFriend(o.uid)?'Friends':'Add friend';fb.disabled=isFriend(o.uid);
   fb.onclick=()=>{addFriend(o.uid,name);fb.textContent='Requested';fb.disabled=true};h.append(fb)}
  const t=document.createElement('span');t.textContent=text;if(o.hidden){d.style.opacity='.6';t.style.fontStyle='italic'}
  d.append(h,t);$('box').append(d);$('box').scrollTop=1e9}
 $('form').onsubmit=async e=>{e.preventDefault();
  const t=$('msg').value.trim();if(!t||!R)return;
  const bad=modReason(t);
  if(bad){$('modNote').textContent='Automod blocked your message: '+fmt(bad)+'. Please keep chats friendly and private.';return}
  $('modNote').textContent='';$('msg').value='';
  try{await F.addDoc(F.collection(R.ref,'messages'),{uid:me.uid,name:profile.name,text:t,ts:F.serverTimestamp(),expireAt:F.Timestamp.fromMillis(Date.now()+7*864e5)})}
  catch(x){$('status').textContent='Message failed to send. You may have been removed, or the connection dropped.'}};

 /* ---------- host tools ---------- */
 const memberList=()=>Object.keys(R?R.members:{}).filter(k=>k!==me.uid&&fresh(R.members[k])&&!(R.data&&kickedNow(R.data,k)));
 function updateSettings(){
  if(!R)return;
  const sb=$('settingsBtn');sb.classList.remove('hide');$('hostPart').classList.toggle('hide',!R.host);
  sb.textContent='Settings';sb.classList.remove('alert');
  const vw=$('vOptWrap');if(vw){const show=R.host&&profile.group!=='adult';vw.classList.toggle('hide',!show);if(show)$('vOpt').checked=!!(R.data&&R.data.voiceOn)}
  renderMembers()}
 document.addEventListener('change',e=>{if(e.target&&e.target.id==='vOpt'&&R&&R.host){const on=e.target.checked;F.updateDoc(R.ref,{voiceOn:on}).catch(()=>{e.target.checked=!on;$('modNote').textContent='Could not change voice. Check that the newest database rules are published.'})}});
 async function kickUid(uid){
  try{await F.updateDoc(R.ref,{['kicks.'+uid]:Date.now()+KICK_MS});F.deleteDoc(F.doc(R.ref,'members',uid)).catch(()=>{})}
  catch(x){$('modNote').textContent='Could not remove that person. Try again.'}}
 async function makeHost(uid){try{await F.updateDoc(R.ref,{hostUid:uid})}catch(x){$('modNote').textContent='Could not hand over hosting.'}}
 function renderMembers(){
  const box=$('members');if(!box||!R)return;box.innerHTML='';
  const ids=memberList();
  if(!ids.length){box.innerHTML='<small>No one else is here yet.</small>';return}
  ids.forEach(id=>{
   const r=document.createElement('div');r.className='mem';
   const name=R.members[id].name||'Anonymous';
   const nm=document.createElement('span');nm.textContent=name;{const tg=tagEl(id);if(tg)nm.append(tg)}
   const acts=document.createElement('span');acts.className='acts';
   const f=document.createElement('button');f.className='fbtn';
   if(isFriend(id)){f.textContent='Friends';f.disabled=true}
   else if(isPending(id)){f.textContent='Requested';f.disabled=true}
   else{f.textContent='Add friend';f.onclick=()=>{addFriend(id,name);f.textContent='Requested';f.disabled=true}}
   const bl=document.createElement('button');bl.className='dis';bl.textContent=blockedSet.has(id)?'Unblock':'Block';bl.onclick=()=>{blockedSet.has(id)?unblockUser(id):blockUser(id,name)};
   acts.append(f,bl);
   if(R.host){
    const h2=document.createElement('button');h2.className='dis';h2.textContent='Make host';h2.onclick=()=>makeHost(id);
    const k=document.createElement('button');k.className='kick';k.textContent='Kick';k.onclick=()=>kickUid(id);
    if(profile.group==='adult')acts.append(h2);acts.append(k)}
   r.append(nm,acts);box.append(r)})}
 function renderReports(){
  const box=$('reports');if(!box||!R||!R.host)return;box.innerHTML='';
  const list=reports.filter(rp=>!(R.data&&kickedNow(R.data,rp.targetUid)));
  if(!list.length){box.innerHTML='<small>No reports.</small>';return}
  list.forEach(rp=>{
   const r=document.createElement('div');r.className='mem';
   const tx=document.createElement('span');tx.textContent=rp.targetName+': “'+rp.text+'”';
   const acts=document.createElement('span');acts.className='acts';
   const k=document.createElement('button');k.className='kick';k.textContent='Kick';k.onclick=()=>kickUid(rp.targetUid);
   const x=document.createElement('button');x.className='dis';x.textContent='Dismiss';x.onclick=()=>F.deleteDoc(F.doc(R.ref,'reports',rp.id)).catch(()=>{});
   acts.append(k,x);r.append(tx,acts);box.append(r)})}

 async function banReportedUser(uid,reportId){
  if(!isOwner(me&&me.uid)){return}
  if(!uid||uid===me.uid){$('ownerModNote').textContent='You cannot ban your own owner account.';return}
  if(!confirm('Permanently ban the email address belonging to this account?'))return;
  try{
   const privateEmail=await F.getDoc(F.doc(db,'accountEmails',uid));
   const email=privateEmail.exists()?String(privateEmail.data().email||'').trim().toLowerCase():'';
   if(!email||!okEmail(email)){throw new Error('This account has no private email record yet. The user may need to sign in again before an email ban can be applied.')}
   const batch=F.writeBatch(db);
   batch.set(F.doc(db,'bannedEmails',email),{email,bannedUid:uid,bannedAt:Date.now(),bannedBy:me.uid,sourceReport:reportId});
   batch.set(F.doc(db,'bannedAccounts',uid),{email,bannedAt:Date.now(),bannedBy:me.uid,sourceReport:reportId});
   batch.delete(F.doc(db,'ownerReports',reportId));
   await batch.commit();
   $('ownerModNote').textContent='Permanent ban saved for '+email+'.';
  }catch(e){$('ownerModNote').textContent=e&&e.message?e.message:'Could not ban this email. Check the owner-only Firestore rules.'}
 }
async function renderOwnerReports() {
  const box = $('ownerReports');

  if (!box || !isOwner(me && me.uid)) return;

  box.innerHTML = '';

  if (!ownerReports.length) {
    box.textContent = 'No reports right now.';
    return;
  }

  for (const rp of ownerReports) {
    const card = document.createElement('div');
    card.className = 'owner-report';

    const head = document.createElement('b');
    head.textContent =
      'Reported account: ' +
      String(rp.targetName || 'Unknown').slice(0, 50);

    const targetEmail = document.createElement('p');
    targetEmail.textContent = 'Reported email: Loading...';

    const reporterEmail = document.createElement('p');
    reporterEmail.textContent =
      'Reporter email: ' +
      String(rp.reporterEmail || 'Unavailable');

    const detail = document.createElement('p');
    detail.textContent =
      'Report reason: ' +
      String(rp.text || 'No report details supplied').slice(0, 500);

    const meta = document.createElement('small');
    meta.textContent =
      'Reporter: ' +
      String(rp.reporterName || rp.reporterUid || 'Unknown') +
      ' · Account ID: ' +
      String(rp.targetUid || 'Unknown');

    const actions = document.createElement('div');
    actions.className = 'owner-report-actions';

    const ban = document.createElement('button');
    ban.className = 'kick';
    ban.type = 'button';
    ban.textContent = 'Permanently ban email';
    ban.disabled = !rp.targetUid;

    ban.onclick = () => {
      banReportedUser(rp.targetUid, rp.id);
    };

    const dismiss = document.createElement('button');
    dismiss.className = 'dis';
    dismiss.type = 'button';
    dismiss.textContent = 'Dismiss report';

    dismiss.onclick = async () => {
      dismiss.disabled = true;

      try {
        await F.deleteDoc(
          F.doc(db, 'ownerReports', rp.id)
        );
      } catch (e) {
        const note = $('ownerModNote');
        if (note) {
          note.textContent = 'Could not dismiss report.';
        }
        dismiss.disabled = false;
      }
    };

    actions.append(ban, dismiss);

    card.append(
      head,
      targetEmail,
      reporterEmail,
      detail,
      meta,
      actions
    );

    box.append(card);

    // Retrieve the reported user's private email.
    if (rp.targetUid) {
      try {
        const emailDoc = await F.getDoc(
          F.doc(db, 'accountEmails', rp.targetUid)
        );

        if (emailDoc.exists()) {
          targetEmail.textContent =
            'Reported email: ' +
            String(emailDoc.data().email || 'Unavailable');
        } else {
          targetEmail.textContent =
            'Reported email: Not available';
        }
      } catch (e) {
        targetEmail.textContent =
          'Reported email: Could not retrieve email';
      }
    } else {
      targetEmail.textContent =
        'Reported email: No account ID supplied';
    }
  }
}

 $('settingsBtn').onclick=()=>{$('settingsPanel').classList.toggle('hide');renderMembers()};

}
boot();
window.__chatboxOK=true;
/* END OF app.js */

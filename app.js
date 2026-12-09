const $=id=>document.getElementById(id);
const views=['home','createView','joinView','chatView'];
const show=v=>views.forEach(x=>$(x).classList.toggle('hide',x!==v));
const me=Math.random().toString(36).slice(2,12);   // identifies this person
const clean=s=>s.trim().toLowerCase().replace(/[^a-z0-9_-]/g,'');
const topic=c=>'tw-chat-'+c;
let es=null,room='';
let anon='',taken=new Set();
const newAnon=()=>{let n;do{n='ANON'+String(crypto.getRandomValues(new Uint16Array(1))[0]%10000).padStart(4,'0')}while(taken.has(n));return n};
const myName=()=>(typeof user!=='undefined'&&user&&user.name&&user.email)?user.name:anon;
const rand=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>'abcdefghjkmnpqrstuvwxyz23456789'[b%31]).join('');

$('bCreate').onclick=()=>{$('kickNote').textContent='';$('cCode').value=rand();$('cErr').textContent='';show('createView')};
$('bJoin').onclick=()=>{$('jCode').value='';$('jErr').textContent='';show('joinView');$('jCode').focus()};
document.querySelectorAll('[data-back]').forEach(b=>b.onclick=()=>show('home'));
$('rand').onclick=()=>$('cCode').value=rand();

$('cGo').onclick=()=>{const c=clean($('cCode').value);
 if(c.length<3){$('cErr').textContent='Use at least 3 letters or numbers.';return}
 enter(c)};
$('jGo').onclick=()=>{const c=clean($('jCode').value);
 if(!c){$('jErr').textContent='Please enter a room code.';return}
 enter(c)};
$('jCode').onkeydown=e=>{if(e.key==='Enter')$('jGo').click()};
$('cCode').onkeydown=e=>{if(e.key==='Enter')$('cGo').click()};

function enter(c){
 if(es)es.close();
 taken=new Set();anon=newAnon();
 room=c;$('roomLabel').textContent=c;
 $('box').innerHTML='<div class="empty" id="empty">No messages yet. Share your room code so someone can join.</div>';
 $('status').textContent='Connecting…';show('chatView');
 es=new EventSource('https://ntfy.sh/'+topic(c)+'/sse');
 es.onopen=()=>$('status').textContent='Connected as '+myName()+'. Anyone with this code can chat here.';
 es.onerror=()=>$('status').textContent='Reconnecting…';
 es.onmessage=e=>{try{const d=JSON.parse(e.data);if(d.event!=='message')return;
  let n='',t=d.message;try{const p=JSON.parse(d.message);if(p&&p.c){ctl(p,d);return}if(p&&p.t!==undefined){t=p.t;n=(p.n&&!badName(p.n))?p.n:'Anonymous'}}catch(x){}
  if(d.title!==me&&n){taken.add(n);if(n===anon)anon=newAnon();$('status').textContent='Connected as '+myName()+'. Anyone with this code can chat here.'}
  if(d.title!==me&&automod(t)){add('Message hidden by automod (possible personal info).',false,n,true);return}
  add(t,d.title===me,n)}catch(x){}};
 $('msg').focus();renderPeople();startPresence();
}
function add(text,mine,name,hidden){
 const em=$('empty');if(em)em.remove();
 const d=document.createElement('div');d.className='m '+(mine?'you':'them');
 const b=document.createElement('b');b.textContent=mine?name+' (you)':(name||'Anonymous');
 const t=document.createElement('span');t.textContent=text;if(hidden){d.style.opacity='.6';t.style.fontStyle='italic'}
 d.append(b,t);$('box').append(d);$('box').scrollTop=1e9;
}
$('form').onsubmit=async e=>{e.preventDefault();
 const t=$('msg').value.trim();if(!t)return;
 const bad=automod(t);
 if(bad){$('modNote').textContent='Automod blocked your message: it looks like it shares '+bad+'. Please keep personal info private.';return}
 $('modNote').textContent='';$('msg').value='';
 try{await fetch('https://ntfy.sh/',{method:'POST',body:JSON.stringify({topic:topic(room),message:JSON.stringify({n:myName(),t:t}),title:me})})}
 catch(x){$('status').textContent='Message failed to send. Check your connection.'}};
$('leave').onclick=()=>{leaveRoom()};

/* ---------- accounts, people & invites ---------- */
const store={get:(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(x){return d}},set:(k,v)=>localStorage.setItem(k,JSON.stringify(v))};
let user=store.get('tw-user',null),people=[],invites=[],inboxES=null;
const sha=async t=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t))),b=>b.toString(16).padStart(2,'0')).join('').slice(0,32);
const inboxTopic=async em=>'tw-inbox-'+await sha(em);
const okEmail=e=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);
function loadUser(){
 const on=!!user;$('loginView').classList.toggle('hide',on);$('peopleView').classList.toggle('hide',!on);
 if(!on)return;
 $('meLabel').textContent=user.name+' · '+user.email;
 people=store.get('tw-people-'+user.email,[]);invites=[];renderPeople();renderInvites();listenInbox();
}
$('lGo').onclick=()=>{const n=$('lName').value.trim(),e=$('lEmail').value.trim().toLowerCase();
 if(!n){$('lErr').textContent='Please enter your name.';return}
 if(badName(n,e)){$('lErr').textContent='Your display name can\'t be your email or contain personal info. Pick a nickname.';return}
 if(!okEmail(e)){$('lErr').textContent='Please enter a valid email.';return}
 user={name:n,email:e};store.set('tw-user',user);$('lErr').textContent='';loadUser()};
$('lOut').onclick=()=>{if(inboxES)inboxES.close();inboxES=null;user=null;localStorage.removeItem('tw-user');loadUser()};
$('pAdd').onclick=()=>{const n=$('pName').value.trim(),e=$('pEmail').value.trim().toLowerCase();
 if(!n){$('pErr').textContent='Enter their name.';return}
 if(badName(n,e)){$('pErr').textContent='Names can\'t be an email or contain personal info.';return}
 if(!okEmail(e)){$('pErr').textContent='Enter a valid email.';return}
 if(e===user.email){$('pErr').textContent="That's you!";return}
 if(people.some(p=>p.email===e)){$('pErr').textContent='Already added.';return}
 people.push({name:n,email:e});store.set('tw-people-'+user.email,people);
 $('pName').value=$('pEmail').value='';$('pErr').textContent='';renderPeople()};
function renderPeople(){
 const box=$('people');box.innerHTML='';
 const old=$('needRoom');if(old)old.remove();
 if(!room)box.insertAdjacentHTML('beforebegin','<p class="sm" id="needRoom">Open or join a room to invite people.</p>');
 if(!people.length){box.innerHTML='<p class="sm">No one yet. Add a person below.</p>';return}
 people.forEach(p=>{
  const d=document.createElement('div');d.className='person';
  const nm=document.createElement('div');nm.className='nm';
  const b=document.createElement('b');b.textContent=p.name;const sm=document.createElement('small');sm.textContent=p.email;nm.append(b,sm);
  const btn=document.createElement('button');btn.className='logo';btn.textContent=p.name[0].toUpperCase();btn.title='Invite '+p.name;
  if(!room){btn.disabled=true;btn.title='Join or create a room first'}
  btn.onclick=()=>invite(p,btn);
  const x=document.createElement('button');x.className='x';x.textContent='×';x.title='Remove';
  x.onclick=()=>{people=people.filter(q=>q!==p);store.set('tw-people-'+user.email,people);renderPeople()};
  d.append(btn,nm,x);box.append(d)});
}
async function invite(p,btn){
 if(!room)return;
 try{
  await fetch('https://ntfy.sh/',{method:'POST',body:JSON.stringify({topic:await inboxTopic(p.email),message:JSON.stringify({t:'invite',from:user.email,name:user.name,room}),title:'invite'})});
  btn.className='logo sent';btn.textContent='Invited ✓';
 }catch(x){btn.textContent='!';btn.title='Could not send, try again'}
}
async function listenInbox(){
 if(inboxES)inboxES.close();
 const me0=user.email;
 inboxES=new EventSource('https://ntfy.sh/'+await inboxTopic(user.email)+'/sse?since=30m');
 inboxES.onmessage=e=>{try{
  if(!user||user.email!==me0)return;
  const d=JSON.parse(e.data);if(d.event!=='message')return;
  const m=JSON.parse(d.message);if(m.t!=='invite'||m.from===user.email)return;
  if(Date.now()/1000-d.time>1800)return;
  if(invites.some(i=>i.room===m.room&&i.from===m.from))return;
  invites.push(m);renderInvites()}catch(x){}};
}
function renderInvites(){
 $('invWrap').classList.toggle('hide',!invites.length);
 const box=$('invList');box.innerHTML='';
 invites.forEach(i=>{
  const known=people.find(p=>p.email===i.from);
  const d=document.createElement('div');d.className='person';
  const nm=document.createElement('div');nm.className='nm';
  const b=document.createElement('b');b.textContent=known?known.name:i.name;const sm=document.createElement('small');sm.textContent='invited you to chat';nm.append(b,sm);
  const j=document.createElement('button');j.className='logo join';j.textContent='Join';
  j.onclick=()=>{invites=invites.filter(q=>q!==i);renderInvites();enter(i.room)};
  const dn=document.createElement('button');dn.className='x';dn.textContent='Decline';dn.style.cssText='font-size:13px;font-weight:600;color:#c0262d;border:2px solid #c0262d;border-radius:10px;padding:6px 10px;background:#fff';
  dn.onclick=()=>{invites=invites.filter(q=>q!==i);renderInvites()};
  d.append(j,nm,dn);box.append(d)});
}
loadUser();

/* ---------- presence, host & kick ---------- */
let members={},myJoin=null,hbTimer=null,chkTimer=null,kickedIds=new Set(),isHost=false;
const send=(obj)=>fetch('https://ntfy.sh/',{method:'POST',body:JSON.stringify({topic:topic(room),message:JSON.stringify(obj),title:me})}).catch(()=>{});
function startPresence(){
 members={};myJoin=null;kickedIds=new Set();isHost=false;
 clearInterval(hbTimer);clearInterval(chkTimer);
 send({c:'hello',n:myName()});
 hbTimer=setInterval(()=>{if(myJoin!==null)send({c:'hb',n:myName(),j:myJoin})},8000);
 chkTimer=setInterval(refreshHost,3000);
 refreshHost();
}
function leaveRoom(msg){
 if(room&&myJoin!==null)send({c:'bye'});
 clearInterval(hbTimer);clearInterval(chkTimer);
 if(es)es.close();es=null;room='';members={};myJoin=null;isHost=false;
 $('settingsBtn').classList.add('hide');$('settingsPanel').classList.add('hide');
 show('home');renderPeople();
 $('kickNote').textContent=msg||''
}
function ctl(p,d){
 const id=d.title,now=Date.now();
 if(p.c==='kick'){
  if(p.to===me){leaveRoom('You were removed from the room by the host.');}
  return;
 }
 if(p.c==='bye'){delete members[id];refreshHost();return}
 if(p.c==='hello'||p.c==='hb'){
  if(id===me){if(p.c==='hello'&&myJoin===null)myJoin=d.time;refreshHost();return}
  if(p.n){taken.add(p.n);if(p.n===anon)anon=newAnon()}
  const isNew=!members[id];
  members[id]={n:p.n||'Anonymous',j:p.c==='hb'?p.j:d.time,seen:now};
  if(p.c==='hello'||isNew){ if(myJoin!==null)send({c:'hb',n:myName(),j:myJoin}) }
  if(isHost&&kickedIds.has(id))send({c:'kick',to:id});
  refreshHost();
 }
}
function refreshHost(){
 const now=Date.now();
 for(const k in members)if(now-members[k].seen>25000)delete members[k];
 if(myJoin===null){return}
 const all=[{id:me,j:myJoin},...Object.keys(members).map(k=>({id:k,j:members[k].j}))];
 all.sort((a,b)=>a.j-b.j||(a.id<b.id?-1:1));
 isHost=all[0].id===me;
 $('settingsBtn').classList.toggle('hide',!isHost);
 if(!isHost)$('settingsPanel').classList.add('hide');
 renderMembers();
}
function renderMembers(){
 const box=$('members');if(!box)return;box.innerHTML='';
 const ids=Object.keys(members);
 if(!ids.length){box.innerHTML='<small>No one else is here yet.</small>';return}
 ids.forEach(id=>{
  const r=document.createElement('div');r.className='mem';
  const nm=document.createElement('span');nm.textContent=members[id].n;
  const b=document.createElement('button');b.className='kick';b.textContent='Kick';
  b.onclick=()=>{kickedIds.add(id);send({c:'kick',to:id});delete members[id];renderMembers()};
  r.append(nm,b);box.append(r)});
}
$('settingsBtn').onclick=()=>{$('settingsPanel').classList.toggle('hide');renderMembers()};
window.addEventListener('pagehide',()=>{if(room&&myJoin!==null)navigator.sendBeacon&&navigator.sendBeacon('https://ntfy.sh/',JSON.stringify({topic:topic(room),message:JSON.stringify({c:'bye'}),title:me}))});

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

function badName(n,email){
 const raw=n.toLowerCase(),x=raw.replace(/[^a-z0-9@.]/g,'');
 if(email){const e=email.toLowerCase();if(x===e||x===e.split('@')[0]||x.includes(e)||x.includes(e.split('@')[0])&&e.split('@')[0].length>=5)return true}
 if(/@/.test(raw)||/\w\.\w/.test(raw))return true;                       // email or website shapes
 if(/(gmail|googlemail|yahoo|hotmail|outlook|icloud|aol|protonmail|msn)/.test(x))return true;
 if(/\w+(at|@)\w*\.(c|co|com|net|org|edu|io|me)\b/.test(x)||/(dotcom|dotnet|dotorg)/.test(x))return true;
 if(/(19[3-9]\d|20[0-2]\d)/.test(x))return true;                          // birth years
 if(/\d{5,}/.test(x))return true;                                         // long numbers
 return !!automod(n);
}

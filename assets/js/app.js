/* Inkwell blog app */
{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const USER='Demo@123',PASS='Demo@123',KEY='inkwell.posts.v1',SKEY='inkwell.session';
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}};
const sess={get(){try{return sessionStorage.getItem(SKEY)==='1'}catch(e){return false}},set(v){try{v?sessionStorage.setItem(SKEY,'1'):sessionStorage.removeItem(SKEY)}catch(e){}}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const fmtDate=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})};
const words=h=>{const t=document.createElement('div');t.innerHTML=h;return (t.textContent||'').trim().split(/\s+/).filter(Boolean).length};
const plain=h=>{const t=document.createElement('div');t.innerHTML=h;return (t.textContent||'').replace(/\s+/g,' ').trim()};
const mins=h=>Math.max(1,Math.round(words(h)/200));
const svgUri=s=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);
let authed=false,memPosts=null;

/* ---------- sanitizer ---------- */
const OK=new Set('P BR B STRONG I EM U S STRIKE H2 H3 H4 BLOCKQUOTE UL OL LI A IMG PRE CODE FIGURE FIGCAPTION HR DIV SPAN'.split(' '));
const KILL=new Set('SCRIPT STYLE IFRAME OBJECT EMBED META LINK FORM INPUT BUTTON TEXTAREA SELECT SVG MATH NOSCRIPT TEMPLATE'.split(' '));
function walk(n){[...n.childNodes].forEach(c=>{
  if(c.nodeType===3)return; if(c.nodeType!==1){c.remove();return}
  const tag=c.tagName.toUpperCase(); if(KILL.has(tag)){c.remove();return}
  walk(c);
  if(tag==='H1'){const h=document.createElement('h2');h.append(...c.childNodes);c.replaceWith(h);return}
  if(tag==='H5'||tag==='H6'){const h=document.createElement('h4');h.append(...c.childNodes);c.replaceWith(h);return}
  if(!OK.has(tag)){c.replaceWith(...c.childNodes);return}
  const al=(c.style&&c.style.textAlign)||c.getAttribute('align')||'';
  [...c.attributes].forEach(a=>{const k=a.name.toLowerCase(),v=a.value.trim();
    if(tag==='A'&&k==='href'&&/^(https?:|mailto:)/i.test(v))return;
    if(tag==='IMG'&&k==='src'&&/^data:image\/(png|jpe?g|gif|webp|svg\+xml)/i.test(v))return;
    if(tag==='IMG'&&k==='alt')return; c.removeAttribute(a.name)});
  if(tag==='IMG'&&!c.getAttribute('src')){c.remove();return}
  if(/^(left|center|right|justify)$/.test(al))c.setAttribute('style','text-align:'+al);
  if(tag==='A'){c.setAttribute('target','_blank');c.setAttribute('rel','noopener noreferrer')}
})}
function clean(html){const t=document.createElement('template');t.innerHTML=html||'';walk(t.content);return t.innerHTML}

/* ---------- sample covers (inline SVG) ---------- */
const cover1=svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#0f4c4a"/><circle cx="1060" cy="110" r="190" fill="#16605d"/><g transform="rotate(-6 520 330)"><rect x="250" y="90" width="560" height="470" rx="18" fill="#fff"/><text x="300" y="215" font-family="Georgia,serif" font-size="96" fill="#0f4c4a">Aa</text><rect x="300" y="250" width="420" height="16" rx="8" fill="#0f4c4a"/><rect x="300" y="292" width="460" height="10" rx="5" fill="#c7d8d6"/><rect x="300" y="316" width="430" height="10" rx="5" fill="#c7d8d6"/><rect x="300" y="340" width="450" height="10" rx="5" fill="#c7d8d6"/><rect x="300" y="380" width="8" height="70" fill="#e4472b"/><rect x="324" y="390" width="360" height="12" rx="6" fill="#9fb8b5"/><rect x="324" y="418" width="300" height="12" rx="6" fill="#9fb8b5"/><circle cx="310" cy="488" r="6" fill="#e4472b"/><rect x="330" y="482" width="260" height="10" rx="5" fill="#c7d8d6"/><circle cx="310" cy="516" r="6" fill="#e4472b"/><rect x="330" y="510" width="220" height="10" rx="5" fill="#c7d8d6"/></g><g transform="rotate(38 900 380)"><rect x="860" y="160" width="56" height="400" rx="10" fill="#e4472b"/><rect x="860" y="160" width="56" height="70" rx="10" fill="#ffb4a2"/><path d="M860 560h56l-28 60z" fill="#ffd9cf"/><path d="M880 600h16l-8 20z" fill="#142120"/></g></svg>`);
const cover2=svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#ffd9b8"/><rect y="0" width="1200" height="200" fill="#ffc9a0"/><circle cx="860" cy="210" r="90" fill="#e4472b"/><path d="M0 330 Q200 230 420 300 T820 280 T1200 260 V630 H0Z" fill="#6f9e8f"/><rect y="320" width="1200" height="26" fill="#fff" opacity=".45"/><path d="M0 400 Q260 300 520 380 T1000 350 T1200 360 V630 H0Z" fill="#2f7c64"/><path d="M0 480 Q300 400 640 470 T1200 440 V630 H0Z" fill="#1d5a48"/><g fill="#0f3f33">${Array.from({length:22},(_,i)=>`<circle cx="${40+i*55}" cy="${535+(i%3)*14}" r="${22+(i%4)*4}"/>`).join('')}</g><g fill="#c9381e">${Array.from({length:18},(_,i)=>`<circle cx="${60+i*64}" cy="${528+(i%2)*18}" r="5"/>`).join('')}</g><path d="M0 600 Q600 560 1200 600 V630 H0Z" fill="#0f3f33"/></svg>`);
const fig1=svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 360"><rect width="900" height="360" rx="20" fill="#eef5f4"/><g font-family="Inter,Arial" font-size="22" font-weight="700" fill="#0f4c4a"><text x="60" y="70">Headline</text><text x="60" y="160">Subheads</text><text x="60" y="250">Short paragraphs</text></g><rect x="320" y="48" width="520" height="30" rx="8" fill="#0f4c4a"/><rect x="320" y="138" width="360" height="22" rx="8" fill="#2f7c78"/><rect x="700" y="138" width="140" height="22" rx="8" fill="#2f7c78"/><rect x="320" y="228" width="520" height="12" rx="6" fill="#9fb8b5"/><rect x="320" y="250" width="470" height="12" rx="6" fill="#9fb8b5"/><rect x="320" y="290" width="520" height="12" rx="6" fill="#9fb8b5"/><rect x="320" y="312" width="300" height="12" rx="6" fill="#9fb8b5"/><circle cx="40" cy="64" r="8" fill="#e4472b"/><circle cx="40" cy="154" r="8" fill="#e4472b"/><circle cx="40" cy="244" r="8" fill="#e4472b"/></svg>`);

const SAMPLES=[
{id:'sample-format',title:'How to format a blog post people actually finish',excerpt:'Good formatting is invisible. Here is the simple structure that keeps readers scrolling to the last line.',category:'Writing',author:'Inkwell Editors',date:'2026-12-12',status:'published',cover:cover1,content:`<p>Most readers decide in about ten seconds whether a post is worth their time. They don't read first. They <strong>scan</strong>. Your formatting is what they see while they decide.</p><h2>Start with a promise</h2><p>Your first paragraph should say what the reader gets by the end. Skip the warm-up. If the post teaches something, name the outcome in the opening two sentences.</p><figure><img src="${fig1}" alt="Diagram of a well-structured post: headline, subheads, short paragraphs"><figcaption>The skeleton of a scannable post.</figcaption></figure><h2>Use headings as a table of contents</h2><p>Someone who reads only your headings should still understand the argument. Write them as statements, not labels:</p><ul><li><em>Weak:</em> "Introduction"</li><li><em>Strong:</em> "Readers scan before they read"</li></ul><h3>Keep paragraphs short</h3><p>Three to four lines on a phone is plenty. White space is not wasted space; it is where the eye rests.</p><blockquote>Formatting is a courtesy. It tells the reader you respected their time.</blockquote><h2>A quick checklist before you publish</h2><ol><li>Does the title say what the post delivers?</li><li>Can you skim the headings and get the gist?</li><li>Is there at least one image, list or quote to break up long text?</li><li>Did you read it once out loud?</li></ol><h3>Bonus: show code cleanly</h3><p>If you write about tech, use a code block so spacing survives:</p><pre><code>function readingTime(words) {\n  return Math.ceil(words / 200) + ' min read';\n}</code></pre><hr><p>That's it. Open the editor, try a heading, a list and a photo, and see how it reads.</p>`},
{id:'sample-coorg',title:'Three slow days in Coorg',excerpt:'Misty mornings, coffee estates and a lot of doing nothing. A gentle itinerary for the hills of Kodagu.',category:'Travel',author:'Inkwell Editors',date:'2026-12-05',status:'published',cover:cover2,content:`<p>Coorg is a five-hour drive from Bengaluru, and the change is immediate: the air cools, the roads narrow, and everything smells faintly of coffee and wet earth. This is a trip for slowing down.</p><h2>Day 1: Arrive and do very little</h2><p>Check into a homestay on a working estate. Most hosts will walk you through the plantation in the evening and explain how the beans go from cherry to cup.</p><blockquote>The best thing to pack for Coorg is an empty afternoon.</blockquote><h2>Day 2: Waterfalls and viewpoints</h2><ul><li><strong>Morning:</strong> Abbey Falls before the crowds arrive.</li><li><strong>Afternoon:</strong> Raja's Seat for the valley view and the sunset.</li><li><strong>Evening:</strong> Try pandi curry with akki roti at a local restaurant.</li></ul><h2>Day 3: Monastery and the road home</h2><p>Stop at the Namdroling Monastery in Bylakuppe on the way back. The golden temple hall is quiet, vast, and worth an hour.</p><h3>Good to know</h3><ol><li>October to March is the most comfortable season.</li><li>Carry a light jacket; mornings are chilly.</li><li>Book homestays early on long weekends.</li></ol><p style="text-align:center"><em>Have a favourite Coorg spot? Write your own post and share it.</em></p>`}
];

/* ---------- data ---------- */
function getPosts(){if(memPosts)return memPosts;let p=store.get(KEY,null);if(!Array.isArray(p)){p=SAMPLES.slice();store.set(KEY,p)}memPosts=p;return p}
function savePosts(p){memPosts=p;if(!store.set(KEY,p))toast('Browser storage is full. Use smaller photos or delete a post.')}

/* ---------- UI helpers ---------- */
let tT;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tT);tT=setTimeout(()=>t.classList.remove('on'),2600)}
function modal({title,text,ok='OK',danger=false,link=false}){return new Promise(res=>{
  const m=$('#modal');$('#mTitle').textContent=title;$('#mText').textContent=text||'';$('#mText').hidden=!text;$('#mField').hidden=!link;
  const y=$('#mYes');y.textContent=ok;y.style.background=danger?'#c9381e':'';m.hidden=false;
  if(link){$('#mUrl').value='';$('#mLabel').value=link.label||'';setTimeout(()=>$('#mUrl').focus(),30)}else setTimeout(()=>y.focus(),30);
  const done=v=>{m.hidden=true;y.onclick=n.onclick=m.onclick=document.onkeydown=null;res(v)};const n=$('#mNo');
  y.onclick=()=>done(link?{url:$('#mUrl').value.trim(),label:$('#mLabel').value.trim()}:true);n.onclick=()=>done(false);
  m.onclick=e=>{if(e.target===m)done(false)};document.onkeydown=e=>{if(e.key==='Escape')done(false);if(e.key==='Enter'&&link)y.click()};
})}

/* ---------- views ---------- */
const state={view:'home',postId:null,tab:'published',cat:'All',q:'',editId:null,dirty:false};
function show(v){state.view=v;['login','home','post','editor'].forEach(x=>$('#'+x).hidden=x!==v);$('#top').hidden=v==='login';$('#foot').hidden=v==='login'||v==='editor';window.scrollTo(0,0)}

function cardHTML(p){return `<button class="card" data-open="${esc(p.id)}"><img class="cv" src="${esc(p.cover||cover1)}" alt=""><div class="bd"><span class="tag">${esc(p.category||'General')}${p.status==='draft'?'<span class="draft">Draft</span>':''}</span><h3>${esc(p.title||'Untitled')}</h3><p>${esc(p.excerpt||plain(p.content).slice(0,170))}</p><span class="meta">${esc(p.author||'Demo@123')} · ${fmtDate(p.date)} · ${mins(p.content)} min read</span></div></button>`}

function renderHome(){
  const all=getPosts(),pub=all.filter(p=>p.status==='published').sort((a,b)=>b.date.localeCompare(a.date)||(b.updated||0)-(a.updated||0));
  const f=pub[0];
  $('#featured').innerHTML=f?`<button class="feat" data-open="${esc(f.id)}"><img src="${esc(f.cover||cover1)}" alt=""><div><span class="tag">Latest · ${esc(f.category||'General')}</span><h2>${esc(f.title)}</h2><span class="meta">${esc(f.author||'Demo@123')} · ${fmtDate(f.date)} · ${mins(f.content)} min read</span></div></button>`:'';
  const cats=['All',...new Set(all.map(p=>p.category||'General'))];
  if(!cats.includes(state.cat))state.cat='All';
  $('#chips').innerHTML=cats.map(c=>`<button class="chip" data-cat="${esc(c)}" aria-pressed="${c===state.cat}">${esc(c)}</button>`).join('');
  $('#catList').innerHTML=cats.slice(1).map(c=>`<option value="${esc(c)}">`).join('');
  $$('.tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===state.tab));
  const q=state.q.toLowerCase();
  const list=all.filter(p=>p.status===state.tab&&(state.cat==='All'||(p.category||'General')===state.cat)&&(!q||(p.title+' '+p.excerpt+' '+plain(p.content)+' '+p.category).toLowerCase().includes(q))).sort((a,b)=>b.date.localeCompare(a.date)||(b.updated||0)-(a.updated||0));
  $('#grid').innerHTML=list.length?list.map(cardHTML).join(''):`<div class="empty">${state.tab==='draft'?'No drafts yet. Save a post as a draft to see it here.':'No posts match. Try another search or write something new.'}<br><br><button class="btn pri" data-new>Write a post</button></div>`;
}

function renderPost(id){
  const p=getPosts().find(x=>x.id===id);if(!p){go('home');return}
  state.postId=id;
  $('#post').innerHTML=`<img class="cover" src="${esc(p.cover||cover1)}" alt=""><article class="art"><button class="btn ghost back" data-home>← All posts</button><span class="tag" style="display:block">${esc(p.category||'General')}${p.status==='draft'?'<span class="draft">Draft</span>':''}</span><h1>${esc(p.title)}</h1>${p.excerpt?`<p class="meta" style="font-size:19px;margin:0 0 18px">${esc(p.excerpt)}</p>`:''}<div class="top"><div class="author"><span class="ava">${esc((p.author||'D')[0].toUpperCase())}</span><div><strong>${esc(p.author||'Demo@123')}</strong><div class="meta">${fmtDate(p.date)} · ${mins(p.content)} min read</div></div></div><div style="display:flex;gap:6px"><button class="btn" data-edit="${esc(p.id)}">Edit</button><button class="btn danger" data-del="${esc(p.id)}">Delete</button></div></div><div class="prose">${clean(p.content)}</div></article>`;
}

/* ---------- editor ---------- */
const ed=$('#ed');let cover='',savedRange=null;
function autoGrow(t){t.style.height='auto';t.style.height=t.scrollHeight+'px'}
function renderCover(){$('#coverBox').innerHTML=cover?`<div class="cvp"><img src="${esc(cover)}" alt="Cover"><div class="acts"><button class="btn" type="button" id="cvChange">Change</button><button class="btn" type="button" id="cvRemove">Remove</button></div></div>`:`<div class="drop" id="cvDrop" tabindex="0" role="button"><div><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg><div><strong>Add a cover photo</strong></div><div style="font-size:14px">Click to upload or drop an image here · JPG, PNG, WebP, GIF up to 10 MB</div></div></div>`}
function readEditor(){return{id:state.editId,title:$('#edTitle').value,excerpt:$('#edExcerpt').value,category:$('#edCat').value,author:$('#edAuthor').value,cover,content:ed.innerHTML}}
function fillEditor(d){state.editId=d.id||null;$('#edTitle').value=d.title||'';$('#edExcerpt').value=d.excerpt||'';$('#edCat').value=d.category||'';$('#edAuthor').value=d.author||'Demo@123';cover=d.cover||'';ed.innerHTML=clean(d.content||'');renderCover();setTimeout(()=>{autoGrow($('#edTitle'));autoGrow($('#edExcerpt'))});updateWC();
  const ex=d.id&&getPosts().find(p=>p.id===d.id);$('#edLabel').textContent=ex?'Edit post':'New post';$('#edPublish').textContent=ex&&ex.status==='published'?'Update':'Publish';$('#edStatus').textContent=ex?'Last saved '+fmtDate(ex.date):'Not saved yet';
  $('#pv').hidden=true;$('#edForm').hidden=false;$('#edPreview').textContent='Preview';state.dirty=false}
function openEditor(id){show('editor');const p=id&&getPosts().find(x=>x.id===id);fillEditor(p?{...p}:{});if(!p)setTimeout(()=>$('#edTitle').focus(),50)}
function updateWC(){const w=words(ed.innerHTML);$('#wc').textContent=`${w} word${w===1?'':'s'} · ${Math.max(1,Math.round(w/200))} min read`}
function saveSel(){const s=getSelection();if(s.rangeCount&&ed.contains(s.anchorNode))savedRange=s.getRangeAt(0).cloneRange()}
function restoreSel(){ed.focus();if(savedRange){const s=getSelection();s.removeAllRanges();s.addRange(savedRange)}}
function exec(c,v=null){restoreSel();document.execCommand(c,false,v);saveSel();syncTB();state.dirty=true;updateWC()}
function syncTB(){['bold','italic','underline','strikeThrough','insertUnorderedList','insertOrderedList','justifyLeft','justifyCenter','justifyRight'].forEach(c=>{const b=$(`.tb [data-c="${c}"]`);let on=false;try{on=document.queryCommandState(c)}catch(e){}b.setAttribute('aria-pressed',on)});
  let v='p';try{v=(document.queryCommandValue('formatBlock')||'p').toLowerCase().replace(/[<>]/g,'')}catch(e){}$('#blk').value=['h2','h3','h4','blockquote','pre'].includes(v)?v:'p'}
function insertHTML(h){restoreSel();document.execCommand('insertHTML',false,h);saveSel();state.dirty=true;updateWC()}

function compress(file,max=1400,q=.82){return new Promise((res,rej)=>{
  if(!file||!/^image\//.test(file.type))return rej(new Error('Please choose an image file.'));
  if(file.size>10*1024*1024)return rej(new Error('That image is over 10 MB.'));
  const r=new FileReader();r.onerror=()=>rej(new Error('Could not read the file.'));
  r.onload=()=>{if(file.type==='image/gif'&&file.size<1.5e6)return res(r.result);const img=new Image();img.onerror=()=>rej(new Error('Could not open that image.'));img.onload=()=>{let w=img.naturalWidth,h=img.naturalHeight;const s=Math.min(1,max/Math.max(w,h));w=Math.round(w*s);h=Math.round(h*s);const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(img,0,0,w,h);let out=c.toDataURL('image/webp',q);if(!out.startsWith('data:image/webp'))out=c.toDataURL('image/jpeg',q);res(out)};img.src=r.result};r.readAsDataURL(file)})}
async function setCover(file){try{toast('Uploading cover…');cover=await compress(file,1600);renderCover();state.dirty=true;toast('Cover photo added')}catch(e){toast(e.message)}}
async function addInline(file){try{toast('Uploading photo…');const src=await compress(file);const alt=esc(file.name.replace(/\.[^.]+$/,'').replace(/[-_]+/g,' '));insertHTML(`<figure><img src="${src}" alt="${alt}"><figcaption>${alt||'Photo caption'}</figcaption></figure><p><br></p>`);toast('Photo added. Click the caption to edit it.')}catch(e){toast(e.message)}}

async function persist(status){
  const d=readEditor();const title=d.title.trim();
  if(status==='published'&&!title){toast('Add a title before publishing');$('#edTitle').focus();return}
  if(status==='published'&&words(d.content)<3){toast('Write a little more before publishing');ed.focus();return}
  const posts=getPosts().slice();const i=posts.findIndex(p=>p.id===d.id);
  const rec={id:d.id||uid(),title:title||'Untitled draft',excerpt:d.excerpt.trim(),category:d.category.trim()||'General',author:d.author.trim()||'Demo@123',cover:d.cover,content:clean(d.content),date:today(),updated:Date.now(),status};
  if(i>=0)posts[i]=rec;else posts.unshift(rec);
  savePosts(posts);state.editId=rec.id;state.dirty=false;
  if(status==='published'){toast(i>=0?'Post updated':'Post published');go('post',rec.id)}
  else{toast('Draft saved');$('#edStatus').textContent='Draft saved just now';$('#edLabel').textContent='Edit post'}
}

/* ---------- navigation ---------- */
async function go(v,id){
  if(state.view==='editor'&&state.dirty&&v!=='editor'){if(!await modal({title:'Leave without saving?',text:'Your changes to this post will be lost.',ok:'Discard changes',danger:true}))return;state.dirty=false}
  if(v==='home'){show('home');renderHome()}else if(v==='post'){show('post');renderPost(id)}else if(v==='editor')openEditor(id)
}

/* ---------- events ---------- */
$('#loginForm').addEventListener('submit',e=>{e.preventDefault();const u=$('#lgUser').value.trim(),p=$('#lgPass').value;
  if(!u||!p){$('#lgErr').textContent='Please enter your login ID and password.';return}
  if(u===USER&&p===PASS){authed=true;sess.set(true);$('#lgErr').textContent='';$('#lgPass').value='';go('home');toast('Signed in. Welcome back!')}
  else{$('#lgErr').textContent='Incorrect login ID or password.';const f=$('#loginForm');f.classList.remove('shake');void f.offsetWidth;f.classList.add('shake')}});
$('#pwToggle').onclick=()=>{const i=$('#lgPass'),s=i.type==='password';i.type=s?'text':'password';$('#pwToggle').textContent=s?'Hide':'Show'};
$('#navOut').onclick=async()=>{if(state.view==='editor'&&state.dirty&&!await modal({title:'Log out?',text:'Unsaved changes in the editor will be lost.',ok:'Log out',danger:true}))return;state.dirty=false;authed=false;sess.set(false);$('#lgUser').value='';show('login')};
$('#goHome').onclick=e=>{e.preventDefault();go('home')};$('#navHome').onclick=()=>go('home');$('#navWrite').onclick=()=>go('editor');$('#heroWrite').onclick=()=>go('editor');

document.addEventListener('click',async e=>{const t=e.target.closest('[data-open],[data-cat],[data-tab],[data-edit],[data-del],[data-home],[data-new]');if(!t)return;
  if(t.dataset.open)go('post',t.dataset.open);
  else if(t.dataset.cat){state.cat=t.dataset.cat;renderHome()}
  else if(t.dataset.tab){state.tab=t.dataset.tab;renderHome()}
  else if(t.dataset.edit)go('editor',t.dataset.edit);
  else if(t.hasAttribute('data-home'))go('home');
  else if(t.hasAttribute('data-new'))go('editor');
  else if(t.dataset.del){const p=getPosts().find(x=>x.id===t.dataset.del);if(await modal({title:'Delete this post?',text:`“${p?.title||'Untitled'}” will be removed permanently from this browser.`,ok:'Delete',danger:true})){savePosts(getPosts().filter(x=>x.id!==t.dataset.del));toast('Post deleted');go('home')}}
});
$('#q').addEventListener('input',e=>{state.q=e.target.value;renderHome()});

['edTitle','edExcerpt'].forEach(i=>$('#'+i).addEventListener('input',e=>{autoGrow(e.target);state.dirty=true}));
$('#edTitle').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('#edExcerpt').focus()}});
$('#edExcerpt').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();ed.focus()}});
['edCat','edAuthor'].forEach(i=>$('#'+i).addEventListener('input',()=>state.dirty=true));

$('#coverBox').addEventListener('click',e=>{if(e.target.closest('#cvDrop,#cvChange'))$('#coverFile').click();if(e.target.closest('#cvRemove')){cover='';renderCover();state.dirty=true}});
$('#coverBox').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.id==='cvDrop'){e.preventDefault();$('#coverFile').click()}});
$('#coverBox').addEventListener('dragover',e=>{e.preventDefault();$('#cvDrop')?.classList.add('over')});
$('#coverBox').addEventListener('dragleave',()=>$('#cvDrop')?.classList.remove('over'));
$('#coverBox').addEventListener('drop',e=>{e.preventDefault();$('#cvDrop')?.classList.remove('over');const f=e.dataTransfer.files[0];if(f)setCover(f)});
$('#coverFile').onchange=e=>{const f=e.target.files[0];if(f)setCover(f);e.target.value=''};
$('#inlineFile').onchange=e=>{const f=e.target.files[0];if(f)addInline(f);e.target.value=''};

$('#tb').addEventListener('mousedown',e=>{if(e.target.closest('button'))e.preventDefault()});
$('#tb').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const c=b.dataset.c;
  if(c==='image'){saveSel();$('#inlineFile').click();return}
  if(c==='link'){saveSel();const sel=savedRange?savedRange.toString():'';const r=await modal({title:'Insert link',ok:'Add link',link:{label:sel}});if(!r||!r.url)return;let url=r.url;if(!/^(https?:|mailto:)/i.test(url))url='https://'+url;
    if(sel&&!r.label||r.label===sel){exec('createLink',url)}else insertHTML(`<a href="${esc(url)}">${esc(r.label||url)}</a>&nbsp;`);ed.innerHTML=clean(ed.innerHTML);return}
  if(c==='code'){restoreSel();const s=getSelection().toString();insertHTML(`<code>${esc(s||'code')}</code>&#8203;`);return}
  exec(c)});
$('#blk').onchange=e=>{exec('formatBlock','<'+e.target.value+'>')};
ed.addEventListener('keyup',()=>{saveSel();syncTB()});ed.addEventListener('mouseup',()=>{saveSel();syncTB()});
ed.addEventListener('input',()=>{state.dirty=true;updateWC()});
ed.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('.tb [data-c=link]').click()}});
ed.addEventListener('paste',e=>{const cd=e.clipboardData;const img=[...cd.files].find(f=>/^image\//.test(f.type));if(img){e.preventDefault();saveSel();addInline(img);return}
  const h=cd.getData('text/html');if(h){e.preventDefault();saveSel();insertHTML(clean(h))}});
ed.addEventListener('dragover',e=>{if([...e.dataTransfer.types].includes('Files'))e.preventDefault()});
ed.addEventListener('drop',e=>{const f=[...e.dataTransfer.files].find(f=>/^image\//.test(f.type));if(!f)return;e.preventDefault();
  let r=null;if(document.caretRangeFromPoint)r=document.caretRangeFromPoint(e.clientX,e.clientY);else if(document.caretPositionFromPoint){const p=document.caretPositionFromPoint(e.clientX,e.clientY);if(p){r=document.createRange();r.setStart(p.offsetNode,p.offset)}}
  if(r)savedRange=r;addInline(f)});
ed.addEventListener('click',e=>{$$('#ed img.sel').forEach(i=>i.classList.remove('sel'));if(e.target.tagName==='IMG'){e.target.classList.add('sel')}});
ed.addEventListener('keydown',e=>{const s=$('#ed img.sel');if(s&&(e.key==='Delete'||e.key==='Backspace')){e.preventDefault();(s.closest('figure')||s).remove();state.dirty=true;updateWC()}});

$('#edPreview').onclick=()=>{const pv=$('#pv'),on=pv.hidden;if(on){const d=readEditor();pv.innerHTML=`${d.cover?`<img src="${esc(d.cover)}" alt="" style="border-radius:12px;width:100%;aspect-ratio:1200/630;object-fit:cover;margin-bottom:20px">`:''}<span class="tag">${esc(d.category||'General')}</span><h1 style="font-size:clamp(32px,5vw,46px);margin:8px 0 10px">${esc(d.title||'Untitled')}</h1>${d.excerpt?`<p class="meta" style="font-size:18px">${esc(d.excerpt)}</p>`:''}<div class="prose" style="margin-top:20px">${clean(d.content)||'<p class="meta">Nothing written yet.</p>'}</div>`}
  pv.hidden=!on;$('#edForm').hidden=on;$('#edPreview').textContent=on?'Back to editing':'Preview';window.scrollTo(0,0)};
$('#edDraft').onclick=()=>persist('draft');$('#edPublish').onclick=()=>persist('published');
$('#edCancel').onclick=()=>{const id=state.editId;go(id&&getPosts().find(p=>p.id===id)?'post':'home',id)};
document.addEventListener('keydown',e=>{if(state.view==='editor'&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();persist(getPosts().find(p=>p.id===state.editId)?.status==='published'?'published':'draft')}});
addEventListener('beforeunload',e=>{if(state.view==='editor'&&state.dirty){e.preventDefault();e.returnValue=''}});

/* ---------- boot (keeps unsaved editor work across page updates) ---------- */
const hot=window.claude?.hot;
hot?.snapshot?.(()=>({view:state.view,postId:state.postId,tab:state.tab,cat:state.cat,draft:state.view==='editor'?readEditor():null,dirty:state.dirty}));
function start(d){d=d||{};authed=sess.get();if(!authed){show('login');return}
  state.tab=d.tab||'published';state.cat=d.cat||'All';
  if(d.view==='editor'&&d.draft){show('editor');fillEditor(d.draft);state.dirty=!!d.dirty}
  else if(d.view==='post'&&d.postId){show('post');renderPost(d.postId)}
  else{show('home');renderHome()}}
hot?.ready?hot.ready(start):start(hot?.data??{});
}

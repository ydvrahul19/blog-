/* Inkwell blog app */
{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
/* ---------- server API ---------- */
async function api(path,{method='GET',body}={}){
  let r;try{r=await fetch(path,{method,credentials:'same-origin',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined})}
  catch(e){throw new Error('Network error. Check your connection and try again.')}
  let d={};try{d=await r.json()}catch(e){}
  if(r.status===401&&path!=='/api/login'&&authed){authed=false;state.dirty=false;show('login');$('#lgErr').textContent='Your session expired. Please sign in again.'}
  if(!r.ok)throw Object.assign(new Error(d.error||('Request failed ('+r.status+')')),{status:r.status});
  return d}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtDate=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})};
const words=h=>{const t=document.createElement('div');t.innerHTML=h;return (t.textContent||'').trim().split(/\s+/).filter(Boolean).length};
const plain=h=>{const t=document.createElement('div');t.innerHTML=h;return (t.textContent||'').replace(/\s+/g,' ').trim()};
const mins=h=>Math.max(1,Math.round(words(h)/200));
const svgUri=s=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);
let authed=false,me='',posts=[];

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
    if(tag==='IMG'&&k==='src'&&/^(https:\/\/|data:image\/(png|jpe?g|gif|webp|svg\+xml))/i.test(v))return;
    if(tag==='IMG'&&k==='alt')return; c.removeAttribute(a.name)});
  if(tag==='IMG'&&!c.getAttribute('src')){c.remove();return}
  if(/^(left|center|right|justify)$/.test(al))c.setAttribute('style','text-align:'+al);
  if(tag==='A'){c.setAttribute('target','_blank');c.setAttribute('rel','noopener noreferrer')}
})}
function clean(html){const t=document.createElement('template');t.innerHTML=html||'';walk(t.content);return t.innerHTML}

/* ---------- fallback cover (inline SVG) ---------- */
const cover1=svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#0f4c4a"/><circle cx="1060" cy="110" r="190" fill="#16605d"/><g transform="rotate(-6 520 330)"><rect x="250" y="90" width="560" height="470" rx="18" fill="#fff"/><text x="300" y="215" font-family="Georgia,serif" font-size="96" fill="#0f4c4a">Aa</text><rect x="300" y="250" width="420" height="16" rx="8" fill="#0f4c4a"/><rect x="300" y="292" width="460" height="10" rx="5" fill="#c7d8d6"/><rect x="300" y="316" width="430" height="10" rx="5" fill="#c7d8d6"/><rect x="300" y="340" width="450" height="10" rx="5" fill="#c7d8d6"/><rect x="300" y="380" width="8" height="70" fill="#e4472b"/><rect x="324" y="390" width="360" height="12" rx="6" fill="#9fb8b5"/><rect x="324" y="418" width="300" height="12" rx="6" fill="#9fb8b5"/><circle cx="310" cy="488" r="6" fill="#e4472b"/><rect x="330" y="482" width="260" height="10" rx="5" fill="#c7d8d6"/><circle cx="310" cy="516" r="6" fill="#e4472b"/><rect x="330" y="510" width="220" height="10" rx="5" fill="#c7d8d6"/></g><g transform="rotate(38 900 380)"><rect x="860" y="160" width="56" height="400" rx="10" fill="#e4472b"/><rect x="860" y="160" width="56" height="70" rx="10" fill="#ffb4a2"/><path d="M860 560h56l-28 60z" fill="#ffd9cf"/><path d="M880 600h16l-8 20z" fill="#142120"/></g></svg>`);


/* ---------- data ---------- */
const getPosts=()=>posts;
async function loadPosts(){posts=(await api('/api/posts')).posts||[];return posts}
function setBusy(b,on,label){if(!b)return;if(on){b.dataset.t=b.textContent;b.textContent=label;b.disabled=true}else{b.textContent=b.dataset.t||b.textContent;b.disabled=false}}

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

function cardHTML(p){return `<button class="card" data-open="${esc(p.id)}"><img class="cv" src="${esc(p.cover||cover1)}" alt=""><div class="bd"><span class="tag">${esc(p.category||'General')}${p.status==='draft'?'<span class="draft">Draft</span>':''}</span><h3>${esc(p.title||'Untitled')}</h3><p>${esc(p.excerpt||plain(p.content).slice(0,170))}</p><span class="meta">${esc(p.author||'Author')} · ${fmtDate(p.date)} · ${mins(p.content)} min read</span></div></button>`}

function renderHome(){
  const all=getPosts(),pub=all.filter(p=>p.status==='published').sort((a,b)=>b.date.localeCompare(a.date)||(b.updated||0)-(a.updated||0));
  const f=pub[0];
  $('#featured').innerHTML=f?`<button class="feat" data-open="${esc(f.id)}"><img src="${esc(f.cover||cover1)}" alt=""><div><span class="tag">Latest · ${esc(f.category||'General')}</span><h2>${esc(f.title)}</h2><span class="meta">${esc(f.author||'Author')} · ${fmtDate(f.date)} · ${mins(f.content)} min read</span></div></button>`:'';
  const cats=['All',...new Set(all.map(p=>p.category||'General'))];
  if(!cats.includes(state.cat))state.cat='All';
  $('#chips').innerHTML=cats.map(c=>`<button class="chip" data-cat="${esc(c)}" aria-pressed="${c===state.cat}">${esc(c)}</button>`).join('');
  $('#catList').innerHTML=cats.slice(1).map(c=>`<option value="${esc(c)}">`).join('');
  $$('.tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===state.tab));
  const q=state.q.toLowerCase();
  const list=all.filter(p=>p.status===state.tab&&(state.cat==='All'||(p.category||'General')===state.cat)&&(!q||(p.title+' '+p.excerpt+' '+plain(p.content)+' '+p.category).toLowerCase().includes(q))).sort((a,b)=>b.date.localeCompare(a.date)||(b.updated||0)-(a.updated||0));
  $('#grid').innerHTML=list.length?list.map(cardHTML).join(''):`<div class="empty">${state.tab==='draft'?'No drafts yet. Save a post as a draft to see it here.':'No posts match. Try another search or write something new.'}<br><br><button class="btn pri" data-new>Write a post</button></div>`;
}

async function renderPost(id){
  let p=getPosts().find(x=>x.id===id);
  if(!p){$('#post').innerHTML='<div class="art meta">Loading…</div>';try{p=(await api('/api/posts/'+encodeURIComponent(id))).post;posts.push(p)}catch(e){toast(e.message);go('home');return}}
  state.postId=id;
  $('#post').innerHTML=`<img class="cover" src="${esc(p.cover||cover1)}" alt=""><article class="art"><button class="btn ghost back" data-home>← All posts</button><span class="tag" style="display:block">${esc(p.category||'General')}${p.status==='draft'?'<span class="draft">Draft</span>':''}</span><h1>${esc(p.title)}</h1>${p.excerpt?`<p class="meta" style="font-size:19px;margin:0 0 18px">${esc(p.excerpt)}</p>`:''}<div class="top"><div class="author"><span class="ava">${esc((p.author||'D')[0].toUpperCase())}</span><div><strong>${esc(p.author||'Author')}</strong><div class="meta">${fmtDate(p.date)} · ${mins(p.content)} min read</div></div></div><div style="display:flex;gap:6px"><button class="btn" data-edit="${esc(p.id)}">Edit</button><button class="btn danger" data-del="${esc(p.id)}">Delete</button></div></div><div class="prose">${clean(p.content)}</div></article>`;
}

/* ---------- editor ---------- */
const ed=$('#ed');let cover='',savedRange=null;
function autoGrow(t){t.style.height='auto';t.style.height=t.scrollHeight+'px'}
function renderCover(){$('#coverBox').innerHTML=cover?`<div class="cvp"><img src="${esc(cover)}" alt="Cover"><div class="acts"><button class="btn" type="button" id="cvChange">Change</button><button class="btn" type="button" id="cvRemove">Remove</button></div></div>`:`<div class="drop" id="cvDrop" tabindex="0" role="button"><div><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg><div><strong>Add a cover photo</strong></div><div style="font-size:14px">Click to upload or drop an image here · JPG, PNG, WebP, GIF up to 10 MB</div></div></div>`}
function readEditor(){return{id:state.editId,title:$('#edTitle').value,excerpt:$('#edExcerpt').value,category:$('#edCat').value,author:$('#edAuthor').value,cover,content:ed.innerHTML}}
function fillEditor(d){state.editId=d.id||null;$('#edTitle').value=d.title||'';$('#edExcerpt').value=d.excerpt||'';$('#edCat').value=d.category||'';$('#edAuthor').value=d.author||me||'';cover=d.cover||'';ed.innerHTML=clean(d.content||'');renderCover();setTimeout(()=>{autoGrow($('#edTitle'));autoGrow($('#edExcerpt'))});updateWC();
  const ex=d.id&&getPosts().find(p=>p.id===d.id);$('#edLabel').textContent=ex?'Edit post':'New post';$('#edPublish').textContent=ex&&ex.status==='published'?'Update':'Publish';$('#edStatus').textContent=ex?'Last saved '+fmtDate(ex.date):'Not saved yet';
  $('#pv').hidden=true;$('#edForm').hidden=false;$('#edPreview').textContent='Preview';state.dirty=false}
function openEditor(id){show('editor');const p=id&&getPosts().find(x=>x.id===id);fillEditor(p?{...p}:{});if(!p)setTimeout(()=>{if(document.activeElement===document.body)$('#edTitle').focus()},50)}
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
async function upload(file,max){const data=await compress(file,max);return (await api('/api/upload',{method:'POST',body:{data}})).url}
async function setCover(file){try{toast('Uploading cover…');cover=await upload(file,1600);renderCover();state.dirty=true;toast('Cover photo added')}catch(e){toast(e.message)}}
async function addInline(file){try{toast('Uploading photo…');const sel=savedRange;const src=await upload(file,1400);savedRange=sel;const alt=esc(file.name.replace(/\.[^.]+$/,'').replace(/[-_]+/g,' '));insertHTML(`<figure><img src="${src}" alt="${alt}"><figcaption>${alt||'Photo caption'}</figcaption></figure><p><br></p>`);toast('Photo added. Click the caption to edit it.')}catch(e){toast(e.message)}}

async function persist(status){
  const d=readEditor();const title=d.title.trim();
  if(status==='published'&&!title){toast('Add a title before publishing');$('#edTitle').focus();return}
  if(status==='published'&&words(d.content)<3){toast('Write a little more before publishing');ed.focus();return}
  const exists=!!d.id&&posts.some(p=>p.id===d.id);
  const body={title,excerpt:d.excerpt.trim(),category:d.category.trim(),author:d.author.trim(),cover:d.cover,content:clean(d.content),status};
  const btn=status==='published'?$('#edPublish'):$('#edDraft');if(btn.disabled)return;
  setBusy(btn,true,'Saving…');let rec;
  try{rec=(await api(exists?'/api/posts/'+encodeURIComponent(d.id):'/api/posts',{method:exists?'PUT':'POST',body})).post}
  catch(e){setBusy(btn,false);toast(e.message);return}
  setBusy(btn,false);
  const i=posts.findIndex(p=>p.id===rec.id);if(i>=0)posts[i]=rec;else posts.unshift(rec);
  state.editId=rec.id;state.dirty=false;
  if(status==='published'){toast(exists?'Post updated':'Post published');go('post',rec.id)}
  else{toast('Draft saved');$('#edStatus').textContent='Draft saved just now';$('#edLabel').textContent='Edit post'}
}

/* ---------- navigation ---------- */
async function go(v,id){
  if(state.view==='editor'&&state.dirty&&v!=='editor'){if(!await modal({title:'Leave without saving?',text:'Your changes to this post will be lost.',ok:'Discard changes',danger:true}))return;state.dirty=false}
  if(v==='home'){show('home');renderHome();try{await loadPosts();if(state.view==='home')renderHome()}catch(e){toast(e.message)}}else if(v==='post'){show('post');renderPost(id)}else if(v==='editor')openEditor(id)
}

/* ---------- events ---------- */
$('#loginForm').addEventListener('submit',async e=>{e.preventDefault();const u=$('#lgUser').value.trim(),p=$('#lgPass').value,b=$('#loginForm button[type=submit]');
  if(!u||!p){$('#lgErr').textContent='Please enter your login ID and password.';return}
  if(b.disabled)return;setBusy(b,true,'Signing in…');
  try{me=(await api('/api/login',{method:'POST',body:{username:u,password:p}})).user;authed=true;$('#lgErr').textContent='';$('#lgPass').value='';setAva();go('home');toast('Signed in. Welcome back!')}
  catch(err){$('#lgErr').textContent=err.message;const f=$('#loginForm');f.classList.remove('shake');void f.offsetWidth;f.classList.add('shake')}
  finally{setBusy(b,false)}});
function setAva(){const a=$('.ava');a.textContent=(me||'D')[0].toUpperCase();a.title=me}
$('#pwToggle').onclick=()=>{const i=$('#lgPass'),s=i.type==='password';i.type=s?'text':'password';$('#pwToggle').textContent=s?'Hide':'Show'};
$('#navOut').onclick=async()=>{if(state.view==='editor'&&state.dirty&&!await modal({title:'Log out?',text:'Unsaved changes in the editor will be lost.',ok:'Log out',danger:true}))return;state.dirty=false;try{await api('/api/logout',{method:'POST'})}catch(e){}authed=false;posts=[];$('#lgUser').value='';show('login')};
$('#goHome').onclick=e=>{e.preventDefault();go('home')};$('#navHome').onclick=()=>go('home');$('#navWrite').onclick=()=>go('editor');$('#heroWrite').onclick=()=>go('editor');

document.addEventListener('click',async e=>{const t=e.target.closest('[data-open],[data-cat],[data-tab],[data-edit],[data-del],[data-home],[data-new]');if(!t)return;
  if(t.dataset.open)go('post',t.dataset.open);
  else if(t.dataset.cat){state.cat=t.dataset.cat;renderHome()}
  else if(t.dataset.tab){state.tab=t.dataset.tab;renderHome()}
  else if(t.dataset.edit)go('editor',t.dataset.edit);
  else if(t.hasAttribute('data-home'))go('home');
  else if(t.hasAttribute('data-new'))go('editor');
  else if(t.dataset.del){const p=getPosts().find(x=>x.id===t.dataset.del);if(await modal({title:'Delete this post?',text:`“${p?.title||'Untitled'}” will be deleted permanently.`,ok:'Delete',danger:true})){try{await api('/api/posts/'+encodeURIComponent(t.dataset.del),{method:'DELETE'});posts=posts.filter(x=>x.id!==t.dataset.del);toast('Post deleted');go('home')}catch(err){toast(err.message)}}}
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
async function start(d){d=d||{};
  try{me=(await api('/api/me')).user||''}catch(e){me=''}
  authed=!!me;if(!authed){show('login');return}
  setAva();state.tab=d.tab||'published';state.cat=d.cat||'All';
  try{await loadPosts()}catch(e){toast(e.message)}
  if(d.view==='editor'&&d.draft){show('editor');fillEditor(d.draft);state.dirty=!!d.dirty}
  else if(d.view==='post'&&d.postId){show('post');renderPost(d.postId)}
  else{show('home');renderHome()}}
hot?.ready?hot.ready(start):start(hot?.data??{});
}

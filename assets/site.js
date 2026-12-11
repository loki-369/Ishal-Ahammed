// hi! if you're reading this, the whole site is hand-written HTML, CSS and JS. have a look around.
(() => {
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],root=document.documentElement;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const body=document.body;

/* ---------- theme toggle (same storage key as before: ia-theme) ---------- */
const tg=$('#tg'),tgl=$('span',tg),meta=$('meta[name=theme-color]');
const isDark=()=>root.dataset.theme?root.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;
const setLbl=()=>{const d=isDark();tgl.textContent=d?'light':'dark';meta.content=d?'#15130f':'#f3eee4'};
setLbl();
tg.onclick=()=>{root.dataset.theme=isDark()?'light':'dark';try{localStorage.setItem('ia-theme',root.dataset.theme)}catch(e){}setLbl()};

/* ---------- header: shadow, progress, active section, mobile menu ---------- */
const hdr=$('#hdr'),prog=$('#progress'),nav=$('#nav'),menu=$('#menu-btn');
const links=$$('#nav-list a'),targets=links.map(a=>document.getElementById(a.hash.slice(1))).filter(Boolean);
function setMenu(open){nav.classList.toggle('open',open);menu.setAttribute('aria-expanded',open);menu.textContent=open?'Close':'Menu'}
menu.onclick=()=>setMenu(!nav.classList.contains('open'));
links.forEach(a=>a.addEventListener('click',()=>setMenu(false)));
addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){setMenu(false);menu.focus()}});
document.addEventListener('click',e=>{if(nav.classList.contains('open')&&!nav.contains(e.target))setMenu(false)});
function activeSection(){
  let cur=targets[0];const line=innerHeight*.35;
  for(const t of targets){if(t.getBoundingClientRect().top<=line)cur=t}
  links.forEach(a=>a.setAttribute('aria-current',a.hash==='#'+cur.id?'true':'false'));
}

/* ---------- reveals ---------- */
if(calm||!('IntersectionObserver' in window))$$('.reveal').forEach(e=>e.classList.add('in'));
else{const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12,rootMargin:'0px 0px -40px'});
  $$('.reveal').forEach((e,i)=>{if(e.closest('.talk'))e.style.transitionDelay=(i%4)*90+'ms';io.observe(e)})}

/* ---------- speech helper: swap a bubble's text with a small fade ---------- */
function say(el,html){if(!el)return;if(calm){el.innerHTML=html;return}el.classList.add('swap');clearTimeout(el._t);el._t=setTimeout(()=>{el.innerHTML=html;el.classList.remove('swap')},180)}
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- chapter three: the shelf of interests ---------- */
const objs=$$('.obj'),intSay=$('#int-say');
objs.forEach(o=>{
  const pick=()=>{objs.forEach(x=>x.setAttribute('aria-pressed',x===o));say(intSay,'<b>'+esc(o.dataset.title)+'</b>'+esc(o.dataset.say))};
  o.addEventListener('click',pick);
  o.addEventListener('mouseenter',()=>{if(matchMedia('(hover:hover)').matches)pick()});
  o.addEventListener('focus',pick);
});

/* ---------- chapter four: the exhibition (filter, shuffle, open all, R/E keys — all kept) ---------- */
const workList=$('.list'),fx=$('.fx'),cnt=$('#cnt'),curator=$('#curator-say'),mini=$('[data-say-mirror]');
const shuffleButton=$('#shuffle-work'),toggleButton=$('#toggle-work'),workStatus=$('#work-status');
const guide=html=>{say(curator,html);say(mini,html)};
const lines=["Here's something I've been working on.","Good pick. Have a look around.","The links are right there if you want to try it."];
let li=0;

$$('.flt button[data-k]').forEach(b=>b.onclick=()=>{
  $$('.flt button[data-k]').forEach(x=>x.setAttribute('aria-pressed',x===b));
  const k=b.dataset.k;let n=0;
  $$('.p').forEach(p=>{const on=k==='all'||p.dataset.k.split(' ').includes(k);p.hidden=!on;if(on)n++});
  cnt.textContent=n+(n===1?' project':' projects');
  if(fx)fx.hidden=!(k==='all'||fx.dataset.k.split(' ').includes(k));
  guide(k==='all'?'Everything, then. Take your time.':'Only the <b>'+esc(k)+'</b> ones. Good choice.');
  setTimeout(updateToggleLabel);
});

const visibleProjects=()=>$$('.p',workList).filter(p=>!p.hidden);
const renumberProjects=()=>$$('.p',workList).forEach((p,i)=>{const n=$('.n',p);if(n)n.textContent=String(i+1).padStart(2,'0')});
const reorderProjects=()=>{
  const projects=$$('.p',workList),original=[...projects];
  for(let i=projects.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[projects[i],projects[j]]=[projects[j],projects[i]]}
  if(projects.every((p,i)=>p===original[i]))projects.push(projects.shift());
  projects.forEach(p=>{p.open=false;workList.appendChild(p)});renumberProjects();
};
const shuffleProjects=(announce=true)=>{
  if(calm)reorderProjects();else{workList.classList.add('is-shuffling');setTimeout(()=>{reorderProjects();workList.classList.remove('is-shuffling')},150)}
  if(announce){workStatus.textContent='Projects shuffled into a new order.';guide('Shuffled! A different order every visit.')}
};
let allowMany=false;
const updateToggleLabel=()=>{const s=visibleProjects();toggleButton.textContent=s.length&&s.every(p=>p.open)?'close all −':'open all +'};
const toggleProjects=()=>{const s=visibleProjects(),open=!(s.length&&s.every(p=>p.open));allowMany=true;s.forEach(p=>p.open=open);setTimeout(()=>{allowMany=false;updateToggleLabel()},60);workStatus.textContent=open?'All visible projects opened.':'All visible projects closed.';guide(open?'All of them at once? Bold.':'Tidied up.')};
reorderProjects();updateToggleLabel();
shuffleButton.addEventListener('click',()=>shuffleProjects());toggleButton.addEventListener('click',toggleProjects);

// screenshots: drop assets/projects/<name>.webp in and it shows up when the project opens
function loadShot(p){if(p._shot||!p.dataset.shot)return;p._shot=1;const i=new Image();i.onload=()=>{const f=document.createElement('figure');f.className='shot';i.alt='Screenshot of '+$('h3',p).textContent;i.loading='lazy';f.appendChild(i);const bd=$('.body',p),gn=$('.gnote',bd);bd.insertBefore(f,gn?gn.nextSibling:bd.firstChild)};i.src=p.dataset.shot}

workList.addEventListener('toggle',e=>{
  const p=e.target;if(!p.matches('.p'))return;
  if(p.open){
    loadShot(p);
    if(!allowMany){visibleProjects().forEach(o=>{if(o!==p)o.open=false});
      const name=$('h3',p).textContent,aside=$('.aside',p);
      const msg=(aside&&li%2===1?esc(aside.textContent.replace('← ',''))+'.':lines[li%lines.length]);
      guide('<b>'+esc(name)+'</b> '+msg);li++;
      // on small screens the guide speaks from inside the opened project
      let g=$('.gnote',p);if(!g){g=document.createElement('p');g.className='gnote';g.setAttribute('aria-hidden','true');$('.body',p).prepend(g)}
      g.innerHTML='<img src="assets/character/head.webp" width="34" height="34" alt="">'+msg}
  }
  updateToggleLabel();
},true);
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey||/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))return;const k=e.key.toLowerCase();if(k==='r')shuffleProjects();if(k==='e')toggleProjects()});

// links elsewhere that open a project (e.g. TrueFund from the journey)
$$('[data-open]').forEach(a=>a.addEventListener('click',()=>{const p=document.getElementById(a.dataset.open);if(p){$$('.flt button[data-k="all"]')[0].click();p.open=true}}));

/* ---------- chapter five: the path fills as you walk it ---------- */
const path=$('#path'),stops=$$('.stop',path);
function walk(){
  const r=path.getBoundingClientRect(),start=innerHeight*.8,p=Math.max(0,Math.min(1,(start-r.top)/(r.height)));
  path.style.setProperty('--jp',calm?1:p.toFixed(3));
  stops.forEach(s=>s.classList.toggle('on',calm||s.getBoundingClientRect().top<start))
}

/* ---------- the ending (kept from the previous site): tilt, sun, cursor glow, rising smoke ---------- */
const end=$('#end'),eimg=$('img',end),tb=$('#top-btn'),rg=$('#ring'),sk=$('#smoke'),kx=sk.getContext('2d'),rnd=(a,b)=>a+Math.random()*(b-a);
function onEnd(){
  const r=end.getBoundingClientRect(),p=Math.max(0,Math.min(1,(innerHeight-r.top)/innerHeight)),W=end.clientWidth,H=end.clientHeight,nw=eimg.naturalWidth||1045,nh=eimg.naturalHeight||1280,s=Math.max(W/nw,H/nh),oy=Math.max(0,nh*s-H)*p*.62,k=1.12-.12*p;
  end.style.setProperty('--p',p.toFixed(3));
  end.style.setProperty('--sx',(.46*W+(((W-nw*s)/2+.46*nw*s)-.46*W)*k)+'px');end.style.setProperty('--sy',(.4*H+((.19*nh*s-oy)-.4*H)*k)+'px');
  tb.classList.toggle('show',scrollY>innerHeight*.8&&r.top>innerHeight*.4);
}
let SW=0,SH=0,mx=-999,my=-999,vis=false,run=false,lt=0,ps=[];
const spr=[0,1,2].map(()=>{const c=document.createElement('canvas');c.width=c.height=160;const x=c.getContext('2d');for(let i=0;i<16;i++){const a=Math.random()*6.3,d=Math.random()*46,cx0=80+Math.cos(a)*d,cy0=80+Math.sin(a)*d,g=x.createRadialGradient(cx0,cy0,0,cx0,cy0,rnd(22,52));g.addColorStop(0,'rgba(0,0,0,.17)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,160,160)}return c});
const mk=init=>({x:rnd(-.1,1.1),ttl:rnd(7,13),age:init?rnd(0,13):0,rise:rnd(.1,.24),amp:rnd(.02,.06),sw:rnd(.3,.8),ph:rnd(0,6.3),r:rnd(.07,.13),a:rnd(.5,.85),k:Math.floor(rnd(0,3)),rot:rnd(-.25,.25),ox:0,oy:0});
function fitS(){const r=end.getBoundingClientRect();SW=sk.width=Math.round(r.width*.5);SH=sk.height=Math.round(r.height*.5);ps=Array.from({length:Math.round(Math.min(80,Math.max(34,r.width/16)))},()=>mk(true))}
function drawS(dt){
  kx.clearRect(0,0,SW,SH);
  ps.forEach(p=>{
    p.age+=dt;if(p.age>=p.ttl)Object.assign(p,mk(false));
    const u=p.age/p.ttl,rad=p.r*SH*(1+u*.8),x=(p.x+Math.sin(p.age*p.sw+p.ph)*p.amp+u*.05)*SW+p.ox,y=SH*(1.05-u*p.rise)+p.oy,a=p.a*Math.pow(Math.sin(Math.PI*u),.7)*.9;
    if(mx>-900){const dx=x-mx,dy=y-my,d=Math.hypot(dx,dy),R=SH*.3;if(d<R&&d>1){p.ox+=dx/d*(1-d/R)*2.2;p.oy+=dy/d*(1-d/R)*2.2}}
    p.ox*=.97;p.oy*=.97;
    kx.save();kx.globalAlpha=a;kx.translate(x,y);kx.rotate(p.ph+p.age*p.rot);const S=rad*2.2;kx.drawImage(spr[p.k],-S/2,-S/2,S,S);kx.restore()})}
function smoke(t){if(!vis){run=false;return}const dt=Math.min(.05,(t-lt)/1000||.016);lt=t;drawS(dt);requestAnimationFrame(smoke)}
function start(){if(calm){drawS(0);return}if(!run){run=true;lt=performance.now();requestAnimationFrame(smoke)}}
new IntersectionObserver(es=>{vis=es[0].isIntersecting;if(vis)start()}).observe(end);
end.addEventListener('pointermove',e=>{const r=end.getBoundingClientRect();mx=(e.clientX-r.left)*.5;my=(e.clientY-r.top)*.5;end.style.setProperty('--gx',(e.clientX-r.left)+'px');end.style.setProperty('--gy',(e.clientY-r.top)+'px')});
end.addEventListener('pointerleave',()=>{mx=my=-999});
$$('[data-top]').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();scrollTo({top:0,behavior:calm?'auto':'smooth'})}));

/* ---------- one scroll loop for everything ---------- */
let ticking=false;
function frame(){
  ticking=false;
  const m=root.scrollHeight-innerHeight,sp=m>0?Math.min(1,scrollY/m):0;
  prog.style.setProperty('--sp',sp.toFixed(4));rg.style.strokeDashoffset=100*(1-sp);
  hdr.classList.toggle('scrolled',scrollY>8);
  activeSection();walk();onEnd();
}
const req=()=>{if(!ticking){ticking=true;requestAnimationFrame(frame)}};
addEventListener('scroll',req,{passive:true});
let lw=innerWidth,lh=innerHeight;addEventListener('resize',()=>{if(innerWidth!==lw||Math.abs(innerHeight-lh)>120){lw=innerWidth;lh=innerHeight;fitS()}req()});
fitS();frame();if(!eimg.complete)eimg.addEventListener('load',req);

/* ---------- loader + 404 / offline states (kept) ---------- */
const loader=$('#page-loader'),state=$('#site-state'),label=$('#state-label'),title=$('#state-title'),copy=$('#state-copy'),action=$('#state-action');
body.classList.add('state-active');
const hideLoader=()=>{loader.classList.add('is-leaving');if(state.hidden)body.classList.remove('state-active');setTimeout(()=>loader.hidden=true,calm?0:460)};
if(document.readyState==='complete')setTimeout(hideLoader,calm?0:200);else addEventListener('load',()=>setTimeout(hideLoader,calm?0:200),{once:true});
setTimeout(hideLoader,1800);
const showState=offline=>{
  state.hidden=false;body.classList.add('state-active');
  if(offline){label.textContent='no internet · still friendly';title.textContent='The signal disappeared.';copy.textContent='Ishal will keep watch. Check your connection, then try again.';action.textContent='try again ↻'}
  else{label.textContent='404 · wrong turn';title.textContent='This page wandered off.';copy.textContent="Nothing scary here. Ishal just couldn't find the page you asked for.";action.textContent='take me back home ↑'}
  action.onclick=()=>offline?location.reload():location.assign('/');
};
const syncState=()=>{
  const lost=location.pathname!=='/'&&location.pathname!=='/index.html'&&!/\/index\.html$/.test(location.pathname)&&location.protocol!=='file:';
  body.classList.toggle('route-lost',lost);
  if(!navigator.onLine||lost)showState(!navigator.onLine);
  else{state.hidden=true;if(loader.hidden||loader.classList.contains('is-leaving'))body.classList.remove('state-active')}
};
addEventListener('offline',syncState);addEventListener('online',syncState);addEventListener('popstate',syncState);syncState();

console.log('%chey 👋 thanks for peeking. everything here is hand-written. github.com/loki-369','font:14px monospace');
})();

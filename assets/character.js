// The character system. One controller per scene character, one director that decides who reacts to what.
//
// Layers (each one owns a single transform, so animations never fight):
//   figure.char      → entrance (CSS, once)
//   button.char-btn  → scroll lean        (html.cast-scroll-up / -down)
//   span.char-body   → behaviour state    (data-state="greeting|excited|curious|thinking|celebrating|goodbye")
//   span.char-breath → idle breathing     (CSS loop, off with reduced motion)
//   img.pose         → resting pose (live figures) or which drawing is shown (pose swap, journey only)
//   canvas.clip-cv   → gesture clips (live figures; played by assets/clips.js, one at a time page-wide)
//
// Live figures (.char.live) are the animated, waist-up character cut from the video. Their gestures are
// exactly the ones in the footage: wave, thumbs up, point + wink, clap. The journey still uses the flat
// back/three-quarter-back drawings, because the video has no back view and no walk.
(() => {
'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const root=document.documentElement;
const mq=q=>matchMedia(q);
const calmQ=mq('(prefers-reduced-motion:reduce)'),fineQ=mq('(hover:hover) and (pointer:fine)'),smallQ=mq('(max-width:980px)');
const calm=()=>calmQ.matches,fine=()=>fineQ.matches&&!calm();
const store={get(k){try{return sessionStorage.getItem(k)}catch(e){return null}},set(k,v){try{sessionStorage.setItem(k,v)}catch(e){}},lget(k){try{return localStorage.getItem(k)}catch(e){return null}},lset(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const live=$('#cast-live');
const announce=t=>{if(!live)return;live.textContent='';setTimeout(()=>live.textContent=t,30)};

/* ---------- motion timing (matches the CSS tokens) ---------- */
const T={short:160,medium:320,long:700,react:900,line:5200,cooldown:650};

/* ---------- poses: the five real drawings ---------- */
const POSES={front:[193,345],'three-quarter':[179,320],side:[108,193],'three-quarter-back':[177,316],back:[193,345]};
const srcset=p=>`assets/character/${p}-sm.webp ${POSES[p][0]}w, assets/character/${p}.webp ${POSES[p][1]}w`;
const warmed=new Set();
function warm(p){if(warmed.has(p))return;warmed.add(p);const i=new Image();i.sizes='200px';i.srcset=srcset(p)}

/* ---------- what he says, by scene (no invented facts) ---------- */
const LINES={
  hero:{first:["Hey! Glad you made it.","Take a look around. There's a bit of me in everything here."],
        again:["Welcome back! Good to see you again."],
        rest:"Hey, I'm Ishal. Come, let me show you around.",
        click:["Want to see what I've been building?","There's more to explore.","Curious about this project?","Take your time.","Let's make something interesting."]},
  about:{enter:"Here's the short version of me.",end:"Well, that's a little about the person behind all this.",
        click:["Four questions, four honest answers.","Want to know what I'm into? That's the next chapter."]},
  interests:{click:["Pick something off the shelf.","Each one is a little bit of me. Go on."]},
  work:{enter:"Pick one. I'll tell you about it.",
        click:["Here's something I built to solve a real problem.","Try the filters: web, mobile or ai.","Press R to shuffle them, or E to open them all."],
        open:["Here's something I've been working on.","Good pick. Have a look around.","The links are right there if you want to try it."],
        special:{"INSIGHT International Conference":"Three editions. One continuing journey.","CHELAV":"This one started with a personal problem."}},
  journey:{enter:"This is how I got here.",end:"And that's where I am now.",
        click:["Walk with me. It isn't far.","Keep scrolling. The path keeps going."]},
  workshop:{enter:"This is where things get made.",
        click:["Explore, understand, experiment, build, improve. Then again.","Those photos on the board are real, by the way."]},
  contact:{enter:["Got something interesting in mind?","Let's make something happen."],
        bye:"Thanks for exploring my little world. See you around!",
        click:["Email, call or LinkedIn. Whatever's easiest.","Don't be shy. Say hi."]},
  idle:["Still exploring?","Take your time. I'll be here."]
};
// which gesture goes with which line (only gestures that exist in the video)
const LINE_CLIP={"Want to see what I've been building?":'point',"There's more to explore.":'thumbs',"Curious about this project?":'point',"Take your time.":'thumbs',"Let's make something interesting.":'clap'};
const CLICK_CLIPS=['thumbs','point','clap'];
const PRIO={ambient:1,scene:2,user:3};
const clips=window.ishalClips;

/* ---------- one character ---------- */
class Cast{
  constructor(fig){
    this.fig=fig;this.name=fig.dataset.cast;this.home=fig.dataset.home;this.pose=this.home;
    this.btn=$('.char-btn',fig);this.body=$('.char-body',fig);this.img=$('img.pose',fig);
    this.bubble=$(`[data-bubble="${this.name}"]`);this.say$=this.bubble&&$('.say',this.bubble);
    this.state='idle';this.prio=0;this.tState=0;this.tSay=0;this.tSeq=[];this.clickAt=0;this.clickN=0;this.visible=false;this.ratio=0;this.entered=false;
    this.body.dataset.state='idle';
    this.live=fig.classList.contains('live')&&!!clips&&clips.has(this.name);
  }
  // a real gesture from the video (live figures only). Resolves with the clip's end status.
  gesture(name,prio=PRIO.scene){return this.live?clips.play(this.name,name,{prio}):Promise.resolve('skipped')}
  setPose(p){
    if(this.live)return;                       // one view only: the video never turns round
    if(!POSES[p]||p===this.pose)return;this.pose=p;const img=this.img,set=srcset(p);
    const swap=()=>{img.srcset=set;img.src=`assets/character/${p}.webp`;img.classList.remove('pose-out')};
    if(calm()){swap();return}
    img.classList.add('pose-out');
    const pre=new Image();pre.sizes=img.sizes;pre.srcset=set;
    const go=()=>setTimeout(swap,T.short*0.6);
    (pre.decode?pre.decode():Promise.resolve()).then(go,go);
  }
  // state machine: a higher-priority state can interrupt a lower one, never the other way round
  play(state,{prio=1,dur=T.react,pose=null}={}){
    if(this.state!=='idle'&&prio<this.prio)return false;
    clearTimeout(this.tState);this.state=state;this.prio=prio;
    this.body.dataset.state=calm()?'idle':state;
    if(pose)this.setPose(pose);
    if(dur)this.tState=setTimeout(()=>this.rest(),dur);
    return true;
  }
  rest(){clearTimeout(this.tState);this.state='idle';this.prio=0;this.body.dataset.state='idle';this.setPose(this.home)}
  // speech: text only (escaped), optional timeout, optional "guide me" action and dismiss button
  say(text,{ttl=0,announce:ann=false,action=false,mirror=true,html=null}={}){
    if(!this.bubble)return;clearTimeout(this.tSay);
    const content=(html!=null?html:esc(text))+(action?' <button type="button" class="say-act" data-guide>Guide me →</button>':'')+(ttl?'<button type="button" class="say-x" aria-label="Dismiss">×</button>':'');
    const b=this.bubble,apply=()=>{this.say$.innerHTML=content;b.classList.remove('swap','gone')};
    if(calm()||b.classList.contains('gone'))apply();else{b.classList.add('swap');setTimeout(apply,T.short)}
    if(ttl)this.tSay=setTimeout(()=>this.hush(),ttl);
    if(ann)announce('Ishal says: '+text);
    if(mirror&&this.name==='work')director.mirror(html!=null?html:esc(text));
  }
  hush(){if(this.bubble){clearTimeout(this.tSay);this.bubble.classList.add('gone')}}
  sequence(lines,{gap=2600,then=null}={}){
    this.tSeq.forEach(clearTimeout);this.tSeq=[];
    lines.forEach((l,i)=>this.tSeq.push(setTimeout(()=>this.say(l),i*gap)));
    if(then)this.tSeq.push(setTimeout(then,lines.length*gap));
  }
  click(){
    const now=Date.now();if(now-this.clickAt<T.cooldown)return;this.clickAt=now;
    this.tSeq.forEach(clearTimeout);this.tSeq=[];          // what you clicked wins over a running intro
    const set=(LINES[this.name]||{}).click||LINES.hero.click,n=this.clickN++,line=set[n%set.length];
    this.play(n%3===2?'celebrating':'excited',{prio:3,dur:T.react});
    this.gesture(LINE_CLIP[line]||CLICK_CLIPS[n%CLICK_CLIPS.length],PRIO.user);
    this.say(line,{ttl:T.line,announce:true,action:true});
  }
}

/* ---------- the director ---------- */
const casts=$$('[data-cast]').map(f=>new Cast(f));
const by=n=>casts.find(c=>c.name===n);
const mini=$('[data-say-mirror] .say');
const director={
  mirror(html){if(mini)mini.innerHTML=html},
  // the character that is most on screen right now
  focus(){let best=null;casts.forEach(c=>{if(c.visible&&(!best||c.ratio>best.ratio))best=c});return best}
};

/* clicks on any character; bubble buttons (dismiss / guide me) */
casts.forEach(c=>c.btn.addEventListener('click',()=>c.click()));
document.addEventListener('click',e=>{
  const x=e.target.closest('.say-x');if(x){const c=casts.find(c=>c.bubble&&c.bubble.contains(x));if(c)c.hush();return}
  const g=e.target.closest('[data-guide]');if(g){panel.open(g)}
});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.isOpen())casts.forEach(c=>{if(c.tSay)c.hush()})});

/* ---------- first visit: entrance + greeting (never a blocking intro) ---------- */
const hero=by('hero');
if(hero){
  const greeted=store.get('ia-greeted'),returning=store.lget('ia-visited');
  store.set('ia-greeted','1');store.lset('ia-visited','1');
  if(!greeted){
    hero.fig.classList.add('arrive');
    const lines=returning?LINES.hero.again.concat(LINES.hero.first.slice(1)):LINES.hero.first;
    hero.bubble.classList.add('gone');
    setTimeout(()=>{hero.play('greeting',{prio:2,dur:1500});hero.gesture('wave');hero.sequence(lines,{gap:2800,then:()=>hero.say(LINES.hero.rest,{ttl:7000})})},calm()?0:850);
  }else{hero.say(LINES.hero.rest,{ttl:6000})}
}

/* ---------- section awareness ---------- */
const sceneIO=new IntersectionObserver(es=>es.forEach(e=>{
  const c=casts.find(c=>c.fig===e.target);if(!c)return;
  c.visible=e.isIntersecting;c.ratio=e.intersectionRatio;
  if(e.isIntersecting&&e.intersectionRatio>.35&&!c.entered){c.entered=true;onEnter(c)}
  if(!e.isIntersecting&&c.state!=='idle')c.rest();
}),{threshold:[0,.2,.35,.6,.9]});
casts.forEach(c=>sceneIO.observe(c.fig));

function onEnter(c){
  const L=LINES[c.name]||{};
  switch(c.name){
    case 'about':c.play('thinking',{prio:2,dur:1800});break;
    case 'interests':c.play('curious',{prio:2,dur:1400});break;
    case 'work':c.play('curious',{prio:2,dur:1400});break;
    case 'journey':c.say(L.enter);c.play('curious',{prio:2,dur:1200});break;
    case 'workshop':c.say(L.enter,{ttl:6500});c.play('thinking',{prio:2,dur:1400});break;
    case 'contact':c.play('greeting',{prio:2,dur:1500});c.gesture('point');c.sequence(L.enter,{gap:3000});break;
  }
  if(c.live&&c.name!=='hero')clips.prefetch(c.name==='contact'?['point','wave']:['thumbs']);
  if(c.name==='journey')['three-quarter-back','back','front'].forEach(warm);
}

/* about: when the last answer is read, he sums it up */
const lastTalk=$$('.talk li').pop(),about=by('about');
if(lastTalk&&about){new IntersectionObserver((es,o)=>{if(es[0].isIntersecting){about.say(LINES.about.end);about.play('thinking',{prio:2,dur:1600});about.gesture('point');o.disconnect()}},{threshold:1}).observe(lastTalk)}

/* journey: he walks away from you along the path, then turns round at "now" */
const journey=by('journey'),stops=$$('.stop');
if(journey&&stops.length){
  const nowStop=stops[stops.length-1],mid=stops[Math.floor(stops.length/2)];
  let phase=0;
  const jIO=new IntersectionObserver(es=>es.forEach(e=>{
    if(!e.isIntersecting)return;
    if(e.target===mid&&phase<1){phase=1;journey.home='back';journey.setPose('back')}
    if(e.target===nowStop&&phase<2){phase=2;journey.home='front';journey.setPose('front');journey.say(LINES.journey.end);journey.play('greeting',{prio:2,dur:1400})}
  }),{rootMargin:'0px 0px -35% 0px'});
  jIO.observe(mid);jIO.observe(nowStop);
}

/* ---------- interests, projects: reactions to what the page reports ---------- */
const interests=by('interests'),work=by('work');
document.addEventListener('ishal:interest',e=>{
  if(!interests)return;const d=e.detail;
  interests.say('',{html:'<b>'+esc(d.title)+'</b>'+esc(d.say),announce:d.how==='click'});
  if(d.how!=='focus')interests.play('excited',{prio:2,dur:T.react});
  if(d.how==='click')interests.gesture('thumbs');
});
let openN=0;
document.addEventListener('ishal:project',e=>{
  const d=e.detail,L=LINES.work,special=L.special[d.name];
  const msg=special||(d.aside&&openN%2===1?d.aside.replace('← ','')+'.':L.open[openN%L.open.length]);openN++;
  if(work){work.say('',{html:'<b>'+esc(d.name)+'</b> '+esc(msg)});work.play(special?'celebrating':'excited',{prio:2,dur:T.react});
    work.gesture(d.name==='CHELAV'?'point':special?'clap':'thumbs')}
  // on small screens he speaks from inside the opened project
  let g=$('.gnote',d.el);if(!g){g=document.createElement('p');g.className='gnote';g.setAttribute('aria-hidden','true');$('.body',d.el).prepend(g)}
  g.innerHTML='<img src="assets/character/anim/head-live.webp" width="34" height="34" alt="">'+esc(msg);
});
document.addEventListener('ishal:filter',e=>{if(!work)return;const k=e.detail.k;work.say('',{html:k==='all'?'Everything, then. Take your time.':'Only the <b>'+esc(k)+'</b> ones. Good choice.'});work.play('curious',{prio:1,dur:T.react,pose:'front'})});
document.addEventListener('ishal:shuffle',()=>{if(work){work.say('Shuffled! A different order every visit.');work.play('celebrating',{prio:2,dur:T.react});work.gesture('clap')}});
document.addEventListener('ishal:openall',e=>{if(work){work.say(e.detail.open?'All of them at once? Bold.':'Tidied up.');work.play('excited',{prio:1,dur:T.react});if(e.detail.open)work.gesture('thumbs')}});

/* INSIGHT card: he notices it (hover/focus), at most once every few seconds */
const fx=$('.fx');let fxAt=0;
if(fx&&work){const noticeFx=()=>{const n=Date.now();if(n-fxAt<6000)return;fxAt=n;work.say('',{html:'<b>INSIGHT</b> '+esc(LINES.work.special['INSIGHT International Conference'])});work.play('curious',{prio:1,dur:T.react})};
  fx.addEventListener('mouseenter',()=>{if(fine())noticeFx()});fx.addEventListener('focusin',noticeFx)}

/* contact links: he leans in when you go for one */
$$('.ct a').forEach(a=>{a.addEventListener('mouseenter',()=>{const c=by('contact');if(c&&fine())c.play('curious',{prio:1,dur:T.react})})});

/* ---------- cursor awareness (desktop only): he turns towards you, or leans in when you come close ---------- */
let px=-1,py=-1,pRaf=0;
function look(){
  pRaf=0;
  casts.forEach(c=>{
    if(!c.visible||c.state!=='idle'||c.name==='journey'||c.name==='hero')return;
    const r=c.btn.getBoundingClientRect(),cx=r.left+r.width/2,dx=px-cx,near=Math.abs(dx)<r.width*1.1&&py>r.top-60&&py<r.bottom+40;
    let want=c.home;
    if(c.home==='front'&&dx<-r.width*2.2)want='three-quarter';               // you're over the content on his left: he looks there
    if(c.home==='three-quarter'&&dx>r.width*1.2)want='front';              // you're on his right: he turns to face you
    if(!c.live&&want!==c.pose){clearTimeout(c.tLook);c.tLook=setTimeout(()=>{if(c.state==='idle')c.setPose(want)},220)}
    c.btn.classList.toggle('near',near);
  });
}
addEventListener('pointermove',e=>{if(!fine()||e.pointerType!=='mouse')return;px=e.clientX;py=e.clientY;if(!pRaf)pRaf=requestAnimationFrame(look);wake()},{passive:true});
document.addEventListener('pointerleave',()=>casts.forEach(c=>{c.btn.classList.remove('near');if(c.state==='idle')c.setPose(c.home)}));

/* ---------- scroll awareness: a small lean while you scroll, then back to rest ---------- */
let lastY=scrollY,tScroll=0,scrollDir='';
addEventListener('scroll',()=>{
  wake();if(calm())return;
  const d=scrollY>lastY?'down':'up';lastY=scrollY;
  if(d!==scrollDir){root.classList.remove('cast-scroll-up','cast-scroll-down');root.classList.add('cast-scroll-'+d);scrollDir=d}
  clearTimeout(tScroll);tScroll=setTimeout(()=>{root.classList.remove('cast-scroll-up','cast-scroll-down');scrollDir=''},240);
},{passive:true});

/* ---------- idle: rare, quiet, never twice in a row ---------- */
let tIdle=0,idleCount=+(store.get('ia-idle')||0),lastIdle=0;
function wake(){clearTimeout(tIdle);if(document.hidden)return;tIdle=setTimeout(idle,30000)}
function idle(){
  const c=director.focus();if(!c||panel.isOpen())return wake();
  const n=Date.now();
  // look around: turn, then come back
  if(c.home==='front'||c.home==='three-quarter'){const away=c.home==='front'?'three-quarter':'front';c.play('looking',{prio:1,dur:2400,pose:away})}
  else c.play('thinking',{prio:1,dur:1800});
  if(idleCount<2&&n-lastIdle>120000&&c.bubble){c.say(LINES.idle[idleCount],{ttl:4200});idleCount++;lastIdle=n;store.set('ia-idle',idleCount)}
  wake();
}
['keydown','pointerdown','touchstart'].forEach(ev=>addEventListener(ev,wake,{passive:true}));
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(tIdle);casts.forEach(c=>c.rest())}else wake()});
wake();

/* ---------- the guide panel: shortcuts to real content, not a chatbot ---------- */
const dock=$('#dock'),dockBtn=$('#dock-btn'),pnl=$('#guide-panel'),ans=$('#gp-answer'),opts=$('#gp-options');
const panel={
  isOpen:()=>!pnl.hidden,
  open(from){
    if(!pnl.hidden)return;this.from=from||dockBtn;pnl.hidden=false;dock.classList.add('open');dockBtn.setAttribute('aria-expanded','true');
    ans.hidden=true;ans.innerHTML='';opts.hidden=false;
    requestAnimationFrame(()=>{const f=$('button',opts);if(f)f.focus()});
  },
  close(restore=true){
    if(pnl.hidden)return;pnl.hidden=true;dock.classList.remove('open');dockBtn.setAttribute('aria-expanded','false');
    if(restore&&this.from&&document.contains(this.from)&&this.from.offsetParent!==null)this.from.focus();
  },
  go(hash,after){this.close(false);const t=$(hash);if(!t)return;
    if(location.hash!==hash)history.pushState(null,'',hash);
    t.scrollIntoView({behavior:calm()?'auto':'smooth',block:'start'});
    setTimeout(()=>{if(after)after();else{const h=$('h2',t);if(h){h.setAttribute('tabindex','-1');h.focus({preventScroll:true})}}},calm()?0:650)},
  answer(html){opts.hidden=true;ans.hidden=false;ans.innerHTML=html+'<p class="ans-back"><button type="button" class="ans-more">← other questions</button></p>';
    const f=$('a,button',ans);if(f)f.focus()}
};
dockBtn.addEventListener('click',()=>panel.isOpen()?panel.close():panel.open(dockBtn));
$('#gp-close').addEventListener('click',()=>panel.close());
addEventListener('keydown',e=>{if(e.key==='Escape'&&panel.isOpen()){e.preventDefault();panel.close()}});
document.addEventListener('pointerdown',e=>{if(panel.isOpen()&&!dock.contains(e.target)&&!e.target.closest('[data-guide]'))panel.close(false)});
const projectByName=n=>$$('.p').find(p=>$('h3',p).textContent.trim()===n);
ans.addEventListener('click',e=>{
  if(e.target.closest('.ans-more')){ans.hidden=true;opts.hidden=false;$('button',opts).focus();return}
  const o=e.target.closest('[data-open-project]');if(o){const p=projectByName(o.dataset.openProject);panel.go('#work',()=>{window.ishalPage.openProject(p);p.scrollIntoView({behavior:calm()?'auto':'smooth',block:'center'});$('summary',p).focus({preventScroll:true})})}
  const s=e.target.closest('[data-go]');if(s)panel.go(s.dataset.go);
});
opts.addEventListener('click',e=>{
  const b=e.target.closest('[data-ask]');if(!b)return;
  const k=b.dataset.ask;
  if(k==='projects')return panel.go('#work');
  if(k==='about')return panel.go('#about');
  if(k==='interests')return panel.go('#interests');
  if(k==='chelav'){const p=projectByName('CHELAV');if(!p)return;
    const one=$('.one',p).textContent,first=$('.body p:not(.gnote)',p).textContent,links=$$('.lk a',p).map(a=>`<a href="${a.getAttribute('href')}"${a.target?' target="_blank" rel="noopener"':''}>${esc(a.textContent)}</a>`).join('');
    return panel.answer(`<p class="ans-q">CHELAV</p><p><b>${esc(one)}</b> ${esc(first)}</p><p class="ans-acts"><button type="button" data-open-project="CHELAV">Show it in projects</button>${links}</p>`)}
  if(k==='insight'){const d=$('.fx .fx-d'),links=$$('.fx .fx-links a').map(a=>`<a href="${a.getAttribute('href')}"${a.target?' target="_blank" rel="noopener"':''}>${esc(a.textContent)}</a>`).join('');
    return panel.answer(`<p class="ans-q">INSIGHT International Conference</p><p>${esc(d.textContent)}</p><p class="ans-acts"><button type="button" data-go="#work">Show it in projects</button>${links}</p>`)}
  if(k==='contact'){const rows=$$('.ct a').map(a=>`<a href="${a.getAttribute('href')}"${a.target?' target="_blank" rel="noopener"':''}><small>${esc($('small',a).textContent)}</small> ${esc($('span',a).textContent)}</a>`).join('');
    return panel.answer(`<p class="ans-q">Any of these works</p><p class="ans-contact">${rows}</p><p class="ans-acts"><button type="button" data-go="#contact">Go to contact</button></p>`)}
});

/* dock shows once the hero has gone by, hides over the forest ending and while the mobile menu is open */
let heroOut=false,endIn=false;
const heroEl=$('#top'),endEl=$('#end'),nav=$('#nav');
const syncDock=()=>dock.classList.toggle('show',heroOut&&!endIn&&!nav.classList.contains('open'));
new IntersectionObserver(es=>{heroOut=!es[0].isIntersecting;if(!heroOut)panel.close(false);syncDock()},{threshold:0,rootMargin:'-40% 0px 0px 0px'}).observe(heroEl);
new IntersectionObserver(es=>{endIn=es[0].isIntersecting&&es[0].intersectionRatio>.25;if(endIn)panel.close(false);syncDock()},{threshold:[0,.25,.5]}).observe(endEl);
new MutationObserver(syncDock).observe(nav,{attributes:true,attributeFilter:['class']});

/* ---------- the cover: ask him for one of his four gestures ---------- */
const ctl=$$('.turn-ctl button[data-clip]');
const CTL_LINES={wave:"Hey! Glad you made it.",thumbs:"There's more to explore.",point:"Want to see what I've been building?",clap:"Let's make something interesting."};
function ask(b){
  if(!hero)return;const k=b.dataset.clip;
  ctl.forEach(x=>x.classList.toggle('on',x===b));
  hero.play(k==='wave'?'greeting':'excited',{prio:3,dur:T.react});
  hero.say(CTL_LINES[k],{ttl:4200,announce:true});
  hero.gesture(k,PRIO.user);
}
ctl.forEach((b,i)=>{
  b.addEventListener('click',()=>ask(b));
  b.addEventListener('keydown',e=>{
    const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!d)return;e.preventDefault();
    ctl[(i+d+ctl.length)%ctl.length].focus()});
});
// any clip ending on the cover clears the highlight
document.addEventListener('ishal:clip',e=>{if(e.detail.cast==='hero'&&e.detail.status!=='skipped')ctl.forEach(x=>x.classList.remove('on'))});

/* ---------- goodbye: as he heads off towards the forest, the contact figure waves ---------- */
const contact=by('contact'),off=$('.offwalk');
if(contact&&off){
  let said=false;
  const onScreen=el=>{const r=el.getBoundingClientRect();return r.bottom>40&&r.top<innerHeight-40};
  const bye=()=>{if(said||!onScreen(off)||!onScreen(contact.fig))return;said=true;
    contact.tSeq.forEach(clearTimeout);contact.tSeq=[];
    contact.say(LINES.contact.bye,{announce:true});contact.play('goodbye',{prio:2,dur:1500});
    // the figure's own visibility observer may not have reported yet, so give it a frame
    const wave=()=>contact.gesture('wave',PRIO.scene);
    // let a gesture that's already playing finish first; never cut him off mid-point
    if(contact.fig.dataset.clip)contact.fig.addEventListener('ishal:clip',()=>requestAnimationFrame(wave),{once:true});else requestAnimationFrame(wave)};
  // checked on scroll (not only on threshold crossings) so it can't be missed
  let tb=0;addEventListener('scroll',()=>{if(said||tb)return;tb=setTimeout(()=>{tb=0;bye()},180)},{passive:true});
}

/* ---------- small extras ---------- */
// INSIGHT card: a very small tilt that follows the pointer (desktop only)
if(fx){let r=0;fx.addEventListener('pointermove',e=>{if(!fine()||r)return;r=requestAnimationFrame(()=>{r=0;const b=fx.getBoundingClientRect(),x=(e.clientX-b.left)/b.width-.5,y=(e.clientY-b.top)/b.height-.5;fx.style.setProperty('--ry',(x*3).toFixed(2)+'deg');fx.style.setProperty('--rx',(-y*3).toFixed(2)+'deg')})});
  fx.addEventListener('pointerleave',()=>{fx.style.setProperty('--ry','0deg');fx.style.setProperty('--rx','0deg')})}
// hero depth: the character drifts a little slower than the text (desktop only)
const host=$('.host');let hRaf=0;
addEventListener('scroll',()=>{if(!host||!fine()||hRaf)return;hRaf=requestAnimationFrame(()=>{hRaf=0;const y=Math.min(scrollY,innerHeight);host.style.setProperty('--par',(y*.12).toFixed(1)+'px')})},{passive:true});
// theme toggle: a little turn
const tg=$('#tg');if(tg)tg.addEventListener('click',()=>{tg.classList.remove('spin');void tg.offsetWidth;tg.classList.add('spin')});
})();

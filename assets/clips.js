// Gesture clips for the animated character.
//
// Source: one 10-second video, never modified. Frames 116–240 (the waist-up part) were keyed to real
// transparency and packed into one WebP sprite sheet per gesture (assets/character/anim/*.webp, 12 fps).
//
// How playback works
//   • One conductor for the whole page: only one clip plays at a time, anywhere.
//   • Every request has a priority. Equal or higher interrupts what's playing; lower is skipped.
//   • Every clip ends: on its last frame, when interrupted, when he scrolls off screen, when the tab is
//     hidden, or by a watchdog. Whatever happens, he returns to the resting pose (the idle poster).
//   • Clips start and end with a short crossfade against the resting pose, so there are no hard jumps.
//   • Sheets load only when first needed (or prefetched when the browser is idle). Nothing autoplays sound;
//     there is no <video>, so there are no controls, no audio and no autoplay policies to fight.
//   • Reduced motion: no frames are drawn. He holds the gesture's key pose as a still, then returns to rest.
// Each play() resolves with 'end' | 'interrupted' | 'skipped' | 'failed', and the figure fires
// an `ishal:clip` event with the same status.
(() => {
'use strict';
const BASE='assets/character/anim/';
const W=400,H=488,FPS=12;
// frames: how many cells in the sheet · cols: sheet columns · hold: extra frames on the peak
// back: play back down to the first frame after the peak (for gestures that don't return to rest by themselves)
const CLIPS={
  wave:  {frames:11,cols:6,src:'wave.webp'},                      // video f220–240: hand up, wave, settles at rest
  thumbs:{frames:16,cols:6,src:'thumbs.webp',hold:6,back:true},   // video f116–146: thumbs up, held, then back down
  point: {frames:18,cols:6,src:'point.webp',hold:3},              // video f149–183: points at you, winks, smiles
  clap:  {frames:18,cols:6,src:'clap.webp'}                       // video f184–218: claps, hands come down
};
const POSTER={idle:'pose-idle',wave:'pose-wave',thumbs:'pose-thumbs',point:'pose-point',clap:'pose-clap'};
const FADE=140,STILL=1500;

const calmQ=matchMedia('(prefers-reduced-motion:reduce)');
const calm=()=>calmQ.matches;

/* ---------- lazy sheet loading (cached; a failed load can be retried later) ---------- */
const sheets={};
function load(name){
  if(!sheets[name]){
    sheets[name]=new Promise((ok,no)=>{const i=new Image();i.decoding='async';i.onload=()=>ok(i);i.onerror=no;i.src=BASE+CLIPS[name].src})
      .then(i=>i.decode?i.decode().then(()=>i,()=>i):i)
      .catch(e=>{delete sheets[name];throw e});
  }
  return sheets[name];
}
const idle=window.requestIdleCallback||(f=>setTimeout(f,400));
function prefetch(names){idle(()=>names.forEach(n=>{if(CLIPS[n])load(n).catch(()=>{})}),{timeout:4000})}

/* ---------- the conductor: one clip at a time, page-wide ---------- */
let current=null; // {player, name, prio}
const conductor={
  request(player,name,prio){
    if(current&&current.player!==player&&current.prio>prio)return false;
    if(current&&current.player===player&&current.prio>prio)return false;
    if(current)current.player.stop('interrupted');
    current={player,name,prio};return true;
  },
  release(player){if(current&&current.player===player)current=null},
  stopAll(status){if(current)current.player.stop(status)},
  get playing(){return current?{cast:current.player.name,clip:current.name}:null}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)conductor.stopAll('interrupted')});

/* ---------- one animated figure ---------- */
class Player{
  constructor(fig){
    this.fig=fig;this.name=fig.dataset.cast;this.img=fig.querySelector('img.pose');
    this.cv=document.createElement('canvas');this.cv.width=W;this.cv.height=H;this.cv.className='clip-cv';this.cv.setAttribute('aria-hidden','true');
    this.img.after(this.cv);this.ctx=this.cv.getContext('2d');
    this.visible=false;this.token=0;this.raf=0;this.tDog=0;this.tStill=0;this.done=null;this.clip=null;
    new IntersectionObserver(es=>{this.visible=es[0].isIntersecting;if(!this.visible&&this.clip)this.stop('interrupted')},{threshold:0}).observe(fig);
  }
  // measured directly (the observer can lag a frame behind a tap that scrolled him into view)
  onScreen(){const r=this.fig.getBoundingClientRect();return r.width>0&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth}
  // frame order for a clip: forward, hold on the peak, optionally back down
  order(c){const f=[...Array(c.frames).keys()],out=f.slice();for(let i=0;i<(c.hold||0);i++)out.push(c.frames-1);if(c.back)out.push(...f.slice(0,-1).reverse());return out}
  async play(name,{prio=1}={}){
    const c=CLIPS[name];if(!c)return 'failed';
    if(!this.onScreen()||document.hidden)return this.emit(name,'skipped');
    if(!conductor.request(this,name,prio))return this.emit(name,'skipped');
    const tok=++this.token;this.clip=name;this.fig.dataset.clip=name;
    if(calm())return this.still(name,tok);
    let sheet;
    try{sheet=await Promise.race([load(name),new Promise((_,no)=>setTimeout(()=>no(new Error('timeout')),6000))])}
    catch(e){if(tok===this.token)this.finish('failed');return 'failed'}
    if(tok!==this.token)return 'interrupted';           // something else took over while it loaded
    if(!this.onScreen()){this.finish('interrupted');return 'interrupted'}
    const seq=this.order(c),dur=seq.length/FPS*1000;
    return new Promise(res=>{
      this.done=res;const t0=performance.now();let last=-1;
      const draw=k=>{const f=seq[k],sx=(f%c.cols)*W,sy=Math.floor(f/c.cols)*H;this.ctx.clearRect(0,0,W,H);this.ctx.drawImage(sheet,sx,sy,W,H,0,0,W,H)};
      draw(0);this.fig.classList.add('clip-on');        // crossfade in (CSS)
      const tick=now=>{
        if(tok!==this.token)return;
        const k=Math.floor((now-t0)/1000*FPS);
        if(k>=seq.length){this.finish('end');return}
        if(k!==last){draw(k);last=k}
        this.raf=requestAnimationFrame(tick);
      };
      this.raf=requestAnimationFrame(tick);
      this.tDog=setTimeout(()=>{if(tok===this.token&&this.clip)this.finish('end')},dur+1500); // never stuck
    });
  }
  // reduced motion: the gesture's key pose as a still, then back to rest
  still(name,tok){
    return new Promise(res=>{
      this.done=res;this.poster(name);
      this.tStill=setTimeout(()=>{if(tok===this.token)this.finish('end')},STILL);
    });
  }
  poster(name){const b=BASE+POSTER[name],set=`${b}-sm.webp 200w, ${b}.webp 400w`;if(this.img.getAttribute('srcset')!==set){this.img.srcset=set;this.img.src=b+'.webp'}}
  stop(status='interrupted'){if(this.clip)this.finish(status)}
  finish(status){
    const name=this.clip;if(!name)return;
    this.token++;cancelAnimationFrame(this.raf);clearTimeout(this.tDog);clearTimeout(this.tStill);
    this.clip=null;delete this.fig.dataset.clip;
    this.poster('idle');
    this.fig.classList.remove('clip-on');              // crossfade back to the resting pose
    const tok=this.token;setTimeout(()=>{if(tok===this.token)this.ctx.clearRect(0,0,W,H)},FADE+40);
    conductor.release(this);
    const d=this.done;this.done=null;if(d)d(status);
    this.emit(name,status);
  }
  emit(clip,status){this.fig.dispatchEvent(new CustomEvent('ishal:clip',{bubbles:true,detail:{cast:this.name,clip,status}}));return status}
}

const players=new Map();
document.querySelectorAll('.char.live[data-cast]').forEach(f=>players.set(f.dataset.cast,new Player(f)));
window.ishalClips={
  play:(cast,name,o)=>{const p=players.get(cast);return p?p.play(name,o):Promise.resolve('failed')},
  stop:(cast)=>{const p=players.get(cast);if(p)p.stop('interrupted')},
  has:cast=>players.has(cast),
  prefetch,conductor,names:Object.keys(CLIPS)
};
// the greeting wave is the first thing most visitors see, so fetch it once the page has settled
addEventListener('load',()=>prefetch(['wave']),{once:true});
})();

import '@fontsource/anton/400.css';
import '@fontsource/onest/400.css';
import '@fontsource/onest/500.css';
import '@fontsource/onest/600.css';
import Lenis from 'lenis';
import './style.css';

const $=(q,el=document)=>el.querySelector(q),$$=(q,el=document)=>[...el.querySelectorAll(q)];
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
function grid(){const s=16-(16*((1920-innerWidth)/1920)*100*0.6666)/100;if(s>16)document.documentElement.style.fontSize=s+'px';else document.documentElement.style.removeProperty('font-size')}
grid();addEventListener('resize',grid);
let uid=0;
$$('.liquid').forEach((fig)=>{
  const id='lq'+uid++,bare=fig.classList.contains('bare'),max=+fig.dataset.max,media=$('.media',fig);
  fig.insertAdjacentHTML('afterbegin',`<svg class="fx" aria-hidden="true" style="width:0;height:0;position:absolute"><filter id="${id}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.009" numOctaves="2" result="noise"/><feDisplacementMap in="SourceGraphic" in2="noise" scale="1"/></filter></svg>`);
  if(!bare)fig.insertAdjacentHTML('beforeend','<div class="veil"></div><div class="glow"></div><div class="vig"></div>');
  if(still||!matchMedia('(hover:hover) and (min-width:769px)').matches)return;
  const turb=$('feTurbulence',fig),disp=$('feDisplacementMap',fig);let x=0,v=0,target=0,frame,last;
  const step=(now)=>{const dt=Math.min(.032,(now-(last??now))/1000||.016);last=now;v+=(140*(target-x)-13*v)*dt;x+=v*dt;
    disp.setAttribute('scale',1+(max-1)*x);turb.setAttribute('baseFrequency',.009+.013*Math.max(0,x));
    if(Math.abs(v)>.001||Math.abs(target-x)>.001)frame=requestAnimationFrame(step);else{frame=last=null;media.style.filter=''}};
  const to=(t)=>{target=t;media.style.filter=`url(#${id})`;frame??=requestAnimationFrame(step)};
  fig.addEventListener('pointerenter',()=>to(1));fig.addEventListener('pointerleave',()=>to(0));
});
const lenis=new Lenis({smoothWheel:true});window.lenis=lenis;
const raf=(t)=>{lenis.raf(t);requestAnimationFrame(raf)};requestAnimationFrame(raf);
const hdr=$('#hdr'),burger=$('.burger');
const solid=()=>hdr.classList.toggle('solid',scrollY>40);addEventListener('scroll',solid,{passive:true});solid();
const menu=(open)=>{hdr.classList.toggle('open',open);burger.setAttribute('aria-expanded',open)};
burger.addEventListener('click',()=>menu(!hdr.classList.contains('open')));
$$('a[href^="#"]').forEach((a)=>a.addEventListener('click',(e)=>{const t=$(a.getAttribute('href'));if(!t)return;e.preventDefault();menu(false);lenis?lenis.scrollTo(t):t.scrollIntoView({behavior:'smooth'})}));
const pre=$('#pre');
const done=()=>{pre.classList.add('done');pre.setAttribute('aria-hidden','true');document.body.style.overflow='';lenis?.start()};
if(still)done();else{lenis?.stop();document.body.style.overflow='hidden';scrollTo(0,0);const t0=performance.now();
  const count=(now)=>{const p=Math.min(1,(now-t0)/2000);$('#n').textContent=Math.round(p*100);if(p<1)return requestAnimationFrame(count);pre.classList.add('fade');setTimeout(()=>{pre.classList.add('up');setTimeout(done,660)},500)};requestAnimationFrame(count)}
Promise.all([document.fonts.load('400 1em Anton'),document.fonts.load('400 1em Onest')]).finally(()=>{
$$('[data-letters]').forEach((ln)=>{const start=+ln.dataset.letters;ln.innerHTML=[...ln.textContent].map((c)=>`<span class="ch" aria-hidden="true">${c}</span>`).join('');$$('.ch',ln).forEach((c,i)=>setTimeout(()=>c.classList.add('in'),still?0:start+i*52))});
$$('.roles .lines').forEach((el)=>el.style.setProperty('--t','760ms'));
$$('[data-hero]').forEach((el)=>setTimeout(()=>el.classList.add('in'),still?0:+el.dataset.hero));
$$('[data-split]').forEach((el)=>{el.innerHTML=el.textContent.trim().split(/\s+/).map((w)=>`<i style="font-style:normal">${w}</i>`).join(' ');const lines=[];let top=null;$$('i',el).forEach((w)=>{if(w.offsetTop!==top){lines.push([]);top=w.offsetTop}lines.at(-1).push(w.textContent)});el.innerHTML=lines.map((l,i)=>`<span class="line"><span style="--d:${i*90}ms">${l.join(' ')}</span></span>`).join('')});
const io=new IntersectionObserver((es)=>es.forEach((e)=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}));
$$('.fade:not([data-hero]),.lines:not([data-hero]):not(.roles .lines)').forEach((el)=>io.observe(el));
});

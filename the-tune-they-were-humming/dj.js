const DJ=(()=>{ const d=$('dj'), words=d.textContent, L=[], put=(c,t)=>{ const e=d.appendChild(document.createElement(c)); e.textContent=t; e.setAttribute('aria-hidden','true'); return e }; d.textContent=''; d.setAttribute('aria-label',words);
  [...words].forEach((c,i)=>{ const e=put('span',c===' '?'\u00a0':c); e.style.setProperty('--i',i); L.push(e) });
  [[1,18,0],[17,92,2.1],[33,4,3.4],[50,96,.9],[64,6,4.3],[82,94,2.8],[98,30,1.5]].forEach(([x,y,t])=>{ const e=put('i',''); e.style.cssText=`left:${x}%;top:${y}%;animation-delay:${-t}s` });
  let beats=null, bar='', got=-1, at=-1, last=-9, running=false;
  async function learn(v){ got=v; beats=null; at=-1; if(v<0||v>2) return; try{ const n=await (await fetch(d.href+'heard/vol-'+(v+1)+'.json')).json(); if(got!==v) return; let f=0; bar=n.bar; beats=n.beats.map(x=>(f+=x)*n.hop/n.rate) }catch(e){} }
  function hop(i){ const len=Math.min(.7,(beats[i+1]||beats[i]+.5)-beats[i]), one=bar[i]==='0'; L.forEach((e,j)=>{ if(!one&&(i+j)%2) return;
    e.animate([{transform:'scale(1.08,.9)',easing:'ease-out'},{transform:`translateY(${one?-10:-7}px) scale(.97,1.05)`,offset:.42,easing:'ease-in'},{transform:'none'}],{duration:len*850,delay:one?j/L.length*len*550:0}) }) }
  function tick(){ if(a.paused||!d.getClientRects().length){ running=false; d.classList.remove('live'); return } requestAnimationFrame(tick); if(vol!==got) learn(vol); if(!beats) return d.classList.remove('live'); const t=a.currentTime+.03;
    let lo=0, hi=beats.length; while(lo<hi){ const m=(lo+hi)>>1; if(beats[m]<=t) lo=m+1; else hi=m } const i=lo-1; if(i>=0&&i!==at&&t-beats[i]<.15){ last=t; hop(i); api.hops++ } at=i; d.classList.toggle('live',t>=last&&t-last<1.5) }
  const api={ hops:0 }; if(!still) a.addEventListener('playing',()=>{ if(!running){ running=true; tick() } }); return api })();

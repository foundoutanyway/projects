const KOI=(()=>{
const N=24, TAU=Math.PI*2, rnd=(a,b)=>a+Math.random()*(b-a), mix=(a,b,t)=>a+(b-a)*t;
const KIND=[
 {len:.215,fat:1,base:'#efe4cc',edge:'#a8926a',fin:'240,226,196',spots:[[.13,.0,.075,.62,'#e39a2a'],[.34,.16,.115,.72,'#e8a437'],[.60,-.12,.095,.80,'#dd8f24'],[.82,.1,.05,.7,'#e39a2a']]},
 {len:.230,fat:.94,base:'#2a2e38',edge:'#101217',fin:'120,130,150',spots:[[.10,.1,.05,.5,'#a5241c'],[.33,-.2,.10,.66,'#b02a1f'],[.55,.25,.07,.6,'#9c2119'],[.76,-.05,.06,.75,'#a5241c']]},
 {len:.150,fat:1.42,base:'#94613f',edge:'#51321f',fin:'214,150,106',spots:[[.21,0,.028,.46,'#7d1822'],[.27,0,.05,.16,'#7d1822'],[.52,0,.17,.42,'#a87350']],eager:1.35},
 {len:.200,fat:.92,base:'#8fa9b3',edge:'#c4dde4',fin:'190,220,230',spots:[[.34,0,.15,.55,'#c79a68'],[.34,0,.085,.34,'#ffc27a']],glass:1},
 {len:.205,fat:.98,base:'#efe9da',edge:'#b8b09a',fin:'238,232,216',spots:[[.24,.38,.045,.34,'#2c3038'],[.40,-.32,.055,.4,'#2c3038'],[.57,.22,.04,.42,'#363a43'],[.71,-.24,.045,.44,'#2c3038'],[.86,.1,.025,.5,'#363a43']],folds:1}];
const W=[[0,.40],[.04,.62],[.10,.80],[.18,.94],[.28,1],[.42,.95],[.58,.76],[.74,.50],[.88,.27],[1,.17]];
const wide=u=>{ for(let i=1;i<W.length;i++) if(u<=W[i][0]){ let t=(u-W[i-1][0])/(W[i][0]-W[i-1][0]); return mix(W[i-1][1],W[i][1],t) } return W[W.length-1][1] };
let F=[], box, size=1, crumbs=[], bite=()=>{}, sunk=null;

function start(b,s){ box=b; size=s; if(F.length){ return } F=KIND.map((k,i)=>{ const f={k,a:rnd(0,TAU),ph:rnd(0,9),sp:.03,wait:0,near:rnd(.8,1),bones:[]}; const p=spot(); f.x=p.x; f.y=p.y; for(let j=0;j<N;j++) f.bones.push({x:f.x-Math.cos(f.a)*j*k.len*s/(N-1),y:f.y-Math.sin(f.a)*j*k.len*s/(N-1)}); aim(f); return f }) }
function half(y){ return box.half(y) }
function spot(){ const y=mix(box.lo,box.hi,Math.pow(Math.random(),1.5)); return {x:rnd(-.92,.92)*half(y),y} }
function aim(f){ let best,far=-1; for(let i=0;i<3;i++){ const p=spot(), d=Math.hypot(p.x-f.x,p.y-f.y); if(d>far){ far=d; best=p } } f.to=best; f.wait=rnd(9,18) }
function drop(x,y){ crumbs.push({x,y,t:0}); if(crumbs.length>7) crumbs.shift() }

function step(dt,t){ for(const b of crumbs) b.t+=dt; crumbs=crumbs.filter(b=>b.t<16);
  for(const f of F){ const L=f.k.len*size; f.wait-=dt; let food=null, fd=9; for(const b of crumbs){ const e=Math.hypot(b.x-f.x,b.y-f.y); if(e<fd){ fd=e; food=b } } const go=food||f.to; let dx=go.x-f.x, dy=go.y-f.y, d=Math.hypot(dx,dy); if(food&&d<.024*size&&food.t>.7){ crumbs.splice(crumbs.indexOf(food),1); bite(food.x,food.y,f.k); aim(f); continue } if(!food&&(f.wait<0||d<L*.6)) aim(f);
    for(const g of F) if(g!==f){ const ex=f.x-g.x, ey=f.y-g.y, e=Math.hypot(ex,ey), r=L*.75; if(e<r&&e>0){ const w=food?.7:2.2; dx+=ex/e*(r-e)*w; dy+=ey/e*(r-e)*w } }
    if(!food&&sunk){ const ex=f.x-sunk[0], ey=f.y-sunk[1], e=Math.hypot(ex,ey), r=.21*size; if(e<r&&e>0){ dx+=ex/e*(r-e)*2; dy+=ey/e*(r-e)*2 } }
    let turn=Math.atan2(dy,dx)-f.a; turn=Math.atan2(Math.sin(turn),Math.cos(turn)); const quick=food?(f.k.eager||1)*2.1*Math.max(.38,Math.min(1,d/(L*.9))):1, lim=(food?2.6:.55)*dt; f.a+=Math.max(-lim,Math.min(lim,turn*dt*(food?3.2:1.3)));
    const want=size*.046*quick*(.8+.35*Math.sin(t*.37+f.ph*3)); f.sp+=(want-f.sp)*Math.min(1,dt*1.2); f.ph+=dt*(1.5+f.sp/size*46); f.x+=Math.cos(f.a)*f.sp*dt; f.y+=Math.sin(f.a)*f.sp*dt;
    const b=f.bones, seg=L/(N-1), sw=Math.sin(f.ph)*.035*L; b[0].x=f.x-Math.sin(f.a)*sw*.25; b[0].y=f.y+Math.cos(f.a)*sw*.25;
    for(let j=1;j<N;j++){ const p=b[j-1], q=b[j]; let ax=q.x-p.x, ay=q.y-p.y, l=Math.hypot(ax,ay)||1; q.x=p.x+ax/l*seg; q.y=p.y+ay/l*seg } } }

function draw(c,J){
  for(const f of [...F].sort((p,q)=>p.near-q.near)){ const k=f.k, L=k.len*size, P=[], M=N-1;
    for(let j=0;j<N;j++){ const b=f.bones, p=b[Math.max(0,j-1)], q=b[Math.min(M,j+1)], l=Math.hypot(p.x-q.x,p.y-q.y)||1, hx=(p.x-q.x)/l, hy=(p.y-q.y)/l, u=j/M, o=Math.sin(f.ph-u*4.6)*L*.052*Math.pow(u,1.7); P.push({x:b[j].x-hy*o,y:b[j].y+hx*o}) }
    for(let j=0;j<N;j++){ const p=P[Math.max(0,j-1)], q=P[Math.min(M,j+1)], l=Math.hypot(p.x-q.x,p.y-q.y)||1; P[j].hx=(p.x-q.x)/l; P[j].hy=(p.y-q.y)/l }
    const at=(u,v)=>{ const s=Math.max(0,Math.min(1,u))*M, i=Math.min(M-1,Math.floor(s)), r=s-i, p=P[i], q=P[i+1], w=wide(Math.max(0,Math.min(1,u)))*L*.118*k.fat*v, hx=mix(p.hx,q.hx,r), hy=mix(p.hy,q.hy,r), ex=u<0?-u*L:u>1?-(u-1)*L:0; return [mix(p.x,q.x,r)-hy*w+hx*ex,mix(p.y,q.y,r)+hx*w+hy*ex] };
    const S=J(f.x,f.y)[2], move=p=>{ const q=J(p[0],p[1]); c.moveTo(q[0],q[1]) }, line=p=>{ const q=J(p[0],p[1]); c.lineTo(q[0],q[1]) }, bend=(p,q)=>{ const m=J(p[0],p[1]), n=J(q[0],q[1]); c.quadraticCurveTo(m[0],m[1],n[0],n[1]) };
    const poly=pts=>{ c.beginPath(); pts.forEach((p,i)=>i?line(p):move(p)); c.closePath() };
    const shape=(s,a=0,b=1)=>{ const o=[]; if(a===0) for(let i=0;i<=8;i++){ const g=i/8*Math.PI-Math.PI/2; o.push(at(-.030*Math.cos(g),Math.sin(g)*s)) } for(let u=a+.02;u<=b;u+=.02) o.push(at(u,s)); for(let u=b;u>a+.01;u-=.02) o.push(at(u,-s)); return o };
    c.globalAlpha=.72+.28*f.near;
    const fin=(u,side,len,back,open,al)=>{ const [ox,oy]=at(u,side*.84), i=Math.round(u*M), p=P[i], hd=Math.atan2(p.hy,p.hx), ln=len*L, tip=(g,r)=>{ const q=hd+side*g; return [ox+Math.cos(q)*ln*r,oy+Math.sin(q)*ln*r] }, o=[[ox,oy]]; for(let j=0;j<=8;j++){ const h=j/8; o.push(tip(back+open*(h-.5),.72+.28*Math.sin(h*Math.PI)+.05*Math.sin(h*18))) } o.push(at(u+.07,side*.8)); poly(o); c.fillStyle='rgba('+k.fin+','+al+')'; c.fill(); c.strokeStyle='rgba('+k.fin+','+al*.55+')'; c.lineWidth=S*L*.004; c.beginPath(); for(let j=1;j<8;j++){ move([ox,oy]); line(tip(back+open*(j/8-.5),.9)) } c.stroke() };
    const flap=Math.sin(f.ph*.5)*.16; fin(.21,1,.20,2.15+flap,1.05,.42); fin(.21,-1,.20,2.15-flap,1.05,.42); fin(.56,1,.10,2.5,.8,.34); fin(.56,-1,.10,2.5,.8,.34);
    { const e=P[M], wag=Math.sin(f.ph-4.9)*.42, hd=Math.atan2(e.hy,e.hx)+Math.PI+wag, ln=L, g=(a,r)=>[e.x+Math.cos(hd+a)*ln*r,e.y+Math.sin(hd+a)*ln*r], a=at(.95,1), b=at(.95,-1), A=g(-.42,.29), B=g(.42,.29), C=g(0,.17), A1=g(-.62,.15), B1=g(.62,.15); c.beginPath(); move(a); bend(B1,B); bend(g(.12,.24),C); bend(g(-.12,.24),A); bend(A1,b); c.closePath(); c.fillStyle='rgba('+k.fin+',.46)'; c.fill(); c.strokeStyle='rgba('+k.fin+',.26)'; c.lineWidth=S*L*.004; c.beginPath(); for(let j=-3;j<=3;j++){ const r=g(j*.12,.17+Math.abs(j)*.034); move([e.x,e.y]); line(r) } c.stroke() }
    if(k.glass) c.globalAlpha*=.62;
    poly(shape(1)); c.fillStyle=k.edge; c.fill(); poly(shape(.88)); c.fillStyle=k.base; c.fill();
    for(const [u,v,ru,rv,col] of k.spots){ const o=[]; for(let j=0;j<26;j++){ const g=j/26*TAU, w=1+.17*Math.sin(3*g+u*40)+.10*Math.sin(5*g+v*30+u*9); o.push(at(Math.max(.0,Math.min(.985,u+ru*Math.cos(g)*w)),Math.max(-.93,Math.min(.93,v+rv*Math.sin(g)*w)))) } poly(o); c.fillStyle=col; c.fill() }
    if(k.folds){ c.strokeStyle='rgba(120,112,92,.5)'; c.lineWidth=S*L*.0045; c.beginPath(); for(const [a,b,d,e] of [[.12,-.8,.34,.7],[.34,.7,.52,-.8],[.52,-.8,.70,.7],[.70,.7,.86,-.7],[.02,0,.95,0]]){ move(at(a,b)); line(at(d,e)) } c.stroke() }
    for(const s of [-1,1]){ const o=[]; for(let u=0;u<=1.001;u+=.04) o.push(at(u,s)); for(let u=1;u>=-.001;u-=.04) o.push(at(u,s*.58)); poly(o); c.fillStyle='rgba(0,0,0,.20)'; c.fill() }
    { const o=[]; for(let u=.12;u<=.9;u+=.04) o.push(at(u,.20)); for(let u=.9;u>=.12;u-=.04) o.push(at(u,-.20)); poly(o); c.fillStyle='rgba(255,255,255,.13)'; c.fill() }
    { const lean=Math.sin(f.ph-2)*.16, o=[]; for(let u=.30;u<=.66;u+=.03) o.push(at(u,.05)); for(let u=.66;u>=.30;u-=.03) o.push(at(u,-.05+lean*Math.sin((u-.3)/.36*Math.PI)*1.6)); poly(o); c.fillStyle='rgba('+k.fin+',.5)'; c.fill() }
    for(const s of [-1,1]){ const e=J(...at(.075,s*.80)); c.beginPath(); c.ellipse(e[0],e[1],S*L*.0125,S*L*.0125*e[3],0,0,TAU); c.fillStyle='#07080a'; c.fill() }
    c.globalAlpha=1 } }
return {start,step,draw,drop,fish:()=>F,crumbs:()=>crumbs,onbite:f=>bite=f,avoid:p=>sunk=p} })();

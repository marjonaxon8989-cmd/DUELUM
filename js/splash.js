// splash.js — the intro: a swarm of light particles flies in from every side,
// assembles into the word DUELUM, a shockwave rolls out, the logo pops in,
// and at the end the particles burst outwards as the app appears.
// Runs before everything else; app.js removes #splash after ~2.8 s.
(function(){
  const sp=document.getElementById('splash'), cv=document.getElementById('spCanvas');
  if(!sp || !cv || !cv.getContext) return;
  if(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches){ sp.classList.add('still'); return; }
  const ctx=cv.getContext('2d');
  const DPR=Math.min(2, window.devicePixelRatio||1);
  const W=window.innerWidth, H=window.innerHeight;
  cv.width=W*DPR; cv.height=H*DPR; cv.style.width=W+'px'; cv.style.height=H+'px';
  ctx.setTransform(DPR,0,0,DPR,0,0);

  const FS=Math.round(Math.min(W*0.165, 112));          // font size of the word
  const CX=W/2, TY=Math.round(H*0.53);                    // where the word sits
  const FONT=`900 ${FS}px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif`;

  // --- sample the word into target points ---
  const off=document.createElement('canvas'), oc=off.getContext('2d');
  off.width=W; off.height=Math.ceil(FS*1.5);
  oc.font=FONT; oc.textAlign='center'; oc.textBaseline='middle';
  try{ oc.letterSpacing=Math.round(FS*0.06)+'px'; ctx.letterSpacing=oc.letterSpacing; }catch(e){}
  oc.fillStyle='#fff'; oc.fillText('DUELUM', CX, off.height/2);
  const img=oc.getImageData(0,0,off.width,off.height).data;
  let pts=[]; const step=Math.max(3, Math.round(FS/24));
  for(let y=0;y<off.height;y+=step) for(let x=0;x<off.width;x+=step){
    if(img[(y*off.width+x)*4+3]>140) pts.push({x, y:y-off.height/2+TY});
  }
  const MAX=1200; if(pts.length>MAX){ const k=pts.length/MAX; pts=pts.filter((_,i)=>Math.floor(i%k)===0); }
  let minX=W, maxX=0; pts.forEach(p=>{ if(p.x<minX) minX=p.x; if(p.x>maxX) maxX=p.x; });

  // brand gradient across the word: violet -> magenta -> orange
  const STOPS=[[124,92,255],[217,70,239],[249,115,22]];
  function colorAt(f){ f=Math.max(0,Math.min(1,f)); const s=f<.5?0:1, g=f<.5?f*2:(f-.5)*2, a=STOPS[s], b=STOPS[s+1];
    return [a[0]+(b[0]-a[0])*g|0, a[1]+(b[1]-a[1])*g|0, a[2]+(b[2]-a[2])*g|0]; }

  const R=Math.hypot(W,H)*0.65;
  const P=pts.map(p=>{
    const ang=Math.random()*Math.PI*2, r=R*(0.75+Math.random()*0.5);
    const c=colorAt((p.x-minX)/((maxX-minX)||1));
    return { tx:p.x, ty:p.y, sx:CX+Math.cos(ang)*r, sy:TY+Math.sin(ang)*r,
      d:0.12+Math.random()*0.35+((p.x-minX)/((maxX-minX)||1))*0.18, dur:0.75+Math.random()*0.3,
      sw:(Math.random()-.5)*160, c:`rgb(${c[0]},${c[1]},${c[2]})`, s:1.1+Math.random()*1.3,
      vx:0, vy:0, x:0, y:0, tw:Math.random()*6.28 };
  });
  const STARS=Array.from({length:90},()=>({x:Math.random()*W,y:Math.random()*H,r:Math.random()*1.3+.3,t:Math.random()*6.28,v:.15+Math.random()*.35}));

  const ease=t=>1-Math.pow(1-t,4);
  const textGrad=ctx.createLinearGradient(minX,0,maxX,0);
  textGrad.addColorStop(0,'#c4b5fd'); textGrad.addColorStop(.5,'#ffffff'); textGrad.addColorStop(1,'#fed7aa');

  // logo, tagline and loading bar are DOM elements placed around the word
  const logo=sp.querySelector('.sp2-logo'), tag=sp.querySelector('.sp2-tag'), bar=sp.querySelector('.sp2-bar');
  if(logo) logo.style.top=Math.max(20, TY-FS*0.62-96)+'px';
  if(tag) tag.style.top=(TY+FS*0.62+12)+'px';
  if(bar) bar.style.top=(TY+FS*0.62+48)+'px';

  const T_FORM=1.25, T_WAVE=1.2, T_OUT=2.4;
  let t0=null, burst=false;
  function frame(now){
    if(!sp.isConnected) return;
    if(t0===null) t0=now;
    const t=(now-t0)/1000;
    // fade previous frame towards transparent -> light trails
    ctx.globalCompositeOperation='destination-out';
    ctx.fillStyle=`rgba(0,0,0,${t<T_FORM?0.28:0.55})`; ctx.fillRect(0,0,W,H);
    ctx.globalCompositeOperation='lighter';

    // drifting, twinkling stars
    for(const s of STARS){ s.y-=s.v; if(s.y<0) s.y=H; const a=.35+.35*Math.sin(t*3+s.t);
      ctx.fillStyle=`rgba(255,255,255,${a*0.6})`; ctx.fillRect(s.x,s.y,s.r,s.r); }

    // shockwave when the word locks in
    if(t>T_WAVE && t<T_WAVE+0.9){ const p=(t-T_WAVE)/0.9, rr=FS*0.4+ease(p)*R*0.9;
      ctx.lineWidth=3*(1-p)+0.5; ctx.strokeStyle=`rgba(196,181,253,${(1-p)*0.8})`;
      ctx.beginPath(); ctx.ellipse(CX,TY,rr,rr*0.55,0,0,Math.PI*2); ctx.stroke();
      ctx.strokeStyle=`rgba(249,115,22,${(1-p)*0.5})`; ctx.beginPath(); ctx.ellipse(CX,TY,rr*0.8,rr*0.44,0,0,Math.PI*2); ctx.stroke(); }

    // particles
    if(t>=T_OUT && !burst){ burst=true; P.forEach(p=>{ const a=Math.atan2(p.y-TY,p.x-CX)+(Math.random()-.5)*0.6, v=4+Math.random()*9; p.vx=Math.cos(a)*v; p.vy=Math.sin(a)*v; }); }
    for(const p of P){
      let alpha=1;
      if(!burst){
        const k=Math.max(0,Math.min(1,(t-p.d)/p.dur)), e=ease(k);
        const px=p.sx+(p.tx-p.sx)*e, py=p.sy+(p.ty-p.sy)*e;
        // swirl sideways while flying in
        const nx=-(p.ty-p.sy), ny=(p.tx-p.sx), nl=Math.hypot(nx,ny)||1, sw=Math.sin(k*Math.PI)*p.sw;
        p.x=px+nx/nl*sw; p.y=py+ny/nl*sw;
        alpha = k<=0 ? 0 : (t>T_FORM+0.25 ? 0.35+0.3*Math.sin(t*6+p.tw) : 1);
      } else { p.x+=p.vx; p.y+=p.vy; p.vx*=1.04; p.vy*=1.04; alpha=Math.max(0,1-(t-T_OUT)/0.45); }
      if(alpha<=0) continue;
      ctx.globalAlpha=alpha; ctx.fillStyle=p.c;
      ctx.beginPath(); ctx.arc(p.x,p.y,p.s,0,6.283); ctx.fill();
    }
    ctx.globalAlpha=1;

    // the crisp word fades in over the swarm
    if(t>T_FORM-0.1){
      const a=burst ? Math.max(0,1-(t-T_OUT)/0.3) : Math.min(1,(t-(T_FORM-0.1))/0.35);
      ctx.globalCompositeOperation='source-over';
      ctx.save(); ctx.globalAlpha=a; ctx.font=FONT; ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.shadowColor='rgba(167,139,250,.9)'; ctx.shadowBlur=28; ctx.fillStyle=textGrad; ctx.fillText('DUELUM',CX,TY);
      // a light sweep across the letters
      if(t>T_FORM+0.35 && t<T_FORM+1.05){ const sx=minX+(maxX-minX+200)*((t-T_FORM-0.35)/0.7)-100;
        const g=ctx.createLinearGradient(sx-60,0,sx+60,0); g.addColorStop(0,'rgba(255,255,255,0)'); g.addColorStop(.5,'rgba(255,255,255,.95)'); g.addColorStop(1,'rgba(255,255,255,0)');
        ctx.shadowBlur=0; ctx.globalCompositeOperation='source-atop'; ctx.fillStyle=g; ctx.fillText('DUELUM',CX,TY); }
      ctx.restore();
    }
    if(t<3.2) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

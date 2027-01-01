(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const cfg=window.GALAXIA,scene=window.GalaxyScene;
  const overlay=$('overlay'),mediaRoot=$('media'),letter=$('carta');
  const dust=$('dust'),ctx=dust.getContext('2d');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const deadline=new Date(2027,0,1,0,0,0).getTime();
  const clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
  let opened=null,showing=false,closing=false,index=-1,origin={x:0,y:0};
  let media=null,bounds=null,progress=0,from=0,to=1,start=0,duration=1,frameId=0;
  const motes=Array.from({length:innerWidth<=760?180:340},()=>({
    angle:Math.random()*Math.PI*2,depth:Math.random(),
    speed:.25+Math.random()*.55,size:.5+Math.random()*1.4,phase:Math.random()*6.28
  }));
  function resize(){
    const d=Math.min(devicePixelRatio||1,1.5);
    dust.width=Math.max(1,innerWidth*d);dust.height=Math.max(1,innerHeight*d);
    ctx.setTransform(d,0,0,d,0,0);
    if(showing && media){
      media.style.transform='none';bounds=media.getBoundingClientRect();
    }
  }
  resize();addEventListener('resize',resize);
  function begin(){
    if(showing)return false;
    showing=true;closing=false;progress=0;overlay.hidden=false;
    overlay.focus({preventScroll:true});
    return true;
  }
  function animate(destination){
    cancelAnimationFrame(frameId);
    from=progress;to=destination;start=performance.now();
    duration=reduced.matches?1:Math.max(220,Math.abs(to-from)*(to?1050:750));
    frameId=requestAnimationFrame(draw);
  }
  function draw(now){
    if(!showing)return;
    const k=smooth((now-start)/duration);
    progress=from+(to-from)*k;
    const p=smooth(progress);
    if(index>=0 && closing && scene)origin=scene.getPosition(index);
    if(media && bounds){
      const cx=bounds.left+bounds.width/2,cy=bounds.top+bounds.height/2;
      const dx=(origin.x-cx)*(1-p),dy=(origin.y-cy)*(1-p);
      const bob=reduced.matches?0:Math.sin(now*.0015)*2*p;
      media.style.transform='translate('+dx+'px,'+(dy+bob)+'px) scale('+(.015+.985*p)+')';
      media.style.opacity=String(smooth(progress*1.6));
      ctx.clearRect(0,0,innerWidth,innerHeight);
      ctx.globalCompositeOperation='lighter';
      const t=reduced.matches?0:now*.001;
      const x=origin.x+(cx-origin.x)*p,y=origin.y+(cy-origin.y)*p;
      for(const m of motes){
        const a=m.angle+t*m.speed;
        const rx=(bounds.width/2+9+22*m.depth)*(.035+.965*p);
        const ry=(bounds.height/2+9+22*m.depth)*(.035+.965*p);
        const px=x+Math.cos(a)*rx,py=y+Math.sin(a)*ry;
        ctx.globalAlpha=(.18+.44*m.depth)*Math.sin(Math.PI*clamp(progress*1.3))+.12*p;
        ctx.fillStyle=m.depth>.8?'#ffffff':'#67caff';
        ctx.beginPath();ctx.arc(px,py,m.size,0,Math.PI*2);ctx.fill();
      }
      ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    }else{
      letter.style.opacity=String(p);
    }
    overlay.style.backgroundColor='rgba(0,0,0,'+(.64*progress)+')';
    if(closing && progress<=0){finish();return;}
    frameId=requestAnimationFrame(draw);
  }
  function showMedia(detail){
    if(showing || !cfg.recuerdos[detail.index])return;
    const item=cfg.recuerdos[detail.index];
    index=detail.index;origin={x:detail.x,y:detail.y};
    if(scene)scene.setFocus(index);
    if(!begin()){if(scene)scene.setFocus(-1);return;}
    letter.hidden=true;
    const el=document.createElement(item.type==='video'?'video':'img');
    media=el;bounds=null;mediaRoot.replaceChildren(el);
    if(item.type==='video'){
      el.addEventListener('play',()=>window.dispatchEvent(new Event('galaxy:video-play')));
      el.addEventListener('pause',()=>window.dispatchEvent(new Event('galaxy:video-pause')));
      el.addEventListener('ended',()=>window.dispatchEvent(new Event('galaxy:video-pause')));
      el.playsInline=true;el.setAttribute('playsinline','');el.preload='metadata';el.controls=true;
      el.tabIndex=0;el.setAttribute('aria-label','Reproducir o pausar video');
      const toggle=()=>{if(el.paused){const p=el.play();if(p)p.catch(()=>{});}else el.pause();};
      el.addEventListener('click',e=>{
        e.stopPropagation();
        if(e.clientY<el.getBoundingClientRect().bottom-44)toggle();
      });
      el.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();toggle();}});
    }else{el.alt='Fotografía de nuestra galaxia';}
    const aviso=document.createElement('p');aviso.textContent='Cargando…';
    aviso.style.cssText='margin:0;color:#bdeaff;font-size:18px';
    mediaRoot.append(aviso);overlay.style.backgroundColor='rgba(0,0,0,.5)';
    let ready=false;
    const prepare=()=>{
      if(ready||!showing||media!==el||closing)return;
      ready=true;aviso.remove();bounds=el.getBoundingClientRect();
      if(!bounds.width||!bounds.height){close();return;}
      animate(1);
    };
    el.addEventListener(item.type==='video'?'loadedmetadata':'load',prepare,{once:true});
    el.addEventListener('error',()=>{if(media===el)aviso.textContent='No se pudo cargar. Toca para cerrar.';},{once:true});
    el.src=item.src;
  }
  function showLetter(){
    if(!begin())return;
    index=-1;media=null;bounds=null;letter.hidden=false;letter.scrollTop=0;
    animate(1);
  }
  function close(){
    if(!showing||closing)return;
    closing=true;
    if(media && media.tagName==='VIDEO'){
      media.pause();
      window.dispatchEvent(new Event('galaxy:video-pause'));
    }
    if(progress===0){finish();return;}
    animate(0);
  }
  function finish(){
    cancelAnimationFrame(frameId);
    if(media && media.tagName==='VIDEO'){
      media.pause();media.removeAttribute('src');media.load();
    }
    mediaRoot.replaceChildren();media=null;bounds=null;letter.hidden=true;
    overlay.hidden=true;overlay.style.backgroundColor='';letter.style.opacity='';
    ctx.clearRect(0,0,innerWidth,innerHeight);
    if(scene)scene.setFocus(-1);
    index=-1;showing=false;closing=false;progress=0;
  }
  overlay.addEventListener('click',e=>{
    if(e.target===overlay || e.target===mediaRoot)close();
  });
  addEventListener('keydown',e=>{if(e.key==='Escape'&&showing)close();});
  addEventListener('galaxy:media',e=>showMedia(e.detail));
  addEventListener('galaxy:letter',showLetter);
  function tick(){
    const ms=deadline-Date.now(),v=location.hash==='#ver'||ms<=0;
    if(opened!==v){
      opened=v;$('waiting').hidden=v;
      if(scene)scene.setOpen(v);
      if(!v && showing)finish();
    }
    if(!v){
      $('welcome').textContent=cfg.bienvenida;
      const s=Math.ceil(ms/1000),d=Math.floor(s/86400),h=Math.floor(s%86400/3600);
      const m=Math.floor(s%3600/60),sec=s%60,p=n=>String(n).padStart(2,'0');
      $('countdown').textContent=d+(d===1?' día':' días')+' · '+p(h)+':'+p(m)+':'+p(sec);
    }
  }
  // Descarga las fotos por adelantado para que abran al primer toque.
  const precarga=cfg.recuerdos.filter(r=>r.type==='image').map(r=>{const i=new Image();i.src=r.src;return i;});
  tick();setInterval(tick,1000);addEventListener('hashchange',tick);
})();

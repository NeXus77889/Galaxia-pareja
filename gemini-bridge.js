(() => {
  'use strict';
  const cfg=window.GALAXIA,targets=document.getElementById('targets');
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  // Cielo azul profundo con resplandor ambiental en la dirección del disco.
  const skyMaterial=new THREE.ShaderMaterial({
    uniforms:{uAspect:{value:1}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader:[
      'varying vec2 vUv;uniform float uAspect;',
      'void main(){vec2 p=(vUv-.5)*2.;p.x*=uAspect;',
      'vec2 q=vec2(.79*p.x-.61*p.y,.61*p.x+.79*p.y);',
      'float haze=exp(-dot(q*vec2(.83,1.8),q*vec2(.83,1.8))*2.2);',
      'float blue=exp(-dot(p,p)*1.8);',
      'vec3 c=mix(vec3(.004,.012,.033),vec3(.009,.035,.090),blue);',
      'c+=vec3(.005,.035,.085)*haze;gl_FragColor=vec4(c,1.);}'
    ].join(' '),depthWrite:false,depthTest:false
  });
  const skyBackdrop=new THREE.Mesh(new THREE.PlaneGeometry(2,2),skyMaterial);
  skyBackdrop.frustumCulled=false;skyBackdrop.renderOrder=-1000;scene.add(skyBackdrop);
  // Resplandor continuo del gas en el plano del disco, con brazos logarítmicos.
  const diskGlowMaterial=new THREE.ShaderMaterial({
    uniforms:{uOrbit:{value:0},uAlpha:{value:0}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:[
      'varying vec2 vUv;uniform float uOrbit,uAlpha;',
      'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
      'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);',
      'return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}',
      'float fb(vec2 p){return .56*n(p)+.29*n(p*2.07)+.15*n(p*4.13);}',
      'void main(){vec2 p=vec2(vUv.x-.5,.5-vUv.y)*2.;float r=length(p);if(r>1.)discard;',
      'float rr=r*44.,a=atan(p.y,p.x+.00001)-log(1.+rr*.42)*2.65*2.08',
      '+.22*uOrbit/pow(rr+2.4,.62);',
      'float grain=fb(p*17.);float arm=pow(.5+.5*cos(4.*a+grain*.9),2.);',
      'float edge=1.-smoothstep(.70,1.,r);float core=exp(-r*r*43.);',
      'float inner=exp(-r*r*12.);float halo=exp(-r*r*3.8);',
      'float density=(core*.66+inner*.32+halo*.10+arm*(.09+.22*grain))*edge;',
      'vec3 c=mix(vec3(.025,.21,1.),vec3(.07,.72,1.),clamp(inner+arm*.42,0.,1.));',
      'c=mix(c,vec3(.79,.97,1.),core);gl_FragColor=vec4(c,density*uAlpha);}'
    ].join(' '),transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending
  });
  const diskGlow=new THREE.Mesh(new THREE.PlaneGeometry(88,88),diskGlowMaterial);
  diskGlow.rotation.x=-Math.PI/2;diskGlow.position.y=-.15;galaxyGroup.add(diskGlow);
  for(const material of [coreCenterMat,coreMidMat,coreOuterMat]){
    material.rotation=THREE.MathUtils.degToRad(-38);
  }
  const hud=document.getElementById('controlsHud'),collapse=document.getElementById('collapseBtn');
  hud.classList.add('collapsed');
  function menuState(){
    const closed=hud.classList.contains('collapsed');
    collapse.setAttribute('aria-expanded',String(!closed));
    collapse.setAttribute('aria-label',closed?'Abrir menú':'Cerrar menú');
    document.getElementById('chevronIcon').style.transform=closed?'rotate(180deg)':'rotate(0deg)';
  }
  collapse.addEventListener('click',e=>{
    e.preventDefault();e.stopImmediatePropagation();
    hud.classList.toggle('collapsed');menuState();
  },true);
  menuState();
  // Capas espaciales en coordenadas 3D para conservar el paralaje al cambiar el zoom.
  const backdrop=new THREE.Group();scene.add(backdrop);
  const smallDevice=innerWidth<=760;
  for(let layer=0;layer<3;layer++){
    const count=smallDevice?[2400,3200,3800][layer]:[7000,9000,11000][layer];
    const xyz=new Float32Array(count*3),rgb=new Float32Array(count*3);
    for(let i=0;i<count;i++){
      const y=Math.random()*2-1,a=Math.random()*Math.PI*2;
      const r=205+layer*210+Math.random()*210,s=Math.sqrt(1-y*y);
      xyz[i*3]=Math.cos(a)*s*r;xyz[i*3+1]=y*r;xyz[i*3+2]=Math.sin(a)*s*r;
      const l=.24+Math.random()*.60;
      rgb[i*3]=l*(.16+Math.random()*.32);rgb[i*3+1]=l*(.52+Math.random()*.30);rgb[i*3+2]=l;
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.BufferAttribute(xyz,3));
    geo.setAttribute('color',new THREE.BufferAttribute(rgb,3));
    const mat=new THREE.PointsMaterial({map:starTex,size:[.65,1.15,1.8][layer],
      vertexColors:true,transparent:true,opacity:[.65,.55,.48][layer],
      depthWrite:false,fog:false,blending:THREE.AdditiveBlending});
    backdrop.add(new THREE.Points(geo,mat));
  }
  const nearCount=smallDevice?1200:3600,nearPos=new Float32Array(nearCount*3),nearCol=new Float32Array(nearCount*3);
  for(let i=0;i<nearCount;i++){
    const a=Math.random()*Math.PI*2,y=Math.random()*2-1,r=65+Math.random()*120,s=Math.sqrt(1-y*y);
    nearPos[i*3]=Math.cos(a)*s*r;nearPos[i*3+1]=y*r;nearPos[i*3+2]=Math.sin(a)*s*r;
    nearCol[i*3]=.10;nearCol[i*3+1]=.35+Math.random()*.25;nearCol[i*3+2]=.75;
  }
  const nearGeo=new THREE.BufferGeometry();
  nearGeo.setAttribute('position',new THREE.BufferAttribute(nearPos,3));
  nearGeo.setAttribute('color',new THREE.BufferAttribute(nearCol,3));
  backdrop.add(new THREE.Points(nearGeo,new THREE.PointsMaterial({map:starTex,size:.22,
    vertexColors:true,transparent:true,opacity:.48,depthWrite:false,blending:THREE.AdditiveBlending})));
  // Polvo celeste distante, con puntos pequeños y sin nubes desenfocadas.
  const dustCount=smallDevice?15000:62000;
  const spaceDustGeo=new THREE.BufferGeometry(),spaceDustPos=new Float32Array(dustCount*3);
  const spaceDustCol=new Float32Array(dustCount*3);
  for(let i=0;i<dustCount;i++){
    const a=Math.random()*Math.PI*2,r=190+Math.random()*620;
    const band=i%4!==0;
    const y=band?Math.sin(a*2.0+.8)*r*.23+Math.sin(a*5+r*.012)*r*.08+
      (Math.random()+Math.random()+Math.random()-1.5)*r*.18:(Math.random()*2-1)*r;
    const k=Math.sqrt(Math.max(.1,1-Math.min(.95,(y/r)*(y/r))));
    spaceDustPos[i*3]=Math.cos(a)*r*k;spaceDustPos[i*3+1]=y;spaceDustPos[i*3+2]=Math.sin(a)*r*k;
    const l=.25+Math.random()*.60;
    spaceDustCol[i*3]=l*(.035+Math.random()*.12);
    spaceDustCol[i*3+1]=l*(.62+Math.random()*.35);spaceDustCol[i*3+2]=l;
  }
  spaceDustGeo.setAttribute('position',new THREE.BufferAttribute(spaceDustPos,3));
  spaceDustGeo.setAttribute('color',new THREE.BufferAttribute(spaceDustCol,3));
  backdrop.add(new THREE.Points(spaceDustGeo,new THREE.PointsMaterial({map:starTex,size:.55,
    vertexColors:true,transparent:true,opacity:.58,depthWrite:false,fog:false,blending:THREE.AdditiveBlending})));
  // Filamentos de polvo azul y cyan a distintas distancias del observador.
  const filamentCount=smallDevice?12000:48000;
  const filamentGeo=new THREE.BufferGeometry(),filamentPos=new Float32Array(filamentCount*3);
  const filamentCol=new Float32Array(filamentCount*3);
  for(let i=0;i<filamentCount;i++){
    const band=i%4,a=Math.random()*Math.PI*2,r=210+Math.random()*590;
    const wave=Math.sin(a*(2+band)+r*.006+band*.9)*r*.21+
      Math.sin(a*8-r*.009+band)*r*.045;
    const spread=(Math.random()+Math.random()+Math.random()-1.5)*r*(.045+band*.012);
    const y=wave+spread+(band-1.5)*r*.13;
    const q=Math.sqrt(Math.max(.12,1-Math.min(.92,y*y/(r*r))));
    filamentPos[i*3]=Math.cos(a)*r*q;filamentPos[i*3+1]=y;filamentPos[i*3+2]=Math.sin(a)*r*q;
    const l=.16+Math.pow(Math.random(),1.4)*.70;
    filamentCol[i*3]=l*.035;filamentCol[i*3+1]=l*(.48+Math.random()*.47);filamentCol[i*3+2]=l;
  }
  filamentGeo.setAttribute('position',new THREE.BufferAttribute(filamentPos,3));
  filamentGeo.setAttribute('color',new THREE.BufferAttribute(filamentCol,3));
  backdrop.add(new THREE.Points(filamentGeo,new THREE.PointsMaterial({map:starTex,size:.68,
    vertexColors:true,transparent:true,opacity:.52,depthWrite:false,fog:false,blending:THREE.AdditiveBlending})));
  const twinkleCount=smallDevice?1000:3200;
  const twinkleGeo=new THREE.BufferGeometry(),twinklePos=new Float32Array(twinkleCount*3);
  const twinkleCol=new Float32Array(twinkleCount*3),twinklePhase=new Float32Array(twinkleCount);
  for(let i=0;i<twinkleCount;i++){
    const a=Math.random()*Math.PI*2,y=Math.random()*2-1,r=220+Math.random()*520,s=Math.sqrt(1-y*y);
    twinklePos[i*3]=Math.cos(a)*s*r;twinklePos[i*3+1]=y*r;twinklePos[i*3+2]=Math.sin(a)*s*r;
    twinklePhase[i]=Math.random()*Math.PI*2;
  }
  twinkleGeo.setAttribute('position',new THREE.BufferAttribute(twinklePos,3));
  twinkleGeo.setAttribute('color',new THREE.BufferAttribute(twinkleCol,3));
  backdrop.add(new THREE.Points(twinkleGeo,new THREE.PointsMaterial({map:flareTex,size:1.5,
    vertexColors:true,transparent:true,opacity:.75,depthWrite:false,fog:false,blending:THREE.AdditiveBlending})));
  // Detalle fino ligado a las órbitas del disco de Gemini.
  const detailLayers=[];
  function makeDiskDetail(count,kind){
    const geo=new THREE.BufferGeometry(),pos=new Float32Array(count*3),col=new Float32Array(count*3);
    const anchors=new Uint32Array(count),dr=new Float32Array(count),dt=new Float32Array(count),dy=new Float32Array(count);
    const palette=[new THREE.Color('#50d8ff'),new THREE.Color('#bcefff'),new THREE.Color('#318de0'),new THREE.Color('#69baff')];
    let knot=0;
    function diskAnchor(){
      let j=0;
      for(let attempt=0;attempt<30;attempt++){
        j=Math.floor(Math.random()*STAR_COUNT);
        if(starOrbitR[j]>3&&starOrbitR[j]<43&&Math.abs(starOrbitY[j])<2.2)break;
      }
      return j;
    }
    for(let i=0;i<count;i++){
      if(kind===1){if(i%18===0)knot=diskAnchor();anchors[i]=knot;}
      else anchors[i]=diskAnchor();
      const width=kind===0 ? .50 : kind===1 ? .72 : .60;
      dr[i]=(Math.random()+Math.random()+Math.random()-1.5)*width;
      dt[i]=(Math.random()+Math.random()+Math.random()-1.5)*width*(kind===2?2.8:1.2);
      dy[i]=(Math.random()-.5)*(kind===1 ? .7 : 1.15);
      const c=palette[Math.floor(Math.random()*palette.length)].clone().multiplyScalar(.35+Math.random()*.65);
      col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;
    }
    geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
    geo.setAttribute('color',new THREE.BufferAttribute(col,3));
    const mat=new THREE.PointsMaterial({map:kind===2?nebulaTex:starTex,
      size:kind===0 ? .24 : kind===1 ? .43 : 1.15,vertexColors:true,transparent:true,
      opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});
    const obj=new THREE.Points(geo,mat);obj.frustumCulled=false;galaxyGroup.add(obj);
    detailLayers.push({obj,geo,pos,anchors,dr,dt,dy,count,alpha:kind===2 ? .10 : .72});
  }
  makeDiskDetail(smallDevice?9500:30000,0);
  makeDiskDetail(smallDevice?1100:3600,1);
  makeDiskDetail(smallDevice?400:1400,2);
  // Estrellas nítidas calculadas en la GPU para mantener una alta densidad.
  const crispMaterials=[];
  const crispVertex=[
    'attribute float aSpeed,aSize,aPhase;',
    'uniform float uOrbit,uTime,uPixel,uReference,uOpacity,uCoreSoft,uBackground;',
    'varying vec3 vColor;varying float vAlpha;',
    'void main(){vec3 p=position;float a=-aSpeed*uOrbit+uBackground*uTime*.0030,c=cos(a),s=sin(a);',
    'p.xz=vec2(c*p.x-s*p.z,s*p.x+c*p.z);',
    'vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;',
    'gl_PointSize=clamp(aSize*uPixel*clamp(uReference/max(12.,-mv.z),.55,2.2),1.,7.);',
    'float coreFade=mix(.46,1.,smoothstep(1.,10.,length(p.xz)));',
    'float pulse=sin(uTime*(.65+fract(aPhase)*.7)+aPhase*6.283);',
    'vColor=color;vAlpha=uOpacity*mix(1.,coreFade,uCoreSoft)*(.78+.22*pulse+uBackground*.20*pulse);}'
  ].join(' ');
  const crispFragment=[
    'varying vec3 vColor;varying float vAlpha;uniform float uBackground;',
    'void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;',
    'float a=mix(exp(-r*3.4)*.82+(1.-smoothstep(.12,1.,r))*.18,',
    '(1.-smoothstep(.22,1.,r))*.85+exp(-r*14.)*.15,uBackground);',
    'gl_FragColor=vec4(vColor,a*vAlpha);}'
  ].join(' ');
  function crispField(count,isBackground){
    const geo=new THREE.BufferGeometry(),pos=new Float32Array(count*3),col=new Float32Array(count*3);
    const speed=new Float32Array(count),size=new Float32Array(count),phase=new Float32Array(count);
    const colors=['#42c9ff','#83e4ff','#bdefff','#2b9ce8','#e0f7ff'].map(c=>new THREE.Color(c));
    const backgroundColors=['#19bfff','#39e5ff','#70dbff','#168de8','#a5efff'].map(c=>new THREE.Color(c));
    let anchor=0;
    for(let i=0;i<count;i++){
      let x,y,z;
      if(isBackground){
        const a=Math.random()*Math.PI*2,r=180+Math.random()*680;
        const band=i%3!==0;
        y=band?Math.sin(a*2+.8)*r*.23+(Math.random()+Math.random()+Math.random()-1.5)*r*.17:
          (Math.random()*2-1)*r;
        const q=Math.sqrt(Math.max(.08,1-Math.min(.95,y*y/(r*r))));
        x=Math.cos(a)*r*q;z=Math.sin(a)*r*q;speed[i]=0;
      }else{
        // Parte de la población se agrupa en regiones de formación estelar.
        if(i%14===0||i%14===13){
          for(let n=0;n<35;n++){
            anchor=Math.floor(Math.random()*STAR_COUNT);
            if(starOrbitR[anchor]>2&&starOrbitR[anchor]<42&&Math.abs(starOrbitY[anchor])<2)break;
          }
        }
        const r=starOrbitR[anchor],a=starOrbitA[anchor];
        const scatter=i%5===0?3.8:1.3;
        const rr=Math.max(.2,r+(Math.random()+Math.random()-1)*scatter);
        const aa=a+(Math.random()+Math.random()-1)*scatter/Math.max(2,r);
        x=Math.cos(aa)*rr;z=Math.sin(aa)*rr;
        y=starOrbitY[anchor]+(Math.random()+Math.random()-1)*(4.0+rr*.13);
        speed[i]=.22/Math.pow(rr+2.4,.62);
      }
      pos[i*3]=x;pos[i*3+1]=y;pos[i*3+2]=z;
      const palette=isBackground?backgroundColors:colors;
      const c=palette[Math.floor(Math.random()*palette.length)],l=.26+Math.pow(Math.random(),.65)*.70;
      col[i*3]=c.r*l;col[i*3+1]=c.g*l;col[i*3+2]=c.b*l;
      size[i]=isBackground ? .75+Math.random()*1.45 : 1.65+Math.pow(Math.random(),3)*2.8;
      phase[i]=Math.random()*20;
    }
    geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
    geo.setAttribute('color',new THREE.BufferAttribute(col,3));
    geo.setAttribute('aSpeed',new THREE.BufferAttribute(speed,1));
    geo.setAttribute('aSize',new THREE.BufferAttribute(size,1));
    geo.setAttribute('aPhase',new THREE.BufferAttribute(phase,1));
    const mat=new THREE.ShaderMaterial({uniforms:{uOrbit:{value:0},uTime:{value:0},
      uPixel:{value:renderer.getPixelRatio()},uReference:{value:isBackground?400:70},
      uOpacity:{value:0},uCoreSoft:{value:isBackground?0:1},uBackground:{value:isBackground?1:0}},
      vertexShader:crispVertex,fragmentShader:crispFragment,
      vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
    const obj=new THREE.Points(geo,mat);obj.frustumCulled=false;
    (isBackground?backdrop:galaxyGroup).add(obj);crispMaterials.push({mat,isBackground});
  }
  crispField(smallDevice?34000:145000,false);
  crispField(smallDevice?30000:135000,true);
  function updateCrisp(){
    const fade=smoothstep(.50,.80,progress);
    for(const f of crispMaterials){
      const u=f.mat.uniforms;u.uOrbit.value=keplerAngleAccum;u.uTime.value=ambientTime;
      u.uPixel.value=renderer.getPixelRatio();u.uOpacity.value=f.isBackground ? .68 : fade*.82;
    }
  }
  function updateDiskDetail(){
    const fade=smoothstep(.50,.80,progress);
    const source=starGeo.attributes.position.array;
    for(const l of detailLayers){
      l.obj.visible=fade>.001;l.obj.material.opacity=l.alpha*fade;
      if(!l.obj.visible)continue;
      for(let i=0;i<l.count;i++){
        const j=l.anchors[i]*3,k=i*3,x=source[j],z=source[j+2];
        const inv=1/Math.max(.01,Math.sqrt(x*x+z*z)),c=x*inv,s=z*inv;
        l.pos[k]=x+c*l.dr[i]-s*l.dt[i];
        l.pos[k+1]=source[j+1]+l.dy[i];
        l.pos[k+2]=z+s*l.dr[i]+c*l.dt[i];
      }
      l.geo.attributes.position.needsUpdate=true;
    }
  }
  const chosen=[];
  const haloCanvas=document.createElement('canvas');haloCanvas.width=haloCanvas.height=128;
  const hg=haloCanvas.getContext('2d'),hr=hg.createRadialGradient(64,64,0,64,64,64);
  for(const [p,c] of [[0,'rgba(225,250,255,1)'],[.10,'rgba(100,205,255,.85)'],
    [.27,'rgba(20,125,255,.50)'],[.52,'rgba(0,75,255,.19)'],[1,'rgba(0,45,255,0)']])hr.addColorStop(p,c);
  hg.fillStyle=hr;hg.fillRect(0,0,128,128);
  const haloTex=new THREE.CanvasTexture(haloCanvas);
  function chooseOrbit(i){
    const wanted=10+30*Math.sqrt((i+.5)/Math.max(1,cfg.recuerdos.length));
    let best=-Infinity,selected=0;
    for(let n=0;n<900;n++){
      const j=Math.floor(Math.random()*STAR_COUNT),r=starOrbitR[j],a=starOrbitA[j];
      if(r<8||r>41)continue;
      const x=Math.cos(a)*r,z=Math.sin(a)*r;
      let separation=15;
      for(const p of chosen)separation=Math.min(separation,Math.hypot(x-p.x,z-p.z));
      const score=separation-Math.abs(r-wanted)*1.6;
      if(score>best){best=score;selected=j;}
    }
    const r=starOrbitR[selected],a=starOrbitA[selected];
    chosen.push({x:Math.cos(a)*r,z:Math.sin(a)*r});
    return selected;
  }
  const memories=cfg.recuerdos.map((item,i)=>{
    const b=document.createElement('button');b.type='button';b.className='target';b.hidden=true;
    b.setAttribute('aria-label','Abrir foto o video');targets.append(b);
    const mat=new THREE.SpriteMaterial({map:flareTex,color:0xa9dcff,transparent:true,opacity:1.0,
      blending:THREE.AdditiveBlending,depthWrite:false});
    const star=new THREE.Sprite(mat);galaxyGroup.add(star);
    const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:haloTex,color:0xffffff,
      transparent:true,opacity:1,blending:THREE.AdditiveBlending,depthWrite:false}));
    galaxyGroup.add(halo);
    const innerGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:starTex,color:0xc9f3ff,
      transparent:true,opacity:1.05,blending:THREE.AdditiveBlending,depthWrite:false}));
    galaxyGroup.add(innerGlow);
    const orbit=chooseOrbit(i);
    const m={b,star,halo,innerGlow,orbit,baseSize:1,phase:Math.random()*Math.PI*2,x:0,screenY:0};
    b.onclick=()=>window.dispatchEvent(new CustomEvent('galaxy:media',{detail:{index:i,x:m.x,y:m.screenY}}));
    return m;
  });
  // Cometas y estrellas fugaces en trayectorias curvas dentro del espacio 3D.
  const cometCount=5,tailSteps=smallDevice?20:32;
  const tailPos=new Float32Array(cometCount*tailSteps*3);
  const tailColor=new Float32Array(cometCount*tailSteps*3);
  const headPos=new Float32Array(cometCount*3),headColor=new Float32Array(cometCount*3);
  const tailGeo=new THREE.BufferGeometry(),headGeo=new THREE.BufferGeometry(),segments=[];
  tailGeo.setAttribute('position',new THREE.BufferAttribute(tailPos,3));
  tailGeo.setAttribute('color',new THREE.BufferAttribute(tailColor,3));
  headGeo.setAttribute('position',new THREE.BufferAttribute(headPos,3));
  headGeo.setAttribute('color',new THREE.BufferAttribute(headColor,3));
  for(let j=0;j<cometCount;j++)for(let k=1;k<tailSteps;k++){
    const i=j*tailSteps+k;segments.push(i-1,i);
  }
  tailGeo.setIndex(segments);
  const tailDustGeo=new THREE.BufferGeometry();
  tailDustGeo.setAttribute('position',tailGeo.attributes.position);
  tailDustGeo.setAttribute('color',tailGeo.attributes.color);
  const cometGroup=new THREE.Group();scene.add(cometGroup);
  const additive={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexColors:true,fog:false};
  const lines=new THREE.LineSegments(tailGeo,new THREE.LineBasicMaterial({...additive,opacity:.65}));
  const dustTails=new THREE.Points(tailDustGeo,new THREE.PointsMaterial({...additive,map:starTex,size:.85,opacity:.85}));
  const heads=new THREE.Points(headGeo,new THREE.PointsMaterial({...additive,map:flareTex,size:3.5,opacity:1}));
  for(const obj of [lines,dustTails,heads]){obj.frustumCulled=false;cometGroup.add(obj);}
  function randomDirection(){
    const y=Math.random()*2-1,a=Math.random()*Math.PI*2,s=Math.sqrt(1-y*y);
    return new THREE.Vector3(Math.cos(a)*s,y,Math.sin(a)*s);
  }
  function newPath(){
    const dir=randomDirection(),mid=randomDirection().multiplyScalar(25+Math.random()*85);
    const bend=randomDirection().multiplyScalar(4+Math.random()*15);
    return {dir,mid,bend,length:65+Math.random()*95,tail:.09+Math.random()*.15};
  }
  const cometPaths=Array.from({length:cometCount},(_,i)=>({
    ...newPath(),delay:i*.4+Math.random()*.08,cycle:-1,
    duration:1.25+Math.random()*.58
  }));
  let cometTime=0,ambientTime=0,cometLast=performance.now();
  const cometPoint=new THREE.Vector3();
  function pathPoint(c,u,out){
    return out.copy(c.mid).addScaledVector(c.dir,(u-.5)*c.length)
      .addScaledVector(c.bend,Math.sin(Math.PI*u));
  }
  function updateComets(){
    const now=performance.now(),dt=Math.min(.05,(now-cometLast)*.001);cometLast=now;
    if(!reducedMotion.matches&&(!opened||isPlaying))ambientTime+=dt*(opened?timeScale:1);
    if(opened&&isPlaying)cometTime+=dt*timeScale;
    cometGroup.visible=opened&&progress>=.48;
    if(!cometGroup.visible)return;
    for(let j=0;j<cometCount;j++){
      const c=cometPaths[j],raw=(cometTime-c.delay)/2,cycle=Math.floor(raw);
      if(cycle>=0&&cycle!==c.cycle){Object.assign(c,newPath());c.cycle=cycle;}
      const u=(cometTime-c.delay-cycle*2)/c.duration,active=cycle>=0&&u>=0&&u<1;
      const fade=active?Math.min(1,u*12,(1-u)*9):0;
      if(active){
        pathPoint(c,u,cometPoint);cometPoint.toArray(headPos,j*3);
      }
      headColor[j*3]=fade;headColor[j*3+1]=fade;headColor[j*3+2]=fade;
      for(let k=0;k<tailSteps;k++){
        const i=(j*tailSteps+k)*3,v=k/(tailSteps-1),q=u-v*c.tail;
        const light=active&&q>=0?fade*Math.pow(1-v,1.7):0;
        if(light>0){pathPoint(c,q,cometPoint);cometPoint.toArray(tailPos,i);}
        tailColor[i]=light*(.12+.68*(1-v));
        tailColor[i+1]=light*(.43+.48*(1-v));tailColor[i+2]=light;
      }
    }
    tailGeo.attributes.position.needsUpdate=true;tailGeo.attributes.color.needsUpdate=true;
    headGeo.attributes.position.needsUpdate=true;headGeo.attributes.color.needsUpdate=true;
  }
  const center=document.createElement('button');center.type='button';center.className='target';center.hidden=true;
  center.setAttribute('aria-label','Abrir carta');targets.append(center);
  center.onclick=()=>window.dispatchEvent(new Event('galaxy:letter'));
  const v=new THREE.Vector3();
  let opened=false,focus=-1;
  function fit(){
    const aspect=innerWidth/Math.max(1,innerHeight);
    skyMaterial.uniforms.uAspect.value=aspect;
    camera.fov=2*Math.atan(Math.tan(THREE.MathUtils.degToRad(48/2))/Math.min(1,aspect))*180/Math.PI;
    camera.updateProjectionMatrix();
    const ratio=Math.min(devicePixelRatio||1,innerWidth<=760?1.25:2);
    if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
    for(const m of memories){
      const s=24*2*camera.position.distanceTo(controls.target)*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))/innerHeight;
      m.baseSize=s*1.30;
      m.star.scale.set(m.baseSize,m.baseSize,1);
      m.halo.scale.set(s*2.65,s*2.65,1);
      m.innerGlow.scale.set(s*.95,s*.95,1);
    }
  }
  function locate(b,x,y,size,visible){
    b.hidden=!visible;if(!visible)return;
    b.style.left=x+'px';b.style.top=y+'px';b.style.width=size+'px';b.style.height=size+'px';
  }
  function update(){
    requestAnimationFrame(update);
    updateComets();

    backdrop.rotation.y=keplerAngleAccum*.002+ambientTime*.0008;
    for(let i=0;i<twinkleCount;i++){
      const l=.55+.35*Math.sin(ambientTime*(.55+(i%11)*.055)+twinklePhase[i]);
      twinkleCol[i*3]=l*.43;twinkleCol[i*3+1]=l*.76;twinkleCol[i*3+2]=l;
    }
    twinkleGeo.attributes.color.needsUpdate=true;
    updateDiskDetail();
    updateCrisp();
    diskGlowMaterial.uniforms.uOrbit.value=keplerAngleAccum;
    diskGlowMaterial.uniforms.uAlpha.value=smoothstep(.48,.80,progress);
    diskGlow.visible=progress>.48;
    camera.updateMatrixWorld();galaxyGroup.updateMatrixWorld(true);
    for(let i=0;i<memories.length;i++){
      const m=memories[i],r=starOrbitR[m.orbit];
      const a=starOrbitA[m.orbit]-starSpeed[m.orbit]*keplerAngleAccum;
      m.star.position.set(Math.cos(a)*r,starOrbitY[m.orbit],Math.sin(a)*r);
      const visible=opened&&progress>=.78&&i!==focus;
      m.star.visible=visible;m.halo.visible=visible;m.innerGlow.visible=visible;
      m.halo.position.copy(m.star.position);
      m.innerGlow.position.copy(m.star.position);
      const pulse=1+.045*Math.sin(cometTime*2.1+m.phase);
      m.star.scale.set(m.baseSize*pulse,m.baseSize*pulse,1);
      m.halo.material.opacity=.70+.07*Math.sin(cometTime*1.8+m.phase);
      m.star.getWorldPosition(v);v.project(camera);
      m.x=(v.x*.5+.5)*innerWidth;m.screenY=(.5-v.y*.5)*innerHeight;
      locate(m.b,m.x,m.screenY,48,visible&&v.z<1&&v.z> -1&&Math.abs(v.x)<1.03&&Math.abs(v.y)<1.03);
      m.b.style.zIndex=String(100-Math.round((v.z+1)*40));
    }
    v.set(0,0,0).project(camera);
    locate(center,(v.x*.5+.5)*innerWidth,(.5-v.y*.5)*innerHeight,90,opened&&progress>=.78);
  }
  window.GalaxyScene={
    setOpen(v){
      opened=!!v;document.body.dataset.gate=opened?'open':'waiting';
      progress=0;keplerAngleAccum=0;isPlaying=opened;
      document.getElementById('playPauseBtn').textContent=opened?'Pausar':'Reanudar';
    },
    setFocus:i=>{focus=i;},
    getPosition:i=>memories[i]?{x:memories[i].x,y:memories[i].screenY}:{x:innerWidth/2,y:innerHeight/2}
  };
  addEventListener('resize',fit);
  controls.addEventListener('change',fit);
  fit();update();
})();


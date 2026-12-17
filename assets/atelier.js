/* Derek Wen · Paper Wings. The art is present before JS, audio is always opt-in. */
(() => {
  'use strict';
  const $=(s,p=document)=>p.querySelector(s);
  const $$=(s,p=document)=>[...p.querySelectorAll(s)];
  const html=document.documentElement;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const calm=()=>reduced.matches||html.classList.contains('motion-paused');
  const clamp=(x,min=0,max=1)=>Math.min(max,Math.max(min,x));
  const make=(tag,cls='',text='')=>{const node=document.createElement(tag);node.className=cls;node.textContent=text;return node;};
  const connect=(link,url)=>{
    link.href=url;
    if(/^https:\/\//.test(url)){link.target='_blank';link.rel='noopener noreferrer';}
    else {link.removeAttribute('target');link.removeAttribute('rel');}
    return link;
  };
  const runIn=(node,frames,ms=460)=>!calm()&&node.animate?.(frames,{duration:ms,easing:'cubic-bezier(.19,.76,.19,1)'});
  const ice=new Set();
  let stopDispatch;
  // A stationary section label keeps its destination. Only the adjacent headline turns.
  // A link under the pointer, a finger or keyboard focus stays still until released.
  function dispatches(slot){
    const index=window.DEREK_DISPATCHES||[];
    if(!slot||!index.length)return;
    const shelf=make('section','dispatch-list');
    shelf.setAttribute('aria-label','GitHub 仓库、每日一词与 AI 新闻选辑');
    const glyphs=[
      '<path d="m8 7-5 5 5 5m8-10 5 5-5 5M14 4l-4 16"/>',
      '<path d="M4 18c5 0 7-6 7-10 3 1 6 3 7 6-5 1-9 6-14 4ZM13 9l6-6 2 2-6 6M4 21h16"/>',
      '<path d="M5 5h14v14H5zM8 9h8M8 12h5M8 15h7M2 7v12c0 1 1 2 2 2h13"/>'
    ];
    let held=false,over=false,active=false,id=0,cursor=0,disposed=false;
    let slotPause=false;
    const strips=index.map((group,i)=>{
      const band=make('div','dispatch-column');
      const label=connect(make('a','dispatch-name'),group.home);
      const icon=make('i','dispatch-icon');icon.setAttribute('aria-hidden','true');
      icon.innerHTML='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round" stroke-linecap="round">'+glyphs[i]+'</svg>';
      label.append(icon,make('strong','',group.label));label.title=group.id==='news'?'查看 AI 新闻选辑':group.more;
      const link=make('a','dispatch-headline');
      const tail=make('i','','↗');tail.setAttribute('aria-hidden','true');
      const text=make('span','');link.append(text,tail);
      let pos=0;
      function show(move=0){
        pos=(pos+move+group.items.length)%group.items.length;
        const item=group.items[pos];
        connect(link,item.url);
        const title=(item.date?item.date.slice(5).replace('-','.')+'  ':'')+item.title;
        link.title=title;link.setAttribute('aria-label',group.label+' · '+title+'，打开原文');
        const child=make('b','',title);
        text.replaceChildren(child);
        if(move)runIn(child,[{transform:'translateY('+(move>0?'105':'-105')+'%)',opacity:0},{transform:'translateY(0)',opacity:1}],520);
      }
      show();band.append(label,link);shelf.append(band);return show;
    });
    const ctrls=make('div','dispatch-control');
    const hold=make('button','dispatch-toggle'),more=make('button','dispatch-next');
    hold.type=more.type='button';
    more.setAttribute('aria-label','换一组链接');more.title='换一组链接';
    more.innerHTML='<svg width="16" height="17" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M3 6.5 9 12l6-5.5"/></svg>';
    const all=make('a','dispatch-all','全部');all.href='#journal/dispatches/news';all.setAttribute('aria-label','查看三个栏目的链接选辑');
    ctrls.append(hold,more,all);shelf.append(ctrls);
    slot.replaceChildren(shelf);
    function sync(){
      clearTimeout(id);
      const label=held||calm()?'继续滚动链接':'暂停滚动链接';
      hold.title=label;hold.setAttribute('aria-label',label);hold.hidden=calm();
      hold.classList.toggle('still',held);hold.innerHTML='<i aria-hidden="true"></i>';
      if(!disposed&&active&&!document.hidden&&!held&&!over&&!slotPause&&!calm()){
        id=setTimeout(()=>{strips[cursor++%strips.length](1);sync();},3850);
      }
    }
    hold.onclick=()=>{held=!held;sync();};
    more.onclick=()=>{for(const next of strips)next(1);sync();};
    shelf.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch'){over=true;sync();}});
    shelf.addEventListener('pointerleave',()=>{over=false;sync();});
    shelf.addEventListener('pointerdown',()=>{over=true;sync();});
    shelf.addEventListener('pointerup',e=>{if(e.pointerType==='touch'){over=false;sync();}});
    shelf.addEventListener('pointercancel',()=>{over=false;sync();});
    shelf.addEventListener('focusin',e=>{slotPause=!ctrls.contains(e.target);sync();});
    shelf.addEventListener('focusout',e=>{slotPause=shelf.contains(e.relatedTarget)&&!ctrls.contains(e.relatedTarget);sync();});
    const io=new IntersectionObserver(([entry])=>{active=entry.isIntersecting;sync();});
    io.observe(shelf);ice.add(sync);sync();
    return ()=>{disposed=true;clearTimeout(id);io.disconnect();ice.delete(sync);};
  }

  const stage=$('#atelier'),field=$('.model-layer',stage),canvas=$('canvas',field);
  const note=$('.flight-note',stage),tools=$('.model-tools',stage),clock=$('.angle',stage);
  const lens=$('.paper-lens',stage),photo=$('.base-plate',stage),buttons=$$('.step-pick button',stage);
  const film=$('.short-film',stage),movie=$('video',film);
  const details=$('.layer-story',stage);
  const wings=$('[data-orbit="fold"]',stage);
  const pauseSound=$$('[data-sound]'),audio=new Audio();
  const readout=make('span','sound-status');readout.setAttribute('role','status');stage.append(readout);
  audio.preload='none';audio.loop=true;audio.volume=.45;audio.src='assets/atelier/paper-wings.mp3';
  let ac,lastSound=0,wantsSound=false,ducked=false;
  // Short filtered noise bursts, recorded music and video never compete for the same foreground.
  function turnPaper(){
    if(!wantsSound||audio.paused||!ac||ac.state!=='running'||performance.now()-lastSound<180)return;
    lastSound=performance.now();
    for(let pass=0;pass<2;pass++){
      const now=ac.currentTime+pass*.075,duration=pass ? .25 : .17;
      const src=ac.createBufferSource(),buf=ac.createBuffer(1,Math.floor(ac.sampleRate*duration),ac.sampleRate),a=buf.getChannelData(0);
      for(let i=0;i<a.length;i++)a[i]=(Math.random()-.5)*2*(.62+.38*Math.sin(i*.031));
      const bp=ac.createBiquadFilter();bp.type='bandpass';bp.Q.value=.65;bp.frequency.setValueAtTime(pass?1740:4300,now);
      bp.frequency.exponentialRampToValueAtTime(pass?550:2120,now+duration);
      const gain=ac.createGain();gain.gain.setValueAtTime(.00001,now);gain.gain.linearRampToValueAtTime(pass ? .024 : .032,now+.044);
      gain.gain.exponentialRampToValueAtTime(.00001,now+duration);
      src.buffer=buf;src.connect(bp).connect(gain).connect(ac.destination);src.start(now);src.onended=()=>{src.disconnect();bp.disconnect();gain.disconnect();};
    }
  }
  function drawSound(){
    const playing=!audio.paused;
    for(const b of pauseSound){
      const label=playing?'暂停配乐《一纸成形》':'播放配乐《一纸成形》';
      b.setAttribute('aria-pressed',String(playing));b.setAttribute('aria-label',label);b.title=label;
      $('span',b).textContent=b.closest('.hero')?(playing?'声音开':'声音关'):(playing?'暂停配乐':'听配乐');
    }
  }
  function resumeSound(){
    if(!wantsSound||document.hidden||ducked)return;
    audio.play().catch(e=>{if(e.name==='AbortError')return;wantsSound=false;drawSound();readout.textContent='未能播放配乐，可以在短片里听。';});
  }
  pauseSound.forEach(b=>b.addEventListener('click',()=>{
    if(!audio.paused){wantsSound=false;audio.pause();return;}
    try{if(!ac&&window.AudioContext)ac=new AudioContext();ac?.resume().catch(()=>{});}catch{}
    $$('video').forEach(v=>{if(!v.paused)v.pause();});
    wantsSound=true;ducked=false;resumeSound();
  }));
  audio.addEventListener('playing',drawSound);audio.addEventListener('pause',drawSound);drawSound();
  document.addEventListener('play',e=>{
    if(e.target.tagName!=='VIDEO'||e.target.muted)return;
    ducked=true;audio.pause();
  },true);
  document.addEventListener('pause',e=>{
    if(e.target.tagName!=='VIDEO'||!ducked)return;
    queueMicrotask(()=>{if(!$$('video').some(v=>!v.paused&&!v.muted)){ducked=false;resumeSound();}});
  },true);
  document.addEventListener('click',e=>{if(e.target.closest('.scene-switch button,#voxel-mode,.step-pick button,[data-orbit="fold"],.print-index button,nav a,.field-bar button'))turnPaper();},true);
  function sync(){for(const fn of ice)fn();}
  const changes=new MutationObserver(sync);changes.observe(html,{attributes:true,attributeFilter:['class']});
  reduced.addEventListener('change',sync);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)audio.pause();else resumeSound();sync();
  });
  window.addEventListener('pagehide',()=>audio.pause());
  window.addEventListener('pageshow',e=>{if(e.persisted)resumeSound();});
  dispatches($('[data-dispatch="home"]'));
  const path='assets/atelier/';
  const copies={
    drawing:'先保留两扇完整的翅膀，再把三片尾羽染成朱红。点开放大镜，沿着纸边看，每片羽毛都有自己的折痕。',
    model:details.textContent,
    film:'从尾羽的一道折痕，到江面上的一轮红日。16 秒，一声低音响起，镜头才退到足够远，让你看见整只白鸽。'
  };
  let visible=false,view='model',loaded=false,loading=false,failed=false,scene3d;
  function say(text){note.textContent=text;note.hidden=!text;}
  function magnify(open){
    lens.setAttribute('aria-pressed',String(open));photo.classList.toggle('near',open);
    lens.textContent=open?'还原画面':'放大纸纹';
  }
  function aim(e){
    if(view!=='drawing'||!photo.classList.contains('near'))return;
    const r=photo.getBoundingClientRect();
    photo.style.setProperty('--mx',100*clamp((e.clientX-r.left)/r.width)+'%');
    photo.style.setProperty('--my',100*clamp((e.clientY-r.top)/r.height)+'%');
  }
  lens.onclick=()=>magnify(!photo.classList.contains('near'));
  photo.addEventListener('pointermove',aim,{passive:true});
  photo.addEventListener('click',e=>{const on=!photo.classList.contains('near');magnify(on);if(on)aim(e);});
  function show(key,gesture=false){
    if(!copies[key])return;
    view=stage.dataset.layer=key;
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(key===b.dataset.layer)));
    magnify(false);lens.hidden=key!=='drawing';tools.hidden=field.hidden=key!=='model';
    film.hidden=key!=='film';photo.hidden=key==='film';
    details.textContent=copies[key];say('');
    if(key==='film'){
      if(!movie.getAttribute('src'))movie.src='assets/film/paper-wings.mp4';
      if(gesture){if(movie.ended)movie.currentTime=0;movie.play().catch(e=>{if(e.name!=='AbortError')say('请点播放器左下角播放。');});}
    }else movie.pause();
    if(key==='model'&&failed)unavailable();
    if(gesture)runIn(details,[{opacity:.35,transform:'translateY(7px)'},{opacity:1,transform:'none'}]);
    state();
  }
  buttons.forEach(button=>button.addEventListener('click',()=>show(button.dataset.layer,true)));
  function unavailable(e){
    failed=true;loading=false;stage.classList.remove('dove-ready');stage.dataset.ready='poster';
    if(view==='model'){
      field.hidden=tools.hidden=true;
      details.textContent='当前浏览器显示纸鸽原画。选择「短片」可观看三维纸雕振翅。';
      say('');
    }
    if(e)console.warn('白鸽切换到原画',String(e).slice(0,120));
  }
  function dependency(url,ready){
    if(ready())return Promise.resolve();
    return new Promise((resolve,reject)=>{
      const el=make('script');el.src=url;el.onload=()=>ready()?resolve():reject(Error(url));el.onerror=reject;
      document.head.append(el);
    });
  }
  async function loadDove(){
    loading=true;stage.dataset.ready='loading';say('正在展开纸雕…');
    try{
      const T=window.THREE;if(!T)throw Error('Three.js');
      const local=location.protocol==='file:';
      const model=local?dependency(path+'flight-local.js',()=>!!window.DWFlightSource).then(()=>{
        const bytes=atob(window.DWFlightSource);window.DWFlightSource=null;const result=new Uint8Array(bytes.length);
        for(let i=0;i<bytes.length;i++)result[i]=bytes.charCodeAt(i);
        return result.buffer;
      }):fetch(path+'flight.glb').then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.arrayBuffer();});
      const [bytes]=await Promise.all([model,dependency('assets/vendor/GLTFLoader.js',()=>!!T.GLTFLoader),
        dependency('assets/vendor/meshopt_decoder.js',()=>!!window.MeshoptDecoder)]);
      const file=await new T.GLTFLoader().setMeshoptDecoder(window.MeshoptDecoder).parseAsync(bytes,'');
      scene3d=buildSculpture(T,file.scene);
      loaded=true;loading=false;stage.dataset.ready='model';stage.classList.add('dove-ready');say('');state();
    }catch(e){unavailable(e);}
  }
  function state(){
    const live=visible&&!document.hidden&&!$('#home-view').hidden;
    if(live&&view==='model'&&!loaded&&!loading&&!failed)loadDove();
    if(!live&&!movie.paused)movie.pause();
    scene3d?.setLive(live&&view==='model'&&!failed);
  }
  const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;state();},{threshold:0});
  io.observe(stage);ice.add(state);show('model');
  function leavePage(){stopDispatch?.();stopDispatch=null;}
  function enterPage(key,page,hash){
    const slot=$('[data-dispatch]',page);
    if(key!=='home'&&slot)stopDispatch=dispatches(slot);
    if(hash==='atelier')show('model');
    state();
  }
  window.DerekAtelier={enterPage,leavePage};
  // Sample the true textured surface by triangle area, including the quantised node and UV transforms.
  function makeSlips(T,model){
    const mesh=model.getObjectByProperty('isMesh',true),g=mesh.geometry;
    const pos=g.getAttribute('position'),uv=g.getAttribute('uv'),idx=g.index,v=i=>idx?idx.getX(i):i;
    const count=Math.floor((idx?idx.count:pos.count)/3),cdf=new Float32Array(count);
    const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),va=new T.Vector2(),vb=new T.Vector2(),vc=new T.Vector2();
    let area=0,seed=130417;
    const random=()=>((seed=seed*16807%2147483647)/2147483647);
    model.updateMatrixWorld(true);
    for(let i=0;i<count;i++){
      a.fromBufferAttribute(pos,v(i*3));b.fromBufferAttribute(pos,v(i*3+1));c.fromBufferAttribute(pos,v(i*3+2));
      area+=b.sub(a).cross(c.sub(a)).length();cdf[i]=area;
    }
    const total=innerWidth<760?7300:16100;
    const origins=new Float32Array(total*3),inks=new Float32Array(total*2),spin=new Float32Array(total*3);
    const map=mesh.material.map;map.updateMatrix();
    let face=0;
    for(let i=0;i<total;i++){
      const cut=area*(i+random())/total;
      while(face<count-1&&cdf[face]<cut)face++;
      const ia=v(face*3),ib=v(face*3+1),ic=v(face*3+2),r=Math.sqrt(random()),s=random();
      a.fromBufferAttribute(pos,ia).multiplyScalar(1-r)
       .addScaledVector(b.fromBufferAttribute(pos,ib),r*(1-s)).addScaledVector(c.fromBufferAttribute(pos,ic),r*s)
       .applyMatrix4(mesh.matrixWorld).toArray(origins,3*i);
      va.fromBufferAttribute(uv,ia).multiplyScalar(1-r)
        .addScaledVector(vb.fromBufferAttribute(uv,ib),r*(1-s)).addScaledVector(vc.fromBufferAttribute(uv,ic),r*s)
        .applyMatrix3(map.matrix).toArray(inks,2*i);
      spin.set([random(),random(),random()],3*i);
    }
    const geometry=new T.InstancedBufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute([-.57,-.37,.12,-.55,.29,.14,-.11,-.39,-.09,-.02,.4,-.12,.51,-.29,.04,.68,.31,.19],3));
    geometry.setIndex([0,2,1,1,2,3,2,4,3,3,4,5]);
    geometry.instanceCount=total;
    geometry.setAttribute('origin',new T.InstancedBufferAttribute(origins,3));
    geometry.setAttribute('inkUv',new T.InstancedBufferAttribute(inks,2));
    geometry.setAttribute('scatter',new T.InstancedBufferAttribute(spin,3));
    const uniforms={stamp:{value:map},time:{value:0},unfold:{value:0},leafSize:{value:innerWidth<760 ? .0096 : .0067}};
    const material=new T.ShaderMaterial({
      transparent:true,side:T.DoubleSide,uniforms,depthWrite:true,
      vertexShader:`
        attribute vec3 origin,scatter;
        attribute vec2 inkUv;
        varying vec2 ink;
        varying float glint,delta,warm;
        uniform float time,unfold,leafSize;
        mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
        void main(){
          float seed=scatter.x, wave=scatter.y, tilt=scatter.z;
          float lag=clamp(origin.x+.24+wave*.23,0.,.67);
          float q=smoothstep(lag*.42,lag*.42+.70,unfold);
          float beam=sin(3.14159265*q);
          float f=sin(6.28318*wave+time*.52+origin.x*4.);
          float radius=(.039+.22*pow(seed,2.))*q;
          vec3 p=origin;
          p.xz=turn(.38*beam+.24*q*f)*p.xz;
          p.xy=turn(.23*beam+.29*tilt*q)*p.xy;
          p.x+=radius*(.21+sin(9.*tilt+time*.24))+.048*beam;
          p.y+=radius*.64*f+.063*beam*cos(tilt*12.+time*.44);
          p.z+=radius*1.08*cos(time*.28+tilt*15.)+.03*beam;
          vec3 point=position*leafSize*(.56+.77*tilt)*(.60+.73*q);
          float spin=1.7*wave+time*(.44+seed)*q+beam*3.;
          point.xz=turn(spin)*point.xz;point.xy=turn(6.28*tilt+1.3*q)*point.xy;
          glint=.54+.67*abs(cos(spin))+.05*f;
          delta=smoothstep(0.,.19,unfold);
          warm=step(.967,tilt)*q;
          ink=inkUv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p+point,1.);
        }`,
      fragmentShader:`
        uniform sampler2D stamp;varying vec2 ink;varying float glint,delta,warm;
        void main(){
          vec3 base=texture2D(stamp,ink).rgb;
          gl_FragColor=vec4(mix(base,vec3(.99,.047,.013),warm)*glint,delta);
          #include <colorspace_fragment>
        }`
    });
    const leaves=new T.Mesh(geometry,material);leaves.frustumCulled=false;leaves.visible=false;
    return {leaves,uniforms};
  }
  function buildSculpture(T,model){
    const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
    renderer.outputColorSpace=T.SRGBColorSpace;
    renderer.setClearColor(0,0);
    const scene=new T.Scene(),mount=new T.Group(),camera=new T.OrthographicCamera(-.46,.46,.33,-.33,.025,7);
    scene.add(mount);camera.position.z=2.1;
    const ambient=new T.HemisphereLight(0xfff9ef,0xebd7c4,1.46);scene.add(ambient);
    function shine(color,value,x,y,z){
      const light=new T.DirectionalLight(color,value);
      light.position.set(x,y,z);scene.add(light);return light;
    }
    const rim=shine(0xffe7d7,1.69,.66,.63,-.87);
    shine(0xfff5e7,1.97,-.52,1.,.68);
    shine(0xe0edff,.56,1.,-.16,.83);
    shine(0xfb532e,.24,-.22,-.84,-.53);
    const all=[];
    model.traverse(o=>{
      if(!o.isMesh)return;
      const m=o.material;
      if(m.map)m.map.anisotropy=Math.min(6,renderer.capabilities.getMaxAnisotropy());
      m.roughness=.84;m.metalness=.025;
      m.transparent=true;m.depthWrite=true;m.alphaTest=.012;all.push(m);
    });
    mount.add(model);
    const {leaves,uniforms}=makeSlips(T,model);mount.add(leaves);
    const homeYaw=.59,homePitch=-.075;
    let active=false,frame=0,t0=0,time=0,hold=false,drag=null,speed=0,rot=homeYaw,pitch=homePitch,goal=rot,elevation=pitch,open=false;
    let start=0,value=0,kick=0,auto=0;
    const pi=Math.PI,turn=2*pi;
    function resize(){
      const width=field.clientWidth,height=field.clientHeight;
      if(!width||!height)return;
      const pixelRatio=Math.min(1.8,window.devicePixelRatio||1,1850/Math.max(width,height));
      renderer.setPixelRatio(pixelRatio);renderer.setSize(width,height,false);
      const aspect=width/height,H=Math.max(.598,.736/aspect);
      camera.left=-H*aspect*.5;camera.right=-camera.left;camera.top=H*.5;camera.bottom=-camera.top;
      camera.updateProjectionMatrix();request();
    }
    function request(){if(!frame&&active&&!document.hidden)frame=requestAnimationFrame(render);}
    function render(now){
      frame=0;if(!active||document.hidden)return;
      const dt=t0?clamp((now-t0)/1000,0,.048):.017;
      const simple=calm();t0=now;
      if(!simple)time+=dt;
      if(!drag&&Math.abs(speed)>.008&&!simple){goal+=speed*dt;speed*=Math.exp(-5.05*dt);}
      else if(!drag)speed=0;
      const blend=simple?1:1-Math.exp(-dt*(drag?30:10));
      rot+=(goal-rot)*blend;pitch+=(elevation-pitch)*blend;
      auto+=((hold||simple?0:1)-auto)*(simple?1:1-Math.exp(-dt*5));
      const yaw=rot+auto*(.26*Math.sin(time*.44)-.06*Math.sin(time*.87));
      mount.rotation.set(pitch+auto*.043*Math.cos(time*.65),yaw,0,'YXZ');
      const p=simple?1:clamp((now-kick)/1240),progress=p*p*(3-2*p);
      value=start+((open?1:0)-start)*progress;
      const size=1.-.191*value;
      mount.scale.setScalar(size);mount.position.y=auto*.004*Math.sin(time*.86);
      rim.position.x=.66+.28*Math.sin(time*.55);
      model.visible=value<.57;leaves.visible=value>.001;
      uniforms.unfold.value=value;uniforms.time.value=time;
      for(const m of all){m.opacity=clamp(1-(value-.11)/.45);m.depthWrite=value<.27;}
      const angle=Math.round((((yaw-homeYaw)%turn)+turn)%turn*180/pi)%360;
      const fmt=String(angle).padStart(3,'0')+'°';if(clock.textContent!==fmt)clock.textContent=fmt;
      renderer.render(scene,camera);
      if(!simple&&(!hold||auto>.001||drag||speed||value>.001||p<1||Math.abs(rot-goal)>.0002||Math.abs(pitch-elevation)>.0002))request();
    }
    function stopDrift(){
      if(!hold){rot=goal=mount.rotation.y;pitch=elevation=mount.rotation.x;auto=0;hold=true;}
      speed=0;
    }
    function fold(flag){
      open=flag;start=value;kick=performance.now();
      wings.setAttribute('aria-pressed',String(open));
      $('span',wings).textContent=open?'合成白鸽':'化成纸片';
      stage.classList.toggle('in-flight',open);request();
    }
    function turnBy(id){
      stopDrift();
      if(id==='left'||id==='right')goal+=(id==='left'?-1:1)*pi/4;
      if(id==='reset'){
        goal=homeYaw+turn*Math.round((rot-homeYaw)/turn);elevation=homePitch;fold(false);
      }
      if(id==='fold')fold(!open);
      request();
    }
    $$('[data-orbit]',tools).forEach(b=>b.addEventListener('click',()=>turnBy(b.dataset.orbit)));
    function release(){drag=null;field.classList.remove('holding');}
    field.addEventListener('pointerdown',e=>{
      if(!active||e.button!==0||!e.isPrimary)return;
      stopDrift();drag={id:e.pointerId,x:e.clientX,y:e.clientY,px:e.clientX,when:e.timeStamp,yaw:goal,pitch:elevation,decided:false};
    },{passive:true});
    window.addEventListener('pointermove',e=>{
      if(!drag||drag.id!==e.pointerId)return;
      if(!e.buttons&&e.pointerType==='mouse'){release();return;}
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(!drag.decided){
        if(Math.max(Math.abs(dx),Math.abs(dy))<6)return;
        if(e.pointerType!=='mouse'&&Math.abs(dy)>Math.abs(dx)*1.1){release();return;}
        drag.decided=true;field.classList.add('holding');
      }
      const radians=turn/Math.max(340,field.clientWidth*.84);
      goal=drag.yaw+dx*radians;elevation=clamp(drag.pitch+dy*radians*.48,-1.23,1.23);
      speed=clamp(1000*radians*(e.clientX-drag.px)/Math.max(8,e.timeStamp-drag.when),-3.8,3.8);
      drag.px=e.clientX;drag.when=e.timeStamp;request();
    },{passive:true});
    window.addEventListener('pointerup',e=>{if(e.pointerId!==drag?.id)return;if(e.timeStamp-drag.when>70)speed=0;release();request();},{passive:true});
    function cancel(){speed=0;release();}
    window.addEventListener('blur',cancel);window.addEventListener('pointercancel',cancel,{passive:true});
    field.addEventListener('keydown',e=>{
      const action={ArrowLeft:'left',ArrowRight:'right',Home:'reset',Enter:'fold',' ':'fold'}[e.key];
      if(action){e.preventDefault();turnBy(action);}
      else if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();stopDrift();elevation=clamp(elevation+(e.key==='ArrowDown' ? .19 : -.19),-1.23,1.23);request();}
    });
    const sizeWatch=new ResizeObserver(resize);sizeWatch.observe(field);
    canvas.addEventListener('webglcontextlost',()=>{active=false;cancelAnimationFrame(frame);sizeWatch.disconnect();unavailable();},{once:true});
    return {setLive(on){
      active=on;
      if(!active){cancel();cancelAnimationFrame(frame);frame=0;t0=0;return;}
      resize();request();
    }};
  }
})();

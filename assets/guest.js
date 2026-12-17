/* Derek Wen · real, locally hosted, animated skinned glTF character.
   Local scripts are only requested on the profile. The same GLB can be opened
   over HTTP or decoded from its offline twin when the ZIP is double-clicked. */
(() => {
  'use strict';
  const imports = new Map();
  const requireLocal = (src, ready) => {
    if (ready()) return Promise.resolve();
    if (!imports.has(src)) {
      const job = new Promise((resolve,reject) => {
        const tag = document.createElement('script');
        tag.src = src;
        tag.onload = () => ready() ? resolve() : reject(new Error(src));
        tag.onerror = () => reject(new Error(src));
        document.head.append(tag);
      });
      imports.set(src, job);
      job.catch(() => imports.delete(src));
    }
    return imports.get(src);
  };
  const rootPath = 'assets/character/';
  const readModel = async signal => {
    if (location.protocol === 'file:') {
      await requireLocal(rootPath+'offline.js', () => !!window.DWOfflineModel);
      const str = atob(window.DWOfflineModel);
      const bytes = new Uint8Array(str.length);
      for (let i=0; i<str.length; i++) bytes[i]=str.charCodeAt(i);
      return bytes.buffer;
    }
    const res = await fetch(rootPath+'de-xiaowen.glb', {signal});
    if (!res.ok) throw new Error('Model HTTP '+res.status);
    return res.arrayBuffer();
  };
  const clip = (n,min=0,max=1) => Math.max(min,Math.min(n,max));
  const TAU = Math.PI*2;
  const rad = Math.PI/180;
  let destroy;
  function unmount(){ destroy?.(); destroy=null; }
  const control = (id,label,icon,caption='') =>
    '<button type="button" data-action="'+id+'" aria-label="'+label+'" title="'+label+'">'+
    '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round" stroke-linecap="round">'+icon+'</svg>'+
    (caption?'<span>'+caption+'</span>':'')+'</button>';
  const markup = [
    '<div class="dx-stage" role="group" aria-label="德小文，三维角色展台">',
    '<div class="dx-scene"><div class="dx-sun" aria-hidden="true"></div><div class="dx-shadow"></div>',
    '<img class="dx-poster" width="1536" height="2048" src="assets/character/poster.webp" alt="德小文，棕发、金色发梢，身穿白色飞行服，双手自然垂下">',
    '<button type="button" class="dx-orbit" disabled aria-label="转动德小文。横向拖动或使用左右方向键，轻点挥手，按 Home 复位。"><canvas aria-hidden="true"></canvas></button>',
    '<span class="dx-name" aria-hidden="true">德小文<i></i></span><span class="dx-id" lang="en">Derek Wen</span>',
    '<span class="dx-meter" aria-hidden="true"><i></i></span>',
    '</div>',
    '<div class="dx-toolbar" hidden>',
    '<div class="dx-turn">',
    control('left','向左转动 45 度','<path d="M19 12H5m6-6-6 6 6 6"/>'),
    '<span class="dx-deg" aria-hidden="true">0°</span>',
    control('right','向右转动 45 度','<path d="M5 12h14m-6-6 6 6-6 6"/>'),
    '</div>',
    control('wave','让德小文挥手','<path d="M5 13 3 9a1.4 1.4 0 0 1 2.6-1.2l2.5 4-2.9-7a1.45 1.45 0 1 1 2.7-1L11 10 9 3.5A1.44 1.44 0 0 1 11.8 3l2.6 6.3-1-4A1.4 1.4 0 0 1 16 4.4l2.7 8.3 1-2.3c.8-1.6 3-.8 2.4 1.1l-1.4 4.3c-2.2 7.3-10.3 7.3-13.5 1.1L5 13Z"/><path d="M3 16c.4 2 1.4 3.4 3 4.4M19 2l2.5 4"/>','挥手'),
    control('paper','切换纸雕材质','<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>','纸雕'),
    control('zoom','切换近景','<circle cx="10.4" cy="10.4" r="6.8"/><path d="m15.4 15.4 5.6 5.6M7 10.5h7m-3.5-3.5v7"/>','近看'),
    control('reset','恢复正面与全身视图','<path d="M4 4v6h6M4 10a8.4 8.4 0 1 1 .5 5.2"/>'),
    control('pause','暂停自动动效','<path d="M9 6v12M15 6v12" stroke-width="2.5"/>'),
    '</div>',
    '<div class="dx-hint" role="status">正在载入三维模型…</div></div>'
  ].join('');
  function disposeTree(scene) {
    const maps=new Set(), mats=new Set(), geometries=new Set(), skins=new Set();
    scene?.traverse(o=>{
      if(o.isLight)o.shadow?.dispose?.();
      if(o.skeleton) skins.add(o.skeleton);
      if(o.geometry) geometries.add(o.geometry);
      if(o.material) for(const mat of [o.material].flat()) {
        mats.add(mat);
        for(const map of Object.values(mat)) if(map?.isTexture) maps.add(map);
      }
    });
    for(const map of maps){map.source?.data?.close?.();map.dispose();}
    for(const group of [mats,geometries,skins]) for(const res of group)res.dispose?.();
  }
  function tintMaterials(model, scan, shadows){
    const seen=new Set();
    // The delivery GLB uses 16-bit positions. Save each mesh's decode
    // transform before turning it, so the ink wash follows the sculpt.
    model.updateMatrixWorld(true);
    model.traverse(mesh=>{
      if(!mesh.isMesh)return;
      mesh.frustumCulled=false;
      const rest=mesh.matrixWorld.clone();
      mesh.castShadow=shadows;
      mesh.receiveShadow=shadows && !/iris|lash|catchlight/i.test(mesh.material?.name || '');
      for(const material of [mesh.material].flat()) {
        if(seen.has(material))continue;
        seen.add(material);
        const detail=/iris|lash|brow|Smile|light|lid and sclera/i.test(material.name);
        const lacquer=/gilt|sunlight/i.test(material.name);
        material.envMapIntensity=lacquer ? .95 : detail ? .28 : /leather|hair|chestnut silk|saddle calf/i.test(material.name) ? .62 : .53;
        if(material.map) material.map.anisotropy=4;
        if(/amber indigo/i.test(material.name))material.color.multiplyScalar(1.16);
        if(/hair · cinnamon/i.test(material.name))material.roughness=.397;
        if(/chestnut silk/i.test(material.name))material.envMapIntensity=.46;
        if(/saddle calf/i.test(material.name))material.envMapIntensity=.48;
        material.customProgramCacheKey = () => 'dwx-ink-5-'+Number(detail)+Number(lacquer);
        material.onBeforeCompile = shader => {
          shader.uniforms.uSheet=scan;
          shader.uniforms.dxRest={value:rest};
          shader.vertexShader='uniform mat4 dxRest; varying vec3 dxLocal; varying float dxLevel;\n'+shader.vertexShader.replace(
            '#include <project_vertex>', '#include <project_vertex>\ndxLocal=(dxRest*vec4(position,1.)).xyz;dxLevel=(modelMatrix*vec4(transformed,1.)).y;');
          shader.fragmentShader='varying vec3 dxLocal; varying float dxLevel; uniform float uSheet;\n'+shader.fragmentShader
          .replace('#include <color_fragment>',`
            #include <color_fragment>
            float tooth=fract(sin(dot(floor(dxLocal*740.),vec3(13.81,39.83,77.15)))*1345.3);
            float h=dxLevel+dxLocal.x*.14+.008*sin(31.*dxLocal.x)+tooth*.009;
            float sk=smoothstep(h-.040,h+.040,uSheet);
            float lum=dot(diffuseColor.rgb,vec3(.27,.61,.12));
            float deck=smoothstep(.002,.58,lum);
            vec3 page=mix(vec3(.546,.488,.399),vec3(.946,.898,.786),sqrt(deck));
            ${detail?'page=mix(vec3(.054,.038,.03),vec3(.993,.949,.838),deck);':''}
            ${lacquer?'page=vec3(.80,.055,.024);':''}
            page+=.043*(tooth-.5)+.012*sin(1239.*dxLocal.y+tooth*.9);
            diffuseColor.rgb=mix(diffuseColor.rgb,page,sk);
          `)
          .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=1.-sk;')
          .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.94,sk);')
          .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(.82,.135,.045)*(1.-smoothstep(.0,.022,abs(h-uSheet)));');
        };
      }
    });
  }
  // A paper ribbon cut on a bias, folded off-axis and wrapped through space in front of
  // and behind the model. Its occlusion is real even from a low camera angle.
  function mobile(T,scene) {
    const orbit=new T.Group();scene.add(orbit);
    const vermilion=new T.Color(0xf1371c);
    const strips=[];
    for(let k=0;k<3;k++){
      const count=170, pos=new Float32Array((count+1)*6), faces=[],colors=[];
      const geo=new T.BufferGeometry();
      for(let i=0;i<=count;i++){
        const t=i/count;
        const col=(k===0?vermilion:new T.Color(k===1?0xe1ad7d:0xe04124)).clone().multiplyScalar(.18+Math.sin(t*Math.PI)*.75);
        colors.push(col.r*.55,col.g*.55,col.b*.55,col.r,col.g,col.b);
        if(i<count){let a=2*i;faces.push(a,a+1,a+2,a+2,a+1,a+3);}
      }
      const position=new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage);
      geo.setIndex(faces);geo.setAttribute('position',position);geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:[.88,.45,.58][k],depthWrite:false,side:T.DoubleSide,toneMapped:false});
      const paper=new T.Mesh(geo,mat);paper.frustumCulled=false;orbit.add(paper);
      strips.push({k,count,position,mat});
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute([-.48,.03,.2,.07,.5,0,.46,-.07,.2,-.48,.03,.2,.46,-.07,.2,-.04,-.42,-.005],3));
    g.computeVertexNormals();
    const pieces=new T.InstancedMesh(g,new T.MeshStandardMaterial({side:T.DoubleSide,metalness:.09,roughness:.76}),38);
    pieces.frustumCulled=false;
    const point=new T.Object3D();
    for(let i=0;i<pieces.count;i++)pieces.setColorAt(i,new T.Color(i%4===0?0xed3614:i%5===0?0xeab579:0xeae0cd));
    orbit.add(pieces);
    return (t,close,burst)=>{
      orbit.visible=close<.98;
      if(!orbit.visible)return;
      for(const {k,count,position,mat} of strips){
        mat.opacity=[.69,.45,.58][k]*(1-close);
        for(let i=0;i<=count;i++){
          const u=i/count, curve=Math.sin(u*Math.PI), a=(-.66+k*.63)+u*(k===1?5.97:4.85)+.135*Math.sin(t*.32+k);
          const r=.52+.015*k+.08*Math.sin(a-.48)+.01*Math.cos(t*.42)+burst*.028;
          const width=[.013,.0014,.003][k]*curve*(1+.53*Math.cos(2*a-t*.46));
          const x=r*Math.cos(a),z=r*.69*Math.sin(a);
          const y=.285+k*.097+x*(k===1?-.39:.26)+.062*Math.sin(2*a+t*.27)+.01*Math.cos(3*a+t*.43)-.076*z;
          const twist=.77*Math.sin(2.8*a-t*.5);
          for(let j=0;j<2;j++){
            const w=(j===0?-1:1)*width;
            position.setXYZ(i*2+j,x+w*Math.sin(twist),y+w*Math.cos(twist),z+w*Math.sin(twist));
          }
        }
        position.needsUpdate=true;
      }
      for(let i=0;i<pieces.count;i++) {
        const a=i*2.399+t*(.035+.009*(i%7))+.1*burst;
        const h=.5+.43*Math.sin(i*13.23+t*.12)+.04*Math.sin(i+t*.47);
        const w=.39+.24*(i*.38197%1)+.068*burst;
        let x=Math.cos(a)*w,z=Math.sin(a)*w;
        if(Math.abs(x)<.28&&h>.38&&z>0)z=-z;
        point.position.set(x,h,z);
        point.rotation.set(i*.5+t*.41,i*.6+t*.29,.7*i+t*.48);
        const size=(.005+(i%9)*.0027)*(1+.56*burst)*(1-close);
        point.scale.set(size*1.24,size*.71,size);
        point.updateMatrix();pieces.setMatrixAt(i,point.matrix);
      }
      pieces.instanceMatrix.needsUpdate=true;
    };
  }
  function studio(T,scene,shadows) {
    const tex=document.createElement('canvas');tex.width=512;tex.height=256;
    const c=tex.getContext('2d');
    const grad=c.createLinearGradient(0,0,0,256);
    grad.addColorStop(0,'#eee2d2');grad.addColorStop(.52,'#7c6d5c');grad.addColorStop(1,'#302a27');
    c.fillStyle=grad;c.fillRect(0,0,512,256);
    for(const [x,y,w,h,color] of [[24,36,74,85,'#fff4e7'],[175,50,35,127,'#fffdfa'],[329,53,101,82,'#fff6e1'],[472,57,12,125,'#ffb273']]){
      c.fillStyle=color;c.fillRect(x,y,w,h);
    }
    const map=new T.CanvasTexture(tex);
    map.colorSpace=T.SRGBColorSpace;map.mapping=T.EquirectangularReflectionMapping;
    scene.environment=map;
    scene.add(new T.HemisphereLight(0xfff3e5,0xc4b6ac,1.26));
    const spot=(col,power,x,y,z)=>{
      const lamp=new T.DirectionalLight(col,power);
      lamp.position.set(x,y+.5,z);lamp.target.position.set(0,.5,0);
      scene.add(lamp,lamp.target);return lamp;
    };
    const key=spot(0xffecdb,2.02,-1.82,2.42,3.3);
    if(shadows){
      key.castShadow=true;
      Object.assign(key.shadow.camera,{left:-.57,right:.57,top:.61,bottom:-.61,near:2.5,far:6.3});
      key.shadow.camera.updateProjectionMatrix();
      key.shadow.mapSize.set(1536,1536);
      key.shadow.bias=-.00014;key.shadow.normalBias=.00096;
    }
    spot(0xe3edff,.99,2,.64,2.5);
    spot(0xffbb85,2.72,1.1,1.4,-1.65);
    spot(0xfff6ea,1.41,-1.4,.85,-1.1);
    spot(0xffd2b2,.35,.5,-2.8,2.4);
  }
  // An ordinary biography visit should never fetch the character or create its GPU context.
  // Keep the space reserved for the controls so they do not move the reader's scroll position.
  function mountWhenVisible(holder) {
    unmount();
    if(!holder)return;
    if(!window.IntersectionObserver){mount(holder);return;}
    let pending=true;
    const lazy=new IntersectionObserver(([entry])=>{
      if(!pending || !entry.isIntersecting || !holder.isConnected)return;
      lazy.disconnect();
      mount(holder);
    },{rootMargin:'140px 0px'});
    destroy=()=>{pending=false;lazy.disconnect();};
    lazy.observe(holder);
  }
  function mount(holder){
    unmount();
    if(!holder)return;
    const AC=new AbortController(),signal=AC.signal;
    const on=(n,k,fn,opt={})=>n.addEventListener(k,fn,{...opt,signal});
    holder.innerHTML=markup;
    const $=s=>holder.querySelector(s), stage=$('.dx-stage'), field=$('.dx-orbit'), canvas=$('canvas');
    const bar=$('.dx-toolbar'), hint=$('.dx-hint'), deg=$('.dx-deg'), meter=$('.dx-meter i');
    const button=id=>$('[data-action="'+id+'"]');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let live=true, frame=0, renderer, scene, resize, intersect, mixer;
    let failed=false;
    function fallback(err){
      if(!live||failed)return;
      failed=true;cancelAnimationFrame(frame);
      bar.hidden=true;field.disabled=true;stage.dataset.state='static';
      const movie=document.createElement('video');
      movie.className='dx-turntable';
      movie.src=rootPath+'de-xiaowen-360.mp4';
      movie.preload='metadata';movie.controls=true;movie.playsInline=true;movie.muted=true;
      movie.setAttribute('aria-label','德小文挥手与三维转台演示，8 秒无声');
      movie.addEventListener('loadeddata',()=>{if(live)stage.classList.add('playing-movie');},{once:true});
      movie.addEventListener('error',()=>{movie.remove();stage.classList.remove('playing-movie');hint.textContent='德小文 · 三维模型静帧';},{once:true});
      $('.dx-scene').append(movie);
      hint.textContent='当前无法载入交互模型，可播放 8 秒转台演示。';
      console.warn('德小文 3D',err?.message||'WebGL 暂不可用');
    }
    destroy=()=>{
      live=false;
      AC.abort();cancelAnimationFrame(frame);
      resize?.disconnect();intersect?.disconnect();
      mixer?.stopAllAction();
      if(mixer)mixer.uncacheRoot(mixer.getRoot());
      disposeTree(scene);
      scene?.environment?.dispose();
      renderer?.dispose();
      renderer?.forceContextLoss();
      holder.replaceChildren();
    };
    async function start(){
      const T=window.THREE;
      if(!T)throw new Error('Three.js');
      const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
        ||canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power'});
      if(!gl)throw new Error('WebGL');
      on(canvas,'webglcontextlost',fallback);
      const [bytes]=await Promise.all([
        readModel(signal),
        requireLocal('assets/vendor/GLTFLoader.js',()=>!!T.GLTFLoader),
        requireLocal('assets/vendor/meshopt_decoder.js',()=>!!window.MeshoptDecoder)
      ]);
      if(!live||failed)return;
      const loader=new T.GLTFLoader().setMeshoptDecoder(window.MeshoptDecoder);
      const gltf=await loader.parseAsync(bytes,'');
      if(!live||failed){disposeTree(gltf.scene);return;}
      const model=gltf.scene;
      const camera=new T.PerspectiveCamera(24,1,.05,12);
      scene=new T.Scene();
      const pivot=new T.Group();scene.add(pivot);pivot.add(model);
      const scan={value:-.22};
      const shadows=matchMedia('(pointer:fine)').matches && (navigator.hardwareConcurrency||4)>=6 &&
        (navigator.deviceMemory||8)>=4 && gl.getParameter(gl.MAX_TEXTURE_SIZE)>=4096;
      tintMaterials(model,scan,shadows);
      const flow=mobile(T,scene);
      studio(T,scene,shadows);
      renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
      renderer.shadowMap.enabled=shadows;renderer.shadowMap.type=T.PCFSoftShadowMap;
      renderer.setClearColor(0,0);renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.8));
      renderer.outputColorSpace=T.SRGBColorSpace;
      renderer.toneMapping=T.ACESFilmicToneMapping;
      renderer.toneMappingExposure=.98;
      const clipHello=gltf.animations.find(a=>a.name==='Hello')||gltf.animations[0];
      mixer=new T.AnimationMixer(model);
      const wave=clipHello&&mixer.clipAction(clipHello);
      if(wave){wave.setLoop(T.LoopOnce,1);wave.clampWhenFinished=false;}
      else button('wave').hidden=true;
      const joints={};
      for(const name of ['Head','Spine']){
        const joint=model.getObjectByName(name);
        if(joint)joints[name]={joint,bind:joint.quaternion.clone()};
      }
      const delta=new T.Quaternion(),euler=new T.Euler();
      function tilt(name,x,y,z){
        const record=joints[name];
        if(!record)return;
        delta.setFromEuler(euler.set(x,y,z,'YXZ'));
        record.joint.quaternion.copy(record.bind).multiply(delta);
      }
      const phase={yaw:0,pitch:0,close:0,paper:0};
      const target={...phase};
      let running=true, paused=reduced.matches||document.documentElement.classList.contains('motion-paused'),visible=true,prev=0,clock=0;
      let pointer=null,step=0,vel=0,burst=0,first=true,ignore=false;
      const norm=a=>Math.atan2(Math.sin(a),Math.cos(a));
      const startFrame=()=>{
        if(!frame&&live&&visible&&!failed&&!document.hidden)frame=requestAnimationFrame(draw);
      };
      function draw(stamp){
        frame=0;
        if(!live||!visible||failed||document.hidden)return;
        const elapsed=prev?Math.min(.24,(stamp-prev)/1000):1/60;prev=stamp;
        const dt=Math.min(.06,elapsed);
        if(!paused)clock+=dt;
        if(!pointer&&Math.abs(vel)>.012){
          target.yaw+=vel*dt;vel*=Math.exp(-8.4*dt);
        }else if(!pointer)vel=0;
        running=false;
        for(const name of Object.keys(phase)){
          const d=target[name]-phase[name],speed=name==='paper'?4.9:name==='close'?7.8:pointer?26:10.5;
          if(reduced.matches||Math.abs(d)<.0001)phase[name]=target[name];
          else{phase[name]+=d*(1-Math.exp(-dt*speed));running=true;}
        }
        const turn=phase.yaw;
        const up=phase.pitch, zoom=phase.close;
        // Breathing pivots at the spine. Both soles stay on the same ground plane.
        const breathe=paused?0:Math.sin(clock*1.19)*.83+Math.sin(clock*.63)*.17;
        const wasPlaying=wave?.isRunning();
        if(wasPlaying)mixer.update(elapsed);
        if(wasPlaying&&!wave.isRunning()){
          wave.stop();
          button('wave').removeAttribute('data-playing');
        }
        if(!wave?.isRunning()){
          tilt('Spine',.0045*breathe,0,0);
          tilt('Head',-.0036*breathe,0,0);
        }
        pivot.rotation.y=turn;
        const extent=1.16-.615*zoom;
        const distance=extent/(2*Math.tan(camera.fov*rad/2))*Math.max(1,.754/camera.aspect);
        const focus=.515+zoom*.25;
        camera.position.set(0,focus+distance*Math.sin(.043+up),distance*Math.cos(.043+up));
        camera.lookAt(0,focus,0);
        scan.value=(1-Math.cos(phase.paper*Math.PI))*.641-.126;
        if(!paused||burst>0)burst*=Math.exp(-dt*2.5);
        flow(clock*.62,zoom,burst);
        renderer.render(scene,camera);
        const angle=Math.round((turn*180/Math.PI%360+360)%360)%360;
        if(step!==angle||first){
          step=angle;deg.textContent=String(angle).padStart(3,'0')+'°';
          meter.style.transform='rotate('+angle+'deg)';
        }
        if(first){
          first=false;stage.dataset.state='ready';field.disabled=false;bar.hidden=false;
          hint.textContent='左右拖动旋转  ·  轻点挥手';
        }
        if(!paused||wave?.isRunning()||running||vel||burst>.005)startFrame();
        else prev=0;
      }
      function measure(){
        const w=field.clientWidth,h=field.clientHeight;
        if(w<1||h<1)return;
        renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();startFrame();
      }
      resize=new ResizeObserver(measure);resize.observe(field);measure();
      intersect=new IntersectionObserver(([entry])=>{
        visible=entry.isIntersecting;
        if(visible){prev=0;startFrame();}
        else{cancelAnimationFrame(frame);frame=0;}
      });
      intersect.observe(field);
      on(document,'visibilitychange',()=>{prev=0;startFrame();});
      const press=(id,state)=>button(id).setAttribute('aria-pressed',String(!!state));
      function syncUI(){
        press('paper',target.paper);press('zoom',target.close);press('pause',paused);
        const p=button('pause'),label=paused?'开启自动动效':'暂停自动动效';
        p.setAttribute('aria-label',label);p.title=label;
        p.querySelector('svg').innerHTML=paused?'<path d="m8 5 11 7-11 7Z"/>':'<path d="M9 6v12M15 6v12" stroke-width="2.5"/>';
        button('zoom').querySelector('span').textContent=target.close?'全身':'近看';
        stage.classList.toggle('zoomed',!!target.close);stage.classList.toggle('paper',!!target.paper);
      }
      function action(name){
        vel=0;
        const faceFront=()=>{target.yaw=phase.yaw-norm(phase.yaw);target.pitch=0;};
        if(name==='left'||name==='right')target.yaw+=(name==='left'?-1:1)*Math.PI/4;
        else if(name==='zoom')target.close=1-target.close;
        else if(name==='paper'){target.paper=1-target.paper;burst=reduced.matches?0:1;}
        else if(name==='reset'){
          faceFront();target.close=0;target.paper=0;
          if(wave?.isRunning())wave.fadeOut(.2);
        } else if(name==='pause'){
          paused=!paused;
        } else if(name==='wave'&&wave){
          // Do not spin the viewer back to the front when greeting from another angle.
          target.close=0;
          if(!wave.isRunning()){
            for(const {joint,bind} of Object.values(joints))joint.quaternion.copy(bind);
            wave.reset().setEffectiveWeight(1).play();button('wave').setAttribute('data-playing','true');
          }
        }
        syncUI();startFrame();
      }
      syncUI();
      on(bar,'click',e=>{const b=e.target.closest('[data-action]');if(b)action(b.dataset.action);});
      on(field,'keydown',e=>{
        const cmd={ArrowLeft:'left',ArrowRight:'right',Home:'reset',z:'zoom',Z:'zoom'}[e.key];
        if(cmd&&!e.metaKey&&!e.altKey&&!e.ctrlKey){e.preventDefault();action(cmd);}
      });
      on(field,'pointerdown',e=>{
        if(!e.isPrimary||e.button!==0)return;
        ignore=false;vel=0;
        pointer={id:e.pointerId,x:e.clientX,y:e.clientY,px:e.clientX,time:e.timeStamp,
          yaw:phase.yaw,pitch:phase.pitch,active:false,touch:e.pointerType==='touch'};
      });
      // Only an intentional press-and-drag changes the viewing angle.
      on(window,'pointermove',e=>{
        const p=pointer;
        if(!p||p.id!==e.pointerId)return;
        if(e.pointerType==='mouse'&&!(e.buttons&1)){cancel();return;}
        const dx=e.clientX-p.x,dy=e.clientY-p.y;
        if(!p.active){
          if(Math.hypot(dx,dy)<(p.touch?9:4))return;
          ignore=true;
          if(p.touch&&Math.abs(dy)>Math.abs(dx)*1.15){cancel();return;}
          p.active=true;stage.classList.add('turning');
        }
        const factor=TAU/Math.max(280,field.clientWidth*.94);
        target.yaw=p.yaw+dx*factor;
        target.pitch=clip(p.pitch+dy*.0023,-.29,.3);
        const speed=clip((e.clientX-p.px)*factor*1000/Math.max(8,e.timeStamp-p.time),-8,8);
        vel=reduced.matches||paused?0:vel*.55+speed*.45;
        p.px=e.clientX;p.time=e.timeStamp;startFrame();
      },{passive:true});
      function cancel(){pointer=null;vel=0;ignore=true;stage.classList.remove('turning');startFrame();}
      on(window,'pointercancel',cancel);on(window,'blur',cancel);
      on(window,'pointerup',e=>{
        if(e.pointerId!==pointer?.id)return;
        if(!pointer.active||e.timeStamp-pointer.time>65)vel=0;
        pointer=null;stage.classList.remove('turning');startFrame();
      });
      on(field,'click',e=>{if(!ignore||!e.detail)action('wave');ignore=false;});
      on(reduced,'change',()=>{paused=reduced.matches;syncUI();startFrame();});
      startFrame();
    }
    start().catch(fallback);
  }
  window.DerekGuest={mount,mountWhenVisible,unmount};
})();

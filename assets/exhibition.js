/* Three scenes, one continuous sculpture. The large art stays in HTML, including
   on browsers with no GPU. Each WebGL instance uses a real box with lit faces. */
(() => {
  'use strict';
  const hero = document.querySelector('.hero');
  const get = selector => hero.querySelector(selector);
  const shell = get('.art-space');
  const images = [...shell.querySelectorAll('img')];
  const canvas = get('#sculpture'), hit = get('.art-hit');
  const mode = get('#voxel-mode'), play = get('#play-motion');
  const names = window.DEREK_PROFILE.homepage.scenes;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, min=0, max=1) => Math.max(min, Math.min(max, v));
  const smooth = t => t*t*(3-2*t);
  const field = v => ({value:v});
  let sceneIndex = 0, desired = 0, volume = false, paused = reduced.matches;
  let controls = null, inView = false;
  const setPlate = n => {
    hero.dataset.scene = n;
    images.forEach((img, i) => img.classList.toggle('is-active', i === n));
    const title = get('.scene-title');
    title.textContent = names[n].motif + ' · ' + names[n].title;
    title.href = '#works/' + encodeURIComponent(names[n].title);
    get('.counter b').textContent = String(n + 1).padStart(2,'0');
    get('.counter i').style.setProperty('--progress', (n*100) + '%');
    window.DerekFolio?.show(n);
  };
  function change(step) {
    desired = (desired + step + names.length) % names.length;
    if (controls) controls.change();
    else setPlate(sceneIndex = desired);
  }
  get('#prev-scene').onclick = () => change(-1);
  get('#next-scene').onclick = () => change(1);
  // The edition on paper and the sculpture are two views of the same work.
  hero.addEventListener('select-edition', event => {
    const n = event.detail;
    if (!names[n]) return;
    desired = n;
    if (controls) controls.jump(n);
    else setPlate(sceneIndex = n);
  });
  setPlate(0);

  function setPaused(value) {
    paused = value;
    play.dataset.paused = String(value);
    play.setAttribute('aria-label', value ? '播放动效' : '暂停动效');
    play.title = play.getAttribute('aria-label');
    document.documentElement.classList.toggle('motion-paused', paused);
    window.DerekMotion?.setPaused?.(value);
    controls?.redraw();
  }
  play.onclick = () => setPaused(!paused);
  reduced.addEventListener('change', e => setPaused(e.matches));
  function setVolume(value) {
    volume = value;
    mode.setAttribute('aria-pressed', String(volume));
    mode.title = volume ? '返回主题插画' : '展开体素，可左右拖动旋转';
    hit.title = volume ? '横向拖动旋转，点击返回插画' : '点击展开体素，左右滑动切换主题';
    controls?.redraw();
  }
  mode.onclick = () => setVolume(!volume);
  function staticView() {
    controls?.dispose();
    controls = null;
    hero.removeAttribute('aria-busy');
    canvas.hidden = mode.hidden = hit.hidden = play.hidden = true;
    images.forEach(img => { img.style.opacity = ''; img.style.transition = ''; });
    setPlate(sceneIndex = desired);
  }
  if (!window.THREE || !window.DEREK_SAMPLES) return;
  const T = window.THREE;
  const compact = innerWidth < 760 || navigator.deviceMemory < 4;
  const count = compact ? 9100 : 22500;
  let seed = 579;
  const rand = () => (seed = (seed*16807) % 2147483647) / 2147483647;

  // Sample the coloured paper on a regular lattice. For each subject the z
  // distribution follows its volume: breast and wing, mountain ridges, pages.
  async function sample(url, motif) {
    const img = new Image();
    img.src = url;
    await img.decode();
    const w = img.naturalWidth, h = img.naturalHeight;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.drawImage(img,0,0);
    const rgba = ctx.getImageData(0,0,w,h).data;
    const ink = i => rgba[i] + rgba[i+1]*.7 + rgba[i+2]*.5 > 82;
    let covered = 0;
    for (let i=0; i<rgba.length; i+=4) if (ink(i)) covered++;
    if (!covered) throw new Error('Empty plate');
    const step = Math.sqrt(covered/count)*.985;
    const cells = [];
    for (let y=step/2; y<h; y+=step) {
      for (let x=step/2; x<w; x+=step) {
        const i = 4 * (Math.floor(y)*w + Math.floor(x));
        if (!ink(i)) continue;
        const u = x/w, v = y/h, r = rgba[i]/255, g = rgba[i+1]/255, b = rgba[i+2]/255;
        const body = Math.max(0, 1 - ((u-.32)/.24)**2 - ((v-.57)/.36)**2);
        const head = Math.max(0, 1 - ((u-.12)/.07)**2 - ((v-.31)/.10)**2);
        let z;
        if (motif === 0) {
          z = .11*Math.sqrt(body) + .048*Math.sqrt(head) + .078*Math.sin((u+v*.6)*7-.8)
            + .026*Math.sin(19*(u+v*.8))*(1-v) + (rand()-.5)*(.025+.085*body);
        } else if (motif === 1) {
          z = (v-.5)*.25 + .052*Math.sin(u*16+v*6) + .023*Math.cos(28*u-v*11) + rand()*.035;
        } else {
          z = .098*Math.sin(2*Math.PI*(u-.26)) + .058*Math.cos(10*v+6*u) + .022*Math.sin(33*v+13*u);
        }
        z += (.53*r+.35*g+.12*b-.55)*.044;
        cells.push([u-.5, .5-v, z, r, g, b, u+.26*v+rand()*.16]);
      }
    }
    cells.sort((a,b) => a[6]-b[6]);
    const coords = new Float32Array(count*3), colours = new Float32Array(count*3);
    for (let i=0; i<count; i++) {
      const point = cells[Math.floor(i*cells.length/count)];
      for (let k=0; k<3; k++) {
        coords[i*3+k] = point[k];
        colours[i*3+k] = point[k+3];
      }
    }
    return {xyz: new T.InstancedBufferAttribute(coords,3), rgb: new T.InstancedBufferAttribute(colours,3), unit:step/w};
  }

  const common = `
    uniform float clockS, morph, reveal, distanceZ;
    uniform vec2 rotationXY, cursor;
    uniform vec4 sourceBox, targetBox;
    attribute vec3 scatterSeed;
    varying vec4 pigment;
    mat2 rot(float a) {
      float c = cos(a), s = sin(a);
      return mat2(c,s,-s,c);
    }
    vec3 turn(vec3 p, vec2 angle) {
      p.xz = rot(angle.x)*p.xz;
      p.yz = rot(angle.y)*p.yz;
      return p;
    }
  `;
  const blockShader = common + `
    attribute vec3 startP, endP, startC, endC;
    uniform vec2 stepSize;
    void main() {
      float r = scatterSeed.x, s = scatterSeed.y, k = scatterSeed.z;
      float lag = (r-.5)*.24 + startP.x*.21;
      float t = smoothstep(0.,1., (morph-(lag+.23)*.55)/.74);
      float burst = sin(t*3.141593);
      float loose = 1. - reveal;
      vec4 box = mix(sourceBox,targetBox,t);
      vec3 unitP = mix(startP,endP,t);
      vec3 p = unitP * box.zww;
      // Correct projection so the front view and the art share the same outline.
      p.xy -= (p.xy + box.xy) * (p.z/distanceZ);
      vec2 angle = rotationXY * reveal;
      float band=floor(s*7.);
      float phase=6.283185*(r+.72*t)+band*.71;
      float radius=(.18+.19*k+.025*sin(phase*3.+band))*min(box.z,box.w);
      vec2 tilt=vec2(band*.44-1.2,.48+.68*sin(band*2.1));
      vec3 core=turn(vec3(cos(phase)*radius,sin(phase)*radius,(s-.5)*radius*.36),tilt);
      p=turn(mix(p,core,smoothstep(.04,.98,burst)),angle);
      p += box.w * vec3(.19*r, (k-.42)*.26, .28*s) * loose * loose;
      p.y += box.w * .008*sin(clockS*1.7 + (s-.5)*4.8 + 11.*unitP.x);
      p.xy += box.xy;
      vec2 delta = p.xy - cursor * (1. - p.z/distanceZ);
      float nearby = exp(-dot(delta,delta) / (box.w * box.w * .013));
      p.xy += delta * nearby * .69;
      p.z += nearby * (.05 + s*.06) * box.w;
      float size = mix(stepSize.x,stepSize.y,t)*box.z;
      size *= (1.04+.18*s) * (1.-burst*.35) * (.48+.52*reveal);
      vec2 spin = vec2(.28+.22*r,-.32+.25*s) + angle + (burst+loose+nearby)*scatterSeed.xz*5.;
      vec3 norm = turn(normal, spin);
      vec3 dir=turn(turn(vec3(-sin(phase),cos(phase),0.),tilt),angle);
      vec3 brush=turn(position*size,spin);
      brush += dir*dot(brush,dir)*burst*burst*(1.+8.*pow(k,3.));
      vec3 point=p+brush;
      vec3 base = mix(startC,endC,t);
      vec3 light = normalize(vec3(-.52,.78,.64));
      float rim = pow(max(0., dot(norm,normalize(vec3(.32,.84,.56)))),5.);
      float glint = pow(max(0.,sin(unitP.x*6. - clockS*1.8 + unitP.y*2.)),20.);
      vec3 lit = base * (.58 + .71*max(dot(norm,light),0.) + .12*r + glint*.13);
      lit += vec3(1.,.86,.68) * (.19*rim+.06*nearby);
      if(s < .075 && burst>.001) lit = mix(lit,vec3(1.,.21,.07),burst);
      pigment = vec4(lit, smoothstep(.04,.7,reveal)*(1.-.19*burst));
      gl_Position = projectionMatrix * modelViewMatrix * vec4(point,1.);
    }
  `;
  // Loose curls cut from the same paper. A small bent mesh catches light
  // differently on either face as it rolls along the wing or page edge.
  const leafShader = common + `
    void main() {
      float r=scatterSeed.x,s=scatterSeed.y,k=scatterSeed.z;
      vec4 box=mix(sourceBox,targetBox,smoothstep(0.,1.,morph));
      float t=fract(clockS*(.045+.043*s)+r);
      float a=6.2831853*(r+s)+t*2.;
      float curl = sin(a + clockS*.44);
      float opacity = smoothstep(0.,.18,t)*(1.-smoothstep(.68,1.,t));
      float burst=sin(morph*3.14159);
      vec3 p=vec3(-.12+.72*t+.22*(s-.5), (k-.55)*.92 + .14*curl, (s-.5)*.48+.12);
      if (k<.20) p.xy = vec2(-.55 + .58*t, -.32 + .16*curl + s*.14);
      p*=box.zww;
      p = turn(p, rotationXY*.64);
      p.xy += box.xy;
      vec2 d = p.xy-cursor*(1.-p.z/distanceZ);
      p.xy += d*1.3*exp(-dot(d,d)/(box.w*box.w*.023));
      float size=box.z*(.002+.012*pow(s,3.))*(1.+burst*1.7);
      vec3 leaf = position;
      leaf.x *= 1.46;
      leaf.z = (.4+.24*curl)*leaf.x*leaf.x;
      leaf.xy = rot(a+.84*clockS)*leaf.xy;
      vec2 spin = vec2(clockS*(.6+r)+a, a + clockS*(.3+s));
      vec3 v=turn(leaf*size,spin);
      vec3 n = turn(vec3(0.,0.,1.),spin);
      float gloss = .55+.45*abs(dot(n,normalize(vec3(-.45,.9,.55))));
      vec3 colour = r>.76 ? vec3(1.,.20,.073) : vec3(1.,.94,.84);
      pigment=vec4(colour*gloss,opacity*(.54+.43*s)*(1.-.65*reveal));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p+v,1.);
    }
  `;
  const fragment = `varying vec4 pigment; void main(){gl_FragColor = pigment;}`;

  // Curved strips of pigment, with a separate dry edge for each filament.
  const wash = common + `
    varying vec3 fibre;
    void main(){
      float x=uv.x, y=position.y, r=scatterSeed.x, s=scatterSeed.y, k=scatterSeed.z;
      float pulse=sin(3.14159265*morph);
      vec4 box=mix(sourceBox,targetBox,smoothstep(0.,1.,morph));
      float band=floor(s*7.);
      float a=6.283185*(r+.72*morph)+band*.71+(x-.5)*(.8+2.*k)*pulse;
      float size=min(box.z,box.w);
      float taper=pow(max(0.,sin(x*3.14159)),.62);
      float rad=.21+.18*k+.025*sin(a*3.+band)+y*taper*(.009+.069*r*r)*pulse;
      vec3 q=vec3(cos(a)*rad,sin(a)*rad,(s-.5)*rad*.36+.018*sin(a*4.+k));
      q=turn(q,vec2(band*.44-1.2,.48+.68*sin(band*2.1)));
      q=turn(q,rotationXY)*size;
      q.xy+=box.xy;
      fibre=vec3(x,y+.5,k);
      vec3 colour=s<.19?vec3(1.,.19,.085):s<.38?vec3(.29,.26,.23):vec3(1.,.945,.83);
      pigment=vec4(colour*(.72+.25*cos(a)+.18*r),smoothstep(.35,.95,pulse)*taper);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
    }`;
  const dryInk=`varying vec3 fibre;varying vec4 pigment;
    void main(){
      float u=fibre.x,v=fibre.y,k=fibre.z;
      float row=floor(v*69.+2.*sin(7.*u+k*31.));
      float hair=fract(sin(row*23.4+k*288.)*4592.3);
      float edge=sin(v*3.14159);
      float opacity=clamp(edge*1.45+hair-.62,0.,1.)*pigment.a;
      if(opacity<.035)discard;
      gl_FragColor=vec4(pigment.rgb*(.68+.46*hair),opacity);
    }`;

  function stage(renderer, plates) {
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(35,1,1,10000);
    const u = {
      clockS: field(0), morph:field(0), reveal:field(0), distanceZ:field(0),
      sourceBox:field(new T.Vector4()), targetBox:field(new T.Vector4()),
      stepSize:field(new T.Vector2()), rotationXY:field(new T.Vector2()),
      cursor:field(new T.Vector2(9000,9000))
    };
    function instances(base, n, vertexShader, leaves=false) {
      const geometry = new T.InstancedBufferGeometry().copy(base);
      base.dispose();
      geometry.instanceCount = n;
      const noise = Float32Array.from({length:n*3}, rand);
      geometry.setAttribute('scatterSeed', new T.InstancedBufferAttribute(noise,3));
      const material = new T.ShaderMaterial({
        uniforms:u, vertexShader, fragmentShader:fragment, transparent:true,
        depthWrite:!leaves, side:leaves ? T.DoubleSide : T.FrontSide
      });
      material.forceSinglePass = true;
      const obj = new T.Mesh(geometry,material);
      obj.frustumCulled = false;
      scene.add(obj);
      return obj;
    }
    const blocks = instances(new T.BoxGeometry(1,1,1),count,blockShader);
    const leaves = instances(new T.PlaneGeometry(1,1,5,1),compact ? 58 : 112,leafShader,true);
    const strokes=instances(new T.PlaneGeometry(1,1,48,1),compact?44:84,wash,true);
    strokes.material.fragmentShader=dryInk;
    strokes.renderOrder=1;
    leaves.renderOrder = 2;
    let frame = 0, lastTime = 0, flight = null, reveal = 0, clock = 0;
    let hoverX = 0, hoverY = 0, roll = 0, drag = null, pendingSize = true;
    let alive = true;
    const focus = new T.Vector2(9000,9000);
    function bind(a,b) {
      const g = blocks.geometry;
      g.setAttribute('startP',plates[a].xyz);
      g.setAttribute('endP',plates[b].xyz);
      g.setAttribute('startC',plates[a].rgb);
      g.setAttribute('endC',plates[b].rgb);
      u.stepSize.value.set(plates[a].unit,plates[b].unit);
    }
    function resize() {
      const rect = hero.getBoundingClientRect();
      const {width:w,height:h} = rect;
      if (w<1 || h<1) return;
      camera.aspect = w/h;
      camera.position.z = u.distanceZ.value = Math.max(w*.73,h*1.62);
      camera.fov = Math.atan(h*.5/camera.position.z)*360/Math.PI;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(devicePixelRatio||1,compact ? 1.25 : 1.6));
      renderer.setSize(w,h,false);
      pendingSize = false;
      boxes(rect);
    }
    function boxes(rect=hero.getBoundingClientRect()) {
      const visible = hero.dataset.scene;
      function read(i, out) {
        hero.dataset.scene = i;
        const box = shell.getBoundingClientRect();
        out.set(box.left-rect.left+(box.width-rect.width)/2, rect.top-box.top+(rect.height-box.height)/2, box.width,box.height);
      }
      read(sceneIndex,u.sourceBox.value);
      if (flight) read(flight.to,u.targetBox.value);
      else u.targetBox.value.copy(u.sourceBox.value);
      hero.dataset.scene = visible;
    }
    function redraw() {
      if (alive && !frame && !document.hidden && inView && (!hero.inert || flight)) frame = requestAnimationFrame(draw);
    }
    function begin() {
      if (flight || desired === sceneIndex) return;
      flight = {to:desired, start:performance.now(), switched:false};
      hero.setAttribute('aria-busy','true');
      bind(sceneIndex,desired);
      boxes();
      redraw();
    }
    function finish(to) {
      sceneIndex = to;
      flight = null;
      hero.setAttribute('aria-busy','false');
      setPlate(sceneIndex);
      u.morph.value = 0;
      bind(sceneIndex,sceneIndex);
      boxes();
    }
    function draw(now) {
      frame = 0;
      if (!alive || !inView || document.hidden) {lastTime=0;return;}
      if (pendingSize) resize();
      const dt = Math.min(.06, Math.max(0, now - lastTime)/1000);
      lastTime = now;
      if (!paused) clock += dt;
      let level = 0;
      if (flight) {
        const t = paused ? 1 : clamp((now-flight.start)/1980);
        if (!flight.switched && t>=.5) {
          setPlate(flight.to);
          flight.switched = true;
          roll = 0;
        }
        level = smooth(clamp(Math.min(t,1-t)*5.6));
        u.morph.value = clamp((t-.12)/.76);
        if (t===1) {
          finish(paused ? desired : flight.to);
          if (desired!==sceneIndex) begin();
        }
      }
      reveal = paused ? +volume : clamp(reveal + (volume ? 1 : -1)*dt*1.94);
      const amount = Math.max(level,smooth(reveal));
      images.forEach(img => {
        const opacity = img.classList.contains('is-active') ? 1-smooth(clamp(amount*1.19)) : 0;
        if (img.style.opacity!==String(opacity)) img.style.opacity = opacity;
      });
      u.reveal.value = amount;
      u.clockS.value = clock;
      const tilting = !paused && !drag && volume;
      const tiltX = roll + hoverX*.25 + (tilting ? Math.sin(clock*.62)*.16 : 0);
      const tiltY = hoverY*.19 + (tilting ? Math.cos(clock*.41)*.08 : 0);
      const ease = paused ? 1 : 1-Math.exp(-dt*(drag ? 14 : 6.5));
      u.rotationXY.value.x += (tiltX-u.rotationXY.value.x)*ease;
      u.rotationXY.value.y += (tiltY-u.rotationXY.value.y)*ease;
      u.cursor.value.lerp(focus, 1-Math.exp(-dt*14));
      blocks.visible = amount>.025;
      strokes.visible=u.morph.value>.1 && u.morph.value<.9;
      renderer.render(scene,camera);
      if (!paused) redraw();
    }

    function pointerMove(e) {
      if (!inView) return;
      if (drag && drag.id!==e.pointerId) return;
      if (drag && e.pointerType==='mouse' && !e.buttons) drag=null;
      if (drag) {
        const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
        if (!drag.axis && Math.max(Math.abs(dx),Math.abs(dy))>7) drag.axis = Math.abs(dx)>1.15*Math.abs(dy) ? 'x' : 'y';
        if (drag.axis === 'x' && volume) {
          roll = drag.roll - dx*4.5/hit.clientWidth;
          redraw();
        }
      }
      if (paused || e.pointerType==='touch' || e.target!==hit) return;
      const r=hero.getBoundingClientRect();
      const x=e.clientX-r.left-r.width/2, y=r.height/2+r.top-e.clientY;
      const box = u.sourceBox.value;
      hoverX=clamp((x-box.x)/box.z*2,-1,1);
      hoverY=clamp((y-box.y)/box.w*2,-1,1);
      if (focus.x>8000) u.cursor.value.set(x,y);
      focus.set(x,y);
    }
    function leave() {
      hoverX=hoverY=0; focus.set(9000,9000);
    }
    function cancel() {drag=null;leave();}
    const listeners = new AbortController();
    const on = (node,event,handler) => node.addEventListener(event,handler,{signal:listeners.signal,passive:true});
    on(hit,'pointerdown',e=>{
      if (e.isPrimary && e.button===0) drag={id:e.pointerId,x:e.clientX,y:e.clientY,roll,axis:''};
    });
    on(hit,'pointerleave',leave);
    on(window,'pointermove',pointerMove);
    on(window,'pointerup',e=>{
      if (!drag || drag.id!==e.pointerId) return;
      const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
      if (Math.hypot(dx,dy)<8 && e.target===hit) {
        if (volume) roll = 0;
        setVolume(!volume);
      } else if (!volume && Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)*1.35) {
        change(dx<0 ? 1 : -1);
      }
      drag=null;
    });
    on(mode,'click',()=>{if (!volume) roll=0;});
    on(window,'pointercancel',cancel);
    on(window,'blur',cancel);
    on(hero,'edition-visibility',()=>{cancel(); lastTime=0; redraw();});
    on(document,'visibilitychange',()=>{lastTime=0;redraw();});
    const sizeObserver = new ResizeObserver(()=>{pendingSize=true;redraw();});
    sizeObserver.observe(hero);
    const viewport = new IntersectionObserver(([entry])=>{
      inView = entry.isIntersecting;
      if (inView) {lastTime=0; pendingSize=true; redraw();}
    });
    viewport.observe(hero);
    bind(sceneIndex,sceneIndex);
    images.forEach(img=>{img.style.transition='none';});
    hit.hidden = mode.hidden = play.hidden = false;
    setVolume(false);
    setPaused(paused);
    return {
      redraw, change:begin,
      jump(n) {
        roll=0;
        finish(n);
        images.forEach(img=>{img.style.opacity=img.classList.contains('is-active') && !volume ? '1' : '0';});
        redraw();
      },
      dispose() {
        alive = false;
        listeners.abort();
        sizeObserver.disconnect();
        viewport.disconnect();
        cancelAnimationFrame(frame);
        for(const mesh of [blocks,leaves,strokes]) {mesh.geometry.dispose();mesh.material.dispose();}
        renderer.dispose();
      }
    };
  }

  // Keep the same controls and modelling data when hardware acceleration is
  // unavailable. Project a sparser set of the instances with a painter's pass.
  function paperRenderer(ctx) {
    let ratio = 1, w, h;
    const stride = Math.max(1,Math.round(count/4200));
    const blend = (x,y,k) => x+(y-x)*k;
    function render(scene) {
      const [solid,paper] = scene.children;
      const u = solid.material.uniforms;
      const {value:t} = u.morph, {value:amount} = u.reveal, {value:time} = u.clockS;
      const box = u.sourceBox.value.clone().lerp(u.targetBox.value, smooth(t));
      const rot = u.rotationXY.value, camera = u.distanceZ.value;
      ctx.setTransform(ratio,0,0,ratio,w/2*ratio,h/2*ratio);
      ctx.clearRect(-w/2,-h/2,w,h);
      if (solid.visible) {
        const {startP,endP,startC,endC,scatterSeed} = solid.geometry.attributes;
        const cells = [], burst = Math.sin(Math.PI*t);
        const yaw = rot.x*amount+burst*2.9, pitch = rot.y*amount+burst*.31;
        const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch);
        const base = blend(u.stepSize.value.x,u.stepSize.value.y,t)*box.z*Math.sqrt(stride);
        for (let i=0;i<count;i+=stride) {
          const seed = scatterSeed.getX(i), b = scatterSeed.getY(i);
          const k = smooth(clamp((t-seed*.2)/.8));
          const x = (blend(startP.getX(i),endP.getX(i),k)+(seed-.5)*burst*.56)*box.z;
          const y = (blend(startP.getY(i),endP.getY(i),k)+(b-.5)*burst*.9)*box.w;
          const z = (blend(startP.getZ(i),endP.getZ(i),k)+burst*(scatterSeed.getZ(i)-.5)*.55)*box.w;
          const pz = x*sy+z*cy, depth = pz*cx+y*sx;
          const size = camera/(camera-depth);
          const px = (box.x+x*cy-z*sy)*size, py = (box.y+y*cx-pz*sx)*size;
          const dx = px-u.cursor.value.x, dy = py-u.cursor.value.y;
          const shift = .75*Math.exp(-(dx*dx+dy*dy)/(.017*box.w*box.w));
          const colour = n => Math.round(255*blend(startC.array[i*3+n],endC.array[i*3+n],k));
          cells.push({depth,x:px+dx*shift,y:-py-dy*shift,side:base*size*(1-.45*burst),
            c:'rgb('+colour(0)+','+colour(1)+','+colour(2)+')'});
        }
        cells.sort((a,b)=>a.depth-b.depth);
        ctx.globalAlpha = amount;
        for (const cell of cells) {
          ctx.fillStyle = cell.c;
          ctx.fillRect(cell.x,cell.y,cell.side,cell.side);
          ctx.fillStyle = 'rgba(36,13,9,.4)';
          ctx.fillRect(cell.x+cell.side*.73,cell.y,cell.side*.27,cell.side);
        }
      }
      if(t>.14 && t<.86){
        ctx.save();ctx.translate(box.x,-box.y);
        const pulse=Math.sin(Math.PI*t),d=Math.min(box.z,box.w);
        ctx.globalAlpha=.74*pulse*pulse;
        for(let j=0;j<64;j++){
          ctx.save();ctx.rotate(j*1.24);ctx.scale(1,.28+.65*(j%9)/9);
          const a=j*3.72-4.6*t;
          ctx.strokeStyle=j%5===0?'#ff4024':j%3===1?'#988574':'#f9f1df';
          ctx.lineWidth=d*(.001+.018*(j%8)/8)*pulse;
          ctx.beginPath();ctx.arc(0,0,d*(.22+.16*(j%13)/13),a,a+pulse*1.8);ctx.stroke();ctx.restore();
        }
        ctx.restore();
      }
      const bits = paper.geometry.attributes.scatterSeed;
      for (let i=0;i<44;i++) {
        const seed=bits.getX(i), t=(time*.068+seed)%1;
        const x=box.x+box.z*(.67*t-.2), y=box.y+box.w*(bits.getY(i)-.47+.12*Math.sin(time*.61+seed*21));
        ctx.save();
        ctx.globalAlpha = Math.sin(t*Math.PI)*.8;
        ctx.translate(x,-y);
        ctx.rotate(time+seed*52);
        ctx.fillStyle=seed>.75?'#ff4e34':'#efebe2';
        const d=box.z*(.003+bits.getZ(i)*.009);
        ctx.fillRect(0,0,d,d*Math.cos(time+seed*29));
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }
    return {
      setPixelRatio(dpr) { ratio = Math.min(1.2,dpr); },
      setSize(width,height) { w=width; h=height; canvas.width=w*ratio; canvas.height=h*ratio; },
      render, dispose() {}
    };
  }

  async function boot() {
    const context = canvas.getContext('webgl2', {alpha:true,antialias:true,powerPreference:'low-power'});
    const cpu = context ? null : canvas.getContext('2d');
    if (!context && !cpu) {staticView();return;}
    const plates = await Promise.all(window.DEREK_SAMPLES.map(sample));
    const renderer = context ? new T.WebGLRenderer({canvas,context,alpha:true,antialias:true}) : paperRenderer(cpu);
    renderer.setClearColor?.(0x000000,0);
    canvas.dataset.renderer = context ? 'webgl2' : 'canvas';
    canvas.addEventListener('webglcontextlost',staticView,{once:true});
    controls = stage(renderer,plates);
  }
  boot().catch(error=>{ console.warn('3D 场景不可用，保留插画与作品导航。',error); staticView(); });
})();

/* A physical scroll distance reveals the opposite face of each print.
   Scroll, keyboard and anchor navigation remain native to the document. */
(() => {
  'use strict';
  const home = document.querySelector('#home-view');
  const opening = home.querySelector('.overture');
  const hero = opening.querySelector('.hero');
  const sheet = opening.querySelector('.folio-paper');
  const editions = window.DEREK_PROFILE.homepage.scenes;
  const paper = sheet.querySelector('.print-space');
  const story = sheet.querySelector('.folio-story');
  const buttons = sheet.querySelector('.print-index');
  const lens = sheet.querySelector('.glass');
  const header = document.querySelector('.header');
  const marker = document.querySelector('#selected');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const simple = () => reduce.matches || document.documentElement.classList.contains('motion-paused');
  const clamp = (n,lo=0,hi=1) => Math.min(hi, Math.max(lo,n));
  hero.querySelector('a[href="#selected"]').addEventListener('click',e=>{
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.button!==0) return;
    e.preventDefault();
    if (location.hash!=='#selected') history.pushState(null,'','#selected');
    marker.focus({preventScroll:true});
    marker.scrollIntoView({behavior:simple()?'instant':'smooth'});
  });
  let index = -1, pin = false, tracking = false;
  let travel = 0, wide = 0, high = 0, scheduled = 0, resizing = false;
  const make = (tag,cls,text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  };
  const prints = [], pages = [], tabs = [];
  function buildEdition(edition,i) {
    const work = window.DEREK_WORKS.find(project => !project.hidden && project.title===edition.title);
    const image = make('img','ink-illustration');
    image.alt = '';
    image.src = 'assets/art/ink-' + edition.art + '.webp';
    image.width = 1536;
    image.height = 1024;
    image.decoding = 'async';
    image.fetchPriority = 'low';
    paper.appendChild(image);
    prints.push(image);
    const page = make('article','folio-entry');
    const title = make('h3','');
    title.append(make('span','',edition.lines[0]),make('br'),make('span','',edition.lines[1]),
      make('i',edition.punctuation==='?'?'question':'full-stop',edition.punctuation));
    page.append(title,make('p','',edition.note));
    if (work) {
      const link = make('a','work-slip');
      link.href = '#works/' + encodeURIComponent(work.id || work.title);
      const cover = make('img','');
      cover.src = work.image;
      cover.alt = '';
      cover.fetchPriority = 'low';
      const info = make('span','slip-info');
      info.append(make('strong','',work.title),make('small','',work.medium));
      const arr = make('span','slip-arrow','↗');
      arr.setAttribute('aria-hidden','true');
      link.append(cover,info,arr);
      page.append(link);
    }
    page.hidden = true;
    story.append(page);
    pages.push(page);
    const item = make('button','');
    item.type = 'button';
    item.append(make('i','',String(i+1).padStart(2,'0')),document.createTextNode(edition.label));
    item.setAttribute('aria-label', edition.label + ' · ' + edition.title);
    item.addEventListener('click',()=>choose(i));
    buttons.append(item);
    tabs.push(item);
  }
  editions.forEach(buildEdition);
  const windowFrame = make('div','night-window');
  windowFrame.setAttribute('aria-hidden','true');
  const original = make('div','print-space night-art');
  windowFrame.appendChild(original);
  sheet.insertBefore(windowFrame, lens);
  const proof = make('img','ink-illustration current');
  proof.alt = '';
  original.appendChild(proof);

  function choose(n) {
    if (index===n) return;
    hero.dispatchEvent(new CustomEvent('select-edition',{detail:n}));
    show(n);
  }
  function show(n) {
    if (n===index || !editions[n]) return;
    release();
    index=n;
    sheet.dataset.scene = n;
    proof.src = 'assets/art/' + editions[n].art + '.webp';
    tabs.forEach((tab,i)=>{
      tab.setAttribute('aria-pressed',String(i===n));
      prints[i].classList.toggle('current',i===n);
      pages[i].hidden = i!==n;
    });
    if (!simple() && !sheet.inert && story.animate) {
      pages[n].animate([{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'none'}],
        {duration:450,easing:'cubic-bezier(.15,.7,.25,1)'});
    }
  }

  // Compare matching details of the relief and the ink print, without
  // capturing the pointer, changing the cursor position or trapping scroll.
  function aim(e) {
    const box = sheet.getBoundingClientRect();
    const hit = lens.getBoundingClientRect();
    const byLabel = e?.target?.closest('.glass-caption');
    const x = (e && !byLabel) ? e.clientX-box.left : hit.left-box.left+hit.width*.43;
    const y = (e && !byLabel) ? e.clientY-box.top : hit.top-box.top+hit.height*.47;
    sheet.style.setProperty('--gx', x+'px');
    sheet.style.setProperty('--gy', y+'px');
    sheet.classList.add('glass-open');
  }
  function release() {
    pin = tracking = false;
    lens.setAttribute('aria-pressed','false');
    lens.querySelector('.glass-caption span').textContent='纸雕对照';
    sheet.classList.remove('glass-open');
  }
  lens.hidden=false;
  lens.addEventListener('pointermove',e=>{
    if (pin || simple() || e.pointerType==='touch' || sheet.inert) return;
    tracking=true;
    aim(e);
  },{passive:true});
  lens.addEventListener('pointerleave',()=>{if (!pin) release();});
  lens.addEventListener('pointercancel',()=>{if (!pin) release();});
  lens.addEventListener('click',e=>{
    if (pin) return release();
    pin=true;
    lens.setAttribute('aria-pressed','true');
    lens.querySelector('.glass-caption span').textContent='收起对照';
    aim(e.detail?e:null);
  });
  sheet.addEventListener('keydown',e=>{
    if (e.key==='Escape') release();
    if (e.target.parentElement !== buttons) return;
    if (e.key==='ArrowLeft' || e.key==='ArrowRight') {
      const n=(index+(e.key==='ArrowLeft'?-1:1)+tabs.length)%tabs.length;
      choose(n);
      tabs[n].focus({preventScroll:true});
    }
  });
  window.DerekFolio = {show};
  show(0);

  function state(foreground) {
    if (sheet.inert!==!foreground) sheet.inert = !foreground;
    const obscure = foreground && !!travel;
    if (hero.inert !== obscure) {
      hero.inert = obscure;
      hero.dispatchEvent(new Event('edition-visibility'));
    }
    if (!foreground && (tracking || pin)) release();
  }
  function paint() {
    scheduled=0;
    header.classList.toggle('scrolled',window.scrollY>12);
    if (home.hidden) {
      header.classList.remove('on-paper');
      return;
    }
    const start = opening.getBoundingClientRect().top;
    const end = sheet.getBoundingClientRect().bottom;
    if (!travel) {
      state(true);
      header.classList.toggle('on-paper',sheet.getBoundingClientRect().top<=header.offsetHeight*.5 && end>header.offsetHeight+1);
      return;
    }
    const t=clamp(-start/travel);
    const v=clamp(t/.91);
    const blend = v*v*(3-2*v);
    const r = Math.hypot(wide*.715,high*.52)+12;
    const radial = r*(v*.24+blend*.76);
    sheet.style.setProperty('--radius',radial.toFixed(1)+'px');
    sheet.style.setProperty('--edge', String(Math.min(1,v*15,(1-v)*25)));
    sheet.classList.toggle('open',v>=1);
    sheet.classList.toggle('closed',v<=0);
    state(v>.72);
    header.classList.toggle('on-paper',v>.78 && end>header.offsetHeight+1);
  }
  function requestPaint() {
    if (!scheduled) scheduled=requestAnimationFrame(paint);
  }
  function layout() {
    if (home.hidden) return requestPaint();
    const h = hero.offsetHeight, w = hero.offsetWidth;
    // Short windows, mobile and enlarged text get two regular flowing pages.
    const natural = !simple() && w>760 && h<=window.innerHeight+2 && CSS.supports('clip-path','circle(25% at 50% 50%)');
    opening.style.setProperty('--plate-h',h+'px');
    wide = w;
    high = h;
    travel = natural && sheet.scrollHeight<=h+2 ? Math.round(h*.86) : 0;
    opening.style.setProperty('--travel',travel+'px');
    opening.classList.toggle('paired',!!travel);
    sheet.classList.remove('open','closed');
    paint();
  }
  function scheduleLayout() {
    if (resizing) return;
    resizing = true;
    requestAnimationFrame(()=>{resizing=false;layout();});
  }
  addEventListener('scroll',requestPaint,{passive:true});
  addEventListener('resize',scheduleLayout);
  addEventListener('pageshow',scheduleLayout);
  addEventListener('hashchange',()=>{
    layout();
    if (['#screening','#atelier','#playroom','#readings'].includes(location.hash)) {
      document.getElementById(location.hash.slice(1)).scrollIntoView({behavior:'instant'});
      paint();
    } else if (location.hash==='#selected') {
      marker.scrollIntoView({behavior:'instant'});
      paint();
    }
  });
  reduce.addEventListener('change',scheduleLayout);
  new MutationObserver(scheduleLayout).observe(document.documentElement,{attributeFilter:['class']});
  const sizeWatcher = new ResizeObserver(scheduleLayout);
  sizeWatcher.observe(hero);
  sizeWatcher.observe(story);
  layout();
  if (location.hash==='#selected') marker.scrollIntoView({behavior:'instant'});
  if (['#screening','#atelier','#playroom','#readings'].includes(location.hash)) document.getElementById(location.hash.slice(1)).scrollIntoView({behavior:'instant'});
})();

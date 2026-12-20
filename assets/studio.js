/* Editorial components shared by the screening room, works and talks. */
(() => {
  'use strict';
  const lookup=id=>window.DEREK_WORKS.find(w=>!w.hidden&&(w.id||w.title)===id);
  const $=(node,s)=>node.querySelector(s);
  const el=(tag,cls,text='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n;};
  const two=n=>String(n).padStart(2,'0');
  const arrow=' ↗';
  const svg=(path,fill='none')=>'<svg width="22" height="22" aria-hidden="true" viewBox="0 0 24 24" fill="'+fill+'" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.45"><path d="'+path+'"/></svg>';
  const playIcon=svg('m7.5 4.5 12 7.5-12 7.5Z','currentColor');
  const pauseIcon=svg('M8 5h2v14H8zM14 5h2v14h-2z','currentColor');
  const workHref=w=>'#works/'+encodeURIComponent(w.id||w.title);
  const href=(url,label,cls='text-link')=>{
    const link=el('a',cls,label);link.href=url;
    if(url.startsWith('https://')){link.target='_blank';link.rel='noopener noreferrer';}
    const icon=el('span','arrow',arrow);icon.setAttribute('aria-hidden','true');link.append(icon);
    return link;
  };
  function pauseAll(exception){
    document.querySelectorAll('video').forEach(v=>{if(v!==exception&&!v.paused)v.pause();});
  }
  document.addEventListener('play',e=>{if(e.target instanceof HTMLVideoElement)pauseAll(e.target);},true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseAll();});
  function player(frame,work){
    const wrapper=el('div','film-frame'+(work.square?' square':''));
    const v=el('video','film-take');
    v.playsInline=true;v.controls=true;v.preload='none';v.poster=work.image;
    v.setAttribute('aria-label',work.title+'，'+work.caption);
    v.src='assets/film/'+work.clip+'.mp4';
    wrapper.style.setProperty('--ratio',work.square?'1 / 1':work.ratio||'16 / 9');
    const start=el('button','film-start');
    start.type='button';
    start.setAttribute('aria-label','播放《'+work.title+'》');
    start.innerHTML='<span>'+playIcon+'</span>';
    start.addEventListener('click',()=>{
      v.controls=true;
      v.play().then(()=>{if(document.activeElement===start)v.focus({preventScroll:true});})
        .catch(()=>{if(v.isConnected){start.hidden=true;v.controls=true;}});
    });
    v.addEventListener('play',()=>{start.hidden=true;v.controls=true;});
    v.addEventListener('ended',()=>{v.controls=false;start.hidden=false;start.setAttribute('aria-label','重播《'+work.title+'》');});
    v.addEventListener('error',()=>{
      if(!v.isConnected)return;
      start.hidden=true;v.controls=true;
      const alt=href(v.src,'打开本地视频','film-direct');
      wrapper.append(alt);
    },{once:true});
    v.controls=false;wrapper.append(v,start);frame.replaceChildren(wrapper);
    return v;
  }
  function screening(section){
    const list=window.DEREK_PROFILE.homepage.screening.map(lookup).filter(w=>w?.clip);
    if(!list.length){section.hidden=true;return;}
    section.innerHTML=`<div class="spread-heading"><div><p class="eyebrow" lang="en">Screening Room</p><h2>放映室</h2></div><a class="text-link" href="#works">作品目录 <span aria-hidden="true">↗</span></a></div>
        <div class="reel"><figure><div class="reel-window"></div><figcaption></figcaption></figure>
        <div class="reel-editions" role="group" aria-label="选择放映作品"></div></div>`;
    const screen=$(section,'.reel-window'), caption=$(section,'figcaption'), index=$(section,'.reel-editions');
    const buttons=list.map((item,i)=>{
      const btn=el('button','reel-title');btn.type='button';
      btn.append(el('i','',two(i+1)));
      const label=el('span','reel-name');label.append(el('small','',({heaven:'电影金数字荣誉',pilot:'未来已来 · AI 创意大比拼二等奖',future:'上海国际公益广告大赛金奖',panda:'AI 视频创作大赛 · 专家评审一等奖'})[item.id]||item.medium),el('strong','',item.shortTitle||item.title));
      btn.append(label,el('time','',item.duration));
      btn.addEventListener('click',()=>{if(btn.getAttribute('aria-pressed')!=='true')select(i);});
      index.append(btn);return btn;
    });
    let active;
    function select(id){
      const item=list[id];active?.pause();
      buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===id)));
      active=player(screen,item);
      caption.setAttribute('aria-live','polite');
      caption.replaceChildren(el('span','',item.id==='heaven'?'人民日报 × AINext · 全网播放破亿 · 片段 13 秒':item.caption),href(workHref(item),'作品详情'));
    }
    select(0);
    const collection=el('div','desk-collection');
    collection.append(href('#works/'+encodeURIComponent('花满渚'),'《花满渚》 · 中国电影博物馆永久收藏数字拷贝'),href('#about/ip','德小文 · 互动角色'));
    collection.append(href('#playroom','一卷汴京与游戏试玩'));
    section.append(collection);
  }
  function mountPlates(figure,work){
    const display=el('div','plate-display');
    const img=el('img','plate-art');img.width=675;img.height=900;display.append(img);
    const controls=el('div','plate-index');controls.setAttribute('role','group');controls.setAttribute('aria-label','选择海报');
    const note=el('figcaption','plate-note');note.setAttribute('aria-live','polite');
    const tabs=work.plates.map((item,i)=>{
      const b=el('button','plate-tab');b.type='button';
      const mini=el('img','');mini.alt='';mini.src='assets/works/'+item.file+'.webp';
      b.append(mini,el('span','',item.technique));
      b.addEventListener('click',()=>choose(i));controls.append(b);return b;
    });
    function choose(i){
      const item=work.plates[i];img.src='assets/works/'+item.file+'.webp';img.alt=item.alt;
      tabs.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
      note.replaceChildren(el('strong','','《'+item.title+'》'),el('p','',item.detail),
        href('https://derekwalldevin-wen.github.io/derek-prompts/#'+item.prompt,'本图提示词'),
        href('https://x.com/derek_wall90176/status/'+item.prompt,'X 原帖'));
    }
    figure.classList.add('plate-figure');
    figure.replaceChildren(display,controls,note);choose(0);
  }
  function media(figure,work){
    if(work.plates)return mountPlates(figure,work);
    if(!work.clip)return;
    player(figure,work);figure.append(el('figcaption','',work.caption));
  }
  function relatedStudio(header){
    const list=el('div','studio-diptych');
    for(const name of ['changan','pipeline']){
      const item=lookup(name);
      if(!item)continue;
      const link=el('a','');link.href=workHref(item);
      const img=el('img','');img.src=item.image;img.alt=item.alt;
      const copy=el('span','');
      copy.append(el('small','',item.medium+'  /  '+item.duration),el('strong','',(item.shortTitle||item.title)+arrow));
      link.append(img,copy);list.append(link);
    }
    header.after(list);
  }
  const compareHTML=`
    <div class="test-text"><div class="section-kicker" lang="en"><i></i>Motion</div>
      <h2>只换主角，别处也跟着变了吗？</h2>
      <p>有时镜头已经剪进了片子，导演只想换个人。对照下面两版，我会先看没让工具改的地方。左右拖动分界线，或点选下面三个时刻。</p></div>
    <figure class="test-player">
      <div class="test-screen">
        <canvas width="960" height="540" role="img" aria-label="雪地里两人转头的 AI 镜头，左侧为原镜头，右侧为更换角色的版本"></canvas>
        <video playsinline muted preload="metadata" src="assets/film/retake.mp4" hidden></video>
        <span class="test-original" aria-hidden="true">原镜头</span><span class="test-variant" aria-hidden="true">换角后</span>
        <div class="test-cut" aria-hidden="true"><span>${svg('m9 7-5 5 5 5m6-10 5 5-5 5')}</span></div>
        <input type="range" min="0" max="100" step="1" value="45" aria-label="左右滑动比较两个版本，向左查看换角后">
      </div>
      <div class="test-transport">
        <button class="test-play" type="button" aria-label="播放对照片段">${playIcon}</button>
        <button class="test-prev" type="button" aria-label="上一帧">${svg('M5 6v12m13-12L9 12l9 6Z')}</button>
        <input class="test-time" type="range" min="0" max="127" step="1" value="0" aria-label="逐帧查看对照片段">
        <button class="test-next" type="button" aria-label="下一帧">${svg('M19 6v12M6 6l9 6-9 6Z')}</button>
        <span class="test-counter">001 / 128</span>
      </div>
      <figcaption>同一镜头修改前后，24 帧／秒，约 5 秒，无声。<details><summary>查看试验条件</summary>素材来自我的换角实验，使用可灵 O1 和一张角色参考图。两版经居中裁切、统一帧率后同步播放，仅用于观察一次修改的影响。</details></figcaption>
    </figure>
    <div class="test-markers">
      <h3>我会停下来看这三处</h3>
      <button type="button" data-frame="16" data-cut="30"><time>0.67″</time><span><b>眼神</b>主角抬眼时，视线落在同一个方向吗？</span></button>
      <button type="button" data-frame="61" data-cut="72"><time>2.54″</time><span><b>后景</b>把分界线移到后面的人身上，看他何时转过头。</span></button>
      <button type="button" data-frame="113" data-cut="45"><time>4.71″</time><span><b>构图</b>镜头升高后，桌沿和火堆的位置还能接上吗？</span></button>
    </div>
    <aside class="test-reading"><h3>一次修改能省掉哪一步？</h3>
      <p>这两版里的抬头和镜头上移大致同步，衣着、人物神态和桌上物件却都有变化。我可以沿用原来的运镜构思，剪进正片前还要检查它和前后镜头能否接上。</p>
      <p>如果还要逐帧把背景改回去，省掉的重拍时间，很可能又花在了修补上。这笔时间账，可以用你手头的项目自己算一次。</p>
      <a href="https://weibo.com/2/detail/5352032856965821" target="_blank" rel="noopener noreferrer" class="text-link">微博手记 · 如何保留一套可复用的实测记录 <span aria-hidden="true">↗</span></a>
    </aside>`;
  // A matched frame pair is decoded from one video. This prevents drift between two
  // media clocks on slower devices. Pixels are only drawn locally, never read back.
  function compare(header){
    const root=el('section','shot-test');root.setAttribute('aria-label','换角前后实测');root.innerHTML=compareHTML;
    header.after(root);
    const v=$(root,'video'),screen=$(root,'.test-screen'),canvas=$(root,'canvas'),ctx=canvas.getContext('2d',{alpha:false});
    const poster=new Image(),cut=$(screen,'input'),time=$(root,'.test-time'),count=$(root,'.test-counter'),toggle=$(root,'.test-play');
    const marks=[...root.querySelectorAll('[data-frame]')];
    let loop=0,pending=null,shown=0,alive=true,hasFrame=false;
    const fps=24, n=128;
    function draw(){
      if(!alive||!ctx)return;
      const source=hasFrame&&v.readyState>=2?v:poster;
      if(source===poster&&!poster.naturalWidth)return;
      const w=960,h=540,x=Math.round(w*(Number(cut.value)/100));
      if(x>0)ctx.drawImage(source,0,0,x,h,0,0,x,h);
      if(x<w)ctx.drawImage(source,w+x,0,w-x,h,x,0,w-x,h);
    }
    function divide(){
      screen.style.setProperty('--split',cut.value+'%');
      $(screen,'.test-original').hidden=+cut.value<19;
      $(screen,'.test-variant').hidden=+cut.value>81;
      cut.setAttribute('aria-valuetext','原镜头占 '+cut.value+'%，换角后占 '+(100-Number(cut.value))+'%');
      draw();
    }
    function display(i){
      shown=Math.max(0,Math.min(n-1,i));
      time.value=shown;time.style.setProperty('--progress',(shown/(n-1)*100)+'%');
      count.textContent=String(shown+1).padStart(3,'0')+' / '+n;
      time.setAttribute('aria-valuetext','第 '+(shown+1)+' 帧，共 '+n+' 帧');
      marks.forEach(btn=>btn.setAttribute('aria-pressed',String(+btn.dataset.frame===shown)));
    }
    function current(){
      if(!alive||v.readyState<2)return;
      hasFrame=true;
      if(!v.seeking&&pending===null)display(Math.floor(v.currentTime*fps+.0001));
      draw();
    }
    function tick(){
      loop=0;if(!alive||v.paused)return;
      current();loop=requestAnimationFrame(tick);
    }
    function seek(i){
      v.pause();display(i);pending=shown;
      if(v.readyState>0){
        if(Math.abs(v.currentTime-(shown+.1)/fps)<.001){pending=null;current();}
        else v.currentTime=(shown+.1)/fps;
      }
    }
    v.addEventListener('loadedmetadata',()=>{if(pending!==null)seek(pending);});
    v.addEventListener('loadeddata',current);
    v.addEventListener('seeked',()=>{pending=null;current();});
    v.addEventListener('playing',()=>{
      toggle.setAttribute('aria-label','暂停对照片段');toggle.innerHTML=pauseIcon;
      if(!loop)loop=requestAnimationFrame(tick);
    });
    v.addEventListener('pause',()=>{
      toggle.setAttribute('aria-label','播放对照片段');toggle.innerHTML=playIcon;
      cancelAnimationFrame(loop);loop=0;current();
    });
    const offline=()=>{const caption=$(root,'figcaption');caption.textContent='浏览器未能解码视频，仍可拖动分界线对比静帧。';$(root,'.test-transport').hidden=true;$(root,'.test-markers').hidden=true;};
    v.addEventListener('error',offline,{once:true});
    toggle.addEventListener('click',()=>{
      if(v.paused){if(v.ended||shown===n-1)v.currentTime=0;pending=null;v.play().catch(e=>{if(e.name!=='AbortError'&&v.error)offline();});}
      else v.pause();
    });
    $(root,'.test-prev').addEventListener('click',()=>seek(shown-1));
    $(root,'.test-next').addEventListener('click',()=>seek(shown+1));
    time.addEventListener('input',()=>seek(Number(time.value)));
    cut.addEventListener('input',divide);
    marks.forEach(btn=>btn.addEventListener('click',()=>{
      cut.value=btn.dataset.cut;divide();seek(Number(btn.dataset.frame));
      if(screen.getBoundingClientRect().bottom<85)screen.scrollIntoView({block:'center',behavior:'instant'});
    }));
    poster.onload=divide;poster.src='assets/film/retake.webp';divide();display(0);
    return ()=>{alive=false;v.pause();cancelAnimationFrame(loop);poster.onload=null;};
  }
  function fieldNotes(header){
    const record=window.DEREK_ARCHIVE.find(item=>item.id==='winter-summer');
    const root=el('section','field-study');
    root.setAttribute('aria-label','图像、视频与制作时间的三个问题');
    root.innerHTML=`
      <div class="field-bar" role="group" aria-label="选择一个问题">
        <button type="button" aria-pressed="true"><i>01</i>听懂需求</button>
        <button type="button" aria-pressed="false"><i>02</i>局部修改</button>
        <button type="button" aria-pressed="false"><i>03</i>交付时间</button>
      </div>
      <div class="field-image">
        <div class="twin">
          <div class="twin-prints"></div>
          <div class="twin-numbers" role="group" aria-label="查看同一问题下的其他候选图"><span>候选图</span></div>
        </div>
        <div class="field-copy">
          <p class="eyebrow" lang="en">Image</p>
          <h2>瓶里是冬天，<br>瓶外是夏天。</h2>
          <p>我给两款绘图工具出了同一道题。玻璃瓶里要有积雪的森林，瓶外要有夏天的海滩。你会把哪一张交给编辑？</p>
          <p>有的图画出了雪，却把雪铺到了瓶子外面。有的画出了海滩，却丢了森林。换一组看看，哪张既画对了季节，又放对了位置？</p>
          <p class="method-note">图像来自我在知乎公开的两组结果，各四张，按原顺序对照。它们记录了当时的表现，不能用来给今天的模型排名。</p>
        </div>
      </div>
      <div class="field-motion" hidden><div class="motion-anchor"></div></div>
      <div class="field-cost" hidden>
        <div class="time-ledger">
          <p>交付一条可用镜头，预计用时</p>
          <output aria-live="polite"></output>
          <div class="time-length" aria-hidden="true"><i></i><i></i><i></i></div>
          <div class="time-inputs"></div>
          <div class="ledger-note">示例数值，可拖动修改。按顺序逐轮处理，未计入并行工作和排队等待。<button type="button">恢复示例</button></div>
        </div>
        <div class="field-copy"><p class="eyebrow" lang="en">Production</p>
          <h2>生成两分钟，<br>交付要多久？</h2>
          <p>同一段片子，我会留下每轮生成的版本，把等结果、挑素材、修画面的时间分开记。这样就知道，下一次该先改提示词，还是直接动手剪。</p>
          <p>试着把每轮生成时间减半，再把重试次数减半。哪一个对你的项目更有用？</p>
          <p class="method-note">给研究团队的建议是，换一组素材再做一遍。比较达到同一交付标准所需的总时间，同时保留没被用上的版本。</p>
        </div>
      </div>`;
    header.after(root);
    const pair=$(root,'.twin-prints'),nums=$(root,'.twin-numbers');
    const items=record.comparison.map((item,i)=>{
      const fig=el('figure','print-pair'),crop=el('div','bottle-crop'),pic=el('img','');
      pic.src=item.image;pic.width=item.width;pic.height=item.height;pic.alt=item.alt;
      crop.append(pic);fig.append(crop,el('figcaption','',item.label));pair.append(fig);return pic;
    });
    const notes=$(root,'.field-image .field-copy');
    notes.append(href(record.url,'知乎 · 当时的完整回答'));
    const picks=Array.from({length:4},(_,i)=>{
      const b=el('button','',two(i+1));b.type='button';b.setAttribute('aria-label','第 '+(i+1)+' 组候选图');
      nums.append(b);b.addEventListener('click',()=>pick(i));return b;
    });
    function pick(n){
      items[0].style.transform='translate('+(-(n%2)*50)+'%,'+(-Math.floor(n/2)*50)+'%)';
      items[1].style.transform='translate('+(-25*n)+'%,0)';
      items.forEach((im,i)=>{im.alt=record.comparison[i].label+'，第 '+(n+1)+' 张。'+[
        ['雪地和林木延伸到圆瓶外。','玻璃球边有树和沙滩，近处可见雪。','瓶内是雪中小屋，瓶外也有白雪。','内外都是冬季景物。'],
        ['长颈瓶内有一棵橙色的树。','瓶里是小屋和松树，瓶外是桌面。','瓶中有蓝天、树与石子。','瓶内有红叶和松树，瓶外有水面。']
      ][i][n];});
      picks.forEach((button,k)=>button.setAttribute('aria-pressed',String(k===n)));
    }
    pick(1);
    const fieldTime=$(root,'.time-inputs'),out=$(root,'output'),lines=[...root.querySelectorAll('.time-length i')];
    const settings=[['生成轮数',4,1,18,'轮'],['每轮生成',2,1,20,'分钟'],['每轮挑选',3,0,20,'分钟'],['最后修补',25,0,120,'分钟']];
    const sliders=settings.map(([label,value,min,max,unit])=>{
      const row=el('label',''),s=el('input',''),v=el('b','');
      s.type='range';s.min=min;s.max=max;s.value=value;s.setAttribute('aria-label',label);
      row.append(el('span','',label),s,v);fieldTime.append(row);
      s.addEventListener('input',update);return {s,v,value,unit};
    });
    function update(){
      const [n,g,r,f]=sliders.map(({s,v,unit})=>{
        v.textContent=s.value+' '+unit;s.setAttribute('aria-valuetext',v.textContent);return +s.value;
      });
      const total=(g+r)*n+f;
      out.replaceChildren(el('strong','',String(total)),document.createTextNode(' 分钟'));
      [g*n,r*n,f].forEach((val,i)=>{lines[i].style.width=100*val/total+'%';});
      out.setAttribute('aria-label','共 '+total+' 分钟，生成 '+g*n+' 分钟，挑选 '+r*n+' 分钟，修补 '+f+' 分钟');
    }
    $(root,'.ledger-note button').onclick=()=>{sliders.forEach(item=>item.s.value=item.value);update();};update();
    const tabs=[...root.querySelectorAll('.field-bar button')],panels=[...root.children].slice(1);
    let dispose;
    tabs.forEach((tab,i)=>tab.addEventListener('click',()=>{
      if(tab.getAttribute('aria-pressed')==='true')return;
      if(i===1&&!dispose)dispose=compare($(root,'.motion-anchor'));
      if(i!==1)$(root,'.field-motion video')?.pause();
      tabs.forEach((button,k)=>{button.setAttribute('aria-pressed',String(k===i));panels[k].hidden=i!==k;});
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.documentElement.classList.contains('motion-paused'))panels[i].animate?.([{opacity:.25,transform:'translateY(10px)'},{opacity:1,transform:'translateY(0)'}],{duration:380,easing:'cubic-bezier(.2,.8,.2,1)'});
    }));
    return ()=>dispose?.();
  }
  let release;
  function guide(header,id){
    if(id==='visual-ai')release=fieldNotes(header);
    else if(id==='studio')relatedStudio(header);
  }
  function leave(){
    release?.();release=null;pauseAll();
    document.querySelectorAll('#page-view video').forEach(v=>{v.removeAttribute('src');v.load();});
  }
  window.DerekStudio={screening,media,guide,leave};
})();

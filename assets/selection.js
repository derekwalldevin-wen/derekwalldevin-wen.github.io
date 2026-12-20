(() => {
 const esc=v=>String(v||'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
 const ext='target="_blank" rel="noopener noreferrer"';
 const groups={zh:window.ZH_SELECTION||[],x:window.X_SELECTION||[]};
 const picks=['3427415293','2037587850343003419','2118217827832500389','2112174492986532000'];
 function row(entry,key){
   const id=key==='x' && entry.url.split('/status/')[1];
   const prompt=id?'<a class="desk-source" '+ext+' href="https://derekwalldevin-wen.github.io/derek-prompts/#'+esc(id)+'">图例与完整提示词 ↗</a>':'';
   return '<article class="desk-row"><small>'+(key==='zh'?'知乎':'X')+'　'+esc(entry.date)+'</small><div><h3><a '+ext+' href="'+esc(entry.url)+'">'+esc(entry.title)+' ↗</a></h3><p>'+esc(entry.why)+'</p>'+prompt+(entry.metric?'<small>'+esc(entry.metric)+' · 2026.10.09 统计</small>':'')+'</div></article>';
 }
 const print='<a class="desk-print" href="#works/paper-and-ink"><img loading="lazy" src="assets/works/negative.webp" alt="正负形海报，留白形成鸽子"><span>每日一词　/　看图与提示词 ↗</span></a>';
 function read(page,key){
   if(!groups[key])key='zh';
   page.innerHTML='<a class="text-link" href="#journal">← 观点与访谈</a><div class="section-head"><div><p class="eyebrow">Field Notes</p><h1>创作方法</h1></div></div><div class="desk-layout">'+print+'<div><div class="desk-nav">'+[['zh','知乎精选'],['x','X · 每日一词与手记']].map(([k,name])=>'<a '+(key===k?'aria-current="page"':'')+' href="#journal/reading/'+k+'">'+name+'</a>').join('')+'</div>'+groups[key].map(e=>row(e,key)).join('')+'</div></div>';
   return '创作方法';
 }
 function home(heading){
   const games=['river','wenjian','stack-rally'].map(id=>window.DEREK_WORKS.find(w=>w.id===id&&!w.hidden)).filter(Boolean);
   document.getElementById('playroom').innerHTML=heading('Playable Worlds','游戏与交互','works','作品目录')+'<div class="desk-games">'+games.map(w=>{
     const play='<a class="text-link" '+ext+' href="'+esc(w.url)+'">'+esc(w.linkLabel||'在线试玩')+' ↗</a>';
     const actions=w.id==='river'
       ? '<div class="work-actions">'+play+'<a class="text-link" href="#works/river">看实录 · 96 秒 ↗</a></div>'
       : play;
     return '<article><a href="#works/'+w.id+'"><img loading="lazy" src="'+esc(w.image)+'" alt="'+esc(w.alt)+'"><h3>'+esc(w.title)+'</h3></a><p>'+esc(w.summary)+'</p>'+actions+'</article>';
   }).join('')+'</div>';
   document.getElementById('readings').innerHTML=heading('Field Notes','创作方法','journal/reading','全部精选')+'<div class="desk-layout">'+print+'<div>'+['zh','x'].map(k=>groups[k].filter(e=>picks.some(id=>e.url.endsWith(id))).map(e=>row(e,k)).join('')).join('')+'<div class="desk-nav"><a href="#journal/reading/zh">更多知乎回答 →</a><a href="#journal/reading/x">更多 X 手记 →</a></div></div></div>';
 }
 window.SelectionDesk={read,home};
})();

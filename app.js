(() => {
  'use strict';
  const works = window.DEREK_WORKS.filter(work => !work.hidden).sort((a,b) => Number(b.id === 'heaven') - Number(a.id === 'heaven'));
  const resume = '<a class="text-link" href="assets/Derek-Wen-AI-Profile.pdf" download="德里克文-代表作品与荣誉.pdf">一页简历 PDF ↓</a>';
  const archive = window.DEREK_ARCHIVE;
  const guides = window.DEREK_GUIDES || [];
  const profile = window.DEREK_PROFILE;
  const invitation = window.DEREK_INVITATION;
  const main = document.querySelector('main');
  const home = document.querySelector('#home-view');
  const page = document.querySelector('#page-view');
  const sections = {
    home: ['首页', 'CREATIVE ARCHIVE'],
    works: ['作品', 'Selected Works'],
    journal: ['观点与访谈', 'Perspectives'],
    press: ['媒体报道', 'In the Press'],
    about: ['关于我', profile.englishName]
  };
  let current;
  let currentMotion;
  let currentWork;
  let nextDetailReturn;
  let detailReturn;
  const memory = new Map();
  const storagePrefix = 'derek.archive.' + location.pathname + '.';
  function recall(key) {
    if (memory.has(key)) return memory.get(key);
    try { return sessionStorage.getItem(storagePrefix + key); } catch { return null; }
  }
  function remember(key, value) {
    memory.set(key, value);
    try { sessionStorage.setItem(storagePrefix + key, value); } catch { /* In-memory navigation still works. */ }
  }
  function saveListEntry(snapshot) {
    try { history.replaceState({...history.state, derekWorkList: snapshot}, ''); } catch { /* The detail also carries its return state in memory. */ }
  }
  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[ch]);
  const arrow = '<span aria-hidden="true" class="arrow">↗</span>';
  const interviewGuideLink = guides.some(guide => guide.id === 'interviews')
    ? '<p class="interview-guide-link"><a class="text-link" href="#journal/interviews">阅读采访与代表回答 <span aria-hidden="true">→</span></a></p>'
    : '';
  const external = 'target="_blank" rel="noopener noreferrer"';
  const workKey = work => work.id || work.title;
  const safeDecode = value => { try { return decodeURIComponent(value); } catch { return ''; } };

  function sectionHead(key, labels = sections[key]) {
    const [title, english] = labels;
    return '<div class="section-head"><div><div class="section-kicker"><i></i>' + english +
      '</div><h1>' + title + '</h1></div></div>';
  }

  function workCard(work, index) {
    return '<a class="work-card" data-work="' + escapeHTML(work.id || '') + '" href="#works/' + escapeHTML(encodeURIComponent(workKey(work))) + '">' +
      '<span class="work-still"><img class="portfolio-thumb" loading="' + (index < 3 ? 'eager' : 'lazy') + '" src="' + escapeHTML(work.image) + '" alt="">' +
      (work.clip ? '<em aria-label="片长">' + escapeHTML(work.duration) + '</em>' : '') + '</span>' +
      '<div class="portfolio-row-title"><h2>' + escapeHTML(work.title) + '</h2>' +
      (work.credit ? '<span>' + escapeHTML(work.credit) + '</span>' : '') +
      '<p>' + escapeHTML(work.summary) + '</p></div>' +
      '<span class="portfolio-medium">' + escapeHTML(work.medium || work.category) + '</span>' + arrow + '</a>';
  }

  function workIndex(snapshot) {
    page.innerHTML = sectionHead('works') + '<div class="filters" role="group" aria-label="按作品类型筛选"></div><div class="portfolio-index"></div>';
    const filters = page.querySelector('.filters');
    const grid = page.querySelector('.portfolio-index');
    const categories = ['全部', ...new Set(works.map(work => work.category))];
    const initial = snapshot?.category || recall('category');
    let category = categories.includes(initial) ? initial : '全部';
    filters.innerHTML = categories.map(name => '<button type="button">' + escapeHTML(name) + '</button>').join('');
    function render() {
      filters.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', button.textContent === category));
      grid.innerHTML = works.filter(work => category === '全部' || work.category === category).map(workCard).join('');
      remember('category', category);
    }
    filters.addEventListener('click', event => {
      const selected = event.target.closest('button');
      if (!selected) return;
      category = selected.textContent;
      render();
      saveListEntry({category, scrollY: window.scrollY});
    });
    grid.addEventListener('click', event => {
      const card = event.target.closest('.work-card');
      if (!card || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      nextDetailReturn = {category, scrollY: window.scrollY, cardHash: card.hash};
      saveListEntry(nextDetailReturn);
    });
    render();
  }

  function workDetail(work) {
    const facts = (work.facts || []).map(fact => '<div><dt>' + escapeHTML(fact.label) + '</dt><dd>' + escapeHTML(fact.value) + '</dd></div>').join('');
    const links = [
      {url: work.videoUrl, label: work.videoLabel || '观看短片'},
      {url: work.url, label: work.linkLabel || '查看作品来源'},
      ...(work.references || [])
    ].filter(link => link.url).map((link, index) =>
      '<a class="' + (index === 0 ? 'primary' : 'text-link') + '" ' + (link.url.startsWith('#') ? '' : external) + ' href="' +
      escapeHTML(link.url) + '">' + escapeHTML(link.label) + ' ' + arrow + '</a>').join('');
    const caption = work.caption || work.source;
    page.innerHTML = '<a class="text-link" href="#works">← 返回作品目录</a><article class="detail portfolio-detail" data-work="' + escapeHTML(work.id || '') + '">' +
      '<header class="portfolio-heading"><h1>' + escapeHTML(work.title) + '</h1><div class="portfolio-byline"><span>' +
      escapeHTML(work.medium || work.category) + '</span>' + (work.credit ? '<span class="portfolio-credit">' + escapeHTML(work.credit) + '</span>' : '') + '</div></header>' +
      '<div class="portfolio-spread"><figure><img src="' + escapeHTML(work.detailImage || work.image) + '" alt="' +
      escapeHTML(work.detailAlt || work.alt) + '">' + (caption ? '<figcaption>' + escapeHTML(caption) + '</figcaption>' : '') + '</figure>' +
      '<div class="portfolio-notes"><h2>作品说明</h2><p>' + escapeHTML(work.body || work.summary) + '</p>' +
      (facts ? '<dl class="portfolio-facts">' + facts + '</dl>' : '') +
      (links ? '<div class="work-actions">' + links + '</div>' : '') + '</div></div></article>';
    window.DerekStudio?.media(page.querySelector('.portfolio-spread figure'), work);
  }

  function entryRow(item) {
    const originalTitle = item.originalTitle
      ? '<p class="entry-original-title">原题《' + escapeHTML(item.originalTitle) + '》</p>'
      : '';
    const primary = '<a class="entry" ' + external + ' href="' + escapeHTML(item.url) + '">' +
      '<div class="entry-meta"><time>' + escapeHTML(item.date) + '</time><span>' + escapeHTML(item.source) + '</span></div>' +
      '<div><h2>' + escapeHTML(item.title) + '</h2>' + originalTitle + '<p>' + escapeHTML(item.summary) + '</p></div>' + arrow + '</a>';
    const related = (item.related || []).filter(link => link.label && /^https?:\/\//i.test(link.url)).map(link =>
      '<a ' + external + ' href="' + escapeHTML(link.url) + '">' + escapeHTML(link.label) + ' ' + arrow + '</a>').join('');
    if (!related) return primary;
    return '<div class="entry-group">' + primary + '<div class="bio-sources entry-related">' + related + '</div></div>';
  }

  function entriesFor(key) {
    const visible = archive.filter(item => !item.hidden && item.type === key).sort((a,b) => b.date.localeCompare(a.date));
    if (key !== 'journal') return visible;
    const interviews = guides.find(guide => guide.id === 'interviews')?.entries || [];
    return [...new Set([...interviews.map(id => archive.find(item => item.id === id && !item.hidden)).filter(Boolean), ...visible])];
  }

  function guideLinks() {
    if (!guides.length) return '';
    const links = guides.map(guide =>
      '<li><a href="#journal/' + escapeHTML(encodeURIComponent(guide.id)) + '"><small>' +
      escapeHTML(guide.audience) + '</small><strong>' + escapeHTML(guide.title) +
      '</strong><span aria-hidden="true">→</span></a></li>'
    ).join('');
    return '<section class="observation-guides" aria-label="精选专题"><h2>精选专题</h2><ul>' + links + '</ul></section>';
  }

  function journalGuide(guide) {
    const entries = guide.entries.map(id => archive.find(item => item.id === id && !item.hidden)).filter(Boolean);
    page.innerHTML = '<a class="text-link" href="#journal">← 返回观点与访谈</a><article class="journal-guide">' +
      '<header><div class="section-kicker" lang="en"><i></i>In Focus</div><h1>' + escapeHTML(guide.title) +
      '</h1><p class="guide-audience">' + escapeHTML(guide.audience) + '</p><p class="guide-intro">' + escapeHTML(guide.intro) +
      '</p></header><div class="entry-list">' + entries.map(entryRow).join('') + '</div>' +
      '<div class="work-actions"><a class="primary" href="#about/invite">采访与分享 ' + arrow + '</a></div></article>';
    window.DerekStudio?.guide(page.querySelector('.journal-guide > header'), guide.id);
    if (guide.id === 'visual-ai') {
      const list = page.querySelector('.journal-guide > .entry-list');
      list.insertAdjacentHTML('beforebegin', '<div class="dispatch-slot" data-dispatch="study"></div><h2 class="archive-heading">从采访和手记继续读</h2>');
    }
  }

  function archiveIndex(key) {
    const entries = entriesFor(key);
    const readingIndex = key === 'journal' ? [window.ZH_SELECTION,window.X_SELECTION].flatMap((list,i)=>
      list.map(e=>({title:e.title,source:i?'X · 创作手记':'知乎 · 创作方法',summary:e.why,date:e.date,url:e.url}))) : [];
    const isJournal = key === 'journal';
    const homeLink = isJournal ? '' : '<a class="text-link editorial-back" href="#about">← 返回关于我</a>';
    const introduction = isJournal ? '<a class="text-link" href="#journal/reading">知乎与 X · 每日一词和创作方法 ↗</a>' + guideLinks() + '<div class="dispatch-slot" data-dispatch="journal"></div><h2 class="archive-heading">精选访谈与创作手记</h2>' : interviewGuideLink;
    page.innerHTML = homeLink + sectionHead(key) + introduction +
      '<div class="archive-tools"><label>检索本栏 <input type="search" placeholder="标题、平台或关键词"></label><span class="result-count" aria-live="polite"></span></div><div class="entry-list"></div>';
    const input = page.querySelector('input');
    input.value = recall('query.' + key) || '';
    const render = () => {
      const query = input.value.trim().toLocaleLowerCase();
      const matches = (query ? entries.concat(readingIndex) : entries).filter(item => [item.title, item.originalTitle, item.source, item.summary, item.date].join(' ').toLocaleLowerCase().includes(query));
      page.querySelector('.result-count').textContent = matches.length + ' 条记录';
      page.querySelector('.entry-list').innerHTML = matches.length ? matches.map(entryRow).join('') : '<p>没有找到符合这个关键词的记录。</p>';
    };
    input.addEventListener('input', () => {
      remember('query.' + key, input.value);
      render();
    });
    render();
  }

  function dispatchIndex(filter) {
    const columns = window.DEREK_DISPATCHES;
    const active = columns.find(item => item.id === filter) || columns[2];
    const options = columns.map(item =>
      '<a href="#journal/dispatches/' + item.id + '"' + (active === item ? ' aria-current="page"' : '') + '>' + escapeHTML(item.label) + '</a>').join('');
    const items = active.items.map(item => entryRow({
      title:item.title, source:item.date ? '微博 · AIGC 日报' : active.label, date:item.date || '',
      summary:item.detail, url:item.url
    })).join('');
    page.innerHTML = '<a class="text-link" href="#journal">← 返回观点与访谈</a>' + sectionHead('journal', ['创作与更新', active.tag]) +
      '<div class="dispatch-options" aria-label="栏目">' + options + '</div><div class="entry-list">' + items +
      '</div><div class="work-actions dispatch-more"><a class="text-link" ' + ((active.channel || active.home).startsWith('#') ? '' : external) +
      ' href="' + escapeHTML(active.channel || active.home) + '">' + escapeHTML(active.more) + ' ' + arrow + '</a></div>';
    return active.label;
  }

  const socialLinks = profile.socials.map(item => '<a ' + external + ' href="' + escapeHTML(item.url) + '">' + escapeHTML(item.name) + ' ↗</a>').join('');
  function invitationPage() {
    const email = escapeHTML(invitation.email);
    const topics = invitation.topics.map(topic => {
      const examples = (topic.examples || []).map(example =>
        '<a href="' + escapeHTML(example.href) + '" ' + (example.href.startsWith('#') ? '' : external) + '>' +
        escapeHTML(example.label) + ' ' + arrow + '</a>').join('');
      return '<article class="invite-session"><p class="session-audience">' + escapeHTML(topic.audience) +
        '</p><div><h2>' + escapeHTML(topic.title) + '</h2><p class="session-summary">' + escapeHTML(topic.summary) +
        '</p><div class="bio-sources">' + examples + '</div></div></article>';
    }).join('');
    page.innerHTML = sectionHead('about', ['采访与分享', 'Interviews & Talks']) +
      '<div class="invite-sessions">' + topics + '</div>' + interviewGuideLink +
      '<div class="invite-followup"><section class="invite-contact"><h2>邀请德里克文</h2><p>采访或活动邀约，请告诉我选题、听众和预计时间。</p>' +
      '<h3>商务邮箱</h3><a id="invite-email" class="email-address" href="mailto:' + email + '">' + email + '</a>' +
      '<div class="copy-row"><button type="button" data-copy="invite-email">复制邮箱</button><span role="status"></span></div>' +
      '<h3>也可以通过这些平台联系</h3><div class="socials">' + socialLinks + '</div></section>' +
      '<section class="speaker-bio"><h2>主持人介绍词</h2><p id="speaker-bio">' + escapeHTML(invitation.pressBio) + '</p>' +
      '<div class="copy-row"><button type="button" data-copy="speaker-bio">复制介绍词</button><span role="status"></span></div>' +
      '<div class="speaker-links">' + resume + '<a class="text-link" href="assets/derek-wen-speaker.pdf" download="德里克文-采访与分享.pdf">下载嘉宾资料 · PDF <span aria-hidden="true">↓</span></a>' +
      '<a class="text-link" href="#about">查看完整履历 ' + arrow + '</a></div></section></div>';
    page.querySelectorAll('[data-copy]').forEach(button => button.addEventListener('click', copyText));
  }

  async function copyText(event) {
    const button = event.currentTarget;
    const source = document.getElementById(button.dataset.copy);
    const status = button.nextElementSibling;
    try {
      await navigator.clipboard.writeText(source.textContent);
      status.textContent = '已复制';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(source);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = '已选中文字，可使用系统复制。';
    }
  }

  function about() {
    const resources = (profile.resources || []).filter(item => item.label && /^(?:https?:\/\/|#)/i.test(item.url)).map(item =>
      '<a ' + (item.url.startsWith('#') ? '' : external) + ' href="' + escapeHTML(item.url) + '">' + escapeHTML(item.label) + ' ' + arrow + '</a>').join('');
    const evidence = entriesFor('press').filter(item => item.profileLabel).map(item =>
      '<li><a ' + external + ' href="' + escapeHTML(item.url) + '"><time>' + escapeHTML(item.date) +
      '</time><span>' + escapeHTML(item.profileLabel) + '</span>' + arrow + '</a></li>').join('');
    const publications = archive.filter(item => item.kind === 'book');
    const books = publications.map(item =>
      '<li><a ' + external + ' href="' + escapeHTML(item.url) + '"><small>' + escapeHTML(item.source) +
      '</small><strong>' + escapeHTML(item.title) + ' ↗</strong></a></li>').join('');
    const honors = profile.honors.map(item => '<li><time>' + escapeHTML(item.year) + '</time><div><strong>' +
      (item.url ? '<a ' + external + ' href="' + escapeHTML(item.url) + '">' + escapeHTML(item.title) + ' ↗</a>' : escapeHTML(item.title)) +
      '</strong><small>' + escapeHTML(item.detail) + '</small></div></li>').join('');
    const film = works.find(item => item.title === profile.filmTitle);
    const filmLink = film ? '<a class="text-link" href="#works/' + escapeHTML(encodeURIComponent(workKey(film))) + '">查看《' +
      escapeHTML(film.title) + '》 ' + arrow + '</a>' : '';
    const character = profile.character;
    const short = works.find(item => item.id === character.work);
    const dove = '<a class="about-dove" href="#works' + (film ? '/' + encodeURIComponent(workKey(film)) : '') + '" aria-label="《花满渚》白鸽镜头的创作故事">' +
      '<img src="assets/art/flight.webp" width="1536" height="1024" fetchpriority="high" alt="一只白鸽从层叠的白纸与朱红纸带中飞出">' +
      '<span class="dove-credit">《花满渚》<i></i>白鸽的诞生 ' + arrow + '</span></a>';
    page.innerHTML = '<div class="about-layout portrait-spread profile-opening">' +
      '<div class="about-text"><div class="section-kicker" lang="en"><i></i>' + escapeHTML(profile.englishName) + '</div><h1>' + escapeHTML(profile.name) +
      '<img src="assets/wen-seal.svg" class="name-seal" width="38" height="42" alt=""></h1><strong>' + escapeHTML(profile.role) +
      '</strong><p>' + escapeHTML(profile.biography) + '</p><p>' + escapeHTML(profile.practice) +
      '</p><div class="work-actions"><a class="primary" href="#about/invite">采访与分享 ' + arrow +
      '</a>' + resume + '<a class="text-link" href="#journal/interviews">阅读采访 ' + arrow + '</a></div></div>' + dove + '</div>' +
      '<div class="profile-record profile-history"><section><h2>创作履历</h2><p>' +
      escapeHTML(profile.credentials) + '</p><p>' + escapeHTML(profile.film) + '</p>' + filmLink +
      '<details class="profile-drawer"><summary>出版图书<span>' + publications.length + ' 部</span></summary>' +
      '<ul class="book-list">' + books + '</ul></details>' +
      '<details class="profile-drawer"><summary>代表作品荣誉<span>' + profile.honors.length + ' 项</span></summary>' +
      '<ul class="honor-list">' + honors + '</ul></details></section>' +
      '<section><h2>媒体报道与公开记录</h2><ul class="profile-evidence">' + evidence + '</ul>' +
      '<a class="text-link" href="#press">全部媒体报道 ' + arrow + '</a></section></div>' +
      (resources ? '<section class="speaker-bio"><h2>公开创作资料</h2><div class="bio-sources">' + resources + '</div></section>' : '') +
      '<section id="personal-ip" class="portrait-spread ip-chapter" aria-labelledby="ip-title" tabindex="-1">' +
      '<div class="ip-story"><p class="ip-label"><i></i>个人 IP</p><h2 id="ip-title">' + escapeHTML(character.name) + '</h2>' +
      '<p>' + escapeHTML(character.introduction) + '</p><p>' + escapeHTML(character.story) + '</p>' +
      (short ? '<a class="text-link" href="#works/' + encodeURIComponent(workKey(short)) + '">观看动画片段 ' + arrow + '</a>' : '') +
      '<p><a class="text-link" '+external+' href="https://www.zhihu.com/answer/2084719919720093340">知乎手记 · 把个人 IP 做进游戏 ↗</a></p>' +
      '</div><div class="about-portrait"></div></section>';
    window.DerekGuest?.mountWhenVisible(page.querySelector('#personal-ip .about-portrait'));
  }

  function route() {
    window.DerekAtelier?.leavePage();
    window.DerekGuest?.unmount();
    window.DerekStudio?.leave();
    const fragment = location.hash.slice(1);
    const [requested, id, category] = fragment.split('/');
    let dispatchTitle;
    const key = Object.hasOwn(sections, requested) ? requested : 'home';
    const isInvitation = key === 'about' && id === 'invite';
    const work = key === 'works' && id ? window.DEREK_WORKS.find(item => workKey(item) === safeDecode(id)) : null;
    const guide = key === 'journal' && id ? guides.find(item => item.id === safeDecode(id)) : null;
    const hadRoute = Boolean(current);
    // A list entry remembers the exact card that launched a detail. Copy that
    // snapshot onto the detail entry so an explicit return also survives reload.
    const entry = history.state?.derekWorkList;
    const listReturn = key === 'works' && !work ? (entry || detailReturn) : null;
    if (work) {
      detailReturn = nextDetailReturn?.cardHash === location.hash ? nextDetailReturn : entry;
      if (detailReturn) saveListEntry(detailReturn);
    } else {
      detailReturn = null;
    }
    nextDetailReturn = null;
    const motion = isInvitation ? 'press' : key;
    if (currentMotion && currentMotion !== motion) window.DerekMotion?.transition(currentMotion, motion);
    currentMotion = motion;
    current = key;
    currentWork = work;
    home.hidden = key !== 'home';
    page.hidden = key === 'home';
    if (work) workDetail(work);
    else if (key === 'works') workIndex(listReturn);
    else if (isInvitation) invitationPage();
    else if (key === 'about') about();
    else if (key === 'journal' && id === 'reading') dispatchTitle = window.SelectionDesk.read(page,category);
    else if (key === 'journal' && id === 'dispatches') dispatchTitle = dispatchIndex(category);
    else if (guide) journalGuide(guide);
    else if (key !== 'home') archiveIndex(key);
    window.DerekAtelier?.enterPage(key, page, fragment);
    const activeNav = isInvitation ? 'invite' : key === 'press' ? 'about' : requested === 'atelier' ? 'atelier' : key;
    const englishSection = ({works:'work',atelier:'atelier',journal:'journal',about:'about',invite:'contact'})[activeNav];
    document.querySelector('.lang-switch').href = (location.protocol === 'file:' ? 'en/index.html' : 'en/') + (englishSection ? '#' + englishSection : '');
    document.querySelectorAll('[data-nav]').forEach(link => {
      if (link.dataset.nav === activeNav) link.setAttribute('aria-current', key === 'press' ? 'location' : 'page');
      else link.removeAttribute('aria-current');
    });
    const title = isInvitation ? '采访与分享' : dispatchTitle || sections[key][0];
    const isIP = key === 'about' && id === 'ip';
    const author = profile.name + ' ' + profile.englishName;
    document.title = requested === 'atelier' ? '一纸成形 · ' + author : key === 'home' ? author + ' · AI 视觉创作者' :
      (isIP ? '个人 IP · ' + profile.character.name : work?.title || guide?.title || title) + ' · ' + author;
    if (isIP) {
      const ip = document.getElementById('personal-ip');
      ip.focus({preventScroll:true});
      ip.scrollIntoView({behavior:'instant', block:'start'});
    } else if (listReturn) {
      const card = Array.from(page.querySelectorAll('.work-card')).find(link => link.hash === listReturn.cardHash);
      if (hadRoute) (card || main).focus({preventScroll:true});
      window.scrollTo(0, listReturn.scrollY || 0);
      saveListEntry(listReturn);
    } else if (fragment === 'playroom' || fragment === 'readings' || fragment === 'selected' || fragment === 'screening' || fragment === 'atelier') {
      const anchor = document.getElementById(fragment);
      anchor.focus({preventScroll:true});
      anchor.scrollIntoView({behavior: 'instant'});
    } else if (hadRoute) {
      main.focus({preventScroll:true});
      window.scrollTo(0,0);
    }
  }

  function renderHomepage() {
    function heading(english, title, hash, label) {
      return '<div class="spread-heading"><div><p class="eyebrow" lang="en">' + english +
        '</p><h2>' + title + '</h2></div><a class="text-link" href="#' + hash + '">' + label + ' ' + arrow + '</a></div>';
    }
    const voices = profile.homepage.interviews.map(id => archive.find(item => item.id === id && !item.hidden)).filter(Boolean);
    document.getElementById('voices').innerHTML = heading('In Conversation', '媒体访谈', 'journal/interviews', '更多访谈') +
      voices.map((item, index) => '<a class="voice" ' + external + ' href="' + escapeHTML(item.url) +
        '"><i aria-hidden="true">0' + (index+1) + '</i><small>' + escapeHTML(item.source.split(' · ')[0]) +
        '<time>' + escapeHTML(item.date.replaceAll('-', ' . ')) + '</time></small><h3>' +
        escapeHTML(item.title) + '</h3>' + arrow + '</a>').join('');
    document.getElementById('voices').insertAdjacentHTML('beforeend',
      '<div class="test-link"><span>AI 工具实测</span><a class="text-link" href="#journal/visual-ai">从第一稿到交付，哪些时间真的省下来了？ ' + arrow + '</a></div>');
    window.SelectionDesk.home(heading);
    window.DerekStudio?.screening(document.getElementById('screening'));
    document.getElementById('footer-social').innerHTML = socialLinks;
  }
  renderHomepage();
  // Keep the skip link in the current section, including inside a deep-linked work.
  document.querySelector('.skip').addEventListener('click', event => { event.preventDefault(); main.focus(); main.scrollIntoView(); });
  // Clicking the home brand a second time has no hashchange event.
  document.querySelectorAll('a[href="#home"]').forEach(link => link.addEventListener('click', event => {
    if (location.hash !== '#home' || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    window.scrollTo(0,0);
    if (event.detail === 0) main.focus({preventScroll:true});
  }));
  window.addEventListener('pagehide', () => {
    if (current !== 'works' || currentWork) return;
    const previous = history.state?.derekWorkList;
    saveListEntry({...previous, category: recall('category'), scrollY: window.scrollY});
  });
  window.addEventListener('hashchange', route);
  route();
})();

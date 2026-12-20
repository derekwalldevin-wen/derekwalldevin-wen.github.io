// 从上往下展示。每条的 url 是作品或原帖，可用 #works/... 这样的站内入口。
// 加新一期只需在对应 items 的最前面加一项。滚动条、选辑页和原文链接共用这份清单。
window.DEREK_DISPATCHES = [
  {
    id:'code', label:'GitHub 仓库', tag:'Open Source',
    home:'https://github.com/derekwalldevin-wen?tab=repositories', more:'去 GitHub 看全部仓库',
    items:[
      {title:'视觉创作工作流', detail:'海报和插图是怎么做出来的？从图廊挑一张，跟着创作说明动手试。', url:'https://github.com/derekwalldevin-wen/Derekwen-aigc-visual-skills'},
      {title:'纸境 · 立体剪纸工坊', detail:'把照片里的远山和近景分成几层，看看一张平面照片怎样变成纸雕。', url:'https://github.com/derekwalldevin-wen/paperland'},
      {title:'问剑 · 网页试玩', detail:'我用 AI 辅助编程做的武侠游戏，仓库里有面向玩家的试玩入口。', url:'https://github.com/derekwalldevin-wen/wenjian-play'},
      {title:'原创提示词库', detail:'按主题和工具整理公开的图像、视频提示词，保留每条作品的原始出处。', url:'https://github.com/derekwalldevin-wen/derek-prompts'}
    ]
  },
  {
    id:'word', label:'每日一词', tag:'Visual Prompts',
    home:'#journal/reading/x', more:'阅读每日一词与创作手记',
    items:[
      {title:'正负形 · 留白成鸽', detail:'不画白鸽，画四周的叶子。叶片之间的空白，刚好拼成一对翅膀。',url:'https://derekwalldevin-wen.github.io/derek-prompts/#2105877803082317921'},
      {title:'碎石成景', detail:'保留一张生活照的构图，把人物和背景重新铺成一块块手切彩石。',url:'https://weibo.com/2/detail/5372745529427844'},
      {title:'影子剧场双生', detail:'人物保持原样，影子换成另一种身份。一张照片里可以有两个故事。',url:'https://weibo.com/2/detail/5344820915865909'},
      {title:'立边衍纸 · 风的形状', detail:'让卷发变成立着的纸条，每一道弯折都在下一层纸上投出影子。',url:'https://derekwalldevin-wen.github.io/derek-prompts/#2110593317914452410'}
    ]
  },
  {
    id:'news', label:'AI 新闻', tag:'AIGC Daily',
    home:'#journal/dispatches/news', more:'去微博看我的更新', channel:'https://weibo.com/u/7905315703',
    items:[
      {date:'2026-12-13',title:'数字人与音乐生成',detail:'这一期写到了实时数字人、视频理解与音乐生成。本站白鸽短片的配乐，就用到了其中的 ACE Music。',url:'https://weibo.com/2/detail/5375572637384982'},
      {date:'2026-12-12',title:'音视频理解与长镜头',detail:'从模型读懂声音和画面，到视频工具延长单次生成时间。哪些更新值得拿来试一条完整的镜头？',url:'https://weibo.com/2/detail/5375232908460082'},
      {date:'2026-12-10',title:'音频编辑与办公助手',detail:'这一期收录了音频编辑、企业办公与智能体协作的消息，原帖附有消息来源。',url:'https://weibo.com/2/detail/5374500275226075'},
      {date:'2026-12-09',title:'视频工作流与游戏创作',detail:'视频生成和续写进入节点工作流，游戏制作工具也在向玩家开放。',url:'https://weibo.com/2/detail/5374140693350112'}
    ]
  }
];

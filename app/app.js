'use strict';

const root = document.querySelector('#cottage');
const panels = document.querySelector('#panels');
const confirmBox = document.querySelector('#confirm');
const toast = document.querySelector('#toast');
const floors = {tavern:'一楼', study:'二楼', attic:'三楼'};
let detailOrigin='tricks';

let scene = 'garden', page = '', currentId = '', query = '', category = '';
let formBefore = '', toastTimer, audio, dataBlocked = false;
let records = {tricks:[], notes:[]}, prefs = {sound:true, fire:true, music:true, guide:true};
try {
  records=localData.load();
  prefs={...records.settings};
} catch {
  dataBlocked=true;
}
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const dateText = d => (d.getMonth()+1)+'月'+d.getDate()+'日';
const stamp = n => {
  const d=new Date(n);
  return (d.getFullYear()===new Date().getFullYear()?'':d.getFullYear()+'年') + dateText(d)+'  '+d.toTimeString().slice(0,5);
};
const findRecord = kind => records[kind].find(x=>x.id===currentId);
function persist(kind,list){return persistChanges({[kind]:list});}
function persistChanges(changes) {
  const next = {...records,...changes};
  try {
    if (dataBlocked) throw Error();
    records = localData.save(next);
  } catch {
    notify(dataBlocked?'本机存档无法读取，请勿清除应用数据。':'保存失败，请检查剩余空间，或重新打开小屋再试。');
    return false;
  }
  if(changes.tricks&&scene==='garden') blackboard.update();
  computer.refresh();
  return true;
}

function notify(message) {
  clearTimeout(toastTimer);
  toast.textContent=message;
  toast.classList.add('visible');
  toastTimer=setTimeout(()=>toast.classList.remove('visible'),2400);
}

function chime(){house.play('tap');}
function togglePref(name) {
  prefs[name]=!prefs[name];
  if(!dataBlocked){
    if(!persistChanges({settings:{...prefs}})){
      prefs[name]=!prefs[name];
      const control=panels.querySelector('[data-pref="'+name+'"]');
      if(control) control.checked=prefs[name];
      return;
    }
    // Older versions read the standalone preference key.
    try{localStorage.setItem(KEY+'.prefs',JSON.stringify(prefs));}catch{}
  }
  ambience.sync();
  const btn=root.querySelector('[data-do=sound]');
  if(btn){
    btn.innerHTML=icon(prefs.sound?'sound':'mute');
    btn.title=prefs.sound?'关闭音效':'开启音效';
    btn.setAttribute('aria-label',btn.title);
    btn.setAttribute('aria-pressed',prefs.sound);
  }
  computer.refresh();
  if (name==='sound') {if(prefs.sound) chime();else house.quiet();}
}

function tool(action, label, glyph) {
  return `<button class="wood square" data-do="${action}" title="${label}" aria-label="${label}">${icon(glyph)}</button>`;
}
function destination(id, label, content='') {
  return `<button data-do="${id}" class="hotspot at-${id}" aria-label="${esc(label)}">${content}</button>`;
}
function sceneTargets() {
  switch(scene){
    case 'garden': return destination('attic','三楼 · 阁楼')+destination('study','二楼 · 杂物间')+
      destination('tavern','一楼 · 魔术酒馆')+'<i class="haze"></i>';
    case 'tavern': return destination('bar','酒馆吧台')+destination('tricks','魔术木桌');
    case 'study': return destination('notes','灵感便签');
    case 'attic': return destination('books','打开书架')+destination('resume','续读 '+library.lastTitle(),
      `<span class="title-on-book">${esc(library.lastTitle())}</span>`);
  }
}
function renderScene() {
  const home=scene==='garden';
  const heading=home?`<div class="brand"><img src="assets/hat.svg" alt=""><div><h1>魔法小屋</h1><span>MAGIC COTTAGE</span></div></div>`
    :`<div class="location"><h1 tabindex="-1">${floors[scene]}<small>·</small>${{tavern:'魔术酒馆',study:'杂物间',attic:'阁楼藏书阁'}[scene]}</h1></div>`;
  const title=prefs.sound?'关闭音效':'开启音效';
  root.className=home?'outside':'indoor '+scene;
  root.innerHTML=`<div class="world">
    <img class="art" src="assets/visitors/${scene}.png" draggable="false" alt="">
    ${sceneTargets()}${house.art(scene)}</div>
    <header>${heading}${home?`<div class="tools">${tool('sound',title,prefs.sound?'sound':'mute')}${tool('settings','设置','gear')}</div>`:''}</header>
    ${home?'':xiaojia.room()}
    ${home?`<button class="board" type="button" data-do="blackboard" aria-label="打开今日小黑板"><div class="slate">${blackboard.summary()}</div></button>`:''}`;
  root.querySelector('[data-do=sound]')?.setAttribute('aria-pressed', prefs.sound);
  computer.decorate();
  document.dispatchEvent(new CustomEvent('cottage:scene',{bubbles:true,detail:{id:scene,scene,world:root.querySelector('.world')}}));
}

function enter(id) {
  scene=id;
  ambience.sync();
  category=query='';
  renderScene();
  root.querySelector('.location h1')?.focus({preventScroll:true});
}

// Notebook UI
const panelNames = {blackboard:'今日小黑板', batch:'导入魔术',tricks:'魔术木桌', notes:'灵感便签', bar:'酒馆吧台', books:'私人藏书阁', reading:'阅读',
  settings:'设置',  backup:'备份与恢复', sounds:'声音', welcome:'欢迎你第一次进入温暖的魔法小屋', help:'使用指引', detail:'魔术详情', trick:'记录魔术', note:'编辑便签'};
const panelIcons = {backup:'chest',sounds:'sound',blackboard:'spark', batch:'cards',help:'note',tricks:'cards', notes:'note', bar:'mug', books:'library', reading:'library', detail:'cards', trick:'cards', note:'note'};
const matchesTrick=(t,term)=>['name','author','effect','method','source','category','review','performance','recorded','link'].some(k=>(t[k]||'').toLocaleLowerCase().includes(term));
function linkedText(value){
  return String(value||'').split(/((?:https?:\/\/|www\.)[^\s<>"'，。；、！？”）]+)/gi).map((s,i)=>{
    if(!(i%2)) return esc(s);
    const url=s.replace(/[.,;!?)\]]+$/,'');
    try {
      const target=new URL(/^www\./i.test(url)?'https://'+url:url);
      if(!['http:','https:'].includes(target.protocol)||!target.hostname||target.username||target.password) return esc(s);
      const external=location.hostname==='appassets.androidplatform.net'?'':' target="_blank"';
      return '<a href="'+esc(target.href)+'"'+external+' rel="noopener noreferrer">'+esc(url)+'</a>'+esc(s.slice(url.length));
    } catch { return esc(s); }
  }).join('');
}
function editor() {
  if(page==='note') return `<form id="editor">
    <label>灵感内容<textarea name="text" rows="7" required>${esc(findRecord('notes').text)}</textarea></label>
    ${formActions()}</form>`;
  const t=findRecord('tricks')||{};
  return `<form id="editor">
    <p class="help">名称和效果，写下其中一项就能保存。</p>
    <label>名称<input name="name" value="${esc(t.name)}" placeholder="例如，油和水" maxlength="120"></label>
    <label>效果<textarea name="effect" placeholder="观众看到了什么？" rows="3">${esc(t.effect)}</textarea></label>
    <label>方法<textarea name="method" placeholder="这个魔术是怎么完成的？" rows="3">${esc(t.method)}</textarea></label>
    <label>作者<input name="author" value="${esc(t.author)}"></label>
    <div class="cat-field"><label>基础分类<input name="category" placeholder="输入或选择基础分类" value="${esc(t.category)}"></label>
      <button type="button" class="paper-button" data-do="choose-category">分类库</button></div>
    ${deskData.field(t.performance)}
    <label>来源<input name="source" value="${esc(t.source)}" placeholder="书名、教学或讲座" maxlength="300"></label>
    <label>个人评价<textarea name="review" rows="2" placeholder="喜欢的细节、还想改进的地方">${esc(t.review)}</textarea></label>
    <label>链接或视频备注<textarea name="link" rows="2" placeholder="粘贴视频或网页地址，每行一个">${esc(t.link)}</textarea></label>
    <label>首次记录时间<input name="recorded" value="${t.id?esc(deskData.when(t).raw):''}" placeholder="${t.id?'可补填原来的记录日期':'开始填写后自动记录'}" ${t.id?'':'readonly'}></label>
    ${formActions()}</form>`;
}
function formActions() {
  return '<div class="actions"><button type="button" class="paper-button" data-do="back">取消</button><button class="paper-button primary" type="submit">保存</button></div>';
}
function buttons(kind,id) {
  return `<div class="actions"><button class="text-action warn" data-do="delete-${kind}" data-id="${esc(id)}">删除</button>
    <button class="paper-button" data-do="edit-${kind}" data-id="${esc(id)}">编辑</button></div>`;
}
const trickTitle=t=>String(t.name||'').trim()||'未命名';
function trickDetail() {
  const t=findRecord('tricks');
  return `<article class="detail"><div class="stamp">${esc(t.category||'未分类')}</div>
    <h3>${esc(trickTitle(t))}</h3>
    ${[['表演分类',t.performance],['效果',t.effect],['方法',t.method],['作者',t.author],['来源',t.source],['个人评价',t.review],['链接或视频备注',t.link],['首次记录时间',deskData.when(t).raw]]
      .filter(x=>x[1]).map(([name,body])=>`<h4>${name}</h4><p>${linkedText(body)}</p>`).join('')}
    ${buttons('tricks',t.id)}</article>`;
}
function listPanel(){
  const desk=page==='tricks';
  return `${desk?'':`<form id="jot"><textarea name="text" aria-label="新便签" rows="3" placeholder="想到什么，先记下来…" required></textarea>
    <button type="submit" class="paper-button primary">贴上便签</button></form>`}
    <div class="filters"><div class="search">${icon('search')}<input type="search" aria-label="搜索" placeholder="${desk?'搜索名称、作者、方法…':'搜索便签正文'}" value="${esc(query)}"></div>
    ${desk?deskData.orderSelect():''}</div>
    ${desk?`<div class="class-filters"><button id="category" data-do="filter-category" aria-label="按基础分类筛选" title="${esc(category)}">${esc(category.split(" / ").pop()||"基础分类")}</button>
        <button id="performance" data-do="filter-performance" aria-label="按表演分类筛选">${deskData.caption()}</button></div>`:''}
    <div class="list-top"><span id="count" aria-live="polite"></span>
    ${desk?`<div class="desk-actions"><button data-do="batch" class="paper-button">导入</button><button data-do="new" class="paper-button primary">${icon('add')}记录魔术</button></div>`:''}</div><div id="results"></div>`;
}
let visibleRecords=50, deskScrollTop=0;
function renderResults(keepLimit=false){
  if(!keepLimit) visibleRecords=50;
  const desk=page==='tricks';
  const list=records[page];
  const term=query.trim().toLocaleLowerCase();
  const items=list.filter(x=>{
    if(desk&&!deskData.matches(x)) return false;
    if (desk && category && !categoryPicker.matches(x.category||'未分类',category)) return false;
    return !term||(desk?matchesTrick(x,term):x.text.toLocaleLowerCase().includes(term));
  });
  if(desk) deskData.sort(items);
  if(desk&&computer.active){desktopDesk.render(items,keepLimit);return;}
  document.getElementById('count').textContent= desk?'共 '+items.length+' 个魔术':'共 '+items.length+' 条便签';
  document.getElementById('results').innerHTML=items.length?(desk?items.slice(0,visibleRecords):items).map(x=>desk?
    `<button class="record" data-do="detail" data-id="${esc(x.id)}">
        <span class="record-title"><strong>${esc(trickTitle(x))}</strong></span>
        ${x.effect?`<span class="summary">${esc(x.effect)}</span>`:''}${icon('arrow')}</button>`:
    `<article class="slip"><time>${stamp(x.created)}</time><p>${esc(x.text)}</p>${buttons('notes',x.id)}</article>`).join('')+(desk&&items.length>visibleRecords?'<button data-do="more" class="paper-button show-more">显示更多</button>':'')
    : `<div class="empty">${icon(desk?'cards':'note')}${term||category||desk&&deskData.filtered()?
       '<p>没有找到匹配的记录</p><button class="paper-button" data-do="clear">清除条件</button>':
       desk?'<p>木桌上还没有魔术</p><small>从记下一个效果开始吧。</small>':'<p>还没有便签</p><small>把一闪而过的想法贴在这里。</small>'}</div>`;
  if(desk) deskBulk.results(items);
}
function welcome(){
  return `<div class="jia-greeting">${xiaojia.portrait()}<div>
      <h2 id="panel-title">欢迎你第一次进入<br>温暖的魔法小屋！</h2>
      <p>我是小幽灵小加，跟我来吧！</p></div></div>
    <p class="intro">${computer.active?'点左侧菜单，直接打开木桌、吧台、便签或藏书阁。<br>也可以双击小屋的楼层，进屋看看我的朋友们。':'想去哪儿，就点两下楼层或物件。<br>下滑上楼，上滑下楼，一楼上滑回屋外。'}</p>
    <div class="tour">
      <div>${icon('cards')}<div><strong>一楼 · 魔术酒馆</strong><p>来木桌记魔术，去吧台排节目。</p></div></div>
      <div>${icon('note')}<div><strong>二楼 · 杂物间</strong><p>贴张便签，找 Juan 练练牌序。</p></div></div>
      <div>${icon('library')}<div><strong>三楼 · 阁楼藏书阁</strong><p>点书架选书，点桌上的书接着读。</p></div></div>
    </div>
    <p class="jia-note">在「设置 → 访客簿」邀请朋友，点魔术师聊几句。<br>点我，再选<b>「设置 → 使用指引」</b>看详情。</p>
    <p class="question">准备好进入魔法小屋了吗？</p>
    <button class="paper-button primary" data-do="ready">准备好了</button>`;
}
function instructions(){
  return `<article class="guide-text">
    ${computer.active?'<h3>电脑操作</h3><p>左侧菜单可直接进入各个房间的功能。木桌单击一行看详情，双击编辑。按 ↑ ↓ 浏览，按 Ctrl + F 搜索，按 Ctrl + S 保存编辑。点「多行显示」展开效果摘要，点「收起详情」查看更多列，点表头排序。批量操作时按住 Shift 可连续选择多行。按 Esc 返回。</p>':''}
    <h3>进入魔法小屋</h3>
    <p>点大门、中层窗户或屋顶圆窗，门会微开或灯会亮起。再点一次进入对应楼层。屋内下滑上楼、上滑下楼。在一楼向上滑可回到屋外。点物件两次打开，点动物一次就有回应。</p>
    <h3>小屋访客</h3>
    <p>点一下魔术师，听他聊两句。有时他会讲起往事，有时会直接开始表演。点文字可显示整句，再点继续。电脑可用回车、方向键和数字键，按 Esc 离开。</p>
    <p>纪念册里的灰色碎片要等你亲自遇见才能点亮。点亮后可按访客、分类或关键词查找，点右上角的星星收藏。听到一半的故事可以接着听。</p>
    <p>出场随本机日期、时段和练习情况变化。在「设置 → 访客簿」可以邀请魔术师，点「纪念册」重演节目，点「对话设置」调整语速、提示音和自动来访。屋内点小加就能找到设置。</p>
    <p>二楼的莫妮卡牌序机有四个按键。点「回忆」翻牌，「邻牌」练前后两张，「报位」猜牌的位置，「全副」查看整副牌序。左右箭头逐张切换，点一下或向下拉动拉杆会随机换牌。Juan 有时会在见面时考你几道题。</p>
    <h3>小加在哪里？</h3>
    <p>一楼看标题下方右侧，二楼看标题下方左侧，三楼看书架右侧。点小加叫醒它，选「玩耍」它就会飘到另一边，再点它就会飞回来。选「设置」可以调声音、备份小屋或查看使用指引。</p>
    <h3>今日小黑板</h3>
    <p>小加每天从木桌挑三条回忆。点开黑板，点每条左上角的范围，可选往年今天、近一周、近一个月、近半年、半年到一年或全部记录。缺少合适的记录时，小加会从其他范围补上。</p>
    <p>点一句回忆能打开原笔记。点「换一批」重新挑选，或用「编辑」写下自己的话。手写的内容会一直保留，点「恢复自动」才会重新推荐。日期按首次记录时间计算，缺失的日期可以在木桌补填。</p>
    <h3>一楼 · 魔术酒馆</h3>
    <p>点右侧圆桌的笔记本，先看名称和效果摘要，点一条看详情，返回时会回到原处。选择「记录魔术」，只写名称或效果就能保存。效果下方的「方法」可以随时补写。粘贴以 https:// 开头的链接，保存后能从详情页跳转。开始填写时会自动记录时间，编辑不改变首次记录时间。可按时间、作者、流程名或来源排序。表演分类可多选或自定义。基础分类点“分类库”搜索 Conjuring Archive 的常用英文分类，点箭头展开下级。也可以直接输入或改写分类名称。</p>
    <p>点「批量操作」后可以逐条勾选，也能全选当前搜索和筛选结果，包括还没展开的记录。可以统一设置基础分类、添加表演分类或删除。换筛选条件后，只保留仍符合条件的选择。</p>
    <p>点“导入”选择 Excel、CSV 或 TSV 表格。第一行写列名，检查列对应关系和预览后确认导入。只有名称或只有效果也能保存，内容完全相同的记录会跳过。</p>
    <p>点狐狸看它调酒，点兔子换坐姿，点猫叫醒它，三楼的猫头鹰会拍翅膀。点小加，进入「设置 → 声音」可分别开关屋内炉火声和音乐。屋外的喇叭控制小屋声音。</p>
    <p>点吧台进入节目册。填写节目单名称和表演场合，从木桌导入魔术或添加一条。拖动左侧把手，或长按节目名上下移动。点开节目可以填时长和台词，左右滑动翻页，点「目录」回到首页。</p>
    <h3>节目单时间轴</h3>
    <p>首页点「导入音乐」，多首歌按顺序接在已有配乐后面。在节目内页导入则从这一段开头开始。点「时间轴」查看左侧节目和右侧音乐。改动节目顺序后，配乐仍在原时间。没填时长的节目先点上方提示补上。</p>
    <p>上下拖动音乐调位置，拉上下边缘裁剪。靠近节目分界线或另一段音乐的首尾时会轻轻吸附。看到「首尾已对齐」就可以松手，继续拖动仍能留白或重叠。拉回边缘可恢复原片段。点音乐后选「换位」，再点另一首即可互换。双指捏合或点加减号缩放，点「全览」看整场。改动自动保存到本机，原文件不变。</p>
    <p>点时间刻度定位，点播放试听，重叠的音乐会一起响。点左侧节目跳到开头。配乐和节目时长都设好后，排练会按时间自动换段，也可以手动切换。</p>
    <h3>二楼 · 杂物间</h3>
    <p>轻点便签板写下文字，选择「贴上便签」。用关键词搜索正文，点便签下方的「编辑」或「删除」整理想法。</p>
    <h3>三楼 · 阁楼藏书阁</h3>
    <p>点书架可选内置短册，或导入本地 PDF、EPUB、TXT、Markdown 和 DOCX 文件。点「移出书架」再选书，确认后移出。原文件不受影响。打开 PDF 后可以双指缩放，放大后单指拖动。点百分比恢复适宽。可选连续上下滚动或逐页左右滑动，横向扫描页用“拆跨页”在左右分读和整页之间切换。点圆桌上的书可以续读上次看到的那一页。</p>
    <h3>手动传递存档</h3>
    <p>单机版的资料只保存在当前设备。请在电脑上一直使用同一个浏览器。卸载或清理浏览器数据前，先导出存档。</p>
    <p>在有最新记录的设备上打开「设置 → 备份与恢复」，导出 .mcbak 文件。把文件传到另一台设备，在同一处选择「从文件恢复」，核对时间和数量后确认。</p>
    <p>恢复会替换本机资料，两边的修改不会合并。接收前也可以先备份本机。点「撤销上次恢复」可回到上一次恢复前的状态。</p>
    <p>书籍和音乐文件可分开勾选。取消勾选仍保留书名、阅读进度、台词和配乐时间轴。需要时可从书架或时间轴补回原文件。</p>
    <h3>返回</h3>
    <p>在一楼向上滑回屋外，或使用手机的返回键。</p>
  </article>`;
}
function sounds() {
  return `${[['sound','小屋声音总开关'],['fire','屋内炉火声'],['music','背景音乐']].map(([key,label])=>
    `<label class="switch">${label}<input type="checkbox" data-pref="${key}" ${prefs[key]?'checked':''}></label>`).join('')}
    <p class="help">总开关同时控制点击、翻页、炉火声和背景音乐。节目册里的排练配乐由你单独控制。</p>`;
}
function settings() {
  return `<button class="switch help-link" data-do="visitors"><span>${icon('library')}访客簿</span>${icon('arrow')}</button>
    <button class="switch help-link" data-do="sounds"><span>${icon('sound')}声音</span>${icon('arrow')}</button>
    <button class="switch help-link" data-do="backup"><span>${icon('chest')}备份与恢复</span>${icon('arrow')}</button>
    <button class="switch help-link" data-do="help"><span>${icon('note')}使用指引</span>${icon("arrow")}</button>
    <p class="totals">魔术 ${records.tricks.length} 个　·　便签 ${records.notes.length} 条</p>
    <div class="about"><span>版本号 <b>v${appVersion} · 单机版</b> <small>Build&nbsp;${appBuild}</small></span><span>作者 <b>超加飞</b></span></div>`;
}
function formState(form) {
  return JSON.stringify(Array.from(new FormData(form)));
}
function openPanel(next,id=''){
  toast.classList.remove('visible');
  xiaojia.close();
  if (page==='reading') library.closeReader();
  if (page==='bar'&&!programme.close(()=>openPanel(next,id))) return;
  if(computer.active&&next==='detail'&&page==='trick'&&detailOrigin==='tricks') next='tricks';
  if(computer.active&&next==='tricks') desktopDesk.prepare(page,id);
  // Opening a detail replaces the whole journal, including its scrolling element.
  if(page==='tricks'&&next==='detail') deskScrollTop=panels.querySelector('.pages').scrollTop;
  const resumeDesk=next==='tricks'&&page==='detail'&&detailOrigin==='tricks';
  if(next==='detail'&&page!=='trick') detailOrigin=page==='blackboard'?'blackboard':'tricks';
  page=next;
  ambience.sync();
  currentId=id;
  root.inert=!!page;
  computer.reflect();
  if(!page) {
    panels.replaceChildren();
    document.dispatchEvent(new CustomEvent('cottage:panel',{bubbles:true,detail:{id:page}}));
    return;
  }
  const list=['tricks','notes'].includes(page);
  const edit=['trick','note'].includes(page);
  const custom={sounds,backup:backup.panel,blackboard:blackboard.panel,batch:deskImport.panel,welcome,help:instructions,books:library.shelf,reading:library.reader, bar:programme.start};
  const screen=['books','reading','bar'].includes(page);
  const sub=edit||page==='backup'||page==='batch'||page==='detail'||page==='help'||page==='sounds'||screen;
  const title=page==='trick'&&id?'编辑魔术':panelNames[page];
  const content=page==='tricks'&&computer.active?desktopDesk.panel():list?listPanel():edit?editor():page==='detail'?trickDetail():page==='settings'?settings():custom[page]();
  panels.innerHTML=`<div class="${screen?'full-screen':'shade'}"><section role="dialog" aria-modal="${!panels.classList.contains('pc-surface')}" aria-labelledby="panel-title" class="journal ${page}">
    ${page==='welcome'?'':`<div class="panel-head"><h2 id="panel-title">${icon(panelIcons[page]||'gear')}${title}</h2>
    <button class="plain" data-do="back" aria-label="${sub?'返回':'关闭'}">${icon(sub?'back':'close')}</button></div>`}
    <div class="pages">${content}</div></section></div>`;
  if(page==='tricks'){
    deskBulk.mount();
    if(computer.active) desktopDesk.mount();
  }
  if(list) renderResults(resumeDesk);
  if(resumeDesk&&!computer.active) panels.querySelector('.pages').scrollTop=deskScrollTop;
  if(page==='reading') library.paintPage();
  if(page==='bar') programme.mount();
  if(page==='blackboard') blackboard.mount();
  if(page==='batch') deskImport.mount();
  if(page==='backup') backup.mount();
  if(edit) formBefore=formState(document.getElementById('editor'));
  panels.querySelector('.plain, [data-do=ready]').focus({preventScroll:true});
  document.dispatchEvent(new CustomEvent('cottage:panel',{bubbles:true,detail:{id:page}}));
}
function ask(title, message, yes, callback) {
  confirmBox.querySelector('h2').textContent=title;
  confirmBox.querySelector('p').textContent=message;
  confirmBox.querySelector('[value=yes]').textContent=yes;
  confirmBox.returnValue='';
  confirmBox.onclose=()=>{ if(confirmBox.returnValue==='yes') callback(); };
  confirmBox.showModal();
}
function goBack() {
  if(window.Visitors?.back?.()) return true;
  if(page==='welcome') return true;
  if(deskData.closeOrder()||categoryPicker.close()) return true;
  if(confirmBox.open){ confirmBox.close('cancel'); return true; }
  if(page==='tricks'&&deskBulk.back()) return true;
  if(page==='books'&&library.endRemove()) return true;
  if(page==='blackboard'&&blackboard.back()) return true;
  if(page==='backup'&&backup.back()) return true;
  if(page==='bar'&&programme.back()) return true;
  if(!page){
    if(xiaojia.close()) return true;
    if(scene==='garden') return false;
    enter('garden');
    return true;
  }
  const prev=page==='batch'?'tricks':(page==='help'||page==='sounds'||page==='backup')?'settings':page==='reading'?library.parent():page==='trick'&&currentId?'detail':page==='detail'?detailOrigin:page==='trick'?'tricks':page==='note'?'notes':'';
  const back=()=>openPanel(prev,prev==='detail'?currentId:'');
  const form=document.getElementById('editor');
  if ((form && formState(form)!==formBefore)||document.querySelector('#jot textarea')?.value.trim()){
    ask('放弃刚才的内容？','还没有保存，返回后会丢失这次输入。','放弃',back);
  } else back();
  return true;
}

function removeRecord(kind,id){
  const label=kind==='tricks'?'魔术':'便签';
  ask('删除这条'+label+'？','删除后无法恢复。','确认删除',()=>{
    if (!persist(kind,records[kind].filter(x=>x.id!==id))) return;
    if (kind==='notes') renderResults(); else openPanel(detailOrigin);
    notify('已删除'+label);
  });
}
function submitEntry(form) {
  const values=Object.fromEntries(Array.from(new FormData(form),([k,v])=>[k,v.trim()]));
  const trick=page==='trick', kind=trick?'tricks':'notes';
  if(trick?!values.name&&!values.effect:!values.text) {
    notify(trick?'请写下名称或效果':'请先写下便签内容');
    form.querySelector('input, textarea').focus();
    return;
  }
  const prev=findRecord(kind), now=Date.now();
  if(trick&&!prev&&!values.recorded) values.recorded=deskData.clock(new Date(now));
  const saved={...prev,...values,id:prev?.id || now.toString(36)+'-'+Math.random().toString(36).slice(2),
    created:prev?.created||now,updated:now};
  const next=records[kind].filter(x=>x.id!==saved.id);
  next.unshift(saved);
  if (!trick) next.sort((a,b)=>b.created-a.created);
  if (!persist(kind,next)) return;
  if(trick&&prev) openPanel('detail',saved.id);
  else {
    query=category='';deskData.clear();
    openPanel(kind,trick&&computer.active?saved.id:'');
  }
  chime();
  notify(trick?'已保存到木桌':'便签已保存');
}

document.addEventListener('submit',e=>{
  if (!['editor','jot'].includes(e.target.id)) return;
  e.preventDefault();
  submitEntry(e.target);
});
document.addEventListener('input',e=>{
  if(page==='trick'&&!currentId&&e.target.closest('#editor')&&e.target.value.trim()){
    const time=document.querySelector('#editor [name=recorded]');
    if(!time.value) time.value=deskData.clock(new Date());
  }
  if(e.target.matches('.filters input[type=search]')&&['notes','tricks'].includes(page)){ query=e.target.value; renderResults(); }
});
document.addEventListener('change',e=>{
  if (e.target.id==='import-pdf') library.importBook(e.target.files[0]);
  if(e.target.dataset.pref) togglePref(e.target.dataset.pref);
});
document.addEventListener('click',e=>{
  if(e.target.classList.contains('shade')) { goBack(); return; }
  const btn=e.target.closest('[data-do]');
  if(!btn||btn.dataset.view) return;
  const action=btn.dataset.do, id=btn.dataset.id;
  if(btn.classList.contains('hotspot')&&!house.tap(btn)) return;
  if (Object.prototype.hasOwnProperty.call(floors,action)){enter(action);return;}
  if(action==='sound') {togglePref('sound');return;}
  if(!btn.classList.contains('hotspot')) chime();
  switch(action){
    case 'visitors':Visitors.openBook();break;
    case 'back':goBack();break;
    case 'xiaojia':xiaojia.tap();break;
    case 'play-jia':xiaojia.fly();break;
    case 'ready':prefs.guide=true;togglePref('guide');openPanel('');break;
    case 'resume':library.open();break;
    case 'read':library.open(id);break;
    case 'prev':case 'next':library.turn(action==='next'?1:-1);break;
    case 'forget':library.remove(id);break;
    case 'manage-books':library.manage();break;
    case 'restore-books':library.restore();break;
    case 'sort':deskData.chooseOrder();break;
    case 'choose-category':categoryPicker.open();break;
    case 'choose-performance':deskData.choose();break;
    case 'filter-performance':deskData.choose(true);break;
    case 'filter-category':categoryPicker.open(true);break;
    case 'more':visibleRecords+=50;renderResults(true);break;
    case 'clear':category=query='';deskData.clear();openPanel(page);break;
    case 'edit-tricks':case 'new':if(page==='tricks') detailOrigin='tricks';openPanel('trick',id);break;
    case 'edit-notes':openPanel('note',id);break;
    case 'delete-tricks':removeRecord('tricks',id);break;
    case 'delete-notes':removeRecord('notes',id);break;
    default:
      if(action==='notes'||action==='tricks'){category=query='';deskData.clear();}
      openPanel(action,id);
  }
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!confirmBox.open) {e.preventDefault();goBack();}
});
// Capture one browser Back step; the Android host calls goBack() itself.
if(location.hostname!=='appassets.androidplatform.net'){
  if(!history.state?.cottage) history.pushState({cottage:true},'');
  window.addEventListener('popstate',()=>{
    if(goBack()) history.pushState({cottage:true},'');
    else if(history.length>1) history.back();
  });
}
library.init();
house.init();
xiaojia.init();
ambience.init();
blackboard.init();
computer.init();
document.addEventListener('DOMContentLoaded',()=>{
  renderScene();
  if(prefs.guide) openPanel('welcome');
  if(dataBlocked) notify('本地存储不可用，请检查权限。');
},{once:true});

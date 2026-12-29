// Juan Tamariz, Mnemonica. Position 1 is the top of the deck.
window.Mnemonica = (() => {
  'use strict';
  const key = 'mc-visitor-mnemonica-v1';
  const deck = [
    '♣4 ♥2 ♦7 ♣3 ♥4 ♦6 ♠A ♥5 ♠9 ♠2 ♥Q ♦3 ♣Q',
    '♥8 ♠6 ♠5 ♥9 ♣K ♦2 ♥J ♠3 ♠8 ♥6 ♣10 ♦5 ♦K',
    '♣2 ♥3 ♦8 ♣5 ♠K ♦J ♣8 ♠10 ♥K ♣J ♠7 ♥10 ♦A',
    '♠4 ♥7 ♦4 ♣A ♣9 ♠J ♦Q ♣7 ♠Q ♦10 ♣6 ♥A ♦9'
  ].join(' ').split(' ');
  const ids = deck.map((_, i) => i);
  const names = {
    study:'顺序背诵', map:'熟练度', card:'看位置选牌', number:'看牌选位置',
    neighbor:'前后邻牌', mix:'随机混合', speed:'闪电挑战', wrong:'错题复习',
    due:'到期复习', quiz:'Juan 的抽考'
  };
  const rand = n => Math.floor(Math.random()*n);
  function shuffle(items) {
    const list = items.slice();
    for(let i=list.length-1;i>0;i--) {
      const j=rand(i+1);
      [list[i],list[j]]=[list[j],list[i]];
    }
    return list;
  }
  function day() {
    const d = new Date();
    return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000;
  }
  const count = n => Number.isSafeInteger(n) && n>0 ? n : 0;
  const position = n => ids.includes(n) ? n : 0;
  let data, storageError=false;
  function load() {
    let raw;
    try { raw=JSON.parse(localStorage.getItem(key)); }
    catch { storageError=true; if(data) return; }
    data={
      best:count(raw?.best), start:position(raw?.start), end:position(raw?.end ?? 51),
      cursor:position(raw?.cursor), length:[5,10,52].includes(raw?.length)?raw.length:10,
      cards:ids.map(i=>{
        const c=raw?.cards?.[i];
        return {seen:!!c?.seen, hit:count(c?.hit), miss:count(c?.miss),
          streak:count(c?.streak), last:count(c?.last)};
      })
    };
    if(data.start>data.end) [data.start,data.end]=[0,51];
  }
  function save() {
    try { localStorage.setItem(key,JSON.stringify(data)); storageError=false; }
    catch { storageError=true; }
  }
  const practiced = c => c.hit+c.miss>0;
  const missed = c => practiced(c) && !c.streak;
  const interval = c => [1,1,3,7,14][Math.min(4,c.streak)];
  const due = (c,date) => practiced(c) && c.last+interval(c)<=date;
  function summary() {
    if(!box && !storageError) load();
    const all=data.cards, date=day(), done=all.filter(practiced).length;
    return {
      practiced:done, mastered:done===52, seen:all.filter(c=>c.seen).length,
      correct:all.reduce((sum,c)=>sum+c.hit,0), total:all.reduce((sum,c)=>sum+c.hit+c.miss,0),
      wrong:all.filter(missed).length, due:all.filter(c=>due(c,date)).length,
      today:all.filter(c=>c.last===date).length, best:data.best
    };
  }

  let box, mode, guest, quiz, allowQuiz, onDone, lastFocus, round, result, timer, advance, hidden;
  const range = () => ids.slice(data.start,data.end+1);
  const label = i => '第 '+(i+1)+' 张';
  const color = i => '♥♦'.includes(deck[i][0]) ? 'mn-red' : 'mn-black';
  const mark = i => '<span class="mn-mark '+color(i)+'">'+deck[i]+'</span>';
  const describe = i => label(i)+' · '+mark(i);
  function card(i,back=false) {
    if(back) return '<span class="mn-card mn-cover" aria-label="盖住的牌">✦</span>';
    const suit=deck[i][0], rank=deck[i].slice(1);
    return '<span class="mn-card '+color(i)+'" aria-label="'+deck[i]+'"><b>'+rank+suit+'</b>'+
      '<strong>'+suit+'</strong><b>'+rank+suit+'</b></span>';
  }
  function button(action,title,cls='',extra='') {
    return '<button type="button" class="'+cls+'" data-mn="'+action+'" '+extra+'>'+title+'</button>';
  }
  function line(words) {
    const face=guest?'<span class="mn-face" data-visitor-art="juan"></span>':'';
    return '<div class="mn-line">'+face+'<div><b>'+(guest?'Juan Tamariz':'莫妮卡牌序机')+
      '</b><p>'+words+'</p></div></div>';
  }
  function render(title,html) {
    const exit = quiz||mode==='menu';
    box.innerHTML='<div class="mn-head">'+button('back','‹ 返回','mn-back')+
      '<h2 id="mn-title">'+title+'</h2>'+(exit?'<span></span>':button('close','×','mn-close','aria-label="关闭牌序机"'))+
      '</div><div tabindex="-1" class="mn-body">'+(storageError?'<p role="alert">本机存储不可用，本次进度只能临时保留。</p>':'')+html+'</div>';
    window.Visitors?.portraits?.(box);
    box.querySelector('.mn-body').focus({preventScroll:true});
  }
  function drawMenu() {
    stopClock();
    mode='menu';
    const s=summary(), n=range().length, amount=Math.min(n,data.length);
    const preset = (a,b,text) => button('range',text,'mn-chip',
      'data-a="'+a+'" data-b="'+b+'" aria-pressed="'+(data.start===a&&data.end===b)+'"');
    const select = (k,l) => '<select data-range="'+k+'" aria-label="'+l+'">'+ids.map(i=>
      '<option value="'+(i+1)+'" '+(i===data[k]?'selected':'')+'>'+(i+1)+'</option>').join('')+'</select>';
    const modeKey=(id,note,disabled=false)=>button(id,names[id]+'<small>'+note+'</small>','mn-mode',disabled?'disabled':'');
    const stats='<div class="mn-display"><div><small>JUAN TAMARIZ · MNEMONICA</small>'+
      '<strong>已练 '+s.practiced+' <small>/ 52 张</small></strong>'+
      '<div class="mn-meter"><i style="width:'+100*s.practiced/52+'%"></i></div>'+
      '今日 '+s.today+' 张 · '+(s.total?'正确率 '+Math.round(s.correct/s.total*100)+'%':'先记第一张')+
      '</div>'+(guest?'<span class="mn-face" data-visitor-art="'+guest+'"></span>':'<div class="mn-stack">'+card(0)+'</div>')+'</div>';
    render('Juan 的牌序机',stats+(allowQuiz?button('askJuan','请 Juan 抽考 · 3–5 题','mn-go'):'')+
      '<div class="mn-row"><b>练习范围</b><div class="mn-range">'+select('start','起始牌位')+
      ' 至 '+select('end','结束牌位')+'</div></div><div class="mn-presets">'+preset(0,51,'全部')+
      [0,13,26,39].map(a=>preset(a,a+12,(a+1)+'–'+(a+13))).join('')+'</div>'+
      '<div class="mn-grid">'+modeKey('study','顺着看 · 翻面记')+modeKey('map','52 张牌一览')+'</div>'+
      '<div class="mn-row"><b>每轮题数</b><div class="mn-count">'+[5,10,52].map(size=>
        button('size',size===52?'全部':size+' 题','mn-chip','data-n="'+size+'" aria-pressed="'+(size===data.length)+'"')).join('')+'</div></div>'+
      '<div class="mn-grid">'+modeKey('card','位置 → 牌面')+modeKey('number','牌面 → 位置')+
      modeKey('neighbor',n===1?'请选至少两张':'上一张或下一张',n===1)+modeKey('mix','本轮 '+amount+' 题')+
      '</div>'+button('speed','闪电挑战 · 60 秒'+(s.best?'　最佳 '+s.best+' 题':''),'mn-go')+
      '<div class="mn-row"><b>整副牌复习</b><small>跨天自动安排</small></div>'+
      '<div class="mn-grid">'+modeKey('wrong',s.wrong+' 张答错过',!s.wrong)+modeKey('due',s.due+' 张待复习',!s.due)+'</div>');
  }
  function drawStudy(index) {
    mode='study';
    const i=data.cursor=Math.max(data.start,Math.min(data.end,index));
    if(!hidden) data.cards[i].seen=true;
    save();
    render(names.study,'<div class="mn-row"><b>第 '+(data.start+1)+'–'+(data.end+1)+' 张</b>'+
      button('hide',hidden?'显示牌面':'盖住牌面','mn-chip')+'</div>'+
      '<div class="mn-felt"><h3>'+label(i)+'</h3>'+
      button('hide',card(i,hidden),'mn-flip','aria-label="'+(hidden?'翻开牌面':'盖住牌面')+'"')+
      '<p>'+(hidden?'想好后，点牌翻开':deck[i])+'</p></div>'+
      '<div class="mn-grid">'+button('prev','‹ 上一张','',i===data.start?'disabled':'')+
      button('nextCard',i===data.end?'从头再背':'下一张 ›')+'</div>'+
      button('mix','考考自己','mn-go')+'<p class="mn-hint">左右键翻页，空格翻牌。答题后才计入已练张数。</p>');
  }
  function drawMap() {
    mode='map';
    const s=summary();
    const level=c=>missed(c)?'miss':c.streak>=3?'known':practiced(c)?'hit':'new';
    render('52 张牌 · 熟练度','<p>已练 '+s.practiced+' 张 · '+s.wrong+' 张需纠错 · '+s.due+' 张到期</p>'+
      '<div class="mn-legend"><span class="mn-new">未练</span><span class="mn-miss">上次答错</span>'+
      '<span class="mn-hit">答对</span><span class="mn-known">连对 3 次</span></div>'+
      '<div class="mn-map">'+ids.map(i=>button('pick','<small>'+(i+1)+'</small>'+mark(i),
        'mn-'+level(data.cards[i]),'data-i="'+i+'"')).join('')+'</div>'+
      '<p class="mn-hint">点一张牌看记录。连对越多，下次复习间隔越长。</p>');
  }
  function drawRecord(i) {
    mode='record';
    const c=data.cards[i], days=c.last+interval(c)-day();
    render('单牌记录','<div class="mn-felt"><h3>'+label(i)+'</h3>'+card(i)+'<p>'+deck[i]+'</p></div>'+
      '<p>答对 '+c.hit+' 次 · 答错 '+c.miss+' 次 · 连对 '+c.streak+' 次</p>'+
      '<p>'+(practiced(c)?days<=0?'今天该复习了。':days+' 天后复习。':'这张牌还没练过。')+'</p>'+
      button('map','返回熟练度','mn-go'));
  }

  // The target index always denotes the card being recalled, even for a neighbor question.
  function choosePool(id) {
    const date=day(), all=data.cards;
    const errors=ids.filter(i=>missed(all[i])), review=ids.filter(i=>due(all[i],date));
    if(id==='wrong') return shuffle(errors);
    if(id==='due') return shuffle(review);
    if(id==='quiz') {
      const learned=ids.filter(i=>all[i].seen||practiced(all[i]));
      const eligible=[...new Set([...shuffle(errors),...shuffle(review),...shuffle(learned)])];
      // New visitors have no history yet. Start with the first thirteen cards.
      if(eligible.length<3) {
        for(const i of shuffle(ids.slice(0,13))) if(!eligible.includes(i)) eligible.push(i);
      }
      return eligible.slice(0,3+rand(3));
    }
    return shuffle(range()).slice(0,id==='speed'?52:data.length);
  }
  function start(id) {
    const pool=choosePool(id);
    if(!pool.length) return drawMenu();
    stopClock();
    mode='play';
    result=null;
    const scope=['quiz','wrong','due'].includes(id)?ids:range();
    round={id,pool,scope,correct:0,total:0,index:0,misses:new Set(),ends:id==='speed'?Date.now()+60000:0};
    if(round.ends) timer=setInterval(tick,200);
    ask();
  }
  function ask() {
    const r=round;
    if(r.index===r.pool.length) {
      if(!r.ends) return finish();
      r.pool=shuffle(r.scope);
      r.index=0;
    }
    const i=r.i=r.pool[r.index++];
    const neighbors=[i-1,i+1].filter(n=>r.scope.includes(n));
    const types=['card','number'];
    if(neighbors.length && (!quiz || neighbors.some(n=>data.cards[n].seen))) types.push('neighbor');
    const type=types.includes(r.id)?r.id:types[rand(types.length)];
    const anchor=type==='neighbor'?(quiz?neighbors.find(n=>data.cards[n].seen):neighbors[rand(neighbors.length)]):i;
    const numeric=type==='number';
    const prompt=type==='card'?'这个位置是哪张牌？':numeric?'这张牌排在第几？':
      '这张牌的'+(anchor<i?'下一张':'上一张')+'是？';
    const others=(r.scope.length<4?ids:r.scope).filter(n=>n!==i);
    r.options=shuffle([i,...shuffle(others).slice(0,3)]);
    r.answered=false;
    const seconds=Math.max(0,Math.ceil((r.ends-Date.now())/1000));
    render(names[r.id],'<div class="mn-row"><b>'+(r.ends?'<span data-clock>'+seconds+' 秒</span>':
      '第 '+r.index+' / '+r.pool.length+' 题')+'</b><span data-score>答对 '+r.correct+' 题</span></div>'+
      (quiz?line(r.index===r.pool.length?'最后一张，这回我保证！':
        ['嘘，别让机器给你打暗号。','别看我的帽子，它也不会！','我没藏牌。问兔子去！','再来一张，就一张。'][r.total]):'')+
      '<div class="mn-felt"><h3>'+prompt+'</h3>'+(type==='card'?'<strong class="mn-number">'+label(i)+'</strong>':card(anchor))+
      '</div><div class="mn-grid mn-options">'+r.options.map((n,j)=>
        button('answer','<small>'+(j+1)+'</small>'+(numeric?label(n):mark(n)),'','data-option="'+j+'"')).join('')+'</div>'+
      '<div class="mn-feedback" role="status">'+(r.ends?'选好自动换题':'点选答案，或按数字键 1–4')+'</div>');
  }
  function tick() {
    const left=Math.ceil((round.ends-Date.now())/1000);
    if(left<=0) return finish();
    box.querySelector('[data-clock]').textContent=left+' 秒';
  }
  function stopClock() {
    clearInterval(timer);
    clearTimeout(advance);
  }
  function answer(j) {
    const r=round;
    if(r.answered || mode!=='play') return;
    if(r.ends && Date.now()>=r.ends) return finish();
    r.answered=true;
    const c=data.cards[r.i], ok=r.options[j]===r.i;
    r.total++;
    if(ok) { c.hit++; c.streak++; r.correct++; }
    else { c.miss++; c.streak=0; r.misses.add(r.i); }
    c.last=day();
    c.seen=true;
    if(r.ends) data.best=Math.max(data.best,r.correct);
    save();
    box.querySelector('[data-score]').textContent='答对 '+r.correct+' 题';
    box.querySelectorAll('[data-option]').forEach((button,n)=>{
      button.disabled=true;
      if(r.options[n]===r.i) button.classList.add('mn-right');
      else if(n===j) button.classList.add('mn-bad');
    });
    const last=!r.ends&&r.total===r.pool.length;
    box.querySelector('.mn-feedback').innerHTML='<b>'+(ok?'答对了':'正确答案')+'　'+describe(r.i)+'</b>'+
      (r.ends?'':button('next',last?'看结果':'下一题 ›','mn-go'));
    if(last) result=score(false);
    if(r.ends) advance=setTimeout(()=>Date.now()>=r.ends?finish():ask(),ok?400:1050);
    else box.querySelector('[data-mn="next"]').focus({preventScroll:false});
  }
  function score(cancelled) {
    const correct=round?.correct||0,total=round?.total||0;
    return {correct,total,perfect:!cancelled&&total>0&&correct===total,quiz,cancelled};
  }
  function finish() {
    stopClock();
    mode='finish';
    result=score(false);
    const r=round;
    render(names[r.id],'<div class="mn-felt"><h3>'+(r.ends?'时间到':result.perfect?'全对！':'本轮结束')+'</h3>'+
      '<strong class="mn-number">'+r.correct+' / '+r.total+'</strong><p>'+(r.ends?'闪电最佳 '+data.best+' 题':'答对题数')+'</p></div>'+
      (quiz?line(result.perfect?'哎呀，出题的人输啦！下次换你考我。':'这几张牌要跟你交朋友，下回还会来。'):
        line(result.perfect?(guest?'漂亮！我那把看不见的琴呢？':'全对了！试试反过来背。'):'记住位置，再从牌面反过来想一次。'))+
      (r.misses.size?'<div class="mn-misses">'+[...r.misses].map(i=>'<span>'+describe(i)+'</span>').join('')+'</div>':'')+
      (quiz?button('close','下次见','mn-go'):button('again','再来一轮','mn-go')+button('back','回到牌序机')));
  }

  function back() {
    if(!box) return false;
    if(quiz||mode==='menu') close();
    else if(mode==='record') drawMap();
    else drawMenu();
    return true;
  }
  function close(askJuan=false) {
    if(!box) return;
    stopClock();
    const done=onDone, final={...(result||score(true)),mastered:summary().mastered,askJuan};
    if(box.open && box.close) box.close();
    box.remove();
    box=null;
    if(lastFocus?.isConnected) lastFocus.focus({preventScroll:true});
    if(typeof done==='function') done(final);
  }
  function activate(e) {
    const b=e.target.closest('button[data-mn]');
    if(!b||b.disabled) return;
    const action=b.dataset.mn;
    switch(action) {
      case 'askJuan':if(allowQuiz)close(true);return;
      case 'close':return close();
      case 'back':return back();
      case 'range':data.start=+b.dataset.a; data.end=+b.dataset.b; data.cursor=data.start; save();return drawMenu();
      case 'size':data.length=+b.dataset.n; save();return drawMenu();
      case 'map':return drawMap();
      case 'pick':return drawRecord(+b.dataset.i);
      case 'study':hidden=false;return drawStudy(data.cursor);
      case 'hide':hidden=!hidden;return drawStudy(data.cursor);
      case 'prev':return drawStudy(data.cursor-1);
      case 'nextCard':return drawStudy(data.cursor===data.end?data.start:data.cursor+1);
      case 'answer':return answer(+b.dataset.option);
      case 'next':return ask();
      case 'again':return start(round.id);
      default:if(names[action]) start(action);
    }
  }
  function keys(e) {
    e.stopPropagation();
    if(e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('select')) return;
    let action;
    if(e.key==='Escape') action='back';
    else if(mode==='study') action=({ArrowLeft:'prev',ArrowRight:'nextCard',' ':'hide'})[e.key];
    else if(mode==='play') {
      if(/^[1-4]$/.test(e.key)) action='answer';
      else if(round.answered && (e.key==='Enter'||e.key===' ')) action='next';
    }
    if(!action) return;
    e.preventDefault();
    if(!e.repeat) box.querySelector(action==='answer'?'[data-option="'+(Number(e.key)-1)+'"]':'[data-mn="'+action+'"]')?.click();
  }
  function open(opts={}) {
    if(box) return;
    if(!storageError) load();
    quiz=opts.mode==='quiz';
    allowQuiz=!!opts.allowQuiz;
    guest=quiz||opts.guest==='juan'?'juan':'';
    lastFocus=document.activeElement;
    onDone=opts.onDone;
    result=round=null;
    box=document.createElement('dialog');
    box.id='mnemonica';
    box.setAttribute('aria-labelledby','mn-title');
    box.addEventListener('click',activate);
    box.addEventListener('keydown',keys);
    box.addEventListener('cancel',e=>{ e.preventDefault();back(); });
    box.addEventListener('change',e=>{
      const which=e.target.dataset.range;
      if(!which) return;
      data[which]=Number(e.target.value)-1;
      if(data.end<data.start) data[which==='start'?'end':'start']=data[which];
      data.cursor=data.start;
      save();drawMenu();
    });
    document.body.append(box);
    if(quiz) start('quiz'); else drawMenu();
    if(box.showModal) box.showModal();
    else box.setAttribute('open','');
    box.querySelector('.mn-body').focus({preventScroll:true});
  }
  window.addEventListener('cottage:restored',()=>{
    storageError=false;
    load();
    if(box) { result=round=null; close(); }
  });
  return {open,back,close,isOpen:()=>!!box,summary};
})();

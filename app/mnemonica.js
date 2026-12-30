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
  const quizTitle='Juan 的抽考';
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
    // Retain previous range, length and best score when updating a v1 save.
    data={
      best:count(raw?.best), start:position(raw?.start), end:position(raw?.end ?? 51),
      cursor:position(raw?.cursor), length:[5,10,52].includes(raw?.length)?raw.length:10,
      cards:ids.map(i=>{
        const c=raw?.cards?.[i];
        return {seen:!!c?.seen, hit:count(c?.hit), miss:count(c?.miss),
          streak:count(c?.streak), last:count(c?.last), revealed:count(c?.revealed)};
      })
    };
    if(data.start>data.end) [data.start,data.end]=[0,51];
  }
  function save() {
    try { localStorage.setItem(key,JSON.stringify(data)); storageError=false; }
    catch { storageError=true; }
  }
  // Revealing a card counts toward the whole deck but does not change Juan's quiz record.
  const practiced = c => c.hit+c.miss>0;
  const learned = c => c.seen || practiced(c);
  const missed = c => practiced(c) && !c.streak;
  const interval = c => [1,1,3,7,14][Math.min(4,c.streak)];
  const due = (c,date) => practiced(c) && c.last+interval(c)<=date;
  function summary() {
    if(!box && !storageError) load();
    const all=data.cards, date=day(), done=all.filter(learned).length;
    return {
      practiced:done, mastered:done===52, seen:all.filter(c=>c.seen).length,
      correct:all.reduce((sum,c)=>sum+c.hit,0), total:all.reduce((sum,c)=>sum+c.hit+c.miss,0),
      wrong:all.filter(missed).length, due:all.filter(c=>due(c,date)).length,
      today:all.filter(c=>c.last===date||c.revealed===date).length, best:data.best
    };
  }

  let box, mode, onDone, lastFocus, round, result;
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
    return '<div class="mn-line"><span class="mn-face" data-visitor-art="juan"></span><div><b>Juan Tamariz'+
      '</b><p>'+words+'</p></div></div>';
  }
  function render(title,html) {
    interrupt();
    box.innerHTML='<div class="mn-head">'+button('back','‹ 返回','mn-back')+
      '<h2 id="mn-title">'+title+'</h2>'+
      '</div><div tabindex="-1" class="mn-body">'+(storageError?'<p role="alert">本机存储不可用，本次进度只能临时保留。</p>':'')+html+'</div>';
    window.Visitors?.portraits?.(box);
    box.querySelector('.mn-body').focus({preventScroll:true});
  }
  const cabinetModes={
    recall:['回忆','自己回忆'],near:['邻牌','前一张和后一张'],
    reverse:['报位','看牌说位置'],all:['全副','整副牌序']
  };
  let cabinetMode='recall', opened=new Set(), spinFrame=0, spinEnd=0;
  function changeMode(key){
    opened.clear();
    if(key==='all'){
      mode='all';
      return render('整副牌序','<div class="mc-map">'+ids.map(j=>
        button('jump','<small>'+(j+1)+'</small>'+mark(j),'','data-index="'+j+'" aria-pressed="'+(data.cursor===j)+'"')
      ).join('')+'</div>');
    }
    cabinetMode=key;
    cabinet();
  }
  // The handle and stem share a pivot. The stem foreshortens as it passes
  // the player and the ball travels from the upper stop to the lower one.
  function handle(){
    return button('lever',
      '<svg aria-hidden="true" viewBox="0 0 92 300">'+
      '<path d="M0 118H37V182H0Z" fill="#421709"/><path d="M0 123H37V177H0Z" fill="#ad480d"/>'+
      '<path d="M0 129H29V153H0Z" fill="#eb9124"/><path d="M0 129H34V136H0Z" fill="#ffdb6b"/>'+
      '<circle cx="43" cy="150" r="36" fill="#48140b"/><circle cx="43" cy="150" r="30" fill="#d87c19"/>'+
      '<circle cx="43" cy="150" r="23" fill="#5a230e" stroke="#ffdb67" stroke-width="5"/>'+
      '<g class="mc-arm"><path d="M28 152V34H58V152Z" fill="#381113"/>'+
      '<path d="M33 150V34H53V150Z" fill="#bd520c"/><path d="M34 150V34H47V150Z" fill="#f69d1d"/>'+
      '<path d="M36 150V34H41V150Z" fill="#fff29a"/></g>'+
      '<g class="mc-ball"><path d="M24 13H62V19H73V30H79V59H73V69H63V76H23V69H13V59H7V30H13V19H24Z" fill="#36100b"/>'+
      '<path d="M26 19H60V24H68V32H73V56H68V64H59V70H26V64H18V56H13V32H18V24H26Z" fill="#951016"/>'+
      '<path d="M26 19H60V25H67V45H62V55H51V61H23V55H14V32H19V25H26Z" fill="#f13523"/>'+
      '<path d="M23 29H28V24H53V29H63V37H51V45H30V50H19V34H23Z" fill="#ff7d41"/>'+
      '<path d="M28 30H42V38H35V43H24V34H28Z" fill="#fff5b0"/>'+
      '<path d="M49 63H60V58H66V63H61V67H49Z" fill="#ff6125"/></g></svg>',
      'mc-lever','aria-label="拉杆，随机换牌"');
  }
  function reels(i){
    const flip=(id,title,content)=>button('uncover',content,'mc-flip','data-flip="'+id+'" aria-label="'+title+'"');
    function tile(index,id,caption){
      if(index<0||index>=52)return '<div class="mc-blank" aria-label="没有'+caption+'">—</div>';
      if(cabinetMode==='near'&&id==='mid')return card(index);
      const up=opened.has(id);
      return flip(id,caption+(up?'，'+deck[index]:'，翻开'),card(index,!up));
    }
    if(cabinetMode==='near')return tile(i-1,'before','前一张')+tile(i,'mid')+tile(i+1,'after','后一张');
    const reverse=cabinetMode==='reverse', visible=!reverse||opened.has('num');
    const value=visible?String(i+1).padStart(2,'0'):'??';
    const numbers='<span class="mc-digits"><span>'+value[0]+'</span><span>'+value[1]+'</span></span>';
    return reverse?card(i)+flip('num',visible?label(i):'揭晓牌位',numbers):
      '<div class="mc-position" aria-label="'+label(i)+'">'+numbers+'</div>'+tile(i,'mid','牌面');
  }
  function cabinet(){
    interrupt();
    mode='cabinet';
    const i=data.cursor;
    box.classList.add('mc-machine');
    box.innerHTML='<div tabindex="-1" class="mn-body"><div class="mc-case">'+
      '<img class="mc-shell" src="assets/visitors/mnemonica.png" alt="" draggable="false">'+
      '<h2 id="mn-title">莫妮卡牌序机</h2>'+
      button('back','×','mc-out','aria-label="关闭牌序机"')+
      '<div class="mc-reels" data-side="'+cabinetMode+'" aria-live="polite">'+reels(i)+'</div>'+
      '<div class="mc-keys" role="group" aria-label="练习模式">'+Object.entries(cabinetModes).map(([id,[text,name]])=>
        button('mode',text,'','aria-label="'+name+'" data-mode="'+id+'" aria-pressed="'+(id===cabinetMode)+'"')
      ).join('')+'</div>'+
      button('backOne','◀','mc-step mc-prev','aria-label="上一张"')+button('forward','▶','mc-step mc-next','aria-label="下一张"')+
      handle()+'</div>'+
      (storageError?'<p role="alert">存储不可用，本次进度仅临时保留。</p>':'')+'</div>';
    box.querySelector('.mn-body').focus({preventScroll:true});
    bindHandle(box.querySelector('.mc-lever'));
  }
  function interrupt(){
    cancelAnimationFrame(spinFrame);
    clearTimeout(spinEnd);
    spinFrame=spinEnd=0;
    box.classList.remove('mc-machine','mc-spinning');
  }
  function bindHandle(lever){
    let pointer=null,y=0,drop=0,travel=1;
    const arm=lever.querySelector('.mc-arm'), ball=lever.querySelector('.mc-ball');
    function pose(t){
      arm.setAttribute('transform','translate(0 150) scale(1 '+(1-2*t)+') translate(0 -150)');
      ball.setAttribute('transform','translate(0 '+(210*t)+')');
    }
    function cancel(e){
      if(pointer!==e.pointerId)return;
      pointer=null;drop=0;pose(0);
    }
    lever.onpointerdown=e=>{
      if(spinEnd||pointer!==null||e.button!==0||!e.isPrimary)return;
      pointer=e.pointerId;y=e.clientY;
      travel=lever.getBoundingClientRect().height*.7;
      lever.setPointerCapture(pointer);
    };
    lever.onpointermove=e=>{
      if(pointer!==e.pointerId)return;
      drop=Math.min(1,Math.max(0,(e.clientY-y)/travel));
      pose(drop);
    };
    lever.onpointercancel=lever.onlostpointercapture=cancel;
    lever.onpointerup=e=>{
      if(pointer!==e.pointerId)return;
      const dy=e.clientY-y;
      if(dy< -9)return cancel(e);
      pointer=null;
      spin(Math.max(drop,Math.min(1,dy/travel)),pose);
    };
    // A touch pull may not synthesize a click. Pointer-up handles it directly,
    // leaving click for keyboard, assistive technology and legacy browsers.
    lever.onclick=e=>{
      if(e.detail===0||!window.PointerEvent)spin(0,pose);
    };
  }
  function spin(drop,pose){
    if(spinEnd)return;
    const next=(data.cursor+1+rand(51))%52;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start=performance.now();
    const display=box.querySelector('.mc-reels');
    box.classList.add('mc-spinning');
    if(!reduced){
      opened.clear();
      display.innerHTML=reels(next)+'<div class="mc-rush" aria-hidden="true">'+[0,1,2].map(j=>'<div class="mc-roller" aria-hidden="true"><span>'+
        Array.from({length:9},(_,k)=>'5731086249'[(next+k+j*3)%10]).join('<br>')+'</span></div>').join('')+'</div>';
      display.inert=true;
    }
    house.play('tap',{speed:.76,volume:.3});
    function tick(now){
      const ms=Math.max(0,now-start);
      const pull=ms<135?drop+(1-drop)*Math.sin(ms/135*Math.PI/2):
        (1+Math.cos(Math.PI*Math.min(1,(ms-135)/325)))/2;
      pose(pull);
      if(ms<460)spinFrame=requestAnimationFrame(tick);
    }
    // A busy WebView can miss the last painted frame. Commit on a timer so
    // the lever and keys unlock even when rendering is throttled.
    if(!reduced)spinFrame=requestAnimationFrame(tick);
    spinEnd=setTimeout(()=>{
      house.play('tap',{speed:1.17,volume:.22});
      move(next-data.cursor);
      box.querySelector('.mc-lever').focus({preventScroll:true});
    },reduced?90:565);
  }
  function move(delta){
    data.cursor=(data.cursor+delta+52)%52;save();opened.clear();cabinet();
  }
  function startQuiz() {
    const date=day(), all=data.cards;
    const errors=ids.filter(i=>missed(all[i])), review=ids.filter(i=>due(all[i],date));
    const known=ids.filter(i=>learned(all[i]));
    const eligible=[...new Set([...shuffle(errors),...shuffle(review),...shuffle(known)])];
    // New visitors have no history yet. Start with the first thirteen cards.
    if(eligible.length<5) {
      for(const i of shuffle(ids.slice(0,13))) if(!eligible.includes(i)) eligible.push(i);
    }
    mode='play';
    round={pool:eligible.slice(0,3+rand(3)),correct:0,total:0,index:0,misses:new Set()};
    ask();
  }
  function ask() {
    const r=round;
    if(r.index===r.pool.length) return finish();
    const i=r.i=r.pool[r.index++];
    const neighbor=[i-1,i+1].find(n=>data.cards[n]?.seen);
    const types=['card','number'];
    if(neighbor!==undefined) types.push('neighbor');
    const type=types[rand(types.length)];
    const anchor=type==='neighbor'?neighbor:i;
    const numeric=type==='number';
    const prompt=type==='card'?'这个位置是哪张牌？':numeric?'这张牌排在第几？':
      '这张牌的'+(anchor<i?'下一张':'上一张')+'是？';
    const others=ids.filter(n=>n!==i);
    r.options=shuffle([i,...shuffle(others).slice(0,2)]);
    r.answered=false;
    render(quizTitle,'<div class="mn-row"><b>第 '+r.index+' / '+r.pool.length+' 题</b><span data-score>答对 '+r.correct+' 题</span></div>'+
      line(r.index===r.pool.length?'最后一张，这回我保证！':
        ['嘘，别让机器给你打暗号。','别看我的帽子，它也不会！','我没藏牌。问兔子去！','再来一张，就一张。'][r.total])+
      '<div class="mn-felt"><h3>'+prompt+'</h3>'+(type==='card'?'<strong class="mn-number">'+label(i)+'</strong>':card(anchor))+
      '</div><div class="mn-grid mn-options">'+r.options.map((n,j)=>
        button('answer','<small>'+(j+1)+'</small>'+(numeric?label(n):mark(n)),'','data-option="'+j+'"')).join('')+'</div>'+
      '<div class="mn-feedback" role="status">点选答案，或按对应数字键</div>');
  }
  function answer(j) {
    const r=round;
    if(r.answered || mode!=='play') return;
    r.answered=true;
    const c=data.cards[r.i], ok=r.options[j]===r.i;
    r.total++;
    if(ok) { c.hit++; c.streak++; r.correct++; }
    else { c.miss++; c.streak=0; r.misses.add(r.i); }
    c.last=day();
    c.seen=true;
    save();
    box.querySelector('[data-score]').textContent='答对 '+r.correct+' 题';
    box.querySelectorAll('[data-option]').forEach((button,n)=>{
      button.disabled=true;
      if(r.options[n]===r.i) button.classList.add('mn-right');
      else if(n===j) button.classList.add('mn-bad');
    });
    const last=r.total===r.pool.length;
    box.querySelector('.mn-feedback').innerHTML='<b>'+(ok?'答对了':'正确答案')+'　'+describe(r.i)+'</b>'+
      button('next',last?'看结果':'下一题 ›','mn-go');
    if(last) result=score(false);
    box.querySelector('[data-mn="next"]').focus({preventScroll:false});
  }
  function score(cancelled) {
    const correct=round?.correct||0,total=round?.total||0;
    return {correct,total,perfect:!cancelled&&total>0&&correct===total,quiz:!!round,cancelled};
  }
  function finish() {
    mode='finish';
    result=score(false);
    const r=round;
    render(quizTitle,'<div class="mn-felt"><h3>'+(result.perfect?'全对！':'本轮结束')+'</h3>'+
      '<strong class="mn-number">'+r.correct+' / '+r.total+'</strong><p>答对题数</p></div>'+
      line(result.perfect?'哎呀，出题的人输啦！下次换你考我。':'这几张牌要跟你交朋友，下回还会来。')+
      (r.misses.size?'<div class="mn-misses">'+[...r.misses].map(i=>'<span>'+describe(i)+'</span>').join('')+'</div>':'')+
      button('close','下次见','mn-go'));
  }

  function back() {
    if(!box) return false;
    if(mode==='all')changeMode(cabinetMode);
    else close();
    return true;
  }
  function close() {
    if(!box) return;
    interrupt();
    const done=onDone, final={...(result||score(true)),mastered:summary().mastered};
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
    if(spinEnd&&!['back','mode'].includes(action))return;
    switch(action) {
      case 'mode':return changeMode(b.dataset.mode);
      case 'jump':data.cursor=+b.dataset.index;save();return changeMode('recall');
      case 'uncover':{
        const k=b.dataset.flip;
        if(opened.has(k))opened.delete(k);
        else{
          opened.add(k);
          const index=data.cursor+(k==='before'?-1:k==='after'?1:0);
          data.cards[index].seen=true;
          data.cards[index].revealed=day();
          save();
        }
        return cabinet();
      }
      case 'forward':return move(1);
      case 'backOne':return move(-1);
      case 'close':return close();
      case 'back':return back();
      case 'answer':return answer(+b.dataset.option);
      case 'next':return ask();
    }
  }
  function keys(e) {
    e.stopPropagation();
    if(e.isComposing||e.altKey||e.ctrlKey||e.metaKey) return;
    let action;
    if(e.key==='Escape') action='back';
    else if(mode==='cabinet'){
      action=({ArrowLeft:'backOne',ArrowRight:'forward'})[e.key];
      if(e.key===' '&&!e.target.closest('button'))action='lever';
    }
    else if(mode==='play') {
      if(/^[1-3]$/.test(e.key)) action='answer';
      else if(round.answered && (e.key==='Enter'||e.key===' ')) action='next';
    }
    if(!action) return;
    e.preventDefault();
    if(!e.repeat) box.querySelector(action==='answer'?'[data-option="'+(Number(e.key)-1)+'"]':'[data-mn="'+action+'"]')?.click();
  }
  function open(opts={}) {
    if(box) return;
    if(!storageError) load();
    lastFocus=document.activeElement;
    onDone=opts.onDone;
    result=round=null;
    box=document.createElement('dialog');
    box.id='mnemonica';
    box.setAttribute('aria-labelledby','mn-title');
    box.addEventListener('click',activate);
    box.addEventListener('keydown',keys);
    box.addEventListener('cancel',e=>{ e.preventDefault();back(); });
    document.body.append(box);
    if(opts.mode==='quiz')startQuiz();else changeMode('recall');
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

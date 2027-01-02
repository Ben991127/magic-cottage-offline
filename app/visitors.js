'use strict';
// Standalone edition. A visit is stable across room changes and browser restarts.
window.Visitors=(()=>{
  const people={
    vernon:['Dai Vernon','一楼 · 吧台','午后到夜里，喜欢借狐狸的铜杯。'],
    marlo:['Ed Marlo','一楼 · 咖啡桌','周三、周五十九点过后，给他留杯咖啡。'],
    juan:['Juan Tamariz','二楼 · 牌序机','练完牌序，留心那顶紫帽子。'],
    elmsley:['Alex Elmsley','二楼 · 窗边','早上听见有人数到四，又从一开始，就去看看。'],
    max:['Max Maven','三楼 · 书架旁','夜深了，翻一翻署名 Phil 的书。'],
    rene:['René Lavand','一楼 · 小圆桌','黄昏后，陪他喝杯咖啡，再回前院看月亮。'],
    ascanio:['Arturo de Ascanio','三楼 · 绿绒桌','白天来阁楼找找那位坐不住的黑桃皇后。'],
    tom:['Tom Mullica','一楼 · 酒馆吧台','傍晚他来接班。点他聊聊天、听故事或看魔术，等混熟了，夜里还有拿手好戏。']
  };
  const names={fox:'狐狸酒保',rabbit:'兔子客人',scarf:'红围巾小兔',duke:'Duke',narrator:'小屋',xiaojia:'小加',gathering:'午夜聚会'};
  const label=id=>people[id]?.[0]||names[id]||'小屋';
  const roomFor=id=>({juan:'study',elmsley:'study',max:'attic',ascanio:'attic'})[id]||'tavern';
  const ids=Object.keys(people);
  const stateKey='mc-visitors-v1',prefKey='mc-visitor-settings-v1';
  const dict=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
  function get(key){try{return dict(JSON.parse(localStorage.getItem(key)));}catch{return {};}}
  let reported=false;
  function store(key,value){
    try{ localStorage.setItem(key,JSON.stringify(value)); }
    catch{ if(!reported){notify('本机空间不足，访客记录暂时只保留在本次打开期间。');reported=true;} }
  }
  const {dateKey}=VisitingHours;
  function restore(){
    const d=get(stateKey);
    return {first:typeof d.first==='string'?d.first:dateKey(new Date()),firstAt:d.first?Number(d.firstAt)||0:Date.now(),
      seed:Number(d.seed)||Math.floor(Math.random()*1e9)+1,
      counts:dict(d.counts),flags:dict(d.flags),finds:dict(d.finds),recent:dict(d.recent)};
  }
  let state=restore(),settings=get(prefKey),dialogue=null,ledger=null,stamp='',invited='',inviteDay='';
  const save=()=>store(stateKey,state);
  const recent=id=>VisitingHours.recent(state,id);
  const events=window.matchMedia('(prefers-reduced-motion: reduce)');
  const today=()=>dateKey(new Date());
  const plan=()=>VisitingHours.plan(new Date(),state,settings.quiet,{day:inviteDay,id:invited});

  // Sprite rectangles are hand measured in 1254×1254 transparent atlases.
  const sprites={
    vernon:[99,17,476,550,1],vernon2:[689,17,493,550,1],
    marlo:[142,581,437,673,1],marlo2:[708,581,437,673,1],
    elmsley:[335,10,622,1236,4],
    juan:[78,415,282,415],max:[505,412,254,421],ascanio:[861,415,343,418],
    rene:[53,835,343,418],table:[478,896,282,328],violin:[844,920,350,270],
    cups:[78,156,298,174],letter:[490,134,274,188],lemon:[884,90,282,245],
    fox:[95,48,324,365,2],rabbit:[210,10,400,705,3]
  };
  const portraitsByFile={tom:'684/882','tom-duke':'816/872','fox-seated':'548/1152','vernon-seated':'672/1728'};
  function art(id){
    if(id==='tom-smoke')return TomActs.smokePortrait();
    if(portraitsByFile[id])return '<span class="v-cel v-single" aria-hidden="true" style="aspect-ratio:'+portraitsByFile[id]+'"><img draggable="false" alt="" src="assets/visitors/'+id+'.png"></span>';
    const s=sprites[id];if(!s)return '';
    const [x,y,w,h,a=0]=s, aw=a===3?2172:1254,ah=a===3?724:1254;
    const src=['visitors/friends','visitors/masters','friends','guest','visitors/elmsley'][a];
    return '<span class="v-cel" aria-hidden="true" style="aspect-ratio:'+w+'/'+h+'"><img draggable="false" alt="" src="assets/'+src+'.png" style="width:'+aw*100/w+'%;height:'+ah*100/h+'%;left:'+(-x*100/w)+'%;top:'+(-y*100/h)+'%"></span>';
  }
  function portraits(el){
    for(const node of el.querySelectorAll('[data-visitor-art]')){
      if(!node.firstElementChild)node.innerHTML=art(node.dataset.visitorArt);
    }
  }
  function trigger(cmd,title,html='',cls=''){
    return '<button type="button" class="v-trigger '+cls+'" data-visit="'+cmd+'" title="'+esc(title)+'" aria-label="'+esc(title)+'">'+html+'</button>';
  }
  function visitor(id,pose=id){
    const alt=sprites[pose+'2']?'<span class="v-alternate">'+art(pose+'2')+'</span>':'';
    return trigger(id,'与 '+label(id)+' 聊聊',art(pose)+alt+
      '<span class="v-bubble" aria-hidden="true">•••</span>','v-person v-'+id+(!state.counts[id]?' v-new':''))+
      (pose==='vernon'?'<span class="v-copper" aria-hidden="true">'+art('cups')+'</span>':'');
  }
  function stampFor(p){
    return [p.day,p.period,p.cast.join(','),p.party,p.moon,settings.quiet,!!state.flags.philGoldstein,!!state.flags.marloBow,!!state.finds.scissors,!!state.flags.scarfUpstairs,
      !!state.finds.tomEgg,!!state.finds.tomReopen].join('/');
  }
  let clock;
  function schedule(p){
    clearTimeout(clock);
    if(!document.hidden)clock=setTimeout(tick,Math.max(1,p.next-Date.now()));
  }
  function paint(p=plan()){
    const world=root.querySelector('.world');if(!world)return;
    const has=id=>p.cast.includes(id);
    world.classList.toggle('tom-shift',scene==='tavern'&&has('tom'));
    schedule(p);
    stamp=stampFor(p);
    root.dataset.period=p.period;
    const night=scene==='garden'&&p.moon;
    root.classList.toggle('v-moon',night);
    const url='assets/visitors/'+(night?'night':scene)+'.png';
    const image=world.querySelector('img.art');
    if(image.getAttribute('src')!==url)image.src=url;
    let content='';
    if(scene==='garden'){
      if(night){
        content+=trigger('moon','René 和他的影子','','v-shadow');
        const slate=root.querySelector('.slate');
        if(slate&&!slate.querySelector('.v-poem')){
          slate.innerHTML='<div class="board-heading">'+icon('spark')+'<strong>今日小黑板</strong><time>月下独酌 ›</time></div>'+
            '<div class="v-poem">举杯邀明月，<br>对影成三人。<small>—— 李白《月下独酌》</small></div>';
        }
      }else if(root.querySelector('.v-poem'))blackboard.update();
      if(!settings.quiet&&p.cast.length)content+='<span class="v-stars" aria-hidden="true">✦</span>';
    }else if(scene==='tavern'){
      if(has('vernon'))content+=visitor('vernon',has('tom')?'vernon-seated':'vernon');
      if(has('tom'))content+='<div class="tom-near-rim">'+visitor('tom')+'</div>'+TomBar.counter(trigger,art,state);
      if(has('marlo'))content+=visitor('marlo');
      if(has('rene'))content+=visitor('rene');
      if(!settings.quiet||has('marlo')||has('vernon')){
        content+=trigger('table','桌上的咖啡',art('table')+(state.flags.marloBow?'<b>⋈</b>':''),'v-table');
        content+=trigger('portrait','墙上的剪影',state.finds.scissors?'<i>✦</i>':'','v-portrait');
        if(!has('tom'))content+=trigger('shaker','调酒壶上的倒影','<i>✦</i>','v-shaker');
        if(p.party)content+=trigger('gathering','午夜聚会','✦ 午夜聚会','v-party');
      }
      content+='<button type="button" class="v-trigger v-stairs" data-visit="up" aria-label="前往二楼"></button>';
    }else if(scene==='study'){
      content+=trigger('machine','莫妮卡牌序机','<i>✦</i>','v-machine');
      if(has('juan'))content+=visitor('juan');
      if(has('elmsley'))content+=visitor('elmsley');
      if(has('juan'))content+='<span class="v-violin" aria-hidden="true">'+art('violin')+'</span>';
    }else if(scene==='attic'){
      content+=TomBar.book(trigger);
      if(has('ascanio'))content+=visitor('ascanio');
      if(has('max'))content+=visitor('max');
      content+='<div class="v-booktable" aria-hidden="true"><i></i></div>';
    }
    world.querySelector('.v-layer')?.remove();
    world.insertAdjacentHTML('beforeend','<div class="v-layer">'+content+'</div>');
    CottageRabbits.mount({world,scene,read:key=>state.flags[key],flag:(key,value)=>{state.flags[key]=value;save();},earn});
    const actions=root.querySelector('.pc-room');
    if(actions&&!actions.querySelector('[data-visit]')){
      if(scene==='study')actions.querySelector('.pc-out').insertAdjacentHTML('beforebegin',
        trigger('machine','莫妮卡牌序机',icon('cards')+'<span><b>莫妮卡牌序机</b><small>回忆、邻牌、报位与全副</small></span>'+icon('arrow')));
    }
  }
  function tick(){
    if(document.hidden){clearTimeout(clock);return;}
    document.dispatchEvent(new Event('cottage:clock'));
    const p=plan();
    const poemMissing=scene==='garden'&&p.moon&&!root.querySelector('.v-poem');
    if(!page&&!dialogue&&!ledger&&!Mnemonica.isOpen()&&(stamp!==stampFor(p)||poemMissing))paint(p);
    else schedule(p);
  }
  function remember(id){
    if(!['rehearsal','notes','bar','tricks','reading','machine'].includes(id))return;
    state.recent[id]=Date.now();save();
  }
  function earn(key,title,body){
    if(state.finds[key])return;
    state.finds[key]={title,body,at:Date.now()};save();
    if(dialogue)dialogue.prizes.push(title);
    else notify('访客簿新记下了「'+title+'」');
  }

  // Use a modal dialog so underlying furniture, hotkeys and swipe gestures cannot fire.
  const cancelled=Symbol('dialogue ended');
  function modal(className,title){
    const d=document.createElement('dialog');d.className=className;
    d.setAttribute('aria-label',title);document.body.append(d);
    d.addEventListener('cancel',e=>{e.preventDefault();back();});
    d.addEventListener('keydown',e=>{
      e.stopPropagation();
      if(e.key==='Escape'){e.preventDefault();back();}
    });
    return d;
  }
  function show(d){if(d.showModal)d.showModal();else d.setAttribute('open','');}
  function close(d){if(d.open)d.close?.();d.remove();}
  function finish(){
    const t=dialogue;if(!t)return;
    dialogue=null;clearTimeout(t.timer);
    t.reject?.(cancelled);close(t.box);
    root.classList.remove('v-talking');
    t.origin?.classList.remove('v-speaking');
    if(!t.silent&&t.prizes.length)notify('已收进访客簿 · '+t.prizes.join('、'));
    tick();
  }
  function displayProp(key){
    const stage=dialogue.box.querySelector('.v-stage');
    if(stage.dataset.prop===key)return;
    stage.dataset.prop=key||'';stage.hidden=!key;
    if(key)VisitorProps.show(stage,key);else stage.replaceChildren();
  }
  // Keep the same scene and stage during a trick. Only a change of guest cuts
  // to another table. Narration and the animals can interject without a cut.
  const stillLife={vernon:'cards',marlo:'coffee',rene:'crumbs',moon:'moon',juan:'cards',elmsley:'aeFour',ascanio:'spread',max:'mmPacket',tom:'tmIdle'};
  function frame(t,speaker,prop){
    const box=t.box;
    if(people[speaker])t.host=speaker;
    if(!t.host)return prop;
    const seat=t.outside&&t.host==='rene'?'moon':t.host;
    // A reply without a stage direction keeps the current prop. In particular,
    // the bartender's interjection shouldn't reset Vernon's shadow cutout.
    prop=prop||t.stage.dataset.prop||stillLife[seat];
    if(!box.classList.contains('v-closeup')){
      box.classList.add('v-closeup');
      box.insertAdjacentHTML('afterbegin','<div class="vc-view">'+
        '<div class="vc-wall" aria-hidden="true"><div class="vc-mural"></div><div class="vc-actor"></div></div>'+
        '<div class="vc-table" aria-hidden="true"></div><div class="vc-mat"></div></div>');
      box.querySelector('.vc-mat').append(t.stage);
    }
    const figure=t.host==='tom'&&TomActs.isSmoke(prop)?'tom-smoke':
      t.host==='vernon'&&/^(cups(Left|Right|TakeL|TakeR)|fruit)$/.test(prop)?'vernon2':
      t.host==='marlo'&&prop!=='cards'?'marlo2':t.host;
    if(box.dataset.figure!==figure){
      box.dataset.seat=seat;
      box.dataset.figure=figure;
      box.querySelector('.vc-actor').innerHTML=art(figure);
    }
    const actor=box.querySelector('.vc-actor');
    if(prop.startsWith('juBravo:')){
      if(!actor.querySelector('.juan-finale'))JuanCurtain(actor);
    }else if(actor.querySelector('.juan-finale'))actor.innerHTML=art(figure);
    return prop;
  }
  function completeLine(t){
    clearTimeout(t.timer);
    t.text.textContent=t.full;t.typing=false;
    t.box.classList.add('v-ready');
    t.options.hidden=!t.choices;
    t.next.hidden=!!t.choices||t.required;
    if(t.required)t.stage.querySelector('[data-action]')?.focus({preventScroll:true});
    else if(t.picker)t.picker.focus();
    else if(t.choices)t.options.querySelector('button')?.focus({preventScroll:true});
  }
  // Hold interactive poses for the player, without a dialogue window.
  function silent(t,id,prop,duration){
    if(t!==dialogue)return Promise.reject(cancelled);
    if(!t.silent){
      t.silent=true;
      t.box.classList.add('v-closeup','v-silent');
      t.box.dataset.seat=id;
      t.box.setAttribute('aria-label','银环交响曲');
      t.box.insertAdjacentHTML('afterbegin','<div class="vc-view dv-theatre">'+
        '<div class="dv-floor" aria-hidden="true"></div><div class="dv-performer">'+
        '<img alt="" draggable="false" src="assets/visitors/vernon-standing.png">'+
        '</div><div class="dv-footlights" aria-hidden="true"></div></div>');
      t.box.querySelector('.dv-performer').append(t.stage);
      t.box.querySelector('.v-x').setAttribute('aria-label','离开舞台');
    }
    t.action=!duration;
    t.box.dataset.trick=prop;
    displayProp(prop);
    if(t.action)t.stage.querySelector('[data-action]')?.focus({preventScroll:true});
    return new Promise((resolve,reject)=>{
      t.reject=reject;
      if(!duration)t.resolve=resolve;
      else t.timer=setTimeout(()=>{t.reject=null;resolve();},duration);
    });
  }
  function line(t,id,text,options,prop,action=false,fields=null){
    if(t!==dialogue)return Promise.reject(cancelled);
    return new Promise((resolve,reject)=>{
      t.resolve=resolve;t.reject=reject;t.choices=options;
      t.action=action;
      t.required=action==='required';
      const box=t.box;
      prop=frame(t,id,prop);
      box.dataset.trick=prop||'';
      const aside=id==='fox'&&prop==='fruit';
      if(aside)box.querySelector('.vc-wall').insertAdjacentHTML('beforeend','<div class="vc-bartender">'+art('fox')+'</div>');
      else box.querySelector('.vc-bartender')?.remove();
      box.classList.remove('v-ready');
      box.querySelector('.v-speaker').textContent=label(id);
      const face=box.querySelector('.v-avatar'),portrait=sprites[id]?id:'letter';
      face.innerHTML=id==='xiaojia'?xiaojia.portrait():art(portrait);
      face.classList.toggle('awake',id==='xiaojia');
      face.dataset.person=portrait;
      face.hidden=aside||id==='scarf'||id==='duke'||!!t.host&&t.host===id;
      t.text.textContent='';t.full=text;t.typing=true;
      t.options.hidden=true;t.next.hidden=true;
      t.options.innerHTML=(options||[]).map((v,i)=>'<button data-answer="'+i+'"><i>▶</i>'+esc(v)+'</button>').join('');
      t.options.classList.toggle('v-pick',!!fields);
      t.picker=fields?SpanishActs.picker(t.options,fields):null;
      t.options.style.setProperty('--choices',(options?.length||1)+(fields?.length||0));
      box.querySelector('.v-line').setAttribute('aria-label',text);
      box.querySelector('.v-line').focus({preventScroll:true});
      displayProp(prop);
      const glyphs=Array.from(text);
      let i=0;
      function type(){
        if(t!==dialogue)return;
        if(i===glyphs.length){completeLine(t);return;}
        const g=glyphs[i++];t.text.textContent+=g;
        if(i%4===1&&settings.voice!==false)house.play('tap',{volume:.038,speed:1.35+(i%3)/10});
        t.timer=setTimeout(type,/[？！。，、…]/.test(g)?125:settings.fast?13:38);
      }
      if(settings.instant||events.matches)completeLine(t);else type();
    });
  }
  function answer(t,n){
    if(t!==dialogue||!t.resolve)return;
    if(t.silent&&!Number.isInteger(n))return;
    if(t.typing){completeLine(t);return;}
    if(t.required&&!Number.isInteger(n))return;
    if(t.choices&&(!Number.isInteger(n)||!t.choices[n]||t.options.querySelector('[data-answer="'+n+'"]')?.disabled))return;
    // A hasty tap may finish the reveal, but never skip it altogether.
    if(!t.choices&&!t.action&&t.stage.getAnimations&&/^(?:cup|fruit|crumbs|ct|dv|mm|ju|as|ae|tm)/.test(t.stage.dataset.prop)){
      const bread=t.stage.querySelector('.vp-bread');
      // Tom's hands and the napkin box live on different layers. A single
      // tap settles both before the fox gets to deliver the next line.
      const area=bread||t.box.dataset.figure==='tom-smoke'?t.box.querySelector('.vc-view'):t.stage;
      const effects=(area||t.stage).getAnimations({subtree:true}).filter(a=>a.playState==='running'&&
        (!bread||a.animationName?.startsWith('vb-'))&&
        Number.isFinite(a.effect.getComputedTiming().endTime));
      if(effects.length){effects.forEach(a=>a.finish());return;}
    }
    if(t.picker)n=t.picker.values();
    const done=t.resolve;t.resolve=t.reject=null;done(t.action?(n??0):n);
  }
  function openDialogue(id,host,outside){
    const box=modal('v-dialog','小屋对话');
    root.classList.add('v-talking');
    box.innerHTML='<div class="v-dialog-wrap"><div class="v-stage" hidden></div><div class="v-window">'+
      '<div class="v-speaker"></div><button type="button" class="v-x" aria-label="结束对话">×</button>'+
      '<button type="button" class="v-line"><span class="v-avatar"></span><span class="v-words"></span><i class="v-next" hidden>▼</i></button>'+
      '<div class="v-answers" hidden></div></div></div>';
    const t={box,host,outside,stage:box.querySelector('.v-stage'),prizes:[],origin:root.querySelector('.v-person[data-visit="'+id+'"]'),text:box.querySelector('.v-words'),
      options:box.querySelector('.v-answers'),next:box.querySelector('.v-next')};
    t.origin?.classList.add('v-speaking');
    dialogue=t;
    box.addEventListener('click',e=>{
      if(e.target.closest('.v-x')){finish();return;}
      const control=e.target.closest('[data-action]');
      if(control){
        if(t.action||t.choices){
          if(t.typing)completeLine(t);
          answer(t,Number(control.dataset.action));
        }
        return;
      }
      const cup=e.target.closest('[data-cup]');
      if(cup){
        const sides=t.stage.dataset.prop==='cupsMiddle'?['left','right']:['left','middle','right'];
        if(t.typing)completeLine(t);
        answer(t,sides.indexOf(cup.dataset.cup));return;
      }
      const a=e.target.closest('[data-answer]');
      if(a)answer(t,Number(a.dataset.answer));
      else if(e.target.closest('.v-line,.v-stage,.vc-view')||e.target===box)answer(t);
    });
    box.addEventListener('keydown',e=>{
      if(e.defaultPrevented||e.key==='Escape')return;
      if(t.picker){
        if(!t.typing)t.picker.keydown(e);
        return;
      }
      if(e.repeat){e.preventDefault();return;}
      if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)&&t.choices&&!t.typing){
        e.preventDefault();
        const buttons=Array.from(t.options.children);
        buttons[(buttons.indexOf(document.activeElement)+(['ArrowUp','ArrowLeft'].includes(e.key)?-1:1)+buttons.length)%buttons.length]?.focus();
      }else if(/^[1-9]$/.test(e.key)&&t.choices&&+e.key<=t.choices.length){e.preventDefault();answer(t,+e.key-1);}
    });
    show(box);return t;
  }
  function play(mode){
    return new Promise(resolve=>{
      const t=dialogue;
      Mnemonica.open({mode,onDone:result=>{
        if(!result.cancelled||Mnemonica.summary().today){
          remember('machine');state.flags.practiceDay=today();save();
        }
        if(!t&&result.mastered&&!state.finds.all52)earn('all52','第五十二张','牌序机上每张牌都练过了。');
        resolve(result);
        if(!t)tick();
      }});
    });
  }
  async function talk(id,source='person',replay=''){
    if(dialogue||ledger||page||Mnemonica.isOpen())return;
    const p=plan(),visible=people[id]&&(p.cast.includes(id)||['moon','quiz','person','replay','read','tomBook'].includes(source));
    const t=openDialogue(id,visible?id:'',source==='moon');
    const count=Math.max(0,Number(state.counts[id])||0)+1;
    if(source==='person'&&people[id]){
      state.counts[id]=count;save();
      t.origin?.classList.remove('v-new');
    }
    const context={
      say:(who,text,prop)=>line(t,who,text,null,prop),
      choose:(who,text,answers,prop)=>line(t,who,text,answers,prop),
      action:(who,text,prop)=>line(t,who,text,null,prop,true),
      waitForAction:(who,text,prop)=>line(t,who,text,null,prop,'required'),
      silent:(who,prop,duration)=>silent(t,who,prop,duration),
      select:(who,text,fields,prop)=>line(t,who,text,['确定'],prop,false,fields),
      replay,
      play,end:finish,earn,prop:displayProp,
      here:who=>p.cast.includes(who),at:where=>scene===where,source:what=>source===what,
      flag:(k,v)=>{state.flags[k]=v;save();},read:k=>state.flags[k],has:k=>!!state.finds[k],
      recent,hour:p.hour,day:p.day,evening:p.evening,night:p.night,late:p.period==='late',count,speaker:id,
      reducedMotion:events.matches
    };
    try{await VisitorStories.talk(id,context);}
    catch(e){if(e!==cancelled){console.error(e);notify('对话中断，请重新点一下访客。');}}
    finally{if(t===dialogue)finish();}
  }
  function leaveBook(returnToSettings=false){
    if(!ledger)return;
    close(ledger);ledger=null;
    if(returnToSettings){
      openPanel('settings');
      panels.querySelector('[data-do=visitors]')?.focus({preventScroll:true});
    }else tick();
  }
  function invite(id){
    if(!plan().cast.includes(id)){invited=id;inviteDay=today();}
    leaveBook();
    const where=roomFor(id);
    if(scene!==where)enter(where);else paint();
    root.querySelector('.v-person[data-visit="'+id+'"]')?.focus({preventScroll:true});
  }
  function openBook(){
    if(ledger||dialogue||page!=='settings')return;
    // Replace settings so an invitation or replay can go straight to the room.
    openPanel('');
    ledger=modal('v-journal','访客簿');
    ledger.innerHTML='<header><span>✦ 小屋访客簿</span><button class="v-x" aria-label="合上访客簿" data-book="close">×</button></header>'+
      '<nav><button data-book="people">访客</button><button data-book="finds">纪念册</button><button data-book="prefs">对话设置</button></nav><section></section>';
    ledger.onclick=e=>{
      const btn=e.target.closest('button');if(!btn)return;
      const {book,go,option}=btn.dataset;
      chime();
      if(btn.dataset.read){
        const tale=CottageTales.tales.get(btn.dataset.read);
        if(!canRead(tale))return;
        leaveBook();talk(tale.cast[0],'read',tale.key);return;
      }
      if(btn.dataset.replay){
        const key=btn.dataset.replay,id=VisitorStories.replays[key];
        if(!id||!state.finds[key]||!people[id]||!VisitorStories.available(key,state.flags))return;
        leaveBook();talk(id,'replay',key);return;
      }
      if(book==='close')return leaveBook(true);
      if(book)return bookPage(book);
      if(go){
        if(go==='natural'){invited='';paint();bookPage('people');return;}
        if(go==='moon'){
          if(!state.finds.moon)return;
          const p=plan();
          if(!p.night){leaveBook();talk('rene','moon');return;}
          state.flags.moonSeen=p.evening;save();leaveBook();enter('garden');return;
        }
        if(ids.includes(go))invite(go);
        return;
      }
      if(option){
        if(option==='speed'){
          const speed=btn.dataset.speed;
          settings.fast=speed==='fast';settings.instant=speed==='instant';
        }else if(option==='voice')settings.voice=settings.voice===false;
        else if(option==='quiet'){settings.quiet=!settings.quiet;invited='';}
        store(prefKey,settings);paint();bookPage('prefs');
      }
    };
    bookPage('people');show(ledger);
  }
  const aliases={vernon:'戴 弗农 教授 维农',marlo:'艾德 爱德华 马洛',juan:'胡安 塔马里斯 塔马里兹',ascanio:'阿斯卡尼奥 阿图罗',elmsley:'亚历克斯 埃尔姆斯利 艾尔姆斯利',max:'麦克斯 马文 麦文 Phil Goldstein',rene:'Rene 雷内 拉凡 拉万',fox:'fox 酒吧 吧台',tom:'汤姆 穆里卡 穆利卡 Mulica Tom-Foolery'};
  const misc={vernon:'natural lemons hh foxPortrait scissors clippings',marlo:'coffee napkin methods faro lastTry afterCoffee',juan:'quiz hatOff all52 encore perfectQuiz reverseQuiz warmCup',rene:'moon slow',max:'mini focus phil'};
  const pairs={whyTurn:['vernon','marlo'],young:['vernon','marlo'],oldFriend:['max','vernon'],breathe:['juan','vernon'],gloves:['juan','marlo'],portrait:ids,gathering:ids};
  const categories=['全部','魔术','故事','心得','相遇','足迹','收藏'];
  const starIcon='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 2 15 9 22.5 9.6 16.8 14.5 18.5 22 12 18 5.5 22 7.2 14.5 1.5 9.6 9 9Z"/></svg>';
  const canRead=tale=>!!tale&&(!!state.finds[tale.key]||CottageTales.started(state.flags,tale));
  const filter={category:'全部',person:'',query:''};
  function album(entries){
    const {titles,replays,available}=VisitorStories;
    const items=new Map();
    // Give each find a permanent place, even on a fresh profile.
    for(const [id,keys] of Object.entries(misc)){
      for(const key of keys.split(' '))items.set(key,{cast:[id],kind:'足迹'});
    }
    items.set('redScarf',{cast:[],kind:'足迹'});
    for(const [key,cast] of Object.entries(pairs))items.set(key,{cast,kind:'相遇'});
    for(const [key,saved] of entries){
      items.set(key,{...items.get(key),title:saved.title,body:saved.body});
    }
    const update={lady:'从右臂下找回皇后，又让她坐回两对红牌正中。',palms:'小兔一开始保管的牌上，出现了你的亲笔签名。'};
    const names={fourCard:'The Four Card Trick Joker',palms:'Between Your Palms 签名 红围巾小兔',acaan:'ACAAN',lady:'The Restless Lady 皇后',knives:'Navajas',vernonFour:'Daley 红黑'};
    for(const [key,id] of Object.entries(replays)){
      const memory=CardTable.memories.get(key);
      items.set(key,{kind:'魔术',cast:[id],title:memory?.title||titles[key],keywords:[titles[key],names[key]].join(' '),body:update[key]||memory?.body||items.get(key)?.body});
    }
    for(const t of CottageTales.tales.values())items.set(t.key,{...t,body:t.lines[0][1]});
    const stars=dict(state.flags.albumStars);
    const all=Array.from(items,([key,row],index)=>{
      const saved=state.finds[key],tale=CottageTales.tales.get(key);
      const partial=!!tale&&CottageTales.started(state.flags,tale);
      const seen=!!saved||partial;
      const cast=row.cast||[];
      // Never index a hidden title, text or internal id, even for a pre-0.25 star.
      const text=seen?[row.title,row.keywords,row.body,...cast.map(i=>label(i)+' '+aliases[i])].join(' ').toLowerCase():'';
      return {...row,kind:row.kind||'足迹',cast,key,index,saved,partial,seen,text,star:seen&&!!stars[key]};
    });
    const section=ledger.querySelector('section');
    section.innerHTML='<div class="album-tools"><div class="album-search">'+
      '<input type="search" placeholder="搜索已发现的回忆" aria-label="搜索纪念册">'+
      '<button class="album-person" aria-expanded="false" aria-controls="album-guests"></button></div>'+
      '<div id="album-guests" hidden>'+['',...ids,'fox'].map(i=>'<button data-person-filter="'+i+'">'+(i?label(i):'所有访客')+'</button>').join('')+'</div>'+
      '<div class="album-cats">'+categories.map(k=>'<button data-category="'+k+'">'+k+'</button>').join('')+'</div>'+
      '<div class="album-total" role="status"></div></div><div class="v-memories"></div>';
    const query=section.querySelector('input'),list=section.querySelector('.v-memories');
    const picker=section.querySelector('.album-person'),guests=section.querySelector('#album-guests');
    function expand(open){
      guests.hidden=!open;
      picker.setAttribute('aria-expanded',open);
    }
    picker.onclick=()=>expand(guests.hidden);
    query.value=filter.query;
    query.onfocus=()=>expand(false);
    query.oninput=()=>{filter.query=query.value;draw();};
    for(const b of guests.children)b.onclick=()=>{
      filter.person=b.dataset.personFilter;expand(false);draw();picker.focus({preventScroll:true});
    };
    for(const b of section.querySelectorAll('[data-category]'))b.onclick=()=>{
      filter.category=b.dataset.category;expand(false);draw();
    };
    function memory(t){
      const {key,title,cast,saved,partial}=t;
      let action='';
      if(saved&&replays[key])action=available(key,state.flags)?'<button data-replay="'+key+'" aria-label="重演 '+esc(title)+'">重演</button>':'<small>等小兔回到一楼再开场。</small>';
      else if(CottageTales.tales.has(key))action='<button data-read="'+key+'">'+(partial?'继续听':'重读')+'</button>';
      else if(key==='moon')action='<button data-go="moon">重温</button>';
      const who=cast.length===ids.length?'全体访客':cast.map(label).join(' 和 ')||'小屋';
      const date=Number(saved?.at)>0?dateKey(new Date(Number(saved.at))):'';
      return '<article class="album-card" data-kind="'+t.kind+'">'+
        '<div class="album-head"><span class="album-face">'+art(cast[0]||'rabbit')+'</span>'+
        '<div><small><b>'+t.kind+'</b>'+esc(who)+'</small><strong>'+esc(title)+'</strong></div>'+
        '<button class="album-star" data-star="'+esc(key)+'" aria-label="收藏 '+esc(title)+'" aria-pressed="'+t.star+'">'+starIcon+'</button></div>'+
        (t.body?'<p>'+esc(t.body)+'</p>':'')+'<div class="album-foot">'+
        (date?'<time datetime="'+date+'">'+date+'</time>':'')+action+'</div></article>';
    }
    // A fragment has no action, key, title, story text or alternate label with a spoiler.
    function fragment(t){
      const i=t.index,room=t.cast.length?roomFor(t.cast[0]):'garden';
      const details={cups:'cups',lemons:'lemon',coffee:'table',afterCoffee:'table',encore:'violin'};
      const piece=details[t.key]||(t.kind==='故事'&&i%3===0?'letter':'');
      const backdrop='assets/visitors/'+room+'.png';
      return '<div class="album-fragment" aria-disabled="true" role="img" aria-label="未发现的'+t.kind+'">'+
        '<div aria-hidden="true" class="album-glimpse"><i style="background-image:url('+backdrop+');background-position:'+
        (i*43%91+5)+'% '+(i*17%81+10)+'%">'+art(piece)+'</i></div><span aria-hidden="true">'+t.kind+'</span></div>';
    }
    function draw(keep=false){
      const scroll=list.scrollTop;
      const {category,person}=filter;
      const words=filter.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
      for(const b of section.querySelectorAll('[data-category]'))b.setAttribute('aria-pressed',b.dataset.category===category);
      picker.textContent=person?label(person):'所有访客';
      for(const b of guests.children)b.setAttribute('aria-pressed',b.dataset.personFilter===person);
      const rows=all.filter(t=>(category==='全部'||(category==='收藏'?t.star:t.kind===category))&&
        (!person||t.cast.includes(person))&&words.every(w=>t.text.includes(w)));
      const found=rows.filter(t=>t.seen).sort((a,b)=>Number(b.partial)-Number(a.partial)||(b.saved?.at||0)-(a.saved?.at||0));
      // Scatter the scraps in a stable order so one guest does not fill the page.
      const locked=rows.filter(t=>!t.seen).sort((a,b)=>a.index*37%101-b.index*37%101);
      const total=section.querySelector('.album-total');
      total.innerHTML=words.length||category==='收藏'?'共 '+found.length+' 条':
        '<progress value="'+found.length+'" max="'+(rows.length||1)+'" aria-label="收集进度"></progress>已发现 '+found.length+' / '+rows.length;
      let out='';
      if(state.finds.portrait&&!person&&!words.length&&['全部','相遇'].includes(category)){
        out='<div class="v-souvenir" aria-label="小屋合影">'+['vernon','marlo','juan','rabbit','elmsley','max','rene','ascanio','tom'].map(art).join('')+'</div>';
      }
      out+=found.map(memory).join('');
      if(locked.length)out+='<div class="album-fragments">'+locked.map(fragment).join('')+'</div>';
      list.innerHTML=out||'<p class="album-empty">'+(category==='收藏'&&!words.length&&!person?'点亮回忆右上角的星星，就能在这里找到它。':'没有找到回忆，试试其他关键词或分类。')+'</p>';
      list.scrollTop=keep?scroll:0;
    }
    list.onclick=e=>{
      const star=e.target.closest('[data-star]');
      if(!star)return;
      const row=all.find(r=>r.key===star.dataset.star&&r.seen);
      if(!row)return;
      row.star=!row.star;
      stars[row.key]=row.star;state.flags.albumStars=stars;save();
      if(filter.category==='收藏')draw(true);
      else star.setAttribute('aria-pressed',row.star);
    };
    draw();
  }
  function bookPage(tab){
    const p=plan();
    const section=ledger.querySelector('section');
    section.classList.toggle('album-view',tab==='finds');
    ledger.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.book===tab));
    const entries=Object.entries(state.finds).filter(([k,e])=>typeof e?.title==='string'&&!VisitorStories.retired.has(k)).sort((a,b)=>b[1].at-a[1].at);
    let html='';
    if(tab==='people'){
      const num=p.cast.length;
      html='<div class="v-intro"><div><strong>'+(p.party?'今晚难得齐聚':num?'现在有 '+num+' 位访客':'此刻小屋很安静')+'</strong>'+
        (invited&&inviteDay===p.day?'<button data-go="natural" aria-label="结束对 '+label(invited)+' 的邀请">结束邀请</button>':'')+'</div>'+
        '<p>已结识 '+ids.filter(i=>state.counts[i]).length+' / '+ids.length+' 位访客。点人物打个招呼，说不定他正好有故事或魔术想和你分享。</p></div>'+
        '<div class="v-list">'+ids.map(id=>{
          const here=p.cast.includes(id);
          return '<button data-go="'+id+'"><i>'+art(id==='tom'?'tom-duke':id)+'</i><span><b>'+label(id)+'</b><em>'+people[id][1]+'</em><small>'+people[id][2]+'</small></span><strong class="'+(here?'present':'')+'">'+(here?'去见他':'邀请')+'</strong></button>';
        }).join('')+'</div>';
    }else if(tab==='finds'){
      return album(entries);
    }else{
      const speed=settings.instant?'instant':settings.fast?'fast':'normal';
      html='<div class="v-options"><h3>对白速度</h3><div class="v-tools">'+[['normal','逐字'],['fast','轻快'],['instant','整句']].map(([key,name])=>'<button data-option="speed" data-speed="'+key+'" aria-pressed="'+(speed===key)+'">'+name+'</button>').join('')+'</div>'+
        '<p>轻点文字可立即显示整句，再点继续。电脑上可用回车键、方向键和数字键。</p>'+
        '<button data-option="voice">逐字提示音 <b>'+(settings.voice===false?'关':'开')+'</b></button><p>同时受小屋音效开关控制。</p>'+
        '<button data-option="quiet">自动来访 <b>'+(settings.quiet?'关':'开')+'</b></button><p>关掉后仍能手动邀请和使用牌序机。进度会随完整备份一起保存。</p></div>';
    }
    section.innerHTML=html;section.scrollTop=0;
  }
  function back(){
    if(Mnemonica.isOpen()){Mnemonica.back();return true;}
    if(dialogue){finish();return true;}
    if(ledger){leaveBook(true);return true;}
    return CottageRabbits.back();
  }
  const sources={shaker:'max',table:'marlo',portrait:'vernon',moon:'rene'};
  root.addEventListener('click',e=>{
    if(e.defaultPrevented||page||ledger||dialogue||Mnemonica.isOpen())return;
    if(scene==='tavern'&&e.target.closest('[data-pal=fox]')){
      if(!plan().cast.length)talk('fox');
      return;
    }
    const b=e.target.closest('[data-visit]');if(!b)return;
    const cmd=b.dataset.visit;
    chime();
    if(cmd==='machine')play('machine');
    else if(cmd==='up')enter('study');
    else if(cmd==='tomBook'||cmd==='tomGuest')talk('tom',cmd);
    else if(sources[cmd])talk(sources[cmd],cmd);
    else talk(cmd);
  });
  document.addEventListener('cottage:scene',()=>paint());
  document.addEventListener('cottage:panel',e=>{remember(e.detail.id);if(!e.detail.id)tick();});
  document.addEventListener('cottage:rehearsal',()=>remember('rehearsal'));
  document.addEventListener('cottage:restored',()=>{
    state=restore();settings=get(prefKey);invited='';stamp='';tick();
  });
  window.addEventListener('storage',e=>{
    if(e.key===stateKey)state=restore();
    if(e.key===prefKey)settings=get(prefKey);
    tick();
  });
  document.addEventListener('visibilitychange',tick);
  window.addEventListener('focus',tick);
  window.addEventListener('pageshow',tick);
  if(!get(stateKey).first)save();
  return {back,portraits,openBook};
})();

'use strict';
// Standalone edition. A visit is stable across room changes and browser restarts.
window.Visitors=(()=>{
  const people={
    vernon:['Dai Vernon','一楼 · 吧台','午后到夜里，喜欢借狐狸的铜杯。'],
    marlo:['Ed Marlo','一楼 · 咖啡桌','周三、周五十九点过后，给他留杯咖啡。'],
    juan:['Juan Tamariz','二楼 · 牌序机','练完牌序，留心那顶紫帽子。'],
    elmsley:['Alex Elmsley','二楼 · 窗边','听见有人数到四，又从一开始，就去看看。'],
    max:['Max Maven','三楼 · 书架旁','傍晚以后，翻一翻署名 Phil 的书。'],
    rene:['René Lavand','一楼 · 小圆桌','黄昏后，陪他喝杯咖啡，再回前院看月亮。'],
    ascanio:['Arturo de Ascanio','三楼 · 绿绒桌','来阁楼找找那位坐不住的黑桃皇后。']
  };
  const names={fox:'狐狸酒保',rabbit:'兔子客人',scarf:'红围巾小兔',narrator:'小屋',xiaojia:'小加',gathering:'午夜聚会'};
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
  const dateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  function restore(){
    const d=get(stateKey);
    return {first:typeof d.first==='string'?d.first:dateKey(new Date()),seed:Number(d.seed)||Math.floor(Math.random()*1e9)+1,
      counts:dict(d.counts),flags:dict(d.flags),finds:dict(d.finds),recent:dict(d.recent)};
  }
  let state=restore(),settings=get(prefKey),dialogue=null,ledger=null,stamp='',invited='',inviteDay='';
  const save=()=>store(stateKey,state);
  const recent=id=>{const delta=Date.now()-Number(state.recent[id]);return delta>=0&&delta<45*60*1000;};
  const events=window.matchMedia('(prefers-reduced-motion: reduce)');
  const today=()=>dateKey(new Date());
  function plan(date=new Date()){
    const day=dateKey(date),hour=date.getHours(),night=hour>=18||hour<5;
    let seed=state.seed;
    for(const c of day)seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0;
    const draw=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const special=[3,5].includes(date.getDay())&&hour>=19;
    const gathering=hour<2&&draw()<.15;
    const roster=[];
    function add(id){if(id&&!roster.includes(id))roster.push(id);}
    if(inviteDay===day)add(invited);
    if(!settings.quiet){
      if(gathering) ids.forEach(add);
      if(recent('machine'))add('juan');
      if(recent('rehearsal')||recent('reading'))add('ascanio');
      if(special)add('marlo');
      if(day===state.first){
        add('juan');add('vernon');add('marlo');
      }else{
        // Same cast throughout the morning, afternoon, evening or after-hours session.
        const limit=[0,1,1,2,2,2,3,3][Math.floor(draw()*8)];
        const set=[['vernon',hour>=12&&hour<23?5:1],['juan',3],['marlo',night?3:2],
          ['rene',night?6:hour>=16?3:0],['max',night?3:1],['ascanio',3],['elmsley',3]];
        for(let i=0;i<[5,12,16,18,22].filter(h=>hour>=h).length;i++)draw();
        set.filter(([,w])=>w).map(([id,w])=>[id,Math.pow(draw(),1/w)]).sort((a,b)=>b[1]-a[1]).slice(0,limit).forEach(([id])=>add(id));
      }
    }
    return {day,hour,night,party:gathering&&!settings.quiet,cast:roster.slice(0,gathering?ids.length:3),
      moon:state.flags.moonSeen===day};
  }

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
  function art(id){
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
  function visitor(id){
    const alt=sprites[id+'2']?'<span class="v-alternate">'+art(id+'2')+'</span>':'';
    return trigger(id,'与 '+label(id)+' 聊聊',art(id)+alt+
      '<span class="v-bubble" aria-hidden="true">•••</span>','v-person v-'+id+(!state.counts[id]?' v-new':''))+
      (id==='vernon'?trigger('cups','请 Vernon 表演三杯球',art('cups'),'v-copper'):'');
  }
  function stampFor(p){
    return [p.day,p.hour,p.cast.join(','),p.party,p.moon,settings.quiet,!!state.flags.marloBow,!!state.finds.scissors,!!state.flags.scarfUpstairs].join('/');
  }
  function paint(){
    const world=root.querySelector('.world');if(!world)return;
    const p=plan(),has=id=>p.cast.includes(id);
    stamp=stampFor(p);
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
      if(has('vernon'))content+=visitor('vernon');
      if(has('marlo'))content+=visitor('marlo');
      if(has('rene'))content+=visitor('rene');
      if(!settings.quiet||has('marlo')||has('vernon')){
        content+=trigger('table','桌上的咖啡',art('table')+(state.flags.marloBow?'<b>⋈</b>':''),'v-table');
        content+=trigger('portrait','墙上的剪影',state.finds.scissors?'<i>✦</i>':'','v-portrait');
        content+=trigger('shaker','调酒壶上的倒影','<i>✦</i>','v-shaker');
        if(p.party)content+=trigger('gathering','午夜聚会','✦ 午夜聚会','v-party');
      }
      content+='<button type="button" class="v-trigger v-stairs" data-visit="up" aria-label="前往二楼"></button>';
    }else if(scene==='study'){
      content+=trigger('machine','Juan 的莫妮卡牌序机','<i>✦</i>','v-machine');
      if(has('juan'))content+=visitor('juan');
      if(has('elmsley'))content+=visitor('elmsley');
      if(has('juan'))content+=trigger('car','和 Juan 一起推小红车',art('violin'),'v-violin');
    }else if(scene==='attic'){
      if(has('ascanio'))content+=visitor('ascanio');
      if(has('max'))content+=visitor('max');
      content+=trigger('focus','翻开 Phil Goldstein 的《Focus》','','v-focus');
    }
    world.querySelector('.v-layer')?.remove();
    world.insertAdjacentHTML('beforeend','<div class="v-layer">'+content+'</div>');
    CottageRabbits.mount({world,scene,read:key=>state.flags[key],flag:(key,value)=>{state.flags[key]=value;save();},earn});
    const actions=root.querySelector('.pc-room');
    if(actions&&!actions.querySelector('[data-visit]')){
      if(scene==='study')actions.querySelector('.pc-out').insertAdjacentHTML('beforebegin',
        trigger('machine','莫妮卡牌序机',icon('cards')+'<span><b>莫妮卡牌序机</b><small>背牌、抽考与复习</small></span>'+icon('arrow')));
    }
  }
  function tick(){
    if(page||document.hidden||dialogue||ledger||Mnemonica.isOpen())return;
    if(stamp!==stampFor(plan()))paint();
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
  const stillLife={vernon:'cups',marlo:'coffee',rene:'crumbs',moon:'moon',juan:'cards',elmsley:'aeFour',ascanio:'spread',max:'mmPacket'};
  function frame(t,speaker,prop){
    const box=t.box;
    if(people[speaker])t.host=speaker;
    if(!t.host)return prop;
    const seat=t.outside&&t.host==='rene'?'moon':t.host;
    prop=prop||stillLife[seat];
    if(!box.classList.contains('v-closeup')){
      box.classList.add('v-closeup');
      box.insertAdjacentHTML('afterbegin','<div class="vc-view">'+
        '<div class="vc-wall" aria-hidden="true"><div class="vc-mural"></div><div class="vc-actor"></div></div>'+
        '<div class="vc-table" aria-hidden="true"></div><div class="vc-mat"></div></div>');
      box.querySelector('.vc-mat').append(t.stage);
    }
    const figure=t.host==='vernon'&&/^(cups(Left|Right|TakeL|TakeR)|fruit)$/.test(prop)?'vernon2':
      t.host==='marlo'&&prop!=='cards'?'marlo2':t.host;
    if(box.dataset.figure!==figure){
      box.dataset.seat=seat;
      box.dataset.figure=figure;
      box.querySelector('.vc-actor').innerHTML=art(figure);
    }
    return prop;
  }
  function completeLine(t){
    clearTimeout(t.timer);
    t.text.textContent=t.full;t.typing=false;
    t.box.classList.add('v-ready');
    t.options.hidden=!t.choices;
    t.next.hidden=!!t.choices;
    if(t.picker)t.picker.focus();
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
      face.hidden=aside||id==='scarf'||!!t.host&&t.host===id;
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
    if(t.choices&&(!Number.isInteger(n)||!t.choices[n]))return;
    // A hasty tap may finish the reveal, but never skip it altogether.
    if(!t.choices&&!t.action&&t.stage.getAnimations&&/^(?:cup|fruit|crumbs|ct|dv|mm|ju|as|ae)/.test(t.stage.dataset.prop)){
      const bread=t.stage.querySelector('.vp-bread');
      const area=bread?t.box.querySelector('.vc-view'):t.stage;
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
  function play(mode,guest=''){
    return new Promise(resolve=>{
      const t=dialogue;
      Mnemonica.open({mode,guest,allowQuiz:!t&&guest==='juan',onDone:result=>{
        if(!result.cancelled||Mnemonica.summary().today){
          remember('machine');state.flags.practiceDay=today();save();
        }
        if(!t&&result.mastered&&!state.finds.all52)earn('all52','第五十二张','牌序机上每张牌都练过了。');
        resolve(result);
        if(!t)tick();
        if(result.askJuan)talk('juan','quiz');
      }});
    });
  }
  async function talk(id,source='person',replay=''){
    if(dialogue||ledger||page||Mnemonica.isOpen())return;
    const p=plan(),visible=people[id]&&(p.cast.includes(id)||['moon','quiz','cups','person','replay'].includes(source));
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
      silent:(who,prop,duration)=>silent(t,who,prop,duration),
      select:(who,text,fields,prop)=>line(t,who,text,['确定'],prop,false,fields),
      replay,
      play:mode=>play(mode,'juan'),end:finish,earn,prop:displayProp,
      here:who=>p.cast.includes(who),at:where=>scene===where,source:what=>source===what,
      flag:(k,v)=>{state.flags[k]=v;save();},read:k=>state.flags[k],has:k=>!!state.finds[k],
      recent,hour:p.hour,day:p.day,count,speaker:id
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
      if(btn.dataset.replay){
        const key=btn.dataset.replay,id=VisitorStories.replays[key];
        if(!id||!state.finds[key]||!people[id]||!VisitorStories.available(key,state.flags))return;
        leaveBook();talk(id,'replay',key);return;
      }
      if(book==='close')return leaveBook(true);
      if(book)return bookPage(book);
      if(go){
        if(go==='party'){leaveBook();talk('gathering');return;}
        if(go==='machine'){leaveBook();if(scene!=='study')enter('study');play('machine',plan().cast.includes('juan')?'juan':'');return;}
        if(go==='natural'){invited='';paint();bookPage('people');return;}
        if(go==='moon'){state.flags.moonSeen=today();save();leaveBook();enter('garden');return;}
        invite(go);return;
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
  function bookPage(tab){
    const p=plan();
    const section=ledger.querySelector('section');
    ledger.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.book===tab));
    const entries=Object.entries(state.finds).filter(([k,e])=>typeof e?.title==='string'&&!VisitorStories.retired.has(k)).sort((a,b)=>b[1].at-a[1].at);
    let html='';
    if(tab==='people'){
      const num=p.cast.length;
      html='<div class="v-intro"><strong>'+(p.party?'今晚难得齐聚':num?'现在有 '+num+' 位访客':'此刻小屋很安静')+'</strong>'+
        '<p>按本机日期和时段来访。点人物聊天，也可以邀请一位朋友今天来坐坐。</p></div>'+
        '<div class="v-list">'+ids.map(id=>{
          const here=p.cast.includes(id);
          return '<button data-go="'+id+'"><i>'+art(id)+'</i><span><b>'+label(id)+'</b><em>'+people[id][1]+'</em><small>'+people[id][2]+'</small></span><strong class="'+(here?'present':'')+'">'+(here?'去见他':'邀请')+'</strong></button>';
        }).join('')+'</div><div class="v-tools"><button data-go="machine">练习莫妮卡牌序</button>'+
        (invited&&inviteDay===p.day?'<button data-go="natural">结束邀请</button>':'')+'</div>';
    }else if(tab==='finds'){
      const met=ids.filter(id=>state.counts[id]>0).length;
      html='<div class="v-intro"><strong>已结识 '+met+' / '+ids.length+' 位 · 收集 '+entries.length+' 段回忆</strong><p>试试墙上的剪影、桌上的咖啡，或翻开阁楼的《Focus》。</p></div>';
      if(state.finds.portrait)html+='<div class="v-souvenir" role="img" aria-label="小屋合影，七位魔术师和兔子">'+
        ['vernon','marlo','juan','rabbit','elmsley','max','rene','ascanio'].map(art).join('')+'</div>';
      if(state.finds.moon)html+='<button class="v-book-action" data-go="moon">重温 · 举杯邀明月</button>';
      if(met===ids.length||state.finds.gathering)html+='<button class="v-book-action" data-go="party">✦ 七人齐聚 · 留下合影</button>';
      html+='<div class="v-memories">'+entries.map(([key,saved])=>{
        const e=CardTable.memories.get(key)||saved;
        const replay=Object.prototype.hasOwnProperty.call(VisitorStories.replays,key);
        const again=!replay?'':VisitorStories.available(key,state.flags)?
          '<button type="button" data-replay="'+esc(key)+'" aria-label="重演 '+esc(e.title)+'">▶ 重演</button>':
          '<small>等红围巾小兔从二楼回来再开场。</small>';
        return '<article><strong>✦ '+esc(e.title)+'</strong><time>'+esc(dateKey(new Date(Number(saved.at))))+'</time><p>'+esc(e.body)+'</p>'+again+'</article>';
      }).join('')+'</div>';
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
  const sources={cups:'vernon',shaker:'max',table:'marlo',portrait:'vernon',focus:'max',moon:'rene',car:'juan'};
  root.addEventListener('click',e=>{
    const b=e.target.closest('[data-visit]');if(e.defaultPrevented||!b||page||ledger||dialogue||Mnemonica.isOpen())return;
    const cmd=b.dataset.visit;
    chime();
    if(cmd==='machine')play('machine',plan().cast.includes('juan')?'juan':'');
    else if(cmd==='up')enter('study');
    else if(sources[cmd])talk(sources[cmd],cmd);
    else talk(cmd);
  });
  document.addEventListener('cottage:scene',paint);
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
  setInterval(tick,30000);
  if(!get(stateKey).first)save();
  return {back,portraits,openBook};
})();

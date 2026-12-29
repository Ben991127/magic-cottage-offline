'use strict';

// The same origin and store back both layouts. Resizing never reloads a draft.
const computer=(()=>{
  const media=matchMedia('(min-width: 900px) and (min-height: 500px)');
  const wide=()=>media.matches&&!window.CottageBackup&&location.hostname!=='appassets.androidplatform.net';
  const html=document.documentElement;
  const sections=[
    ['home','小屋前院','home'],['tricks','魔术木桌','cards'],['bar','酒馆吧台','mug'],
    ['notes','灵感便签','note'],['books','私人藏书阁','library'],['blackboard','今日小黑板','spark']
  ];
  const symbol=id=>id==='home'?'<img alt="" src="assets/cottage.svg">':icon(id);
  let nav,active=false;
  function create(){
    nav=document.createElement('nav');
    nav.id='pc-nav';
    nav.setAttribute('aria-label','小屋导航');
    nav.innerHTML='<button data-jump="home" class="pc-brand brand" aria-label="魔法小屋，返回前院"><img alt="" src="assets/hat.svg"><div><h1>魔法小屋</h1><span>MAGIC COTTAGE</span></div></button>'+
      '<div class="pc-divider" aria-hidden="true"></div>'+
      sections.map(([id,name,glyph])=>'<button data-jump="'+id+'" class="pc-link">'+symbol(glyph)+name+'</button>').join('')+
      '<div class="pc-space"></div>'+
      '<button class="pc-guide" data-jump="help" title="使用指引">'+xiaojia.portrait()+'<span>使用指引</span></button>'+
      '<div class="pc-divider" aria-hidden="true"></div>'+
      '<button class="pc-link" data-jump="backup">'+icon('chest')+'备份与恢复</button>'+
      '<div class="pc-utils"><button class="pc-link" data-jump="settings">'+icon('gear')+'设置</button><button data-jump="sound"></button></div>';
    document.body.insertBefore(nav,root);
    nav.querySelectorAll('[data-jump]').forEach(el=>{if(!el.title)el.title=el.textContent.trim();});
    nav.onclick=e=>{
      const id=e.target.closest('[data-jump]')?.dataset.jump;
      if(!id||!active||nav.inert)return;
      if(id==='sound'){togglePref('sound');return;}
      if(page===id)return;
      const proceed=()=>{
        chime();
        if(id==='home'){
          openPanel('');
          if(!page&&scene!=='garden')enter('garden');
          return;
        }
        if(id==='tricks'||id==='notes'){category=query='';deskData.clear();}
        openPanel(id);
      };
      if(getDraft()) ask('放弃刚才的内容？','便签尚未保存，离开后会丢失这次输入。','放弃',proceed);
      else proceed();
    };
  }
  const getDraft=()=>page==='notes'&&panels.querySelector('#jot textarea')?.value.trim();
  function refresh(){
    if(!active||!nav)return;
    const sound=nav.querySelector('[data-jump=sound]');
    const label=prefs.sound?'关闭声音':'开启声音';
    if(sound.title!==label){sound.title=label;sound.setAttribute('aria-label',label);sound.innerHTML=icon(prefs.sound?'sound':'mute');}
    const total=root.querySelector('[data-total]');
    if(total)total.textContent=scene==='tavern'?records.tricks.length+' 条记录':records.notes.length+' 条便签';
  }
  function reflect(){
    const full=['tricks','notes','books','reading','bar'].includes(page);
    panels.classList.toggle('pc-surface',active&&full);
    if(!active||!nav)return;
    nav.inert=!!page&&!full;
    const current=({reading:'books',trick:'tricks',detail:'tricks',batch:'tricks',note:'notes',sounds:'settings'})[page]||page||'home';
    nav.querySelectorAll('.pc-link').forEach(el=>{
      if(el.dataset.jump===current)el.setAttribute('aria-current','page');
      else el.removeAttribute('aria-current');
    });
    refresh();
  }
  function decorate(){
    if(!active)return;
    if(scene!=='garden'){
      const entry=(id,glyph,title,caption)=>'<button data-do="'+id+'">'+icon(glyph)+'<span><b>'+title+'</b><small>'+caption+'</small></span>'+icon('arrow')+'</button>';
      const total='<span data-total></span>';
      const actions=scene==='tavern'?entry('tricks','cards','魔术木桌',total)+entry('bar','mug','酒馆吧台','节目编排与排练'):
        scene==='study'?entry('notes','note','灵感便签',total):
        entry('books','library','打开书架','浏览和导入藏书')+entry('resume','note','继续阅读',esc(library.lastTitle()));
      root.insertAdjacentHTML('beforeend','<div class="pc-room">'+actions+'<button class="pc-out" data-do="back">'+icon('back')+'回到前院</button></div>');
    }
    reflect();
  }
  function resize(){
    if(wide()===active)return;
    active=wide();
    html.classList.toggle('computer',active);
    if(active)create();else{nav?.remove();nav=null;}
    if(root.firstChild){
      renderScene();reflect();
      if(page==='tricks'){
        const id=active?'':desktopDesk.selection;
        openPanel('tricks');
        if(id){
          const list=panels.querySelectorAll('.record');
          [...list].find(el=>el.dataset.id===id)?.scrollIntoView({block:'center'});
        }
      }else if(page==='welcome')openPanel('welcome');
      else if(page) panels.querySelector('.journal')?.setAttribute('aria-modal',String(!panels.classList.contains('pc-surface')));
      document.dispatchEvent(new Event('computerchange'));
    }
  }
  function init(){
    resize();
    if(media.addEventListener) media.addEventListener('change',resize);else media.addListener(resize);
    document.addEventListener('keydown',e=>{
      if(!active||e.isComposing||document.querySelector('dialog[open]'))return;
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'&&['trick','note'].includes(page)){
        e.preventDefault();document.getElementById('editor').requestSubmit();
      }
    });
  }
  return {init,reflect,decorate,refresh,get active(){return active;}};
})();

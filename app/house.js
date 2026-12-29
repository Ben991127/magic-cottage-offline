// Atlas rectangles are in source pixels. Only the active animation frame is painted.
const house=(()=>{
  function cel(name,rect,guest=false){
    const [x,y,w,h]=rect;
    const [width,height]=guest?[2172,724]:[1254,1254];
    const style='width:'+width*100/w+'%;height:'+height*100/h+'%;left:'+(-x*100/w)+'%;top:'+(-y*100/h)+'%';
    return '<span aria-hidden="true" class="cel '+name+'"><img draggable="false" style="'+style+
      '" src="assets/'+(guest?'guest':'friends')+'.png" alt=""></span>';
  }
  const actor=(name,label,content)=>'<button class="pal '+name+'" type="button" data-pal="'+name+'" aria-label="'+label+'">'+content+'</button>';
  function art(where){
    if(where==='study') return '';
    if(where==='garden') return '<div class="house-light" aria-hidden="true"><i class="round-pane"></i><i class="pane left-pane"></i><i class="pane right-pane"></i>'+furnishings.door+'</div>';
    if(where==='attic') return actor('owl','猫头鹰，轻点扇动翅膀',cel('rest',[18,876,405,295])+cel('up',[406,876,405,295])+cel('down',[818,876,405,295]));
    if(where!=='tavern') return '';
    return actor('fox','调酒师小狐狸，轻点倒酒',cel('rest',[95,48,324,365])+cel('serving',[480,48,324,365]))+
      furnishings.bar+
      actor('rabbit','兔子客人，轻点换个坐姿',cel('rest',[207,10,400,705],true)+cel('other',[900,10,400,705],true))+
      actor('cat','睡觉的小猫，轻点叫醒',cel('rest',[58,520,326,253])+cel('awake',[463,520,326,253]));
  }

  // Local PCM avoids a network fetch, including when index.html is opened directly.
  const buffers=new Map(),voices=new Set();
  function quiet(){
    for(const voice of voices) voice.stop();
    voices.clear();
  }
  function play(what,options={}){
    if(!prefs.sound||!window.AudioContext) return;
    try {
      audio ||= new AudioContext();
      if(audio.state==='suspended') audio.resume().catch(()=>{});
      if(!buffers.has(what)){
        const bytes=atob(soundBank[what]),buffer=audio.createBuffer(1,bytes.length/2,24000);
        const channel=buffer.getChannelData(0);
        for(let i=0;i<channel.length;i++){
          const sample=bytes.charCodeAt(2*i)|(bytes.charCodeAt(2*i+1)<<8);
          channel[i]=(sample<<16>>16)/32768;
        }
        buffers.set(what,buffer);
      }
      const node=audio.createBufferSource();
      node.buffer=buffers.get(what);
      const gain=audio.createGain();
      gain.gain.value=options.volume??1;
      node.playbackRate.value=options.speed??1;
      node.connect(gain).connect(audio.destination);
      node.onended=()=>{voices.delete(node);node.disconnect();gain.disconnect();};
      voices.add(node);
      const delay=what==='fox'?.41:what==='cat'?.08:0;
      node.start(audio.currentTime+delay+(options.after||0));
    }catch{ /* The app also works on devices with audio disabled. */ }
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden) quiet();});
  function visit(btn){
    const name=btn.dataset.pal,world=btn.closest('.world');
    if(name==='rabbit'){
      btn.classList.toggle('changed'); play(name);return;
    }
    if(btn.classList.contains('moving')) return;
    play(name);
    if(name==='fox'){
      world.classList.remove('filled');
      void world.offsetWidth;
      world.classList.add('pouring');
      setTimeout(()=>{
        world.classList.add('filled');world.classList.remove('pouring');
      },2150);
    }
    btn.classList.add('moving');
    setTimeout(()=>btn.classList.remove('moving'),{cat:815,owl:570,fox:2150}[name]);
  }
  function activate(btn){
    const world=btn.closest('.world');
    if(world) world.dataset.focus=btn.dataset.do;
  }
  function clear(disarm=false){
    const world=root.querySelector('.world');
    if(!world) return;
    if(disarm&&world.dataset.picked){
      delete world.dataset.picked;
      world.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false');
    }
    if(world.dataset.picked) world.dataset.focus=world.dataset.picked;
    else delete world.dataset.focus;
  }
  function tap(btn){
    const world=btn.closest('.world'),id=btn.dataset.do;
    const open=world.dataset.picked===id;
    clear(true);
    if(open) return true;
    activate(btn);
    world.dataset.picked=id;
    btn.setAttribute('aria-pressed','true');
    play(id==='tavern'?'door':'tap');
    return false;
  }
  function init(){
    let drag=null,preventClick=0,touchTap=null;
    const levels=['garden','tavern','study','attic'];
    root.addEventListener('click',e=>{
      if(performance.now()<preventClick&&e.detail&&e.target.closest('.world')){
        e.preventDefault();e.stopPropagation();return;
      }
      const btn=e.target.closest('[data-pal]');
      if(!e.target.closest('.hotspot')) clear(true);
      if(btn){e.stopPropagation();visit(btn);}
    });
    root.addEventListener('pointerover',e=>{
      const btn=e.target.closest('.hotspot');
      if(btn&&e.pointerType==='mouse') activate(btn);
    });
    root.addEventListener('pointerout',e=>{
      const btn=e.target.closest('.hotspot');
      if(btn&&!btn.contains(e.relatedTarget)&&e.pointerType==='mouse') clear();
    });
    root.addEventListener('pointerdown',e=>{
      // Only swallow a click generated by the swipe, never a fresh tap.
      touchTap=null;
      if(e.isPrimary) preventClick=0;
      const btn=e.target.closest('.hotspot');
      if(btn) activate(btn);
      if(!e.isPrimary||page||scene==='garden'||!e.target.closest('.world')) return;
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,from:scene};
      e.target.setPointerCapture(e.pointerId);
    });
    root.addEventListener('pointercancel',()=>{drag=null;touchTap=null;clear();});
    root.addEventListener('pointerup',e=>{
      const start=drag;drag=null;
      if(e.pointerType!=='mouse'&&scene!=='garden') clear();
      if(!start||e.pointerId!==start.id||page||start.from!==scene) return;
      const dy=e.clientY-start.y,dx=e.clientX-start.x;
      if(e.pointerType==='touch'&&Math.hypot(dx,dy)<12){
        touchTap=e.target.closest('.hotspot,[data-pal],[data-visit],[data-rabbit]');
        return;
      }
      if(Math.abs(dy)<56||Math.abs(dy)<Math.abs(dx)*1.4) return;
      preventClick=performance.now()+350;
      const dir=dy>0?1:-1,next=levels[levels.indexOf(scene)+dir];
      if(!next) return;
      clear(true);
      play(dir>0?'up':'down');
      enter(next);
      root.querySelector('.world').animate([
        {transform:'translateY('+(-dir*16)+'%)',opacity:.4},{transform:'none',opacity:1}
      ],{duration:290,easing:'ease-out'});
    });
    // WebView can drop the first synthesized click following a floor swipe.
    // Complete a short tap once, on release, and cancel its compatibility click.
    root.addEventListener('touchend',e=>{
      const btn=touchTap;touchTap=null;
      if(!btn||!btn.isConnected||page||!e.cancelable||e.touches.length||e.changedTouches.length!==1) return;
      const {clientX,clientY}=e.changedTouches[0];
      if(!btn.contains(document.elementFromPoint(clientX,clientY))) return;
      e.preventDefault();
      preventClick=performance.now()+350;
      btn.click();
    },{passive:false});
  }
  return {art,init,tap,play,quiet};
})();

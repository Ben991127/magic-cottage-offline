'use strict';

const scoreTimeline=(()=>{
  const {clock,end,clamp,musicEnd}=scorePlan;
  const list=(name,attr,text)=>'<button type="button" data-tl="'+name+'" '+attr+'>'+text+'</button>';
  const button=(name,title,glyph)=>list(name,'aria-label="'+title+'" title="'+title+'"',icon(glyph));
  const pad=20,smallClip=52;
  function open({book,main,nav,save,initial=0,editPart}){
    const computer=()=>document.documentElement.classList.contains('computer');
    const clips=book.clips,parts=scorePlan.sections(book);
    const total=parts.length?end(parts[parts.length-1]):0;
    const marks=[...new Set([...parts.map(p=>p.start),total])];
    const untimed=parts.filter(p=>!p.length);
    const length=()=>Math.max(total,musicEnd(clips),drag?.preview?end(drag.preview):0);
    const span=()=>length()||60;
    let selected=null,swap=false,drag=null,pinch,autoFrame,panFrame,restoring=false;
    let playing=false,position=initial,origin,tickFrame,closed=false,scale=1;
    const pointers=new Map(),history=[],waves=new Map();
    const find=s=>main.querySelector(s);
    main.innerHTML='<div class="tl-top"><div class="tl-title"><b>'+esc(book.title||'未命名节目单')+'</b>'+
      '<small>'+parts.length+' 个节目 · '+clock(total)+'</small></div>'+
      '<div class="tl-zoom">'+button('out','缩小','minus')+list('fit','','全览')+button('in','放大','add')+'</div></div>'+
      (untimed.length?list('untimed','class="tl-untimed"',untimed.length+' 条未设时长 · '+esc(untimed.map(p=>p.name).join('、'))+icon('arrow')):'')+
      '<div class="tl-head"><span>'+icon('cards')+'节目</span><small>时间</small><span>'+icon('music')+'音乐</span></div>'+
      '<div class="tl-scroll"><div class="tl-plane"><div class="tl-ruler"></div><div class="tl-notes"></div>'+
      '<div class="tl-music"></div><i class="tl-guide" hidden></i><div class="tl-cursor"><time></time></div></div></div>'+
      '<div class="tl-selection"></div>';
    nav.innerHTML=button('home','回到开头','rewind')+list('play','class="start"',icon('play')+'播放')+
      '<div class="tl-clock"><b></b><small></small></div>'+button('undo','撤销上次调整','undo');
    const scroller=find('.tl-scroll'),plane=find('.tl-plane'),ruler=find('.tl-ruler');
    const cursor=find('.tl-cursor'),guide=find('.tl-guide'),lane=find('.tl-music');
    const status=find('.tl-selection'),playBtn=nav.querySelector('[data-tl=play]');
    const cursorTime=cursor.querySelector('time');
    const stamp=nav.querySelector('.tl-clock b'),amount=nav.querySelector('.tl-clock small');
    const player=scoreMusic.player(clips,main);
    const fit=()=>Math.max(.001,(scroller.clientHeight-pad*2)/span());
    const maxScale=()=>Math.max(fit(),Math.min(240,15000000/span()));
    const normalScale=()=>{
      const shortest=parts.reduce((n,p)=>p.length?Math.min(n,p.length):n,Infinity);
      return clamp(Math.max(1.2,Math.min(3,24/shortest)),fit(),maxScale());
    };
    const atY=y=>(scroller.scrollTop+y-pad)/scale;
    const localY=e=>e.clientY-scroller.getBoundingClientRect().top;
    const yAt=t=>pad+t*scale-scroller.scrollTop;
    function resizePlane(){
      plane.style.height=Math.max(1,span()*scale)+'px';
      amount.textContent=' / '+clock(length());
      find('[data-tl=out]').disabled=scale<=fit()+.00001;
      find('[data-tl=in]').disabled=scale>=maxScale()-.00001;
    }
    function drawRuler(){
      const step=[.2,.5,1,2,5,10,15,30,60,120,180,300,600,900,1800,3600,7200,14400,28800,86400].find(n=>n*scale>=43)||86400;
      const last=Math.min(span(),atY(scroller.clientHeight)+step);
      let html='';
      for(let i=Math.max(0,Math.floor(atY(0)/step)-1);i*step<=last+.0001;i++){
        const t=i*step;
        html+='<span style="top:'+t*scale+'px">'+clock(t,step<1)+'</span>';
      }
      ruler.style.setProperty('--step',step*scale/4+'px');
      ruler.innerHTML=html;
    }
    function printParts(){
      find('.tl-notes').innerHTML=parts.filter(p=>p.length).map(p=>{
        const height=p.length*scale;
        const size=height<20?' tiny':height<40?' short':height<63?' brief':'';
        return '<div class="tl-part'+size+'" data-section="'+p.index+'" style="top:'+p.start*scale+'px;height:'+height+'px">'+
          '<div><small>'+String(p.index+1).padStart(2,'0')+' <time>'+clock(p.length)+'</time></small><b>'+esc(p.name)+'</b></div></div>';
      }).join('')+(total?'<i class="tl-end" style="top:'+total*scale+'px"></i>':'');
    }
    function paintWave(c,box){
      if(!c.duration) return;
      const data=waves.get(c.key);
      if(!data){
        if(waves.has(c.key)){box.classList.toggle('no-wave',data===false);return;}
        waves.set(c.key,null);
        scoreMusic.waveform(c).then(peaks=>{
          if(closed||!clips.includes(c)) return;
          waves.set(c.key,peaks||false);
          const el=lane.querySelector('[data-clip="'+clips.indexOf(c)+'"]');
          if(!el) return;
          if(peaks) paintWave(drag?.c===c&&drag.preview?drag.preview:c,el);
          else {el.classList.add('no-wave');info();}
        });
        return;
      }
      // Re-sample the selected source range, so a trim never stretches the original wave.
      const canvas=box.querySelector('canvas');
      const height=Math.min(1200,Math.max(1,Math.round(c.length*scale/3)));
      const signature=[height,c.offset,c.length].join(':');
      if(canvas.dataset.wave===signature) return;
      canvas.dataset.wave=signature;
      canvas.width=140;canvas.height=height*3;
      const ctx=canvas.getContext('2d');
      ctx.fillStyle='#ffedbb';
      const start=c.offset/c.duration*data.length,step=c.length/c.duration*data.length/height;
      for(let i=0;i<height;i++){
        const stop=Math.min(data.length,Math.ceil(start+step*(i+1)));
        let high=0,sum=0,n=0;
        for(let j=Math.floor(start+step*i);j<stop;j++){
          high=Math.max(high,data[j]);sum+=data[j]*data[j];n++;
        }
        const level=(.35*high+.65*Math.sqrt(sum/Math.max(1,n)))/255;
        const width=Math.max(1,Math.round(67*Math.pow(level,.85)));
        ctx.fillRect(70-width,i*3,2*width,2);
      }
    }
    function sizeClip(c,box){
      const height=c.length*scale;
      box.style.top=c.start*scale+'px';box.style.height=Math.max(height,2)+'px';
      box.classList.toggle('compact',height<76);
      box.classList.toggle('tiny',height<smallClip);
      box.classList.toggle('sliver',height<22);
      paintWave(c,box);
    }
    function printClips(){
      const previous=new Map(Array.from(lane.children,el=>[el.dataset.key,el]));
      if(!clips.length){
        lane.innerHTML='<div class="tl-empty">'+icon('music')+'点上方「导入音乐」</div>';
        return;
      }
      for(const {clip:c,lane:column,count} of scorePlan.layout(clips)){
        const idx=clips.indexOf(c);
        const box=previous.get(c.key)||document.createElement('div');
        previous.delete(c.key);
        box.dataset.key=c.key;
        box.className='tl-clip tone-'+idx%4;
        box.dataset.clip=idx;
        box.setAttribute('role','button');box.tabIndex=0;
        box.setAttribute('aria-label',c.name+'，从 '+clock(c.start,true)+' 到 '+clock(end(c),true));
        box.style.left='calc('+column/count*100+'% + 2px)';
        box.style.width='calc('+100/count+'% - 4px)';
        if(!box.isConnected) box.innerHTML='<canvas aria-hidden="true"></canvas><div class="clip-caption">'+(c.detached?'待补 · ':'')+esc(c.name.replace(/\.[^./]+$/,''))+'</div>'+
          '<i data-edge="head" title="裁剪开头"></i><i data-edge="tail" title="裁剪结尾"></i>';
        if(!box.isConnected) lane.append(box);
        sizeClip(c,box);
      }
      for(const el of previous.values()) el.remove();
    }
    function selection(){
      lane.querySelectorAll('[data-clip]').forEach(el=>{
        const chosen=clips[+el.dataset.clip]===selected;
        el.classList.toggle('chosen',chosen);
        el.setAttribute('aria-pressed',String(chosen));
      });
      nav.querySelector('[data-tl=undo]').disabled=!history.length;
      if(!selected){
        const tip=clips.length?'拖动音乐可首尾吸附，拉上下边缘裁剪。':'点击时间刻度定位。';
        status.innerHTML='<small>'+(computer()?tip+'　Ctrl + 滚轮缩放。':clips.length?tip:'点时间刻度定位，双指捏合缩放。')+'</small>';
        return;
      }
      status.innerHTML=swap?'<small>再点另一段音乐，交换位置。</small>'+list('swap','','取消'):
        '<div><b>'+esc(selected.name)+'</b><small class="tl-info"></small></div>'+
        (selected.detached?list('relink','','补回音乐'):clips.length>1?list('swap','','换位'):'')+list('delete','class="warn"','移除');
      info();
    }
    function info(){
      const label=status.querySelector('.tl-info'),c=drag?.preview||selected;
      if(label&&c) label.textContent=clock(c.start,true)+' – '+clock(end(c),true)+
        (drag?.joined?' · 首尾已对齐':drag?.snap!=null?' · 已对齐':c.detached?' · 缺文件':!c.duration?' · 未能读取':waves.get(c.key)===false?' · 无波形':'');
    }
    function render(){
      resizePlane();printParts();printClips();selection();drawRuler();update();
    }
    function zoom(value,y,anchor){
      if(y==null){
        const playY=yAt(position);
        y=playY>=0&&playY<scroller.clientHeight?playY:scroller.clientHeight/2;
      }
      anchor??=atY(y);
      scale=clamp(value,fit(),maxScale());
      render();scroller.scrollTop=pad+anchor*scale-y;drawRuler();
    }
    function update(follow=false,seek=false){
      position=clamp(position,0,length());
      cursor.style.transform='translateY('+position*scale+'px)';
      const digits=clock(position,true);
      if(stamp.textContent!==digits){
        stamp.textContent=digits;cursorTime.textContent=clock(position,scale>45);
      }
      // A drag is a visual preview. Only seek the decoder once the finger lifts.
      if(!drag?.scrubbing&&(playing||!drag?.editing)) player.sync(position,playing,seek);
      if(follow&&!drag&&!pinch&&(yAt(position)>scroller.clientHeight-20||yAt(position)<0))
        scroller.scrollTop=position*scale-scroller.clientHeight*.24;
    }
    function seek(t,follow=false){
      position=clamp(t,0,length());
      origin=performance.now()/1000-position;
      update(follow,true);
    }
    function tick(){
      if(!playing) return;
      const now=performance.now()/1000;
      origin+=player.startupDelay(now-origin);
      position=now-origin;
      if(position>=length()){position=length();pause();return;}
      update(true);tickFrame=requestAnimationFrame(tick);
    }
    function pause(){
      if(drag?.scrubbing) drag.resume=false;
      cancelAnimationFrame(tickFrame);playing=false;update();
      playBtn.innerHTML=icon('play')+'播放';
    }
    function play(){
      if(playing){pause();return;}
      if(!length()){notify('先填写节目时长或导入音乐');return;}
      if(position>=length()-.01) position=0;
      playBtn.innerHTML=icon('pause')+'暂停';
      playing=true;origin=performance.now()/1000-position;
      update(true,true);tickFrame=requestAnimationFrame(tick);
    }
    const snapshot=()=>clips.map(c=>({c,start:c.start,length:c.length,offset:c.offset}));
    function restore(before){
      for(const {c,...values} of before) Object.assign(c,values);
    }
    function commit(before){
      if(save()){
        history.push(before);
        if(history.length>30) history.shift();
      }else restore(before);
      render();
    }
    function choose(c,time){
      if(swap&&selected&&c&&selected!==c){
        const before=snapshot();
        scorePlan.exchange(selected,c);
        swap=false;commit(before);seek(selected.start,true);return;
      }
      swap=false;selected=c;selection();seek(time);
    }
    function remove(){
      const c=selected;
      pause();
      ask('移除这段配乐？','「'+c.name+'」会从本场节目单移除，原文件保留。','移除',()=>{
        const idx=clips.indexOf(c);
        if(closed||idx<0) return;
        clips.splice(idx,1);
        if(!save()){clips.splice(idx,0,c);return;}
        scoreMusic.remove(c);waves.delete(c.key);
        selected=null;swap=false;history.length=0;
        render();
      });
    }
    function relink(){
      const clip=selected;
      if(restoring||!clip?.detached) return;
      pause();
      const input=document.createElement('input');
      input.type='file';input.accept='audio/*';
      input.onchange=async()=>{
        const file=input.files[0];
        if(!file||closed||restoring) return;
        restoring=true;
        const scope=records.storageId||'';
        const valid=()=>!closed&&clips.includes(clip)&&clip.detached&&scope===(records.storageId||'')&&localData.current();
        try{
          const duration=await scoreMusic.duration(file);
          if(!valid()) return;
          if(file.name!==clip.name||(clip.duration&&Math.abs(duration-clip.duration)>.25)||duration<clip.offset+clip.length-.001){
            notify('文件名或时长不符，请选择原音乐。');return;
          }
          const blob=new Blob([file],{type:file.type});
          await localData.file('music','put',clip.key,blob,scope);
          if(!valid()) return;
          const old={...clip};
          delete clip.detached;
          clip.duration||=duration;
          clip.length||=duration;
          if(!save()){Object.assign(clip,old);return;}
          waves.delete(clip.key);
          lane.querySelector('[data-clip="'+clips.indexOf(clip)+'"]')?.remove();
          render();
          notify('音乐已补回，位置和裁剪已保留');
        }catch{notify('补回失败，请检查文件和可用空间。');}
        finally{restoring=false;}
      };
      input.click();
    }
    function command(e){
      const button=e.target.closest('[data-tl]');
      if(!button||drag||pinch) return;
      cancelAnimationFrame(panFrame);
      switch(button.dataset.tl){
        case 'play':play();break;
        case 'home':seek(0);scroller.scrollTop=0;break;
        case 'in':zoom(scale*1.6);break;
        case 'out':zoom(scale/1.6);break;
        case 'fit':zoom(fit(),0,0);scroller.scrollTop=0;break;
        case 'swap':swap=!swap;selection();break;
        case 'relink':relink();break;
        case 'delete':remove();break;
        case 'undo':{
          if(!history.length) return;
          const current=snapshot(),last=history.pop();restore(last);
          if(!save()){restore(current);history.push(last);}
          swap=false;render();break;
        }
        case 'untimed':editPart(untimed[0].index);break;
      }
    }
    function pair(){
      const [a,b]=pointers.values();
      return {y:(a.y+b.y)/2,d:Math.max(12,Math.hypot(a.x-b.x,a.y-b.y))};
    }
    function cancelDrag(){
      cancelAnimationFrame(autoFrame);
      const d=drag;
      drag=null;
      if(d?.editing){guide.hidden=true;render();}
      if(d?.scrubbing) seek(position);
    }
    function down(e){
      if(e.button!==0||pointers.size>=2) return;
      cancelAnimationFrame(panFrame);
      scroller.setPointerCapture(e.pointerId);
      const y=localY(e);
      pointers.set(e.pointerId,{x:e.clientX,y});
      if(pointers.size===2){
        cancelDrag();
        const p=pair();
        pinch={...p,anchor:atY(p.y),scale};return;
      }
      const box=e.target.closest('[data-clip]'),c=box?clips[+box.dataset.clip]:null;
      const part=e.target.closest('[data-section]');
      drag={y,current:y,previous:y,scroll:scroller.scrollTop,time:e.timeStamp,v:0,
        part:part?parts[+part.dataset.section]:null,ruler:!!e.target.closest('.tl-ruler'),
        box,c,mode:e.target.dataset.edge||'move'};
    }
    function adjust(){
      const d=drag;
      const delta=(d.current-d.y+scroller.scrollTop-d.scroll)/scale;
      const {values,snap,joined}=scorePlan.edit(d.c,d.mode,delta,marks,scale,clips);
      d.preview={...d.c,...values};d.snap=snap;d.joined=joined;
      sizeClip(d.preview,d.box);info();resizePlane();
      guide.hidden=snap==null;
      guide.classList.toggle('joined',joined);
      if(!guide.hidden) guide.style.top=snap*scale+'px';
      if(!playing){
        const preview=d.mode==='tail'?Math.max(d.preview.start,end(d.preview)-1):d.preview.start;
        seek(preview);
      }
    }
    function autoScroll(){
      if(!drag?.editing) return;
      const y=drag.current,h=scroller.clientHeight;
      const speed=y<28?-Math.min(10,(28-y)/2):y>h-28?Math.min(10,(y-h+28)/2):0;
      if(speed){
        const old=scroller.scrollTop;
        if(speed>0&&drag.mode==='move'&&old+h>=scroller.scrollHeight-2)
          plane.style.height=(plane.offsetHeight+20)+'px';
        scroller.scrollTop+=speed;
        if(scroller.scrollTop!==old) adjust();
      }
      autoFrame=requestAnimationFrame(autoScroll);
    }
    function move(e){
      if(!pointers.has(e.pointerId)) return;
      const y=localY(e);
      pointers.set(e.pointerId,{x:e.clientX,y});
      if(pinch&&pointers.size===2){
        const p=pair();
        zoom(pinch.scale*p.d/pinch.d,p.y,pinch.anchor);return;
      }
      if(!drag) return;
      const d=drag;
      d.current=y;
      if(!d.moved&&Math.abs(y-d.y)<4) return;
      d.moved=true;
      if(d.c&&!swap&&d.c.duration){
        if(!d.editing){
          d.before=snapshot();d.editing=true;selected=d.c;selection();
          d.box.classList.add('dragging');autoFrame=requestAnimationFrame(autoScroll);
        }
        adjust();
      }else if(d.ruler){
        if(!d.scrubbing){
          d.resume=playing;
          if(playing) pause();
          d.scrubbing=true;
        }
        seek(atY(y));
      }else{
        scroller.scrollTop=d.scroll+d.y-y;
        d.v=(d.previous-y)*16/Math.max(8,e.timeStamp-d.time);
        d.time=e.timeStamp;d.previous=y;
      }
    }
    function coast(v){
      if(Math.abs(v)<.4) return;
      scroller.scrollTop+=v;
      panFrame=requestAnimationFrame(()=>coast(v*.9));
    }
    function up(e){
      if(!pointers.delete(e.pointerId)) return;
      if(pinch){if(!pointers.size) pinch=null;return;}
      if(e.type==='pointercancel'){cancelDrag();return;}
      if(!drag) return;
      const d=drag;drag=null;
      cancelAnimationFrame(autoFrame);
      if(d.editing){
        guide.hidden=true;
        Object.assign(d.c,d.preview);
        commit(d.before);
      }else if(d.scrubbing){
        if(d.resume&&position<length()) play();
        else seek(position);
      }else if(!d.moved){
        const t=d.part?d.part.start:d.c?clamp(atY(d.y),d.c.start,end(d.c)):atY(d.y);
        const tiny=d.c&&d.c.length*scale<smallClip&&!swap;
        choose(d.c,t);
        if(tiny&&d.c.length) zoom(Math.max(scale,88/d.c.length),scroller.clientHeight*.4,d.c.start);
      }else if(!d.ruler&&e.timeStamp-d.time<80) coast(clamp(d.v,-48,48));
    }
    // Ordinary wheel motion scrolls. Zoom remains anchored to the pointed time.
    scroller.addEventListener('wheel',e=>{
      if(!computer()||!e.ctrlKey||!e.cancelable)return;
      e.preventDefault();
      if(drag||pinch||!e.deltaY)return;
      cancelAnimationFrame(panFrame);
      const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?scroller.clientHeight:1);
      zoom(scale*Math.exp(clamp(-delta*.0025,-.65,.65)),localY(e));
    },{passive:false});
    scroller.addEventListener('pointerdown',down);
    scroller.addEventListener('pointermove',move);
    scroller.addEventListener('pointerup',up);
    scroller.addEventListener('pointercancel',up);
    scroller.addEventListener('scroll',drawRuler,{passive:true});
    scroller.addEventListener('keydown',e=>{
      const box=e.target.closest('[data-clip]');
      if(box&&(e.key==='Enter'||e.key===' ')){
        e.preventDefault();const c=clips[+box.dataset.clip];choose(c,c.start);
      }
    });
    // WebView may suppress the first synthesized click just after a drag.
    // Complete control taps in the original gesture and cancel its duplicate click.
    const panel=main.closest('.bar');
    function tapControl(e){
      const target=e.target.closest('button');
      if(!target||!e.cancelable||e.touches.length||e.changedTouches.length!==1) return;
      const finger=e.changedTouches[0];
      if(!target.contains(document.elementFromPoint(finger.clientX,finger.clientY))) return;
      e.preventDefault();
      target.click();
    }
    panel.addEventListener('touchend',tapControl,{passive:false});
    main.addEventListener('click',command);
    nav.addEventListener('click',command);
    scale=normalScale();
    render();
    if(initial) scroller.scrollTop=initial*scale-30;
    const observer=new ResizeObserver(()=>{
      if(!closed&&!drag&&!pinch) zoom(scale,0,atY(0));
    });
    observer.observe(scroller);
    function refresh(added){
      if(closed) return;
      cancelDrag();
      if(added){
        selected=added;swap=false;
        scale=normalScale();
        seek(added.start);
      }
      render();
      if(added) scroller.scrollTop=added.start*scale-30;
    }
    function destroy(){
      closed=true;observer.disconnect();
      cancelAnimationFrame(tickFrame);cancelAnimationFrame(autoFrame);cancelAnimationFrame(panFrame);
      panel.removeEventListener('touchend',tapControl);
      main.removeEventListener('click',command);nav.removeEventListener('click',command);
      player.destroy();waves.clear();
    }
    function back(){
      if(drag?.editing){cancelDrag();return true;}
      if(swap){swap=false;selection();return true;}
      return false;
    }
    return {destroy,back,pause,refresh};
  }
  return {open};
})();

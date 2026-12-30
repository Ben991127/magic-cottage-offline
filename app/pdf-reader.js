// Keep the PDF page number stable, even when a scan represents two printed pages.
const pdfReader=(()=>{
  function controls(){
    return '<div class="read-tools"><div class="modes"><button data-view="page">翻页</button><button data-view="flow">连续</button></div>'+
      '<button data-view="split" title="把横向扫描页分成左、右两页">拆跨页</button>'+
      '<button data-view="whole" title="显示完整的一页">整页</button>'+
      '<div class="magnify"><button data-view="minus" aria-label="缩小">−</button><button data-view="fit" aria-label="适合宽度" title="适合宽度">100%</button>'+
      '<button data-view="plus" data-do="zoom" aria-label="放大">＋</button></div></div>';
  }
  function start(doc,leaf,initial,saved,save){
    const host=leaf.closest('.journal'), tools=host.querySelector('.read-tools');
    const find=key=>tools.querySelector('[data-view='+key+']');
    const wide=()=>document.documentElement.classList.contains('computer');
    let flow=!!saved.flow,split=saved.split??!wide(),zoom=Math.min(5,Math.max(.02,+saved.zoom||1)),whole=saved.whole??(wide()&&!flow);
    let number=saved.number,side=saved.side||0,closed=false,slots=[],pinch,swipe,backwardTarget;
    let prefetch,frame,saveTimer,dirty=false,refreshTimer,zooming=false,viewAnchor;
    const live=new Set(),sizes=new Map(),pending=new Set();
    const ratio=page=>{const v=page.getViewport({scale:1});return v.width/v.height;};
    const guessed=ratio(initial);
    sizes.set(number,guessed);
    const halves=n=>split&&(sizes.get(n)||guessed)>1.15;
    const area=document.createElement('div');
    area.className='paper-stack';
    leaf.classList.add('pdf-window');
    leaf.replaceChildren(area);
    const marks=new Set((Array.isArray(saved.marks)?saved.marks:[]).filter(n=>Number.isInteger(n)&&n>=1&&n<=doc.numPages));
    const state=()=>({number,side,flow,split,zoom,whole,marks:[...marks]});
    const heading=host.querySelector('.reading-name');
    const nav=document.createElement('div');
    nav.className='book-nav';
    nav.innerHTML='<button type="button" data-index>目录</button><button type="button" data-mark aria-label="本页书签">☆</button>';
    heading.prepend(nav);
    const star=nav.querySelector('[data-mark]');
    const outline=document.createElement('div');
    outline.className='book-index';outline.hidden=true;
    host.querySelector('.pages').append(outline);
    let outlinePromise;
    function updateMark(){
      star.textContent=marks.has(number)?'★':'☆';
      star.setAttribute('aria-pressed',String(marks.has(number)));
      host.style.setProperty('--read-progress',number/doc.numPages*100+'%');
    }
    star.onclick=e=>{
      e.stopPropagation();if(marks.has(number))marks.delete(number);else marks.add(number);
      dirty=true;flush();updateMark();
      if(!outline.hidden)showIndex();
    };
    async function showIndex(){
      outline.hidden=false;
      outline.innerHTML='<button type="button" class="book-hide">收起 ×</button><b>我的书签</b>';
      outline.firstChild.onclick=()=>{outline.hidden=true;};
      const append=(title,fn)=>{
        const b=document.createElement('button');b.type='button';b.textContent=title;
        b.onclick=()=>{outline.hidden=true;fn();};outline.append(b);
      };
      if(!marks.size)outline.append('点书名旁的星号，记下当前页。');
      for(const n of [...marks].sort((a,b)=>a-b))append('第 '+n+' 页',()=>jump(n));
      const h=document.createElement('b');h.textContent='目录';outline.append(h);
      const rows=await (outlinePromise ||= doc.getOutline().catch(()=>null));
      if(closed||!h.isConnected)return;
      if(!rows?.length)outline.append('这本书没有内置目录，可在底部输入页码。');
      function add(rows,depth){
        for(const row of rows||[]){
          if(row.dest)append('　'.repeat(Math.min(depth,3))+row.title,async()=>{
            try{
              const dest=typeof row.dest==='string'?await doc.getDestination(row.dest):row.dest;
              const n=Number.isInteger(dest[0])?dest[0]:await doc.getPageIndex(dest[0]);
              if(!closed&&n>=0&&n<doc.numPages)jump(n+1);
            }catch{if(!closed)notify('这一节暂时无法定位。');}
          });
          add(row.items,depth+1);
        }
      }
      add(rows,0);
    }
    nav.firstChild.onclick=e=>{e.stopPropagation();if(outline.hidden)showIndex();else outline.hidden=true;};
    let down;
    leaf.addEventListener('pointerdown',e=>{down=e.isPrimary?[e.clientX,e.clientY]:null;});
    leaf.addEventListener('click',e=>{
      if(!down||pinch||e.target.closest('button')||Math.hypot(e.clientX-down[0],e.clientY-down[1])>8)return;
      const r=leaf.getBoundingClientRect();
      if(Math.abs(e.clientX-r.left-r.width/2)>r.width*.25)return;
      outline.hidden=true;host.classList.toggle('quiet-page');
    });
    function flush(){
      if(!dirty) return;
      dirty=false;clearTimeout(saveTimer);save(state());
    }
    function display(delayed=false){
      updateMark();
      const two=halves(number);
      if(!two) side=0;
      host.querySelector('#number').textContent=number+' / '+doc.numPages+(two?(side?' · 右':' · 左'):'');
      const input=host.querySelector('.page-jump input');
      if(document.activeElement!==input) input.value=number;
      host.querySelector('.page-jump span').textContent=two?(side?'右':'左'):'';
      host.querySelector('[data-do=prev]').disabled=number===1&&!side;
      host.querySelector('[data-do=next]').disabled=number===doc.numPages&&(!two||!!side);
      find('flow').setAttribute('aria-pressed',flow);
      find('page').setAttribute('aria-pressed',!flow);
      find('split').setAttribute('aria-pressed',two);
      find('split').disabled=(sizes.get(number)||guessed)<=1.15;
      dirty=true;
      clearTimeout(saveTimer);
      if(delayed) saveTimer=setTimeout(flush,240);
      else flush();
    }
    function dispose(s){
      live.delete(s);
      s.revision=(s.revision||0)+1;s.task?.cancel();s.task=null;
      const canvas=s.el.firstElementChild;
      if(canvas?.tagName==='CANVAS') canvas.width=canvas.height=0;
      s.el.replaceChildren();s.pixels=0;
      if(s.page&&!Array.from(live).some(o=>o.n===s.n)) s.page.cleanup();
      s.page=null;
    }
    function slot(n,half){
      const el=document.createElement('div');
      el.className='pdf-sheet';
      const a=(sizes.get(n)||guessed)/(halves(n)?2:1);
      el.style.aspectRatio=String(a);
      el.dataset.n=n;
      el.dataset.side=half;
      el.setAttribute('aria-label','第 '+n+' 页'+(halves(n)?(half?'右半页':'左半页'):''));
      return {n,half,el};
    }
    function build(keepY=0,keepX=0){
      viewAnchor=null;
      live.forEach(dispose);
      slots=[];
      if(!halves(number)) side=0;
      let target;
      const fragment=document.createDocumentFragment();
      const append=s=>{
        if(s.n===number&&s.half===side) target=s;
        slots.push(s);fragment.append(s.el);
      };
      if(flow){
        for(let i=1;i<=doc.numPages;i++){append(slot(i,0));if(halves(i)) append(slot(i,1));}
      }else append(slot(number,side));
      area.replaceChildren(fragment);
      size();
      leaf.scrollLeft=keepX;
      leaf.scrollTop=target.el.offsetTop+keepY;
      display();
      refresh();
    }
    function alignLast(){
      // Also allow short, unsplit pages at the end to scroll all the way to the top.
      const last=slots[slots.length-1];
      area.style.paddingBottom=(flow?Math.max(0,leaf.clientHeight-last.el.offsetHeight):0)+'px';
    }
    function minZoom(){
      if(!wide()||flow||!leaf.clientWidth) return 1;
      const aspect=(sizes.get(number)||guessed)/(halves(number)?2:1);
      return Math.min(1,Math.max(.02,(leaf.clientHeight-2)*aspect/leaf.clientWidth));
    }
    function size(){
      if(!wide()||flow) whole=false;
      const min=minZoom();
      zoom=whole?min:Math.max(zoom,min);
      area.style.width=zoom*100+'%';
      alignLast();
      find('fit').textContent=Math.round(zoom*100)+'%';
      find('whole').setAttribute('aria-pressed',whole);
      find('minus').disabled=zoom<=min;
      find('plus').disabled=zoom>=5;
    }
    function at(y){
      let lo=0,hi=slots.length-1;
      while(lo<hi){
        const mid=(lo+hi+1)>>1;
        if(slots[mid].el.offsetTop>y) hi=mid-1;
        else lo=mid;
      }
      return lo;
    }
    // Only load geometry and paint canvases around the viewport. Correct mixed page
    // sizes without jumping to a different paragraph when earlier pages change.
    async function measure(n){
      if(pending.has(n)||sizes.has(n)) return;
      pending.add(n);
      try{
        const pdfPage=await doc.getPage(n);
        if(closed) return;
        const a=ratio(pdfPage);
        if(Math.abs(a-guessed)<0.0001){sizes.set(n,a);schedule();return;}
        const anchor=slots.find(s=>s.n===number&&s.half===side);
        const y=leaf.scrollTop-(anchor?.el.offsetTop||0);
        const wasSplit=halves(n);
        sizes.set(n,a);
        if(!flow&&n!==number) return;
        if(wasSplit!==halves(n)){
          if(backwardTarget===n&&n===number&&halves(n)) side=1;
          build(y,leaf.scrollLeft);
        }else{
          for(const s of slots) if(s.n===n) s.el.style.aspectRatio=String(a/(wasSplit?2:1));
          size();
          if(anchor) leaf.scrollTop=anchor.el.offsetTop+y;
          schedule();
        }
      }catch{
        if(!closed){sizes.set(n,guessed);schedule();}
      }finally{pending.delete(n);}
    }
    async function paint(s){
      if(!sizes.has(s.n)){measure(s.n);return;}
      const w=s.el.clientWidth, h=s.el.clientHeight;
      const pixels=Math.floor(Math.min(w*Math.max(2,devicePixelRatio||1),3200,4096*w/Math.max(1,h),Math.sqrt(3500000*w/Math.max(1,h))));
      if(!pixels||s.pixels===pixels) return;
      s.pixels=pixels;
      const revision=s.revision=(s.revision||0)+1;
      s.task?.cancel();
      live.add(s);
      try {
        const page=await doc.getPage(s.n);
        if(closed||s.revision!==revision||!live.has(s)||s.pixels!==pixels) return;
        s.page=page;
        const base=page.getViewport({scale:1});
        const scale=pixels*(halves(s.n)?2:1)/base.width;
        const viewport=page.getViewport({scale,offsetX:s.half?-pixels:0});
        const canvas=document.createElement('canvas');
        canvas.width=pixels;canvas.height=Math.ceil(viewport.height);
        const task=s.task=page.render({canvasContext:canvas.getContext('2d',{alpha:false}),viewport});
        await task.promise;
        if(closed||s.task!==task||!live.has(s)) return;
        s.el.replaceChildren(canvas);
        s.task=null;
      } catch(e) {
        if(!closed&&s.revision===revision&&live.has(s)&&s.pixels===pixels&&e.name!=='RenderingCancelledException'){
          const retry=document.createElement('button');
          retry.textContent='第 '+s.n+' 页未能显示 · 点此重试';
          retry.onclick=()=>{s.pixels=0;retry.disabled=true;paint(s);};
          s.el.replaceChildren(retry);
        }
      }
    }
    function refresh(){
      if(closed||!slots.length||zooming) return;
      const y=leaf.scrollTop,height=leaf.clientHeight;
      const current=at(y+Math.min(height*.33,slots[at(y)].el.offsetHeight*.42));
      const active=slots[current];
      // Keep the paragraph on screen while the desktop window changes width.
      viewAnchor=flow?{el:active.el,width:area.clientWidth,y:(y-active.el.offsetTop)/active.el.offsetHeight}:null;
      if(flow&&(active.n!==number||active.half!==side)){
        number=active.n;side=active.half;display(true);
      }
      const want=new Set([active]);
      const top=at(y),end=at(y+height-1);
      for(let i=top;i<=end;i++) want.add(slots[i]);
      if(end+1<slots.length) want.add(slots[end+1]);
      if(top>0) want.add(slots[top-1]);
      live.forEach(s=>{if(!want.has(s)) dispose(s);});
      // Render the page in view first, then spend spare time on its neighbours.
      paint(active);
      for(let i=top;i<=end;i++)if(slots[i]!==active)paint(slots[i]);
      clearTimeout(prefetch);
      prefetch=setTimeout(()=>{if(!closed)want.forEach(paint);},160);
    }
    function schedule(){
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(refresh);
    }
    function turn(step){
      backwardTarget=null;
      if(step<0&&side) side=0;
      else if(step>0&&halves(number)&&!side) side=1;
      else {
        const n=number+step;
        if(n<1||n>doc.numPages) return;
        if(step<0&&!sizes.has(n)) backwardTarget=n;
        number=n;side=step<0&&halves(n)?1:0;
      }
      goTo();
    }
    function jump(n){
      if(n===number) return;
      number=n;side=0;backwardTarget=null;
      goTo();
    }
    function goTo(){
      viewAnchor=null;
      if(!flow) build();
      else {
        leaf.scrollTop=slots.find(s=>s.n===number&&s.half===side).el.offsetTop;
        leaf.scrollLeft=0;display();schedule();
      }
    }
    function anchor(x,y){
      const item=slots[at(leaf.scrollTop+y)];
      const u=(leaf.scrollLeft+x-area.offsetLeft)/area.clientWidth;
      return {item,u:Math.min(1,Math.max(0,u)),v:(leaf.scrollTop+y-item.el.offsetTop)/item.el.offsetHeight};
    }
    function magnify(level,point,x,y){
      viewAnchor=null;
      const min=minZoom();
      zoom=Math.min(5,Math.max(min,level));
      whole=wide()&&!flow&&zoom===min&&min<1;
      zooming=true;size();display(true);
      leaf.scrollLeft=area.offsetLeft+point.u*area.clientWidth-x;
      leaf.scrollTop=point.item.el.offsetTop+point.v*point.item.el.offsetHeight-y;
      clearTimeout(refreshTimer);
      refreshTimer=setTimeout(()=>{zooming=false;schedule();},110);
    }
    tools.onclick=e=>{
      const key=e.target.closest('[data-view]')?.dataset.view;
      if(!key) return;
      e.stopPropagation();
      if(key==='whole'){
        flow=false;whole=true;
        build();return;
      }
      if(key==='flow'||key==='page'||key==='split'){
        if(key==='split'){split=!split;side=0;}
        else flow=key==='flow';
        build();return;
      }
      const x=leaf.clientWidth/2,y=leaf.clientHeight/2;
      const step=wide() ? .2 : .5;
      magnify(key==='fit'?1:zoom+(key==='plus'?step:-step),anchor(x,y),x,y);
    };
    leaf.addEventListener('wheel',e=>{
      if(!wide()||!e.ctrlKey||!e.deltaY) return;
      e.preventDefault();
      const rect=leaf.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
      magnify(zoom*(e.deltaY<0?1.12:1/1.12),anchor(x,y),x,y);
    },{passive:false});
    const fingers=e=>{
      const [a,b]=e.touches,r=leaf.getBoundingClientRect();
      return {x:(a.clientX+b.clientX)/2-r.left,y:(a.clientY+b.clientY)/2-r.top,
        distance:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))};
    };
    leaf.addEventListener('touchstart',e=>{
      swipe=null;
      if(e.touches.length===2){
        if(e.cancelable) e.preventDefault();
        const {x,y,distance}=fingers(e);
        pinch={...anchor(x,y),distance,zoom};
      }else if(e.touches.length===1&&!flow&&zoom===1) swipe=e.touches[0];
    },{passive:false});
    leaf.addEventListener('touchmove',e=>{
      if(pinch&&e.touches.length===2){
        if(e.cancelable) e.preventDefault();
        const {x,y,distance}=fingers(e);
        magnify(pinch.zoom*distance/pinch.distance,pinch,x,y);
      }
    },{passive:false});
    leaf.addEventListener('touchend',e=>{
      if(swipe&&!pinch&&!e.touches.length){
        const dx=e.changedTouches[0].clientX-swipe.clientX,dy=e.changedTouches[0].clientY-swipe.clientY;
        if(Math.abs(dx)>52&&Math.abs(dx)>Math.abs(dy)*1.6) turn(dx<0?1:-1);
      }
      pinch=swipe=null;
    },{passive:true});
    leaf.addEventListener('touchcancel',()=>{pinch=swipe=null;});
    leaf.addEventListener('scroll',schedule,{passive:true});
    const observer=new ResizeObserver(()=>{
      if(closed) return;
      size();
      if(viewAnchor&&viewAnchor.width!==area.clientWidth&&viewAnchor.el.isConnected)
        leaf.scrollTop=viewAnchor.el.offsetTop+viewAnchor.y*viewAnchor.el.offsetHeight;
      schedule();
    });
    observer.observe(leaf);
    document.addEventListener('visibilitychange',flush);
    window.addEventListener('pagehide',flush);
    build();
    return {turn,jump,close(){
      flush();closed=true;clearTimeout(prefetch);
      observer.disconnect();cancelAnimationFrame(frame);clearTimeout(refreshTimer);
      window.removeEventListener('pagehide',flush);
      document.removeEventListener('visibilitychange',flush);
      live.forEach(dispose);
    }};
  }
  return {controls,start};
})();

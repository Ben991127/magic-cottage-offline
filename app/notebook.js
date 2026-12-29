'use strict';

// A sheet is divided by an angled crease. The turned portion is reflected across
// that line and foreshortened as the paper rises, then settles onto the binding.
const notebook=(()=>{
  const bound=x=>Math.min(1,Math.max(0,x));
  let current;
  function clear(){
    if(!current) return;
    cancelAnimationFrame(current.frame);
    current.overlay.remove();
    current=null;
  }
  function print(page,source,markup){
    const copy=document.createElement('div');
    copy.className='paper-copy';
    // Never clone a live audio element. Its old blob URL is released during navigation.
    copy.innerHTML=markup(page);
    // Copies are paint only. No extra player, form fields, IDs or event targets.
    copy.querySelectorAll('audio').forEach(el=>{
      const player=document.createElement('div');
      player.className='player-copy';el.replaceWith(player);
    });
    copy.querySelectorAll('input,textarea').forEach(el=>{
      const replacement=document.createElement('span');
      replacement.className=el.tagName==='TEXTAREA'?'page-lines':'page-value';
      if(el.type==='file'){el.remove();return;}
      const original=source&&source.querySelector('[name="'+el.name+'"]');
      const value=original?original.value:el.value;
      replacement.textContent=value||el.placeholder;
      if(!value) replacement.classList.add('empty-value');
      el.replaceWith(replacement);
    });
    copy.querySelectorAll('[id],[data-score],[data-pos]').forEach(el=>{
      el.removeAttribute('id');el.removeAttribute('data-score');el.removeAttribute('data-pos');
    });
    return copy;
  }
  function fold(sheet,progress){
    const {width:w,height:h,tilt}=current;
    const t=bound(progress);
    sheet.el.hidden=t===1;
    if(t===1) return;
    const span=tilt*w*Math.sin(Math.PI*t);
    const top=w*(1-t)+span*.48,bottom=top-span,k=span/h;
    const q=.42+.26*Math.sin(Math.PI*t);
    const c=(1+q)/(1+k*k);
    const cut=top+'px 0,'+bottom+'px 100%';
    sheet.face.style.clipPath='polygon(0 0,'+cut+',0 100%)';
    sheet.back.style.clipPath='polygon(100% 0,100% 100%,'+bottom+'px 100%,'+top+'px 0)';
    sheet.back.style.transform='matrix('+[1-c,-c*k,-c*k,1-c*k*k,c*top,c*k*top].join(',')+')';
    sheet.glow.style.transform='translateX('+top+'px) skewX('+(-Math.atan(k))+'rad)';
    sheet.glow.style.opacity=Math.min(1,t*9,(1-t)*9);
    sheet.shadow.style.opacity=Math.min(.32,t*1.9,(1-t)*.7);
  }
  function pose(progress){
    const book=current;
    book.progress=bound(progress);
    for(const [i,sheet] of book.sheets.entries()){
      const local=bound(book.progress*(1+book.lag*(book.sheets.length-1))-i*book.lag);
      fold(sheet,book.forward?local:1-local);
    }
  }
  function begin(frame,from,to,markup,tilt=.21,forward=to>from){
    clear();
    const main=frame.querySelector('.book-body');
    const overlay=document.createElement('div');
    overlay.className='turn-overlay';overlay.inert=true;
    overlay.setAttribute('aria-hidden','true');
    const count=Math.min(Math.abs(to-from),3);
    const base=forward?to:from;
    const baseCopy=print(base,base===from?main:null,markup);
    overlay.append(baseCopy);frame.append(overlay);
    if(base===from) baseCopy.scrollTop=main.scrollTop;
    const sheets=[];
    for(let i=0;i<count;i++){
      const number=from+Math.round((to-from)*(i+(forward?0:1))/count);
      const el=document.createElement('div');
      el.className='flyleaf';
      el.style.zIndex=forward?count-i:i+1;
      el.innerHTML='<div class="under-shadow"></div><div class="fly-front"></div><div class="fly-back"></div><div class="crease-glow"></div>';
      const face=el.querySelector('.fly-front'),back=el.querySelector('.fly-back');
      const copy=print(number,number===from?main:null,markup);
      face.append(copy);overlay.append(el);
      if(number===from) copy.scrollTop=main.scrollTop;
      sheets.push({el,face,back,shadow:el.firstElementChild,glow:el.lastElementChild});
    }
    current={overlay,sheets,forward,tilt,lag:.33,width:frame.clientWidth,height:frame.clientHeight};
    pose(0);
  }
  function drag(percent){if(current) pose(percent);}
  function finish(commit=true,reverse=false){
    const book=current;
    const pages=book?.sheets.length||1;
    if(commit) for(let i=0;i<pages;i++){
      house.play('page',{speed:(reverse ? .95 : 1.02)+(pages>1 ? .36 : 0)+i*.05,volume:pages===1 ? .78 : .43,after:i*.108});
    }
    if(!book) return;
    const start=book.progress,target=commit?1:0;
    const duration=(commit?(pages===1?545:385+(pages-1)*122):285)*Math.max(.38,Math.abs(target-start));
    const t0=performance.now();
    function animate(now){
      if(current!==book) return;
      if(!book.overlay.isConnected){clear();return;}
      const t=bound((now-t0)/duration);
      // A finger-led turn continues without stopping at release.
      const ease=start>0?1-Math.pow(1-t,2.25):t*t*(3-2*t);
      pose(start+(target-start)*ease);
      if(t===1) clear();
      else book.frame=requestAnimationFrame(animate);
    }
    book.frame=requestAnimationFrame(animate);
  }
  return {begin,drag,finish,clear};
})();

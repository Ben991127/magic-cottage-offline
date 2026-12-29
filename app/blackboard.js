'use strict';

const blackboard=(()=>{
  const {ranges,defaults}=memories;
  const empty={};
  const state=()=>records.blackboard||empty;
  const edits=()=>defaults.map((_,i)=>state().edits?.[i]||'');
  const weekday=d=>dateText(d)+'　周'+'日一二三四五六'[d.getDay()];
  let lastDay='',editing=-1,choosing=-1;
  // Reuse the same daily picks for the garden, the open panel and its controls.
  let lastDraw;
  function choices(now){
    const day=deskData.day(now),config=state(),tricks=records.tricks;
    if(lastDraw?.day!==day||lastDraw.config!==config||lastDraw.tricks!==tricks)
      lastDraw={day,config,tricks,rows:memories.draw(tricks,config,now)};
    return lastDraw.rows;
  }

  function message(row,compact=false){
    if(!row.subject) return '<span>'+esc(row.text)+'</span>';
    if(!compact){
      const tag=row.subject.length<=9?'<em class="short">':'<em>';
      return esc(row.lead)+tag+'“'+esc(row.subject)+'”</em>'+esc(row.end);
    }
    // Leave room for a long name by omitting the optional exclamation on the lawn.
    const subject='<em>'+esc(row.subject)+'</em>';
    const length=[...row.text].reduce((n,ch)=>n+(ch.charCodeAt(0)<128 ? .55 : 1),0);
    const end=length>19?row.end.replace(/，(真厉害！|还记得吗？)/,'。'):row.end;
    return '<span class="chalk-story"><span>'+esc(row.lead)+'“</span>'+subject+'<span>”'+esc(end)+'</span></span>';
  }
  function summary(){
    const now=new Date();
    return `<div class="board-heading">${icon('spark')}<strong>今日小黑板</strong>
      <time>${weekday(now)}</time>${icon('arrow')}</div>
      <div class="chalk">${choices(now).map(row=>'<p>'+message(row,true)+'</p>').join('')}</div><i class="chalk-sticks"></i>`;
  }
  function line(row,i){
    const action=(id,name)=>'<button data-chalk="'+id+'">'+name+'</button>';
    if(i===choosing) return '<div class="chalk-label"><b>第 '+(i+1)+' 条优先显示</b>'+action('cancel','收起')+'</div>'+
      '<div class="chalk-ranges">'+Object.entries(ranges).map(([key,name])=>
        '<button data-chalk="select" data-range="'+key+'" aria-pressed="'+(key===row.preferred)+'">'+name+icon('tick')+'</button>').join('')+'</div>'+
      '<p class="range-hint">这里挑不到，我就从别的范围补上！</p>';
    if(i===editing) return '<div class="chalk-edit"><label>编辑第 '+(i+1)+' 条<textarea rows="3" maxlength="280" placeholder="写一句今天想练的内容">'+
      esc(row.manual?row.text:'')+'</textarea></label><div>'+action('cancel','取消')+action('save','保存')+'</div></div>';
    const label=row.manual?'<b>手写 · 第 '+(i+1)+' 条</b>':
      '<button class="chalk-range" data-chalk="range" aria-label="第 '+(i+1)+' 条，选择范围，优先'+ranges[row.preferred]+'">'+
      ranges[row.preferred]+icon('caret')+'</button>';
    const date=row.trick&&deskData.when(row.trick);
    const stamp=date&&(date.date||(/^\d{4}年?$/.test(date.raw)?date.raw.slice(0,4)+'年':''));
    const info=row.range&&row.range!==row.preferred?
      '<span class="chalk-fallback">本次选自'+ranges[row.range]+'</span>':stamp?'<time>'+esc(stamp)+'</time>':'';
    const main=row.trick?'<button class="chalk-link" data-do="detail" data-id="'+esc(row.trick.id)+'"><strong>'+message(row)+
      '</strong>'+icon('arrow')+'</button>':'<p class="'+(row.manual?'handwritten':'no-match')+'">'+esc(row.text)+'</p>';
    return '<div class="chalk-label">'+label+info+
      (row.manual?action('reset','恢复自动'):'')+action('edit','编辑')+'</div>'+main;
  }
  function panel(){
    editing=choosing=-1;
    const now=new Date();
    return '<div class="chalk-tools"><time>'+weekday(now)+'</time><button data-chalk="refresh">换一批</button></div>'+
      choices(now).map((row,i)=>'<section class="chalk-line" data-line="'+i+'">'+line(row,i)+'</section>').join('')+
      '<p class="chalk-help">点每条左上角选范围。每天换三招，缺的我会从其他范围补上。手写内容会一直留着。</p>';
  }
  function update(){
    const now=new Date();
    lastDay=deskData.day(now);
    const slate=root.querySelector('.slate');
    if(slate) slate.innerHTML=summary();
    if(page!=='blackboard') return;
    panels.querySelector('.chalk-tools time').textContent=weekday(now);
    const rows=choices(now);
    panels.querySelectorAll('.chalk-line').forEach((el,i)=>{
      if(i!==editing) el.innerHTML=line(rows[i],i);
    });
  }
  function finish(){
    editing=choosing=-1;
    panels.querySelector(".pages").classList.remove("editing");
    panels.querySelector(".writing")?.classList.remove("writing");
    update();
  }
  function back(){
    if(choosing>=0){finish();return true;}
    if(editing<0) return false;
    const value=panels.querySelector('.chalk-edit textarea').value;
    if(value!==edits()[editing]) ask('放弃刚才的内容？','这条手写内容还没有保存。','放弃',finish);
    else finish();
    return true;
  }
  function mount(){
    panels.querySelector('.pages').onclick=e=>{
      const button=e.target.closest('[data-chalk]');
      if(!button) return;
      chime();
      const action=button.dataset.chalk;
      if(action==='refresh'){
        const now=new Date(),day=deskData.day(now);
        const before=choices(now).map(r=>r.trick?.id);
        const shift=(state().day===day?state().shift||0:0)+1;
        if(persist('blackboard',{...state(),day,shift})){
          update();
          if(choices(now).every((r,i)=>r.trick?.id===before[i]))
            notify(edits().every(Boolean)?'三条都是手写的，会一直留着。':'暂时没有其他推荐了，试试换个范围吧。');
        }
        return;
      }
      const el=button.closest('.chalk-line'),i=Number(el.dataset.line);
      if(action==='cancel'){back();return;}
      if(action==='select'){
        const selected=choices(new Date()).map(row=>row.preferred);
        selected[i]=button.dataset.range;
        if(persist('blackboard',{...state(),ranges:selected})) finish();
        return;
      }
      if(action==='edit'||action==='range'){
        if(action==='range') choosing=i;else editing=i;
        el.parentNode.classList.add('editing');
        el.classList.add('writing');
        el.innerHTML=line(choices(new Date())[i],i);
        el.querySelector('textarea, [aria-pressed=true]').focus({preventScroll:true});
        return;
      }
      const next=edits();
      next[i]=action==='reset'?'':el.querySelector('textarea').value.trim();
      if(action==='save'&&!next[i]){notify('请先写下内容');return;}
      if(persist('blackboard',{...state(),edits:next})) finish();
    };
  }
  function init(){
    lastDay=deskData.day(new Date());
    const check=()=>{if(lastDay!==deskData.day(new Date())) update();};
    window.addEventListener('focus',check);
    document.addEventListener('visibilitychange',check);
    setInterval(check,15000);
  }
  return {init,summary,panel,mount,update,back};
})();

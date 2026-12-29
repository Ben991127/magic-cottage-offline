'use strict';
const deskBulk=(()=>{
  let journal, items=[],active=false,anchor=null;
  const selected=new Set();
  const find=q=>journal.querySelector(q);
  function mount(){
    active=false;selected.clear();
    journal=panels.querySelector('.tricks');
    find('.panel-head .plain').insertAdjacentHTML('beforebegin',
      '<button class="bulk-mode" data-bulk="toggle" aria-pressed="false">批量操作</button>');
    journal.insertAdjacentHTML('beforeend',`<div class="bulk-bar">
      <div class="bulk-status"><button data-bulk="all">全选结果</button><strong aria-live="polite"></strong></div>
      <div class="bulk-actions">
        <button class="paper-button" data-bulk="category">基础分类</button>
        <button class="paper-button" data-bulk="tags">添加表演分类</button>
        <button class="paper-button danger" data-bulk="remove">删除</button>
      </div></div>`);
    journal.addEventListener('click',click);
  }
  function controls(){
    const count=selected.size;
    find('.bulk-status strong').textContent='已选 '+count+' / '+items.length+' 条';
    const all=find('[data-bulk=all]');
    all.textContent=count&&count===items.length?'取消全选':'全选结果';
    all.disabled=!items.length;
    journal.querySelectorAll('.bulk-actions button').forEach(btn=>btn.disabled=!count);
  }
  function paint(){
    journal.querySelectorAll('#results .record').forEach(btn=>{
      if(active) btn.setAttribute('aria-pressed',selected.has(btn.dataset.id));
      else btn.removeAttribute('aria-pressed');
    });
    if(active) controls();
  }
  function results(list){
    items=list;anchor=null;
    find('.bulk-mode').disabled=!records.tricks.length;
    if(!active) return;
    // Limit destructive actions to the current search, including results beyond the first 50.
    const available=new Set(list.map(t=>t.id));
    for(const id of selected) if(!available.has(id)) selected.delete(id);
    paint();
  }
  function toggle(){
    active=!active;anchor=null;
    selected.clear();
    journal.classList.toggle('choosing',active);
    const btn=find('.bulk-mode');
    btn.textContent=active?'完成':'批量操作';
    btn.setAttribute('aria-pressed',active);
    paint();
  }
  function back(){if(!active) return false;toggle();return true;}
  function apply(key,value){
    const ids=new Set(selected),n=ids.size;
    if(!n) return;
    let title,message,accept;
    if(key==='remove'){
      title='删除选中的 '+n+' 条魔术？';
      message=('删除后无法恢复。')+'已编入节目册的片段、台词和配乐会保留。';
      accept='确认删除';
    }else if(key==='category'){
      title='修改 '+n+' 条魔术的基础分类？';
      message=value?'原来的基础分类将统一改为「'+value+'」。':'这会清空所选记录的基础分类。';
      accept='确认修改';
    }else{
      if(!value.length){notify('请先选择表演分类');return;}
      title='给 '+n+' 条魔术添加表演分类？';
      message='添加「'+value.join('、')+'」，已有的表演分类会保留。';
      accept='确认添加';
    }
    ask(title,message,accept,()=>{
      const updated=Date.now();
      const next=key==='remove'?records.tricks.filter(t=>!ids.has(t.id)):records.tricks.map(t=>{
        if(!ids.has(t.id)) return t;
        if(key==='category') return {...t,category:value,updated};
        const labels=new Set([...deskData.split(t.performance),...value]);
        return {...t,performance:[...labels].join('、'),updated};
      });
      if(!persist('tricks',next)) return;
      toggle();renderResults(true);
      notify((key==='remove'?'已删除 ':'已更新 ')+n+' 条魔术');
    });
  }
  function click(e){
    const row=active&&e.target.closest('.record'),btn=e.target.closest('[data-bulk]');
    if(!row&&!btn) return;
    e.stopPropagation();chime();
    if(row){
      const id=row.dataset.id;
      if(e.shiftKey&&anchor&&computer.active){
        const start=items.findIndex(t=>t.id===anchor),end=items.findIndex(t=>t.id===id);
        if(start>=0&&end>=0){
          const add=selected.has(anchor);
          for(let i=Math.min(start,end);i<=Math.max(start,end);i++){
            if(add) selected.add(items[i].id);else selected.delete(items[i].id);
          }
          paint();return;
        }
      }
      anchor=id;
      if(selected.has(id)) selected.delete(id);else selected.add(id);
      row.setAttribute('aria-pressed',selected.has(id));controls();return;
    }
    switch(btn.dataset.bulk){
      case 'toggle':toggle();break;
      case 'all':
        if(selected.size===items.length) selected.clear();
        else items.forEach(t=>selected.add(t.id));
        paint();break;
      case 'remove':apply('remove');break;
      case 'category':categoryPicker.open(false,value=>apply('category',value));break;
      case 'tags':deskData.choose(false,values=>apply('tags',values));break;
    }
  }
  return {mount,results,back};
})();

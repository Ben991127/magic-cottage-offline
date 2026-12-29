// Recording dates are local calendar values. A bulk import time is not a recording date.
const deskData=(()=>{
  const pad=n=>String(n).padStart(2,'0');
  const day=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
  const clock=d=>day(d)+' '+pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds());
  const cache=new WeakMap();
  const labels=['需要桌面','站立','近距离','厅堂','舞台','道具牌','长准备','短准备','即兴','无手法'];
  const split=value=>[...new Set(String(value||'').split(/[，,、;；\n|]/).map(s=>s.trim()).filter(Boolean))];
  function when(t){
    if(cache.has(t)) return cache.get(t);
    // v0.3 identified imported records with the original batch and a zero-based row suffix.
    const legacy=/^[a-z0-9]+-[a-z0-9]+-(\d+)$/.exec(t.id||'');
    const row=t.importRow??(legacy?Number(legacy[1]):-1);
    let raw=String(t.recorded||'').trim();
    if(!raw&&row<0&&t.created) raw=clock(new Date(t.created));
    const match=raw.match(/^(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})日?(?:[T ](\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?$/);
    let date='',order=0;
    if(match){
      const [,y,m,d,h='0',min='0',sec='0']=match;
      const local=new Date(+y,+m-1,+d,+h,+min,+sec);
      if(local.getFullYear()===+y && local.getMonth()===+m-1 && local.getDate()===+d && +h<24 && +min<60 && +sec<60){
        date=day(local);order=+local;
      }
    }else if(/^\d{4}年?$/.test(raw)){
      // Sort a year-only value just below that year's dated entries. Never invent a day.
      order=+new Date(parseInt(raw,10),0,1)-1;
    }
    const info={raw,date,order,row};
    cache.set(t,info);return info;
  }
  const collator=new Intl.Collator('zh-CN',{numeric:true,sensitivity:'base'});
  const orders={newest:'最新在前',oldest:'最早在前',author:'作者名',name:'流程名',source:'来源'};
  let order='newest',active=[],descending=false;
  function sort(list){
    const compare=(a,b)=>{
      if(order!=='newest'&&order!=='oldest'){
        const x=a[order]||'',y=b[order]||'';
        const cmp=Number(!x)-Number(!y)||collator.compare(x,y);
        if(cmp) return descending&&x&&y?-cmp:cmp;
      }
      const x=when(a),y=when(b);
      if(Boolean(x.order)!==Boolean(y.order)) return x.order?-1:1;
      return (order==='oldest'?1:-1)*(x.order-y.order||a.created-b.created||x.row-y.row);
    };
    return list.sort(compare);
  }
  function orderSelect(){
    return '<button type="button" id="desk-sort" data-do="sort" aria-label="排序方式，'+orders[order]+'" aria-haspopup="dialog">'+
      '<span>'+orders[order]+'</span>'+icon('caret')+'</button>';
  }
  function closeOrder(){
    const dlg=document.getElementById('order-picker');
    if(!dlg.open) return false;
    dlg.close();
    return true;
  }
  function chooseOrder(){
    const dlg=document.getElementById('order-picker');
    dlg.innerHTML='<div class="panel-head"><h2 id="order-title">'+icon('sort')+'排序方式</h2>'+
      '<button class="plain" aria-label="关闭" data-close>'+icon('close')+'</button></div>'+
      '<div class="order-options">'+Object.entries(orders).map(([key,title])=>
        '<button data-order="'+key+'" aria-pressed="'+(key===order)+'">'+title+icon('tick')+'</button>').join('')+'</div>';
    dlg.onclick=e=>{
      const choice=e.target.closest('[data-order]');
      if(choice){
        order=choice.dataset.order;descending=false;
        const btn=document.getElementById('desk-sort');
        btn.querySelector('span').textContent=orders[order];
        btn.setAttribute('aria-label','排序方式，'+orders[order]);
        chime();closeOrder();renderResults();
      }else if(e.target===dlg||e.target.closest('[data-close]')) closeOrder();
    };
    dlg.showModal();
    dlg.querySelector('[aria-pressed=true]').focus({preventScroll:true});
  }
  const caption=()=>esc(active.length?active.join('、'):'表演分类');
  const matches=t=>!active.length||active.every(label=>split(t.performance).includes(label));
  function field(value){
    return '<div class="performance-field"><label>表演分类<input type="hidden" name="performance" value="'+esc(value)+'"></label>'+
      '<button type="button" data-do="choose-performance"><span>'+esc(value||'可多选或自定义')+'</span>'+icon('arrow')+'</button></div>';
  }
  function choose(filter=false,onBulk){
    const dlg=document.getElementById('category-picker');
    const input=document.querySelector('#editor [name=performance]');
    const selected=new Set(filter?active:onBulk?[]:split(input.value));
    const options=new Set([...labels,...records.tricks.flatMap(t=>split(t.performance)),...selected]);
    dlg.innerHTML='<div class="panel-head"><h2 id="category-title">表演分类</h2><button class="plain" data-tag="close" aria-label="关闭">'+icon('close')+'</button></div>'+
      '<div class="cat-head"><p class="help">'+(filter?'只显示同时符合所选条件的魔术。':onBulk?'给选中的魔术添加分类，保留已有分类。':'可以多选。自定义分类随记录保存，下次可以直接选用。')+'</p>'+
      (filter?'':'<div class="cat-query"><input id="add-tag" aria-label="自定义表演分类" placeholder="输入自定义分类" maxlength="60"><button class="paper-button" data-tag="add">添加</button></div>')+
      '</div><div class="cat-items performance-tags"></div><div class="cat-foot"><button class="text-action" data-tag="clear">清空</button>'+
      '<button class="paper-button primary" data-tag="save"></button></div>';
    const box=dlg.querySelector('.cat-items'),custom=dlg.querySelector('#add-tag');
    function render(){
      box.innerHTML=[...options].map(name=>'<button data-tag="toggle" aria-pressed="'+selected.has(name)+'">'+esc(name)+'</button>').join('');
      dlg.querySelector('[data-tag=save]').textContent=(filter?'筛选':'确定')+(selected.size?' · '+selected.size:'');
    }
    function add(){
      const values=split(custom.value);
      values.forEach(name=>{options.add(name);selected.add(name);});
      custom.value='';render();
      if(values.length) box.scrollTop=box.scrollHeight;
    }
    if(custom)custom.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();add();}};
    dlg.onclick=e=>{
      const button=e.target.closest('[data-tag]');
      if(!button) return;
      const name=button.textContent;
      switch(button.dataset.tag){
        case 'close':dlg.close();return;
        case 'add':add();return;
        case 'clear':selected.clear();if(custom)custom.value='';break;
        case 'toggle':if(selected.has(name))selected.delete(name);else selected.add(name);break;
        case 'save':
          if(custom?.value.trim()) add();
          if(onBulk){dlg.close();onBulk([...selected]);return;}
          if(filter){
            active=[...selected];
            document.getElementById('performance').innerHTML=caption();
            renderResults();
          }else{
            input.value=[...selected].join('、');
            document.querySelector('[data-do=choose-performance] span').textContent=input.value||'可多选或自定义';
          }
          dlg.close();return;
      }
      render();
    };
    render();dlg.showModal();
  }
  function byColumn(key){
    if(key==='date'){order=order==='newest'?'oldest':'newest';descending=false;}
    else if(['name','author','source'].includes(key)){descending=order===key&&!descending;order=key;}
    const button=document.getElementById('desk-sort');
    button.querySelector('span').textContent=orders[order];
    button.setAttribute('aria-label','排序方式，'+orders[order]);
    renderResults();
  }
  return {when,day,clock,sort,orderSelect,chooseOrder,closeOrder,field,caption,choose,matches,split,byColumn,
    get column(){return order==='newest'||order==='oldest'?'date':order;},
    get descending(){return order==='newest'||descending;},
    clear:()=>{active=[];},filtered:()=>active.length>0};
})();

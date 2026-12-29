'use strict';

// Keep the selection separate from currentId (which belongs to the editor).
// A page contains at most 100 DOM rows, even for the largest CSV imports.
const desktopDesk=(()=>{
  const size=100;
  let items=[],offset=0,chosen='',top=0,restore=false,preview=true,multi=false;
  const get=q=>panels.querySelector(q);
  const fields=[['index','#'],['name','名称'],['author','作者'],['effect','效果'],['source','来源'],['category','基础分类'],['performance','表演分类'],['date','记录日期']];
  function prepare(from,id){
    restore=from==='trick'||from==='batch'||from==='detail'||from==='tricks'&&!!id;
    if(!restore){chosen='';top=offset=0;}
    if(id){if(chosen!==id)top=0;chosen=id;}
  }
  function panel(){
    return `<div class="pc-toolbar">
      <div class="filters"><div class="search">${icon('search')}<input type="search" aria-label="搜索" placeholder="搜索名称、作者、效果、方法…" value="${esc(query)}"><kbd>Ctrl F</kbd></div>
      ${deskData.orderSelect()}</div>
      <div class="class-filters"><button id="category" data-do="filter-category" aria-label="按基础分类筛选" title="${esc(category)}">${esc(category.split(' / ').pop()||'基础分类')}</button>
      <button id="performance" data-do="filter-performance" aria-label="按表演分类筛选">${deskData.caption()}</button></div>
      <button class="pc-reset" data-do="clear">清空</button>
      <button class="pc-split" data-pc="preview" aria-label="切换详情栏"></button>
    </div>
    <div class="pc-work">
      <section class="pc-list" aria-label="魔术列表">
        <div class="pc-columns"></div><div id="results" tabindex="0" aria-label="记录"></div>
        <div class="pc-foot"><span class="pc-total"></span><button class="pc-multi" data-pc="lines" aria-pressed="${multi}" title="每格最多显示三行">多行显示</button><div class="pc-pager"></div></div>
      </section>
      <aside class="pc-preview" aria-label="魔术详情"></aside>
    </div>`;
  }
  function mount(){
    const desk=get('.tricks'),head=get('.panel-head');
    head.querySelector('h2').insertAdjacentHTML('afterend','<span id="count" aria-live="polite"></span>');
    head.querySelector('.plain').insertAdjacentHTML('beforebegin',
      '<div class="desk-actions"><button class="paper-button" data-do="batch">'+icon('saveIn')+'导入</button>'+
      '<button class="paper-button primary" data-do="new">'+icon('add')+'记录魔术</button></div>');
    const results=get('#results');
    results.onscroll=()=>{if(results.isConnected)top=results.scrollTop;};
    desk.addEventListener('click',e=>{
      const btn=e.target.closest('[data-pc]');
      if(!btn||e.defaultPrevented)return;
      const action=btn.dataset.pc;
      if(action==='row'){
        if(!desk.classList.contains('choosing')) select(+btn.dataset.position);
        return;
      }
      chime();
      if(action==='preview'){preview=!preview;layout();detail();reveal();}
      if(action==='lines'){multi=!multi;layout();reveal();}
      if(action==='sort')deskData.byColumn(btn.dataset.field);
      if(action==='jump')jump(+btn.dataset.to);
      if(action==='move')select(index()+Number(btn.dataset.step),true);
    });
    results.ondblclick=e=>{
      if(e.target.closest('.record')&&!desk.classList.contains('choosing'))edit();
    };
    desk.onchange=e=>{if(e.target.id==='pc-page')jump(+e.target.value);};
    desk.onkeydown=e=>{
      if(e.target.id==='pc-page'&&e.key==='Enter'){e.preventDefault();jump(+e.target.value);}
    };
  }
  function layout(){
    const desk=get('.tricks');
    desk.classList.toggle('pc-wide',!preview);
    get('.pc-multi').setAttribute('aria-pressed',String(multi));
    get('#results').classList.toggle('pc-multiline',multi);
    const btn=get('.pc-split');
    btn.setAttribute('aria-pressed',String(preview));
    btn.innerHTML='<svg width="17" height="16" viewBox="0 0 18 16" aria-hidden="true"><rect x="1" y="2" width="16" height="12" rx="1" stroke="currentColor" fill="none" stroke-width="1.5"/><path d="M11 2v12" stroke="currentColor" stroke-width="1.5"/>'+(preview?'<path fill="currentColor" d="M12 3h4v10h-4z"/>':'')+'</svg>'+(preview?'收起详情':'显示详情');
  }
  const index=()=>items.findIndex(t=>t.id===chosen);
  const limit=()=>Math.max(1,Math.ceil(items.length/size));
  const num=n=>n.toLocaleString('zh-CN');
  function render(list,keep){
    const keepState=keep||restore;
    restore=false;
    items=list;
    const i=keepState?index():-1;
    const old=offset;
    offset=i<0?(keepState?Math.min(offset,(limit()-1)*size):0):Math.floor(i/size)*size;
    if(offset!==old||!keepState)top=0;
    chosen=items[i<0?offset:i]?.id||'';
    const filtered=!!(query||category||deskData.filtered());
    get('#count').textContent=num(list.length)+(filtered?' / '+num(records.tricks.length):'')+' 条';
    get('.pc-reset').hidden=!filtered;
    get('#category').classList.toggle('applied',!!category);
    get('#performance').classList.toggle('applied',deskData.filtered());
    get('.search').classList.toggle('filled',!!query);
    get('.pc-columns').innerHTML=fields.map(([key,name])=>{
      const sort=['author','name','date','source'].includes(key);
      const dir=deskData.column===key?(deskData.descending?'↓':'↑'):'';
      return sort?'<button data-pc="sort" data-field="'+key+'" class="pc-'+key+(dir?' sorted':'')+'" title="按'+name+'排序">'+name+'<span>'+(dir||'↕')+'</span></button>':
        '<span class="pc-'+key+'">'+name+'</span>';
    }).join('');
    layout();rows();detail();
    if(!list.length) get('.pc-preview').innerHTML='';
    get('.tricks').classList.toggle('pc-empty',!list.length);
    if(!keep&&i>=0)reveal();
  }
  function rows(){
    const box=get('#results'),filtered=query||category||deskData.filtered();
    const part=items.slice(offset,offset+size);
    box.innerHTML=part.length?part.map((t,j)=>{
      const date=deskData.when(t);
      const values=[offset+j+1,trickTitle(t),t.author,t.effect,t.source,t.category,t.performance,date.date||date.raw];
      return '<button class="record" data-pc="row" data-id="'+esc(t.id)+'" data-position="'+(offset+j)+'" aria-current="'+(t.id===chosen)+'" tabindex="'+(t.id===chosen?0:-1)+'">'+
        fields.map(([key],i)=>{
          const val=esc(values[i]);
          return '<span class="pc-'+key+'" title="'+val+'">'+(val||'<i>—</i>')+'</span>';
        }).join('')+'</button>';
    }).join(''):'<div class="empty">'+icon('cards')+(filtered?
      '<p>没找到匹配的魔术</p><button class="paper-button" data-do="clear">清除条件</button>':
      '<p>记下你的第一个魔术</p><small>也可以导入以前的 Excel 或 CSV 笔记。</small><div><button class="paper-button" data-do="batch">导入笔记</button><button class="paper-button primary" data-do="new">记录魔术</button></div>')+'</div>';
    box.scrollTop=top;
    get('.pc-total').textContent=items.length?'第 '+num(offset+1)+' – '+num(offset+part.length)+' 条，共 '+num(items.length)+' 条':'0 条记录';
    const n=offset/size+1;
    const jumpBtn=(page,label,mark)=>'<button data-pc="jump" data-to="'+page+'" aria-label="'+label+'" title="'+label+'" '+(page===n||page<1||page>limit()?'disabled':'')+'>'+mark+'</button>';
    get('.pc-pager').innerHTML=limit()===1?'':jumpBtn(1,'首页','«')+jumpBtn(n-1,'上一页','‹')+
      '<input type="number" id="pc-page" aria-label="跳到第几页" min="1" max="'+limit()+'" value="'+n+'"> / '+limit()+jumpBtn(n+1,'下一页','›')+jumpBtn(limit(),'末页','»');
    deskBulk.results(items);
  }
  function jump(n){
    n=Math.max(1,Math.min(limit(),Math.floor(n)||1));
    offset=(n-1)*size;top=0;chosen=items[offset]?.id||'';
    rows();detail();
    get('#results').focus({preventScroll:true});
  }
  function detail(){
    const pane=get('.pc-preview');
    const i=index(),t=items[i];
    if(!t||!preview){pane.replaceChildren();return;}
    const tag=t.category||'未分类';
    const next=(n,label)=>'<button type="button" title="'+label+'" aria-label="'+label+'" data-pc="move" data-step="'+n+'" '+(items[i+n]?'':'disabled')+'>'+icon('arrow')+'</button>';
    const meta=[['作者',t.author],['来源',t.source],['记录',deskData.when(t).raw]];
    pane.innerHTML='<div class="pc-preview-top"><strong>'+icon('note')+'笔记详情</strong>'+next(-1,'上一条')+next(1,'下一条')+'</div>'+
      '<article class="pc-sheet detail"><h3>'+esc(trickTitle(t))+'</h3>'+
      '<div class="pc-labels"><span>'+esc(tag)+'</span>'+deskData.split(t.performance).map(s=>'<span>'+esc(s)+'</span>').join('')+'</div>'+
      '<dl>'+meta.filter(x=>x[1]).map(([title,value])=>'<dt>'+title+'</dt><dd>'+linkedText(value)+'</dd>').join('')+'</dl>'+
      [['效果',t.effect],['方法',t.method],['个人评价',t.review],['链接或视频备注',t.link]].filter(x=>x[1]).map(([label,val])=>'<h4>'+label+'</h4><p>'+linkedText(val)+'</p>').join('')+
      '</article>'+buttons('tricks',t.id);
  }
  function reveal(focus=false){
    const target=get('.record[aria-current=true]');
    if(!target)return;
    const box=get('#results'),a=target.getBoundingClientRect(),b=box.getBoundingClientRect();
    if(a.top<b.top)box.scrollTop-=b.top-a.top;
    if(a.bottom>b.bottom)box.scrollTop+=a.bottom-b.bottom;
    if(focus)target.focus({preventScroll:true});
  }
  function select(i,focus=false){
    if(!items[i])return;
    chosen=items[i].id;
    const base=Math.floor(i/size)*size;
    if(offset!==base){offset=base;top=0;rows();}
    else {
      const before=get('.record[aria-current=true]'),after=get('[data-position="'+i+'"]');
      if(before){before.setAttribute('aria-current','false');before.tabIndex=-1;}
      after.setAttribute('aria-current','true');after.tabIndex=0;
    }
    detail();reveal(focus);
  }
  function edit(){
    if(!chosen)return;
    detailOrigin='tricks';openPanel('trick',chosen);
  }
  function keys(e){
    if(page!=='tricks'||!computer.active||e.isComposing||e.defaultPrevented||document.querySelector('dialog[open]'))return;
    const search=get('.filters input');
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='f'){e.preventDefault();search.focus();search.select();return;}
    if(e.altKey||e.ctrlKey||e.metaKey||get('.choosing'))return;
    if(e.target===search&&e.key==='Escape'&&search.value){e.preventDefault();e.stopImmediatePropagation();search.value=query='';renderResults();return;}
    if(e.target===search&&['Enter','ArrowDown'].includes(e.key)){e.preventDefault();reveal(true);return;}
    if(e.target.closest('input,textarea,select,a'))return;
    if(['ArrowDown','ArrowUp'].includes(e.key)){
      e.preventDefault();select(index()+(e.key==='ArrowUp'?-1:1),true);
    }else if(e.key==='Enter'&&e.target.closest('#results .record')){e.preventDefault();edit();}
  }
  document.addEventListener('keydown',keys);
  return {prepare,panel,mount,render,get selection(){return chosen;}};
})();

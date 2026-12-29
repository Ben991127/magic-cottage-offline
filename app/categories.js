// Store paths as readable text. Old labels, personal categories and CSV values use
// the same field, so edits never require IDs or a network connection.
const categoryPicker=(()=>{
  const dlg=document.getElementById('category-picker');
  const separator=' / ';
  const archive=[];
  function flatten(tree,parent=''){
    for(const node of tree){
      const [label,children]=typeof node==='string'?[node,[]]:node;
      const path=(parent?parent+separator:'')+label;
      archive.push({path,label,parent,branch:!!children.length});
      flatten(children,path);
    }
  }
  flatten(archiveCategories);
  const names=new Set(archive.map(o=>o.path));
  const matches=(label,group)=>!group||label===group||label.startsWith(group+separator);
  function close(){if(!dlg.open) return false;dlg.close();return true;}
  function open(filter=false,onBulk){
    const field=document.querySelector('#editor [name=category]');
    const current=filter?category:onBulk?'':field.value.trim();
    const used=[...new Set(records.tricks.map(x=>x.category).filter(Boolean))];
    let tab=filter?'used':current&&!names.has(current)?'custom':'archive',parent='';
    let choices=[];
    dlg.innerHTML='<div class="panel-head"><h2 id="category-title">'+(filter?'筛选基础分类':'选择基础分类')+'</h2>'+
      '<button class="plain" data-cat="cancel" aria-label="关闭分类">'+icon('close')+'</button></div>'+
      '<div class="cat-head"><div class="modes"><button data-cat="tab">'+(filter?'已用分类':'Conjuring Archive')+'</button>'+
      '<button data-cat="tab">'+(filter?'全部层级':'自定义')+'</button></div>'+
      '<div class="cat-query"><input type="search" id="cat-search" aria-label="搜索分类" autocomplete="off">'+
      '<button class="paper-button primary" data-cat="apply">使用</button></div><div class="crumbs"></div></div>'+
      '<div class="cat-items"></div><div class="cat-foot"><button class="text-action" data-cat="clear">'+(filter?'基础分类':'清空分类')+'</button>'+
      '<span class="help"></span></div>';
    const q=s=>dlg.querySelector(s),input=q('#cat-search'),list=q('.cat-items'),trail=q('.crumbs');
    const tabs=[...dlg.querySelectorAll('[data-cat=tab]')];
    function pick(value){
      if(onBulk){close();onBulk(value);return;}
      if(filter) {
        category=value;const button=document.getElementById('category');
        button.textContent=value.split(separator).pop()||'基础分类';
        button.title=value||'基础分类';
        renderResults();
        button.closest('.pages').scrollTop=0;
      }else field.value=value;
      close();
    }
    function render(){
      const term=input.value.trim().toLowerCase();
      const custom=tab==='custom',browse=tab==='archive';
      q('[data-cat=apply]').hidden=!custom;
      q('[data-cat=apply]').disabled=!term;
      trail.innerHTML=parent&&!term?'<button data-cat="up">‹ 上一级</button><span>'+esc(parent)+'</span>':'';
      const note=q('.cat-foot span');
      note.textContent=browse?'点名称选用，点箭头展开':custom?'输入新名字或选用已有分类':'包含下级分类';
      if(browse) note.innerHTML+=' · <a href="https://www.conjuringarchive.com/tree" rel="noopener noreferrer"'+(location.hostname==='appassets.androidplatform.net'?'':' target="_blank"')+'>官网目录</a>';
      if(browse){
        choices=archive.filter(o=>term?o.path.toLowerCase().includes(term):o.parent===parent);
        if(term) choices.sort((a,b)=>Number(b.label.toLowerCase().includes(term))-Number(a.label.toLowerCase().includes(term)));
      }else{
        const values=custom?used.filter(v=>!names.has(v)):['未分类',...used.filter(v=>v!=='未分类')];
        choices=values.filter(v=>v.toLowerCase().includes(term)).map(path=>({path,label:path.split(separator).pop(),parent:path.split(separator).slice(0,-1).join(separator)}));
      }
      list.innerHTML=choices.map(({path,label,parent,branch},i)=>{
        const total=filter?records.tricks.filter(t=>matches(t.category||'未分类',path)).length:0;
        return '<div class="cat-row'+(current===path?' selected':'')+'"><button data-cat="pick" data-i="'+i+'">'+
          '<strong>'+esc(label)+'</strong>'+(parent&&(!browse||term)?'<small>'+esc(parent)+'</small>':'')+'</button>'+
          (filter?'<small>'+total+'</small>':'')+
          (branch?'<button class="branch" data-cat="branch" data-i="'+i+'" aria-label="展开 '+esc(label)+'">'+icon('arrow')+'</button>':
           custom?'<button class="branch" data-cat="change" data-i="'+i+'">改写</button>':'')+'</div>';
      }).join('')||'<p class="help">'+(custom?'输入分类名称，点“使用”填入当前记录。保存记录后可再次选用。':'没有匹配的分类')+'</p>';
      list.scrollTop=0;
    }
    function switchTab(next){
      tab=next;parent='';
      const first=filter?'used':'archive';
      tabs[0].setAttribute('aria-pressed',tab===first);
      tabs[1].setAttribute('aria-pressed',tab!==first);
      input.placeholder=tab==='custom'?'输入自定义分类':tab==='archive'?'搜索英文分类，如 Triumph':'搜索已用分类';
      input.value=tab==='custom'?current:'';
      render();
    }
    input.oninput=render;
    input.onkeydown=e=>{
      if(e.key==='Enter'&&!e.isComposing&&tab==='custom'&&input.value.trim()) pick(input.value.trim());
    };
    dlg.onclick=e=>{
      const button=e.target.closest('[data-cat]');
      if(!button) return;
      const row=choices[+button.dataset.i];
      switch(button.dataset.cat){
        case 'cancel':close();return;
        case 'tab':switchTab(filter?(button===tabs[0]?'used':'archive'):(button===tabs[0]?'archive':'custom'));return;
        case 'clear':pick('');return;
        case 'pick':pick(row.path);return;
        case 'apply':pick(input.value.trim());return;
        case 'change':input.value=row.path;input.focus();input.select();break;
        case 'branch':parent=row.path;input.value='';break;
        case 'up':parent=parent.split(separator).slice(0,-1).join(separator);break;
      }
      render();
    };
    switchTab(tab);dlg.showModal();
  }
  return {open,close,matches};
})();

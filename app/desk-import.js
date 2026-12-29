const deskImport=(()=>{
  // The first alias is also the public CSV header.
  const fields={
    name:['名称','流程名','流程名称','魔术名称','名字','标题','魔术名','节目名称','name','trick','title','trickname'],
    author:['作者','魔术作者','原作者','创作者','发明人','魔术师','author','creator','artist'],
    source:['来源','出处/时间','出处','书名','出处时间','资料来源','source','book','reference'],
    effect:['效果','魔术效果','效果描述','描述','内容','正文','effect','description','content'],
    method:['方法','魔术方法','操作方法','实现方法','method','methods'],
    review:['评论','个人评价','评价','笔记','备注','心得','想法','review','note','notes','comments','comment'],
    link:['链接','视频','视频链接','网址','教学链接','参考链接','视频网址','超链接','视频地址','link','url','video','videourl'],
    recorded:['首次记录时间','记录时间','日期','时间','创建时间','date','created','recorded'],
    category:['基础分类','分类','类型','类别','魔术分类','category','type'],
    performance:['表演分类','演出分类','表演类别','performance','performancecategory']
  };
  const keys=Object.keys(fields);
  const headers=keys.map(k=>fields[k][0]);
  const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[\s_-]+/g,'');
  const guess=s=>['关键词','关键字','标签','tags','tag','keywords'].includes(norm(s))?'':keys.find(k=>fields[k].includes(norm(s)))||'extra';
  const signature=t=>JSON.stringify(keys.map(k=>(t[k]||'').trim().replace(/\r\n?/g,'\n')));
  const canSave=location.hostname!=='appassets.androidplatform.net';
  function panel(){
    return '<div class="import-file"><label class="paper-button primary import">选择文件<input type="file" id="import-tricks" accept=".csv,.tsv,.txt,.xlsx,.xlsm,text/csv,text/tab-separated-values,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel.sheet.macroEnabled.12"></label>'+
      (canSave?'<button id="template" class="text-action">下载空白模板</button>':'<span class="help">Excel · CSV · TSV</span>')+'</div>'+
      '<div id="batch-info" aria-live="polite"><h3>从表格导入</h3><p>选取 XLSX、XLSM、CSV 或 TSV 文件。第一行写列名，下面每行一条，名称和效果至少填一项。</p>'+
      '<p class="help">可用列包括'+headers.join('、')+'。顺序不限，选好文件后可调整每一列的用途。</p>'+
      '<p class="help">只在本机读取。预览确认后才会加入木桌，已有记录会保留。</p></div>';
  }
  function analyze(rows,mapping,old) {
    const [header,...body]=rows;
    const seen=new Set(old.map(signature)),items=[],missing=[],repeated=[];
    let duplicates=0;
    for(const row of body) {
      const entry=Object.fromEntries(keys.map(k=>[k,'']));
      row.forEach((s,i)=>{
        let key=mapping[i];
        if(!s||!key) return;
        if(key==='extra'){key='review';s=(header[i]||'第 '+(i+1)+' 列')+'　'+s;}
        if(entry[key]) entry[key]+='\n';
        entry[key]+=s;
      });
      entry.performance=deskData.split(entry.performance).join('、');
      if(!entry.name&&!entry.effect){missing.push(entry);continue;}
      const code=signature(entry);
      if(seen.has(code)){duplicates++;repeated.push(entry);continue;}
      seen.add(code);items.push(entry);
    }
    return {items,missing,duplicates,repeated};
  }
  const exportCSV=list=>trickTable.csv([headers,...list.map(t=>keys.map(k=>t[k]))]);
  function download(list,filename) {
    const blob=new Blob([exportCSV(list)],{type:'text/csv;charset=utf-8'});
    const a=document.createElement('a');
    a.download=filename;
    a.href=URL.createObjectURL(blob);
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  function mount(){
    const el=panels.querySelector('.batch');
    const input=el.querySelector('#import-tricks'),info=el.querySelector('#batch-info');
    const template=el.querySelector('#template');
    if(template) template.onclick=()=>download([],'木桌导入模板.csv');
    let request=0;
    input.onchange=async()=>{
      const file=input.files[0];
      if(!file) return;
      input.value='';
      const n=++request;
      info.textContent='正在本机读取表格…';
      try {
        const book=await trickTable.open(file);
        if(!el.isConnected||request!==n) return;
        info.innerHTML='<p class="file-name"></p>'+
          (book.names.length>1?'<label>工作表<select id="sheet">'+book.names.map((s,i)=>'<option value="'+i+'">'+esc(s)+'</option>').join('')+'</select></label>':'')+
          '<div id="sheet-data"></div>';
        info.querySelector('.file-name').textContent=file.name;
        const pick=info.querySelector('select'), data=info.querySelector('#sheet-data');
        let sheetRequest=0;
        const read=async()=>{
          const current=++sheetRequest;
          data.textContent='正在读取…';
          try{
            const rows=await book.read(Number(pick?.value||0));
            if(el.isConnected&&current===sheetRequest&&request===n) preview(data,rows);
          }catch(e){if(current===sheetRequest) data.textContent=e.message;}
        };
        if(pick) pick.onchange=read;
        await read();
      }catch(e){if(request===n) info.textContent=e.message||'读取失败，请检查文件。';}
    };
  }
  function preview(el,rows){
    const header=rows[0],map=header.map(guess);
    const choices=[...keys,'extra',''];
    el.innerHTML='<div id="batch-totals"></div><details class="mapping"><summary>调整列对应关系（'+header.length+' 列）</summary>'+
      header.map((s,i)=>'<label><span>'+esc(s||'第 '+(i+1)+' 列')+'</span><select data-index="'+i+'">'+
        choices.map(k=>'<option value="'+k+'" '+(k===map[i]?'selected':'')+'>'+(fields[k]?.[0]||(k?'附到评论':'忽略'))+'</option>').join('')+'</select></label>').join('')+
      '</details><div id="batch-actions"></div><div id="examples"></div>';
    function refresh(){
      const {items,missing,duplicates,repeated}=analyze(rows,map,records.tricks);
      const btns=el.querySelector('#batch-actions');
      el.querySelector('#batch-totals').innerHTML='<h3>可新增 '+items.length+' 条魔术</h3><p>共 '+(rows.length-1)+' 行，跳过 '+duplicates+' 条重复记录</p>'+
        (missing.length?'<p class="warn">'+missing.length+' 行缺少名称和效果，本次跳过。</p>':'')+
        (map.includes('extra')?'<p>未识别的列会附在评论中。</p>':'')+
        (!map.includes('name')&&!map.includes('effect')?'<p class="warn">请将一列设为“名称”或“效果”。</p>':'');
      btns.innerHTML='<button class="paper-button primary" id="batch-save" '+(items.length?'':'disabled')+'>确认导入'+(items.length?' '+items.length+' 条':'')+'</button>'+
        (canSave&&items.length?'<button class="text-action" id="save-csv">另存为 CSV</button>':'');
      el.querySelector('#examples').innerHTML=(items.length?'<h4>预览前 '+Math.min(3,items.length)+' 条</h4>':'')+
        items.slice(0,3).map(t=>'<div class="sample"><b>'+esc(trickTitle(t))+'</b>'+
          (t.effect?'<span>'+esc(t.effect)+'</span>':'')+
          '<small>'+esc([t.author,t.source,t.category,t.performance,t.method?'含方法':'',t.link?'含链接或视频备注':''].filter(Boolean).join(' · '))+'</small></div>').join('')+
        (missing.length?'<details><summary>查看缺少名称和效果的行</summary>'+missing.slice(0,50).map(t=>'<div class="sample">'+esc(Object.values(t).filter(Boolean).join(' · '))+'</div>').join('')+'</details>':'');
      btns.querySelector('#batch-save').onclick=()=>{
        if(!items.length) return;
        const now=Date.now(),batch=now.toString(36)+'-'+Math.random().toString(36).slice(2);
        const saved=items.map((t,i)=>({...t,id:batch+'-'+i,importRow:i,created:now,updated:now}));
        if(!persist('tricks',saved.concat(records.tricks))) return;
        category=query='';deskData.clear();
        openPanel('tricks');notify('已向木桌添加 '+items.length+' 条魔术');
      };
      const save=btns.querySelector('#save-csv');
      if(save) save.onclick=()=>download(items,'木桌导入.csv');
    }
    el.querySelector('.mapping').onchange=e=>{map[+e.target.dataset.index]=e.target.value; refresh();};
    refresh();
  }
  return {panel,mount,analyze,guess,exportCSV};
})();

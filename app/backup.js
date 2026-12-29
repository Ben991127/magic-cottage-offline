'use strict';

const backup=(()=>{
  let busy=false,preview=null,destinationReply,include;
  const date=ms=>deskData.clock(new Date(ms)).slice(0,16);
  const fileSize=n=>n<1048576?Math.ceil(n/1024)+' KB':(n/1048576).toFixed(1)+' MB';
  const categories=[['cards','魔术笔记'],['note','灵感便签'],['mug','节目单'],['library','书籍文件'],['music','音乐文件']];
  function counts(row){
    const files=localData.attachments(row),books=files.filter(x=>x.kind==='book').length;
    return [row.tricks.length,row.notes.length,row.programmes?.books?.length||0,books,files.length-books];
  }
  function omissions(row,checking=false){
    const missing=localData.attachments(row,true);
    if(!missing.length) return '';
    const books=missing.filter(x=>x.kind==='book').length,songs=missing.length-books;
    const label=[books&&books+' 本书',songs&&songs+' 首音乐'].filter(Boolean).join('、');
    return '<p class="save-warning">'+(checking?'备份未包含的文件有 '+label+'。同一存档在本机已有的文件会保留，其他可在书架或时间轴补回。':
      label+' 待补回。点书架上的书或时间轴里的音乐，就能选择原文件。')+'</p>';
  }
  function exportTitle(){
    return icon('saveOut')+(include.book&&include.music&&!localData.attachments(records,true).length?'导出完整备份':'导出所选备份');
  }
  function options(){
    return '<fieldset class="save-options"><legend>随备份保存</legend>'+
      [['book','书籍文件'],['music','音乐文件']].map(([kind,title])=>
        '<label class="switch"><input type="checkbox" data-include="'+kind+'" '+(include[kind]?'checked':'')+'>'+title+'</label>').join('')+
      '</fieldset><p class="save-note">取消勾选仍保留书名、阅读进度、节目单、台词和音乐时间轴。</p>';
  }
  function ledger(other){
    const local=counts(records),incoming=other&&counts(other);
    return '<table class="save-list"><thead><tr><th>小屋资料</th><th class="save-owner">本机</th>'+
      (other?'<th>存档内</th>':'')+'</tr></thead><tbody>'+
      categories.map(([glyph,label],i)=>'<tr><th scope="row"><span>'+icon(glyph)+label+'</span></th><td>'+local[i]+'</td>'+
        (other?'<td>'+incoming[i]+'</td>':'')+'</tr>').join('')+'</tbody></table>';
  }
  const button=(action,title,style='')=>'<button type="button" class="paper-button '+style+'" data-save="'+action+'">'+title+'</button>';
  function panel(){
    if(dataBlocked) return '<p class="warn">本机存档无法读取。请保留应用数据，检查版本与设备存储。</p>';
    return '<div class="save-status" role="status" aria-live="polite" hidden></div><div class="save-body"></div>'+
      '<input type="file" id="backup-file" hidden aria-label="选择小屋备份">';
  }
  function body(){
    const box=panels.querySelector('.save-body');
    if(!box) return;
    if(preview){
      const undo=!!preview.undo;
      box.innerHTML='<h3>'+(undo?'恢复前的存档':'核对备份')+'</h3><p class="save-date">'+date(preview.at)+
        (undo?' · 本机保留':(' · '+fileSize(preview.size)))+'</p>'+ledger(preview.data)+omissions(preview.data,true)+
        '<p class="save-note">'+(preview.data.visitorData?'牌序练习、访客记录和设置会一并恢复。':'旧存档不含访客数据，将保留本机的牌序练习、访客记录和访客设置。')+'</p>'+
        '<p class="save-warning">确认后只替换当前小屋的资料，不会合并。可撤销最近一次恢复。</p>'+
        '<div class="save-decide">'+button('cancel','取消')+button('confirm',undo?'撤销恢复':'恢复备份','primary')+'</div>';
    }else{
      box.innerHTML='<p class="save-note">换设备时，把导出的 .mcbak 文件传到另一台设备，再点「从文件恢复」。牌序练习、访客记录和设置会一并导出。</p>'+ledger()+omissions(records)+options()+
        '<div class="save-buttons">'+button('export',exportTitle(),'primary')+
        button('choose',icon('saveIn')+'从文件恢复')+'</div>'+
        (records.rollback?'<button class="save-undo" data-save="undo">'+icon('undo')+
          '<span>撤销上次恢复<small>回到 '+date(records.rollback.at)+'</small></span>'+icon('arrow')+'</button>':'')+
        '<p class="save-note">.mcbak 含魔术方法，未加密。请妥善保管。</p>';
    }
    panels.querySelector('.pages').scrollTop=0;
  }
  function message(label,warn=false,n=0,total=0){
    const status=panels.querySelector('.save-status');
    if(!status) return;
    status.hidden=!label;
    status.classList.toggle('issue',warn);
    status.textContent=label+(total?'　'+Math.min(100,Math.floor(100*n/total))+'%':'');
    if(total){
      const meter=document.createElement('progress');
      meter.value=n;meter.max=total;status.append(meter);
    }
  }
  function progress(label,n,total){message(label,false,n,total);}
  async function run(label,task){
    if(busy) return;
    busy=true;
    const section=panels.querySelector('.backup');
    section.setAttribute('aria-busy','true');
    section.querySelector('.plain').disabled=true;
    section.querySelector('.save-body').inert=true;
    section.querySelector('.pages').scrollTop=0;
    message(label);
    try{
      if(!localData.current()) throw Error('小屋已在其他窗口更新，请重新打开。');
      await task();
    }catch(e){
      const issue=e?.name==='QuotaExceededError'?'设备空间不足，请腾出空间再试。':
        (e?.backup||/其他窗口|当前资料有变化|另一窗口/.test(e?.message||''))?e.message:'操作失败，请检查文件和可用空间。';
      message(issue+' 本机资料未替换。',true);
    }finally{
      busy=false;section.removeAttribute('aria-busy');
      section.querySelector('.plain').disabled=false;
      section.querySelector('.save-body').inert=false;
    }
  }
  function destination(allowed){
    const reply=destinationReply;
    destinationReply=null;
    reply?.(allowed);
  }
  async function saveAndroid(blob,name){
    const writer=window.CottageBackup;
    message('请选择备份保存位置…');
    const allowed=await new Promise(resolve=>{
      destinationReply=resolve;
      if(!writer.begin(name,blob.size)) destination(-1);
    });
    if(allowed===0){message('已取消导出。');return false;}
    if(allowed!==1) throw Error('save');
    const step=192*1024;
    try{
      for(let start=0;start<blob.size;start+=step){
        const buf=new Uint8Array(await blob.slice(start,start+step).arrayBuffer());
        let binary='';
        for(let i=0;i<buf.length;i+=8192) binary+=String.fromCharCode(...buf.subarray(i,i+8192));
        if(!writer.append(btoa(binary))) throw Error('write');
        progress('正在保存备份',start+buf.length,blob.size);
      }
      if(!writer.finish()) throw Error('close');
      return true;
    }finally{writer.cancel();}
  }
  async function download(){
    const excluded=[!include.book&&'书籍',!include.music&&'音乐'].filter(Boolean);
    const suffix=excluded.length?'-不含'+excluded.join('和'):localData.attachments(records,true).length?'-待补文件':'';
    const name='魔法小屋-'+deskData.clock(new Date()).replace(/[-:]/g,'').replace(' ','-')+suffix+'.mcbak';
    const blob=await backupFile.create(records,progress,include);
    if(window.CottageBackup){
      if(await saveAndroid(blob,name)) message('备份已保存 · '+fileSize(blob.size));
    }else{
      const a=document.createElement('a');
      a.href=URL.createObjectURL(blob);a.download=name;
      document.body.append(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(a.href),60000);
      message('已发起下载 · '+fileSize(blob.size)+'，请在下载列表确认。');
    }
  }
  async function inspect(file){
    const expected=records;
    if(file){
      preview={...await backupFile.inspect(file,progress),expected};
    }else{
      const {id,at}=expected.rollback;
      const data=await localData.checkpoint(id);
      if(!data) throw Error('missing');
      preview={data,at,undo:true,expected};
    }
    message('');body();
  }
  function confirmRestore(){
    const chosen=preview;
    ask(chosen.undo?'撤销上次恢复？':'替换当前小屋存档？',
      '本机的 '+records.tricks.length+' 条魔术笔记会替换为 '+chosen.data.tricks.length+' 条，其他资料也会一起替换。只保留最近一次操作前的存档。',
      chosen.undo?'确认撤销':'确认恢复',()=>run('正在准备恢复…',async()=>{
        if(chosen.undo) await localData.install(chosen.data,chosen.expected);
        else await backupFile.restore(chosen,chosen.expected,progress);
        preview=null;
        category=query='';deskData.clear();
        library.init();renderScene();ambience.sync();
        body();
        message((chosen.undo?'已撤销恢复':'恢复完成')+' · 现有 '+records.tricks.length+' 条魔术笔记');
      }));
  }
  function cancel(){preview=null;message('');body();}
  function back(){
    if(busy) return true;
    if(preview){cancel();return true;}
    return false;
  }
  function mount(){
    preview=null;include={book:true,music:true};
    const input=document.getElementById('backup-file');
    if(!input) return;
    body();
    input.onchange=()=>{
      const file=input.files[0];input.value='';
      if(file) run('正在检查备份…',()=>inspect(file));
    };
    panels.querySelector('.save-body').onchange=e=>{
      const kind=e.target.dataset.include;
      if(busy||!kind) return;
      include[kind]=e.target.checked;
      message('');
      panels.querySelector('[data-save=export]').innerHTML=exportTitle();
    };
    panels.querySelector('.save-body').onclick=e=>{
      const action=e.target.closest('[data-save]')?.dataset.save;
      if(busy||!action) return;
      chime();
      switch(action){
        case 'export':run('正在整理小屋…',download);break;
        case 'choose':input.click();break;
        case 'undo':run('正在读取存档…',()=>inspect());break;
        case 'cancel':cancel();break;
        case 'confirm':confirmRestore();break;
      }
    };
  }
  return {panel,mount,back,destination};
})();

// File adapters for the desk. Read values locally. Never execute formulas, macros or links.
const trickTable=(()=>{
  const message='表格太大，请分批导入，或导出为 CSV 后再试。';
  const asCell=v=>String(v??'').replace(/\r\n?/g,'\n').trim();
  function clean(rows) {
    const filled=rows.filter(r=>r.some(v=>v));
    if(!filled.length) throw Error('表格是空的，请先填写表头和记录。');
    const width=filled.reduce((n,r)=>Math.max(n,r.length),0);
    const used=Array.from({length:width},(_,i)=>i).filter(i=>filled.some(r=>r[i]));
    if(used.length>128||filled.length>30000) throw Error(message);
    return filled.map(r=>used.map(i=>r[i]||''));
  }

  function parseText(data) {
    const bytes=new Uint8Array(data);
    const enc=bytes[0]===255&&bytes[1]===254?'utf-16le':bytes[0]===254&&bytes[1]===255?'utf-16be':'utf-8';
    let source;
    try { source=new TextDecoder(enc,{fatal:true}).decode(bytes); }
    catch {
      try { source=new TextDecoder('gb18030',{fatal:true}).decode(bytes); }
      catch { throw Error('无法识别文字编码，请另存为 CSV UTF-8。'); }
    }
    if(source.includes('\0')) throw Error('请使用 XLSX、XLSM、CSV 或 TSV 文件。');
    source=source.replace(/\r\n?/g,'\n').trimStart().replace(/^\uFEFF/,'');
    const explicit=source.match(/^sep=([,;\t])\n/i);
    if(explicit) source=source.slice(explicit[0].length);
    const first=source.split('\n',1)[0].replace(/"(?:[^"]|"")*"/g,'');
    const delimiter=explicit?.[1]||['\t',',',';'].sort((a,b)=>first.split(b).length-first.split(a).length)[0];
    const rows=[];
    let row=[],cell='',quoted=false,closed=false;
    for(let i=0;i<=source.length;i++) {
      const ch=source[i]??'\n';
      if(quoted){
        if(ch!=='"') cell+=ch;
        else if(source[i+1]==='"'){cell+='"';i++;}
        else {quoted=false;closed=true;}
      }else if(ch===delimiter||ch==='\n'){
        row.push(asCell(cell));
        if(row.length>1024||rows.length>30000) throw Error(message);
        cell=''; closed=false;
        if(ch==='\n'){rows.push(row);row=[];}
      }else if(ch==='"'&&!cell&&!closed) quoted=true;
      else if(closed) {
        if(ch.trim()) throw Error('第 '+(rows.length+1)+' 行的引号或分隔符有误，请检查表格。');
      }else cell+=ch;
    }
    if(quoted) throw Error('第 '+(rows.length+1)+' 行的引号没有闭合，请检查表格。');
    if(rows.some(r=>r.length>rows[0].length&&r.slice(rows[0].length).some(Boolean)))
      throw Error('数据列多于表头，请检查分隔符或给每一列加上标题。');
    return clean(rows);
  }

  // Bound decompressed XML before constructing a DOM. Only the selected sheet is loaded.
  function xml(zip,part,optional=false) {
    const file=zip.file(part);
    if(!file) {
      if(optional) return null;
      throw Error('工作表不完整，请另存为 CSV UTF-8。');
    }
    return new Promise((resolve,reject)=>{
      let source='';
      const stream=file.internalStream('string');
      stream.on('data',part=>{
        if(source.length+part.length>8000000) {
          stream.pause(); reject(Error(message)); return;
        }
        source+=part;
      }).on('error',reject).on('end',()=>{
        if(/<!DOCTYPE|<!ENTITY/i.test(source)){reject(Error('无法解析工作表，请另存为 CSV。'));return;}
        const doc=new DOMParser().parseFromString(source,'application/xml');
        if(doc.querySelector('parsererror')) reject(Error('工作表格式有误，请另存为 CSV。'));
        else resolve(doc);
      }).resume();
    });
  }
  const tags=(node,name)=>node?Array.from(node.getElementsByTagNameNS('*',name)):[];
  const attr=(node,key)=>node?.getAttribute(key);
  const richText=node=>tags(node,'t').filter(t=>t.parentNode.localName!=='rPh').map(t=>t.textContent).join('');
  const relations=doc=>new Map(tags(doc,'Relationship').map(r=>[attr(r,'Id'),attr(r,'Target')]));
  const relID=node=>attr(node,'r:id')||Array.from(node.attributes).find(a=>a.localName==='id')?.value;
  function dateStyles(styles) {
    const formats=new Map(tags(tags(styles,'numFmts')[0],'numFmt').map(n=>[+attr(n,'numFmtId'),attr(n,'formatCode')]));
    return tags(tags(styles,'cellXfs')[0],'xf').map(x=>{
      const n=+attr(x,'numFmtId');
      const code=(formats.get(n)||'').replace(/"[^"]*"|\[[^\]]*\]|\\./g,'');
      return (n>=14&&n<=17)||n===22||(n>=27&&n<=36)||(n>=50&&n<=58)||/[yd]/i.test(code);
    });
  }
  function dateValue(value,epoch1904) {
    if(!value||!Number.isFinite(+value)) return value;
    const date=new Date(Date.UTC(1899,11,30)+Math.round((+value+(epoch1904?1462:+value<60?1:0))*86400)*1000);
    return Number.isNaN(+date)?value:date.toISOString().slice(0,19).replace('T',' ').replace(/ 00:00:00$/,'');
  }
  async function excel(data) {
    let zip;
    try {zip=await JSZip.loadAsync(data);}
    catch {throw Error('无法读取 Excel，请检查文件是否加密或已损坏。');}
    const book=await xml(zip,'xl/workbook.xml');
    const rel=relations(await xml(zip,'xl/_rels/workbook.xml.rels'));
    const sheets=tags(book,'sheet').filter(s=>!['hidden','veryHidden'].includes(attr(s,'state'))).map(s=>{
      const target=rel.get(relID(s))||'';
      return {name:attr(s,'name'),path:target.startsWith('/')?target.slice(1):'xl/'+target};
    }).filter(s=>/^xl\/worksheets\/[^/]+\.xml$/i.test(s.path));
    if(!sheets.length) throw Error('没有找到可读取的工作表。');
    const epoch1904=['1','true'].includes(attr(tags(book,'workbookPr')[0],'date1904'));
    const dates=dateStyles(await xml(zip,'xl/styles.xml',true));
    const strings=tags(await xml(zip,'xl/sharedStrings.xml',true),'si').map(richText);
    async function read(index) {
      const path=sheets[index].path;
      const sheet=await xml(zip,path);
      const links=relations(await xml(zip,path.replace(/([^/]+)$/,'_rels/$1.rels'),true));
      const targets=new Map(tags(sheet,'hyperlink').map(h=>[attr(h,'ref'),links.get(relID(h))]));
      const rows=[];
      for(const node of tags(tags(sheet,'sheetData')[0],'row')) {
        const row=[];
        for(const c of tags(node,'c')){
          const ref=attr(c,'r'), type=attr(c,'t');
          const raw=tags(c,'v')[0]?.textContent||'';
          let value=type==='s'?strings[+raw]:type==='inlineStr'?richText(c):
            ((!type||type==='n')&&dates[+attr(c,'s')])?dateValue(raw,epoch1904):raw;
          value=asCell(value);
          const href=asCell(targets.get(ref));
          if(/^https?:\/\//i.test(href)&&!value.includes(href)) value=value?value+'\n'+href:href;
          if(!value) continue;
          let i=0;
          for(const ch of ref?.match(/^[A-Z]+/)?.[0]||'') i=i*26+ch.charCodeAt(0)-64;
          if(i>1024) throw Error(message);
          row[i?i-1:row.length]=value;
        }
        if(row.length) rows.push(row);
      }
      return clean(rows);
    }
    return {names:sheets.map(s=>s.name),read};
  }

  async function open(file) {
    if(file.size>12*1024*1024) throw Error(message);
    const data=await file.arrayBuffer();
    const sig=new Uint8Array(data,0,Math.min(2,data.byteLength));
    if(sig[0]===80&&sig[1]===75) return excel(data);
    if(sig[0]===208&&sig[1]===207||/\.xls[mx]?$/i.test(file.name))
      throw Error('请先解除 Excel 加密，或另存为 XLSX、CSV UTF-8。');
    const rows=parseText(data);
    return {names:[],read:()=>rows};
  }
  function csv(rows) {
    // Quote separators/newlines and keep formula-like plain text inert when opened in Excel.
    const quote=value=>{
      let s=String(value??'');
      if(/^\s*[=+@-]/.test(s)) s="'"+s;
      return /[,"\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;
    };
    return '\uFEFF'+rows.map(row=>row.map(quote).join(',')).join('\r\n')+'\r\n';
  }
  return {open,csv};
})();

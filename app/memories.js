'use strict';

// Each of the three rows has a preferred range. The same draw is used on the lawn and in the journal.
const memories=(()=>{
  const ranges={anniversary:'往年今天',week:'近一周',month:'近一个月',half:'近半年',prior:'半年到一年',all:'全部记录'};
  const defaults=['week','anniversary','half'];
  const prompts=['今天想练哪一招？','试试只用一句话讲清魔术的效果吧！','闭上眼，你还记得每一步吗？'];
  const clean=s=>String(s||'').replace(/\s+/g,' ').trim();
  const number=n=>['零','一','两','三','四','五','六','七','八','九','十'][n]||String(n);
  const dayNumber=date=>Date.parse(date+'T00:00:00Z')/86400000;
  function calendar(now){
    const y=now.getFullYear(),m=now.getMonth(),d=now.getDate(),today=deskData.day(now);
    // Clamp the day to the last day of the target month, including leap years.
    const ago=n=>deskData.day(new Date(y,m-n,Math.min(d,new Date(y,m-n+1,0).getDate())));
    const week=deskData.day(new Date(y,m,d-6)),month=ago(1),half=ago(6),year=ago(12);
    const anniversary=date=>date<today&&date.slice(5)===today.slice(5);
    const serial=dayNumber(today);
    function relative(t){
      const {date,raw}=deskData.when(t);
      if(!date) return /^\d{4}年?$/.test(raw)?raw.slice(0,4)+'年':'';
      const years=y-Number(date.slice(0,4));
      if(anniversary(date)) return number(years)+'年前的今天';
      const days=serial-dayNumber(date);
      if(days<3) return ['今天','昨天','前天'][days];
      if(date>month) return number(days)+'天前';
      let months=years*12+m+1-Number(date.slice(5,7));
      if(date>ago(months)) months--;
      if(months<12) return months===6?'半年前':number(months)+'个月前';
      return number(Math.floor(months/12))+(months%12?'年多前':'年前');
    }
    return {today,y,serial,week,month,half,year,anniversary,relative};
  }
  function story(t,cal,i){
    const when=cal.relative(t);
    const prefix=when?when+'，':'';
    const quote=(verb,subject,end)=>({lead:prefix+verb,subject,end});
    const title=clean(t.name);
    const name=/^(未命名|未命名魔术)$/.test(title)?'':title;
    if(name){
      if(when.endsWith('的今天')) return quote('你记录了',name,'。');
      if(!when) return quote('还记得',name,'吗？');
      return [()=>quote('你学了',name,'，真厉害！'),
        ()=>quote('你记下了',name,'。'),
        ()=>quote('你看过',name,'，还记得吗？')][i]();
    }
    // Use a real clue from an untitled note. Neither the effect nor the method is its title.
    const cues=[];
    const author=clean(t.author),tags=deskData.split(t.performance),source=clean(t.source);
    const group=clean(t.category).split(/\s*[\/／>›→]\s*/)[0];
    if(author) cues.push(()=>quote('你学了',author,'的魔术！'));
    if(tags.length) cues.push(()=>quote('你学了个',tags[0],'的魔术！'));
    if(group&&group!=='未分类') cues.push(()=>quote('你研究过',group,'类的魔术。'));
    if(source) cues.push(()=>quote('你从',source,'里学了一招！'));
    if(cues.length) return cues[(cal.serial+i)%cues.length]();
    return {text:when?prefix+'你记下了一招。还记得吗？':'翻到一招没写名字的魔术，来看看吧！'};
  }
  function draw(tricks,state,now){
    const cal=calendar(now);
    const pools={anniversary:[],week:[],month:[],half:[],prior:[],all:[]};
    for(const t of tricks){
      const {date,raw}=deskData.when(t);
      if(date>cal.today||(!date&&/^\d{4}年?$/.test(raw)&&parseInt(raw,10)>cal.y)) continue;
      pools.all.push(t);
      if(!date) continue;
      if(cal.anniversary(date)) pools.anniversary.push(t);
      if(date>=cal.week) pools.week.push(t);
      if(date>=cal.month) pools.month.push(t);
      if(date>=cal.half) pools.half.push(t);
      else if(date>=cal.year) pools.prior.push(t);
    }
    const used=new Set(),shown=new Set();
    const shift=state.day===cal.today?state.shift||0:0;
    const rows=defaults.map((fallback,i)=>{
      const preferred=Object.prototype.hasOwnProperty.call(ranges,state.ranges?.[i])?state.ranges[i]:fallback;
      const manual=state.edits?.[i];
      return manual?{i,preferred,manual:true,text:manual}:{i,preferred};
    });
    function pick(row,range){
      const pool=pools[range].filter(t=>!used.has(t.id));
      if(!pool.length) return false;
      // Stable across restarts and edits which change the order of records.
      pool.sort((a,b)=>a.id.localeCompare(b.id));
      const start=(Math.imul(cal.serial+31*row.i,0x9e3779b1)>>>0)/4294967296;
      // Spread consecutive refreshes out even when IDs follow the spreadsheet's row order.
      const offset=pool.length>2?Math.floor(shift*pool.length*0.61803398875):shift;
      const trick=pool[(Math.floor(start*pool.length)+offset)%pool.length];
      const words=story(trick,cal,row.i);
      Object.assign(row,{range,trick,...words,text:words.text||words.lead+'“'+words.subject+'”'+words.end});
      used.add(trick.id);shown.add(range);
      return true;
    }
    // Reserve scarce matches before a broader range or a fallback can take them.
    const auto=rows.filter(r=>!r.manual);
    auto.sort((a,b)=>pools[a.preferred].length-pools[b.preferred].length);
    for(const row of auto) pick(row,row.preferred);
    for(const row of auto){
      if(row.trick) continue;
      const alternatives=Object.keys(ranges).filter(key=>key!==row.preferred);
      alternatives.sort((a,b)=>Number(shown.has(a))-Number(shown.has(b)));
      if(!alternatives.some(key=>pick(row,key))) row.text=prompts[row.i];
    }
    return rows;
  }
  return {ranges,defaults,draw};
})();

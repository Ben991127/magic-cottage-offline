'use strict';

// All positions are seconds on the show clock. Offset is measured in the source file.
const scorePlan=(()=>{
  const end=c=>c.start+c.length;
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  const round=v=>Math.round(v*1000)/1000;
  function clock(t,fraction=false){
    const n=Math.floor(Math.max(0,t)*10+.00001);
    return String(Math.floor(n/600)).padStart(2,'0')+':'+String(Math.floor(n/10)%60).padStart(2,'0')+(fraction?'.'+n%10:'');
  }
  function sections(book){
    let start=0;
    return book.parts.map((p,i)=>{
      const row={name:p.name||'未命名片段',index:i,start,length:p.seconds};
      start+=p.seconds;return row;
    });
  }
  function migrate(book){
    if(!book.clips) book.clips=[];
    let start=0;
    for(const p of book.parts){
      if(p.music?.key){
        book.clips.push({...p.music,start,offset:0,length:p.seconds,duration:0});
        delete p.music;
      }
      start+=p.seconds;
    }
  }
  function musicEnd(clips){return clips.reduce((last,c)=>Math.max(last,end(c)),0);}
  // Split only intersecting clips into side-by-side lanes.
  function layout(clips){
    const result=[],lanes=[];
    let group=0,last=0;
    for(const c of clips.slice().sort((a,b)=>a.start-b.start)){
      if(c.start>=last-.00001){lanes.length=0;group=result.length;}
      let lane=lanes.findIndex(until=>until<=c.start+.00001);
      if(lane<0) lane=lanes.length;
      lanes[lane]=end(c);last=Math.max(last,end(c));
      result.push({clip:c,lane});
      for(let i=group;i<result.length;i++) result[i].count=lanes.length;
    }
    return result;
  }
  function exchange(a,b){
    if(a.start>b.start) return exchange(b,a);
    const gap=b.start-end(a),first=a.start;
    // Contiguous songs remain contiguous even with different lengths.
    a.start=gap>=-.00001?first+b.length+Math.max(0,gap):b.start;
    b.start=first;
  }
  function edit(c,mode,delta,boundaries,scale,clips=[]){
    const minimum=Math.min(.1,c.duration,c.length);
    const ending=end(c);
    let low=-c.start,high=Infinity;
    if(mode==='head'){low=Math.max(low,-c.offset);high=c.length-minimum;}
    if(mode==='tail'){low=minimum-c.length;high=c.duration-c.offset-c.length;}
    let shift=clamp(round(delta),low,high);
    // Match opposite ends only. Use the exact source times, even if the
    // displayed clock rounds two different boundaries to the same tenth.
    let snap=null;
    function consider(edge,point,music){
      const candidate=point-edge;
      if(candidate<low-.000001||candidate>high+.000001) return;
      const d=Math.abs(candidate-shift);
      if(d>(music?Math.min(6,7/scale):Math.min(1.5,5/scale))) return;
      if(!snap||d<snap.distance-.000001||(music&&!snap.music&&d<=snap.distance+.000001))
        snap={point,shift:clamp(candidate,low,high),distance:d,music};
    }
    for(const point of boundaries){
      if(mode!=='tail') consider(c.start,point,false);
      if(mode!=='head') consider(ending,point,false);
    }
    for(const other of clips){
      if(other===c||(c.key!=null&&other.key===c.key)||!(other.length>0)) continue;
      if(mode!=='tail') consider(c.start,end(other),true);
      if(mode!=='head') consider(ending,other.start,true);
    }
    if(snap) shift=snap.shift;
    const start=mode==='tail'?c.start:Math.max(0,c.start+shift);
    const offset=mode==='head'?Math.max(0,c.offset+shift):c.offset;
    const length=mode==='move'?c.length:mode==='tail'?c.length+shift:ending-start;
    return {values:{start,offset,length},snap:snap?.point,joined:!!snap?.music};
  }
  return {clock,sections,migrate,layout,exchange,edit,end,musicEnd,clamp};
})();

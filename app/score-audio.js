'use strict';

// Reuse the original song store. Only the edit points live in the JSON journal.
const scoreMusic=(()=>{
  let queue=Promise.resolve();
  const pending=new Map();
  const store=(op,key,data,scope)=>localData.file('music',op,key,data,scope);
  function release(player){
    const url=player.src;
    player.onloadedmetadata=player.onerror=null;
    player.pause();player.removeAttribute('src');player.load();player.remove();
    if(url.startsWith('blob:')) URL.revokeObjectURL(url);
  }
  function duration(blob){
    return new Promise((resolve,reject)=>{
      if(!blob?.size) return reject(Error('empty'));
      const player=new Audio();
      const done=()=>{
        clearTimeout(timeout);
        const n=player.duration;
        release(player);
        if(Number.isFinite(n)&&n>0) resolve(n);
        else reject(Error('duration'));
      };
      const timeout=setTimeout(done,15000);
      player.preload='metadata';player.onloadedmetadata=player.onerror=done;
      player.src=URL.createObjectURL(blob);
    });
  }
  async function add(key,file){
    const blob=new Blob([file],{type:file.type});
    const seconds=await duration(blob);
    await store('put',key,blob);
    return {key,name:file.name,duration:seconds,start:0,offset:0,length:seconds};
  }
  // Old per-item attachments already have a stored file but no measured duration.
  async function measure(clip){
    const n=await duration(await store('get',clip.key));
    clip.duration=n;
    clip.length=Math.min(n,clip.length||n);
  }
  function remove(clip){
    if(!clip||records.programmes?.books.some(b=>b.clips.some(c=>c.key===clip.key))) return;
    const {key}=clip;
    const scope=records.storageId||'';
    const clear=()=>Promise.all([store('delete',key,null,scope),store('delete','wave:'+key,null,scope)]);
    Promise.resolve(pending.get(scope+':'+key)).then(clear).catch(()=>notify('本地配乐清理失败'));
  }

  // Decode at low sample rate, one file at a time. Cache only peaks, never PCM.
  async function peaks({key,duration},scope){
    const cached=await store('get','wave:'+key,null,scope);
    if(cached) return cached;
    const blob=await store('get',key,null,scope);
    // On mobile avoid a full-file decode of exceptionally long recordings.
    if(!blob||!duration||duration>1800||blob.size>64*1024*1024||!window.OfflineAudioContext) return null;
    const decoder=new OfflineAudioContext(1,1,8000);
    const sound=await decoder.decodeAudioData(await blob.arrayBuffer());
    const bars=new Uint8Array(Math.min(48000,Math.ceil(duration*70)));
    const stride=sound.length/bars.length;
    let peak=1;
    for(let channel=0;channel<sound.numberOfChannels;channel++){
      const data=sound.getChannelData(channel);
      for(let i=0;i<bars.length;i++){
        let level=0;
        const end=Math.floor((i+1)*stride);
        for(let j=Math.floor(i*stride);j<end;j++) level=Math.max(level,Math.abs(data[j]));
        bars[i]=Math.max(bars[i],Math.min(255,Math.round(level*255)));
        peak=Math.max(peak,bars[i]);
      }
    }
    for(let i=0;i<bars.length;i++) bars[i]=Math.round(255*bars[i]/peak);
    await store('put','wave:'+key,bars,scope).catch(()=>{});
    return bars;
  }
  function waveform(clip){
    if(clip.detached) return Promise.resolve(null);
    const scope=records.storageId||'',id=scope+':'+clip.key;
    if(!pending.has(id)){
      const job=queue.then(()=>peaks(clip,scope)).catch(()=>null);
      queue=job.then(()=>pending.delete(id));
      pending.set(id,job);
    }
    return pending.get(id);
  }

  // A single show clock drives auditions and rehearsal. Start each file at its
  // own source offset, prefetch nearby cues, and release URLs on exit or seek.
  function player(clips,host){
    const voices=new Map();
    let time=0,running=false,anchor=null;
    function discard(key){
      const voice=voices.get(key);
      if(voice.el) release(voice.el);
      voices.delete(key);
    }
    function apply(voice,seek=false){
      const {clip,el}=voice;
      if(!el||voice.failed||el.readyState<1) return;
      const position=time-clip.start;
      const active=position>=0&&position<clip.length,play=running&&active;
      const origin=clip.start-clip.offset;
      // A decoder can report a delayed clock. Never seek to compensate for it:
      // in WebView even one such correction can trigger an endless seeked loop.
      const reposition=voice.origin==null||Math.abs(voice.origin-origin)>.000001||
        (seek&&active)||(voice.active&&!active);
      if(!reposition&&play===voice.playing&&active===voice.active) return;
      voice.origin=origin;voice.active=active;voice.playing=play;
      if(!play&&!el.paused) el.pause();
      if(reposition){
        const target=clip.offset+Math.max(0,position);
        if(Math.abs(el.currentTime-target)>.001) el.currentTime=target;
      }
      if(!play||!el.paused) return;
      el.play().catch(err=>{
        if(err.name==='AbortError'||!el.isConnected||voice.failed) return;
        voice.failed=true;notify('无法播放「'+clip.name+'」');
      });
    }
    async function load(voice){
      const {clip}=voice;
      const valid=()=>voices.get(clip.key)===voice;
      function error(){
        if(!valid()||voice.failed) return;
        voice.failed=true;notify('无法读取「'+clip.name+'」，请重新导入');
      }
      try{
        const blob=await store('get',clip.key);
        if(!valid()) return;
        if(!blob) throw Error('missing');
        const el=voice.el=new Audio();
        el.hidden=true;el.preload='auto';el.dataset.song=clip.key;host.append(el);
        el.onloadedmetadata=()=>{if(valid()) apply(voice);};
        el.onerror=error;
        el.src=URL.createObjectURL(blob);
      }catch{error();}
    }
    function sync(at,play,seek=false){
      time=at;running=play;
      if(!play||seek) anchor=null;
      // Start the preloaded successor before unloading the previous decoder.
      for(const clip of clips){
        if(clip.detached||at<clip.start-3||at>=clip.start+clip.length) continue;
        if(seek&&play&&!anchor&&at>=clip.start){
          anchor={key:clip.key,at,source:clip.offset+at-clip.start,deadline:performance.now()+2000};
        }
        if(voices.has(clip.key)) apply(voices.get(clip.key),seek);
        else{
          const voice={clip};voices.set(clip.key,voice);load(voice);
        }
      }
      for(const [key,voice] of voices){
        const c=voice.clip;
        if(at>=c.start+c.length||at<c.start-3||!clips.includes(c)) discard(key);
      }
    }
    // At a cold start or manual jump, let the first active decoder start the
    // stopwatch. Never wait in a planned silence, or chase it after it starts.
    function startupDelay(at){
      if(!anchor) return 0;
      const voice=voices.get(anchor.key);
      if(!voice||voice.failed||performance.now()>anchor.deadline){anchor=null;return 0;}
      const el=voice.el;
      const played=el&&!el.paused&&!el.seeking?el.currentTime-anchor.source:0;
      const delay=Math.max(0,at-anchor.at-Math.max(0,played));
      if(played>.001) anchor=null;
      return delay;
    }
    function destroy(){running=false;anchor=null;for(const key of voices.keys()) discard(key);}
    return {sync,startupDelay,destroy};
  }
  return {add,measure,remove,waveform,player,duration};
})();

'use strict';

// Background layers share the effects context. Nothing is requested over the network.
const ambience=(()=>{
  const layers={fire:{},music:{}};
  async function fireplace(){
    const rate=22050;
    const decoder=new OfflineAudioContext(1,1,rate);
    const clip=await decoder.decodeAudioData(Uint8Array.from(atob(fireSound),c=>c.charCodeAt(0)).buffer);
    // Crossfade the last second into the lead-in. Compress sharp pops gently.
    const raw=clip.getChannelData(0);
    const length=rate*60,base=rate*3;
    const loop=audio.createBuffer(1,length,rate),out=loop.getChannelData(0);
    for(let i=0;i<length;i++){
      const t=Math.max(0,(i+rate-length)/rate);
      const a=t?raw[base+i]*Math.cos(Math.PI*t/2)+raw[base+i-length]*Math.sin(Math.PI*t/2):raw[base+i];
      out[i]=.08*Math.tanh(a*16);
    }
    return loop;
  }
  // A quiet 16-bar waltz with a plucked bass and a soft, slightly detuned upper voice.
  async function waltz(){
    const rate=22050,beat=.96;
    const loop=audio.createBuffer(1,Math.round(48*beat*rate),rate);
    const out=loop.getChannelData(0);
    const bars=[
      [48,55,64,72,76,79],[47,55,62,74,71,0],[45,52,60,72,76,74],[43,52,59,71,0,67],
      [41,48,57,69,72,76],[40,48,55,74,72,67],[38,45,53,65,69,72],[43,50,59,71,0,0],
      [48,55,64,67,72,76],[47,55,62,79,78,74],[45,52,60,76,0,72],[40,47,55,71,67,64],
      [41,48,57,69,72,77],[43,50,59,76,74,71],[48,55,64,72,0,0],[43,50,62,0,0,0]
    ];
    function note(key,time,amp){
      if(!key) return;
      const start=Math.round(time*beat*rate);
      const w=2*Math.PI*440*2**((key-69)/12)/rate;
      for(let j=0;j<rate*3.8;j++){
        const t=j/rate,x=w*j;
        const gain=amp*Math.min(1,t/.028)*Math.exp(-t*1.76);
        const sample=gain*(Math.sin(x)+.32*Math.sin(x*1.002)+.21*Math.sin(x*2.001)*Math.exp(-t*2.2)+.06*Math.sin(x*3.002)*Math.exp(-t*4));
        out[(start+j)%out.length]+=sample;
        out[(start+j+6100)%out.length]+=sample*.13;
      }
    }
    for(const [i,keys] of bars.entries()){
      // Give the welcome screen time to paint while the first loop is prepared.
      if(i%2===0) await new Promise(resolve=>setTimeout(resolve,0));
      const t=i*3;
      note(keys[0],t,.019);note(keys[1],t+1,.012);note(keys[2],t+1.5,.008);
      note(keys[3],t+.02,.021);note(keys[4],t+1.06,.013);note(keys[5],t+2,.012);
    }
    return loop;
  }
  function sync(){
    const enabled=prefs.sound&&!document.hidden&&page!=='bar'&&!!window.AudioContext;
    for(const [kind,layer] of Object.entries(layers)){
      const wanted=enabled&&prefs[kind]&&(kind!=='fire'||scene!=='garden');
      if(!wanted){
        if(layer.node){
          const now=audio.currentTime,fade=document.hidden||!prefs.sound ? .02 : .32;
          layer.gain.gain.cancelScheduledValues(now);
          layer.gain.gain.setTargetAtTime(0,now,fade/5);
          layer.node.stop(now+fade);
          layer.node=null;
        }
        continue;
      }
      if(layer.node||layer.loading||layer.failed) continue;
      try{
        audio ||= new AudioContext();
        if(audio.state==='suspended') audio.resume().catch(()=>{});
        if(!layer.buffer){
          layer.loading=true;
          Promise.resolve().then(()=>kind==='fire'?fireplace():waltz()).then(buffer=>{
            layer.buffer=buffer;layer.loading=false;sync();
          }).catch(()=>{layer.loading=false;layer.failed=true;});
          continue;
        }
        const node=audio.createBufferSource(),gain=audio.createGain();
        node.buffer=layer.buffer;node.loop=true;
        gain.gain.value=0;
        gain.gain.setTargetAtTime(kind==='fire' ? .62 : .49,audio.currentTime,.26);
        node.connect(gain).connect(audio.destination);
        node.onended=()=>{node.disconnect();gain.disconnect();};
        layer.gain=gain;layer.node=node;node.start();
      }catch{layer.failed=true;}
    }
  }
  function init(){
    // The Android host can play on launch. Browsers may wait for a user gesture.
    document.addEventListener('click',()=>{
      if(prefs.sound&&audio?.state==='suspended') audio.resume().catch(()=>{});
    },{once:true,capture:true});
    document.addEventListener('visibilitychange',sync);
    sync();
  }
  return {init,sync};
})();

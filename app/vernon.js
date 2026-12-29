'use strict';
// Triumph at the bar, the six rings on their own stage.
window.VernonActs=(()=>{
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const picks=[['7H','红桃七'],['AS','黑桃 A'],['4D','方块四']];
  const who='vernon';
  async function triumph(c){
    const i=await c.choose(who,'你也挑一张。只给自己看，别让那位先生瞧见。',['左边','中间','右边'],'dvPick');
    await c.say(who,'记住这张牌。记好了，就把它扣回去。','dvSee'+i);
    await c.say(who,'我把牌还给他洗。他一切牌，竟把半副翻了过来。','dvSplit');
    await c.say(who,'一半朝上，一半朝下，他就这么洗到一块儿去了。','dvShuffle');
    await c.say(who,'他把牌往我面前一推，说：「我倒要看看你怎么收场。」','dvMixed');
    await c.say(who,'我说：「你想看奇迹？那就给你一个奇迹！」','dvGather');
    await c.action(who,'这回我不碰牌。你来，从左往右把牌摊开。','dvSpread'+i);
    await c.say(who,'全都背朝上了。只有一张……','dvResult'+i);
    await c.say(who,picks[i][1]+'。你瞧，它还认得你。','dvResult'+i);
    c.earn('triumph','胜利者 · Triumph','整副正反交错的牌恢复了方向。唯一朝上的，是你选的'+picks[i][1]+'。');
  }
  // Each shot continues from the same point on the timeline.
  const ringShots={
    dvRings:[0,.24,1800,'两只银环轻轻相扣'],
    dvTurn:[.24,.24,0,'拨动相扣的银环'],
    dvChain:[.24,.7,3200,'两环转了一圈，另外四环接成一条长链'],
    dvPull:[.7,.7,0,'拉开银环'],
    dvFree:[.7,1,2300,'六只银环从左到右依次分开']
  };
  async function rings(c){
    for(const [key,shot] of Object.entries(ringShots))await c.silent(who,key,shot[2]);
    c.earn('rings','银环交响曲','两环轻轻一扣，转了一圈。六环连成一条银链，随后又一一分开。');
  }

  const list=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
  const button=(n,label,cls='',style='')=>'<button type="button" class="dv-hit '+cls+
    '" data-action="'+n+'" aria-label="'+label+'" style="'+style+'"></button>';
  function describe(el,label,controls=''){
    el.setAttribute('role',controls?'group':'img');
    el.setAttribute('aria-label',label);
    if(controls)el.insertAdjacentHTML('beforeend',controls);
  }
  function svg(el,label,art,controls){
    el.innerHTML='<svg viewBox="0 0 112 40" aria-hidden="true" shape-rendering="crispEdges">'+art+'</svg>';
    describe(el,label,controls);
  }
  const group=(cls,art,style='')=>'<g class="dv-'+cls+'" style="'+style+'">'+art+'</g>';
  const back='blue',mix=['8S',back,'2D','KC',back,back,'3H','6S',back];

  // The top card of each packet is visible. Interleave their edges first,
  // square the deck, then show the irregular mixture in a short spread.
  function shuffle(el,key){
    const {card,at,shade,glint}=TableArt;
    const stack=face=>at(0,4,card('blank'))+at(0,2,card('blank'))+card(face);
    if(key==='dvDeck'){
      svg(el,'绿绒垫上的一副蓝背牌',shade(56,35,19)+at(45,3,stack(back),'rotate(-8 10 15)')+glint(74,8));
    }else if(key==='dvPick'){
      svg(el,'三张扣着的牌',list(3,i=>at(15+i*30,5,shade(10,30,11)+card(back))),
        list(3,i=>button(i,'选'+['左边','中间','右边'][i]+'的牌','dv-pick','left:'+(25+i*30)/1.12+'%')));
    }else if(key.startsWith('dvSee')){
      const i=Number(key.slice(-1)),[face,name]=picks[i];
      svg(el,'你选的牌是'+name,shade(56,36,15)+at(44,2,group('chosen',card(face),'--from:'+(i-1)*26+'px'),'scale(1.16)')+glint(75,6));
    }else if(key==='dvSplit'){
      const packet=flip=>group('cut',shade(10,33,14)+stack(flip?'8S':back),'--from:'+(flip?22:-22)+'px');
      svg(el,'左边半副正面朝上，右边半副背面朝上',at(23,3,packet(true))+at(67,3,packet(false)));
    }else if(key==='dvShuffle'){
      const layers=list(12,i=>{
        const depth=11-i,side=i%2?1:-1;
        return at(45.5,2+depth*.53,group('riffle',card(i%2?back:['AD','3H','6S','KC','2D','8S'][i/2]),
          '--from:'+side*22+'px;--tilt:'+side*9+'deg;--wait:'+i*53+'ms'));
      });
      svg(el,'一张正面，一张背面，两叠牌交错洗在一起',shade(56,37,16)+layers);
    }else{
      const close=key==='dvGather';
      const row=mix.map((face,i)=>{
        const x=4+i*10.3,y=4+Math.round(2*Math.cos(i*Math.PI/4));
        return at(x,y,group('mix',card(face),'--offset:'+(45.5-x)+'px;--depth:'+(6-i*.5-y)+'px'));
      }).join('');
      svg(el,close?'正反交错的牌收成一叠，放到左边':'摊开的牌有的正面朝上，有的背面朝上',
        close?group('square',row):row);
    }
  }

  // Every card stops where the moving packet leaves it. An interrupted
  // drag can be resumed, and a tap or keyboard action can do the whole move.
  let laid=0;
  function ribbon(el,key){
    const {card,at,glint,r,p}=TableArt;
    const done=key.startsWith('dvResult'),[face,name]=picks[Number(key.slice(-1))];
    if(!done)laid=0;
    const xs=[4,8,12,16,20,24,28,32,36,40,45.5,68,72,76,80,84,88];
    const row=xs.map((x,i)=>{
      const chosen=i===10,y=chosen?1:Math.round(4+2*Math.cos(i*Math.PI/8));
      const tile=chosen?card(face):card(back);
      return at(x,y,'<g class="dv-laid" data-x="'+x+'" data-y="'+y+'"'+(chosen?' data-face="'+face+'"':'')+'>'+
        tile+'</g>');
    }).join('');
    const arrow=p('#ffdb80','M76 15h4v2h2v2h2v2h-2v2h-2v2h-4v-2h2v-2h-6v-2h6v-2h-2Z')+
      list(6,i=>r(37+i*6,19,3,2,'#ffdb80'));
    svg(el,done?'整副牌背朝上，只有'+name+'朝上':'从左往右拖动整叠牌，或点一下摊开',
      (done?'':group('guide',arrow))+row+(done?group('glow',glint(43,4)+glint(69,3,true)):''),
      done?'':button(0,'向右摊牌','dv-swipe'));
    const tiles=Array.from(el.querySelectorAll('.dv-laid'));
    function spread(x,animate=false){
      laid=x;
      tiles.forEach((node,i)=>{
        const tx=Number(node.dataset.x),ty=Number(node.dataset.y);
        const dx=Math.min(0,x-tx),dy=(6-i*.25-ty)*Math.min(1,-dx/5);
        if(animate&&dx<0){
          node.style.setProperty('--offset',dx+'px');
          node.style.setProperty('--depth',dy+'px');
          node.style.animationDuration=Math.round(-dx*9)+'ms';
          node.classList.add('dv-mix');
        }else node.setAttribute('transform','translate('+dx+' '+dy+')');
      });
    }
    if(done){
      if(!reduced.matches)spread(laid,true);
      return;
    }
    spread(4);
    const hit=el.querySelector('.dv-swipe'),guide=el.querySelector('.dv-guide');
    let drag;
    hit.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      drag={id:e.pointerId,x:e.clientX,start:laid};
      hit.setPointerCapture(e.pointerId);
    };
    hit.onpointermove=e=>{
      if(!drag||drag.id!==e.pointerId)return;
      const x=drag.start+(e.clientX-drag.x)*112/hit.clientWidth;
      spread(Math.min(88,Math.max(4,x)));
      guide.style.opacity=laid>8?'0':'1';
    };
    // Touch browsers suppress the normal click after a swipe. Wait for a
    // possible native click first, to avoid advancing the next line twice.
    let fallback;
    hit.onpointerup=e=>{
      if(!drag||drag.id!==e.pointerId||Math.abs(e.clientX-drag.x)<5)return;
      fallback=setTimeout(()=>{if(hit.isConnected)hit.click();},100);
    };
    hit.onclick=()=>clearTimeout(fallback);
    hit.onpointercancel=hit.onlostpointercapture=()=>{drag=null;};
  }

  // A single, inharmonic metal impact. Feed it through the house sound
  // mixer to respect the sound preference and its background/stop policy.
  function strike(){
    if(typeof house==='undefined'||typeof soundBank==='undefined'||!prefs.sound)return;
    if(!soundBank.dvSteel){
      let pcm='';
      for(let i=0;i<11040;i++){
        const t=i/24000;
        const v=(Math.sin(5562*t)+.61*Math.sin(13231*t)+.22*Math.sin(24153*t))*Math.exp(-10*t)+
          .62*Math.sin(35941*t)*Math.exp(-66*t);
        const s=Math.round(11000*v*Math.min(1,i/26));
        pcm+=String.fromCharCode(s&255,(s>>8)&255);
      }
      soundBank.dvSteel=btoa(pcm);
    }
    house.play('dvSteel',{volume:.34});
  }

  const tau=2*Math.PI;
  const curve=(t,a,b)=>{
    const u=Math.min(1,Math.max(0,(t-a)/(b-a)));
    return u*u*(3-2*u);
  };
  const lerp=(a,b,t)=>a+(b-a)*t;
  const steel=['#261728','#59445b','#627895','#8dabca','#b0cce2','#d1e0f1','#ffe2a3','#fff2cc','#fffef6'];
  const palette=steel.map(col=>[1,3,5].map(j=>parseInt(col.slice(j,j+2),16)));
  const circle=Array.from({length:216},(_,i)=>[Math.cos(i*tau/216),Math.sin(i*tau/216)]);

  // Render a little steel tube into a pixel-sized depth buffer. Alternating
  // tilts give each adjoining pair one crossing in front and one behind.
  // Rotating the pair around their shared axis preserves the interlock.
  function silver(canvas){
    const w=canvas.width,h=canvas.height,ctx=canvas.getContext('2d');
    const image=ctx.createImageData(w,h),rgba=image.data,zbuffer=new Float32Array(w*h);
    function tube(cx,cy,radius,angle,turn){
      const width=Math.max(1.85,radius*.096+1);
      const ca=Math.cos(angle),sa=Math.sin(angle);
      const light=Math.cos(turn),sweep=Math.sin(turn);
      for(const [c,s] of circle){
        const px=cx+c*radius,py=cy+s*ca*radius,pz=s*sa*radius;
        const shine=Math.abs(light*c+sweep*s);
        const tint=.45*c+.88*s*ca;
        const base=shine>.953?7:shine>.85?5:tint<-.58?5:tint>.57?3:4;
        const x0=Math.max(0,Math.ceil(px-width)),x1=Math.min(w-1,Math.floor(px+width));
        const y0=Math.max(0,Math.ceil(py-width)),y1=Math.min(h-1,Math.floor(py+width));
        for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
          const dx=x-px,dy=y-py,ds=dx*dx+dy*dy;
          if(ds>width*width)continue;
          const z=pz+Math.sqrt(width*width-ds),k=y*w+x;
          if(z<=zbuffer[k])continue;
          zbuffer[k]=z;
          const edge=ds>(width-.94)*(width-.94);
          const band=(dx*.62+dy*.78)/width;
          const shade=edge?0:band>.36?2:band<-.27?8:base;
          const color=palette[shade],j=k*4;
          rgba[j]=color[0];rgba[j+1]=color[1];rgba[j+2]=color[2];rgba[j+3]=255;
        }
      }
    }
    function sparkle(x,y,r){
      if(r<.5)return;
      const n=Math.round(r);
      ctx.fillStyle='#ffcb58';
      ctx.fillRect(x-n,y,2*n+1,1);ctx.fillRect(x,y-n,1,2*n+1);
      ctx.fillStyle='#fffce3';ctx.fillRect(x-1,y-1,3,3);
    }
    return t=>{
      rgba.fill(0);zbuffer.fill(-100);
      const still=reduced.matches;
      const step=(a,b)=>still?Number(t>=(a+b)/2):curve(t,a,b);
      const turn=still?0:tau*curve(t,.25,.43);
      const link=step(.07,.22);
      // Positions relative to the standing portrait. Three rings hang
      // from each fist. The ends stay in place as the chain drops.
      for(let i=0;i<6;i++){
        const side=i<3?-1:1,lane=Math.abs(i-2.5)-.5;
        const join=step(.44+lane*.045,.6+lane*.035);
        const release=step(.74+lane*.03,.88+lane*.035);
        const axis=(loose,paired,hanging)=>lerp(lerp(lerp(loose,paired,link),hanging,join),loose,release);
        const dx=axis([62,74,86][lane],[18,56,79][lane],[19,54,74][lane]);
        const y=axis([36,38,36][lane],[46,31,36][lane],[82,65,36][lane]);
        const tilt=axis(.15+lane*.07,.42,.47);
        const spin=lane===0?turn:0;
        tube(120+side*dx,y,23,spin+(i%2?1:-1)*tilt,.55+spin+.14*i);
      }
      ctx.putImageData(image,0,0);
      if(!still)sparkle(120,46,6*Math.sin(Math.PI*curve(t,.16,.24)));
    };
  }
  function ringStage(el,key){
    const [from,to,duration,label]=ringShots[key];
    const canvas=document.createElement('canvas');
    canvas.width=240;canvas.height=120;canvas.setAttribute('aria-hidden','true');
    el.append(canvas);
    describe(el,label,duration?'':button(0,label,'dv-ring-hit'));
    const draw=silver(canvas),start=performance.now();
    draw(from);
    if(!duration){
      const hit=el.querySelector('.dv-ring-hit');
      hit.classList.toggle('dv-pull',key==='dvPull');
      return;
    }
    const beats=[.16,.56,.61,.83,.91].filter(t=>t>from&&t<to);
    let beat=0,last=-1;
    function render(now){
      if(!el.isConnected)return;
      const progress=Math.min(1,(now-start)/duration);
      const t=lerp(from,to,progress);
      if(t>=beats[beat]){
        strike();
        while(t>=beats[beat])beat++;
      }
      if(progress===1||now-last>=40){draw(t);last=now;}
      if(progress<1)requestAnimationFrame(render);
    }
    requestAnimationFrame(render);
  }

  function show(el,key){
    if(!key?.startsWith('dv'))return false;
    if(ringShots[key])ringStage(el,key);
    else if(/^dv(Spread|Result)[012]$/.test(key))ribbon(el,key);
    else if(/^dv(Deck|Pick|See[012]|Split|Shuffle|Mixed|Gather)$/.test(key))shuffle(el,key);
    else return false;
    el.classList.add('dv-prop');
    return true;
  }
  return {show,triumph,rings};
})();

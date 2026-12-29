'use strict';

// Between Your Palms. The card given away before the selection stays at
// the same seat throughout. The autograph lives only for this performance.
window.PalmsAct=(()=>{
  const names=['红桃 3','黑桃 8','方块 K'],faces=['3H','8S','KD'];
  const ink='#351929',cream='#fff2ce',peach='#ecb687',red='#c42b39',gold='#ffd367';
  const star='M52 10L69 58L26 28L79 28L36 58Z';
  let signature='';

  async function play(c){
    await c.say('elmsley','红围巾的小家伙，替我保管这张牌。两只爪子合起来。很好。','aePalm');
    const i=await c.choose('elmsley','酒保挑了梅花 A，小加选了方块 7。现在轮到你了。',names,'aePalmPick');
    try{
      let again=false;
      do{
        signature='';
        const redo=await c.choose('elmsley','请在'+names[i]+'上画颗星。轻点牌面也能印一颗。',['签好了','重画'],
          'aePalmSign'+i+(again?'r':''));
        if(!redo)break;
        again=!again;
      }while(true);
      if(!signature)signature=star;
      await c.say('elmsley','这张牌现在是世界上独一无二的了。至少，理论上是这样。','aePalmSigned'+i);
      await c.say('elmsley','把三张牌都洗回去。小家伙，你手里那张可要拿好。','aePalmLost');
      await c.say('elmsley','酒保的梅花 A……原来拿去垫咖啡了。','aePalmCup');
      await c.say('elmsley','小加的方块 7 躲在空牌盒里。看来盒子得换个名字了。','aePalmBox');
      await c.choose('elmsley','这两张也请小兔收着。你来翻开它最早拿到的那张。',['请小兔摊开爪子'],'aePalmOpen');
      const reveal='aePalmReveal'+i;
      await c.say('scarf','是你画了星星的'+names[i]+'！可是……我一直拿着它呀。',reveal);
      c.earn('palms','提前抵达的签名','你还没落笔，红围巾小兔就已经捧着那张画了星星的牌。');
      await c.say('elmsley','是的。我正想请教你，你是怎么让他在上面签字的？',reveal);
    }finally{signature='';}
  }

  function bunny(holding,open){
    const {at,p,r,card,shade}=window.TableArt;
    const ear=p(ink,'M-3 1H4V3H6V21H-5V5H-3Z')+
      p(cream,'M-2 3H3V5H4V20H-3V6H-2Z')+r(-1,7,3,12,'#f39186');
    const paw=p(ink,'M-5 -6H4V-4H7V3H5V6H-5V4H-7V-4H-5Z')+
      r(-5,-3,10,6,peach)+r(-4,-4,7,8,cream)+r(-5,-3,10,4,cream)+
      r(-2,2,1,2,peach)+r(1,2,1,2,peach);
    const others=holding?at(-24,42,card('AC'),'rotate(-18 11 24)')+
      at(3,42,card('7D'),'rotate(18 11 24)'):'';
    return at(34,1,shade(0,73,25)+
      at(-14,2,ear,'rotate(-11)')+at(11,1,ear,'rotate(10)')+
      p(ink,'M-15 17H15V20H19V25H22V38H18V42H14V46H11V50H-11V46H-14V42H-18V38H-22V25H-19V20H-15Z')+
      p(cream,'M-14 19H14V22H17V27H20V36H16V40H12V43H-12V40H-16V36H-20V27H-17V22H-14Z')+
      r(-11,28,4,6,ink)+r(7,28,4,6,ink)+r(-10,28,1,2,'white')+r(8,28,1,2,'white')+
      r(-16,34,6,3,'#f49d81')+r(10,34,6,3,'#f49d81')+r(-2,34,4,2,'#ca5957')+
      p(ink,'M-1 36H1V38H4V39H-4V38H-1Z')+
      p(ink,'M-16 41H15V50H18V58H13V54H-15V50H-17V43H-16Z')+
      r(-15,43,28,6,'#f23c31')+r(-9,44,11,1,'#ff9572')+r(9,46,6,9,red)+
      others+(!open?at(-10.5,47,card('blue')):'')+at(-11,60,paw)+at(11,60,paw));
  }

  // The wide card and its signature use the same coordinates at both
  // appearances. No rasterization or storage of pointer events is needed.
  function signedCard(i,drawing){
    const {at,card,text,p}=window.TableArt;
    const suit=['M0 2H2V0H6V2H8V0H12V2H14V7H12V9H10V11H8V13H6V11H4V9H2V7H0Z',
      'M6 0H8V2H10V4H12V6H14V11H9V9H8V13H10V15H4V13H6V9H5V11H0V6H2V4H4V2H6Z',
      'M6 0H8V2H10V4H12V6H14V9H12V11H10V13H8V15H6V13H4V11H2V9H0V6H2V4H4V2H6Z'][i];
    const color=i===1?'#2a2438':red;
    const corner=text(13,18,16,faces[i][0],color)+at(6,24,p(color,suit));
    return at(104,0,card('blank'),'rotate(90) scale(3.43 3.47)')+corner+at(104,72,corner,'rotate(180)')+
      '<g fill="none" stroke-linecap="round" stroke-linejoin="round" shape-rendering="geometricPrecision">'+
      (drawing?'<path data-palm-guide d="'+star+'" stroke="#c89562" stroke-width="1.3" stroke-dasharray="2 4"/>':'')+
      '<path data-palm-ink d="'+signature+'" stroke="#5540a1" stroke-width="3.1"/></g>';
  }

  function write(figure){
    const pad=figure.querySelector('.ae-palm-pad'),path=figure.querySelector('[data-palm-ink]');
    const guide=figure.querySelector('[data-palm-guide]');
    let active=null,previous='',stroke='',start;
    const set=value=>{
      signature=value;
      path.setAttribute('d',value);
      guide.setAttribute('opacity',value?'0':'1');
    };
    function point(e){
      const box=pad.getBoundingClientRect();
      const project=(x,size)=>Math.max(5,Math.min(size-5,Math.round(x*size)));
      return [project((e.clientX-box.left)/box.width,104),project((e.clientY-box.top)/box.height,72)];
    }
    pad.onpointerdown=e=>{
      if(active!==null||e.button!==0)return;
      pad.setPointerCapture(e.pointerId);
      active=e.pointerId;previous=signature;
      start=point(e);stroke='';
    };
    pad.onpointermove=e=>{
      if(e.pointerId!==active)return;
      const [x,y]=point(e);
      if(!stroke){
        if(Math.hypot(x-start[0],y-start[1])<3)return;
        stroke='M'+start.join(' ');
      }
      stroke+='L'+x+' '+y;
      set(previous+stroke);
    };
    pad.onpointerup=e=>{
      if(e.pointerId!==active)return;
      active=null;
      if(!stroke&&!previous)set(star);
    };
    pad.onpointercancel=()=>{active=null;set(previous);};
    pad.onclick=e=>{
      e.stopPropagation();
      if(!signature)set(star);
    };
  }

  function coffee(){
    const {at,r,p,shade}=window.TableArt;
    return at(105,38,shade(0,20,23)+r(12,-8,12,16,ink)+r(13,-6,9,12,cream)+r(14,-4,6,8,'#85452c')+
      p(ink,'M-17 -13H17V9H14V14H9V17H-9V14H-14V9H-17Z')+
      p(cream,'M-15 -11H15V8H12V12H7V15H-7V12H-12V8H-15Z')+
      r(-13,-9,26,5,ink)+r(-10,-8,18,2,'#90492a')+r(-15,1,30,4,'#4c8790')+r(-12,6,24,2,gold));
  }
  function table(step){
    const {r,at,card,motion,shade}=window.TableArt;
    const first=step==='Cup'||step==='Box',second=step==='Box';
    const box=r(0,0,36,44,ink)+r(2,2,32,40,'#e0a652')+r(4,4,28,36,'#69303d')+
      r(7,7,22,30,'#ad3642')+r(14,18,8,8,gold)+r(16,16,4,12,gold)+r(12,20,12,4,gold);
    const deck=at(132,15,shade(16,48,17)+[4,2,0].map((dy,j)=>at(0,dy,step==='Lost'?
      '<g class="ae-palm-shuffle" style="--ae-offset:'+(j===1?-31:32)+'px">'+card('blue')+'</g>':card('blue'),'scale(1.5)')).join(''));
    return (first?at(66,23,step==='Cup'?motion('flip',card('AC')):card('AC'),'scale(1.6) rotate(-9 10 15)'):'')+
      coffee()+deck+(second?at(162,3,motion('reveal',card('7D')),'scale(1.6) rotate(-8 10 15)'):'')+
      at(181,26,shade(18,43,18)+box);
  }

  function show(figure,key){
    const m=/^aePalm(Pick|Sign|Signed|Lost|Cup|Box|Open|Reveal)?([012]?)r?$/.exec(key);
    if(!m)return false;
    const {at,card,p,motion,glint,shade}=window.TableArt;
    const step=m[1],i=+m[2],reveal=step==='Reveal',draw=step==='Sign';
    let art=bunny(step==='Open'||reveal,reveal),controls='',label='红围巾小兔夹着一张蓝背牌';
    function hit(x,y,w,h,title,attr){
      controls+='<button type="button" '+attr+' aria-label="'+title+'" style="left:'+x/2.2+'%;top:'+y/.8+
        '%;width:'+w/2.2+'%;height:'+h/.8+'%"></button>';
    }
    if(step==='Pick'){
      label+='。挑选你的牌。';
      faces.forEach((face,j)=>{
        const x=68+51*j;
        art+=shade(x+21,70,20)+at(x,9,motion('deal',card(face)),'scale(2)');
        hit(x-3,5,48,69,'选'+names[j],'data-action="'+j+'"');
      });
    }else if(draw||step==='Signed'||reveal){
      label=reveal?'小兔摊开双爪，手中是签过名的'+names[i]:names[i]+(draw?'，画一颗星':'，画好了星星');
      const face=signedCard(i,draw);
      art+=shade(140,76,51)+at(88,4,reveal?'<g class="ae-palm-arrive">'+face+'</g>':face);
      if(draw)hit(88,4,104,72,'在牌面上画星星，或轻点印上星星','class="ae-palm-pad"');
      else art+=glint(82,18)+glint(198,59,true);
    }else if(step==='Open'){
      label='点小兔，翻开它最早拿到的牌';
      hit(0,0,67,80,'请红围巾小兔摊开爪子','data-action="0"');
      art+=at(71,56,motion('pointer',p(gold,'M-8 0L1 -8V-4H10V4H1V8Z')))+table(step);
    }else{
      art+=table(step);
      if(step==='Cup')label+='。梅花 A 从杯底露出来。';
      if(step==='Box')label+='。梅花 A 在杯底，方块 7 在牌盒里。';
    }
    figure.classList.add('ae-palm');
    figure.setAttribute('role',controls?'group':'img');
    figure.setAttribute('aria-label',label);
    figure.innerHTML='<svg viewBox="0 0 220 80" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true">'+art+'</svg>'+controls;
    if(draw)write(figure);
    return true;
  }
  return {play,show};
})();

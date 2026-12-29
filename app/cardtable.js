'use strict';
// Marlo's coffee table and René's oil and water. Each cue includes its resting
// picture, so a skipped animation or reduced motion leaves the same evidence.
window.CardTable=(()=>{
  const scenes=new Map();
  const scene=(key,label,draw,taps=[])=>scenes.set(key,{label,draw,taps});
  const run=(cls,body,vars='')=>'<g class="ct-'+cls+'" style="'+vars+'">'+body+'</g>';
  const delay=ms=>'--wait:'+ms+'ms;';
  const flip=(before,after,ms=0,duration=380)=>
    run('turn',run('old',before)+run('new',after),delay(ms)+'--turn:'+duration+'ms');
  const target=(x,label,value=0,width=26)=>({x,label,value,width});
  function show(figure,key){
    const cue=scenes.get(key);
    if(!cue)return false;
    const {label,draw,taps}=cue;
    figure.classList.add('ct-board');
    figure.setAttribute('role',taps.length?'group':'img');
    figure.setAttribute('aria-label',label);
    figure.innerHTML='<svg viewBox="0 0 140 50" aria-hidden="true" shape-rendering="crispEdges">'+
      draw(window.TableArt)+'</svg>'+taps.map(({x,label,value,width})=>
        '<button type="button" data-action="'+value+'" aria-label="'+label+
        '" style="left:'+x*100/140+'%;width:'+width*100/140+'%"></button>').join('');
    return true;
  }
  const packet=({at,card},depth=3)=>at(0,depth,card('blank'))+at(0,depth/2,card('blank'))+card('blue');
  const arrow=({p,at},x,y=1)=>at(x,y,run('arrow',
    p('#441d18','M-6 0H6v3H4v2H2v2h-4V5h-2V3h-2Z')+
    p('#ffc33b','M-5 1H5v1H3v2H1v2h-2V4h-2V2h-2Z')+p('#fff4ae','M-4 1H4v1h-8Z')),'scale(.86 .75)');

  // Miracle Ace Cutting. Only the magician cuts. Each tap turns over the
  // single card taken at the cut and leaves it in view for the next round.
  const acesInOrder=['AH','AS','AD','AC'],aceX=i=>33+26*i;
  const aceNames=['红桃 A','黑桃 A','方块 A','梅花 A'];
  function aceTable(art,n){
    const {at,shade,card,glint}=art;
    const mixing=n===-1,cutting=n>0&&n<5;
    const wait=n===1?0:360;
    let felt=shade(17,42,13),cards='';
    for(let i=0;i<4;i++){
      const x=aceX(i);
      if(n===0)cards+=at(x,10,card(acesInOrder[i]));
      else if(mixing){
        cards+=at(x,10,run('bury',flip(card(acesInOrder[i]),card('blue'),i*75),
          delay(i*75)+'--dx:'+(6-x)+'px'));
      }else if(i<n-1){
        const last=i===n-2;
        cards+=at(x,10,last?flip(card('blue'),card(acesInOrder[i])):card(acesInOrder[i]));
        if(last)cards+=at(x+22,11,run('shine',glint(0,0),delay(290)));
      }
      if(!mixing&&(!n||i<n-1))felt+=shade(x+10,41,11);
    }
    let deck=at(6,11,packet(art));
    if(cutting){
      const x=aceX(n-1);
      cards+=at(x,10,run('draw',card('blue'),delay(wait)+'--dx:'+(6-x)+'px'))+
        at(6,8,run('cut',packet(art),delay(wait)));
      cards+=run('shine',shade(x+10,41,11)+arrow(art,x+10),delay(wait+740));
    }else if(mixing){
      // Thread the returning cards between the lower and upper packets.
      deck+=cards+at(6,8,run('mix',packet(art)));
      cards='';
    }else deck+=at(6,8,packet(art));
    return felt+deck+cards;
  }
  scene('ctAces','一副蓝背牌，旁边是四张明放的 A',art=>aceTable(art,0));
  scene('ctMix','四张 A 翻面，交错洗进牌中',art=>aceTable(art,-1));
  for(let i=0;i<4;i++){
    const seen=i?aceNames.slice(0,i).join('、')+' 已经翻开。':'';
    scene('ctCut'+(i+1),seen+'Marlo 切出第 '+(i+1)+' 张，牌面朝下',art=>aceTable(art,i+1),
      [target(aceX(i)+10,'翻开第 '+(i+1)+' 张牌')]);
  }
  // Text is shared by new finds and the book view for older saves.
  const memories=new Map([
    ['aces',{title:'切出四张 A',body:'Miracle Ace Cutting。四张 A 洗进整副牌，Marlo 切牌，你翻牌，四张 A 又齐了。'}],
    ['tilt',{title:'回到牌顶',body:'Tilt。亲眼看着选牌从后面插进牌叠，一翻顶牌，竟然就是它。'}],
    ['dribble',{title:'国王又回来了',body:'你喊停时，红桃 K 放进了牌中。牌落完，翻开第一张，又是红桃 K。'}]
  ]);
  function collect(c,key){
    const {title,body}=memories.get(key);
    c.earn(key,title,body);
  }
  scene('ctAcesOut','红桃、黑桃、方块、梅花，切出了四张 A',art=>aceTable(art,5));
  async function aces(c){
    await c.say('marlo','红桃、黑桃、方块、梅花。四张 A 都洗进去了。','ctMix');
    await c.action('marlo','我来切牌。帮我翻开切到的这张。','ctCut1');
    await c.action('marlo','红桃 A。算我运气好。再翻一张。','ctCut2');
    await c.action('marlo','黑桃 A。现在我想切到方块 A。你看看。','ctCut3');
    await c.action('marlo','方块 A。还差一张，别替我紧张。','ctCut4');
    await c.say('marlo','梅花 A。好，现在我敢端咖啡了。','ctAcesOut');
    collect(c,'aces');
  }

  // From the audience's side, the selection travels down the centre line
  // from the far short end. The front edge of the pack never opens.
  const suitChoices=['QD','7C'],names=['方块 Q','梅花 7'];
  const outline='#341922';
  function tiltCard({p,r,at,text},face){
    const base=p(outline,'M55 12H85L90 35H50Z')+p('#fff8dd','M56 13H84L88 34H52Z');
    if(face){
      const red=face==='QD',color=red?'#bd3034':'#252138';
      const pip=red?'M70 17L77 24 70 31 63 24Z':
        'M68 17h4v1h2v4h-2v1h2v-1h3v1h1v4h-1v1h-4v-2h-2v2h2v2h-6v-2h2v-2h-2v2h-4v-1h-1v-4h1v-1h3v1h2v-1h-2v-4h2Z';
      const rank=text(59.5,20,7,face[0],color);
      return base+p(color,pip)+rank+at(140,47,rank,'rotate(180)');
    }
    return base+p('#343869','M58 14H82L86 33H54Z')+p('#697cba','M59 15H81L84 32H56Z')+
      p('#3f518c','M61 16H79L81 31H59Z')+r(60,17,20,1,'#9fbae7')+r(58,29,24,1,'#9fbae7')+
      [59,81].map(x=>r(x-1,19,2,2,'#fff9df')+r(x-2,26,4,2,'#fff9df')).join('')+
      p('#fff9df','M70 16L74 21H77V25H74L70 31 66 25H63V21H66Z')+r(68,22,4,3,'#445a97');
  }
  function tiltPack(art,selection='',reveal=''){
    const {p,r,at,shade}=art;
    const edges=p(outline,'M50 34H90L88 43H52Z')+p('#cf936d','M52 35H88L87 42H53Z')+
      r(52,35,36,2,'#fff1bf')+r(53,38,34,1,'#ffe4ac')+r(53,40,34,1,'#ffdb9d');
    const blue=tiltCard(art);
    const deck=edges+blue+(reveal?flip(blue,tiltCard(art,reveal),0,510):'');
    return shade(70,46,22)+selection+at(0,3,run('pack',deck));
  }
  const tiltChoices=(art,choose)=>suitChoices.map((face,i)=>art.at(i?111:8,10,
    art.card(face)+(choose?arrow(art,10,-9):''))).join('');
  scene('ctTilt','方块 Q、梅花 7 和一副蓝背牌',art=>tiltPack(art)+tiltChoices(art,false));
  scene('ctPick','挑一张牌从后端插入',art=>tiltPack(art)+tiltChoices(art,true),
    [target(18,names[0],0,33),target(121,names[1],1,33)]);
  scene('ctSlide','选牌背面朝上，从牌叠后端插入',art=>{
    const back=art.at(70,1,art.at(-70,-12,tiltCard(art)),'scale(.81 .91)');
    return tiltPack(art,run('insert',back));
  });
  scene('ctTiltTop','翻开最上面那张牌',art=>tiltPack(art)+arrow(art,70,4),[target(70,'翻开顶牌',0,45)]);
  for(const [i,face] of suitChoices.entries()){
    scene('ctTop'+face,'顶牌是'+names[i],art=>tiltPack(art,'',face)+
      run('shine',art.glint(52,15)+art.glint(89,35,true),delay(360)));
  }
  async function tilt(c){
    const index=await c.choose('marlo','挑一张。方块 Q，还是梅花 7？',names,'ctPick');
    const name=names[index];
    await c.say('marlo',name+'。看好，我从后面把它插进去。','ctSlide');
    await c.action('marlo','来，翻开第一张。','ctTiltTop');
    await c.say('marlo',name+'！它怎么又跑到上面来了？','ctTop'+suitChoices[index]);
    collect(c,'tilt');
  }
  const top=({at,shade,card},face)=>shade(70,45,16)+at(57,8,at(0,5,card('blank'))+
    at(0,3,card('blank'))+face,'scale(1.24 1.06)');
  scene('ctTop','翻开牌堆最上面的一张',art=>top(art,art.card('blue'))+arrow(art,70,0),
    [target(70,'翻开顶牌',0,38)]);
  scene('ctTopKH','顶牌是红桃 K',art=>top(art,flip(art.card('blue'),art.card('KH')))+
    run('shine',art.glint(55,9)+art.glint(86,31,true),delay(290)));

  // Only the spectator's view: a card is returned at the stop and the
  // remainder falls straight down, with no cutaway or marked packet.
  const flat='scale(1.65 .5)';
  function cascade(art,phase){
    const {at,shade,card}=art;
    const stop=phase==='return',loop=phase==='rain';
    const falling=stop?'':Array.from({length:8},(_,i)=>at(53,28,run(loop?'rain':'drop',
      at(0,0,card('blue'),flat),delay(loop?-90*i:90*i)+'--drift:'+(i%3-1)+'px'))).join('');
    const king=loop?at(15,9,card('KH')):stop?
      at(15,9,run('return',flip(card('KH'),card('blue')))):'';
    return shade(70,46,19)+at(53,30,run('lower',packet(art)),flat)+king+falling+
      at(53,2,run(phase==='fall'?'last':'fixed',at(0,0,packet(art),flat)));
  }
  scene('ctDribble','红桃 K 和一副蓝背牌',art=>art.at(15,9,art.card('KH'))+top(art,art.card('blue')));
  scene('ctRain','牌一张张落下，随时喊停',art=>cascade(art,'rain')+
    art.glint(46,21)+art.glint(94,31,true),[target(70,'喊停',0,63)]);
  scene('ctReturn','红桃 K 翻面，放回喊停的位置',art=>cascade(art,'return'));
  scene('ctFall','余下的牌自然落下',art=>cascade(art,'fall'));
  async function dribble(c){
    await c.say('marlo','记住这张红桃 K。','ctDribble');
    await c.action('marlo','我来落牌。你想在哪儿停，就点一下。','ctRain');
    await c.say('marlo','好，红桃 K 就放在你喊停的地方。','ctReturn');
    await c.say('marlo','剩下的牌，照样落下去。','ctFall');
    await c.action('marlo','最上面这张，你来翻。','ctTop');
    await c.say('marlo','红桃 K！你喊的是「停」，我听着倒像「回来」。','ctTopKH');
    collect(c,'dribble');
  }

  // Oil and Water. The audience sees an alternating row, six backs, then
  // the same six cards turning over. Never animate a face-up secret swap.
  const alternated=['AH','6S','4D','8C','9H','2S'],separated=[0,2,4,1,3,5];
  const rowX=i=>2+23*i;
  const six=(art,draw)=>alternated.map((face,i)=>art.at(rowX(i),10,draw(face,i))).join('');
  scene('ctWater','六张牌红黑相间，三红三黑',art=>six(art,face=>art.card(face)));
  scene('ctWaterTap','六张牌全都扣好，点牌翻开',art=>six(art,()=>art.card('blue'))+
    arrow(art,70),[target(70,'翻开六张牌',0,140)]);
  for(const [n,pace] of [1,1.55,2.15].entries()){
    if(n)scene('ctWaterMix'+n,'再一次把红黑牌交错排好',art=>six(art,(face,i)=>
      run('alternate',art.card(face),'--time:'+Math.round(820*pace)+'ms;--dx:'+
        (rowX(separated.indexOf(i))-rowX(i))+'px;--y:'+(i%2?-8:8)+'px')));
    scene('ctWaterDown'+n,'红、黑交错的六张牌依次扣面，收拢再摊开',art=>six(art,(face,i)=>
      run('gather',flip(art.card(face),art.card('blue'),Math.round(115*i*pace),Math.round(320*pace)),
        '--time:'+Math.round(900*pace)+'ms;--dx:'+(59-rowX(i))+'px')));
    scene('ctWaterUp'+n,'逐张翻牌，三张红牌相邻，三张黑牌相邻',art=>six(art,(_,i)=>
      flip(art.card('blue'),art.card(alternated[separated[i]]),Math.round(200*i*pace),Math.round(395*pace))));
  }
  async function water(c){
    for(let n=0;n<3;n++){
      if(n)await c.say('rene',n===1?'好，我把它们重新排好。一红，一黑。':'再慢些。红……黑……红……黑……','ctWaterMix'+n);
      await c.say('rene',[
        '红，黑，红，黑，红，黑。依次扣上，轻轻收拢。',
        '慢一点，连最后一张也让你看清楚。',
        'No se puede hacer más lento. 已经不能再慢了。'
      ][n],'ctWaterDown'+n);
      await c.action('rene',n?'慢慢翻开。':'请翻开它们。','ctWaterTap');
      const result='ctWaterUp'+n;
      await c.say('rene',[
        '红，红，红。黑，黑，黑。油和水……终究会分开。',
        '三张红的，又在一起了。三张黑的，也是。',
        '看，连最后一张也找到了自己的同伴。'
      ][n],result);
      c.earn('water','油与水','明明一红一黑地放下，逐张翻开，却是三红三黑。');
      if(n===2){
        c.earn('slow','再慢一点','从头看了三遍，每一遍比上一遍更慢。');
        return;
      }
      if(await c.choose('rene',n?'这回，看清它们什么时候分开了吗？':'还要再看一遍吗？',['再慢一点','看好了'],result))return;
    }
  }
  return {show,aces,tilt,dribble,water,memories};
})();

// Each cutaway uses a 112 × 40 pixel grid. Positions in a trick stay fixed across dialogue turns.
window.VisitorProps=(()=>{
  'use strict';
  const ink='#301820', wine='#75233a', red='#cb3838', gold='#ffbd4c', ivory='#fff6db',
    paper='#ffdfaa', umber='#85442b', black='#272135', blue='#384d8d', skin='#ffbd83';
  const r=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>';
  const p=(c,d)=>'<path fill="'+c+'" d="'+d+'"/>';
  const at=(x,y,body,transform='')=>'<g transform="translate('+x+' '+y+') '+transform+'">'+body+'</g>';
  const motion=(cls,body)=>'<g class="vp-'+cls+'">'+body+'</g>';
  const shade=(x,y,w)=>at(x,y,r(-w+2,-2,w*2-4,4,'#190f2288')+r(-w,-1,w*2,2,'#190f2288'));
  const text=(x,y,size,words,c)=>'<text x="'+x+'" y="'+y+'" fill="'+c+
    '" font-size="'+size+'" font-family="Georgia,serif" font-weight="bold" text-anchor="middle">'+words+'</text>';
  const glint=(x,y,delay=false)=>at(x,y,motion(delay?'late':'spark',p('#ffe281','M0 -4h1v3h1v1h3v1H2v1H1v3H0V2h-1V1h-3V0h3v-1h1Z')+r(0,0,1,1,'white')));
  const magic=body=>glint(21,13)+glint(85,24,true)+glint(95,8)+body;
  const props=Object.create(null);
  const add=(key,label,draw)=>{props[key]={label,draw};};

  // Small custom card faces keep the suit and pip colors consistent across WebViews.
  const suits={
    H:'M1 1h3v1h1v1h1V2h1V1h3v1h1v4h-1v1H9v1H8v1H7v1H6v1H5v-1H4V9H3V8H2V7H1V6H0V2h1Z',
    D:'M5 0h1v1h1v2h1v1h1v1h1v2H9v1H8v1H7v2H6v1H5v-1H4V9H3V8H2V7H1V5h1V4h1V3h1V1h1Z',
    C:'M4 0h3v1h1v3H7v1h1V4h2v1h1v3h-1v1H7V8H6v2h1v1h1v1H3v-1h1v-1h1V8H4v1H1V8H0V5h1V4h2v1h1V4H3V1h1Z',
    S:'M5 0h1v1h1v1h1v1h1v1h1v1h1v3h-1v1H7V8H6v2h1v1h1v1H3v-1h1v-1h1V8H4v1H1V8H0V5h1V4h1V3h1V2h1V1h1Z'
  };
  function card(face='red') {
    const base=p(ink,'M1 0h19v1h1v28h-1v1H1v-1H0V1h1Z')+
      r(1,1,19,28,paper)+r(1,1,19,27,ivory);
    if(face==='blank') return base;
    if(face==='red'||face==='blue') {
      const dark=face==='blue'?blue:wine, light=face==='blue'?'#6078b4':red;
      return base+r(3,3,15,23,dark)+r(4,4,13,21,light)+
        [5,14].map(x=>r(x,5,2,2,ivory)+r(x,22,2,2,ivory)).join('')+
        p(ivory,'M10 9h1v2h1v2h2v1h1v1h-1v1h-2v2h-1v2h-1v-2H9v-2H7v-1H6v-1h1v-1h2v-2h1Z')+r(10,14,1,2,dark);
    }
    const signed=face==='hh', symbol=signed?'C':face.slice(-1), rank=signed?'A':face.slice(0,-1).replace(/^T$/,'10');
    const color='HD'.includes(symbol)?red:black;
    return base+text(5,8,7,rank,color)+at(5,signed?8:9,p(color,suits[symbol]))+
      (signed?text(10.5,26,6,'H.H.',blue):at(21,30,text(5,8,7,rank,color),'rotate(180)'));
  }
  const fan=()=>[-30,-10,10,30].map((angle,i)=>at(45,4,motion('deal',card(i===3?'red':'blue')),'rotate('+angle+' 10 34)')).join('');
  add('cards','一手扑克牌',()=>magic(fan()));
  add('hhSecond','签名的梅花 A 在第二张',()=>at(48,9,card('9D'),'rotate(12 9 12) scale(.92)')+
    at(35,2,card('hh'),'rotate(-9 10 14)')+at(53,8,card('blue')));
  add('hh','回到牌顶的梅花 A，签着 H.H.',()=>magic(at(51,7,card('9D'),'rotate(11 10 14)')+
    at(41,2,motion('flip',card('hh')),'rotate(-7 10 14) scale(1.18)')));
  // A low, staggered spread. Second card on top, held by the left index finger.
  function spread(){
    const sleeve=p(ink,'M0 4h20v2h4v5h2v8h-2v4h-5v2H4v-2H0Z')+
      r(1,6,18,16,'#614952')+r(6,6,3,16,'#91737b')+r(1,12,17,3,'#92747a')+r(1,18,17,1,ink)+
      r(14,6,1,16,ink)+r(17,8,4,14,paper)+r(18,10,2,9,ivory);
    const hand=at(2,1,sleeve)+at(110,2,sleeve,'scale(-1 1)')+
      p(ink,'M80 14h14v6h3v8h-3v4h-5v3H76v-2h-4v-6h5Z')+
      p(skin,'M82 16h10v6h3v5h-3v4h-5v2H76v-5Z')+r(80,31,9,1,'#cf7249');
    const cards=[[-16,22,13,-9],[15,69,12,-10],[6,54,13,2],[-7,38,13,5]].map(([dx,x,y,ang])=>
      at(x,y,'<g class="vp-slide" style="--shift:'+(-dx)+'px">'+at(0,0,card('blue'),'scale(1.11 .73) skewX(-9)')+'</g>','rotate('+ang+' 10 12)')).join('');
    const fingers=p(ink,'M19 9h4V7h5V5h6v2h7v2h4v2h3v2h3v5h-2v2h-4v-1h-3v-2h-3v4h-2v2h-5v2h-5v2h-5v-2h-3Z')+
      p(skin,'M21 11h4V9h5V7h3v2h7v2h4v2h3v2h2v3h-4v-1h-2v-2h-5v-2h-3v1h2v6h-3v-4h-2v6h-3v-4h-2v6h-5v-2h-1Z')+
      r(30,7,3,2,'#ffdb9e')+r(37,9,4,2,'#ffdb9e')+
      p(ink,'M96 13h-2v-3h-5V8h-6v2h-5v2h-5v2h-4v5h2v2h6v-2h5v-2h6v4h3v5h5Z')+
      p(skin,'M94 14h-2v-2h-5v-2h-3v2h-5v2h-5v2h-3v3h5v-2h5v-2h8v3h2v4h3Z')+r(82,12,5,2,'#ffdb9e');
    return shade(56,35,37)+hand+cards+fingers;
  }
  add('spread','手指轻压第二张，四张蓝背牌横向错开',spread);

  // The tabletop is 212 × 80 units. Each cup pivots around its own center;
  // balls and fruit remain on the felt while the copper rises above them.
  const edge='#3d180e', shadow='#260f1c66';
  const copper=
    p(edge,'M-9 0H9v1h4v2h2v3h1v8h1v7h1v7h1v4h2v2h2v6h-2v2h-5v1H9v1H-9v-1h-7v-1h-5v-2h-2v-6h2v-2h2v-4h1v-7h1v-7h1V6h1V3h2V1h4Z')+
    // Dark reflection on the right and a warm, broken streak of lamplight.
    p('#843116','M-13 5H13v4h1v6h1v7h1v7h1v6h-34v-6h1v-7h1v-7h1V9h1Z')+
    p('#c1531c','M-11 6H10v9h1v8h1v9h2v4h-29v-7h1v-8h1v-7h1V9h1Z')+
    p('#e87927','M-9 8H6v10h1v9h1v9h-20v-8h1V17h1v-6h1Z')+
    p('#fa9c37','M-7 8H2v12h1v15H-9V24h1v-9h1Z')+
    r(-6,10,4,10,'#ffce64')+r(-7,20,4,13,'#ffce64')+r(-5,11,2,7,'#fff4ab')+
    r(-6,23,2,9,'#fff4ab')+r(-7,30,1,3,'#ffeb8f')+r(12,12,1,5,'#f18631')+
    r(13,18,1,5,'#ffae46')+r(14,25,1,6,'#db6624')+
    // Concave foot, engraved band and rolled lip.
    p('#f29943','M-8 2H8v1h3v1h2v3h-3v1H6v1H-6V8h-4V7h-3V4h2V3h3Z')+
    p('#a6451c','M-8 3H8v1h2v2H6v1H-6V6h-4V4h2Z')+
    r(-7,5,12,1,'#df7029')+r(-7,2,11,1,'#ffdb7d')+r(-11,6,5,1,ivory)+
    r(-7,7,10,1,'#fff7b1')+r(4,7,4,1,gold)+r(-8,9,16,1,'#a03a13')+
    p('#963114','M-15 17h6v1H9v-1h6v2h-5v1h-20v-1h-5Z')+
    p('#ffb342','M-15 19h5v1h20v-1h5v1h-4v1h-22v-1h-4Z')+
    r(-8,20,8,1,ivory)+r(11,19,3,1,'#d66a2a')+
    p('#793015','M-19 33h6v1h5v1H8v-1h5v-1h6v4h-38Z')+
    p('#db6823','M-18 34h4v1h6v1H8v-1h6v-1h4v2h3v3h-3v1h-5v1H8v1H-8v-1h-5v-1h-5v-1h-3v-3h3Z')+
    p('#ffb443','M-19 36h5v1h6v1H8v-1h6v-1h4v1h-3v1h-5v1H-9v-1h-6v-1h-4Z')+
    r(-16,36,4,1,'#ffef9c')+r(-12,37,5,2,'#fff5bd')+r(-7,38,9,1,'#fff5bd')+
    r(-4,40,10,1,'#eb8b31')+r(15,36,4,1,'#ffd256');
  const redBall=p('#421322','M-4 -9H4v1h2v2h2v2h1v8H8v2H6v2H4v1h-8V8h-2V6h-2V4h-1v-8h1v-2h2v-2h2Z')+
    p('#a21426','M-3 -7H3v1h2v1h1v2h1v6H6v2H5v1H3v1h-6V6h-2V5h-1V3h-1v-6h1v-2h1v-1h2Z')+
    p('#eb252e','M-3 -7H2v1h2v2h1v5H4v2H2v1h-6V3h-2V1h-1v-4h1v-2h1v-1h2Z')+
    r(-5,-5,6,6,'#ff5942')+r(-4,-5,3,3,'#fff1cc')+r(-1,-4,1,1,'#ffb589')+r(3,4,2,1,'#ff7351');
  const lemon=p(edge,'M-5 -11H5v1h4v2h3v2h2v3h3v2h1v5h-2v1h-3v2h-2v2H8v2H4v1H-5v-1h-4V9h-3V7h-2V4h-3V2h-1v-5h2v-1h3v-2h2v-2h2v-2h4Z')+
    p('#ed8b10','M-4 -9H4v1h4v2h3v2h2v3h3v3h-4v3h-2v2H7v2H3v1h-7V9h-4V7h-3V5h-2V2h-3v-3h4v-3h2v-2h2v-2h4Z')+
    p('#ffcb12','M-4 -9H3v1h4v2h2v2h2v6H9v2H7v2H3v1h-7V6h-4V4h-3V2h-2v-3h1v-3h2v-2h2v-2h4Z')+
    p('#ffec51','M-4 -9H3v2h2v5H3v2H0v2h-8V1h-2v-5h1v-2h1v-2h4Z')+
    r(-7,-5,3,3,ivory)+r(-5,-7,5,2,ivory)+r(5,2,2,2,'#fff16a')+r(2,4,1,1,'#e9a411')+
    p(edge,'M4 -8v-4h2v-2h3v-2h9v5h-2v3h-3v2H7v-2Z')+
    p('#69a936','M6 -9v-2h2v-2h3v-1h5v2h-2v2h-3v2H8v-1Z')+r(9,-12,4,1,'#cbe84e');

  const cupNames=['left','middle','right'], cupLabels=['左边','中间','右边'];
  const cupSteps={
    cups:'每只铜杯下各有一颗红球',cupsPick:'请选择一只铜杯',cupsMiddle:'请从左右两只铜杯中选一只',
    cupsTakeL:'从中间假装取球，金光飞向左杯',cupsTakeR:'从中间假装取球，金光飞向右杯',
    cupsLeft:'左杯下并排两颗红球',cupsRight:'右杯下并排两颗红球',
    cupReset:'三只铜杯重新扣好',fruit:'三只铜杯依次揭开，每只杯下都有一颗柠檬'
  };
  const pairSide=key=>key==='cupsLeft'?0:key==='cupsRight'?2:-1;
  function cupSet(figure,key,previous){
    const inviting=key==='cups', finale=key==='fruit', choosing=key==='cupsPick';
    const arrow=p(edge,'M-8 -4H8v4H6v2H4v2H2v2h-4V4h-2V2h-2V0h-2Z')+
      p('#ffca48','M-6 -2H6v1H4v2H2v2h-4V1h-2v-2h-2Z')+r(-5,-2,9,1,'#fff8a8');
    let board='',buttons='';
    cupNames.forEach((name,i)=>{
      const x=43+i*63, pick=choosing||(key==='cupsMiddle'&&i!==1);
      const reveal=pairSide(key)===i, cover=key==='cupReset'&&pairSide(previous)===i;
      const up=inviting||reveal||finale;
      const lower=(choosing&&previous==='cups')||cover;
      const ballAt=dx=>'<g'+(lower?'':' data-ball="'+name+'"')+'>'+at(dx,63,shade(0,8,10)+redBall)+'</g>';
      let floor=p(shadow,'M-23 68h5v-2h36v2h6v5h-6v2h-36v-2h-5Z');
      if(finale){
        floor+='<g class="vp-lemon" data-lemon="'+name+'">'+at(0,60,shade(0,11,17)+lemon)+'</g>';
      }else if(inviting||reveal)floor+=inviting?ballAt(0):motion('pair',ballAt(-10)+ballAt(10));
      else if(lower)floor+=motion('covered',cover?ballAt(-10)+ballAt(10):ballAt(0));
      const action=finale?'finale':reveal?'reveal':lower?'lower':'rest';
      const spark=finale||reveal?motion('celebrate',glint(-22,50)+glint(22,60,true)+glint(23,44)):'';
      board+='<g style="--beat:'+(finale?i*440:0)+'ms">'+at(x,0,floor+at(0,up?1:28,motion(action,copper))+spark+
        (pick?at(0,14,motion('pointer',arrow)):''))+'</g>';
      if(pick)buttons+='<button type="button" aria-label="选择'+cupLabels[i]+'的铜杯" data-cup="'+name+
        '" style="left:'+100*x/212+'%"></button>';
    });
    // Only a trail of light moves. No red ball is visible during the false take.
    if(key==='cupsMiddle')board+=glint(106,18)+glint(100,11,true);
    if(key==='cupsTakeL'||key==='cupsTakeR'){
      board+=at(106,21,[0,1,2].map(i=>'<g class="vp-pass" style="--trail:'+i*80+'ms">'+
        at(63,0,glint(0,0),'scale('+(1.3-i*.36)+')')+'</g>').join(''),key==='cupsTakeL'?'scale(-1 1)':'');
    }
    figure.classList.add('vp-cups');
    figure.setAttribute('role',buttons?'group':'img');
    figure.setAttribute('aria-label',cupSteps[key]);
    figure.innerHTML='<svg viewBox="0 0 212 80" shape-rendering="crispEdges" aria-hidden="true">'+board+'</svg>'+buttons;
  }

  const steam=motion('steam',p('#fff5e0','M-5 -2h2v-4h-2v-4h2v-2h-4v6h2Zm7 0h2v-3h2v-4H4v-3H2v4h2v2H2Z'));
  function mug(hot=true,empty=false){
    return shade(0,20,18)+p(ink,'M-17 14H17v4h-3v2h-28v-2h-3Z')+
      r(-15,15,30,2,ivory)+r(-12,17,24,1,paper)+
      p(ink,'M7 2h9v2h2v7h-2v2H7Z')+r(10,4,6,7,ivory)+r(10,6,4,3,ink)+
      p(ink,'M-10 0h20v2h2v9h-2v3H8v2h-16v-2h-2v-3h-2V2h2Z')+
      p(paper,'M-10 2h20v8H8v3H6v1H-6v-1h-2v-3h-2Z')+r(-10,2,18,7,ivory)+
      r(-8,8,12,4,ivory)+r(-8,2,16,4,empty?'#d2ab8e':'#552622')+
      r(-6,2,8,1,empty?'#f4dcc2':'#b76b3b')+(hot?steam:'');
  }
  add('coffee','一杯热咖啡',()=>magic(at(54,15,mug())));
  add('coldCoffee','已经凉了的咖啡',()=>at(54,15,mug(false)));
  add('bow','第二杯咖啡与系上蝴蝶结的雪茄标环',()=>at(31,15,mug())+at(74,21,
    r(-18,-4,39,9,ink)+r(-17,-3,36,6,umber)+r(-15,-3,32,2,'#db8752')+r(15,-3,4,6,'#b42f27')+
    r(-5,-4,10,9,gold)+motion('pop',p(ink,'M-2 -5h-3v-3h-5v10h5V1h2v2h6V1h2v1h5V-8H5v3H2Z')+
    p('#ffbd54','M-8 -6h2v1h2v2h4v3h-4v-1h-4ZM8 -6H6v1H4v2H0v3h4v-1h4Z')+
    r(-2,-3,4,4,ivory)+p('#ffdd93','M-2 0h4v2h2v3h2v3H3V6H1V3h-2v3h-2v2h-3V5h2V2h2Z')),'rotate(-10)')+glint(81,6));
  const cutouts={
    fox:p(black,'M-10 -10h3v2h2v2H5v-2h2v-2h3v10H8v5H5v2H2v2H-2V7h-3V5h-3V1h-2Z')+
      p(gold,'M-4 -5h8v3H2v2H1v3h2v1h-6V3h2V0h-1v-2h-2Z'),
    smoke:p(ivory,'M-3 10v-5h3V3h2V0H0v-2h-3v-5h2v-2h4v-2h2v4H1v2h-2v2h3v2h2v5H2v2h-3v4Z'),
    rabbit:p(black,'M-4 7V4h1V2h-1v-5h1v-5h2v5h2v-5h2v5h1v5H3v2H2v3Z')
  };
  function scissors(key){
    const blade=p(ink,'M-4 0h10v-2h9v-2h8v2h-3v2h-8v2H-4Z')+
      r(-2,0,13,1,ivory)+r(7,-1,10,1,'#c7bfcd')+
      r(-12,-4,9,9,ink)+r(-11,-3,7,7,gold)+r(-9,-1,3,3,ink);
    const portrait=key==='rabbit'?[-9,0,9].map((x,i)=>at(x,2-i%2*3,cutouts.rabbit)).join(''):
      cutouts[key]||p(black,'M-8 -8H5v3H3v6h5v2H3v4H0v2h-6V5h-2V3h-3V1h5v-6h-2Z');
    return at(38,20,r(-16,-16,32,32,ink)+r(-15,-15,30,30,paper)+r(-14,-14,28,27,key==='smoke'?black:ivory)+
      motion('pop',portrait),'rotate(-5)')+at(75,21,at(0,0,motion('snip',blade),'rotate(24)')+
      at(0,0,motion('snip',blade),'rotate(-24) scale(1 -1)')+r(-1,-1,3,3,gold),'rotate(-35)')+glint(91,12);
  }
  add('scissors','剪刀与黑纸剪影',()=>scissors(''));
  add('scissorsFox','狐狸耳朵之间的小金杯',()=>scissors('fox'));
  add('scissorsRabbit','三只长耳兔剪影',()=>scissors('rabbit'));
  add('scissorsSmoke','黑纸上的烟痕',()=>scissors('smoke'));

  const wheel=p(ink,'M-3 -4h6v1h1v6H3v1h-6V3h-1v-6h1Z')+r(-2,-2,4,4,'#b59088')+r(-1,-2,2,2,ivory);
  const car=p(ink,'M-19 3h2V0h5v-4h3v-4H6v2h3v3h2v3h5v2h3v7h-38Z')+
    p(red,'M-17 3h7v-5h2v-4H5v2h2v3h2v3h6v2h2v3h-34Z')+
    r(-9,0,18,3,'#f14331')+r(-8,-6,14,1,'#ff9272')+r(-7,-4,5,5,paper)+
    r(1,-4,4,5,ivory)+r(-14,3,11,1,'#ffa46b')+r(14,3,3,2,'#ffe071')+
    r(15,6,4,2,'#f4d1b2')+at(-10,8,wheel)+at(9,8,wheel);
  for(const [n,face] of [[1,'4C'],[17,'9H'],[52,'9D']]){
    add('card'+n,'第 '+n+' 张牌翻开',()=>at(45,4,motion('flip',card(face)))+glint(69,7));
  }
  const hat=p(ink,'M0 0h24v5h-2v9h6v4H-4v-4h6V5H0Z')+
    r(2,1,20,3,'#a66bcd')+r(4,3,16,12,'#663992')+r(6,3,3,8,'#9261b7')+
    r(4,11,16,4,'#b94157')+r(6,11,4,2,gold)+r(-2,15,28,2,'#8550b3');
  add('violin','紫礼帽与小提琴盒',()=>{
    const shape='M0 4h3V2h20v2h5v2h7v2h23v2h4v7h-4v2H35v2h-7v2h-5v2H3v-2H0Z';
    const shell=p(ink,shape)+at(3,2,p('#633954',shape),'scale(.91 .84)')+
      r(4,4,16,1,'#bc805e')+r(4,6,2,13,'#956066')+r(0,13,62,2,ink)+
      r(12,11,5,6,gold)+r(43,11,5,6,gold)+r(28,19,11,4,ink)+r(30,19,7,1,gold);
    return shade(57,36,41)+at(33,10,shell)+at(13,4,hat,'rotate(-9 12 9)')+glint(82,9);
  });

  const moon=p('#ffd25b','M-6 -9H5v2h3v3h2v8H8v3H5v2H-6V7h-2V4h-2v-8h2v-3h2Z')+
    r(-6,-7,11,13,'#fff4a1')+r(-8,-4,15,8,'#fff4a1')+
    r(-5,-4,2,2,ivory)+r(-3,-5,2,1,ivory)+r(3,4,2,1,gold);
  add('moon','月亮落在酒杯边，地面有一道长影',()=>glint(25,10)+glint(79,14,true)+
    p('#25132ec9','M50 33h16v-2h12v-3h3v-2h15v3h-6v2h-7v2H67v3H50Z')+
    at(46,12,motion('float',moon))+
    at(38,16,p(ink,'M0 0h26v5h-3v4h-4v2h-4v5h6v3H5v-3h6v-5H7V9H3V5H0Z')+
      r(1,1,24,3,ivory)+r(3,3,20,2,wine)+r(5,5,16,3,red)+
      r(6,4,2,2,ivory)+r(9,8,8,2,'#fc9368')+r(12,10,2,7,paper)+r(7,17,12,1,ivory)));
  add('book','摊开的书与红丝带',()=>at(56,19,shade(0,16,37)+r(-34,-11,68,27,ink)+r(-32,-10,64,24,wine)+
    [-1,1].map(dir=>at(0,0,p(paper,'M0 -9h4v-3h7v-2h18v2h2v24H11v1H5v1H0Z')+
      p(ivory,'M2 -9h4v-3h7v-1h16V9H12v1H5v1H2Z')+
      [0,1,2,3].map(i=>r(7,-6+i*4,i===3?12:18,1,'#c58a5b')).join(''),'scale('+dir+' 1)')).join('')+
    p(red,'M13 -13h6V7l-3 -3 -3 3Z'))+glint(20,9,true));
  add('note','一张写过字的便签',()=>at(37,4,r(0,0,36,30,ink)+r(2,2,32,26,paper)+r(2,2,31,24,ivory)+
    [0,1,2,3].map(i=>r(6,7+i*5,[21,17,23,10][i],1,umber)).join('')+
    at(27,20,r(-2,-18,5,20,ink)+r(-1,-17,3,14,'#eb673a')+r(0,-16,1,13,gold)+r(-1,-3,3,3,paper)+r(0,2,1,2,ink),'rotate(35)'),'rotate(-7 17 15)')+glint(83,18));
  add('namecard','Max Maven 的名片',()=>magic(at(25,4,motion('flip',r(0,0,62,32,ink)+r(1,1,60,30,gold)+
    r(2,2,58,28,black)+text(31,19,8,'Max Maven',ivory)+r(20,23,22,1,gold)),'rotate(-4 31 16)')));
  add('mini','银色调酒壶上映出小号的 Max',()=>magic(at(56,1,shade(0,36,15)+
    p(ink,'M-7 0H7v5h2v3h3v4h2v5h-1v8h-1v6h-1v5h-22v-5h-1v-6h-1v-8h-1v-5h2V8h3V5h2Z')+
    r(-5,1,10,5,'#d6d1d6')+r(-3,1,2,5,ivory)+r(-7,6,14,2,'#746a7d')+
    r(-9,8,18,3,'#cfcada')+r(-12,11,24,4,'#f8edd6')+r(-11,15,22,10,'#b1b3c8')+
    r(-10,24,20,7,'#b1b3c8')+r(-9,29,18,5,'#b1b3c8')+r(-8,15,2,17,ivory)+r(7,15,2,15,'#6a657e'))));

  window.TableArt=Object.freeze({card,at,shade,motion,glint,r,p,text,car,spread});
  function show(el,key){
    if(!el) return;
    const prop=props[key], isCup=Object.prototype.hasOwnProperty.call(cupSteps,key);
    const previous=el.firstElementChild?.dataset.vignette;
    if(previous===key) return;
    const figure=document.createElement('span');
    figure.className='vp-scene';
    figure.dataset.vignette=key;
    if(key.startsWith('tm')){
      if(!TomBar.show(figure,key)&&!TomActs.show(figure,key)){el.replaceChildren();return;}
      el.replaceChildren(figure);
      window.Visitors?.portraits?.(figure);
      return;
    }
    if(BreadTrick.show(figure,key)||SpanishActs.show(figure,key)||VernonActs.show(figure,key)||
       MavenActs.show(figure,key)||CardTable.show(figure,key)||
       ElmsleyActs.show(figure,key)||PalmsAct.show(figure,key)){
      el.replaceChildren(figure);
      return;
    }
    if(!prop&&!isCup) { el.replaceChildren(); return; }
    if(isCup){
      cupSet(figure,key,previous);
      el.replaceChildren(figure);
      return;
    }
    figure.setAttribute('role','img');
    figure.setAttribute('aria-label',prop.label);
    figure.innerHTML='<svg viewBox="0 0 112 40" aria-hidden="true" shape-rendering="crispEdges">'+prop.draw()+'</svg>';
    if(key==='mini') figure.insertAdjacentHTML('beforeend','<span class="vp-mini" data-visitor-art="max"></span>');
    el.replaceChildren(figure);
    if(key==='mini') window.Visitors?.portraits?.(figure);
  }
  return {show};
})();

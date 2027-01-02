'use strict';
// Tom's bar. The props move on the same 160 × 60 mat as the close-up dialogue.
const TomActs=(()=>{
  const {at,card,glint,p,r,shade,motion,text}=TableArt;
  const ink='#311527',gold='#ffc251',cream='#fff4cf',red='#c72838',rose='#ff694a',ochre='#a55123';
  const group=(cls,body)=>'<g class="tm-'+cls+'">'+body+'</g>';
  const oval=(x,y,w,h,c)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="'+c+'"/>';
  const diamond=(x,y,c)=>at(x,y,p(c,'M0 -6L5 0L0 6L-5 0Z'));
  const shine=(x,y)=>glint(x-25,y-7)+glint(x+25,y+8,true)+glint(x+20,y-14);
  const pointer=(x,y)=>at(x,y,motion('pointer',p(ink,'M-7 -3H7V0L0 6L-7 0Z')+p(gold,'M-5 -2H5L0 3Z')));
  const suits=['S','H','C','D'],suitNames=['黑桃','红桃','梅花','方块'];
  const ranks=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
  const name=face=>suitNames[suits.indexOf(face.slice(-1))]+face.slice(0,-1);
  const pack=shade(11,35,14)+at(0,4,card('blank'))+at(0,2,card('blank'))+card();
  const fan=[-35,-19,-4,11,26].map(a=>at(-11,-18,card(),'rotate('+a+' 10 36)')).join('');
  const coaster=oval(0,4,24,13,ink)+oval(0,3,23,11,ochre)+oval(0,0,24,13,ink)+
    oval(0,0,22,11,gold)+oval(0,0,20,10,'#732034')+oval(0,0,18,9,'#ab2337')+
    r(-17,-1,34,2,gold)+oval(0,0,9,8,cream)+diamond(0,0,red);
  const tray=at(34,23,pack,'rotate(-12 10 14) scale(.82)')+at(31,16,card('JD'),'rotate(7 8 9) scale(.85)');

  // The last bite and the card share the exposed apple core.
  const leaf=p(ink,'M-2 -13l-2 -11 5 -1 1 6 5 -6 12 -2 -1 7 -6 5 -9 1 -2 5Z')+
    p('#699d26','M3 -16l5 -7 9 -2 -1 4 -6 4Z')+p('#b6da44','M4 -16l4 -6 8 -2Z')+r(-2,-23,2,10,ochre);
  function apple(bites=0){
    const edge=['C18 -19 22 -10 22 -4L22 4','L16 -15 15 -9 20 -7 17 -2 22 4','L14 -15 10 -9 15 -6 11 -2 15 1 14 5 22 8'][bites];
    return leaf+p(ink,'M0 -13Q8 -18 14 -17'+edge+'Q16 25 6 20L0 19Q-13 26 -19 11Q-26 -3 -19 -13Q-13 -21 0 -13Z')+
      p('#941837','M0 -11Q8 -16 13 -15L19 4Q15 22 6 18L-1 17Q-12 24 -17 9Q-23 -3 -17 -12Q-11 -18 0 -11Z')+
      p('#e63728','M-17 -11Q-11 -17 -1 -11Q6 -14 10 -14L13 3L10 12L2 16Q-10 21 -16 9Q-23 -2 -17 -11Z')+
      oval(-9,-4,9,9,rose)+oval(-12,-6,3,4,cream)+r(-9,-10,4,2,cream)+r(-15,7,3,2,rose)+
      (bites?p(ink,bites===1?'M14 -16L15 -9 20 -7 17 -2 22 4 12 0 11 -6 7 -10Z':
        'M14 -16L10 -9 15 -6 11 -2 15 1 14 5 22 8 9 10 6 6 8 1 3 -3 3 -11Z')+
        p('#ffe0a4',bites===1?'M13 -14L14 -8 18 -7 16 -1 18 2 13 0 12 -6 9 -10Z':
          'M11 -14L9 -9 13 -6 10 -1 13 1 13 6 18 8 10 9 7 6 9 1 4 -3 4 -10Z'):'');
  }
  const half=p(ink,'M0 -13Q-21 -24 -23 -4Q-22 21 -7 21L2 18 2 -12Z')+
    p(red,'M0 -11Q-19 -21 -21 -4Q-20 20 -7 19L0 17Z')+
    p('#ffd680','M-1 -9Q-17 -17 -19 -4Q-18 18 -7 17L-1 15Z')+
    p(cream,'M-2 -8Q-18 -15 -17 -2Q-16 9 -11 13L-5 14Z')+
    p('#8d4b1e','M-4 0Q-11 2 -7 6Q-3 8 -4 0Z');
  const worm=oval(0,0,6,4,ochre)+p(ink,'M-3 1Q2 -9 10 -3L14 5 9 7 6 2 -1 4Z')+
    p('#ffb79d','M-1 1Q2 -6 8 -3L12 4 9 6 7 0Z')+oval(12,6,6,5,ink)+oval(12,6,5,4,'#ffb8ae')+
    r(11,4,1,2,ink)+r(15,4,1,2,ink)+r(12,8,2,1,ink)+r(8,6,2,1,rose);
  const fold=r(-10,-7,20,14,ink)+r(-9,-6,18,12,cream)+r(-8,-5,15,10,red)+
    r(-8,1,15,1,'#911e2f')+diamond(0,0,gold)+r(2,-6,1,12,cream);
  const splitApple=at(50,31,group('split-left',shade(-11,20,14)+half))+
    at(110,31,group('split-right',shade(11,20,14)+at(0,0,half,'scale(-1 1)')+leaf));

  const egg=shade(0,12,11)+p(ink,'M0 -13C-9 -13 -18 13 0 13C18 13 9 -13 0 -13Z')+
    p('#e3a361','M0 -11C-8 -11 -15 11 0 11C15 11 8 -11 0 -11Z')+
    oval(-1,0,7,9,'#ffdf9f')+oval(-3,-3,3,4,cream);
  const bag=(open=false)=>shade(0,19,22)+
    p('#180f1c','M-21 -18H21L18 0 22 15 17 19 5 20 -16 20 -21 16 -18 1Z')+
    p('#42374e','M-19 -15H19L16 1 19 14 14 17 -14 17 -18 14 -16 0Z')+
    p('#251f33','M-15 -12H16L11 2 15 15 -14 15 -10 6Z')+
    p('#63566b','M-17 -10L-12 3 -16 12 -13 2ZM14 -12L10 -2 15 9 12 -2Z')+
    r(-20,-16,40,3,'#c27f41')+r(-18,-15,28,1,gold)+diamond(0,1,gold)+
    (open?oval(0,-14,23,8,ink)+oval(0,-14,21,7,gold)+oval(0,-14,19,5,'#13101f'):
      r(-19,-19,38,3,'#62566e')+r(-17,-19,25,1,'#b0a4af'));
  const bottle=shade(0,24,12)+p(ink,'M-5 -25H5V-12L10 -5V20L7 24H-7L-10 20V-5L-5 -12Z')+
    p('#22604b','M-3 -23H3V-10L8 -4V20L6 22H-6L-8 20V-4L-3 -10Z')+
    p('#57a254','M-3 -21H0V-11L-3 -2V20H-7V-4L-3 -10Z')+r(-6,-25,12,4,ink)+
    r(-5,-24,10,2,gold)+r(-4,-19,8,5,ochre)+r(-3,-18,6,3,gold)+r(-6,-4,2,5,'#edffbc')+
    r(-8,2,16,15,ochre)+r(-8,3,16,13,cream)+diamond(0,9,red);
  function glass(full=false){
    // A real opening in the handle lets both wood and felt show through.
    return shade(0,17,16)+p(ink,'M-13 -14H18L21 -10V3L13 10H11V17H-11ZM12 -8V4L16 1V-8Z')+
      p('#bddef0','M-11 -12H16L19 -9V2L12 8H9V15H-9ZM10 -10V7L18 2V-10Z')+
      r(-9,-11,18,23,'#729592')+
      (full?r(-9,-9,18,21,'#c05a19')+r(-9,-9,14,21,'#f69614')+r(-7,-9,8,20,gold)+
        r(4,2,2,2,'#ffeebb')+r(0,6,2,2,'#ffeebb')+r(1,0,1,2,cream)+
        p(ink,'M-14 -8V-15Q-14 -22 -5 -21Q0 -26 6 -20Q15 -21 14 -11V-8Z')+
        p(cream,'M-12 -8V-15Q-12 -21 -4 -19Q0 -24 5 -18Q14 -20 12 -11V-8H9V-3H6V-5L1 -7Z'):'')+
      r(-8,-10,2,20,cream)+r(6,-7,1,14,cream)+r(-7,13,10,1,cream);
  }
  const beer=glass(true);
  // Keep the props in place as each new object leaves the mouth of the bag.
  function drinks(step){
    const bagX=39;
    const prop=(id,x,y,body)=>at(x,y,step===id?'<g class="tm-out" style="--dx:'+(bagX-x)+'px">'+body+'</g>':body);
    return at(bagX,31,bag(true),'rotate(-8)')+
      (step==='glass'?'':prop('bottle',77,30,bottle))+
      prop('glass',112,36,step==='beer'?beer:glass())+at(144,43,egg,'scale(.83)');
  }

  // Duke has floppy ears, sleepy eyes and a pointed neckerchief, as on
  // the visitor portrait. Both of the bar regulars have upright ears.
  const eyelid=oval(0,0,6,6,'#6c3e38')+oval(0,0,5,5,'#ffedbc')+
    p('#e2b680','M-5 1Q-5 -6 1 -5Q4 -4 5 -1Z')+
    p(ink,'M-5 1Q-2 -2 5 -1V0Q-2 -1 -5 2Z')+oval(0,1,2,2,ink)+r(0,0,1,1,'white');
  const floppy=p(ink,'M-12 -6L-24 -10 -27 -5Q-31 1 -35 -4Q-38 -8 -31 -19Q-26 -26 -18 -21L-6 -14Z')+
    p('#ebccae','M-12 -8L-25 -13 -29 -6Q-33 -2 -34 -7Q-31 -21 -24 -21L-18 -19 -8 -14Z')+
    p('#fff8df','M-34 -9Q-28 -25 -19 -19L-10 -14 -12 -12 -23 -16Q-25 -20 -29 -9Z')+
    p('#ec7387','M-22 -14L-20 -18 -9 -13 -12 -10Z');
  const dukeHead=floppy+at(0,1,floppy,'scale(-1 1) rotate(8)')+
    p(ink,'M-20 -5Q-16 -21 0 -15Q16 -21 20 -5Q30 8 11 12L-9 12Q-30 9 -20 -5Z')+
    p('#edcfb5','M-18 -4Q-15 -19 0 -13Q16 -19 18 -4Q27 8 8 10L-9 10Q-28 6 -18 -4Z')+
    p('#fff8e6','M-18 -4Q-12 -18 0 -13Q15 -19 18 -4Q25 5 8 8H-8Q-26 5 -18 -4Z')+
    at(-8,-5,eyelid)+at(8,-5,eyelid)+oval(0,1,5,5,'#a82d46')+
    oval(0,0,4,3,'#f45172')+r(-1,-2,2,2,'#ffe9ec')+
    p(ink,'M-8 9L9 8 6 10 5 16 3 17 -4 17 -6 10Z')+
    r(-4,10,4,5,'#fffefb')+r(1,10,3,5,'#e8f5ff');
  const duke=p(ink,'M-20 25L-18 14 -10 7H10L18 14 20 25Z')+
    p('#433442','M-18 25L-16 15 -10 11 0 22 10 10 16 15 18 25Z')+
    p('#a31024','M-16 9H15L5 24Z')+p('#ff2733','M-13 10Q-3 17 13 11L5 21Z')+
    p(gold,'M-10 13L-9 15 -6 15 -8 17 -7 20 -10 18 -13 20 -12 17 -14 15 -11 15Z')+
    at(0,-2,dukeHead,'rotate(-7)');
  function rabbit(id,up=false){
    const scarf=id==='scarf';
    const ear=p(ink,'M-6 1L-9 -12Q-8 -25 0 -20Q6 -17 3 1Z')+
      p(cream,'M-4 0L-7 -12Q-7 -22 0 -18Q4 -15 1 0Z')+oval(-2,-8,2,8,'#f49a8a');
    const foot=oval(0,0,6,7,ink)+oval(0,0,4,5,cream);
    return at(-5,-8,ear,'rotate(-12)')+at(6,-8,ear,'scale(-1 1) rotate(-6)')+
      oval(0,13,13,15,ink)+oval(0,13,11,13,'#f3c58d')+oval(0,0,17,14,ink)+
      oval(0,0,15,12,'#f1c38f')+oval(0,-2,14,10,cream)+oval(-10,3,3,2,'#ff9581')+oval(10,3,3,2,'#ff9581')+
      r(-8,-4,3,5,ink)+r(5,-4,3,5,ink)+r(-8,-4,1,1,'white')+r(5,-4,1,1,'white')+
      p(ink,'M-2 1H2L0 4ZM-4 5H4L0 7Z')+
      (scarf?r(-12,9,24,6,red)+r(-11,9,21,2,rose)+r(5,12,5,12,red):'')+
      at(12,18,foot)+at(-12,up?-2:18,up?motion('pop',foot):foot);
  }
  const puppet=(friends=false,up=false,gone=false)=>shade(80,56,22)+
    (friends?at(31,36,rabbit('rabbit'),'rotate(10) scale(.74)')+at(129,36,rabbit('scarf',up),'rotate(-10) scale(.74)'):'')+
    (gone?at(80,39,text(0,0,15,'···',cream)):at(80,31,duke,'scale(.93)'))+
    r(7,51,146,7,ink)+r(8,52,144,4,ochre)+r(9,52,142,1,gold);

  const box=r(-17,0,34,19,ink)+r(-15,1,30,16,'#862035')+r(-14,2,28,3,red)+
    r(-11,3,22,3,ink)+r(-13,14,26,1,'#e39034')+at(0,10,diamond(0,0,gold),'scale(.6)');
  const tissues=p(ink,'M-9 3L-18 -9 -10 -13 -5 -12 0 -21 11 -13 17 -9 9 3Z')+
    p(cream,'M-7 3L-16 -8 -10 -11 -4 -10 1 -18 15 -9 8 3Z')+p('#edc99c','M-3 -9L6 -13 0 3Z');
  // The actor and the glowing tips share the same 4 × 3 sheet coordinates.
  // Only the exposed white ends are lit. The filters never glow.
  const tips=[
    [[89,179]],
    [[59,185],[96,183]],
    [[51,191],[69,180],[90,179],[111,185]],
    [[31,204],[41,192],[52,183],[66,177],[82,173],[98,174],[114,178],[130,185]],
    [[103,198],[113,190],[125,186],[138,185],[151,187],[165,192],[174,199],[182,209]]
  ];
  function smokePortrait(){
    const ember='<circle class="tm-heat" r="12" fill="#ff812a" opacity=".27"/>'+
      '<ellipse rx="6.4" ry="4.7" fill="#c43615"/><ellipse rx="4.7" ry="3" fill="#ff942a"/>'+
      '<circle cx="-1" cy="-1" r="2" fill="#ffeb86"/>';
    const wisp='<path d="M0 -3C6 -18 -20 -23 -11 -43S-32 -64 -15 -87" fill="none" stroke-linecap="round" stroke-width="4"/>';
    const smoke=(x,y,k)=>at(x,y,'<g class="tm-wisp">'+wisp+'</g>','scale('+k+')');
    const lights=tips.map((row,i)=>{
      const glow=row.map(([x,y])=>at(x,y,ember)).join('');
      const [x,y]=row[0], [bx,by]=row[Math.floor(row.length/2)];
      return at(i%4*362,Math.floor(i/4)*362,group('lit',glow+smoke(x,y,.77)+(i?smoke(bx,by,1):'')));
    }).join('');
    return '<span class="v-cel tm-performance" aria-hidden="true"><span class="tm-reel">'+
      '<img draggable="false" alt="" src="assets/visitors/tom-smoke.png">'+
      '<svg viewBox="0 0 1448 1086">'+lights+'</svg></span></span>';
  }
  const smokeCues={
    tmOne:'Tom 举起一支点燃的香烟',tmTwo:'Tom 手里变出第二支香烟',tmMany:'Tom 展开一大把冒着细烟的香烟',
    tmSmokeBite:'Tom 咬住一大把香烟',tmNapkin:'Tom 一口咬住餐巾纸',
    tmVanish:'Tom 吃下香烟和餐巾纸，摊开双手，桌上只剩空纸盒'
  };
  function napkinBox(key){
    const paper=key==='tmNapkin'?'':group('napkin',at(0,5,tissues));
    return at(80,30,shade(0,19,21)+box+paper,'scale(1.2)')+
      (key==='tmVanish'?group('sparkle',shine(80,31)):'');
  }
  const cues=new Map();
  function cue(key,label,draw,button){
    cues.set('tm'+key,{label,draw,button});
  }
  // For moving objects, leave the hit target at the final position.
  function show(figure,key){
    const [scene,face]=key.split(':');
    const beat=cues.get(scene);
    if(!beat)return false;
    const {label,draw,button}=beat;
    figure.classList.add('tm-mat');
    figure.setAttribute('role',button?'group':'img');
    figure.setAttribute('aria-label',typeof label==='string'?label:label(face));
    figure.innerHTML='<svg viewBox="0 0 160 60" shape-rendering="crispEdges" aria-hidden="true">'+draw(face)+'</svg>';
    if(button){
      const [x,w,title]=button;
      const hit=document.createElement('button');
      hit.type='button';hit.className='tm-touch';hit.dataset.action='0';
      hit.style.left=(x-w/2)/1.6+'%';hit.style.width=w/1.6+'%';
      hit.setAttribute('aria-label',title);
      figure.append(hit);
    }
    return true;
  }
  cue('Idle','一副扑克牌和方块 J',()=>at(37,0,tray));
  cue('Coaster','一张圆形的方块杯垫',()=>tray+at(116,37,coaster));
  cue('Slide','杯垫滑向了 Tom',()=>tray+group('slide',at(79,22,coaster)));
  cue('Tap','杯垫停在吧台另一边',()=>tray+at(79,22,coaster)+pointer(79,5),[79,52,'轻碰杯垫']);
  cue('Back','杯垫又自己滑了回来',()=>tray+group('back',at(116,37,coaster)));

  cue('Pick','从一副牌里选一张',()=>at(80,29,fan,'scale(1.25)'));
  cue('Return',f=>'你选了'+name(f),f=>at(44,12,pack,'scale(1.17)')+
    at(93,11,motion('flip',card(f)),'scale(1.45)')+pointer(108,5),[108,43,'把选好的牌放回']);
  for(const [key,number] of [['Miss','第一'],['MissAgain','第二']]){
    cue(key,f=>number+'张翻开的是'+name(f),f=>at(44,12,pack,'scale(1.17)')+
      at(93,9,motion('flip',card(f)),'scale(1.45)'));
  }
  cue('Bite','苹果缺了一口',()=>tray+at(97,31,shade(0,21,23)+apple(1)));
  cue('BiteAgain','又咬了一口',()=>tray+at(97,31,shade(0,21,23)+apple(2)));
  cue('Worm','切开的苹果里，只有半截小虫子',()=>tray+at(97,30,shade(-5,23,19)+
    at(0,0,half+leaf,'scale(1.12)')+at(-6,-2,motion('pop',worm),'scale(1.4)')));
  cue('Fold','一张折叠起来的牌藏在苹果中央',()=>splitApple+
    at(80,33,motion('pop',fold),'scale(1.5)')+pointer(80,13),[80,43,'展开扑克牌']);
  cue('Reveal',f=>'苹果里是你选的'+name(f),f=>splitApple+shine(80,26)+at(62,4,group('unfold',card(f)),'scale(1.7)'));

  cue('Bag','一只黑色布袋',()=>at(80,31,bag()));
  cue('Egg','一枚鸡蛋',()=>at(80,31,bag(true))+at(121,39,motion('pop',egg)));
  cue('Check','鸡蛋放进了袋子',()=>at(80,31,bag())+pointer(80,6),[80,56,'翻开袋口检查']);
  cue('Empty','袋口朝外，里面空空如也',()=>at(80,37,group('open',bag(true)),'scale(1.5 1.05)'));
  cue('Glass','从袋子里取出一只玻璃杯',()=>drinks('glass'));
  cue('Bottle','紧接着是一整瓶啤酒',()=>drinks('bottle'));
  cue('Beer','狐狸面前多了一杯啤酒',()=>drinks('beer')+glint(94,15)+glint(140,21,true)+glint(129,9));
  cue('Served','狐狸的啤酒',()=>at(78,33,beer));

  cue('Duke','戴红领巾、耷拉着耳朵的粉鼻子手偶 Duke',()=>puppet());
  cue('Friends','两只兔子客人看向 Duke',()=>puppet(true));
  cue('Paw','红围巾小兔举起小爪子',()=>puppet(true,true));
  cue('Under','Duke 已经被收回吧台下面',()=>puppet(true,false,true));
  for(const [key,label] of Object.entries(smokeCues))cue(key.slice(2),label,()=>napkinBox(key));

  const titles={tomCoaster:'听话的杯垫',tomApple:'苹果里的扑克牌',tomEgg:'狐狸的一杯酒',
    tomDuke:'退休的兔子',tomSmoke:'香烟与餐巾纸'};
  const rand=n=>Math.floor(Math.random()*n);
  const plays={
    async tomCoaster(c){
      await c.say('tom','先生，麻烦你往我这边挪一点。','tmCoaster');
      await c.say('fox','我还没动呢。','tmSlide');
      await c.waitForAction('tom','我在跟杯垫说话。','tmTap');
      await c.say('fox','我在这里工作了这么多年，它怎么从来没听过我的话？','tmBack');
      await c.say('tom','你跟它说过请吗？','tmBack');
      c.earn('tomCoaster',titles.tomCoaster,'杯垫在吧台上走了个来回，狐狸一步也没动。');
    },
    async tomApple(c){
      const [suit,rank]=await c.select('tom','随便选一张，记住它。',[
        ['花色',suitNames,rand(4)],['点数',ranks,rand(13)]
      ],'tmPick');
      const face=ranks[rank]+suits[suit];
      // Remove each card as it is dealt. Two misses, even on the second viewing.
      const deck=suits.flatMap(s=>ranks.map(n=>n+s)).filter(f=>f!==face);
      const draw=()=>deck.splice(rand(deck.length),1)[0];
      await c.waitForAction('narrator',name(face)+'。该把它放回去了。','tmReturn:'+face);
      await c.say('narrator','翻出第一张。不对。','tmMiss:'+draw());
      await c.say('narrator','第二张。还是不对。','tmMissAgain:'+draw());
      await c.say('fox','牌呢？','tmBite');
      await c.say('tom','我正在找。','tmBiteAgain');
      await c.say('narrator','Tom 停下咀嚼，看一眼苹果，看一眼你，再看一眼苹果。','tmWorm');
      await c.say('fox','怎么了？苹果里有虫子？','tmWorm');
      await c.say('tom','有虫子倒没什么……','tmWorm');
      await c.say('tom','问题是，它只有一半。','tmWorm');
      await c.waitForAction('narrator','苹果正中央，藏着一张折叠起来的扑克牌。','tmFold');
      await c.say('tom','你的牌。','tmReveal:'+face);
      await c.say('tom','还有谁丢了一半虫子吗？','tmReveal:'+face);
      c.earn('tomApple',titles.tomApple,'苹果里找到了半截虫子，还有你选的'+name(face)+'。');
    },
    async tomEgg(c){
      await c.say('tom','先生，想喝点什么？','tmBag');
      await c.say('fox','一杯啤酒，谢谢。','tmBag');
      await c.say('fox','……','tmEgg');
      await c.say('fox','我说的是啤酒。','tmEgg');
      await c.waitForAction('narrator','Tom 把鸡蛋放进袋子。','tmCheck');
      await c.say('narrator','袋子空空如也。','tmEmpty');
      await c.say('fox','……你以前真的是酒保吗？','tmEgg');
      await c.say('narrator','Tom 把鸡蛋搁在一旁，从袋子里取出一个玻璃杯。','tmGlass');
      await c.say('narrator','随后，又取出一整瓶啤酒。','tmBottle');
      await c.say('tom','还要加个鸡蛋吗？','tmBeer');
      await c.say('fox','不用了，谢谢。','tmBeer');
      c.earn('tomEgg',titles.tomEgg,'空袋子里有一只玻璃杯、一瓶啤酒，还有狐狸没点的鸡蛋。');
    },
    async tomDuke(c){
      await c.say('tom','各位，请允许我介绍一位老朋友。','tmDuke');
      await c.say('duke','终于轮到我了？','tmDuke');
      await c.say('tom','Duke，你已经退休了。','tmDuke');
      await c.say('duke','谁决定的？','tmDuke');
      await c.say('tom','我。','tmDuke');
      await c.say('duke','观众同意了吗？','tmDuke');
      await c.say('duke','瞧，我的家人也来了。','tmFriends');
      await c.say('tom','他们是来喝酒的。','tmFriends');
      await c.say('duke','你怎么知道？','tmFriends');
      await c.say('tom','因为他们从来没买过我的演出票。','tmFriends');
      await c.say('duke','这位先生说，他以前看过你的演出。','tmPaw');
      await c.say('tom','他说什么了？','tmPaw');
      await c.say('duke','他说他比较喜欢我。','tmPaw');
      await c.say('narrator','Tom 把 Duke 收回了吧台下面。酒馆里安静了几秒。','tmUnder');
      await c.say('duke','你们明白我为什么退休了吧？','tmUnder');
      c.earn('tomDuke',titles.tomDuke,'最受兔子客人欢迎的演员退休了。最后一句话还是归他。');
    },
    async tomSmoke(c){
      await c.say('narrator','一支。','tmOne');
      await c.say('narrator','两支。','tmTwo');
      await c.say('narrator','越来越多。狐狸看得瞪圆了眼睛。','tmMany');
      await c.say('tom','你介意我抽支烟吗？','tmMany');
      if(c.reducedMotion){
        await c.say('narrator','Tom 张开嘴，一口咬住了整把香烟。','tmSmokeBite');
        await c.say('narrator','接着，他又咬住了最后一张餐巾纸。','tmNapkin');
      }
      await c.say('narrator','狐狸看看 Tom，又看看桌上的餐巾纸盒。','tmVanish');
      await c.say('fox','你知道这一盒餐巾纸能用多久吗？','tmVanish');
      await c.say('tom','还有甜点吗？','tmVanish');
      c.earn('tomSmoke',titles.tomSmoke,'吧台干干净净，只剩下一只空纸盒。');
    }
  };
  return {show,titles,smokePortrait,isSmoke:key=>Object.prototype.hasOwnProperty.call(smokeCues,key),
    beer,play:(ctx,key)=>plays[key](ctx)};
})();

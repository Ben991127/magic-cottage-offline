'use strict';

// The table stays put from invitation to revelation. Each snapshot is a
// complete final pose, so skipping an animation never changes the outcome.
window.MavenActs=(()=>{
  const suits={H:'红桃',D:'方块',S:'黑桃',C:'梅花'};
  const values=[1,5,10];
  const players=['你','红围巾小兔','小白兔','狐狸酒保','吧台的兔子客人'];
  const ink='#271522',gold='#ffc05b',light='#fff2c9',red='#bd2939',plum='#633761';
  const group=(cls,content,style='')=>'<g class="mm-'+cls+'" style="'+style+'">'+content+'</g>';
  const beat=ms=>'--mm-delay:'+ms+'ms';
  const twinkle=(x,y,delay=0)=>group('spark',window.TableArt.glint(x,y),beat(delay));
  const flip=(a,b,ms=0)=>group('fold',a,beat(ms))+group('unfold',b,beat(ms));

  // B'Wave. Keep the packet closed until the suit is named. The face-up
  // queen slides out already reversed; only the subsequent reveals turn.
  async function packet(c){
    const color=await c.choose('max','想象这四张牌都是皇后。我从中抽出两位，颜色相同。什么颜色？',['红色','黑色'],'mmPacket');
    const pair=color?'SC':'HD';
    const suit=pair[await c.choose('max','在心里挑一位，把她翻过来，再放回那四张牌里。你翻了谁？',
      [...pair].map(s=>suits[s]+' Q'),'mmPacket')];
    const name=suits[suit]+' Q';
    await c.say('max','现在才第一次摊开。只有'+name+'面朝上。','mmFace'+suit);
    await c.action('max','也许我刚刚才把她翻过来。请你翻过这位皇后，看看背面。','mmTurn'+suit);
    await c.say('max','红背。其余三张是蓝背。我挑她的时间，恐怕比你早一点。','mmBack'+suit);
    await c.action('max','至于另外三位……也请你把她们翻过来。','mmOthers');
    await c.say('max','一片空白。看来另外三位，全是你想象出来的。','mmBlank');
    c.earn('packet','四张牌的 B’Wave','想象中的皇后独自翻了面。只有她是红背，只有她有牌面。');
    if(c.read('philGoldstein')){
      await c.say('max','牌夹上写着 Phil Goldstein。那个人也只带了一位皇后。','mmBlank');
      c.earn('phil','Phil 的小叠牌','从《Focus》扉页一路认到了 B’Wave 的署名。');
    }else await c.say('max','要是想知道这副牌是谁的，下次见面，请我翻开《Focus》的扉页。','mmBlank');
  }

  function queen(s){
    const {card,at,r,p,text}=window.TableArt;
    const color='HD'.includes(s)?red:'#342445';
    const bust=p(ink,'M2 0h2v2h2V0h2v2h2V0h2v4h-1v1h1v1h1v5h-2v1h2v1h1v2H0v-2h1v-1h2v-1H1V6h1V5h1V4H2Z')+
      p(gold,'M3 2h1v1h2V2h2v1h2V2h1v2h-1v1H4V4H3Z')+r(6,3,2,2,color)+
      p('#cf7135','M3 5h8v2h1v3H9v1H5v-1H2V7h1Z')+
      r(4,6,6,5,'#ffc799')+r(4,7,1,2,ink)+r(8,7,1,2,ink)+r(6,10,1,1,red)+
      r(2,9,2,2,gold)+r(10,9,2,2,gold)+r(3,12,8,2,color)+r(6,12,2,2,gold);
    const pip={
      H:'M0 1h2v1h1V1h2v3H4v1H3v1H2V5H1V4H0Z',
      D:'M2 0h1v1h1v1h1v2H4v1H3v1H2V5H1V4H0V2h1V1h1Z',
      S:'M2 0h1v1h1v1h1v2H3v1h1v1H1V5h1V4H0V2h1V1h1Z',
      C:'M1 0h3v2h1v2H3v1h1v1H1V5h1V4H0V2h1Z'
    };
    const half=text(5,8,7,'Q',color)+at(2,9,p(color,pip[s]))+at(8,2,bust,'scale(.83)');
    return card('blank')+half+at(21,30,half,'rotate(180)');
  }

  function queens(step,s){
    const {at,shade,card}=window.TableArt;
    const titles={Packet:'叠齐的四张牌',Face:'只有'+suits[s]+' Q 正面朝上',Turn:'翻看'+suits[s]+' Q 的牌背',
      Back:'刚才的皇后是红背，另三张是蓝背',Others:'翻开其余三张蓝背牌',Blank:'三张空白牌和一张红背牌'};
    const hits=[];
    let html='';
    for(let i=3;i>=0;i--){
      const selected=i===2,stack=step==='Packet';
      const x=stack?88+2*i:13+52*i,y=stack?7+2*i:selected?5:11;
      let face=card('blue'),state='blue';
      if(!stack&&selected){
        state=step==='Face'||step==='Turn'?'Q'+s:'red';
        if(step==='Face'||step==='Turn')face=queen(s);
        else if(step==='Back')face=flip(queen(s),card('red'));
        else face=card('red');
      }else if(step==='Blank'){
        state='blank';face=flip(face,card('blank'),i*110);
      }
      let tile=shade(21,59,21)+at(0,0,face,'scale(2)');
      if(step==='Face')tile=group('spread',tile,'--mx:'+(88+2*i-x)+'px;--my:'+(7+2*i-y)+'px');
      if((step==='Turn'&&selected)||(step==='Others'&&!selected)){
        hits.push([0,x+21,38,49,73,selected?'翻看皇后的牌背':'翻开其余三张牌']);
        tile+=point(21,58);
      }
      html+=at(x,y,'<g data-mm-card="'+(stack?'stack':state)+'">'+tile+'</g>');
    }
    if(step==='Face'||step==='Back')html+=twinkle(161,10,510)+twinkle(114,57,600);
    if(step==='Blank')html+=twinkle(64,12,330)+twinkle(213,55,670);
    return [titles[step],html,hits];
  }

  function point(x,y){
    const {at,p}=window.TableArt;
    return at(x,y,group('pointer',p(ink,'M-9 -5H9v4H7v2H5v2H3v2H1v2h-2V5h-2V3h-2V1h-2v-2h-2Z')+
      p(gold,'M-7 -3H7v2H5v1H3v2H1v2h-2V2h-2V0h-2v-1h-2Z')));
  }

  // Positive Negative. The same business card is visible on the left
  // throughout. Even the coins are imaginary, hence their luminous outlines.
  async function coins(c){
    const i=await c.choose('max','请在心里摆三枚硬币。一美分、五美分、十美分。拿起一枚。',values.map(n=>n+' 美分'),'mmChoose');
    const value=values[i]+' 美分';
    await c.say('max','把那枚 '+value+' 的硬币往上一抛，啪！盖在手背上。','mmToss'+i);
    const side=await c.choose('max','悄悄看一眼。哪一面朝上？',['正面','反面'],'mmCover'+i);
    const answer=value+'，'+(side?'反面':'正面')+'朝上';
    await c.action('max',answer+'。现在，翻开那张从头到尾没动过的名片。','mmCheck'+i+side);
    await c.say('max','这就是我刚才写的。'+answer+'。','mmProof'+i+side);
    c.earn('positive','看不见的零钱','名片早就扣在桌上，连想象中的硬币哪一面朝上都写对了。');
    if(c.read('philGoldstein'))await c.say('max','签名你认识。Phil 向来大方，连我的钱都敢借给别人。','mmProof'+i+side);
    else await c.say('max','签名是 Phil Goldstein。你要是想找他还钱，他的名字也在《Focus》里。','mmProof'+i+side);
  }

  function businessCard(value,side){
    const {p,r,text}=window.TableArt;
    const front=value===undefined;
    const trim=front?'#d49a4c':'#b47738';
    const base=r(0,0,84,51,ink)+r(2,2,80,47,front?'#352537':'#ffe4af')+
      r(4,4,76,43,trim)+r(5,5,74,41,front?'#21172c':'#fff0cd');
    const corners=[7,75].map(x=>r(x,7,2,2,trim)+r(x,42,2,2,trim)).join('');
    return base+corners+(front?
      p(gold,'M37 14h4v-3h2v3h4v2h-4v3h-2v-3h-4Z')+r(32,15,3,1,gold)+r(49,15,3,1,gold)+
        text(42,30,11,'Max Maven',light)+r(18,36,48,1,trim)+r(41,35,2,3,gold):
      text(42,19,14,value+'¢',red)+text(42,31,10,side?'反面朝上':'正面朝上',ink)+
        r(12,34,60,1,trim)+text(42,42,7,'Phil Goldstein',plum));
  }

  function coin(i,side){
    const {p,r,text,at}=window.TableArt;
    const edge=['#ea9560','#76bddf','#d0adf8'][i];
    const disk='M-6 -16H6v2h4v2h2v2h2v4h2V6h-2v4h-2v2h-2v2H6v2H-6v-2h-4v-2h-2v-2h-2V6h-2V-6h2v-4h2v-2h2v-2h4Z';
    return p(ink,disk)+at(0,0,p(edge,disk),'scale(.92)')+at(0,0,p(plum,disk),'scale(.77)')+
      at(0,0,p(edge+'44',disk),'scale(.70)')+r(-5,-14,9,1,light)+r(-12,-9,2,3,light)+
      r(6,11,3,1,light)+(side===undefined?text(0,5,15,values[i],light):
        side===2?text(0,6,18,'?',light):text(0,5,14,side?'反':'正',light));
  }

  function payment(step,i,side){
    const {at,shade,text}=window.TableArt;
    const proof=step==='Proof',start=step==='Coins',choose=step==='Choose';
    const hits=[];
    let html=shade(51,64,43)+at(9,14,proof?flip(businessCard(),businessCard(values[i],side)):businessCard());
    let label='一张写着 Max Maven 的名片扣在桌上';
    if(choose){
      label+='，旁边是三枚想象的硬币';
      values.forEach((n,j)=>{
        const x=116+j*39;
        hits.push([j,x,40,39,55,n+' 美分']);
        html+=at(x,39,group('imagine',coin(j),beat(j*80)))+twinkle(x+10,25,j*80);
      });
    }else if(!start){
      const known=side!==undefined;
      const desc=values[i]+' 美分，'+(side?'反面':'正面')+'朝上';
      label=proof?'名片背面写着'+desc+'，署名 Phil Goldstein':known?desc+'。翻开名片':values[i]+' 美分抛出后，被手盖住了';
      const pose=known?coin(i,side):coin(i,2);
      const toss=step==='Toss';
      html+=shade(155,65,17)+at(155,43,toss?
        group('toss',group('heads',coin(i))+group('mystery',pose),'--mx:'+(-39+i*39)+'px'):pose,'scale(1.26)');
      html+=text(155,75,9,values[i]+'¢',light);
      if(step==='Check'){
        hits.push([0,51,39,92,65,'翻开名片']);
        html+=point(51,63);
      }
      if(proof)html+=twinkle(95,16,560)+twinkle(11,67,650);
    }
    return [label,html,hits];
  }

  // Kurotsuke. Keep each seat fixed while Max rules out the white balls.
  // A shuffled permutation decides the black ball as well as the order.
  function drawOrder(){
    const order=players.map((_,i)=>i);
    for(let i=order.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [order[i],order[j]]=[order[j],order[i]];
    }
    return order;
  }
  async function bag(c){
    await c.say('max','四颗白的，一颗黑的。每位摸一颗，悄悄看过，把手握紧。','mmLoad');
    await c.action('max','轮到你了。伸手进袋子，别让邻座看见。','mmDraw');
    const [black,...white]=drawOrder();
    await c.say('narrator','你偷偷看了一眼。手心里是颗'+(black?'白':'黑')+'球。其他四位也都握紧了手。','mmPeek'+(black?0:1));
    const claims=await c.choose('max','你手里是白球吗？想说实话也行。',['是','不是'],'mmClosed');
    const honest=(claims===0)===(black!==0);
    await c.say('max','这位长耳朵的先生……抱歉，这里有三位长耳朵的先生。','mmClosed');
    let opened='';
    const unveiling=seat=>'mmOpen'+(opened+=seat)+(seat===black?'B':'W');
    const lines=[
      honest?'你刚才没撒谎。手里是白球。':'你撒谎的时候很镇定。请把白球亮出来。',
      '红围巾这位，围巾可比你的白球显眼。',
      '小白兔，请亮出和你一样白的那一颗。',
      '酒保先生，白球就摆在这儿。请别扔进摇壶里。',
      '吧台这位，你的白球可以放回来了。'
    ];
    for(const seat of white.slice(0,2))await c.say('max',lines[seat],unveiling(seat));
    await c.say('max','还有三位。黑球在'+players[black]+'手里。','mmPoint'+opened+black);
    for(const seat of white.slice(2))await c.say('max',lines[seat],unveiling(seat));
    const result=unveiling(black);
    await c.say('max',black?'现在，'+players[black]+'，请让大家看看那颗黑球。':
      honest?'你从一开始就告诉我了。亮出来吧。':'这颗黑球，比你诚实一点。',result);
    c.earn('kurotsuke','五只紧握的手','四颗白球，一颗黑球。Max 在最后三人中点中了藏着黑球的那一位。');
  }

  // Five miniature place cards share the silhouette of the tavern regulars.
  function guest(i){
    const {at,p,r,text}=window.TableArt;
    if(!i)return r(-15,-12,30,24,ink)+r(-13,-10,26,20,gold)+r(-11,-8,22,16,plum)+text(0,5,13,'你',light);
    const fox=i===3,fur=fox?'#e67626':i===4?'#ce9072':'#fff0cb';
    const ear=fox?p(ink,'M1 -4v-5h3v-3h3v-3h2v2h2v14H1Z')+
      p(fur,'M4 -5v-4h3v-2h2v10H4Z')+r(7,-8,1,4,'#732843'):
      p(ink,'M2 -3v-11h1v-2h5v2h1v9H8v4Z')+r(4,-14,3,11,fur)+r(5,-12,1,8,'#ea876f');
    return ear+at(0,0,ear,'scale(-1 1)')+
      p(ink,'M-7 -6H7v2h3v3h2v7h-2v2H7v2H-7V8h-3V6h-2v-7h2v-3h3Z')+
      p(fur,'M-7 -4H7v2h2v2h1v5H8v2H5v1H-5V7h-3V5h-2V0h1v-2h2Z')+
      r(-5,0,2,4,ink)+r(3,0,2,4,ink)+r(-8,4,3,1,'#e48565')+r(5,4,3,1,'#e48565')+
      (fox?p(light,'M-8 3h2v1h4v1h4V4h4V3h2v3H6v1H4v1h-8V7h-2V6h-2Z'):'')+
      r(-1,4,2,2,ink)+(i===1?r(-8,9,16,4,ink)+r(-7,9,14,3,'#f13434')+r(4,11,3,4,red)+r(-5,9,6,1,'#ff9564'):
      i===2?'':p(ink,'M-7 8h3v1h8V8h3v6H4v-1h-8v1h-3Z')+r(-5,10,10,2,fox?red:gold)+r(-1,9,2,4,gold));
  }
  function sphere(black){
    const {p,r}=window.TableArt;
    return p(black?'#ffdf85':ink,'M-4 -10H4v1h3v2h2v3h1v8H9v3H7v2H4v1H-4V9h-3V7h-2V4h-1v-8h1v-3h2v-2h3Z')+
      p(black?'#110e1a':'#d78b72','M-4 -8H4v1h2v1h1v2h1v8H7v2H6v1H4v1H-4V7h-2V6h-1V4h-1v-8h1v-2h1v-1h2Z')+
      p(black?'#312843':'#fff4d3','M-4 -7H3v1h2v2h1v6H4v2h-8V3h-2V0h-1v-4h2v-2h1Z')+r(-5,-4,4,2,'#fffbf2')+r(-3,-5,2,1,'#fffbf2');
  }
  function pouch(){
    const {p,r}=window.TableArt;
    return p(ink,'M-22 -23h44v7h-4v5h-5v4h5v4h4v6h3v16h-4v4h-6v3h-30v-3h-6v-4h-4V3h3v-6h4v-4h5v-4h-5v-5h-4Z')+
      p('#744475','M-19 -20h38v3h-4v4h-4v9h5v3h4v7h2v11h-4v3h-7v3h-22v-3h-7v-3h-4V6h2v-7h4v-3h5v-9h-4v-4h-4Z')+
      r(-15,-19,30,4,'#291b33')+r(-14,-10,28,4,ink)+r(-14,-10,28,2,gold)+
      p('#ad72ad','M-12 -4h4v4h-3v5h-3v9h-4V4h2V0h4Z')+r(15,-8,3,15,gold)+r(14,6,5,5,gold)+
      p(gold,'M-1 -2H1V2H3V5H6V7H3V10H1V14H-1V10H-3V7H-6V5H-3V2H-1Z');
  }
  function grip(i){
    const {r,p}=window.TableArt;
    const fur=['#ffb47d','#ffe4bf','#fff2da','#e27627','#d69570'][i];
    return p(ink,'M-10 -11h5v-2h11v2h6v4h3V7h-4v4h-22V7h-4V-7h5Z')+
      r(-12,-5,24,10,fur)+r(-8,-9,17,17,fur)+r(-3,-11,7,3,fur)+
      p('#995443','M-12 2h3v2h18V2h3v3H9v3H-9V5h-3Z')+
      r(-5,-7,1,5,'#995443')+r(0,-8,1,6,'#995443')+r(5,-7,1,5,'#995443')+
      r(-12,-4,12,5,ink)+r(-12,-5,10,4,fur)+r(-9,-5,5,1,light);
  }
  function gathering(step,opened='',kind=''){
    const {at,shade}=window.TableArt;
    const hits=[];
    let html='',label='';
    if(['Bag','Load','Draw'].includes(step)){
      html=shade(112,67,29)+at(112,39,pouch());
      if(step!=='Draw'){
        [20,47,74,153,191].forEach((x,i)=>{
          const y=i%2?51:37;
          const body=at(x,y,shade(0,9,11)+sphere(i===4));
          html+=step==='Bag'?body:group('load',body,beat(i*90)+';--mx:'+(112-x)+'px;--my:'+(22-y)+'px');
        });
      }else{
        hits.push([0,112,39,65,73,'从袋子里摸一颗球']);
        html+=point(112,16);
      }
      label=step==='Bag'?'四颗白球、一颗黑球和抽绳口袋':step==='Load'?'五颗球装进袋子':'从袋子里摸一颗球';
      return [label,html,hits];
    }
    label='从左到右，';
    players.forEach((name,i)=>{
      const x=28+i*42;
      const last=Number(opened.slice(-1))===i;
      const peek=step==='Peek'&&!i,pointed=step==='Point'&&last;
      const shown=peek||(!pointed&&opened.includes(String(i))&&step!=='Peek');
      const black=peek?opened==='1':last&&kind==='B';
      const ball='<g data-mm-ball="'+(black?'black':'white')+'">'+sphere(black)+'</g>';
      const fresh=peek||step==='Open'&&last;
      label+=name+(shown?(black?'亮出黑球':'亮出白球'):pointed?'被指认拿到了黑球':'握紧手')+'。';
      html+=at(x,20,guest(i))+shade(x,65,15)+at(x,55,shown?
        fresh?group('opening',grip(i))+group('reveal',ball):ball:grip(i));
      if(pointed)html+=point(x,41);
      if(shown&&black)html+=twinkle(x+12,46,290);
    });
    return [label,html,hits];
  }

  function show(figure,key){
    if(!key?.startsWith('mm'))return false;
    let matched,scene;
    if((matched=/^mm(Packet|Face|Turn|Back|Others|Blank)([HDSC]?)$/.exec(key)))scene=queens(matched[1],matched[2]);
    else if((matched=/^mm(Coins|Choose|Toss|Cover|Check|Proof)([012]?)([01]?)$/.exec(key)))
      scene=payment(matched[1],matched[2]===''?undefined:+matched[2],matched[3]===''?undefined:+matched[3]);
    else if((matched=/^mm(Bag|Load|Draw|Peek|Closed|Point|Open)([0-4]*)([WB]?)$/.exec(key)))
      scene=gathering(matched[1],matched[2],matched[3]);
    else return false;
    const [label,art,hits]=scene;
    figure.classList.add('mm-stage');
    figure.setAttribute('role',hits.length?'group':'img');
    figure.setAttribute('aria-label',label);
    figure.innerHTML='<svg viewBox="0 0 224 80" shape-rendering="crispEdges" aria-hidden="true">'+art+'</svg>'+
      hits.map(([id,x,y,w,h,title])=>'<button type="button" data-action="'+id+'" aria-label="'+title+
        '" style="left:'+x/2.24+'%;top:'+y/0.8+'%;width:'+w/2.24+'%;height:'+h/0.8+'%"></button>').join('');
    return true;
  }
  return {show,packet,coins,bag};
})();

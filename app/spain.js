'use strict';
// The little car and the box use the same long edge of the mat as the deck.
window.SpanishActs=(()=>{
  const {at,card,car,glint,shade,text,r,p,motion,spread}=TableArt;
  const ink='#271626',cream='#fff4d6',gold='#ffc353',violet='#794378';
  const ranks=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
  const suits=['S','H','C','D'],names=['黑桃','红桃','梅花','方块'];
  const title=face=>names[suits.indexOf(face.slice(-1))]+face.slice(0,-1);
  const rand=n=>Math.floor(Math.random()*n);
  const faces=suits.flatMap(s=>ranks.map(n=>n+s));
  function svg(el,label,body){
    el.setAttribute('aria-label',label);
    el.setAttribute('role','img');
    el.innerHTML='<svg viewBox="0 0 168 60" aria-hidden="true" shape-rendering="crispEdges">'+body+'</svg>';
  }
  const knob=(el,label,x,w=20,i=0)=>{
    const btn=document.createElement('button');
    el.setAttribute('role','group');
    btn.type='button';btn.dataset.action=i;btn.className='ju-touch';
    btn.style.left=x/168*100+'%';btn.style.width=w/168*100+'%';
    btn.setAttribute('aria-label',label);el.append(btn);return btn;
  };
  const draw=(x,y,f,cls='',scale=1)=>at(x,y,cls?motion(cls,card(f)):card(f),'scale('+scale+')');
  const stack=(x,y,color)=>at(x,y,shade(11,35,14)+[4,2,0].map(z=>draw(0,z,z?'blank':color)).join(''));
  const ping=x=>at(x,5,motion('pointer',p(ink,'M-6 -3H6L0 4Z')+p(gold,'M-4 -2H4L0 2Z')));
  const carOn=(x,y)=>at(x,y,shade(0,12,18)+car);
  const pocket=at(21,10,r(0,0,32,42,ink)+r(2,2,28,37,'#933143')+
    r(3,4,26,1,cream)+r(3,34,26,1,cream)+r(2,38,27,2,'#51172f')+
    at(16,19,p(cream,'M-10 -4L0 -13 10 -4V2H4V0L7 8H-7L-4 0V2H-10Z')+p('#e89b50','M-3 -3L0 -8 3 -3 0 0Z')));
  const road=(n,mark=-1,move=false)=>{
    const left=n===7?29:46,step=n===7?19:31;
    return Array.from({length:n},(_,i)=>{
      const back=draw(-8,0,'blue','',.8),x=left+i*step;
      return at(x,33,(mark===i?r(-10,-2,21,28,gold):'')+
        (move?'<g class="ju-mix" style="--ju-shift:'+(76-x)+'px;--ju-lift:'+(-5-i%3*4)+'px">'+back+'</g>':back));
    }).join('');
  };
  const parked=(n,idx)=> (n===7?29+idx*19:46+idx*31)-9;
  const cue=at(0,0,p('#ffdb91','M0 2h20v-3l8 5-8 5V6H0Z'));
  // Buttons also operate on tap/Enter. A drag is clamped to the front wheel's stop.
  function drive(el,n,idx){
    const end=parked(n,idx),start=19;
    svg(el,'向右推小红车，车轮会自己停住',road(n)+at(52,12,motion('pointer',cue))+
      '<g class="ju-car" transform="translate(19 18)">'+carOn(0,0)+'</g>');
    const btn=knob(el,'向右推小红车，或点一下让它出发',0,168);
    const vehicle=el.querySelector('.ju-car'),inkSvg=el.firstElementChild;
    btn.classList.add('ju-push');
    let offset=0,x=start,active=null,before=start;
    const where=e=>(e.clientX-inkSvg.getScreenCTM().e)/inkSvg.getScreenCTM().a;
    btn.onpointerdown=e=>{
      if(active!==null||e.button!==0)return;
      active=e.pointerId;btn.setPointerCapture(active);offset=where(e)-x;before=x;
    };
    btn.onpointermove=e=>{
      if(e.pointerId!==active)return;
      x=Math.round(Math.max(start,Math.min(end,where(e)-offset)));
      vehicle.setAttribute('transform','translate('+x+' 18)');
      btn.classList.toggle('ju-brake',x===end);
    };
    btn.onpointercancel=()=>{active=null;};
    btn.onpointerup=e=>{
      if(e.pointerId!==active)return;
      active=null;
      // A touch drag need not dispatch a click. If it does, the scene will
      // have changed already and the detached button cannot submit again.
      if(x>=end-3)setTimeout(()=>{if(btn.isConnected)btn.click();},100);
    };
    btn.onclick=e=>{
      if(e.detail&&Math.abs(x-before)>2&&x<end-3){e.stopPropagation();return;}
      btn.dataset.action=x>=end-3?'1':'0';
    };
  }
  async function littleCar(c){
    const pick=await c.choose('juan','来，选一张。记住它，千万别告诉我！',['左边','中间','右边'],'juPick');
    const face=faces[rand(faces.length)];
    await c.say('juan','看清了？让我转过去……你倒是快告诉我呀！','juFace:'+face+':'+pick);
    await c.say('juan','洗！洗！洗！我找来了一位比我还矮的助手。','juShuffle');
    for(const n of [7,3]){
      const i=n===7?3+rand(4):1+rand(2);
      if(n===3)await c.say('juan','哦？它记住了车位？那就只留三张，换一换位置。','juMix');
      const moved=await c.action('juan',n===7?'从左往右推它。对，就沿着这排牌走！':'再推一次。别帮它刹车！','juDrive:'+n+':'+i);
      await c.say('juan',n===7?'推不动了？我可没碰它！':'又停住了。翻开前轮指着的那张牌吧。','juStop:'+n+':'+i+':'+(moved?1:0));
    }
    await c.say('juan',title(face)+'！是你选的那张吧？','juFound:'+face);
    await c.say('juan','¡Chan, tatachán! 给这位司机来一段！','juBravo:'+face);
    c.earn('littleCar','会刹车的小红车','换了车位，前轮依然认得你选的牌。');
  }

  // Keep both choices inside the dialogue. A native select covers the entire
  // table on Android. The two steps share a dial and the usual answer button.
  function picker(container,fields){
    const choosingCard=fields.length===2;
    const [name,items,start]=fields[fields.length-1];
    const count=items.length,confirm=container.querySelector('[data-answer]');
    let index=start,suit=fields[0][2],prefix='',typedAt=0;
    const controls=document.createElement('div');
    controls.className='ju-picker '+(choosingCard?'ju-face':'ju-number');
    const step=(n,label,face)=>'<button type="button" data-step="'+n+'" aria-label="'+label+'">'+face+'</button>';
    const pip=s=>'<svg viewBox="5 9 11 12" aria-hidden="true" shape-rendering="crispEdges">'+card('A'+s)+'</svg>';
    const arrow='<svg viewBox="0 0 6 9" aria-hidden="true" shape-rendering="crispEdges">'+
      p('currentColor','M4 0h2v9H4V8H3V7H2V6H1V5H0V4H1V3H2V2H3V1H4Z')+'</svg>';
    const suitsBar=choosingCard?'<div class="ju-suits" role="group" aria-label="花色">'+
      suits.map((s,i)=>'<button type="button" data-suit="'+s+'" aria-label="'+names[i]+'">'+pip(s)+'</button>').join('')+'</div>':'';
    const dial='<span role="spinbutton" tabindex="0" aria-label="'+name+'" aria-valuemin="1" aria-valuemax="'+count+'"></span>';
    controls.innerHTML=suitsBar+'<div class="ju-steps">'+(choosingCard?
      step(-1,'上一个点数',arrow)+dial+step(1,'下一个点数',arrow):
      step(-10,'减十','−10')+step(-1,'减一','−')+dial+step(1,'加一','+')+step(10,'加十','+10'))+'</div>';
    container.insertBefore(controls,confirm);
    const display=controls.querySelector('[role=spinbutton]');
    const suitButtons=controls.querySelectorAll('[data-suit]');
    function render(){
      display.setAttribute('aria-valuenow',index+1);
      display.setAttribute('aria-valuetext',choosingCard?names[suit]+ranks[index]:items[index]);
      display.textContent=choosingCard?ranks[index]:index+1;
      if(choosingCard){
        display.classList.toggle('ju-red',suit%2===1);
        suitButtons.forEach((button,i)=>button.setAttribute('aria-pressed',i===suit));
      }
    }
    function move(n){
      // Skip by ten to a boundary, then cycle by one through all values.
      index=Math.abs(n)===1?(index+n+count)%count:Math.min(count-1,Math.max(0,index+n));
    }
    controls.onclick=e=>{
      e.stopPropagation();
      const button=e.target.closest('button');
      if(!button)return;
      prefix='';
      if(button.dataset.suit)suit=suits.indexOf(button.dataset.suit);
      else move(Number(button.dataset.step));
      render();
    };
    const focus=()=>display.focus({preventScroll:true});
    function keydown(e){
      if(e.metaKey||e.altKey||e.ctrlKey||!container.contains(e.target))return;
      const key=e.key.toUpperCase(),now=performance.now();
      if(key==='ENTER'||key===' '){
        if(e.repeat){e.preventDefault();return;}
        if(e.target===display){e.preventDefault();confirm.click();}
        return;
      }
      if(/^[0-9]$/.test(key)){
        const value=Number((now-typedAt<1200?prefix:'')+key);
        if(value>0&&value<=count)index=value-1;
        else if(key!=='0')index=Number(key)-1;
        prefix=(value>0&&value<=count&&value>=10)?'':key;
        typedAt=now;
      }else{
        prefix='';
        if(key==='ARROWLEFT'||key==='ARROWRIGHT')move(key==='ARROWLEFT'?-1:1);
        else if(key==='ARROWUP'||key==='ARROWDOWN'){
          if(choosingCard)suit=(suit+(key==='ARROWUP'?3:1))%4;
          else move(key==='ARROWUP'?10:-10);
        }else if(key==='HOME'||key==='END')index=key==='HOME'?0:count-1;
        else if(!choosingCard&&(key==='PAGEUP'||key==='PAGEDOWN'))move(key==='PAGEUP'?10:-10);
        else if(choosingCard&&suits.includes(key))suit=suits.indexOf(key);
        else if(choosingCard&&ranks.includes(key))index=ranks.indexOf(key);
        else return;
      }
      e.preventDefault();render();focus();
    }
    render();
    return {values:()=>choosingCard?[suit,index]:[index],focus,keydown};
  }

  async function acaan(c){
    await c.say('juan','红牌盒交给你保管。别还给我！就算是我求你也不行。','juBox');
    const [pos]=await c.select('juan','一到五十二，选个你喜欢的数字。',[['位置',faces.map((_,i)=>'第 '+(i+1)+' 张'),rand(52)]],'juBox');
    const n=pos+1;
    const [suit,rank]=await c.select('juan',n+'！好，从另一副里随便挑一张。',[
      ['花色',names,rand(4)],['点数',ranks,rand(13)]
    ],'juSecond:'+n);
    const face=ranks[rank]+suits[suit];
    await c.say('juan',title(face)+'？我最喜欢这张了！红牌盒还在你那儿吧？','juChosen:'+face+':'+n);
    if(pos)await c.say('juan','打开你保管的那副，跟我一起数。先数到 '+pos+'。','juCount:'+pos+':'+face);
    await c.action('juan',(pos?'停！':'第一张就到了！')+'第 '+n+' 张，'+title(face)+'。你自己翻，我不敢看。','juWait:'+n+':'+face);
    await c.say('juan','你要的牌，正好在你要的位置！','juResult:'+n+':'+face);
    await c.say('juan','¡Chan, tatachán! 谢谢，谢谢！','juBravo:'+face);
    c.earn('acaan','任意牌，任意位置','数字和牌都由你选，第一副牌从头到尾都在你手里。');
  }
  function countView(n,face,moving,turned){
    const badge=at(83,9,r(-14,-7,28,13,ink)+r(-13,-6,26,11,'#543552')+
      text(0,3,9,n,gold));
    // Hide every card already counted except the top one. Never show the
    // target until the player turns it. The last card has no stack underneath.
    let body=draw(17,15,face)+glint(41,13)+stack(66,19,'red');
    if(!moving&&n===52)body=draw(17,15,face)+glint(41,13)+draw(66,19,'red');
    if(moving){
      let run='';
      const beat=Math.min(.31,3.7/n);
      for(let i=0;i<n;i++){
        run+='<g class="ju-send" style="--ju-time:'+beat+'s;--ju-when:'+beat*i+'s">'+draw(66,19,'red')+'</g>';
        if(i<n-1)run+='<g class="ju-n" style="--ju-time:'+beat+'s;--ju-when:'+beat*i+'s">'+at(83,9,r(-14,-7,28,13,ink)+text(0,3,9,i+1,gold))+'</g>';
      }
      body+=badge+run;
    }else{
      if(n>1)body+=stack(119,19,'red');
      body+=badge;
      if(turned)body+=draw(66,19,face,'flip')+glint(62,23)+glint(94,43,true);
      else body+=glint(61,20);
    }
    return body;
  }
  // The chosen queen runs away twice, then escapes from under the packet.
  async function lady(c){
    await c.say('ascanio','牌也像人，有自己的脾气。这四张红牌都很安静。唯独黑桃皇后，坐不住。','asFive');
    await c.say('ascanio','请看好她。我让她一个人坐在右边。','asAside');
    await c.say('ascanio','剩下的，一、二、三、四。','asSpread');
    await c.say('ascanio','咦？女士，您怎么又回来了？','asBack');
    await c.action('ascanio','劳驾，替我翻开右边那张。','asPoint');
    await c.say('ascanio','红桃三。看来她找人替她坐了一会儿。','asSwitch');
    await c.say('ascanio','这次让她坐在最下面。上面四位，请压紧些。','asTrap');
    await c.action('ascanio','请按一下牌叠。轻一点，别惊动她。','asPress');
    await c.say('ascanio','我知道皇后在哪儿了。至少，我知道她不在哪儿。','asEscape');
    await c.say('ascanio','……失陪。我的右胳膊底下有点痒。','asSleeve');
    await c.say('narrator','他略显懊恼，把皇后推到两对红牌正中。停了一会儿，抬眼看着你，笑了。','asBow');
    c.earn('lady','坐不住的皇后','他从右臂下找回皇后，送她回到两对红牌正中。');
  }
  const redFour=['3H','5D','7H','9D'];
  const hand=(faces,y=12,cls='')=>faces.map((f,i)=>draw(11+i*26,y,f,cls,1.12)).join('');
  const row=cls=>hand(redFour,12,cls);
  const queen='QS';
  const escaped=()=>hand([queen,...redFour.slice(1)]);
  const handAndCard=at(1,8,spread(),'scale(1.01)');
  function showLady(el,key){
    const side=draw(130,13,'blue','',1.12);
    switch(key){
      case 'asFive':svg(el,'四张红色点数牌和一张黑桃皇后',row()+draw(130,12,queen,'',1.12)+glint(155,13));break;
      case 'asAside':svg(el,'皇后面朝下移到右边',hand(Array(4).fill('blue'),12,'flip')+draw(130,13,'blue','flip',1.12)+glint(156,13));break;
      case 'asSpread':svg(el,'Ascanio Spread，四张蓝背横向错开，皇后留在右边',handAndCard+side);break;
      case 'asBack':svg(el,'左边的四张牌中出现了黑桃皇后',hand([queen,...redFour.slice(1)],12,'flip')+side+glint(9,13));break;
      case 'asPoint':svg(el,'点右边扣住的牌',escaped()+side+ping(142));knob(el,'翻开右边的牌',121,42);break;
      case 'asSwitch':svg(el,'单独放下的牌是红桃三',escaped()+draw(130,13,'3H','flip',1.12)+glint(155,15));break;
      case 'asTrap':
        svg(el,'四张红牌依次叠在皇后上方',draw(73,18,queen)+redFour.map((face,i)=>
          '<g class="as-close" style="--from:'+([56,-36,-10,16][i])+'px;--delay:'+(i*.21)+'s">'+
          draw(73,14-i*2,face)+'</g>').join(''));break;
      case 'asPress':svg(el,'按住四位同伴',stack(73,15,'blue')+ping(84));knob(el,'按一下牌叠',60,48);break;
      case 'asEscape':case 'asSleeve':
        svg(el,'桌上只剩四张红牌',at(22,0,redFour.map((face,i)=>at(9+i*28,13,
          '<g class="'+(key==='asEscape'?'as-open':'')+'" style="--from:'+(42-i*28)+'px">'+card(face)+'</g>')).join('')));
        if(key==='asSleeve'){
          el.setAttribute('aria-label','黑桃皇后从 Ascanio 右臂下出现，桌面剩四张红牌');
          el.insertAdjacentHTML('beforeend','<span class="as-lady"><svg viewBox="0 0 21 30" aria-hidden="true">'+card(queen)+'</svg></span>');
        }
        break;
      case 'asBow':svg(el,'皇后回到桌上，四红一黑',['3H','5D',queen,'7H','9D'].map((f,i)=>draw(6+i*33,i===2?17:10,f,i===2?'deal':'',1.12)).join('')+glint(98,14));break;
      default:return false;
    }
    return true;
  }

  async function four(c){
    const say=(line,step)=>c.say('ascanio',line,'asPair'+step);
    const tap=(line,step)=>c.action('ascanio',line,'asPair'+step);
    await say('两张红牌，两张黑牌。牌盒是空的。把它合起来，给我们当一张小桌子。','Start');
    await say('黑的在上面。没洗，也没切。我从底下拿走两张红的，放在盒盖上。','Red');
    await tap('红桃 9 在这里。请在牌盒上，轻轻敲一下。','First');
    await say('黑的到了盒上。红的……在我手里。','BlackBox');
    await say('我来解释。盒子什么也没做。放一张黑牌，像这样一敲……','Single');
    await say('它就变红了。','SingleRed');
    await say('看仔细。我让你瞧见一张红牌，放下去的，却是紧挨着的黑牌。第二张也一样。','Explain');
    await tap('现在你知道了，放下去的是两张黑的。可真正要紧的，是你敲的这一下。','Second');
    await say('咦，盒上的两张都是红的。两张黑的，留在了我手里。','RedBox');
    await say('你大概要问，为什么偏要从底下拿？这一次就从最上面，直接拿两张黑的。','Direct');
    await tap('两张黑的放在盒顶。瞧，我手里的还是两张红的。请再敲一下。','Last');
    await say('刚才还在手里的两张红牌……变黑了。','Hands');
    await say('两张红的呢？就在这儿。','Final');
    c.earn('vernonFour','我给戴弗农演过的魔术','牌盒只是一个小台子，轻轻一敲，两对牌就交换了位置。');
  }
  async function knives(c){
    const say=(line,step)=>c.say('ascanio',line,'asKnife'+step);
    await say('这把白色的小折刀，我想让它消失。请先记住它的颜色。',0);
    await say('好，白色不见了。刀倒是还在。',1);
    await say('你不信它原来是白色的？正巧，我还有一把白的。',2);
    await say('请看右边，刚拿出来的这一把。白色又不见了。',3);
    await say('这回你一直看着右边。左边那把绿色的呢？',4);
    await say('瞧，白的又回来了。可是，红的到哪儿去了？',5);
    await say('原来躲在袖口。现在该收起来了。',6);
    await c.action('ascanio','替我碰一下这只手。轻一点。','asKnife7');
    await say('……小心，别让它们滚下桌子。',8);
    c.earn('knives','变色小刀','红刀从袖口钻了出来。摊开手，桌上落满了迷你小刀。');
  }
  function pairs(el,step){
    const red=['9H','10D'],black=['8S','10C'],down=['blue','blue'];
    const map={
      Start:[[],[...red,...black]],Red:[red,down],First:[down,down],BlackBox:[black,red],
      Single:[['8S'],['blue','blue','blue']],SingleRed:[['9H'],['blue','blue','blue']],
      Explain:[black,down],Second:[down,down],RedBox:[red,black],Direct:[black,red],
      Last:[down,red],Hands:[down,black],Final:[red,black]
    };
    const [on,hand]=map[step],wait=['First','Second','Last'].includes(step);
    const rowAt=(cards,center,offset)=>cards.map((f,i)=>draw(center-12+(i-(cards.length-1)/2)*offset,12,f,wait?'deal':'flip',1.12)).join('');
    const table=r(8,6,65,45,ink)+r(10,8,61,40,'#9a3536')+r(12,9,57,37,gold)+r(13,10,55,35,'#9f3840')+text(40,32,10,'✦',gold);
    svg(el,'盒上 '+(on.map(titleOrBack).join('、')||'空')+'，手中 '+hand.map(titleOrBack).join('、'),
      table+rowAt(on,40,26)+rowAt(hand,119,hand.length===4?17:26)+text(40,59,7,'盒顶',cream)+text(119,59,7,'手中',cream)+(wait?ping(40):''));
    if(wait)knob(el,'轻敲盒顶',5,70);
    function titleOrBack(f){return f==='blue'?'暗牌':title(f);}
  }
  function knifeArt(el,i){
    const palette=['#fff5d6','#4cd383','#fe4c43','#ffce27','#58caff','#c07aff'];
    function knife(x,y,n,angle,scale=1){
      return at(x,y,r(-26,-6,52,13,ink)+r(-23,-8,46,17,ink)+r(-24,-4,48,10,'#b7b9c5')+
        r(-21,-6,42,13,palette[n])+r(-16,-4,32,2,'#ffffff80')+r(-19,0,3,3,ink)+r(16,0,3,3,ink)+r(-8,5,16,1,'#612a2a'),
        'rotate('+angle+') scale('+scale+')');
    }
    const states=[[0],[1],[1,0],[1,2],[3,2],[3,0],[3,0,2],[],[]];
    let body=states[i].map((n,j,list)=>{
      const sleeve=i===6&&j===2,x=list.length===1?84:list.length===2?49+70*j:28+j*55;
      return (sleeve?r(128,0,32,19,ink)+r(130,0,28,15,'#855c56')+r(130,14,28,4,cream):'')+
        motion('deal',knife(x,sleeve?22:34,n,sleeve?-65:j?9:-9,list.length===3?.85:1));
    }).join('');
    if(i===7)body=at(84,30,p(ink,'M-30 -10H-15V-16H14V-11H23V-5H29V13H20V18H-16V12H-30Z')+r(-28,-8,36,18,'#eaa672')+r(-13,-14,25,17,'#ffce91')+r(-12,-9,33,24,'#ffc08c')+r(15,-3,12,13,'#e29666')+[-9,0,9].map(x=>r(x,4,2,11,'#bf6748')).join(''))+ping(84);
    if(i===8)body=Array.from({length:21},(_,j)=>'<g class="knife-fall" style="--delay:'+j*32+'ms">'+knife(14+j%7*23,11+Math.floor(j/7)*18+(j%3-1)*3,j%6,j*63%126-57,.36)+'</g>').join('')+glint(32,21)+glint(127,39,true);
    svg(el,i===7?'握起的手':i===8?'满桌彩色迷你折刀':states[i].map(n=>'白绿红黄'[n]+'色折刀').join('、'),body);
    if(i===7)knob(el,'轻碰手心',48,73);
  }

  function show(el,key){
    if(key.startsWith('asPair')){pairs(el,key.slice(6));return true;}
    if(key.startsWith('asKnife')){knifeArt(el,+key.slice(7));return true;}
    if(key.startsWith('as'))return showLady(el,key);
    if(!key.startsWith('ju'))return false;
    const [phase,a,b,d]=key.split(':');
    const sample=[19,70,121];
    switch(phase){
      case 'juCar':svg(el,'一辆小红车和一副蓝背牌',stack(109,10,'blue')+at(55,29,motion('drive',carOn(0,0)),'scale(1.6)')+glint(92,25));break;
      case 'juPick':
        svg(el,'请选一张牌',sample.map(x=>draw(x,10,'blue','',1.32)).join(''));
        sample.forEach((x,i)=>knob(el,'选第 '+(i+1)+' 张牌',x-4,37,i));break;
      case 'juFace':
        svg(el,'选中'+title(a),sample.map((x,i)=>draw(x,10,i===+b?a:'blue',i===+b?'flip':'',1.32)).join(''));break;
      case 'juShuffle':case 'juMix':
        svg(el,'把牌的位置打乱',road(phase==='juMix'?3:7,-1,true)+carOn(19,18));break;
      case 'juDrive':drive(el,+a,+b);break;
      case 'juStop':{
        const end=parked(+a,+b);
        svg(el,'小红车刹住了，前轮指着一张牌',road(+a,+b)+
          '<g class="ju-stopped" style="--start:'+((+d===1?0:19-end))+'px">'+carOn(end,18)+
          at(end+21,9,p(gold,'M0 1l4 -4 2 1-4 4ZM1 4H8V6H1Z'))+'</g>');
        break;
      }
      case 'juFound':svg(el,'小红车找到了'+title(a),carOn(54,31)+draw(96,7,a,'flip',1.5)+glint(131,11)+glint(90,38,true));break;
      case 'juBox':svg(el,'交给你保管的红牌盒，旁边还有一副蓝背牌',pocket+stack(103,11,'blue')+glint(56,10));break;
      case 'juSecond':svg(el,'红牌盒暂存，另选一张牌',pocket+text(74,35,14,a,gold)+[0,1,2,3].map(i=>draw(94+i*13,13,'blue')).join(''));break;
      case 'juChosen':svg(el,'第 '+b+' 张，'+title(a),pocket+text(79,36,14,b,gold)+draw(109,9,a,'flip',1.4));break;
      case 'juCount':case 'juWait':case 'juResult':{
        const turn=phase==='juResult',moving=phase==='juCount';
        svg(el,(moving?'数到第 '+a+' 张':turn?'第 '+a+' 张正是'+title(b):'请翻开第 '+a+' 张'),
          countView(+a,b,moving,turn));
        if(!turn&&!moving)knob(el,'翻开第 '+a+' 张',53,48);
        break;
      }
      case 'juBravo':{
        svg(el,'Juan 拉起空气小提琴，庆祝找到'+title(a),draw(72,11,a,'',1.25)+glint(57,38)+glint(110,14,true));
        break;
      }
      default:return false;
    }
    return true;
  }
  return {show,littleCar,acaan,lady,picker,four,knives};
})();
// Four complete poses from the same sheet. Register each at the collar so that
// only the hand-drawn motion changes between the different parts of the stroke.
window.JuanCurtain=(()=>{
  let sheet;
  const poses=[
    [0,0,337,21], [627,0,326,17],
    [0,627,345,22], [627,627,330,25]
  ];
  // Brief passing poses between the two longer extremes of each stroke.
  const beats=[[0,0],[230,1],[440,0],[560,2],[790,0],[940,1],
    [1150,0],[1280,2],[1500,0],[1630,3]];
  return host=>{
    const portrait=host.querySelector('.v-cel');
    if(!portrait||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    if(!sheet){
      sheet=new Image();
      sheet.src='assets/visitors/juan-salute.png';
    }
    sheet.decode().then(()=>{
      if(!host.isConnected||!host.contains(portrait)||!host.closest('[data-trick^="juBravo"]')||
         host.querySelector('.juan-finale'))return;
      const canvas=document.createElement('canvas');
      canvas.className='juan-finale';
      canvas.width=564;canvas.height=520;
      const g=canvas.getContext('2d');
      if(!g)return;
      const start=performance.now();
      let last=-1;
      function tick(now){
        if(!canvas.isConnected)return;
        const ms=now-start;
        let index=0;
        for(const [at,pose] of beats)if(ms>=at)index=pose;
        if(index!==last){
          const [sx,sy,cx,top]=poses[index];
          const scale=1.04;
          const y=[15,7,16,24][index];
          g.clearRect(0,0,canvas.width,canvas.height);
          g.drawImage(sheet,sx,sy,627,627,Math.round(289-cx*scale),Math.round(y-top*scale),652,652);
          last=index;
        }
        if(ms<beats[beats.length-1][0])requestAnimationFrame(tick);
      }
      host.prepend(canvas);
      tick(start);
    }).catch(()=>{sheet=null;});
  };
})();

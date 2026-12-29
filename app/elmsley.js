'use strict';
// Elmsley's two packet tricks. Each cue describes the cards left on the
// table. The old faces only participate in the transition to that picture.
window.ElmsleyActs=(()=>{
  const {at,card,shade,r,p,text,glint,motion}=TableArt;
  const ink='#31182c',gold='#ffba3f',cream='#fff6db',red='#d22c42',teal='#13848c';
  const corner=text(4.4,7.5,6.5,'J',red);
  const joker=card('blank')+corner+at(21,30,corner,'rotate(180)')+
    // Jester's cap, bells, cheek paint and diamond collar.
    p(ink,'M2 10h1V9h4V7h1V5h1V4h3v1h1v2h1v2h4v1h1v4h-3v4h-1v2h-2v1h3v2h-2v2h-2v1H9v-1H7v-2H5v-2h3v-1H6v-2H5v-4H2Z')+
    p(red,'M3 10h4v1h3v3H6v-2H3ZM11 11h2v-1h5v2h-3v2h-4Z')+
    p(teal,'M8 10V8h1V6h1V5h1v1h1v2h1v2h-2v3h-1v-3Z')+
    r(10,3,2,2,gold)+r(2,12,2,2,gold)+r(17,12,2,2,gold)+r(6,13,9,1,gold)+
    r(6,14,9,4,'#ffcf93')+r(7,18,7,1,'#ffcf93')+r(8,19,5,1,'#ffcf93')+
    r(8,15,1,2,ink)+r(12,15,1,2,ink)+r(6,17,2,1,red)+r(13,17,2,1,red)+r(9,18,3,1,red)+
    r(6,21,3,1,teal)+r(12,21,3,1,red)+r(8,22,5,2,teal)+r(10,22,2,2,gold);

  // The motifs remain distinct at the size of a playing card on a phone.
  function back(dark,light,emblem){
    const trim=r(4,4,3,1,cream)+r(4,5,1,2,cream)+r(14,4,3,1,cream)+r(16,5,1,2,cream)+
      r(9,5,3,1,cream)+r(10,4,1,3,cream);
    return card('blank')+r(2,2,17,26,dark)+r(3,3,15,24,light)+trim+at(21,30,trim,'rotate(180)')+emblem;
  }
  const diamond=p(cream,'M10 8h1v2h1v2h2v2h2v2h-2v2h-2v2h-1v2h-1v-2H9v-2H7v-2H5v-2h2v-2h2v-2h1Z');
  const wheel=x=>at(x,17,p(cream,'M-2 -3h4v1h1v4H2v1h-4V2h-1v-4h1ZM-2 -2V2H2V-2Z'));
  const faces={
    blank:card('blank'),joker,
    blue:back('#272962','#4267ac',diamond+r(9,13,3,4,'#305094')),
    red:back('#921c3e',red,diamond+r(9,13,3,4,'#a52240')),
    green:back('#115248','#148755',diamond+r(9,13,3,4,'#087046')),
    flower:back('#652f70','#9c4d89',
      p('#ffc2cf','M9 9h3v1h1v2h2v-1h2v4h-2v2h1v3h-3v-1h-1v2H9v-2H8v1H5v-3h1v-2H4v-4h2v1h2v-2h1Z')+
      r(8,13,5,4,'#ac3646')+r(9,13,3,4,gold)+r(8,14,5,2,gold)+r(9,14,2,1,cream)),
    bike:back('#732c22','#c34c21',wheel(7)+wheel(14)+
      '<path d="M7 17L9 13H13L10 17H7M10 17L8 11M14 17L12 10H15" fill="none" stroke="'+gold+'"/>'+
      r(6,11,4,1,cream)+r(12,9,4,1,cream)),
    elephant:back('#242044','#47416c',
      p('#c5d5fa','M6 11h3v-1h4V9h3v2h1v9h-3v-1h-1v-2h2v-4h-1v3h-2v4h-2v-3H8v3H5v-6H4v-2h2Z')+
      r(8,11,4,4,'#899dcc')+r(13,11,1,2,ink)+r(13,14,2,1,cream))
  };
  const scenes=new Map(),positions=['第一张','第二张','第三张','第四张'];
  const side=(face,inverted)=>inverted?at(21,30,faces[face],'rotate(180)'):faces[face];
  const group=(cls,body,style='')=>'<g class="ae-'+cls+'" style="'+style+'">'+body+'</g>';
  const pointer=motion('pointer',p(ink,'M-5 0H5v2H3v2H1v2h-2V4h-2V2h-2Z')+
    p(gold,'M-4 1H4v1H2v1H1v1h-2V3h-1V2h-2Z'));
  function scene(key,label,n,draw){
    scenes.set('ae'+key,{label,n,draw});
  }
  function show(figure,key){
    const cue=scenes.get(key);
    if(!cue)return false;
    const gap=cue.n===4?29:24;
    let html='',buttons='';
    for(let i=0;i<cue.n;i++){
      const {face,from,effect='flip',ms=0,tap,value=0,spark,reversed,wasReversed,move}=cue.draw(i);
      const x=63+(i-(cue.n-1)/2)*gap;
      let tile=side(face,reversed);
      if(from){
        tile=group(effect,group('before',side(from,wasReversed))+group('after',tile),'--ae-wait:'+ms+'ms');
      }
      if(move)tile=group(move,tile,'--ae-x:'+(63-x)+'px;--ae-i:'+i);
      html+=at(x,9,shade(0,30,10)+at(-10.5,0,'<g data-ae-card="'+face+'">'+tile+'</g>'));
      if(spark)html+=group('shine',glint(x-10,11)+glint(x+9,36,true),'--ae-wait:'+(ms+250)+'ms');
      if(tap){
        html+=at(x,1,pointer);
        buttons+='<button type="button" data-action="'+value+'" aria-label="'+tap+
          '" style="left:'+x*100/126+'%;width:'+(gap-1)*100/126+'%"></button>';
      }
    }
    figure.classList.add('ae-packet');
    figure.setAttribute('role',buttons?'group':'img');
    figure.setAttribute('aria-label',cue.label);
    figure.innerHTML='<svg viewBox="0 0 126 46" shape-rendering="crispEdges" aria-hidden="true">'+html+'</svg>'+buttons;
    return true;
  }

  // Four Card Trick. A guess changes the reveal and where the Joker ends up.
  const initial=i=>i===2?'joker':'blank';
  scene('Four','四张蓝背牌',4,()=>({face:'blue'}));
  scene('FourCount','从左到右，数出四张蓝背牌',4,()=>({face:'blue',move:'deal'}));
  scene('FourBlank','翻开四张，全是空白',4,i=>({face:'blank',from:'blue',ms:i*110}));
  scene('FourJoker','第三张印出了一位 Joker',4,i=>({face:initial(i),from:i===2?'blank':'',effect:'flash',spark:i===2}));
  scene('FourHide','四张牌翻面，收拢再摊开',4,i=>({face:'blue',from:initial(i),ms:i*55,move:'gather'}));
  scene('FourPick','从左到右，挑出你认为是 Joker 的那张',4,i=>({face:'blue',tap:positions[i],value:i}));
  for(let n=0;n<4;n++){
    // Leave both the original third position and the guess blank at first.
    const first=[1,3,0,1][n],last=n;
    scene('FourGuess'+n,positions[n]+'是空白，Joker 在'+positions[first],4,i=>({
      face:i===first?'joker':'blank',from:'blue',ms:i===n?0:i===first?860:460,spark:i===first
    }));
    scene('FourGone'+n,'四张牌又都是空白',4,i=>({face:'blank',from:i===first?'joker':'',effect:'flash'}));
    scene('FourBack'+n,'Joker 在'+positions[last]+'上重新出现',4,i=>({
      face:i===last?'joker':'blank',from:i===last?'blank':'',effect:'flash',spark:i===last
    }));
    scene('FourMark'+n,'翻过 Joker 看看记号',4,i=>({
      face:i===last?'joker':'blue',from:i===last?'':'blank',tap:i===last?'翻过 Joker':''
    }));
    scene('FourEnd'+n,'三张蓝背，只有 Joker 的背面是红色的',4,i=>({
      face:i===last?'red':'blue',from:i===last?'joker':'',spark:i===last
    }));
  }
  async function four(c){
    await c.say('elmsley','刚才我数了四张牌。可是，你真的看见了四张不同的牌吗？','aeFour');
    await c.say('elmsley','一、二、三、四。背面都是蓝色的。','aeFourCount');
    await c.say('elmsley','至于正面……印刷厂似乎忘了一件事情。','aeFourBlank');
    await c.say('elmsley','不过，只要轻轻弹一下……请你盯着这位先生。','aeFourJoker');
    await c.say('elmsley','我把四张牌收起来，再摊开。','aeFourHide');
    const n=await c.choose('elmsley','你说，Joker 现在在哪儿？',positions,'aeFourPick');
    await c.say('elmsley',positions[n]+'？非常合理。我也是这么认为的。','aeFourGuess'+n);
    await c.say('elmsley','看来我们两个都错了。','aeFourGuess'+n);
    await c.say('elmsley','这次让他脸朝上，免得……咦？','aeFourGone'+n);
    await c.say('elmsley',positions[n]+'！看来你猜对了，只是猜早了些。','aeFourBack'+n);
    await c.action('elmsley','要找到他很简单。我在他背面做了一点小记号。你翻过来看看。','aeFourMark'+n);
    await c.say('elmsley','……可能稍微明显了一点。','aeFourEnd'+n);
    c.earn('fourCard','一张做了记号的 Joker','四张牌的魔术。Joker 换了好几次位置。翻过他，才知道那个小记号有整张牌那么大。');
  }

  // Dazzle. Reverse a new Joker in the middle. The change ripples outward
  // across the four backs. The last turn exposes all five other sides.
  scene('Dazzle','五张 Joker 并排亮相',5,()=>({face:'joker'}));
  scene('DazzleBlue','五张牌的背面都是蓝色',5,i=>({face:'blue',from:'joker',ms:i*75}));
  const changes=[
    ['Red','红色','请把中间这张红背 Joker 翻过来。','可惜，这个魔术太长了。今天恐怕没时间表演。'],
    ['Green','绿色','这个倒是短。劳驾，再翻一下。','不过，结束得太快了，实在不值得表演。'],
    ['Flower','花朵','','印着花的这个太简单了，我已经不怎么喜欢它了。'],
    ['Bike','自行车','','印着自行车的这个又太难了。我不会。'],
    ['Elephant','大象','','这个非常少见。甚至连我也不知道它是怎么做到的。'],
    ['Joker','Joker','所以，今天我决定给你看一个全新的魔术。请翻中间这张。','嗯……连背面也都是 Joker 了。']
  ];
  for(const [index,[name,design,ask]] of changes.entries()){
    const next=name.toLowerCase(),old=index?changes[index-1][0].toLowerCase():'blue';
    if(ask)scene('Dazzle'+name+'Tap','翻过中间的'+design+'牌',5,i=>i===2?
      {face:next,tap:'翻过中间的'+design+'牌',move:'insert'}:{face:old});
    scene('Dazzle'+name,'中间一张翻面，其余牌背都变成了'+design,5,i=>{
      const ms=ask?0:440;
      return i===2?{face:'joker',from:next,ms,move:ask?'':'insert',reversed:next==='joker'}:
        {face:next,from:old,ms:ms+Math.abs(i-2)*240,effect:'flash',spark:i===0||i===4};
    });
  }
  scene('DazzleTurn','翻过五张 Joker，看看另一面',5,i=>({face:'joker',reversed:i===2,tap:'一起翻过五张牌'}));
  scene('DazzleEnd','五张牌，两面全都是 Joker',5,i=>({
    face:'joker',from:'joker',wasReversed:i===2,reversed:i!==2,ms:i*110,spark:i===4
  }));
  async function dazzle(c){
    await c.say('elmsley','我喜欢用 Joker 来表演这个魔术，因为点数并不重要。','aeDazzle');
    await c.say('elmsley','重要的是背面。你看，五张都是蓝的。','aeDazzleBlue');
    for(const [name,,ask,line] of changes){
      if(ask)await c.action('elmsley',ask,'aeDazzle'+name+'Tap');
      await c.say('elmsley',line,'aeDazzle'+name);
    }
    await c.action('elmsley','能帮我把这五张牌再翻过来吗？','aeDazzleTurn');
    await c.say('elmsley','……嗯，现在我也分不清哪面是背面了。','aeDazzleEnd');
    c.earn('dazzle','没有背面的扑克牌','Dazzle。中间的 Joker 一翻身，其他牌的背面全跟着变。最后五张牌，两面都是 Joker。');
  }
  return {show,four,dazzle};
})();

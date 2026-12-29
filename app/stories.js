'use strict';

// 小屋对白结合公开演出、理论和轶事改写。出处及改编说明见 offline/访客对白参考.md。
window.VisitorStories=(()=>{
  const late=c=>c.hour>=22 || c.hour<5;
  const pick=(c,lines)=>lines[(c.count-1)%lines.length];
  const number=(c,key)=>Math.max(0,Number(c.read(key))||0);
  const tell=(c,text,prop)=>c.say('narrator',text,prop);

  // Old souvenirs remain in backups, but discontinued scenes never surface.
  const retired=new Set(['driver','violin','clock','car','brackets','copyist','lastRow','bothPackets','drawing','bookTest','deal','switch']);
  const replays=Object.freeze({cups:'vernon',triumph:'vernon',rings:'vernon',
    aces:'marlo',tilt:'marlo',dribble:'marlo',littleCar:'juan',acaan:'juan',
    packet:'max',positive:'max',kurotsuke:'max',lady:'ascanio',crumbs:'rene',water:'rene',
    fourCard:'elmsley',dazzle:'elmsley',palms:'elmsley'});
  const available=(key,flags)=>key!=='kurotsuke'||!flags.scarfUpstairs;
  const random=items=>items[Math.floor(Math.random()*items.length)];

  // Short visits have their own shuffle bag. Neither a detour to a prop nor
  // replaying a memory consumes a visit, and the next story survives a reload.
  async function encounter(c,id,scenes,preferred){
    const key='encounters_'+id,history=c.read(key)||{};
    const options=scenes.filter(Boolean);
    if(c.replay){
      const item=options.find(s=>s[0]===c.replay);
      if(item&&replays[c.replay]===id)await item[3](c);
      return;
    }
    const used=Array.isArray(history.used)?history.used:[];
    const streak=Number(history.streak)||0;
    const brief=c.count>1&&history.last!=='chat'&&(streak>=2||Math.random()<.5);
    if(brief){
      c.flag(key,{...history,last:'chat',streak:0});
      return CottageChats.speak(c,id);
    }
    const previous=history.story||history.last;
    let pool=options.filter(([k])=>!used.includes(k));
    const reset=!pool.length;
    if(reset)pool=options.filter(([k])=>k!==previous);
    if(!pool.length)pool=options;
    const unseen=pool.filter(([k])=>!c.has(k));
    const acts=unseen.filter(([k])=>replays[k]);
    const [event,prompt,action,play,prop]=pool.find(([k])=>k===preferred)||
      random(acts.length?acts:unseen.length?unseen:pool);
    c.flag(key,{last:event,story:event,streak:streak+1,used:reset?[event]:[...used,event]});
    // A quiet observation needs no "watch / leave" prompt.
    if(!play)return c.say(id,prompt,prop);
    if(event==='rings')return play(c);
    if(await c.choose(id,prompt,[action,'先离开'],prop)===0)await play(c);
  }

  // Vernon
  async function cups(c){
    const first=await c.choose('vernon','这三只杯子，你选一个。',['左边','中间','右边'],'cupsPick');
    const right=first===1?
      await c.choose('vernon','中间？好，我就从中间拿一颗出来。你选左边还是右边？我把它变进去。',['左边','右边'],'cupsMiddle')===1:
      first===2;
    const side=right?'右边':'左边',reveal=right?'cupsRight':'cupsLeft';
    await c.say('vernon',(first===1?'来，轻轻一捏……':'我从中间拿一颗……')+'往'+side+'一扔！',right?'cupsTakeR':'cupsTakeL');
    await c.say('vernon','刚才这里有几颗？一颗。现在呢？',reveal);
    c.flag('lastCup',right?2:0);
    c.earn('cups','听话的红球','从中间隔空一捏，你选的那只铜杯下面就有了两颗球。');
    if(await c.choose('vernon','两颗，正好一对。还想再看一次吗？',['再看一眼','问问诀窍'],reveal)===1){
      await c.say('vernon','Be natural. 你刚才伸手指杯子的时候，练过怎么伸手吗？',reveal);
      c.earn('natural','Be natural','指一只杯子，记住那一刻的自然。');
    }else{
      await c.say('vernon','三只杯子，三颗球，一根魔杖，加上我满嘴的废话。咱们弄简单点。',reveal);
    }
    await c.say('vernon','就看左边这只吧。你说，杯子底下有几颗？','cupReset');
    await c.say('vernon','一颗。……挺大的一颗。','fruit');
    c.earn('lemons','酒保的柠檬','三只铜杯依次揭开，每只下面都藏着一颗柠檬。');
    await c.say('fox','咦？我放在吧台上的三颗柠檬怎么不见了？','fruit');
  }

  async function signedAce(c){
    await tell(c,'一张签着 H.H. 的梅花 A，被插在第二张。','hhSecond');
    const answer=await c.choose('vernon','胡迪尼当年也盯着这张牌。想先看哪张？',['第一张','第二张'],'hhSecond');
    await tell(c,answer===0?'最上面就是 H.H. 签过的梅花 A。':'第二张是方块九。第一张才是 H.H. 签过的梅花 A。','hh');
    if(await c.choose('vernon','你跟他问了同一个问题。',['再来一次？','他也没看懂？'],'hh')===0){
      await tell(c,'你亲手把梅花 A 放回第二张。最上面那两个字母又回来了。','hh');
      await c.say('vernon','他也是这么说的。','hh');
    }else await c.say('vernon','他一直要求再来一次。我喜欢这样的观众。','hh');
    c.earn('hh','两个字母','胡迪尼签过的梅花 A 一再回到牌顶。');
  }

  async function silhouette(c){
    const which=await c.choose('vernon','借我一个侧影。剪刀已经磨好了。',['酒保的尖耳朵','一对长耳朵','那缕烟'],'scissors');
    if(which===0){
      await tell(c,'两只尖耳朵之间，多了一只小酒杯。把黑纸对着灯，杯里立刻盛满了金光。','scissorsFox');
      await c.say('fox','这杯算我请的！');
      c.earn('foxPortrait','杯中灯','Vernon 给小狐狸剪了一杯金色的光。');
    }else if(which===1){
      await c.say('rabbit','教授，我只动了一下耳朵。你怎么剪出三只兔子了？','scissorsRabbit');
      await c.say('vernon','你数数桌上的杯子。','cups');
    }else{
      await tell(c,'黑纸上只留了一道弯弯的缝。旁边的小标签写着「Marlo 刚走」。','scissorsSmoke');
      if(c.here('marlo')) await c.say('marlo','谁说的？我还在想第二种剪法。');
    }
    c.earn('scissors','剪影摊','小小一张黑纸，留下了酒馆里的客人。');
  }

  async function natural(c){
    const prop=c.recent('rehearsal')||c.recent('bar')?'note':'cards';
    const what=await c.choose('vernon','刚才那段，哪只手最忙？',['拿牌的手','另一只手','两只手都忙'],prop);
    const words=['先拿起这张杯垫。再拿起牌。你刚才换了一种拿法，为什么？',
      '拿牌那只手忙的时候，另一只手可以好好歇一会儿。','请你替我递一下咖啡。看，一只手就够了。'];
    await c.say('vernon',words[what],prop);
    await c.say('vernon','Be natural and be yourself.');
    c.earn('natural','Be natural','指一只杯子，记住那一刻的自然。');
  }

  async function young(c){
    if(c.speaker==='marlo') await c.say('vernon','这位年轻人，真有才华。');
    const me=await c.choose('rabbit','他在夸谁？',['当然是我','你吗？','叼雪茄的那位']);
    await c.say('vernon',me===2?'眼力不错！是这位来自芝加哥的年轻人。':'我说的是那边叼雪茄的年轻人。');
    await c.say('marlo','年轻人，麻烦帮另一位年轻人续杯咖啡。','coffee');
    c.earn('young','有才华的年轻人','Vernon 和 Marlo 在吧台见面了。');
  }

  async function twoWays(c){
    await c.say('marlo','把这张牌翻过来，我有十三种办法。','cards');
    await c.say('vernon','为什么要翻它？','cards');
    await c.say('marlo','……这题留到第二杯咖啡。','coffee');
    c.earn('whyTurn','第十四个问题','Marlo 数完了方法，教授问起了理由。');
  }

  function vernon(c){
    const preferred=c.count===1?'cups':c.recent('rehearsal')&&!c.has('triumph')?'triumph':'';
    return encounter(c,'vernon',[
      ['cups','坐近一点。三只杯子，每只底下各有一颗红球。看清楚了？','选一只杯子',cups,'cups'],
      ['triumph','有位先生嫌我洗得不够乱。你瞧瞧，他是怎么洗的。','挑一张牌',VernonActs.triumph,'dvDeck'],
      ['rings',null,null,VernonActs.rings],
      c.here('marlo')&&['young','瞧瞧，这儿有个很有潜力的年轻人。','您说的是谁？',young],
      ['natural','你刚才伸手的样子很好。拿了牌，还能这么自然吗？','试给教授看',natural,'cards'],
      ['scissors','借我半分钟。坐着别动，尤其是耳朵。','让他剪个影子',silhouette,'scissors'],
      ['hh','这张牌上有两个字母。签名的人，非让我再做一遍。','凑近看一眼',signedAce,'hhSecond'],
      c.here('marlo')&&['whyTurn','听，那边又数到十三了。猜猜他在数什么？','听他们聊两句',twoWays]
    ],preferred);
  }

  // Marlo
  async function coffee(c){
    const next=await c.choose('marlo','第一杯已经凉了。你猜我在等什么？',['续一杯','等一个新方法'],'coldCoffee');
    if(next===1) await c.say('marlo','新方法已经有了，咖啡倒是还没来。','cards');
    await c.say('fox','第二杯热咖啡来了！','coffee');
    await tell(c,'雪茄的包装纸，在标环上系成一只小小的蝴蝶结。','bow');
    await c.say('marlo',c.read('marloBow')?'今天这个结从另一头系起。':'这下可以好好聊牌了。','bow');
    c.flag('marloBow',true);
    c.earn('coffee','第二杯咖啡','雪茄标环上的蝴蝶结，是 Marlo 的习惯。');
  }

  async function methods(c){
    const lines=[
      '我有个新方法。','等一下，还有一种。','把牌转个方向呢？','桌上也许用不着牌垫。',
      '昨晚又想到了七种。你带纸了吗？','借我一张餐巾。上一张写满了。',
      '试着让观众自己翻牌。','不，先让他决定翻不翻。','桌子反过来……算了，这条划掉。',
      '你带的纸用完了。幸好还有餐巾的背面。'
    ];
    let i=number(c,'methodIndex')%lines.length;
    for(;;){
      const last=i===lines.length-1;
      if(last){
        await c.say('marlo',lines[i],'note');
        c.flag('methodIndex',0);
        c.earn('napkin','餐巾的背面','耐心听完了 Marlo 的十个念头。');
        return;
      }
      const go=await c.choose('marlo',lines[i],['还有吗？','先喝口咖啡'],i<4?'cards':'note');
      c.flag('methodIndex',++i);
      c.earn('methods','还有一种','Marlo 的新方法写满了一桌餐巾。');
      if(go===1) return c.say('marlo','行，下一种留到你回来。','coffee');
    }
  }

  async function steak(c){
    await tell(c,'盘里的牛排分成两列，每一块都切得一样宽。');
    const n=await c.choose('marlo','劳驾，把这两列合成一列。',['交错放','直接叠起来']);
    await c.say('marlo',n===0?'漂亮！第一次见有人用餐叉做法罗洗牌。':'切牌倒是快。你看，这一块和那一块之间还插得进一块。','cards');
    await c.say('fox','上回他就这样比划到牛排都凉了。');
    c.earn('faro','餐叉上的法罗','连切牛排，Marlo 都讲究分毫不差。');
  }

  async function closing(c){
    await c.say('fox','灯都闪了三回，客人，真的要打烊了。');
    await c.say('marlo','I can’t leave on a miss. 我可不能带着失误走。','cards');
    const help=await c.choose('marlo','帮个忙？',['再看一遍','替你找手套']);
    await c.say('marlo',help===0?'成了！现在……我得弄清楚刚才为什么没成。':'多谢。顺便帮我把手套底下那张牌翻过来。','cards');
    c.earn('lastTry','不能以失误收场','灯闪了三次，桌上还有最后一张牌。');
  }

  function marlo(c){
    const preferred=!c.has('aces')?'aces':late(c)?'lastTry':c.read('methodIndex')?'methods':'';
    return encounter(c,'marlo',[
      ['aces','先把四张 A 洗进牌里。你猜，我能把它们都切出来吗？','看他切牌',CardTable.aces,'ctAces'],
      ['tilt','这两张牌，借我一张就够了。','挑一张牌',CardTable.tilt,'ctTilt'],
      ['dribble','红桃 K 坐哪儿，今天由你来定。','试着喊停',CardTable.dribble,'ctDribble'],
      ['coffee','劳驾，先别收这只杯子。我还在等一样东西。','看看他的杯子',coffee,'coldCoffee'],
      late(c)&&['lastTry','等一下！门先别锁，刚才那张牌不算。','陪他留一会儿',closing,'cards'],
      c.here('vernon')&&['whyTurn','我刚跟教授打了个赌。你来当裁判。','听听赌的是什么',twoWays],
      ['methods',c.read('methodIndex')?'上回说到第几种了？我还留了张餐巾。':'你手边那张餐巾，背面还是空白的吗？','把餐巾递给他',methods,'note'],
      c.here('vernon')&&['young','教授又开始了。你听听，这回他夸谁呢？','往吧台看去',young],
      ['faro','你来得正好。这把餐叉，借我洗个牌。','低头看看餐盘',steak]
    ],preferred);
  }

  // 抽考没做完，不算一次失误。
  async function practice(c,mode){
    const result=await c.play(mode);
    if(!result||result.cancelled) return;
    if(result.mastered&&!c.has('all52')){
      await c.say('juan','五十二张，你每一张都练过了！这张方块九，签个名送你。','cards');
      c.earn('all52','第五十二张','每一张牌都练过，收下牌底的签名纪念。');
    }
    if(!result.total) return;
    if(mode==='machine'){
      c.flag('practiceDay',c.day);
      if(result.perfect){
        await c.say('juan','¡Tachán! 你负责报牌，我负责那段听不见的小提琴。','violin');
        c.earn('encore','返场','在 Juan 面前答对了一整轮。');
      }
      return;
    }
    const run=result.perfect?number(c,'quizRun')+1:0;
    c.flag('quizRun',run);
    c.earn('quiz','紫帽突击考','接受了 Juan 的莫妮卡牌序抽考。');
    if(!result.perfect){
      if(c.here('vernon')){
        await tell(c,'楼下轻轻响了两声铜杯。教授隔着楼梯给你捎来一句话。','cups');
        await c.say('vernon','Be natural. 先松开拳头，再想想那张牌。');
        c.earn('breathe','松开拳头','教授在 Juan 的考场当了一回场外指导。');
      }else if(result.total-result.correct>=3){
        await tell(c,'二楼的门开了一条缝。两只尖耳朵，外加一杯热咖啡。','coffee');
        await c.say('fox','我就不问几号桌了。先暖暖手，牌又不会跑。','coffee');
        c.earn('warmCup','先暖暖手','抽考过后，酒保送来一杯热咖啡。');
      }else await c.say('juan',result.correct?'差一点！你记住的那几张，明天介绍它们的邻居给我认识吧。':'这副牌有点害羞。先跟一张交朋友，明天再认识它的邻居。');
      return;
    }
    c.earn('perfectQuiz','一张没错','Juan 的抽考全对了。');
    if(run>=3&&!c.has('hatOff')){
      await c.say('juan','连续三轮全对！紫帽借你戴一分钟，从现在起你是考官。');
      await c.say('juan','第一道题可别太难。我戴帽子的时候才聪明。','cards');
      c.earn('hatOff','紫帽易主','连续三轮抽考全对，Juan 把考官的帽子借给了你。');
    }else await c.say('juan',pick(c,['¡Tachán! 再来五十二张？哈哈，吓你的。','好快！我第一根琴弦还没调完呢。','满分！这回我可以把藏着答案的纸条吃掉了。']));
    if(c.here('marlo')&&!c.has('gloves')){
      await tell(c,'Juan 朝楼下喊了声「全对！」咖啡桌旁的先生戴上手套，在楼梯口等你。');
      await c.say('marlo','小子，你真有两下子。');
      c.earn('gloves','戴上手套的赞许','Marlo 在楼梯口祝贺你抽考满分。');
    }
  }

  async function switchRoles(c){
    const pos=await c.choose('juan','我闭上眼睛。你从莫妮卡里随便点一个位置。',['第 1 张','第 17 张','第 52 张'],'cards');
    const card=['梅花四','红桃九','方块九'][pos],n=[1,17,52][pos];
    await c.say('juan','第 '+n+' 张？我知道我知道！……一定是纸做的！','cards');
    await c.say('juan',card+'！你看，我连牌是用什么做的都知道。','card'+n);
    c.earn('reverseQuiz','考官换人','这次轮到 Juan 背牌序，他还多答了一问。');
  }

  function juan(c){
    const intro=c.read('practiceDay')===c.day?'牌序机还热着呢。让我看看，谁偷偷练过了？':
      pick(c,['¡Hola! 考你五十二张！开玩笑的，三到五张就好。','有几张牌躲进紫帽里了。我报数，你来抓？','先说好，答错了我请你听琴，答对了……也听！']);
    const preferred=c.recent('machine')?'quiz':!c.has('littleCar')?'littleCar':!c.has('acaan')?'acaan':'';
    return encounter(c,'juan',[
      ['littleCar','我带来了一位新助手。他个子很小，脾气很大。','看看小红车',SpanishActs.littleCar,'juCar'],
      ['acaan','这两个牌盒，你先替我看好红的。我要请你出一道难题。','接过红牌盒',SpanishActs.acaan,'juBox'],
      ['quiz',intro,'来，抽考我',ctx=>practice(ctx,'quiz'),'cards'],
      ['reverseQuiz','紫帽子借给你。今天你当考官，好不好？','换我考你',switchRoles,'cards'],
      ['encore','机器说你背得比我快。我把它的插头拔了。……骗你的！','开机练一轮',ctx=>practice(ctx,'machine'),'cards']
    ],preferred);
  }

  // Max Maven。书里的署名和牌夹里的署名来自两份不同的出版物。
  async function focus(c){
    const present=c.here('max');
    await tell(c,'《Focus》的扉页上印着 Phil Goldstein。书里夹着一张同名的黑色名片。','book');
    const flip=await c.choose('narrator','纸很薄，背面隐约还有一个名字。',['翻过来','先看看书'],'book');
    if(flip===1) await tell(c,'书里收了六十个纸牌节目。好多节目，几张牌就够了。','book');
    await tell(c,'名片另一面写着 Max Maven。两个名字，同一种笔迹。','namecard');
    c.flag('philGoldstein',true);
    c.earn('focus','一张名片，两个人名','《Focus》的作者 Phil Goldstein，正是 Max Maven。');
    if(present){
      await c.say('max','别替 Phil 加椅子了。我坐得挺舒服。');
    }else await tell(c,'书签上另有一句小字，「下次遇到 Max，问他借一下牌夹。」','note');
  }

  async function oldFriend(c){
    await c.say('max','坐在阁楼里，我也能猜出一楼吧台边坐着谁。教授，听得见吗？');
    await tell(c,'楼梯那头传来一声笑。');
    const why=await c.choose('vernon','要不要听听他是怎么猜到的？',['读心术？','老相识？']);
    await c.say('max',why===0?'这招我在魔术城堡练了好多年。':'那时候我几乎天天去魔术城堡。');
    await c.say('vernon','他每次进门都猜我在。也怪我，天天都让他猜中。');
    c.earn('oldFriend','老地方','Max 和 Vernon 在小屋重逢。');
  }

  async function miniature(c){
    const present=c.here('max');
    await tell(c,'银色调酒壶上映出一个小小的黑衣人，个子刚好八英寸高。','mini');
    const ask=await c.choose('narrator','尖尖的发际线，小山羊胡。壶身上刻着 Maximus Maven。',['向他打个招呼','回头看看吧台'],'mini');
    if(ask===0) await tell(c,'小人举起一张比指甲还小的纸条，「你好。你挡住我的灯了。」','mini');
    else if(present){
      await tell(c,'吧台边找不见这位黑衣人。调酒壶里却传来阁楼上那个低沉的声音。','mini');
      await c.say('max','你已经见过小号的我了。现在需要哪一位签名？','mini');
    }else await tell(c,'吧台边找不见这位黑衣人。调酒壶上多了一行小字，「你确定我没来？」','mini');
    c.earn('mini','八英寸的客人','在银色调酒壶里找到了小小的 Maximus Maven。');
  }

  function max(c){
    return encounter(c,'max',[
      ['focus','你在找 Phil？他把名片夹在书里了。','翻开《Focus》',focus,'book'],
      ['packet',c.read('philGoldstein')?'Phil 托我把这四张牌交给你。我们来玩个想象力的游戏。':'我们来玩个想象力的游戏。想象一下，这里有四位皇后。','看看小叠牌',MavenActs.packet,'mmPacket'],
      ['positive','名片背后，我已经写好了结局。剩下的道具要向你借。','看看桌面',MavenActs.coins,'mmCoins'],
      !c.read('scarfUpstairs')&&['kurotsuke','五位客人，五颗球。谁愿意替我保管那颗黑的？','加入他们',MavenActs.bag,'mmBag'],
      c.here('vernon')&&['oldFriend','我没下过楼。要不要打赌，我知道谁坐在吧台？','让他猜猜看',oldFriend]
    ],c.count===1&&!c.read('philGoldstein')?'focus':!c.has('packet')?'packet':'');
  }

  // René Lavand
  async function moon(c){
    const present=c.here('rene');
    await tell(c,c.at('garden')?'长椅旁边，杯子的影子悄悄伸长。抬起头，月亮刚好落在杯沿。':'墙上先有一只杯子的影子。窗外，月亮刚好落在杯沿。','moon');
    if(present) await c.say('rene','酒杯里有一位客人，地上还有一位。今晚算上我，几个人？','moon');
    const choice=await c.choose('narrator','你在杯边数到了几位？',['一位','两位','三位'],'moon');
    await tell(c,['月亮也赴约了。再看看脚下，那位一直没出声。','月亮到了，影子也在。别把举杯的人漏了。','举杯邀明月，对影成三人。'][choice],'moon');
    c.flag('moonSeen',c.day);
    c.earn('moon','对影成三人','René 请来了月亮和影子。前院的小黑板上留着一首诗。');
    await tell(c,c.at('garden')?'李白的《月下独酌》，就在今天的小黑板上。':'回前院看看，René 给小黑板留了一首李白的《月下独酌》。','moon');
  }

  async function bread(c){
    await c.say('rene','一颗……两颗。放进这只小咖啡杯。','crumbsIn');
    const third=await c.choose('rene','我手里还剩一颗。你说，该拿它怎么办？',['放进口袋','弹到地上'],'crumbsIn');
    await c.say('rene',third?'好，让它到地上去。':'好，这一颗，放进我的衣袋。',third?'crumbsToss':'crumbsPocket');
    await c.say('rene','一……二……三。','crumbsOut');
    await c.say('rene','Siempre tengo tres. 我总有三颗。','crumbsOut');
    c.earn('crumbs','三颗面包球','明明只放进两颗，咖啡杯里却总有三颗。');
  }

  function rene(c){
    const preferred=c.count===1?'crumbs':c.hour>=18||c.hour<5?'moon':'';
    return encounter(c,'rene',[
      ['crumbs','一杯咖啡，一片面包。正好够讲一个故事。','数数面包球',bread,'crumbs'],
      ['water','三张红，三张黑。肯陪我做个关于油和水的实验吗？','坐下来看看',CardTable.water,'ctWater'],
      ['moon','我把杯子倒空了。月光也可以装进来。','找杯子的影子',moon,'moon']
    ],preferred);
  }

  function ascanio(c){
    return encounter(c,'ascanio',[
      ['lady','我请来了一位女士。你愿意替我看住她吗？','见见黑桃皇后',SpanishActs.lady,'asFive'],
      ['still','别动，先让那一刻多留一会儿。你的观众还在惊讶呢。',null,null,'spread'],
      ['balance','我喜欢等最后一张牌也找好位置，再开口。到那时你已经看清了。',null,null,'spread'],
      ['reading','读一本好书，我总要做两遍读者。第一遍当观众，第二遍再回来看作者。',null,null,'book']
    ],'lady');
  }

  function elmsley(c){
    return encounter(c,'elmsley',[
      ['fourCard','一、二、三、四。哦，你来了。能帮我确认一件事吗？','当然可以',ElmsleyActs.four,'aeFour'],
      ['dazzle','今晚有几个魔术，我打算一个也不演。想听听理由吗？','看看这五张 Joker',ElmsleyActs.dazzle,'aeDazzle'],
      ['palms','小兔已经答应替我保管一张牌了。还缺一位肯签名的朋友。','我来签名',PalmsAct.play,'aePalm']
    ],c.count===1?'fourCard':'');
  }

  async function gathering(c){
    await c.say('fox','嘘，别打扰他们。今天好不容易凑到了一桌。');
    const action=await c.choose('rabbit','我们也做点什么吧？',['留下合影','再添一把椅子']);
    if(action===0){
      await tell(c,'快门咔嚓一响。大家都在看桌上的牌，只有兔子看着镜头。');
      c.earn('portrait','小屋合影','这张合影里，只有兔子知道快门什么时候响。');
    }else{
      await c.say('fox','那把椅子一直给你留着。先坐下吧。');
      await tell(c,'桌上多了一杯热咖啡，还有一副等着你来切的牌。','coffee');
    }
    c.earn('gathering','难得一聚','牌桌上的故事，连酒保也舍不得打断。');
  }

  // 空座仍有上一位访客的痕迹。点道具不必等待访客出勤。
  async function emptyTable(c){
    await tell(c,'咖啡早凉了。杯碟里有一枚雪茄标环，包装纸在上面系成了蝴蝶结。','bow');
    await c.say('fox','他今天喝了两杯。下回来，记得让他亲手系给你看。','coffee');
    c.earn('afterCoffee','空座上的蝴蝶结','凭一枚雪茄标环，认出了 Marlo 的座位。');
  }

  async function emptyPortrait(c){
    await tell(c,'一幅用黑纸剪成的侧影。翻开背面，压着两枚很小的纸屑，正好能拼成一只兔子。','scissorsRabbit');
    c.earn('clippings','两片纸屑','教授给画框背面也准备了一只小兔子。');
  }

  const guests={vernon,marlo,juan,max,rene,ascanio,elmsley,gathering};
  async function talk(id,c){
    if(c.source('cups')) return cups(c);
    if(c.source('quiz')) return practice(c,'quiz');
    if(c.source('shaker')) return miniature(c);
    if(c.source('car'))return SpanishActs.littleCar(c);
    if(c.source('moon')) return moon(c);
    if(c.source('focus')) return focus(c);
    if(c.source('table')) return c.here('marlo')?coffee(c):emptyTable(c);
    if(c.source('portrait')) return c.here('vernon')?silhouette(c):emptyPortrait(c);
    if(Object.prototype.hasOwnProperty.call(guests,id)) await guests[id](c);
  }
  return {talk,replays,available,retired};
})();

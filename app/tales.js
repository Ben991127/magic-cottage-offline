'use strict';
// The lines are adaptations. AT5 follows the published interview, without an invented exchange.
window.CottageTales=(()=>{
  const tales=new Map();
  function put(key,people,title,keywords,script,after='',kind='故事',prop){
    const cast=people.split(' ');
    const lines=script.split('|').map(s=>{
      const at=s.indexOf('>');
      return at<0?[cast[0],s]:[s.slice(0,at),s.slice(at+1)];
    });
    prop=prop??(kind==='相遇'?'book':kind==='心得'?'cards':'coffee');
    tales.set(key,{key,cast,title,keywords,lines,after,kind,prop});
  }
  const e=(...args)=>put(args.shift(),'elmsley',...args);
  e('E1','本来想学杂耍','Hamleys 杂耍 伦敦','1946 年，我因为急性阑尾炎进了医院。养病的时候闲得很，想学杂耍。|我去伦敦的 Hamleys 玩具店找器材，倒是找到了魔术柜台。|那时我没什么钱买道具，只好练手法。至于杂耍……我好像已经忘了去那里的目的。');
  e('E2','星期六的老朋友','Roy Walton 罗伊 沃尔顿 Jack Avis Ken Brooke Bobby Bernard Robert Harbin Cy Endfield','伦敦有家店叫 Unique Magic Studio。星期六下午去，多半能碰到 Roy Walton 和 Jack Avis。|有时候还有 Ken Brooke、Bobby Bernard、Robert Harbin。后来，电影导演 Cy Endfield 也成了我们的好朋友。|我们能在店里待整个下午。变魔术，谈魔术……很少买魔术。|我们这群人有个挺贴切的别名。Dealer’s Grave。卖魔术的人的坟场。|Jack 说，我讲解时老是跳过他没看明白的地方。我以为他早就明白了，怕他嫌我啰嗦。');
  e('E3','一双手就是密室','John Dickson Carr 推理 双掌之间 密室之谜','读约翰·狄克森·卡尔谈密室推理的时候，我在想，能不能用纸牌出一道这样的谜？|先找一间屋子。要小，门得关得严，最好有人一直守着。|小兔刚才把两只爪子一合。瞧，连锁也省了。','palms');
  e('E4','Roy 建议再变一张','Roy Walton 罗伊 沃尔顿 四张牌 鬼牌','刚才那张正面朝上的牌，你一直看着它吧？|让它也发生变化，是我朋友 Roy Walton 的主意。他还给了我几条很有用的建议。|我们大可以让这位 Joker 安分些。可那样一来，你就知道该看哪儿了。','fourCard','心得');
  const a=(key,title,script,after='')=>put(key,'ascanio',title,'阿斯卡尼奥 魔术哲学',script,after,+key.slice(1)>3?'心得':'故事');
  a('A1','星期日的握手','1995 年，在埃斯科里亚尔，有个星期日，Alex Elmsley 也在。|我给他看了自己处理的两个节目，《All Backs》和《Ambitious Stranger》。把一个人的作品演给他本人看，那种心情很特别。|看完，他伸出手来，同我握了握手。');
  a('A2','一位女士，四个版本','这位坐不住的女士，我前后改过四个版本。|她从我右臂下跑出来，魔术就完了吗？|我还想把她放回四张红牌中间，装作有点生她的气。等你抬头，我也抬头。那一笑，才是结尾。','lady');
  a('A3','录音之外','Juan 和我谈起魔术来，有时话题东跳西跳。|谈怎么写一本书，谈着谈着，谈到了观众究竟记得些什么。|录音总得有个结尾。我们要谈的事，可还多得很。');
  a('A4','魔术的气氛','你看过一双极快的手，回家会说，那人真快。|可要是那张牌从头到尾都在你自己手里，你又会怎么讲？|我想留给你的，正是你说到这里，低头看自己手心的那一刻。');
  a('A5','遗忘的括号','把准备动作和奇迹发生的时刻挨得太近，观众一回想，立刻就把它们连起来了。|在这两件事之间，放进一小段有意思的事，让无关紧要的动作淡去。|这段间隔，我叫它「遗忘的括号」。');
  a('A6','别把开头也忘了','假定我给你看一张黑桃 8，接着和你聊了五分钟。|现在我把牌翻过来，是张梅花 4。奇妙吗？|要是你早忘了第一张是什么，当然一点也不奇妙。我们得替观众留住用来比较的那个开头。');
  a('A7','水面上的浪花','你留意过游得很好的人吗？人在往前走，水花却很小。|我练牌的时候，也喜欢把动作放慢。看看是从哪一刻起，手上突然起了浪花。');
  a('A8','为什么把笔换到左手','我右手拿着笔。现在，我要从右边口袋里拿点东西。|说到这里，笔已经到了左手，你大概根本没有留意。|因为你知道我要去拿什么。一个动作有了去处，沿途的小动作就自然了。');
  a('A9','认识你自己','你若喜欢一位魔术师，会连他停顿的地方也学得一模一样。|等练熟了，试着只讲给一个老朋友听。哪一句话，你自己平常绝不会这样说？|从那一句改起。');
  a('A10','从你的书里借的','我不止一次向朋友借书，从里面学一个魔术。等到还书时，就用它把书的主人骗过去。|读者一眼便同时看见了秘密和效果。最难的，是把自己放回观众的椅子上，只看一遍。');
  a('A11','叫我 Arturo 吧','同行叫我「Ascanio 先生」，我总有些不习惯。|一个人为一段魔术吃过的苦头，你也吃过。等他好不容易把它琢磨出来，那份快乐，你也懂。|都已经是兄弟了，何必还那么客气呢？');
  const together=(key,title,script,after='')=>put(key,'ascanio juan',title,'师友 胡安 阿图罗 '+(key==='AT4'?'Vernon 弗农 马德里 布鲁塞尔':''),script,after,'相遇');
  together('AT1','十七岁的小刀书','juan>我十七岁时，把 Arturo 的《Navajas y Daltonismo》读得差不多能背出来了。|ascanio>一本讲小刀的书。|juan>是啊，可我在那里第一次读到了好些关于魔术的想法。后来手里拿着扑克牌，我也还在用。');
  together('AT2','两百分还不够','juan>从那本小刀书里，满分两百分，我大概读出了一百八十分。|ascanio>你得了二百一十分。|juan>咱们还是打住吧，再说就变成互相夸奖了。|ascanio>可这是真的。你得了二百四十分。因为《小刀与色盲》的第二卷还没写出来，你已经读出更多东西了。','AT1');
  together('AT4','十一年后那扇门开了','juan>1968 年，马德里。我们一群人坐在咖啡馆里，有人突然提起戴·弗农。|ascanio>假如教授现在推门进来，你会拿哪个魔术开场？|juan>我们都在想。Arturo 挑了四张牌，两红两黑。|ascanio>十一年后，布鲁塞尔的 FISM 大会。我和 Juan、Alberto Reyes、Jorge Haddad 坐在酒吧里。|juan>然后，教授真的推门进来了！|ascanio>我用磕磕绊绊的英语给他演了那四张牌。后来连题目也改了。|ascanio>《我想给戴弗农演的魔术》，成了《我给戴弗农演过的魔术》。','vernonFour');
  together('AT5','第二次录音','narrator>上次谈话的头一个小时，录音机没有录下来。|juan>那么，我们开始第二次拍摄，或者说第二次录音吧。我们得解释一下，前几天我们进行了一次……|ascanio>那次谈得非常好。|juan>是的，非常精彩……哈哈……不过录音机拒绝工作了。|juan>所以今天我们会重新讨论那些话题，尽量把它们归纳一下。我们会把之前的事情再谈一遍，还有随时可能想到的其他事情。|juan>前几天，我们正在讨论，作为魔术书的作者，应该怎样描述魔术。|juan>讲解应该长而详尽，包含所有细节，还是应该简短扼要？你怎么看？');
  put('AS6memory','ascanio','一把小得不能再小的刀','变色小刀 海绵球 妹妹','我练习一段海绵球魔术的结尾时，我妹妹进来，拿了件人家送给她的礼物给我看。|一把小刀。小得不得了。|手上还拿着海绵球，我倒想到了小刀该怎么收尾。','knives');
  put('V1','vernon','寻找 Allen Kennedy','艾伦 肯尼迪 kenndey 发中张 center deal Charlie Miller 密苏里','我找那个人的时候，连他叫什么都不知道。只听说他发牌的时候，能从整副牌的正中间发出一张来。|在威奇托的监狱里，一个墨西哥赌客告诉我，他在堪萨斯城一带见过这么个人。|我追问了半天。他很肯定，牌是从中间来的。可姓名和住址，他一样也说不上来。|第二天，我就和 Charlie Miller 上路了。雪茄店、台球厅，能打听到玩牌人的地方，我们都去了。|有个人说，能发第二张、能发底张就够难了。他倒想知道，我看的到底是哪一本邮购目录。|Charlie 先回去了。我又找了几天，钱也花完了。只好回威奇托，给人剪些侧影，赚了路费再来。|第三次走进堪萨斯城那家纸牌公司，总算有人给了我一个名字。Allen Kennedy。住在密苏里州的 Pleasant Hill。|好不容易到了镇上，问来问去，又没人知道他。|我坐在车里，看见一个小女孩，眼巴巴地瞧着别的孩子吃冰淇淋。我去买了一个给她。|临走随口问了一句，认不认识 Allen Kennedy？她抬手就指了指街上那栋白房子。|来开门的人穿着背带工作服。他先问，谁叫我来的？|等我说起从牌中间发牌，他就请我进了屋，腾出厨房的桌子。|他把三张 K 放在牌底，让我亲手切牌，再把牌叠好。现在，那三张 K 就在整副牌中间了。|先发暗牌。发到我面前的第一张明牌是 K。下一轮，又是一张 K。|这回我可盯紧了他。他却停了。我问，还有一张呢？|他叫我看看自己那张暗牌。|第三张 K，是他最先发给我的那一张。|这件事过去快四十年了。要是问我愿不愿意把这一路再跑一遍？当然愿意。');
  put('V2','vernon','又去了一趟白房子','Allen Kennedy 肯尼迪 发中张 Ted','过了几个星期，我带着太太 Jeanne 和七岁的儿子 Ted，又去了一趟 Kennedy 家。|我太太一直不太相信。看完这一次，她总算明白我为什么这么兴奋了。|Kennedy 夸我的孩子不错。我说，Ted，把爸爸教你的那个给先生看一看。|小家伙拿起牌，很利落地把四张 A 排好了。|Kennedy 对我说，Vernon，你这孩子可教得真对。','V1');
  const v=(key,title,keywords,prop,script,after)=>put(key,'vernon',title,keywords,script,after,'故事',prop);
  v('V3','桌子底下的粉笔印','父亲 童年 橡木桌 渥太华','coffee',
    '小时候，我父亲在橡木桌面上画了个粉笔印。|他在上头敲了一下。你猜那道白印子跑哪儿去了？|桌子底下。隔着那么厚的一块橡木板！|后来我也学会了。可你现在给我一截粉笔，我倒想跟你换个位置。|你来敲。我钻到桌子底下去等着。');
  v('V4','那本书的作者','Howard Thurston 瑟斯顿 渥太华 童年 纸牌','book',
    '小时候在渥太华，有个朋友请我去他家。进门一瞧，你猜他父亲正招待谁？|霍华德·瑟斯顿！我在书上见过他的名字，见过好多回。|我壮着胆子，给他变了个很简单的纸牌魔术。|他居然没瞧出来。我比他还吃惊。|教我这套魔术的书，封面上就印着他的名字。');
  v('V5','一张五十美分，两张七十五','康尼岛 剪影 剪刀 路费 纽约','scissors',
    '刚到纽约那阵子，我能把魔术店里好些人骗得团团转。到了交房租的时候，这本事可一点儿用也没有。|后来我在康尼岛摆了个摊，给人剪侧影。招牌上的价钱，我还记得。|一张五十美分。两张七十五。|夏天一过，游客少了，我就收起剪刀，去各处找那些玩牌的好手。|你瞧，我这辈子走了那么多路，倒有好些路费是拿剪刀剪出来的。');
  v('V6','头一回约会','Jeanne Hayes 珍妮 剪影 剪刀 睫毛','scissors',
    '有天晚上我正低着头剪侧影，忽然听见人群里有位女士说，哎呀，你见过这么长的睫毛吗？|我也想看看。抬头一瞧，嘿，是我在康尼岛见过的那个姑娘，Jeanne。|她读过剪影的历史，连这门手艺的名字是怎么来的都知道。可她还没试过自己剪。|头一回约她出去，我给她带了份礼物。|一把小剪刀，几张背面上了胶的黑纸，还有裱侧影的卡纸。|这下好了。教她剪第一张，我就有了挨着她坐的理由。','V5');
  v('V7','看人洗牌看到掉眼泪','Dad Stevens 史蒂文斯 芝加哥 发牌 洗牌','cards',
    '在芝加哥，我听说有位老先生，打牌从来没输过。人家都叫他 Dad Stevens。|好容易找着他，我才见识了什么叫发牌。看着他在发顶牌，其实发的是第二张，第三张，甚至第四张。|接着他把牌放在桌上，洗了几次。看着就是很平常地洗了几次牌。|他想凑到一块儿的牌，已经全在一块儿了。|有件事，说出来你可别笑话我。|那天我坐在他对面，看他摆弄一副牌，看得眼泪都下来了。');
  const m=(key,title,keywords,script)=>put(key,'max',title,keywords,script);
  m('M1','退回两美元','George Sands Prism 蓝册','1976 年，我第一次拿那本蓝色的小册子去卖，定价五美元。到下午，只卖出一本。|George Sands 翻了翻，提醒我，这个价钱恐怕卖不了几本。我就改成了三美元。|接下来得把那唯一的买主找出来。|我还欠他两美元呢。');
  m('M2','还有五十九次机会','Stephen Minch Focus','Stephen Minch 读了《Focus》的书稿，立刻指出第一篇不够好。最好删掉，至少也该往后挪一挪。|我很尊重他的意见。于是我把它留在了第一篇。|你要是也跟他一样不喜欢，后面还有五十九次机会让你回心转意。');
  m('M3','五十三','Prism','给《Prism》写前言的时候，我数了数，五十三个效果。|那天我也正好五十三岁。|能把一件巧合等上那么多年，多少得有点耐心。');
  m('M4','那根会回来的橡皮筋','Dan Garrett 加勒特 Bruce Cervon Diana Zimmerman Johnny Pam Thompson 戴 弗农 Vernon 魔术城堡 胸针','魔术城堡里有四个人，打算捉弄一下戴·弗农教授。Bruce Cervon、Diana Zimmerman，还有 Johnny 和 Pam Thompson。|他们跑到墨西哥，替当地一位先生买了顶大草帽。找了间酒吧，用一瓶威士忌换他帮忙拍几张照片。|手里摆上纸牌、硬币、骰子，姿势越离奇越好。回来就把照片给教授看，说他们碰见一位了不得的魔术师。|至于这位高手会些什么呢？他们现编。|有一招是把橡皮筋往吧台那头一弹。它会竖着滚回来，一路滚回你手边。|教授看了看，说，哦，德州有次魔术大会上，有个年轻人教过我这个。|四个人哪会想到，自己瞎编的玩意儿，真的有人会。|大约一年后，Dan Garrett 第一次来魔术城堡。胸前别了一枚闪个不停的胸针。我带他四处转转，正好看见那四位朋友。|我请 Dan 过去给他们演一招。就演那个，橡皮筋。还有，胸针一定要开着。|Dan 哪知道前面还有这么一段。他弹出橡皮筋，橡皮筋一路滚回他手边。|他抬起头，朝四位心目中的偶像笑了一笑。|四个人抱着胳膊，眼睛瞪得老大。谁也没说话。|Dan 小声道了声谢，悄悄退回来。然后他看见我已经笑弯了腰。|我把墨西哥那件事讲给他听。那四个人刚刚亲眼见到了自己编出来的魔术。对了，Dan，现在可以把胸针摘下来了。|还有一件事。教授在德州把那个年轻人叫到一边，私下请他教自己这一招。|那位年轻人，正是 Dan Garrett。');
  m('M5','等街头魔术师的时候','Jeff McBride Jeff Sheridan 纽约 硬币','我第一次见 Jeff McBride，是在纽约第五大道和五十七街的街角。我们都在等 Jeff Sheridan 来喷泉边演出。|我刚打招呼，他就很尴尬。因为我记得他在一份很小的周报里写过，心灵魔术很无聊。|等人的工夫，我拿一把零钱，给他演了一段心灵魔术。他倒看得很起劲。|后来，我们做了四十多年的朋友。');
  m('M6','院长房间里的电话','Eugene Burger 尤金 伯格 Jeff McBride','Jeff 的魔术学校有个房间，大家叫它「院长室」。那是 Eugene Burger 的房间。|他在那里，每晚都和我通电话。聊白天遇见了什么人，各自在琢磨什么魔术。|朋友之间，不必等到一个魔术做好了才讲给对方听。');
  m('M7','城堡里还有谁','Albert Goshman 戈什曼','Albert Goshman 常往魔术城堡打电话，请他们把我叫去听。|他会问，除了你，那里还有没有我想见的人？|他喜欢我坐在台下。我看过他那么多场，哪怕只改了一点点，我也看得出来。');
  m('M8','那一次握手','Dai Vernon 戴 弗农 魔术城堡','1974 年我见到了戴·弗农。握个手，夸了他几句，几乎没谈什么。|我当时想，教授年纪那么大了，能说自己见过他，已经很好了。|后来我搬到洛杉矶。晚上走去魔术城堡，十有八九又见到了他。|原以为一辈子只能握一次手的人，竟成了我经常坐在一起聊天的老朋友。');
  const ed=(key,title,keywords,script,kind)=>put(key,'marlo',title,keywords,script,'',kind);
  ed('EM1','第二天的二十一页纸','David Solomon Sessions Observation Test 所罗门','David Solomon 有个问题，想了三个月。那天晚上八点，他打电话来，把问题留给了我。|第二天早上九点，我给他回了电话。到晚上，我们见了面。|你想知道答案有多长？|二十一页。全是手写的。那一夜，我就在琢磨他那道题。');
  ed('EM2','总算做成一笔生意','David Solomon 所罗门','有一回，我给 David Solomon 一套接一套地变。|过了整整三个钟头，他总算指着其中一套，问我能不能告诉他是怎么做的。|我说，好了，今天总算做成一笔生意。');
  ed('EM3','吃上一整天的午饭','芝加哥 Bill Malone Steve Draun David Solomon Simon Aronson','在芝加哥，我们星期六吃午饭，一吃就是一天。|Steve Draun 和 Bill Malone 喜欢难手法。Bill 还喜欢那种一眼就看见变化的东西。|Simon Aronson 喜欢数学。David Solomon 呢？给他一个新情节，他会一直琢磨下去。|所以你得先看看桌边坐着谁，才知道今天该拿出什么。');
  ed('EM4','飞回来的有几张','Simon Aronson Muriel 回旋牌 阳台','我和 Muriel 第一次去 Simon Aronson 家，他家阳台望出去就是林肯公园。二十九层。|聊起把牌掷出去、让它飞回手里，我就想站在阳台上试试。|有几张是接住了。|风呢？风拿走了差不多半副。');
  ed('EM5','多放一张会怎样','Roy Walton 罗伊 沃尔顿 Collectors 收藏家','Roy Walton 的《Collectors》用了三张 K。中间刚好有两个空，夹住一张 Joker 和一张选牌。|要是有三个人选牌呢？|我用了四张 A。现在有三个空，一个人占一个。','心得');
  ed('EM6','星期六的柜台','Baer Treasure Chest Arcade Dreams 模具','平日我做工具和模具。六十年代的星期六下午，我也在芝加哥 Baer’s Treasure Chest 的柜台后面给人变魔术。|你觉得那些小道具便宜？那就更有意思了。|买过它的人知道里面有什么，还能不能把他骗过？');
  ed('EM7','只吃过一次的晚饭','For Marlo David Regal','David Regal 和我就见过那一次。来之前，他特地在旅馆里想了一个小叠牌节目。|几张牌里，有一张会自己跑到另一边去。后来他把这套魔术写下来，名字叫《For Marlo》。|原本只是两个人吃顿饭，结果我们聊了五个钟头的魔术。');
  // Original bar stories. Use the regular album and bookmark system, but
  // keep the pour on screen and leave them out of the magicians' rotation.
  put('foxIce','fox','消失的冰块','酒杯 时间','今儿总算轮到我给你变一个了。|看好，杯里的冰块，我一根手指都不碰，就能让它消失。|……你赶时间吗？','','故事','');
  put('foxLemons','fox','第三颗柠檬','教授 柠檬','嘘，趁教授没来，我数数柠檬。|一、二、三。好，都在。|奇怪，昨晚我明明只买了两个。','','故事','');
  put('foxAces','fox','切出四张 A','切牌 胶带','昨晚有位客人教我切出四张 A。|今早一试，倒是四张都切出来了。|就是……这副牌得赔人家。你有胶带吗？','','故事','');

  // Zero means finished in existing saves. Use -1 for the first, still open
  // line so a visitor can leave and return before tapping even once.
  function validPage(page,tale){
    return page===-1||Number.isInteger(page)&&page>0&&page<tale.lines.length;
  }
  function started(flags,tale){
    return !!tale&&validPage(flags['page_'+tale.key],tale);
  }
  function pending(c,tale){
    return validPage(c.read('page_'+tale.key),tale);
  }
  async function read(c,tale){
    const {key,title,lines}=tale,progress='page_'+key;
    const page=c.read(progress);
    let i=validPage(page,tale)&&page>0?page:0;
    for(;i<lines.length;i++){
      c.flag(progress,i||-1);
      const [who,line]=lines[i];
      await c.say(who,line,tale.prop);
    }
    c.flag(progress,0);
    c.earn(key,title,lines[0][1]);
  }
  function revisit(c,id){
    const tale=tales.get(c.replay);
    if(tale?.cast.includes(id)&&(c.has(tale.key)||pending(c,tale)))return read(c,tale);
  }
  function eligible(c,id){
    return [...tales.values()].filter(t=>t.cast.includes(id)&&t.cast.every(p=>p===id||c.here(p))&&
      (!t.after||c.has(t.after)||c.has(t.key)||pending(c,t)));
  }
  const pick=pool=>pool[Math.floor(Math.random()*pool.length)];
  // Choose a kind before a story so a visitor with many essays can still
  // talk to a friend, recall a performance, or finish a previous anecdote.
  function draw(c,id,roll){
    const pool=eligible(c,id);
    const fresh=pool.filter(t=>!c.has(t.key)||pending(c,t));
    if(!pool.length||roll>=(fresh.length ? .32 : .05))return;
    const candidates=fresh.length?fresh:pool.filter(t=>t.key!==c.read('lastTale_'+id));
    const options=candidates.length?candidates:pool;
    const unfinished=options.filter(t=>pending(c,t));
    if(unfinished.length&&Math.random()<.65)return pick(unfinished);
    const groups=[
      options.filter(t=>t.cast.length>1),
      options.filter(t=>t.cast.length===1&&t.after),
      options.filter(t=>t.cast.length===1&&!t.after&&t.kind==='心得'),
      options.filter(t=>t.cast.length===1&&!t.after&&t.kind==='故事')
    ].filter(group=>group.length);
    return pick(pick(groups));
  }
  function next(c,id,roll=Math.random()){
    const tale=draw(c,id,roll);
    if(!tale)return;
    c.flag('lastTale_'+id,tale.key);
    return read(c,tale);
  }
  async function bartender(c){
    const options=eligible(c,'fox');
    const last=options.findIndex(t=>t.key===c.read('lastTale_fox'));
    const story=options.find(t=>pending(c,t))||options.find(t=>!c.has(t.key))||options[(last+1)%options.length];
    await read(c,story);
    c.flag('lastTale_fox',story.key);
  }
  return {tales,started,eligible,next,revisit,bartender};
})();

'use strict';
// Reconstruct the same visits from a local calendar date and the saved seed.
// No per-minute history, network clock or running simulation is required.
const VisitingHours=(()=>{
  const dateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  const periods=[[5,'late'],[7,'dawn'],[16,'day'],[18,'dusk'],[23,'night'],[24,'late']];
  function random(seed,key){
    for(const c of key)seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0;
    return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  }
  // Favoured arrival hours (end exclusive). Even outside these hours a
  // magician can drop in. Juan is less predictable and tends to leave early.
  const habits={
    vernon: [12,20,10],
    marlo:  [18, 2,10],
    juan:   [ 9,22, 4],
    elmsley:[ 5,12,10],
    max:    [20, 4,13],
    rene:   [16,22,12],
    ascanio:[ 8,16, 9],
    tom:    [16, 2,11]
  };
  const ids=Object.keys(habits);
  function guest(seats,hour,draw){
    const choices=ids.filter(id=>!seats.some(s=>s.id===id)&&(id!=='tom'||hour>=16||hour<2));
    const weights=choices.map(id=>{
      const [start,end,weight]=habits[id];
      const regular=start<end?hour>=start&&hour<end:hour>=start||hour<end;
      return regular?weight:id==='juan'?2:1;
    });
    let roll=draw()*weights.reduce((a,b)=>a+b,0);
    return choices.find((_,i)=>(roll-=weights[i])<0);
  }
  function visits(seed,evening,minute,weekday){
    const draw=random(seed,evening+'/visits');
    const seats=[{until:0},{until:0},{until:0}];
    // A night continues past midnight. Three independent seats change at
    // staggered times, so a single draw cannot empty the house for a day.
    for(;;){
      const seat=seats.reduce((a,b)=>a.until<=b.until?a:b);
      const start=seat.until;
      if(start>minute)return {seats,until:start};
      const hour=(5+Math.floor(start/60))%24;
      const weekend=[0,6].includes((weekday+Number(start>=19*60))%7);
      const chance=(weekend ? .67 : .62)-((hour>=23||hour<5) ? .04 : 0);
      // Guarantee company at the 05:00 reset and on the next arrival
      // after an empty spell. An empty cottage never waits over an hour.
      const due=(start>0||seat===seats[2])&&seats.every(s=>!s.id);
      seat.id=(due||draw()<chance)?guest(seats,hour,draw):'';
      const stay=seat.id==='juan'?60:seat.id==='marlo'||seat.id==='max'?105:90;
      seat.until=start+Math.floor(draw()*75)+(start===0?20:stay);
      if(!seat.id&&seats.every(s=>!s.id))seat.until=Math.min(seat.until,start+60);
    }
  }
  const expiry=(state,id)=>Number(state.recent[id])+45*60*1000;
  const recent=(state,id,now=Date.now())=>now>=Number(state.recent[id])&&now<expiry(state,id);
  function plan(date,state,quiet,invitation){
    const day=dateKey(date),hour=date.getHours(),now=date.getTime();
    const [end,period]=periods.find(([h])=>hour<h);
    const night=period==='night'||period==='late';
    const start=new Date(date.getFullYear(),date.getMonth(),date.getDate()-(hour<5?1:0),5);
    const evening=dateKey(start);
    // Always specify local wall time, including on days with a clock change.
    const at=h=>new Date(date).setHours(h,0,0,0);
    let next=at(end);
    const cast=[];
    function add(id){if(id&&!cast.includes(id))cast.push(id);}
    if(invitation.day===day)add(invitation.id);
    const party=!quiet&&hour<2&&random(state.seed,day)()<.15;
    if(party){
      ids.forEach(add);
      next=Math.min(next,at(2));
    }else if(!quiet){
      for(const [activity,id] of [['machine','juan'],['rehearsal','ascanio'],['reading','ascanio']]){
        if(!recent(state,activity,now))continue;
        add(id);
        next=Math.min(next,expiry(state,activity));
      }
      if([3,5].includes(date.getDay())){
        if(hour>=19)add('marlo');
        else next=Math.min(next,at(19));
      }
      const welcomeEnd=state.firstAt+60*60*1000;
      if(day===state.first&&now>=state.firstAt&&now<welcomeEnd){
        add('juan');add('vernon');add('marlo');
        next=Math.min(next,welcomeEnd);
      }else{
        const minute=((hour+24-5)%24)*60+date.getMinutes();
        const {seats,until}=visits(state.seed,evening,minute,start.getDay());
        seats.forEach(seat=>add(seat.id));
        const change=start.setMinutes(until);
        if(change>now)next=Math.min(next,change);
      }
    }
    return {day,hour,period,night,evening,party,next,cast:cast.slice(0,party?ids.length:3),
      moon:night&&state.flags.moonSeen===evening};
  }
  return {dateKey,plan,recent};
})();

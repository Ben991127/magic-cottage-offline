'use strict';
// These two live on the floor. The seated bar guest is a separate character.
window.CottageRabbits=(()=>{
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const svg=(w,h,paths,style='')=>'<svg aria-hidden="true" viewBox="0 0 '+w+' '+h+
    '" class="'+style+'" preserveAspectRatio="none" shape-rendering="crispEdges">'+paths+'</svg>';

  // Use exactly the same scarf, ear tips and silhouette upstairs and downstairs.
  function bunny(scarf){
    return svg(32,38,`
      <g fill="#fff1d0" stroke="#50210d" stroke-width="1.8" stroke-linejoin="round">
        <path d="M21 15Q18 5 22 2Q27 -1 27 5Q27 11 23 16Z"/>
        <path d="M7 31Q2 34 1 30Q0 25 6 26Z"/>
        <path d="M16 20Q6 19 5 29Q4 36 10 36H20L21 34Q25 39 27 35L24 31Q25 23 21 21Z"/>
        <path d="M14 14Q6 4 10 2Q14 -1 18 7L20 13Q26 13 28 18Q34 23 26 25Q12 29 11 20Q11 16 14 14Z"/>
      </g>
      <path fill="#eeac89" d="M22 12Q21 5 24 4Q26 6 23 12ZM15 13Q9 5 12 4Q15 6 18 13Z"/>
      <path fill="#e4aa7f" d="M6 29Q7 33 14 34L11 35H8ZM12 20Q17 25 27 23Q16 29 12 20ZM21 27L24 29V32L26 35L24 35L20 31Z"/>
      <path fill="none" stroke="#854127" stroke-width="1.4" d="M10 27Q17 26 16 33H19L20 35M21 30L21 33"/>
      <path fill="#ff9c7a" d="M16 21H20V23H16Z"/>
      <path fill="#391716" d="M22 17H25V21H22ZM28 20H31V22H29Z"/>
      <path fill="white" d="M22 17H23V18H22Z"/>
      ${scarf?`<g stroke="#601c10" stroke-width="1.5" stroke-linejoin="round">
        <path fill="#b61828" d="M16 25L14 32L10 31L11 26L5 25L7 21L14 23Z"/>
        <path fill="#f42527" d="M12 21Q16 25 25 25V29Q15 29 11 25Z"/>
      </g><path fill="#ff7d4d" d="M14 24L22 26V27L14 25ZM7 22H10V23H7Z"/>`:''}`,scarf?'rb-scarf':'rb-friend');
  }
  const red=bunny(true),plain=bunny(false);
  const brim=svg(40,36,`<ellipse cx="20" cy="7" rx="19" ry="6" fill="#20121c" stroke="#411a0e" stroke-width="2"/>`,'rb-brim');
  const hat=svg(40,36,`
    <path fill="#281920" stroke="#331208" stroke-width="2" d="M3 8H37L35 31Q20 39 5 31Z"/>
    <path fill="#51262a" d="M5 11H16L14 33L6 31ZM33 12H36L34 31L30 33Z"/>
    <path fill="#72312a" d="M8 12H11L10 31H9Z"/>
    <path fill="#d6321c" stroke="#50160e" stroke-width="2" d="M4 11Q20 16 36 11V17Q20 23 4 17Z"/>
    <path fill="#ff7741" d="M7 14L14 15V17L7 16Z"/>
    <path fill="#471f1d" stroke="#35160d" stroke-width="2" d="M1 7Q20 15 39 7V10Q20 20 1 10Z"/>
    <path stroke="#98513a" stroke-width="1" fill="none" d="M2 8Q20 15 38 8"/>`,'rb-crown');
  const vortex=svg(76,24,`
    <ellipse cx="38" cy="12" rx="34" ry="9" fill="#372141"/>
    <path fill="none" stroke="#ffc454" stroke-width="2" d="M15 2Q70 -2 73 11Q73 19 33 21Q-8 20 5 9Q18 0 57 8"/>
    <path fill="none" stroke="#fff0c0" stroke-width="2" d="M36 22Q7 21 3 15Q-1 9 15 6M42 3Q74 3 65 11Q61 18 28 16"/>`,'rb-hole');
  let teleport=null,speechTimer=0;
  function back(){
    if(!teleport)return false;
    const {timer,finish}=teleport;
    teleport=null;
    clearTimeout(timer);
    finish();
    return true;
  }

  function tavern(layer,upstairs){
    const speaker=(id,title,body)=>'<button type="button" data-rabbit="'+id+'" aria-label="'+title+'">'+body+'</button>';
    layer.innerHTML=(upstairs?'':speaker('scarf','听听红围巾小兔说什么',red))+
      speaker('friend','听听小白兔说什么',plain)+'<span class="rb-line" role="status" hidden></span>';
    const bubble=layer.querySelector('.rb-line');
    const lines=upstairs?[['friend','……咦？']]:[['scarf','魔术都是骗人的'],['friend','哈哈，就是。']];
    let index=0;
    function speak(){
      clearTimeout(speechTimer);
      const [who,words]=lines[index++];
      layer.dataset.speaking=who;
      bubble.hidden=false;
      bubble.textContent=words;
      speechTimer=setTimeout(index<lines.length?speak:()=>{
        delete layer.dataset.speaking;
        bubble.hidden=true;
        bubble.textContent='';
        index=0;
      },1850);
    }
    layer.onclick=e=>{
      if(!e.target.closest('[data-rabbit]'))return;
      if(index===lines.length)index=0;
      house.play('rabbit');
      speak();
    };
  }

  function study(layer,read,flag,earn){
    layer.innerHTML='<button type="button" data-rabbit="hat"></button>';
    const button=layer.firstElementChild;
    function draw(upstairs){
      button.setAttribute('aria-label',upstairs?'把红围巾小兔送回一楼':'翻开魔术帽');
      button.innerHTML=upstairs?brim+'<span class="rb-opening">'+red+'</span>'+hat:'';
      button.classList.toggle('rb-full',upstairs);
    }
    draw(!!read('scarfUpstairs'));
    button.onclick=()=>{
      if(teleport)return;
      const take=!read('scarfUpstairs');
      flag('scarfUpstairs',take);
      house.play(take?'up':'down');
      if(take)earn('redScarf','红围巾','楼下那只说魔术都是骗人的小兔，戴着同一条红围巾，从二楼的礼帽里探出了头。');
      if(reduced.matches){draw(take);return;}
      draw(true);
      button.insertAdjacentHTML('beforeend',vortex);
      button.classList.add(take?'rb-arrive':'rb-return');
      teleport={timer:setTimeout(back,690),finish(){
        button.classList.remove('rb-arrive','rb-return');
        draw(take);
      }};
    };
  }

  function mount({world,scene,read,flag,earn}){
    back();
    clearTimeout(speechTimer);
    world.querySelector('.rb-layer')?.remove();
    if(scene!=='tavern'&&scene!=='study')return;
    const layer=document.createElement('div');
    layer.className='rb-layer';
    world.append(layer);
    if(scene==='tavern')tavern(layer,!!read('scarfUpstairs'));
    else study(layer,read,flag,earn);
  }
  return {mount,back};
})();


'use strict';
const xiaojia=(()=>{
  // Shared pixel sprite. Eyelids, cheeks, tail and hat are independent layers.
  function portrait(){
    return `<svg class="jia-portrait" aria-hidden="true" viewBox="0 0 48 50" shape-rendering="crispEdges">
      <g class="sprite">
        <path fill="#482237" d="M15 12h16v2h4v2h3v4h2v6h2v3h3v2h1v5h-2v2h-5v4h2v2h-3v2h-6v-1h-3v2h-7v-2h-4v2h-6v-2H9v-3H7v-5H4v-2H2v-6h2v-2h4v-6h2v-4h2v-3h3Z"/>
        <path fill="#bea8cd" d="M15 16h20v2h2v4h1v7h3v2h3v4h-3v1h-4v6h1v2h-5v-1h-4v-1h-2v3h-4v-1h-2v-2h-4v2h-5v-2h-2v-7H6v-2H4v-3h4v-1h2v-7h2v-4h3Z"/>
        <path fill="#ffe6d7" d="M15 15h16v1h3v2h2v4h1v7h3v2h2v3h-4v-2h-2v8h-3v1h-3v-1h-5v3h-3v-2h-6v1h-3v-3h-2v-7H8v2H5v-4h3v-1h3v-8h2v-3h2Z"/>
        <path fill="#fffbe4" d="M14 18h19v2h2v5h1v7h-2v5h-3v1h-6v-1h-4v2h-4v-2h-3v-3h-2V23h2ZM5 30h4v2H5zm33 0h3v2h-3z"/>
        <path fill="#ffac91" d="M12 28h5v2h-5zm17 0h5v2h-5z"/>
        <g class="jia-sleep" fill="#57283b"><path d="M14 25h2v1h3v-1h2v2h-2v1h-3v-1h-2zm12 0h2v1h3v-1h2v2h-2v1h-3v-1h-2zM22 29h3v2h-3z"/></g>
        <g class="jia-eyes">
          <path fill="#482237" d="M16 22h3v1h1v5h-1v1h-3v-1h-1v-5h1zm12 0h3v1h1v5h-1v1h-3v-1h-1v-5h1zm-7 6h5v2h-1v2h-3v-2h-1z"/>
          <path fill="#fffef2" d="M16 23h2v2h-2zm12 0h2v2h-2z"/><path fill="#f06e69" d="M22 30h3v1h-3z"/>
        </g>
        <path fill="#672237" d="M17 33h4v1h5v-1h4v6h-4v-1h-5v1h-4z"/>
        <path fill="#c54442" d="M18 34h2v1h2v2h-2v1h-2zm9 0h2v4h-2v-1h-2v-2h2z"/>
        <path fill="#ffc259" d="M22 35h3v2h-3z"/>
        <g class="jia-hat">
          <path fill="#381933" d="M12 5h4V4h6V3h7v1h2v5h1v3h4v2h1v3h-3v1h-5v1h-6v1h-8v-1h-4v-1H9v-4h2v-1h2v-2h-1z"/>
          <path fill="#59456a" d="M14 7h5V6h6V5h4v5h1v4h-4v1h-7v1h-4v-5h-1z"/>
          <path fill="#342641" d="M20 7h5V6h4v3h-4v1h-5zm-8 8h6v1h6v-1h6v-1h4v2h-6v1h-6v1h-8v-1h-2z"/>
          <path fill="#b33739" d="M15 12h5v-1h6v-1h4v3h-5v1h-6v1h-4z"/>
          <path fill="#ef6a4a" d="M16 12h4v1h-4zM15 7h2v4h-2z"/>
          <path fill="#ffcf62" d="M26 9h2v2h2v2h-2v2h-2v-2h-2v-2h2z"/>
          <path fill="#fff2b1" d="M26 11h2v2h-2z"/>
        </g>
      </g>
      <g class="jia-sleep" fill="#fff0b3" stroke="#5e3225" paint-order="stroke" stroke-width="1.6">
        <path d="M36 7h5v2h-1v1h-1v1h2v2h-5v-2h1v-1h1V9h-2z"/>
        <path d="M41 0h6v2h-1v1h-1v1h-1v1h3v2h-6V5h1V4h1V3h1V2h-3z"/>
      </g>
      <path class="jia-spark" fill="#ffe884" d="M40 12h2v3h3v2h-3v3h-2v-3h-3v-2h3zM6 20h2v2h2v1H8v2H6v-2H4v-1h2z"/>
    </svg>`;
  }
  function room(){
    return `<div class="jia-stop ${scene==='study'?'home-left':''}">
      <button class="jia-button" data-do="xiaojia" aria-label="小加，点一下叫醒我" aria-expanded="false" aria-controls="jia-bubbles">${portrait()}</button>
      <div class="jia-bubbles" id="jia-bubbles" hidden>
        <button data-do="play-jia">${icon('spark')}玩耍</button>
        <button data-do="settings">${icon('gear')}设置</button>
      </div>
    </div>`;
  }
  const host=()=>root.querySelector('.jia-stop');
  function show(place,wake){
    place.classList.toggle('awake',wake);
    place.querySelector('.jia-bubbles').hidden=!wake;
    const btn=place.querySelector('.jia-button');
    btn.setAttribute('aria-expanded',String(wake));
    btn.setAttribute('aria-label',place.classList.contains('away')?'小加，点一下飞回来':wake?'小加，收起气泡':'小加，点一下叫醒我');
  }
  function close(){
    const place=host();
    if(!place?.classList.contains('awake')) return false;
    show(place,false);return true;
  }
  function fly(){
    const place=host();
    place.classList.toggle('away');
    show(place,false);
    place.classList.remove('flying');
    void place.offsetWidth;
    place.classList.add('flying');
    place.querySelector('.jia-button').focus({preventScroll:true});
    clearTimeout(place.landing);
    place.landing=setTimeout(()=>place.classList.remove('flying'),1080);
  }
  function tap(){
    const place=host();
    if(place.classList.contains('away')) return fly();
    show(place,!place.classList.contains('awake'));
  }
  function init(){
    root.addEventListener('pointerdown',e=>{if(!e.target.closest('.jia-stop')) close();});
    root.addEventListener('click',e=>{if(!e.target.closest('.jia-stop')) close();});
  }
  return {portrait,room,init,close,tap,fly};
})();

/* René's demitasse. Coordinates stay in the tabletop's 168 x 60 grid. */
window.BreadTrick=(()=>{
  'use strict';
  const labels={
    crumbs:'桌上两颗面包球，雷内的指尖还有一颗。旁边是一只空咖啡杯。',
    crumbsIn:'桌上的两颗面包球先后落进杯里，第三颗还在指尖。',
    crumbsPocket:'第三颗面包球放进了上衣口袋，杯里只有两颗。',
    crumbsToss:'第三颗面包球被弹走了，杯里只有两颗。',
    crumbsOut:'杯子倾倒，面包球滚了出来。一颗，两颗……三颗！'
  };
  const ink='#301820',cream='#fff4da',honey='#d79240',tan='#e8af82';
  const path=(fill,d)=>'<path fill="'+fill+'" d="'+d+'"/>';
  const shadow=path('#120e2080','M-8 6h16v3H-8zM-6 5H6v5H-6z');
  const bread=path(ink,'M-4 -7H4v2h2v2h1v7H5v2H3v1h-7V5h-2V3h-1v-7h3Z')+
    path(tan,'M-3 -5H3v2h2v6H3v2h-6V3h-2v-6h2Z')+
    path(cream,'M-3 -5H3v2h1v4H2v2h-5V2h-2v-5h2Z')+
    path('#fffef0','M-3 -3h4v2h-4Z')+path('#f7d5a4','M2 -1h2v2H2ZM-2 2h2v2h-2Z');
  const saucer=path('#120e2066','M91 48h56v5h-6v2H96v-2h-5Z')+
    path(ink,'M94 40h50v2h4v6h-4v3h-6v2h-38v-2h-6v-3h-4v-6h4Z')+
    path(tan,'M93 43h52v4h-4v2h-5v1h-34v-1h-5v-2h-4Z')+
    path(cream,'M96 42h46v1h3v2h-5v2h-42v-2h-5v-2h3Z')+
    path('#bb7554','M103 42h32v2h-4v1h-24v-1h-4Z');

  // Keep the front lip in front of the falling crumbs and the far rim behind.
  const handle=path(ink,'M135 21h10v2h3v3h2v9h-2v3h-4v2h-11v-7h8v-2h1v-3h-7Z')+
    path(cream,'M136 24h8v2h3v8h-3v3h-8v-2h6v-2h2v-6h-8Z');
  const rim=path(ink,'M99 20h3v-2h5v-2h24v2h5v2h3v9H99Z')+
    path(cream,'M102 22h3v-2h5v-1h18v1h5v2h3v5h-34Z')+
    path('#b68065','M105 23h5v-2h18v2h5v5h-28Z')+
    path('#eac099','M108 24h6v-1h13v1h4v4h-23Z');
  const bowl=path(ink,'M99 24h3v1h5v1h24v-1h5v-1h3v10h-2v4h-3v3h-4v3h-22v-3h-4v-3h-3v-4h-2Z')+
    path(tan,'M102 25h5v1h24v-1h5v8h-2v4h-3v2h-3v2h-18v-2h-3v-2h-3v-4h-2Z')+
    path(cream,'M102 25h5v1h24v8h-2v3h-3v2h-15v-2h-4v-3h-3v-2h-2Z')+
    path(honey,'M102 27h5v1h24v-1h5v2h-5v1h-24v-1h-5Z')+
    path('#fffef0','M106 31h5v4h-5ZM112 27h8v1h-8Z');
  function balls(xs,action){
    return xs.map((x,i)=>'<g transform="translate('+x+' 42)" style="--dx:'+(action==='drop'?119-x:102-x)+'px;--beat:'+
      (action==='drop'?i*400:350+i*310)+'ms"><g class="vb-shade">'+shadow+'</g>'+
      '<g class="vb-'+action+'" data-crumb="'+(i+1)+'">'+bread+'</g></g>').join('');
  }
  function show(figure,key){
    if(!Object.prototype.hasOwnProperty.call(labels,key))return false;
    const pouring=key==='crumbsOut',dropping=key==='crumbsIn';
    const table=key==='crumbs'?balls([42,64],'rest'):pouring?balls([27,51,75],'roll'):'';
    figure.classList.add('vp-bread');
    figure.dataset.vignette=key;
    figure.setAttribute('role','img');
    figure.setAttribute('aria-label',labels[key]);
    figure.innerHTML='<svg viewBox="0 0 168 60" shape-rendering="crispEdges" aria-hidden="true">'+
      saucer+'<g class="vb-cup">'+handle+rim+(dropping?balls([42,64],'drop'):'')+bowl+'</g>'+table+'</svg>';
    return true;
  }
  return {show};
})();

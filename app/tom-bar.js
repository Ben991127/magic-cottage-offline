'use strict';
// The bar stays clear until Tom serves the fox. Shows start with Tom.
const TomBar=(()=>{
  function counter(trigger,art,state){
    let html=trigger('tomGuest','坐在吧台外的狐狸',art('fox-seated'),'tom-guest');
    if(state.finds.tomEgg)html+='<svg class="tom-drink" viewBox="-18 -24 42 46" aria-hidden="true">'+TomActs.beer+'</svg>';
    if(state.finds.tomReopen)html+='<span class="tom-sign" aria-hidden="true">Tom-Foolery</span>';
    return html;
  }
  function book(trigger){
    return trigger('tomBook','书架上烫金的第 77 号书','<span>77</span>','tom-spine');
  }
  function show(el,key){
    if(key==='tmBook'){
      el.innerHTML='<div class="tom-pages"><div><i data-visitor-art="vernon"></i><b>Revelations</b><small>№ 77 / 300</small></div>'+
        '<div lang="en">To Tom,<br>a real credit<br>to our art.<em>D.V.</em></div></div>';
    }else if(key==='tmReopen'){
      el.innerHTML='<div class="tom-lights"><span>♦</span> Tom-Foolery <span>♦</span><small>MAGIC BAR THEATRE</small></div>';
    }else return false;
    return true;
  }
  return {counter,book,show};
})();

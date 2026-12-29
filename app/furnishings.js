// Coordinates use the same view boxes as the house and tavern artwork.
// Keep the outer frame fixed, and hinge only the wood inside the curved reveal.
const furnishings=(()=>{
  const door=`<svg class="doorway" viewBox="0 0 863 1823" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <clipPath id="inner-door"><path d="M339 1464V1279C339 1223 379 1182 432 1182S525 1223 525 1279V1464Z"/></clipPath>
      <linearGradient id="hall" x2="0" y2="1"><stop stop-color="#703311"/><stop offset=".27" stop-color="#f89e2b"/><stop offset=".72" stop-color="#ffe482"/><stop offset="1" stop-color="#ffb139"/></linearGradient>
    </defs>
    <g clip-path="url(#inner-door)">
      <path d="M330 1170h205v299H330z" fill="url(#hall)"/>
      <g class="door-leaf">
        <g clip-path="url(#inner-door)"><image href="assets/garden-close.png" width="863" height="1823"/></g>
        <path d="M435 1184C482 1184 522 1223 522 1279V1464" stroke="#42200e" stroke-width="7" fill="none"/>
        <path d="M526 1279V1464" stroke="#ec892d" stroke-width="3"/>
      </g>
    </g>
    <path d="M500 1471h28l20 17h-75z" fill="#ffe17c" opacity=".52"/>
  </svg>`;

  // The shaker and the stream share one coordinate system regardless of screen ratio.
  const bar=`<svg class="countertop" viewBox="0 0 910 1728" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id="glass" x2="1" y2="0">
        <stop stop-color="#f9e0a0" stop-opacity=".87"/><stop offset=".19" stop-color="#ffefd1" stop-opacity=".44"/>
        <stop offset=".6" stop-color="#ffcf8d" stop-opacity=".14"/><stop offset=".87" stop-color="#ac5534" stop-opacity=".52"/><stop offset="1" stop-color="#fff1b5" stop-opacity=".86"/>
      </linearGradient>
      <linearGradient id="cocktail" x2="0" y2="1"><stop stop-color="#ffad32"/><stop offset=".26" stop-color="#f25624"/><stop offset="1" stop-color="#a42618"/></linearGradient>
      <clipPath id="bowl"><path d="M285 539Q290 580 332 582Q374 580 379 539Z"/></clipPath>
    </defs>
    <ellipse class="shaker-shadow" cx="256" cy="516" rx="43" ry="13" fill="#662006" opacity=".52"/>
    <g class="shaker">
      <svg x="220" y="388" width="72" height="130" viewBox="1686 161 242 449" preserveAspectRatio="none" overflow="hidden">
        <image href="assets/guest.png" width="2172" height="724"/>
      </svg>
    </g>
    <ellipse cx="339" cy="618" rx="47" ry="13" fill="#5f240b" opacity=".5"/>
    <g stroke-linejoin="round" stroke="#572311" stroke-width="6">
      <ellipse cx="332" cy="613" rx="31" ry="8" fill="#c88046"/>
      <path d="M323 580H341L338 591V603L351 611H313L326 603V591Z" fill="#ffdf97"/>
      <path d="M279 536Q284 579 325 586H339Q380 579 385 536" fill="url(#glass)"/>
      <ellipse cx="332" cy="536" rx="53" ry="11" fill="#d88749"/>
    </g>
    <path d="M331 589V606M307 614H324" stroke="#fff6ce" stroke-width="4"/>
    <ellipse cx="332" cy="535" rx="49" ry="8" fill="#a04a23" stroke="#ffcd83" stroke-width="3"/>
    <path d="M285 538Q299 579 331 582Q363 580 379 538Q332 553 285 538Z" fill="url(#glass)"/>
    <g clip-path="url(#bowl)">
      <g class="liquid">
        <path d="M284 549H380V593H284Z" fill="url(#cocktail)"/>
        <ellipse cx="332" cy="549" rx="47" ry="7" fill="#f68b26"/>
        <path d="M293 551Q331 560 371 551" fill="none" stroke="#ffd469" stroke-width="3"/>
      </g>
    </g>
    <path class="pour-stream" d="M328 496Q333 509 332 528V582" fill="none" stroke="#ffc155" stroke-width="7"/>
    <path class="pour-stream" d="M327 496Q331 509 330 528V582" fill="none" stroke="#fff2b7" stroke-width="2"/>
    <path d="M285 535Q331 551 379 535M295 543L298 553L305 560M366 549L362 556" fill="none" stroke="#ffefbc" stroke-width="5"/>
    <path d="M295 532H312M309 565H314" stroke="#fffadf" stroke-width="4"/>
  </svg>`;
  return {door,bar};
})();

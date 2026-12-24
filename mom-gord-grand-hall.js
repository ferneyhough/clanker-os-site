/* Mom & Gord Grand Hall — additive enhancement; existing rooms and wiring remain authoritative. */
(function(){
 "use strict";
 var installed=false,observer=null;
 function safeText(v){return String(v==null?"":v).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
 function profile(){try{return (window.STATE&&STATE.profile)||"Family"}catch(_){return "Family"}}
 function lineFor(p){return ({
  Mom:"A lovely, easy place to make something, put on a favourite show, and keep the day simple.",
  Gord:"The big screen, the game board and the radio are one tap away. Pick your seat.",
  Linc:"Your game corner is ready. Build, play and keep your wins together.",
  Blake:"Your corner is ready too. Pick a game, make something or join the family world.",
  Guest:"Explore the open rooms: watch, listen, create and play.",
  Jef:"Everything in the house, brought together. Choose what matters now."
 })[p]||"A calmer, brighter front door to everything the family can do together."}
 function markup(){
  var p=profile(),d=new Date(),date=d.toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"});
  var time=d.toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit"});
  return '<section class="mg-grandhall" id="mgGrandHall" aria-label="Mom and Gord family hub">'+
   '<div class="mg-kicker"><i></i> THE FAMILY HOUSE <span style="opacity:.5">/</span> MOM &amp; GORD EDITION</div>'+
   '<div class="mg-head"><div><h2>Good to have you home.<br><em>What shall we do?</em></h2><p>'+safeText(lineFor(p))+'</p></div>'+
   '<div class="mg-date"><strong>'+safeText(time)+'</strong>'+safeText(date)+'<br><span>'+safeText(p)+"'s space</span></div></div>"+
   '<div class="mg-actions">'+
   '<button class="mg-action" data-go="tvguide"><span class="mg-icon">▣</span><strong>Watch together</strong><small>Live guide, favourites and the big screen</small></button>'+
   '<button class="mg-action" data-go="pictures"><span class="mg-icon">✿</span><strong>Make a picture</strong><small>Colouring, picture creation and keepsakes</small></button>'+
   '<button class="mg-action" data-go="sports"><span class="mg-icon">🏒</span><strong>Game night</strong><small>Scores, schedules, match centre and play</small></button>'+
   '<button class="mg-action" data-go="gamehub"><span class="mg-icon">🎮</span><strong>Play a game</strong><small>Family games, challenges and achievements</small></button>'+
   '<button class="mg-action" data-go="radio"><span class="mg-icon">♫</span><strong>Put the radio on</strong><small>Stations and listening, all in one place</small></button>'+
   '<button class="mg-action" data-go="mycreations"><span class="mg-icon">▤</span><strong>Our keepsakes</strong><small>Saved creations and things worth keeping</small></button>'+
   '</div><div class="mg-bottom"><div class="mg-live"><span><b>Connected services</b> <i>·</i> check on demand</span><span>Family controls stay in their own rooms</span></div>'+
   '<button type="button" class="mg-refresh" id="mgRefresh">↻ Check live connections</button></div>'+
   '<div class="mg-note" id="mgStatus" role="status" aria-live="polite">Live status is not assumed. Run a check to refresh the services this demo can reach.</div>'+
   '</section>';
 }
 function add(){
  var main=document.getElementById("main"),screen=main&&main.querySelector(".screen");
  if(!screen||!window.current||current!=="home")return;
  if(screen.querySelector("#mgGrandHall"))return;
  screen.insertAdjacentHTML("afterbegin",markup());
  var btn=document.getElementById("mgRefresh"),status=document.getElementById("mgStatus");
  if(btn)btn.addEventListener("click",function(){
   if(btn.disabled)return;
   btn.disabled=true;btn.textContent="Checking…";
   if(typeof window.probeWires==="function"){
    try{var result=window.probeWires(true);Promise.resolve(result).catch(function(){}).finally(function(){
     btn.disabled=false;btn.textContent="↻ Check live connections";
     status.textContent="Connection check requested. Open the Diagnostics room for each source's detailed result.";
    })}catch(e){btn.disabled=false;btn.textContent="↻ Check live connections";status.textContent="The connection check could not start: "+e.message}
   }else{
    btn.disabled=false;btn.textContent="↻ Check live connections";
    status.textContent="Diagnostics are not available in this build. No service has been marked online.";
   }
  });
 }
 function start(){
  if(installed)return;installed=true;
  var main=document.getElementById("main");
  if(!main)return;
  add();
  if(window.MutationObserver){observer=new MutationObserver(function(){add()});observer.observe(main,{childList:true,subtree:true})}
  window.addEventListener("pageshow",add);
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
 setInterval(function(){var e=document.querySelector("#mgGrandHall .mg-date strong");if(e)e.textContent=new Date().toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit"})},30000);
})();

/* Mom & Gord live Coordinator — real source-backed jobs only.
   Runs in this browser on public, no-key data sources. It is not a remote worker service. */
(function () {
  "use strict";
  var AUDIT_KEY = "mom-gord-live-coordinator-v1";
  var history = [];
  try { history = JSON.parse(localStorage.getItem(AUDIT_KEY) || "[]"); if (!Array.isArray(history)) history = []; } catch (_) { history = []; }
  var active = Object.create(null);
  function escText(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function saveHistory() { try { localStorage.setItem(AUDIT_KEY, JSON.stringify(history.slice(0, 30))); } catch (_) {} }
  function localDate() { var d = new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
  function api(url) {
    if (typeof liveJSON === "function") return liveJSON(url, 18000);
    return fetch(url, {cache:"no-store"}).then(function(r){if(!r.ok)throw new Error("HTTP "+r.status);return r.json();});
  }
  var SOURCES = {
    guide: {label:"Canadian TV listings", url:function(){return "https://api.tvmaze.com/schedule?country=CA&date="+localDate();}, parse:function(d){return (Array.isArray(d)?d:[]).length+" programme listings returned for "+localDate()+"."}},
    sports: {label:"ESPN NHL scoreboard", url:function(){return "https://site.api.espn.com/apis/site/v2/sports/hockey/nhl/scoreboard?limit=30";}, parse:function(d){var a=d&&d.events||[];return a.length+" NHL event records returned"+(a.length?" — "+a.slice(0,4).map(function(e){return e.name||e.shortName||"Event"}).join("; "):"")+". ";}},
    weather: {label:"Open-Meteo local weather", url:function(){return "https://api.open-meteo.com/v1/forecast?latitude=42.78&longitude=-81.18&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=3&timezone=auto";}, parse:function(d){var c=d.current||{};return "St. Thomas area: "+c.temperature_2m+"°C, feels "+c.apparent_temperature+"°C, wind "+c.wind_speed_10m+" km/h. Three-day forecast received."}},
    radio: {label:"Canadian radio directory", url:function(){return "https://de1.api.radio-browser.info/json/stations/bycountry/canada?limit=30&order=votes&reverse=true&hidebroken=true";}, parse:function(d){return (Array.isArray(d)?d.length:0)+" Canadian station records returned."}},
    news: {label:"Hacker News headlines", url:function(){return "https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=8";}, parse:function(d){var a=d&&d.hits||[];return a.length+" current front-page stories returned."}},
    books: {label:"Open Library search", url:function(){return "https://openlibrary.org/search.json?q=family+books&limit=8";}, parse:function(d){return (d&&d.numFound||0)+" catalogue matches; first "+((d&&d.docs||[]).length)+" records loaded."}},
    holidays: {label:"Canadian public holidays", url:function(){return "https://date.nager.at/api/v3/PublicHolidays/"+new Date().getFullYear()+"/CA";}, parse:function(d){return (Array.isArray(d)?d.length:0)+" Canadian holiday records returned for "+new Date().getFullYear()+"."}}
  };
  function wireFor(id) { return ({guide:"guide",sports:"sports",weather:"weather",radio:"radio",news:"news",books:"library",holidays:"canada"})[id]; }
  function runSource(id) {
    var s = SOURCES[id];
    if (!s) return Promise.reject(new Error("Unknown live task."));
    return api(s.url()).then(function(data) {
      var summary = s.parse(data);
      var item = {id:id,label:s.label,at:Date.now(),ok:true,summary:summary};
      history.unshift(item); saveHistory();
      return {summary:summary, data:data};
    });
  }
  function runDiagnostics() {
    var ids = Object.keys(SOURCES);
    return Promise.all(ids.map(function(id) {
      return runSource(id).then(function(r){return {id:id,ok:true,summary:r.summary};},function(e){
        var item={id:id,label:SOURCES[id].label,at:Date.now(),ok:false,summary:String(e&&e.message||e)};
        history.unshift(item);saveHistory();return {id:id,ok:false,summary:item.summary};
      });
    })).then(function(results) {
      var ok=results.filter(function(x){return x.ok;}).length;
      var summary=ok+" of "+results.length+" live source checks answered. "+results.filter(function(x){return !x.ok;}).map(function(x){return SOURCES[x.id].label+": "+x.summary;}).join(" | ");
      if (!ok) throw new Error(summary);
      return {summary:summary, partial:ok!==results.length, results:results};
    });
  }
  function addJob(title, taskId) {
    var job = (typeof J === "function")
      ? J(title, "jobs", "Coordinator", "Live sources", "running", "Local Coordinator", "Requesting live data from "+(SOURCES[taskId] ? SOURCES[taskId].label : "public services")+".")
      : {t:title,room:"jobs",mode:"Coordinator",field:"Live sources",st:"running",who:"Local Coordinator",note:"Requesting live data.",prog:2};
    job.realJob=true; job.realTask=taskId; job.prog=2; job.startedAt=Date.now();
    if (typeof jobInit==="function") jobInit(job);
    STATE.jobs.unshift(job);
    STATE.jobsUpdated=Date.now();
    if (typeof jobFeedPush==="function") jobFeedPush("Local Coordinator started a real source task: "+title+".",job);
    if (typeof logAct==="function") logAct("Live task started: "+title+".");
    if (typeof updateJobLiveUI==="function") updateJobLiveUI(true);
    return job;
  }
  function setTaskOutput(message, error) {
    var out=document.getElementById("realCoordOutput");
    if(out){out.className="mg-coord-output"+(error?" is-error":"");out.textContent=message;}
    var stamp=document.getElementById("realCoordStamp");
    if(stamp)stamp.textContent="Last activity: "+new Date().toLocaleTimeString();
  }
  function runTask(id, button) {
    if(active[id]) return;
    var title=id==="diagnostics"?"Test all live connections":SOURCES[id].label+" refresh";
    var job=addJob(title,id);
    active[id]=true;
    if(button){button.disabled=true;button.textContent="Connecting…";}
    setTaskOutput("Connecting to "+(id==="diagnostics"?"all configured public services":SOURCES[id].label)+"…");
    var work=id==="diagnostics"?runDiagnostics():runSource(id);
    work.then(function(result){
      job.st="done";job.prog=100;job.doneAt=Date.now();job.note=result.summary;job.lastResult=result.summary;
      if(typeof jobFeedPush==="function")jobFeedPush("Verified live source result: "+title+". "+result.summary,job);
      if(typeof logAct==="function")logAct("Live task completed: "+title+".");
      setTaskOutput(result.summary+(result.partial?" Some services did not answer; see the connection board for their individual states.":""));
      if(typeof toast==="function")toast("Live data received — "+title+".");
    }).catch(function(err){
      job.st="blocked";job.note="Live source did not answer: "+String(err&&err.message||err);job.lastResult=job.note;
      if(typeof jobFeedPush==="function")jobFeedPush("Live task blocked: "+title+" — "+job.note,job);
      setTaskOutput(job.note+" Nothing has been marked complete.",true);
      if(typeof toast==="function")toast("That live source did not answer. The task is left blocked, not faked.");
    }).then(function(){
      active[id]=false;STATE.jobsUpdated=Date.now();
      if(button){button.disabled=false;button.textContent=button.dataset.label;}
      if(typeof updateJobLiveUI==="function")updateJobLiveUI(true);
      renderHistory();
    });
  }
  function renderHistory() {
    var el=document.getElementById("realCoordHistory");
    if(!el)return;
    el.innerHTML=history.slice(0,8).map(function(h){
      return '<div class="mg-coord-history-row"><span class="wiredot '+(h.ok?"live":"down")+'"></span><div><b>'+escText(h.label)+'</b><small>'+escText(h.summary)+'</small></div><time>'+new Date(h.at).toLocaleTimeString([], {hour:"numeric",minute:"2-digit"})+'</time></div>';
    }).join("") || '<p class="wp-note">No Coordinator tasks run yet. Choose a real source task above.</p>';
  }
  function installStyles() {
    if (document.getElementById("mg-coord-styles")) return;
    var style=document.createElement("style"); style.id="mg-coord-styles";
    style.textContent=".mg-coord-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:14px 0}.mg-coord-action{display:flex;flex-direction:column;gap:7px;text-align:left;min-height:92px;padding:13px;border:1px solid var(--line);border-radius:13px;background:linear-gradient(145deg,var(--panel2),var(--panel));color:var(--ink)}.mg-coord-action:hover{border-color:var(--cyan);box-shadow:0 0 14px rgba(57,214,232,.14)}.mg-coord-action:disabled{opacity:.55;cursor:wait}.mg-coord-action b{color:var(--brass2)}.mg-coord-action small,.mg-coord-history-row small{color:var(--muted);line-height:1.45}.mg-coord-output{padding:13px 15px;border:1px solid var(--cyan-dim);border-radius:12px;background:rgba(57,214,232,.06);line-height:1.55;white-space:pre-wrap}.mg-coord-output.is-error{border-color:var(--warn);background:rgba(251,191,36,.06)}.mg-coord-history-row{display:grid;grid-template-columns:12px minmax(0,1fr) auto;gap:10px;align-items:start;padding:9px 0;border-bottom:1px solid var(--line)}.mg-coord-history-row b,.mg-coord-history-row small{display:block}.mg-coord-history-row time{font-size:12px;color:var(--muted)}@media(max-width:900px){.mg-coord-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:520px){.mg-coord-grid{grid-template-columns:1fr}}";
    document.head.appendChild(style);
  }
  function installPanel() {
    installStyles();
    var board=document.getElementById("jobBoard");
    if(!board || document.getElementById("realCoordPanel"))return;
    var panel=document.createElement("section");
    panel.id="realCoordPanel";
    panel.className="card mb";
    panel.innerHTML='<div class="row spread"><div><h3 style="margin:0">Local Coordinator · live connections</h3><p class="wp-note mt">This Coordinator runs actual public-data jobs in this browser. No remote Coordinator API is configured in this static demo, so no remote workers are claimed.</p></div><span class="pill cyan">Browser worker</span></div>'+
      '<div class="mg-coord-grid">'+
      '<button class="mg-coord-action" data-real-task="diagnostics" data-label="Test all live connections"><b>◉ Test all live connections</b><small>Check every configured public source and report partial failures.</small></button>'+
      '<button class="mg-coord-action" data-real-task="guide" data-label="Refresh TV listings"><b>▣ Refresh TV listings</b><small>Fetch today’s Canadian programme schedule from TVmaze.</small></button>'+
      '<button class="mg-coord-action" data-real-task="sports" data-label="Refresh NHL scores"><b>🏒 Refresh NHL scores</b><small>Fetch current NHL events from ESPN.</small></button>'+
      '<button class="mg-coord-action" data-real-task="weather" data-label="Refresh local weather"><b>☁ Refresh local weather</b><small>Fetch current conditions and a three-day forecast.</small></button>'+
      '<button class="mg-coord-action" data-real-task="radio" data-label="Refresh Canadian radio"><b>♫ Refresh Canadian radio</b><small>Fetch real station records from Radio Browser.</small></button>'+
      '<button class="mg-coord-action" data-real-task="news" data-label="Refresh headlines"><b>▤ Refresh headlines</b><small>Fetch current front-page stories.</small></button>'+
      '<button class="mg-coord-action" data-real-task="books" data-label="Refresh book catalogue"><b>▧ Refresh book catalogue</b><small>Query Open Library’s public catalogue.</small></button>'+
      '<button class="mg-coord-action" data-real-task="holidays" data-label="Refresh Canadian holidays"><b>◷ Refresh Canadian holidays</b><small>Fetch this year’s public holiday calendar.</small></button>'+
      '</div><div id="realCoordOutput" class="mg-coord-output">Ready. Choose a real task; it will only complete after a source returns data.</div><div id="realCoordStamp" class="wp-note">No live task run in this session.</div>'+
      '<h4 class="mt">Actual Coordinator activity</h4><div id="realCoordHistory"></div>'+
      '<p class="wp-note mt">Research leads and income pipelines elsewhere on this board remain planning checklists. They do not contact people, move money, or perform external work.</p>';
    board.insertAdjacentElement("afterend",panel);
    panel.querySelectorAll("[data-real-task]").forEach(function(b){
      b.dataset.label=b.getAttribute("data-label");
      b.addEventListener("click",function(){runTask(b.dataset.realTask,b);});
    });
    renderHistory();
  }
  function watchPage() {
    installPanel();
    var observer=new MutationObserver(function(){installPanel();});
    observer.observe(document.body,{childList:true,subtree:true});
    /* Keep observing for the life of the page so the panel returns after every navigation. */
  }
  /* Replace the demo's synthetic progress narrative with honest local-worker status. */
  try {
    if(typeof jobLiveLine==="function") jobLiveLine=function(){
      var c=jobCounts();
      return "Local Coordinator ready — "+c.queued+" reminders queued, "+c.blocked+" blocked, "+c.done+" completed. Only source-backed tasks run; no remote agent is connected.";
    };
    if(typeof jobStep==="function") jobStep=function(j){return j&&j.realJob?"Waiting for the live source response":"Reminder only — no worker is running this item";};
    if(typeof jobDrawerLine==="function") jobDrawerLine=function(j){
      if(j&&j.realJob)return j.st==="done"?"Completed from a real source response: "+(j.lastResult||j.note):j.st==="blocked"?"Blocked by the live source: "+j.note:"Live source task running.";
      return "Saved reminder only. It does not run in the background. Use the Local Coordinator panel for real connected tasks.";
    };
    if(typeof jobLiveAnswer==="function") jobLiveAnswer=function(){return "The Local Coordinator can run real public-source refreshes in this browser. Remote agents, private accounts and server-side DVR are not connected in this demo.";};
    if(Array.isArray(STATE.jobs)) STATE.jobs.forEach(function(j){
      if(j.st==="running"&&!j.realJob){j.st="queued";j.prog=0;j.note="Saved reminder only — synthetic progress disabled. Run a source-backed task in the Local Coordinator panel.";j.startedAt=null;}
    });
    if(Array.isArray(STATE.jobFeed)){
      STATE.jobFeed=STATE.jobFeed.filter(function(x){return !/passing jobs hand to hand|started the early-warning sweep|verdict engine is on watch/i.test(x.t||"");});
      if(typeof jobFeedPush==="function")jobFeedPush("Local Coordinator initialised. Synthetic worker activity disabled; source-backed jobs run only on request.",null);
    }
    STATE.jobsUpdated=Date.now();
  } catch (_) {}
  /* A Refresh now control must execute a real matching fetch, never a timer pretending to refresh. */
  document.addEventListener("click",function(e){
    var b=e.target&&e.target.closest?e.target.closest("[data-fresh]"):null;
    if(!b)return;
    e.preventDefault();e.stopImmediatePropagation();
    var fr=STATE.fresh&&STATE.fresh[+b.dataset.fresh];
    var label=fr?String(fr[0]):"";
    var id=/guide|tv|channel|programme/i.test(label)?"guide":
      /sport|score|hockey|leaf/i.test(label)?"sports":
      /weather/i.test(label)?"weather":
      /radio/i.test(label)?"radio":
      /news|headline/i.test(label)?"news":"diagnostics";
    runTask(id,null);
  },true);
  /* Mail is never silently marked sent. Open a real mail client; the owner presses Send there. */
  document.addEventListener("submit",function(e){
    if(!e.target||e.target.id!=="mailForm")return;
    e.preventDefault();e.stopImmediatePropagation();
    var to=(document.getElementById("mailTo").value||"").trim();
    var subj=(document.getElementById("mailSubj").value||"").trim();
    var body=(document.getElementById("mailBody").value||"").trim();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)){
      if(typeof toast==="function")toast("Enter a real email address. Nothing was sent; no mail account is connected to this demo.");
      return;
    }
    if(typeof logAct==="function")logAct("Opened an email draft in the device mail app for "+to+" — not sent.");
    if(typeof toast==="function")toast("Opening your mail app. Review it and press Send there; Clanker has not sent it.");
    window.location.href="mailto:"+encodeURIComponent(to)+"?subject="+encodeURIComponent(subj)+"&body="+encodeURIComponent(body);
  },true);
  /* Reword the PVR shelf honestly: it keeps a playable source shortcut, not a DVR recording. */
  document.addEventListener("click",function(e){
    var b=e.target&&e.target.closest?e.target.closest("#playerRecord"):null;
    if(b&&typeof toast==="function")setTimeout(function(){toast("PVR saves a playable source shortcut here; this static demo cannot capture a full DVR recording.");},0);
  },true);
  watchPage();
  window.addEventListener("online",function(){setTaskOutput("Back online. Run a live task to verify the source again.");});
  window.addEventListener("offline",function(){setTaskOutput("Browser is offline. Live tasks will stay blocked until a source can be reached.",true);});
})();
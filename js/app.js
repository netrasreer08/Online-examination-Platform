(() => {
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const grid = $("#examGrid"), modal = $("#examModal"), mount = $("#examMount");
  let category = "All", searchText = "", activeExam = null, answers = [], current = 0, secondsLeft = 0, timerId = null, startedAt = 0, toastId;
  const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const shuffle = arr => arr.map(v=>[Math.random(),v]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
  const fmt = n => `${String(Math.floor(n/60)).padStart(2,"0")}:${String(n%60).padStart(2,"0")}`;
  function toast(msg){const el=$("#toast");el.textContent=msg;el.classList.add("show");clearTimeout(toastId);toastId=setTimeout(()=>el.classList.remove("show"),2600)}
  function getSaved(){try{return JSON.parse(localStorage.getItem("exampro_saved")||"[]")}catch(e){return []}}
  function isSaved(id){return getSaved().includes(id)}
  function toggleSaved(id){const saved=getSaved();const next=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id];localStorage.setItem("exampro_saved",JSON.stringify(next));renderCards();renderDashboard();toast(next.includes(id)?"Exam saved to your dashboard.":"Exam removed from saved exams.")}
  function renderDashboard(){
    let history=[];try{history=JSON.parse(localStorage.getItem("exampro_history")||"[]")}catch(e){}
    const attempts=history.length, avg=attempts?Math.round(history.reduce((sum,h)=>sum+(h.pct||0),0)/attempts):0, best=attempts?Math.max(...history.map(h=>h.pct||0)):0;
    const stats=$("#dashboardStats");if(!stats)return;
    stats.innerHTML=`<div class="dashboard-stat"><span>📝</span><strong>${attempts}</strong><small>Exams completed</small></div><div class="dashboard-stat"><span>📈</span><strong>${avg}%</strong><small>Average score</small></div><div class="dashboard-stat"><span>🏆</span><strong>${best}%</strong><small>Best score</small></div><div class="dashboard-stat"><span>⭐</span><strong>${getSaved().length}</strong><small>Saved exams</small></div>`;
    $("#historyList").innerHTML=history.length?history.slice(0,6).map(h=>`<div class="history-row"><div class="history-badge">${h.pct>=70?"✓":"↗"}</div><div class="history-info"><strong>${escapeHtml(h.title)}</strong><small>${escapeHtml(h.category||"Practice")} · ${new Date(h.date).toLocaleDateString()}</small></div><strong class="history-score ${h.pct>=70?"correct-text":""}">${h.pct}%</strong></div>`).join(""):`<div class="dashboard-empty">No attempts yet. Complete an exam to see your progress here.</div>`;
    const saved=getSaved().map(id=>window.EXAM_DATA.find(e=>e.id===id)).filter(Boolean);
    $("#savedExamsList").innerHTML=saved.length?saved.map(e=>`<div class="saved-row"><div><strong>${escapeHtml(e.title)}</strong><small>${e.duration} min · ${e.questions.length} questions</small></div><button class="start-btn" data-saved-start="${e.id}">Start ↗</button></div>`).join(""):`<div class="dashboard-empty">Save an exam using ☆ Save on any exam card.</div>`;
    $$('[data-saved-start]').forEach(b=>b.addEventListener('click',()=>showInstructions(b.dataset.savedStart)));
  }
  function exportHistory(){
    let history=[];try{history=JSON.parse(localStorage.getItem("exampro_history")||"[]")}catch(e){}
    if(!history.length){toast("There are no results to export yet.");return}
    const rows=[["Exam","Category","Score (%)","Correct","Total","Wrong","Unanswered","Duration","Date"],...history.map(h=>[h.title,h.category,h.pct,h.correct,h.total,h.wrong,h.unanswered,h.duration,new Date(h.date).toLocaleString()])];
    const csv=rows.map(row=>row.map(v=>`"${String(v??"").replace(/"/g,'""')}"`).join(",")).join("\r\n");const blob=new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8;"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="exampro-results.csv";a.click();URL.revokeObjectURL(url);toast("Results exported as CSV.");
  }
  function renderCards(){
    const list=window.EXAM_DATA.filter(e=>(category==="All"||e.category===category)&&`${e.title} ${e.category} ${e.description}`.toLowerCase().includes(searchText.toLowerCase()));
    grid.innerHTML=list.length?list.map(e=>`<article class="exam-card"><div class="card-top"><div class="subject-icon ${e.tone}">${e.icon}</div><span class="difficulty ${e.level}">${e.level}</span></div><h3>${escapeHtml(e.title)}</h3><p>${escapeHtml(e.description)}</p><div class="exam-meta"><span>◷ ${e.duration} min</span><span>☷ ${e.questions.length} questions</span><span>★ ${e.questions.length} marks</span></div><div class="card-bottom"><span class="category-label">${escapeHtml(e.category)}</span><div class="card-actions"><button class="save-btn ${isSaved(e.id)?"saved":""}" data-save="${e.id}" aria-label="Save ${escapeHtml(e.title)}">${isSaved(e.id)?"★ Saved":"☆ Save"}</button><button class="start-btn" data-start="${e.id}">Start exam ↗</button></div></div></article>`).join(""):`<div class="empty-state">No exams found. Try another category or search term.</div>`;
    $$ ("[data-start]",grid).forEach(b=>b.addEventListener("click",()=>showInstructions(b.dataset.start)));
    $$ ("[data-save]",grid).forEach(b=>b.addEventListener("click",()=>toggleSaved(b.dataset.save)));
  }
  function showInstructions(id){
    const exam=window.EXAM_DATA.find(e=>e.id===id);if(!exam)return;
    mount.innerHTML=`<span class="eyebrow">EXAM OVERVIEW</span><h2 id="examTitle">${escapeHtml(exam.title)}</h2><p class="muted">${escapeHtml(exam.description)}</p><div class="result-stats" style="margin:22px 0"><div class="result-stat"><strong>${exam.questions.length}</strong><span>Questions</span></div><div class="result-stat"><strong>${exam.duration} min</strong><span>Duration</span></div><div class="result-stat"><strong>${exam.questions.length}</strong><span>Total marks</span></div></div><h3 style="font-size:14px">Before you begin</h3><ul class="muted" style="font-size:12px;line-height:2.1;padding-left:20px"><li>Choose one answer for each multiple-choice question.</li><li>Use the question navigator to move between questions.</li><li>The timer starts as soon as you begin and submits automatically at zero.</li><li>You can review correct answers and explanations after submission.</li><li>This is a demo quiz; results are calculated in your browser.</li></ul><button class="btn btn-primary full-width" id="beginExam">I understand — Start exam →</button>`;
    modal.hidden=false;$("#beginExam").addEventListener("click",()=>startExam(exam));
  }
  function startExam(exam){
    activeExam={...exam,questions:shuffle(exam.questions).map(q=>({...q,options:q.options.map((text,i)=>({text,correct:i===q.answer})).sort(()=>Math.random()-.5),answer:0}))};
    // Store correct option by text before options are randomized.
    activeExam.questions=shuffle(exam.questions).map(q=>{const correct=q.options[q.answer];const opts=shuffle(q.options);return {...q,options:opts,answer:opts.indexOf(correct)}});
    answers=Array(activeExam.questions.length).fill(null);current=0;secondsLeft=activeExam.duration*60;startedAt=Date.now();renderQuestion();clearInterval(timerId);timerId=setInterval(tick,1000);
  }
  function tick(){secondsLeft--;const timer=$("#examTimer");if(timer){timer.textContent=fmt(Math.max(0,secondsLeft));if(secondsLeft<=60)timer.classList.add("warning")}if(secondsLeft<=0){clearInterval(timerId);submitExam(true)}}
  function renderQuestion(){
    if(!activeExam)return;const q=activeExam.questions[current],total=activeExam.questions.length;
    mount.innerHTML=`<div class="exam-header"><div><span class="eyebrow">${escapeHtml(activeExam.category.toUpperCase())} ASSESSMENT</span><h2>${escapeHtml(activeExam.title)}</h2><p>Stay focused. You can review before submitting.</p></div><div class="timer" id="examTimer">${fmt(secondsLeft)}</div></div><div class="exam-progress-line"><span style="width:${(current+1)/total*100}%"></span></div><div class="exam-question-meta"><span>QUESTION ${current+1} OF ${total}</span><span>${answers.filter(a=>a!==null).length} ANSWERED</span></div><h3 class="exam-question">${escapeHtml(q.q)}</h3><div class="answer-list">${q.options.map((o,i)=>`<button class="answer-option ${answers[current]===i?"selected":""}" data-option="${i}"><span class="option-letter">${String.fromCharCode(65+i)}</span><span>${escapeHtml(o.text)}</span>${answers[current]===i?'<span style="margin-left:auto;color:var(--primary)">✓</span>':""}</button>`).join("")}</div><div class="exam-controls"><button class="btn btn-outline btn-small" id="prevQuestion" ${current===0?"disabled":""}>← Previous</button><span class="muted" style="font-size:10px">${total-current-1} remaining</span>${current===total-1?'<button class="btn btn-primary btn-small" id="submitExam">Submit exam ✓</button>':'<button class="btn btn-primary btn-small" id="nextQuestion">Next question →</button>'}</div><div class="question-map">${activeExam.questions.map((_,i)=>`<button class="map-question ${i===current?"current":""} ${answers[i]!==null?"answered":""}" data-map="${i}" aria-label="Question ${i+1}">${i+1}</button>`).join("")}</div>`;
    $$("[data-option]",mount).forEach(b=>b.addEventListener("click",()=>{answers[current]=Number(b.dataset.option);renderQuestion()}));
    $$("[data-map]",mount).forEach(b=>b.addEventListener("click",()=>{current=Number(b.dataset.map);renderQuestion()}));
    $("#prevQuestion").addEventListener("click",()=>{if(current>0){current--;renderQuestion()}});
    const next=$("#nextQuestion");if(next)next.addEventListener("click",()=>{if(current<total-1){current++;renderQuestion()}});
    const submit=$("#submitExam");if(submit)submit.addEventListener("click",()=>{const unanswered=answers.filter(a=>a===null).length;if(unanswered&&!confirm(`You have ${unanswered} unanswered question(s). Submit anyway?`))return;submitExam(false)});
  }
  function submitExam(auto){
    clearInterval(timerId);const total=activeExam.questions.length;let correct=0;activeExam.questions.forEach((q,i)=>{if(answers[i]===q.answer)correct++});
    const wrong=answers.filter((a,i)=>a!==null&&a!==activeExam.questions[i].answer).length,unanswered=answers.filter(a=>a===null).length,pct=Math.round(correct/total*100),elapsed=Math.round((Date.now()-startedAt)/1000);
    const result={title:activeExam.title,category:activeExam.category,correct,total,wrong,unanswered,pct,date:new Date().toISOString(),duration:fmt(elapsed),answers:answers.slice(),questions:activeExam.questions};
    try{const history=JSON.parse(localStorage.getItem("exampro_history")||"[]");history.unshift({...result,questions:undefined,answers:undefined});localStorage.setItem("exampro_history",JSON.stringify(history.slice(0,20)))}catch(e){}
    try{const notebook=JSON.parse(localStorage.getItem("exampro_mistakes")||"[]");activeExam.questions.forEach((q,i)=>{if(answers[i]!==q.answer){const key=`${activeExam.id}|${q.q}`;const item={key,examId:activeExam.id,title:activeExam.title,category:activeExam.category,q:q.q,options:q.options,answer:q.answer,chosen:answers[i],explanation:q.explanation||"Review this concept in your notes and try the question again.",date:new Date().toISOString()};const existing=notebook.findIndex(x=>x.key===key);if(existing>=0)notebook.splice(existing,1);notebook.unshift(item)}});localStorage.setItem("exampro_mistakes",JSON.stringify(notebook.slice(0,100)))}catch(e){}
    renderDashboard();
    if(typeof refreshReadiness==="function"){refreshReadiness();refreshGoals();renderCoach();}
    mount.innerHTML=`<div class="result-hero"><span class="eyebrow">${auto?"TIME IS UP":"EXAM COMPLETED"}</span><h2 style="margin-top:12px">${auto?"Your time has ended.":"Well done — you finished!"}</h2><p class="muted">${escapeHtml(activeExam.title)} · ${result.duration} used</p><div class="result-ring" style="--score-angle:${pct*3.6}deg"><div><strong>${pct}%</strong><small>YOUR SCORE</small></div></div><h2 style="font-size:25px">${correct} <span class="muted" style="font-size:15px">/ ${total} correct</span></h2></div><div class="result-stats"><div class="result-stat"><strong class="correct-text">${correct}</strong><span>Correct</span></div><div class="result-stat"><strong class="wrong-text">${wrong}</strong><span>Incorrect</span></div><div class="result-stat"><strong>${unanswered}</strong><span>Unanswered</span></div></div><div class="result-actions"><button class="btn btn-primary" id="reviewAnswers">Review answers →</button><button class="btn btn-outline" id="retryExam">Try again</button><button class="btn btn-outline" id="printResult">Print result</button><button class="btn btn-outline" id="backExams">All exams</button></div>`;
    $("#printResult").addEventListener("click",()=>window.print());$("#reviewAnswers").addEventListener("click",()=>renderReview(result));$("#retryExam").addEventListener("click",()=>showInstructions(activeExam.id));$("#backExams").addEventListener("click",closeExam);
    toast(auto?"Time is up. Your exam was submitted.":"Exam submitted successfully.");
  }
  function renderReview(result){
    mount.innerHTML=`<span class="eyebrow">LEARN FROM EVERY QUESTION</span><h2>Answer review</h2><p class="muted">${result.correct}/${result.total} correct · ${result.pct}%</p><div class="review-list">${result.questions.map((q,i)=>{const ok=result.answers[i]===q.answer;return `<article class="review-item"><h4>${i+1}. ${escapeHtml(q.q)}</h4><p class="${ok?"correct-text":"wrong-text"}"><strong>${ok?"✓ Correct":"✕ "+(result.answers[i]===null?"Unanswered":"Incorrect")}</strong></p><p>Your answer: ${result.answers[i]===null?"Not answered":escapeHtml(q.options[result.answers[i]])}</p><p>Correct answer: <strong>${escapeHtml(q.options[q.answer])}</strong></p><p class="muted">Explanation: ${escapeHtml(q.explanation)}</p></article>`}).join("")}</div><div class="result-actions"><button class="btn btn-primary" id="reviewDone">Back to result →</button><button class="btn btn-outline" id="reviewHome">All exams</button></div>`;
    $("#reviewDone").addEventListener("click",()=>{activeExam.questions=result.questions;answers=result.answers;renderResultAgain(result)});$("#reviewHome").addEventListener("click",closeExam);
  }
  function renderResultAgain(r){const total=r.total,pct=r.pct;mount.innerHTML=`<div class="result-hero"><span class="eyebrow">YOUR RESULT</span><h2>${escapeHtml(r.title)}</h2><div class="result-ring" style="--score-angle:${pct*3.6}deg"><div><strong>${pct}%</strong><small>SCORE</small></div></div><h2>${r.correct} <span class="muted">/ ${total}</span></h2></div><div class="result-stats"><div class="result-stat"><strong class="correct-text">${r.correct}</strong><span>Correct</span></div><div class="result-stat"><strong class="wrong-text">${r.wrong}</strong><span>Incorrect</span></div><div class="result-stat"><strong>${r.unanswered}</strong><span>Unanswered</span></div></div><div class="result-actions"><button class="btn btn-primary" id="reviewAnswers">Review answers →</button><button class="btn btn-outline" id="backExams">All exams</button></div>`;$("#reviewAnswers").addEventListener("click",()=>renderReview(r));$("#backExams").addEventListener("click",closeExam)}
  function closeExam(){clearInterval(timerId);modal.hidden=true;activeExam=null;location.hash="exams"}
  $("#categoryFilters").addEventListener("click",e=>{const b=e.target.closest("[data-category]");if(!b)return;category=b.dataset.category;$$(".filter-pill").forEach(x=>x.classList.toggle("active",x===b));renderCards()});
  $("#examSearch").addEventListener("input",e=>{searchText=e.target.value;renderCards()});
  $("#exportHistoryBtn").addEventListener("click",exportHistory);
  $("#clearHistoryBtn").addEventListener("click",()=>{if(confirm("Clear all saved exam results from this browser?")){localStorage.removeItem("exampro_history");renderDashboard();toast("Exam history cleared.")}});
  $("#themeToggle").addEventListener("click",()=>{document.body.classList.toggle("dark");localStorage.setItem("exampro_theme",document.body.classList.contains("dark")?"dark":"light")});
  if(localStorage.getItem("exampro_theme")==="dark")document.body.classList.add("dark");
  $("#menuToggle").addEventListener("click",()=>$("#mainNav").classList.toggle("open"));
  $$("#mainNav a").forEach(a=>a.addEventListener("click",()=>$("#mainNav").classList.remove("open")));
  let authMode="login";
  function setAuthMode(mode){
    authMode=mode;const signup=mode==="signup";
    $("#loginTitle").textContent=signup?"Create your ExamPro account":"Log in to your account";
    $("#authDescription").textContent=signup?"Create an account to personalize your practice experience.":"Continue your learning journey and track your exam progress.";
    $("#authNameWrap").hidden=!signup;$("#authName").required=signup;
    $("#confirmPasswordWrap").hidden=!signup;$("#authConfirmPassword").required=signup;
    $("#authPassword").autocomplete=signup?"new-password":"current-password";
    $("#authSubmit").textContent=signup?"Create account →":"Log in →";
    $("#showLogin").classList.toggle("active",!signup);$("#showSignup").classList.toggle("active",signup);
  }
  function getAccounts(){try{return JSON.parse(localStorage.getItem("exampro_accounts")||"[]")}catch(e){return []}}
  function openAuth(mode){setAuthMode(mode);$("#loginModal").hidden=false}
  $("#loginBtn").addEventListener("click",()=>openAuth("login"));
  $("#signupBtn").addEventListener("click",()=>openAuth("signup"));
  $("#showLogin").addEventListener("click",()=>setAuthMode("login"));
  $("#showSignup").addEventListener("click",()=>setAuthMode("signup"));
  $("#loginForm").addEventListener("submit",e=>{
    e.preventDefault();const email=$("#authEmail").value.trim().toLowerCase();const password=$("#authPassword").value;
    const accounts=getAccounts();
    if(authMode==="signup"){
      const name=$("#authName").value.trim();
      if(password!==$("#authConfirmPassword").value){toast("Passwords do not match.");return}
      if(accounts.some(a=>a.email===email)){toast("An account with this email already exists. Please log in.");setAuthMode("login");return}
      accounts.push({name,email,password});localStorage.setItem("exampro_accounts",JSON.stringify(accounts));
      localStorage.setItem("exampro_name",name);localStorage.setItem("exampro_email",email);
      $("#loginModal").hidden=true;$("#loginModal .modal-close").hidden=false;$("#loginBtn").textContent=name.split(" ")[0];$("#signupBtn").hidden=true;toast(`Account created. Welcome, ${name}!`);
    }else{
      const account=accounts.find(a=>a.email===email&&a.password===password);
      if(!account){toast("Email or password is incorrect, or no account exists. Please sign up first.");return}
      localStorage.setItem("exampro_name",account.name);localStorage.setItem("exampro_email",account.email);
      $("#loginModal").hidden=true;$("#loginModal .modal-close").hidden=false;$("#loginBtn").textContent=account.name.split(" ")[0];$("#signupBtn").hidden=true;toast(`Welcome back, ${account.name}!`);
    }
  });
  $$("[data-close]").forEach(b=>b.addEventListener("click",()=>{if(b.dataset.close==="loginModal"&&!localStorage.getItem("exampro_name"))return;$("#"+b.dataset.close).hidden=true}));
  $$(".modal-backdrop").forEach(b=>b.addEventListener("click",e=>{if(e.target===b){if(b.id==="loginModal"&&!localStorage.getItem("exampro_name"))return;b.hidden=true;if(b.id==="examModal")clearInterval(timerId)}}));
  $("#quickStartBtn").addEventListener("click",()=>showInstructions("aptitude"));
  $("#previewNext").addEventListener("click",()=>toast("That was just a preview. Choose an exam below to begin!"));
  $("#privacyLink").addEventListener("click",e=>{e.preventDefault();toast("Demo data is stored locally in this browser only.")});
  $("#year").textContent=new Date().getFullYear();
  const savedName=localStorage.getItem("exampro_name");
  if(savedName){
    $("#loginBtn").textContent=savedName.split(" ")[0];$("#signupBtn").hidden=true;$("#loginModal").hidden=true;
  }else{
    // First-time visitors must log in or sign up before using ExamPro.
    $("#loginModal .modal-close").hidden=true;
    openAuth("login");
  }
  // Restore organiser-created quizzes before rendering the exam catalogue.
  try{const custom=JSON.parse(localStorage.getItem('exampro_custom_exams')||'[]');if(Array.isArray(custom))window.EXAM_DATA.unshift(...custom.filter(e=>e&&e.custom&&Array.isArray(e.questions)));}catch(_){}
  // Build filters from the complete exam bank so all 100+ added exams are discoverable.
  const filterRoot=$("#categoryFilters");
  const allCategories=[...new Set(window.EXAM_DATA.map(e=>e.category))].sort();
  filterRoot.innerHTML=`<button class="filter-pill active" data-category="All">All exams (${window.EXAM_DATA.length})</button>`+allCategories.map(c=>`<button class="filter-pill" data-category="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join("");
  renderCards();
  renderDashboard();
  // Smart Study Coach features use locally stored attempt history.
  function readHistory(){try{return JSON.parse(localStorage.getItem("exampro_history")||"[]")}catch(e){return []}}
  function localDay(value){const d=new Date(value);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`}
  function renderCoach(){
    const exams=window.EXAM_DATA||[];if(!exams.length)return;
    const now=new Date();const dayNumber=Math.floor(new Date(now.getFullYear(),now.getMonth(),now.getDate()).getTime()/86400000);
    const daily=exams[((dayNumber%exams.length)+exams.length)%exams.length];
    $("#dailyTitle").textContent=daily.title;$("#dailyDescription").textContent=daily.description;$("#dailyMeta").textContent=`${daily.duration} min · ${daily.questions.length} questions · ${daily.level}`;
    $("#dailyChallengeBtn").onclick=()=>showInstructions(daily.id);
    const history=readHistory();const completedDays=new Set(history.map(h=>localDay(h.date)));
    let streak=0;const cursor=new Date(now.getFullYear(),now.getMonth(),now.getDate());
    if(!completedDays.has(localDay(cursor)))cursor.setDate(cursor.getDate()-1);
    while(completedDays.has(localDay(cursor))&&streak<365){streak++;cursor.setDate(cursor.getDate()-1)}
    $("#streakCount").textContent=streak;$("#streakMessage").textContent=streak?`Great consistency! You've practiced on ${streak} consecutive day${streak===1?"":"s"}.`:`Complete an exam today to start building your streak.`;
    const dayLabels=["S","M","T","W","T","F","S"];const dots=[];
    for(let i=6;i>=0;i--){const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()-i);dots.push(`<span class="streak-day ${completedDays.has(localDay(d))?"done":""}" title="${localDay(d)}">${dayLabels[d.getDay()]}</span>`)}
    $("#streakDots").innerHTML=dots.join("");
    const categories=[...new Set(exams.map(e=>e.category))];const scored=categories.map(cat=>{const hs=history.filter(h=>h.category===cat);return {cat,avg:hs.length?Math.round(hs.reduce((a,h)=>a+(h.pct||0),0)/hs.length):null,count:hs.length}});
    const practiced=scored.filter(x=>x.count>0).sort((a,b)=>a.avg-b.avg);const weak=practiced[0];
    if(weak){$("#coachRecommendation").textContent=weak.avg<70?`Strengthen ${weak.cat}`:`Level up in ${weak.cat}`;$("#coachExplanation").textContent=`Your average in ${weak.cat} is ${weak.avg}% across ${weak.count} attempt${weak.count===1?"":"s"}. Try another exam in this category and review every explanation.`;$("#coachActionBtn").textContent=`Practice ${weak.cat} →`;$("#coachActionBtn").onclick=()=>{$("#exams").scrollIntoView({behavior:"smooth"});const pill=$$('[data-category]').find(b=>b.dataset.category===weak.cat);if(pill)pill.click();else{$("#examSearch").value=weak.cat;searchText=weak.cat;renderCards()}}}
    else{$("#coachRecommendation").textContent="Start with a quick assessment";$("#coachExplanation").textContent="Once you complete exams, your coach will highlight categories to improve based on your results.";$("#coachActionBtn").onclick=()=>{$("#exams").scrollIntoView({behavior:"smooth"});showInstructions(daily.id)}}
    const milestones=[{n:1,label:"First steps",test:history.length>=1},{n:5,label:"Practice pro",test:history.length>=5},{n:10,label:"10 exams",test:history.length>=10},{n:3,label:"3-day streak",test:streak>=3},{n:7,label:"Week warrior",test:streak>=7},{n:90,label:"90% score",test:history.some(h=>(h.pct||0)>=90)}];
    $("#achievementList").innerHTML=milestones.map(m=>`<span class="achievement ${m.test?"unlocked":""}" title="${m.test?"Unlocked":"Keep practicing to unlock"}">${m.test?"✓":"🔒"} ${m.label}</span>`).join("");
  }

  // Exam Lab tools: personalized study plan, Pomodoro timer, readiness estimate, weekly goals.
  const dateInput=$("#planDate");
  if(dateInput){const tomorrow=new Date();tomorrow.setDate(tomorrow.getDate()+7);dateInput.min=new Date().toISOString().slice(0,10);dateInput.value=tomorrow.toISOString().slice(0,10);}
  function labHistory(){try{return JSON.parse(localStorage.getItem("exampro_history")||"[]")}catch(e){return []}}
  function refreshReadiness(){
    const select=$("#readinessCategory");if(!select)return;
    const exams=window.EXAM_DATA||[],cats=[...new Set(exams.map(e=>e.category))].sort(),old=select.value;
    select.innerHTML=cats.map(c=>`<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");if(cats.includes(old))select.value=old;
    const cat=select.value,hs=labHistory().filter(h=>h.category===cat),avg=hs.length?Math.round(hs.reduce((sum,h)=>sum+(h.pct||0),0)/hs.length):null;
    $("#readinessScore").textContent=avg===null?"—":`${avg}%`;
    $("#readinessLabel").textContent=avg===null?"No data yet":avg>=85?"Exam ready":avg>=70?"Nearly ready":avg>=50?"Building confidence":"Needs more practice";
    $("#readinessFill").style.width=`${avg||0}%`;
    $("#readinessAdvice").textContent=avg===null?`Complete an exam in ${cat} to unlock your readiness estimate.`:avg>=85?`Strong work: ${hs.length} attempt(s) average ${avg}%. Try a harder exam to maintain your edge.`:avg>=70?`You're close. Review explanations and aim for 85%+ in ${cat}.`: `Focus on ${cat}: your average is ${avg}%. Practise smaller sets and review each explanation.`;
    $("#readinessPracticeBtn").onclick=()=>{const pill=$$('[data-category]').find(b=>b.dataset.category===cat);if(pill)pill.click();$("#exams").scrollIntoView({behavior:"smooth"});};
  }
  function refreshGoals(){
    const history=labHistory(),weekAgo=Date.now()-7*86400000,weekly=history.filter(h=>new Date(h.date).getTime()>=weekAgo).length,goal=Number($("#weeklyGoal").value||5),pct=Math.min(100,Math.round(weekly/goal*100));
    $("#weeklyProgressText").textContent=`${weekly} / ${goal} exams`;$("#weeklyProgressPct").textContent=`${pct}%`;$("#weeklyProgressFill").style.width=`${pct}%`;
    $("#recordAttempts").textContent=history.length;$("#recordBest").textContent=`${history.length?Math.max(...history.map(h=>h.pct||0)):0}%`;
    $("#recordAvg").textContent=`${history.length?Math.round(history.reduce((s,h)=>s+(h.pct||0),0)/history.length):0}%`;
  }
  $("#generatePlanBtn")?.addEventListener("click",()=>{
    const date=new Date($("#planDate").value+"T23:59:59"),today=new Date();today.setHours(0,0,0,0);
    if(!$("#planDate").value||Number.isNaN(date.getTime())||date<today){toast("Choose today or a future target date.");return;}
    const days=Math.max(1,Math.ceil((date-new Date(today.getTime()+86399000))/86400000)+1),minutes=Number($("#planHours").value),target=Number($("#planTarget").value),history=labHistory();
    const categories=[...new Set((window.EXAM_DATA||[]).map(e=>e.category))];const scores=categories.map(cat=>{const hs=history.filter(h=>h.category===cat);return {cat,avg:hs.length?Math.round(hs.reduce((s,h)=>s+(h.pct||0),0)/hs.length):null}}).sort((a,b)=>(a.avg===null?-1:a.avg)-(b.avg===null?-1:b.avg));
    const weak=scores[0]?.cat||categories[0]||"Programming",perDay=Math.max(1,Math.round(minutes/25)),total=days*minutes;
    $("#studyPlanOutput").innerHTML=`<div class="plan-output-inner"><strong>✨ Your ${days}-day plan</strong><br>Target: <strong>${target}%</strong> · Total planned study: <strong>${Math.round(total/60*10)/10} hours</strong><ul><li><strong>Daily (${minutes} min):</strong> ${Math.max(10,Math.round(minutes*.55))} min on ${escapeHtml(weak)}, ${Math.max(5,Math.round(minutes*.25))} min on a second subject, and remaining time for reviewing mistakes.</li><li><strong>Every 3rd day:</strong> Take a timed practice exam and record your score.</li><li><strong>Final 1–2 days:</strong> Revise weak areas, review saved explanations, and avoid cramming.</li></ul><small>Suggested schedule only. Adjust it to your syllabus and actual exam date.</small></div>`;
    localStorage.setItem("exampro_study_plan",JSON.stringify({date:$("#planDate").value,minutes,target,weak,days}));toast("Your study plan is ready!");
  });
  $("#readinessCategory")?.addEventListener("change",refreshReadiness);$("#weeklyGoal")?.addEventListener("change",refreshGoals);
  let focusSeconds=25*60,focusTotal=25*60,focusInterval=null,focusBreak=false;
  function paintFocus(){const m=Math.floor(focusSeconds/60),s=focusSeconds%60;$("#focusClock").textContent=`${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`;$("#focusModeLabel").textContent=focusBreak?"SHORT BREAK":"FOCUS SESSION";$("#focusRing").style.setProperty("--focus-angle",`${(1-focusSeconds/focusTotal)*360}deg`);$("#focusStartBtn").textContent=focusInterval?"Pause":"Start focus";}
  function stopFocus(){if(focusInterval){clearInterval(focusInterval);focusInterval=null;}paintFocus();}
  $("#focusStartBtn")?.addEventListener("click",()=>{if(focusInterval){stopFocus();$("#focusMessage").textContent="Paused. Resume when you are ready.";return;}focusInterval=setInterval(()=>{focusSeconds--;paintFocus();if(focusSeconds<=0){stopFocus();$("#focusMessage").textContent=focusBreak?"Break complete — ready for another sprint?":"Focus sprint complete! Take a short break.";toast(focusBreak?"Break finished. Ready to focus again?":"Focus sprint complete! Great work.");}},1000);$("#focusMessage").textContent=focusBreak?"Enjoy your short break.":"Focus on one task. You can do this.";paintFocus();});
  $("#focusResetBtn")?.addEventListener("click",()=>{stopFocus();focusSeconds=focusTotal;paintFocus();$("#focusMessage").textContent="Timer reset. Start when you're ready.";});
  $("#focusModeBtn")?.addEventListener("click",()=>{stopFocus();focusBreak=!focusBreak;focusTotal=(focusBreak?5:25)*60;focusSeconds=focusTotal;paintFocus();$("#focusMessage").textContent=focusBreak?"Take a screen break, stretch, and hydrate.":"Ready for a fresh 25-minute focus sprint.";});
  // Mistake notebook: revisit incorrect and unanswered questions.
  let mistakeReviewIndex=0, mistakeReveal=false;
  function getMistakes(){try{return JSON.parse(localStorage.getItem("exampro_mistakes")||"[]")}catch(e){return []}}
  function renderMistakes(){const items=getMistakes(),count=$("#mistakeCount"),list=$("#mistakeList");if(!count||!list)return;count.textContent=items.length;list.innerHTML=items.length?items.slice(0,5).map((m,i)=>`<div class="mistake-row"><div><strong>${escapeHtml(m.q)}</strong><small>${escapeHtml(m.category)} · ${escapeHtml(m.title)}</small></div><button class="mistake-remove" data-remove-mistake="${i}" aria-label="Remove question">×</button></div>`).join(""):`<div class="dashboard-empty">Your notebook is clear. Complete an exam to save questions for revision.</div>`;$$('[data-remove-mistake]').forEach(b=>b.addEventListener('click',()=>{const all=getMistakes();all.splice(Number(b.dataset.removeMistake),1);localStorage.setItem("exampro_mistakes",JSON.stringify(all));renderMistakes();toast("Question removed from notebook.")}));}
  function showMistakeReview(){const items=getMistakes(),out=$("#mistakeReview");if(!items.length){out.innerHTML='<div class="plan-output-inner">No saved mistakes yet. Complete a practice exam and incorrect or unanswered questions will appear here.</div>';return;}mistakeReviewIndex=mistakeReviewIndex%items.length;mistakeReveal=false;paintMistakeReview();}
  function paintMistakeReview(){const items=getMistakes(),out=$("#mistakeReview");if(!items.length){out.innerHTML='<div class="plan-output-inner">Your revision notebook is empty.</div>';return;}const m=items[mistakeReviewIndex];out.innerHTML=`<div class="plan-output-inner"><small>QUESTION ${mistakeReviewIndex+1} OF ${items.length} · ${escapeHtml(m.category)}</small><h4>${escapeHtml(m.q)}</h4><div class="mistake-options">${m.options.map((o,i)=>`<div class="mistake-option ${mistakeReveal&&i===m.answer?'right':''} ${mistakeReveal&&m.chosen===i&&i!==m.answer?'wrong':''}">${String.fromCharCode(65+i)}. ${escapeHtml(o)} ${mistakeReveal&&i===m.answer?'✓ Correct answer':''}</div>`).join('')}</div>${mistakeReveal?`<p><strong>Explanation:</strong> ${escapeHtml(m.explanation)}</p>`:'<p class="muted">Try to answer from memory before revealing the solution.</p>'}<div class="mistake-actions"><button class="btn btn-primary" id="revealMistakeBtn">${mistakeReveal?'Answer revealed ✓':'Reveal answer'}</button><button class="btn btn-outline" id="nextMistakeBtn">${mistakeReviewIndex===items.length-1?'Restart review':'Next question →'}</button></div></div>`;$("#revealMistakeBtn").disabled=mistakeReveal;$("#revealMistakeBtn").addEventListener('click',()=>{mistakeReveal=true;paintMistakeReview()});$("#nextMistakeBtn").addEventListener('click',()=>{mistakeReviewIndex=(mistakeReviewIndex+1)%items.length;mistakeReveal=false;paintMistakeReview()});}
  function saveStrategy(){const state={};$$('[data-strategy]').forEach(box=>state[box.dataset.strategy]=box.checked);localStorage.setItem('exampro_strategy',JSON.stringify(state));paintStrategy()}
  function paintStrategy(){const boxes=$$('[data-strategy]'),checked=boxes.filter(b=>b.checked).length,fill=$('#strategyFill'),txt=$('#strategyProgressText');if(fill)fill.style.width=`${Math.round(checked/Math.max(1,boxes.length)*100)}%`;if(txt)txt.textContent=`${checked} of ${boxes.length} habits checked`}
  let strategyState={};try{strategyState=JSON.parse(localStorage.getItem('exampro_strategy')||'{}')}catch(e){};$$('[data-strategy]').forEach(box=>{box.checked=strategyState[box.dataset.strategy]===true;box.addEventListener('change',saveStrategy)});
  $('#reviewMistakesBtn')?.addEventListener('click',showMistakeReview);
  $('#clearMistakesBtn')?.addEventListener('click',()=>{if(confirm('Clear all saved revision questions?')){localStorage.removeItem('exampro_mistakes');renderMistakes();$('#mistakeReview').innerHTML='';toast('Revision notebook cleared.')}});
  $('#resetStrategyBtn')?.addEventListener('click',()=>{$$('[data-strategy]').forEach(b=>b.checked=false);saveStrategy();toast('Checklist reset.')});
  renderMistakes();paintStrategy();
  paintFocus();refreshReadiness();refreshGoals();
  // Keep Exam Lab metrics in sync after attempts are recorded.
  const originalSubmitExam=submitExam;

  renderCoach();
  // Refresh the coach after exam history changes in this tab.
  // Buttons expose lightweight focus and challenge tools without external dependencies.
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)renderCoach()});

  // Manual quiz builder: no AI service or API key required.
  let draftQuestions = [];
  function paintManualQuestions(){
    const list=$('#manualQuestionList');
    $('#manualQuestionHeading').textContent=`Question ${draftQuestions.length+1}`;
    if(!draftQuestions.length){list.innerHTML='<p class="muted">No questions added yet.</p>';return;}
    list.innerHTML=`<div class="plan-output-inner"><strong>${draftQuestions.length} question(s) added</strong><ol>${draftQuestions.map((q,i)=>`<li>${escapeHtml(q.q)} <button type="button" class="text-link" data-remove-manual="${i}">Remove</button></li>`).join('')}</ol></div>`;
    $$('[data-remove-manual]').forEach(btn=>btn.addEventListener('click',()=>{draftQuestions.splice(Number(btn.dataset.removeManual),1);paintManualQuestions()}));
  }
  $('#addManualQuestion')?.addEventListener('click',()=>{
    const q=$('#manualQuestionText').value.trim();
    const options=[0,1,2,3].map(i=>$(`#manualOption${i}`).value.trim());
    if(!q||options.some(o=>!o)){toast('Enter the question and all four options first.');return;}
    if(new Set(options.map(o=>o.toLowerCase())).size!==4){toast('Please make all four options different.');return;}
    draftQuestions.push({q,options,answer:Number($('#manualCorrectAnswer').value),explanation:$('#manualExplanation').value.trim()||'Review your notes to reinforce this concept.'});
    $('#manualQuestionText').value='';[0,1,2,3].forEach(i=>$(`#manualOption${i}`).value='');$('#manualExplanation').value='';
    paintManualQuestions();toast('Question added to your quiz.');
  });
  $('#manualQuizForm')?.addEventListener('submit',event=>{
    event.preventDefault();
    if(draftQuestions.length<1){toast('Add at least one question before creating the quiz.');return;}
    const title=$('#customExamTitle').value.trim(),categoryName=$('#customExamCategory').value.trim();
    const exam={id:`custom-${Date.now()}`,title,category:categoryName,description:`Custom practice quiz created by the organiser with ${draftQuestions.length} question(s).`,duration:Number($('#customExamDuration').value),level:$('#customExamLevel').value,icon:'✍️',tone:'',questions:draftQuestions.map(q=>({...q,options:[...q.options]})),custom:true};
    let saved=[];try{saved=JSON.parse(localStorage.getItem('exampro_custom_exams')||'[]')}catch(_){saved=[]}
    saved.unshift(exam);try{localStorage.setItem('exampro_custom_exams',JSON.stringify(saved.slice(0,50)))}catch(_){toast('Could not save quiz. Browser storage may be full.');return;}
    window.EXAM_DATA.unshift(exam);
    const categories=[...new Set(window.EXAM_DATA.map(e=>e.category))].sort();
    const filterRoot=$('#categoryFilters');
    filterRoot.innerHTML=`<button class="filter-pill active" data-category="All">All exams (${window.EXAM_DATA.length})</button>`+categories.map(c=>`<button class="filter-pill" data-category="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join('');
    category='All';searchText='';$('#examSearch').value='';renderCards();renderDashboard();refreshReadiness();renderCoach();
    $('#manualQuizStatus')?.remove();
    const status=document.createElement('div');status.id='manualQuizStatus';status.className='plan-output-inner';status.innerHTML=`<strong>Quiz created successfully!</strong><p>${escapeHtml(title)} is now available in Explore Exams.</p><button type="button" class="btn btn-primary" id="attendCustomQuiz">Attend quiz →</button>`;
    $('#manualQuizForm').appendChild(status);$('#attendCustomQuiz').addEventListener('click',()=>showInstructions(exam.id));
    draftQuestions=[];$('#manualQuizForm').reset();paintManualQuestions();toast('Your custom quiz is ready in Explore Exams.');
  });
  paintManualQuestions();

})();

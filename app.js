'use strict';
const C=Core,$=s=>document.querySelector(s),main=$('#main'),dlg=$('#dlg');
const KIND={theory:'Theory',coding:'Coding',sql:'SQL and projects'};
function el(tag,props={},...kids){const n=document.createElement(tag);for(const[k,v]of Object.entries(props||{})){if(v==null||v===false)continue;if(k.startsWith('on'))n.addEventListener(k.slice(2),v);else if(k in n&&k!=='list')n[k]=v;else n.setAttribute(k,v===true?'':v)}n.append(...kids.flat().filter(x=>x!=null&&x!==false));return n}
const p=(t,c)=>el('p',{className:c||''},t),btn=(t,f,c)=>el('button',{type:'button',className:c||'',onclick:f},t),card=(...k)=>el('section',{className:'card'},...k);
const fmt=k=>new Date(k+'T12:00').toLocaleDateString('en-IN',{day:'numeric',month:'short'});
const hrs=m=>m<60?m+' min':(Math.round(m/6)/10)+' h';
function warn(t){const b=$('#banner');b.textContent=t||'';b.hidden=!t}
function save(r){try{const x=C.put(r);warn('');return x}catch(e){warn('This could not be saved: the device storage may be full. Your text is still on the screen. Copy it before you close the app.');return null}}
// Unfinished text is kept as you type, so closing the app never loses it.
const dk=k=>'draft.'+k,getDraft=k=>localStorage.getItem(dk(k))||'';
const clearDraft=k=>localStorage.removeItem(dk(k));
function area(key,props={}){return el('textarea',{value:getDraft(key)||props.initial||'',placeholder:props.placeholder||'',oninput:e=>{try{localStorage.setItem(dk(key),e.target.value)}catch{warn('Drafts cannot be saved: storage is full.')}}})}
function modal(...k){dlg.replaceChildren(...k);if(!dlg.open)dlg.showModal()}
const close=()=>{dlg.close();render()};
dlg.addEventListener('close',()=>render());
const itemOf=id=>{for(const w of PLAN.weeks)for(const i of w.items)if(i[0]===id)return{w,id:i[0],kind:i[1],title:i[2],lesson:i[3]}};
const nextItem=all=>{const w=C.current(all);const i=w.items.find(i=>!C.done(all,i[0]));return i?itemOf(i[0]):null};

/* timer */
const T='study.timer',timer=()=>C.parse(localStorage.getItem(T));
const elapsed=()=>{const t=timer();return t?Math.max(0,Math.floor((Date.now()-t.start)/1000)):0};
const clock=s=>(s>=3600?Math.floor(s/3600)+':':'')+String(Math.floor(s/60)%60).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
setInterval(()=>{const n=$('#timer');if(n)n.textContent=clock(elapsed())},1000);
function logDialog(min,kind,item,fromTimer){
 const m=el('input',{type:'number',inputMode:'numeric',min:1,max:600,value:min||20}),k=el('select',{},Object.entries(KIND).map(([v,t])=>el('option',{value:v,selected:v===kind},t))),day=el('input',{type:'date',value:C.dayKey(),max:C.dayKey()});
 modal(el('h2',{},'Save study time'),fromTimer&&min>240?p('The timer ran for a long time. Correct the minutes if you forgot to stop it.','warn'):null,el('label',{},'Minutes',m),el('label',{},'What was it?',k),el('label',{},'Day',day),
 el('div',{className:'row'},btn('Save time',()=>{const v=Math.round(+m.value);if(!(v>0&&v<=600)||!day.value){m.focus();return}if(save({id:C.uid('log'),type:'log',min:v,kind:k.value,day:day.value,item:item||null})){if(fromTimer)localStorage.removeItem(T);close()}}),btn('Cancel',close,'alt')))}

/* proof: a theory topic closes when you explain it yourself */
function finish(it){const all=C.load();if(it.kind!=='theory'){save({id:'done:'+it.id,type:'done',done:true});return render()}
 const key='proof.'+it.id,old=all['proof:'+it.id],t=area(key,{initial:old&&old.text}),e=p('','mute');
 modal(el('h2',{},'Explain it: '+it.title),p('No notes. Say what it is, when it matters, and give one example with numbers.'),el('label',{},'In your own words',t),e,
 el('div',{className:'row'},btn('Close this topic',()=>{const v=t.value.trim();if(v.length<120){e.textContent='Write a little more: at least 120 characters. You have '+v.length+'.';return}if(save({id:'proof:'+it.id,type:'proof',item:it.id,title:it.title,text:v})&&save({id:'done:'+it.id,type:'done',done:true})){clearDraft(key);close()}}),btn('Later',close,'alt')))}

/* doubts */
function doubtDialog(about){const t=area('doubt',{placeholder:'What is confusing you?'}),k=el('select',{},el('option',{value:'blocking'},'It is blocking me'),el('option',{value:'later',selected:true},'It can wait'),el('option',{value:'idea'},'It is a new idea for later'));
 const a=about?p('About: '+about,'mute'):null;
 modal(el('h2',{},'Add a doubt'),a,el('label',{},'Your doubt',t),el('label',{},'How urgent is it?',k),el('div',{className:'row'},btn('Save doubt',()=>{const v=t.value.trim();if(!v){t.focus();return}if(save({id:C.uid('doubt'),type:'doubt',text:v,level:k.value,about:about||'',open:true})){clearDraft('doubt');close()}}),btn('Cancel',close,'alt')));t.focus()}
function about(){const[r,a]=route();if(r==='questions'&&a){const q=C.load()[a];return q?'Question: '+q.text.split('\n')[0]:''}if(r==='lesson'&&LESSONS[a]){let s='';for(const h of main.querySelectorAll('.lesson h2'))if(h.getBoundingClientRect().top<innerHeight*.35)s=h.textContent;return LESSONS[a].title+(s?' › '+s:'')}const t=timer();return t&&t.item&&itemOf(t.item)?itemOf(t.item).title:''}

/* Claude's questions: they arrive with the synced data, so new ones need no new app version */
const LEVEL={1:'Do first',2:'Next',3:'If you have time'},MARK={right:'Right',partly:'Partly right',missed:'Missed',unsure:'Did not know',open:'For Claude to review'};
const questions=all=>C.list('question',all).sort((a,b)=>a.p-b.p||a.made-b.made);
const answerOf=(all,q)=>{const r=all['qa:'+q.id];return r&&!r.deleted?r:null};
const waiting=all=>questions(all).filter(q=>!answerOf(all,q));
const qmin=l=>l.reduce((s,q)=>s+q.min,0);
const skipped=new Set();
const nextQ=(all,not)=>{const l=waiting(all).filter(q=>q.id!==not);return l.find(q=>!skipped.has(q.id))||l[0]};
const goQ=q=>{location.hash=q?'questions/'+q.id:'questions'};
function answerQ(q,r){if(save({id:'qa:'+q.id,type:'qanswer',q:q.id,day:C.dayKey(),...r})){clearDraft('q.'+q.id);skipped.delete(q.id);render()}}
function doneToday(all){const l=questions(all).filter(q=>{const a=answerOf(all,q);return a&&a.day===C.dayKey()}),logged=C.list('log',all).filter(x=>x.item==='questions'&&x.day===C.dayKey()).reduce((s,x)=>s+x.min,0);return{n:l.length,min:qmin(l),left:qmin(l)-logged}}
function questionPage(id){const all=C.load(),q=all[id];if(!q||q.type!=='question'||q.deleted)return[el('h1',{},'Question not found'),el('a',{href:'#questions'},'All questions')];
 const a=answerOf(all,q),rev=all['rev:'+id],nx=nextQ(all,id),out=[el('a',{href:'#questions'},'All questions'),p([LEVEL[q.p],q.topic,'about '+q.min+' min'].join(' · '),'mute'),el('h1',{className:'q pre'},q.text),q.code?el('pre',{className:'code'},q.code):null];
 if(!a){
  if(q.options)out.push(el('div',{className:'opts'},q.options.map((o,i)=>btn(o,()=>answerQ(q,{pick:i,mark:i===q.right?'right':'missed'}),'alt'))));
  else{const t=area('q.'+id,{placeholder:'Short is fine'}),e=p('','mute');e.setAttribute('role','status');out.push(el('label',{},'Your answer',t),e,el('div',{className:'row'},btn(q.answer?'Check my answer':'Save answer',()=>{const v=t.value.trim();if(!v){e.textContent='Write something first, even a guess.';t.focus();return}answerQ(q,{text:v,mark:q.answer?null:'open'})})))}
  out.push(el('div',{className:'row'},q.answer?btn('I don’t know, show me',()=>answerQ(q,{text:getDraft('q.'+id).trim(),mark:'unsure'}),'quiet'):null,nx?btn('Do this later',()=>{skipped.add(id);goQ(nextQ(C.load(),id))},'quiet'):null));
  return out}
 if(q.options)out.push(el('div',{className:'opts'},q.options.map((o,i)=>el('div',{className:'opt'+(i===q.right?' good':i===a.pick?' bad':'')},o,i===q.right?el('b',{},'Right answer'):null,i===a.pick&&i!==q.right?el('b',{},'You chose this'):null))));
 else if(a.text)out.push(card(el('h3',{},'You wrote'),p(a.text,'pre')));
 if(a.mark)out.push(p(MARK[a.mark]+'.','mark'));
 if(q.answer)out.push(card(el('h3',{},q.options?'Why':'Compare with this'),p(q.answer,'pre')));
 if(!a.mark)out.push(p('How close were you?'),el('div',{className:'row'},[['right','Got it'],['partly','Partly'],['missed','Missed it']].map(([m,t])=>btn(t,()=>answerQ(q,{mark:m}),'alt'))));
 if(rev&&!rev.deleted)out.push(card(el('h3',{},'Claude’s review'),p(rev.text,'pre')));
 if(a.mark)out.push(el('div',{className:'row'},nx?btn('Next question',()=>goQ(nx)):btn('All done',()=>goQ()),a.mark==='open'?btn('Edit my answer',()=>{const t=el('textarea',{value:a.text});modal(el('h2',{},'Edit your answer'),el('label',{},'Your answer',t),el('div',{className:'row'},btn('Save changes',()=>{if(t.value.trim()&&save({id:a.id,text:t.value.trim()}))close()}),btn('Cancel',close,'alt')))},'quiet'):null));
 return out}

/* pages */
const pages={
questions(id){if(id)return questionPage(id);const all=C.load(),qs=questions(all),w=waiting(all),d=doneToday(all),old=qs.filter(q=>answerOf(all,q)).sort((a,b)=>answerOf(all,b).made-answerOf(all,a).made),out=[el('h1',{},'Claude’s questions')];
 if(!qs.length)return[...out,p('No questions on this device yet. They arrive when the app syncs.')];
 out.push(card(p(w.length?w.length+' waiting, about '+qmin(w)+' min in total. The most useful ones come first, so stop whenever you like: 10 to 20 minutes is plenty for one day.':'All answered. Ask Claude for more in the study chat.'),d.n?p('Today: '+d.n+' answered, about '+d.min+' min.','mute'):null,
  el('div',{className:'row'},w.length?btn(d.n?'Continue':'Start',()=>goQ(nextQ(all))):null,d.left>0?btn('Add to study time',()=>logDialog(d.left,'theory','questions'),'alt'):null)));
 for(const l of[1,2,3]){const g=w.filter(q=>q.p===l);if(g.length)out.push(el('h2',{},LEVEL[l]+' · '+qmin(g)+' min'),el('ul',{className:'qs'},g.map(q=>el('li',{},el('a',{href:'#questions/'+q.id},q.text.split('\n')[0]),el('span',{className:'mute'},q.topic+' · '+q.min+' min')))))}
 if(old.length)out.push(el('details',{},el('summary',{},'Answered ('+old.length+')'),el('ul',{className:'qs'},old.map(q=>{const a=answerOf(all,q),rev=all['rev:'+q.id];return el('li',{},el('a',{href:'#questions/'+q.id},q.text.split('\n')[0]),el('span',{className:'mute'},(MARK[a.mark]||'Not marked yet')+(rev&&!rev.deleted?' · reviewed by Claude':'')))}))));
 return out},
today(){const all=C.load(),today=C.dayKey(),mins=C.minutesByDay(all),m=mins[today]||0,w=C.current(all),it=nextItem(all),t=timer(),miss=C.missed(all),out=[];
 out.push(el('h1',{},m>=PLAN.minMinutes?'Today counts':'Today'));
 if(miss>=4)out.push(p('You have missed '+miss+' study days in the last two weeks, beyond your days off. Do 20 minutes now, then ask for outside help as you agreed.','warn'));
 else if(today>PLAN.start&&!(mins[C.addDays(today,-1)]>=PLAN.minMinutes)&&m<PLAN.minMinutes)out.push(p('Yesterday was not logged. That is fine if it was your day off. If not, don’t miss twice: 20 minutes is enough.','warn'));
 out.push(card(p(m>=PLAN.minMinutes?hrs(m)+' done today.':(PLAN.minMinutes-m)+' minutes to go for today to count.'),el('progress',{max:PLAN.minMinutes,value:Math.min(m,PLAN.minMinutes),ariaLabel:'Today’s minutes'}),
  t?el('div',{},el('div',{id:'timer',role:'timer'},clock(elapsed())),el('div',{className:'row'},btn('Stop and save',()=>{const x=timer()||{};logDialog(Math.max(1,Math.round(elapsed()/60)),x.kind,x.item,true)}),btn('Discard',()=>{if(confirm('Discard this timer without saving the time?')){localStorage.removeItem(T);render()}},'alt'))):
  el('div',{className:'row'},btn('Start timer',()=>{localStorage.setItem(T,JSON.stringify({start:Date.now(),kind:it?it.kind:'theory',item:it?it.id:null}));render()}),btn('Add time by hand',()=>logDialog(20,it?it.kind:'theory',it&&it.id),'alt'))));
 if(it){out.push(el('h2',{},'Next up'),card(p(KIND[it.kind]+' · Week '+(PLAN.weeks.indexOf(w)+1),'mute'),el('h3',{},it.title),it.lesson&&LESSONS[it.lesson]?null:p(it.kind==='theory'?'This lesson has not been written yet. Ask Claude for it in the study chat.':'Do this one in Jupyter, then ask Claude to review the notebook.','mute'),
  el('div',{className:'row'},it.lesson&&LESSONS[it.lesson]?el('a',{className:'btn',href:'#lesson/'+it.lesson},'Open lesson'):null,btn(it.kind==='theory'?'Explain and close':'Mark finished',()=>finish(it),'alt'))))}
 else out.push(el('h2',{},'Next up'),card(p('Every topic this week is closed. Take the weekend test: 45 minutes, no AI, and rested.'),el('div',{className:'row'},btn('Record the test result',()=>testDialog(w)))));
 const open=C.list('doubt',all).filter(d=>d.open&&d.level==='blocking').length;if(open)out.push(p([open+' blocking doubt'+(open>1?'s are':' is')+' open. ',el('a',{href:'#doubts'},'See doubts')]));
 const qw=waiting(all),q1=qw.filter(q=>q.p===qw[0].p);if(qw.length)out.push(el('h2',{},'Claude’s questions'),card(p(qw.length+' waiting. The first '+(q1.length>1?q1.length+' take':'one takes')+' about '+qmin(q1)+' min.'),el('div',{className:'row'},el('a',{className:'btn alt',href:'#questions'},'Open questions'))));
 const mon=monday(today);out.push(el('h2',{},'This week'),week(mins,mon,today),p(hrs(sum(mins,mon))+' of '+PLAN.weekHours+' h. In a hard week, '+PLAN.badWeekHours+' h is enough.','mute'));
 const planned=PLAN.weeks.filter(x=>x.from<=today).pop();if(planned&&PLAN.weeks.indexOf(planned)>PLAN.weeks.indexOf(w))out.push(p('The calendar is on week '+(PLAN.weeks.indexOf(planned)+1)+'. Finish week '+(PLAN.weeks.indexOf(w)+1)+' first, then ask Claude to adjust the plan.','warn'));
 return out},
plan(){const all=C.load(),cur=C.current(all);return[el('h1',{},'Plan'),...PLAN.weeks.map((w,i)=>{const n=w.items.filter(x=>C.done(all,x[0])).length,ok=C.passed(all,w.id),t=all['test:'+w.id];
 return el('details',{className:'card',open:w===cur},el('summary',{},'Week '+(i+1)+': '+w.title),p('From '+fmt(w.from)+' · '+n+' of '+w.items.length+' done'+(ok?' · test passed':t&&t.result==='repeat'?' · test to repeat':''),'mute'),
 i>PLAN.weeks.indexOf(cur)?p('Opens after the week '+i+' test. You can look, but finish that first.','mute'):null,
 w.items.map(x=>{const it=itemOf(x[0]),c=el('input',{type:'checkbox',checked:C.done(all,it.id),onchange:e=>{if(e.target.checked){if(it.kind==='theory')e.target.checked=false;finish(it)}else save({id:'done:'+it.id,type:'done',done:false})}});return el('label',{className:'chk'},c,el('span',{},it.lesson&&LESSONS[it.lesson]?el('a',{href:'#lesson/'+it.lesson},it.title):it.title,el('span',{className:'mute'},KIND[it.kind])))}),
 el('div',{className:'row'},btn(t?'Change test result':'Record test result',()=>testDialog(w),'alt')))})]},
lessons(){const all=C.load(),k=Object.keys(LESSONS).sort();return[el('h1',{},'Lessons'),p(k.length+' lessons on this device. They open without internet.','mute'),...k.map(id=>{const it=PLAN.weeks.flatMap(w=>w.items).find(i=>i[3]===id);return card(el('h3',{},el('a',{href:'#lesson/'+id},LESSONS[id].title)),p(LESSONS[id].time+(it&&C.done(all,it[0])?' · closed':''),'mute'))}),p('New lessons are added as you reach them.','mute')]},
lesson(id){const l=LESSONS[id];if(!l)return[el('h1',{},'Lesson not found'),el('a',{href:'#lessons'},'All lessons')];const a=el('article',{className:'lesson'});a.innerHTML=l.html;const it=PLAN.weeks.flatMap(w=>w.items).find(i=>i[3]===id);return[p(l.time,'mute'),el('h1',{},l.title),a,it?el('div',{className:'row'},btn('Explain and close',()=>finish(itemOf(it[0])))):null]},
doubts(){const all=C.load(),d=C.list('doubt',all).sort((a,b)=>(b.level==='blocking')-(a.level==='blocking')||b.made-a.made),open=d.filter(x=>x.open),shut=d.filter(x=>!x.open);
 const one=x=>{const ans=all['ans:'+x.id];return card(p({blocking:'Blocking',later:'Can wait',idea:'Idea for later'}[x.level]+(x.about?' · '+x.about:'')+' · '+new Date(x.made).toLocaleDateString('en-IN',{day:'numeric',month:'short'}),'mute'),p(x.text,'pre'),ans&&!ans.deleted?el('div',{},el('h3',{},'Answer'),p(ans.text,'pre')):null,
  el('div',{className:'row'},btn(x.open?'Solved':'Open again',()=>{save({id:x.id,open:!x.open});render()},'alt'),btn('Edit',()=>{const t=el('textarea',{value:x.text});modal(el('h2',{},'Edit doubt'),el('label',{},'Your doubt',t),el('div',{className:'row'},btn('Save changes',()=>{if(t.value.trim()&&save({id:x.id,text:t.value.trim()}))close()}),btn('Cancel',close,'alt')))},'quiet'),btn('Delete',()=>{if(confirm('Delete this doubt?')){save({id:x.id,deleted:true});render()}},'quiet')))};
 return[el('h1',{},'Doubts'),el('div',{className:'row'},btn('Add a doubt',()=>doubtDialog('')),open.length?btn('Copy open doubts',async e=>{const s=open.map((x,i)=>(i+1)+'. ['+x.level+'] '+(x.about?'('+x.about+') ':'')+x.text).join('\n');try{await navigator.clipboard.writeText(s);e.target.textContent='Copied'}catch{modal(el('h2',{},'Open doubts'),el('textarea',{value:s,readOnly:true}),btn('Close',close))}},'alt'):null),open.length?null:p('No open doubts. Tap “+ Doubt” on any page when something is unclear.'),...open.map(one),shut.length?el('details',{},el('summary',{},'Solved ('+shut.length+')'),shut.map(one)):null]},
settings(){const c=C.cfg(),repo=el('input',{value:c.repo||'',placeholder:'your-username/study-data',autocapitalize:'none',spellcheck:false}),tok=el('input',{type:'password',value:c.token||'',autocomplete:'off',placeholder:'github_pat_…'}),msg=p(C.state.msg,'mute');msg.setAttribute('role','status');
 return[el('h1',{},'Sync and backup'),card(p(statusText()),p('Everything is saved on this device first. Sync copies it to a private GitHub repository, so the phone and laptop match.','mute'),p('This device: '+C.device(),'mute'),el('label',{},'Private repository',repo),el('label',{},'GitHub access key',tok),msg,
 el('div',{className:'row'},btn('Connect',async()=>{const x={...C.cfg(),repo:repo.value.trim().replace(/^https:\/\/github\.com\//,'').replace(/\.git$|\/$/g,''),token:tok.value.trim()};if(!/^[\w.-]+\/[\w.-]+$/.test(x.repo)||!x.token){msg.textContent='Enter the repository as username/name, and the key.';return}const old=C.cfg();C.setCfg(x);msg.textContent='Checking…';try{await C.check();localStorage.removeItem('study.seen');await C.sync();msg.textContent=C.state.kind==='ok'?'Connected. This device is in sync.':C.state.msg||'Could not reach GitHub. It will try again when you are online.'}catch(e){C.setCfg(old);msg.textContent=e instanceof TypeError||e.name==='AbortError'?'Could not reach GitHub. Check the internet and try again.':e.message}}),c.token?btn('Sync now',()=>C.sync(),'alt'):null,c.token?btn('Disconnect',()=>{if(confirm('Remove the key from this device? Your study data stays here.')){const y=C.cfg();delete y.token;C.setCfg(y);C.sync();render()}},'quiet'):null)),
 card(el('h3',{},'Backup file'),p('Optional. Saves everything except the access key.','mute'),el('div',{className:'row'},btn('Save a backup',()=>{const u=URL.createObjectURL(new Blob([C.canon(C.load())],{type:'application/json'}));el('a',{href:u,download:'study-backup-'+C.dayKey()+'.json'}).click();setTimeout(()=>URL.revokeObjectURL(u),9e3)},'alt'),btn('Restore from file',()=>{const f=el('input',{type:'file',accept:'.json,application/json',onchange:async()=>{const d=f.files[0]&&C.parse(await f.files[0].text());if(!d){warn('That file is not a study backup.');return}C.store(C.merge(C.load(),d));C.soon();warn('');render()}});f.click()},'alt')))]}
};
function testDialog(w){const n=area('test.'+w.id,{placeholder:'What was weak?'});const go=r=>{if(save({id:'test:'+w.id,type:'test',week:w.id,result:r,note:n.value.trim(),day:C.dayKey()})){clearDraft('test.'+w.id);close()}};
 modal(el('h2',{},'Weekend test: '+w.title),p('45 minutes, no AI. Claude reviews the notebook, then you record the result here.'),el('label',{},'Note (optional)',n),el('div',{className:'row'},btn('Passed',()=>go('pass')),btn('Repeat this week',()=>go('repeat'),'alt'),btn('Cancel',close,'quiet')))}
const monday=k=>{const d=new Date(k+'T12:00Z').getUTCDay();return C.addDays(k,-((d+6)%7))};
const sum=(m,mon)=>{let s=0;for(let i=0;i<7;i++)s+=m[C.addDays(mon,i)]||0;return s};
const week=(m,mon,today)=>el('div',{className:'dots'},['M','T','W','T','F','S','S'].map((l,i)=>{const k=C.addDays(mon,i),ok=(m[k]||0)>=PLAN.minMinutes;return el('span',{className:(ok?'on ':'')+(k===today?'now':''),title:fmt(k)+': '+(m[k]||0)+' min',ariaLabel:fmt(k)+': '+(m[k]||0)+' minutes'},l+(ok?' ✓':''))}));
function statusText(){const s=C.state,c=C.cfg();return{local:'Saved on this device only',busy:'Syncing…',ok:'In sync'+(c.last?', '+new Date(c.last).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}):''),offline:'Offline: saved here, syncs later',error:'Sync problem: saved here'}[s.kind]}
const route=()=>{const[a,b]=(location.hash.slice(1)||'today').split('/');return[pages[a]?a:'today',b]};
let last='';
function render(){const[r,a]=route();if(dlg.open)return;const here=r+'/'+(a||''),y=scrollY,same=here===last;last=here;main.replaceChildren(...pages[r](a).filter(Boolean));for(const n of document.querySelectorAll('nav a')){const on=n.hash==='#'+(r==='lesson'?'lessons':r);if(on)n.setAttribute('aria-current','page');else n.removeAttribute('aria-current')}scrollTo(0,same?y:0);if(r==='doubts'&&a==='new'){history.replaceState(null,'','#doubts');last='doubts/';doubtDialog('')}}
// Data from another device must not redraw the page while a lesson or a form is in use.
const calm=()=>{const[r]=route();if(!dlg.open&&r!=='lesson'&&r!=='settings'&&document.activeElement.tagName!=='TEXTAREA')render()};
C.on(()=>{$('#sync').textContent=statusText();if(C.state.kind==='error')warn(C.state.msg+' Your work is saved on this device.');else if(C.state.kind==='ok')warn(C.state.msg)},calm);
$('#sync').onclick=()=>{location.hash='settings'};$('#fab').onclick=()=>doubtDialog(about());
addEventListener('hashchange',()=>{if(dlg.open)dlg.close();render();main.focus({preventScroll:true})});
addEventListener('storage',e=>{if(e.key==='study.v1')calm()});addEventListener('online',()=>C.sync());addEventListener('offline',()=>C.sync());
document.addEventListener('visibilitychange',()=>{if(!document.hidden){calm();C.sync()}});
let day=C.dayKey();setInterval(()=>{if(C.dayKey()!==day){day=C.dayKey();calm()}},60000);setInterval(()=>{if(!document.hidden)C.sync()},300000);
C.device();render();C.sync();
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
// New lessons: an installed app can stay open for days, so look for a new version whenever it comes back to the screen.
if('serviceWorker'in navigator&&location.protocol!=='file:'){const sw=navigator.serviceWorker;let reg,asked=0,had=!!sw.controller,fresh=false;
 const look=()=>{if(reg&&navigator.onLine&&Date.now()-asked>60000){asked=Date.now();reg.update().catch(()=>{})}};
 // Reload by itself only when nothing is being read or typed. Otherwise offer a button.
 const apply=()=>{if(!fresh)return;const[r]=route(),busy=dlg.open||r==='lesson'||r==='settings'||/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);if(busy)$('#update').hidden=false;else{fresh=false;location.reload()}};
 $('#update').onclick=()=>location.reload();
 sw.addEventListener('controllerchange',()=>{if(!had){had=true;return}fresh=true;apply()});
 sw.register('sw.js').then(r=>{reg=r;asked=Date.now()}).catch(()=>{});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){look();apply()}});addEventListener('online',look);addEventListener('hashchange',apply);setInterval(()=>{if(!document.hidden)look()},300000)}

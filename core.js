// Storage, merging and sync. Every change is saved on this device first; sync is an extra.
'use strict';
(function(){
const KEY='study.v1',BAK='study.v1.bak',CFG='study.cfg',SEEN='study.seen';
const parse=s=>{try{const v=JSON.parse(s);return v&&typeof v==='object'&&!Array.isArray(v)?v:null}catch{return null}};
const valid=r=>r&&typeof r==='object'&&typeof r.id==='string'&&Number.isFinite(r.at);
function newer(a,b){if(!a)return b;if(!b)return a;if(a.at!==b.at)return a.at>b.at?a:b;return JSON.stringify(a)>=JSON.stringify(b)?a:b}
function merge(a,b){const o={...a};for(const k of Object.keys(b||{}))if(valid(b[k])&&b[k].id===k)o[k]=newer(o[k],b[k]);return o}
const load=()=>merge(parse(localStorage.getItem(BAK))||{},parse(localStorage.getItem(KEY))||{});
function store(all){const old=localStorage.getItem(KEY);localStorage.setItem(KEY,JSON.stringify(all));try{if(old&&parse(old))localStorage.setItem(BAK,old)}catch{}}
function put(rec){const all=load(),old=all[rec.id];const r={...old,...rec,at:Math.max(Date.now(),(old?old.at:0)+1)};if(!r.made)r.made=r.at;all[r.id]=r;store(all);soon();return r}
const uid=p=>p+':'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const cfg=()=>parse(localStorage.getItem(CFG))||{};
function setCfg(c){localStorage.setItem(CFG,JSON.stringify(c))}
function device(){const c=cfg();if(c.device)return c.device;c.device=(/Android|iPhone/i.test(navigator.userAgent)?'phone-':'laptop-')+Math.random().toString(36).slice(2,6);setCfg(c);return c.device}
let state={kind:'local',msg:''},onState=()=>{},onData=()=>{},busy=false,again=false,timer;
const set=(kind,msg='')=>{state={kind,msg};onState(state)};
const b64=s=>{const u=new TextEncoder().encode(s);let o='';for(let i=0;i<u.length;i+=8192)o+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(o)};
async function gh(path,opt={}){const c=cfg(),ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),20000);
 try{return await fetch('https://api.github.com/repos/'+c.repo+path,{cache:'no-store',signal:ctl.signal,...opt,headers:{Authorization:'Bearer '+c.token,Accept:opt.accept||'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}})}finally{clearTimeout(t)}}
function why(s){return s===401?'GitHub did not accept the key. It may have expired.':s===403||s===429?'GitHub refused for now. The key may lack access, or there were too many requests.':s===404?'Repository not found, or the key cannot see it.':'GitHub returned error '+s+'.'}
async function check(){const r=await gh('');if(!r.ok)throw Error(why(r.status));const j=await r.json();if(!j.private)throw Error('That repository is public. Your notes need a private one.');return true}
const canon=a=>JSON.stringify(Object.fromEntries(Object.keys(a).sort().map(k=>[k,a[k]])),null,1);
async function once(){const mine=device()+'.json';const l=await gh('/contents/data');if(!l.ok&&l.status!==404)throw Error(why(l.status));
 if(l.status===404)await check();
 const list=l.ok?await l.json():[];const seen=parse(localStorage.getItem(SEEN))||{};let bad=0,got=false,mySha,myRemote=null;
 for(const f of Array.isArray(list)?list:[]){if(f.type!=='file'||!f.name.endsWith('.json'))continue;if(f.name===mine)mySha=f.sha;
  if(seen[f.name]===f.sha&&f.name!==mine)continue;
  const r=await gh('/contents/data/'+encodeURIComponent(f.name),{accept:'application/vnd.github.raw+json'});if(!r.ok)throw Error(why(r.status));
  const d=parse(await r.text());if(!d){bad++;continue}if(f.name===mine)myRemote=canon(d);
  const before=load(),after=merge(before,d);if(canon(after)!==canon(before)){store(after);got=true}seen[f.name]=f.sha}
 localStorage.setItem(SEEN,JSON.stringify(seen));if(got)onData();
 const body=canon(load());if(body!==myRemote&&body!=='{}'){
  const r=await gh('/contents/data/'+mine,{method:'PUT',body:JSON.stringify({message:'sync '+device(),content:b64(body+'\n'),...(mySha?{sha:mySha}:{})})});
  if(r.status===409||r.status===422)return false;if(!r.ok)throw Error(why(r.status))}
 const c=cfg();c.last=Date.now();setCfg(c);set('ok',bad?bad+' file(s) on GitHub could not be read and were skipped.':'');return true}
async function sync(){const c=cfg();if(!c.token||!c.repo)return set('local');if(!navigator.onLine)return set('offline');if(busy){again=true;return}
 busy=true;set('busy');try{let ok=false;for(let i=0;i<3&&!ok;i++)ok=await once();if(!ok)throw Error('Another device was saving at the same time. It will try again.')}
 catch(e){set(e.name==='AbortError'||e instanceof TypeError?'offline':'error',e.message)}finally{busy=false;if(again){again=false;soon()}}}
function soon(){clearTimeout(timer);timer=setTimeout(sync,3000)}
// A study day ends at 4 am, so late-night work counts for the day it began.
const dayKey=(t=Date.now())=>{const d=new Date(t);d.setHours(d.getHours()-4);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const addDays=(k,n)=>{const[y,m,d]=k.split('-').map(Number);const x=new Date(Date.UTC(y,m-1,d+n));return x.toISOString().slice(0,10)};
const list=(type,all=load())=>Object.values(all).filter(r=>r.type===type&&!r.deleted);
function minutesByDay(all){const o={};for(const r of list('log',all))o[r.day]=(o[r.day]||0)+r.min;return o}
// Two days off are allowed in 14, so only misses beyond those two count.
function missed(all,today=dayKey(),start=PLAN.start){const m=minutesByDay(all);let days=0,miss=0;for(let i=1;i<=14;i++){const k=addDays(today,-i);if(k<start)break;days++;if((m[k]||0)<PLAN.minMinutes)miss++}return Math.max(0,miss-Math.floor(days/7))}
const passed=(all,w)=>all['test:'+w]&&all['test:'+w].result==='pass';
const current=all=>PLAN.weeks.find(w=>!passed(all,w.id))||PLAN.weeks[PLAN.weeks.length-1];
const done=(all,id)=>!!(all['done:'+id]&&all['done:'+id].done);
window.Core={load,put,uid,merge,cfg,setCfg,device,check,sync,soon,store,canon,dayKey,addDays,list,minutesByDay,missed,passed,current,done,parse,get state(){return state},on(s,d){onState=s;onData=d}};
})();

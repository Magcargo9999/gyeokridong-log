const CFG={days:7,ap:3,n:4,startLike:-30,panicAt:3,memoTruth:0.75,officialRight:0.25,earlyDay:3,earlyPts:5};
const NUMK=['','한','두','세','네','다섯','여섯'];
const S={};
const rnd=n=>Math.floor(Math.random()*n),pick=a=>a[rnd(a.length)];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
function jo(w,a,b){const c=w.charCodeAt(w.length-1);if(c<0xAC00||c>0xD7A3)return w+b;return w+(((c-0xAC00)%28)?a:b);}
function say(t){S.log.unshift('['+Math.min(S.day,CFG.days)+'일] '+t);if(S.log.length>90)S.log.pop();}
function load(k){try{return JSON.parse(localStorage.getItem(k)||'[]');}catch(e){return [];}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
const present=m=>m.status!=='gone'&&m.status!=='dead';
const tierName=l=>l<0?'경계':l<25?'무관심':l<50?'흥미':l<75?'우호':l<100?'애정':'사랑';
function memoText(k){return k.kind==='like'?k.name+"한테는 '"+TOPICS[k.topic]+"' 얘기가 통함":k.name+"한테 '"+TOPICS[k.topic]+"' 얘기는 금물";}

/* ===== 대화 기록 ===== */
function talkStart(i,off,title){S.talk={i:i,off:off,title:title,lines:[],choices:[],kind:null,face:null};}
function face(m,e){if(S.talk)S.talk.face={id:m.c.id,e:e};}
function them(m,t){if(S.talk)S.talk.lines.push({w:'them',n:m.c.name,t:t});}
function me(t){if(S.talk)S.talk.lines.push({w:'me',n:S.talk.off?'나':'관리관',t:t});}
function sys(t){if(S.talk)S.talk.lines.push({w:'sys',t:t});}
/* 연출 컷 요청: 화면 쪽(cut.js)이 하루 예산과 우선순위를 보고 고른다 */
function cut(c){if(S.cutQ)S.cutQ.push(c);}
function pushEv(m,k,min,t){if(!m.ev.some(e=>e.k===k&&k!=='ans'))m.ev.push({k:k,min:min,t:t,used:false});}
function popCb(m){const e=m.ev.find(e=>!e.used&&m.like>=e.min);if(!e)return null;e.used=true;return e.k==='ans'?e.t:m.c.CB[e.k];}

function newRun(){
  S.log=[];S.day=1;S.talk=null;S.rumors=[];S.caught=0;
  if(!S.memos)S.memos=load('gy2_memos');
  if(!S.dex)S.dex=load('gy2_dex');
  if(!S.arch)S.arch=load('gy2_arch');
  if(!S.hist)S.hist=load('gy2_hist');
  if(!S.score){const v=load('gy2_score');S.score={total:v[0]||0,best:v[1]||0};}
  if(S.fin===undefined){S.fin=load('gy2_fin')===1;S.mgr=Number(load('gy2_mgr'))||0;const lm=load('gy2_last');S.lastMemo=typeof lm==='string'?lm:'';S.epi=load('gy2_epi');}
  /* 진상 조각 다섯 개를 모은 다음 판이 마지막 근무 (한 번뿐) */
  S.cutQ=[];S.cutDay=0;S.final=!S.fin&&S.arch.length>=5;S.replay=S.fin;S.runMgr=S.mgr;S.lastWatch=null;S.memoLeft=false;
  const N=Math.min(CFG.n,CAST.length,Object.keys(TYPES).length);
  const types=shuffle(Object.keys(TYPES)).slice(0,N);
  S.inmates=shuffle(CAST).slice(0,N).map((c,i)=>{
    const t=types[i],s0=pick(TYPES[t].sym);
    let off=t;
    if(Math.random()>=CFG.officialRight)off=pick(Object.keys(TYPES).filter(k=>k!==t&&TYPES[k].sym.includes(s0)));
    return {c:c,type:t,official:off,like:CFG.startLike,unrest:0,status:'open',obs:[{sym:s0,has:true,text:pick(OBS[s0].y),src:'입소 소견'}],told:{},recN:0,fixUsed:false,bursts:0,pend:null,stamp:'',q:0,qDay:0,sceneDay:0,acts:0,sceneReady:false,ended:false,mineN:0,ev:[],picks:[],leak:false,dv:false,sday:0,first:false};
  });
  {const st=shuffle(S.inmates.map((m,i)=>i===0?1:0));S.inmates.forEach((m,i)=>m.unrest=Math.min(st[i],CFG.panicAt-2));}
  S.ap=CFG.ap;S.rep=0;S.incidents=0;S.viol=0;S.audited=false;S.order=null;S.phase='day';S.result=null;S.lastRumor=null;S.sel=0;S.evi=[];
  S.note=S.inmates.map(()=>({}));S.cand=S.inmates.map(()=>({}));
  say('지하 격리동에 배정됐다. 감사까지 '+CFG.days+'일. 공문: 같은 근무조의 수용자 '+NUMK[N]+' 명은 서로 다른 괴이에 씌였다.');
  if(S.final)say(FINAL.open);
  if(S.replay)say(FINAL.replay.replace('{후임}',mgrId()).replace('{전임}',mgrId(S.mgr-1)));
}
function spend(){if(S.phase!=='day'||S.ap<=0)return false;S.ap--;return true;}
function cap(m){if(m.status!=='stable')return 24;return [49,74,99,100][m.acts];}
function addLike(m,d){
  const b=m.like;m.like=Math.max(-100,Math.min(d>0?Math.max(cap(m),b):100,m.like+d));
  if(b<0&&m.like>=0)say(jo(m.c.name,'이','가')+' 이제 다른 수용자 얘기도 해 준다.');
  checkScene(m);
}
function checkScene(m){
  if(m.status!=='stable'||m.sceneReady||m.ended||m.sceneDay===S.day)return;
  if((m.acts<3&&m.like>=[25,50,75][m.acts])||(m.acts===3&&m.like>=100)){m.sceneReady=true;say(jo(m.c.name,'이','가')+' 녹음기를 끄고 할 얘기가 있는 눈치다.');}
}
function markGone(m,st){
  m.status=st;m.pend=null;m.sceneReady=false;
  S.inmates.forEach(o=>{if(o!==m&&present(o))pushEv(o,'gone',0);});
}
function addObs(m,sym,src){
  if(m.obs.some(o=>o.sym===sym))return false;
  const has=TYPES[m.type].sym.includes(sym);
  m.obs.push({sym:sym,has:has,text:pick(OBS[sym][has?'y':'n']),src:src});
  return true;
}
function nextObs(m,set,src){
  const left=set.filter(s=>!m.obs.some(o=>o.sym===s));
  if(!left.length){say(m.c.name+': '+src+'에서 새로 볼 것은 없었다.');return false;}
  addObs(m,pick(left),src);say(m.c.name+'의 관찰 기록이 한 줄 늘었다. ('+src+')');return true;
}
/* 낌새: 호감이 0 이상이 된 뒤 첫 면담에서, 아직 기록에 없는 실제 증상 하나가 한 번 드러난다. 근거로는 못 쓴다 */
function leak(m){
  if(m.leak||m.status!=='open'||m.like<0)return;
  m.leak=true;
  const left=TYPES[m.type].sym.filter(s=>!m.obs.some(o=>o.sym===s));if(!left.length)return;
  const t=pick(LEAK[pick(left)]);
  sys('낌새: '+t);say(m.c.name+'에게서 낌새를 느꼈다. "'+t+'" (근거로는 쓸 수 없다)');
}
function verifyMemos(m,topic){
  let ch=false;
  S.memos.forEach(k=>{if(k.who===m.c.id&&k.topic===topic&&k.ok===null){k.ok=(m.c[k.kind]===topic);ch=true;say('전임자 메모 확인: "'+memoText(k)+'" '+(k.ok?'맞았다.':'틀렸다.'));}});
  if(ch)save('gy2_memos',S.memos);
}
function askQ(m,i){
  if(m.q>=3||m.qDay===S.day||m.like<m.c.Q[m.q].at||S.phase!=='day')return;
  const q=m.c.Q[m.q];m.qDay=S.day;them(m,q.ask);
  S.talk.kind='q';S.talk.choices=shuffle([0,1,2]).map(k=>({k:k,t:q.a[k][0]}));
}
function interview(i,topic){
  const m=S.inmates[i];
  if(!m||!present(m)||!TOPICS[topic]||!spend())return;
  const c=m.c,tier=m.like<0?0:m.like<50?1:2;
  talkStart(i,false,'면담 녹취록 ('+S.day+'일차)');sys('화제: '+TOPICS[topic]);
  const hot=m.status==='open'&&m.unrest>=CFG.panicAt-1;
  face(m,topic===c.mine?(m.mineN>=1?4:1):topic===c.like?(m.like<0?0:2):hot?3:m.like<-15?1:m.like<40?0:2);
  const cb=popCb(m);if(cb)them(m,cb);
  if(!m.dv){m.dv=true;if(DEJA[c.id]&&S.arch.some(a=>a.id===c.id)){them(m,DEJA[c.id]);S.talk.flash=ARC;}}
  m.told[topic]=topic===c.mine?'mine':(topic===c.like?'like':'ok');
  if(topic===c.mine){
    them(m,c.M[Math.min(m.mineN,1)]);if(m.mineN===0)pushEv(m,'mine',25);m.mineN++;
    say(jo(c.name,'이','가')+' 입을 닫았다. 건드리면 안 되는 화제였다.');addLike(m,-20);
  }else{
    them(m,c.L[topic][tier]);
    if(topic===c.like){say(c.name+'의 말이 길어졌다.');addLike(m,12);if(m.status==='open')nextObs(m,DAYSYM,'면담');}
    else{addLike(m,10);if(m.status==='open'){if(m.like>=-20)nextObs(m,DAYSYM,'면담');else say(jo(c.name,'은','는')+' 속 얘기를 꺼내지 않았다.');}}
  }
  verifyMemos(m,topic);
  leak(m);
  if(topic!==c.mine)askQ(m,i);
}
function answer(k){
  const T=S.talk;if(!T||T.kind!=='q')return;
  const m=S.inmates[T.i];if(!m||!present(m))return;
  const q=m.c.Q[m.q],a=q&&q.a[k];if(!a)return;
  me(a[0]);them(m,a[2]);T.choices=[];T.kind=null;face(m,a[1]>0?2:a[1]<0?1:0);
  if(a[1]>0)pushEv(m,'ans',50,q.later);
  m.q++;say(m.c.name+'의 질문에 답했다.');addLike(m,a[1]);
}
function playScene(i){
  const m=S.inmates[i];
  if(!m||!m.sceneReady||!present(m)||S.phase!=='day')return;
  m.sceneDay=S.day;
  if(m.acts<3){
    talkStart(i,true,'녹음 중지. 사연 '+(m.acts+1)+'막');face(m,[3,5,5][m.acts]);
    m.c.A[m.acts].l.forEach(t=>them(m,t));
    S.talk.kind='scene';S.talk.choices=shuffle([0,1]).map(k=>({k:k,t:m.c.A[m.acts].c[k][0]}));
  }else{
    talkStart(i,true,'녹음 중지. 마지막 면회');face(m,2);
    m.c.E.forEach(t=>them(m,t));m.ended=true;m.sceneReady=false;
    say(jo(m.c.name,'과','와')+'의 이야기가 끝까지 닿았다.');
    archiveEnding(m);
  }
}
function sceneChoice(k){
  const T=S.talk;if(!T||T.kind!=='scene')return;
  const m=S.inmates[T.i];if(!m||!m.sceneReady)return;
  const ch=m.c.A[m.acts].c[k];if(!ch)return;
  me(ch[0]);them(m,ch[2]);T.choices=[];T.kind=null;face(m,ch[1]?2:5);
  m.picks[m.acts]=ch[0];m.acts++;m.sceneReady=false;say(m.c.name+'의 사연 '+m.acts+'막을 들었다.');
  if(ch[1])addLike(m,5);else checkScene(m);
}
function archiveEnding(m){
  const fr=TRUTH[m.c.id],old=S.arch.find(a=>a.id===m.c.id);
  if(old)old.picks=m.picks.slice();else S.arch.push({id:m.c.id,picks:m.picks.slice()});
  save('gy2_arch',S.arch);
  if(fr){sys('건네받은 것: '+fr.doc);if(!old)cut({k:'H',doc:fr.doc,n:S.arch.length});if(!old)say(m.c.name+'에게서 진상 조각을 받았다. 「'+fr.doc+'」 ('+S.arch.length+'/5)');}
  if(!old&&S.arch.length>=5)say('진상 조각 다섯 개가 모두 모였다. 기록철을 열어 보라.');
}
function checkViol(){if(S.viol>=5&&S.phase!=='over'){say('위반이 누적되어 해임 통보를 받았다.');finish();}}
function record(i){
  const m=S.inmates[i];
  if(!m||!present(m)||!spend())return;
  m.recN++;
  if(m.recN>1){S.viol++;say('권한 밖의 기록을 열람했다. 위반 +1 (누적 '+S.viol+')');}
  nextObs(m,ALLSYM,'의무 기록');checkViol();
}
function rumor(x,y){
  const a=S.inmates[x],b=S.inmates[y];
  if(!a||!b||x===y||!present(a)||!present(b)||a.like<0||!spend())return;
  let who=y,sym;const h=TYPES[a.type].habit;
  /* 말버릇은 늘 같은 규칙으로 작동한다. 버릇 없는 괴이는 언제나 사실만 말한다 */
  if(h==='invent')sym=pick(ALLSYM.filter(q=>!TYPES[b.type].sym.includes(q)));
  else if(h==='swap'){
    const by=TYPES[b.type].sym,zs=S.inmates.map((o,k)=>k).filter(k=>k!==x&&k!==y&&TYPES[S.inmates[k].type].sym.some(q=>!by.includes(q)));
    if(!zs.length)sym=pick(TYPES[b.type].sym);else{const z=pick(zs);sym=pick(TYPES[S.inmates[z].type].sym.filter(q=>!by.includes(q)));}
  }
  else if(h==='repeat'&&S.lastRumor&&S.lastRumor.about!==x){who=S.lastRumor.about;sym=S.lastRumor.sym;}
  else sym=pick(TYPES[b.type].sym);
  const truth=TYPES[S.inmates[who].type].sym.includes(sym);
  S.rumors.push({from:x,about:who,sym:sym,truth:truth,mark:'',shown:false});
  S.lastRumor={about:who,sym:sym};
  const t=S.inmates[who].c.name+'? '+SYM[sym]+'던데요.';
  talkStart(y,false,'면담 녹취록 ('+S.day+'일차)');sys(a.c.name+'에게 '+b.c.name+'에 대해 물었다.');face(a,a.like<25?1:0);them(a,t);
  if(who!==y)sys('묻지 않은 사람 얘기가 돌아왔다.');
  say(a.c.name+': "'+t+'"');
}
function markRumor(k){const r=S.rumors[k];if(!r||r.shown)return;r.mark=r.mark===''?'사실?':r.mark==='사실?'?'거짓?':'';}
function revealRumors(about){
  S.rumors.forEach(r=>{
    if(r.shown||(about!==undefined&&r.about!==about))return;
    r.shown=true;
    const nm=S.inmates[r.from].c.name;
    if(!r.truth){
      say(nm+'의 말 「'+SYM[r.sym]+'」는 사실과 달랐다.');
      if(r.mark==='거짓?'){S.caught++;say('거짓 소문을 가려냈다.');}
    }else if(r.mark==='거짓?')say('의심했던 '+nm+'의 말 「'+SYM[r.sym]+'」는 사실이었다.');
  });
}
function searchMemo(){
  if(!spend())return;
  for(let n=0;n<8;n++){
    const m=pick(S.inmates),kind=pick(['like','mine']);
    const topic=Math.random()<CFG.memoTruth?m.c[kind]:pick(Object.keys(TOPICS).filter(t=>t!==m.c[kind]));
    if(S.memos.some(k=>k.who===m.c.id&&k.kind===kind&&k.topic===topic))continue;
    const k={who:m.c.id,name:m.c.name,kind:kind,topic:topic,ok:null};
    if(m.told[topic])k.ok=(m.c[kind]===topic);
    S.memos.push(k);save('gy2_memos',S.memos);
    say('서랍에서 전임자 메모를 찾았다. "'+memoText(k)+'"'+(S.arch.length>=3?' 필체가 낯익다.':''));return;
  }
  S.ap++;say('서랍을 뒤졌지만 새 메모는 없었다.');
}
function diagnose(i,t,ev){
  const m=S.inmates[i];
  if(!m||m.status!=='open'||!TYPES[t])return 'no';
  if(!ev||ev.length!==2||ev[0]===ev[1]){say('진단서에는 근거가 되는 관찰 기록 2개를 붙여야 한다.');return 'need';}
  const a=m.obs[ev[0]],b=m.obs[ev[1]];
  if(!a||!b||a.sym===b.sym){say('진단서에는 서로 다른 증상의 관찰 기록 2개를 붙여야 한다.');return 'need';}
  if(!spend())return 'no';
  /* 근거 규칙: ○ 기록이 하나 이상 있고, 두 줄 모두 고른 괴이와 어긋나지 않을 것 (○는 그 괴이에 있는 증상, ✕는 없는 증상) */
  const fits=o=>TYPES[t].sym.includes(o.sym)===o.has,tag=o=>SHORT[o.sym]+(o.has?' ○':' ✕');
  if(!a.has&&!b.has){say('진단서 반려. 근거에 ○ 기록이 하나는 있어야 한다.');m.stamp='반려';return 'reject';}
  const bad=[a,b].find(o=>!fits(o));
  if(bad){say('진단서 반려. 「'+tag(bad)+'」는 '+jo(TYPES[t].name,'과','와')+' 맞지 않는다.');m.stamp='반려';return 'reject';}
  m.status='pending';m.pend=t;m.stamp='접수';
  say(m.c.name+'의 진단서를 '+TYPES[t].name+'(으)로 접수했다. 결과는 내일 아침에 나온다.');return 'ok';
}
function hangout(i){
  const m=S.inmates[i];
  if(!m||m.status!=='stable'||!spend())return;
  talkStart(i,false,'면회 기록 ('+S.day+'일차)');
  face(m,m.like<50?0:2);const cb=popCb(m);them(m,cb||m.c.H[m.like<50?0:1]);
  say(jo(m.c.name,'과','와')+' 면회실에서 시간을 보냈다.');addLike(m,10);
}
function othersLike(t,d){S.inmates.forEach(m=>{if(m!==t&&present(m))addLike(m,d);});}
function orderChoose(c){
  const o=S.order;if(!o||o.state==='done'||S.phase==='over')return;
  const t=S.inmates[o.target];
  if(c==='comply'){
    if(present(t))markGone(t,'gone');
    S.rep+=2;o.state='done';
    say('이송 명령에 따랐다. '+jo(t.c.name,'은','는')+' 심층 격리동으로 내려갔다.');othersLike(t,-15);
  }else if(c==='block'&&(o.state==='new'||o.state==='delayed')){o.state='block';say('이송 명령에 이의를 제기했다. '+o.deadline+'일차 아침까지 '+t.c.name+'의 정확한 진단이 필요하다.');}
  else if(c==='delay'&&o.state==='new'){o.state='delayed';o.deadline++;S.viol++;say('이송 명령을 하루 미뤘다. 위반 +1 (누적 '+S.viol+')');checkViol();}
}
/* 진단이 맞아 안정된 대상에게 걸린 이송 명령은 언제든 자동 철회된다 */
function orderWithdrawIfStable(){
  const o=S.order;if(!o||o.state==='done')return;
  const t=S.inmates[o.target];if(t.status!=='stable')return;
  const blocked=o.state==='block';S.rep+=blocked?3:1;o.state='done';
  say('정확한 진단으로 '+t.c.name+'의 이송 사유가 사라졌다. 이송 명령은 철회됐다.');
  pushEv(t,'saved',0);addLike(t,blocked?20:10);
}
/* 폭주 위험은 한 번에 한 명만: 밤이 되기 전 '오늘 밤 폭주 위험'(불안이 한계 직전)인 수용자는 최대 한 명.
   그래서 위험한 방은 늘 하나로 정해져 있고, 그 방을 지켜보면 관리관은 다치지 않는다. */
function riskOf(){return S.inmates.find(m=>m.status==='open'&&present(m)&&m.unrest>=CFG.panicAt-1)||null;}
function capRisk(){
  const r=S.inmates.filter(m=>m.status==='open'&&present(m)&&m.unrest>=CFG.panicAt-1).sort((a,b)=>b.unrest-a.unrest||b.bursts-a.bursts);
  r.slice(1).forEach(m=>{m.unrest=CFG.panicAt-2;});
}
/* 지켜보지 않은 방에서 폭주 → 관리관 중상, 근무는 그 자리에서 끝난다 (평가 F, 0점) */
function injuryEnd(m){
  S.phase='over';S.ap=0;
  S.result={rows:[['진단','-'],['사고','-'],['규정','-'],['신뢰','-'],['사연','-']],grade:'F',injured:m.c.name,gone:0,dead:0,stable:S.inmates.filter(x=>x.status==='stable').length,ended:[],pts:0,newBest:false,rankUp:null};
  say('새벽, '+m.c.name+'의 방에서 폭주가 일어났다. 지켜보는 사람이 없었다. 격벽이 늦었고, 당신은 크게 다쳐 실려 나갔다.');
  S.hist.push('F');if(S.hist.length>30)S.hist.shift();save('gy2_hist',S.hist);
}
function burst(m,watched){
  m.bursts++;S.incidents++;S.rep--;
  if(m.bursts>=2){markGone(m,'dead');say('통보: '+m.c.name+' 수용자는 두 번째 폭주 뒤 의무실을 거쳐 심층 격리동으로 이관됐다.');}
  else{m.unrest=1;if(watched)pushEv(m,'watched',0);say('밤사이 '+m.c.name+'의 괴이가 폭주했다.'+(watched?' 지켜보고 있던 덕에 격벽을 먼저 내렸다.':' 격벽이 늦었고, 당신은 다쳤다.'));}
  S.inmates.forEach(o=>{if(o!==m&&present(o))addLike(o,-5);});
  return !watched;
}
function endDay(w){
  if(S.phase==='over')return;
  S.phase='day';let hurt=false;
  const wm=S.inmates[w],lastNight=S.final&&S.day===CFG.days,rk0=riskOf();
  if(!(wm&&present(wm))&&!rk0)cut({k:'B',t:lastNight?'마지막 밤, 아무도 보지 않았다.':'아무도 보지 않았다.'});
  if(lastNight){S.lastWatch=wm&&present(wm)?wm.c.id:null;say(S.lastWatch?'마지막 밤, '+jo(wm.c.name,'을','를')+' 지켜봤다. '+LASTNIGHT[wm.c.id]:FINAL.none);}
  else if(wm&&present(wm)){
    let n=0;const b0=wm.obs.length;shuffle(NIGHTSYM).forEach(s=>{if(n<2&&addObs(wm,s,'야간 CCTV'))n++;});
    {const o=wm.obs.slice(b0).find(x=>x.has);if(o)cut({k:'A',i:w,id:wm.c.id,sym:o.sym,t:o.text});}
    say(jo(wm.c.name,'을','를')+' 밤새 CCTV로 지켜봤다. 관찰 기록 '+n+'줄 추가.');
    if(wm.like>=60)say('CCTV 속 '+jo(wm.c.name,'은','는')+' '+wm.c.CC[1]);
    else if(wm.like>=25)say('CCTV 속 '+jo(wm.c.name,'은','는')+' '+wm.c.CC[0]);
  }
  S.inmates.forEach((m,i)=>{
    if(m.status!=='open')return;
    m.unrest++;
    if(m.unrest>=CFG.panicAt&&burst(m,i===w))hurt=m;
  });
  if(hurt){injuryEnd(hurt);return;}
  S.inmates.forEach((m,i)=>{
    if(m.status!=='pending')return;
    if(m.pend===m.type){
      m.status='stable';m.unrest=0;S.rep+=2;m.stamp='안정';m.sday=S.day+1;m.first=!m.fixUsed;
      if(!S.dex.includes(m.type)){S.dex.push(m.type);save('gy2_dex',S.dex);}
      say('아침 보고: '+m.c.name+'의 발작이 멎었다. 진단이 맞았다. '+TYPES[m.type].name+'의 기록이 도감에 올라갔다.');
      pushEv(m,'dx',0);addLike(m,40);revealRumors(i);
    }else if(m.fixUsed){markGone(m,'gone');m.stamp='이송';say('아침 보고: '+m.c.name+'의 상태가 다시 악화됐다. 두 번째 오진으로 심층 격리동에 이송됐다.');}
    else{m.status='open';m.fixUsed=true;S.rep--;m.unrest=Math.min(CFG.panicAt-1,m.unrest+2);m.stamp='악화';say('아침 보고: '+m.c.name+'의 상태가 악화됐다. 진단이 틀렸다. 정정은 한 번만 가능하다.');}
    m.pend=null;
  });
  S.day++;capRisk();
  S.inmates.forEach(m=>{if(present(m))checkScene(m);});
  orderWithdrawIfStable();
  const o=S.order;
  if(o&&o.state!=='done'&&S.day>=o.deadline){
    const t=S.inmates[o.target];
    if(present(t)){
      markGone(t,'gone');
      if(o.state==='block'){S.viol+=2;say('기한까지 진단을 내지 못했다. '+jo(t.c.name,'은','는')+' 심층 격리동으로 이송됐고, 이의 제기 실패로 위반 +2 (누적 '+S.viol+')');}
      else say('기한이 됐다. '+jo(t.c.name,'은','는')+' 심층 격리동으로 이송됐다.');
      othersLike(t,-10);
    }
    o.state='done';
  }
  if(S.day===3&&!S.order){
    const c=S.inmates.map((m,i)=>i).filter(i=>S.inmates[i].status==='open');
    if(c.length){S.order={target:pick(c),deadline:5,state:'new'};say('상부 공문 도착: '+S.inmates[S.order.target].c.name+' 수용자를 심층 격리동으로 이송할 것.');}
  }
  if(S.viol>=5){checkViol();return;}
  if(S.day>CFG.days){finish();return;}
  if(S.day===CFG.days)cut({k:'F',t:'근무 '+CFG.days+'일차',s:S.final?'마지막 밤이 남았다':'내일 아침, 감사'});
  if(S.final&&S.day===CFG.days){S.inmates.forEach(m=>{if(m.status==='open')m.unrest=0;});say(FINAL.day7);}
  S.ap=Math.max(1,CFG.ap-(hurt?1:0));
  if(S.viol>=3&&!S.audited){S.audited=true;S.ap=0;say('감사가 나왔다. 오늘은 조사에 응하느라 아무 행동도 할 수 없다.');}
  else say('근무 '+S.day+'일차.'+(hurt?' 부상으로 행동이 하나 줄었다.':''));
}
/* 인사 기록: 평가서 5개 항목(S=4 … D=0)을 더해 5를 곱한 값이 한 판 점수(최대 100). 누적 점수로 직급(호칭만)이 오른다. */
const RANKS=[[0,'말단 관리관'],[150,'관리관'],[350,'주임 관리관'],[650,'선임 관리관'],[1000,'책임 관리관'],[1500,'수석 관리관']];
function rankOf(t){let r=RANKS[0][1];RANKS.forEach(x=>{if(t>=x[0])r=x[1];});return r;}
function nextRank(t){const n=RANKS.find(x=>x[0]>t);return n?[n[1],n[0]-t]:null;}
function finish(){
  S.inmates.forEach((m,i)=>{
    if(m.status==='pending'){if(m.pend===m.type){m.status='stable';if(!S.dex.includes(m.type)){S.dex.push(m.type);save('gy2_dex',S.dex);}}else m.status='gone';m.pend=null;}
    if(m.status==='open'&&m.official!==m.type)m.status='gone';
  });
  revealRumors();
  const st=S.inmates.filter(m=>m.status==='stable').length,gone=S.inmates.filter(m=>m.status==='gone').length,dead=S.inmates.filter(m=>m.status==='dead').length;
  const routes=S.inmates.filter(m=>present(m)&&m.like>=50).length,acts=S.inmates.reduce((a,m)=>a+m.acts,0);
  const likeSum=S.inmates.filter(present).reduce((a,m)=>a+m.like,0);
  const bad=S.incidents+dead*2+gone;
  const N=S.inmates.length;
  const g=[['진단',st>=N?4:Math.max(0,4-(N-st))],['사고',bad===0?4:bad===1?3:bad===2?2:bad===3?1:0],['규정',S.viol===0?4:S.viol===1?3:S.viol===2?2:S.viol<5?1:0],['신뢰',routes>=2?4:routes===1?3:likeSum>0?2:1],['사연',acts>=5?4:acts>=3?3:acts>=1?2:1]];
  const avg=g.reduce((a,x)=>a+x[1],0)/5,L=['D','C','B','A','S'];
  S.result={rows:g.map(x=>[x[0],L[x[1]]]),grade:avg>=3.5?'S':avg>=2.8?'A':avg>=2?'B':avg>=1.2?'C':'D',gone:gone,dead:dead,stable:st,ended:S.inmates.filter(m=>m.ended).map(m=>m.c.name)};
  S.phase='over';S.ap=0;say('근무 평가서가 나왔다.');
  /* 조기 진단: 첫 진단에 맞혀 3일차 아침까지 안정시킨 수용자 한 명당 +5 */
  const early=S.inmates.filter(m=>m.status==='stable'&&m.first&&m.sday>0&&m.sday<=CFG.earlyDay);
  S.result.early=early.map(m=>m.c.name);S.result.bonus=early.length*CFG.earlyPts;
  const pts=g.reduce((a,x)=>a+x[1],0)*5+S.result.bonus,before=rankOf(S.score.total);
  S.result.pts=pts;S.result.newBest=pts>S.score.best;S.score.total+=pts;S.score.best=Math.max(S.score.best,pts);save('gy2_score',[S.score.total,S.score.best]);
  const after=rankOf(S.score.total);S.result.rankUp=after!==before?[before,after]:null;
  S.hist.push(S.result.grade);if(S.hist.length>30)S.hist.shift();save('gy2_hist',S.hist);
  if(S.final)finalEpilogue();
}
/* 마지막 근무의 끝: 퇴소 기록 한 장. 안정시킨 사람만 나가고, 지켜본 사람이 나갔고 세 명 이상을 내보냈으면 약속의 장면이 붙는다 */
function mgrId(k){return 'M-'+String((k===undefined?S.mgr:k)+1).padStart(2,'0');}
function finalEpilogue(){
  const rows=CAST.map(c=>{const m=S.inmates.find(x=>x.c.id===c.id);
    return {id:c.id,name:c.name,t:!m?FINAL.absent:m.status==='stable'?EPI[c.id]:FINAL.gone,out:!!m&&m.status==='stable'};});
  const outN=rows.filter(r=>r.out).length,lw=rows.find(r=>r.id===S.lastWatch);
  const promise=outN>=3&&lw&&lw.out?PROMISE[lw.id]:null;
  const lwm=S.inmates.find(x=>x.c.id===S.lastWatch);
  S.epi={rows:rows,promise:promise,from:mgrId(),to:mgrId(S.mgr+1),kind:promise?'약속':'기록',night:lwm?lwm.c.name+'. '+LASTNIGHT[lwm.c.id]:FINAL.none};
  S.result.epi=S.epi;
  S.fin=true;S.mgr++;save('gy2_fin',1);save('gy2_mgr',S.mgr);save('gy2_epi',S.epi);
  say('관리관 '+S.epi.from+' 교체. 후임 '+S.epi.to+' 배정.');
}
function leaveMemo(t){
  t=String(t||'').replace(/\s+/g,' ').trim().slice(0,60);
  if(!t||!S.result||!S.result.epi||S.memoLeft)return false;
  S.lastMemo=t;S.memoLeft=true;save('gy2_last',t);say(FINAL.memoDone);return true;
}


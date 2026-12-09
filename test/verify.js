const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
const code=html.split('<script>').pop().split('</script>')[0];
const mod={exports:{}};new Function('module',code)(mod);
const G=mod.exports,S=G.S,T=Object.keys(G.TOPICS),TY=Object.keys(G.TYPES);
const r=n=>Math.floor(Math.random()*n);
const N=()=>S.inmates.length;
function RW(){const rk=G.riskOf();return rk?S.inmates.indexOf(rk):-1;}
// 1) 데이터 무결성
for(const c of G.CAST){
  for(const t of T){ if(t===c.mine)continue; if(!c.L[t]||c.L[t].length!==3||c.L[t].some(x=>!x))throw new Error(c.name+' L '+t); }
  if(c.M.length!==2||c.H.length!==2||c.CC.length!==2||c.E.length<2)throw new Error(c.name+' M/H/CC/E');
  if(c.Q.length!==3||c.Q.some(q=>q.a.length!==3||!q.later||!q.ask))throw new Error(c.name+' Q');
  if(c.A.length!==3||c.A.some(a=>a.c.length!==2||!a.l.length))throw new Error(c.name+' A');
  for(const k of ['dx','saved','mine','watched','gone'])if(!c.CB[k])throw new Error(c.name+' CB '+k);
  if(c.like===c.mine)throw new Error(c.name+' like==mine');
}
console.log('data OK');
// 2) 무작위 봇
function randomRun(){
  G.newRun();let g=0;
  while(S.phase!=='over'&&g++<3000){
    if(S.order&&S.order.state!=='done'&&Math.random()<0.3)G.orderChoose(['comply','block','delay'][r(3)]);
    if(S.talk&&S.talk.choices.length&&Math.random()<0.7){if(S.talk.kind==='q')G.answer(r(3));else G.sceneChoice(r(2));continue;}
    if(Math.random()<0.2){G.playScene(r(N()));continue;}
    if(S.ap<=0||Math.random()<0.06){G.endDay(r(N()+1)-1);continue;}
    const i=r(N()),a=r(7);
    if(a===0)G.interview(i,T[r(4)]);else if(a===1)G.record(i);else if(a===2)G.rumor(r(N()),i);
    else if(a===3)G.searchMemo();else if(a===4){const m=S.inmates[i],n=m.obs.length;G.diagnose(i,TY[r(6)],n>=2?[r(n),r(n)]:[]);}
    else if(a===5)G.hangout(i);else G.markRumor(r(Math.max(1,S.rumors.length)));
    if(S.ap<0)throw new Error('negative ap');
    S.inmates.forEach(m=>{if(m.like>100||m.like<-100)throw new Error('like range '+m.like);});
  }
  if(S.phase!=='over')throw new Error('did not finish');
  return S.result;
}
const grades={};for(let k=0;k<5000;k++){const res=randomRun();grades[res.grade]=(grades[res.grade]||0)+1;}
console.log('random 5000 OK',JSON.stringify(grades));
// 3) 버그 회귀: 미루기 후 정확한 진단이면 이송되지 않아야 함
let regress=0,tries=0;
for(let k=0;k<3000&&regress<300;k++){
  G.newRun();
  G.endDay(RW());G.endDay(RW()); // 3일차, 공문 도착
  if(!S.order){continue;}
  S.inmates.forEach(m=>{m.unrest=0;});
  const t=S.order.target,m=S.inmates[t];
  G.orderChoose('delay');
  // 정답 근거 2개 확보 (진실을 아는 테스트)
  for(const s of G.TYPES[m.type].sym){if(!m.obs.some(o=>o.sym===s))m.obs.push({sym:s,has:true,text:'t',src:'t'});}
  const yes=m.obs.map((o,k)=>[o,k]).filter(x=>x[0].has&&G.TYPES[m.type].sym.includes(x[0].sym));
  S.ap=3;const res=G.diagnose(t,m.type,[yes[0][1],yes[1][1]]);
  if(res!=='ok')throw new Error('diag not ok '+res);
  for(let d=0;d<4&&S.phase!=='over';d++){S.inmates.forEach(x=>{if(x.status==='open')x.unrest=0;});G.endDay(RW());}
  tries++;
  if(m.status!=='stable')throw new Error('REGRESSION: delayed+correct diagnosis but status='+m.status);
  regress++;
}
console.log('regression delay+correct dx: '+regress+'/'+tries+' stayed stable');
// 4) 유대 봇: 세 명 진단 후 남는 행동을 한 명에게 몰아줌. 좋은 대답/좋은 선택만
function goodAns(m){const q=m.c.Q[m.q];return q.a.findIndex(a=>a[1]>0);}
function bondRun(){
  G.newRun();let g=0;const fav=r(N());
  while(S.phase!=='over'&&g++<800){
    if(S.order&&S.order.state==='new')G.orderChoose('block');
    if(S.talk&&S.talk.choices.length){const m=S.inmates[S.talk.i];if(S.talk.kind==='q')G.answer(goodAns(m));else G.sceneChoice(m.c.A[m.acts].c.findIndex(c=>c[1]));continue;}
    const sc=S.inmates.findIndex(m=>m.sceneReady);if(sc>=0&&S.phase==='day'){G.playScene(sc);continue;}
    if(S.ap<=0){const rk=G.riskOf();const w=rk?S.inmates.indexOf(rk):S.inmates.findIndex(m=>m.status==='open');G.endDay(w>=0?w:fav);continue;}
    const i=S.inmates.findIndex(m=>m.status==='open');
    if(i>=0){
      const m=S.inmates[i];
      const yes=m.obs.map((o,k)=>[o,k]).filter(x=>x[0].has);const syms=[...new Set(yes.map(x=>x[0].sym))];
      if(syms.length>=2){G.diagnose(i,m.type,[yes.find(x=>x[0].sym===syms[0])[1],yes.find(x=>x[0].sym===syms[1])[1]]);}
      else if(m.recN<1)G.record(i);else G.interview(i,m.c.like);
      continue;
    }
    const f=S.inmates[fav];
    if(!G.present(f)){G.endDay(RW());continue;}
    if(f.status==='stable'&&f.told[f.c.like]&&Math.random()<0.5)G.hangout(fav);else G.interview(fav,f.c.like);
  }
  const f=S.inmates[fav];return {ended:f.ended,acts:f.acts,like:f.like,stable:S.result.stable,n:N()};
}
let end=0,acts=[0,0,0,0],stAll=0;
for(let k=0;k<2000;k++){const x=bondRun();if(x.ended)end++;acts[x.acts]++;if(x.stable===x.n)stAll++;}
console.log('bond bot 2000: ending reached '+end+', acts dist(0..3) '+acts.join(',')+', all stable '+stAll);
// 5) 그림 데이터 무결성: 인물마다 증명사진·표정 6종·컬러 얼굴 4종·CCTV, 번호와 CCTV 위치
const artTxt=html.split('<script>window.ART=')[1].split(';</script>')[0];
const ART=JSON.parse(artTxt);
function pngSize(uri){const b=Buffer.from(uri.split(',')[1],'base64');if(b.toString('ascii',1,4)!=='PNG')throw new Error('not png');return [b.readUInt32BE(16),b.readUInt32BE(20)];}
function expect(uri,w,h,what){const [W,H]=pngSize(uri);if(W!==w||H!==h)throw new Error(what+' size '+W+'x'+H+' expected '+w+'x'+h);}
if(!ART._empty)throw new Error('빈 방 그림 없음');expect(ART._empty,160,160,'_empty');
for(const c of G.CAST){
  const a=ART[c.id];if(!a)throw new Error(c.name+': 그림 없음');
  expect(a.photo,128,128,c.name+' 증명사진');expect(a.cam,160,160,c.name+' CCTV');
  if(!a.face||a.face.length!==6)throw new Error(c.name+': 표정 6종이 아님');a.face.forEach((f,k)=>expect(f,96,112,c.name+' 표정'+k));
  for(const k of [0,2,3,5]){if(!a.color||!a.color[k])throw new Error(c.name+': 컬러 얼굴 '+k+' 없음');expect(a.color[k],96,112,c.name+' 컬러'+k);}
  if(a.stare)expect(a.stare,160,160,c.name+' 이상 징후 컷');
  if(!new RegExp("PID=\\{[^}]*"+c.id+":'A-\\d+'").test(code))throw new Error(c.name+': 수용자 번호(PID) 없음');
  const fm=code.match(new RegExp(c.id+":\\[(\\d+),(\\d+),(\\d+),(\\d+)\\]"));
  if(!fm)throw new Error(c.name+': CCTV 위치(FIG) 없음');const f=fm.slice(1).map(Number);
  if(!(f[0]<f[2]&&f[1]<f[3]&&f[2]<=100&&f[3]<=100))throw new Error(c.name+': FIG 범위 이상 '+f);
}
const pids=G.CAST.map(c=>code.match(new RegExp(c.id+":'(A-\\d+)'"))[1]);
if(new Set(pids).size!==pids.length)throw new Error('수용자 번호 중복 '+pids);
console.log('art OK ('+G.CAST.length+'명, 이상 징후 컷 '+G.CAST.filter(c=>ART[c.id].stare).length+'명, 번호 '+pids.join(' ')+')');
// 6) 표정: 대화가 열릴 때마다 표정 번호가 범위 안이고, 녹음기를 끈 장면은 컬러 얼굴이 있는 번호만
let faces=0,colorFaces=0;const seen={};
function checkFace(){
  const T=S.talk;if(!T||!T.face)return;
  const f=T.face;if(!(f.e>=0&&f.e<=5))throw new Error('표정 번호 범위 밖 '+f.e);
  if(!G.CAST.some(c=>c.id===f.id))throw new Error('표정 주인 없음 '+f.id);
  if(T.off){if(![0,2,3,5].includes(f.e))throw new Error('컬러 얼굴 없는 표정 '+f.e);colorFaces++;}
  faces++;seen[f.e]=(seen[f.e]||0)+1;
}
for(let k=0;k<1500;k++){
  G.newRun();let g=0;
  while(S.phase!=='over'&&g++<3000){
    if(S.order&&S.order.state!=='done'&&Math.random()<0.3)G.orderChoose(['comply','block','delay'][r(3)]);
    if(S.talk&&S.talk.choices.length&&Math.random()<0.7){if(S.talk.kind==='q')G.answer(r(3));else G.sceneChoice(r(2));checkFace();continue;}
    if(Math.random()<0.15){const i=r(N());S.inmates[i].sceneReady=S.inmates[i].sceneReady||Math.random()<0.3;G.playScene(i);checkFace();continue;}
    if(S.ap<=0||Math.random()<0.06){G.endDay(r(N()+1)-1);continue;}
    const i=r(N()),a=r(4);
    if(a===0)G.interview(i,T[r(4)]);else if(a===1)G.rumor(r(N()),i);else if(a===2)G.hangout(i);else G.record(i);
    checkFace();
  }
}
if(Object.keys(seen).length<6)throw new Error('쓰이지 않는 표정이 있음 '+JSON.stringify(seen));
console.log('faces OK: '+faces+'번 확인, 컬러 '+colorFaces+'번, 표정별 '+JSON.stringify(seen));
// 7) 회차 간 유지: 메모·도감·기록철은 새 회차에도 남고, 기록철은 사람당 하나
let prevMemo=S.memos.length,prevDex=S.dex.length,prevArch=S.arch.length;
for(let k=0;k<300;k++){
  for(let d=0;d<3;d++){S.ap=3;G.searchMemo();}
  G.newRun();
  if(S.memos.length<prevMemo||S.dex.length<prevDex||S.arch.length<prevArch)throw new Error('회차를 넘기며 기록이 줄었음');
  if(new Set(S.arch.map(a=>a.id)).size!==S.arch.length||S.arch.length>G.CAST.length)throw new Error('기록철 중복');
  if(S.dex.some(t=>!G.TYPES[t]))throw new Error('도감에 없는 괴이');
  prevMemo=S.memos.length;prevDex=S.dex.length;prevArch=S.arch.length;
}
console.log('carry-over OK: 메모 '+S.memos.length+', 도감 '+S.dex.length+', 기록철 '+S.arch.length);
// 9) 폭주 위험: 저녁마다 위험한 방은 최대 하나, 그 방을 지켜보면 중상(F)은 없다, 안 보면 F
let fWatch=0,fSkip=0,runsW=0,risky=0;
for(let k=0;k<2000;k++){G.newRun();let g=0;const watchRisk=k%2===0;
  while(S.phase!=='over'&&g++<500){
    const n=S.inmates.filter(m=>m.status==='open'&&G.present(m)&&m.unrest>=G.CFG.panicAt-1).length;if(n>1)throw new Error('위험한 방이 '+n+'개');
    if(S.ap>0&&Math.random()<0.7){const i=r(N());const a=r(3);if(a===0)G.interview(i,T[r(4)]);else if(a===1)G.record(i);else{const m=S.inmates[i];if(m.status==='open'&&m.obs.length>=2){S.sel=i;S.evi=[0,1];G.diagnose(i,Object.keys(G.TYPES)[r(6)],[0,1]);}}continue;}
    const rk=G.riskOf();if(rk)risky++;
    G.endDay(watchRisk?(rk?S.inmates.indexOf(rk):r(N())):(rk?(S.inmates.indexOf(rk)+1)%N():r(N())));
  }
  if(S.result&&S.result.injured){if(watchRisk)fWatch++;else fSkip++;}
}
if(fWatch)throw new Error('위험한 방을 지켜봤는데 F '+fWatch);
console.log('risk OK: 위험한 밤 '+risky+'번, 지켜본 쪽 F 0, 안 본 쪽 F '+fSkip+'/1000');
// 8) 인사 기록: 한 판 점수 0~100, 누적은 그만큼 늘고, 최고는 줄지 않는다
const PMAX=100+G.CFG.n*G.CFG.earlyPts;
for(let k=0;k<200;k++){G.newRun();const t0=S.score.total,b0=S.score.best;G.finish();const p=S.result.pts;
  if(!(p>=0&&p<=PMAX&&p%5===0))throw new Error('점수 범위 '+p);if(S.score.total!==t0+p)throw new Error('누적 오류');if(S.score.best<b0||S.score.best<p)throw new Error('최고 오류');}
console.log('score OK: 누적 '+S.score.total+', 최고 '+S.score.best+', 직급 '+G.rankOf(S.score.total));


// 10) 4명 판 기본
for(let k=0;k<300;k++){G.newRun();if(N()!==G.CFG.n)throw new Error('인원 '+N());
  if(new Set(S.inmates.map(m=>m.type)).size!==N())throw new Error('괴이 중복');
  if(new Set(S.inmates.map(m=>m.c.id)).size!==N())throw new Error('인물 중복');
  if(S.inmates.filter(m=>m.unrest===1).length!==1)throw new Error('시작 불안');
  if(S.note.length!==N()||S.cand.length!==N())throw new Error('수첩 크기');}
console.log('four OK: 한 판 '+G.CFG.n+'명, 괴이·인물 중복 없음');
// 11) 소문: 무작위 거짓말 없이 말버릇 규칙대로만
const H={null:0,invent:0,swap:0,repeat:0};
for(let k=0;k<3000;k++){G.newRun();S.inmates.forEach(m=>m.like=10);
  for(let q=0;q<6;q++){S.ap=3;const x=r(N());let y=r(N());if(y===x)y=(y+1)%N();
    const before=S.lastRumor?{...S.lastRumor}:null,len=S.rumors.length;G.rumor(x,y);const R=S.rumors[len];if(!R)throw new Error('소문 없음');
    const h=G.TYPES[S.inmates[x].type].habit,bt=G.TYPES[S.inmates[y].type].sym;H[h]++;
    if(h===null){if(R.about!==y||!R.truth)throw new Error('버릇 없는데 거짓');}
    else if(h==='invent'){if(R.about!==y||R.truth)throw new Error('거울귀가 사실을 말함');}
    else if(h==='swap'){if(R.about!==y||R.truth)throw new Error('긴그림자가 사실을 말함');
      if(!S.inmates.some((o,k2)=>k2!==x&&k2!==y&&G.TYPES[o.type].sym.includes(R.sym)))throw new Error('긴그림자: 제3자에게도 없는 증상');}
    else if(h==='repeat'){if(before&&before.about!==x){if(R.about!==before.about||R.sym!==before.sym)throw new Error('메아리가 복창하지 않음');}
      else if(R.about!==y||!R.truth)throw new Error('메아리 기본값이 거짓');}
  }}
console.log('rumor OK: 규칙 위반 0 '+JSON.stringify(H));
// 12) 진단서 근거: ○ 하나 이상 + 두 줄 모두 괴이와 맞을 때만 접수
let acc=0,rej=0;
for(let k=0;k<3000;k++){G.newRun();const m=S.inmates[0];
  ['1','2','3','4','5','6'].forEach(s0=>{if(!m.obs.some(o=>o.sym===s0))m.obs.push({sym:s0,has:G.TYPES[m.type].sym.includes(s0),text:'t',src:'t'});});
  const a=r(6),b=(a+1+r(5))%6,t=TY[r(6)],oa=m.obs[a],ob=m.obs[b];
  const fit=o=>G.TYPES[t].sym.includes(o.sym)===o.has,want=(oa.has||ob.has)&&fit(oa)&&fit(ob);
  S.ap=3;const res=G.diagnose(0,t,[a,b]);
  if(want!==(res==='ok'))throw new Error('근거 판정 오류 '+t+' '+oa.sym+oa.has+' '+ob.sym+ob.has+' → '+res);
  if(res==='ok')acc++;else rej++;
  S.ap=3;if(G.diagnose(1,TY[0],[0,0])!=='need')throw new Error('같은 줄 두 번이 통과');}
console.log('evidence OK: 접수 '+acc+', 반려 '+rej);
// 13) 낌새: 실제로 가진, 아직 기록 안 된 증상만, 한 판에 한 번
let leaks=0;
for(let k=0;k<3000;k++){G.newRun();const m=S.inmates[r(N())],i=S.inmates.indexOf(m);m.like=-5;
  for(let q=0;q<4;q++){S.ap=3;const before=m.obs.map(o=>o.sym);const log0=S.log.length;G.interview(i,m.c.like);
    const L=S.log.slice(0,S.log.length-log0).find(t=>t.includes('낌새'));
    if(L){leaks++;if(m.like<0)throw new Error('호감 0 미만에서 낌새');
      const hit=Object.entries(GL()).filter(([s0,arr])=>arr.some(t=>L.includes(t)));
      if(hit.length!==1)throw new Error('낌새 문장 매칭 '+hit.length);const s0=hit[0][0];
      if(!G.TYPES[m.type].sym.includes(s0))throw new Error('가짜 낌새');if(before.includes(s0))throw new Error('이미 아는 증상의 낌새');}
  }
  if(S.log.filter(t=>t.includes('낌새')).length>1)throw new Error('낌새가 두 번');}
function GL(){return new Function(code.split('const LEAK=')[1].split(';')[0].replace(/^/,'return '))();}
console.log('leak OK: '+leaks+'번, 모두 실제 증상');
// 14) 조기 진단: 첫 진단 정답 + 3일차 아침까지 안정 → 한 명당 +5
for(let k=0;k<500;k++){G.newRun();
  const plan=S.inmates.map(()=>r(4));// 0:1일차 진단 1:2일차 2:4일차 3:안 함
  for(let d=1;d<=G.CFG.days&&S.phase!=='over';d++){
    S.inmates.forEach((m,i)=>{if(m.status!=='open')return;const day=[1,2,4,99][plan[i]];if(d!==day)return;
      for(const s0 of G.TYPES[m.type].sym)if(!m.obs.some(o=>o.sym===s0))m.obs.push({sym:s0,has:true,text:'t',src:'t'});
      const ys=m.obs.map((o,j)=>[o,j]).filter(x=>x[0].has&&G.TYPES[m.type].sym.includes(x[0].sym));S.ap=3;G.diagnose(i,m.type,[ys[0][1],ys[1][1]]);});
    S.inmates.forEach(m=>{if(m.status==='open')m.unrest=0;});G.endDay(RW());}
  if(S.phase!=='over')G.finish();
  const exp=S.inmates.filter((m,i)=>plan[i]<=1&&m.status==='stable').length*G.CFG.earlyPts;
  if(S.result.bonus!==exp)throw new Error('조기 진단 '+S.result.bonus+' 기대 '+exp);}
console.log('early OK: 1~2일차 첫 진단 정답만 가산');
// 15) 마지막 근무: 진상 다섯 조각 다음 판 한 번, 마지막 밤 폭주 없음, 퇴소 기록, 메모 한 번, 관리관 번호 교체
for(let k=0;k<300;k++){
  S.arch=G.CAST.map(c=>({id:c.id,picks:[]}));S.fin=false;S.mgr=0;S.lastMemo='';
  G.newRun();if(!S.final)throw new Error('마지막 근무가 안 열림');
  const watch=r(N()+1)-1,stableAll=k%3===0;
  let g=0;while(S.phase!=='over'&&g++<50){
    if(S.day===G.CFG.days){if(G.riskOf())throw new Error('마지막 밤 폭주 위험');
      if(stableAll)S.inmates.forEach(m=>{if(m.status==='open'){m.status='stable';}});
      G.endDay(watch);break;}
    S.inmates.forEach(m=>{if(m.status==='open')m.unrest=0;});G.endDay(RW());}
  if(S.phase!=='over'||!S.result.epi)throw new Error('퇴소 기록 없음');
  const e=S.result.epi;if(e.rows.length!==G.CAST.length)throw new Error('퇴소 기록 인원');
  e.rows.forEach(x=>{const m=S.inmates.find(y=>y.c.id===x.id);if(!m&&!x.t.includes('없었다'))throw new Error('빠진 사람 문구');if(m&&(m.status==='stable')!==x.out)throw new Error('퇴소 판정');});
  const lw=watch>=0?S.inmates[watch].c.id:null,outN=e.rows.filter(x=>x.out).length;
  if(!!e.promise!==(outN>=3&&!!lw&&e.rows.find(x=>x.id===lw).out))throw new Error('약속의 결말 조건');
  if(!S.fin||S.mgr!==1||e.from!=='M-01'||e.to!=='M-02')throw new Error('관리관 교체');
  if(!G.leaveMemo('  다음 사람에게  ')||S.lastMemo!=='다음 사람에게'||G.leaveMemo('두 번째'))throw new Error('메모');
  G.newRun();if(S.final)throw new Error('마지막 근무가 반복됨');
  if(!S.replay||!S.log.some(t=>t.includes('재현')))throw new Error('재현 모드 아님');
  if(S.inmates.some(m=>m.status!=='open'))throw new Error('새 판 상태');
}
console.log('final OK: 마지막 근무 300번, 퇴소 기록·약속 조건·메모·교체 확인');
// 16) 사망 문구 없음
if(/사망/.test(code))throw new Error('사망 문구가 남아 있음');
// 17) 연출 컷 요청: A는 밤에 새로 확인된 ○가 있을 때만, B는 아무 방도 안 보고 위험한 방도 없을 때만, F는 7일차, H는 새 진상 조각
let cA=0,cB=0,cF=0;
for(let k=0;k<1500;k++){G.newRun();let g=0;
  while(S.phase!=='over'&&g++<30){S.cutQ=[];S.inmates.forEach(m=>{if(m.status==='open')m.unrest=0;});
    const rk=G.riskOf(),w=Math.random()<0.3?-1:r(N()),wm=S.inmates[w],b0=wm?wm.obs.length:0,d0=S.day,pres0=!!wm&&G.present(wm);
    G.endDay(w);const q=S.cutQ;
    const newPos=wm&&wm.obs.slice(b0).some(o=>o.has&&o.src==='야간 CCTV');
    if(q.some(c=>c.k==='A')!==!!newPos)throw new Error('A 컷 조건');
    const expB=!pres0&&!rk;if(q.some(c=>c.k==='B')!==expB)throw new Error('B 컷 조건 '+JSON.stringify({w:w,rk:!!rk,pres:wm?G.present(wm):null,st:wm?wm.status:null,q:q,day:S.day,ph:S.phase}));
    if(q.some(c=>c.k==='F')!==(S.phase!=='over'&&S.day===G.CFG.days&&d0===G.CFG.days-1))throw new Error('F 컷 조건');
    cA+=q.filter(c=>c.k==='A').length;cB+=q.filter(c=>c.k==='B').length;cF+=q.filter(c=>c.k==='F').length;}}
{S.arch=[];G.newRun();const m=S.inmates[0];m.acts=3;m.like=99;m.status='stable';S.cutQ=[];
 const before=S.arch.length;try{G.playScene(0);}catch(e){}
 if(S.arch.length>before&&!S.cutQ.some(c=>c.k==='H'))throw new Error('H 컷 없음');}
console.log('cuts OK: A '+cA+', B '+cB+', F '+cF);
console.log('ALL PASSED');

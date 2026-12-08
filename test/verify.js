const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
const code=html.split('<script>').pop().split('</script>')[0];
const mod={exports:{}};new Function('module',code)(mod);
const G=mod.exports,S=G.S,T=Object.keys(G.TOPICS),TY=Object.keys(G.TYPES);
const r=n=>Math.floor(Math.random()*n);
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
    if(Math.random()<0.2){G.playScene(r(3));continue;}
    if(S.ap<=0||Math.random()<0.06){G.endDay(r(4)-1);continue;}
    const i=r(3),a=r(7);
    if(a===0)G.interview(i,T[r(4)]);else if(a===1)G.record(i);else if(a===2)G.rumor(r(3),i);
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
  G.newRun();let g=0;const fav=r(3);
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
  const f=S.inmates[fav];return {ended:f.ended,acts:f.acts,like:f.like,stable:S.result.stable};
}
let end=0,acts=[0,0,0,0],st3=0;
for(let k=0;k<2000;k++){const x=bondRun();if(x.ended)end++;acts[x.acts]++;if(x.stable===3)st3++;}
console.log('bond bot 2000: ending reached '+end+', acts dist(0..3) '+acts.join(',')+', all3 stable '+st3);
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
    if(Math.random()<0.15){const i=r(3);S.inmates[i].sceneReady=S.inmates[i].sceneReady||Math.random()<0.3;G.playScene(i);checkFace();continue;}
    if(S.ap<=0||Math.random()<0.06){G.endDay(r(4)-1);continue;}
    const i=r(3),a=r(4);
    if(a===0)G.interview(i,T[r(4)]);else if(a===1)G.rumor(r(3),i);else if(a===2)G.hangout(i);else G.record(i);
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
    if(S.ap>0&&Math.random()<0.7){const i=r(3);const a=r(3);if(a===0)G.interview(i,T[r(4)]);else if(a===1)G.record(i);else{const m=S.inmates[i];if(m.status==='open'&&m.obs.length>=2){S.sel=i;S.evi=[0,1];G.diagnose(i,Object.keys(G.TYPES)[r(6)],[0,1]);}}continue;}
    const rk=G.riskOf();if(rk)risky++;
    G.endDay(watchRisk?(rk?S.inmates.indexOf(rk):r(3)):(rk?(S.inmates.indexOf(rk)+1)%3:r(3)));
  }
  if(S.result&&S.result.injured){if(watchRisk)fWatch++;else fSkip++;}
}
if(fWatch)throw new Error('위험한 방을 지켜봤는데 F '+fWatch);
console.log('risk OK: 위험한 밤 '+risky+'번, 지켜본 쪽 F 0, 안 본 쪽 F '+fSkip+'/1000');
// 8) 인사 기록: 한 판 점수 0~100, 누적은 그만큼 늘고, 최고는 줄지 않는다
for(let k=0;k<200;k++){G.newRun();const t0=S.score.total,b0=S.score.best;G.finish();const p=S.result.pts;
  if(!(p>=0&&p<=100&&p%5===0))throw new Error('점수 범위 '+p);if(S.score.total!==t0+p)throw new Error('누적 오류');if(S.score.best<b0||S.score.best<p)throw new Error('최고 오류');}
console.log('score OK: 누적 '+S.score.total+', 최고 '+S.score.best+', 직급 '+G.rankOf(S.score.total));
console.log('ALL PASSED');

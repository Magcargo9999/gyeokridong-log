/* ===== 화면 ===== */
const STN={open:'관찰 중',pending:'결과 대기',stable:'안정',gone:'이송됨',dead:'이관됨'};
/* 그림: 수용자 번호, CCTV 속 인물 위치(가로·세로 % 시작과 끝), 표정 번호 0기본 1경계 2미소 3불안 4분노 5슬픔 */
const ART=(typeof window!=='undefined'&&window.ART)||{};
const PID={seorin:'A-17',narae:'A-09',miru:'A-31',gaeul:'A-23',haein:'A-28'};
const FIG={seorin:[32,45,53,80],narae:[24,45,45,74],miru:[56,33,69,69],gaeul:[48,40,63,64],haein:[43,40,56,81]};
const FACE=['기본','경계','미소','불안','분노','슬픔'];
function art(id){return ART[id]||null;}
function photo(id,cls){const a=art(id);return a?'<img class="'+cls+'" src="'+a.photo+'" alt="">':'';}
function esc(t){return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;');}
S.sheet=null;
function gl(m){return present(m)?new Set(m.obs.filter(o=>o.has).map(o=>o.sym)):new Set();}
function nameTag(i,bg){
  const m=S.inmates[i];if(!m)return '';
  const g=gl(m),o=S.inmates[(i+1)%S.inmates.length];
  let c='gn';if(g.has('6'))c+=' g6';if(g.has('2'))c+=' g2';
  return '<span class="'+c+'" style="--mb:'+bg+';--d:'+(i*1.3)+'s" data-x="'+'▒'.repeat(m.c.name.length)+'" data-alt="'+(o?o.c.name:'')+'">'+m.c.name+'</span>';
}
function talkName(n){const i=S.inmates.findIndex(x=>x.c.name===n);return i<0?n:nameTag(i,'var(--bg)');}
const WAVE='▁▃▅▂ 거기 누구야 ▂▅▃▁ 문 닫아 ▁▂▅▃ 아니야 그건 내가 ▃▁▂▅ 불 꺼 ▅▂▁▃ ';
let wasNight=false;
function render(){
  const day=Math.min(S.day,CFG.days);
  {const app=document.getElementById('app'),nt=S.phase==='night';app.classList.toggle('night',nt);
   if(nt&&!wasNight&&window.innerWidth<=900)window.scrollTo(0,0);wasNight=nt;}
  let pips='';for(let k=0;k<CFG.ap;k++)pips+='<span class="pip'+(k<S.ap&&S.phase==='day'?' on':'')+'"></span>';
  const o=S.order,oOpen=o&&o.state!=='done'&&S.phase!=='over';
  let T='<span class="d">'+rankOf(S.score.total)+'</span><span>근무 <span class="n">'+day+'</span>/'+CFG.days+'</span><span>행동 '+pips+'</span><span>평판 '+S.rep+'  사고 '+S.incidents+'  <span class="'+(S.viol?'r':'')+'">위반 '+S.viol+'</span></span><span class="sp"></span>';
  if(oOpen)T+='<button class="bt red" data-act="sheet" data-s="order">공문 1</button>';
  if(S.phase==='day')T+='<button class="bt" data-act="leave">[퇴근 준비]</button>';
  const rk=riskOf();
  const lastN=S.final&&S.day===CFG.days;
  if(S.phase==='night')T+='<span class="k nw">'+(lastN?'마지막으로 지켜볼 방을 고르십시오':'지켜볼 방을 고르십시오')+'</span>'+(rk&&!lastN?'<span class="r nw" title="지켜보지 않으면 관리관이 크게 다치고 근무가 끝난다">폭주 위험: '+rk.c.name+'</span>':'')+'<button class="bt" data-act="watch" data-i="-1">['+(lastN?'아무 방도 보지 않는다':'지켜보지 않고 퇴근')+']</button>';
  if(S.replay&&S.phase!=='over')T=T.replace('<span class="sp"></span>','<span class="d nw">근무 기록 재현</span><span class="sp"></span>');
  if(S.final&&S.phase!=='over')T=T.replace('<span class="sp"></span>','<span class="r nw">마지막 근무</span><span class="sp"></span>');
  if(S.phase==='over')T+='<button class="bt red" data-act="new">[새 회차]</button>';
  document.getElementById('top').innerHTML=T;
  setTimeout(()=>{if(typeof TS!=='undefined'&&TS.on)tutHl();},0);

  document.getElementById('files').innerHTML='<div class="t">『수용자』</div><div class="b" style="padding:0">'+S.inmates.map((m,i)=>'<button class="folder'+(i===S.sel?' on':'')+(present(m)?'':' gone')+'" data-act="sel" data-i="'+i+'">'+photo(m.c.id,'th')+'<span class="fx">'+nameTag(i,i===S.sel?'var(--panel2)':'var(--panel)')+' <span class="d">'+(PID[m.c.id]||'')+'</span>'+(m.sceneReady&&S.phase==='day'?'<span class="bell">할 얘기</span>':'')+'<span class="st">'+STN[m.status]+' · '+tierName(m.like)+' '+m.like+'</span>'+(m===rk&&S.phase!=='over'?'<span class="st r">오늘 밤 폭주 위험</span>':'')+'</span></button>').join('')+
    (S.final?'<div class="folder self"><span class="fx"><span>담당 관리관</span> <span class="d">'+mgrId(S.runMgr)+'</span><span class="st">공식 진단 미상</span><span class="st d">입소 소견: '+FINAL.self+' <span class="k">○</span></span></span></div>':'')+'</div>';

  let K='';
  if(S.phase==='over'&&S.result){
    const r=S.result;
    if(r.injured)K='<div class="t">『근무 평가서』</div><div class="b"><div style="font-size:48px;line-height:1" class="r">F</div><div style="margin:10px 0" class="k">근무 중단: 관리관 중상</div><div>'+r.injured+'의 방은 그날 밤 아무도 지켜보지 않았다. 폭주를 막을 사람이 없었고, 격벽은 늦게 내려왔다.</div><div class="d" style="margin-top:6px">폭주 위험 표시가 뜬 방은 밤에 반드시 지켜볼 것.</div>'+
      '<div class="rec-box"><div class="t2">인사 기록</div><div>이번 근무 +0점 · 누적 '+S.score.total+'점 · 최고 '+S.score.best+'점</div></div><div class="d" style="margin-top:8px">도감과 확인된 메모는 다음 회차에 남는다.</div></div>';
    else K='<div class="t">『근무 평가서』</div><div class="b"><div style="font-size:48px;line-height:1" class="k">'+r.grade+'</div><div style="margin:10px 0">'+r.rows.map(x=>x[0]+' '+x[1]).join('  ')+'</div>'+
      '<div>가려낸 거짓 소문 '+S.caught+'개 / 진상 조각 '+S.arch.length+'/5'+(r.ended.length?' / 끝까지 닿은 이야기: '+r.ended.join(', '):'')+'</div>'+
      (r.bonus?'<div class="k" style="margin-top:4px">조기 진단 +'+r.bonus+' ('+r.early.join(', ')+')</div>':'<div class="d" style="margin-top:4px">조기 진단 없음. 첫 진단에 맞혀 '+CFG.earlyDay+'일차 아침까지 안정시키면 한 명당 +'+CFG.earlyPts+'.</div>')+
      '<div class="rec-box"><div class="t2">인사 기록</div><div>이번 근무 <span class="k">+'+r.pts+'점</span> · 누적 '+S.score.total+'점 · 최고 '+S.score.best+'점'+(r.newBest?' <span class="r">(최고 기록)</span>':'')+'</div>'+(r.rankUp?'<div class="k" style="margin-top:4px">직급 변경: '+r.rankUp[0]+' → '+r.rankUp[1]+'</div>':'')+(nextRank(S.score.total)?'<div class="d">다음 직급 '+nextRank(S.score.total)[0]+'까지 '+nextRank(S.score.total)[1]+'점</div>':'<div class="d">더 오를 직급이 없다.</div>')+'</div>'+
      '<div class="d" style="margin-top:8px">'+(r.epi?'마지막 근무가 끝났다. 퇴소 기록은 아래와 같다.':r.gone+r.dead>0?'심층 격리동으로 내려간 수용자의 이후 기록은 열람 권한 밖이다.':'이번 근무에서 격리동을 떠난 사람은 없다.')+' 도감과 확인된 메모는 다음 회차에 남는다.</div>'+(r.epi?epiHtml(r.epi,true):'')+'</div>';
  }else if(S.sheet==='order'&&oOpen){
    const t=S.inmates[o.target];
    const st=o.state==='block'?'이의 제기 중. 기한까지 정확한 진단이 나오지 않으면 이송되고 위반 +2.':o.state==='delayed'?'하루 미뤘다. 이대로 두면 기한에 이송된다.':'아무것도 고르지 않으면 기한에 이송된다.';
    K='<div class="t">『공문』 이송 명령서</div><div class="b"><div class="card">'+photo(t.c.id,'photo')+'<div><div class="id">'+(PID[t.c.id]||'')+' '+t.c.name+'</div><div class="k">'+t.c.name+' 수용자를 '+o.deadline+'일차 아침까지 심층 격리동으로 이송할 것.</div><div class="d" style="margin:8px 0">기한 전에 정확한 진단이 나와 안정되면 명령은 자동 철회된다. '+st+'</div></div></div>'+
      '<button class="bt red" data-act="ord" data-c="comply">[따른다]</button>'+(o.state==='block'?'':'<button class="bt" data-act="ord" data-c="block">[막는다]</button>')+(o.state==='new'?'<button class="bt" data-act="ord" data-c="delay">[미룬다 · 위반 +1]</button>':'')+
      '<div style="margin-top:12px"><button class="bt" data-act="sheet" data-s="">[닫기]</button></div></div>';
  }else{
    const m=S.inmates[S.sel],c=m.c,can=S.phase==='day'&&S.ap>0&&present(m);
    K='<div class="t">『기록』 '+nameTag(S.sel,'var(--panel)')+(m.stamp?'<span class="stamp">'+m.stamp+'</span>':'')+'</div><div class="b">';
    K+='<div class="card">'+photo(c.id,'photo'+(present(m)?'':' gone'))+'<div><div class="id">'+(PID[c.id]||'')+' '+c.name+'</div><div>'+c.age+'세 · '+c.job+' <span class="d">· '+(S.sel+1)+'호실</span></div><div class="d">'+c.tone+'</div>';
    K+='<div style="margin-top:4px">공식 진단 <span class="k">['+TYPES[m.official].name+']</span> <span class="d">입소 소견만으로 분류 · '+STN[m.status]+(m.fixUsed?' · 정정 기회 사용함':'')+(m.acts?' · 들은 사연 '+m.acts+'막':'')+'</span></div>';
    K+='<div class="d">관계 '+tierName(m.like)+' '+m.like+'</div></div></div>';
    const inScene=S.talk&&S.talk.i===S.sel&&S.talk.kind==='scene';
    if(m.sceneReady&&!inScene&&present(m)&&S.phase==='day')K+='<div style="margin-top:8px"><button class="bt red" data-act="scene">[녹음기를 끈다]</button></div>';
    const Tk=S.talk;
    if(Tk&&Tk.i===S.sel){
      const fa=Tk.face&&art(Tk.face.id),fcol=fa&&Tk.off&&fa.color&&fa.color[Tk.face.e];
      let fimg=fa?'<img class="face'+(fcol?' col':'')+'" src="'+(fcol||fa.face[Tk.face.e])+'" alt="'+FACE[Tk.face.e]+'">':'';
      if(fimg&&Tk.flash){fimg='<span class="arc">'+fimg+'<span class="arc-t" aria-hidden="true">'+esc(Tk.flash)+'</span></span>';Tk.flash=null;}
      K+='<div class="talk'+(Tk.off?' off':'')+'"><div class="tt">'+Tk.title+'</div><div class="tk">'+fimg+'<div class="tx">'+Tk.lines.map(l=>'<div class="ln '+l.w+'">'+(l.n?'<b>'+talkName(l.n)+'</b> ':'')+esc(l.t)+'</div>').join('')+
        (Tk.choices.length?'<div style="margin-top:6px">'+Tk.choices.map(x=>'<button class="bt" data-act="'+(Tk.kind==='q'?'ans':'scn')+'" data-k="'+x.k+'">['+esc(x.t)+']</button>').join('')+'</div>':'')+'</div></div></div>';
    }
    K+='<section class="g"><div class="h">관찰 기록</div><ul class="obs">'+m.obs.map((ob,k)=>'<li class="'+(S.evi.includes(k)?'pick':'')+'">'+(m.status==='open'?'<input type="checkbox" data-act="ev" data-k="'+k+'"'+(S.evi.includes(k)?' checked':'')+' aria-label="근거로 붙이기">':'')+'<span>'+ob.text+'</span><span class="src d">'+ob.src+'</span></li>').join('')+'</ul></section>';
    const rs=S.rumors.map((r,k)=>[r,k]).filter(x=>x[0].about===S.sel);
    if(rs.length)K+='<section class="g"><div class="h">들은 말</div>'+rs.map(x=>{const r=x[0];return '<div class="rum"><span>'+S.inmates[r.from].c.name+': "'+SYM[r.sym]+'던데요."</span>'+(r.shown?'<span class="verdict'+(r.truth?' t':'')+'">'+(r.truth?'사실':'거짓')+'</span>':'<button class="rmk" data-act="rmk" data-k="'+x[1]+'">'+(r.mark||'판단')+'</button>')+'</div>';}).join('')+'</section>';
    if(present(m)){
      K+='<section class="g"><div class="h">면담</div>'+Object.keys(TOPICS).map(t=>'<button class="bt" data-act="talk" data-t="'+t+'"'+(can?'':' disabled')+'>['+TOPICS[t]+(m.told[t]==='like'?' ○':m.told[t]==='mine'?' ✕':m.told[t]==='ok'?' △':'')+']</button>').join('')+'</section>';
      K+='<section class="g"><div class="h">조사</div><button class="bt" data-act="rec"'+(can?'':' disabled')+'>[의무 기록 열람'+(m.recN>=1?' · 권한 밖, 위반 +1':'')+']</button>';
      S.inmates.forEach((x,j)=>{if(j!==S.sel&&present(x))K+='<button class="bt" data-act="rumor" data-x="'+j+'"'+(can&&x.like>=0?'':' disabled')+'>['+x.c.name+'에게 묻기'+(x.like<0?' · 호감 0 필요':'')+']</button>';});
      K+='</section>';
    }
    if(m.status==='open')K+='<section class="g"><div class="h">진단서</div><div class="d">관찰 기록에서 근거 2개를 체크하십시오. ○ 기록이 하나는 있어야 하고, ✕ 기록도 근거가 된다. 선택 '+S.evi.length+'개.</div><div style="margin-top:6px"><select id="dx">'+Object.keys(TYPES).map(t=>'<option value="'+t+'">'+TYPES[t].name+'</option>').join('')+'</select> <button class="bt red" data-act="dx"'+(can?'':' disabled')+'>[진단서 제출]</button></div></section>';
    if(m.status==='stable')K+='<section class="g"><div class="h">면회</div><button class="bt" data-act="hang"'+(can?'':' disabled')+'>[함께 시간 보내기]</button></section>';
    K+='</div>';
  }
  document.getElementById('work').innerHTML=K;

  const cells=S.inmates.map((x,i)=>{
    const ch=S.phase==='night'&&present(x),noise=x.status==='open'?x.unrest/CFG.panicAt:0,id=x.c.id,a=art(id),fg=FIG[id]||[40,40,60,80];
    const g=gl(x),gc=['1','4'].filter(q=>g.has(q)).map(q=>' g'+q).join('');
    const st=present(x)?(x.status==='open'?(x.unrest>=CFG.panicAt-1&&S.phase!=='over'?'오늘 밤 폭주 위험':'불안 '+x.unrest+'/'+CFG.panicAt):STN[x.status]):'빈 방 · '+STN[x.status];
    return '<button class="cam'+gc+(ch?' choose':'')+(x.status==='open'&&x.unrest>=CFG.panicAt-1?' burst':'')+'" data-ci="'+i+'" style="--d:'+(i*1.3)+'s" title="'+(ch?'이 방을 지켜본다':g.size?'화면 이상: '+[...g].map(q=>SHORT[q]).join(', '):'')+'" '+(ch?'data-act="watch" data-i="'+i+'"':'tabindex="-1"')+'>'+
      (a?'<img class="v" src="'+(present(x)?a.cam:ART._empty)+'" alt="'+(i+1)+'호실 화면">'+(a.stare&&present(x)?'<img class="v sv" src="'+a.stare+'" alt="">':''):'')+'<i style="opacity:'+(0.25+noise*0.75)+'"></i>'+
      (g.has('1')?'<span class="mir"></span>':'')+
      (g.has('5')?'<span class="therm"><b style="left:'+fg[0]+'%;top:'+fg[1]+'%;width:'+(fg[2]-fg[0])+'%;height:'+(fg[3]-fg[1])+'%"></b><em>열화상</em></span>':'')+
      (S.phase==='night'&&x.status==='open'&&x.unrest>=CFG.panicAt-1?'<span class="roll"></span>':'')+'<span class="lb tl">CAM '+String(i+1).padStart(2,'0')+'</span><span class="lb tr">'+(present(x)?'<span class="rec">●</span> REC':'<span class="d">OFF</span>')+'</span>'+
      (g.has('4')?'<span class="frz">▮▮ 정지</span>':'')+(g.has('3')?'<span class="wave"><span>'+WAVE+WAVE+'</span></span>':'')+
      '<span class="lb st'+(x.status==='dead'||x.status==='gone'||(x.status==='open'&&x.unrest>=CFG.panicAt-1)?' r':'')+'">'+st+'</span><span class="lb bl">'+(PID[id]||'')+' <span class="nm">'+nameTag(i,'var(--bg)')+'</span></span></button>';
  });
  for(let k=cells.length;k<4||k%2;k++)cells.push('<div class="cam nosig" aria-hidden="true"><span class="lb tl" style="color:var(--dim)">CAM '+String(k+1).padStart(2,'0')+'</span><span class="c"><span>신호 없음</span></span></div>');
  let R='<div class="win" style="flex:none"><div class="t">『관제』</div><div class="b"><div class="camg">'+cells.join('')+'</div></div></div>';
  R+='<div class="win" style="flex:1;margin-top:8px"><div class="t">『편람』</div><div class="b"><table class="man">'+Object.keys(TYPES).map(t=>{
    const known=S.dex.includes(t),Ty=TYPES[t];
    return '<tr><td>'+Ty.name+'</td><td>'+Ty.sym.map((s,k)=>(known||k<2)?SYM[s]:'<span class="d">미상</span>').join(', ')+'<br><span class="d">말버릇: '+(known?(Ty.habit?HABIT[Ty.habit]:'없음'):'미상')+'</span></td></tr>';
  }).join('')+'</table><div class="d" style="margin-top:6px">미상은 그 괴이를 바로잡으면 채워진다. 말버릇은 소문에 늘 같은 방식으로 나타나고, 말버릇이 없는 괴이는 사실만 말한다.</div></div></div>';
  document.getElementById('right').innerHTML=R;
  document.getElementById('right').style.cssText='display:flex;flex-direction:column;min-height:0';

  const tabs=[['log','일지'],['note','수첩'],['drawer','서랍'],['arch','기록철'],['cfg','설정']];
  document.getElementById('bot').innerHTML=tabs.map(x=>'<button data-act="sheet" data-s="'+x[0]+'"'+(S.sheet===x[0]?' class="on"':'')+'>'+x[1]+'</button>').join('')+'<span class="sp" style="flex:1"></span><span class="d" style="align-self:center">탭을 누르면 가운데에 열리고, 다시 누르면 닫힌다</span>';
  if(typeof cutFlush==='function')cutFlush();
  ['log','note','drawer','arch','cfg'].forEach(id=>{document.getElementById('s_'+id).className='sheet win'+(S.sheet===id?' on':'');});
  document.getElementById('s_log').innerHTML='<div class="t">『근무일지』</div><div class="b log">'+S.log.slice(0,60).map(t=>'<div>'+esc(t)+'</div>').join('')+'</div>';
  document.getElementById('s_note').innerHTML='<div class="t">『수첩』 칸을 눌러 ○ 있음, ✕ 없음</div><div class="b note"><table><tr><th></th>'+ALLSYM.map(s=>'<th title="'+SYM[s]+'">'+SHORT[s]+'</th>').join('')+'</tr>'+
    S.inmates.map((x,i)=>'<tr><th style="text-align:left">'+x.c.name+'</th>'+ALLSYM.map(s=>'<td><button class="cell" data-act="cell" data-i="'+i+'" data-s="'+s+'" aria-label="'+x.c.name+' '+SYM[s]+'">'+(S.note[i][s]||'')+'</button></td>').join('')+'</tr>').join('')+'</table><div style="margin-top:12px" class="d">후보를 눌러 지운다</div>'+
    S.inmates.map((x,i)=>'<div><span class="k">'+x.c.name+'</span> '+Object.keys(TYPES).map(t=>'<button class="cand'+(S.cand[i][t]?' x':'')+'" data-act="cand" data-i="'+i+'" data-t="'+t+'">'+TYPES[t].name+'</button>').join('')+'</div>').join('')+'</div>';
  document.getElementById('s_drawer').innerHTML='<div class="t">『서랍』 전임자 메모철</div><div class="b">'+(S.fin&&S.lastMemo?'<div class="memo own">'+esc(S.lastMemo)+' <span class="d">맨 아래 장. 낯익은 필체</span></div>':'<div class="memo bottom">'+BOTTOM[S.arch.length>=5?3:S.arch.length>=3?2:S.arch.length>=1?1:0]+'</div>')+(S.memos.length?S.memos.map(k=>'<div class="memo'+(k.ok===true?' ok':k.ok===false?' bad':'')+'">'+memoText(k)+' <span class="d">'+(k.ok===null?'진위 불명':k.ok?'맞음':'틀림')+'</span></div>').join(''):'<div class="d">아직 찾은 메모가 없다.</div>')+
    '<div style="margin-top:10px"><button class="bt" data-act="memo"'+(S.phase==='day'&&S.ap>0?'':' disabled')+'>[서랍 뒤지기 · 행동 1]</button></div></div>';
  document.getElementById('s_arch').innerHTML=renderArch();
  document.getElementById('s_cfg').innerHTML='<div class="t">『설정』 새 회차부터 적용</div><div class="b"><div>하루 행동 <input type="number" id="c_ap" value="'+CFG.ap+'" min="1" max="6">  일수 <input type="number" id="c_days" value="'+CFG.days+'" min="3" max="14"></div><div style="margin-top:6px">시작 호감 <input type="number" id="c_like" value="'+CFG.startLike+'" min="-100" max="0">  폭주 기준 <input type="number" id="c_panic" value="'+CFG.panicAt+'" min="2" max="6"></div><section class="g"><div class="h">소리 <span class="d">바로 적용</span></div><button class="bt" data-act="snd">['+(SND.on?'소리 켜짐':'소리 꺼짐')+']</button> 전체 <input type="range" id="c_vol" min="0" max="1" step="0.05" value="'+SND.vol+'" aria-label="전체 음량"> 음악 <input type="range" id="c_bgm" min="0" max="1" step="0.05" value="'+SND.bgm+'" aria-label="음악 음량"> 배경 웅웅거림 <input type="range" id="c_hum" min="0" max="1" step="0.05" value="'+SND.hum+'" aria-label="배경 음량"><div class="d">효과음 출처: BigSoundBank, Kenney (CC0)</div></section><div style="margin-top:12px"><button class="bt" data-act="tut">[업무 지시 다시 보기]</button> <button class="bt red" data-act="wipe">[메모철·도감·기록철 초기화]</button></div></div>';
}
/* 퇴소 기록 (마지막 근무의 끝) */
function epiHtml(e,withMemo){
  let H='<div class="talk off epi"><div class="tt">퇴소 기록 · 관리관 '+e.from+' 담당분</div>'+(e.night?'<div class="ln d" style="margin-bottom:6px">마지막 밤에 지켜본 방: '+esc(e.night)+'</div>':'')+
    e.rows.map(r=>'<div class="ln"><b>'+(PID[r.id]||'')+' '+r.name+'</b> '+esc(r.t)+'</div>').join('')+
    (e.promise?'<div class="ln k" style="margin-top:8px">'+esc(e.promise)+'</div>':'')+
    '<div class="ln d" style="margin-top:8px">관리관 '+e.from+' 교체. 후임 '+e.to+' 배정.</div></div>';
  if(withMemo){
    H+=S.memoLeft?'<div class="d" style="margin-top:8px">'+FINAL.memoDone+' 「'+esc(S.lastMemo)+'」</div>':
      '<div style="margin-top:10px"><div class="k">'+FINAL.memoAsk+'</div><input type="text" id="lastmemo" maxlength="60" placeholder="60자까지" aria-label="'+FINAL.memoAsk+'" style="width:100%;margin:6px 0"><button class="bt red" data-act="lmemo">[서랍에 넣는다]</button></div>';
  }
  return H;
}
function renderArch(){
  const n=S.arch.length;
  let H='<div class="t">『기록철』 끝까지 들은 이야기 · 진상 조각 '+n+'/5</div><div class="b">';
  H+='<section class="g" style="margin-top:0"><div class="h">진상</div>';
  if(!n)H+='<div class="d">아직 받은 조각이 없다. 수용자의 이야기를 끝까지 들으면 결말에서 조각 하나를 건네받는다.</div>';
  S.arch.forEach((a,k)=>{const f=TRUTH[a.id];if(f)H+='<div style="margin:6px 0"><span class="k">조각 '+(k+1)+'. '+f.doc+'</span><br>'+esc(f.t)+'</div>';});
  if(n>=5)H+='<div class="talk off" style="margin-top:10px"><div class="tt">다섯 조각을 맞추면</div>'+TRUTH_FULL.map(t=>'<div class="ln">'+esc(t)+'</div>').join('')+'</div>';
  else if(n)H+='<div class="d">'+(5-n)+'명의 이야기가 더 필요하다.</div>';
  H+='</section>';
  if(S.fin&&S.epi&&S.epi.rows)H+=epiHtml(S.epi,false);
  CAST.forEach(c=>{
    const a=S.arch.find(x=>x.id===c.id);
    H+='<section class="g"><div class="h">'+photo(c.id,'ph'+(a?'':' off'))+(PID[c.id]||'')+' '+c.name+' <span class="d">'+c.age+'세, '+c.job+'</span></div>';
    if(!a){H+='<div class="d">열람 불가. 이 사람의 이야기를 끝까지 듣지 못했다.</div></section>';return;}
    c.A.forEach((act,k)=>{H+='<div class="d" style="margin-top:6px">사연 '+(k+1)+'막</div>'+act.l.map(t=>'<div>'+esc(t)+'</div>').join('')+(a.picks[k]?'<div class="k" style="padding-left:16px">나: '+esc(a.picks[k])+'</div>':'');});
    H+='<div class="d" style="margin-top:6px">마지막 면회</div>'+c.E.map(t=>'<div>'+esc(t)+'</div>').join('')+'</section>';
  });
  return H+'</div>';
}
/* 이상 징후 컷: 폭주 직전(또는 밤에 불안한) 수용자의 CCTV에 카메라를 올려다보는 장면이 1.4초씩 끼어든다 */
const STARE={};
function stareOk(m){return present(m)&&m.status==='open'&&S.phase!=='over'&&(m.unrest>=CFG.panicAt-1||(S.phase==='night'&&m.unrest>=1));}
function stareTick(){
  if(typeof document==='undefined')return;const now=Date.now();
  S.inmates.forEach((m,i)=>{
    const el=document.querySelector('.cam[data-ci="'+i+'"]');if(!el)return;
    const a=art(m.c.id),st=STARE[i]||(STARE[i]={next:now+3000+Math.random()*5000,until:0});
    if(!a||!a.stare||!stareOk(m)){el.classList.remove('stare');return;}
    if(now>=st.next){st.until=now+1400;st.next=now+7000+Math.random()*6000;sfxStatic(0.12,0.22);sfx('glitch2',{v:0.25,rate:0.6});}
    el.classList.toggle('stare',now<st.until);
  });
}
function readCfg(){
  const g=(id,lo,hi,d)=>{const e=document.getElementById(id),v=e?parseInt(e.value,10):NaN;return isNaN(v)?d:Math.max(lo,Math.min(hi,v));};
  CFG.ap=g('c_ap',1,6,CFG.ap);CFG.days=g('c_days',3,14,CFG.days);CFG.startLike=g('c_like',-100,0,CFG.startLike);CFG.panicAt=g('c_panic',2,6,CFG.panicAt);
}
if(typeof document!=='undefined'){
  window.addEventListener('keydown',e=>{if(CUT.busy&&(e.key==='Escape'||e.key==='Enter'||e.key===' ')){e.preventDefault();cutSkip();}});
  document.body.addEventListener('click',e=>{
    if(CUT.busy&&e.target.closest('#cut')){cutSkip();return;}
    const b=e.target.closest('[data-act]');if(!b||b.disabled)return;
    const a=b.dataset.act,i=parseInt(b.dataset.i,10);sndInit();
    if(a.startsWith('t_')){titleAct(a,b);return;}
    if(a.startsWith('u_')){tutAct(a);return;}
    const pre=sndSnap();
    if(!['ev','cell','cand','rmk','sheet','snd'].includes(a))S.inmates.forEach(m=>{if(m.stamp==='접수'||m.stamp==='반려')m.stamp='';});
    if(a==='sheet'){const s=b.dataset.s;S.sheet=(S.sheet===s||s==='')?null:s;}
    else if(a==='sel'){S.sel=i;S.evi=[];S.sheet=null;}
    else if(a==='ev'){const k=parseInt(b.dataset.k,10),p=S.evi.indexOf(k);if(p>=0)S.evi.splice(p,1);else{S.evi.push(k);if(S.evi.length>2)S.evi.shift();}}
    else if(a==='talk')interview(S.sel,b.dataset.t);
    else if(a==='ans')answer(parseInt(b.dataset.k,10));
    else if(a==='scene')playScene(S.sel);
    else if(a==='scn')sceneChoice(parseInt(b.dataset.k,10));
    else if(a==='rec')record(S.sel);
    else if(a==='rumor')rumor(parseInt(b.dataset.x,10),S.sel);
    else if(a==='rmk')markRumor(parseInt(b.dataset.k,10));
    else if(a==='dx'){const sel=document.getElementById('dx');if(sel&&diagnose(S.sel,sel.value,S.evi)!=='need')S.evi=[];}
    else if(a==='hang')hangout(S.sel);
    else if(a==='memo')searchMemo();
    else if(a==='lmemo'){const e=document.getElementById('lastmemo');leaveMemo(e?e.value:'');}
    else if(a==='wipe'){try{localStorage.removeItem('gy2_tut');}catch(e){}S.memos=[];S.dex=[];S.arch=[];S.hist=[];S.score={total:0,best:0};S.fin=false;S.mgr=0;S.lastMemo='';S.epi=[];S.final=false;S.replay=false;['gy2_fin','gy2_mgr','gy2_last','gy2_epi'].forEach(k=>save(k,[]));save('gy2_score',[]);save('gy2_memos',[]);save('gy2_dex',[]);save('gy2_arch',[]);save('gy2_hist',[]);say('메모철, 도감, 기록철을 비웠다.');}
    else if(a==='ord'){orderChoose(b.dataset.c);if(!S.order||S.order.state==='done')S.sheet=null;}
    else if(a==='leave'){if(S.phase==='day'){S.phase='night';S.sheet=null;}}
    else if(a==='watch'){if(S.phase==='night')endDay(i);}
    else if(a==='cell'){const s=b.dataset.s,v=S.note[i][s]||'';S.note[i][s]=v===''?'○':v==='○'?'✕':'';}
    else if(a==='cand'){const t=b.dataset.t;S.cand[i][t]=!S.cand[i][t];}
    else if(a==='new'){readCfg();newRun();S.sheet=null;showTitle(true);}
    else if(a==='snd'){SND.on=!SND.on;sndSave();sndVol();}
    else if(a==='tut'){S.sheet=null;setTimeout(tutStart,0);}
    sndReact(a,pre);
    render();
  });
  try{const cv=document.createElement('canvas');cv.width=cv.height=80;const x=cv.getContext('2d'),P=['#070B0D','#0E171A','#15232A','#27404A','#4F7682'];
    for(let yy=0;yy<80;yy++)for(let xx=0;xx<80;xx++){x.fillStyle=P[Math.random()*P.length|0];x.fillRect(xx,yy,1,1);}
    document.documentElement.style.setProperty('--noise','url('+cv.toDataURL()+')');}catch(e){}
  document.body.addEventListener('pointerdown',sndInit,{once:true});
  document.body.addEventListener('input',e=>{const t=e.target;const k={c_vol:'vol',c_hum:'hum',c_bgm:'bgm',t_vol:'vol',t_hum:'hum',t_bgm:'bgm'}[t.id];if(k){SND[k]=parseFloat(t.value);sndSave();sndVol();}});
  setInterval(sndTick,1000);setInterval(stareTick,250);
  newRun();render();showTitle(false);
}

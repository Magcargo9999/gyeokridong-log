/* ===== 시작화면 =====
   ① 전원: 첫 클릭이 단말기를 켜는 의식이자, 브라우저가 소리를 허락하는 순간이다.
   ② 부팅: 점검 글자가 타자기 소리와 함께 한 줄씩 찍힌다. 두 번째부터는 1초 안에 끝난다.
   ③ 시작화면: CCTV 6칸. 5명에게 방이 하나씩 정해져 있고, 이야기를 끝까지 들은 사람만 자기 방에 있다.
      진상 조각 5개를 다 모으면 가끔 모두가 동시에 카메라를 올려다본다. */
const TT={on:false,stage:'power',k:2,modal:null,timers:[],fast:false,nextFx:0,stareUntil:0};
const ROOMS=['seorin','narae','miru','gaeul','haein'];
function ttClear(){TT.timers.forEach(clearTimeout);TT.timers=[];}
function ttLater(f,ms){TT.timers.push(setTimeout(f,ms));}
function showTitle(fast){
  if(typeof document==='undefined')return;
  ttClear();TT.on=true;TT.modal=null;TT.fast=fast||ttBooted();
  TT.stage=fast?'boot':'power';S.sheet=null;
  document.getElementById('title').className='on';renderTitle();
  if(fast)ttBoot();
  if(typeof humMood==='function')humMood();
}
function ttBooted(){try{return localStorage.getItem('gy2_booted')==='1';}catch(e){return false;}}
function ttScale(){
  const w=window.innerWidth-440,h=window.innerHeight-150;
  TT.k=[2,1.5,1].find(k=>3*160*k+16<=w&&2*160*k+8<=h)||1;
  if(window.innerWidth<=900)TT.k=Math.min(1,(window.innerWidth-48)/(3*160));
}
function ttBootLines(){
  const miss=Object.keys(TYPES).filter(t=>!S.dex.includes(t)).length,n=S.arch.length;
  return [['격리동 관제 단말','v3.2'],['전원','정상'],['CCTV 회선','5/6'],['녹음 장치','대기'],
    ['편람','미상 '+miss+'건'],['진상 기록',n>=5?'열람 가능':n+'/5'],['근무자 인증',S.hist.length?rankOf(S.score.total)+' · '+(S.hist.length+1)+'회차':'신규 배정'],['관리관 번호',mgrId()+(S.mgr?' · 전임 '+mgrId(S.mgr-1)+' 교체됨':'')]].concat(S.final?[['공문','관리관 교체 예정']]:[]).concat(S.fin?[['교육 과정','전임 근무 기록 재현']]:[]);
}
function ttBoot(){
  TT.stage='boot';renderTitle();
  const box=document.getElementById('t_boot');if(!box)return;
  box.classList.add('crt');sfxStatic(0.3,0.28);sfx('switch',{v:0.5,rate:0.7});
  const L=ttBootLines(),step=TT.fast?110:420,start=TT.fast?150:700;
  L.forEach((l,k)=>ttLater(()=>{
    const d=document.createElement('div');d.className='bl';
    d.innerHTML='<span>'+esc(l[0])+'</span><i></i><b>'+esc(l[1])+'</b>';box.appendChild(d);
    if(!TT.fast||k%2===0)sfx('type',{v:TT.fast?0.35:0.6});
  },start+k*step));
  ttLater(()=>{try{localStorage.setItem('gy2_booted','1');}catch(e){}ttMenu();},start+L.length*step+(TT.fast?250:900));
}
function ttMenu(){ttClear();TT.stage='menu';TT.nextFx=Date.now()+6000;renderTitle();if(typeof humMood==='function')humMood();}
function ttCam(id,k){
  const a=art(id),c=CAST.find(x=>x.id===id),seen=S.arch.some(x=>x.id===id),s=160*TT.k;
  const img=a?(seen?a.cam:ART._empty):'';
  return '<div class="tcam'+(seen?' seen':'')+'" data-id="'+id+'" style="width:'+s+'px;height:'+s+'px">'+
    (img?'<img class="v" src="'+img+'" alt="">':'')+(seen&&a&&a.stare?'<img class="v sv" src="'+a.stare+'" alt="">':'')+'<i></i>'+
    '<span class="lb tl">CAM '+String(k+1).padStart(2,'0')+'</span><span class="lb tr">'+(seen?'<span class="rec">●</span> REC':'<span class="d">대기</span>')+'</span>'+
    '<span class="lb bl">'+(seen?(PID[id]||'')+' '+c.name:'<span class="d">빈 방</span>')+'</span></div>';
}
function renderTitle(){
  const el=document.getElementById('title');if(!el||!TT.on)return;
  if(TT.stage==='power'){
    el.innerHTML='<div class="t-power"><div class="d">격리동 관제 단말 · 대기 중</div><button class="bt t-pw" data-act="t_power" autofocus>[ 전원 ]</button><div class="d">클릭하면 단말기가 켜집니다. 소리가 납니다.</div></div>';
    const b=el.querySelector('.t-pw');if(b)b.focus();return;
  }
  if(TT.stage==='boot'){el.innerHTML='<div class="t-boot" id="t_boot"></div>';return;}
  ttScale();
  const n=S.arch.length,last=S.hist.length?S.hist[S.hist.length-1]:null;
  let H='<div class="t-main"><div class="t-wall" style="grid-template-columns:repeat(3,'+160*TT.k+'px)">'+ROOMS.map((id,k)=>ttCam(id,k)).join('')+
    '<div class="cam nosig tcam" id="t_cam6" style="width:'+160*TT.k+'px;height:'+160*TT.k+'px;background-size:'+160*TT.k+'px '+160*TT.k+'px">'+(ART._office?'<img class="v ofc" src="'+ART._office+'" alt="">':'')+'<span class="lb tl" style="color:var(--dim)">CAM 06</span><span class="lb bl ofl">관리관실 · '+mgrId()+'</span><span class="c"><span>신호 없음</span></span></div></div>';
  H+='<div class="t-side"><div class="t-name">격리동<br>근무일지</div><div class="d">관리관 근무 단말</div>'+
    '<div class="t-menu"><button class="bt" data-act="t_start">[근무 시작]</button><button class="bt" data-act="t_arch">[기록철 열람]</button><button class="bt" data-act="t_cfg">[설정]</button></div></div></div>';
  H+='<div class="t-foot"><span>진상 조각 '+[0,1,2,3,4].map(k=>'<span class="frag'+(k<n?' on':'')+'"></span>').join('')+' '+n+'/5</span>'+
    '<span>'+rankOf(S.score.total)+'</span><span class="d">'+(S.hist.length?'누적 '+S.score.total+'점 · 최고 '+S.score.best+'점 · 근무 '+S.hist.length+'회 · 최근 평가 '+last:'첫 근무')+'</span><span class="sp"></span><span id="t_clock" class="d"></span></div>';
  if(TT.modal==='arch')H+='<div class="t-modal win">'+renderArch()+'<div class="b" style="flex:none"><button class="bt" data-act="t_close">[닫기]</button></div></div>';
  if(TT.modal==='cfg')H+='<div class="t-modal win" style="height:auto"><div class="t">『설정』</div><div class="b"><div>전체 <input type="range" id="t_vol" min="0" max="1" step="0.05" value="'+SND.vol+'" aria-label="전체 음량"></div><div>음악 <input type="range" id="t_bgm" min="0" max="1" step="0.05" value="'+SND.bgm+'" aria-label="음악 음량"></div><div>배경 웅웅거림 <input type="range" id="t_hum" min="0" max="1" step="0.05" value="'+SND.hum+'" aria-label="배경 음량"></div><div style="margin-top:6px"><button class="bt" data-act="t_snd">['+(SND.on?'소리 켜짐':'소리 꺼짐')+']</button></div><div class="d" style="margin-top:8px">하루 행동, 일수 같은 근무 규칙은 근무 화면의 설정 탭에서 바꿉니다.</div><div style="margin-top:10px"><button class="bt" data-act="t_close">[닫기]</button></div></div></div>';
  el.innerHTML=H;ttClock();
}
function ttClock(){const c=document.getElementById('t_clock');if(!c)return;const d=new Date(),p=x=>String(x).padStart(2,'0');c.textContent='REC '+p(d.getHours())+':'+p(d.getMinutes())+':'+p(d.getSeconds());}
function titleAct(a){
  if(a==='t_power'){sndInit();const t0=Date.now();(function wait(){if(SND_READY||Date.now()-t0>1500)ttBoot();else setTimeout(wait,60);})();return;}
  sfx('click',{v:0.45});
  if(a==='t_start'){
    sfx('door',{v:0.8,at:0.05});ttClear();TT.stage='go';
    const el=document.getElementById('title');el.innerHTML='<div class="t-go"><div class="t-name" style="font-size:22px">'+(S.final?'마지막 근무':S.fin?'근무 기록 재현 · 1일차':'근무 1일차')+'</div><div class="d">수용자 '+S.inmates.length+'명 배정 · '+S.inmates.map(m=>(PID[m.c.id]||'')+' '+m.c.name).join(', ')+'</div></div>';
    ttLater(()=>{TT.on=false;el.className='';el.innerHTML='';render();if(typeof humMood==='function')humMood();if(!tutSeen())tutStart();},1400);return;
  }
  if(a==='t_arch'){TT.modal='arch';sfx('paper1',{v:0.6});}
  else if(a==='t_cfg')TT.modal='cfg';
  else if(a==='t_close')TT.modal=null;
  else if(a==='t_snd'){SND.on=!SND.on;sndSave();sndVol();}
  renderTitle();
}
/* 시작화면이 떠 있는 동안: 시계, 가끔 덜컹이는 빈 방, 진상 5/5면 모두가 올려다보는 순간 */
/* 연출 E: 진상 조각 3개 이상이면 '신호 없음' 칸이 가끔 관리관실로 잡힌다. 관리관도 관찰당하고 있었다.
   마지막 근무 뒤에는 조금 더 오래, 후임 번호로 잡힌다 */
function ttOffice(now){
  if(!ART._office||(S.arch.length<3&&!S.fin))return;
  if(!TT.nextOfc){TT.nextOfc=now+7000+Math.random()*9000;return;}
  if(now<TT.nextOfc)return;
  const e=document.getElementById('t_cam6');if(!e)return;
  e.classList.add('ofc-on');sfxStatic(0.2,0.18);
  setTimeout(()=>e.classList.remove('ofc-on'),S.fin?1400:450);
  TT.nextOfc=now+18000+Math.random()*14000;
}
function titleTick(){
  if(!TT.on||TT.stage!=='menu')return;ttClock();const now=Date.now();ttOffice(now);
  if(now<TT.nextFx)return;
  const n=S.arch.length,seen=[...document.querySelectorAll('.tcam.seen')];
  if(n>=5&&seen.length){
    seen.forEach(e=>e.classList.add('stare'));sfxStatic(0.25,0.3);sfx('glitch2',{v:0.3,rate:0.5});
    setTimeout(()=>seen.forEach(e=>e.classList.remove('stare')),1300);TT.nextFx=now+16000+Math.random()*12000;
  }else{
    const all=[...document.querySelectorAll('.tcam[data-id]')],e=all[Math.random()*all.length|0];
    if(e){e.classList.add('jolt');sfx(['glitch1','glitch3'][Math.random()*2|0],{v:0.2,rate:0.6});setTimeout(()=>e.classList.remove('jolt'),380);}
    TT.nextFx=now+9000+Math.random()*14000;
  }
}
if(typeof window!=='undefined'){
  setInterval(titleTick,500);
  window.addEventListener('resize',()=>{if(TT.on&&TT.stage==='menu')renderTitle();});
  document.addEventListener('click',e=>{if(TT.on&&TT.stage==='boot'&&!TT.fast&&e.target.closest('#title')){TT.fast=true;ttClear();ttMenu();}});
  window.addEventListener('keydown',e=>{
    if(!TT.on)return;
    if(TT.stage==='boot'&&!TT.fast){e.preventDefault();TT.fast=true;ttClear();ttMenu();}
    else if(e.key==='Escape'&&TT.modal){TT.modal=null;renderTitle();}
  });
}

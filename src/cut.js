/* ===== 연출 컷 (시그널리스 참고: 정적 → 짧은 전환 컷 → 원래 화면) =====
   규칙: 화면 전체를 덮는 컷(A 재생, F 장 카드, H 진상 조각)은 하루 한 번, 우선순위 H > A > F.
   B 붉은 한 줄은 고른 순간에만 짧게. 모든 컷은 누르면 바로 끝난다. 움직임 줄이기 설정이면 흔들림 없이 글만. */
const CUT={busy:false,timer:0,queue:[]};
const CUT_MS={A:2300,B:1000,F:1500,H:2600};
function cutReduce(){try{return window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}}
function cutFlush(){
  if(!S.cutQ||!S.cutQ.length||(typeof TT!=='undefined'&&TT.on))return;
  const q=S.cutQ;S.cutQ=[];
  const out=q.filter(c=>c.k==='B');
  const big=q.find(c=>c.k==='H')||(S.cutDay!==S.day?(q.find(c=>c.k==='A')||q.find(c=>c.k==='F')):null);
  if(big){out.push(big);if(big.k!=='H')S.cutDay=S.day;}
  CUT.queue.push(...out);if(!CUT.busy)cutNext();
}
function cutNext(){
  const el=document.getElementById('cut');const c=CUT.queue.shift();
  if(!c||!el){CUT.busy=false;if(el){el.className='';el.innerHTML='';}if(typeof humMood==='function')humMood();return;}
  CUT.busy=true;
  if(typeof sndDuck==='function')sndDuck();
  el.className='on'+(c.k==='B'?' red':'')+(cutReduce()?' still':'');el.innerHTML='';
  const pre=c.k==='B'?0:420;
  CUT.timer=setTimeout(()=>{
    el.innerHTML=cutHtml(c);el.classList.add('show');cutSound(c);
    CUT.timer=setTimeout(cutEnd,CUT_MS[c.k]||1500);
  },pre);
}
function cutEnd(){clearTimeout(CUT.timer);const el=document.getElementById('cut');if(el){el.classList.remove('show');}CUT.timer=setTimeout(cutNext,220);}
function cutSkip(){if(CUT.busy){clearTimeout(CUT.timer);cutNext();}}
function cutHtml(c){
  if(c.k==='B')return '<div class="cut-line">'+esc(c.t)+'</div>';
  if(c.k==='F')return '<div class="cut-card"><div class="cut-big">'+esc(c.t)+'</div>'+(c.s?'<div class="cut-sub">'+esc(c.s)+'</div>':'')+'</div>';
  if(c.k==='H')return '<div class="cut-card"><div class="cut-sub">진상 조각 '+c.n+'/5</div><div class="cut-doc">「'+esc(c.doc)+'」</div></div>';
  /* A: 지난밤 CCTV 재생. 160px 화면을 그대로 키우고, 증상별 이상 효과를 한 번만 얹는다 */
  const a=art(c.id),fx=c.sym==='1'?'<span class="mir"></span>':c.sym==='3'?'<span class="wave"><span>'+WAVE+WAVE+'</span></span>':c.sym==='4'?'<span class="frz" style="opacity:1">▮▮ 정지</span>':'';
  const h=2+((c.i*7+S.day*13)%3),mm=String((c.i*17+S.day*23)%60).padStart(2,'0'),ss=String((c.i*31+S.day*11)%60).padStart(2,'0');
  return '<div class="cut-cam"><div class="cam cut-c'+(c.sym==='1'?' g1':c.sym==='4'?' g4':'')+'" style="--d:0s"><img class="v" src="'+(a?a.cam:'')+'" alt=""><i></i>'+fx+
    '<span class="lb tl">CAM '+String(c.i+1).padStart(2,'0')+'</span><span class="lb tr"><span class="rec">●</span> 재생</span></div></div>'+
    '<div class="cut-cap"><div class="d">지난밤 0'+h+':'+mm+':'+ss+'</div>'+esc(c.t)+'</div>';
}
function cutSound(c){
  if(typeof sfx!=='function')return;
  if(c.k==='A'){sfxStatic(0.35,0.22);sfx('glitch1',{v:0.5,at:0.1});}
  else if(c.k==='B'){sfx('switch',{rate:1.9,v:0.6});sfxStatic(0.12,0.15);}
  else if(c.k==='F')sfx('switch',{rate:0.7,v:0.8});
  else if(c.k==='H')sfxStamp(0.5);
}

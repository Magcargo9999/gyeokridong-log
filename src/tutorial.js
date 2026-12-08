/* ===== 첫 근무 업무 지시 (튜토리얼) =====
   게임의 뼈대만 6장으로 알려준다. 처음 [근무 시작]을 누를 때 한 번 뜨고, 설정에서 다시 볼 수 있다.
   장마다 관련된 화면 영역에 테두리를 둘러 위치를 알려준다. */
const TUT=[
  {hl:[],t:'제3격리동 관리관 발령을 알린다.',b:['이곳 수용자들은 괴이에 씌어 있다. 서류에 적힌 공식 진단은 틀렸을 수 있다.','7일 안에 수용자 4명의 진짜 괴이를 밝혀 진단서를 바로잡을 것.']},
  {hl:['#files','#work','#top'],t:'하루 3번 행동한다.',b:['왼쪽에서 수용자를 고른 뒤 면담, 의무 기록 열람, 다른 수용자에게 묻기 중 하나를 진행한다. 위쪽 행동 칸이 하나씩 검게 바뀐다.','행동할 때마다 관찰 기록이 쌓인다. 증상이 있으면 ○, 없으면 ✕.']},
  {hl:['#right > .win:last-child','#bot'],t:'편람과 맞춰본다.',b:['괴이마다 나타나는 증상이 다르다. 오른쪽 아래 편람과 관찰 기록을 비교할 것.','수용자의 말은 거짓일 수 있다. 거짓말에도 괴이마다 정해진 버릇이 있다. 정리는 아래 [수첩] 탭에서 한다.']},
  {hl:['#work'],t:'진단서를 낸다.',b:['근거가 되는 관찰 기록 2개를 체크하고 괴이를 골라 진단서를 낸다. ○ 기록이 하나는 있어야 하고, ✕ 기록도 근거가 된다.','결과는 다음 날 아침에 나온다. 오진 시 정정 기회는 한 번뿐이다.']},
  {hl:['#right > .win:first-child'],t:'밤에는 폭주를 막는다.',b:['관찰 중인 수용자는 밤마다 불안정해진다. 정확한 진단만이 이를 멈출 수 있다. 폭주가 예상되는 방은 밤에 지켜볼 것.','위험한 방에는 「오늘 밤 폭주 위험」이 뜬다. 지켜보지 않은 방에서 폭주가 일어나면 당신이 크게 다치고, 근무는 그 자리에서 끝난다. 평가는 F.']},
  {hl:['#top'],t:'하루를 마친다.',b:['남은 행동이 없거나 할 일을 마쳤으면 [퇴근 준비]를 누른다. 밤에는 관제 모니터에서 지켜볼 방 하나를 고른다.','이 지시는 설정 탭에서 다시 볼 수 있다.']}
];
const TS={on:false,k:0};
function tutSeen(){try{return localStorage.getItem('gy2_tut')==='1';}catch(e){return true;}}
function tutStart(){if(typeof document==='undefined')return;TS.on=true;TS.k=0;tutShow();}
function tutEnd(){
  TS.on=false;try{localStorage.setItem('gy2_tut','1');}catch(e){}
  document.querySelectorAll('.tut-hl').forEach(e=>e.classList.remove('tut-hl'));
  const el=document.getElementById('tut');if(el){el.className='';el.innerHTML='';}
}
function tutShow(){
  const el=document.getElementById('tut');if(!el)return;
  tutHl();const s=TUT[TS.k],last=TS.k===TUT.length-1;
  el.className='on win';
  el.innerHTML='<div class="t">『업무 지시』 '+(TS.k+1)+'/'+TUT.length+'</div><div class="b"><div class="k" style="margin-bottom:6px">'+esc(s.t)+'</div>'+s.b.map(x=>'<p>'+esc(x)+'</p>').join('')+
    '<div class="tut-bt">'+(TS.k>0?'<button class="bt" data-act="u_prev">[이전]</button>':'')+'<span class="sp"></span>'+(last?'':'<button class="bt" data-act="u_skip">[건너뛰기]</button>')+'<button class="bt" data-act="u_next" id="u_next">['+(last?'근무 시작':'다음')+']</button></div></div>';
  const b=document.getElementById('u_next');if(b)b.focus();
}
function tutHl(){document.querySelectorAll('.tut-hl').forEach(e=>e.classList.remove('tut-hl'));if(TS.on)TUT[TS.k].hl.forEach(q=>document.querySelectorAll(q).forEach(e=>e.classList.add('tut-hl')));}
function tutAct(a){
  sfx('switch',{v:0.3});
  if(a==='u_next'){if(TS.k>=TUT.length-1){tutEnd();return;}TS.k++;sfx('paper1',{v:0.35});}
  else if(a==='u_prev'&&TS.k>0)TS.k--;
  else if(a==='u_skip'){tutEnd();return;}
  tutShow();
}
if(typeof window!=='undefined')window.addEventListener('keydown',e=>{if(TS.on&&e.key==='Escape')tutEnd();});

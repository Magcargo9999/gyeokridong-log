/* ===== 소리 =====
   효과음은 window.SFX(이름 → mp3 데이터)에 들어 있다. 출처는 전부 CC0 (BigSoundBank, Kenney).
   브라우저는 첫 클릭 전에는 소리를 막으므로, 첫 클릭 때 켠다.
   배경 웅웅거림: 낮에는 낮게 깔리고, 밤에는 커지고 날카로워지며, 녹음기를 끈 장면에서는 거의 사라진다. */
const SND={on:true,vol:0.8,hum:0.5,bgm:0.6};
try{if(typeof localStorage!=='undefined')Object.assign(SND,JSON.parse(localStorage.getItem('gy2_snd')||'{}'));}catch(e){}
let AC=null,MASTER=null,HUM_G=null,HUM_F=null,SND_READY=false;const BUF={};
let BGM_BUF=null,BGM_G=null,BGM_F=null,BGM_ON=false;
function sndSave(){try{localStorage.setItem('gy2_snd',JSON.stringify(SND));}catch(e){}}
function sndInit(){
  if(AC||typeof window==='undefined'||!window.SFX)return;
  const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
  AC=new C();MASTER=AC.createGain();MASTER.gain.value=SND.on?SND.vol:0;MASTER.connect(AC.destination);
  Promise.all(Object.keys(window.SFX).map(k=>fetch(window.SFX[k]).then(r=>r.arrayBuffer()).then(b=>new Promise((ok,no)=>AC.decodeAudioData(b,ok,no))).then(d=>{BUF[k]=d;}).catch(()=>{})))
    .then(()=>{SND_READY=true;humStart();
      if(window.BGM&&window.BGM.day)fetch(window.BGM.day).then(r=>r.arrayBuffer()).then(b=>new Promise((ok,no)=>AC.decodeAudioData(b,ok,no))).then(d=>{BGM_BUF=d;bgmStart();}).catch(()=>{});});
}
/* 배경 음악: 처음엔 0초부터 재생하고, 130초가 되면 60초 지점으로 3초 동안 겹쳐 넘어간다.
   곡이 70초 구성을 두 번 반복하고 끝이 서서히 작아지므로, 가운데 70초를 끊김 없이 돈다. */
const BGM_LOOP={from:130,to:60,xf:3};
function bgmStart(){
  if(!BGM_BUF||BGM_G)return;
  BGM_F=AC.createBiquadFilter();BGM_F.type='lowpass';BGM_F.frequency.value=8000;
  BGM_G=AC.createGain();BGM_G.gain.value=0;BGM_F.connect(BGM_G);BGM_G.connect(MASTER);BGM_ON=true;
  bgmPlay(0,AC.currentTime+0.1,false);humMood();
}
function bgmPlay(offset,when,fadeIn){
  const s=AC.createBufferSource();s.buffer=BGM_BUF;const g=AC.createGain();s.connect(g);g.connect(BGM_F);
  const x=BGM_LOOP.xf;
  if(fadeIn){g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(1,when+x);}else g.gain.setValueAtTime(1,when);
  s.start(when,offset);
  const end=when+(BGM_LOOP.from-offset);
  g.gain.setValueAtTime(1,end);g.gain.linearRampToValueAtTime(0,end+x);s.stop(end+x+0.1);
  setTimeout(()=>bgmPlay(BGM_LOOP.to,end,true),Math.max(0,(end-AC.currentTime-2)*1000));
}
/* 컷 직전 정적: 음악과 웅웅거림을 잠깐 거의 끈다. 컷이 끝나면 humMood가 원래대로 돌린다 */
function sndDuck(){if(!AC)return;if(BGM_G)BGM_G.gain.setTargetAtTime(0.01,AC.currentTime,0.08);if(HUM_G)HUM_G.gain.setTargetAtTime(0.02*SND.hum,AC.currentTime,0.08);}
function sndVol(){if(MASTER)MASTER.gain.setTargetAtTime(SND.on?SND.vol:0,AC.currentTime,0.05);humMood();}
/* 효과음 하나. v 음량, rate 속도(음높이), lp 저역 통과 주파수, at 몇 초 뒤 */
function sfx(name,o){
  o=o||{};if(!SND_READY||!SND.on||!BUF[name])return;
  const s=AC.createBufferSource();s.buffer=BUF[name];
  s.playbackRate.value=(o.rate||1)*(1+((Math.random()*2-1)*(o.jit===undefined?0.04:o.jit)));
  const g=AC.createGain();g.gain.value=o.v===undefined?1:o.v;let n=s;
  if(o.lp){const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=o.lp;n.connect(f);n=f;}
  n.connect(g);g.connect(MASTER);s.start(AC.currentTime+(o.at||0));
}
/* 도장: 타자기 한 타를 낮게 늘이고 먹먹하게 해서 나무 도장 소리로 쓴다 */
function sfxStamp(at){sfx('type',{rate:0.42,lp:700,v:1.4,jit:0.02,at:at});sfx('type',{rate:0.8,lp:2500,v:0.35,at:(at||0)+0.005});}
/* 짧은 지직거림: 흰 잡음을 대역 통과시켜 만든다 */
function sfxStatic(dur,v,at){
  if(!SND_READY||!SND.on)return;dur=dur||0.18;
  const len=Math.floor(AC.sampleRate*dur),b=AC.createBuffer(1,len,AC.sampleRate),d=b.getChannelData(0);
  for(let k=0;k<len;k++)d[k]=(Math.random()*2-1)*(k%7<5?1:0.3)*(1-k/len);
  const s=AC.createBufferSource();s.buffer=b;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=2400;f.Q.value=0.7;
  const g=AC.createGain();g.gain.value=v||0.25;s.connect(f);f.connect(g);g.connect(MASTER);s.start(AC.currentTime+(at||0));
}
function sndOff(){return !!(S.talk&&S.talk.off&&S.talk.i===S.sel&&S.phase!=='over');}
function humStart(){
  if(!BUF.hum||HUM_G)return;
  const s=AC.createBufferSource();s.buffer=BUF.hum;s.loop=true;s.loopStart=0.25;s.loopEnd=0.25+6.0;
  HUM_F=AC.createBiquadFilter();HUM_F.type='lowpass';HUM_F.frequency.value=700;
  HUM_G=AC.createGain();HUM_G.gain.value=0;s.connect(HUM_F);HUM_F.connect(HUM_G);HUM_G.connect(MASTER);s.start(0,0.25);humMood();
}
function humMood(){
  if(!HUM_G)return;
  if(typeof TT!=='undefined'&&TT.on){HUM_G.gain.setTargetAtTime(0.22*SND.hum,AC.currentTime,0.8);HUM_F.frequency.setTargetAtTime(500,AC.currentTime,0.5);if(BGM_G){BGM_G.gain.setTargetAtTime(0.2*SND.bgm,AC.currentTime,1.5);BGM_F.frequency.setTargetAtTime(900,AC.currentTime,0.8);}return;}
  const off=sndOff(),night=S.phase==='night',over=S.phase==='over';
  const g=(off?0.04:night?0.5:over?0.15:BGM_ON?0.12:0.3)*SND.hum,f=off?300:night?1900:700;
  if(BGM_G){BGM_G.gain.setTargetAtTime((off?0.03:night?0.22:over?0.3:0.55)*SND.bgm,AC.currentTime,off?0.5:1.2);BGM_F.frequency.setTargetAtTime(off?400:night?450:8000,AC.currentTime,0.8);}
  HUM_G.gain.setTargetAtTime(g,AC.currentTime,off?0.4:0.8);HUM_F.frequency.setTargetAtTime(f,AC.currentTime,0.5);
}
function sndSnap(){return {phase:S.phase,inc:S.incidents,gone:S.inmates.filter(m=>!present(m)).length,order:!!(S.order&&S.order.state!=='done'),off:sndOff(),stamps:S.inmates.map(m=>m.stamp).join('|'),log:S.log[0]};}
/* 버튼 하나를 처리한 뒤, 바뀐 상태를 보고 소리를 고른다 */
function sndReact(a,pre){
  if(!SND_READY)return;
  const now=sndSnap();
  if(['cell','cand','ev','rmk'].includes(a))sfx('scratch',{v:0.35});
  else if(a==='sheet')sfx('switch',{v:0.3});
  else sfx('click',{v:0.45});
  if(a==='sheet'&&['log','drawer','arch','note'].includes(S.sheet))sfx(Math.random()<0.5?'paper1':'paper2',{v:0.5,at:0.03});
  if(a==='rec'||a==='memo')sfx(Math.random()<0.5?'paper1':'paper2',{v:0.7});
  if(a==='dx'){for(let k=0;k<4;k++)sfx('type',{v:0.6,at:k*0.075});}
  if(now.stamps!==pre.stamps&&/접수|반려/.test(now.stamps))sfxStamp(a==='dx'?0.36:0.05);
  if(!pre.off&&now.off)sfx('rec_stop',{v:0.9,jit:0.01});
  if(pre.off&&!now.off)sfx('rec_play',{v:0.6,jit:0.01});
  if(pre.phase==='day'&&now.phase==='night'){sfxStatic(0.35,0.3);}
  if(pre.phase==='night'&&now.phase!=='night'){sfxStatic(0.2,0.2);if(now.inc>pre.inc)sfx('alarm',{v:0.8,jit:0,at:0.25});}
  if(now.gone>pre.gone)sfx('door',{v:0.85,jit:0.02,at:now.inc>pre.inc?2.4:0.2});
  if(!pre.order&&now.order)sfx('notice',{v:0.55,jit:0,at:0.6});
  if(a==='new')sfx('door',{v:0.7,rate:0.9,at:0.05});
  if(a==='ord')sfx('paper1',{v:0.5});
  humMood();
}
/* CCTV 화면 이상이 있는 동안 가끔 지직거린다 (밤에는 더 자주) */
function sndTick(){
  if(!SND_READY||!SND.on||S.phase==='over')return;
  const n=S.inmates.reduce((t,m)=>t+gl(m).size,0);if(!n)return;
  if(Math.random()<Math.min(0.5,0.06*n)*(S.phase==='night'?1.6:1))sfx(['glitch1','glitch2','glitch3'][Math.random()*3|0],{v:0.18,rate:0.7+Math.random()*0.5,jit:0});
}

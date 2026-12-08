# 격리동 근무일지

![격리동 근무일지](thumbnail.png)

**▶ 바로 플레이: https://magcargo9999.github.io/gyeokridong-log/**

괴이에 씌인 사람들을 가두는 지하 시설의 말단 관리관이 되어, 7일 동안 수용자 4명의 서류 진단이 틀렸다는 걸 밝혀내는 추리 게임입니다. CCTV, 면담, 소문, 의무 기록만으로 진짜 괴이를 가려내고, 녹음기를 끈 면회에서 그들의 이야기를 끝까지 듣게 됩니다.

- 브라우저에서 바로 실행되는 HTML 한 파일 (`index.html`)
- 첫 화면의 [전원]을 누르면 소리가 켜집니다
- 진행 기록(메모철, 도감, 기록철, 인사 기록)은 브라우저에 저장됩니다
- 진상 조각 다섯 개를 모으면 다음 근무가 마지막 근무가 됩니다

## 크레딧

- 인물 그림: GPT 이미지로 생성 후 코드로 후처리
- 효과음: [BigSoundBank](https://bigsoundbank.com) (Joseph SARDIN), [Kenney](https://kenney.nl) — 전부 CC0
- 음악: 제작자 직접 제작
- 글꼴: [Galmuri](https://github.com/quiple/galmuri) (SIL OFL)

## 개발 구조

배포하는 파일은 여전히 HTML 한 개다. 고칠 때는 `src/` 안의 조각을 고치고 빌드한다.

```
python3 build.py 0.11 index.html   # → index.html (배포용)
node test/verify.js index.html   # 자동 검증
```

## src/ 안의 파일

| 파일 | 내용 |
| --- | --- |
| `head.html`, `body.html`, `tail.html` | HTML 뼈대 (제목은 빌드할 때 버전으로 바뀐다) |
| `style.css` | 디자인 기준(색, 글씨, 배치)과 화면 이상 효과 |
| `data.js` | 증상, 관찰 문장, 괴이 종류, 화제 |
| `cast/<id>.js` | 인물 한 명의 대사 전부 (말투, 지뢰, 면회, 질문, 사연, 결말, 기억 대사, 밤 CCTV) |
| `data_truth.js` | 진상 조각, 기본 설정값 |
| `logic.js` | 게임 규칙 (하루 흐름, 면담, 진단, 소문, 이송, 폭주, 결산) |
| `title.js` | 시작화면: 전원 → 부팅 → CCTV 6칸 시작화면, 기록철·설정 창, 진상 5/5 연출 |
| `tutorial.js` | 첫 근무 업무 지시(튜토리얼) 6장 |
| `ui.js` | 화면 그리기와 클릭 처리, 수용자 번호(PID), CCTV 속 위치(FIG) |
| `sound.js` | 효과음 재생, 배경 웅웅거림, 상황별 소리 연결, 설정의 소리 켜기·음량 |
| `sfx/*.mp3` | 효과음 (BigSoundBank, Kenney, 전부 CC0). `tools/make_sfx.py`가 원본에서 잘라 만든다 |
| `bgm/day.mp3` | 낮 근무 배경 음악 (사용자 제작). 22kHz 64kbps로 줄여 넣는다 |
| `export.js` | 테스트 봇이 쓰는 내보내기 |
| `art/<id>.json` | 인물 그림 (증명사진, 표정 6종, 컬러 얼굴 4종, CCTV) |
| `art/_empty.json` | 빈 독방 CCTV |
| `manifest.json` | 인물 순서 |

## 인물을 한 명 추가하는 순서

1. GPT 이미지로 인물 시트를 만든다. 한서린 시트를 첨부하고 "이 레이아웃과 그림체 그대로" 지시한다.
2. 같은 시트 + 빈 독방 기준판을 첨부해 CCTV 컷을 만든다. 이상 징후 컷(카메라 응시)은 `python3 tools/make_art.py --stare <id> <파일>`로 넣는다. 머리 실루엣과 기본 자세가 기존 인물과 겹치지 않게 한다.
3. `python3 tools/make_art.py <id> <시트.png> <CCTV.png>`
4. `src/cast/<id>.js`에 대사를 쓴다. 기존 인물 파일을 복사해서 시작한다.
5. `src/manifest.json`의 `cast_order`, `art_order`에 id를 넣는다.
6. `src/ui.js`의 `PID`(수용자 번호)와 `FIG`(CCTV 속 인물 위치, 가로·세로 % 시작과 끝)에 넣는다.
7. 빌드하고 검증 봇을 돌린다. 봇이 그림·대사 누락을 잡아낸다.

## 그림 규격

설계서 '아트 구조' 절에 정리되어 있다. 요약: 증명사진 128px, 표정 96×112px, CCTV 160px, 전부 흑백 → 청록 7색 → 디더링. 사연 장면 컬러 얼굴만 24색, 디더링 없음. 화면 글자는 그림에 넣지 않고 코드로 올린다.

/* data.js — 게임 콘텐츠(한국어): 방, 물건, 퍼즐(난이도 변형), 슈터 설정, 스토리, 점수 규칙 */
(function () {

  /* 점수 규칙 (100점 만점) */
  const SCORING = {
    base: 100,
    hintPenalty: 3,       // 힌트 1회당 감점
    targetSeconds: 1200,  // 목표 클리어 시간 = 20분
    timePerMinute: 1,     // 목표 대비 1분당 ±1점
    timeClamp: 25,        // 시간 가/감점 최대 ±25
    killBonus: 2,         // 슈터 필수치 초과 처치 1마리당 +2
  };

  /* 난이도별 슈터 기본값 (웨이브가 진행될수록 약간씩 강해짐 — shooter.js에서 보정) */
  const SHOOTER = {
    easy:   { requiredKills: 6,  spawnInterval: 1100, enemySpeed: 42, timeLimit: 42, hp: 5 },
    normal: { requiredKills: 9,  spawnInterval: 850,  enemySpeed: 66, timeLimit: 36, hp: 4 },
    hard:   { requiredKills: 12, spawnInterval: 600,  enemySpeed: 96, timeLimit: 30, hp: 3 },
  };

  /*
   * 퍼즐: 각 항목은 난이도별 변형을 가진다.
   *  variant = { type:'input'|'memory', prompt, clues?, answer(string|string[]),
   *              hints:[...], memorize?, memorizeSeconds? }
   *  - type 'input'  : 답 입력 후 비교
   *  - type 'memory' : memorize 내용을 잠깐 보여준 뒤 가리고 회상해 입력 (어려움 전용)
   */
  const PUZZLES = {
    /* ---------- 방1: 병실 ---------- */
    P_chart: {
      title: "환자 차트",
      easy:   { type:"input", prompt:"차트에 적힌 두 수: 입원 3일, 투약 4회.\n두 수의 곱은?", answer:"12",
                hints:["곱셈입니다.", "3 × 4 를 계산하세요."] },
      normal: { type:"input", prompt:"차트: 맥박 72, 호흡 16.\n(맥박 − 호흡) ÷ 8 = ?", answer:"7",
                hints:["먼저 72 − 16 = 56.", "56 ÷ 8 을 계산하세요."] },
      hard:   { type:"input", prompt:"차트: 맥박 72, 호흡 16, 체온 38.\n(맥박 − 호흡) ÷ (체온 − 30) = ?", answer:"7",
                hints:["체온 − 30 = 8.", "(72 − 16) ÷ 8 = 56 ÷ 8."] },
    },
    P_meds: {
      title: "약병 선반",
      easy:   { type:"input", prompt:"약병 번호: 2, 4, 6, 8, ?\n다음에 올 번호는?", answer:"10",
                hints:["2씩 커집니다.", "8 다음은 10."] },
      normal: { type:"input", prompt:"약병 번호: 1, 1, 2, 3, 5, ?\n다음에 올 번호는?", answer:"8",
                hints:["앞의 두 수를 더한 값입니다(피보나치).", "3 + 5 = 8."] },
      hard:   { type:"input", prompt:"약병 번호: 2, 3, 5, 7, 11, ?\n다음에 올 번호는?", answer:"13",
                hints:["모두 소수(素數)입니다.", "11 다음 소수는 13."] },
    },
    P_clock: {
      title: "멈춘 벽시계",
      easy:   { type:"input", prompt:"멈춘 시각의 '시'를 x라 하면\nx + 5 = 12\nx 는?", answer:"7",
                hints:["양변에서 5를 빼세요.", "12 − 5 = 7."] },
      normal: { type:"input", prompt:"멈춘 시각: 2x − 3 = 11\nx 는?", answer:"7",
                hints:["2x = 14.", "14 ÷ 2 = 7."] },
      hard:   { type:"input", prompt:"멈춘 시각: 3x − 4 = 2x + 3\nx 는?", answer:"7",
                hints:["양변에서 2x를 빼면 x − 4 = 3.", "x = 7."] },
    },

    /* ---------- 방2: 진료실 ---------- */
    P_xray: {
      title: "엑스레이 필름",
      easy:   { type:"input", prompt:"필름 번호 12의 약수의 개수는?", answer:"6",
                hints:["12를 나누어떨어지게 하는 수.", "1,2,3,4,6,12 → 6개."] },
      normal: { type:"input", prompt:"30과 42의 최대공약수(GCD)는?", answer:"6",
                hints:["두 수의 공통 약수 중 가장 큰 값.", "30=2·3·5, 42=2·3·7 → 6."] },
      hard:   { type:"input", prompt:"20보다 작은 소수(素數)는 모두 몇 개?", answer:"8",
                hints:["2,3,5,7,11,13,17,19.", "개수를 세면 8개."] },
    },
    P_cabinet: {
      title: "철제 캐비닛",
      easy:   { type:"input", prompt:"서랍 A·B·C 중 하나에만 열쇠가 있다.\n쪽지1: '열쇠는 C에 없다'\n쪽지2: '열쇠는 B에 없다'\n둘 다 참이라면 열쇠는? (A=1, B=2, C=3)", answer:"1",
                hints:["C도 B도 아니라면 남는 곳은?", "A → 1."] },
      normal: { type:"input", prompt:"세 사물함의 번호는 연속한 자연수이고\n세 번호의 합이 6이다.\n가운데 사물함 번호는?", answer:"2",
                hints:["x−1, x, x+1 로 두면 합은 3x.", "3x = 6 → x = 2."] },
      hard:   { type:"input", prompt:"어떤 수에 3을 더한 뒤 2를 곱했더니 16이 되었다.\n처음 수는?", answer:"5",
                hints:["(x + 3) × 2 = 16.", "x + 3 = 8 → x = 5."] },
    },
    P_computer: {
      title: "낡은 컴퓨터",
      easy:   { type:"input", prompt:"화면에 이진수 1010 이 떠 있다.\n십진수로 바꾸면?", answer:"10",
                hints:["자리값 8,4,2,1.", "8 + 0 + 2 + 0 = 10."] },
      normal: { type:"input", prompt:"이진수 1101 을 십진수로 바꾸면?", answer:"13",
                hints:["자리값 8,4,2,1.", "8 + 4 + 0 + 1 = 13."] },
      hard:   { type:"input", prompt:"16진수 1F 를 십진수로 바꾸면?", answer:"31",
                hints:["F = 15.", "1 × 16 + 15 = 31."] },
    },

    /* ---------- 방3: 영안실 ---------- */
    P_tag: {
      title: "시신 식별 태그",
      easy:   { type:"input", prompt:"태그 색은 빨강·파랑 두 가지.\n태그 두 개를 순서대로 다는 경우의 수는?", answer:"4",
                hints:["각 자리마다 2가지.", "2 × 2 = 4."] },
      normal: { type:"input", prompt:"서로 다른 4구(具) 중 2구를 순서대로\n나열하는 경우의 수는?", answer:"12",
                hints:["순열입니다.", "4 × 3 = 12."] },
      hard:   { type:"input", prompt:"서로 다른 5구 중 2구를 뽑는\n조합의 수는?", answer:"10",
                hints:["조합 C(5,2).", "(5 × 4) ÷ 2 = 10."] },
    },
    P_freezer: {
      title: "냉동고 패널",
      easy:   { type:"input", prompt:"패널 숫자: 5, 10, 15, 20, ?\n다음 값은?", answer:"25",
                hints:["5씩 커집니다.", "20 + 5 = 25."] },
      normal: { type:"input", prompt:"패널 숫자: 3, 6, 12, 24, ?\n다음 값은?", answer:"48",
                hints:["2배씩 커집니다.", "24 × 2 = 48."] },
      hard:   { type:"input", prompt:"패널 숫자: 1, 4, 9, 16, 25, ?\n다음 값은?", answer:"36",
                hints:["제곱수입니다(1², 2², 3² …).", "6² = 36."] },
    },
    P_log: {
      title: "당직 일지",
      easy:   { type:"input", prompt:"일지: 사망 7건, 퇴원 2건.\n두 건수의 차는?", answer:"5",
                hints:["뺄셈입니다.", "7 − 2 = 5."] },
      normal: { type:"input", prompt:"일지: 입원 환자 45명을\n9개 병실에 똑같이 나누면 한 병실당?", answer:"5",
                hints:["나눗셈입니다.", "45 ÷ 9 = 5."] },
      hard:   { type:"input", prompt:"일지의 세 수 12, 8, 4.\n(12 + 8) ÷ 4 = ?", answer:"5",
                hints:["괄호 먼저: 12 + 8 = 20.", "20 ÷ 4 = 5."] },
    },

    /* ---------- 방4: 옥상 비상구 ---------- */
    P_box: {
      title: "잠긴 금속 상자",
      easy:   { type:"input", prompt:"상자 번호: x − 2 = 3\nx 는?", answer:"5",
                hints:["양변에 2를 더하세요.", "3 + 2 = 5."] },
      normal: { type:"input", prompt:"상자 번호: 2x + 1 = 11\nx 는?", answer:"5",
                hints:["2x = 10.", "10 ÷ 2 = 5."] },
      hard:   { type:"input", prompt:"상자 번호: 4x − 3 = 2x + 7\nx 는?", answer:"5",
                hints:["양변에서 2x를 빼면 2x − 3 = 7.", "2x = 10 → x = 5."] },
    },
    P_radio: {
      title: "지직거리는 무전기",
      easy:   { type:"input", prompt:"무전 코드는 '가장 작은 소수'.\n그 값은?", answer:"2",
                hints:["1은 소수가 아닙니다.", "가장 작은 소수는 2."] },
      normal: { type:"input", prompt:"무전 다이얼은 1~9 중 한 숫자.\n세 단서가 모두 참이다.\n① 3의 배수다\n② 홀수다\n③ 5보다 크다\n다이얼 값은?", answer:"9",
                hints:["3의 배수: 3, 6, 9.", "그중 홀수이면서 5보다 큰 수는 9."] },
      hard:   { type:"input", prompt:"A·B·C 중 진실을 말한 사람은 한 명뿐.\nA: 'B는 거짓말쟁이'\nB: 'C는 거짓말쟁이'\nC: 'A와 B 둘 다 거짓말쟁이'\n진실을 말한 사람은? (A=1, B=2, C=3)", answer:"2",
                hints:["각 사람이 진실이라고 가정하고 모순을 확인하세요.", "B만 진실이라고 두면 모든 진술이 들어맞습니다 → 2."] },
    },
    P_board: {
      title: "비상 전광판",
      easy:   { type:"input", prompt:"전광판: 6 × 7 = ?", answer:"42",
                hints:["구구단입니다.", "6 × 7 = 42."] },
      normal: { type:"input", prompt:"전광판: 8 의 제곱(8²)은?", answer:"64",
                hints:["8 × 8.", "= 64."] },
      hard:   { type:"memory", memorize:"7 4 9 2", memorizeSeconds:4,
                prompt:"방금 전광판에 떠올랐던 4자리 숫자를\n그대로 입력하세요. (예: 1234)", answer:"7492",
                hints:["첫 자리는 7, 마지막 자리는 2.", "가운데 두 자리는 4 와 9."] },
    },
  };

  /* 방 정의. 각 물건의 clue(숫자)를 순서대로 이으면 출구 코드가 된다. */
  const ROOMS = [
    {
      id: "ward", name: "병실",
      desc: "녹슨 침대와 마른 핏자국. 차트 한 장이 바닥에 떨어져 있다.",
      story: "차가운 철제 침대 위에서 눈을 떴다.\n문은 굳게 잠겼고, 복도 끝에서 발소리가 들린다.\n방 안의 물건을 조사해 단서를 모아야 한다.",
      objects: [
        { id:"chart", name:"환자 차트", icon:"📋", puzzleId:"P_chart", clue:"7" },
        { id:"meds",  name:"약병 선반", icon:"💊", puzzleId:"P_meds",  clue:"3" },
        { id:"clock", name:"멈춘 벽시계", icon:"🕰️", puzzleId:"P_clock", clue:"9" },
      ],
    },
    {
      id: "clinic", name: "진료실",
      desc: "엑스레이 뷰어가 깜빡인다. 캐비닛은 굳게 닫혀 있다.",
      story: "병실 문이 열리자 진료실이 나타났다.\n형광등이 깜빡일 때마다 벽의 그림자가 움직이는 것 같다.",
      objects: [
        { id:"xray",     name:"엑스레이 필름", icon:"🩻", puzzleId:"P_xray",     clue:"4" },
        { id:"cabinet",  name:"철제 캐비닛",   icon:"🗄️", puzzleId:"P_cabinet",  clue:"1" },
        { id:"computer", name:"낡은 컴퓨터",   icon:"💻", puzzleId:"P_computer", clue:"8" },
      ],
    },
    {
      id: "morgue", name: "영안실",
      desc: "냉기가 스민다. 닫힌 냉동고들이 벽을 가득 메우고 있다.",
      story: "계단을 내려가자 영안실이다.\n숨을 쉴 때마다 입김이 서린다. 무언가가 당신을 지켜보고 있다.",
      objects: [
        { id:"tag",     name:"식별 태그", icon:"🏷️", puzzleId:"P_tag",     clue:"2" },
        { id:"freezer", name:"냉동고 패널", icon:"🧊", puzzleId:"P_freezer", clue:"6" },
        { id:"log",     name:"당직 일지",  icon:"📓", puzzleId:"P_log",     clue:"5" },
      ],
    },
    {
      id: "roof", name: "옥상 비상구",
      desc: "찬 바람이 분다. 비상구 문에는 마지막 자물쇠가 걸려 있다.",
      story: "마침내 옥상으로 통하는 계단에 도착했다.\n비상구 너머는 자유다. 마지막 자물쇠만 풀면 된다.",
      objects: [
        { id:"box",   name:"금속 상자", icon:"📦", puzzleId:"P_box",   clue:"5" },
        { id:"radio", name:"무전기",   icon:"📻", puzzleId:"P_radio", clue:"1" },
        { id:"board", name:"전광판",   icon:"📟", puzzleId:"P_board", clue:"3" },
      ],
    },
  ];

  /* 방을 나선 뒤(슈터 직전) 내레이션 */
  const SHOOTER_STORY = [
    "문이 열리자 어둠 속에서 형체들이 몰려온다!\n마우스로 조준해 처치하라!",
    "더 많은 그림자가 깨어났다.\n살아남아 다음 층으로!",
    "마지막 무리다. 비상구가 코앞이다!\n버텨내라!",
  ];

  const INTRO =
    "20XX년, 폐쇄된 요양원.\n실종 사건을 취재하러 들어온 당신은\n정신을 잃었다가 이곳에서 깨어났다.\n\n탈출구는 옥상 비상구. 4개의 방을 지나야 한다.\n각 방의 물건을 조사해 퍼즐을 풀고\n단서 숫자로 자물쇠를 열어라.";

  const ENDING =
    "비상구 문이 굉음과 함께 열린다.\n차가운 새벽 공기가 폐 속으로 밀려든다.\n뒤돌아보니, 어둠 속 형체들은 문턱을 넘지 못한 채 멈춰 있었다.\n\n당신은 살아남았다. 그러나 요양원의 진실은\n여전히 그 안에 잠겨 있다…";

  window.GameData = { SCORING, SHOOTER, PUZZLES, ROOMS, SHOOTER_STORY, INTRO, ENDING };
})();

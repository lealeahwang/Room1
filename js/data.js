/* data.js — 게임 콘텐츠(한국어)
 * 변경점:
 *  - 퍼즐을 '문제적 남자' 수준의 사고력 문제로 전면 교체 (단순 계산 제거)
 *  - 점수: 퍼즐(최대 80) + 슈터(최대 20) 분리 버킷 → 슈터 점수로 퍼즐 감점 보완 불가
 *  - 오답/힌트 감점, 슈터는 모드 선택(처치 수 / 제한 시간) + 크고 적은 몬스터로 쉽게
 *  - 방은 카드 그리드 대신 SVG로 그린 장면 + 클릭 핫스폿
 */
(function () {

  /* 점수 규칙: 퍼즐 버킷(80) + 슈터 버킷(20). 두 버킷은 분리된다. */
  const SCORING = {
    puzzleMax: 80,     // 퍼즐로 얻는 최대 점수(완벽 시)
    hintPenalty: 5,    // 힌트 1회 사용당 감점
    wrongPenalty: 4,   // 오답 1회당 감점
    shooterMax: 20,    // 슈터로 얻는 최대 점수(웨이브를 깨면 채워짐) — 퍼즐 감점을 메울 수 없음
  };

  /* 슈터: 크고 느리고 적은 몬스터로 쉽게. 난이도 차이는 작게.
   * 모드: 'kills'(목표 처치 수 달성) / 'time'(제한 시간 생존)  */
  const SHOOTER = {
    easy:   { kills: 5, time: 13, rMin: 48, rMax: 66, speed: 22, spawnInterval: 1500, maxOnScreen: 2, hp: 6 },
    normal: { kills: 6, time: 15, rMin: 44, rMax: 62, speed: 28, spawnInterval: 1300, maxOnScreen: 2, hp: 6 },
    hard:   { kills: 8, time: 17, rMin: 40, rMax: 58, speed: 34, spawnInterval: 1150, maxOnScreen: 3, hp: 6 },
  };

  /* 퍼즐: 난이도별 변형. type 'input' | 'memory'(어려움 전용 기억력) */
  const PUZZLES = {
    /* ===== 방1: 병실 ===== */
    P_chart: {
      title: "환자 차트의 수열",
      easy:   { type:"input", prompt:"차트 모서리에 적힌 수열이다.\n1, 2, 6, 24, 120, ?\n다음에 올 수는?", answer:"720",
                hints:["앞 항에 차례로 1, 2, 3, 4 … 를 곱했다.", "120 × 6 = 720 (즉 6!)."] },
      normal: { type:"input", prompt:"차트의 수열:\n2, 12, 36, 80, 150, ?\n다음에 올 수는?", answer:"252",
                hints:["각 항을 n번째라 하면 규칙은 n² × (n+1).", "6² × 7 = 252."] },
      hard:   { type:"input", prompt:"차트에 휘갈겨 쓴 수열:\n1, 11, 21, 1211, 111221, ?\n다음에 올 수는?", answer:"312211",
                hints:["수가 아니라 '읽는 방법'이 규칙이다(읽어가며 개수를 센다).", "111221 = '1이 셋, 2가 둘, 1이 하나' → 312211."] },
    },
    P_meds: {
      title: "약병의 진법 암호",
      easy:   { type:"input", prompt:"약병 라벨: 어떤 수를 3진법으로 적으면 1012 다.\n10진수로 바꾸면?", answer:"32",
                hints:["자리값 27, 9, 3, 1.", "1·27 + 0·9 + 1·3 + 2·1 = 32."] },
      normal: { type:"input", prompt:"라벨: 10진수 100을 2진법으로 적었을 때\n숫자 1은 모두 몇 개인가?", answer:"3",
                hints:["100을 2로 계속 나눠보라.", "100 = 1100100₂ → 1이 3개."] },
      hard:   { type:"input", prompt:"어떤 자연수 N은\n7진법으로 쓰면 두 자리 'ab',\n9진법으로 쓰면 두 자리 'ba'(자리가 뒤바뀜)이다.\nN을 10진수로 구하라.", answer:"31",
                hints:["7a + b = 9b + a 를 세운다 → 3a = 4b.", "a=4, b=3 → N = 7·4 + 3 = 31."] },
    },
    P_clock: {
      title: "멈춘 벽시계",
      easy:   { type:"input", prompt:"시계가 3시 정각에 멈췄다.\n시침과 분침이 이루는 작은 쪽 각도는 몇 도(°)인가?", answer:"90",
                hints:["한 시간 칸은 30°.", "3칸 × 30° = 90°."] },
      normal: { type:"input", prompt:"12시간 동안 시침과 분침이\n'정확히 겹치는' 순간은 모두 몇 번인가?", answer:"11",
                hints:["12시간에 분침은 12바퀴, 시침은 1바퀴 돈다.", "12 − 1 = 11번."] },
      hard:   { type:"input", prompt:"12시간 동안 시침과 분침이\n'정확히 직각(90°)'을 이루는 순간은 모두 몇 번인가?", answer:"22",
                hints:["두 바늘의 각도차는 12시간에 11번 한 바퀴(360°) 벌어진다.", "한 바퀴마다 직각은 2번 → 11 × 2 = 22번."] },
    },

    /* ===== 방2: 진료실 ===== */
    P_xray: {
      title: "엑스레이 속 도형",
      easy:   { type:"input", prompt:"필름에 정육면체(주사위) 골격이 비친다.\n정육면체의 '모서리'는 모두 몇 개인가?", answer:"12",
                hints:["면 6, 꼭짓점 8.", "모서리는 12개."] },
      normal: { type:"input", prompt:"평면 위에 어느 셋도 일직선에 있지 않은 점 6개가 있다.\n두 점을 잇는 직선은 최대 몇 개 그릴 수 있나?", answer:"15",
                hints:["서로 다른 두 점을 고르는 경우의 수.", "6×5÷2 = 15."] },
      hard:   { type:"input", prompt:"정육면체의 꼭짓점 8개 중\n3개를 골라 삼각형을 만든다.\n만들 수 있는 삼각형은 모두 몇 개인가?\n(세 점이 한 직선에 놓이는 경우는 없다)", answer:"56",
                hints:["8개 중 3개를 고르는 조합.", "C(8,3) = 56."] },
    },
    P_cabinet: {
      title: "캐비닛의 거짓말",
      easy:   { type:"input", prompt:"세 상자 중 하나에만 열쇠가 있다.\n금: '열쇠는 금에 없다'\n은: '열쇠는 금에 있다'\n동: '열쇠는 동에 없다'\n이 중 참인 말은 단 하나다. 열쇠는?(금1 은2 동3)", answer:"3",
                hints:["각 경우마다 참인 진술 수를 세어보라.", "동에 있을 때만 참이 정확히 하나(은) → 동=3."] },
      normal: { type:"input", prompt:"용의자 A·B·C·D 중 한 명이 범인이고\n진실을 말한 사람은 단 한 명이다.\nA:'B가 범인' B:'A가 범인'\nC:'B가 범인' D:'나는 범인이 아니다'\n범인은?(A1 B2 C3 D4)", answer:"3",
                hints:["범인을 하나씩 가정해 참인 진술 수를 세라.", "C가 범인이면 참은 D뿐(1개) → C=3."] },
      hard:   { type:"input", prompt:"A·B·C·D 각자 진실만 또는 거짓만 말한다.\nA:'우리 중 거짓말쟁이는 정확히 1명'\nB:'정확히 2명'\nC:'정확히 3명'\nD:'우리 넷 다 거짓말쟁이'\n진실을 말한 사람은?(A1 B2 C3 D4)", answer:"3",
                hints:["거짓말쟁이 수 L을 가정하면, 참인 진술 수 = (4−L)이어야 한다.", "L=3일 때만 성립(참은 C 하나) → C=3."] },
    },
    P_computer: {
      title: "낡은 컴퓨터의 계산",
      easy:   { type:"input", prompt:"화면: 동전 3개를 던진다.\n앞면이 '정확히 2번' 나오는 경우의 수는?", answer:"3",
                hints:["어느 두 개가 앞면일지 고른다.", "C(3,2) = 3."] },
      normal: { type:"input", prompt:"화면: 1~9의 서로 다른 숫자 3개로\n세 자리 수를 만든다.\n이 중 '짝수'는 모두 몇 개인가?", answer:"224",
                hints:["일의 자리는 짝수 {2,4,6,8} 중 하나(4가지).", "남은 두 자리: 8×7. → 4 × 56 = 224."] },
      hard:   { type:"input", prompt:"화면에 '100!' 이 떠 있다.\n100! 을 계산하면 끝에 0이 연속으로 몇 개 붙는가?", answer:"24",
                hints:["끝의 0은 인수 (2×5)의 개수, 즉 5의 개수가 결정한다.", "⌊100/5⌋ + ⌊100/25⌋ = 20 + 4 = 24."] },
    },

    /* ===== 방3: 영안실 ===== */
    P_tag: {
      title: "식별 태그의 확률",
      easy:   { type:"input", prompt:"주사위 2개를 던진다.\n두 눈의 합이 7이 되는 경우의 수는?", answer:"6",
                hints:["(1,6)(2,5)(3,4)…와 그 반대.", "모두 6가지."] },
      normal: { type:"input", prompt:"1부터 100까지의 수 중\n3의 배수 또는 5의 배수는 모두 몇 개인가?", answer:"47",
                hints:["3의 배수 33개, 5의 배수 20개.", "겹치는 15의 배수 6개를 빼면 33+20−6 = 47."] },
      hard:   { type:"input", prompt:"1부터 1000까지의 자연수 중\n숫자 '7'이 한 번도 나오지 않는 수는 몇 개인가?", answer:"729",
                hints:["세 자리(000~999)에서 각 자리가 7을 제외한 9가지.", "9³ = 729 (000 제외, 1000 포함하면 그대로 729)."] },
    },
    P_freezer: {
      title: "냉동고와 저울",
      easy:   { type:"input", prompt:"겉보기 똑같은 공 8개 중\n1개만 더 무겁다.\n양팔저울로 '반드시' 찾으려면 최소 몇 번 재야 하나?", answer:"2",
                hints:["3등분해서 비교하면 한 번에 1/3로 줄어든다.", "8 → 3 → 1 : 2번."] },
      normal: { type:"input", prompt:"공 12개 중 1개만 무게가 다르다.\n(무거운지 가벼운지는 모른다)\n양팔저울로 반드시 찾는 최소 횟수는?", answer:"3",
                hints:["유명한 12개 동전 문제.", "정답은 3번."] },
      hard:   { type:"input", prompt:"양팔저울과 추 몇 개로\n1g부터 40g까지 '모든 정수 무게'를 재려 한다.\n추는 양쪽 접시에 올릴 수 있다.\n필요한 추의 최소 개수는?", answer:"4",
                hints:["추를 반대쪽에도 놓을 수 있으면 3의 거듭제곱이 유리.", "1, 3, 9, 27 g 네 개로 40까지 가능 → 4개."] },
    },
    P_log: {
      title: "당직 일지의 나이 수수께끼",
      easy:   { type:"input", prompt:"일지: 아버지 40세, 아들 10세.\n아버지 나이가 아들의 '정확히 2배'가 되는 것은 몇 년 후인가?", answer:"20",
                hints:["x년 후: 40+x = 2(10+x).", "40+x = 20+2x → x = 20."] },
      normal: { type:"input", prompt:"형은 동생보다 4살 많다.\n5년 전, 형의 나이는 동생의 2배였다.\n동생의 '현재' 나이는?", answer:"9",
                hints:["동생 y, 형 y+4. 5년 전: (y+4−5) = 2(y−5).", "y−1 = 2y−10 → y = 9."] },
      hard:   { type:"input", prompt:"세 자매가 있다.\n· 세 나이의 곱은 36\n· 세 나이의 합은 13\n· '가장 나이 많은' 자매가 한 명으로 분명히 있다\n막내(가장 어린 자매)의 나이는?", answer:"2",
                hints:["곱이 36이고 합이 13인 경우는 (1,6,6)과 (2,2,9) 둘뿐.", "'최고령이 한 명'이려면 (2,2,9) → 막내는 2."] },
    },

    /* ===== 방4: 옥상 비상구 ===== */
    P_box: {
      title: "금속 상자의 자릿수",
      easy:   { type:"input", prompt:"상자에 새겨진 수 123456789 를\n9로 나눈 '나머지'는?", answer:"0",
                hints:["9로 나눈 나머지는 각 자리 숫자의 합으로 알 수 있다.", "1+2+…+9 = 45, 45는 9의 배수 → 나머지 0."] },
      normal: { type:"input", prompt:"2¹⁰ = 1024 이다.\n그렇다면 2²⁰ 은 10진수로 몇 자리 수인가?", answer:"7",
                hints:["2²⁰ = 1024² ≈ 104만.", "1,048,576 → 7자리."] },
      hard:   { type:"input", prompt:"2¹⁰⁰ 은 10진수로 적으면\n모두 몇 자리 수인가?\n(log₁₀2 ≈ 0.30103)", answer:"31",
                hints:["자릿수 = ⌊100 × log₁₀2⌋ + 1.", "⌊30.103⌋ + 1 = 31."] },
    },
    P_radio: {
      title: "무전기의 암호",
      easy:   { type:"input", prompt:"무전 암호는 알파벳을 한 칸씩 '뒤로 민' 것이다.\n수신된 글자: D B U\n원래 영어 단어는?(소문자로 입력)", answer:["cat"],
                hints:["각 글자를 한 칸 앞으로 당겨라(D→C).", "D→C, B→A, U→T = cat."] },
      normal: { type:"input", prompt:"A=1, B=2, … , Z=26 으로 바꾼 암호다.\n8 - 5 - 12 - 12 - 15\n원래 영어 단어는?(소문자)", answer:["hello"],
                hints:["8=H, 5=E …", "8,5,12,12,15 = hello."] },
      hard:   { type:"input", prompt:"규칙을 찾아 ? 를 구하라.\n1→3, 2→3, 3→5, 4→4, 5→4,\n6→3, 7→5, 8→5, 9→4, 10→3\n그렇다면 11 → ?", answer:"6",
                hints:["숫자 자체가 아니라 '영어로 썼을 때'를 보라.", "one(3), two(3), three(5)… 즉 영어 철자의 글자 수. eleven = 6."] },
    },
    P_board: {
      title: "비상 전광판",
      easy:   { type:"input", prompt:"전광판: 2, 3, 5, 7, 11, 13, …\n이 수열에서 13 '다음 두 수'의 합은?", answer:"36",
                hints:["소수(2,3,5,7,11,13…)가 나열돼 있다.", "다음 두 소수 17과 19의 합 = 36."] },
      normal: { type:"input", prompt:"전광판의 수열:\n1, 3, 6, 10, 15, ?\n다음에 올 수는?", answer:"21",
                hints:["더해지는 값이 2, 3, 4, 5 … 로 늘어난다(삼각수).", "15 + 6 = 21."] },
      hard:   { type:"memory", memorize:"3 1 4 1 5 9", memorizeSeconds:5,
                prompt:"방금 전광판에 떠올랐던 6자리 숫자를\n순서 그대로 입력하라. (공백 없이)", answer:"314159",
                hints:["원주율 π = 3.14159… 의 숫자였다.", "3, 1, 4, 1, 5, 9."] },
    },
  };

  /* ----- SVG 방 장면 생성 헬퍼 ----- */
  // 하나의 클릭 핫스폿(아이템). 그려진 모양 위에 투명 클릭영역 + 라벨.
  function hotspot(objId, label, x, y, w, h, inner) {
    return `<g class="hotspot" data-obj="${objId}" tabindex="0" role="button" aria-label="${label}">
      ${inner}
      <rect class="hot-hit" x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/>
      <g class="hot-label" transform="translate(${x + w / 2}, ${y - 10})">
        <rect x="-58" y="-20" width="116" height="24" rx="6"/>
        <text x="0" y="-3" text-anchor="middle">🔍 ${label}</text>
      </g>
    </g>`;
  }

  const ROOMS = [
    {
      id: "ward", name: "병실",
      desc: "녹슨 침대와 마른 핏자국. 조사할 수 있는 물건이 빛난다.",
      story: "차가운 철제 침대 위에서 눈을 떴다.\n문은 굳게 잠겼고, 복도 끝에서 발소리가 들린다.\n방 안의 물건을 클릭해 조사하라.",
      objects: [
        { id:"chart", name:"환자 차트", puzzleId:"P_chart", clue:"7",
          desc:"피로 얼룩진 차트. 모서리에 알 수 없는 수열이 휘갈겨져 있다." },
        { id:"meds", name:"약병 선반", puzzleId:"P_meds", clue:"3",
          desc:"먼지 쌓인 약병들. 라벨에 이상한 진법 표기가 적혀 있다." },
        { id:"clock", name:"멈춘 벽시계", puzzleId:"P_clock", clue:"9",
          desc:"바늘이 멈춘 낡은 벽시계. 각도와 시간에 단서가 있는 듯하다." },
      ],
      scene: () => `
        <defs>
          <linearGradient id="wardBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#11141c"/><stop offset="1" stop-color="#070809"/>
          </linearGradient>
        </defs>
        <rect width="900" height="520" fill="url(#wardBg)"/>
        <polygon points="0,380 900,380 900,520 0,520" fill="#0b0d12"/>
        <line x1="0" y1="380" x2="900" y2="380" stroke="#1d2230" stroke-width="2"/>
        <!-- 창문 -->
        <g opacity="0.55">
          <rect x="60" y="70" width="150" height="170" fill="#0a1018" stroke="#222b3a" stroke-width="4"/>
          <line x1="135" y1="70" x2="135" y2="240" stroke="#222b3a" stroke-width="4"/>
          <line x1="60" y1="155" x2="210" y2="155" stroke="#222b3a" stroke-width="4"/>
          <line x1="80" y1="70" x2="80" y2="240" stroke="#2b3550" stroke-width="2"/>
          <line x1="115" y1="70" x2="115" y2="240" stroke="#2b3550" stroke-width="2"/>
        </g>
        <!-- 침대 -->
        <g>
          <rect x="520" y="300" width="320" height="70" rx="8" fill="#1a1f2b"/>
          <rect x="520" y="250" width="40" height="120" fill="#222a38"/>
          <rect x="800" y="270" width="40" height="100" fill="#222a38"/>
          <rect x="540" y="285" width="180" height="30" rx="6" fill="#2b3344"/>
          <path d="M560 300 q10 18 30 6 q12 -10 26 4" stroke="#5a1414" stroke-width="3" fill="none" opacity="0.7"/>
        </g>
        ${hotspot("chart", "환자 차트", 250, 110, 110, 140,
          `<rect x="258" y="118" width="94" height="124" rx="6" fill="#cdb98a" opacity="0.92"/>
           <rect x="290" y="110" width="30" height="16" rx="4" fill="#7a6a45"/>
           <line x1="270" y1="150" x2="340" y2="150" stroke="#5b5036" stroke-width="2"/>
           <line x1="270" y1="170" x2="340" y2="170" stroke="#5b5036" stroke-width="2"/>
           <line x1="270" y1="190" x2="325" y2="190" stroke="#5b5036" stroke-width="2"/>`)}
        ${hotspot("meds", "약병 선반", 400, 150, 150, 100,
          `<rect x="400" y="232" width="150" height="10" fill="#2a3142"/>
           <rect x="416" y="182" width="20" height="50" rx="4" fill="#3a5a4a"/>
           <rect x="446" y="172" width="20" height="60" rx="4" fill="#5a3a3a"/>
           <rect x="476" y="190" width="20" height="42" rx="4" fill="#3a4a6a"/>
           <rect x="506" y="178" width="20" height="54" rx="4" fill="#6a5a3a"/>`)}
        ${hotspot("clock", "멈춘 벽시계", 690, 70, 130, 130,
          `<circle cx="755" cy="135" r="58" fill="#15191f" stroke="#3a4356" stroke-width="6"/>
           <circle cx="755" cy="135" r="4" fill="#9aa3b5"/>
           <line x1="755" y1="135" x2="755" y2="100" stroke="#c9cdd6" stroke-width="4"/>
           <line x1="755" y1="135" x2="788" y2="135" stroke="#c9cdd6" stroke-width="3"/>`)}
      `,
    },

    {
      id: "clinic", name: "진료실",
      desc: "엑스레이 뷰어가 깜빡인다. 캐비닛과 낡은 컴퓨터가 보인다.",
      story: "병실 문이 열리자 진료실이 나타났다.\n형광등이 깜빡일 때마다 벽의 그림자가 일렁인다.",
      objects: [
        { id:"xray", name:"엑스레이 필름", puzzleId:"P_xray", clue:"4",
          desc:"뷰어에 걸린 엑스레이. 뼈 대신 기하학적 도형이 비친다." },
        { id:"cabinet", name:"철제 캐비닛", puzzleId:"P_cabinet", clue:"1",
          desc:"서랍마다 모순된 쪽지가 붙어 있다. 누군가 거짓을 말하고 있다." },
        { id:"computer", name:"낡은 컴퓨터", puzzleId:"P_computer", clue:"8",
          desc:"녹색 글자가 깜빡이는 단말기. 계산 문제가 떠 있다." },
      ],
      scene: () => `
        <defs>
          <linearGradient id="clinicBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#0f1418"/><stop offset="1" stop-color="#070a0b"/>
          </linearGradient>
        </defs>
        <rect width="900" height="520" fill="url(#clinicBg)"/>
        <polygon points="0,390 900,390 900,520 0,520" fill="#0b0e10"/>
        <line x1="0" y1="390" x2="900" y2="390" stroke="#1c2630" stroke-width="2"/>
        <!-- 책상 -->
        <rect x="500" y="320" width="360" height="20" rx="4" fill="#23303a"/>
        <rect x="520" y="340" width="20" height="60" fill="#1a242c"/>
        <rect x="820" y="340" width="20" height="60" fill="#1a242c"/>
        ${hotspot("xray", "엑스레이 필름", 70, 90, 170, 190,
          `<rect x="78" y="98" width="154" height="174" rx="6" fill="#0c1a22" stroke="#2a6b78" stroke-width="4"/>
           <rect x="92" y="112" width="126" height="146" rx="4" fill="#0e2630" opacity="0.9"/>
           <rect x="120" y="140" width="70" height="70" fill="none" stroke="#7fd6e6" stroke-width="2" opacity="0.8"/>
           <line x1="120" y1="140" x2="150" y2="120" stroke="#7fd6e6" stroke-width="2" opacity="0.6"/>
           <line x1="190" y1="140" x2="220" y2="120" stroke="#7fd6e6" stroke-width="2" opacity="0.6"/>
           <line x1="150" y1="120" x2="220" y2="120" stroke="#7fd6e6" stroke-width="2" opacity="0.6"/>`)}
        ${hotspot("cabinet", "철제 캐비닛", 320, 150, 150, 230,
          `<rect x="328" y="158" width="134" height="222" rx="6" fill="#202a36" stroke="#33414f" stroke-width="3"/>
           <rect x="338" y="172" width="114" height="58" rx="4" fill="#28323f"/>
           <rect x="338" y="240" width="114" height="58" rx="4" fill="#28323f"/>
           <rect x="338" y="308" width="114" height="58" rx="4" fill="#28323f"/>
           <circle cx="442" cy="201" r="4" fill="#8a93a5"/><circle cx="442" cy="269" r="4" fill="#8a93a5"/><circle cx="442" cy="337" r="4" fill="#8a93a5"/>`)}
        ${hotspot("computer", "낡은 컴퓨터", 560, 230, 150, 95,
          `<rect x="568" y="238" width="134" height="92" rx="8" fill="#10131a" stroke="#2c3645" stroke-width="4"/>
           <rect x="582" y="252" width="106" height="64" rx="3" fill="#04140a"/>
           <text x="592" y="278" fill="#5ef08a" font-family="monospace" font-size="14">&gt;100!</text>
           <text x="592" y="300" fill="#5ef08a" font-family="monospace" font-size="14">_</text>`)}
      `,
    },

    {
      id: "morgue", name: "영안실",
      desc: "냉기가 스민다. 닫힌 냉동고들이 벽을 메우고 있다.",
      story: "계단을 내려가자 영안실이다.\n숨을 쉴 때마다 입김이 서린다. 무언가가 당신을 지켜본다.",
      objects: [
        { id:"tag", name:"식별 태그", puzzleId:"P_tag", clue:"2",
          desc:"시신에 매달린 종이 태그. 확률 문제가 적혀 있다." },
        { id:"freezer", name:"냉동고 패널", puzzleId:"P_freezer", clue:"6",
          desc:"잠긴 냉동고 제어 패널. 저울과 무게에 대한 단서." },
        { id:"log", name:"당직 일지", puzzleId:"P_log", clue:"5",
          desc:"펼쳐진 일지. 가족과 나이에 관한 메모가 남아 있다." },
      ],
      scene: () => `
        <defs>
          <linearGradient id="morgueBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#0d1416"/><stop offset="1" stop-color="#05080a"/>
          </linearGradient>
        </defs>
        <rect width="900" height="520" fill="url(#morgueBg)"/>
        <polygon points="0,400 900,400 900,520 0,520" fill="#080c0e"/>
        <!-- 냉동고 벽 -->
        <g opacity="0.85">
          ${[0,1].map(r=>[0,1,2].map(c=>`<rect x="${60+c*86}" y="${70+r*120}" width="78" height="110" rx="6" fill="#1a2226" stroke="#2e3a40" stroke-width="3"/><circle cx="${112+c*86}" cy="${125+r*120}" r="5" fill="#7f8a90"/><rect x="${78+c*86}" y="${150+r*120}" width="42" height="8" fill="#0c1113"/>`).join("")).join("")}
        </g>
        ${hotspot("freezer", "냉동고 패널", 60, 78, 78, 100,
          `<rect x="64" y="82" width="70" height="92" rx="5" fill="#15303a" stroke="#3aa0b8" stroke-width="3"/>
           <rect x="74" y="96" width="50" height="20" rx="3" fill="#04140f"/>
           <circle cx="84" cy="140" r="7" fill="#3a5" opacity="0.8"/><circle cx="106" cy="140" r="7" fill="#a33" opacity="0.8"/>`)}
        <!-- 안치 테이블 + 시신 + 태그 -->
        <g>
          <rect x="430" y="320" width="430" height="18" rx="4" fill="#39424a"/>
          <rect x="450" y="290" width="380" height="34" rx="14" fill="#9aa1a6" opacity="0.55"/>
        </g>
        ${hotspot("tag", "식별 태그", 470, 300, 90, 70,
          `<line x1="500" y1="306" x2="512" y2="338" stroke="#cfcfcf" stroke-width="2"/>
           <rect x="486" y="336" width="60" height="34" rx="4" fill="#d8d2bf" transform="rotate(-8 516 353)"/>
           <text x="516" y="358" text-anchor="middle" font-size="12" fill="#5a543c" transform="rotate(-8 516 353)">No.?</text>`)}
        ${hotspot("log", "당직 일지", 640, 300, 150, 80,
          `<g transform="rotate(-4 715 335)">
             <rect x="648" y="306" width="134" height="74" rx="4" fill="#e7e0cd"/>
             <line x1="715" y1="306" x2="715" y2="380" stroke="#b3a98c" stroke-width="2"/>
             <line x1="660" y1="326" x2="700" y2="326" stroke="#9a8f70" stroke-width="2"/>
             <line x1="660" y1="344" x2="700" y2="344" stroke="#9a8f70" stroke-width="2"/>
             <line x1="730" y1="326" x2="770" y2="326" stroke="#9a8f70" stroke-width="2"/>
           </g>`)}
      `,
    },

    {
      id: "roof", name: "옥상 비상구",
      desc: "찬 바람이 분다. 비상구 문에 마지막 자물쇠가 걸려 있다.",
      story: "마침내 옥상으로 통하는 계단에 도착했다.\n비상구 너머는 자유다. 마지막 자물쇠만 풀면 된다.",
      objects: [
        { id:"box", name:"금속 상자", puzzleId:"P_box", clue:"5",
          desc:"숫자가 새겨진 잠긴 금속 상자. 자릿수에 단서가 있다." },
        { id:"radio", name:"무전기", puzzleId:"P_radio", clue:"1",
          desc:"지직거리는 무전기. 암호 같은 신호가 흘러나온다." },
        { id:"board", name:"전광판", puzzleId:"P_board", clue:"3",
          desc:"비상구 위 전광판. 숫자가 깜빡이며 흐른다." },
      ],
      scene: () => `
        <defs>
          <linearGradient id="roofBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#0a1020"/><stop offset="0.6" stop-color="#0c1018"/><stop offset="1" stop-color="#06080c"/>
          </linearGradient>
          <radialGradient id="moon" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stop-color="#cdd6e6"/><stop offset="1" stop-color="#0a1020" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="900" height="520" fill="url(#roofBg)"/>
        <circle cx="150" cy="120" r="70" fill="url(#moon)" opacity="0.5"/>
        <circle cx="150" cy="120" r="42" fill="#d2dae8" opacity="0.85"/>
        <polygon points="0,410 900,410 900,520 0,520" fill="#0a0d12"/>
        <!-- 비상구 문 -->
        <g>
          <rect x="600" y="150" width="170" height="260" rx="6" fill="#141b22" stroke="#2a3848" stroke-width="5"/>
          <rect x="745" y="270" width="14" height="40" rx="4" fill="#3a4858"/>
          <rect x="640" y="300" width="40" height="46" rx="6" fill="#2a1010" stroke="#7a1c1c" stroke-width="3"/>
          <text x="660" y="332" text-anchor="middle" font-size="22">🔒</text>
        </g>
        ${hotspot("board", "전광판", 600, 95, 170, 50,
          `<rect x="600" y="100" width="170" height="42" rx="6" fill="#050a06" stroke="#1c5a2a" stroke-width="3"/>
           <text x="685" y="129" text-anchor="middle" font-family="monospace" font-size="20" fill="#39ff6a">1 3 6 10 ?</text>`)}
        ${hotspot("radio", "무전기", 70, 300, 130, 110,
          `<rect x="78" y="308" width="114" height="96" rx="10" fill="#1d2128" stroke="#3a4452" stroke-width="3"/>
           <rect x="92" y="322" width="60" height="26" rx="4" fill="#04140a"/>
           <circle cx="172" cy="335" r="10" fill="#2a3340" stroke="#566" stroke-width="2"/>
           <line x1="160" y1="300" x2="178" y2="270" stroke="#566" stroke-width="3"/>
           <circle cx="102" cy="382" r="7" fill="#2a3340"/><circle cx="126" cy="382" r="7" fill="#2a3340"/><circle cx="150" cy="382" r="7" fill="#2a3340"/>`)}
        ${hotspot("box", "금속 상자", 330, 300, 150, 110,
          `<rect x="338" y="320" width="134" height="84" rx="6" fill="#2a3038" stroke="#444f5e" stroke-width="3"/>
           <rect x="338" y="314" width="134" height="16" rx="4" fill="#333b45"/>
           <rect x="392" y="326" width="26" height="20" rx="3" fill="#11151a"/>
           <text x="405" y="378" text-anchor="middle" font-family="monospace" font-size="13" fill="#9aa3b5">123456789</text>`)}
      `,
    },
  ];

  const SHOOTER_STORY = [
    "문이 열리자 어둠 속에서 거대한 형체들이 다가온다!\n마우스로 조준해 처치하라.",
    "더 깊은 곳의 그림자가 깨어났다.\n침착하게 겨냥하라.",
    "마지막 무리다. 비상구가 코앞이다!",
  ];

  const INTRO =
    "20XX년, 폐쇄된 요양원.\n실종 사건을 취재하러 들어온 당신은\n정신을 잃었다가 이곳에서 깨어났다.\n\n탈출구는 옥상 비상구. 4개의 방을 지나야 한다.\n각 방의 물건을 조사해 '사고력' 퍼즐을 풀고\n단서 숫자로 자물쇠를 열어라.";

  const ENDING =
    "비상구 문이 굉음과 함께 열린다.\n차가운 새벽 공기가 폐 속으로 밀려든다.\n뒤돌아보니, 어둠 속 형체들은 문턱을 넘지 못한 채 멈춰 있었다.\n\n당신은 살아남았다. 그러나 요양원의 진실은\n여전히 그 안에 잠겨 있다…";

  window.GameData = { SCORING, SHOOTER, PUZZLES, ROOMS, SHOOTER_STORY, INTRO, ENDING };
})();

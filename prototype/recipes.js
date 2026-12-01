/* 레시피: 버튼 하나로 실행되는 AI 작업 묶음.
   프로토타입에서는 실제 AI 대신 지식창고 문장과 템플릿으로 초안을 만듭니다.
   실제 개발 시 generate()를 Claude API 호출로 바꿉니다. */
(function () {
  const KB = () => KK.state.kb.filter(k => k.status === '검수 완료');
  function find(words) {
    const hit = KB().map(k => ({ k, n: k.tags.filter(t => words.some(w => w.includes(t) || t.includes(w))).length }))
      .filter(x => x.n > 0).sort((a, b) => b.n - a.n).map(x => x.k);
    return hit.length ? hit : KB().filter(k => k.grade !== 'C').slice(0, 2);
  }
  const words = s => s.split(/[\s,·]+/).filter(Boolean);
  const tone = {
    '따뜻하게': { open: '오늘 밤도 수고 많았어요.', end: '천천히, 오늘 하나만 해 봐요.' },
    '전문적으로': { open: '수면 습관은 작은 행동의 반복으로 바뀝니다.', end: '근거가 있는 습관부터 차근차근 시작하세요.' },
    '유쾌하게': { open: '이불 밖은 위험하다고요? 그 마음 알아요.', end: '내일 아침의 나에게 작은 선물을 보내 봐요.' }
  };

  KK.RECIPES = [
    { id: 'five', role: 'marketer', mvp: 1, icon: '✍', title: '하나로 다섯 채널', desc: '주제 하나로 블로그·인스타·카드뉴스·숏폼·카카오 글을 한 번에',
      fields: [
        { k: 'topic', label: '어떤 주제로 쓸까요?', opts: ['겨울 아침에 일어나기 힘들 때', '잠들기 전 스마트폰', '시험 기간 수면 관리', '열대야 숙면 환경'] },
        { k: 'who', label: '누구에게 말할까요?', opts: ['20~30대 직장인', '수험생과 학부모', '교대 근무자'] },
        { k: 'tone', label: '어떤 느낌으로?', opts: ['따뜻하게', '전문적으로', '유쾌하게'] }
      ],
      generate(v) {
        const src = find(words(v.topic)).slice(0, 3); const t = tone[v.tone];
        const tips = src.map(k => k.body.split('. ')[0].replace(/\.$/, '') + '.');
        const text =
`[블로그 글] ${v.topic}, 오늘부터 할 수 있는 ${tips.length}가지
${t.open} ${v.who}분들이 가장 많이 묻는 고민, "${v.topic}"에 대해 이야기해 볼게요.

${tips.map((x, i) => `${i + 1}. ${x}`).join('\n')}

모든 방법이 모두에게 같은 결과를 내지는 않아요. 3개월 넘게 잠들기 어렵다면 전문 진료를 함께 권해요.
${t.end}
(출처: ${src.map(k => k.source).join(' / ')})

[인스타 캡션]
${v.topic}? ${tips[0]} ${t.end}
#쿨쿨 #수면습관 #꿀잠루틴 #수면위생 #${v.who.replace(/[^가-힣]/g, '')}

[카드뉴스 문안 6장]
1장: ${v.topic}
2장: 혹시 나도? 체크해 보세요
3장: ${tips[0] ? tips[0].slice(0, 25) : '아침 햇빛 쬐기'}
4장: ${tips[1] ? tips[1].slice(0, 25) : '기상 시각 지키기'}
5장: 오늘 밤 하나만 해 봐요
6장: 7일 꿀잠 챌린지는 카카오톡에서

[30초 숏폼 대본]
(0~5초) 알람을 끄고 다시 눕는 장면. "또 5분만…"
(5~20초) ${tips.slice(0, 2).join(' ')}
(20~30초) "7일 꿀잠 챌린지, 프로필 링크에서 시작해요."

[카카오 메시지]
${v.topic}, 오늘은 이것 하나만 해 볼까요? ${tips[0]}`;
        return { text, sources: src };
      } },
    { id: 'cal', role: 'marketer', mvp: 1, icon: '📅', title: '월간 콘텐츠 캘린더', desc: '이번 달 날짜별 주제표',
      fields: [
        { k: 'month', label: '몇 월 캘린더인가요?', opts: ['2027년 1월', '2027년 2월', '2027년 3월'] },
        { k: 'prod', label: '함께 알릴 상품', opts: ['7일 꿀잠 챌린지', '4주 수면 습관 프로그램'] }
      ],
      generate(v) {
        const m = { '2027년 1월': ['1/5 새해 첫 주, 기상 시각부터 정해요', '1/12 겨울 아침 햇빛 대신 밝은 조명', '1/19 주말 늦잠, 1시간까지만', '1/26 설 연휴 전 리듬 지키기'],
          '2027년 2월': ['2/2 연휴 뒤 리듬 되찾기', '2/9 카페인, 오후 2시 이후엔 줄이기', '2/16 개학 전 수면 리듬', '2/23 침대는 잠만 자는 곳'],
          '2027년 3월': ['3/2 새 학기 아침 루틴', '3/9 봄철 낮잠은 20분', '3/19 세계 수면의 날, 3분 수면 체크 공개', '3/26 한 달 수면일기 돌아보기'] }[v.month];
        const text = `[${v.month} 콘텐츠 캘린더]\n` + m.map((x, i) => `${x}\n   채널: ${['인스타 카드뉴스', '블로그', '숏폼', '카카오 메시지'][i]} / 마지막에 "${v.prod}" 안내`).join('\n')
          + `\n\n매주 금요일: 이번 주 반응 좋은 글 다시 알리기`;
        return { text, sources: find(['기상', '카페인', '낮잠']).slice(0, 2) };
      } },
    { id: 'ad', role: 'marketer', mvp: 1, icon: '📣', title: '광고 문구 10종', desc: '비교 실험용 문구와 신호등',
      fields: [
        { k: 'prod', label: '어떤 상품인가요?', opts: ['7일 꿀잠 챌린지', '4주 수면 습관 프로그램'] },
        { k: 'ch', label: '어디에 쓰나요?', opts: ['인스타그램 광고', '네이버 검색 광고', '카카오 채널'] }
      ],
      generate(v) {
        const text = [
          `1. 잠들기 어려운 밤, ${v.prod}로 습관부터`, '2. 아침이 힘든 당신에게, 하루 1분 수면일기',
          '3. 수면 습관, 혼자 말고 같이 바꿔요', `4. ${v.prod}, 카카오톡에서 바로 시작`,
          '5. 오늘 밤 하나만 바꿔 보는 연습', '6. 기상 시각 하나로 시작하는 리듬 찾기',
          '7. 하루 만에 달라지는 아침, 시작해 볼까요?', '8. 내 수면 유형부터 알아보기, 3분이면 충분해요',
          '9. 커튼 열기부터 시작하는 겨울 아침 습관', '10. 다정하게, 꾸준하게. 쿨쿨 수면 코칭'
        ].join('\n') + `\n\n(채널: ${v.ch}. 7번처럼 노랑 신호가 나온 문구는 고르기 전에 확인하세요.)`;
        return { text, sources: find(['챌린지', '프로그램']).slice(0, 1) };
      } },
    { id: 'inq', role: 'marketer', mvp: 1, icon: '💬', title: '고객 문의 답변', desc: '지식창고 기반 답변 초안', link: '#inquiry' },
    { id: 'card', role: 'designer', mvp: 1, icon: '🖼', title: '카드뉴스 자동 배치', desc: '승인된 문안을 쿨쿨 템플릿에 배치',
      fields: [
        { k: 'topic', label: '어떤 주제의 카드뉴스인가요?', opts: ['겨울 아침에 일어나기 힘들 때', '잠들기 전 스마트폰', '열대야 숙면 환경'] },
        { k: 'theme', label: '색 테마', opts: ['밤하늘', '새벽', '포근한 크림'] }
      ],
      generate(v) {
        const src = find(words(v.topic)).slice(0, 2);
        const slides = [v.topic, '혹시 나도 그런가요?', src[0] ? src[0].body.split('. ')[0] : '', src[1] ? src[1].body.split('. ')[0] : '오늘 밤 하나만 해 봐요', '오늘 밤 하나만 해 봐요', '7일 꿀잠 챌린지는 카카오톡에서'];
        return { text: slides.map((s, i) => `${i + 1}장: ${s}`).join('\n'), sources: src, cards: { slides, theme: v.theme } };
      } },
    { id: 'detail', role: 'designer', mvp: 1, icon: '📄', title: '상세페이지 초안', desc: '구성·문구·이미지 가이드',
      fields: [{ k: 'prod', label: '어떤 상품인가요?', opts: ['4주 수면 습관 프로그램', '7일 꿀잠 챌린지'] }],
      generate(v) {
        const p = find([v.prod.includes('4주') ? '프로그램' : '챌린지'])[0];
        const text =
`[상세페이지 구성안: ${v.prod}]
1. 첫 화면: "잠들기 어려운 밤, 혼자 고민하지 마세요"  (이미지: 새벽 창가, 따뜻한 조명)
2. 이런 분께: 아침이 힘든 분 / 잠들기까지 오래 걸리는 분 / 생활 리듬이 흔들린 분
3. 어떻게 진행되나요: ${p.body}
4. 근거: 생활습관 중심의 수면 관리 방법을 전문가 검수 자료로 안내해요 (치료가 아닌 코칭)
5. 이용 방법: 카카오톡 채널 추가 → 3분 수면 체크 → 시작
6. 자주 묻는 질문: 환불, 진행 방식, 진료가 필요한 경우
7. 안내 문구: 3개월 이상 잠들기 어렵거나 낮 시간 생활이 힘들다면 전문 진료를 권해요.`;
        return { text, sources: [p] };
      } },
    { id: 'meet', role: 'planner', mvp: 1, icon: '🎙', title: '회의록 정리', desc: '녹음 파일 → 요약·결정·할 일', file: true,
      fields: [{ k: 'meet', label: '어떤 회의였나요?', opts: ['주간 회의', '신상품 회의', '외부 미팅'] }],
      generate(v) {
        const text =
`[${v.meet} 회의록] (예시 녹음 내용을 정리한 결과입니다)
요약: 1월 콘텐츠 방향과 세계 수면의 날 준비 일정을 논의했어요.

결정 사항
- 1월 주제는 "새해 기상 시각 정하기"로 한다
- 3월 19일 '3분 수면 체크' 공개를 목표로 문항 검수를 2월 중순까지 끝낸다

할 일
- 김하늘(마케터): 1월 캘린더 확정, 1월 9일까지
- 이다온(디자이너): 결과 카드 시안 3종, 1월 16일까지
- 박서준(기획자): 수면 전문가에게 문항 검수 요청, 1월 12일까지`;
        return { text, sources: [] };
      } },
    { id: 'report', role: 'planner', mvp: 1, icon: '📊', title: '주간 리포트', desc: '매출·유입·콘텐츠·문의 요약',
      fields: [{ k: 'week', label: '어느 주를 볼까요?', opts: ['12월 1주', '11월 4주'] }],
      generate(v) {
        const s = KK.STATS;
        const text =
`[${v.week} 주간 리포트] (예시 데이터)
콘텐츠: ${s.posts[3]}건 발행 (지난주 ${s.posts[2]}건)
아낀 시간: 약 ${s.hours[3]}시간
도달: ${s.reach.map(r => `${r.ch} ${r.v.toLocaleString()}`).join(', ')}
가장 반응 좋은 글: "${s.best.title}". ${s.best.why}
고객 문의: 12건 (환불 4, 아침 기상 5, 기타 3)

다음 주 제안
1. 아침 기상 문의가 많아요. "겨울 아침" 숏폼을 하나 더 만들어요.
2. 환불 문의가 늘었어요. 상세페이지 FAQ에 환불 안내를 위로 올려요.`;
        return { text, sources: [] };
      } }
  ];
})();

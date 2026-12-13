// ─────────────────────────────────────────────
// 매달 고치는 파일은 이것 하나입니다.
// 새 책은 목록 맨 위에 하나 추가하세요. month: '2027-02' 처럼 달만 적으면
//   · 그 달 1일 00:00에 '이달의 책'이 되고 (그 전에는 사이트에 안 보임 → 미리 넣어 둬도 됨)
//   · 그 달 마지막 날 23:59:59에 판매가 끝나 CASE CLOSED가 되고
//   · 다음 달 1일에 정답 공개일이 됩니다.
// 정답 문장은 여기 미리 넣지 마세요(누구나 이 파일을 볼 수 있음). 아임웹/정답_비공개.txt에 적어 두면
// 공개일 00:00에 내 컴퓨터의 예약 작업(아임웹/정답_공개하기.py)이 answer.text에 넣고 올립니다.
// ─────────────────────────────────────────────
const BOOKS = [
  {
    title: '서울',
    cover: 'images/seoul_cover.jpg',
    story: ['어느 비 오는 밤,', '치킨을 기다리던 남자는 노크 소리에 문을 열었습니다.', '문밖에 선 사람은 <span class="red">배달원이 아니었습니다.</span>'],
    facts: { 구성: 'A5 낱장 100장 · 6공 링 바인더', 사건: '연쇄살인 다섯 건', 인원: '1명 이상 (함께 추리 가능)', 시간: '약 3시간 (제한 없음)', 권장: '15세 이상' },
    rewards: [
      { name: '서울', price: '18,000원', items: ['A5 낱장 100장 (순서를 섞어 담음)', 'A5 6공 링 바인더 1개'] },
      { name: '서울 + 압정·실', price: '23,000원', rec: true, items: ['A5 낱장 100장 (순서를 섞어 담음)', 'A5 6공 링 바인더 1개', '압정 50개 (다섯 색)', '실 5색 (노랑·빨강·파랑·초록·하양, 색마다 5 m)'] },
    ],
    shipping: '3,000원',
    shipDate: '2027년 2월 22일',
    video: 'video/seoul.mp4?v=2',  // '이달의 책' 페이지 첫 영상 (없으면 공통 영상)
    link: 'https://www.wadiz.io/web/wcomingsoon/rwd/436703',  // '구매하기' 버튼이 가는 곳. 서울은 와디즈에서만 팜
    shop: 'https://handal.kr/shop_view?idx=23',  // 자사몰 상품 주소 (서울은 미리 만들어 둔 것, 팔지 않음)
    detail: 'seoul',                       // 자사몰 상품 페이지 상세정보 칸에 넣을 페이지 (pages/seoul.html)
    where: '와디즈',                       // 파는 곳 이름 (카운트다운에 '와디즈 오픈까지'로 나옴)
    openAt: '2026-12-22T16:00:00+09:00',  // 판매 시작 (카운트다운). 한국 시간 +09:00 그대로 두기
    closeAt: '2027-01-20T23:59:00+09:00', // 판매 마감 (와디즈 종료 1월 20일 오후 11:59)
    answer: { date: '2027년 4월 1일', text: '' },  // 정답은 매월 1일 공개
  },
];

// 문의 정보 (빈칸은 채워 주세요)
const CONTACT = { email: 'info@handal.kr', kakao: '@한달handal', kakaoLink: 'http://pf.kakao.com/_YxbBrX',
  returnApi: 'https://script.google.com/macros/s/AKfycbzL4miYalJXvB_nhbXRSFvVFD_m7dqhFGip1nBudLE40MBsTkf5hjly2vrNwrgSObV8/exec' }; // 반품 신청을 받는 구글시트 웹 앱 주소 (https://script.google.com/macros/s/.../exec). 비어 있으면 카카오톡으로 안내
CONTACT.notify = CONTACT.kakaoLink + '/friend'; // '다음 사건 알림 받기' 버튼 = 카카오톡 채널 친구 추가

// 할로윈 재오픈: 이 기간에만 books의 책들을 다시 팝니다 (그해 재고 남은 책 이름을 적기)
const EVENT = { name: '할로윈 재오픈', from: '2027-10-25T00:00:00+09:00', to: '2027-10-31T23:59:59+09:00', books: [] };

// ── 아래는 자동 계산 (고치지 않아도 됨) ──
(() => {
  const kst = (y, m, d) => new Date(Date.UTC(y, m - 1, d, -9)); // 한국 시간 y년 m월 d일 00:00
  for (const b of BOOKS) {
    b.answer ||= { text: '' };
    if (!b.month) continue;
    const [y, m] = b.month.split('-').map(Number);
    b.openAt ||= kst(y, m, 1).toISOString();
    b.closeAt ||= new Date(kst(y, m + 1, 1) - 1000).toISOString();
    const next = new Date(+kst(y, m + 1, 1) + 9 * 3600e3); // 한국 날짜로 읽기
    b.answer.date ||= `${next.getUTCFullYear()}년 ${next.getUTCMonth() + 1}월 1일`;
  }
  // 아직 시작하지 않은 달의 책은 숨김
  for (let i = BOOKS.length - 1; i >= 0; i--) if (BOOKS[i].month && Date.parse(BOOKS[i].openAt) > Date.now()) BOOKS.splice(i, 1);
  // 책 상태: 'open'(판매 중) · 'soon'(오픈 전) · 'event'(할로윈 재오픈 중) · 'closed'
  const evOn = Date.now() >= Date.parse(EVENT.from) && Date.now() <= Date.parse(EVENT.to);
  for (const b of BOOKS) {
    const now = Date.now(), open = Date.parse(b.openAt), close = Date.parse(b.closeAt);
    b.status = now < open ? 'soon' : !(now > close) ? 'open' : evOn && EVENT.books.includes(b.title) ? 'event' : 'closed';
  }
})();

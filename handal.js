// 한달 홈페이지 위젯.
// 아임웹 사이트 전체 HEAD 코드에 이 파일을 한 번 불러 두고,
// 페이지마다 "코드" 위젯 HTML 칸에 한 줄만 넣으면 그 페이지가 나옵니다.
//   <div id="handal" data-page="home"></div>
// data-page: home(홈) · book(이달의 책) · how(읽는 법) · answer(정답) · contact(문의)
// 글·사진·영상은 모두 깃허브에 있어서, 바꿀 때 아임웹은 건드리지 않아도 됩니다.
(() => {
  // 아임웹 메뉴 주소. 아임웹에서 메뉴 주소를 다르게 정했으면 여기만 고칩니다.
  const LINKS = { home: '/', book: '/book', how: '/how', answer: '/answer', contact: '/contact' };
  if (window.__handalOn) return; // 두 번 불려도 한 번만 동작
  window.__handalOn = true;
  const BASE = window.__handalBase = document.currentScript.src.replace(/[^/]*$/, '');

  // 구글시트 웹 앱에 보내고 답을 받음 (문의·정답 페이지). 구글이 오류 화면을 주거나 연결이 끊기면 영어 오류 대신 한국어로 (2026-12-22)
  window.handalPost = async body => {
    try { return JSON.parse(await (await fetch(CONTACT.returnApi, { method: 'POST', body: JSON.stringify(body) })).text()); }
    catch (e) { throw new Error('지금 잠시 연결이 되지 않습니다. 조금 뒤 다시 눌러 주세요.'); }
  };

  // 아임웹이 위젯을 화면에 그릴 때까지 기다렸다가 시작.
  // PC 위젯과 모바일 위젯이 한 페이지에 함께 있어도 각각 채웁니다.
  // 아임웹 PC 위젯은 격리된 상자(shadow root) 안에 그려져서, 그 안까지 찾아봅니다.
  // 찾은 자리(아임웹 div)마다 우리만의 격리된 상자를 하나 더 만들어 그 안에 그립니다.
  // 그래야 아임웹 모바일 위젯처럼 상자 밖에 있어도 아임웹 CSS가 폭·글자·메뉴를 건드리지 못합니다.
  const watched = new WeakSet();
  const mount = outer => {
    outer.dataset.ready = '1';
    const sr = outer.shadowRoot || outer.attachShadow({ mode: 'open' });
    const inner = document.createElement('div');
    inner.id = 'handal'; inner.dataset.page = outer.dataset.page || 'home'; inner.dataset.ready = '1';
    sr.append(inner);
    start(inner, outer);
  };
  const scan = node => {
    node.querySelectorAll('#handal:not([data-ready])').forEach(mount);
    node.querySelectorAll('*').forEach(el => {
      const sr = el.shadowRoot;
      if (!sr) return;
      if (!watched.has(sr)) { watched.add(sr); new MutationObserver(find).observe(sr, { childList: true, subtree: true }); }
      scan(sr);
    });
  };
  let queued = false;
  const find = () => { if (!queued) { queued = true; setTimeout(() => { queued = false; scanAll(document); }, 50); } };

  // 글꼴·모양·책 정보는 한 번만 받음
  const add = (tag, attrs) => new Promise(ok => {
    const el = Object.assign(document.createElement(tag), attrs);
    el.onload = ok; el.onerror = ok;
    document.head.appendChild(el);
  });
  let shared;
  const CSS = BASE + 'assets/site.css?v=36';
  const loadShared = () => shared ||= Promise.all([
    void add('link', { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,400;1,500&family=Noto+Sans+KR:wght@400;500&family=Noto+Serif+KR:wght@400;600;700&display=swap' }),
    add('script', { src: BASE + 'assets/books.js?v=' + Date.now() }), // 매달 바뀌니 늘 새로 받음
    add('script', { src: BASE + 'assets/policy.js?v=' + Date.now() }), // 취소·교환·환불 정책
    add('script', { src: BASE + 'assets/faq.js?v=' + Date.now() }), // 자주 묻는 질문 (문의 페이지·검색)
  ]);
  // 휴대폰: 아임웹 카카오 '문의' 버튼은 글자를 빼고 말풍선만 (구매 버튼을 가려서). 구매 막대가 있는 페이지에선 그 위로
  document.head.append(Object.assign(document.createElement('style'), { textContent: '@media(max-width:900px){#kakao-talk-channel-chat-button{width:48px!important;height:48px!important;overflow:hidden!important;border-radius:50%!important;background:#FFE900!important}'
    + '#kakao-talk-channel-chat-button img{width:84px!important;height:48px!important;max-width:none!important;clip-path:inset(0 47px 0 10px)}.hd-buybar #kakao-talk-channel-chat-button{bottom:84px!important}.hd-buybar body{padding-bottom:70px}}' }));
  // 자사몰 상품 페이지(shop_view?idx=…): books.js에서 link가 이 상품인 책을 찾아
  // 아임웹 상세정보 칸(PC·모바일)을 그 책의 detail 페이지로 바꿔 채움. 아임웹 칸에 쓴 글은 가려짐
  // 주소 모양 셋을 모두 알아봄: /shop_view?idx=23 · /shop_view/?idx=23 (검색 대표 주소) · /shop_view/23 (사이트맵)
  const at = location.pathname.match(/^\/shop_view(?:\/(\d+))?\/?$/);
  const idx = at && (at[1] || new URLSearchParams(location.search).get('idx'));
  let sellAt; // 이 책을 파는 곳이 아임웹이 아닐 때 그 주소 (books.js의 link)
  const shop = () => idx && loadShared().then(() => {
    const book = typeof BOOKS !== 'undefined' && BOOKS.find(b => b.detail && new URL(b.shop || b.link, location.href).searchParams.get('idx') === idx);
    if (!book) return;
    if (new URL(book.link, location.href).host !== location.host) sellAt = book.link;
    document.querySelectorAll('.shop_view_body').forEach(body => {
      if (!body.children.length || body.querySelector('#handal')) return; // 아임웹이 아직 안 채웠거나 이미 넣음
      body.replaceChildren(Object.assign(document.createElement('div'), { id: 'handal' }));
      body.firstChild.dataset.page = book.detail;
      mount(body.firstChild);
    });
  });
  // link가 다른 곳(와디즈)이면 아임웹 구매하기·장바구니도 그리로 보냄. link를 이 쇼핑몰로 바꾸면 아임웹 결제로 돌아옴 (2027-01-01: 여기서 따로 결제한 주문이 생겨서)
  if (idx) document.addEventListener('click', e => {
    if (!sellAt || !e.target.closest('.buy_btns .buy, .buy_btns .cart, .buy_btns .defualt-cart')) return; // defualt: 아임웹 오타 그대로
    e.preventDefault(); e.stopImmediatePropagation();
    location.href = sellAt;
  }, true);
  if (idx) add('link', { rel: 'stylesheet', href: BASE + 'assets/shop.css?v=' + Date.now() }); // 상품 페이지 위쪽(아임웹 부분) 모양
  // 구매평·Q&A가 0개면 탭과 칸을 숨김 (빈 칸이 오히려 손해). 하나라도 생기면 저절로 다시 보임
  const hideEmpty = () => { for (const k of ['review', 'qna']) {
    const tabs = [...document.querySelectorAll(`li[class*=prod_tab] a[href="#prod_detail_${k}"]`)];
    if (!tabs.length || tabs.some(a => /[1-9]/.test(a.textContent))) continue;
    tabs.forEach(a => a.closest('li').style.display = 'none');
    document.querySelectorAll(`.detail_${k}_wrap, .detail_${k}_wrap_mobile`).forEach(e => e.style.display = 'none');
  } };
  if (idx) { hideEmpty(); setTimeout(hideEmpty, 1500); }
  const pay = () => {
    if (location.pathname !== '/shop_payment/' && location.pathname !== '/shop_payment') return;
    const terms = document.querySelector('#terms-content');
    if (!terms || terms.previousElementSibling?.matches('#handal')) return; // 아직 안 그려졌거나 이미 넣음
    const box = Object.assign(document.createElement('div'), { id: 'handal' });
    box.dataset.page = 'checkout';
    terms.before(box); mount(box);
  };
  // 우리 페이지가 아닌 곳(상품·장바구니·결제·로그인 등)에도 맨 위에 한달 메뉴를 붙임
  if (!/\.html$/.test(location.pathname) && !Object.values(LINKS).includes(location.pathname.replace(/\/$/, '') || '/') && document.body) {
    const bar = Object.assign(document.createElement('div'), { id: 'handal' });
    bar.dataset.page = 'bar';
    document.body.prepend(bar); mount(bar);
    document.head.append(Object.assign(document.createElement('style'), { textContent: '#doz_header_wrap{display:none!important}' })); // 아임웹 기본 머리 메뉴는 숨김
    add('link', { rel: 'stylesheet', href: BASE + 'assets/member.css?v=' + Date.now() }); // 로그인·회원가입 화면 모양
    if (!/shop_view|login|site_join|find_/.test(location.pathname)) darkMypage(); // 주문서(shop_payment)도 흰 칸을 어둡게
    else if (/login|site_join|find_/.test(location.pathname)) { // 아임웹이 노란 버튼 글씨를 흰색(!important)으로 직접 넣어서 검정으로 되돌림
      const ink = () => document.querySelectorAll('.widget.login .btn-primary, .widget.login .btn-kakao').forEach(b => b.style.getPropertyValue('color') !== 'rgb(18, 18, 18)' && b.style.setProperty('color', '#121212', 'important'));
      new MutationObserver(ink).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] }); ink();
    } // 마이페이지·장바구니·재입고 알림 등 아임웹 화면
  }
  // 결제 뒤 첫 화면(주문 완료 등): 구글시트에 '지금 주문 확인해'라고 알림 → 결제 완료·입금 안내 알림톡이 5분을 기다리지 않고 바로 감 (한달알림.js orderPing_)
  // 결제 화면(/shop_payment)에 들어오면 표시를 해 두고, 그 뒤 다른 주소의 첫 화면에서 한 번 보냄 → 아임웹 주문 완료 주소 이름과 상관없이 동작
  // 보내는 것은 action 하나뿐(개인정보 없음). 시트가 아임웹에 다시 물어보고 보냄. 결제를 그만두고 나가도 '확인'만 한 번 할 뿐
  // 12초 뒤 한 번 더: 아임웹 결제 상태가 늦게 바뀔 때 대비. 그래도 놓치면 5분 자동 실행이 보냄
  const paying = /^\/shop_payment\/?$/.test(location.pathname);
  try {
    if (paying) sessionStorage.setItem('hd-paying', '1');
    else if (sessionStorage.getItem('hd-paying')) {
      sessionStorage.removeItem('hd-paying');
      loadShared().then(() => {
        const api = typeof CONTACT !== 'undefined' && CONTACT.returnApi;
        const go = () => api && navigator.sendBeacon(api, JSON.stringify({ action: 'orderping' }));
        go(); setTimeout(go, 12000);
      });
    }
  } catch (e) {} // 사생활 보호 모드 등에서 저장소가 막혀도 페이지는 그대로
  const scanAll = node => { scan(node); shop(); pay(); };
  scanAll(document);
  new MutationObserver(find).observe(document.documentElement, { childList: true, subtree: true });

// ── 사이트 검색 (머리 메뉴 돋보기) ──
// 다섯 페이지의 글, 책 소개, 자주 묻는 질문(assets/faq.js), 환불 정책(assets/policy.js)을 한 번에 찾음.
// 새 글을 넣어도 따로 할 일 없음: 검색창을 열 때 그때그때 읽어 옴.
function search(root, head, page, link) {
  const NAMES = { home: '홈', book: '이달의 책', how: '읽는 법', answer: '정답', contact: '문의' };
  const parse = h => { const d = new DOMParser().parseFromString(h, 'text/html'); d.querySelectorAll('script,style').forEach(e => e.remove()); return d.body; };
  const txt = h => parse(h).textContent.replace(/\s+/g, ' ').trim();
  const BASE = window.__handalBase;
  let docs;
  const load = () => docs ||= Promise.all(Object.keys(NAMES).map(p => fetch(BASE + 'pages/' + p + '.html').then(r => r.text())
      .then(h => [...parse(h).querySelectorAll('h1,h2,h3,h4,p,li,.ko')].map(e => e.textContent.replace(/\s+/g, ' ').trim())
        .filter(t => t.length > 1).map(t => ({ kind: NAMES[p], title: NAMES[p] + ' 페이지', text: t, href: link(p) })))))
    .then(pages => {
      const seen = new Set();
      return [
        ...BOOKS.map((b, i) => ({ kind: '책', title: '「' + b.title + '」', text: [b.story.join(' '), ...Object.values(b.facts)].join(' · '),
          href: link(b === BOOKS[0] && b.status !== 'closed' ? 'book' : 'answer#case-' + (BOOKS.length - i)) })), // 정답 문장은 넣지 않음
        ...FAQS().flatMap(([, list]) => list.map(([q, a]) => ({ kind: '자주 묻는 질문', title: q, text: txt(a), href: link('contact#faq'), q }))),
        ...POLICY().map(([t, c]) => ({ kind: '환불 정책', title: t, text: txt(c), href: link('contact#refund') })),
        ...pages.flat(),
      ].filter(d => !seen.has(d.href + d.text) && seen.add(d.href + d.text));
    });
  const box = document.createElement('div');
  box.className = 'hd-search'; box.hidden = true;
  box.innerHTML = `<div class="hd-s-in"><div class="hd-s-bar"><input type="search" placeholder="무엇이 궁금하세요? (예: 배송, 정답, 환불)" aria-label="사이트 검색">`
    + `<button class="hd-s-x" aria-label="검색 닫기">닫기</button></div><div class="hd-s-list" aria-live="polite"></div></div>`;
  root.append(box);
  const input = box.querySelector('input'), list = box.querySelector('.hd-s-list');
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const norm = s => s.toLowerCase().replace(/\s+/g, '');
  const draw = async () => {
    const terms = input.value.trim().split(/\s+/).map(norm).filter(Boolean);
    if (!terms.length) return list.innerHTML = '';
    const all = await load();
    if (input.value.trim().split(/\s+/).map(norm).filter(Boolean).join() !== terms.join()) return; // 그사이 글자가 바뀜
    const hits = all.filter(d => terms.every(t => norm(d.title + d.text).includes(t)))
      .sort((a, b) => terms.some(t => norm(b.title).includes(t)) - terms.some(t => norm(a.title).includes(t))).slice(0, 30);
    // 찾은 말 앞뒤로 조금만 보여 주고, 찾은 말은 표시함 (띄어쓰기가 달라도 찾음)
    const re = new RegExp(terms.map(t => [...t].map(c => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s*')).join('|'), 'gi');
    const mark = s => esc(s).replace(re, m => `<mark>${m}</mark>`);
    const cut = s => { re.lastIndex = 0; const i = Math.max(0, (s.search(re) || 0) - 30); return (i ? '…' : '') + s.slice(i, i + 110) + (s.length > i + 110 ? '…' : ''); };
    list.innerHTML = hits.length ? hits.map((d, i) => `<a href="${d.href}" data-i="${i}"><small>${d.kind}</small><b>${mark(d.title)}</b><span>${mark(cut(d.text))}</span></a>`).join('')
      : `<p class="hd-s-none">찾는 내용이 없습니다.<br><a href="${CONTACT.kakaoLink}" target="_blank" rel="noopener">카카오톡 채널로 물어보기 →</a></p>`;
    list.onclick = e => {
      const a = e.target.closest('[data-i]'); if (!a) return;
      const d = hits[a.dataset.i];
      if (d.q) sessionStorage.setItem('hd-q', d.q);
      const to = new URL(a.href, location.href);
      if (to.pathname === location.pathname) { e.preventDefault(); location.hash = to.hash; location.reload(); } // 같은 페이지면 다시 열어 그 칸을 보여 줌
    };
  };
  let timer;
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(draw, 150); });
  const open = on => { box.hidden = !on; document.documentElement.style.overflow = on ? 'hidden' : ''; if (on) { head.classList.remove('open'); input.focus(); load(); } };
  head.querySelector('.hd-find').addEventListener('click', e => { e.preventDefault(); open(true); });
  box.querySelector('.hd-s-x').addEventListener('click', () => open(false));
  box.addEventListener('click', e => e.target === box && open(false));
  addEventListener('keydown', e => e.key === 'Escape' && !box.hidden && open(false));
}

async function start(root, outer) {
  const page = root.dataset.page || 'home';
  // 내 컴퓨터 미리보기(…/book.html)에서는 .html 파일끼리 잇습니다
  const local = /\.html$/.test(location.pathname);
  const link = n => { const [name, hash] = n.split('#'); // 'contact#refund'처럼 칸 이름을 붙일 수 있음
    return (local ? (name === 'home' ? 'index' : name) + '.html' : LINKS[name]) + (hash ? '#' + hash : ''); };
  const abs = u => /^(https?:|data:|\/|#|mailto:|tel:)/.test(u) ? u : BASE + u;

  // 모양(CSS)은 우리 상자 안에 넣어야 들음
  const boxCss = new Promise(ok => root.getRootNode().prepend(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: CSS, onload: ok, onerror: ok })));
  const htmlP = fetch(BASE + 'pages/' + page + '.html?v=' + Date.now()).then(r => r.text()); // 기다리는 동안 같이 받음
  await Promise.all([loadShared(), boxCss]);
  const html = await htmlP;

  // 사진·영상 주소를 깃허브 주소로 바꿔 넣고, 페이지 안의 글 채우기 코드를 실행
  root.innerHTML = html.replace(/(src)="(?!\$)([^"]+)"/g, (m, a, u) => `${a}="${abs(u)}"`);
  // 글 채우기 코드는 이 위젯 안의 칸(id)만 보게 함 (PC·모바일 위젯이 같은 id를 가져서)
  const n = (window.__handal ||= []).push(root) - 1;
  root.querySelectorAll('.policy').forEach(drawPolicy); // 정책 칸 (assets/policy.js)
  const vars = [...root.querySelectorAll('[id]')].map(el => el.id).filter(id => /^[a-zA-Z_]\w*$/.test(id))
    .map(id => `const ${id} = __r.querySelector('#${id}');`).join('');
  root.querySelectorAll('script').forEach(old => {
    const s = document.createElement('script');
    s.textContent = `((__r) => {${vars}\n${old.textContent}\n})(window.__handal[${n}]);`;
    old.replaceWith(s);
  });
  root.querySelectorAll('img[src], source[src]').forEach(el => el.setAttribute('src', abs(el.getAttribute('src'))));
  root.querySelectorAll('a[href^="@"]').forEach(a => a.href = link(a.getAttribute('href').slice(1)));
  // 영상: 첫 장면 사진(포스터)을 먼저 보여 주고, 휴대폰에는 가벼운 영상(.m.mp4)을 줌. 없으면 원래 영상으로
  const phone = matchMedia('(max-width:900px)').matches;
  root.querySelectorAll('video').forEach(v => {
    const s = v.querySelector('source'), u = s.getAttribute('src');
    if (/\/video\/[^/?]+\.mp4/.test(u)) { v.poster = u.replace(/\.mp4.*/, '.jpg'); if (phone) s.src = u.replace('.mp4', '.m.mp4'); }
    s.addEventListener('error', () => { if (s.src.includes('.m.mp4')) { s.src = u; v.load(); } else v.remove(); });
    v.load();
  });

  // 남은 기간 시계: class="countdown" 칸마다. 날짜는 books.js 맨 위 책의 openAt(시작)·closeAt(마감)
  const book = BOOKS[0], ms = s => s ? new Date(s).getTime() : NaN;
  const kst = t => {                                     // 한국 시간으로 '12월 22일 오후 4시' (분이 있으면 '4시 30분')
    const k = new Date(t + 9 * 3600e3), h = k.getUTCHours(), m = k.getUTCMinutes();
    return `${k.getUTCMonth() + 1}월 ${k.getUTCDate()}일 ${h < 12 ? '오전' : '오후'} ${h % 12 || 12}시${m ? ` ${m}분` : ''}`;
  };
  const pad = n => String(n).padStart(2, '0');
  root.querySelectorAll('.countdown').forEach(el => {
    const ev = 'event' in el.dataset;
    const open = ms(ev ? EVENT.from : book.openAt), close = ms(ev ? EVENT.to : book.closeAt);
    if (isNaN(open) && isNaN(close)) return el.remove();
    const tick = () => {
      const now = Date.now();
      const [label, to] = now < open ? [ev ? `${EVENT.name} 오픈까지` : book.where ? `${book.where} 오픈까지` : '판매 시작까지', open] : now < close ? [ev ? `${EVENT.name} 마감까지` : '구매 마감까지', close] : [];
      if (!to) {
        const nx = new Date(close + 9 * 3600e3); // 마감 다음 달 1일 = 다음 사건 여는 날
        el.innerHTML = `<span class="cd-label">${now >= close ? `CASE CLOSED · 판매가 끝났습니다<br>다음 사건은 ${(nx.getUTCMonth() + 1) % 12 + 1}월 1일에 열립니다` : '지금 구매할 수 있습니다'}</span>`;
        return;
      }
      const left = Math.max(0, Math.floor((to - now) / 1000)), d = Math.floor(left / 86400);
      el.innerHTML = `<span class="cd-label">${label}</span>`
        + `<span class="cd-time"><b>${d ? 'D<i class="cd-dash">-</i>' + d : 'D<i class="cd-dash">-</i>DAY'}</b>${pad(Math.floor(left % 86400 / 3600))}:${pad(Math.floor(left % 3600 / 60))}:${pad(left % 60)}</span>`
        + `<span class="cd-date">${kst(to)}${to === open ? ' 판매 시작' : ' 마감'}</span>`;
    };
    tick(); setInterval(tick, 1000);
  });

  // 머리 메뉴 (코르디아식): 가운데 로고(누르면 홈), 메뉴는 양쪽에 둘씩, 아래 선. 영상 위에 투명하게 얹힘
  const embed = !LINKS[page]; // 메뉴에 없는 페이지(상품 상세)는 아임웹 칸 안에 그대로 둠
  const a = (name, label) => `<a href="${link(name)}"${name === page ? ' class="here"' : ''}>${label}</a>`;
  // 로그인했는지: 아임웹이 쿠키(_imweb_login_state=Y)와 MEMBER_UID로 알려 줌
  const member = !!window.MEMBER_UID || /(^|;\s*)_imweb_login_state=Y/.test(document.cookie);
  const ICON = { me: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>',
    cart: '<svg viewBox="0 0 24 24"><path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>',
    find: '<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>' };
  const head = document.createElement('header');
  head.className = 'hd-head';
  head.innerHTML = `<div class="hd-bar">
      <nav class="hd-l">${a('book', '이달의 책')}${a('how', '읽는 법')}</nav>
      <a class="hd-logo" href="${link('home')}"><b>한달</b><small>HANDAL · ONE CASE A MONTH</small></a>
      <nav class="hd-r">${a('answer', '정답')}${a('contact', '문의')}${member ? '<a class="m-only" href="/shop_mypage">마이페이지</a><a class="m-only" href="/logout.cm">로그아웃</a>' : ''}</nav>
      <div class="hd-icons">
        ${member ? `<a href="/shop_mypage" aria-label="마이페이지">${ICON.me}</a><a href="/shop_cart" aria-label="장바구니">${ICON.cart}</a>`
                 : `<a href="/login?back_url=${encodeURIComponent(btoa(location.pathname))}" aria-label="로그인">${ICON.me}</a>`}
        <a href="#" class="hd-find" role="button" aria-label="검색">${ICON.find}</a>
      </div>
      <button class="hd-menu" aria-label="메뉴 열기"><i></i><i></i></button>
    </div>`;
  if (!embed || page === 'bar') root.prepend(head);
  if (page === 'bar') { // 메뉴가 화면 위에 떠 있으니 그 높이만큼 자리를 비워 둠
    head.style.transition = 'none'; root.style.transition = 'none'; // 늘 밝은 메뉴라 바뀌는 효과 없이 바로 보이게
    const fit = () => { outer.style.height = head.offsetHeight + 'px'; document.documentElement.style.setProperty('--hd-h', head.offsetHeight + 'px'); };
    fit(); new ResizeObserver(fit).observe(head);
  }
  head.querySelector('.hd-menu').addEventListener('click', e => { head.classList.toggle('open'); if (e.detail) e.currentTarget.blur(); });   // 마우스·손가락으로 누르면 네모 테두리가 안 남게 (키보드로 누를 때만 보임)
  search(root, head, page, link);
  // 조금만 내려도 메뉴를 밝은 바탕·검정 글씨로 바꿔 아래 칸과 뚜렷하게 나눔
  const hasHero = !!root.querySelector('.hero, .page-hero');
  const solid = () => head.classList.toggle('solid', !hasHero || scrollY > 10);
  solid(); addEventListener('scroll', solid, { passive: true });

  // ── 움직임 효과 ──
  // 줄마다 올라오게 <br> 기준으로 나눔
  root.querySelectorAll('.rise').forEach(el => {
    el.innerHTML = el.innerHTML.split(/<br\s*\/?>/i)
      .map((line, i) => `<span class="ln"><span style="transition-delay:${i * .12}s">${line}</span></span>`).join('');
  });
  root.querySelectorAll('.stagger').forEach(el => [...el.children].forEach((c, i) => c.style.setProperty('--i', i)));

  // 화면 아래 15% 지점에 닿으면 효과 시작 (한 번만)
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -15% 0px' });
  const heroCopy = root.querySelector('.hero-copy');
  const heroEls = [...root.querySelectorAll('.hero-copy > *, .hero-bottom')];
  root.querySelectorAll('.rise,.blur,.wipe,.draw,.draw-before,.up,.stagger').forEach(el => heroEls.includes(el) || io.observe(el));

  // 처음 열 때: 화면이 밝아지고 첫 화면 글씨가 차례로 올라옴
  requestAnimationFrame(() => {
    root.classList.add('loaded');
    heroEls.forEach((el, i) => setTimeout(() => el.classList.add('on'), 150 + i * 140));
  });

  // 깊이감(사진이 조금 느리게 움직임). '동작 줄이기' 설정에서는 끔
  // 아임웹 칸 폭을 넘어 화면 양옆 끝까지 채움 (아임웹 레이아웃이 늦게 자리 잡아도 계속 맞춤)
  const bleed = () => {
    // 아임웹은 창 폭에 따라 화면 전체를 줄이거나 키움(body zoom). 그만큼 나눠서 계산
    const z = outer.currentCSSZoom || 1;
    const w = document.documentElement.clientWidth / z;
    Object.assign(outer.style, { display: 'block', maxWidth: 'none', marginLeft: '0px', width: w + 'px' });
    outer.style.marginLeft = -outer.getBoundingClientRect().left / z + 'px';
    // 첫 화면은 아임웹 메뉴 높이만큼 줄여서 한 화면에 딱 맞게
    root.style.setProperty('--top', Math.max(0, outer.getBoundingClientRect().top + scrollY) / z + 'px');
  };
  if (!embed) bleed(), addEventListener('resize', bleed); !embed && outer.parentElement && new ResizeObserver(bleed).observe(outer.parentElement);

  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const speedEls = [...root.querySelectorAll('[data-speed]')];
  (function frame() {
    const vh = innerHeight;
    if (heroCopy) {
      const top = -heroCopy.parentElement.getBoundingClientRect().top;
      if (top > -vh && top < vh * 1.2) {
        heroCopy.style.transform = `translateY(${Math.max(0, top) * .35}px)`;
        heroCopy.style.opacity = Math.max(0, 1 - Math.max(0, top) / (vh * .6));
      }
    }
    speedEls.forEach(el => {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom > -200 && r.top < vh + 200) el.style.transform = `translate3d(0,${(r.top + r.height / 2 - vh / 2) * -el.dataset.speed}px,0)`;
    });
    requestAnimationFrame(frame);
  })();
}

  // 마이페이지: 아임웹이 밝은 색으로 그려서, 밝은 바탕은 어둡게·어두운 글씨는 밝게 바꿈 (선택자를 몰라도 되게 색으로 판단)
  function darkMypage() {
    const lum = (c, any) => { const m = c.match(/[\d.]+/g); if (!m || (!any && m[3] !== undefined && +m[3] < .5)) return -1; return (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) / 255; };
    const seen = new WeakSet();
    // 아임웹 새 마이페이지는 웹 컴포넌트(shadow DOM) 안에 그려져서 그 안까지 들어가 봄
    const all = (root, out = []) => { for (const el of root.querySelectorAll('*')) { out.push(el); if (el.shadowRoot) { watch(el.shadowRoot); all(el.shadowRoot, out); } } return out; };
    const fix = () => {
      for (const el of [document.body, ...all(document.body)]) {
        if (el !== document.body && el.closest('#handal, svg, .btn, button')) continue; // 우리 화면·아이콘·버튼은 그대로
        const cs = getComputedStyle(el), bg = lum(cs.backgroundColor), fg = lum(cs.color, true);
        if (bg > .85) el.style.setProperty('background-color', el === document.body || bg < .97 ? '#121212' : '#1B1A18', 'important');
        if (fg >= 0 && fg < .55) el.style.setProperty('color', '#F2EEE6', 'important');
        if (lum(cs.borderTopColor) > .8 || lum(cs.borderBottomColor) > .8) el.style.setProperty('border-color', '#3A3833', 'important');
      }
    };
    let t; const mo = new MutationObserver(() => { clearTimeout(t); t = setTimeout(fix, 150); });
    function watch(root) { if (seen.has(root)) return; seen.add(root); mo.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] }); }
    watch(document.body);
    fix();
  }
})();

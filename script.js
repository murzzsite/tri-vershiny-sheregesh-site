const LEAD_ENDPOINT = 'https://lead-relay.leestygpt.workers.dev/lead/TENHCHEUG7';
// Ссылка на бота: единственное место. После подключения @luxury_gesh_bot заменить на https://t.me/luxury_gesh_bot
const BOT_LINK = 'https://t.me/trip_wire_super_bot?start=2115d9bac381';
(() => {
  const root = document.documentElement;
  root.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const safe = fn => { try { fn(); } catch (e) { console.error(e); } };
  const go = el => scrollTo({ top: el.getBoundingClientRect().top + scrollY - 64, behavior: reduce ? 'auto' : 'smooth' });
  const fmt = n => Math.round(n).toLocaleString('ru-RU').replace(/ /g, ' ');

  // ссылка на бота
  $$('[data-bot]').forEach(a => { a.href = BOT_LINK; a.target = '_blank'; a.rel = 'noopener'; });

  // шапка
  const bar = $('#bar');
  const fb = () => bar.classList.toggle('show', scrollY > 20);
  addEventListener('scroll', fb, { passive: true }); fb();

  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const h = a.getAttribute('href'); if (h.length < 2) return;
    const t = $(h); if (!t) return;
    e.preventDefault(); go(t);
  }));

  // галереи домов
  safe(() => {
    $$('.house').forEach(h => {
      const main = $('.gal__main', h), btns = $$('.gal__th button', h);
      btns.forEach(b => b.addEventListener('click', () => {
        main.src = b.dataset.src; main.alt = b.dataset.alt;
        btns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      }));
    });
  });

  // данные для расчёта
  const HOUSES = {
    mustag: { name: 'Мустаг', max: 10, wd: 36000, we: 40000, ny: 70000 },
    utuya: { name: 'Утуя', max: 10, wd: 35000, we: 38000, ny: 70000 },
    medvezhonok: { name: 'Медвежонок', max: 8, wd: 23000, we: 25000, ny: 46000 }
  };
  const TARIFF = { wd: 'будни', we: 'выходные', ny: 'Новый год' };
  const st = { house: 'mustag', tariff: 'wd', guests: 10, nights: 3 };
  const fHouse = $('#fHouse'), fGuests = $('#fGuests'), fComment = $('#fComment');

  safe(() => {
    const gs = $('#guests'), gOut = $('#gOut'), nOut = $('#nOut');
    const calc = () => {
      const h = HOUSES[st.house];
      gs.max = h.max; if (st.guests > h.max) st.guests = h.max;
      gs.value = st.guests; gOut.textContent = st.guests; nOut.textContent = st.nights;
      const disc = st.nights >= 5 ? 0.95 : 1;
      const total = h[st.tariff] * st.nights * disc;
      $('#rPP').textContent = fmt(total / st.nights / st.guests);
      $('#rN').textContent = st.nights;
      $('#rNw').textContent = st.nights === 1 ? 'сутки' : 'суток';
      $('#rTot').textContent = fmt(total) + ' ₽';
      $('#rDisc').textContent = disc < 1 ? '(скидка 5% учтена)' : '';
    };
    const bindChips = (id, key) => $$('#' + id + ' .chip').forEach(c => c.addEventListener('click', () => {
      st[key] = c.dataset.v;
      $$('#' + id + ' .chip').forEach(x => x.setAttribute('aria-pressed', String(x === c)));
      if (key === 'house') st.guests = HOUSES[st.house].max;
      calc();
    }));
    bindChips('cHouse', 'house'); bindChips('cTariff', 'tariff');
    gs.addEventListener('input', () => { st.guests = +gs.value; calc(); });
    $('#nMinus').addEventListener('click', () => { st.nights = Math.max(1, st.nights - 1); calc(); });
    $('#nPlus').addEventListener('click', () => { st.nights = Math.min(14, st.nights + 1); calc(); });
    $('#calcGo').addEventListener('click', () => {
      const h = HOUSES[st.house];
      fHouse.value = h.name; fGuests.value = st.guests;
      fComment.value = 'Расчёт с сайта: ' + h.name + ', ' + TARIFF[st.tariff] + ', ' + st.guests + ' гостей, ' + st.nights + ' суток.';
    });
    calc();
  });

  // кнопки «Забронировать» в карточках домов
  $$('[data-pick]').forEach(a => a.addEventListener('click', () => { fHouse.value = HOUSES[a.dataset.pick].name; }));

  // форма
  const form = $('#leadForm');
  form && form.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]'), orig = btn.textContent, msg = $('#msg');
    const f = {}; new FormData(form).forEach((v, k) => { f[k] = String(v); });
    if (f._gotcha) return;
    msg.className = 'msg'; msg.textContent = '';
    if (!f.name.trim() || !f.contact.trim()) { msg.className = 'msg err'; msg.textContent = 'Укажите имя и телефон или Telegram.'; return; }
    if (!form.consent.checked) { msg.className = 'msg err'; msg.textContent = 'Отметьте согласие на обработку персональных данных.'; return; }
    const parts = ['Дом: ' + f.house];
    if (f.dates.trim()) parts.push('Даты: ' + f.dates.trim());
    if (f.guests) parts.push('Гостей: ' + f.guests);
    if (f.comment.trim()) parts.push(f.comment.trim());
    const payload = { name: f.name.trim(), phone: f.contact.trim(), comment: parts.join('. ') };
    btn.disabled = true; btn.textContent = 'Отправляем...';
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 8000);
    try {
      const r = await fetch(LEAD_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: ctrl.signal });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      msg.textContent = 'Заявка отправлена. Скоро свяжемся, чтобы подтвердить даты и стоимость.'; form.reset();
    } catch (err) {
      console.error(err);
      msg.className = 'msg err';
      msg.textContent = 'Заявка не отправилась: похоже, пропала связь. Проверьте интернет и нажмите «Отправить заявку» ещё раз.';
    } finally {
      clearTimeout(timer); btn.disabled = false; btn.textContent = orig;
    }
  });
})();

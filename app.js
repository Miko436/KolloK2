(() => {
  'use strict';
  const study = window.Study;
  const {sections, questions, state, questionById, sectionById} = study;
  const allIds = sections.map(s => s.id);
  const el = id => document.getElementById(id);
  const main = el('content');
  const dialog = el('dialog');
  const labels = {new:'Не пройдено', mastered:'Усвоено', error:'Ошибки'};
  const modes = {new:'Новые вопросы', errors:'Работа над ошибками', review:'Контрольный прогон',
    all:'Комплексная тренировка', selected:'Выборочная тренировка', single:'Один вопрос'};
  const statement = 'Определите верны или неверны утверждения и связь между ними';
  const paths = {
    pulse:'<path d="M2 12h5l3-7 4 14 3-7h5"/>',
    grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    layers:'<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
    book:'<path d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1Zm0 0v15"/>',
    bar:'<path d="M4 20h16M7 16v-5m5 5V5m5 11V8"/>',
    settings:'<circle cx="12" cy="12" r="3"/><path d="m9 3-.8 2.5L6 6.7l-2.5-.2L2 9l1.7 2v2L2 15l1.5 2.5 2.5-.2 2.2 1.2L9 21h6l.8-2.5 2.2-1.2 2.5.2L22 15l-1.7-2v-2L22 9l-1.5-2.5-2.5.2-2.2-1.2L15 3H9Z"/>',
    bolt:'<path d="m13 2-9 12h7l-1 8 10-12h-7l1-8Z"/>',
    shield:'<path d="M12 3 3.5 6v5c0 5 3.5 8.5 8.5 10 5-1.5 8.5-5 8.5-10V6L12 3ZM8.5 12h7"/>',
    muscle:'<path d="M3 16c3-6 7-10 13-13 2-1 6 3 5 5-3 6-7 10-13 13-2 1-6-3-5-5Zm3 1L17 6m-7 12 8-8"/>',
    network:'<circle cx="12" cy="12" r="3"/><circle cx="4" cy="5" r="2"/><circle cx="20" cy="5" r="2"/><circle cx="4" cy="19" r="2"/><circle cx="20" cy="19" r="2"/><path d="m6 7 4 3m4 0 4-3m-8 7-4 3m8-3 4 3"/>',
    check:'<path d="m5 12 4 4L19 6"/>', close:'<path d="m6 6 12 12M18 6 6 18"/>',
    circle:'<circle cx="12" cy="12" r="7"/>', play:'<path d="m8 5 12 7-12 7V5Z"/>',
    search:'<circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/>',
    chevron:'<path d="m6 9 6 6 6-6"/>', repeat:'<path d="M4 10V5m0 5h5m-5 0a8 8 0 1 1 1 7"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
    clock:'<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>'
  };
  const art = ['bolt','shield','muscle','network'];
  const themes = ['violet','rose','amber','teal'];
  const icon = (id, size=20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[id]}</svg>`;
  const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const plurals = new Intl.PluralRules('ru');
  const questionWord = n => ({one:'вопрос', few:'вопроса'})[plurals.select(n)] || 'вопросов';
  const count = n => `${n} ${questionWord(n)}`;
  const sectionPath = id => `/section/${id}`;
  const trainPath = key => `/training/${encodeURIComponent(key)}`;
  const href = path => `#${path}`;
  const graph = (value, label='Усвоение') => `<progress value="${value}" max="100" aria-label="${label}">${value}%</progress>`;
  const link = (path, title, type='secondary', symbol='') => `<a class="button ${type}" href="${href(path)}">${symbol ? icon(symbol,17) : ''}${title}</a>`;
  const button = (action, title, type='secondary', attrs='', symbol='') => `<button type="button" class="button ${type}" data-action="${action}" ${attrs}>${symbol ? icon(symbol,17) : ''}${title}</button>`;
  const badge = key => `<span class="badge ${key}">${icon(key==='mastered'?'check':key==='error'?'close':'circle',14)} ${labels[key]}</span>`;
  const sectionIcon = id => {
    const index = allIds.indexOf(id);
    return `<span class="module-icon ${themes[index]}">${icon(art[index],23)}</span>`;
  };
  const source = q => `№ ${q.number} в тесте · PDF, стр. ${q.page}`;
  const prompt = q => `${q.kind === 'statement' ? `<span class="statement">${statement}</span>` : ''}${escape(q.prompt)}`;
  const codeHelp = () => `<details class="code-help"><summary>Как читать коды В и Н</summary>
    <p>Первые две буквы обозначают верность утверждений (В — верно, Н — неверно). Третья буква показывает, есть ли причинная связь (В — есть, Н — нет).</p></details>`;
  const cards = new Map(sections.map(s => [s.id, study.selectedQuestions([s.id])]));
  const date = new Intl.DateTimeFormat('ru', {dateStyle:'short', timeStyle:'short'});
  let route = {view:'home'};
  let noticeTimer;
  let previousLocation;
  let catalog = {query:'', status:'', section:''};

  function readRoute() {
    const [view,id] = location.hash.slice(1).split('/').filter(Boolean);
    let decoded;
    try { decoded = decodeURIComponent(id || ''); } catch { return {view:'home'}; }
    if (view === 'section' && sectionById.has(decoded)) return {view,id:decoded};
    if (view === 'training' && Object.hasOwn(state.sessions, decoded)) return {view,id:decoded};
    if (view === 'stats' || view === 'catalog') return {view,id:sectionById.has(decoded) ? decoded : ''};
    return {view:'home'};
  }

  function go(path) {
    if (location.hash === href(path)) return;
    history.pushState(null, '', href(path));
    renderRoute();
  }

  function notice(message) {
    clearTimeout(noticeTimer);
    const target = el('notice');
    target.hidden = !message;
    target.textContent = message;
    if (message) noticeTimer = setTimeout(() => { target.hidden = true; }, 5000);
  }

  function chrome() {
    const progress = study.stats();
    const nav = (path,label,glyph,active) => `<a href="${href(path)}" ${active ? 'aria-current="page"' : ''}>${icon(glyph)}<span>${label}</span></a>`;
    const currentSection = route.view === 'section' ? route.id :
      route.view === 'training' && state.sessions[route.id].sections.length === 1 ? state.sessions[route.id].sections[0] : '';
    const brand = `<a class="brand" href="#/" aria-label="Практикум. Главная"><span class="brand-symbol">${icon('pulse',25)}</span>
      <span>Практикум<small>Нормальная физиология</small></span></a>`;
    el('rail').innerHTML = `${brand}<nav class="main-nav" aria-label="Основная навигация">
      ${nav('/','Обзор','grid',route.view==='home')}${nav('/sections','Разделы','layers',route.view==='section'||route.view==='sections')}
      ${nav('/catalog','Справочник','book',route.view==='catalog')}${nav('/stats','Статистика','bar',route.view==='stats')}
      </nav><div class="rail-section-list"><span>Тематические разделы</span>
      ${sections.map((s,i) => `<a href="#${sectionPath(s.id)}" ${currentSection===s.id ? 'aria-current="page"' : ''}><i class="${themes[i]}"></i>${s.title}</a>`).join('')}</div>
      <div class="rail-progress"><span>Усвоение базы</span><strong>${progress.percent}%</strong>${graph(progress.percent)}
      <small>${progress.mastered} из ${progress.total} вопросов</small></div>`;
    const trail = route.view === 'catalog' ? 'Справочник' : route.view === 'stats' ? 'Статистика' :
      route.view === 'training' ? 'Тренировка' : route.view === 'sections' || currentSection ? 'Разделы' : 'Обзор';
    el('topbar').innerHTML = `<div class="mobile-brand">${brand}</div><div class="trail"><span>Центральная нервная система</span><b> / </b>${trail}</div>
      ${button('settings','<span>Настройки</span>','quiet','aria-label="Настройки"','settings')}`;
  }

  function home(isSections = false) {
    const stats = study.stats();
    const resume = study.pending();
    return `<div class="page">
      ${isSections ? `<div class="page-heading"><h1>Тематические разделы</h1><p>${count(stats.total)} по теме «Центральная нервная система».</p></div>` : `
      <div class="overview-grid">
        <section class="hero" aria-labelledby="home-title">
          <div class="hero-content">
            <div class="eyebrow"><span></span> Тренажёр по нормальной физиологии</div>
            <h1 id="home-title">Нейрофизиология</h1>
            <p>Изучайте работу нервной системы, проверяйте знания и возвращайтесь к вопросам, в которых ошиблись.</p>
            <div class="actions">
              ${resume ? link(trainPath(resume[0]),'Продолжить тренировку','hero-primary','play') : button('start',stats.new?'Начать тренировку':'Начать контрольный прогон','hero-primary',stats.new?'data-mode="new"':'data-mode="all"','play')}
              ${link('/catalog','Справочник','hero-secondary','book')}
            </div>
          </div>
        </section>
        <section class="overview-progress surface" aria-labelledby="overview-title">
          <div class="overview-title"><h2 id="overview-title">Общий прогресс</h2><span class="mini-icon">${icon('bar',19)}</span></div>
          <div class="progress-score"><strong>${stats.percent}<span>%</span></strong><p>Усвоено ${stats.mastered} из ${stats.total}</p></div>
          ${graph(stats.percent)}
          <div class="progress-labels"><span><i class="neutral-dot"></i>Не пройдено <b>${stats.new}</b></span><span><i class="error-dot"></i>Ошибки <b>${stats.error}</b></span></div>
        </section>
      </div>`}
      <section class="modules">
        ${isSections ? '' : '<div class="section-heading"><h2>Тематические разделы</h2><span>4 раздела · '+count(stats.total)+'</span></div>'}
        <div class="module-grid">${sections.map(s => {
          const scoped = study.stats(cards.get(s.id));
          const active = study.pending([s.id]);
          const label = scoped.mastered === scoped.total ? 'Усвоен' : scoped.new === scoped.total ? 'Не начат' : 'В процессе';
          return `<article class="module-card surface">
            <div class="module-top">${sectionIcon(s.id)}<span class="module-state ${scoped.mastered===scoped.total?'completed':''}">${label}</span></div>
            <div class="module-copy"><h3><a href="#${sectionPath(s.id)}">${s.title}</a></h3><p>${s.description}</p></div>
            <div class="module-meter"><span>${count(scoped.total)}</span><strong>${scoped.percent}%</strong>${graph(scoped.percent)}</div>
            <div class="module-actions">${active ? link(trainPath(active[0]),'Продолжить','primary small') : link(sectionPath(s.id),'Открыть раздел','secondary small')}</div>
          </article>`;
        }).join('')}</div>
      </section>
      <section class="practice-strip surface"><div class="strip-icon">${icon('layers',24)}</div>
        <div><h2>Тренировка по нескольким разделам</h2><p>Пройдите все ${count(stats.total)} или выберите темы для повторения.</p></div>
        <div class="actions">${button('pick','Выбрать разделы')}${button('start','Вся база','primary','data-mode="all"')}</div>
      </section>
    </div>`;
  }

  function progressMetrics(stats) {
    return `<div class="metric-row">
      <div><span>Усвоено</span><strong>${stats.mastered}</strong></div>
      <div><span>Не пройдено</span><strong>${stats.new}</strong></div>
      <div><span>Ошибки</span><strong>${stats.error}</strong></div>
      <div><span>Точность ответов</span><strong>${stats.accuracy===null ? '—' : stats.accuracy+'%'}</strong></div>
    </div>`;
  }

  function sectionHome(id) {
    const s = sectionById.get(id);
    const stats = study.stats(cards.get(id));
    const active = study.pending([id]);
    const options = [
      ['new',stats.new,'Задания, на которые ещё не было ответа.','play'],
      ['errors',stats.error,'Повторяйте задания с последним неверным ответом.','repeat'],
      ['review',stats.total,'Все вопросы раздела. Результаты обновляют прогресс.','layers'],
    ];
    return `<div class="page">
      <section class="section-intro surface">
        <div class="section-heading-icon">${sectionIcon(id)}<div><div class="kicker">${count(stats.total)}</div><h1>${s.title}</h1></div></div>
        <p>${s.description}</p>
        <div class="section-meter"><span>Усвоено ${stats.mastered} из ${stats.total}</span><b>${stats.percent}%</b>${graph(stats.percent)}</div>
        ${progressMetrics(stats)}
        <div class="actions">${active ? link(trainPath(active[0]),'Продолжить тренировку','primary','play') : ''}
          ${link('/catalog/'+id,'Вопросы и ответы','secondary','book')}
          ${link('/stats/'+id,'Статистика раздела','secondary','bar')}</div>
      </section>
      <div class="section-heading"><h2>Режимы тренировки</h2></div>
      <div class="mode-grid">${options.map(([mode,n,description,glyph]) => {
        const key = study.sessionKey(mode,[id]);
        const pending = state.sessions[key] && state.sessions[key].cursor < state.sessions[key].items.length;
        return `<article class="mode-card surface"><span class="mini-icon">${icon(glyph)}</span><h3>${modes[mode]}</h3><p>${description}</p>
          <div class="mode-footer"><span>${pending ? 'Есть незавершённая сессия' : count(n)}</span>
          ${button('start',pending?'Продолжить':'Начать',mode==='new'?'primary':'secondary',`data-mode="${mode}" data-id="${id}" ${n||pending?'':'disabled'}`)}</div></article>`;
      }).join('')}</div>
    </div>`;
  }

  function statsPage(id) {
    const section = sectionById.get(id);
    const stats = study.stats(section ? cards.get(id) : questions);
    return `<div class="page">
      <div class="page-heading"><h1>Статистика</h1><p>${section ? section.title : 'Все тематические разделы'}</p></div>
      <div class="stats-tabs" aria-label="Тематический раздел">${[['','Все разделы'],...sections.map(s=>[s.id,s.title])].map(([value,label]) =>
        `<a href="#/stats${value?'/'+value:''}" ${value===id?'aria-current="page"':''}>${label}</a>`).join('')}</div>
      <section class="stats-panel surface">
        <div class="section-heading"><h2>Усвоение материала</h2><strong>${stats.percent}%</strong></div>
        ${graph(stats.percent)}
        <p>Усвоено ${stats.mastered} из ${stats.total} вопросов по последним ответам.</p>
        ${progressMetrics(stats)}
        <div class="attempt-metrics">
          <div><strong>${stats.right}</strong> верных ответов</div>
          <div><strong>${stats.wrong}</strong> неверных ответов</div>
          <div><strong>${stats.attempts}</strong> всего попыток</div>
        </div>
        <p class="muted">Точность показывает долю верных ответов за все попытки.</p>
        <div class="actions">
          ${link('/catalog'+(id?'/'+id:''),'Справочник и история','secondary','book')}
          ${button('start','Работа над ошибками','primary',`data-mode="errors" data-id="${id}" ${stats.error||study.pending(id?[id]:allIds)?.[1].mode==='errors'?'':'disabled'}`,'repeat')}
        </div>
      </section>
      ${section?'':`<section class="surface breakdown"><h2>По разделам</h2>${sections.map(s => {
        const totals=study.stats(cards.get(s.id));
        return `<a href="#/stats/${s.id}">${sectionIcon(s.id)}<span><b>${s.title}</b><small>Усвоено ${totals.mastered} из ${totals.total}</small></span><strong>${totals.percent}%</strong></a>`;
      }).join('')}</section>`}
      <section class="surface reset-panel"><div><h2>Сброс прогресса</h2><p>${section ? 'История и статусы вопросов этого раздела.' : 'История, статусы и тренировки по всей базе.'}</p></div>
        ${button('reset',section?'Сбросить раздел':'Сбросить весь прогресс','danger',`data-id="${id}"`)}</section>
    </div>`;
  }

  function catalogPage(id) {
    catalog.section = id;
    return `<div class="page catalog">
      <div class="page-heading"><h1>Справочник</h1><p>Вопросы, варианты и ключи из исходных тестов.</p></div>
      <div class="surface filters">
        <label class="search-field"><span class="sr-only">Поиск по вопросам и ответам</span>${icon('search')}<input id="query" type="search" placeholder="Поиск по вопросам и ответам" value="${escape(catalog.query)}"></label>
        <label>Раздел<select id="section-filter"><option value="">Все разделы</option>${sections.map(s=>`<option value="${s.id}" ${s.id===id?'selected':''}>${s.title}</option>`).join('')}</select></label>
        <label>Статус<select id="status-filter"><option value="">Все статусы</option>${Object.keys(labels).map(s=>`<option value="${s}" ${s===catalog.status?'selected':''}>${labels[s]}</option>`).join('')}</select></label>
      </div>
      <p class="catalog-count muted" id="catalog-count" role="status"></p><div id="catalog-results"></div>
    </div>`;
  }

  function renderCatalog() {
    const normalize = value => value.toLocaleLowerCase('ru').replace(/ё/g,'е');
    const words = normalize(catalog.query.trim()).split(/\s+/).filter(Boolean);
    const matches = questions.filter(q => {
      if (catalog.section && catalog.section !== q.section || catalog.status && catalog.status !== study.status(q)) return false;
      const searchable = normalize([q.prompt,...q.options.map(o=>o.text)].join(' '));
      return words.every(word => searchable.includes(word));
    });
    el('catalog-count').textContent = `Найдено: ${count(matches.length)}`;
    el('catalog-results').innerHTML = matches.length ? matches.map(q => {
      const section = sectionById.get(q.section);
      const attempts = state.history[q.id] || [];
      return `<details class="reference-card surface">
        <summary><span><span class="reference-meta">${section.title} · № ${q.number}</span><strong>${prompt(q)}</strong></span>
          <span class="reference-aside">${badge(study.status(q))}${icon('chevron',18)}</span></summary>
        <div class="reference-body">
          ${q.kind==='statement'?codeHelp():''}
          <ol class="reference-options">${q.options.map(o=>`<li data-option="${o.id}"><span>${escape(o.text)}</span>${o.id===q.correctId?'<strong class="answer-mark" hidden>Правильный ответ</strong>':''}</li>`).join('')}</ol>
          <div class="actions">${button('reveal','Показать правильный ответ','secondary','aria-pressed="false"')}
            ${button('single','Открыть в тренажёре','primary',`data-id="${q.id}"`,'play')}</div>
          <p class="source" title="${escape(section.source)}">${source(q)} · ${section.title}</p>
          <details class="history"><summary>История попыток · ${attempts.length}</summary>
            ${attempts.length?`<ol>${attempts.slice().reverse().map(a=>`<li><time datetime="${new Date(a.at).toISOString()}">${date.format(a.at)}</time>
              <span>${escape(q.options.find(o=>o.id===a.optionId).text)}</span>
              <strong class="${a.optionId===q.correctId?'good-text':'bad-text'}">${a.optionId===q.correctId?'Верно':'Неверно'}</strong></li>`).join('')}</ol>`:'<p>Попыток пока нет.</p>'}
          </details>
        </div></details>`;
    }).join('') : '<div class="surface empty"><h2>Вопросы не найдены</h2><p>Измените запрос или фильтры.</p></div>';
  }

  function trainingLayout() {
    return `<div class="training">
      <header class="session-bar" id="session-bar"></header>
      <div class="session-scroll" id="session-scroll">
        <div class="session-work">
          <article class="question surface" aria-labelledby="question-title">
            <div class="question-meta" id="question-meta"></div>
            <h1 id="question-title" tabindex="-1"></h1>
            <div id="session-code"></div>
            <div class="options" id="options" role="group" aria-label="Варианты ответа"></div>
            <footer class="question-actions">
              <div id="feedback" aria-live="polite"></div>
              <button type="button" id="next-question" class="button primary" data-action="next" disabled>Следующий вопрос</button>
            </footer>
          </article>
          <aside class="session-aside" id="session-aside"></aside>
        </div>
      </div>
    </div>`;
  }

  function currentItem() {
    const s = route.view === 'training' ? state.sessions[route.id] : null;
    return s?.items[s.cursor];
  }

  function renderQuestion() {
    const s = state.sessions[route.id];
    const current = currentItem();
    if (!current) return renderSummary();
    const q = questionById.get(current.id);
    const sect = sectionById.get(q.section);
    const answered = s.cursor + Number(current.answer!==null);
    const metas = `<span class="kicker">${sect.title}</span><span class="source" title="${escape(sect.source)}">${source(q)}</span>`;
    const renderedOptions = current.options.map((id,i) => {
      const choice = q.options.find(o=>o.id===id);
      return `<button type="button" class="option" data-action="answer" data-id="${id}" data-question="${q.id}">
        <span class="option-number">${i+1}</span><span>${escape(choice.text)}</span><span class="option-mark"></span></button>`;
    }).join('');
    el('session-bar').innerHTML = `<div><b>${modes[s.mode]}</b><span>Вопрос ${s.cursor+1} из ${s.items.length} · осталось ${s.items.length-answered}</span></div>
      ${link(s.sections.length===1 ? sectionPath(q.section) : '/','Выйти','quiet')}
      ${graph(Math.round(answered*100/s.items.length),'Прогресс тренировки')}`;
    el('question-meta').innerHTML = metas;
    el('question-title').innerHTML = prompt(q);
    el('options').innerHTML = renderedOptions;
    el('session-code').innerHTML = q.kind==='statement' ? codeHelp() : '';
    el('session-aside').innerHTML = `<section class="surface session-details"><h2>Текущая сессия</h2>
      <dl><div><dt>Режим</dt><dd>${modes[s.mode]}</dd></div><div><dt>Темы</dt><dd>${s.sections.map(id=>sectionById.get(id).title).join('<br>')}</dd></div></dl>
      <p><kbd>1</kbd>–<kbd>5</kbd> выбрать ответ<br><kbd>Enter</kbd> перейти дальше</p></section>`;
    paintAnswer();
  }

  function paintAnswer() {
    const s = state.sessions[route.id];
    const current = currentItem();
    const q = questionById.get(current.id);
    const answered = current.answer !== null;
    const correct = current.answer === q.correctId;
    for (const choice of el('options').children) {
      const isCorrect = answered && choice.dataset.id === q.correctId;
      const isWrong = answered && !correct && choice.dataset.id === current.answer;
      choice.classList.toggle('is-correct', isCorrect);
      choice.classList.toggle('is-wrong', isWrong);
      choice.setAttribute('aria-disabled', String(answered));
      choice.setAttribute('aria-pressed', String(choice.dataset.id === current.answer));
      choice.querySelector('.option-mark').innerHTML = isCorrect ? icon('check',19) : isWrong ? icon('close',19) : '';
      choice.querySelector('.option-mark').setAttribute('aria-label', isCorrect?'Правильный вариант':isWrong?'Неверный выбор':'');
    }
    const done = s.cursor + Number(answered);
    const progress = el('session-bar').querySelector('progress');
    progress.value = Math.round(done*100/s.items.length);
    el('session-bar').querySelector('div span').textContent = `Вопрос ${s.cursor+1} из ${s.items.length} · осталось ${s.items.length-done}`;
    const next = el('next-question');
    next.disabled = !answered;
    next.dataset.question = q.id;
    next.textContent = s.cursor+1 === s.items.length ? 'Завершить' : 'Следующий вопрос';
    el('feedback').innerHTML = `<div class="feedback ${answered?(correct?'good-text':'bad-text'):''}">${icon(answered?(correct?'check':'close'):'info',20)}
      <div><strong>${answered ? (correct?'Верно':'Неверно') : 'Выберите ответ'}</strong>
      <span>${answered ? (correct?'Вопрос усвоен':'Правильный вариант выделен') : 'Один вариант из пяти'}</span></div></div>`;
    if (study.storageIssue) notice('Браузер не смог сохранить прогресс.');
  }

  function renderSummary() {
    const s = state.sessions[route.id];
    const total = s.items.length;
    const right = s.items.filter(item=>item.answer === questionById.get(item.id).correctId).length;
    const errors = study.eligible('errors',s.sections);
    document.body.classList.remove('in-training');
    main.innerHTML = `<div class="page"><section class="surface summary-screen">
      <span class="module-icon violet">${icon('check',26)}</span><div class="kicker">${modes[s.mode]}</div>
      <h1>Тренировка завершена</h1><p>Верных ответов за эту сессию</p>
      <strong class="result-score">${right} <span>из ${total}</span></strong>
      ${graph(Math.round(right*100/total),'Точность за сессию')}
      <p>${errors.length ? `В работе над ошибками по этим темам: ${count(errors.length)}.` : 'По этим темам ошибок нет.'}</p>
      <div class="actions">${errors.length?button('retry-errors','Повторить ошибки','primary','','repeat'):''}
        ${link(s.sections.length===1?sectionPath(s.sections[0]):'/','К разделам','secondary')}
        ${link('/stats'+(s.sections.length===1?'/'+s.sections[0]:''),'Статистика','secondary','bar')}</div>
    </section></div>`;
    main.focus({preventScroll:true});
  }

  function renderRoute() {
    if (previousLocation === location.href) return;
    previousLocation = location.href;
    route = readRoute();
    if (location.hash === '#/sections') route = {view:'sections'};
    document.body.classList.toggle('in-training', route.view==='training' && !!currentItem());
    chrome();
    if (route.view==='training') {
      main.innerHTML = trainingLayout();
      renderQuestion();
    } else {
      main.innerHTML = route.view==='section' ? sectionHome(route.id) : route.view==='catalog' ? catalogPage(route.id) :
        route.view==='stats' ? statsPage(route.id) : home(route.view==='sections');
      if (route.view==='catalog') renderCatalog();
    }
    if (window.scrollY && route.view!=='training') window.scrollTo({top:0,behavior:'instant'});
    main.focus({preventScroll:true});
  }

  function modal(title, content) {
    el('dialog-body').innerHTML = `<div class="dialog-heading"><h2 id="dialog-title">${title}</h2>
      ${button('close','', 'quiet icon-only','aria-label="Закрыть"','close')}</div>${content}`;
    dialog.showModal();
  }

  function settings() {
    modal('Настройки тренировки', `<p>Порядок применяется при запуске новой сессии.</p>
      <label class="toggle"><span><b>Перемешивать вопросы</b><small>По умолчанию используется порядок в PDF.</small></span>
        <input type="checkbox" role="switch" data-setting="shuffleQuestions" ${state.settings.shuffleQuestions?'checked':''}></label>
      <label class="toggle"><span><b>Перемешивать варианты</b><small>Позиция варианта меняется, ключ сохраняется.</small></span>
        <input type="checkbox" role="switch" data-setting="shuffleAnswers" ${state.settings.shuffleAnswers?'checked':''}></label>
      <div class="actions">${button('close','Готово','primary')}</div>`);
  }

  function chooseSections() {
    modal('Выборочная тренировка', `<p>Выберите разделы для контрольного прогона.</p>
      <fieldset class="section-pick"><legend class="sr-only">Разделы</legend>${sections.map(s=>
        `<label><input type="checkbox" name="section-pick" value="${s.id}"><span>${s.title}</span><small>${count(cards.get(s.id).length)}</small></label>`
      ).join('')}</fieldset>
      <div class="actions">${button('start-selected','Начать тренировку','primary','id="start-selected" disabled','play')}</div>`);
  }

  function launch(mode, ids, id) {
    const key = study.sessionKey(mode,ids,id);
    const existing = state.sessions[key];
    if (existing && existing.cursor < existing.items.length) {
      go(trainPath(key));
      return;
    }
    const result = study.start(mode,ids,id);
    if (result) {
      if (location.hash === href(trainPath(result))) previousLocation = undefined;
      go(trainPath(result));
      renderRoute();
    } else {
      notice(mode==='errors'?'По выбранным разделам ошибок нет.':'Новых вопросов нет. Можно выбрать контрольный прогон.');
    }
  }

  function takeAnswer(id, question) {
    if (study.record(route.id, question, id)) {
      paintAnswer();
      const p = study.stats();
      el('rail').querySelector('.rail-progress').innerHTML =
        `<span>Усвоение базы</span><strong>${p.percent}%</strong>${graph(p.percent)}<small>${p.mastered} из ${p.total} вопросов</small>`;
    }
  }

  function nextQuestion(id) {
    if (!study.advance(route.id, id)) return;
    const viewport = el('session-scroll');
    const top = viewport.scrollTop;
    renderQuestion();
    if (currentItem()) {
      if (viewport.scrollTop !== top) viewport.scrollTop = Math.min(top,viewport.scrollHeight-viewport.clientHeight);
      el('question-title').focus({preventScroll:true});
    }
  }

  document.addEventListener('click', event => {
    const target = event.target.closest('a,button');
    if (!target) return;
    if (target.tagName==='A' && target.hash.startsWith('#/')) {
      if (event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0) return;
      event.preventDefault();
      go(target.hash.slice(1));
      return;
    }
    if (target.disabled) return;
    const {action,id,mode,question} = target.dataset;
    if (action==='answer') takeAnswer(id,question);
    if (action==='next') nextQuestion(question);
    if (action==='start') launch(mode,id?[id]:allIds);
    if (action==='single') launch('single',[questionById.get(id).section],id);
    if (action==='retry-errors') launch('errors',state.sessions[route.id].sections);
    if (action==='settings') settings();
    if (action==='pick') chooseSections();
    if (action==='close') dialog.close();
    if (action==='start-selected') {
      const ids = [...dialog.querySelectorAll('input:checked')].map(input=>input.value);
      if (ids.length) { dialog.close(); launch('selected',ids); }
    }
    if (action==='reveal') {
      const visible = target.getAttribute('aria-pressed')==='true';
      target.setAttribute('aria-pressed',String(!visible));
      target.textContent = visible ? 'Показать правильный ответ' : 'Скрыть правильный ответ';
      const mark = target.closest('.reference-body').querySelector('.answer-mark');
      mark.hidden = visible;
      mark.closest('li').classList.toggle('reference-correct',!visible);
    }
    if (action==='reset') modal('Сбросить прогресс?',`<p>${id?sectionById.get(id).title+' — история и статусы вопросов будут удалены. Сессии, включающие этот раздел, будут закрыты.':'История, статусы и все сессии будут удалены.'}</p>
      <div class="actions">${button('close','Отмена')}${button('confirm-reset','Сбросить','danger',`data-id="${id}"`)}</div>`);
    if (action==='confirm-reset') {
      study.reset(id);
      dialog.close();
      previousLocation = undefined;
      renderRoute();
      notice(study.storageIssue?'Браузер не смог сохранить изменения.':'Прогресс сброшен.');
    }
  });
  document.addEventListener('input', event => {
    if (event.target.id==='query') {
      catalog.query=event.target.value;
      renderCatalog();
    }
  });
  document.addEventListener('change', event => {
    const input=event.target;
    if (input.dataset.setting) {
      state.settings[input.dataset.setting]=input.checked;
      study.save();
      if (study.storageIssue) notice('Браузер не смог сохранить настройки.');
    }
    if (input.name==='section-pick') el('start-selected').disabled = !dialog.querySelector('input:checked');
    if (input.id==='section-filter') {
      catalog.section=input.value;
      history.replaceState(null,'',href('/catalog'+(input.value?'/'+input.value:'')));
      previousLocation=location.href;
      route.id=input.value;
      renderCatalog();
    }
    if (input.id==='status-filter') {
      catalog.status=input.value;
      renderCatalog();
    }
  });
  document.addEventListener('keydown', event => {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || dialog.open || route.view!=='training' ||
        event.target.closest('input,select,textarea,summary,[contenteditable]')) return;
    const current = currentItem();
    if (!current) return;
    if (/^[1-5]$/.test(event.key) && current.answer===null) {
      event.preventDefault();
      takeAnswer(current.options[Number(event.key)-1],current.id);
    }
    if (event.key==='Enter' && current.answer!==null && !event.target.closest('a,button[data-action]:not(.option):not(#next-question)')) {
      event.preventDefault();
      nextQuestion(current.id);
    }
  });
  window.addEventListener('popstate', renderRoute);
  window.addEventListener('hashchange', renderRoute);
  document.addEventListener('physiology-storage-changed', () => notice('Прогресс изменился в другой вкладке. Обновите страницу для синхронизации.'));
  renderRoute();
  if (study.storageIssue) notice('Сохранение прогресса в этом браузере недоступно.');
})();

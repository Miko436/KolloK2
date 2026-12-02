/* Состояние тренажёра и правила учёта попыток. */
(() => {
  'use strict';
  const {sections, questions} = window.PHYSIOLOGY;
  const questionById = new Map(questions.map(q => [q.id, q]));
  const sectionById = new Map(sections.map(s => [s.id, s]));
  const storageKey = 'physiology-practicum-v1';
  const validModes = new Set(['new', 'errors', 'review', 'all', 'selected', 'single']);
  const defaults = {shuffleQuestions: false, shuffleAnswers: false};
  let storageIssue = false;

  function readState() {
    try {
      const raw = JSON.parse(localStorage.getItem(storageKey) || '{}');
      if (raw && typeof raw === 'object') return raw;
    } catch (error) {
      storageIssue = error.name !== 'SyntaxError';
    }
    return {};
  }

  const stored = readState();
  const state = {
    settings: {...defaults, ...stored.settings},
    history: {},
    sessions: {},
  };
  for (const [id, attempts] of Object.entries(stored.history || {})) {
    const question = questionById.get(id);
    if (!question || !Array.isArray(attempts)) continue;
    const valid = attempts.filter(a => a && question.options.some(o => o.id === a.optionId) && Number.isFinite(a.at));
    if (valid.length) state.history[id] = valid;
  }
  for (const [key, session] of Object.entries(stored.sessions || {})) {
    if (!session || !validModes.has(session.mode) || !Array.isArray(session.sections) ||
        !session.sections.length || session.sections.some(id => !sectionById.has(id)) || !Array.isArray(session.items) ||
        !session.items.length || !Number.isInteger(session.cursor) || session.cursor < 0 ||
        session.cursor > session.items.length || !Number.isFinite(session.touched)) continue;
    const valid = session.items.every(item => {
      const q = item && questionById.get(item.id);
      return q && session.sections.includes(q.section) && Array.isArray(item.options) &&
        item.options.length === q.options.length && q.options.every(o => item.options.includes(o.id)) &&
        (item.answer === null || item.options.includes(item.answer));
    });
    if (valid && session.items.slice(0, session.cursor).every(item => item.answer !== null)) state.sessions[key] = session;
  }

  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
      storageIssue = false;
    } catch {
      storageIssue = true;
    }
  }

  function sync(otherState) {
    // The browser sends the new saved state to other tabs. During an active page
    // we reload state at the route boundary, keeping its current answer stable.
    if (otherState === null) return;
    if (otherState === JSON.stringify(state)) return;
    document.dispatchEvent(new Event('physiology-storage-changed'));
  }

  window.addEventListener('storage', event => {
    if (event.key === storageKey) sync(event.newValue);
  });

  function status(question) {
    const last = state.history[question.id]?.at(-1);
    if (!last) return 'new';
    return last.optionId === question.correctId ? 'mastered' : 'error';
  }

  function selectedQuestions(ids) {
    return questions.filter(q => ids.includes(q.section));
  }

  function stats(list = questions) {
    const result = {total: list.length, mastered: 0, error: 0, new: 0, right: 0, wrong: 0};
    for (const question of list) {
      result[status(question)]++;
      for (const attempt of state.history[question.id] || []) {
        if (attempt.optionId === question.correctId) result.right++;
        else result.wrong++;
      }
    }
    result.percent = result.total ? Math.round(result.mastered * 100 / result.total) : 0;
    result.attempts = result.right + result.wrong;
    result.accuracy = result.attempts ? Math.round(result.right * 100 / result.attempts) : null;
    return result;
  }

  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  function eligible(mode, ids, singleId) {
    if (mode === 'single') return questionById.has(singleId) ? [questionById.get(singleId)] : [];
    const list = selectedQuestions(ids);
    if (mode === 'new') return list.filter(q => status(q) === 'new');
    if (mode === 'errors') return list.filter(q => status(q) === 'error');
    return list;
  }

  function sessionKey(mode, ids, singleId) {
    if (mode === 'single') return `single:${singleId}`;
    return `${mode}:${sections.filter(s => ids.includes(s.id)).map(s => s.id).join(',')}`;
  }

  function start(mode, ids, singleId) {
    const list = eligible(mode, ids, singleId);
    if (!list.length) return null;
    if (state.settings.shuffleQuestions) shuffle(list);
    const key = sessionKey(mode, ids, singleId);
    state.sessions[key] = {
      mode,
      sections: ids.slice(),
      cursor: 0,
      touched: Date.now(),
      items: list.map(q => {
        const options = q.options.map(o => o.id);
        if (state.settings.shuffleAnswers && !q.fixedOrder) shuffle(options);
        return {id: q.id, options, answer: null};
      }),
    };
    save();
    return key;
  }

  function pending(ids) {
    const candidates = Object.entries(state.sessions).filter(([, s]) =>
      s.cursor < s.items.length && (!ids || (ids.length === s.sections.length && ids.every(id => s.sections.includes(id))))
    );
    candidates.sort(([, a], [, b]) => b.touched - a.touched);
    return candidates[0] || null;
  }

  function record(key, id, optionId) {
    const session = state.sessions[key];
    const current = session?.items[session.cursor];
    if (!current || current.id !== id || current.answer !== null || !current.options.includes(optionId)) return false;
    const at = Date.now();
    current.answer = optionId;
    session.touched = at;
    const attempts = state.history[id] ||= [];
    attempts.push({optionId, at});
    save();
    return true;
  }

  function advance(key, id) {
    const session = state.sessions[key];
    const current = session?.items[session.cursor];
    if (!current || current.id !== id || current.answer === null) return false;
    session.cursor++;
    session.touched = Date.now();
    save();
    return true;
  }

  function reset(id) {
    const affected = id ? new Set(selectedQuestions([id]).map(q => q.id)) : null;
    for (const questionId of Object.keys(state.history)) {
      if (!affected || affected.has(questionId)) delete state.history[questionId];
    }
    for (const [key, session] of Object.entries(state.sessions)) {
      if (!id || session.sections.includes(id)) delete state.sessions[key];
    }
    save();
  }

  window.Study = {
    state, sections, questions, questionById, sectionById, status, stats, eligible,
    sessionKey, start, pending, selectedQuestions, record, advance, reset, save,
    get storageIssue() {return storageIssue;},
  };
})();

(function() {
  'use strict';

  /**
   * Dataset: acronym -> expansion (lowercase)
   * Order preserved as provided by the user for sequential mode
   */
  const ITEMS = [
    ["LAN", "local area network"],
    ["MAN", "metropolitan area network"],
    ["WAN", "wide area network"],
    ["CSMA", "carrier sense multiple access"],
    ["CSMA/CD", "carrier sense multiple access with collision detection"],
    ["CSMA/CA", "carrier sense multiple access with collision avoidance"],
    ["ISO", "international organization for standardization"],
    ["LLC", "logical link control"],
    ["MAC", "media access control"],
    ["PDU", "protocol data unit"],
    ["DSAP", "destination service access point"],
    ["SSAP", "source service access point"],
    ["PoE", "power over ethernet"],
    ["SFD", "start frame delimiter"],
    ["CRC", "cyclic redundancy check"],
    ["FCS", "frame check sequence"],
    ["NIC", "network interface card"],
    ["BSS", "basic service set"],
    ["AP", "access point"],
    ["ESS", "extended service set"],
    ["PCF", "point coordination function"],
    ["DCF", "distributed coordination function"],
    ["NAV", "network allocation vector"],
    ["SIFS", "short interframe space"],
    ["PIFS", "pcf interframe space"],
    ["DIFS", "dcf interframe space"],
    ["DS", "distribution system"],
    ["RTS", "request to send"],
    ["CTS", "clear to send"],
    ["ACK", "acknowledgement"],
    ["ISM", "industrial scientific medical"],
    ["PPM", "pulse position modulation"],
    ["MIMO", "multiple input multiple output"],
    ["FHSS", "frequency hopping spread spectrum"],
    ["FSK", "frequency shift keying"],
    ["GFSK", "fsk with gaussian bandwidth filtering"],
    ["TDMA", "time division multiple access"],
    ["TDD-TDMA", "time division duplex tdma"],
    ["SCO", "synchronous connection oriented"],
    ["ACL", "asynchornous connectionless link"],
    ["HEC", "header error check"],
    ["L2CAP", "logical link control and adaption control"],
    ["ASIC", "application specific integrated circuit"],
    ["WEP", "wired equivalent privacy"]
  ];

  // Accept common corrected variants in addition to provided spellings
  const ACCEPT_ALIASES = new Map([
    ["ACL", ["asynchronous connectionless link"]],
    ["L2CAP", ["logical link control and adaptation control"]]
  ]);

  const els = {
    prompt: document.getElementById('prompt'),
    answer: document.getElementById('answer'),
    form: document.getElementById('answer-form'),
    feedback: document.getElementById('feedback'),
    progress: document.getElementById('progress'),
    prev: document.getElementById('prev'),
    next: document.getElementById('next'),
    reveal: document.getElementById('reveal'),
    modeSeq: document.getElementById('mode-seq'),
    modeRand: document.getElementById('mode-rand')
  };

  const STORAGE_KEYS = {
    mode: 'quiz.mode',
    index: 'quiz.index',
    order: 'quiz.order'
  };

  const Mode = {
    Sequential: 'sequential',
    Random: 'random'
  };

  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {}
  }
  function load(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw == null ? fallback : JSON.parse(raw);
    } catch (_) { return fallback; }
  }

  function normalizeAnswer(text) {
    if (!text) return '';
    // Lowercase, trim, replace non-alphanumeric (except spaces) with space, collapse spaces
    return text
      .toLowerCase()
      .normalize('NFKC')
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function buildOrder(mode) {
    const arr = Array.from({ length: ITEMS.length }, (_, i) => i);
    if (mode === Mode.Random) {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
    }
    return arr;
  }

  const state = {
    mode: load(STORAGE_KEYS.mode, Mode.Sequential),
    index: 0,
    order: load(STORAGE_KEYS.order, null)
  };

  if (!state.order || !Array.isArray(state.order) || state.order.length !== ITEMS.length) {
    state.order = buildOrder(state.mode);
  }
  state.index = Math.min(Math.max(0, load(STORAGE_KEYS.index, 0)), ITEMS.length - 1);

  function setMode(newMode) {
    if (newMode !== Mode.Sequential && newMode !== Mode.Random) return;
    state.mode = newMode;
    els.modeSeq.setAttribute('aria-pressed', String(newMode === Mode.Sequential));
    els.modeRand.setAttribute('aria-pressed', String(newMode === Mode.Random));
    state.order = buildOrder(state.mode);
    state.index = 0;
    persist();
    render();
  }

  function persist() {
    save(STORAGE_KEYS.mode, state.mode);
    save(STORAGE_KEYS.index, state.index);
    save(STORAGE_KEYS.order, state.order);
  }

  function currentItem() {
    const idx = state.order[state.index];
    return ITEMS[idx];
  }

  function render() {
    const [acronym] = currentItem();
    els.prompt.textContent = acronym;
    els.progress.textContent = `${state.index + 1} / ${ITEMS.length}`;
    els.feedback.textContent = '';
    els.feedback.className = 'feedback';
    els.answer.value = '';
    els.answer.focus();
    els.prev.disabled = state.index === 0;
    els.next.disabled = state.index >= ITEMS.length - 1;
  }

  function checkAnswer() {
    const [, expansion] = currentItem();
    const user = normalizeAnswer(els.answer.value);
    const expected = normalizeAnswer(expansion);
    const aliases = ACCEPT_ALIASES.get(currentItem()[0]) || [];
    const ok = user === expected || aliases.some(a => normalizeAnswer(a) === user);
    if (ok) {
      setFeedback('정답! ✅', true);
    } else {
      setFeedback('다시 시도해보세요 ✍️', false);
    }
    return ok;
  }

  function revealAnswer() {
    const [, expansion] = currentItem();
    setFeedback(`정답: ${expansion}`, false, true);
  }

  function setFeedback(text, ok, subtle) {
    els.feedback.textContent = text;
    els.feedback.className = `feedback ${ok ? 'ok' : 'bad'}` + (subtle ? ' subtle' : '');
  }

  function next() {
    if (state.index < ITEMS.length - 1) {
      state.index += 1;
      persist();
      render();
    }
  }

  function prev() {
    if (state.index > 0) {
      state.index -= 1;
      persist();
      render();
    }
  }

  // Events
  els.form.addEventListener('submit', function(e) {
    e.preventDefault();
    const ok = checkAnswer();
    if (ok) {
      setTimeout(() => { next(); }, 1500);
    }
  });

  els.reveal.addEventListener('click', function() { revealAnswer(); });
  els.next.addEventListener('click', function() { next(); });
  els.prev.addEventListener('click', function() { prev(); });

  els.modeSeq.addEventListener('click', function() { setMode(Mode.Sequential); });
  els.modeRand.addEventListener('click', function() { setMode(Mode.Random); });

  // Keyboard shortcuts
  document.addEventListener('keydown', function(e) {
    // Ignore when IME composing
    if (e.isComposing) return;
    // Do not trigger shortcuts while typing in inputs/textareas/contenteditable
    const target = e.target;
    const isTyping = target && (
      (target.tagName === 'INPUT') ||
      (target.tagName === 'TEXTAREA') ||
      target.isContentEditable
    );
    if (isTyping) return;
    const key = e.key.toLowerCase();
    if (key === 'enter') return; // handled by form submit
    if (key === 'n') { e.preventDefault(); next(); }
    if (key === 'p') { e.preventDefault(); prev(); }
    if (key === 'r') { e.preventDefault(); revealAnswer(); }
  });

  // Initial render
  setMode(state.mode); // also renders and persists
})();



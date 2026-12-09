// ===== Music theory basics =====

const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const DISPLAY_NAMES = ['C', 'C#/Db', 'D', 'D#/Eb', 'E', 'F', 'F#/Gb', 'G', 'G#/Ab', 'A', 'A#/Bb', 'B'];
const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const LETTER_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

const colors = {
  A: '#FF6B6B', B: '#4D96FF', C: '#20C997', D: '#A66CFF',
  E: '#ffcc00', F: '#FF922B', G: '#33cc33'
};

// Parse a note name like "C", "F#", "Bb", "E#", "Cb" into a pitch class (0-11).
// Returns null for invalid input.
function parsePitchClass(name) {
  const m = String(name).trim().match(/^([A-Ga-g])(#|b)?$/);
  if (!m) return null;
  const letter = m[1].toUpperCase();
  const shift = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  return (LETTER_PC[letter] + shift + 12) % 12;
}

// Parse "D#3" / "Eb3" into { pc, octave } where octave follows scientific pitch notation.
// "B#3" is enharmonically C4 and "Cb4" is B3, so the octave is adjusted accordingly.
function parseNoteWithOctave(str) {
  const m = String(str).trim().match(/^([A-Ga-g])(#|b)?(\d)$/);
  if (!m) return null;
  const letter = m[1].toUpperCase();
  const shift = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  const midi = (Number(m[3]) + 1) * 12 + LETTER_PC[letter] + shift;
  return { pc: ((midi % 12) + 12) % 12, octave: Math.floor(midi / 12) - 1 };
}

const midiOf = (pc, octave) => (octave + 1) * 12 + pc;
const pcOf = midi => ((midi % 12) + 12) % 12;
const octaveOf = midi => Math.floor(midi / 12) - 1;

// Each scale note: semitones from root + degree number (1-7) used for letter spelling.
// A third element gives an alternative degree; the spelling with fewer accidentals wins.
const scaleDefs = {
  major:           { name: 'Мажор',                 notes: [[0, 1], [2, 2], [4, 3], [5, 4], [7, 5], [9, 6], [11, 7]] },
  minor:           { name: 'Мінор',                 notes: [[0, 1], [2, 2], [3, 3], [5, 4], [7, 5], [8, 6], [10, 7]] },
  harmonicMinor:   { name: 'Гармонічний мінор',     notes: [[0, 1], [2, 2], [3, 3], [5, 4], [7, 5], [8, 6], [11, 7]] },
  melodicMinor:    { name: 'Мелодичний мінор',      notes: [[0, 1], [2, 2], [3, 3], [5, 4], [7, 5], [9, 6], [11, 7]] },
  pentatonicMajor: { name: 'Пентатоніка (мажор)',   notes: [[0, 1], [2, 2], [4, 3], [7, 5], [9, 6]] },
  pentatonicMinor: { name: 'Пентатоніка (мінор)',   notes: [[0, 1], [3, 3], [5, 4], [7, 5], [10, 7]] },
  blues:           { name: 'Блюзова',               notes: [[0, 1], [3, 3], [5, 4], [6, 5, 4], [7, 5], [10, 7]] },
  dorian:          { name: 'Дорійська',             notes: [[0, 1], [2, 2], [3, 3], [5, 4], [7, 5], [9, 6], [10, 7]] },
  phrygian:        { name: 'Фрігійська',            notes: [[0, 1], [1, 2], [3, 3], [5, 4], [7, 5], [8, 6], [10, 7]] },
  lydian:          { name: 'Лідійська',             notes: [[0, 1], [2, 2], [4, 3], [6, 4], [7, 5], [9, 6], [11, 7]] },
  mixolydian:      { name: 'Міксолідійська',        notes: [[0, 1], [2, 2], [4, 3], [5, 4], [7, 5], [9, 6], [10, 7]] },
  locrian:         { name: 'Локрійська',            notes: [[0, 1], [1, 2], [3, 3], [5, 4], [6, 5], [8, 6], [10, 7]] }
};

// Semitones of each degree in the major scale, used for interval labels (b3, #4, ...).
const MAJOR_DEGREE_SEMITONES = [0, 2, 4, 5, 7, 9, 11];

function accidentalString(diff) {
  if (diff === 0) return '';
  if (diff > 0) return diff === 2 ? '##' : '#'.repeat(diff);
  return 'b'.repeat(-diff);
}

// Spell all scale notes with consecutive letters starting from rootLetter.
function spellScale(rootLetter, rootPc, def) {
  const rootLetterIdx = LETTERS.indexOf(rootLetter);
  const spellNote = (semi, degree) => {
    const pc = (rootPc + semi) % 12;
    const letter = LETTERS[(rootLetterIdx + degree - 1) % 7];
    let diff = pc - LETTER_PC[letter];
    if (diff > 6) diff -= 12;
    if (diff < -6) diff += 12;
    return { pc, semi, degree, name: letter + accidentalString(diff), accidentals: Math.abs(diff) };
  };
  return def.notes.map(([semi, degree, altDegree]) => {
    const main = spellNote(semi, degree);
    if (!altDegree) return main;
    const alt = spellNote(semi, altDegree);
    return alt.accidentals < main.accidentals ? alt : main;
  });
}

// Pick the most readable spelling for a root (e.g. Bb major instead of A# major).
function bestSpelling(rootPc, def) {
  const candidates = LETTERS.filter(l => {
    let d = rootPc - LETTER_PC[l];
    if (d > 6) d -= 12;
    if (d < -6) d += 12;
    return Math.abs(d) <= 1;
  });
  let best = null;
  for (const letter of candidates) {
    const spelled = spellScale(letter, rootPc, def);
    const score = spelled.reduce((sum, n) => sum + n.accidentals, 0);
    if (!best || score < best.score) best = { score, spelled };
  }
  return best.spelled;
}

const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

// Practical note name: white keys are always natural (no E#, B#, Fb, Cb, double accidentals),
// black keys keep the sharp/flat direction chosen by the key spelling.
function practicalName(spelledName, pc) {
  if (SHARP_NAMES[pc].length === 1) return SHARP_NAMES[pc];
  return spelledName.includes('b') ? FLAT_NAMES[pc] : SHARP_NAMES[pc];
}

// Cell background for a pitch class: solid for white keys, split for black keys.
function noteBackground(pc, alpha = '') {
  const name = DISPLAY_NAMES[pc];
  if (!name.includes('/')) return `${colors[name[0]] || '#666'}${alpha}`;
  const [left, right] = name.split('/').map(n => colors[n[0]] || '#666');
  return `linear-gradient(to right, ${left}${alpha} 50%, ${right}${alpha} 50%)`;
}

function intervalLabel(semi, degree) {
  const diff = semi - MAJOR_DEGREE_SEMITONES[degree - 1];
  return accidentalString(diff) + degree;
}

// Triad quality for every degree of a 7-note scale, built by stacking thirds.
function triadQualities(semis) {
  return semis.map((_, i) => {
    const third = (semis[(i + 2) % 7] - semis[i] + 12) % 12;
    const fifth = (semis[(i + 4) % 7] - semis[i] + 12) % 12;
    if (third === 4 && fifth === 7) return 'maj';
    if (third === 3 && fifth === 7) return 'min';
    if (third === 3 && fifth === 6) return 'dim';
    if (third === 4 && fifth === 8) return 'aug';
    return '?';
  });
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const QUALITY_SUFFIX = { maj: '', min: 'm', dim: 'dim', aug: '+', '?': '?' };

function romanNumeral(degreeIdx, quality) {
  const base = ROMAN[degreeIdx];
  if (quality === 'min') return base.toLowerCase();
  if (quality === 'dim') return base.toLowerCase() + '°';
  if (quality === 'aug') return base + '+';
  return base;
}

// Progressions as scale degree numbers; labels are generated from the actual chords.
const progressionByScaleType = {
  major:         [[1, 5, 6, 4], [2, 5, 1], [1, 6, 4, 5], [1, 4, 5]],
  minor:         [[1, 4, 5, 1], [1, 6, 3, 7], [1, 7, 6, 7]],
  harmonicMinor: [[1, 4, 5], [2, 5, 1], [1, 6, 4, 5]],
  melodicMinor:  [[1, 2, 5], [1, 4, 5]],
  dorian:        [[1, 4, 5], [1, 7, 4]],
  phrygian:      [[1, 2, 5], [1, 2, 7, 1]],
  lydian:        [[1, 2, 5], [1, 2, 1]],
  mixolydian:    [[1, 7, 4], [1, 5, 4]],
  locrian:       [[1, 7, 5], [1, 2, 1]]
};

// Order used for sorting search results: standard scales first, exotic last.
const SCALE_PRIORITY = [
  'major', 'minor', 'pentatonicMajor', 'pentatonicMinor', 'blues',
  'harmonicMinor', 'melodicMinor', 'dorian', 'mixolydian', 'lydian', 'phrygian', 'locrian'
];

// ===== Tuning =====

const tuningPresets = {
  standard:  { name: 'Standard (E)', tuning: ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'] },
  dropD:     { name: 'Drop D',       tuning: ['D2', 'A2', 'D3', 'G3', 'B3', 'E4'] },
  dStandard: { name: 'D Standard',   tuning: ['D2', 'G2', 'C3', 'F3', 'A3', 'D4'] },
  dadgad:    { name: 'DADGAD',       tuning: ['D2', 'A2', 'D3', 'G3', 'A3', 'D4'] },
  openC:     { name: 'Open C',       tuning: ['C2', 'G2', 'C3', 'G3', 'C4', 'E4'] },
  openD:     { name: 'Open D',       tuning: ['D2', 'A2', 'D3', 'F#3', 'A3', 'D4'] }
};

// ===== Application state =====

const state = {
  // Open string MIDI numbers, index 0 = string 6 (lowest), index 5 = string 1
  tuning: tuningPresets.standard.tuning.map(n => {
    const p = parseNoteWithOctave(n);
    return midiOf(p.pc, p.octave);
  }),
  tuningPreset: 'standard',
  fretCount: 15,
  scaleType: 'major',
  showFull: true,
  strings: [1, 2, 3, 4, 5, 6],
  root: null, // { midi } of the clicked note, or null when nothing is selected
  mode: 'pick', // 'pick' = click sets the tonic, 'search' = click collects melody notes
  picked: [] // melody notes in search mode: [{ string, midi }]
};

const stringMidi = stringNumber => state.tuning[6 - stringNumber];

// ===== DOM references =====

const fretboard = document.getElementById('fretboard');
const stringCheckboxes = document.querySelectorAll('#strings-select input[type=checkbox]');
const scaleTypeSelect = document.getElementById('scale-type-select');
const showFullCheckbox = document.getElementById('show-full-scale-checkbox');
const lockCheckbox = document.getElementById('lock-scale-checkbox');
const presetSelect = document.getElementById('tuning-preset-select');
const fretCountInput = document.getElementById('fret-count-input');
const degreesBody = document.getElementById('scale-degrees-body');
const chordHeader = document.getElementById('chord-column-header');
const progressionContainer = document.getElementById('progression-display');
const stringsHint = document.getElementById('strings-hint');
const searchPanel = document.getElementById('scale-search-panel');
const lockWrapper = document.getElementById('lock-wrapper');
const modeButtons = document.querySelectorAll('.mode-btn');

// ===== Audio =====

let audioCtx = null;

function getAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function midiToFrequency(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function playNote(freq, duration = 1) {
  const ctx = getAudioContext();
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(10000, now);

  gain.gain.setValueAtTime(0.4, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration);
  osc.onended = () => {
    osc.disconnect();
    filter.disconnect();
    gain.disconnect();
  };
}

// ===== Scale computation =====

// Returns the current scale info or null if no root is selected.
function getCurrentScale() {
  if (!state.root) return null;
  const def = scaleDefs[state.scaleType] || scaleDefs.major;
  const rootPc = pcOf(state.root.midi);
  const spelled = bestSpelling(rootPc, def).map(n => ({ ...n, name: practicalName(n.name, n.pc) }));
  const namesByPc = new Map(spelled.map(n => [n.pc, n.name]));

  // In "full" mode every octave is highlighted, otherwise one octave up from the clicked note
  const rootMidi = state.root.midi;
  const inScale = midi => {
    const rel = midi - rootMidi;
    if (!state.showFull && (rel < 0 || rel > 12)) return false;
    return namesByPc.has(pcOf(midi));
  };

  return { def, spelled, rootPc, namesByPc, inScale };
}

// Root name in the same spelling the scale table would use (e.g. Ab, not G#).
function scaleRootName(rootPc, type) {
  const first = bestSpelling(rootPc, scaleDefs[type])[0];
  return practicalName(first.name, first.pc);
}

// Find all scales that contain every picked pitch class, grouped by identical note sets.
function findMatchingScales() {
  const pickedPcs = [...new Set(state.picked.map(p => pcOf(p.midi)))];
  if (pickedPcs.length === 0) return [];

  const groups = new Map();
  for (let rootPc = 0; rootPc < 12; rootPc++) {
    for (const type of SCALE_PRIORITY) {
      const pcs = scaleDefs[type].notes.map(([semi]) => (rootPc + semi) % 12);
      if (!pickedPcs.every(pc => pcs.includes(pc))) continue;

      const mask = pcs.reduce((m, pc) => m | (1 << pc), 0);
      if (!groups.has(mask)) groups.set(mask, { mask, members: [] });
      groups.get(mask).members.push({ rootPc, type, priority: SCALE_PRIORITY.indexOf(type) });
    }
  }

  const firstPickedPc = pcOf(state.picked[0].midi);
  const result = [...groups.values()];
  result.forEach(g => {
    // Members whose tonic is the first picked note go first among equal types
    g.members.sort((a, b) =>
      a.priority - b.priority ||
      (b.rootPc === firstPickedPc) - (a.rootPc === firstPickedPc)
    );
    g.priority = g.members[0].priority;
    g.tonicPicked = g.members.some(m => pickedPcs.includes(m.rootPc));
    // Notes of the set, starting from the first member's tonic
    const lead = g.members[0];
    const spelled = bestSpelling(lead.rootPc, scaleDefs[lead.type]);
    g.notes = [...new Set(spelled.map(n => n.pc))].map(pc => ({
      name: practicalName(spelled.find(n => n.pc === pc).name, pc),
      picked: pickedPcs.includes(pc)
    }));
  });

  result.sort((a, b) =>
    a.priority - b.priority ||
    b.tonicPicked - a.tonicPicked ||
    a.notes.length - b.notes.length
  );
  return result;
}

// ===== Rendering =====

function createFretboard() {
  fretboard.replaceChildren();

  const header = document.createElement('div');
  header.classList.add('fret-row');
  header.innerHTML = `<div class="header corner-cell">Стр. / Лад</div>` +
    Array.from({ length: state.fretCount + 1 }, (_, f) =>
      `<div class="header">${f === 0 ? '' : f}</div>`
    ).join('');
  fretboard.appendChild(header);

  for (let stringNumber = 1; stringNumber <= 6; stringNumber++) {
    const row = document.createElement('div');
    row.classList.add('fret-row');

    const label = document.createElement('div');
    label.classList.add('header', 'string-control-cell');

    const makeTuningBtn = (text, title, delta) => {
      const btn = document.createElement('button');
      btn.classList.add('string-tuning-btn');
      btn.title = title;
      btn.textContent = text;
      btn.addEventListener('click', () => shiftStringTuning(stringNumber, delta));
      return btn;
    };

    const openMidi = stringMidi(stringNumber);
    const infoEl = document.createElement('span');
    infoEl.classList.add('string-info');
    infoEl.innerHTML = `
      <span class="string-number">${stringNumber}</span>
      <span class="string-open-note">${SHARP_NAMES[pcOf(openMidi)]}${octaveOf(openMidi)}</span>
    `;

    label.append(
      makeTuningBtn('−', 'Опустити на пів тону', -1),
      infoEl,
      makeTuningBtn('+', 'Підняти на пів тону', 1)
    );
    row.appendChild(label);

    for (let fret = 0; fret <= state.fretCount; fret++) {
      const midi = stringMidi(stringNumber) + fret;
      const pc = pcOf(midi);
      const name = DISPLAY_NAMES[pc];

      const cell = document.createElement('div');
      cell.classList.add('fret');
      if (fret === 0) cell.classList.add('open-string');
      else if (fret % 12 === 0) cell.classList.add('octave-fret');

      cell.dataset.string = stringNumber;
      cell.dataset.fret = fret;
      cell.dataset.midi = midi;

      // Base tint is stored in CSS variables so highlighting never overwrites it
      cell.style.setProperty('--base-bg', noteBackground(pc, '22'));

      cell.innerHTML = `
        <div class="note-main">${name}</div>
        <div class="note-octave">${octaveOf(midi)}</div>
      `;

      cell.addEventListener('click', () => handleCellClick(midi, stringNumber));
      row.appendChild(cell);
    }

    fretboard.appendChild(row);
  }
}

function renderHighlights(scale) {
  document.querySelectorAll('.fret').forEach(cell => {
    const midi = Number(cell.dataset.midi);
    const stringNumber = Number(cell.dataset.string);

    cell.classList.remove('highlight', 'tonic');
    cell.style.removeProperty('--hl-bg');

    if (!scale || !state.strings.includes(stringNumber) || !scale.inScale(midi)) return;

    cell.classList.add('highlight');
    cell.style.setProperty('--hl-bg', noteBackground(pcOf(midi)));

    if (pcOf(midi) === scale.rootPc) cell.classList.add('tonic');
  });
}

function renderDegreesTable(scale) {
  degreesBody.replaceChildren();
  const isHeptatonic = scale && scale.spelled.length === 7;
  chordHeader.style.visibility = !scale || isHeptatonic ? 'visible' : 'hidden';

  if (!scale) return;

  const qualities = isHeptatonic ? triadQualities(scale.spelled.map(n => n.semi)) : [];

  scale.spelled.forEach((n, i) => {
    const row = document.createElement('div');
    row.className = 'scale-degree-row';

    const degreeEl = document.createElement('span');
    const noteEl = document.createElement('span');
    const chordEl = document.createElement('span');

    if (isHeptatonic) {
      degreeEl.textContent = romanNumeral(i, qualities[i]);
      degreeEl.title = intervalLabel(n.semi, n.degree);
      chordEl.textContent = n.name + QUALITY_SUFFIX[qualities[i]];
    } else {
      degreeEl.textContent = intervalLabel(n.semi, n.degree);
    }
    noteEl.textContent = DISPLAY_NAMES[n.pc];

    row.append(degreeEl, noteEl, chordEl);
    degreesBody.appendChild(row);
  });
}

function renderProgressions(scale) {
  progressionContainer.replaceChildren();
  if (!scale || scale.spelled.length !== 7) return;

  const progressions = progressionByScaleType[state.scaleType];
  if (!progressions) return;

  const qualities = triadQualities(scale.spelled.map(n => n.semi));
  const maxChordsPerRow = 4;

  progressions.forEach(steps => {
    const row = document.createElement('div');
    row.className = 'progression-row';

    const title = document.createElement('span');
    title.className = 'progression-name';
    title.textContent = steps.map(d => romanNumeral(d - 1, qualities[d - 1])).join('–');
    row.appendChild(title);

    for (let i = 0; i < maxChordsPerRow; i++) {
      const chordSpan = document.createElement('span');
      chordSpan.className = 'progression-chord';
      const d = steps[i];
      if (d) chordSpan.textContent = scale.spelled[d - 1].name + QUALITY_SUFFIX[qualities[d - 1]];
      row.appendChild(chordSpan);
    }

    progressionContainer.appendChild(row);
  });
}

function renderPicked() {
  const isPicked = (string, midi) => state.picked.some(p => p.string === string && p.midi === midi);
  document.querySelectorAll('.fret').forEach(cell => {
    const picked = state.mode === 'search' && isPicked(Number(cell.dataset.string), Number(cell.dataset.midi));
    cell.classList.toggle('picked', picked);
    if (picked && !cell.classList.contains('highlight')) {
      cell.style.setProperty('--hl-bg', noteBackground(pcOf(Number(cell.dataset.midi))));
    }
  });
}

function renderSearchResults() {
  searchPanel.replaceChildren();

  const info = document.createElement('div');
  info.className = 'search-info';
  searchPanel.appendChild(info);

  if (state.picked.length === 0) {
    info.textContent = 'Клікайте ноти мелодії на грифі: тут з\'являться гами, які містять їх усі.';
    return;
  }

  const groups = findMatchingScales();
  if (groups.length === 0) {
    info.textContent = 'Жодна гама не містить усіх вибраних нот.';
    return;
  }
  info.textContent = `Знайдено наборів: ${groups.length}. Зеленим — ноти, яких ще немає в мелодії.`;

  const currentRootPc = state.root ? pcOf(state.root.midi) : null;

  groups.forEach(g => {
    const row = document.createElement('div');
    row.className = 'search-group';

    const chips = document.createElement('div');
    chips.className = 'search-chips';
    g.members.forEach(m => {
      const chip = document.createElement('button');
      chip.className = 'search-chip';
      if (m.rootPc === currentRootPc && m.type === state.scaleType) chip.classList.add('active');
      chip.textContent = `${scaleRootName(m.rootPc, m.type)} ${scaleDefs[m.type].name.toLowerCase()}`;
      chip.addEventListener('click', () => selectSearchScale(m.rootPc, m.type));
      chips.appendChild(chip);
    });

    const notes = document.createElement('div');
    notes.className = 'search-notes';
    g.notes.forEach(n => {
      const span = document.createElement('span');
      span.textContent = n.name;
      if (!n.picked) span.classList.add('free');
      notes.appendChild(span);
    });

    row.append(chips, notes);
    searchPanel.appendChild(row);
  });
}

function render() {
  const scale = getCurrentScale();
  renderHighlights(scale);
  renderPicked();
  renderDegreesTable(scale);

  const searching = state.mode === 'search';
  progressionContainer.hidden = searching;
  searchPanel.hidden = !searching;
  lockWrapper.hidden = searching;
  modeButtons.forEach(btn => btn.classList.toggle('active', btn.dataset.mode === state.mode));

  if (searching) renderSearchResults();
  else renderProgressions(scale);

  stringsHint.hidden = state.strings.length > 0;
}

function rebuild() {
  createFretboard();
  render();
}

// ===== Event handlers =====

function handleCellClick(midi, stringNumber) {
  playNote(midiToFrequency(midi));

  if (state.mode === 'search') {
    const idx = state.picked.findIndex(p => p.string === stringNumber && p.midi === midi);
    if (idx >= 0) state.picked.splice(idx, 1);
    else state.picked.push({ string: stringNumber, midi });

    // Keep the chosen scale only while it still contains all picked notes
    const scale = getCurrentScale();
    if (scale && !state.picked.every(p => scale.namesByPc.has(pcOf(p.midi)))) state.root = null;
    if (state.picked.length === 0) state.root = null;
    render();
    return;
  }

  if (lockCheckbox.checked) return;
  state.root = { midi };
  render();
}

function selectSearchScale(rootPc, type) {
  // Use the lowest picked note with this pitch class as the tonic, otherwise the lowest one on the neck
  const pickedRoot = state.picked
    .filter(p => pcOf(p.midi) === rootPc)
    .sort((a, b) => a.midi - b.midi)[0];
  const lowestOpen = Math.min(...state.tuning);
  const midi = pickedRoot ? pickedRoot.midi : lowestOpen + ((rootPc - pcOf(lowestOpen) + 12) % 12);

  state.root = { midi };
  state.scaleType = type;
  scaleTypeSelect.value = type;
  render();
}

function setMode(mode) {
  if (mode === state.mode) return;
  state.mode = mode;
  state.picked = [];
  // Entering search starts from scratch; leaving it keeps the chosen scale
  if (mode === 'search') state.root = null;
  render();
}

// Lowest and highest allowed open-string pitches (C1 and C6).
const MIN_STRING_MIDI = 24;
const MAX_STRING_MIDI = 84;

function shiftStringTuning(stringNumber, delta) {
  const idx = 6 - stringNumber;
  const next = state.tuning[idx] + delta;
  if (next < MIN_STRING_MIDI || next > MAX_STRING_MIDI) return;

  state.tuning[idx] = next;
  state.tuningPreset = findMatchingPreset() || 'custom';
  syncPresetSelect();
  rebuild();
  playNote(midiToFrequency(next));
}

// Returns the preset key whose tuning equals the current one, or null.
function findMatchingPreset() {
  return Object.keys(tuningPresets).find(key =>
    tuningPresets[key].tuning.every((n, i) => {
      const p = parseNoteWithOctave(n);
      return midiOf(p.pc, p.octave) === state.tuning[i];
    })
  ) || null;
}

function applyTuningPreset(key) {
  const preset = tuningPresets[key];
  if (!preset) return;
  state.tuning = preset.tuning.map(n => {
    const p = parseNoteWithOctave(n);
    return midiOf(p.pc, p.octave);
  });
  state.tuningPreset = key;
  syncPresetSelect();
  rebuild();
}

function syncPresetSelect() {
  const customOption = presetSelect.querySelector('option[value="custom"]');
  customOption.hidden = state.tuningPreset !== 'custom';
  presetSelect.value = state.tuningPreset;
}

function clearAll() {
  state.root = null;
  state.picked = [];
  render();
}

// ===== Init =====

Object.entries(tuningPresets).forEach(([key, preset]) => {
  const option = document.createElement('option');
  option.value = key;
  option.textContent = preset.name;
  presetSelect.appendChild(option);
});
const customOption = document.createElement('option');
customOption.value = 'custom';
customOption.textContent = 'Custom';
customOption.hidden = true;
presetSelect.appendChild(customOption);

presetSelect.addEventListener('change', () => applyTuningPreset(presetSelect.value));

fretCountInput.addEventListener('change', () => {
  const value = Number(fretCountInput.value);
  if (Number.isNaN(value)) {
    fretCountInput.value = state.fretCount;
    return;
  }
  state.fretCount = Math.max(1, Math.min(24, Math.round(value)));
  fretCountInput.value = state.fretCount;
  rebuild();
});

scaleTypeSelect.addEventListener('change', () => {
  state.scaleType = scaleTypeSelect.value;
  render();
});

showFullCheckbox.addEventListener('change', () => {
  state.showFull = showFullCheckbox.checked;
  render();
});

stringCheckboxes.forEach(cb => cb.addEventListener('change', () => {
  state.strings = Array.from(stringCheckboxes).filter(c => c.checked).map(c => Number(c.value));
  render();
}));

document.getElementById('clear-button').addEventListener('click', clearAll);

modeButtons.forEach(btn => btn.addEventListener('click', () => setMode(btn.dataset.mode)));

state.scaleType = scaleTypeSelect.value;
state.showFull = showFullCheckbox.checked;
state.strings = Array.from(stringCheckboxes).filter(c => c.checked).map(c => Number(c.value));
fretCountInput.value = state.fretCount;
syncPresetSelect();
rebuild();

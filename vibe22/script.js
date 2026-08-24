const KOREAN_WORDS = [
  '가방', '가을', '가족', '간식', '감자', '강아지', '거울', '건물', '겨울', '계절',
  '고래', '고양이', '공원', '구름', '기차', '기쁨', '기억', '나무', '나비', '노을',
  '눈사람', '다리', '단풍', '달빛', '당근', '도서관', '도시', '동물', '두부', '딸기',
  '라디오', '마음', '마을', '마중', '모래', '모자', '목소리', '문장', '바다', '바람',
  '바위', '박수', '반짝', '발자국', '방울', '배낭', '봄날', '불꽃', '사과', '사랑',
  '사진', '산책', '새벽', '생각', '선물', '소나기', '소풍', '수박', '숲길', '시계',
  '시장', '신호', '아침', '악기', '안경', '약속', '여름', '여행', '연필', '열쇠',
  '오렌지', '오후', '온도', '우산', '우주', '운동', '웃음', '음악', '의자', '이야기',
  '자전거', '잔디', '장난감', '저녁', '전구', '정답', '제비', '종이', '주머니', '주말',
  '지구', '지우개', '창문', '책상', '초록', '축구', '친구', '커피', '코끼리', '토끼',
  '파도', '포도', '풍선', '하늘', '학교', '햇살', '호수', '휴식'
];

const ENGLISH_WORDS = [
  'apple', 'artist', 'autumn', 'balance', 'breeze', 'bright', 'button', 'canvas', 'candle', 'castle',
  'circle', 'coffee', 'comet', 'coral', 'crystal', 'dancer', 'desert', 'detail', 'dream', 'energy',
  'forest', 'future', 'garden', 'gentle', 'globe', 'golden', 'harbor', 'horizon', 'island', 'jacket',
  'jungle', 'kitten', 'launch', 'lemon', 'listen', 'little', 'magnet', 'marble', 'market', 'meadow',
  'memory', 'mirror', 'moment', 'motion', 'ocean', 'orange', 'orbit', 'outline', 'planet', 'pocket',
  'purple', 'rabbit', 'rainbow', 'random', 'record', 'rocket', 'shadow', 'signal', 'silver', 'smooth',
  'spark', 'spirit', 'spring', 'square', 'steady', 'story', 'summer', 'sunset', 'talent', 'travel',
  'tulip', 'velvet', 'window'
];

const WORD_SETS = {
  korean: KOREAN_WORDS,
  english: ENGLISH_WORDS,
  mixed: [...KOREAN_WORDS, ...ENGLISH_WORDS]
};

const GAME_DURATION = 60;
const BEST_SCORE_KEY = 'type-rush-best-score';
const state = {
  phase: 'ready', language: 'mixed', targetWord: '', input: '', score: 0, combo: 0, correctWords: 0,
  totalTypedCharacters: 0, matchedCharacters: 0, startedAt: 0, timeLeft: GAME_DURATION, bestScore: readBestScore()
};
let timerId = null;
let audioContext = null;
let musicTimerId = null;
let musicStep = 0;
let soundEnabled = true;

const elements = {
  screens: document.querySelectorAll('[data-screen]'), startButton: document.querySelector('#start-button'), restartButton: document.querySelector('#restart-button'),
  modeButtons: document.querySelectorAll('.mode-button'),
  soundToggle: document.querySelector('#sound-toggle'), soundLabel: document.querySelector('#sound-label'),
  targetWord: document.querySelector('#target-word'), input: document.querySelector('#word-input'), hint: document.querySelector('#input-hint'), time: document.querySelector('#time-left'),
  score: document.querySelector('#score'), combo: document.querySelector('#combo'), correctWords: document.querySelector('#correct-words'), timerStat: document.querySelector('.timer-stat'),
  finalScore: document.querySelector('#final-score'), finalKeystrokes: document.querySelector('#final-keystrokes'), finalAccuracy: document.querySelector('#final-accuracy'), finalWords: document.querySelector('#final-words'),
  readyBest: document.querySelector('#ready-best'), resultBest: document.querySelector('#result-best'), resultTitle: document.querySelector('#result-title'), resultMessage: document.querySelector('#result-message'), liveRegion: document.querySelector('#live-region')
};

function readBestScore() {
  try { return Number(localStorage.getItem(BEST_SCORE_KEY)) || 0; } catch { return 0; }
}

function saveBestScore(score) {
  if (score <= state.bestScore) return false;
  state.bestScore = score;
  try { localStorage.setItem(BEST_SCORE_KEY, String(score)); } catch {}
  return true;
}

function pickWord() {
  let nextWord;
  const words = WORD_SETS[state.language];
  do { nextWord = words[Math.floor(Math.random() * words.length)]; } while (nextWord === state.targetWord);
  return nextWord;
}

function selectLanguage(event) {
  state.language = event.currentTarget.dataset.language;
  elements.modeButtons.forEach((button) => {
    const isSelected = button.dataset.language === state.language;
    button.classList.toggle('is-selected', isSelected);
    button.setAttribute('aria-pressed', String(isSelected));
  });
}

function getAudioContext() {
  if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
  if (audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}

function playTone(frequency, duration = 0.1, type = 'sine', volume = 0.035) {
  if (!soundEnabled) return;
  const context = getAudioContext();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const now = context.currentTime;
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + duration + 0.02);
}

function playMusicStep() {
  const notes = [196, 246.94, 293.66, 246.94, 220, 261.63, 329.63, 261.63];
  playTone(notes[musicStep % notes.length], 0.28, 'triangle', 0.012);
  musicStep += 1;
}

function startMusic() {
  if (!soundEnabled) return;
  getAudioContext();
  clearInterval(musicTimerId);
  musicStep = 0;
  playMusicStep();
  musicTimerId = setInterval(playMusicStep, 520);
}

function stopMusic() {
  clearInterval(musicTimerId);
  musicTimerId = null;
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  elements.soundToggle.setAttribute('aria-pressed', String(soundEnabled));
  elements.soundLabel.textContent = soundEnabled ? '소리 켜짐' : '소리 꺼짐';
  if (soundEnabled && state.phase === 'playing') startMusic();
  else if (!soundEnabled) stopMusic();
}

function startGame() {
  clearInterval(timerId);
  startMusic();
  playTone(392, 0.12, 'sine', 0.04);
  Object.assign(state, { phase: 'playing', targetWord: '', input: '', score: 0, combo: 0, correctWords: 0, totalTypedCharacters: 0, matchedCharacters: 0, startedAt: Date.now(), timeLeft: GAME_DURATION });
  state.targetWord = pickWord();
  render();
  elements.input.disabled = false;
  elements.input.focus();
  timerId = setInterval(updateTimer, 1000);
}

function updateTimer() {
  if (state.phase !== 'playing') return;
  state.timeLeft = Math.max(0, GAME_DURATION - Math.floor((Date.now() - state.startedAt) / 1000));
  renderStats();
  if (state.timeLeft <= 0) finishGame();
}

function handleInput(event) {
  if (state.phase !== 'playing') return;
  state.input = elements.input.value;
  const inserted = event.inputType === 'insertText' || event.inputType === 'insertFromPaste' ? (event.data || '') : '';
  if (inserted) {
    const startIndex = Math.max(0, state.input.length - inserted.length);
    state.totalTypedCharacters += inserted.length;
    state.matchedCharacters += [...inserted].filter((character, index) => character === state.targetWord[startIndex + index]).length;
  }
  renderWord();
  const isWrong = !state.targetWord.startsWith(state.input);
  elements.input.classList.toggle('invalid', isWrong);
  elements.hint.textContent = isWrong ? '입력을 확인하고 다시 고쳐보세요' : '정확한 타수가 콤보를 만듭니다';
  if (isWrong && !elements.input.dataset.wasWrong) playTone(130, 0.08, 'square', 0.018);
  elements.input.dataset.wasWrong = String(isWrong);
  if (state.input === state.targetWord) submitWord();
}

function submitWord() {
  state.correctWords += 1;
  state.combo += 1;
  state.score += (state.targetWord.length * 10) + (state.combo * 5);
  playTone(523.25 + Math.min(state.combo, 5) * 30, 0.14, 'sine', 0.045);
  elements.liveRegion.textContent = `${state.combo} 콤보. ${state.score}점입니다.`;
  elements.input.value = '';
  state.input = '';
  state.targetWord = pickWord();
  elements.input.classList.remove('invalid');
  render();
  elements.input.focus();
}

function finishGame() {
  if (state.phase !== 'playing') return;
  clearInterval(timerId);
  stopMusic();
  playTone(261.63, 0.2, 'triangle', 0.045);
  state.phase = 'finished';
  elements.input.disabled = true;
  state.timeLeft = 0;
  const isNewBest = saveBestScore(state.score);
  const elapsedMinutes = Math.max((Date.now() - state.startedAt) / 60000, 0.001);
  const keystrokesPerMinute = Math.round(state.totalTypedCharacters / elapsedMinutes);
  const accuracy = state.totalTypedCharacters ? Math.round((state.matchedCharacters / state.totalTypedCharacters) * 100) : 0;
  elements.finalScore.textContent = state.score.toLocaleString();
  elements.finalKeystrokes.textContent = keystrokesPerMinute;
  elements.finalAccuracy.textContent = `${Math.min(100, accuracy)}%`;
  elements.finalWords.textContent = state.correctWords;
  elements.resultBest.textContent = state.bestScore.toLocaleString();
  elements.resultMessage.textContent = isNewBest ? '최고 기록을 갱신했습니다. 멋진 플레이입니다.' : '좋은 기록입니다. 한 번 더 도전해볼까요?';
  render();
  elements.resultTitle.focus();
}

function renderWord() {
  elements.targetWord.innerHTML = [...state.targetWord].map((character, index) => {
    const typedCharacter = state.input[index];
    const className = typedCharacter === undefined ? 'pending' : typedCharacter === character ? 'correct' : 'wrong';
    return `<span class="${className}">${character}</span>`;
  }).join('');
}

function renderStats() {
  elements.time.textContent = state.timeLeft;
  elements.score.textContent = state.score.toLocaleString();
  elements.combo.textContent = state.combo;
  elements.correctWords.textContent = state.correctWords;
  elements.timerStat.classList.toggle('warning', state.timeLeft <= 10);
}

function render() {
  elements.screens.forEach((screen) => screen.classList.toggle('is-hidden', screen.dataset.screen !== state.phase));
  renderStats();
  renderWord();
  elements.readyBest.textContent = state.bestScore.toLocaleString();
}

elements.startButton.addEventListener('click', startGame);
elements.restartButton.addEventListener('click', startGame);
elements.modeButtons.forEach((button) => button.addEventListener('click', selectLanguage));
elements.soundToggle.addEventListener('click', toggleSound);
elements.input.addEventListener('input', handleInput);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && state.phase === 'playing') { clearInterval(timerId); stopMusic(); state.phase = 'ready'; elements.input.disabled = true; render(); elements.startButton.focus(); }
});

render();

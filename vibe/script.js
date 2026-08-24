const ROWS = 8;
const COLS = 6;
const TARGET = 10;
const POINTS_PER_APPLE = 2;
const GAME_DURATION_SECONDS = 60;

const boardElement = document.querySelector('#board');
const scoreElement = document.querySelector('#score');
const totalElement = document.querySelector('#selection-total');
const timerElement = document.querySelector('#timer');
const selectionCard = document.querySelector('#selection-card');
const statusElement = document.querySelector('#status-message');
const finalResultElement = document.querySelector('#final-result');
const finalScoreElement = document.querySelector('#final-score');
const appleCountElement = document.querySelector('#apple-count');
const newGameButton = document.querySelector('#new-game');

let board = [];
let score = 0;
let selection = [];
let selectionTotal = 0;
let isSelecting = false;
let isResolving = false;
let isGameOver = false;
let gameStartedAt = 0;

function randomNumber() {
  return Math.floor(Math.random() * 9) + 1;
}

function createBoard() {
  return Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => randomNumber())
  );
}

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
  const seconds = (totalSeconds % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function updateTimer() {
  if (!gameStartedAt || isGameOver) return;
  const elapsedSeconds = Math.floor((Date.now() - gameStartedAt) / 1000);
  const displayedSeconds = Math.min(elapsedSeconds, GAME_DURATION_SECONDS);
  timerElement.textContent = formatTime(displayedSeconds);
  if (elapsedSeconds >= GAME_DURATION_SECONDS) finishGame();
}

function renderBoard(animate = false) {
  boardElement.innerHTML = '';
  const selectedKeys = new Set(selection.map(({ row, col }) => `${row}-${col}`));

  board.forEach((row, rowIndex) => {
    row.forEach((value, colIndex) => {
      const cell = document.createElement('button');
      const key = `${rowIndex}-${colIndex}`;
      cell.className = value === null ? 'apple-cell empty' : 'apple-cell';
      cell.type = 'button';
      cell.dataset.row = rowIndex;
      cell.dataset.col = colIndex;
      cell.setAttribute('role', 'gridcell');
      cell.setAttribute('aria-label', value === null
        ? `${rowIndex + 1}행 ${colIndex + 1}열, 빈 칸`
        : `${rowIndex + 1}행 ${colIndex + 1}열, 숫자 ${value}`);
      if (value === null) {
        cell.disabled = true;
        boardElement.append(cell);
        return;
      }
      if (selectedKeys.has(key)) {
        cell.classList.add('selected');
      }
      if (animate) cell.classList.add('falling');
      const number = document.createElement('span');
      number.textContent = value;
      if (selectedKeys.has(key)) number.dataset.index = selection.findIndex(item => `${item.row}-${item.col}` === key) + 1;
      cell.append(number);
      boardElement.append(cell);
    });
  });
  const remainingApples = board.flat().filter(value => value !== null).length;
  appleCountElement.textContent = `${remainingApples} apples`;
}

function updateSelectionDisplay() {
  totalElement.textContent = selectionTotal;
  selectionCard.classList.toggle('danger', selectionTotal > TARGET);
  boardElement.classList.toggle('is-danger', selectionTotal > TARGET);
}

function setStatus(message, type = '') {
  statusElement.textContent = message;
  statusElement.className = `status-message ${type}`.trim();
}

function isAdjacent(first, second) {
  const rowGap = Math.abs(first.row - second.row);
  const colGap = Math.abs(first.col - second.col);
  return rowGap <= 1 && colGap <= 1 && (rowGap !== 0 || colGap !== 0);
}

function getCellFromPoint(event) {
  const element = document.elementFromPoint(event.clientX, event.clientY);
  return element?.closest('.apple-cell');
}

function addCell(row, col) {
  if (board[row][col] === null) return;
  const last = selection.at(-1);
  const next = { row, col };
  if (last && last.row === row && last.col === col) return;

  const previousIndex = selection.findIndex(cell => cell.row === row && cell.col === col);
  if (previousIndex !== -1) {
    if (previousIndex === selection.length - 2) {
      selection.pop();
      selectionTotal -= board[row][col];
      renderBoard();
      updateSelectionDisplay();
    }
    return;
  }
  if (last && !isAdjacent(last, next)) return;

  selection.push(next);
  selectionTotal += board[row][col];
  renderBoard();
  updateSelectionDisplay();
  if (selectionTotal > TARGET) {
    setStatus('10을 넘었어요. 선택이 취소됩니다.', 'danger');
    window.setTimeout(cancelSelection, 220);
  } else {
    setStatus(selectionTotal === TARGET ? '좋아요! 손을 떼서 사과를 제거하세요.' : '인접한 사과를 계속 이어보세요.');
  }
}

function beginSelection(cell) {
  if (isResolving || isGameOver) return;
  const row = Number(cell.dataset.row);
  const col = Number(cell.dataset.col);
  isSelecting = true;
  selection = [];
  selectionTotal = 0;
  addCell(row, col);
}

function continueSelection(event) {
  if (!isSelecting || isResolving) return;
  const cell = getCellFromPoint(event);
  if (cell) addCell(Number(cell.dataset.row), Number(cell.dataset.col));
}

function cancelSelection() {
  if (!selection.length && !isSelecting) return;
  isSelecting = false;
  selection = [];
  selectionTotal = 0;
  renderBoard();
  updateSelectionDisplay();
  setStatus('선택이 취소되었습니다. 다시 도전해보세요.');
}

function collapseBoard() {
  const selectedKeys = new Set(selection.map(({ row, col }) => `${row}-${col}`));
  const nextBoard = Array.from({ length: ROWS }, () => Array(COLS).fill(null));

  for (let col = 0; col < COLS; col += 1) {
    const remaining = [];
    for (let row = ROWS - 1; row >= 0; row -= 1) {
      if (!selectedKeys.has(`${row}-${col}`)) remaining.push(board[row][col]);
    }
    for (let row = ROWS - 1, index = 0; row >= 0; row -= 1, index += 1) {
      nextBoard[row][col] = remaining[index] ?? null;
    }
  }
  board = nextBoard;
}

function resolveSelection() {
  if (selectionTotal !== TARGET) {
    cancelSelection();
    return;
  }
  const removedCount = selection.length;
  score += removedCount * POINTS_PER_APPLE;
  scoreElement.textContent = score;
  isResolving = true;
  isSelecting = false;
  setStatus(`${removedCount}개의 사과를 제거했어요! +${removedCount * POINTS_PER_APPLE}점`, 'success');
  document.querySelectorAll('.apple-cell.selected').forEach(cell => cell.classList.add('removing'));

  window.setTimeout(() => {
    collapseBoard();
    selection = [];
    selectionTotal = 0;
    renderBoard(true);
    updateSelectionDisplay();
    isResolving = false;
    if (isGameOver) {
      setStatus(`시간 종료! 최종 점수는 ${score}점입니다.`, 'final');
    } else {
      setStatus('사과를 누른 채 이웃 칸으로 움직여보세요.');
    }
  }, 260);
}

function finishSelection() {
  if (!isSelecting) return;
  resolveSelection();
}

function finishGame() {
  if (isGameOver) return;
  isGameOver = true;
  isSelecting = false;
  timerElement.textContent = formatTime(GAME_DURATION_SECONDS);
  boardElement.classList.add('game-over');
  finalScoreElement.textContent = score;
  finalResultElement.hidden = false;
  if (!isResolving) {
    selection = [];
    selectionTotal = 0;
    renderBoard();
  }
  updateSelectionDisplay();
  setStatus(`시간 종료! 최종 점수는 ${score}점입니다.`, 'final');
}

function startNewGame() {
  score = 0;
  board = createBoard();
  selection = [];
  selectionTotal = 0;
  isSelecting = false;
  isResolving = false;
  isGameOver = false;
  gameStartedAt = Date.now();
  timerElement.textContent = '00:00';
  boardElement.classList.remove('game-over');
  finalResultElement.hidden = true;
  scoreElement.textContent = score;
  renderBoard();
  updateSelectionDisplay();
  setStatus('사과를 누른 채 이웃 칸으로 움직여보세요.');
}

boardElement.addEventListener('pointerdown', event => {
  const cell = event.target.closest('.apple-cell');
  if (!cell || isResolving || isGameOver) return;
  event.preventDefault();
  boardElement.setPointerCapture?.(event.pointerId);
  beginSelection(cell);
});
boardElement.addEventListener('pointermove', continueSelection);
boardElement.addEventListener('pointerover', continueSelection);
window.addEventListener('pointerup', finishSelection);
window.addEventListener('pointercancel', cancelSelection);
newGameButton.addEventListener('click', startNewGame);
window.setInterval(updateTimer, 1000);

startNewGame();

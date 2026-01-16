const boardEl = document.getElementById("board");
const statusEl = document.getElementById("status");
const startBtn = document.getElementById("start");
const resetBtn = document.getElementById("reset");
const playerModeEl = document.getElementById("playerMode");
const boardSizeEl = document.getElementById("boardSize");
const ruleEl = document.getElementById("rule");
const ruleBoxEl = document.getElementById("ruleBox");
const playerSideEl = document.getElementById("playerSide");

let size = 3;
let board = [];
let currentPlayer = "X";
let gameOver = false;
let vsAI = false;
let rule = "normal";
let human = "X";
let ai = "O";

boardSizeEl.onchange = () => {
    ruleBoxEl.style.display = boardSizeEl.value === "10" ? "block" : "none";
};

startBtn.onclick = startGame;
resetBtn.onclick = () => startGame();

function startGame() {
    size = Number(boardSizeEl.value);
    vsAI = playerModeEl.value === "ai";
    rule = ruleEl.value;

    if (playerSideEl) {
        human = playerSideEl.value;
        ai = human === "X" ? "O" : "X";
    }

    board = Array.from({ length: size }, () => Array(size).fill(""));
    currentPlayer = "X";
    gameOver = false;

    boardEl.innerHTML = "";
    boardEl.className = `board-${size}`;

    for (let i = 0; i < size * size; i++) {
        const cell = document.createElement("div");
        cell.className = "cell";
        cell.onclick = () => onCellClick(i);
        boardEl.appendChild(cell);
    }

    statusEl.textContent = `Lượt của ${currentPlayer}`;

    if (vsAI && currentPlayer === ai) {
        setTimeout(aiMove, 300);
    }
}

function onCellClick(index) {
    if (gameOver) return;
    if (vsAI && currentPlayer !== human) return;

    const r = Math.floor(index / size);
    const c = index % size;
    if (board[r][c]) return;

    placeMove(r, c, index, currentPlayer);
    if (checkEnd(r, c, currentPlayer)) return;

    currentPlayer = currentPlayer === "X" ? "O" : "X";
    statusEl.textContent = `Lượt của ${currentPlayer}`;

    if (vsAI && currentPlayer === ai) {
        setTimeout(aiMove, 300);
    }
}

function aiMove() {
    if (gameOver) return;

    let move;

    if (size === 3) {
        move = minimaxMove();
    } else {
        move = expertMove();
    }

    if (!move) return;

    const idx = move.r * size + move.c;
    placeMove(move.r, move.c, idx, ai);

    if (checkEnd(move.r, move.c, ai)) return;

    currentPlayer = human;
    statusEl.textContent = `Lượt của ${human}`;
}

function minimaxMove() {
    let bestScore = -Infinity;
    let bestMove = null;

    for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
            if (!board[r][c]) {
                board[r][c] = ai;
                const score = minimax(0, false, -Infinity, Infinity);
                board[r][c] = "";

                if (score > bestScore) {
                    bestScore = score;
                    bestMove = { r, c };
                }
            }
        }
    }
    return bestMove;
}

function minimax(depth, isMax, alpha, beta) {
    const result = evaluateBoard();
    if (result !== null) return result - depth * Math.sign(result);

    if (board.flat().every(v => v)) return 0;

    if (depth > 7) return evaluatePosition();

    if (isMax) {
        let maxScore = -Infinity;
        for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) {
                if (!board[r][c]) {
                    board[r][c] = ai;
                    const score = minimax(depth + 1, false, alpha, beta);
                    board[r][c] = "";
                    maxScore = Math.max(maxScore, score);
                    alpha = Math.max(alpha, score);
                    if (beta <= alpha) return maxScore;
                }
            }
        }
        return maxScore;
    } else {
        let minScore = Infinity;
        for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) {
                if (!board[r][c]) {
                    board[r][c] = human;
                    const score = minimax(depth + 1, true, alpha, beta);
                    board[r][c] = "";
                    minScore = Math.min(minScore, score);
                    beta = Math.min(beta, score);
                    if (beta <= alpha) return minScore;
                }
            }
        }
        return minScore;
    }
}

function evaluateBoard() {
    for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
            if (board[r][c]) {
                const player = board[r][c];
                const winLength = size === 3 ? 3 : 5;
                if (getWinCells(r, c, player, winLength).length) {
                    return player === ai ? 10000 : -10000;
                }
            }
        }
    }
    return null;
}

function expertMove() {
    const winMove = findCriticalMove(ai, 5);
    if (winMove) return winMove;

    const blockMove = findCriticalMove(human, 5);
    if (blockMove) return blockMove;

    const fourAI = findPatternMove(ai, 4, 1);
    if (fourAI) return fourAI;

    const fourHuman = findPatternMove(human, 4, 1);
    if (fourHuman) return fourHuman;

    const openThreeAI = findPatternMove(ai, 3, 2);
    if (openThreeAI) return openThreeAI;

    const openThreeHuman = findPatternMove(human, 3, 2);
    if (openThreeHuman) return openThreeHuman;

    const threeAI = findPatternMove(ai, 3, 1);
    if (threeAI) return threeAI;

    const threeHuman = findPatternMove(human, 3, 1);
    if (threeHuman) return threeHuman;

    const twoAI = findPatternMove(ai, 2, 2);
    if (twoAI) return twoAI;

    const twoHuman = findPatternMove(human, 2, 2);
    if (twoHuman) return twoHuman;

    return advancedHeuristicMove();
}

function findCriticalMove(player, need) {
    for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
            if (!board[r][c]) {
                board[r][c] = player;
                const win = size === 3
                    ? getWinCells(r, c, player, 3).length
                    : (size === 5
                        ? getWinCells(r, c, player, 5).length
                        : (rule === "normal"
                            ? getWinCells(r, c, player, 5).length
                            : getWinCellsBlocked(r, c, player).length));
                board[r][c] = "";
                if (win) return { r, c };
            }
        }
    }
    return null;
}

function findPatternMove(player, length, minOpen) {
    let bestMove = null;
    let bestScore = 0;

    for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
            if (!board[r][c]) {
                board[r][c] = player;
                const score = scorePattern(r, c, player, length, minOpen);
                board[r][c] = "";

                if (score > bestScore) {
                    bestScore = score;
                    bestMove = { r, c };
                }
            }
        }
    }
    return bestScore > 0 ? bestMove : null;
}

function scorePattern(r, c, player, targetLength, minOpen) {
    const dirs = [[1,0], [0,1], [1,1], [1,-1]];
    let maxScore = 0;

    for (const [dr, dc] of dirs) {
        const forward = collect(r, c, player, dr, dc);
        const backward = collect(r, c, player, -dr, -dc);
        const total = forward.length + backward.length + 1;

        if (total >= targetLength) {
            const blocked1 = isBlocked(r, c, dr, dc, forward.length);
            const blocked2 = isBlocked(r, c, -dr, -dc, backward.length);
            const openEnds = 2 - (blocked1 ? 1 : 0) - (blocked2 ? 1 : 0);

            if (openEnds >= minOpen) {
                const score = Math.pow(total, 3) * (openEnds + 1);
                maxScore = Math.max(maxScore, score);
            }
        }
    }
    return maxScore;
}

function advancedHeuristicMove() {
    let best = null;
    let bestScore = -Infinity;

    const candidates = getCandidateMoves();

    for (const {r, c} of candidates) {
        const aiScore = evaluatePosition2(r, c, ai);
        const humanScore = evaluatePosition2(r, c, human);
        const positionBonus = getPositionBonus(r, c);
        const threatScore = evaluateThreat(r, c);

        const score = aiScore * 1.2 + humanScore * 1.1 + positionBonus + threatScore * 50;

        if (score > bestScore) {
            bestScore = score;
            best = { r, c };
        }
    }
    return best || getCandidateMoves()[0];
}

function evaluateThreat(r, c) {
    let threat = 0;
    const dirs = [[1,0], [0,1], [1,1], [1,-1]];

    for (const [dr, dc] of dirs) {
        board[r][c] = ai;
        const aiCount = collect(r, c, ai, dr, dc).length + collect(r, c, ai, -dr, -dc).length + 1;
        board[r][c] = "";

        board[r][c] = human;
        const humanCount = collect(r, c, human, dr, dc).length + collect(r, c, human, -dr, -dc).length + 1;
        board[r][c] = "";

        if (aiCount >= 3) threat += aiCount * 2;
        if (humanCount >= 3) threat += humanCount;
    }
    return threat;
}

function getCandidateMoves() {
    const candidates = new Set();

    if (board.flat().every(v => !v)) {
        const mid = Math.floor(size / 2);
        return [{ r: mid, c: mid }];
    }

    for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
            if (board[r][c]) {
                for (let dr = -2; dr <= 2; dr++) {
                    for (let dc = -2; dc <= 2; dc++) {
                        const nr = r + dr;
                        const nc = c + dc;
                        if (nr >= 0 && nr < size && nc >= 0 && nc < size && !board[nr][nc]) {
                            candidates.add(`${nr},${nc}`);
                        }
                    }
                }
            }
        }
    }

    return Array.from(candidates).map(key => {
        const [r, c] = key.split(',').map(Number);
        return { r, c };
    });
}

function evaluatePosition2(r, c, player) {
    let score = 0;
    const dirs = [[1,0], [0,1], [1,1], [1,-1]];

    for (const [dr, dc] of dirs) {
        const forward = collect(r, c, player, dr, dc);
        const backward = collect(r, c, player, -dr, -dc);
        const total = forward.length + backward.length + 1;

        const blocked1 = isBlocked(r, c, dr, dc, forward.length);
        const blocked2 = isBlocked(r, c, -dr, -dc, backward.length);
        const openEnds = 2 - (blocked1 ? 1 : 0) - (blocked2 ? 1 : 0);

        if (total >= 4) score += 500000 * (openEnds + 1);
        else if (total === 3) score += 5000 * (openEnds + 1);
        else if (total === 2) score += 500 * (openEnds + 1);
        else if (total === 1) score += 50 * openEnds;
    }

    return score;
}

function getPositionBonus(r, c) {
    const mid = (size - 1) / 2;
    const distFromCenter = Math.abs(r - mid) + Math.abs(c - mid);
    return (size * 2 - distFromCenter) * 3;
}

function evaluatePosition() {
    let score = 0;
    for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
            if (board[r][c] === ai) {
                score += evaluatePosition2(r, c, ai);
            } else if (board[r][c] === human) {
                score -= evaluatePosition2(r, c, human);
            }
        }
    }
    return score / 10000;
}

function placeMove(r, c, index, player) {
    board[r][c] = player;
    const cell = boardEl.children[index];
    cell.textContent = player;

    if (player === "X") {
        cell.style.color = "#000";
        cell.style.backgroundColor = "#fff";
    } else {
        cell.style.backgroundColor = "#000";
        cell.style.color = "#fff";
    }
}

function checkEnd(r, c, player) {
    let winCells = [];

    if (size === 3) {
        winCells = getWinCells(r, c, player, 3);
    } else if (size === 5) {
        winCells = getWinCells(r, c, player, 5);
    } else if (size === 10) {
        winCells = rule === "normal"
            ? getWinCells(r, c, player, 5)
            : getWinCellsBlocked(r, c, player);
    }

    if (winCells.length) {
        winCells.forEach(([rr, cc]) => {
            boardEl.children[rr * size + cc].classList.add("win");
        });
        statusEl.textContent = `${player} thắng!`;
        gameOver = true;
        return true;
    }

    if (size === 3 && board.flat().every(v => v)) {
        statusEl.textContent = "Hòa!";
        gameOver = true;
        return true;
    }
    return false;
}

function getWinCells(r, c, player, need) {
    const dirs = [[1,0],[0,1],[1,1],[1,-1]];

    for (const [dr, dc] of dirs) {
        const cells = [[r, c]];
        cells.push(...collect(r, c, player, dr, dc));
        cells.push(...collect(r, c, player, -dr, -dc));
        if (cells.length >= need) return cells.slice(0, need);
    }
    return [];
}

function collect(r, c, player, dr, dc) {
    const res = [];
    let i = r + dr;
    let j = c + dc;
    while (i >= 0 && i < size && j >= 0 && j < size && board[i][j] === player) {
        res.push([i, j]);
        i += dr;
        j += dc;
    }
    return res;
}

function getWinCellsBlocked(r, c, player) {
    const dirs = [[1,0],[0,1],[1,1],[1,-1]];

    for (const [dr, dc] of dirs) {
        const forward = collect(r, c, player, dr, dc);
        const backward = collect(r, c, player, -dr, -dc);
        const cells = [[r, c], ...forward, ...backward];

        if (cells.length < 5) continue;

        const block1 = isBlocked(r, c, dr, dc, forward.length);
        const block2 = isBlocked(r, c, -dr, -dc, backward.length);

        if (!(block1 && block2)) {
            return cells.slice(0, 5);
        }
    }
    return [];
}

function isBlocked(r, c, dr, dc, step) {
    const i = r + dr * (step + 1);
    const j = c + dc * (step + 1);
    if (i < 0 || i >= size || j < 0 || j >= size) return true;
    return board[i][j] !== "";
}
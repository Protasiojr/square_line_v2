/**
 * Square Line V2 - Jogo de Pontos e Linhas
 * Baseado no clássico jogo "Dots and Boxes"
 */

// Game Configuration
let GRID_COLS = 10; // default 10 columns
let GRID_ROWS = 10; // default 10 rows
let POINTS_PER_SQUARE = 5; // Configurable points per square

// Game State
let gameState = {
    isStarted: false,
    currentPlayer: 'blue',
    selectedPlayer: 'blue',
    // activePlayers defines the turn order depending on selected player count
    activePlayers: ['blue','red'],
    scores: {
        blue: 0,
        red: 0,
        green: 0,
        black: 0
    },
    avatars: {
        blue: null,
        red: null,
        green: null,
        black: null
    },
    horizontalLines: [], // Array to track horizontal lines
    verticalLines: [],   // Array to track vertical lines
    squares: [],         // Array to track completed squares
    totalSquares: (GRID_ROWS - 1) * (GRID_COLS - 1)
};

// DOM Elements
const gameBoard = document.getElementById('gameBoard');
const scoreBlue = document.getElementById('scoreBlue');
const scoreRed = document.getElementById('scoreRed');
const scoreGreen = document.getElementById('scoreGreen');
const scoreBlack = document.getElementById('scoreBlack');
const currentTurn = document.getElementById('currentTurn');
const gameStatus = document.getElementById('gameStatus');
const btnStart = document.getElementById('btnStart');
const btnRestart = document.getElementById('btnRestart');
const btnBlue = document.getElementById('btnBlue');
const btnRed = document.getElementById('btnRed');
const btnBlack = document.getElementById('btnBlack');
const btnGreen = document.getElementById('btnGreen');

// Initialize game when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeGame();
});

// Mapping color => label
const PLAYER_LABELS = {
    blue: 'Azul',
    red: 'Vermelho',
    green: 'Verde',
    black: 'Preto'
};

/**
 * Initialize the game board
 */
function initializeGame() {
    createGameBoard();
    // Apply any configured avatars to the UI and update display
    applyAvatarToUI('blue');
    applyAvatarToUI('red');
    applyAvatarToUI('green');
    applyAvatarToUI('black');
    // ensure UI visibility matches current activePlayers
    updatePlayerUIVisibility();
    updateDisplay();
    // Create cursor-follow avatar indicator and attach events to game board
    createCursorAvatar();
    if (gameBoard) {
        gameBoard.addEventListener('mousemove', onGameBoardMouseMove);
        gameBoard.addEventListener('mouseenter', onGameBoardMouseEnter);
        gameBoard.addEventListener('mouseleave', onGameBoardMouseLeave);
    }
}

/**
 * Create the game board with points, lines, and squares
 */
function createGameBoard() {
    gameBoard.innerHTML = '';
    
    // Determine spacing dynamically to fit board wrapper
    const wrapper = document.querySelector('.game-board-wrapper');
    const wrapperWidth = Math.max(300, wrapper ? wrapper.clientWidth : 800);
    const wrapperHeight = Math.max(300, wrapper ? wrapper.clientHeight : 600);
    const padding = 30; // matches CSS padding
    const usableWidth = wrapperWidth - padding * 2;
    const usableHeight = wrapperHeight - padding * 2;
    const spacingX = Math.floor(usableWidth / Math.max(1, GRID_COLS - 1));
    const spacingY = Math.floor(usableHeight / Math.max(1, GRID_ROWS - 1));
    const spacing = Math.max(24, Math.min(spacingX, spacingY));

    // Update CSS grid to match columns/rows and spacing
    gameBoard.style.gridTemplateColumns = `repeat(${GRID_COLS}, ${spacing}px)`;
    gameBoard.style.gridTemplateRows = `repeat(${GRID_ROWS}, ${spacing}px)`;
    gameBoard.style.width = `${spacing * (GRID_COLS - 1) + padding * 2}px`;
    gameBoard.style.height = `${spacing * (GRID_ROWS - 1) + padding * 2}px`;

    // Create points (GRID_ROWS x GRID_COLS)
    for (let row = 0; row < GRID_ROWS; row++) {
        for (let col = 0; col < GRID_COLS; col++) {
            const point = document.createElement('div');
            point.className = 'point disabled';
            point.style.left = `${col * spacing + padding}px`;
            point.style.top = `${row * spacing + padding}px`;
            point.dataset.row = row;
            point.dataset.col = col;
            gameBoard.appendChild(point);
        }
    }

    // Create horizontal lines (GRID_ROWS x (GRID_COLS - 1))
    for (let row = 0; row < GRID_ROWS; row++) {
        for (let col = 0; col < GRID_COLS - 1; col++) {
            const line = document.createElement('div');
            line.className = 'line horizontal';
            line.style.left = `${col * spacing + padding + spacing / 2}px`;
            line.style.top = `${row * spacing + padding}px`;
            line.dataset.row = row;
            line.dataset.col = col;
            line.dataset.direction = 'horizontal';
            line.addEventListener('click', () => handleLineClick(line, 'horizontal', row, col));
            gameBoard.appendChild(line);
        }
    }

    // Create vertical lines ((GRID_ROWS - 1) x GRID_COLS)
    for (let row = 0; row < GRID_ROWS - 1; row++) {
        for (let col = 0; col < GRID_COLS; col++) {
            const line = document.createElement('div');
            line.className = 'line vertical';
            line.style.left = `${col * spacing + padding}px`;
            line.style.top = `${row * spacing + padding + spacing / 2}px`;
            line.dataset.row = row;
            line.dataset.col = col;
            line.dataset.direction = 'vertical';
            line.addEventListener('click', () => handleLineClick(line, 'vertical', row, col));
            gameBoard.appendChild(line);
        }
    }

    // Create squares ((GRID_ROWS - 1) x (GRID_COLS - 1))
    for (let row = 0; row < GRID_ROWS - 1; row++) {
        for (let col = 0; col < GRID_COLS - 1; col++) {
            const square = document.createElement('div');
            square.className = 'square';
            square.style.left = `${col * spacing + padding + spacing / 2}px`;
            square.style.top = `${row * spacing + padding + spacing / 2}px`;
            square.dataset.row = row;
            square.dataset.col = col;
            gameBoard.appendChild(square);
        }
    }
    
    // Initialize game state arrays
    gameState.horizontalLines = Array(GRID_ROWS).fill(null).map(() => Array(GRID_COLS - 1).fill(null));
    gameState.verticalLines = Array(GRID_ROWS - 1).fill(null).map(() => Array(GRID_COLS).fill(null));
    gameState.squares = Array(GRID_ROWS - 1).fill(null).map(() => Array(GRID_COLS - 1).fill(null));
    gameState.totalSquares = (GRID_ROWS - 1) * (GRID_COLS - 1);
}

/**
 * Handle line click event
 */
function handleLineClick(line, direction, row, col) {
    if (!gameState.isStarted) {
        updateStatus('Clique em "Iniciar Jogo" para começar', 'warning');
        return;
    }
    
    // Check if line is already drawn
    if (direction === 'horizontal' && gameState.horizontalLines[row][col] !== null) {
        return;
    }
    if (direction === 'vertical' && gameState.verticalLines[row][col] !== null) {
        return;
    }
    
    // Draw the line
    drawLine(line, direction, row, col, gameState.currentPlayer);
    
    // Check if any squares were completed
    const squaresCompleted = checkForCompletedSquares(row, col, direction);
    
    if (squaresCompleted > 0) {
        // Player completed square(s) — award points and keep the turn
        updateStatus(`${PLAYER_LABELS[gameState.currentPlayer] || gameState.currentPlayer} completou ${squaresCompleted} quadrado(s) e joga novamente.`, 'success');
        // Do NOT switch player; player plays again
    } else {
        // No square completed: pass to next player
        switchPlayer();
    }

    // Check if game is over
    checkGameOver();
}

/**
 * Draw a line on the board
 */
function drawLine(line, direction, row, col, player) {
    line.classList.add(`drawn-${player}`);
    
    if (direction === 'horizontal') {
        gameState.horizontalLines[row][col] = player;
    } else {
        gameState.verticalLines[row][col] = player;
    }
}

/**
 * Check for completed squares after a line is drawn
 */
function checkForCompletedSquares(row, col, direction) {
    let squaresCompleted = 0;
    
    if (direction === 'horizontal') {
        // Check square above the line (if exists)
        if (row > 0) {
            if (isSquareComplete(row - 1, col)) {
                completeSquare(row - 1, col, gameState.currentPlayer);
                squaresCompleted++;
            }
        }
        // Check square below the line (if exists)
        if (row < GRID_ROWS - 1) {
            if (isSquareComplete(row, col)) {
                completeSquare(row, col, gameState.currentPlayer);
                squaresCompleted++;
            }
        }
    } else {
        // Check square to the left of the line (if exists)
        if (col > 0) {
            if (isSquareComplete(row, col - 1)) {
                completeSquare(row, col - 1, gameState.currentPlayer);
                squaresCompleted++;
            }
        }
        // Check square to the right of the line (if exists)
        if (col < GRID_COLS - 1) {
            if (isSquareComplete(row, col)) {
                completeSquare(row, col, gameState.currentPlayer);
                squaresCompleted++;
            }
        }
    }
    
    return squaresCompleted;
}

/**
 * Check if a square is complete (all 4 sides are drawn)
 */
function isSquareComplete(row, col) {
    // Top line
    if (gameState.horizontalLines[row][col] === null) return false;
    // Bottom line
    if (gameState.horizontalLines[row + 1][col] === null) return false;
    // Left line
    if (gameState.verticalLines[row][col] === null) return false;
    // Right line
    if (gameState.verticalLines[row][col + 1] === null) return false;
    
    return true;
}

/**
 * Complete a square and award points
 */
function completeSquare(row, col, player) {
    if (gameState.squares[row][col] !== null) return; // Already completed
    
    gameState.squares[row][col] = player;
    gameState.scores[player] += POINTS_PER_SQUARE;
    
    // Find and update the square element
    const square = document.querySelector(`.square[data-row="${row}"][data-col="${col}"]`);
    if (square) {
        square.classList.add(player);
        // Add points number inside the square
        square.textContent = POINTS_PER_SQUARE;
    }
    
    updateDisplay();
}

/**
 * Switch to the other player
 */
function switchPlayer() {
    // rotate through activePlayers
    const list = gameState.activePlayers;
    if (!list || list.length === 0) return;
    const idx = list.indexOf(gameState.currentPlayer);
    const next = idx === -1 ? 0 : (idx + 1) % list.length;
    gameState.currentPlayer = list[next];
    updateDisplay();
}

/**
 * Check if the game is over
 */
function checkGameOver() {
    const completedSquares = gameState.squares.flat().filter(s => s !== null).length;
    
    if (completedSquares === gameState.totalSquares) {
        endGame();
    }
}

/**
 * End the game and show the winner
 */
function endGame() {
    gameState.isStarted = false;
    btnStart.disabled = false;
    btnRestart.disabled = true;
    
    const winnerContent = document.getElementById('winnerContent');
    // Determine winner among active players
    const active = gameState.activePlayers && gameState.activePlayers.length ? gameState.activePlayers : ['blue','red'];
    let best = null;
    active.forEach(c => {
        const sc = gameState.scores[c] || 0;
        if (best === null || sc > best.score) best = { color: c, score: sc };
    });
    // Check for ties
    const topScore = best ? best.score : 0;
    const tied = active.filter(c => (gameState.scores[c] || 0) === topScore);
    if (tied.length > 1) {
        // Draw
        winnerContent.innerHTML = `
            <div class="winner-trophy">🤝</div>
            <div class="draw-text">Empate!</div>
            <div class="winner-score">Placar: ${active.map(c => `${PLAYER_LABELS[c]} ${gameState.scores[c]||0}`).join(' - ')}</div>
        `;
    } else {
        const winner = best.color;
        const label = PLAYER_LABELS[winner] || winner;
        winnerContent.innerHTML = `
            <div class="winner-trophy">🏆</div>
            <div class="winner-text">Jogador ${label} Venceu!</div>
            <div class="winner-score">Placar: ${active.map(c => `${PLAYER_LABELS[c]} ${gameState.scores[c]||0}`).join(' - ')}</div>
        `;
    }
    
    // Show modal
    const modal = new bootstrap.Modal(document.getElementById('winnerModal'));
    modal.show();
    
    updateStatus('Jogo finalizado!', 'success');
}

/**
 * Start the game
 */
function startGame() {
    if (gameState.isStarted) return;
    
    gameState.isStarted = true;
    // Ensure selectedPlayer is in activePlayers
    if (!gameState.activePlayers.includes(gameState.selectedPlayer)) {
        gameState.currentPlayer = gameState.activePlayers[0];
    } else {
        gameState.currentPlayer = gameState.selectedPlayer;
    }
    btnStart.disabled = true;
    btnRestart.disabled = false;
    
    updateStatus('Jogo iniciado! Clique nas linhas para desenhar.', 'success');
    updateDisplay();
}

/**
 * Restart the game
 */
function restartGame() {
    // Reset game state
    gameState.isStarted = false;
    gameState.currentPlayer = gameState.selectedPlayer;
    gameState.scores = { blue: 0, red: 0, green: 0, black: 0 };
    
    // Recreate the board
    createGameBoard();
    
    // Reset buttons
    btnStart.disabled = false;
    btnRestart.disabled = true;
    
    updateStatus('Jogo reiniciado. Clique em "Iniciar Jogo" para começar.', 'warning');
    updateDisplay();
}

/**
 * Select player color
 */
function selectPlayer(color) {
    if (gameState.isStarted) return;
    
    gameState.selectedPlayer = color;
    gameState.currentPlayer = color;
    
    // Update button states (clear all then add active to selected)
    document.querySelectorAll('.player-btn').forEach(b => b.classList.remove('active'));
    const btn = document.getElementById('btn' + (color.charAt(0).toUpperCase() + color.slice(1)));
    if (btn) btn.classList.add('active');
    
    updateDisplay();
}

/**
 * Update the display
 */
function updateDisplay() {
    // Update scores
    scoreBlue.textContent = gameState.scores.blue;
    scoreRed.textContent = gameState.scores.red;
    if (scoreGreen) scoreGreen.textContent = gameState.scores.green || 0;
    if (scoreBlack) scoreBlack.textContent = gameState.scores.black || 0;
    
    // Update current turn indicator
    currentTurn.className = `current-turn turn-${gameState.currentPlayer}`;
    const avatarUrl = gameState.avatars[gameState.currentPlayer];
    const avatarHtml = avatarUrl ? `<img src="${avatarUrl}" class="avatar-img me-2"/>` : `<i class="bi bi-circle-fill me-2"></i>`;
    const label = PLAYER_LABELS[gameState.currentPlayer] || gameState.currentPlayer;
    currentTurn.innerHTML = `${avatarHtml}${label}`;
    // Update cursor avatar appearance when turn changes
    updateCursorAvatarAppearance();
}

// --- Cursor avatar indicator ---
function createCursorAvatar() {
    if (document.getElementById('cursorAvatar')) return;
    const el = document.createElement('div');
    el.id = 'cursorAvatar';
    el.style.display = 'none';
    el.innerHTML = `<div class="cursor-avatar-inner"><img class="cursor-avatar-img" src="" alt="avatar"><div class="cursor-avatar-bar"></div></div>`;
    document.body.appendChild(el);
    updateCursorAvatarAppearance();
}

function updateCursorAvatarAppearance() {
    const el = document.getElementById('cursorAvatar');
    if (!el) return;
    const img = el.querySelector('.cursor-avatar-img');
    const inner = el.querySelector('.cursor-avatar-inner');
    const bar = el.querySelector('.cursor-avatar-bar');
    const colorMap = {
        blue: getComputedStyle(document.documentElement).getPropertyValue('--line-blue').trim() || '#3a7bd5',
        red: getComputedStyle(document.documentElement).getPropertyValue('--line-red').trim() || '#ff4b2b',
        green: getComputedStyle(document.documentElement).getPropertyValue('--line-green').trim() || '#2ca14b',
        black: getComputedStyle(document.documentElement).getPropertyValue('--line-black').trim() || '#2b2b2b'
    };
    const color = colorMap[gameState.currentPlayer] || colorMap.blue;
    const avatarUrl = gameState.avatars[gameState.currentPlayer];
    if (avatarUrl) {
        img.src = avatarUrl;
        img.style.display = '';
        inner.classList.remove('no-avatar');
        inner.style.borderColor = color;
        if (bar) bar.style.background = color;
    } else {
        // No avatar: use colored circle visual
        img.src = '';
        img.style.display = 'none';
        inner.classList.add('no-avatar');
        inner.style.borderColor = color;
        inner.style.background = color;
        if (bar) bar.style.background = color;
    }
}

function onGameBoardMouseMove(e) {
    const el = document.getElementById('cursorAvatar');
    if (!el) return;
    // Position below the cursor
    const offsetY = 22; // pixels below cursor
    el.style.left = `${e.clientX}px`;
    el.style.top = `${e.clientY + offsetY}px`;
}

function onGameBoardMouseEnter(e) {
    const el = document.getElementById('cursorAvatar');
    if (!el) return;
    el.style.display = 'block';
}

function onGameBoardMouseLeave(e) {
    const el = document.getElementById('cursorAvatar');
    if (!el) return;
    el.style.display = 'none';
}

/**
 * Handle avatar file selection and read as DataURL
 */
function handleAvatarFile(event, color) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        gameState.avatars[color] = e.target.result;
        applyAvatarToUI(color);
        updateDisplay();
    };
    reader.readAsDataURL(file);
}

/**
 * Apply avatar image to scoreboard icon for a color
 */
function applyAvatarToUI(color) {
    const icon = document.querySelector(`.score-${color} .score-icon`);
    if (!icon) return;
    const url = gameState.avatars[color];
    if (url) {
        icon.innerHTML = `<img src="${url}" class="avatar-img"/>`;
    } else {
        icon.innerHTML = `<i class="bi bi-circle-fill"></i>`;
    }
}

/**
 * Update points per square configuration
 */
function updatePointsPerSquare() {
    const input = document.getElementById('pointsPerSquare');
    const value = parseInt(input.value);
    if (value >= 1 && value <= 10) {
        POINTS_PER_SQUARE = value;
    }
}

/**
 * Update grid configuration
 */
function updateGridConfig() {
    const columnsInput = document.getElementById('gridColumns');
    const rowsInput = document.getElementById('gridRows');
    const columns = parseInt(columnsInput.value);
    const rows = parseInt(rowsInput.value);
    
    if (columns >= 3 && columns <= 15 && rows >= 3 && rows <= 15) {
        GRID_COLS = columns; // Update grid columns
        GRID_ROWS = rows;    // Update grid rows
        // Rebuild the game board with new configuration
        initializeGame();
        updateStatus(`Grade configurada para ${columns}x${rows} pontos!`, 'success');
    } else {
        updateStatus('Valores inválidos! Use entre 3 e 15.', 'warning');
    }
}

/**
 * Set active players count and update UI
 */
function setPlayerCount(count) {
    const order = ['blue','red','green','black'];
    gameState.activePlayers = order.slice(0, count);
    // Show/hide scoreboard entries and player-select blocks
    updatePlayerUIVisibility();
    // Ensure selected/current player valid
    if (!gameState.activePlayers.includes(gameState.selectedPlayer)) {
        gameState.selectedPlayer = gameState.activePlayers[0];
    }
    updateDisplay();
}

function updatePlayerUIVisibility(){
    // scoreboard
    const greenScore = document.querySelector('.score-green');
    const blackScore = document.querySelector('.score-black');
    if (greenScore) greenScore.style.display = gameState.activePlayers.includes('green') ? '' : 'none';
    if (blackScore) blackScore.style.display = gameState.activePlayers.includes('black') ? '' : 'none';
    // player-select blocks
    document.querySelectorAll('.player-select').forEach(node => {
        const color = node.dataset.color;
        if (!color) return;
        node.style.display = gameState.activePlayers.includes(color) ? '' : 'none';
    });
    // ensure score values exist
    if (!gameState.scores.green) gameState.scores.green = 0;
    if (!gameState.scores.black) gameState.scores.black = 0;
    // adjust scoreboard layout for 3-4 players
    const scoreBoard = document.querySelector('.score-board');
    if (scoreBoard) {
        if (gameState.activePlayers.length >= 3) {
            scoreBoard.classList.add('multi-row');
        } else {
            scoreBoard.classList.remove('multi-row');
        }
    }
}

/**
 * Update game status message
 */
function updateStatus(message, type = 'info') {
    gameStatus.className = 'game-status';
    if (type !== 'info') {
        gameStatus.classList.add(type);
    }
    gameStatus.innerHTML = `<i class="bi bi-info-circle me-2"></i>${message}`;
}

/**
 * Export functions for global access
 */
window.selectPlayer = selectPlayer;
window.startGame = startGame;
window.restartGame = restartGame;
window.updatePointsPerSquare = updatePointsPerSquare;
window.updateGridConfig = updateGridConfig;
window.handleAvatarFile = handleAvatarFile;
window.applyAvatarToUI = applyAvatarToUI;
window.setPlayerCount = setPlayerCount;

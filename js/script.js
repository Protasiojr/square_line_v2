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
    scores: {
        blue: 0,
        red: 0
    },
    avatars: {
        blue: null,
        red: null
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
const currentTurn = document.getElementById('currentTurn');
const gameStatus = document.getElementById('gameStatus');
const btnStart = document.getElementById('btnStart');
const btnRestart = document.getElementById('btnRestart');
const btnBlue = document.getElementById('btnBlue');
const btnRed = document.getElementById('btnRed');

// Initialize game when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeGame();
});

/**
 * Initialize the game board
 */
function initializeGame() {
    createGameBoard();
    // Apply any configured avatars to the UI and update display
    applyAvatarToUI('blue');
    applyAvatarToUI('red');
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
        // Player gets another turn if they completed a square
        updateStatus(`${gameState.currentPlayer === 'blue' ? 'Azul' : 'Vermelho'} completou ${squaresCompleted} quadrado(s) e joga novamente!`, 'success');
    } else {
        // Switch to other player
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
    gameState.currentPlayer = gameState.currentPlayer === 'blue' ? 'red' : 'blue';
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
    
    if (gameState.scores.blue > gameState.scores.red) {
        winnerContent.innerHTML = `
            <div class="winner-trophy">🏆</div>
            <div class="winner-text text-primary">Jogador Azul Venceu!</div>
            <div class="winner-score">Placar: ${gameState.scores.blue} - ${gameState.scores.red}</div>
        `;
    } else if (gameState.scores.red > gameState.scores.blue) {
        winnerContent.innerHTML = `
            <div class="winner-trophy">🏆</div>
            <div class="winner-text text-danger">Jogador Vermelho Venceu!</div>
            <div class="winner-score">Placar: ${gameState.scores.red} - ${gameState.scores.blue}</div>
        `;
    } else {
        winnerContent.innerHTML = `
            <div class="winner-trophy">🤝</div>
            <div class="draw-text">Empate!</div>
            <div class="winner-score">Placar: ${gameState.scores.blue} - ${gameState.scores.red}</div>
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
    gameState.currentPlayer = gameState.selectedPlayer;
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
    gameState.scores = { blue: 0, red: 0 };
    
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
    
    // Update button states
    if (color === 'blue') {
        btnBlue.classList.add('active');
        btnRed.classList.remove('active');
    } else {
        btnRed.classList.add('active');
        btnBlue.classList.remove('active');
    }
    
    updateDisplay();
}

/**
 * Update the display
 */
function updateDisplay() {
    // Update scores
    scoreBlue.textContent = gameState.scores.blue;
    scoreRed.textContent = gameState.scores.red;
    
    // Update current turn indicator
    currentTurn.className = `current-turn turn-${gameState.currentPlayer}`;
    const avatarUrl = gameState.avatars[gameState.currentPlayer];
    const avatarHtml = avatarUrl ? `<img src="${avatarUrl}" class="avatar-img me-2"/>` : `<i class="bi bi-circle-fill me-2"></i>`;
    currentTurn.innerHTML = `${avatarHtml}${gameState.currentPlayer === 'blue' ? 'Azul' : 'Vermelho'}`;
    // Update cursor avatar appearance when turn changes
    updateCursorAvatarAppearance();
}

// --- Cursor avatar indicator ---
function createCursorAvatar() {
    if (document.getElementById('cursorAvatar')) return;
    const el = document.createElement('div');
    el.id = 'cursorAvatar';
    el.style.display = 'none';
    el.innerHTML = `<div class="cursor-avatar-inner"><img class="cursor-avatar-img" src="" alt="avatar"></div>`;
    document.body.appendChild(el);
    updateCursorAvatarAppearance();
}

function updateCursorAvatarAppearance() {
    const el = document.getElementById('cursorAvatar');
    if (!el) return;
    const img = el.querySelector('.cursor-avatar-img');
    const inner = el.querySelector('.cursor-avatar-inner');
    const color = gameState.currentPlayer === 'blue' ? getComputedStyle(document.documentElement).getPropertyValue('--line-blue').trim() : getComputedStyle(document.documentElement).getPropertyValue('--line-red').trim();
    const avatarUrl = gameState.avatars[gameState.currentPlayer];
    if (avatarUrl) {
        img.src = avatarUrl;
        img.style.display = '';
        inner.classList.remove('no-avatar');
        inner.style.borderColor = color || (gameState.currentPlayer === 'blue' ? '#3a7bd5' : '#ff4b2b');
    } else {
        // No avatar: use colored circle visual
        img.src = '';
        img.style.display = 'none';
        inner.classList.add('no-avatar');
        inner.style.borderColor = color || (gameState.currentPlayer === 'blue' ? '#3a7bd5' : '#ff4b2b');
        inner.style.background = color || (gameState.currentPlayer === 'blue' ? 'rgba(58,123,213,0.9)' : 'rgba(255,75,43,0.9)');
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

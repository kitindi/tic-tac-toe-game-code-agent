/* ═══════════════════════════════════════════════════════════
   STAR WARS TIC-TAC-TOE — Game Logic
   Rebels vs Empire · Easy & Hard · Random 1st Player
   ═══════════════════════════════════════════════════════════ */

;(() => {
  'use strict'

  // ── Constants ──
  const REBEL  = 'rebel'
  const EMPIRE = 'empire'
  const WINS   = [
    [0,1,2],[3,4,5],[6,7,8],  // rows
    [0,3,6],[1,4,7],[2,5,8],  // cols
    [0,4,8],[2,4,6]            // diags
  ]
  const WIN_LINE_COORDS = {
    '0,1,2': { x1:17, y1:17, x2:83, y2:17 },
    '3,4,5': { x1:17, y1:50, x2:83, y2:50 },
    '6,7,8': { x1:17, y1:83, x2:83, y2:83 },
    '0,3,6': { x1:17, y1:17, x2:17, y2:83 },
    '1,4,7': { x1:50, y1:17, x2:50, y2:83 },
    '2,5,8': { x1:83, y1:17, x2:83, y2:83 },
    '0,4,8': { x1:12, y1:12, x2:88, y2:88 },
    '2,4,6': { x1:88, y1:12, x2:12, y2:88 },
  }

  // ── State ──
  let playerSide   = REBEL
  let machineSide   = EMPIRE
  let difficulty    = 'easy'
  let board         = Array(9).fill(null)
  let currentPlayer = null   // rebel or empire
  let gameOver      = false
  let scores        = { rebel: 0, empire: 0, draw: 0 }

  // ── DOM refs ──
  const $menuScreen    = document.getElementById('menu-screen')
  const $gameScreen    = document.getElementById('game-screen')
  const $board         = document.getElementById('board')
  const $cells         = [...$board.querySelectorAll('.cell')]
  const $turnText      = document.getElementById('turn-text')
  const $rebelScore    = document.getElementById('rebel-score')
  const $empireScore   = document.getElementById('empire-score')
  const $drawScore     = document.getElementById('draw-score')
  const $resultOverlay = document.getElementById('result-overlay')
  const $resultTitle   = document.getElementById('result-title')
  const $resultSub     = document.getElementById('result-subtitle')
  const $firstNote     = document.getElementById('first-note')
  const $winLine       = document.getElementById('win-line')

  // ── Starfield ──
  function createStars() {
    const sf = document.getElementById('starfield')
    const count = Math.min(200, Math.floor(window.innerWidth * window.innerHeight / 4000))
    for (let i = 0; i < count; i++) {
      const s = document.createElement('div')
      s.className = 'star'
      const size = Math.random() * 2.5 + .5
      s.style.width = s.style.height = `${size}px`
      s.style.left = `${Math.random() * 100}%`
      s.style.top  = `${Math.random() * 100}%`
      s.style.setProperty('--dur', `${Math.random() * 3 + 2}s`)
      s.style.setProperty('--o1', `${Math.random() * .3 + .1}`)
      s.style.setProperty('--o2', `${Math.random() * .5 + .5}`)
      s.style.animationDelay = `${Math.random() * 4}s`
      sf.appendChild(s)
    }
  }

  // ── SVG Marker Builders ──
  function rebelMarkerSVG() {
    // Stylised Starbird / rebel star
    return `<svg class="marker" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <g class="marker-rebel">
        <path d="M50 10 L60 38 L90 38 L66 56 L76 85 L50 67 L24 85 L34 56 L10 38 L40 38 Z"/>
      </g>
    </svg>`
  }

  function empireMarkerSVG() {
    // Imperial cog / hexagon
    return `<svg class="marker" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <g class="marker-empire">
        <polygon points="50,8 88,28 88,72 50,92 12,72 12,28"/>
        <circle cx="50" cy="50" r="18"/>
        <circle cx="50" cy="50" r="6" fill="#4488FF" stroke="none"/>
      </g>
    </svg>`
  }

  function markerForSide(side) {
    return side === REBEL ? rebelMarkerSVG() : empireMarkerSVG()
  }

  // ── Menu Setup ──
  function setupMenu() {
    // Side picker
    document.querySelectorAll('.side-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.side-btn').forEach(b => b.classList.remove('active'))
        btn.classList.add('active')
        playerSide  = btn.dataset.side
        machineSide = playerSide === REBEL ? EMPIRE : REBEL
      })
    })

    // Difficulty picker
    document.querySelectorAll('.diff-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'))
        btn.classList.add('active')
        difficulty = btn.dataset.diff
      })
    })

    // Start
    document.getElementById('start-btn').addEventListener('click', startGame)

    // Back / rematch / menu
    document.getElementById('back-btn').addEventListener('click', goToMenu)
    document.getElementById('menu-btn').addEventListener('click', goToMenu)
    document.getElementById('rematch-btn').addEventListener('click', () => {
      $resultOverlay.classList.remove('show')
      resetBoard()
    })
  }

  // ── Transitions ──
  function goToMenu() {
    $gameScreen.classList.remove('active')
    $resultOverlay.classList.remove('show')
    setTimeout(() => $menuScreen.classList.add('active'), 100)
    scores = { rebel: 0, empire: 0, draw: 0 }
    updateScoreUI()
  }

  function startGame() {
    $menuScreen.classList.remove('active')
    setTimeout(() => {
      $gameScreen.classList.add('active')
      resetBoard()
    }, 100)
  }

  // ── Board ──
  function resetBoard() {
    board = Array(9).fill(null)
    gameOver = false
    $cells.forEach(c => {
      c.innerHTML = ''
      c.className = 'cell'
    })
    // Reset win line
    $winLine.classList.remove('draw')
    $winLine.setAttribute('x1', 0)
    $winLine.setAttribute('y1', 0)
    $winLine.setAttribute('x2', 0)
    $winLine.setAttribute('y2', 0)

    // Random first player
    currentPlayer = Math.random() < 0.5 ? REBEL : EMPIRE
    updateTurnUI()

    // If machine goes first, play after a brief pause
    if (currentPlayer === machineSide) {
      $firstNote.textContent = `${machineSide === EMPIRE ? 'The Empire' : 'The Rebels'} moves first!`
      setTimeout(machineMove, 600)
    } else {
      $firstNote.textContent = `You move first!`
    }
  }

  // ── Cell clicks ──
  $cells.forEach(cell => {
    cell.addEventListener('click', () => {
      if (gameOver || currentPlayer !== playerSide) return
      const idx = +cell.dataset.index
      if (board[idx] !== null) return
      placeMove(idx, playerSide)
      if (!gameOver) {
        currentPlayer = machineSide
        updateTurnUI()
        setTimeout(machineMove, 400)
      }
    })
  })

  function placeMove(idx, side) {
    board[idx] = side
    $cells[idx].innerHTML = markerForSide(side)
    $cells[idx].classList.add('taken')

    const result = checkWin()
    if (result) {
      endGame(result)
    } else if (board.every(c => c !== null)) {
      endGame('draw')
    } else {
      currentPlayer = side === REBEL ? EMPIRE : REBEL
      updateTurnUI()
    }
  }

  // ── Win Detection ──
  function checkWin() {
    for (const combo of WINS) {
      const [a, b, c] = combo
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        return { winner: board[a], combo }
      }
    }
    return null
  }

  // ── End Game ──
  function endGame(result) {
    gameOver = true
    if (result === 'draw') {
      scores.draw++
      $resultTitle.textContent = 'STALEMATE'
      $resultTitle.style.color = '#888'
      $resultSub.textContent = 'The Force is balanced…'
    } else {
      const { winner, combo } = result
      scores[winner]++
      // Highlight winning cells
      combo.forEach(i => $cells[i].classList.add('win-cell'))
      // Draw win line
      drawWinLine(combo)

      if (winner === playerSide) {
        $resultTitle.textContent = 'VICTORY!'
        $resultTitle.style.color = playerSide === REBEL ? '#FF4444' : '#4488FF'
        $resultSub.textContent = playerSide === REBEL
          ? '"The Force will be with you. Always."'
          : '"The power of the dark side is absolute."'
      } else {
        $resultTitle.textContent = 'DEFEAT'
        $resultTitle.style.color = machineSide === REBEL ? '#FF4444' : '#4488FF'
        $resultSub.textContent = machineSide === EMPIRE
          ? '"I find your lack of faith disturbing."'
          : '"Rebellions are built on hope."'
      }
    }
    updateScoreUI()
    setTimeout(() => $resultOverlay.classList.add('show'), result === 'draw' ? 500 : 1200)
  }

  function drawWinLine(combo) {
    const key = combo.join(',')
    const coords = WIN_LINE_COORDS[key]
    if (!coords) return
    $winLine.setAttribute('x1', coords.x1)
    $winLine.setAttribute('y1', coords.y1)
    $winLine.setAttribute('x2', coords.x2)
    $winLine.setAttribute('y2', coords.y2)
    // Trigger animation
    requestAnimationFrame(() => {
      $winLine.classList.add('draw')
    })
  }

  // ── UI Updates ──
  function updateTurnUI() {
    if (currentPlayer === playerSide) {
      $turnText.textContent = 'YOUR TURN'
    } else {
      $turnText.textContent = machineSide === EMPIRE ? 'EMPIRE MOVES' : 'REBELS MOVE'
    }
  }

  function updateScoreUI() {
    $rebelScore.textContent  = scores.rebel
    $empireScore.textContent = scores.empire
    $drawScore.textContent   = scores.draw
  }

  // ══════════════════════════════════════════
  // AI — Easy & Hard
  // ══════════════════════════════════════════

  function machineMove() {
    if (gameOver) return
    const idx = difficulty === 'hard' ? hardMove() : easyMove()
    placeMove(idx, machineSide)
  }

  // ── Easy: pick randomly, but block an imminent win ──
  function easyMove() {
    const empties = board.map((v, i) => v === null ? i : -1).filter(i => i >= 0)

    // 40% chance to just pick randomly (make mistakes)
    if (Math.random() < 0.4) {
      return empties[Math.floor(Math.random() * empties.length)]
    }

    // Check if machine can win right now
    const winMove = findWinningMove(machineSide)
    if (winMove !== null) return winMove

    // Block player from winning
    const blockMove = findWinningMove(playerSide)
    if (blockMove !== null) return blockMove

    // Otherwise random
    return empties[Math.floor(Math.random() * empties.length)]
  }

  // ── Hard: minimax with alpha-beta, but intentionally
  //    sub-optimal ~20% of the time so it's beatable ──
  function hardMove() {
    const empties = board.map((v, i) => v === null ? i : -1).filter(i => i >= 0)

    // ~20% chance to pick a decent (but not optimal) move
    if (Math.random() < 0.2 && empties.length > 2) {
      // Still block if player is about to win
      const blockMove = findWinningMove(playerSide)
      if (blockMove !== null) return blockMove
      // Otherwise random
      return empties[Math.floor(Math.random() * empties.length)]
    }

    // Full minimax with alpha-beta pruning
    let bestScore = -Infinity
    let bestIdx = empties[0]

    for (const idx of empties) {
      board[idx] = machineSide
      const score = minimax(board, 0, false, -Infinity, Infinity)
      board[idx] = null
      if (score > bestScore) {
        bestScore = score
        bestIdx = idx
      }
    }
    return bestIdx
  }

  function minimax(b, depth, isMaximising, alpha, beta) {
    const result = checkWin()
    if (result) {
      return result.winner === machineSide ? 10 - depth : depth - 10
    }
    if (b.every(c => c !== null)) return 0

    if (isMaximising) {
      let best = -Infinity
      for (let i = 0; i < 9; i++) {
        if (b[i] !== null) continue
        b[i] = machineSide
        best = Math.max(best, minimax(b, depth + 1, false, alpha, beta))
        b[i] = null
        alpha = Math.max(alpha, best)
        if (beta <= alpha) break
      }
      return best
    } else {
      let best = Infinity
      for (let i = 0; i < 9; i++) {
        if (b[i] !== null) continue
        b[i] = playerSide
        best = Math.min(best, minimax(b, depth + 1, true, alpha, beta))
        b[i] = null
        beta = Math.min(beta, best)
        if (beta <= alpha) break
      }
      return best
    }
  }

  function findWinningMove(side) {
    for (let i = 0; i < 9; i++) {
      if (board[i] !== null) continue
      board[i] = side
      const w = checkWin()
      board[i] = null
      if (w && w.winner === side) return i
    }
    return null
  }

  // ── Init ──
  createStars()
  setupMenu()
})()

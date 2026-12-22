/*
 * Othello — browser port of my 2022 Java/JavaFX game (github.com/Sisistern123/Othello22).
 * Same rules and modes: play against a friend on one device, or against the computer,
 * which uses the square-weight strategy from the original KI class.
 */
(function () {
  'use strict';

  var root = document.getElementById('othello');
  if (!root) return;

  var EMPTY = 0, BLACK = 1, WHITE = 2;
  var DIRS = [[1, 0], [-1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, 1], [1, -1]];

  // Square weights from the original KI (after the "O-Thell-Us" paper): corners are gold,
  // the squares next to them are dangerous.
  var WEIGHTS = [
    [100, -10, 11, 6, 6, 11, -10, 100],
    [-10, -20, 1, 2, 2, 1, -20, -10],
    [10, 1, 5, 4, 4, 5, 1, 10],
    [6, 2, 4, 2, 2, 4, 2, 6],
    [6, 2, 4, 2, 2, 4, 2, 6],
    [10, 1, 5, 4, 4, 5, 1, 10],
    [-10, -20, 1, 2, 2, 1, -20, -10],
    [100, -10, 11, 6, 6, 11, -10, 100]
  ];

  var board, current, mode, lastMove, busy, over, notice;

  function other(p) { return p === BLACK ? WHITE : BLACK; }
  function name(p) {
    if (mode === 'ai') return p === BLACK ? 'You' : 'Computer';
    return p === BLACK ? 'Black' : 'White';
  }

  /** Stones that a move at (r, c) by player would flip (empty list = not a legal move). */
  function flipsFor(p, r, c) {
    if (board[r][c] !== EMPTY) return [];
    var opp = other(p), all = [];
    DIRS.forEach(function (d) {
      var line = [], x = r + d[0], y = c + d[1];
      while (x >= 0 && x < 8 && y >= 0 && y < 8 && board[x][y] === opp) {
        line.push([x, y]);
        x += d[0];
        y += d[1];
      }
      if (line.length && x >= 0 && x < 8 && y >= 0 && y < 8 && board[x][y] === p) all = all.concat(line);
    });
    return all;
  }

  function legalMoves(p) {
    var moves = [];
    for (var r = 0; r < 8; r++)
      for (var c = 0; c < 8; c++) {
        var f = flipsFor(p, r, c);
        if (f.length) moves.push({ r: r, c: c, flips: f });
      }
    return moves;
  }

  function score(p) {
    var n = 0;
    for (var r = 0; r < 8; r++) for (var c = 0; c < 8; c++) if (board[r][c] === p) n++;
    return n;
  }

  function play(move) {
    board[move.r][move.c] = current;
    move.flips.forEach(function (s) { board[s[0]][s[1]] = current; });
    lastMove = [move.r, move.c];
    advance(other(current));
  }

  /** Hands the turn to `next`, passing if they can't move; ends the game if nobody can. */
  function advance(next) {
    if (legalMoves(next).length) {
      current = next;
    } else if (legalMoves(other(next)).length) {
      notice = name(next) + (mode === 'ai' && next === BLACK ? ' have' : ' has') + ' no legal move and pass' + (mode === 'ai' && next === BLACK ? '.' : 'es.');
      current = other(next);
    } else {
      over = true;
    }
    render();
    if (!over && mode === 'ai' && current === WHITE) computerMove();
  }

  function computerMove() {
    busy = true;
    render();
    setTimeout(function () {
      var moves = legalMoves(WHITE);
      var best = moves[0];
      moves.forEach(function (m) {
        // same comparison as the Java KI: first move with the highest weight wins
        if (WEIGHTS[m.c][m.r] > WEIGHTS[best.c][best.r]) best = m;
      });
      busy = false;
      play(best);
    }, 550);
  }

  function start(m) {
    mode = m;
    board = [];
    for (var r = 0; r < 8; r++) board.push([0, 0, 0, 0, 0, 0, 0, 0]);
    board[3][4] = BLACK; board[4][3] = BLACK;
    board[3][3] = WHITE; board[4][4] = WHITE;
    current = BLACK;
    lastMove = null;
    busy = false;
    over = false;
    notice = '';
    render();
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function disc(p) { return el('span', 'oth-disc ' + (p === BLACK ? 'oth-black' : 'oth-white')); }

  function renderModePicker() {
    root.innerHTML = '';
    var box = el('div', 'oth-picker');
    box.appendChild(el('p', 'oth-question', 'Do you want to play against a friend or against the computer?'));
    var friend = el('button', 'oth-btn', '👥 Against a friend');
    var ai = el('button', 'oth-btn oth-btn--primary', '🤖 Against the computer');
    friend.onclick = function () { start('friend'); };
    ai.onclick = function () { start('ai'); };
    box.appendChild(friend);
    box.appendChild(ai);
    root.appendChild(box);
  }

  function render() {
    if (!mode) return renderModePicker();
    root.innerHTML = '';
    var moves = over || busy || (mode === 'ai' && current === WHITE) ? [] : legalMoves(current);

    // score bar
    var bar = el('div', 'oth-scores');
    [BLACK, WHITE].forEach(function (p) {
      var s = el('div', 'oth-score' + (!over && current === p ? ' oth-score--turn' : ''));
      s.appendChild(disc(p));
      s.appendChild(el('span', 'oth-score-name', name(p)));
      s.appendChild(el('span', 'oth-score-num', String(score(p))));
      bar.appendChild(s);
    });
    root.appendChild(bar);

    // status line
    var status;
    if (over) {
      var b = score(BLACK), w = score(WHITE);
      if (b === w) status = 'Draw!';
      else if (mode === 'ai') status = b > w ? 'You won with ' + b + ' stones! 🎉' : 'The computer won with ' + w + ' stones.';
      else status = (b > w ? 'Black' : 'White') + ' won with ' + Math.max(b, w) + ' stones! 🎉';
    } else if (busy) status = 'Computer is thinking…';
    else status = mode === 'ai' ? 'Your turn' : name(current) + "'s turn";
    var st = el('p', 'oth-status' + (over ? ' oth-status--over' : ''), status);
    st.setAttribute('aria-live', 'polite');
    root.appendChild(st);
    if (notice) root.appendChild(el('p', 'oth-notice', notice));

    // board
    var grid = el('div', 'oth-board');
    grid.setAttribute('role', 'grid');
    for (var r = 0; r < 8; r++)
      for (var c = 0; c < 8; c++) {
        (function (r, c) {
          var move = moves.filter(function (m) { return m.r === r && m.c === c; })[0];
          var cell = el('button', 'oth-cell');
          cell.setAttribute('aria-label', 'Row ' + (r + 1) + ', column ' + (c + 1) +
            (board[r][c] ? ', ' + (board[r][c] === BLACK ? 'black' : 'white') : move ? ', legal move' : ''));
          if (board[r][c]) cell.appendChild(disc(board[r][c]));
          else if (move) { cell.classList.add('oth-legal'); cell.appendChild(el('span', 'oth-hint')); }
          if (lastMove && lastMove[0] === r && lastMove[1] === c) cell.classList.add('oth-last');
          if (move) cell.onclick = function () { notice = ''; play(move); };
          else cell.disabled = true;
          grid.appendChild(cell);
        })(r, c);
      }
    root.appendChild(grid);

    // controls
    var ctr = el('div', 'oth-controls');
    var again = el('button', 'oth-btn' + (over ? ' oth-btn--primary' : ''), over ? 'Play again' : 'Restart');
    again.onclick = function () { start(mode); };
    var change = el('button', 'oth-btn', 'Change mode');
    change.onclick = function () { mode = null; render(); };
    ctr.appendChild(again);
    ctr.appendChild(change);
    root.appendChild(ctr);
  }

  render();
})();

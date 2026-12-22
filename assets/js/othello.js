/*
 * Othello — browser port of my 2022 Java/JavaFX game (github.com/Sisistern123/Othello22).
 * JavaFX can't run in a browser, so the game logic (Othello.java) and the computer
 * opponent (KI.java) are ported to JavaScript here, rule for rule.
 * Two looks: "original" rebuilds the JavaFX window from GUIRunner.java (layout, colours,
 * dialogs and their texts); "modern" is a restyled version that matches this website.
 */
(function () {
  'use strict';

  var root = document.getElementById('othello');
  if (!root) return;

  var EMPTY = 0, BLACK = 1, WHITE = 2;
  var DIRS = [[1, 0], [-1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, 1], [1, -1]];

  // weightMatrix from KI.java: corners are gold, the squares next to them are dangerous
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

  var skin = 'original';
  try { skin = localStorage.getItem('othello.skin') || 'original'; } catch (e) { /* private mode */ }

  var board, current, mode, lastMove, busy, over, passed, dialog;

  function other(p) { return p === BLACK ? WHITE : BLACK; }

  // ---------- game logic (Othello.java) ----------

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
      passed = next;
      current = other(next);
      if (skin === 'original') showDialog(passDialog(next));
    } else {
      over = true;
      if (skin === 'original') showDialog(endDialog());
    }
    render();
    if (!over && mode === 'ai' && current === WHITE) computerMove();
  }

  /** KI.java: the legal move with the highest weight (the first one on a tie). */
  function computerMove() {
    busy = true;
    render();
    setTimeout(function () {
      var moves = legalMoves(WHITE);
      var best = moves[0];
      moves.forEach(function (m) {
        if (WEIGHTS[m.c][m.r] > WEIGHTS[best.c][best.r]) best = m;
      });
      busy = false;
      play(best);
    }, skin === 'original' ? 0 : 550); // the JavaFX version answered instantly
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
    passed = 0;
    render();
  }

  function clickCell(move) {
    if (dialog) return;
    passed = 0;
    play(move);
  }

  // ---------- dialogs (the JavaFX Alerts, word for word) ----------

  function modeDialog() {
    return {
      kind: 'confirm',
      title: 'Select mode',
      header: 'Do you want to play against a friend or against an Artificial Intelligence?',
      text: 'Choose your option.',
      buttons: [
        { label: 'friend', action: function () { start('friend'); } },
        { label: 'Artificial Intelligence', primary: true, action: function () { start('ai'); } },
        // in the original, Cancel just opened the board without the AI
        { label: 'Cancel', action: function () { start('friend'); } }
      ]
    };
  }

  function passDialog(p) {
    return { kind: 'info', title: 'Message', text: 'player ' + p + ' passed.', buttons: [{ label: 'OK', primary: true }] };
  }

  function endDialog() {
    var b = score(BLACK), w = score(WHITE), text;
    if (b > w) text = (mode === 'ai' ? 'Player' : 'Black') + ' has won with ' + b + ' stones.';
    else if (b < w) text = (mode === 'ai' ? 'AI' : 'White') + ' has won with ' + w + ' stones.';
    else text = 'Draw.';
    return { kind: 'info', title: 'Game has ended.', header: 'Who won?', text: text, buttons: [{ label: 'OK', primary: true }] };
  }

  function showDialog(d) { dialog = d; }

  // ---------- rendering ----------

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function render() {
    root.innerHTML = '';
    root.className = 'othello othello--' + skin;
    if (skin === 'original') renderOriginal();
    else renderModern();
    renderControls();
  }

  function playableMoves() {
    if (!mode || over || busy || dialog || (mode === 'ai' && current === WHITE)) return [];
    return legalMoves(current);
  }

  /** GUIRunner.java: a 1000×1000 window, header pane + 8×8 grid of 100px buttons. */
  function renderOriginal() {
    var frame = el('div', 'ocl');
    var win = el('div', 'ocl-window');
    win.setAttribute('aria-label', 'Othello, original JavaFX look');

    var head = el('div', 'ocl-head');
    head.appendChild(el('span', 'ocl-circle ocl-circle--black'));
    head.appendChild(el('span', 'ocl-score ocl-score--black', String(board ? score(BLACK) : 2)));
    head.appendChild(el('span', 'ocl-title', 'Othello'));
    head.appendChild(el('span', 'ocl-score ocl-score--white', String(board ? score(WHITE) : 2)));
    head.appendChild(el('span', 'ocl-circle ocl-circle--white'));
    win.appendChild(head);
    win.appendChild(el('div', 'ocl-divider'));

    var grid = el('div', 'ocl-grid');
    var moves = playableMoves();
    for (var r = 0; r < 8; r++)
      for (var c = 0; c < 8; c++) {
        (function (r, c) {
          var move = moves.filter(function (m) { return m.r === r && m.c === c; })[0];
          var b = el('button', 'ocl-btn');
          var v = board ? board[r][c] : (r === c && (r === 3 || r === 4) ? WHITE : (r + c === 7 && (r === 3 || r === 4) ? BLACK : 0));
          b.setAttribute('aria-label', 'Row ' + (r + 1) + ', column ' + (c + 1) +
            (v ? ', ' + (v === BLACK ? 'black' : 'white') : move ? ', legal move' : ''));
          if (v) b.appendChild(el('span', 'ocl-stone ' + (v === BLACK ? 'ocl-stone--black' : 'ocl-stone--white')));
          else if (move) b.appendChild(el('span', 'ocl-legal'));
          if (move) b.onclick = function () { clickCell(move); };
          grid.appendChild(b);
        })(r, c);
      }
    win.appendChild(grid);

    if (dialog) win.appendChild(renderDialog(dialog));
    frame.appendChild(win);
    root.appendChild(frame);
  }

  function renderDialog(d) {
    var shade = el('div', 'ocl-shade');
    var box = el('div', 'ocl-dialog');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', d.title);
    var bar = el('div', 'ocl-dialog-bar');
    bar.appendChild(el('span', 'ocl-dots'));
    bar.appendChild(el('span', 'ocl-dialog-title', d.title));
    box.appendChild(bar);
    if (d.header) {
      var h = el('div', 'ocl-dialog-header');
      h.appendChild(el('span', '', d.header));
      h.appendChild(el('span', 'ocl-icon ocl-icon--' + d.kind, d.kind === 'confirm' ? '?' : 'i'));
      box.appendChild(h);
    }
    var body = el('div', 'ocl-dialog-body');
    if (!d.header) body.appendChild(el('span', 'ocl-icon ocl-icon--' + d.kind, d.kind === 'confirm' ? '?' : 'i'));
    body.appendChild(el('span', '', d.text));
    box.appendChild(body);
    var btns = el('div', 'ocl-dialog-buttons');
    d.buttons.forEach(function (bt) {
      var b = el('button', 'ocl-dbtn' + (bt.primary ? ' ocl-dbtn--default' : ''), bt.label);
      b.onclick = function () {
        dialog = null;
        if (bt.action) bt.action(); else render();
      };
      btns.appendChild(b);
    });
    box.appendChild(btns);
    shade.appendChild(box);
    setTimeout(function () { var f = box.querySelector('.ocl-dbtn--default'); if (f) f.focus({ preventScroll: true }); }, 0);
    return shade;
  }

  function name(p) {
    if (mode === 'ai') return p === BLACK ? 'You' : 'Computer';
    return p === BLACK ? 'Black' : 'White';
  }

  function disc(p) { return el('span', 'oth-disc ' + (p === BLACK ? 'oth-black' : 'oth-white')); }

  function renderModern() {
    if (!mode) {
      var box = el('div', 'oth-picker');
      box.appendChild(el('p', 'oth-question', 'Do you want to play against a friend or against the computer?'));
      var friend = el('button', 'oth-btn', '👥 Against a friend');
      var ai = el('button', 'oth-btn oth-btn--primary', '🤖 Against the computer');
      friend.onclick = function () { start('friend'); };
      ai.onclick = function () { start('ai'); };
      box.appendChild(friend);
      box.appendChild(ai);
      root.appendChild(box);
      return;
    }
    var moves = playableMoves();

    var bar = el('div', 'oth-scores');
    [BLACK, WHITE].forEach(function (p) {
      var s = el('div', 'oth-score' + (!over && current === p ? ' oth-score--turn' : ''));
      s.appendChild(disc(p));
      s.appendChild(el('span', 'oth-score-name', name(p)));
      s.appendChild(el('span', 'oth-score-num', String(score(p))));
      bar.appendChild(s);
    });
    root.appendChild(bar);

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
    if (passed) {
      var you = mode === 'ai' && passed === BLACK;
      root.appendChild(el('p', 'oth-notice', name(passed) + (you ? ' have no legal move and pass.' : ' has no legal move and passes.')));
    }

    var grid = el('div', 'oth-board');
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
          if (move) cell.onclick = function () { clickCell(move); };
          else cell.disabled = true;
          grid.appendChild(cell);
        })(r, c);
      }
    root.appendChild(grid);
  }

  function renderControls() {
    var ctr = el('div', 'oth-controls');
    if (mode) {
      var again = el('button', 'oth-btn' + (over ? ' oth-btn--primary' : ''), over ? 'Play again' : 'New game');
      again.onclick = function () { dialog = null; start(mode); };
      var change = el('button', 'oth-btn', 'Change mode');
      change.onclick = function () {
        mode = null;
        board = null;
        dialog = skin === 'original' ? modeDialog() : null;
        render();
      };
      ctr.appendChild(again);
      ctr.appendChild(change);
    }
    var sw = el('button', 'oth-btn oth-btn--ghost', skin === 'original' ? 'Switch to modern look' : 'Switch to original look (2022)');
    sw.onclick = function () {
      skin = skin === 'original' ? 'modern' : 'original';
      try { localStorage.setItem('othello.skin', skin); } catch (e) { /* ignore */ }
      if (!mode && skin === 'original') dialog = modeDialog();
      else if (skin === 'modern') dialog = null;
      render();
    };
    ctr.appendChild(sw);
    root.appendChild(ctr);
  }

  // the original opened with the mode dialog in front of the starting position
  if (skin === 'original') dialog = modeDialog();
  render();

  // ---------- the original source files ----------
  document.querySelectorAll('[data-java-src]').forEach(function (d) {
    d.addEventListener('toggle', function () {
      var pre = d.querySelector('pre code');
      if (!d.open || pre.dataset.loaded) return;
      pre.dataset.loaded = '1';
      fetch(d.getAttribute('data-java-src'))
        .then(function (r) { return r.text(); })
        .then(function (t) { pre.textContent = t; })
        .catch(function () { pre.textContent = 'Could not load the file.'; });
    });
  });
})();

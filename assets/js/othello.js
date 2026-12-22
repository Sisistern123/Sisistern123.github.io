/*
 * Othello — my 2022 Java game (github.com/Sisistern123/Othello22) in the browser.
 *
 * Browsers can't run Java or JavaFX, so the code is translated to JavaScript line by line,
 * without changing the logic:
 *   - class Othello  = Game/Othello.java (board, legal moves, flipping, passing, winner)
 *   - class KI       = KI/KI.java: guiNextMove (the JavaFX app's "random" AI) and nextMove (square weights)
 *   - clicked / aiClicked / handle = the click handling of GUI/GUIRunner.java
 * Only the interface is new (it replaces the JavaFX window and its Alert pop-ups).
 */
(function () {
  'use strict';

  var root = document.getElementById('othello');
  if (!root) return;

  // ---------- szte/mi/Move.java ----------
  function Move(x, y) { this.x = x; this.y = y; }

  // ---------- java.util.Random (same numbers as Java for the same seed) ----------
  var MULT = 0x5DEECE66Dn, ADD = 0xBn, MASK = (1n << 48n) - 1n;
  function JavaRandom(seed) { this.seed = (BigInt(seed) ^ MULT) & MASK; }
  JavaRandom.prototype.next = function (bits) {
    this.seed = (this.seed * MULT + ADD) & MASK;
    return Number(BigInt.asIntN(32, this.seed >> BigInt(48 - bits)));
  };
  JavaRandom.prototype.nextInt = function (bound) {
    var r = this.next(31), m = bound - 1;
    if ((bound & m) === 0) return Number((BigInt(bound) * BigInt(r)) >> 31n);
    for (var u = r; ((u - (r = u % bound) + m) | 0) < 0; u = this.next(31));
    return r;
  };

  // ---------- Game/Othello.java ----------
  function Othello() {
    this.EMPTY = 0; this.BLACK = 1; this.WHITE = 2;
    this.legalMoves = [];
    this.down = this.up = this.left = this.right = false;
    this.diagLeftUp = this.diagLeftDown = this.diagRightUp = this.diagRightDown = false;
    this.legalMove = false;
    this.gameEnd = false;
    this.player = 1;
    this.opponent = 0;
    this.passCounter = 0;

    this.board = [];
    for (var i = 0; i < 8; i++) { this.board.push([]); for (var j = 0; j < 8; j++) this.board[i][j] = this.EMPTY; }
    this.board[3][4] = this.BLACK; //b
    this.board[4][3] = this.BLACK;
    this.board[3][3] = this.WHITE; //w
    this.board[4][4] = this.WHITE;
    this.legalMoves.push(new Move(2, 3));
    this.legalMoves.push(new Move(3, 2));
    this.legalMoves.push(new Move(4, 5));
    this.legalMoves.push(new Move(5, 4));
  }
  var O = Othello.prototype;

  O.guiPlay = function (player, x, y) {
    this.guiCalcLegalMoves(player);
    if (this.checkLegalMoves(player, new Move(x, y))) {
      this.directionFlip(player, new Move(x, y));
      this.legalMove = true;
    } else {
      this.legalMove = false;
    }
  };

  O.guiSwitchPlayer = function (x, y) {
    if (arguments.length === 2) this.guiPlay(this.player, x, y);
    if (this.player === 1) {
      this.player = 2;
      this.setOpponent(this.player);
    } else {
      this.player = 1;
      this.setOpponent(this.player);
    }
  };

  O.checkFullBoard = function () {
    for (var i = 0; i < this.board.length; i++)
      for (var j = 0; j < this.board.length; j++)
        if (this.board[i][j] === this.EMPTY) return false;
    return true;
  };

  O.checkWinner = function () {
    if (this.checkFullBoard()) this.gameEnd = true;
    this.guiCalcLegalMoves(this.BLACK);
    if (this.getLegalMoves().length === 0) {
      this.guiCalcLegalMoves(this.WHITE);
      if (this.getLegalMoves().length === 0) this.gameEnd = true;
    }
    // (the Java version also counts the stones and prints the winner to the console)
  };

  O.checkLegalMoves = function (player, move) {
    this.calcLegalMoves(player);
    var legal = false;
    for (var i = 0; i < this.legalMoves.length; i++) {
      var temp = this.legalMoves[i];
      legal = (temp.x === move.x && temp.y === move.y);
      if (legal) return legal;
    }
    return legal;
  };

  O.calcLegalMoves = function (player) {
    this.setOpponent(player);
    this.legalMoves.length = 0;
    for (var x = 0; x < this.board.length; x++)
      for (var y = 0; y < this.board.length; y++)
        if (this.board[x][y] === player) this.directionCheck(player, x, y);
  };

  O.guiCalcLegalMoves = function (player) {
    this.calcLegalMoves(player);
    if (this.legalMoves.length === 0) {
      this.passCounter++;
    } else if (this.passCounter > 1) {
      this.passCounter = 0;
    }
  };

  O.directionCheck = function (player, x, y) {
    this.down = this.directionIncrements(player, x, y, 1, 0);
    this.up = this.directionIncrements(player, x, y, -1, 0);
    this.left = this.directionIncrements(player, x, y, 0, -1);
    this.right = this.directionIncrements(player, x, y, 0, 1);
    this.diagLeftUp = this.directionIncrements(player, x, y, -1, -1);
    this.diagRightUp = this.directionIncrements(player, x, y, -1, 1);
    this.diagRightDown = this.directionIncrements(player, x, y, 1, 1);
    this.diagLeftDown = this.directionIncrements(player, x, y, 1, -1);
  };

  O.flipCheck = function (player, x, y) {
    this.down = this.flipIncrements(player, x, y, 1, 0);
    this.up = this.flipIncrements(player, x, y, -1, 0);
    this.left = this.flipIncrements(player, x, y, 0, -1);
    this.right = this.flipIncrements(player, x, y, 0, 1);
    this.diagLeftUp = this.flipIncrements(player, x, y, -1, -1);
    this.diagRightUp = this.flipIncrements(player, x, y, -1, 1);
    this.diagRightDown = this.flipIncrements(player, x, y, 1, 1);
    this.diagLeftDown = this.flipIncrements(player, x, y, 1, -1);
  };

  O.directionFlip = function (player, move) {
    this.flipCheck(player, move.x, move.y);
    if (this.down) this.flip(player, move, 1, 0);
    if (this.up) this.flip(player, move, -1, 0);
    if (this.left) this.flip(player, move, 0, -1);
    if (this.right) this.flip(player, move, 0, 1);
    if (this.diagLeftUp) this.flip(player, move, -1, -1);
    if (this.diagRightUp) this.flip(player, move, -1, 1);
    if (this.diagRightDown) this.flip(player, move, 1, 1);
    if (this.diagLeftDown) this.flip(player, move, 1, -1);
  };

  O.flip = function (player, move, xIncrement, yIncrement) {
    var board = this.board;
    board[move.x][move.y] = player;
    var x_temp = move.x;
    var y_temp = move.y;
    if (x_temp + xIncrement >= 0 && x_temp + xIncrement <= 7 && y_temp + yIncrement >= 0 && y_temp + yIncrement <= 7) {
      if (board[x_temp + xIncrement][move.y + yIncrement] === this.opponent) {
        while (x_temp + xIncrement >= 0 && x_temp + xIncrement <= 7 && y_temp + yIncrement >= 0 && y_temp + yIncrement <= 7) {
          x_temp += xIncrement;
          y_temp += yIncrement;
          if (board[x_temp][y_temp] === this.opponent) {
            board[x_temp][y_temp] = player;
          } else if (board[x_temp][y_temp] === player) {
            break;
          }
        }
      }
    }
  };

  O.flipIncrements = function (player, x, y, xIncrement, yIncrement) {
    var board = this.board;
    if (x + xIncrement >= 0 && x + xIncrement <= 7 && y + yIncrement >= 0 && y + yIncrement <= 7) {
      if (board[x + xIncrement][y + yIncrement] === this.opponent) {
        while (x + xIncrement >= 0 && x + xIncrement <= 7 && y + yIncrement >= 0 && y + yIncrement <= 7) {
          x += xIncrement;
          y += yIncrement;
          if (board[x][y] === this.EMPTY) {
            return false; //leeres feld existiert mit opponent dazwischen
          } else if (board[x][y] === this.opponent) {
            continue; //wird hochgezählt, wieviele gesandwiched werden
          } else if (board[x][y] === player) {
            return true; //es gibt kein leeres feld zum setzen
          }
        }
      } else {
        return false; //neighbour von player ist direkt player oder empty, es ist kein opponent dazwischen
      }
    }
    return false; //außerhalb des Boards
  };

  O.directionIncrements = function (player, x, y, xIncrement, yIncrement) {
    var board = this.board;
    if (x + xIncrement >= 0 && x + xIncrement <= 7 && y + yIncrement >= 0 && y + yIncrement <= 7) {
      if (board[x + xIncrement][y + yIncrement] === this.opponent) {
        while (x + xIncrement >= 0 && x + xIncrement <= 7 && y + yIncrement >= 0 && y + yIncrement <= 7) {
          x += xIncrement;
          y += yIncrement;
          if (board[x][y] === this.EMPTY) {
            this.legalMoves.push(new Move(x, y));
            return true; //leeres feld existiert mit opponent dazwischen
          } else if (board[x][y] === this.opponent) {
            continue; //wird hochgezählt, wieviele gesandwiched werden
          } else if (board[x][y] === player) {
            return false; //es gibt kein leeres feld zum setzen
          }
        }
      } else {
        return false; //neighbour von player ist direkt player oder empty, es ist kein opponent dazwischen
      }
    }
    return false; //außerhalb des Boards
  };

  O.setOpponent = function (player) {
    if (player === this.BLACK) this.opponent = this.WHITE;
    else if (player === this.WHITE) this.opponent = this.BLACK;
  };

  O.getBoard = function () { return this.board; };
  O.getLegalMoves = function () { return this.legalMoves; };
  O.isGameEnd = function () { return this.gameEnd; };
  O.getOpponent = function () { return this.opponent; };
  O.getPlayer = function () { return this.player; };
  O.getPassCounter = function () { return this.passCounter; };
  O.countOf = function (p) {
    var n = 0;
    for (var i = 0; i < this.board.length; i++)
      for (var j = 0; j < this.board.length; j++)
        if (this.board[i][j] === p) n++;
    return n;
  };
  O.getWhiteScore = function () { return this.countOf(this.WHITE); };
  O.getBlackScore = function () { return this.countOf(this.BLACK); };

  // ---------- KI/KI.java ----------
  //https://courses.cs.washington.edu/courses/cse573/04au/Project/mini1/O-Thell-Us/Othellus.pdf
  var weightMatrix = [
    [100, -10, 11, 6, 6, 11, -10, 100],
    [-10, -20, 1, 2, 2, 1, -20, -10],
    [10, 1, 5, 4, 4, 5, 1, 10],
    [6, 2, 4, 2, 2, 4, 2, 6],
    [6, 2, 4, 2, 2, 4, 2, 6],
    [10, 1, 5, 4, 4, 5, 1, 10],
    [-10, -20, 1, 2, 2, 1, -20, -10],
    [100, -10, 11, 6, 6, 11, -10, 100]
  ];

  function KI() {}
  KI.prototype.init = function (order) {
    if (order === 0) {
      this.player = 1; //black
      this.opponent = 2; //white
    } else if (order === 1) {
      this.player = 2;
      this.opponent = 1;
    }
    this.othello = new Othello();
  };

  /** What the JavaFX app called: a "random" legal move (java.util.Random with seed 0). */
  KI.prototype.guiNextMove = function (prevMove) {
    var othello = this.othello;
    if (prevMove != null) {
      othello.setOpponent(this.opponent);
      othello.directionFlip(this.opponent, new Move(prevMove.x, prevMove.y));
    }
    othello.guiCalcLegalMoves(this.player);
    if (othello.getLegalMoves().length !== 0) {
      var random = othello.getLegalMoves().length;
      var r = new JavaRandom(0); //random move from legalMoves ArrayList
      var randomMove = othello.getLegalMoves()[r.nextInt(random)];
      if (randomMove != null) othello.directionFlip(this.player, randomMove);
      return randomMove;
    }
    return null;
  };

  /** The square-weight strategy (written for the szte.mi framework, which swaps x and y). */
  KI.prototype.nextMove = function (prevMove) {
    var othello = this.othello;
    if (prevMove != null) {
      othello.setOpponent(this.opponent);
      othello.directionFlip(this.opponent, new Move(prevMove.y, prevMove.x));
    }
    othello.guiCalcLegalMoves(this.player);
    if (othello.getLegalMoves().length !== 0) {
      var bestMove = othello.getLegalMoves()[0];
      othello.getLegalMoves().forEach(function (move) {
        if (weightMatrix[move.y][move.x] > weightMatrix[bestMove.y][bestMove.x]) bestMove = move;
      });
      if (bestMove != null) othello.directionFlip(this.player, bestMove);
      return new Move(bestMove.y, bestMove.x);
    }
    return null;
  };

  // ---------- GUI/GUIRunner.java: click handling ----------
  var othello, hello, mode, messages, shownBoard, busy;

  function copyBoard() { return othello.getBoard().map(function (row) { return row.slice(); }); }
  function passed() { messages.push('player ' + othello.getPlayer() + ' passed.'); }

  /** The computer's answer (GUI coordinates: x = row, y = column). */
  function aiAnswer(prevMove) {
    if (mode === 'random') return hello.guiNextMove(prevMove);
    // nextMove was written for the szte.mi framework, which swaps x and y
    var m = hello.nextMove(prevMove == null ? null : new Move(prevMove.y, prevMove.x));
    return m == null ? null : new Move(m.y, m.x);
  }

  function clicked(row, column) {
    var player = othello.getPlayer();
    othello.guiCalcLegalMoves(player);
    var legalMoveExist = othello.getLegalMoves().length !== 0;
    if (legalMoveExist) {
      if (othello.checkLegalMoves(player, new Move(row, column))) {
        othello.guiSwitchPlayer(row, column); //board wird geupdated
        othello.guiCalcLegalMoves(othello.getPlayer());
      }
    } else {
      //geht nur rein, wenn gepasst wird
      passed();
      othello.guiSwitchPlayer(row, column);
    }
  }

  /** Returns the board right after the player's own move (shown while the computer "thinks"). */
  function aiClicked(row, column) {
    var player = othello.getPlayer(), afterPlayer = null;
    othello.calcLegalMoves(player);
    var legalMoveExist = othello.getLegalMoves().length !== 0;
    if (legalMoveExist) {
      if (othello.checkLegalMoves(player, new Move(row, column))) {
        othello.guiSwitchPlayer(row, column); //board wird geupdated
        othello.guiCalcLegalMoves(othello.getPlayer());
        afterPlayer = copyBoard();
        var aiMove = aiAnswer(new Move(row, column));
        if (aiMove != null) {
          othello.guiSwitchPlayer(aiMove.x, aiMove.y);
        } else {
          passed();
          othello.guiSwitchPlayer();
        }
      }
    } else {
      //geht nur rein, wenn gepasst wird
      passed();
      // Fix (not in the 2022 code): hand the turn to the AI first. The original went straight to
      // guiSwitchPlayer(aiMove), which played the AI's move as black (illegal, so it was dropped)
      // and left the human playing white afterwards.
      othello.guiSwitchPlayer();
      var aiMove2 = aiAnswer(null);
      if (aiMove2 != null) {
        othello.guiSwitchPlayer(aiMove2.x, aiMove2.y);
      } else {
        passed();
        othello.guiSwitchPlayer();
      }
    }
    return afterPlayer;
  }

  // always opens in the modern look; the switch to the original look lasts until the page is left
  var skin = 'modern', dialogs = [];
  try { localStorage.removeItem('othello.skin'); } catch (e) { /* older versions remembered the look */ }

  function handle(row, column) {
    if (!othello || othello.isGameEnd() || busy || dialogs.length) return;
    messages = [];
    var afterPlayer = mode === 'friend' ? null : aiClicked(row, column);
    if (mode === 'friend') clicked(row, column);
    othello.checkWinner();
    if (skin === 'original') {
      // the JavaFX app answered instantly and showed Alerts
      messages.forEach(function (m) { dialogs.push(passDialog(m)); });
      if (othello.isGameEnd()) dialogs.push(endDialog());
      render();
    } else if (afterPlayer) {
      busy = true;
      shownBoard = afterPlayer;
      render();
      setTimeout(function () { busy = false; shownBoard = null; render(); }, 500);
    } else {
      render();
    }
  }

  function start(m) {
    mode = m;
    othello = new Othello();
    if (mode !== 'friend') {
      hello = new KI();
      hello.init(1);
    }
    messages = [];
    dialogs = [];
    shownBoard = null;
    busy = false;
    render();
  }

  function winnerText() {
    var b = othello.getBlackScore(), w = othello.getWhiteScore();
    if (b > w) return (mode !== 'friend' ? 'Player' : 'Black') + ' has won with ' + b + ' stones.';
    if (b < w) return (mode !== 'friend' ? 'AI' : 'White') + ' has won with ' + w + ' stones.';
    return 'Draw.';
  }

  // the JavaFX Alerts, word for word
  function modeDialog() {
    return {
      kind: 'confirm', title: 'Select mode',
      header: 'Do you want to play against a friend or against an Artificial Intelligence?',
      text: 'Choose your option.',
      buttons: [
        { label: 'friend', action: function () { start('friend'); } },
        { label: 'Artificial Intelligence', primary: true, action: function () { start('random'); } },
        { label: 'Weighted AI', action: function () { start('weights'); } },
        // in the original, Cancel just opened the board without the AI
        { label: 'Cancel', action: function () { start('friend'); } }
      ]
    };
  }
  function passDialog(text) { return { kind: 'info', title: 'Message', text: text, buttons: [{ label: 'OK', primary: true }] }; }
  function endDialog() {
    return { kind: 'info', title: 'Game has ended.', header: 'Who won?', text: winnerText(), buttons: [{ label: 'OK', primary: true }] };
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function disc(p) { return el('span', 'oth-disc ' + (p === 1 ? 'oth-black' : 'oth-white')); }
  function name(p) {
    if (mode !== 'friend') return p === 1 ? 'You' : 'Computer';
    return p === 1 ? 'Black' : 'White';
  }
  function count(board, p) {
    var n = 0;
    board.forEach(function (row) { row.forEach(function (v) { if (v === p) n++; }); });
    return n;
  }
  function startBoard() { return new Othello().getBoard(); }

  /** Legal squares for the player to move: as in updateBoard(), via checkLegalMoves. */
  function legalSquares(board) {
    var legal = {}, any = false;
    if (othello && !othello.isGameEnd() && !busy) {
      for (var r = 0; r < 8; r++)
        for (var c = 0; c < 8; c++)
          if (board[r][c] === 0 && othello.checkLegalMoves(othello.getPlayer(), new Move(r, c))) { legal[r + ',' + c] = true; any = true; }
    }
    return { legal: legal, any: any };
  }

  function render() {
    root.innerHTML = '';
    root.className = 'othello othello--' + skin;
    if (skin === 'original') renderOriginal();
    else renderModern();
    renderControls();
  }

  function renderModern() {
    if (!mode) {
      var box = el('div', 'oth-picker');
      box.appendChild(el('p', 'oth-question', 'Do you want to play against a friend or against an Artificial Intelligence?'));
      [
        ['friend', '👥 Against a friend', ''],
        ['random', '🎲 Against the AI', 'KI.guiNextMove, as in my JavaFX app'],
        ['weights', '🧠 Against the weighted AI', 'KI.nextMove: prefers corners and edges']
      ].forEach(function (o, i) {
        var b = el('button', 'oth-btn' + (i === 2 ? ' oth-btn--primary' : ''));
        b.appendChild(el('span', '', o[1]));
        if (o[2]) b.appendChild(el('small', 'oth-btn-sub', o[2]));
        b.onclick = function () { start(o[0]); };
        box.appendChild(b);
      });
      root.appendChild(box);
      return;
    }
    var board = shownBoard || othello.getBoard();
    var over = othello.isGameEnd();
    var turn = busy ? 2 : othello.getPlayer();

    var bar = el('div', 'oth-scores');
    [1, 2].forEach(function (p) {
      var s = el('div', 'oth-score' + (!over && turn === p ? ' oth-score--turn' : ''));
      s.appendChild(disc(p));
      s.appendChild(el('span', 'oth-score-name', name(p)));
      s.appendChild(el('span', 'oth-score-num', String(count(board, p))));
      bar.appendChild(s);
    });
    root.appendChild(bar);

    var status = over ? winnerText() : busy ? 'The AI is thinking…' : mode !== 'friend' ? 'Your turn' : name(othello.getPlayer()) + "'s turn";
    var st = el('p', 'oth-status' + (over ? ' oth-status--over' : ''), status);
    st.setAttribute('aria-live', 'polite');
    root.appendChild(st);
    if (messages.length && !busy) root.appendChild(el('p', 'oth-notice', messages.join(' ')));

    var ls = legalSquares(board);
    var grid = el('div', 'oth-board');
    for (var r2 = 0; r2 < 8; r2++)
      for (var c2 = 0; c2 < 8; c2++) {
        (function (r, c) {
          var cell = el('button', 'oth-cell'), v = board[r][c], isLegal = ls.legal[r + ',' + c];
          cell.setAttribute('aria-label', 'Row ' + (r + 1) + ', column ' + (c + 1) +
            (v ? ', ' + (v === 1 ? 'black' : 'white') : isLegal ? ', legal move' : ''));
          if (v) cell.appendChild(disc(v));
          else if (isLegal) { cell.classList.add('oth-legal'); cell.appendChild(el('span', 'oth-hint')); }
          if (isLegal) cell.onclick = function () { handle(r, c); };
          else cell.disabled = true;
          grid.appendChild(cell);
        })(r2, c2);
      }
    root.appendChild(grid);

    if (!over && !busy && !ls.any) {
      // in the JavaFX app you passed by clicking any empty square; this button does that click
      var pass = el('button', 'oth-btn oth-btn--primary oth-pass', 'No legal move: pass');
      pass.onclick = function () {
        for (var r = 0; r < 8; r++) for (var c = 0; c < 8; c++) if (board[r][c] === 0) return handle(r, c);
      };
      var w = el('div', 'oth-controls');
      w.appendChild(pass);
      root.appendChild(w);
    }
  }

  /** GUIRunner.java: a 1000×1000 window, header pane + 8×8 grid of 100px buttons. */
  function renderOriginal() {
    var board = othello ? othello.getBoard() : startBoard();
    var frame = el('div', 'ocl');
    var win = el('div', 'ocl-window');
    win.setAttribute('aria-label', 'Othello, original JavaFX look');

    var head = el('div', 'ocl-head');
    head.appendChild(el('span', 'ocl-circle ocl-circle--black'));
    head.appendChild(el('span', 'ocl-score ocl-score--black', String(count(board, 1))));
    head.appendChild(el('span', 'ocl-title', 'Othello'));
    head.appendChild(el('span', 'ocl-score ocl-score--white', String(count(board, 2))));
    head.appendChild(el('span', 'ocl-circle ocl-circle--white'));
    win.appendChild(head);
    win.appendChild(el('div', 'ocl-divider'));

    var ls = legalSquares(board);
    var grid = el('div', 'ocl-grid');
    for (var r2 = 0; r2 < 8; r2++)
      for (var c2 = 0; c2 < 8; c2++) {
        (function (r, c) {
          var b = el('button', 'ocl-btn'), v = board[r][c], isLegal = ls.legal[r + ',' + c];
          b.setAttribute('aria-label', 'Row ' + (r + 1) + ', column ' + (c + 1) +
            (v ? ', ' + (v === 1 ? 'black' : 'white') : isLegal ? ', legal move' : ''));
          if (v) b.appendChild(el('span', 'ocl-stone ' + (v === 1 ? 'ocl-stone--black' : 'ocl-stone--white')));
          else if (isLegal) b.appendChild(el('span', 'ocl-legal'));
          // as in the JavaFX app: only occupied squares lose their action, so with no legal move
          // any empty square passes
          if (!v && othello) b.onclick = function () { handle(r, c); };
          grid.appendChild(b);
        })(r2, c2);
      }
    win.appendChild(grid);

    var d = !mode ? modeDialog() : dialogs[0];
    if (d) win.appendChild(renderDialog(d));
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
    var icon = function () { return el('span', 'ocl-icon ocl-icon--' + d.kind, d.kind === 'confirm' ? '?' : 'i'); };
    if (d.header) {
      var h = el('div', 'ocl-dialog-header');
      h.appendChild(el('span', '', d.header));
      h.appendChild(icon());
      box.appendChild(h);
    }
    var body = el('div', 'ocl-dialog-body');
    if (!d.header) body.appendChild(icon());
    body.appendChild(el('span', '', d.text));
    box.appendChild(body);
    var btns = el('div', 'ocl-dialog-buttons');
    d.buttons.forEach(function (bt) {
      var b = el('button', 'ocl-dbtn' + (bt.primary ? ' ocl-dbtn--default' : ''), bt.label);
      b.onclick = function () {
        if (bt.action) bt.action();
        else { dialogs.shift(); render(); }
      };
      btns.appendChild(b);
    });
    box.appendChild(btns);
    shade.appendChild(box);
    return shade;
  }

  function renderControls() {
    var ctr = el('div', 'oth-controls');
    if (mode) {
      var over = othello.isGameEnd();
      var again = el('button', 'oth-btn' + (over && skin === 'modern' ? ' oth-btn--primary' : ''), over ? 'Play again' : 'New game');
      again.onclick = function () { start(mode); };
      var change = el('button', 'oth-btn', 'Change mode');
      change.onclick = function () { mode = null; othello = null; dialogs = []; messages = []; render(); };
      ctr.appendChild(again);
      ctr.appendChild(change);
    }
    var sw = el('button', 'oth-btn oth-btn--ghost', skin === 'modern' ? 'Switch to original look (2022)' : 'Switch to modern look');
    sw.onclick = function () {
      skin = skin === 'modern' ? 'original' : 'modern';
      dialogs = [];
      busy = false;
      shownBoard = null;
      render();
    };
    ctr.appendChild(sw);
    root.appendChild(ctr);
  }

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

  // for the equivalence test against the Java classes
  window.__othello22 = {
    Othello: Othello, KI: KI, Move: Move, JavaRandom: JavaRandom,
    debug: { start: start, handle: handle, state: function () { return { othello: othello, hello: hello, messages: messages }; } }
  };
})();

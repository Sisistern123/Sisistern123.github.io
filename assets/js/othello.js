/*
 * Othello — my 2022 Java game (github.com/Sisistern123/Othello22) in the browser.
 *
 * Browsers can't run Java or JavaFX, so the code is translated to JavaScript line by line,
 * without changing the logic:
 *   - class Othello  = Game/Othello.java (board, legal moves, flipping, passing, winner)
 *   - class KI       = KI/KI.java, its square-weight strategy (nextMove)
 *   - clicked / aiClicked / handle = the click handling of GUI/GUIRunner.java
 * Only the interface is new (it replaces the JavaFX window and its Alert pop-ups).
 */
(function () {
  'use strict';

  var root = document.getElementById('othello');
  if (!root) return;

  // ---------- szte/mi/Move.java ----------
  function Move(x, y) { this.x = x; this.y = y; }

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

  /** The computer's answer via KI.nextMove (GUI coordinates: x = row, y = column; KI swaps them). */
  function aiAnswer(prevMove) {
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

  function handle(row, column) {
    if (othello.isGameEnd() || busy) return;
    messages = [];
    var afterPlayer = mode === 'friend' ? null : aiClicked(row, column);
    if (mode === 'friend') clicked(row, column);
    othello.checkWinner();
    if (afterPlayer) {
      // the Java app answered instantly; here the computer's move appears after a short pause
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
    shownBoard = null;
    busy = false;
    render();
  }

  // ---------- interface ----------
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

  function renderPicker() {
    var box = el('div', 'oth-picker');
    box.appendChild(el('p', 'oth-question', 'Do you want to play against a friend or against an Artificial Intelligence?'));
    var friend = el('button', 'oth-btn', '👥 Against a friend');
    var ai = el('button', 'oth-btn oth-btn--primary', '🤖 Against the Artificial Intelligence');
    friend.onclick = function () { start('friend'); };
    ai.onclick = function () { start('ai'); };
    box.appendChild(friend);
    box.appendChild(ai);
    root.appendChild(box);
  }

  function render() {
    root.innerHTML = '';
    if (!mode) return renderPicker();
    var board = shownBoard || othello.getBoard();
    var over = othello.isGameEnd();
    var turn = busy ? 2 : othello.getPlayer();

    var bar = el('div', 'oth-scores');
    [1, 2].forEach(function (p) {
      var s = el('div', 'oth-score' + (!over && turn === p ? ' oth-score--turn' : ''));
      s.appendChild(disc(p));
      s.appendChild(el('span', 'oth-score-name', name(p)));
      var n = 0;
      board.forEach(function (row) { row.forEach(function (v) { if (v === p) n++; }); });
      s.appendChild(el('span', 'oth-score-num', String(n)));
      bar.appendChild(s);
    });
    root.appendChild(bar);

    var status;
    if (over) {
      var b = othello.getBlackScore(), w = othello.getWhiteScore();
      if (b > w) status = (mode !== 'friend' ? 'Player' : 'Black') + ' has won with ' + b + ' stones.';
      else if (b < w) status = (mode !== 'friend' ? 'AI' : 'White') + ' has won with ' + w + ' stones.';
      else status = 'Draw.';
    } else if (busy) status = 'The AI is thinking…';
    else status = mode !== 'friend' ? 'Your turn' : name(othello.getPlayer()) + "'s turn";
    var st = el('p', 'oth-status' + (over ? ' oth-status--over' : ''), status);
    st.setAttribute('aria-live', 'polite');
    root.appendChild(st);
    if (messages.length && !busy) root.appendChild(el('p', 'oth-notice', messages.join(' ')));

    // which empty squares are legal: as in updateBoard(), via checkLegalMoves
    var legal = {}, any = false;
    if (!over && !busy) {
      for (var r = 0; r < 8; r++)
        for (var c = 0; c < 8; c++)
          if (board[r][c] === 0 && othello.checkLegalMoves(othello.getPlayer(), new Move(r, c))) { legal[r + ',' + c] = true; any = true; }
    }

    var grid = el('div', 'oth-board');
    for (var r2 = 0; r2 < 8; r2++)
      for (var c2 = 0; c2 < 8; c2++) {
        (function (r, c) {
          var cell = el('button', 'oth-cell'), v = board[r][c], isLegal = legal[r + ',' + c];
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

    var ctr = el('div', 'oth-controls');
    if (!over && !busy && !any) {
      // in the JavaFX app you passed by clicking any empty square; this button does that click
      var pass = el('button', 'oth-btn oth-btn--primary', 'No legal move: pass');
      pass.onclick = function () {
        for (var r = 0; r < 8; r++) for (var c = 0; c < 8; c++) if (board[r][c] === 0) return handle(r, c);
      };
      ctr.appendChild(pass);
    }
    var again = el('button', 'oth-btn' + (over ? ' oth-btn--primary' : ''), over ? 'Play again' : 'New game');
    again.onclick = function () { start(mode); };
    var change = el('button', 'oth-btn', 'Change mode');
    change.onclick = function () { mode = null; render(); };
    ctr.appendChild(again);
    ctr.appendChild(change);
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
  window.__othello22 = { Othello: Othello, KI: KI, Move: Move };
})();

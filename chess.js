/* =========================================================
   A compact, dependency-free chess move generator.
   Handles pawns (including en passant and promotion), sliders,
   knights, kings, castling, checks, checkmate and stalemate.
   Used by the small interactive position in the About section.
   ========================================================= */
(function () {
    'use strict';

    var PUZZLE_FEN = '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1';
    var SELECTED_FEN = PUZZLE_FEN;

    var KNIGHT = [-33, -31, -18, -14, 14, 18, 31, 33];
    var KING = [-17, -16, -15, -1, 1, 15, 16, 17];
    var BISHOP = [-17, -15, 15, 17];
    var ROOK = [-16, -1, 1, 16];
    var CORNERS = { 0: 'Q', 7: 'K', 112: 'q', 119: 'k' };

    function sq(file, rank) { return rank * 16 + file; }
    function onBoard(i) { return !(i & 0x88); }
    function colorOf(p) { return p === p.toUpperCase() ? 'w' : 'b'; }
    function other(c) { return c === 'w' ? 'b' : 'w'; }
    function nameOf(i) { return String.fromCharCode(97 + (i & 15)) + ((i >> 4) + 1); }

    function fromFEN(fen) {
        var parts = fen.split(' ');
        var board = new Array(128).fill(null);
        var rows = parts[0].split('/');
        var kings = { w: null, b: null };
        for (var r = 0; r < 8; r++) {
            var rank = 7 - r;
            var file = 0;
            for (var c = 0; c < rows[r].length; c++) {
                var ch = rows[r][c];
                if (/\d/.test(ch)) { file += parseInt(ch, 10); continue; }
                var i = sq(file, rank);
                board[i] = ch;
                if (ch.toUpperCase() === 'K') kings[colorOf(ch)] = i;
                file++;
            }
        }
        return {
            board: board,
            side: parts[1] || 'w',
            castling: parts[2] || '-',
            ep: parts[3] && parts[3] !== '-' ? nameToSq(parts[3]) : null,
            kings: kings
        };
    }

    function nameToSq(name) {
        return sq(name.charCodeAt(0) - 97, parseInt(name.charAt(1), 10) - 1);
    }

    function attacked(board, target, by) {
        var pawnFrom = by === 'w' ? [target - 15, target - 17] : [target + 15, target + 17];
        var pawn = by === 'w' ? 'P' : 'p';
        for (var i = 0; i < pawnFrom.length; i++) {
            if (onBoard(pawnFrom[i]) && board[pawnFrom[i]] === pawn) return true;
        }
        for (var k = 0; k < KNIGHT.length; k++) {
            var n = target + KNIGHT[k];
            if (onBoard(n) && board[n] === (by === 'w' ? 'N' : 'n')) return true;
        }
        for (var g = 0; g < KING.length; g++) {
            var kg = target + KING[g];
            if (onBoard(kg) && board[kg] === (by === 'w' ? 'K' : 'k')) return true;
        }
        for (var d = 0; d < BISHOP.length; d++) {
            if (slideAttacks(board, target, BISHOP[d], by, 'B')) return true;
        }
        for (var q = 0; q < ROOK.length; q++) {
            if (slideAttacks(board, target, ROOK[q], by, 'R')) return true;
        }
        return false;
    }

    function slideAttacks(board, target, dir, by, type) {
        var i = target + dir;
        var wanted = by === 'w' ? type : type.toLowerCase();
        var queen = by === 'w' ? 'Q' : 'q';
        while (onBoard(i)) {
            if (board[i]) {
                return board[i] === wanted || board[i] === queen;
            }
            i += dir;
        }
        return false;
    }

    function pseudoMoves(state, side) {
        var moves = [];
        var board = state.board;
        var enemy = other(side);

        for (var i = 0; i < 128; i++) {
            if (i & 0x88) continue;
            var piece = board[i];
            if (!piece || colorOf(piece) !== side) continue;
            var type = piece.toUpperCase();

            if (type === 'P') {
                var dir = side === 'w' ? 16 : -16;
                var startRank = side === 'w' ? 1 : 6;
                var lastRank = side === 'w' ? 7 : 0;
                var one = i + dir;
                if (onBoard(one) && !board[one]) {
                    addPawnMove(moves, i, one, (one >> 4) === lastRank);
                    var two = i + dir * 2;
                    if ((i >> 4) === startRank && !board[two]) moves.push({ from: i, to: two, ep: one });
                }
                var captures = [i + dir - 1, i + dir + 1];
                for (var c = 0; c < 2; c++) {
                    var t = captures[c];
                    if (!onBoard(t)) continue;
                    if (board[t] && colorOf(board[t]) === enemy) addPawnMove(moves, i, t, (t >> 4) === lastRank);
                    else if (state.ep !== null && t === state.ep && !board[t]) moves.push({ from: i, to: t, enPassant: true });
                }
            } else if (type === 'N' || type === 'K') {
                var offsets = type === 'N' ? KNIGHT : KING;
                for (var o = 0; o < offsets.length; o++) {
                    var dest = i + offsets[o];
                    if (!onBoard(dest)) continue;
                    if (!board[dest] || colorOf(board[dest]) === enemy) moves.push({ from: i, to: dest });
                }
                if (type === 'K' && (i >> 4) === (side === 'w' ? 0 : 7) && (i & 15) === 4 && !attacked(board, i, enemy)) {
                    var rights = side === 'w' ? state.castling : state.castling.toLowerCase();
                    if (rights.indexOf('K') !== -1 && !board[i + 1] && !board[i + 2] &&
                        !attacked(board, i + 1, enemy) && !attacked(board, i + 2, enemy)) {
                        moves.push({ from: i, to: i + 2, castle: 'K' });
                    }
                    if (rights.indexOf('Q') !== -1 && !board[i - 1] && !board[i - 2] && !board[i - 3] &&
                        !attacked(board, i - 1, enemy) && !attacked(board, i - 2, enemy)) {
                        moves.push({ from: i, to: i - 2, castle: 'Q' });
                    }
                }
            } else {
                var dirs = type === 'B' ? BISHOP : type === 'R' ? ROOK : BISHOP.concat(ROOK);
                for (var d = 0; d < dirs.length; d++) {
                    var step = i + dirs[d];
                    while (onBoard(step)) {
                        if (!board[step]) {
                            moves.push({ from: i, to: step });
                        } else {
                            if (colorOf(board[step]) === enemy) moves.push({ from: i, to: step });
                            break;
                        }
                        step += dirs[d];
                    }
                }
            }
        }
        return moves;
    }

    function addPawnMove(list, from, to, promoting) {
        if (promoting) {
            var choices = ['q', 'r', 'b', 'n'];
            for (var p = 0; p < choices.length; p++) list.push({ from: from, to: to, promo: choices[p] });
        } else {
            list.push({ from: from, to: to });
        }
    }

    function apply(state, move) {
        var undo = {
            board: state.board.slice(),
            side: state.side,
            castling: state.castling,
            ep: state.ep,
            kings: { w: state.kings.w, b: state.kings.b }
        };
        var board = state.board;
        var piece = board[move.from];
        board[move.from] = null;

        if (move.enPassant) board[move.to + (state.side === 'w' ? -16 : 16)] = null;
        board[move.to] = move.promo ? (state.side === 'w' ? move.promo.toUpperCase() : move.promo) : piece;

        if (piece.toUpperCase() === 'K') {
            state.kings[state.side] = move.to;
            if (move.castle) {
                var base = state.side === 'w' ? 0 : 112;
                if (move.castle === 'K') {
                    board[base + 5] = board[base + 7];
                    board[base + 7] = null;
                } else {
                    board[base + 3] = board[base];
                    board[base] = null;
                }
            }
            state.castling = state.castling.replace(state.side === 'w' ? /[KQ]/g : /[kq]/g, '');
        }
        if (Object.prototype.hasOwnProperty.call(CORNERS, move.from)) {
            state.castling = state.castling.replace(CORNERS[move.from], '');
        }
        if (Object.prototype.hasOwnProperty.call(CORNERS, move.to)) {
            state.castling = state.castling.replace(CORNERS[move.to], '');
        }
        if (!state.castling) state.castling = '-';
        state.ep = typeof move.ep === 'number' ? move.ep : null;
        state.side = other(state.side);
        return undo;
    }

    function revert(state, undo) {
        state.board = undo.board;
        state.side = undo.side;
        state.castling = undo.castling;
        state.ep = undo.ep;
        state.kings = undo.kings;
    }

    function legalMoves(state) {
        var result = [];
        var moves = pseudoMoves(state, state.side);
        for (var i = 0; i < moves.length; i++) {
            var undo = apply(state, moves[i]);
            var mover = other(state.side);
            if (!attacked(state.board, state.kings[mover], state.side)) result.push(moves[i]);
            revert(state, undo);
        }
        return result;
    }

    /* ---------- Rendering ---------- */

    var SVG_NS = 'http://www.w3.org/2000/svg';
    var ORIGIN = 20;
    var SIZE = 45;

    function xOf(index) { return ORIGIN + (index & 15) * SIZE; }
    function yOf(index) { return ORIGIN + (7 - (index >> 4)) * SIZE; }

    function el(name, attrs) {
        var node = document.createElementNS(SVG_NS, name);
        for (var key in attrs) {
            if (Object.prototype.hasOwnProperty.call(attrs, key)) node.setAttribute(key, attrs[key]);
        }
        return node;
    }

    function initBoard(root, statusEl, sideEl, resetBtn) {
        if (!root) return;

        var state;
        var pieceEls = {};
        var pieceSeq = 0;
        var selected = null;
        var legalForSelection = [];
        var cursor = sq(4, 0); // e1
        var finished = false;

        var svg = el('svg', { viewBox: '0 0 400 400', 'aria-hidden': 'true' });
        var squaresLayer = el('g', { id: 'cb-squares' });
        var markersLayer = el('g', { id: 'cb-markers' });
        var piecesLayer = el('g', { id: 'cb-pieces' });
        var cursorLayer = el('g', {});
        svg.appendChild(squaresLayer);
        svg.appendChild(markersLayer);
        svg.appendChild(piecesLayer);
        svg.appendChild(cursorLayer);
        root.appendChild(svg);

        for (var rank = 7; rank >= 0; rank--) {
            for (var file = 0; file < 8; file++) {
                var index = sq(file, rank);
                var rect = el('rect', {
                    'class': 'cb-square ' + ((file + rank) % 2 === 0 ? 'dark' : 'light'),
                    x: xOf(index), y: yOf(index), width: SIZE, height: SIZE,
                    'data-sq': index
                });
                squaresLayer.appendChild(rect);
            }
        }
        ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].forEach(function (letter, file) {
            var label = el('text', { x: xOf(sq(file, 0)) + SIZE / 2, y: 395, 'class': 'cb-coord', 'text-anchor': 'middle' });
            label.textContent = letter;
            squaresLayer.appendChild(label);
        });
        for (var r = 0; r < 8; r++) {
            var rankLabel = el('text', { x: 7, y: yOf(sq(0, r)) + SIZE / 2 + 3, 'class': 'cb-coord' });
            rankLabel.textContent = String(r + 1);
            squaresLayer.appendChild(rankLabel);
        }
        var cursorRect = el('rect', { 'class': 'cb-cursor', x: xOf(cursor), y: yOf(cursor), width: SIZE, height: SIZE });
        cursorLayer.appendChild(cursorRect);

        function pieceAt(index) {
            for (var id in pieceEls) {
                if (pieceEls[id].sq === index) return pieceEls[id];
            }
            return null;
        }

        function pieceTransform(index) {
            return 'translate(' + (xOf(index) + SIZE / 2) + 'px,' + (yOf(index) + SIZE / 2) +
                'px) scale(.42) translate(-50px,-50px)';
        }

        function syncPieces() {
            for (var id in pieceEls) {
                var piece = pieceEls[id];
                piece.el.style.transform = pieceTransform(piece.sq);
                piece.el.setAttribute('data-sq', piece.sq);
            }
        }

        function buildPieces() {
            piecesLayer.textContent = '';
            pieceEls = {};
            for (var i = 0; i < 128; i++) {
                if (i & 0x88 || !state.board[i]) continue;
                var code = state.board[i];
                var id = ++pieceSeq;
                var group = el('g', {
                    'class': 'cb-piece ' + (colorOf(code) === 'w' ? 'white' : 'black'),
                    'data-sq': i
                });
                group.appendChild(el('use', { href: '#piece-' + code.toLowerCase(), width: 100, height: 100 }));
                piecesLayer.appendChild(group);
                pieceEls[id] = { el: group, sq: i, type: code.toUpperCase(), color: colorOf(code) };
            }
            syncPieces();
        }

        function clearMarkers() { markersLayer.textContent = ''; }

        function drawMarkers() {
            clearMarkers();
            cursorRect.setAttribute('x', xOf(cursor));
            cursorRect.setAttribute('y', yOf(cursor));
            if (selected === null || finished) return;

            markersLayer.appendChild(el('rect', {
                'class': 'cb-selected', x: xOf(selected), y: yOf(selected), width: SIZE, height: SIZE
            }));
            legalForSelection.forEach(function (move) {
                var capture = state.board[move.to] || move.enPassant;
                if (capture) {
                    markersLayer.appendChild(el('circle', {
                        cx: xOf(move.to) + SIZE / 2, cy: yOf(move.to) + SIZE / 2,
                        r: SIZE * .36, fill: 'none', stroke: '#b89b62', 'stroke-width': 3
                    }));
                } else {
                    markersLayer.appendChild(el('circle', {
                        cx: xOf(move.to) + SIZE / 2, cy: yOf(move.to) + SIZE / 2,
                        r: SIZE * .13, 'class': 'cb-target'
                    }));
                }
            });
        }

        function say(message) { if (statusEl) statusEl.textContent = message; }

        function updateSide() {
            if (sideEl) sideEl.textContent = state.side === 'w' ? 'White to move' : 'Black to move';
        }

        function play(move) {
            var moving = pieceAt(move.from);
            var victim = pieceAt(move.to);
            if (move.enPassant) victim = pieceAt(move.to + (state.side === 'w' ? -16 : 16));
            var wasCapture = !!victim;

            apply(state, move);
            if (victim) {
                victim.el.remove();
                for (var id in pieceEls) if (pieceEls[id] === victim) delete pieceEls[id];
            }
            if (moving) {
                moving.sq = move.to;
                if (move.promo) {
                    moving.type = move.promo.toUpperCase();
                    var use = moving.el.querySelector('use');
                    if (use) use.setAttribute('href', '#piece-' + move.promo);
                }
            }
            if (move.castle && moving) {
                var base = state.side === 'b' ? 0 : 112; // side has flipped
                var rookFrom = move.castle === 'K' ? base + 7 : base;
                var rookTo = move.castle === 'K' ? base + 5 : base + 3;
                var rook = pieceAt(rookFrom);
                if (rook) rook.sq = rookTo;
            }
            selected = null;
            legalForSelection = [];
            cursor = move.to;
            syncPieces();

            var opponentMoves = legalMoves(state);
            var mover = other(state.side);
            var inCheck = attacked(state.board, state.kings[state.side], mover);
            if (opponentMoves.length === 0) {
                finished = true;
                say(inCheck ? 'Checkmate. ' + (mover === 'w' ? 'White' : 'Black') + ' wins — ' + describe(move, wasCapture) + '#.' : 'Stalemate. The position is drawn.');
            } else {
                say((state.side === 'w' ? 'Black' : 'White') + ' to move. ' + describe(move, wasCapture) + ' played.' + (inCheck ? ' Check!' : ''));
            }
            updateSide();
            drawMarkers();
        }

        function describe(move, wasCapture) {
            var piece = state.board[move.to];
            var letter = piece ? piece.toUpperCase() : '';
            if (move.castle) return move.castle === 'K' ? 'O-O' : 'O-O-O';
            var prefix = letter === 'P' ? '' : letter;
            return prefix + (wasCapture ? 'x' : '') + nameOf(move.to) + (move.promo ? '=' + move.promo.toUpperCase() : '');
        }

        function select(index) {
            var moves = legalMoves(state).filter(function (m) { return m.from === index; });
            if (!moves.length) {
                say('No legal moves available from ' + nameOf(index) + '.');
                return;
            }
            selected = index;
            legalForSelection = moves;
            say(nameOf(index) + ' selected — ' + moves.length + ' legal ' + (moves.length === 1 ? 'move' : 'moves') + '. Choose a highlighted square.');
            drawMarkers();
        }

        function handle(index) {
            cursor = index;
            if (finished) { drawMarkers(); return; }
            if (selected !== null) {
                var move = null;
                for (var i = 0; i < legalForSelection.length; i++) {
                    if (legalForSelection[i].to === index) { move = legalForSelection[i]; break; }
                }
                if (move) { play(move); return; }
                if (pieceAt(index) && pieceAt(index).color === state.side) {
                    select(index);
                    return;
                }
                selected = null;
                legalForSelection = [];
                say(state.side === 'w' ? 'White to move.' : 'Black to move.');
                drawMarkers();
                return;
            }
            var piece = pieceAt(index);
            if (piece && piece.color === state.side) select(index);
            else say(state.side === 'w' ? 'White to move — select a white piece.' : 'Black to move — select a black piece.');
            drawMarkers();
        }

        root.addEventListener('click', function (event) {
            var target = event.target.closest ? event.target.closest('[data-sq]') : null;
            if (target) handle(parseInt(target.getAttribute('data-sq'), 10));
        });

        root.addEventListener('keydown', function (event) {
            var file = cursor & 15;
            var rank = cursor >> 4;
            var handled = true;
            switch (event.key) {
                case 'ArrowLeft': file = Math.max(0, file - 1); break;
                case 'ArrowRight': file = Math.min(7, file + 1); break;
                case 'ArrowUp': rank = Math.min(7, rank + 1); break;
                case 'ArrowDown': rank = Math.max(0, rank - 1); break;
                case 'Enter':
                case ' ': handle(cursor); break;
                default: handled = false;
            }
            if (!handled) return;
            event.preventDefault();
            if (event.key !== 'Enter' && event.key !== ' ') {
                cursor = sq(file, rank);
                drawMarkers();
                say(nameOf(cursor) + '. Press Enter to select a piece or make a move.');
            }
        });

        function reset() {
            state = fromFEN(SELECTED_FEN);
            selected = null;
            legalForSelection = [];
            finished = false;
            cursor = sq(4, 0);
            buildPieces();
            updateSide();
            say('White to move. Select a piece to see its legal moves.');
            drawMarkers();
        }

        if (resetBtn) resetBtn.addEventListener('click', reset);
        reset();
    }

    window.ChessAtelier = {
        init: initBoard,
        engine: {
            fromFEN: fromFEN,
            legalMoves: legalMoves,
            attacked: attacked,
            apply: apply,
            nameOf: nameOf
        }
    };
})();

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

    /* =======================================================
       Full playable game vs. a small built-in opponent
       ======================================================= */
    var START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    var AI_COLOR = 'b';
    var PIECE_VALUE = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };
    var CAPTURED_SYMBOL = {
        P: '♟', N: '♞', B: '♝', R: '♜', Q: '♛',
        p: '♙', n: '♘', b: '♗', r: '♖', q: '♕'
    };

    function initGame(root, refs) {
        if (!root) return;

        var state;
        var pieceEls = {};
        var pieceSeq = 0;
        var history = [];
        var selected = null;
        var legalForSelection = [];
        var finished = false;
        var thinking = false;
        var flipped = false;
        var aiToken = 0;
        var pendingPromotion = null;
        var cursor = sq(4, 1);

        var svg = el('svg', { viewBox: '0 0 400 400', 'aria-hidden': 'true' });
        var squaresLayer = el('g', {});
        var markersLayer = el('g', {});
        var piecesLayer = el('g', {});
        var cursorLayer = el('g', {});
        svg.appendChild(squaresLayer);
        svg.appendChild(markersLayer);
        svg.appendChild(piecesLayer);
        svg.appendChild(cursorLayer);
        root.appendChild(svg);

        function toVisual(index) {
            return flipped ? sq(7 - (index & 15), 7 - (index >> 4)) : index;
        }
        function fromVisual(file, rank) {
            return flipped ? sq(7 - file, 7 - rank) : sq(file, rank);
        }
        function transformFor(index) {
            var v = toVisual(index);
            return 'translate(' + (xOf(v) + SIZE / 2) + 'px,' + (yOf(v) + SIZE / 2) +
                'px) scale(.42) translate(-50px,-50px)';
        }

        function drawBoard() {
            squaresLayer.textContent = '';
            for (var rank = 7; rank >= 0; rank--) {
                for (var file = 0; file < 8; file++) {
                    var index = fromVisual(file, rank);
                    squaresLayer.appendChild(el('rect', {
                        'class': 'cg-square ' + ((file + rank) % 2 === 0 ? 'dark' : 'light'),
                        x: xOf(sq(file, rank)), y: yOf(sq(file, rank)),
                        width: SIZE, height: SIZE, 'data-sq': index
                    }));
                }
            }
            var files = flipped ? 'hgfedcba' : 'abcdefgh';
            for (var f = 0; f < 8; f++) {
                var label = el('text', {
                    x: xOf(sq(f, 0)) + SIZE / 2, y: 395,
                    'class': 'cg-coord', 'text-anchor': 'middle'
                });
                label.textContent = files.charAt(f);
                squaresLayer.appendChild(label);
            }
            for (var r = 0; r < 8; r++) {
                var rankLabel = el('text', { x: 7, y: yOf(sq(0, r)) + SIZE / 2 + 3, 'class': 'cg-coord' });
                rankLabel.textContent = String(flipped ? r + 1 : 8 - r);
                squaresLayer.appendChild(rankLabel);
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
                    'class': 'cg-piece ' + (colorOf(code) === 'w' ? 'white' : 'black'),
                    'data-sq': i
                });
                group.appendChild(el('use', { href: '#piece-' + code.toLowerCase(), width: 100, height: 100 }));
                piecesLayer.appendChild(group);
                pieceEls[id] = { el: group, sq: i, type: code.toUpperCase(), color: colorOf(code) };
            }
            syncPieces();
        }

        function syncPieces() {
            for (var id in pieceEls) {
                var piece = pieceEls[id];
                piece.el.style.transform = transformFor(piece.sq);
                piece.el.setAttribute('data-sq', piece.sq);
            }
        }

        function pieceAt(index) {
            for (var id in pieceEls) if (pieceEls[id].sq === index) return pieceEls[id];
            return null;
        }

        function drawMarkers() {
            markersLayer.textContent = '';
            var vCursor = toVisual(cursor);
            cursorLayer.textContent = '';
            cursorLayer.appendChild(el('rect', {
                'class': 'cg-cursor', x: xOf(vCursor), y: yOf(vCursor), width: SIZE, height: SIZE
            }));
            if (selected === null || finished || thinking) return;
            var vSelected = toVisual(selected);
            markersLayer.appendChild(el('rect', {
                'class': 'cg-selected', x: xOf(vSelected), y: yOf(vSelected), width: SIZE, height: SIZE
            }));
            legalForSelection.forEach(function (move) {
                var v = toVisual(move.to);
                var capture = state.board[move.to] || move.enPassant;
                if (capture) {
                    markersLayer.appendChild(el('circle', {
                        cx: xOf(v) + SIZE / 2, cy: yOf(v) + SIZE / 2, r: SIZE * .36,
                        fill: 'none', stroke: '#b89b62', 'stroke-width': 3
                    }));
                } else {
                    markersLayer.appendChild(el('circle', {
                        cx: xOf(v) + SIZE / 2, cy: yOf(v) + SIZE / 2, r: SIZE * .13,
                        'class': 'cg-target'
                    }));
                }
            });
        }

        function say(message) { if (refs.status) refs.status.textContent = message; }

        function renderMoves() {
            if (!refs.moves) return;
            refs.moves.textContent = '';
            for (var i = 0; i < history.length; i += 2) {
                var item = document.createElement('li');
                var num = document.createElement('span');
                num.className = 'move-index';
                num.textContent = String(i / 2 + 1) + '.';
                item.appendChild(num);
                var white = document.createElement('span');
                white.textContent = history[i] ? history[i].notation : '';
                item.appendChild(white);
                var black = document.createElement('span');
                black.textContent = history[i + 1] ? history[i + 1].notation : '';
                item.appendChild(black);
                refs.moves.appendChild(item);
            }
            if (refs.moves.parentElement) refs.moves.parentElement.scrollTop = refs.moves.parentElement.scrollHeight;
        }

        function renderCaptured() {
            if (!refs.captured) return;
            var white = '', black = '';
            history.forEach(function (entry) {
                if (!entry.captured) return;
                var symbol = CAPTURED_SYMBOL[entry.captured.toUpperCase()] || '';
                if (entry.mover === 'w') white += symbol;
                else black += symbol;
            });
            refs.captured.textContent = '';
            [['You', white], ['Engine', black]].forEach(function (pair) {
                var row = document.createElement('div');
                row.className = 'captured-row';
                var label = document.createElement('span');
                label.textContent = pair[0];
                var pieces = document.createElement('span');
                pieces.className = 'captured-pieces';
                pieces.textContent = pair[1];
                row.appendChild(label);
                row.appendChild(pieces);
                refs.captured.appendChild(row);
            });
        }

        function describeMove(move, wasCapture) {
            var piece = state.board[move.to];
            var letter = piece ? piece.toUpperCase() : '';
            if (move.castle) return move.castle === 'K' ? 'O-O' : 'O-O-O';
            var prefix = letter === 'P' ? '' : letter;
            return prefix + (wasCapture ? 'x' : '') + nameOf(move.to) + (move.promo ? '=' + move.promo.toUpperCase() : '');
        }

        function positionStatus() {
            var replies = legalMoves(state);
            var inCheck = attacked(state.board, state.kings[state.side], other(state.side));
            if (!replies.length) {
                finished = true;
                return inCheck
                    ? 'Checkmate — ' + (other(state.side) === 'w' ? 'you win.' : 'the engine wins.')
                    : 'Stalemate — the game is drawn.';
            }
            return (state.side === 'w' ? 'White' : 'Black') + ' to move.' + (inCheck ? ' Check!' : '');
        }

        function commit(move) {
            var mover = state.side;
            var victim = state.board[move.to];
            if (move.enPassant) victim = state.board[move.to + (mover === 'w' ? -16 : 16)];
            var captured = victim ? victim.toUpperCase() : null;
            var moving = pieceAt(move.from);
            var undo = apply(state, move);

            if (move.enPassant) {
                var epVictim = pieceAt(move.to + (mover === 'w' ? -16 : 16));
                if (epVictim) { epVictim.el.remove(); delete pieceEls[Object.keys(pieceEls).find(function (k) { return pieceEls[k] === epVictim; })]; }
            } else if (victim) {
                var taken = pieceAt(move.to);
                if (taken) { taken.el.remove(); delete pieceEls[Object.keys(pieceEls).find(function (k) { return pieceEls[k] === taken; })]; }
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
                var base = mover === 'w' ? 0 : 112;
                var rookFrom = move.castle === 'K' ? base + 7 : base;
                var rookTo = move.castle === 'K' ? base + 5 : base + 3;
                var rook = pieceAt(rookFrom);
                if (rook) rook.sq = rookTo;
            }

            selected = null;
            legalForSelection = [];
            pendingPromotion = null;
            if (refs.promo) refs.promo.hidden = true;
            cursor = move.to;
            syncPieces();
            drawMarkers();

            var notation = describeMove(move, !!captured);
            var replies = legalMoves(state);
            var inCheck = attacked(state.board, state.kings[state.side], mover);
            if (!replies.length) notation += inCheck ? '#' : '';
            else if (inCheck) notation += '+';
            history.push({ move: move, undo: undo, notation: notation, mover: mover, captured: captured });

            renderMoves();
            renderCaptured();
            say(positionStatus());
            drawMarkers();

            if (!finished && state.side === AI_COLOR) scheduleAI();
        }

        function evaluate(stateToScore) {
            var score = 0;
            for (var i = 0; i < 128; i++) {
                if (i & 0x88 || !stateToScore.board[i]) continue;
                var code = stateToScore.board[i];
                var type = code.toUpperCase();
                var value = PIECE_VALUE[type] || 0;
                var file = i & 15, rank = i >> 4;
                var central = (file >= 3 && file <= 4) && (rank >= 3 && rank <= 4);
                if (central && (type === 'P' || type === 'N')) value += 12;
                score += colorOf(code) === 'w' ? value : -value;
            }
            return stateToScore.side === 'w' ? score : -score;
        }

        function search(depth, alpha, beta) {
            var moves = legalMoves(state);
            if (!moves.length) {
                if (attacked(state.board, state.kings[state.side], other(state.side))) return { score: -100000 - depth };
                return { score: 0 };
            }
            if (depth === 0) return { score: evaluate(state) };

            moves.sort(function (a, b) {
                var av = state.board[a.to] ? PIECE_VALUE[state.board[a.to].toUpperCase()] : 0;
                var bv = state.board[b.to] ? PIECE_VALUE[state.board[b.to].toUpperCase()] : 0;
                return bv - av;
            });

            var best = null;
            for (var i = 0; i < moves.length; i++) {
                var undo = apply(state, moves[i]);
                var result = search(depth - 1, -beta, -alpha);
                var score = -result.score;
                revert(state, undo);
                if (!best || score > best.score) best = { score: score, move: moves[i] };
                if (score > alpha) alpha = score;
                if (alpha >= beta) break;
            }
            return best;
        }

        function scheduleAI() {
            if (finished) return;
            var token = ++aiToken;
            thinking = true;
            say('Engine is thinking…');
            setTimeout(function () {
                if (token !== aiToken || finished) { thinking = false; return; }
                var depth = refs.level && refs.level.value === 'easy' ? 2 : 3;
                var best = search(depth, -Infinity, Infinity);
                thinking = false;
                if (best && best.move) commit(best.move);
            }, 220);
        }

        function reset() {
            aiToken++;
            state = fromFEN(START_FEN);
            history = [];
            selected = null;
            legalForSelection = [];
            pendingPromotion = null;
            finished = false;
            thinking = false;
            flipped = false;
            cursor = sq(4, 1);
            if (refs.promo) refs.promo.hidden = true;
            drawBoard();
            buildPieces();
            renderMoves();
            renderCaptured();
            say('White to move. You are playing white.');
            drawMarkers();
        }

        function undo() {
            aiToken++;
            thinking = false;
            var steps = history.length && history[history.length - 1].mover === AI_COLOR ? 2 : 1;
            if (steps > history.length) steps = history.length;
            for (var i = 0; i < steps; i++) {
                var entry = history.pop();
                if (entry) revert(state, entry.undo);
            }
            selected = null;
            legalForSelection = [];
            pendingPromotion = null;
            finished = false;
            if (refs.promo) refs.promo.hidden = true;
            if (history.length) cursor = history[history.length - 1].move.to;
            else cursor = sq(4, 1);
            buildPieces();
            renderMoves();
            renderCaptured();
            say(steps === 2 ? 'Move retracted. White to move.' : 'White to move.');
            drawMarkers();
        }

        function handle(index) {
            if (thinking || finished || state.side === AI_COLOR) return;
            cursor = index;
            if (pendingPromotion) return;
            if (selected !== null) {
                var move = null;
                for (var i = 0; i < legalForSelection.length; i++) {
                    if (legalForSelection[i].to === index) { move = legalForSelection[i]; break; }
                }
                if (move) {
                    if (move.promo) {
                        pendingPromotion = { from: move.from, to: move.to };
                        if (refs.promo) refs.promo.hidden = false;
                        say('Choose a promotion piece.');
                        return;
                    }
                    commit(move);
                    return;
                }
                var own = pieceAt(index);
                if (own && own.color === state.side) { select(index); return; }
                selected = null;
                legalForSelection = [];
                say('White to move.');
                drawMarkers();
                return;
            }
            var piece = pieceAt(index);
            if (piece && piece.color === state.side) select(index);
            else say('Select one of your pieces.');
            drawMarkers();
        }

        function select(index) {
            var moves = legalMoves(state).filter(function (m) { return m.from === index; });
            if (!moves.length) { say('No legal moves from ' + nameOf(index) + '.'); return; }
            selected = index;
            legalForSelection = moves;
            say(nameOf(index) + ' selected — ' + moves.length + ' legal ' + (moves.length === 1 ? 'move' : 'moves') + '.');
            drawMarkers();
        }

        root.addEventListener('click', function (event) {
            var target = event.target.closest ? event.target.closest('[data-sq]') : null;
            if (target) handle(parseInt(target.getAttribute('data-sq'), 10));
        });

        root.addEventListener('keydown', function (event) {
            var v = toVisual(cursor);
            var file = v & 15, rank = v >> 4;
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
                cursor = fromVisual(file, rank);
                drawMarkers();
                say(nameOf(cursor) + '. Press Enter to select or move.');
            }
        });

        if (refs.promo) {
            refs.promo.querySelectorAll('[data-promo]').forEach(function (button) {
                button.addEventListener('click', function () {
                    if (!pendingPromotion) return;
                    var choice = button.getAttribute('data-promo');
                    var move = legalForSelection.filter(function (m) {
                        return m.from === pendingPromotion.from && m.to === pendingPromotion.to && m.promo === choice;
                    })[0];
                    pendingPromotion = null;
                    refs.promo.hidden = true;
                    if (move) commit(move);
                });
            });
        }
        if (refs.newGame) refs.newGame.addEventListener('click', reset);
        if (refs.undo) refs.undo.addEventListener('click', undo);
        if (refs.flip) refs.flip.addEventListener('click', function () {
            flipped = !flipped;
            drawBoard();
            syncPieces();
            drawMarkers();
        });

        drawBoard();
        reset();
    }

    window.ChessAtelier = {
        init: initBoard,
        initGame: initGame,
        engine: {
            fromFEN: fromFEN,
            legalMoves: legalMoves,
            attacked: attacked,
            apply: apply,
            nameOf: nameOf
        }
    };
})();

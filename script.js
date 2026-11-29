/* =========================================================
   Site behaviour: hero artwork, navigation, reveals,
   and the interactive chess position. No dependencies.
   ========================================================= */
(function () {
    'use strict';

    /* ---------- Hero chessboard artwork ---------- */
    function buildHeroArt() {
        var layer = document.getElementById('hero-board-layer');
        if (!layer) return;

        var a = 38, b = 10, c = -26, d = 26, ox = 250, oy = 120;
        function point(x, y) {
            return [a * x + c * y + ox, b * x + d * y + oy];
        }
        function polygon(corners) {
            return corners.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
        }

        var out = [];
        out.push('<polygon class="hero-frame" points="' + polygon([
            point(0, 0), point(8, 0), point(8, 8), point(0, 8)
        ]) + '"/>');

        for (var row = 0; row < 8; row++) {
            for (var col = 0; col < 8; col++) {
                var light = (col + row) % 2 === 1;
                out.push('<polygon class="hero-square" fill="' + (light ? '#d7d0bd' : '#2c4a3a') +
                    '" opacity="' + (light ? '.88' : '.9') + '" points="' + polygon([
                        point(col + .03, row + .03), point(col + .97, row + .03),
                        point(col + .97, row + .97), point(col + .03, row + .97)
                    ]) + '"/>');
            }
        }

        // Four pieces, placed to read as a considered position rather than a game setup.
        var pieces = [
            { type: 'k', file: 4, rank: 1, side: 'light' },
            { type: 'n', file: 5, rank: 3, side: 'light' },
            { type: 'k', file: 6, rank: 8, side: 'dark' },
            { type: 'p', file: 3, rank: 5, side: 'dark' }
        ];
        pieces.forEach(function (piece) {
            var row = 8 - piece.rank;
            var p = point(piece.file + .5, row + .5);
            out.push('<ellipse class="hero-shadow" cx="' + p[0].toFixed(1) + '" cy="' + (p[1] + 21).toFixed(1) +
                '" rx="24" ry="7"/>');
            out.push('<g class="hero-piece ' + piece.side + '"><use href="#piece-' + piece.type +
                '" x="' + (p[0] - 34).toFixed(1) + '" y="' + (p[1] - 40).toFixed(1) +
                '" width="68" height="68"/></g>');
        });

        layer.innerHTML = out.join('');
    }

    /* ---------- Reveal on scroll ---------- */
    function initReveals() {
        var items = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
        if (!('IntersectionObserver' in window)) {
            items.forEach(function (item) { item.classList.add('is-visible'); });
            return;
        }
        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('is-visible');
                observer.unobserve(entry.target);
            });
        }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
        items.forEach(function (item) { observer.observe(item); });
    }

    /* ---------- Mobile navigation ---------- */
    function initNavigation() {
        var header = document.querySelector('.site-header');
        var toggle = document.getElementById('nav-toggle');
        var nav = document.getElementById('site-nav');
        if (!header || !toggle || !nav) return;

        function setOpen(open) {
            header.classList.toggle('open', open);
            document.body.classList.toggle('menu-open', open);
            toggle.setAttribute('aria-expanded', String(open));
            toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
            document.body.style.overflow = open ? 'hidden' : '';
            if (open) {
                var first = nav.querySelector('a');
                if (first) first.focus();
            }
        }
        function isOpen() { return toggle.getAttribute('aria-expanded') === 'true'; }

        toggle.addEventListener('click', function () { setOpen(!isOpen()); });

        nav.addEventListener('click', function (event) {
            if (event.target.closest('a')) setOpen(false);
        });

        document.addEventListener('keydown', function (event) {
            if (!isOpen()) return;
            if (event.key === 'Escape') {
                setOpen(false);
                toggle.focus();
            } else if (event.key === 'Tab') {
                var focusable = [toggle].concat(Array.prototype.slice.call(nav.querySelectorAll('a')));
                var first = focusable[0];
                var last = focusable[focusable.length - 1];
                if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        });

        document.addEventListener('click', function (event) {
            if (!isOpen()) return;
            if (nav.contains(event.target) || toggle.contains(event.target)) return;
            setOpen(false);
        });

        window.addEventListener('resize', function () {
            if (window.innerWidth > 820 && isOpen()) setOpen(false);
        });
    }

    /* ---------- Active section marker ---------- */
    function initActiveLinks() {
        var links = Array.prototype.slice.call(document.querySelectorAll('.nav-list a[href^="#"]'));
        if (!links.length || !('IntersectionObserver' in window)) return;
        var byId = {};
        links.forEach(function (link) { byId[link.getAttribute('href').slice(1)] = link; });

        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting || !byId[entry.target.id]) return;
                links.forEach(function (link) { link.classList.remove('is-active'); });
                byId[entry.target.id].classList.add('is-active');
            });
        }, { rootMargin: '-30% 0px -60% 0px', threshold: 0 });

        Object.keys(byId).forEach(function (id) {
            var section = document.getElementById(id);
            if (section) observer.observe(section);
        });
    }

    function init() {
        buildHeroArt();
        initReveals();
        initNavigation();
        initActiveLinks();

        var year = document.getElementById('year');
        if (year) year.textContent = String(new Date().getFullYear());

        if (window.ChessAtelier) {
            window.ChessAtelier.init(
                document.getElementById('chess-board'),
                document.getElementById('chess-status'),
                document.getElementById('puzzle-side'),
                document.getElementById('chess-reset')
            );

            window.ChessAtelier.initGame(document.getElementById('chess-game'), {
                status: document.getElementById('game-status'),
                moves: document.getElementById('game-moves'),
                captured: document.getElementById('game-captured'),
                promo: document.getElementById('promo-picker'),
                newGame: document.getElementById('game-new'),
                undo: document.getElementById('game-undo'),
                flip: document.getElementById('game-flip'),
                level: document.getElementById('game-level')
            });
        }
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();

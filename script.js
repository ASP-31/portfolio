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
            } else {
                toggle.focus();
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

    /* ---------- Theme toggle ---------- */
    function initTheme() {
        var root = document.documentElement;
        var toggle = document.getElementById('theme-toggle');
        if (!toggle) return;
        var meta = document.querySelector('meta[name="theme-color"]');

        function apply(theme) {
            var light = theme === 'light';
            if (light) root.setAttribute('data-theme', 'light');
            else root.removeAttribute('data-theme');
            var label = light ? 'Switch to dark theme' : 'Switch to light theme';
            toggle.setAttribute('aria-label', label);
            toggle.setAttribute('title', label);
            if (meta) meta.setAttribute('content', light ? '#f4efe4' : '#111210');
        }

        var stored = null;
        try { stored = localStorage.getItem('asp-theme'); } catch (e) {}
        apply(stored === 'light' ? 'light' : 'dark');

        toggle.addEventListener('click', function () {
            var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
            apply(next);
            try { localStorage.setItem('asp-theme', next); } catch (e) {}
        });
    }

    /* ---------- GitHub activity heatmap ---------- */
    function initActivity() {
        var grid = document.getElementById('heatmap-grid');
        var months = document.getElementById('heatmap-months');
        var count = document.getElementById('activity-count');
        if (!grid || !months || !count || !window.fetch) return;

        var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        var DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

        function render(data, total) {
            if (!Array.isArray(data) || !data.length) return;
            if (!DATE_RE.test(data[0].date) || !DATE_RE.test(data[data.length - 1].date)) return;
            var first = new Date(data[0].date + 'T00:00:00Z');
            var last = new Date(data[data.length - 1].date + 'T00:00:00Z');
            if (isNaN(first.getTime()) || isNaN(last.getTime())) return;

            var pad = (7 - (data.length % 7)) % 7;
            var weeks = (data.length + pad) / 7;
            var html = '';
            var active = 0;
            var i;
            for (i = 0; i < data.length; i++) {
                var day = data[i];
                if (!day || !DATE_RE.test(day.date)) return;
                var date = new Date(day.date + 'T00:00:00Z');
                if (isNaN(date.getTime())) return;
                var n = typeof day.count === 'number' && isFinite(day.count) ? Math.max(0, Math.round(day.count)) : 0;
                var level = Math.max(0, Math.min(4, day.level | 0));
                var unit = n === 1 ? ' contribution' : ' contributions';
                if (n > 0) active++;
                html += '<i class="hm hm-' + level + '" title="' + MONTHS[date.getUTCMonth()] + ' ' +
                    date.getUTCDate() + ': ' + n + unit + '"></i>';
            }
            for (i = 0; i < pad; i++) html += '<i class="hm hm-empty"></i>';

            var labels = '';
            var lastCol = -99;
            for (var col = 0; col < weeks; col++) {
                var hit = null;
                for (var row = 0; row < 7; row++) {
                    var probe = new Date(first.getTime());
                    probe.setUTCDate(probe.getUTCDate() + col * 7 + row);
                    if (probe > last) break;
                    if (probe.getUTCDate() === 1) hit = probe.getUTCMonth();
                }
                if (hit !== null && col - lastCol >= 3) {
                    labels += '<span style="grid-column:' + (col + 1) + ' / span 3">' + MONTHS[hit] + '</span>';
                    lastCol = col;
                }
            }

            months.style.gridTemplateColumns = 'repeat(' + weeks + ', minmax(0, 1fr))';
            months.innerHTML = labels;
            grid.innerHTML = html;
            count.textContent = String(total);
            grid.setAttribute('aria-label', 'GitHub contribution heatmap for ASP-31 over the last year: ' +
                total + ' contributions across ' + active + ' active days.');
        }

        fetch('https://github-contributions-api.jogruber.de/v4/ASP-31?y=last')
            .then(function (response) { return response.ok ? response.json() : null; })
            .then(function (payload) {
                if (!payload || !Array.isArray(payload.contributions)) return;
                var totals = payload.total;
                var total = typeof totals === 'number' ? totals : (totals && totals.lastYear);
                if (typeof total !== 'number') return;
                render(payload.contributions, total);
            })
            .catch(function () { /* keep the pre-rendered heatmap */ });
    }

    function init() {
        buildHeroArt();
        initReveals();
        initNavigation();
        initTheme();
        initActiveLinks();
        initActivity();

        var year = document.getElementById('year');
        if (year) year.textContent = String(new Date().getFullYear());

        if (window.ChessAtelier) {
            window.ChessAtelier.init(
                document.getElementById('chess-board'),
                document.getElementById('chess-status'),
                document.getElementById('puzzle-side'),
                document.getElementById('chess-reset')
            );
        }
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();

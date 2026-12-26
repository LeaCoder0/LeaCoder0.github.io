(function () {
  'use strict';

  var root = document.documentElement;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var wide = window.matchMedia('(min-width: 900px)');
  var prefersLight = window.matchMedia('(prefers-color-scheme: light)');

  /* ---------- storage ---------- */
  var KEY_THEME = 'learner-site-theme';
  var KEY_ACCENT = 'learner-site-accent';
  function load(key, fallback) { try { return localStorage.getItem(key) || fallback; } catch (e) { return fallback; } }
  function save(key, value) { try { localStorage.setItem(key, value); } catch (e) {} }

  /* ---------- theme: light = day scene, dark = night scene ---------- */
  function applyTheme(choice) {
    root.dataset.theme = choice === 'system' ? (prefersLight.matches ? 'light' : 'dark') : choice;
    $$('.theme-btn').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.choice === choice)); });
  }
  function setTheme(choice) { save(KEY_THEME, choice); applyTheme(choice); }
  prefersLight.addEventListener('change', function () { applyTheme(load(KEY_THEME, 'system')); });
  $$('.theme-btn').forEach(function (b) { b.addEventListener('click', function () { setTheme(b.dataset.choice); }); });

  function luminance(hex) {
    return [1, 3, 5].map(function (i) {
      var v = parseInt(hex.slice(i, i + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    }).reduce(function (sum, v, i) { return sum + v * [0.2126, 0.7152, 0.0722][i]; }, 0);
  }
  function applyAccent(hex) {
    if (!/^#[0-9a-f]{6}$/i.test(hex)) return;
    root.style.setProperty('--accent', hex);
    root.style.setProperty('--on-accent', luminance(hex) > 0.18 ? '#0a1029' : '#ffffff');
    $('#accent-picker').value = hex;
    $$('.swatch').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.accent === hex)); });
  }
  function setAccent(hex) { save(KEY_ACCENT, hex); applyAccent(hex); }
  $$('.swatch').forEach(function (b) { b.addEventListener('click', function () { setAccent(b.dataset.accent); }); });
  $('#accent-picker').addEventListener('input', function () { setAccent(this.value); });
  applyTheme(load(KEY_THEME, 'system'));
  applyAccent(load(KEY_ACCENT, '#e07c4c'));

  /* ---------- mobile menu ---------- */
  var menuBtn = $('.nav-toggle');
  function setMenu(open) { $('.nav-links').classList.toggle('is-open', open); menuBtn.setAttribute('aria-expanded', String(open)); }
  menuBtn.addEventListener('click', function () { setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });

  /* ---------- desk windows ----------
     A window borrows the real page section and gives it back on close,
     so there is one copy of the content and it all works without JS. */
  var layer = $('#windows');
  var open = {};
  var topZ = 1;

  function raise(win) { win.style.zIndex = ++topZ; $$('.window').forEach(function (w) { w.classList.toggle('is-front', w === win); }); }

  function place(win, x, y) {
    x = Math.max(80 - win.offsetWidth, Math.min(innerWidth - 80, x));
    y = Math.max(0, Math.min(innerHeight - 48, y));
    win.style.left = x + 'px'; win.style.top = y + 'px';
  }

  function openWindow(id, opener) {
    var section = document.getElementById(id);
    if (!section) return;
    if (!wide.matches) { section.scrollIntoView(); return; }
    if (open[id]) { raise(open[id].win); open[id].bar.focus(); return; }

    var slot = document.createElement('div');
    slot.className = 'slot';
    slot.style.minHeight = section.offsetHeight + 'px';
    slot.innerHTML = '<p>This section is open on the desk.</p><button type="button" class="btn btn-quiet">Put it back</button>';
    $('button', slot).addEventListener('click', function () { closeWindow(id); });

    var win = document.createElement('div');
    win.className = 'window';
    win.setAttribute('role', 'dialog');
    win.setAttribute('aria-label', section.dataset.title);
    win.innerHTML = '<div class="window-bar" tabindex="0"><span></span><button type="button" class="window-close">Close</button></div><div class="window-body" tabindex="-1"></div>';
    var bar = $('.window-bar', win);
    bar.setAttribute('aria-label', section.dataset.title + ' window. Arrow keys move it, Escape closes it.');
    $('span', bar).textContent = section.dataset.title;

    section.replaceWith(slot);
    $('.window-body', win).append(section);
    layer.append(win);
    var n = Object.keys(open).length;
    open[id] = { win: win, bar: bar, slot: slot, section: section, opener: opener };
    place(win, innerWidth * 0.12 + n * 44, 84 + n * 36);
    raise(win);

    win.addEventListener('pointerdown', function () { raise(win); });
    $('.window-close', win).addEventListener('click', function () { closeWindow(id); });
    bar.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || e.target.closest('button')) return;
      var dx = e.clientX - win.offsetLeft, dy = e.clientY - win.offsetTop;
      bar.setPointerCapture(e.pointerId);
      function move(ev) { place(win, ev.clientX - dx, ev.clientY - dy); }
      function end() { bar.removeEventListener('pointermove', move); bar.removeEventListener('pointerup', end); bar.removeEventListener('pointercancel', end); }
      bar.addEventListener('pointermove', move); bar.addEventListener('pointerup', end); bar.addEventListener('pointercancel', end);
    });
    bar.addEventListener('keydown', function (e) {
      var step = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key];
      if (!step || e.target !== bar) return;
      e.preventDefault();
      place(win, win.offsetLeft + step[0], win.offsetTop + step[1]);
    });
    bar.focus({ preventScroll: true });
  }

  function closeWindow(id) {
    var o = open[id];
    if (!o) return;
    delete open[id];
    o.slot.replaceWith(o.section);
    o.win.remove();
    var left = $$('.window').sort(function (a, b) { return b.style.zIndex - a.style.zIndex; })[0];
    if (left) { raise(left); $('.window-bar', left).focus({ preventScroll: true }); }
    else if (o.opener) o.opener.focus({ preventScroll: true });
  }
  function closeAll() { Object.keys(open).forEach(closeWindow); }

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || $('#theme-panel').matches(':popover-open')) return;
    var id = Object.keys(open).sort(function (a, b) { return open[b].win.style.zIndex - open[a].win.style.zIndex; })[0];
    if (id) closeWindow(id);
  });
  wide.addEventListener('change', function () { if (!wide.matches) closeAll(); });

  $$('[data-open]').forEach(function (el) {
    el.addEventListener('click', function (e) { e.preventDefault(); openWindow(el.dataset.open, el); });
  });
  // Ordinary in-page links: return a borrowed section to the page before jumping to it.
  $$('.nav a[href^="#"], .hero-actions a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function () { closeWindow(a.getAttribute('href').slice(1)); setMenu(false); });
  });

  /* ---------- payoff calculator ---------- */
  function plural(n, word) { return n.toLocaleString('en') + ' ' + word + (n === 1 ? '' : 's'); }
  function duration(weeks) {
    if (weeks < 1) return 'less than a week';
    if (weeks < 9) return plural(Math.ceil(weeks), 'week');
    if (weeks < 104) return plural(Math.round(weeks / 4.345), 'month');
    return plural(Math.round(weeks / 52), 'year');
  }
  var calc = $('#calc');
  function recalc() {
    var hours = +calc.hours.value, mins = +calc.minutes.value, runs = +calc.runs.value;
    $('#out-hours').textContent = plural(hours, 'hour');
    $('#out-minutes').textContent = plural(mins, 'minute');
    $('#out-runs').textContent = plural(runs, 'time') + ' a week';
    var need = Math.ceil(hours * 60 / mins), weeks = need / runs;
    var year = Math.round(runs * mins * 52 / 60 - hours);
    $('#verdict').textContent = 'Pays off after ' + plural(need, 'run') + ', in ' + duration(weeks) + '.';
    $('#verdict-note').textContent = year > 0
      ? 'After one year you are ' + plural(year, 'hour') + ' ahead.'
      : 'After one year you are still ' + plural(-year, 'hour') + ' in debt. I would build it anyway.';
    $('#payoff').style.setProperty('--at', Math.min(100, weeks / 52 * 100) + '%');
    $('#payoff').dataset.state = year > 0 ? 'paid' : 'debt';
  }
  calc.addEventListener('input', recalc);
  calc.addEventListener('submit', function (e) { e.preventDefault(); });
  recalc();

  /* ---------- ledger verdicts: only for rows with real numbers in the HTML ---------- */
  var counted = $$('#ledger-table tbody tr[data-hours][data-minutes][data-runs]');
  if (counted.length) {
    var th = document.createElement('th'); th.scope = 'col'; th.textContent = 'Balance';
    $('#ledger-table thead tr').append(th);
    $$('#ledger-table tbody tr').forEach(function (tr) {
      var td = document.createElement('td');
      if (counted.indexOf(tr) > -1) {
        var net = Math.round((tr.dataset.runs * tr.dataset.minutes / 60 - tr.dataset.hours) * 10) / 10;
        td.textContent = net >= 0 ? 'Paid off, ' + plural(net, 'hour') + ' ahead' : plural(-net, 'hour') + ' in debt';
      }
      tr.append(td);
    });
  }

  /* ---------- latest pushes, straight from GitHub ---------- */
  var live = $('#live-list');
  var shown = live.dataset.repos.split(' ');
  function renderRepos(repos) {
    var rows = repos.filter(function (r) { return shown.indexOf(r.name) > -1; }).slice(0, 4);
    if (!rows.length) return;
    live.replaceChildren.apply(live, rows.map(function (r) {
      var li = document.createElement('li'), a = document.createElement('a'), t = document.createElement('time');
      a.href = 'https://github.com/LeaCoder0/' + encodeURIComponent(r.name); a.textContent = r.name;
      t.dateTime = r.pushed_at;
      t.textContent = new Date(r.pushed_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
      li.append(a, t); return li;
    }));
  }
  try {
    var cached = JSON.parse(sessionStorage.getItem('repos') || 'null');
    if (cached) renderRepos(cached);
    else fetch('https://api.github.com/users/LeaCoder0/repos?sort=pushed&per_page=100')
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (all) {
        var slim = all.map(function (r) { return { name: r.name, pushed_at: r.pushed_at }; });
        try { sessionStorage.setItem('repos', JSON.stringify(slim)); } catch (e) {}
        renderRepos(slim);
      }).catch(function () { /* the dates written in the HTML stay */ });
  } catch (e) {}

  /* ---------- terminal ---------- */
  var term = $('#term-out'), form = $('#term-form'), input = $('#term-in');
  var history = [], at = 0, queue = [], last = null;
  var PLACES = ['about', 'projects', 'ledger', 'now', 'skills', 'log'];
  // Everything can become numbers; numbers can be analysed; then it can be automated.
  // The first run states that idea. Later runs show it in one project each, in random order, with no repeats until all are used.
  var THOUGHTS = [
    ['everything', 'Anything around me can be turned into numbers.', 'Once it is numbers, I can analyse it.', 'Once I understand it, I can automate it.', 'So I look at things and wonder what their numbers are.'],
    ['tvs-lite', 'A ride feels like wind and noise.', 'The bike sees speed, rpm, gear and fuel.', 'Save those numbers and the mileage works itself out.', 'Now the road is a CSV file. I still enjoy the wind.'],
    ['ir-remote', 'A remote button is a light, blinking too fast to see.', 'Time the blinks and you have a list of numbers.', 'A phone can blink the same list.', 'So every remote in the house fits in one database.'],
    ['pdf2audiobook', 'A voice is air, moving.', 'Measure it thousands of times a second and it is numbers.', 'So a program can go from page to numbers to voice.', 'Now the book reads itself.'],
    ['amz-search', 'A shopping page is a table in a costume.', 'RAM, storage, battery, price: all numbers.', 'Numbers can be compared. Adverts cannot.', 'So I write ram>=8 price<20000 and skip the browsing.'],
    ['nodehub', 'How is that machine feeling?', 'It has ports, processes and browsers. I can count those.', 'Watch the count and a change stands out in seconds.', 'Now the machine tells me before I ask.'],
    ['mbti', 'Surely not a personality?', 'Forty questions, each answered from 1 to 7.', 'Add them up and you land on one of sixteen types.', 'It may be wrong about me, but it can show its working.'],
    ['analyse-algo-trading', 'A market is a crowd changing its mind.', 'It all comes out as one number: the price.', 'Numbers have a history, so an idea can fail on paper first.', 'Most of mine did. That is the cheapest place to fail.'],
    ['ani-search', 'Is this show any good?', 'Reviews are words. Words can be counted, good and bad.', 'Count enough of them and an opinion becomes a score.', 'It is only a hint. So is a review.'],
    ['titan-watch', 'A watch face is a grid: 466 by 466 dots.', 'Every dot is a colour, and every colour is a number.', 'If I can write the numbers, I can draw the face.', 'Telling the time is just the numbers that keep changing.'],
    ['localcast', 'Where did I stop the film?', 'That is one number: how far in I was.', 'Keep it, and the TV can carry on from there.', 'A lot of memory is one number, written down in time.'],
    ['converse', 'A photo, a link, a song: on the wire they are all bytes.', 'USB, Wi-Fi and Bluetooth all carry bytes.', 'So use whichever is there, and count what arrived.', 'If it drops, carry on from the count.'],
    ['the ledger', 'Is it even worth automating?', 'That is numbers too: hours to build, minutes saved, runs a week.', '4 hours, 3 minutes, 5 runs: it pays off in 4 months.', 'So I automated deciding what to automate.'],
    ['this picture', 'The desk is 1248 by 832 dots. That is 1,038,336 of them.', 'Each screen in it is a few corner points.', 'Give the browser the points and a picture becomes a menu.', 'You clicked on some numbers to get here.'],
    ['language', 'வணக்கம் means hello. A computer stores it as seven numbers.', 'It stores hello as five.', 'Every language fits, once it is numbers.', 'So I think in Tamil, English and digits.']
  ];
  function print(text, cls) {
    var p = document.createElement('p');
    if (cls) p.className = cls;
    p.textContent = text; term.append(p); term.scrollTop = term.scrollHeight;
  }
  var COMMANDS = {
    help: function () { print('about, projects, ledger, now, skills, log   open that screen\noverthink                                    how I look at things, one project at a time\nday, night                                   change the light\ngithub                                       open my GitHub\nclear                                        clean the screen'); },
    overthink: function () {
      if (!queue.length) {
        queue = THOUGHTS.slice();
        for (var i = queue.length - 1; i > 0; i--) { var k = Math.floor(Math.random() * (i + 1)), t = queue[i]; queue[i] = queue[k]; queue[k] = t; }
        if (!last) queue.push(queue.splice(queue.indexOf(THOUGHTS[0]), 1)[0]);
        else if (queue[queue.length - 1] === last) queue.unshift(queue.pop());
      }
      last = queue.pop();
      print('thinking about ' + last[0], 'dim');
      print(last.slice(1).join('\n'));
      print(queue.length ? '(run it again, there is more)' : '(that was all of it, so now I start over)', 'dim');
    },
    day: function () { setTheme('light'); print('Lights on. I am at the day job, the chair is empty.'); },
    night: function () { setTheme('dark'); print('Lights off. Back at the desk.'); },
    whoami: function () { print('LeaCoder0. Overthinker, probably overthinking right now.'); },
    vanakkam: function () { print('வணக்கம்! Good to see you.'); },
    github: function () { print('https://github.com/LeaCoder0'); window.open('https://github.com/LeaCoder0', '_blank', 'noopener'); },
    clear: function () { term.replaceChildren(); },
    ls: function () { print(PLACES.join('  ')); },
    sudo: function () { print('Nice try.'); }
  };
  PLACES.forEach(function (id) { COMMANDS[id] = function () { print('Opening ' + id + '.'); openWindow(id, input); }; });
  COMMANDS['வணக்கம்'] = COMMANDS.vanakkam;

  function run(line) {
    line = line.trim();
    if (!line) return;
    history.push(line); at = history.length;
    print('$ ' + line, 'cmd');
    var parts = line.toLowerCase().split(/\s+/);
    var name = (parts[0] === 'open' || parts[0] === 'cd') && parts[1] ? parts[1] : parts[0];
    if (Object.prototype.hasOwnProperty.call(COMMANDS, name)) COMMANDS[name]();
    else print('No command called "' + name + '". Type help to see what works.');
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); run(input.value); input.value = ''; });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowUp' && at > 0) { e.preventDefault(); input.value = history[--at]; }
    else if (e.key === 'ArrowDown' && at < history.length) { e.preventDefault(); input.value = history[++at] || ''; }
  });
  $$('[data-run]').forEach(function (b) {
    b.addEventListener('click', function () { if (b.dataset.from) openWindow('terminal', b); run(b.dataset.run); });
  });
})();

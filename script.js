(function () {
  var REPO = 'bigpluggssd/semkoed';
  var AUTOPLAY_MS = 3000;   // сколько секунд фото на экране (мс)
  var PAUSE_MS = 3000;      // пауза после ручного листания
  var EXTS = ['jpg', 'png', 'webp', 'jpeg'];

  /* ---------- Download: ссылка на файл из последнего релиза ---------- */
  var dl = document.getElementById('download');
  fetch('https://api.github.com/repos/' + REPO + '/releases/latest')
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (rel) {
      if (rel && rel.assets && rel.assets.length) {
        dl.href = rel.assets[0].browser_download_url;
        dl.removeAttribute('target');
      }
    })
    .catch(function () {}); // останется ссылка на страницу релизов

  /* ---------- Карусель: photo/1.jpg, photo/2.png, ... ---------- */
  var carousel = document.getElementById('carousel');
  var track = document.getElementById('track');
  var dotsBox = document.getElementById('dots');
  var photos = [];

  function probe(n, k, done) {
    if (k >= EXTS.length) return done(null);
    var src = 'photo/' + n + '.' + EXTS[k];
    var img = new Image();
    img.onload = function () { done(src); };
    img.onerror = function () { probe(n, k + 1, done); };
    img.src = src;
  }

  function findPhotos(n) {
    probe(n, 0, function (src) {
      if (src) { photos.push(src); findPhotos(n + 1); }
      else initCarousel();
    });
  }

  function initCarousel() {
    if (!photos.length) return;
    carousel.hidden = false;

    photos.forEach(function (src, i) {
      var s = document.createElement('div');
      s.className = 'slide';
      var im = document.createElement('img');
      im.src = src;
      im.alt = 'Скриншот ' + (i + 1);
      im.draggable = false;
      s.appendChild(im);
      track.appendChild(s);

      var d = document.createElement('button');
      d.className = 'dot';
      d.setAttribute('aria-label', 'Фото ' + (i + 1));
      d.onclick = function () { userGo(i); };
      dotsBox.appendChild(d);
    });

    var dots = dotsBox.children;
    var timer = null;
    var pausedUntil = 0;

    function current() {
      return Math.round(track.scrollLeft / track.clientWidth);
    }
    function mark() {
      var c = Math.min(current(), photos.length - 1);
      for (var i = 0; i < dots.length; i++) {
        dots[i].classList.toggle('active', i === c);
      }
    }
    function go(i) {
      i = (i + photos.length) % photos.length;
      track.scrollTo({ left: i * track.clientWidth, behavior: 'smooth' });
    }
    function userGo(i) {
      pausedUntil = Date.now() + PAUSE_MS;
      go(i);
    }

    track.addEventListener('scroll', mark);
    mark();

    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { userGo(current() - 1); e.preventDefault(); }
      if (e.key === 'ArrowRight') { userGo(current() + 1); e.preventDefault(); }
    });

    // любое ручное действие ставит автолистание на паузу
    ['touchstart', 'wheel'].forEach(function (ev) {
      track.addEventListener(ev, function () { pausedUntil = Date.now() + PAUSE_MS; }, { passive: true });
    });

    // перетаскивание мышью
    var down = false, startX = 0, startLeft = 0;
    track.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse') return;
      down = true;
      startX = e.clientX;
      startLeft = track.scrollLeft;
      track.classList.add('dragging');
      pausedUntil = Date.now() + PAUSE_MS;
    });
    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      track.scrollLeft = startLeft - (e.clientX - startX);
    });
    window.addEventListener('pointerup', function () {
      if (!down) return;
      down = false;
      track.classList.remove('dragging');
      userGo(current());
    });

    // само крутится
    if (photos.length > 1) {
      timer = setInterval(function () {
        if (Date.now() < pausedUntil || document.hidden) return;
        go(current() + 1);
      }, AUTOPLAY_MS);
    }
  }

  findPhotos(1);
})();

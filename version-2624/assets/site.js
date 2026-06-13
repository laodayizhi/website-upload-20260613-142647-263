(function () {
  var navToggle = document.querySelector('.nav-toggle');
  var mobileNav = document.querySelector('.mobile-nav');

  if (navToggle && mobileNav) {
    navToggle.addEventListener('click', function () {
      var isOpen = mobileNav.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', String(isOpen));
    });
  }

  document.querySelectorAll('[data-carousel]').forEach(function (carousel) {
    var slides = Array.prototype.slice.call(carousel.querySelectorAll('.hero-slide'));
    var dots = Array.prototype.slice.call(carousel.querySelectorAll('.hero-dot'));
    var prev = carousel.querySelector('[data-carousel-prev]');
    var next = carousel.querySelector('[data-carousel-next]');
    var index = 0;
    var timer = null;

    function show(target) {
      if (!slides.length) {
        return;
      }
      index = (target + slides.length) % slides.length;
      slides.forEach(function (slide, slideIndex) {
        slide.classList.toggle('active', slideIndex === index);
      });
      dots.forEach(function (dot, dotIndex) {
        dot.classList.toggle('active', dotIndex === index);
      });
    }

    function start() {
      stop();
      timer = window.setInterval(function () {
        show(index + 1);
      }, 5200);
    }

    function stop() {
      if (timer) {
        window.clearInterval(timer);
        timer = null;
      }
    }

    dots.forEach(function (dot) {
      dot.addEventListener('click', function () {
        show(Number(dot.dataset.slide || 0));
        start();
      });
    });

    if (prev) {
      prev.addEventListener('click', function () {
        show(index - 1);
        start();
      });
    }

    if (next) {
      next.addEventListener('click', function () {
        show(index + 1);
        start();
      });
    }

    carousel.addEventListener('mouseenter', stop);
    carousel.addEventListener('mouseleave', start);
    show(0);
    start();
  });

  function normalize(value) {
    return String(value || '').toLowerCase().trim();
  }

  function applyFilter(scope) {
    var search = scope.querySelector('.page-search');
    var activeButton = scope.querySelector('.filter-button.active');
    var cards = Array.prototype.slice.call(scope.querySelectorAll('.movie-card'));
    var empty = scope.querySelector('.empty-state');
    var query = normalize(search ? search.value : '');
    var term = normalize(activeButton ? activeButton.dataset.filter : '');
    var visible = 0;

    cards.forEach(function (card) {
      var text = normalize(card.dataset.filterText);
      var matchQuery = !query || text.indexOf(query) !== -1;
      var matchTerm = !term || text.indexOf(term) !== -1;
      var show = matchQuery && matchTerm;
      card.hidden = !show;
      if (show) {
        visible += 1;
      }
    });

    if (empty) {
      empty.hidden = visible !== 0;
    }
  }

  document.querySelectorAll('.content-section').forEach(function (section) {
    var search = section.querySelector('.page-search');
    var buttons = Array.prototype.slice.call(section.querySelectorAll('.filter-button'));
    if (!search && !buttons.length) {
      return;
    }

    if (search) {
      search.addEventListener('input', function () {
        applyFilter(section);
      });
    }

    buttons.forEach(function (button) {
      button.addEventListener('click', function () {
        buttons.forEach(function (item) {
          item.classList.remove('active');
        });
        button.classList.add('active');
        applyFilter(section);
      });
    });

    applyFilter(section);
  });

  var params = new URLSearchParams(window.location.search);
  var initialQuery = params.get('q');
  if (initialQuery) {
    document.querySelectorAll('.page-search').forEach(function (input) {
      input.value = initialQuery;
      var section = input.closest('.content-section');
      if (section) {
        applyFilter(section);
      }
    });
  }

  document.querySelectorAll('.player').forEach(function (player) {
    var video = player.querySelector('.player-video');
    var bigButton = player.querySelector('.player-big-button');
    var playButton = player.querySelector('.player-play');
    var muteButton = player.querySelector('.player-mute');
    var fullscreenButton = player.querySelector('.player-fullscreen');
    var status = player.querySelector('.player-status');
    var source = player.dataset.video;
    var hls = null;

    function setStatus(text, hide) {
      if (!status) {
        return;
      }
      status.textContent = text || '';
      status.classList.toggle('hidden', Boolean(hide));
    }

    function updatePlaying() {
      var playing = !video.paused && !video.ended;
      player.classList.toggle('playing', playing);
      if (playButton) {
        playButton.textContent = playing ? '暂停' : '▶';
      }
    }

    function togglePlay() {
      if (!video) {
        return;
      }
      if (video.paused) {
        var promise = video.play();
        if (promise && typeof promise.catch === 'function') {
          promise.catch(function () {
            setStatus('点击播放按钮开始观看', false);
          });
        }
      } else {
        video.pause();
      }
    }

    if (video && source) {
      if (window.Hls && window.Hls.isSupported()) {
        hls = new window.Hls({
          enableWorker: true,
          lowLatencyMode: true
        });
        hls.loadSource(source);
        hls.attachMedia(video);
        hls.on(window.Hls.Events.MANIFEST_PARSED, function () {
          setStatus('', true);
        });
        hls.on(window.Hls.Events.ERROR, function (event, data) {
          if (data && data.fatal) {
            setStatus('视频暂时无法播放，请稍后重试', false);
          }
        });
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = source;
        video.addEventListener('loadedmetadata', function () {
          setStatus('', true);
        });
      } else {
        setStatus('视频暂时无法播放，请更换浏览器重试', false);
      }

      video.addEventListener('click', togglePlay);
      video.addEventListener('play', updatePlaying);
      video.addEventListener('pause', updatePlaying);
      video.addEventListener('ended', updatePlaying);
      video.addEventListener('canplay', function () {
        setStatus('', true);
      });
    }

    if (bigButton) {
      bigButton.addEventListener('click', togglePlay);
    }

    if (playButton) {
      playButton.addEventListener('click', togglePlay);
    }

    if (muteButton) {
      muteButton.addEventListener('click', function () {
        video.muted = !video.muted;
        muteButton.textContent = video.muted ? '静音' : '音量';
      });
    }

    if (fullscreenButton) {
      fullscreenButton.addEventListener('click', function () {
        if (document.fullscreenElement) {
          document.exitFullscreen();
        } else if (player.requestFullscreen) {
          player.requestFullscreen();
        }
      });
    }

    window.addEventListener('beforeunload', function () {
      if (hls) {
        hls.destroy();
      }
    });
  });
})();

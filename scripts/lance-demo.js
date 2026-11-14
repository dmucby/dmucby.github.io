(() => {
  const demo = document.querySelector('.lance-demo');
  if (!demo) return;

  const media = demo.querySelector('.lance-media');
  const video = demo.querySelector('video');
  const teaser = demo.querySelector('.lance-teaser');
  const image = teaser.querySelector('img');
  const playButton = demo.querySelector('.lance-play');
  const teaserButton = demo.querySelector('.lance-show-teaser');
  const error = demo.querySelector('.lance-demo-error');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let timer;
  let visible = false;
  let autoStarted = false;
  let userControlled = false;
  let resumeWhenVisible = false;
  let requestId = 0;

  const clearTimer = () => window.clearTimeout(timer);
  const isVisible = () => visible && !document.hidden;

  function showTeaser() {
    requestId += 1;
    clearTimer();
    resumeWhenVisible = false;
    video.pause();
    media.dataset.state = 'teaser';
    teaser.hidden = false;
    video.tabIndex = -1;
    playButton.textContent = autoStarted ? 'Replay demo' : 'Play demo';
  }

  async function play() {
    clearTimer();
    const id = ++requestId;
    error.hidden = true;
    if (!video.getAttribute('src')) video.src = video.dataset.src;
    if (media.dataset.state === 'teaser' || video.ended) video.currentTime = 0;
    // Speed is baked into the MP4, including when opened outside the homepage.
    video.muted = true;
    playButton.textContent = 'Loading…';
    try {
      await video.play();
      if (id !== requestId) return;
      if (!isVisible()) {
        resumeWhenVisible = true;
        video.pause();
        return;
      }
      autoStarted = true;
      media.dataset.state = 'video';
      teaser.hidden = true;
      video.tabIndex = 0;
      playButton.textContent = 'Pause demo';
    } catch (reason) {
      if (id !== requestId) return;
      userControlled = true;
      showTeaser();
      // Autoplay may be blocked; keep the teaser and offer a manual play button.
      if (reason.name !== 'NotAllowedError' && reason.name !== 'AbortError') {
        error.hidden = false;
      }
    }
  }

  function updateVisibility() {
    clearTimer();
    if (!isVisible()) {
      if (!video.paused) {
        resumeWhenVisible = true;
        video.pause();
      }
      return;
    }
    if (resumeWhenVisible) {
      resumeWhenVisible = false;
      play();
    } else if (!autoStarted && !userControlled && !reducedMotion.matches && image.complete && image.naturalWidth) {
      // Count the teaser's two seconds only while it is loaded and on screen.
      timer = window.setTimeout(play, 2000);
    }
  }

  playButton.addEventListener('click', () => {
    userControlled = true;
    resumeWhenVisible = false;
    if (video.paused) play();
    else video.pause();
  });
  teaserButton.addEventListener('click', () => {
    userControlled = true;
    showTeaser();
  });
  // Do not replace a teaser that a keyboard user is about to open.
  teaser.addEventListener('focus', () => {
    userControlled = true;
    clearTimer();
  });
  video.addEventListener('play', () => { playButton.textContent = 'Pause demo'; });
  video.addEventListener('pause', () => {
    if (media.dataset.state === 'video') playButton.textContent = 'Play demo';
  });
  video.addEventListener('ended', () => {
    userControlled = true;
    showTeaser();
  });
  video.addEventListener('error', () => {
    userControlled = true;
    showTeaser();
    error.hidden = false;
  });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) {
      userControlled = true;
      showTeaser();
    } else updateVisibility();
  });
  image.addEventListener('load', updateVisibility);
  document.addEventListener('visibilitychange', updateVisibility);
  demo.querySelector('.lance-demo-controls').hidden = false;

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= 0.5;
      updateVisibility();
    }, { threshold: [0, 0.5] }).observe(media);
  }
  // Without IntersectionObserver, retain the teaser and support manual playback.
  else visible = true;
})();

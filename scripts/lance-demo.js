(() => {
  const demo = document.querySelector('.lance-demo');
  if (!demo) return;

  const media = demo.querySelector('.lance-media');
  const video = demo.querySelector('video');
  const teaser = demo.querySelector('.lance-teaser');
  let wantsPlayback = false;
  let requestId = 0;

  function showTeaser() {
    wantsPlayback = false;
    requestId += 1;
    video.pause();
    media.dataset.state = 'teaser';
    teaser.tabIndex = 0;
    video.tabIndex = -1;
    // Keep the paused frame intact while it fades underneath the teaser.
    // Rewind only when the next playback is requested.
  }

  async function playDemo() {
    if (wantsPlayback && !video.paused) return;
    wantsPlayback = true;
    const id = ++requestId;
    if (!video.getAttribute('src')) video.src = video.dataset.src;
    if (media.dataset.state === 'teaser' || video.ended) video.currentTime = 0;
    // The MP4 already contains the requested 2.5× speed.
    video.muted = true;
    try {
      await video.play();
      if (id !== requestId && !wantsPlayback) video.pause();
    } catch {
      // A previous request may be cancelled by a quick leave/re-entry.
      if (id === requestId) showTeaser();
    }
  }

  media.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse' || event.pointerType === 'pen') playDemo();
  });
  media.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse' || event.pointerType === 'pen') showTeaser();
  });
  // Tapping or using Enter/Space provides the same interaction without a mouse.
  teaser.addEventListener('click', playDemo);
  document.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch' && !media.contains(event.target)) showTeaser();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) showTeaser();
  });

  video.addEventListener('playing', () => {
    // A delayed load must never switch back to video after the pointer left.
    if (!wantsPlayback) {
      video.pause();
      return;
    }
    const keyboardActivated = document.activeElement === teaser;
    media.dataset.state = 'video';
    teaser.tabIndex = -1;
    video.tabIndex = 0;
    if (keyboardActivated) video.focus({ preventScroll: true });
  });
  video.addEventListener('error', showTeaser);
})();

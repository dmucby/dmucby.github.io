(() => {
  const demo = document.querySelector('.lance-demo');
  if (!demo) return;

  const media = demo.querySelector('.lance-media');
  const video = demo.querySelector('video');
  const teaser = demo.querySelector('.lance-teaser');
  let returnTimer;
  let loading = false;
  let holdingLastFrame = false;

  function showTeaser() {
    window.clearTimeout(returnTimer);
    holdingLastFrame = false;
    video.pause();
    media.dataset.state = 'teaser';
    teaser.hidden = false;
    video.tabIndex = -1;
  }

  async function playDemo() {
    if (loading || holdingLastFrame || !video.paused) return;
    loading = true;
    if (!video.getAttribute('src')) video.src = video.dataset.src;
    if (media.dataset.state === 'teaser' || video.ended) video.currentTime = 0;
    // The MP4 already contains the requested 2.5× speed.
    video.muted = true;
    try {
      await video.play();
    } catch {
      // Keep the teaser visible if loading or autoplay fails.
      showTeaser();
    } finally {
      loading = false;
    }
  }

  media.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse' || event.pointerType === 'pen') playDemo();
  });
  // Tapping or using Enter/Space provides the same interaction without a mouse.
  teaser.addEventListener('click', playDemo);

  video.addEventListener('playing', () => {
    window.clearTimeout(returnTimer);
    holdingLastFrame = false;
    media.dataset.state = 'video';
    teaser.hidden = true;
    video.tabIndex = 0;
  });
  video.addEventListener('ended', () => {
    holdingLastFrame = true;
    // Retain the completed video's final frame for ten seconds.
    returnTimer = window.setTimeout(showTeaser, 10000);
  });
  video.addEventListener('error', showTeaser);
})();

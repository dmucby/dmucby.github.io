(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('view'), ctx = canvas.getContext('2d', {willReadFrequently: true});
  const seg = document.createElement('canvas');
  seg.width = seg.height = 256;
  const sc = seg.getContext('2d', {willReadFrequently: true});
  const tabs = [...document.querySelectorAll('[data-scene]')];
  const featured = Object.fromEntries(tabs.map(({dataset: d}) =>
    [d.scene, {labels:d.labels.split(','), start:Number(d.start), detail:d.detail || ''}]));
  const count = 146;
  const track = $('track'), trackLabel = track.getAttribute('aria-label');
  const slider = $('frame'), counter = $('counter'), status = $('view-state');
  let scene, renderedFrame = null, pending = null, last = 0, raf = null, stream = null, playQueued = false;
  const fps = 24, weight = Array.from({length:256}, (_,i)=>Math.sqrt(i/255));
  const cache = new Map();
  const dir = () => 'assets/explorer/scene-' + scene.id + '/';
  function img(name) {
    const url = dir() + name + '.webp?v=2';
    if (!cache.has(url)) {
      const p = new Promise((resolve,reject) => {
        const im = new Image();
        im.onload = () => im.decode ? im.decode().then(()=>resolve(im),reject) : resolve(im);
        im.onerror = () => reject(new Error(url));
        im.src = url;
      });
      cache.set(url, p);
      p.catch(() => { if (cache.get(url) === p) cache.delete(url); });
      if (cache.size > 8) cache.delete(cache.keys().next().value);
    }
    return cache.get(url);
  }
  function stop() {
    playQueued=false;
    if (stream) {
      const {video, callback} = stream;
      stream = null;
      if (callback != null) video.cancelVideoFrameCallback(callback);
      video.pause();
    }
    if (raf !== null) cancelAnimationFrame(raf);
    raf = null; $('play').textContent = 'Play';
    if (pending && pending.playback) {
      pending = null;
      canvas.setAttribute('aria-busy', 'false');
      status.textContent = '';
    }
  }
  function prepareVideo() {
    if (scene.videoFailed) return null;
    if (scene.video) return scene.video;
    const v = document.createElement('video');
    if (!v.requestVideoFrameCallback || !v.canPlayType('video/mp4; codecs="avc1.42E01E"')) return null;
    v.muted = true; v.playsInline = true; v.loop = true; v.preload = 'auto';
    v.src = dir()+'playback.mp4';
    scene.video = v;
    return v;
  }
  function publish(frame, description) {
    renderedFrame = frame;
    camera(); setSlider(frame);
    counter.value = (frame+1)+' / '+count;
    canvas.dataset.frame = String(frame);
    canvas.setAttribute('aria-label', description);
    if (status.textContent) status.textContent = '';
  }
  function paintVideo(video) {
    ctx.drawImage(video,256,0,256,256,0,0,256,256);
    if ($('display').value !== 'compare') return;
    const x = Math.round(256*Number($('wipe').value)/100);
    if (x) ctx.drawImage(video,0,0,x,256,0,0,x,256);
    if (x>0 && x<256) { ctx.fillStyle='white'; ctx.fillRect(x-1,0,2,256); }
  }
  function startAtlas() {
    if ($('play').textContent==='Pause' && raf !== null) return;
    last=performance.now(); $('play').textContent='Pause';
    raf=requestAnimationFrame(tick);
  }
  function startPlay() {
    const mode = $('display').value, v = (mode==='compare'||mode==='rgb') && prepareVideo();
    if (!v || renderedFrame===null || (scene.noVideoSeek && renderedFrame!==0)) {
      if (renderedFrame===null) draw();
      startAtlas(); return;
    }
    const owner = scene, first = renderedFrame, run = stream = {video:v, callback:null, ready:false};
    $('play').textContent='Pause';
    const fallback = (seekOnly = false) => {
      if (stream!==run) return;
      stop();
      if (seekOnly === true) owner.noVideoSeek=true;
      else owner.videoFailed=true;
      startAtlas();
    };
    const begin = () => {
      if (stream!==run) return;
      const start = first / fps;
      if (Math.abs(v.currentTime-start) > .5/fps) v.currentTime=start;
      const present = (_, meta) => {
        if (stream!==run) return;
        if (!v.seeking) {
          const frame=Math.min(count-1,Math.round(meta.mediaTime*fps));
          // Hosts without byte ranges may ignore a seek. Keep the user's frame.
          if (!run.ready && Math.min((frame-first+count)%count,(first-frame+count)%count)>3) {
            fallback(true); return;
          }
          paintVideo(v); run.ready=true;
          publish(frame,'Scene '+scene.id+', frame '+(frame+1)+' of '+count+', '+$('display').selectedOptions[0].textContent);
        }
        run.callback=v.requestVideoFrameCallback(present);
      };
      run.callback=v.requestVideoFrameCallback(present);
      v.play().catch(fallback);
    };
    v.onerror=fallback;
    if (v.error) fallback();
    else if (v.readyState>=1) begin();
    else v.onloadedmetadata=begin;
  }
  function tick(time) {
    const step = 1000/fps;
    if (!pending && renderedFrame !== null && time-last >= step) {
      last = time - (time-last)%step;
      draw((renderedFrame+1)%count, true);
    }
    raf = requestAnimationFrame(tick);
  }
  function mask() {
    for (const el of document.querySelectorAll('.input-pair span')) {
      el.style.backgroundImage = 'url("' + dir() + $('mask').value + '.webp")';
    }
  }
  function compareMasks() {
    for (const fig of $('mask-compare').querySelectorAll('[data-layer]')) {
      fig.querySelector('img').src=dir()+fig.dataset.layer+'.webp';
    }
  }
  function camera() {
    const poses = scene.poses;
    if (!poses || renderedFrame === null) return;
    const geometry = ([o,a,b,c,d]) => [[a,b,c,d,a],[o,a],[o,b],[o,c],[o,d]].map(s=>s.join(' '));
    if (!scene.frusta) {
      const line = (points,color,width) => {
        const el=document.createElementNS('http://www.w3.org/2000/svg','polyline');
        el.setAttribute('fill','none'); el.setAttribute('stroke',color); el.setAttribute('stroke-width',width);
        el.setAttribute('points',points); track.appendChild(el); return el;
      };
      line(poses.slice(2).map(p=>p[0]).join(' '),'#667781',1.5);
      for (const p of poses.slice(0,2)) geometry(p).forEach((s,i)=>line(s,'#23739e',i?1:1.2));
      scene.frusta=poses.slice(2).map(geometry);
      scene.current=scene.frusta[0].map((s,i)=>line(s,'#c04a19',i?1:1.2));
      track.setAttribute('aria-label',trackLabel);
    }
    scene.frusta[renderedFrame].forEach((s,i)=>scene.current[i].setAttribute('points',s));
  }
  function highlight(sx,sy,im,channel) {
    sc.drawImage(im,sx/4,sy/4,64,64,0,0,256,256);
    const pixels = sc.getImageData(0,0,256,256).data;
    const dst = ctx.getImageData(0,0,256,256), rgb = dst.data, col = [253,177,38];
    for (let i=0;i<rgb.length;i+=4) {
      const v = weight[pixels[i+channel]];
      for (let c=0;c<3;c++) rgb[i+c] = rgb[i+c]*(.4+.6*v)*(1-v)+col[c]*v;
    }
    ctx.putImageData(dst,0,0);
  }
  function setSlider(frame) {
    slider.value = frame;
    slider.setAttribute('aria-valuetext', (frame+1)+' of '+count);
  }
  async function draw(frame = Number(slider.value), playback = false) {
    const request = {playback}, mode = $('display').value, compare = mode === 'compare';
    const chunk = Math.floor(frame/15), label = $('query').value;
    const query = mode !== 'rgb' && !compare && Boolean(label);
    const channel = featured[scene.id].labels.indexOf(label);
    const alpha = mode === 'semantic' ? 1 : Number($('blend').value)/100;
    const x = Math.round(256*Number($('wipe').value)/100);
    const description = 'Scene '+scene.id+', frame '+(frame+1)+' of '+count+', '+
      (query ? label+' text score' : $('display').selectedOptions[0].textContent);
    pending = request;
    canvas.setAttribute('aria-busy', 'true');
    const loading = setTimeout(() => {
      if (pending === request) status.textContent = 'Loading '+description+'...';
    }, 300);
    try {
      const [im, extra] = await Promise.all([img('frames-'+chunk),
        compare ? img('baseline-'+chunk) : query ? img('scores-'+chunk) : null]);
      if (pending !== request) return;
      const t = frame%15, sx = (t%5)*256, sy = Math.floor(t/5)*256;
      ctx.drawImage(im,sx,sy,256,256,0,0,256,256);
      if (compare) {
        if (x) ctx.drawImage(extra,sx,sy,x,256,0,0,x,256);
        if (x>0 && x<256) { ctx.fillStyle='white'; ctx.fillRect(x-1,0,2,256); }
      } else {
        if (query) highlight(sx,sy,extra,channel);
        else if (mode !== 'rgb') {
          ctx.globalAlpha = alpha;
          ctx.drawImage(im,sx,sy+768,256,256,0,0,256,256);
          ctx.globalAlpha = 1;
        }
      }
      publish(frame,description);
      if ((raf !== null || (mode!=='rgb' && !compare)) && (t===0 || t>=7)) {
        const next=(chunk+1)%Math.ceil(count/15);
        for (const stem of ['frames', ...(compare ? ['baseline'] : query ? ['scores'] : [])])
          img(stem+'-'+next).catch(()=>{});
      }
    } catch {
      if (pending === request) {
        stop();
        status.textContent = 'Could not load this view. Press Play to retry.';
      }
    } finally {
      clearTimeout(loading);
      if (pending === request) {
        pending = null;
        canvas.setAttribute('aria-busy', 'false');
        if (playQueued) {
          playQueued=false;
          if (!status.textContent) startPlay();
        }
      }
    }
  }
  function updateMode() {
    const m=$('display').value, compare=m==='compare';
    $('blend-control').hidden=m!=='overlay'||Boolean($('query').value);
    $('wipe-control').hidden=!compare;
    $('query-control').hidden=m==='rgb'||compare;
    $('score-key').hidden=$('query-control').hidden || !$('query').value;
    document.querySelector('.label-key').hidden = m==='rgb' || compare || Boolean($('query').value);
    $('mode-note').textContent = compare ? ('Left: WildRayZer. Right: SPAR. '+featured[scene.id].detail).trim() :
      m==='rgb' ? 'Use the slider to change view.' :
      'Choose a label to highlight it.';
    draw();
  }
  const sixFrames = [3,5,8,11,14,16];
  function still(fig, name, description) {
    const im = new Image(256,256);
    im.alt = description; im.src = 'assets/six-28/'+name+'.png';
    fig.querySelector('img')?.remove();
    fig.append(im);
  }
  function sixTarget() {
    const range = $('six-frame'), i = Number(range.value), frame = sixFrames[i];
    const text = 'Frame '+frame+' ('+(i+1)+' of 6)';
    range.setAttribute('aria-valuetext',text); $('six-counter').value = text;
    for (const fig of $('measured').querySelectorAll('[data-target]'))
      still(fig,frame+'-'+fig.dataset.target,fig.querySelector('figcaption').textContent+', dataset frame '+frame);
  }
  function sixInputs() {
    const layer = $('six-mask');
    for (const fig of $('measured').querySelectorAll('[data-input]'))
      still(fig,'input-'+fig.dataset.input+'-'+layer.value,'Input frame '+fig.dataset.input+', overlay: '+layer.selectedOptions[0].textContent);
  }
  $('six-frame').oninput = sixTarget; $('six-mask').onchange = sixInputs;
  function choose(s) {
    stop();
    if (scene?.video) {
      const v=scene.video; v.onerror=null; v.onloadedmetadata=null; v.removeAttribute('src'); v.load();
    }
    const selected = scene = {id:s, poses:null};
    for (const btn of tabs) btn.setAttribute('aria-pressed', String(btn.dataset.scene===s));
    $('trajectory').hidden = s==='28'; $('measured').hidden = s!=='28';
    if (s==='28') {
      pending = null;
      sixTarget(); sixInputs();
      return;
    }
    renderedFrame = null; cache.clear();
    track.replaceChildren(); track.setAttribute('aria-label', 'Camera path loading');
    ctx.clearRect(0,0,256,256); delete canvas.dataset.frame;
    canvas.setAttribute('aria-label', 'Scene '+s+', no frame displayed');
    setSlider(featured[s].start); counter.value = '- / '+count;
    $('wipe').value = 50;
    status.textContent = 'Loading scene '+s+'...';
    $('query').replaceChildren(new Option('All labels',''),...featured[s].labels.map(n=>new Option(n,n)));
    mask(); compareMasks(); updateMode();
    fetch(dir()+'track.json?v=2').then(r=>{if(!r.ok) throw Error();return r.json()}).then(data=>{
      if (scene !== selected) return;
      if (!Array.isArray(data) || data.length !== count+2 || !data.every(pose =>
        Array.isArray(pose) && pose.length === 5 && pose.every(point =>
          Array.isArray(point) && point.length === 2 && point.every(Number.isFinite)))) throw Error();
      selected.poses = data; camera();
    }).catch(()=>{if(scene === selected) track.setAttribute('aria-label','Camera path unavailable');});
  }
  for (const btn of tabs) btn.onclick=()=>choose(btn.dataset.scene);
  slider.oninput=()=>{stop();setSlider(Number(slider.value));draw();};
  $('display').onchange=()=>{stop();updateMode();};
  $('query').onchange=updateMode; $('mask').onchange=mask;
  $('blend').oninput=()=>draw();
  $('wipe').oninput=()=>{ if (stream?.ready) paintVideo(stream.video); else if (!stream) draw(); };
  function wipe(e) {
    if ($('display').value!=='compare') return;
    const box=canvas.getBoundingClientRect();
    $('wipe').value=Math.max(0,Math.min(100,(e.clientX-box.left)*100/box.width));$('wipe').oninput();
  }
  let gesture=null;
  canvas.onpointerdown=e=>{
    if ($('display').value!=='compare' || !e.isPrimary || e.button!==0) return;
    gesture={id:e.pointerId, x:e.clientX, y:e.clientY, drag:e.pointerType==='mouse'};
    if (gesture.drag) { canvas.setPointerCapture(e.pointerId); wipe(e); }
  };
  canvas.onpointermove=e=>{
    if (!gesture || gesture.id!==e.pointerId) return;
    if (!gesture.drag) {
      const dx=Math.abs(e.clientX-gesture.x), dy=Math.abs(e.clientY-gesture.y);
      if (Math.max(dx,dy)<7) return;
      if (dy>=dx) { gesture=null; return; }
      gesture.drag=true; canvas.setPointerCapture(e.pointerId);
    }
    wipe(e);
  };
  canvas.onpointerup=e=>{
    if (gesture?.id===e.pointerId) { wipe(e); gesture=null; }
  };
  canvas.onpointercancel=canvas.onlostpointercapture=()=>{gesture=null;};
  canvas.setAttribute('role','img');
  counter.setAttribute('aria-live','off'); // Playback updates this output up to 24 times a second.
  $('play').setAttribute('aria-controls','view frame');
  const warmPlay = () => { if (['rgb','compare'].includes($('display').value)) prepareVideo(); };
  $('play').addEventListener('pointerenter',warmPlay);
  $('play').addEventListener('focus',warmPlay);
  $('play').onclick=()=>{
    if (raf !== null || stream || playQueued) { stop(); draw(); return; }
    if (pending) { playQueued=true; $('play').textContent='Pause'; return; }
    startPlay();
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  const initialize = () => {
    if (!scene) choose(document.querySelector('[data-scene][aria-pressed="true"]').dataset.scene);
  };
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      initialize();
    }, {rootMargin:'500px 0px'});
    observer.observe(document.querySelector('.scene-tabs'));
  } else initialize();
})();

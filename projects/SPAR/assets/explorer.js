(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('view'), ctx = canvas.getContext('2d', {willReadFrequently: true});
  const seg = document.createElement('canvas');
  seg.width = seg.height = 256;
  const sc = seg.getContext('2d', {willReadFrequently: true});
  const labels = {'01':['Cabinet','Window','Floor'], '17':['Window','Wall','Floor'], '20':['Swimming pool','Sky','Glass']};
  const count = 146;
  const track = $('track'), trackLabel = track.getAttribute('aria-label');
  const slider = $('frame'), counter = $('counter'), status = $('view-state');
  let scene, renderedFrame = null, pending = null, last = 0, raf = null;
  const cache = new Map();
  const dir = () => 'assets/explorer/scene-' + scene.id + '/';
  function img(name) {
    const url = dir() + name + '.webp?v=2';
    if (!cache.has(url)) {
      const p = new Promise((resolve,reject) => {
        const im = new Image();
        im.onload = () => resolve(im);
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
    if (raf !== null) cancelAnimationFrame(raf);
    raf = null; $('play').textContent = 'Play';
    if (pending && pending.playback) {
      pending = null;
      canvas.setAttribute('aria-busy', 'false');
      status.textContent = '';
    }
  }
  function tick(time) {
    const step = 1000/24;
    if (!pending && renderedFrame !== null && time-last >= step) {
      last = time - (time-last)%step;
      draw((renderedFrame+1)%count, true);
    }
    raf = requestAnimationFrame(tick);
  }
  function mask() {
    for (const el of document.querySelectorAll('.input-pair span')) {
      el.style.backgroundImage = 'url("' + dir() + ($('mask').checked ? 'masks' : 'inputs') + '.webp")';
    }
  }
  function camera() {
    const poses = scene.poses;
    if (!poses || renderedFrame === null) return;
    const poly = (points,color,width) => '<polyline fill="none" stroke="' + color + '" stroke-width="' + width + '" points="' + points.map(v=>v.join(',')).join(' ') + '"/>';
    const frustum = (points,color) => poly([points[1],points[2],points[3],points[4],points[1]],color,1.2) +
      points.slice(1).map(v=>poly([points[0],v],color,1)).join('');
    track.innerHTML = poly(poses.slice(2).map(v=>v[0]),'#667781',1.5) +
      frustum(poses[0],'#23739e') + frustum(poses[1],'#23739e') + frustum(poses[renderedFrame+2],'#c04a19');
    track.setAttribute('aria-label', trackLabel);
  }
  function highlight(sx,sy,im,channel) {
    sc.drawImage(im,sx/4,sy/4,64,64,0,0,256,256);
    const pixels = sc.getImageData(0,0,256,256).data;
    const dst = ctx.getImageData(0,0,256,256), rgb = dst.data, col = [253,177,38];
    for (let i=0;i<rgb.length;i+=4) {
      const v = Math.sqrt(pixels[i+channel]/255);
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
    const channel = labels[scene.id].indexOf(label);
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
      renderedFrame = frame;
      camera(); setSlider(frame);
      counter.value = (frame+1)+' / '+count;
      canvas.dataset.frame = String(frame);
      canvas.setAttribute('aria-label', description);
      if (status.textContent) status.textContent = '';
      if (raf !== null && t >= 7 && chunk < Math.floor((count-1)/15)) {
        for (const stem of ['frames', ...(compare ? ['baseline'] : query ? ['scores'] : [])])
          img(stem+'-'+(chunk+1)).catch(()=>{});
      }
    } catch {
      if (pending === request) {
        stop();
        status.textContent = 'This view could not load. Press Play to retry, or open an original clip below.';
      }
    } finally {
      clearTimeout(loading);
      if (pending === request) {
        pending = null;
        canvas.setAttribute('aria-busy', 'false');
      }
    }
  }
  function updateMode() {
    const m=$('display').value, compare=m==='compare';
    $('blend-control').hidden=m!=='overlay'||Boolean($('query').value);
    $('wipe-control').hidden=!compare;
    $('query-control').hidden=m==='rgb'||compare;
    $('score-key').hidden=$('query-control').hidden || !$('query').value;
    $('mode-note').textContent = compare ? 'Drag to compare WildRayZer (left) and SPAR (right). Both follow the same six target views at matched interpolation fractions; each estimates its own cameras.' :
      m==='rgb' ? 'Scrub 146 distinct views. The path passes through six held-out target viewpoints.' :
      'Choose a preset to show its relative text score from SPAR semantic features (24 prompts). Scores are precomputed, not live inference.';
    draw();
  }
  function choose(s) {
    stop();
    const selected = scene = {id:s, poses:null};
    renderedFrame = null; cache.clear();
    track.replaceChildren(); track.setAttribute('aria-label', 'Camera path loading');
    ctx.clearRect(0,0,256,256); delete canvas.dataset.frame;
    canvas.setAttribute('aria-label', 'Scene '+s+', no frame displayed');
    setSlider(0); counter.value = '- / '+count;
    status.textContent = 'Loading scene '+s+'...';
    for (const btn of document.querySelectorAll('[data-scene]')) btn.setAttribute('aria-pressed', String(btn.dataset.scene===s));
    $('query').replaceChildren(new Option('All labels',''),...labels[s].map(n=>new Option(n,n)));
    mask(); updateMode();
    fetch(dir()+'track.json?v=2').then(r=>{if(!r.ok) throw Error();return r.json()}).then(data=>{
      if (scene !== selected) return;
      if (!Array.isArray(data) || data.length !== count+2 || !data.every(pose =>
        Array.isArray(pose) && pose.length === 5 && pose.every(point =>
          Array.isArray(point) && point.length === 2 && point.every(Number.isFinite)))) throw Error();
      selected.poses = data; camera();
    }).catch(()=>{if(scene === selected) track.setAttribute('aria-label','Camera path unavailable');});
  }
  for (const btn of document.querySelectorAll('[data-scene]')) btn.onclick=()=>choose(btn.dataset.scene);
  slider.oninput=()=>{stop();setSlider(Number(slider.value));draw();};
  $('display').onchange=()=>{stop();updateMode();};
  $('query').onchange=updateMode; $('mask').onchange=mask;
  $('blend').oninput=()=>draw(); $('wipe').oninput=()=>draw();
  function wipe(e) {
    if ($('display').value!=='compare') return;
    const box=canvas.getBoundingClientRect();
    $('wipe').value=Math.max(0,Math.min(100,(e.clientX-box.left)*100/box.width));draw();
  }
  canvas.onpointerdown=e=>{if($('display').value==='compare'){canvas.setPointerCapture(e.pointerId);wipe(e);}};
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))wipe(e);};
  canvas.setAttribute('role','img');
  counter.setAttribute('aria-live','off'); // Playback updates this output up to 24 times a second.
  $('play').setAttribute('aria-controls','view frame');
  $('play').onclick=()=>{
    if (raf !== null) { stop(); return; }
    if (!pending && (renderedFrame === null || status.textContent)) draw();
    last=performance.now(); $('play').textContent='Pause'; raf=requestAnimationFrame(tick);
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  const walkthrough=document.querySelector('.walkthrough');
  walkthrough.addEventListener('toggle',()=>{if(!walkthrough.open) walkthrough.querySelector('video').pause();});
  const archive=$('archive-links');
  for(let i=1;i<=20;i++){
    const s=String(i).padStart(2,'0');
    if(s in labels)continue;
    const row=document.createElement('div');
    row.append('Scene '+s+' · ');
    for(const [text,file] of [['RGB','rendering'],['Labels','semantic']]){
      const a=document.createElement('a');a.href='assets/videos/scene-'+s+'-'+file+'.mp4';a.textContent=text;
      a.setAttribute('aria-label','Scene '+s+' '+text);row.append(a,' ');
    }
    archive.append(row);
  }
  choose('01');
})();

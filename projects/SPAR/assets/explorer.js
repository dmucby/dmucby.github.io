(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('view'), ctx = canvas.getContext('2d', {willReadFrequently: true});
  const seg = document.createElement('canvas');
  seg.width = seg.height = 256;
  const sc = seg.getContext('2d', {willReadFrequently: true});
  const colors = {Wall:[174,199,232], Floor:[152,223,138], Cabinet:[31,119,180], Window:[197,176,213], Otherfurn:[82,84,163]};
  const labels = {'01':['Cabinet','Window','Floor'], '17':['Window','Wall','Floor'], '20':['Otherfurn','Floor']};
  const keys = [0,29,59,89,119,149];
  let scene, poses, frame = 0, last = 0, raf = 0, revision = 0;
  const cache = new Map();
  const dir = () => 'assets/explorer/scene-' + scene + '/';
  function img(name) {
    const url = dir() + name + '.webp';
    if (!cache.has(url)) {
      const p = new Promise((resolve,reject) => {
        const im = new Image();
        im.onload = () => resolve(im);
        im.onerror = () => reject(new Error(url));
        im.src = url;
      });
      cache.set(url, p);
      if (cache.size > 5) cache.delete(cache.keys().next().value);
    }
    return cache.get(url);
  }
  function stop() {
    cancelAnimationFrame(raf); raf = 0; $('play').textContent = 'Play';
  }
  function tick(time) {
    const compare = $('display').value === 'compare';
    const step = compare ? 720 : 1000/24;
    if (time-last >= step) {
      const count = Math.floor((time-last)/step);
      last += count*step;
      frame = compare ? keys[(keys.indexOf(frame)+count)%6] : (frame+count)%150;
      draw();
    }
    raf = requestAnimationFrame(tick);
  }
  function mask() {
    for (const el of document.querySelectorAll('.input-pair span')) {
      el.style.backgroundImage = 'url("' + dir() + ($('mask').checked ? 'masks' : 'inputs') + '.webp")';
    }
  }
  function camera() {
    if (!poses) return;
    const poly = (points,color,width) => '<polyline fill="none" stroke="' + color + '" stroke-width="' + width + '" points="' + points.map(v=>v.join(',')).join(' ') + '"/>';
    const frustum = (points,color) => poly([points[1],points[2],points[3],points[4],points[1]],color,1.2) +
      points.slice(1).map(v=>poly([points[0],v],color,1)).join('');
    $('track').innerHTML = poly(poses.slice(2).map(v=>v[0]),'#667781',1.5) +
      frustum(poses[0],'#23739e') + frustum(poses[1],'#23739e') + frustum(poses[frame+2],'#c04a19');
  }
  function highlight(sx,sy,im,name) {
    sc.drawImage(im,sx,sy+768,256,256,0,0,256,256);
    const pixels = sc.getImageData(0,0,256,256).data;
    const dst = ctx.getImageData(0,0,256,256), rgb = dst.data, col = colors[name];
    for (let i=0;i<rgb.length;i+=4) {
      // Encoded paper videos contain near-palette colors, not logits.
      const match = (pixels[i]-col[0])**2 + (pixels[i+1]-col[1])**2 + (pixels[i+2]-col[2])**2 < 24**2;
      for (let c=0;c<3;c++) rgb[i+c] = match ? .35*rgb[i+c]+.65*col[c] : .35*rgb[i+c];
    }
    ctx.putImageData(dst,0,0);
  }
  async function draw() {
    const id = ++revision, mode = $('display').value, compare = mode === 'compare';
    const idx = keys.indexOf(frame), chunk = Math.floor(frame/15);
    $('frame').max = compare ? 5 : 149; $('frame').value = compare ? idx : frame;
    $('counter').value = compare ? (idx+1)+' / 6' : (frame+1)+' / 150';
    camera();
    try {
      const im = await img(compare ? 'targets' : 'frames-'+chunk);
      if (id !== revision) return;
      if (compare) {
        const x = Math.round(256*Number($('wipe').value)/100);
        ctx.drawImage(im,idx*256,256,256,256,0,0,256,256);
        if (x) ctx.drawImage(im,idx*256,0,x,256,0,0,x,256);
        if (x>0 && x<256) { ctx.fillStyle='white'; ctx.fillRect(x-1,0,2,256); }
      } else {
        const t = frame%15, sx = (t%5)*256, sy = Math.floor(t/5)*256;
        const label = $('query').value;
        ctx.drawImage(im,sx,sy,256,256,0,0,256,256);
        if (mode !== 'rgb' && label) highlight(sx,sy,im,label);
        else if (mode !== 'rgb') {
          ctx.globalAlpha = mode === 'semantic' ? 1 : Number($('blend').value)/100;
          ctx.drawImage(im,sx,sy+768,256,256,0,0,256,256);
          ctx.globalAlpha = 1;
        }
        if (raf && t >= 8 && chunk < 9) img('frames-'+(chunk+1)).catch(()=>{});
      }
      $('view-state').textContent = '';
      canvas.dataset.frame = String(frame);
    } catch {
      if (id === revision) { stop(); $('view-state').textContent='This view could not load. Reload or open an original clip below.'; }
    }
  }
  function updateMode() {
    const m=$('display').value, compare=m==='compare';
    if (compare) frame=keys.reduce((a,b)=>Math.abs(a-frame)<=Math.abs(b-frame)?a:b);
    $('blend-control').hidden=m!=='overlay'||Boolean($('query').value);
    $('wipe-control').hidden=!compare;
    $('query-control').hidden=m==='rgb'||compare;
    $('mode-note').textContent = compare ? 'Six matched target views. Drag across the image to compare WildRayZer (left) and SPAR (right).' :
      m==='rgb' ? 'Scrub 150 rendered frames along the estimated trajectory.' :
      'Preset highlights isolate colors in the published segmentation, not confidence scores or live text queries.';
    draw();
  }
  function choose(s) {
    stop(); scene=s; frame=0; poses=null; cache.clear();
    $('track').replaceChildren(); ctx.clearRect(0,0,256,256);
    for (const btn of document.querySelectorAll('[data-scene]')) btn.setAttribute('aria-pressed', String(btn.dataset.scene===s));
    $('query').replaceChildren(new Option('All labels',''),...labels[s].map(n=>new Option(n,n)));
    mask(); updateMode();
    fetch(dir()+'track.json').then(r=>{if(!r.ok) throw Error();return r.json()}).then(data=>{
      if(scene===s){poses=data;camera();}
    }).catch(()=>{if(scene===s) $('track').setAttribute('aria-label','Camera path unavailable');});
  }
  for (const btn of document.querySelectorAll('[data-scene]')) btn.onclick=()=>choose(btn.dataset.scene);
  $('frame').oninput=()=>{stop();frame=$('display').value==='compare'?keys[+$('frame').value]:+$('frame').value;draw();};
  $('display').onchange=()=>{stop();updateMode();};
  $('query').onchange=updateMode; $('mask').onchange=mask;
  $('blend').oninput=draw; $('wipe').oninput=draw;
  function wipe(e) {
    if ($('display').value!=='compare') return;
    const box=canvas.getBoundingClientRect();
    $('wipe').value=Math.max(0,Math.min(100,(e.clientX-box.left)*100/box.width));draw();
  }
  canvas.onpointerdown=e=>{if($('display').value==='compare'){canvas.setPointerCapture(e.pointerId);wipe(e);}};
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))wipe(e);};
  $('play').onclick=()=>{if(raf)stop();else{last=performance.now();$('play').textContent='Pause';raf=requestAnimationFrame(tick);}};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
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

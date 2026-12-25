(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const stage = $('stage'), ctx = stage.getContext('2d'), forest=$('forest');
  const fireworks = createFireworks(), comets=createComets();
  const winter = winterLights(ctx,forest);
  const galaxy = createGalaxy($('cloud'),wake);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const {min,max,hypot,exp} = Math;
  let width,height,frameId,last,time=0,amount=0,turn=0;
  let pointer=null, showing=false, wishing=false, paused=false;
  let photo=false, intro=0, autoShow=true, angle=.27, speed=0, zoom=1, goal=1;
  let skyStart=0, ambientIn=7;
  let starFade=1, dragging=false, pinch;
  const touches=new Map();

  function wake() {
    if(!frameId && !document.hidden) frameId=requestAnimationFrame(draw);
  }
  function resize() {
    width=stage.clientWidth; height=stage.clientHeight;
    if(!width || !height) return;
    const dpr=min(devicePixelRatio || 1,2.5,Math.sqrt(3300000/(width*height)));
    for(const canvas of [stage,$('cloud')]) {
      canvas.width=Math.round(width*dpr);
      canvas.height=Math.round(height*dpr);
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);
    winter.resize(width,height);
    wake();
  }
  function locate() { winter.locate(); wake(); }

  function draw(now) {
    frameId=0;
    const dt=last ? min(.18,(now-last)/1000) : 0;
    last=now;
    const slow=motion.matches;
    if (!paused) {
      time+=dt*(slow ? .64 : 1);
      intro=min(3.6,intro+dt);
      if(!touches.size) {
        angle+=dt*((slow ? .16 : .34)+speed);
        speed*=exp(-dt*3.15);
        turn*=exp(-dt*3.2);
      }
    }
    if (intro>=3.36 && autoShow) {
      autoShow=false;
      playShow();
    }
    if (!paused && !photo && !wishing && !amount && !slow && !fireworks.active) {
      ambientIn-=dt;
      if (ambientIn<=0) {
        fireworks.ambient(width,height);
        ambientIn=2.6+Math.random()*2.4;
      }
    }
    zoom+=(goal-zoom)*(1-exp(-dt*9));
    starFade=min(1,max(0,starFade+(photo?-1:1)*dt*1.54));
    amount=min(1,max(0,amount+(wishing?1:-1)*dt*(slow ? 2.1 : .86)));
    const progress=amount*amount*(3-2*amount);
    ctx.clearRect(0,0,width,height);
    if(starFade>0 || !photo) galaxy(ctx,width,height,time,angle,intro/3.6,zoom,starFade);
    if(starFade<1) winter.tree(time,pointer,(1-progress)*(1-starFade));
    comets(ctx,time-skyStart,width,height,(1-progress)*(.74+.26*starFade),slow,showing);
    if(progress>0) {
      ctx.fillStyle='rgba(2,4,4,'+(progress*.964)+')';
      ctx.fillRect(0,0,width,height);
      winter.heart(time,progress,turn);
    }
    winter.flurries(time);
    winter.sparks(dt);
    fireworks.draw(ctx,dt,width,height);
    if(showing && !fireworks.active) markShow(false);
    if(!paused || fireworks.active || winter.active || amount!==+wishing ||
       starFade!==+(!photo) || Math.abs(goal-zoom)>.001) wake();
  }
  function state(id,active,label) {
    const b=$(id);
    b.setAttribute('aria-pressed',String(active));
    b.setAttribute('aria-label',label);
    b.title=label;
  }
  function markShow(active) {
    showing=active;
    state('show',showing,showing?'停止烟花秀':'播放烟花秀');
  }
  function playShow() {
    ambientIn=2.35;
    fireworks.show(width,height);
    markShow(true);
  }
  function stopShow() {
    ambientIn=Infinity;
    fireworks.clear();
    markShow(false);
  }
  function markWish(active) {
    wishing=active; turn=0;
    state('heart',wishing,wishing?'回到圣诞树':'点亮爱心');
    wake();
  }
  function setScene(fir) {
    photo=fir;
    autoShow=false;
    markWish(false);
    document.body.classList.toggle('galaxy',!fir);
    stage.setAttribute('aria-label',fir?'雪夜冷杉，滑动洒落星光，轻点放烟花。':'旋转的绿金星河圣诞树。拖动旋转，轻点夜空放烟花。');
    state('scene',photo,photo?'切换到旋转星河':'切换到雪夜冷杉');
    wake();
  }
  $('scene').onclick=()=>setScene(!photo);
  $('replay').onclick=()=>{
    setScene(false);
    fireworks.clear(); markShow(false);
    paused=false; amount=0; intro=0; speed=0; angle=.27;
    goal=zoom=1; autoShow=true; skyStart=time; ambientIn=7; last=0;
    wake();
  };
  $('heart').onclick=()=>{ autoShow=false; markWish(!wishing); };
  $('show').onclick=()=>{
    autoShow=false;
    if(showing) stopShow();
    else playShow();
    wake();
  };

  let messageTimer;
  function message(text) {
    $('status').textContent=text;
    clearTimeout(messageTimer);
    messageTimer=setTimeout(()=>{ $('status').textContent=''; },2700);
  }
  const audio=$('sound');
  audio.volume=.68;
  audio.onplaying=()=>state('music',true,'暂停音乐');
  audio.onpause=()=>state('music',false,'播放音乐');
  $('music').onclick=async()=>{
    if(!audio.paused) {
      audio.pause();
      state('music',false,'播放音乐');
      return;
    }
    try { await audio.play(); }
    catch(error) {
      if(error.name!=='AbortError') message('音乐暂时无法播放，请再点一次');
    }
  };


  function gap() {
    const [a,b]=touches.values();
    return hypot(a.x-b.x,a.y-b.y);
  }
  function setZoom(value) {
    goal=min(1.065,max(.62,value));
    wake();
  }
  stage.addEventListener('pointerdown',e=>{
    if(e.button!==0) return;
    stage.setPointerCapture(e.pointerId);
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY,start:e.clientX,top:e.clientY,at:e.timeStamp});
    dragging=touches.size>1;
    speed=0;
    if(touches.size===2) pinch={distance:max(1,gap()),initial:goal};
    pointer={x:e.clientX,y:e.clientY};
    wake();
  });
  stage.addEventListener('pointermove',e=>{
    pointer={x:e.clientX,y:e.clientY};
    const touch=touches.get(e.pointerId);
    if(!touch) { wake(); return; }
    const dx=e.clientX-touch.x, elapsed=max(9,e.timeStamp-touch.at);
    touch.x=e.clientX; touch.y=e.clientY; touch.at=e.timeStamp;
    if(touches.size===2 && !photo && !wishing) setZoom(pinch.initial*gap()/pinch.distance);
    else if(dragging || hypot(touch.start-e.clientX,touch.top-e.clientY)>5) {
      dragging=true;
      if(wishing) turn=max(-1.5,min(1.5,(e.clientX-touch.start)*4/width));
      else if(!photo) {
        const delta=dx*5/min(width,height);
        angle+=delta;
        speed=max(-4,min(4,delta*1000/elapsed));
      }
      if(!motion.matches) winter.sprinkle(e.clientX,e.clientY);
    }
    wake();
  });
  function release(e) {
    const touch=touches.get(e.pointerId);
    if(touch && !dragging && e.type==='pointerup') {
      fireworks.burst(e.clientX,e.clientY,width,height);
    }
    if(touch && e.timeStamp-touch.at>95) speed=0;
    touches.delete(e.pointerId);
    pointer=null;
    wake();
  }
  for(const name of ['pointercancel','pointerup','lostpointercapture','pointerleave']) stage.addEventListener(name,release);
  stage.addEventListener('wheel',e=>{
    if(photo || wishing) return;
    e.preventDefault(); setZoom(goal*exp(-e.deltaY*.001));
  },{passive:false});
  addEventListener('keydown',e=>{
    if (e.repeat || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.code==='Space' && e.target.tagName!=='BUTTON') {
      e.preventDefault(); paused=!paused; last=0; wake();
    }
    if (e.key==='Escape') {
      autoShow=false; markWish(false); stopShow();
    }
    const action={m:'music',h:'heart',x:'show',i:'replay',t:'scene'}[e.key.toLowerCase()];
    if(action) $(action).click();
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden) { cancelAnimationFrame(frameId); frameId=0; touches.clear(); }
    else { last=0; wake(); }
  });
  forest.addEventListener('load',locate);
  addEventListener('resize',resize);
  resize();
  if(forest.complete && forest.naturalWidth) locate();
})();

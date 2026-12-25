(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const stage = $('stage'), ctx = stage.getContext('2d'), forest=$('forest');
  const fireworks = createFireworks();
  const winter = winterLights(ctx,forest);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const {min,max,hypot,exp} = Math;
  let width,height,frameId,last,time=0,amount=0,turn=0;
  let pointer=null, touch=null, showing=false, wishing=false, paused=false;

  function wake() {
    if(!frameId && !document.hidden) frameId=requestAnimationFrame(draw);
  }

  function resize() {
    width=stage.clientWidth;
    height=stage.clientHeight;
    if(!width || !height) return;
    const dpr=min(devicePixelRatio || 1,2.5,Math.sqrt(3300000/(width*height)));
    stage.width=Math.round(width*dpr);
    stage.height=Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    winter.resize(width,height);
    wake();
  }
  function locate() {
    winter.locate();
    wake();
  }

  function draw(now) {
    frameId=0;
    const dt=last ? min(.2,(now-last)/1000) : 0;
    last=now;
    if (!motion.matches && !paused) time+=dt;
    if (!touch && !motion.matches) turn*=exp(-dt*3.2);
    amount=motion.matches ? +wishing : min(1,max(0,amount + (wishing?1:-1)*dt*.86));
    const progress=amount*amount*(3-2*amount);
    ctx.clearRect(0,0,width,height);
    winter.tree(time,pointer,1-progress);
    if(progress>0) {
      ctx.fillStyle='rgba(3,4,4,'+(progress*.94)+')';
      ctx.fillRect(0,0,width,height);
      winter.heart(time,progress,turn);
    }
    winter.flurries(time);
    winter.sparks(dt);
    fireworks.draw(ctx,dt,width,height);
    if(showing && !fireworks.active) markShow(false);
    if((!motion.matches && !paused) || fireworks.active || winter.active || amount!==+wishing) wake();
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
  function markWish(active) {
    wishing=active;
    turn=0;
    state('heart',wishing,wishing?'变回圣诞树':'点亮爱心');
    wake();
  }
  $('heart').onclick=()=>markWish(!wishing);
  $('show').onclick=()=>{
    if(showing) fireworks.clear();
    else fireworks.show(width,height);
    markShow(!showing);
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

  stage.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0) return;
    stage.setPointerCapture(e.pointerId);
    touch={x:e.clientX,y:e.clientY,drag:false};
    pointer={x:touch.x,y:touch.y};
    wake();
  });
  stage.addEventListener('pointermove',e=>{
    if(!e.isPrimary) return;
    pointer={x:e.clientX,y:e.clientY};
    if(touch && (touch.drag || hypot(touch.x-e.clientX,touch.y-e.clientY)>6)) {
      touch.drag=true;
      if(wishing) turn=max(-1.5,min(1.5,(e.clientX-touch.x)*4/width));
      if(!motion.matches) winter.sprinkle(e.clientX,e.clientY);
    }
    wake();
  });
  function release(e) {
    if(!e.isPrimary) return;
    if(touch && !touch.drag && e.type==='pointerup') {
      fireworks.burst(e.clientX,e.clientY,width,height);
    }
    pointer=touch=null;
    wake();
  }
  for(const name of ['pointercancel','pointerup','lostpointercapture','pointerleave']) {
    stage.addEventListener(name,release);
  }

  addEventListener('keydown',e=>{
    if (e.repeat || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.code==='Space' && e.target.tagName!=='BUTTON') {
      e.preventDefault(); paused=!paused; last=0; wake();
    }
    if (e.key==='Escape') {
      markWish(false); fireworks.clear(); markShow(false);
    }
    const action={m:'music',h:'heart',x:'show'}[e.key.toLowerCase()];
    if(action) $(action).click();
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden) {
      cancelAnimationFrame(frameId); frameId=0;
    } else { last=0; wake(); }
  });
  forest.addEventListener('load',locate);
  if(motion.addEventListener) motion.addEventListener('change',wake);
  else motion.addListener(wake);
  addEventListener('resize',resize);
  resize();
  if(forest.complete && forest.naturalWidth) locate();
})();

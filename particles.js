(() => {
  'use strict';
  const {sin, cos, PI, random, min, max, sqrt, hypot} = Math;
  const tau = PI*2;
  const noise = () => random() - .5;

  // Build soft optical sprites once, then reuse them for snow, bulbs and sparks.
  function sprite(stops) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32,32,0,32,32,32);
    for (const [at,shade] of stops) g.addColorStop(at,shade);
    ctx.fillStyle = g;
    ctx.fillRect(0,0,64,64);
    return c;
  }
  const golden = sprite([[0,'#fffbde'],[.1,'#ffdb8eec'],[.25,'#ffb7597a'],[.58,'#ff97201e'],[1,'#ff982000']]);
  const blush = sprite([[0,'#fffaed'],[.15,'#ffbeb9'],[.41,'#ff607153'],[1,'#ff404400']]);
  const snowflake = sprite([[0,'#fff'],[.36,'#fffffff0'],[.63,'#fff8eb80'],[1,'#fffffe00']]);
  function shine(ctx,stamp,x,y,diameter,opacity) {
    ctx.globalAlpha = min(1,max(0,opacity));
    ctx.drawImage(stamp,x-diameter/2,y-diameter/2,diameter,diameter);
  }

  // Look up the warm highlights once per photograph. Normalized coordinates
  // keep each animated light pinned to the actual strand at every screen size.
  function findLights(image) {
    const w = image.naturalWidth, h = image.naturalHeight;
    const tall = w<h;
    const star = {u:tall ? .502 : .501,v:tall ? .211 : .195,phase:0,star:true};
    const lights = [star];
    if (!w || !h || location.protocol === 'file:') return lights;
    const sample = document.createElement('canvas');
    sample.width=w; sample.height=h;
    const g = sample.getContext('2d',{willReadFrequently:true});
    g.drawImage(image,0,0);
    const data = g.getImageData(0,0,w,h).data;
    const side = Math.round(h*.012);
    for(let y=Math.round(.238*h); y<h*(tall ? .781 : .842); y+=side) {
      const radius = Math.round((y - .105*h)*.434);
      for(let x=max(0,(w>>1)-radius); x<min(w,(w>>1)+radius); x+=side) {
        let peak=0, u=0, v=0;
        for(let j=y;j<y+side;j++) {
          for(let i=x;i<min(w,x+side);i++) {
            const k=(j*w+i)*4;
            if(data[k]<240 || data[k+1]<177) continue;
            const warmth = data[k]-data[k+2];
            if(warmth < 16) continue;
            const score = data[k+1] + .42*warmth;
            if(score>peak) { peak=score; u=i/w; v=j/h; }
          }
        }
        if(peak>226 && !lights.some(l=>hypot((u-l.u)*w,(v-l.v)*h)<side*.85)) {
          lights.push({u,v,phase:random()*tau,power:.58+random()*.52});
        }
      }
    }
    return lights;
  }

  function makeHeart() {
    // 3D cross-sections of the two lobes. Place extra sparks at the edge.
    return Array.from({length:6200},(_,i)=>{
      const t = tau*random(), s=sin(t), a=random()*tau;
      const rim = i%3===0;
      const k = rim ? .985 + .035*noise() : sqrt(1-random()**1.44);
      const x = s*s*s*k + .028*noise();
      const y = -(13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t))*k/16 - .118;
      const z = sqrt(1-min(1,k*k))*.43*sin(a) + .025*noise();
      return {x,y,z,phase:a,source:random(),size:.4+random()**4*1.3,rose:random()<.26,rim};
    });
  }

  window.winterLights = function winterLights(ctx,image) {
    let lights=[], w, h, unit, points, snow=[];
    const trail=[];
    const drops = Array.from({length:340},()=>({
      x:random(), y:random(), z:random()**1.9, phase:random()*tau
    }));

    function resize(width,height) {
      w=width; h=height; unit=min(h,w*1.65)/850;
      const bounds=image.getBoundingClientRect();
      snow=drops.slice(0,max(88,min(340,w*h/4700)));
      for (const l of lights) {
        l.x=bounds.left + bounds.width*l.u;
        l.y=bounds.top + bounds.height*l.v;
      }
    }
    function locate() {
      lights=findLights(image);
      resize(w,h);
    }
    function tree(t,pointer,intensity) {
      ctx.save();
      ctx.globalCompositeOperation='lighter';
      for(const l of lights) {
        const {x,y,phase,star}=l;
        if(x<-20||x>w+20) continue;
        const distance=pointer ? hypot(x-pointer.x,y-pointer.y) : Infinity;
        const lift=max(0,1-distance/(95*unit));
        const wave=(1+sin(phase*4.7+t*(1.47+.22*phase)))*.5;
        const strength=star ? .52+.23*wave : (.07+.61*wave**3)*l.power;
        const size=(star ? 115 : 19+15*wave)*unit;
        shine(ctx,golden,x,y,size*(1+lift),intensity*(strength+lift*.84));
        if(star || wave>.941 || lift>.27) {
          const flash=star ? .39+.37*wave**2 : .53*wave**20;
          const len=(star ? 32 : 5+4*wave)*unit;
          ctx.globalAlpha=min(1,(flash+lift*.47)*intensity);
          ctx.fillStyle='#ffefba';
          ctx.beginPath();
          ctx.moveTo(x-len,y); ctx.lineTo(x-len*.1,y-len*.08);
          ctx.lineTo(x,y-len*1.27); ctx.lineTo(x+len*.1,y-len*.08);
          ctx.lineTo(x+len,y); ctx.lineTo(x+len*.1,y+len*.08);
          ctx.lineTo(x,y+len*1.27); ctx.lineTo(x-len*.1,y+len*.08);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    function heart(t,progress,turn) {
      points ||= makeHeart();
      const rotation=turn+.135*sin(.92*t);
      const c=cos(rotation), s=sin(rotation);
      const R=min(.41*w,.307*h)*(1+.019*sin(3*t)+.008*sin(6*t));
      const swirl=sin(PI*progress);
      ctx.save();
      ctx.globalCompositeOperation='lighter';
      for(const p of points) {
        const start=lights[Math.floor(p.source*lights.length)];
        const tx=start ? start.x : w/2, ty=start ? start.y : h/2;
        const z = p.z*c-p.x*s;
        const perspective=1/(1-z*.23);
        const X=R*(p.x*c+p.z*s)*perspective;
        const Y=R*p.y*perspective;
        const x=tx+(w/2+X-tx)*progress + swirl*R*.55*cos(p.phase+progress*3.6);
        const y=ty+(h*.482+Y-ty)*progress + swirl*R*.62*sin(p.phase*2.1+progress*4);
        const pulse = .57+.43*sin(t*(1.2+p.phase*.32)+p.phase*7.2);
        const alpha=min(1,progress*3)*(.35+.65*pulse)*(.78+z*.32);
        const d=(p.size+.65)*max(.8,unit)*perspective;
        if(p.size>1.1 || p.rim) {
          shine(ctx,p.rose ? blush : golden,x,y,d*4.8,alpha);
        } else {
          ctx.fillStyle=p.rose ? '#ffa9a3' : '#ffe6b2';
          ctx.globalAlpha=alpha;
          ctx.fillRect(x,y,d*.8,d*.8);
        }
      }
      ctx.restore();
    }

    function flurries(t) {
      ctx.save();
      for(const p of snow) {
        const k=p.z, size=(1.7+8.7*k*k)*max(.69,unit);
        const y=(p.y*(h+24)+t*(18+49*k)*max(.68,unit))%(h+24)-12;
        const x=(p.x*w+27+sin(t*.67+p.phase)*(10+14*k)+t*(6+9*k))%(w+36)-18;
        shine(ctx,snowflake,x,y,size,(.52-.33*k*k)*(.77+.23*sin(p.phase+t*1.45)));
      }
      ctx.restore();
    }

    function sprinkle(x,y) {
      for (let i=0;i<5;i++) {
        if(trail.length>155) trail.shift();
        trail.push({x,y,dx:noise()*82,dy:-random()*51,life:.51+random()*.61,r:4+random()*9});
      }
    }
    function sparks(dt) {
      ctx.save();
      ctx.globalCompositeOperation='lighter';
      for(let i=trail.length-1;i>=0;i--) {
        const p=trail[i];
        p.life-=dt;
        if(p.life<=0) { trail.splice(i,1);continue; }
        p.dy+=148*dt;
        p.x+=p.dx*dt; p.y+=p.dy*dt;
        shine(ctx,golden,p.x,p.y,p.r*p.life,p.life);
      }
      ctx.restore();
    }
    return {resize, locate, tree, heart, flurries, sprinkle, sparks, get active(){return trail.length>0;}};
  };
})();

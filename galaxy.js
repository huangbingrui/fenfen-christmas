/* Each light starts with a cylindrical coordinate. Three separate populations
   orbit the tree, the low spiral disk and the sky at different depths. */
(() => {
  'use strict';
  const { sin,cos,min,max,PI,sqrt }=Math;
  const tau=2*PI;
  const clamp=x=>min(1,max(0,x));
  const smooth=x=>clamp(x)**2*(3-2*clamp(x));
  function seedCloud() {
    let seed=25122026;
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const normal=()=>random()+random()+random()-1.5;
    const out=[];
    const cream=[1,.85,.48], teal=[.22,.67,.425], gold=[1,.62,.26];
    const green=[.125,.47,.28], rose=[1,.49,.31], white=[.98,1,.89];
    function dot(r,y,angle,kind,color,power,size) {
      out.push(r,y,angle,kind,color[0]*power,color[1]*power,color[2]*power,size,random()*tau);
    }
    // Down-curving evergreen sprays, interspersed with sparse luminous ornaments.
    for(let i=0;i<24000;i++) {
      const p=random()**.67;
      const angle=random()*tau;
      const shell=.81+.22*random();
      const y=p*(.987+.013*sin(9*angle+p*5));
      const branch=.94+.045*sin(20*angle-p*13)+.045*sin(49*y+angle*2.3);
      const r=.427*y**.93*shell*branch;
      const hue=random();
      dot(r,y,angle,0,hue<.69?green:hue<.89?teal:cream,.18+random()*.63,.8+random()*1.65);
      if(i%23===0) {
        const tint=random(), c=tint<.36?white:tint<.62?rose:tint<.81?cream:teal;
        const size=6+16*random()**2;
        dot(r*1.09,y,angle,2,c,.75+random()*.78,size);
      }
    }
    // A wide band of stardust with uneven edges. No opaque cone underneath.
    for(let i=0;i<20200;i++) {
      const y=random()**.79;
      const twitch=normal();
      const angle=y*tau*3.56+.68+normal()*.047;
      const p=y+.046*twitch*(.46+y);
      const r=(.022+.425*y**.96)*(1+.066*normal())*(1-Math.exp(-y*70));
      const hue=random();
      dot(r,p,angle,1,hue<.31?cream:hue<.58?white:hue<.91?teal:gold,.31+.62*random(),.96+1.54*random());
      if(i%6===0) dot(r,p,angle,2,cream,.27,6+random()*9);
    }
    // Floor has four winding arms, with a low, irregular outer halo.
    for(let i=0;i<34300;i++) {
      const r=.028+random()**.89*2.04;
      const angle=i%4*PI/2 + Math.log(.34+r)*3.83 + normal()*(i%3===1?4:.60);
      const y=1.02 + normal()*(.043+r*.109);
      const v=random();
      const hue=v<.36?gold:v<.65?teal:v<.89?cream:white;
      dot(r,y,angle,3,hue,.18+random()*.7, .72+2.35*random()**2);
      if(i%27===0) dot(r,y,angle,4,hue,.52,6+13*random());
    }
    for(let i=0;i<1820;i++) {
      const c=random()<.41?teal:cream;
      dot(random()*2-1,random(),random()*tau,5,c,.21+random()*.73,1.1+3.1*random()**2);
      if(i%8===0) dot(random()*2-1,random(),random()*tau,6,c,.12+random()*.36,8+48*random()**5);
    }
    return new Float32Array(out);
  }

  const vs=`
    precision highp float;
    attribute vec4 site, color;
    attribute float phase;
    uniform vec4 box;
    uniform float time, angle, build, factor;
    varying vec3 light;
    varying float kind;
    void main() {
      float r=site.x, y=site.y, a=site.z;
      kind=site.w;
      float blink=.79+.21*sin(phase*5.+time*(1.3+.31*phase));
      float size=color.w, alpha=blink;
      vec2 screen;
      if(kind>=5.) {
        float depth=.4+.6*fract(phase);
        screen=vec2(r + .028*sin(time*.52+a),fract(y + time*.032*depth)*2.-1.);
        alpha*=.82+.38*sin(time*1.54+a);
      } else {
        float depth;
        if(kind>=3.) {
          float open=smoothstep(0.,.36,build);
          r*=.34+.66*open;
          a+=angle*.25+time*.11+2.1*(1.-open);
          depth=sin(a)*r;
          y+=depth*.245+.012*sin(a*5.+time*1.4+phase);
          alpha*=(.22+.78*open)*(.58+.36*smoothstep(.2,.95,r));
          if(abs(cos(a)*r)<.37*y && y<1. && depth<0.) alpha*=.18;
        } else {
          float arrival=(1.-site.y)*.59+.036*fract(phase);
          float p=smoothstep(.035+arrival,.265+arrival,build);
          if (p<.002) {gl_Position=vec4(3.,3.,0.,1.);gl_PointSize=1.;light=vec3(0.);return;}
          float lift=1.-p;
          a+=angle+lift*(4.3+phase*.56);
          r+=lift*(.67+.21*sin(phase*3.));
          depth=sin(a)*r;
          y+=lift*(1.-y)+.075*sin(phase)*lift+.062*depth;
          float nearSide=smoothstep(-.47,.42,sin(a));
          float rush=sin(p*3.14159);
          alpha*=p*(.135+.98*nearSide+1.32*rush);
          if(kind==2.) alpha*=.55+1.32*pow(blink,7.);
          if(kind==1.) alpha*=(.75+.51*pow(.5+.5*cos(36.*y+time*3.3),6.))*(.67+.44*abs(sin(a)));
          size*=1.+.42*rush;
        }
        float project=1./(1.-.165*depth);
        screen=vec2(r*cos(a)*project*box.x,box.z + y*box.y);
        size*=project;
      }
      gl_Position=vec4(screen.x,-screen.y,0.,1.);
      float extent=size*factor;
      gl_PointSize=max(1.35,extent);
      light=color.rgb*alpha*min(1.,extent/1.35);
    }`;
  const fs=`
    precision mediump float;
    varying vec3 light;
    varying float kind;
    void main(){
      vec2 p=gl_PointCoord*2.-1.;
      float r=dot(p,p);
      float g=max(0.,1.-r);
      float f=g*g;
      if(kind==2. || kind==4.) {
        f=2.1*exp(-46.*r)+.50*exp(-9.*r)+.12*g*g;
        if(kind==2.) f+=.08*g*(exp(-abs(p.x)*23.)+exp(-abs(p.y)*23.));
      } else if(kind==6.) {
        f=.39*g*g;
      } else {
        f*=1.35;
      }
      gl_FragColor=vec4(light*f,1.);
    }`;

  function webgl(gl,cloud) {
    const program=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]) {
      const shader=gl.createShader(type);
      gl.shaderSource(shader,src);
      gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,cloud,gl.STATIC_DRAW);
    for(const [key,num,offset] of [['site',4,0],['color',4,16],['phase',1,32]]) {
      const loc=gl.getAttribLocation(program,key);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc,num,gl.FLOAT,false,36,offset);
    }
    const u={};
    for(const key of ['box','angle','time','build','factor']) u[key]=gl.getUniformLocation(program,key);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE);
    return (w,h,sx,sy,top,t,angle,p,unit)=>{
      gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform4f(u.box,2*sx/w,2*sy/h,top/h*2-1,0);
      gl.uniform1f(u.time,t);
      gl.uniform1f(u.angle,angle);
      gl.uniform1f(u.build,p);
      gl.uniform1f(u.factor,unit*gl.drawingBufferWidth/w);
      gl.drawArrays(gl.POINTS,0,cloud.length/9);
    };
  }

  // Canvas rendering uses a lighter sample of exactly the same cloud.
  function software(canvas,data) {
    const ctx=canvas.getContext('2d',{alpha:false});
    const colors=['#9fffd0','#fff0a9','#ffb796','#ffffeb'];
    const stamps=colors.map(color=>{
      const sprite=document.createElement('canvas');
      sprite.width=sprite.height=48;
      const s=sprite.getContext('2d');
      const falloff=s.createRadialGradient(24,24,0,24,24,24);
      falloff.addColorStop(0,color);
      falloff.addColorStop(.23,color+'99');
      falloff.addColorStop(.58,color+'36');
      falloff.addColorStop(1,color+'00');
      s.fillStyle=falloff;
      s.fillRect(0,0,48,48);
      return sprite;
    });
    return (w,h,sx,sy,top,t,angle,p,unit)=>{
      const dpr=canvas.width/w;
      ctx.setTransform(dpr,0,0,dpr,0,0);
      ctx.globalAlpha=1;
      ctx.globalCompositeOperation='source-over';
      ctx.fillStyle='#000';
      ctx.fillRect(0,0,w,h);
      ctx.globalCompositeOperation='lighter';
      for(let i=0; i<data.length; i+=27) {
        let r=data[i], y=data[i+1], a=data[i+2], kind=data[i+3];
        const ph=data[i+8];
        let alpha=.77+.22*sin(t*2.3+ph), x;
        if(kind>=5) {
          x=(r+1)*w/2;
          y=((y+t*.026)%1)*h;
        } else {
          if(kind>=3) {
            const open=smooth(p/.36);
            r*=.34+.66*open;
            a+=angle*.25+t*.11+2.1*(1-open);
            y+=sin(a)*r*.245;
            alpha*=.24+.76*open;
          } else {
            const rise=smooth((p-.035-(1-y)*.59-(ph%1)*.036)/.23);
            if(!rise) continue;
            a+=angle+(1-rise)*(4.3+ph*.56);
            r+=(1-rise)*(.67+.21*sin(ph*3));
            y+=(1-rise)*(1-y)+.062*sin(a)*r;
            alpha*=rise*(.16+smooth(sin(a)+.47));
          }
          x=w*.5+cos(a)*r*sx/(1-.165*sin(a)*r);
          y=top+y*sy;
        }
        if(x<0 || x>w || y<0 || y>h) continue;
        const size=max(.75,unit*data[i+7]*(kind===2||kind===4 ? .29 : .85));
        const hue=data[i+4]<data[i+5] ? 0 : data[i+6]>.75*data[i+4] ? 3 : data[i+5]<.7*data[i+4] ? 2 : 1;
        ctx.globalAlpha=min(1,max(data[i+4],data[i+5])*alpha);
        if(size>2.3 || kind===6) {
          const diameter=kind===6 ? size : size*2.9;
          ctx.drawImage(stamps[hue],x-diameter/2,y-diameter/2,diameter,diameter);
        } else {
          ctx.fillStyle=colors[hue];
          ctx.fillRect(x-size/2,y-size/2,size,size);
        }
      }
    };
  }

  function crown(ctx,x,y,r,t,p) {
    const shine=smooth((p-.71)/.17);
    if(!shine) return;
    const flare=sin(shine*PI);
    r*=shine*(1+.27*flare+.027*sin(3.*t));
    ctx.save();
    ctx.translate(x,y);
    ctx.globalCompositeOperation='lighter';
    const g=ctx.createRadialGradient(0,0,0,0,0,3.4*r);
    g.addColorStop(0,'#fffeda');g.addColorStop(.18,'#ffdf78a8');
    g.addColorStop(.48,'#ffba4730');g.addColorStop(1,'#ff993500');
    ctx.fillStyle=g;
    ctx.fillRect(-4*r,-4*r,8*r,8*r);
    ctx.fillStyle='#fff5b1';
    for(let i=0;i<10;i++) {
      const a=i*PI/5+t*.08;
      ctx.save();ctx.rotate(a);
      const ray=ctx.createLinearGradient(0,0,r*3.2,0);
      ray.addColorStop(0,'#fff6ad48');ray.addColorStop(1,'#ffdf8400');
      ctx.fillStyle=ray;ctx.beginPath();ctx.moveTo(0,-.087*r);
      ctx.lineTo(2.35*r,0);ctx.lineTo(0,.087*r);ctx.fill();ctx.restore();
    }
    ctx.fillStyle='#fff8b9';
    ctx.beginPath();
    for(let i=0;i<10;i++) {
      const radius=i%2===0?r:r*.48;
      ctx.lineTo(radius*sin(i*PI/5),-radius*cos(i*PI/5));
    }
    ctx.closePath();
    ctx.shadowColor='#ffda6b';ctx.shadowBlur=r*.53;
    ctx.fill();
    ctx.shadowBlur=0;
    if(p<1) {
      const u=(p-.71)/.29;
      ctx.globalAlpha=(1-u)*.9;
      for(let i=0;i<126;i++) {
        const a=tau*i/126, d=r*(1+(1-(1-u)**3)*(1+5*(sin(i*8.2)+1)/2));
        ctx.fillRect(d*cos(a),d*sin(a)+u*u*r*2,r*.052,r*.052);
      }
    }
    ctx.restore();
  }
  window.createGalaxy=(element,redraw)=>{
    const cloud=seedCloud();
    const gl=element.getContext('webgl',{alpha:false,depth:false,antialias:false,stencil:false});
    let paint;
    function init(){
      if(!gl) { paint=software(element,cloud); return; }
      try { paint=webgl(gl,cloud); }
      catch(e) {
        console.warn('Using canvas renderer',e);
        const replacement=element.cloneNode();
        element.replaceWith(replacement);
        element=replacement;
        paint=software(element,cloud);
      }
    }
    init();
    element.addEventListener('webglcontextlost',e=>e.preventDefault());
    element.addEventListener('webglcontextrestored',()=>{init();redraw();});
    return (ctx,w,h,t,angle,progress,zoom,visibility)=>{
      const tall=w/h<1.25;
      const sy=(tall ? .534 : .616)*h*zoom;
      const sx=min(.958*w*zoom,sy*.91);
      const top=(tall ? .778 : .765)*h-sy;
      const unit=min(1.55,max(.62,sqrt(sx*sy)/465));
      paint(w,h,sx,sy,top,t,angle,progress,unit);
      ctx.save();
      ctx.globalAlpha=visibility;
      crown(ctx,w/2,top-sy*.064,sy*.078,t,progress);
      ctx.restore();
    };
  };
})();

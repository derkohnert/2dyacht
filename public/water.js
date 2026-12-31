// The same depth field drives the two water renderers and the boat physics.
function makeDepthField(level){
  const layer=document.createElement('canvas');
  layer.width=241;layer.height=151;
  const c=layer.getContext('2d'),image=c.createImageData(241,151);
  const phase=(level.course??level.n)*1.71;
  const [north,south]=level.shores.map(bank=>bank.points);
  const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
  for(let i=0;i<=240;i++){
    const x=i*4,k=Math.round(i/2);
    const center=(north[k][1]+south[k][1])/2+19*Math.sin(x*.021+phase);
    for(let j=0;j<=150;j++){
      const y=j*4;
      let clearance=Math.min(y-north[k][1],south[k][1]-y);
      if(clearance<42)continue;
      for(let m=Math.max(0,k-12);m<=Math.min(120,k+12);m++){
        const dy=Math.max(0,Math.min(y-north[m][1],south[m][1]-y));
        clearance=Math.min(clearance,Math.hypot(x-m*8,dy));
      }
      for(const [u,v] of level.docks)clearance=Math.min(clearance,Math.hypot(x-u,y-v)-45);
      if(level.sluice)clearance=Math.min(clearance,Math.abs(x-480)-120);
      const band=Math.sin(x*.012+y*.006+phase)+.35*Math.cos(x*.023-y*.018);
      const depth=smooth((clearance-42)/49)*smooth((145-Math.abs(y-center))/85)*smooth((band+.72)/1.1);
      const p=4*(j*241+i);
      image.data.set([6,48,88,Math.round(depth*255)],p);
    }
  }
  c.putImageData(image,0,0);
  return {layer,at(x,y){
    const u=Math.max(0,Math.min(239.999,x/4)),v=Math.max(0,Math.min(149.999,y/4));
    const i=Math.floor(u),j=Math.floor(v),p=4*(j*241+i)+3;
    const row=q=>image.data[q]*(1-u+i)+image.data[q+4]*(u-i);
    return (row(p)*(1-v+j)+row(p+964)*(v-j))/255;
  }};
}

// Canvas fallback for devices without WebGL. Sample in world space even with a rotated camera.
let swellCanvas;
function drawSwell(c,field,view,quality){
  const width=[168,136,104,88,72][quality]??104;
  const height=Math.round(width*view.height/view.width);
  if(!swellCanvas||swellCanvas.width!==width||swellCanvas.height!==height){
    const layer=document.createElement('canvas');
    layer.width=width;layer.height=height;
    const paint=layer.getContext('2d');
    swellCanvas={layer,width,height,paint,row:new Float32Array(width),image:paint.createImageData(width,height)};
  }
  const {layer,paint,image,row}=swellCanvas;
  const dx=view.width/width,dy=view.height/height,bed={},wave={};
  for(let j=0;j<height;j++){
    const y=view.y+(j+.5)*dy;
    let last=field.height(view.x-.5*dx,y);
    for(let i=0;i<width;i++){
      const x=view.x+(i+.5)*dx;
      const h=field.height(x,y,field.terrain(x,y,bed));
      const sx=(h-last)/dx,sy=j?(h-row[i])/dy:0;
      const shade=h*.062-sx*.74-sy*.52,p=(j*width+i)*4;
      const surf=bed.distance<35?field.breaker(x,y,bed,wave).foam:0;
      const foam=Math.min(1,surf+Math.max(0,Math.sqrt(sx*sx+sy*sy)-Ocean.tuning.breakSlope)*Math.max(0,h));
      const shallow=1-bed.depth,sand=shallow**5;
      const ripple=shallow*(9*Math.cos(x*.17+y*.12+h)+6*Math.sin(x*.29-y*.23+field.clock));
      const light=shade*90+ripple;
      image.data[p]=(10+shallow*9+sand*122+light)*(1-foam)+239*foam;
      image.data[p+1]=(75+shallow*108+sand*25+light)*(1-foam)+255*foam;
      image.data[p+2]=(126+shallow*58-sand*31+light)*(1-foam)+252*foam;
      image.data[p+3]=Math.min(246,152+shallow*46+Math.abs(shade)*90+foam*55);
      row[i]=last=h;
    }
  }
  paint.putImageData(image,0,0);
  c.drawImage(layer,view.x,view.y,view.width,view.height);
}

// Only the water pass uses WebGL. The game canvas keeps its 2D context.
function makeWaterRenderer(width,height,onLoss){
  const surface=document.createElement('canvas');
  surface.width=Math.round(width*.75);surface.height=Math.round(height*.75);
  const gl=surface.getContext('webgl2',{alpha:true,antialias:false,depth:false,stencil:false});
  if(!gl)throw Error('WebGL 2 nicht verfügbar');
  surface.addEventListener('webglcontextlost',onLoss);
  const program=gl.createProgram();
  function compile(type,source){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  compile(gl.VERTEX_SHADER,`#version 300 es
    out vec2 uv;
    void main(){
      vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      uv=vec2(p.x,1.-p.y);
      gl_Position=vec4(2.*p-1.,0.,1.);
    }`);
  compile(gl.FRAGMENT_SHADER,`#version 300 es
    precision highp float;
    in vec2 uv;
    out vec4 color;
    uniform sampler2D noiseMap,field;
    uniform vec4 viewport;
    uniform float t,overlay;
    ${Ocean.shader.replaceAll('texture2D(','texture(')}
    ${Ocean.seabed}
    void main(){
      vec3 map=overlay>.5?vec3(128./255.,128./255.,0.):texture(field,uv).rgb;
      vec2 flow=(map.rg*255.-128.)/127.;
      vec2 pixel=viewport.xy+uv*viewport.zw;
      float depth;
      vec4 water=oceanSample(pixel,max(length(dFdx(pixel)),length(dFdy(pixel))),depth);
      vec2 p=pixel-8.*flow*sin(t*.72);
      vec2 a=texture(noiseMap,p*vec2(.00033,.00085)+t*vec2(.003,-.002)).rg-.5;
      vec2 b=texture(noiseMap,p*vec2(.00072,.0016)+a*.004+t*vec2(-.005,.004)).rg-.5;
      vec2 ripple=a*.68+b*.32;
      vec2 slope=water.yz;
      float light=dot(slope,vec2(-.83,-.55))+.052*water.x;
      float foam=smoothstep(.13,.96,water.w*(.66+.85*ripple.x+.63*ripple.y));
      float glint=smoothstep(.17,.65,light+.19*ripple.x);
      float shade=clamp(.19+light*.58+ripple.y*.14,.0,.65);
      vec3 sea=vec3(.024,.225,.408);
      if(depth<.99){
        vec2 bed=pixel-slope*(4.+depth*8.)+ripple*1.35;
        float patchNoise=texture(noiseMap,bed*.00034).r;
        float grain=texture(noiseMap,bed*.0017).g;
        sea=seabedColor(sea,bed,depth,depth,grain,patchNoise);
      }
      sea=mix(sea,vec3(.28,.71,.64),smoothstep(.02,.94,map.b)*.65);
      sea+=vec3(.39,.75,.77)*(shade-.16)+glint*.11;
      sea+=vec3(.08,.27,.25)*smoothstep(.5,8.,water.x);
      sea=mix(sea,vec3(.87,.99,.97),foam);
      float alpha=mix(1.,clamp(.62+.27*(1.-depth)+abs(light)*.37+foam*.55,.14,1.),overlay);
      color=vec4(sea*alpha,alpha);
    }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const loc=name=>gl.getUniformLocation(program,name);
  const locations={};
  for(const name of ['t','viewport','overlay','surf','wakeBounds','bands','dispersion','wakePath','vessel','pressure','hullSize','chartRect'])locations[name]=loc(name);
  function texture(unit,name,wrap){
    gl.activeTexture(gl.TEXTURE0+unit);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.uniform1i(loc(name),unit);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,wrap);
  }
  texture(0,'noiseMap',gl.REPEAT);
  const noise=new Uint8Array(256*256*2);
  for(let i=0;i<noise.length;i++)noise[i]=Math.random()*256;
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,256,256,0,gl.RG,gl.UNSIGNED_BYTE,noise);
  texture(1,'field',gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([128,128,0,255]));
  texture(2,'bathymetry',gl.CLAMP_TO_EDGE);
  texture(3,'coastMap',gl.CLAMP_TO_EDGE);
  let lastField,tileVersion;
  let lastRoute;
  function uploadField(level,route){
    // RG stores flow direction and strength. Blue stores distance to the beach.
    const map=document.createElement('canvas');
    map.width=width/2;map.height=height/2;
    const c=map.getContext('2d');
    c.scale(.5,.5);c.fillStyle='rgb(128,128,0)';c.fillRect(0,0,width,height);
    if(level.currents)for(let i=0;i<route.length;i+=3){
      const p=route[i],a=route[Math.max(0,i-5)],b=route[Math.min(route.length-1,i+5)];
      const k=level.currents*127/Math.max(1,Math.hypot(b.x-a.x,b.y-a.y));
      const gradient=c.createRadialGradient(p.x,p.y,0,p.x,p.y,93);
      const rgb='rgba('+Math.round(128+k*(b.x-a.x))+','+Math.round(128+k*(b.y-a.y))+',0,';
      gradient.addColorStop(0,rgb+'.7)');gradient.addColorStop(1,rgb+'0)');
      c.fillStyle=gradient;c.fillRect(p.x-93,p.y-93,186,186);
    }
    c.globalCompositeOperation='lighter';
    for(const bank of level.shores){
      for(const [x,y] of bank.points){
        const profile=shoreProfile(level,bank.edge,x);
        const radius=profile.shelf*1.35;
        const gradient=c.createRadialGradient(x,y,0,x,y,radius);
        gradient.addColorStop(0,profile.rocky?'#0000ff34':'#0000ff49');
        gradient.addColorStop(.35,'#0000ff24');
        gradient.addColorStop(1,'#0000ff00');
        c.fillStyle=gradient;
        c.fillRect(x-radius,y-radius,radius*2,radius*2);
      }
    }
    gl.activeTexture(gl.TEXTURE1);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,map);
    lastRoute=route;
  }
  return (ctx,level,route,ship,field,view,quality=1,overlay=false)=>{
    if(gl.isContextLost())throw Error('WebGL-Kontext verloren');
    const targetWidth=Math.round(width*.75*quality),targetHeight=Math.round(height*.75*quality);
    if(surface.width!==targetWidth||surface.height!==targetHeight){
      surface.width=targetWidth;surface.height=targetHeight;
      gl.viewport(0,0,targetWidth,targetHeight);
    }
    if(!overlay&&lastRoute!==route)uploadField(level,route);
    const {x,y,width:w,height:h}=view;
    field.tile(x+w/2,y+h/2,Math.max(w,h));
    if(lastField!==field||tileVersion!==field.version){
      gl.activeTexture(gl.TEXTURE2);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,Ocean.cells,Ocean.cells,0,gl.RG,gl.UNSIGNED_BYTE,field.chart);
      gl.activeTexture(gl.TEXTURE3);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,Ocean.cells,Ocean.cells,0,gl.RGBA,gl.UNSIGNED_BYTE,field.coastChart);
      tileVersion=field.version;lastField=field;
    }
    gl.uniform1f(locations.t,field.clock);
    gl.uniform1f(locations.overlay,overlay?1:0);
    gl.uniform4f(locations.viewport,x,y,w,h);
    gl.uniform4fv(locations.chartRect,field.bounds);
    gl.uniform4fv(locations.surf,field.surf);
    gl.uniform4fv(locations.wakeBounds,field.wakeBounds);
    gl.uniform4fv(locations.bands,field.spectrum);
    gl.uniform4fv(locations.dispersion,field.dispersion);
    gl.uniform4fv(locations.wakePath,field.track);
    gl.uniform4fv(locations.vessel,field.vessel);
    gl.uniform4fv(locations.pressure,field.pressure);
    gl.uniform4f(locations.hullSize,field.profile.length,field.profile.beam,Ocean.tuning.breakSlope,ship.waterImpact??0);
    gl.drawArrays(gl.TRIANGLES,0,3);
    ctx.drawImage(surface,x,y,w,h);
  };
}

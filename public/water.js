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

const swellSpacing=99;
function swellLine(x,t){
  return t*8.5-x*.24+10*Math.sin(x*.018+t*.23)+4*Math.cos(x*.035-t*.28);
}

function drawSwell(c,depth,t,strength,night){
  const offset=(t*8.5)%swellSpacing;
  c.save();
  c.lineJoin='round';
  for(let row=-1;row<=9;row++){
    const crest=[];
    let visible=false;
    for(let x=0;x<=960;x+=4){
      const y=row*swellSpacing+offset+swellLine(x,t)-t*8.5;
      const height=depth.at(x,y)*strength;
      if(height>.02)visible=true;
      const curl=.64+.24*Math.cos(x*.043+y*.013)+.12*Math.sin(x*.19-t*.46);
      crest.push({x,y,height,curl});
    }
    if(!visible)continue;
    // Broad shaded face, a translucent lip and a broken cap of foam.
    for(const [top,bottom,color] of [[-12,22,'#073b5b28'],[-12,14,'#06345244'],
      [-14,-3,'#4fc3cb59'],[-15,-8,'#a5e9df87'],[-15,-11,'#e1fff4ce']]){
      c.fillStyle=color;
      c.globalAlpha=night?.61:1;
      let start=0;
      while(start<crest.length){
        while(start<crest.length&&crest[start].height<=.02)start++;
        if(start===crest.length)break;
        let end=start;
        c.beginPath();
        while(end<crest.length&&crest[end].height>.02){
          const p=crest[end++];
          c.lineTo(p.x,p.y+top*p.height*p.curl);
        }
        for(let i=end-1;i>=start;i--){
          const p=crest[i];
          c.lineTo(p.x,p.y+bottom*p.height*p.curl);
        }
        c.closePath();c.fill();
        start=end;
      }
    }
  }
  c.restore();
}

// Only the water pass uses WebGL. The game canvas keeps its 2D context.
function makeWaterRenderer(width,height,onLoss){
  const surface=document.createElement('canvas');
  surface.width=Math.round(width*.75);surface.height=Math.round(height*.75);
  const gl=surface.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false});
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
    uniform sampler2D noiseMap,field,depthMap;
    uniform float swell;
    uniform vec4 boat;
    uniform float t;
    uniform float night;
    void main(){
      vec3 map=texture(field,uv).rgb;
      vec2 flow=(map.rg*255.-128.)/127.;
      vec2 pixel=uv*vec2(960.,600.);
      vec2 p=pixel-8.*flow*sin(t*.72);
      vec2 a=texture(noiseMap,p*vec2(.00033,.00085)+t*vec2(.003,-.002)).rg-.5;
      vec2 b=texture(noiseMap,p*vec2(.00072,.0016)+a*.004+t*vec2(-.005,.004)).rg-.5;
      vec2 ripple=a*.68+b*.32;
      float deep=texture(depthMap,(pixel*.25+.5)/vec2(241.,151.)).a*swell;
      float phase=p.y*.085+p.x*.027-t*.65+1.25*sin(p.x*.026+t*.34)+.65*a.x;
      float crest=sin(phase);
      float group=sin(p.x*.032+p.y*.016-t*.57)+.64*cos(p.y*.059-t*.48+p.x*.011);
      float shelf=smoothstep(.02,.94,map.b);
      vec3 sea=mix(vec3(.125,.52,.57),vec3(.055,.327,.455),deep);
      sea=mix(sea,vec3(.28,.71,.64),shelf*.65);
      sea+=vec3(.55,.89,1.)*(ripple.y*.058+crest*.014+.01*group);
      vec2 dir=vec2(cos(boat.z),sin(boat.z));
      vec2 rel=pixel-boat.xy;
      float aft=-dot(rel,dir);
      float side=abs(dot(rel,vec2(-dir.y,dir.x)));
      float wake=(1.-smoothstep(1.,9.,abs(side-9.-aft*.26+ripple.y*9.)))
        *smoothstep(0.,28.,aft)*(1.-smoothstep(28.,144.,aft))*boat.w;
      float foam=clamp(wake*(.48+.28*ripple.x)*mix(1.,.72,night),0.,1.);
      color=vec4(mix(sea,vec3(.88,1.,.96),foam),1.);
    }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const loc=name=>gl.getUniformLocation(program,name);
  const clock=loc('t'),boat=loc('boat'),nightLight=loc('night');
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
  texture(2,'depthMap',gl.CLAMP_TO_EDGE);
  const swell=loc('swell');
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
    gl.activeTexture(gl.TEXTURE2);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,level.depth.layer);
    lastRoute=route;
  }
  return (ctx,level,route,ship,seconds,night=false,strength=0,quality=1)=>{
    if(gl.isContextLost())throw Error('WebGL-Kontext verloren');
    const targetWidth=Math.round(width*.75*quality),targetHeight=Math.round(height*.75*quality);
    if(surface.width!==targetWidth||surface.height!==targetHeight){
      surface.width=targetWidth;surface.height=targetHeight;
      gl.viewport(0,0,targetWidth,targetHeight);
    }
    if(lastRoute!==route)uploadField(level,route);
    gl.uniform1f(clock,seconds);
    gl.uniform1f(swell,strength);
    gl.uniform1f(nightLight,night?1:0);
    gl.uniform4f(boat,ship.x,ship.y,ship.a,Math.max(0,Math.min(1,ship.v/2)));
    gl.drawArrays(gl.TRIANGLES,0,3);
    ctx.drawImage(surface,0,0,width,height);
  };
}

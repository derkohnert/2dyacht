// Only the water pass uses WebGL. The game canvas keeps its 2D context.
function makeWaterRenderer(width,height,onLoss){
  const surface=document.createElement('canvas');
  surface.width=width;surface.height=height;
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
    uniform sampler2D noiseMap,field;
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
      float crest=sin(p.y*.19+p.x*.046+t*2.+4.*ripple.x);
      vec3 n=normalize(vec3(ripple.x*.35,ripple.y*.54+.07*crest,1.));
      vec3 sun=normalize(vec3(-.12,.27,1.));
      float gloss=pow(max(0.,dot(n,sun)),115.);
      float shelf=smoothstep(.02,.94,map.b);
      vec3 sea=mix(vec3(.035,.29,.39),vec3(.11,.54,.56),.55+ripple.y*.65-uv.y*.27);
      sea=mix(sea,vec3(.27,.72,.62),shelf*.69);
      sea+=vec3(.18,.28,.29)*(.28+1.4*n.y)+gloss*(1.-night)*vec3(.85,.83,.68);
      float surf=smoothstep(.40,.98,map.b)*smoothstep(.15,.83,crest+.45*ripple.x);
      vec2 dir=vec2(cos(boat.z),sin(boat.z));
      vec2 rel=pixel-boat.xy;
      float aft=-dot(rel,dir);
      float side=abs(dot(rel,vec2(-dir.y,dir.x)));
      float wake=(1.-smoothstep(1.,9.,abs(side-9.-aft*.26+ripple.y*9.)))
        *smoothstep(0.,28.,aft)*(1.-smoothstep(28.,144.,aft))*boat.w;
      float foam=clamp(surf*mix(.34,.14,night)+wake*(.65+ripple.x),0.,1.);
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
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,map);
    lastRoute=route;
  }
  return (ctx,level,route,ship,seconds,night=false)=>{
    if(gl.isContextLost())throw Error('WebGL-Kontext verloren');
    if(lastRoute!==route)uploadField(level,route);
    gl.uniform1f(clock,seconds);
    gl.uniform1f(nightLight,night?1:0);
    gl.uniform4f(boat,ship.x,ship.y,ship.a,Math.max(0,Math.min(1,ship.v/2)));
    gl.drawArrays(gl.TRIANGLES,0,3);
    ctx.drawImage(surface,0,0,width,height);
  };
}

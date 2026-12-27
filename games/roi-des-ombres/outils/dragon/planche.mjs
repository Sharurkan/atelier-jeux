// node planche.mjs sortie.png largeur hauteur style '{params}'
import { chromium } from 'playwright'; import { readFileSync } from 'node:fs'; import { dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const D=dirname(fileURLToPath(import.meta.url));
const [,,out,W,H,style,par='{}']=process.argv;setTimeout(()=>{console.log('délai');process.exit(1)},75000);
const b=await chromium.launch({channel:'chromium',args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:+W,height:+H}});p.on('console',m=>console.log(m.text()));p.on('pageerror',e=>console.log('ERR',e.message));
const lis=f=>{try{return readFileSync(D+'/'+f,'utf8')}catch{return''}};
await p.setContent(`<body style="margin:0;background:transparent"><canvas id=c width=${W} height=${H} style="display:block"></canvas>`);
await p.evaluate(({sc,st,par,W,H})=>{
 const c=document.getElementById('c'),g=c.getContext('webgl2',{preserveDrawingBuffer:true});g.getExtension('EXT_color_buffer_float');g.getExtension('OES_texture_float_linear');
 const V='#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}';
 const mk=(f)=>{const P=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,V],[g.FRAGMENT_SHADER,f]]){const S=g.createShader(t);g.shaderSource(S,s);g.compileShader(S);if(!g.getShaderParameter(S,g.COMPILE_STATUS))console.log(g.getShaderInfoLog(S));g.attachShader(P,S)}g.bindAttribLocation(P,0,'a');g.linkProgram(P);if(!g.getProgramParameter(P,g.LINK_STATUS))console.log('lien',g.getProgramInfoLog(P));return P};
 const B=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,B);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
 const F=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,F);const T=[0,1,2].map(i=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texStorage2D(g.TEXTURE_2D,1,g.RGBA32F,W,H);for(const k of[g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,k,g.NEAREST);for(const k of[g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0+i,g.TEXTURE_2D,t,0);return t});g.drawBuffers([0,1,2].map(i=>g.COLOR_ATTACHMENT0+i));
 const uni=(P)=>{g.useProgram(P);g.uniform2f(g.getUniformLocation(P,'R'),W,H);for(const[k,v]of Object.entries(par)){const l=g.getUniformLocation(P,k);if(!l)continue;Array.isArray(v)?g['uniform'+v.length+'fv'](l,v):g.uniform1f(l,v)}};
 const A=mk(sc);uni(A);g.viewport(0,0,W,H);g.enable(g.SCISSOR_TEST);const n=Math.ceil(H/100);for(let i=0;i<n;i++){g.scissor(0,i*100,W,100);g.drawArrays(g.TRIANGLES,0,3);g.finish()}g.disable(g.SCISSOR_TEST);
 g.bindFramebuffer(g.FRAMEBUFFER,null);const S=mk(st);uni(S);T.forEach((t,i)=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,t);g.uniform1i(g.getUniformLocation(S,'G'+i),i)});g.drawArrays(g.TRIANGLES,0,3);g.finish();const e=g.getError();if(e)console.log('gl',e);
},{sc:lis((process.env.SCULPT??'sculpt')+'.glsl'),st:lis(style+'.glsl'),par:{jaw:.5,ailes:1,zoom:2.2,cam:[5.2,.9,7.5],vise:[-.7,-.2,0],soleil:[.7,.9,.55],...JSON.parse(par)},W:+W,H:+H});
await p.screenshot({path:out,omitBackground:true});process.exit(0);

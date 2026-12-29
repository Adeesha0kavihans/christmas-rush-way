import * as THREE from 'three';
import { createScene } from './Scene.js';
import { GameLoop } from './GameLoop.js';
import { Player } from './Player.js';
import { applyCharacterAppearance, createProceduralCharacter } from './Character.js';
import { AnimationController } from './AnimationController.js';
import { CH } from './characters.js';
import { ZONES } from './worlds.js';
import { SUITS, BOARDS, LIST, RIDES, WEPS, CONS, FI } from './items.js';
import { MISSION_DEFINITIONS } from './missions.js';
import { createAudioSystem } from './AudioSystem.js';
import { SaveSystem } from './SaveSystem.js';
import { ScoreSystem } from './ScoreSystem.js';
import { CollisionSystem } from './CollisionSystem.js';
import { MissionSystem } from './MissionSystem.js';
import { BOSS_MILESTONES, BossSystem } from './BossSystem.js';
import { ProgressionSystem } from './ProgressionSystem.js';
import { getDayPhase, getEnvironmentPhase } from './Environment.js';
import { WorldManager } from './WorldManager.js';
import { createObstacleFactory } from './Obstacles.js';
import { createCoinLine, magnetize } from './Collectibles.js';
import { MainMenu } from './MainMenu.js';
import { GameHUD } from './GameHUD.js';
import { renderShopGrid } from './Shop.js';
import { presentMissionReward, hideMissionReward } from './MissionsUI.js';
import { PauseMenu } from './PauseMenu.js';
import { GameOver } from './GameOver.js';

export function startGame() {
const $=id=>document.getElementById(id),R=Math.random,T=THREE;
const eventDisposers=[];
const listen=(target,type,handler,options)=>{target.addEventListener(type,handler,options);eventDisposers.push(()=>target.removeEventListener(type,handler,options))};
const mainMenu=new MainMenu(),gameHUD=new GameHUD(),pauseMenu=new PauseMenu(),gameOver=new GameOver();
let curR=1,fAcc=0,fN=0,hudN=0,skyK=-1;
const saveSystem=new SaveSystem(),scoreSystem=new ScoreSystem();
const sceneRuntime=createScene(T,R),{renderer:ren,scene,camera:cam,skyGeometry:skyG,skyColors:skyC,sky,glow,hemisphere:hemi,day:DAY,night:NIGHT,nightSnow:SNOWN,horizon:cH,stars:stars2,sun,paintSky,renderPortrait,resize:size,dispose:disposeScene}=sceneRuntime;
let dark=false;
const {settings:set,dispose:disposeAudio}=createAudioSystem({
 renderer:ren,
 resize:size,
 saveSystem,
 setResolutionScale:(value)=>{curR=value}
});

const M={},mat=c=>M[c]||(M[c]=new T.MeshLambertMaterial({color:c}));
const bulbs=[0xff3355,0x33ff88,0xffdd33,0x44bbff].map(c=>new T.MeshBasicMaterial({color:c}));
const G={box:new T.BoxGeometry(1,1,1),ball:new T.SphereGeometry(.5,10,8),cone:new T.ConeGeometry(.5,1,8),cyl:new T.CylinderGeometry(.5,.5,1,10),star:new T.OctahedronGeometry(.38),ring:new T.TorusGeometry(.5,.14,8,16)};
G.coin=new T.CylinderGeometry(.5,.5,.1,18);G.coin.rotateX(Math.PI/2);G.tri=new T.CircleGeometry(.5,3);G.tri.rotateZ(-Math.PI/2);
const GOLD=new T.MeshLambertMaterial({color:0xffc400,emissive:0x8a5a00}),PEN=[0xd61f3c,0x1f9d55,0xffffff,0xffd83d].map(c=>new T.MeshLambertMaterial({color:c,side:T.DoubleSide}));
function coin(o){m(o,'coin',GOLD,1,1,1,0,0,0);m(o,'ring',0xe08a00,1.02,1.02,1,0,0,0)}
function m(p,g,c,sx,sy,sz,x,y,z){const o=new T.Mesh(G[g],typeof c=='number'?mat(c):c);o.scale.set(sx,sy,sz);o.position.set(x,y,z);p.add(o);return o}
const grp=(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g};
const pick=a=>a[R()*a.length|0],bulb=()=>pick(bulbs);

// moon
const moon=new T.Mesh(G.ball,new T.MeshBasicMaterial({color:0xfff6d5,fog:false}));moon.scale.setScalar(16);moon.position.set(-45,48,-180);scene.add(moon);

/* player */
const player=new Player(grp(scene)),pl=player.group,body=grp(pl);
const blob=new T.Mesh(new T.CircleGeometry(.8,16),new T.MeshBasicMaterial({color:0,transparent:true,opacity:.3}));blob.rotation.x=-Math.PI/2;scene.add(blob);
const characterModel=createProceduralCharacter(T,body,bulbs);
const {primary:C1,secondary:C2,accent:C3,skin:SK}=characterModel.materials;
const {leftLeg:legL,rightLeg:legR,leftArm:armL,rightArm:armR,scarf,parts}=characterModel;
const {hat,beard,ears,antlers:antl,visor,crown,nose}=parts;
const animation=new AnimationController({body,leftLeg:legL,rightLeg:legR,leftArm:armL,rightArm:armR,scarf,root:pl});
const jet=grp(body,0,1.2,.65);for(const x of[-.2,.2]){m(jet,'cyl',0xd0d8e8,.28,.8,.28,x,0,0);m(jet,'cone',0xffaa22,.3,.6,.3,x,-.7,0).rotation.x=Math.PI}
const hover=grp(pl,0,-.12,0);m(hover,'box',0xff2e88,.9,.14,2,0,0,0);m(hover,'box',bulbs[3],.6,.08,1.6,0,-.11,0);

let ch=0;
function wear(i){ch=i;applyCharacterAppearance(CH,i,{primary:C1,secondary:C2,accent:C3,skin:SK},{hat,beard,ears,antlers:antl,visor,crown,nose},bulbs);
 document.querySelectorAll('#chars button').forEach((b,j)=>b.className=j==i?'on':'')}

/* world */
const CL=30,N=6,LANE=2.4;

const LAVA=new T.MeshBasicMaterial({color:0xff5a0a});
const flat=c=>new T.MeshBasicMaterial({color:c,fog:false}),rock=flat(0x352a45),cap=flat(0xdfe6ff),flow=flat(0xff6a00),volc=grp(scene,0,-60,-150);
for(const [x,h] of[[-42,48],[36,38],[2,26]]){const v=grp(volc,x,0,x==2?-30:0),r=h*.6,top=.2;
 const cone=new T.Mesh(new T.CylinderGeometry(r*top,r,h,12),rock);cone.position.y=h/2;v.add(cone);
 m(v,'cyl',cap,r*.72,h*.12,r*.72,0,h*.8,0);m(v,'cyl',flow,r*.42,1,r*.42,0,h+.3,0);
 for(const a of[-.7,0,.6]){const g=grp(v);g.rotation.y=a;const dr=r*.8,L=Math.hypot(h,dr);m(g,'box',flow,1.3,L,.5,0,h/2,r*.2+dr/2+.6).rotation.x=-Math.atan(dr/h)}}
const eg=new T.BufferGeometry(),ep=new Float32Array(360),ev=[];for(let i=0;i<120;i++)ev.push([0,0,0,0]);
eg.setAttribute('position',new T.BufferAttribute(ep,3));
const sparks=new T.Points(eg,new T.PointsMaterial({color:0xffaa22,size:2.4,fog:false}));sparks.frustumCulled=false;volc.add(sparks);
function erupt(dt){const hot=chunks.some(c=>c.userData.z[2]=='lava');volc.position.y+=((hot?-2:-60)-volc.position.y)*Math.min(1,dt*1.2);volc.visible=volc.position.y>-55;if(!volc.visible)return;
 LAVA.color.setHSL(.05,1,.5+Math.sin(t*6)*.07);flow.color.copy(LAVA.color);
 ev.forEach((q,i)=>{const j=i*3,a=i%2;q[3]-=dt;if(q[3]<=0){q[0]=R()*14-7;q[1]=14+R()*20;q[2]=R()*8-4;q[3]=1+R()*2;ep[j]=a?36:-42;ep[j+1]=a?38:48;ep[j+2]=0}q[1]-=18*dt;for(let n=0;n<3;n++)ep[j+n]+=q[n]*dt});
 eg.attributes.position.needsUpdate=true}
const air=grp(scene);
let chunks=[],items=[],made=0,lastX=null;
function tree(g,x,z,s){const t=grp(g,x,0,z);t.scale.setScalar(s);m(t,'cyl',0x6b3f1d,.5,1,.5,0,.5,0);
 for(let i=0;i<3;i++){m(t,'cone',0x14703f,3-i*.7,1.7,3-i*.7,0,1.6+i,0);m(t,'cone',0xffffff,1.5-i*.35,.6,1.5-i*.35,0,2.18+i,0)}
 for(let i=0;i<5;i++)m(t,'ball',bulb(),.22,.22,.22,(R()-.5)*1.8,1.2+i*.5,1-i*.16);
 m(t,'star',0xffe14d,1,1,1,0,4.6,0)}
function house(g,x,z){const h=grp(g,x,0,z),w=4+R()*2,H=3+R()*3;m(h,'box',pick([0xb83b4b,0x3f6fb5,0xc98a3a,0x6b4fa0]),w,H,6,0,H/2,0);
 const r=m(h,'cone',0xf4f8ff,w*1.6,2,8.5,0,H+1,0);r.rotation.y=Math.PI/4;r.scale.set(w*1.45,2,w*1.45);
 const f=x<0?w/2:-w/2;for(const dz of[-1.6,1.6])m(h,'box',bulbs[2],.1,1,1,f,1.8,dz);
 for(let i=0;i<8;i++)m(h,'ball',bulbs[i%4],.25,.25,.25,f,H,-3+i*.85);m(h,'ring',0x1f9d55,1.3,1.3,1.3,f,H*.5,0).rotation.y=1.57;m(h,'ball',0xd61f3c,.4,.4,.4,f,H*.5-.65,0);m(h,'box',0x7a3a2a,.9,1.7,.9,w*.25,H+2,1);m(h,'box',0xffffff,1,.3,1,w*.25,H+2.9,1)}
function snowman(g,x,z){const s=grp(g,x,0,z);[[1.3,.6],[.95,1.55],[.65,2.25]].forEach(a=>m(s,'ball',0xffffff,a[0],a[0],a[0],0,a[1],0));
 m(s,'cone',0xff7a1a,.18,.5,.18,0,2.25,.45).rotation.x=1.57;m(s,'cyl',0x202030,.5,.45,.5,0,2.7,0);m(s,'box',0xd61f3c,.8,.14,.8,0,1.95,0);return s}

function item(c,type,lane,z,y=0,len=1){const o=grp(c,lane*LANE,y,z);items.push({o,c,type,lane,len});return o}
function vehicle(c,road,lane,z,v){
 const k=road?pick(['car','van','bus']):'train',L={car:3.6,van:4.6,bus:8,train:11}[k],o=item(c,'full',lane,z,0,L),col=pick([0xd61f3c,0x1f9d55,0x2b6fd6,0xf2b705,0x8b3fd1]);
 const me=items[items.length-1];me.v=v||0;me.h=k=='car'?2.1:k=='van'?2.6:3.3;
 if(k=='car'){m(o,'box',col,1.8,.8,L,0,.9,0);m(o,'box',0xbfe6ff,1.5,.7,1.8,0,1.65,-.2);m(o,'box',col,1.6,.12,1.9,0,2.05,-.2)}
 else{const n=k=='train'?2:1,l=L/n;for(let i=0;i<n;i++){const dz=-L/2+l*(i+.5);m(o,'box',col,2,k=='van'?2:2.6,l-.3,0,k=='van'?1.5:1.8,dz);m(o,'box',0xbfe6ff,2.05,.6,l-1.2,0,2.2,dz)}
  m(o,'box',0xffffff,2.1,.25,L,0,k=='van'?2.6:3.2,0)}
 if((k=='bus'||k=='train')&&R()<.65){me.ramp=1;m(o,'box',0xd9a441,2,.14,6.85,0,1.62,L/2+3).rotation.x=.503;
  for(let i=1;i<6;i++)m(o,'box',0x8b5a2b,2.05,.08,.16,0,3.42-i*.55,L/2+i).rotation.x=.503;
  for(let i=0;i<4;i++){const st=item(c,'star',lane,z+L/2-1-i*2,4.3);coin(st);items[items.length-1].v=me.v}}
 for(const x of[-.65,.65]){m(o,'ball',bulbs[2],.3,.3,.2,x,1,L/2);for(const dz of[-L*.3,L*.3])m(o,'ball',0x151520,.45,.8,.8,x*1.35,.45,dz)}
 if(k=='train'){m(o,'ring',0x14803f,1.2,1.2,1.2,0,1.5,L/2+.1);m(o,'cyl',0x222233,.4,.8,.4,0,3.6,L/2-1)}mergeTree(o)}
const obstacle=createObstacleFactory({item,vehicle,mesh:m,snowman,random:R,bulbs});

const _v=new T.Vector3(),_m3=new T.Matrix3(),_m4=new T.Matrix4();
function mergeTree(root,skip){root.updateMatrixWorld(true);const inv=new T.Matrix4().copy(root.matrixWorld).invert(),by=new Map(),list=[];
 (function walk(o){if(skip&&skip.has(o))return;if(o.isMesh&&!o.material.map)list.push(o);for(const k of o.children)walk(k)})(root);
 for(const me of list){let g=by.get(me.material);if(!g)by.set(me.material,g={p:[],n:[],i:[]});
  _m4.multiplyMatrices(inv,me.matrixWorld);_m3.getNormalMatrix(_m4);const P=me.geometry.attributes.position,N=me.geometry.attributes.normal,I=me.geometry.index,off=g.p.length/3;
  for(let i=0;i<P.count;i++){_v.fromBufferAttribute(P,i).applyMatrix4(_m4);g.p.push(_v.x,_v.y,_v.z);_v.fromBufferAttribute(N,i).applyMatrix3(_m3).normalize();g.n.push(_v.x,_v.y,_v.z)}
  if(I)for(let i=0;i<I.count;i++)g.i.push(I.getX(i)+off);else for(let i=0;i<P.count;i++)g.i.push(i+off);
  me.parent.remove(me)}
 by.forEach((g,mat)=>{const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(g.p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(g.n,3));geo.setIndex(g.i);geo.computeBoundingSphere();root.add(new T.Mesh(geo,mat))})}
function mergeChunk(c){const skip=new Set(items.filter(i=>i.c==c).map(i=>i.o));if(c.userData.spin)skip.add(c.userData.spin.parent);(c.userData.bal||[]).forEach(b=>skip.add(b));mergeTree(c,skip)}
function disposeTree(o){const shared=Object.values(G);o.traverse(x=>{if(x.geometry&&!shared.includes(x.geometry))x.geometry.dispose()})}
const SIGNS=['MERRY XMAS','HO HO HO','SANTA TOWN','TOY SHOP','NORTH POLE','JINGLE BELLS'],signM={};
function sign(c,text,z){let mt=signM[text];if(!mt){const cv=document.createElement('canvas');cv.width=512;cv.height=128;const x=cv.getContext('2d');x.fillStyle='#7a4a22';x.fillRect(0,0,512,128);x.fillStyle='#8c5a2b';for(let i=0;i<8;i++)x.fillRect(0,i*16+2,512,3);x.strokeStyle='#ffd83d';x.lineWidth=8;x.strokeRect(6,6,500,116);x.font='900 62px "Mountains of Christmas",Georgia,serif';x.textAlign='center';x.textBaseline='middle';x.lineWidth=10;x.strokeStyle='#3a1a08';x.strokeText(text,256,68);x.fillStyle='#ffe9a8';x.fillText(text,256,68);mt=signM[text]=new T.MeshBasicMaterial({map:new T.CanvasTexture(cv)})}
 for(const p of[-5.4,5.4])m(c,'box',0x5a3a1c,.4,7,.4,p,3.5,z);const b=new T.Mesh(new T.PlaneGeometry(10.8,2.7),mt);b.position.set(0,6.4,z+.25);c.add(b);m(c,'box',0x5a3a1c,11.2,.35,.5,0,7.9,z);for(let i=0;i<9;i++)m(c,'ball',bulbs[i%4],.26,.26,.26,-5+i*1.25,5,z+.3)}
function build(z,n,safe){
 const c=grp(scene,0,0,z),Z=dist>bossAt-120?['👹 Monster Woods','road','haunt']:ZONES[(n/8|0)%ZONES.length],road=Z[1]=='road',th=Z[2];c.userData.z=Z;
 const ground=th=='bridge'?0x6fc4e8:th=='candy'?0xffd6ea:th=='lava'?0x8d86a0:th=='lake'?0x9fe0ff:th=='haunt'?0x1d2b25:th=='toy'?0xffe9c2:0xeef4ff;
 m(c,'box',ground,70,1,CL,0,th=='bridge'?-2.5:-.55,0);
 m(c,'box',road?0x3b4058:0x8d8494,8,.6,CL,0,-.3,0);
 if(road){for(let i=0;i<5;i++)for(const x of[-1.2,1.2])m(c,'box',0xffffff,.14,.04,2.5,x,.02,-12+i*6);
  for(const x of[-4.2,4.2])m(c,'box',0xffffff,.5,.3,CL,x,.1,0)}
 else{for(let i=0;i<15;i++)m(c,'box',0x5a3a28,7.4,.08,.6,0,.02,-14+i*2);
  for(let l=-1;l<2;l++)for(const x of[-.7,.7])m(c,'box',0xcfd8e8,.1,.14,CL,l*LANE+x,.09,0)}
 for(const s of[-1,1]){
  if(th=='town'){house(c,s*9,-7);house(c,s*(9+R()*2),7);tree(c,s*6,0,.7)}
  else if(th=='forest'){for(let i=0;i<4;i++)tree(c,s*(6+R()*8),-13+i*7+R()*3,.8+R()*.7)}
  else if(th=='haunt'){for(let i=0;i<5;i++){const t2=grp(c,s*(5.5+R()*7),0,-13+i*6),h=4+R()*4;m(t2,'cyl',0x231a2b,.7,h,.7,0,h/2,0);for(const d of[-1,1]){m(t2,'box',0x231a2b,2.2,.22,.22,d*.8,h*.7+d*.4,0).rotation.z=d*.7}m(t2,'cone',0x14382c,3,2.5,3,0,h,0);for(const d of[-.2,.2])m(t2,'ball',bulbs[i%2],.18,.18,.18,d-s*.4,h*.45,.35)}for(let i=0;i<4;i++){const x=s*(4.7+R()),dz=R()*28-14;m(c,'cyl',0xe8dcc0,.18,.5,.18,x,.25,dz);m(c,'ball',bulbs[3],.6,.35,.6,x,.55,dz)}}
  else if(th=='lava'){m(c,'box',LAVA,3,.1,CL,s*7.5,.02,0);for(let i=0;i<7;i++){const r=1+R()*2;m(c,'cone',0x3a2e3e,r,r*1.6,r,s*(5.3+R()*.4),r*.6,-13+i*4.3);m(c,'ball',LAVA,.5+R(),.2,.5+R(),s*(7+R()),.12,R()*28-14)}for(let i=0;i<3;i++){const h=5+R()*6;m(c,'cone',0x4a3d52,h,h,h,s*(13+R()*4),h/2,-10+i*10);m(c,'cone',0xffffff,h*.4,h*.4,h*.4,s*(13+R()*4),h*.85,-10+i*10)}}
  else if(th=='toy'){for(let i=0;i<4;i++){const a=1.2+R()*2,x=s*(6.5+R()*5),dz=-11+i*7.5,col=pick([0xd61f3c,0x1f9d55,0x2b6fd6,0x8b3fd1]);m(c,'box',col,a,a,a,x,a/2,dz);m(c,'box',0xffd83d,a+.05,a+.05,a*.18,x,a/2,dz);m(c,'box',0xffd83d,a*.18,a+.06,a+.05,x,a/2,dz);if(i%2){m(c,'ball',0xc98d63,1.4,1.4,1.4,x,a+.7,dz);for(const d of[-.55,.55])m(c,'ball',0xc98d63,.55,.55,.55,x+d,a+1.35,dz)}}m(c,'cyl',0xd61f3c,1.2,9,1.2,s*14,4.5,0);m(c,'ring',0xffd83d,3,3,3,s*14,9.5,0)}
  else if(th=='lake'){for(let i=0;i<5;i++){const g=grp(c,s*(5.5+R()*7),0,-12+i*6);m(g,'ball',0x1c2333,.9,1.4,.8,0,.7,0);m(g,'ball',0xffffff,.65,1,.3,-s*.28,.65,0).rotation.y=1.57;m(g,'cone',0xff9a1a,.22,.4,.22,-s*.5,1.15,0).rotation.z=s*1.57}for(let i=0;i<3;i++){const h=2+R()*4;m(c,'cone',0xcdf2ff,h*.8,h,h*.8,s*(12+R()*5),h/2,-10+i*10)}}
  else if(th=='crystal'){for(let i=0;i<6;i++){const h=1+R()*3;m(c,'star',bulb(),h,h*2.6,h,s*(6+R()*6),h*.8,-12+i*5)}for(const dz of[-8,8]){m(c,'cone',0x6a7ab8,14,16,14,s*20,8,dz);m(c,'cone',0xffffff,5.4,6,5.4,s*20,13.2,dz)}}
  else if(th=='igloo'){for(const dz of[-8,8]){const x=s*9;m(c,'ball',0xdff1ff,5.4,5,5.4,x,0,dz);for(const h of[.9,1.8])m(c,'cyl',0x9cc4e4,5.45-h*h*.35,.06,5.45-h*h*.35,x,h,dz);m(c,'cyl',0xf4fbff,1.9,1.8,1.9,x-s*2.6,.4,dz).rotation.z=1.57;m(c,'box',bulbs[2],.1,.9,.8,x-s*3.55,.55,dz)}
   tree(c,s*6,0,.75);tree(c,s*13,-13,1.1);snowman(c,s*5.6,12).scale.setScalar(.6);
   for(let i=0;i<10;i++){m(c,'box',0x8b5a2b,.15,.8,.15,s*4.8,.4,-14+i*3);m(c,'ball',bulbs[i%4],.3,.3,.3,s*4.8,.9,-14+i*3)}}
  else if(th=='fair'){for(const dz of[-9,1]){m(c,'box',0x8b5a2b,2.4,1.1,3.4,s*6.5,.55,dz);for(const k of[-1.5,1.5])m(c,'cyl',0xffffff,.15,3,.15,s*5.5,1.5,dz+k);for(let i=0;i<6;i++)m(c,'box',i%2?0xffffff:0xd61f3c,3,.3,.65,s*6.5,3.1,dz-1.63+i*.65);for(let i=0;i<4;i++)m(c,'ball',bulbs[i],.45,.45,.45,s*5.6,1.35,dz-1.2+i*.8)}
   for(let i=0;i<5;i++){const x=s*(9+R()*4),h=4+R()*4,dz=R()*28-14;m(c,'ball',bulb(),1.1,1.4,1.1,x,h,dz);m(c,'box',0xffffff,.03,2,.03,x,h-1.6,dz)}
   tree(c,s*6.5,11,1);c.userData.bal=c.userData.bal||[];
   const man=(x,z,k,col)=>{const g=grp(c,x,0,z);g.scale.setScalar(k);for(const d of[-.18,.18])m(g,'box',0x222233,.22,.7,.22,d,.35,0);m(g,'box',col,.7,.8,.45,0,1.1,0);m(g,'ball',0xf2c29b,.55,.55,.55,0,1.78,0);m(g,'cone',0xd61f3c,.55,.6,.55,0,2.3,0);m(g,'ball',0xffffff,.18,.18,.18,0,2.62,0);return g};
   const sn=man(s*5,-4,1.35,0xd61f3c);m(sn,'cone',0xffffff,.6,.7,.3,0,1.4,s*0+.25).rotation.x=Math.PI;m(sn,'box',0x8b5a2b,.6,.7,.5,.5,1.2,-.3);sn.rotation.y=-s*1.2;
   for(const dz of[-12,5,13]){man(s*4.9,dz,.7,pick([0x1f9d55,0x2b6fd6,0xf2b705,0x8b3fd1]));const b=grp(c,s*4.9,2+R()*6,dz);m(b,'ball',bulb(),.8,1,.8,0,0,0);m(b,'box',0xffffff,.02,1.2,.02,0,-1,0);c.userData.bal.push(b)}
   for(const h of[-6,4])for(let i=0;i<7;i++)m(c,'ball',bulbs[i%4],.3,.3,.3,s*i*.75,6-Math.sin(i/6*1.57)*.2,h);
   if(s==1&&n%2==0){const w=grp(c,13,8,-4);w.rotation.y=-.6;const r=grp(w);for(let i=0;i<8;i++){const a=i*Math.PI/4;m(r,'box',0xffffff,.15,6,.15,-Math.sin(a)*3,Math.cos(a)*3,0).rotation.z=a;m(r,'ball',bulbs[i%4],1.2,1.2,1.2,Math.cos(a)*6,Math.sin(a)*6,0)}m(w,'box',0xb3122f,.5,8,.5,0,-4,-.4);c.userData.spin=r}}
  else if(th=='candy'){for(let i=0;i<3;i++){const x=s*(6+R()*5),Z2=-10+i*10;m(c,'cyl',0xffffff,.35,4,.35,x,2,Z2);m(c,'ball',bulb(),2.4,2.4,.8,x,4.6,Z2);m(c,'ring',0xffffff,1.6,1.6,1,x,4.6,Z2+.45)}snowman(c,s*5.5,4)}
  else{m(c,'box',0xb3122f,.3,.3,CL,s*4.4,1.3,0);for(let i=0;i<6;i++){m(c,'box',0xb3122f,.3,1.4,.3,s*4.4,.6,-12+i*5);m(c,'ball',bulbs[i%4],.4,.4,.4,s*4.4,1.6,-12+i*5)}tree(c,s*14,R()*20-10,1.4)}}
 for(let i=0;i<=12;i++){const x=-5+i*10/12;m(c,'ball',bulbs[(i+n)%4],.24,.24,.24,x,5.6-Math.sin(i/12*Math.PI)*.7,-14)}
 for(const x of[-5,5]){m(c,'cyl',0x333a55,.2,5.8,.2,x,2.9,-14);m(c,'cyl',0x333a55,.2,6.8,.2,x,3.4,0)}
 for(const [zz,top] of[[-14,6.1],[0,7]])for(let i=0;i<11;i++)m(c,'tri',PEN[i%4],.9,1,.9,-5+i,top-Math.sin(i/10*Math.PI)*.8,zz);
 if(road&&th!='haunt'&&th!='fair'&&R()<.4)sign(c,pick(SIGNS),-7);
 const stars5=(l,z)=>createCoinLine((type,lane,z,y)=>item(c,type,lane,z,y),coin,l,z);
 if(!safe){
  if(R()<.45&&th!='haunt'){
   const ls=[-1,0,1].filter(l=>l!==lastX).sort(()=>R()-.5),use=ls.slice(0,R()<.35?2:1),v=5+R()*3;
   use.forEach(l=>vehicle(c,road,l,-4,v));stars5(pick([-1,0,1].filter(l=>!use.includes(l))),1);lastX=null}
  else{
   const free=(R()*3|0)-1;lastX=null;
   [-1,0,1].filter(l=>l!=free).forEach((l,i)=>{if(i==0||R()<.7)obstacle(c,road,l,-4,pick(['full','jump','slide']))});
   stars5(free,1);
   if(R()<.3){lastX=free;obstacle(c,road,free,11,pick(['jump','slide']))}
   if(R()<.2){const k=pick(['magnet','board','rocket']),o=item(c,k,free,8,1.2);
    if(k=='magnet'){m(o,'ring',0xff3355,1,1,1,0,0,0)}else if(k=='board'){m(o,'box',0xff2e88,.6,.15,1.2,0,0,0)}else{m(o,'cyl',0xd0d8e8,.4,.8,.4,0,0,0);m(o,'cone',0xff3355,.5,.5,.5,0,.65,0)}
    m(o,'ring',0xffffff,1.5,1.5,.5,0,0,0)}
  }
 }
 mergeChunk(c);return c}

const worldManager=new WorldManager(
 scene,
 CL,
 (old)=>{disposeTree(old);items=items.filter((entry)=>entry.c!==old)},
 (z,n)=>build(z,n)
);
function reset(){air.clear();chunks.forEach(c=>{scene.remove(c);disposeTree(c)});chunks=[];items=[];made=0;
 for(let i=0;i<N;i++){chunks.push(build(-i*CL+10,made,i<2));made++}}

/* snow */
const sg=new T.BufferGeometry(),sp=new Float32Array(7200);
for(let i=0;i<7200;i+=3){sp[i]=R()*40-20;sp[i+1]=R()*18;sp[i+2]=R()*-60+10}
sg.setAttribute('position',new T.BufferAttribute(sp,3));
const snow=new T.Points(sg,new T.PointsMaterial({color:0xffffff,size:.18,transparent:true,opacity:.9}));scene.add(snow);

/* chaser */
const frosty=grp(scene,0,0,16),fz=snowman(frosty,0,0);fz.rotation.y=Math.PI;
for(const x of[-.16,.16])m(fz,'ball',bulbs[0],.14,.14,.14,x,2.4,.3);
const arms=[-1,1].map(d=>{const a=grp(fz,d*.5,1.7,0);m(a,'box',0x6b3f1d,.9,.1,.1,d*.45,0,0);return a});
frosty.scale.setScalar(.8);

/* settings + sound */
let ac,noise,out;
function tone(f,d,type,v,when){if(!ac||!v)return;const t0=when||ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v,t0);g.gain.exponentialRampToValueAtTime(.001,t0+d);o.connect(g).connect(out);o.start(t0);o.stop(t0+d)}

function bell(when,v){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;f.type='highpass';f.frequency.value=7000;g.gain.setValueAtTime(v,when);g.gain.exponentialRampToValueAtTime(.001,when+.09);s.connect(f).connect(g).connect(out);s.start(when)}
/* public-domain carols: note + length in eighths; lowercase = lower octave */
const chorus='E2 E2 E4 E2 E2 E4 E2 G2 C3 D1 E8 F2 F2 F3 F1 F2 E2 E2 E1 E1 ';
const SONGS=[
 [chorus+'E2 D2 D2 E2 D4 G4 '+chorus+'G2 G2 F2 D2 C8','CCCCFCDGCCCCFCGC'],
 ['g2 E2 D2 C2 g6 g1 g1 g2 E2 D2 C2 a8 a2 F2 E2 D2 b8 G2 G2 F2 D2 E8','CCCCFFGGGGCC'],
 ['G3 F1 E2 D2 C2 D2 E2 C2 D1 E1 F1 D1 E3 D1 C2 b2 C4 G3 F1 E2 D2 C2 D2 E2 C2 D1 E1 F1 D1 E3 D1 C2 b2 C4','CCGCCCGC'],
 ['g2 C2 C1 D1 C1 b1 a2 a2 a2 D2 D1 E1 D1 C1 b2 g2 g2 E2 E1 F1 E1 D1 C2 a2 g1 g1 a2 D2 b2 C6','CFDGEACFGC']];
const SEMI={c:0,d:2,e:4,f:5,g:7,a:9,b:11};
const hz=n=>(n==n.toUpperCase()?523.25:261.63)*2**(SEMI[n.toLowerCase()]/12);
const track=[];SONGS.forEach(([mel,ch])=>{let step=0;const start=track.length;
 mel.split(' ').forEach(w=>{const len=+w.slice(1);for(let i=0;i<len;i++,step++)track.push({n:i?null:w[0],len,b:ch[(step/8|0)%ch.length].toLowerCase()})})});
let si=0,mi=0,nextT=0;
/* menu lullaby: Silent Night */
const lull=[];'g3 a1 g2 e6 g3 a1 g2 e6 D4 D2 b6 C4 C2 g6 a4 a2 C3 b1 a2 g3 a1 g2 e6'.split(' ').forEach(w=>{for(let i=0;i<+w.slice(1);i++)lull.push(i?null:[w[0],+w.slice(1)])});
function initAudio(){ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume();
 if(!out){out=ac.createDynamicsCompressor();out.connect(ac.destination)}
 if(!noise){noise=ac.createBuffer(1,ac.sampleRate*.1,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=R()*2-1}}
listen(window,'pointerdown',initAudio);listen(window,'keydown',initAudio);
/* crazy crash: pops, zaps, then a sad wah-wah */
function boom(n){if(!ac)return;const k=set.sv/7,now=ac.currentTime;
 for(let i=0;i<n;i++){const at=now+i*.055;tone(120+R()*1900,.08,pick(['square','sawtooth','sine']),.09*k,at);if(i%3==0&&k)bell(at,.35*k)}
 tone(70,.5,'sine',.3*k,now);
 if(n>10)[392,370,349,262].forEach((f,i)=>tone(f,i<3?.3:1,'sawtooth',.09*k,now+.8+i*.3))}
function sweep(f,to,d,type,v,w){if(!v)return;const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,w);o.frequency.exponentialRampToValueAtTime(to,w+d);g.gain.setValueAtTime(v,w);g.gain.exponentialRampToValueAtTime(.001,w+d);o.connect(g).connect(out);o.start(w);o.stop(w+d)}
/* ===== audio v4: light, clean loops rendered once (menu first, game next, rest in background) ===== */
const mf=m=>440*2**((m-69)/12);
function initAudio(){ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume();
 if(!out){const comp=ac.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;comp.connect(ac.destination);out=ac.createGain();out.gain.value=.9;out.connect(comp)}
 if(!noise){noise=ac.createBuffer(1,ac.sampleRate*1.5,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=R()*2-1}}
function bellT(f,len,v,w){if(!ac||!v)return;for(const [r,a,d] of[[1,1,1],[2.76,.26,.5],[5.4,.08,.25]]){const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f*r;g.gain.setValueAtTime(0,w);g.gain.linearRampToValueAtTime(v*a,w+.004);g.gain.exponentialRampToValueAtTime(.0008,w+len*d+.05);o.connect(g).connect(out);o.start(w);o.stop(w+len*d+.08)}}
function pluckT(f,len,v,w,cut=2400){if(!ac||!v)return;const o=ac.createOscillator(),fl=ac.createBiquadFilter(),g=ac.createGain();o.type='triangle';o.frequency.value=f;fl.type='lowpass';fl.frequency.value=cut;g.gain.setValueAtTime(0,w);g.gain.linearRampToValueAtTime(v,w+.006);g.gain.exponentialRampToValueAtTime(.0008,w+len);o.connect(fl).connect(g).connect(out);o.start(w);o.stop(w+len+.05)}
function bassT(f,len,v,w){if(!ac||!v)return;const o=ac.createOscillator(),o2=ac.createOscillator(),fl=ac.createBiquadFilter(),g=ac.createGain(),g2=ac.createGain();o.frequency.value=o2.frequency.value=f;o2.type='triangle';g2.gain.value=.35;fl.type='lowpass';fl.frequency.value=500;g.gain.setValueAtTime(0,w);g.gain.linearRampToValueAtTime(v,w+.008);g.gain.exponentialRampToValueAtTime(.001,w+len);o.connect(g);o2.connect(g2).connect(fl).connect(g);g.connect(out);o.start(w);o2.start(w);o.stop(w+len+.05);o2.stop(w+len+.05)}
function padT(notes,len,v,w){if(!ac||!v)return;notes.forEach(mm=>{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=mf(mm);g.gain.setValueAtTime(0,w);g.gain.linearRampToValueAtTime(v,w+len*.3);g.gain.setValueAtTime(v,w+len*.7);g.gain.linearRampToValueAtTime(0,w+len);o.connect(g).connect(out);o.start(w);o.stop(w+len+.05)})}
function noiseHit(w,v,type,freq,q,len,fto){if(!ac||!noise||!v)return;const s=ac.createBufferSource(),fl=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;fl.type=type;fl.frequency.setValueAtTime(freq,w);if(fto)fl.frequency.exponentialRampToValueAtTime(fto,w+len);fl.Q.value=q;g.gain.setValueAtTime(v,w);g.gain.exponentialRampToValueAtTime(.001,w+len);s.connect(fl).connect(g).connect(out);s.start(w);s.stop(w+len+.02)}
const kickT=(w,v)=>sweep(150,42,.17,'sine',v,w);
const clapT=(w,v)=>{noiseHit(w,v*.7,'bandpass',1600,1.2,.12);noiseHit(w+.012,v*.5,'bandpass',1600,1.2,.05)};
const hhT=(w,v,open)=>noiseHit(w,v,'highpass',8500,.7,open?.12:.03);
const jingleT=(w,v)=>{for(let i=0;i<3;i++)noiseHit(w+i*.03,v*(1-i*.2),'bandpass',[5200,6800,5900][i],7,.07)};
const thumpT=(v,w)=>{sweep(130,40,.2,'sine',v,w);noiseHit(w,v*.5,'lowpass',600,1,.12)};
const whooshT=(v,w,f)=>noiseHit(w,v,'bandpass',f*2,1.5,.28,f*6);
function beep(f,d=.1,type='square',v=.05){if(!ac||!set.sv)return;const k=set.sv/7,w=ac.currentTime;
 if(type=='sawtooth'){f<260?thumpT(v*k*3,w):whooshT(v*k*2.5,w,f);return}
 if(type=='square'){bellT(f*2,.12,v*k*1.4,w);return}
 bellT(f,type=='triangle'?.9:.3+d*2,v*k*(type=='triangle'?2.2:1.4),w)}
function boom(n){if(!ac||!set.sv)return;const k=set.sv/7,w=ac.currentTime;thumpT(.45*k,w);noiseHit(w,.2*k,'bandpass',1800,.8,.3,300);
 if(n>=16)[392,349,311,262].forEach((f,i)=>bellT(f,.9,.2*k,w+.25+i*.22));
 else if(n>=10)[523,659,784,1047,1319].forEach((f,i)=>bellT(f,.7,.15*k,w+.04+i*.06))}
let lastCoin=0;
function coinT(){if(!ac||!set.sv)return;const w=ac.currentTime;if(w-lastCoin<.06)return;lastCoin=w;bellT(1976,.22,.2*set.sv/7,w)}
/* ===== v9: REAL-TIME music engine (no pre-rendering, so music starts instantly) ===== */
let DK=null;/* sidechain bus: pads/arps duck on every kick */
const BUS=fn=>{const s=out;if(DK)out=DK;try{fn()}finally{out=s}};
const duck=(w,e,d)=>{if(DK){DK.gain.setValueAtTime(d,w);DK.gain.linearRampToValueAtTime(1,w+e*3)}};
const SM={c:0,d:2,e:4,f:5,g:7,a:9,b:11},KT=pc=>{const n=36+pc;return n>=44?n-12:n};
function snareT(w,v){noiseHit(w,v*.8,'bandpass',2300,.9,.15);noiseHit(w,v*.45,'highpass',5200,.7,.1);sweep(230,120,.09,'triangle',v*.7,w)}
function pingT(f,len,v,w){if(!ac||!v)return;const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.setValueAtTime(0,w);g.gain.linearRampToValueAtTime(v,w+.004);g.gain.exponentialRampToValueAtTime(.0008,w+len);o.connect(g).connect(out);o.start(w);o.stop(w+len+.03)}
function sleighT(w,v){noiseHit(w,v,'bandpass',6200,8,.09);noiseHit(w+.014,v*.7,'bandpass',7300,8,.08);pingT(4186,.12,v*.2,w)}
function dingT(f,len,v,w){bellT(f,len*2.4,v,w);bellT(f*2,len*1.2,v*.35,w);bellT(f*4.01,.25,v*.16,w)}
function superT(f,len,v,w){if(!ac||!v)return;const fl=ac.createBiquadFilter(),g=ac.createGain();fl.type='lowpass';fl.frequency.setValueAtTime(1800,w);fl.frequency.linearRampToValueAtTime(3800,w+.06);fl.Q.value=.7;
 g.gain.setValueAtTime(0,w);g.gain.linearRampToValueAtTime(v*.46,w+.01);g.gain.setValueAtTime(v*.4,w+Math.max(.02,len-.05));g.gain.linearRampToValueAtTime(0,w+len+.05);fl.connect(g).connect(out);
 for(const dt of[-16,0,16]){const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=dt;o.connect(fl);o.start(w);o.stop(w+len+.1)}}
function chipT(f,len,v,w){if(!ac||!v)return;const fl=ac.createBiquadFilter(),g=ac.createGain();fl.type='lowpass';fl.frequency.value=3400;
 g.gain.setValueAtTime(0,w);g.gain.linearRampToValueAtTime(v*.3,w+.006);g.gain.setValueAtTime(v*.22,w+Math.max(.02,len*.6));g.gain.exponentialRampToValueAtTime(.001,w+len+.03);fl.connect(g).connect(out);
 for(const [t,dt,m] of[['square',-7,1],['square',7,1],['triangle',0,.5]]){const o=ac.createOscillator();o.type=t;o.frequency.value=f*m;o.detune.value=dt;o.connect(fl);o.start(w);o.stop(w+len+.06)}}
function brassT(f,len,v,w){if(!ac||!v)return;const fl=ac.createBiquadFilter(),g=ac.createGain();fl.type='lowpass';fl.Q.value=1.2;fl.frequency.setValueAtTime(500,w);fl.frequency.linearRampToValueAtTime(2900,w+.08);fl.frequency.linearRampToValueAtTime(1500,w+Math.max(.1,len));
 g.gain.setValueAtTime(0,w);g.gain.linearRampToValueAtTime(v*.34,w+.02);g.gain.setValueAtTime(v*.28,w+Math.max(.03,len-.05));g.gain.linearRampToValueAtTime(0,w+len+.05);fl.connect(g).connect(out);
 for(const [dt,m] of[[-6,1],[6,1],[0,.5]]){const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=f*m;o.detune.value=dt;o.connect(fl);o.start(w);o.stop(w+len+.1)}}
function celT(f,len,v,w){if(!ac||!v)return;bellT(f,len*1.5,v*.75,w);pluckT(f,len,v*.5,w,3200)}
function choirT(notes,len,v,w){if(!ac||!v)return;const fl=ac.createBiquadFilter(),g=ac.createGain();fl.type='lowpass';fl.frequency.value=1300;
 g.gain.setValueAtTime(0,w);g.gain.linearRampToValueAtTime(v,w+len*.3);g.gain.setValueAtTime(v,w+len*.7);g.gain.linearRampToValueAtTime(0,w+len);fl.connect(g).connect(out);
 notes.forEach(n=>{for(const [t,dt,m] of[['sawtooth',-9,1],['sawtooth',9,1],['triangle',0,2]]){const o=ac.createOscillator();o.type=t;o.frequency.value=mf(n)*m;o.detune.value=dt;o.connect(fl);o.start(w);o.stop(w+len+.05)}})}
function leadV(ty,f,len,v,w){if(ty==0)superT(f,len,v,w);else if(ty==1)chipT(f,len,v,w);else if(ty==2)brassT(f,len,v,w);else celT(f,len,v,w)}
/* ---- world / jazz / latin instruments ---- */
function woodT(f,v,w){if(!ac||!v)return;const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.setValueAtTime(v,w);g.gain.exponentialRampToValueAtTime(.001,w+.07);o.connect(g).connect(out);o.start(w);o.stop(w+.09)}
function tomT(f,v,w){sweep(f*1.8,f,.26,'sine',v,w);noiseHit(w,v*.25,'lowpass',500,1,.05)}
function marimbaT(f,len,v,w){if(!ac||!v)return;const o=ac.createOscillator(),o2=ac.createOscillator(),g=ac.createGain(),g2=ac.createGain();o.frequency.value=f;o2.frequency.value=f*4;
 g.gain.setValueAtTime(0,w);g.gain.linearRampToValueAtTime(v,w+.004);g.gain.exponentialRampToValueAtTime(.0008,w+len);g2.gain.setValueAtTime(v*.35,w);g2.gain.exponentialRampToValueAtTime(.0008,w+.09);
 o.connect(g).connect(out);o2.connect(g2).connect(out);o.start(w);o2.start(w);o.stop(w+len+.05);o2.stop(w+.12)}
function fluteT(f,len,v,w){if(!ac||!v)return;const o=ac.createOscillator(),lf=ac.createOscillator(),lg=ac.createGain(),g=ac.createGain();lf.frequency.value=5.2;lg.gain.value=14;lf.connect(lg).connect(o.detune);o.frequency.value=f;
 g.gain.setValueAtTime(0,w);g.gain.linearRampToValueAtTime(v,w+.09);g.gain.setValueAtTime(v,w+Math.max(.1,len-.14));g.gain.linearRampToValueAtTime(0,w+len);o.connect(g).connect(out);o.start(w);lf.start(w);o.stop(w+len+.05);lf.stop(w+len+.05);noiseHit(w,v*.18,'bandpass',f*2,3,.12)}
function birdT(v,w){if(!ac)return;const f0=2600+R()*1800,n=2+(R()*3|0);for(let i=0;i<n;i++){const t0=w+i*.11,o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(f0,t0);o.frequency.exponentialRampToValueAtTime(f0*1.5,t0+.07);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(v,t0+.01);g.gain.exponentialRampToValueAtTime(.001,t0+.09);o.connect(g).connect(out);o.start(t0);o.stop(t0+.1)}}
function cricketT(v,w){if(!ac)return;for(let i=0;i<4;i++){const t0=w+i*.045,o=ac.createOscillator(),g=ac.createGain();o.frequency.value=4300;g.gain.setValueAtTime(v,t0);g.gain.setValueAtTime(0,t0+.025);o.connect(g).connect(out);o.start(t0);o.stop(t0+.03)}}
function droneT(f,len,v,w){if(!ac||!v)return;const fl=ac.createBiquadFilter(),g=ac.createGain();fl.type='lowpass';fl.frequency.setValueAtTime(180,w);fl.frequency.linearRampToValueAtTime(440,w+len*.5);fl.frequency.linearRampToValueAtTime(180,w+len);
 g.gain.setValueAtTime(0,w);g.gain.linearRampToValueAtTime(v,w+len*.25);g.gain.setValueAtTime(v,w+len*.75);g.gain.linearRampToValueAtTime(0,w+len);fl.connect(g).connect(out);
 for(const [t,dt,m] of[['sawtooth',-8,1],['sawtooth',8,1],['sine',0,.5]]){const o=ac.createOscillator();o.type=t;o.frequency.value=f*m;o.detune.value=dt;o.connect(fl);o.start(w);o.stop(w+len+.05)}}
function congaT(w,v,hi){sweep(hi?420:250,hi?300:170,.14,'sine',v,w);noiseHit(w,v*.4,'bandpass',hi?2400:900,2,.05)}
function cowbellT(w,v){if(!ac||!v)return;const fl=ac.createBiquadFilter(),g=ac.createGain();fl.type='bandpass';fl.frequency.value=900;fl.Q.value=1.4;g.gain.setValueAtTime(v,w);g.gain.exponentialRampToValueAtTime(.001,w+.12);fl.connect(g).connect(out);
 for(const f of[587,845]){const o=ac.createOscillator();o.type='square';o.frequency.value=f;o.connect(fl);o.start(w);o.stop(w+.14)}}
function saxT(f,len,v,w){if(!ac||!v)return;const o=ac.createOscillator(),lf=ac.createOscillator(),lg=ac.createGain(),fl=ac.createBiquadFilter(),g=ac.createGain();o.type='sawtooth';o.frequency.value=f;lf.frequency.value=5.4;lg.gain.value=0;lg.gain.setValueAtTime(0,w);lg.gain.linearRampToValueAtTime(16,w+.25);lf.connect(lg).connect(o.detune);
 fl.type='lowpass';fl.Q.value=2;fl.frequency.setValueAtTime(900,w);fl.frequency.linearRampToValueAtTime(2100,w+.1);fl.frequency.linearRampToValueAtTime(1300,w+len);
 g.gain.setValueAtTime(0,w);g.gain.linearRampToValueAtTime(v*.5,w+.03);g.gain.setValueAtTime(v*.42,w+Math.max(.04,len-.06));g.gain.linearRampToValueAtTime(0,w+len+.04);o.connect(fl).connect(g).connect(out);o.start(w);lf.start(w);o.stop(w+len+.08);lf.stop(w+len+.08);noiseHit(w,v*.12,'bandpass',2600,2,.08)}
function rhodesT(f,len,v,w){if(!ac||!v)return;const o=ac.createOscillator(),o2=ac.createOscillator(),g=ac.createGain(),g2=ac.createGain();o2.frequency.value=f*2;o.frequency.value=f;
 g.gain.setValueAtTime(0,w);g.gain.linearRampToValueAtTime(v,w+.006);g.gain.exponentialRampToValueAtTime(.0008,w+len);g2.gain.setValueAtTime(0,w);g2.gain.linearRampToValueAtTime(v*.35,w+.004);g2.gain.exponentialRampToValueAtTime(.0008,w+len*.5);
 o.connect(g).connect(out);o2.connect(g2).connect(out);o.start(w);o2.start(w);o.stop(w+len+.05);o2.stop(w+len*.5+.05)}
const rideT=(w,v)=>noiseHit(w,v,'highpass',6500,.6,.35);
/* ---- grooves: one string per instrument, one character per 16th step (X accent, x hit, o open) ---- */
const GR={
 edm:{k:'X...X...X...X...',s:'....X.......X...',h:'x.o.x.o.x.o.x.o.',sl:'x.x.x.x.x.x.x.x.',b:'X..x..X.X..x..x.',st:'..x...x...x...x.'},
 shuf:{k:'X.........x.',s:'......X.....',h:'x.x.x.x.x.o.',sl:'x.x.x.x.x.x.',b:'X.....X..x..',st:'..x...x...x.'},
 latin:{k:'X.......X.......',cl:'X..X..X...X.X...',cg:'..x...x...x...x.',ch:'....X.......X...',cb:'X.x.x.x.X.x.x.x.',mr:'xxxxxxxxxxxxxxxx',sl:'..x...x...x...x.',b:'X..x..x.X..x..x.',st:'..x..x..x..x..x.',bs:'X.......X..X....'},
 jg1:{tl:'X.....x...X.....',tm:'...x.......x.x..',th:'.......x......x.',wd:'....x.......x...',sh:'x.x.x.x.x.x.x.x.'},
 jg2:{tl:'X..X....X.....X.',tm:'.....x...x....x.',th:'..x.....x...x...',wd:'....x...x.......',sh:'xxxxxxxxxxxxxxxx'}};
/* ---- tracks: m = melody "note:sixteenths" (r = rest), ch = one chord per bar, bl = steps per bar (16 = 4/4, 12 = 6/8), px = passes ---- */
const TRK={
 /* MENU: Jingle Bells, bright "din-tlin" bells + sleigh bells */
 m_jingle:{vol:0.87,kind:'bells',bpm:124,px:2,ch:'C C C C F C G G',
  m:'e5:4 e5:4 e5:8 e5:4 e5:4 e5:8 e5:4 g5:4 c5:6 d5:2 e5:16 f5:4 f5:4 f5:6 f5:2 f5:4 e5:4 e5:4 e5:2 e5:2 e5:4 d5:4 d5:4 e5:4 d5:8 g5:8'},
 /* GAME PLAY (only one): fast Christmas-vibe synthwave "Sleigh Rider", sleigh bells + bell sparkles, 16 bars (A minor verse + bright chorus) */
 g_vibe:{vol:0.72,kind:'game',bpm:165,px:1,ful:1,g:'edm',ld:0,ap:0,ar:2,ba:1,ch:'Am F C G Am F G E F G Am Em F G C E',
  m:'e5:3 e5:3 a5:2 g5:2 e5:2 c5:2 r:2 a5:3 a5:3 c6:2 a5:2 f5:2 a5:4 g5:3 g5:3 e5:2 g5:2 c6:6 b5:3 b5:3 g5:2 d6:4 b5:2 r:2 e6:3 e6:3 d6:2 c6:2 a5:2 c6:4 c6:3 c6:3 a5:2 f5:2 a5:2 c6:4 d6:2 d6:2 b5:2 g5:2 b5:2 d6:2 g6:4 e6:4 b5:2 g#5:2 e5:2 g#5:2 b5:2 r:2 c6:3 c6:3 a5:2 c6:2 f6:6 d6:3 d6:3 b5:2 d6:2 g6:6 e6:3 e6:3 c6:2 e6:2 a6:6 g6:3 e6:3 b5:2 e6:2 g6:6 a6:4 g6:2 f6:2 e6:4 c6:4 d6:4 e6:2 f6:2 d6:4 b5:4 c6:4 e6:4 g6:4 e6:4 b5:4 g#5:4 e5:4 g#5:2 b5:2'},
 /* PAUSE: Silent Night as a calm music box */
 p_silent:{vol:0.83,kind:'box',bpm:92,bl:12,px:2,ch:'C C C C G G C C F F C C',
  m:'g4:6 a4:2 g4:4 e4:12 g4:6 a4:2 g4:4 e4:12 d5:8 d5:4 b4:12 c5:8 c5:4 g4:12 a4:8 a4:4 c5:6 b4:2 a4:4 g4:6 a4:2 g4:4 e4:12'},
 /* MONSTER FIGHT (weapon shop + battle): dark jungle chill */
 b_jungle:{vol:0.77,kind:'jungle',bpm:86,px:2,g:'jg1',ch:'Am Am F G Am Am Bb E',
  m:'a4:4 r:2 c5:2 e5:4 r:4 d5:3 c5:3 a4:2 e4:4 r:4 c5:4 a4:2 f4:2 a4:4 c5:4 d5:4 g4:4 b4:4 d5:4 e5:6 d5:2 c5:4 a4:4 a4:2 c5:2 e5:4 g5:4 e5:4 d5:4 bb4:4 f4:4 bb4:4 g#4:4 b4:4 e5:8'}};
const MK={0:'g_vibe',1:'m_jingle',3:'b_jungle',4:'p_silent'};/* mode -> track (game over = silence) */
function parseTrack(tr){const bl=tr.bl||16;let st=0;const ev={};tr.m.trim().split(/\s+/).forEach(t=>{const [nm,l]=t.split(':'),len=+l;if(nm!='r'){const x=/^([a-g])([#b])?(\d)$/.exec(nm);ev[st]={m:12*(+x[3]+1)+SM[x[1]]+(x[2]=='#'?1:x[2]=='b'?-1:0),l:len}}st+=len});
 const IV={'':[0,4,7],m:[0,3,7],'7':[0,4,7,10],m7:[0,3,7,10],maj7:[0,4,7,11]};
 const ch=tr.ch.split(' ').map(c=>{const x=/^([A-G])([#b])?(maj7|m7|7|m)?$/.exec(c),pc=(SM[x[1].toLowerCase()]+(x[2]=='#'?1:x[2]=='b'?-1:0)+12)%12,rt=53+(((pc-5)%12)+12)%12;return{pc,q:x[3]||'',n:IV[x[3]||''].map(i=>rt+i)}});
 return{ev,ch,bars:st/bl,bl}}
function songMusic(tr,P,st,w,e){const bl=P.bl,k=st%bl,L=P.bars*bl,pass=st/L|0,bar=(st/bl|0)%P.bars,kind=tr.kind,G=GR[tr.g]||GR.edm,ch=P.ch[bar%P.ch.length],ev=P.ev[st%L],B2=(tr.ful?bar>=4:bar%8>=4)||pass>0,fill=bar%8==7,on=p=>p&&p[k]&&p[k]!='.',root=KT(ch.pc),sw=e*.66;
 if(kind=='bells'){/* Jingle Bells: din-tlin bells, sleigh bells, oom-pah */
  if(k%4==0)sleighT(w,.075);else if(k%2==0)sleighT(w,.04);
  if(k==0||k==8)kickT(w,.3);if(k==4||k==12)clapT(w,.12);if(k%4==2)hhT(w,.03);
  if(k%4==0)bassT(mf([root,root+7,root,root+7][k>>2]),e*3,.22,w);
  if(k==4||k==12)BUS(()=>ch.n.forEach(n=>pluckT(mf(n),e*3,.03,w,2600)));
  if(k==0)BUS(()=>choirT(ch.n,e*16,pass?.014:.008,w));
  if(k%2==1&&B2)pingT(mf(ch.n[(k>>1)%3]+24),.4,.04,w);else if(k%4==3)pingT(mf(ch.n[(k>>2)%3]+24),.4,.035,w);
  if(fill&&k>=8&&k%2==0)sleighT(w,.05+(k-8)*.01);
  if(ev){const f=mf(ev.m),d=e*ev.l;dingT(f,d,.17,w);pluckT(f,d*.9,.05,w,3000);if(pass)bellT(f*2,d,.07,w);if(ev.l>=8)for(let i=1;i<=3;i++)bellT(f*2,.35,.045,w+i*e*2)}return}
 if(kind=='box'){/* calm music box for pause */
  if(k==0){bassT(mf(root),e*10,.18,w);BUS(()=>choirT(ch.n.slice(0,3),e*bl,.012,w));if(bar%4==3)bellT(mf(root+36),2,.04,w)}
  if(k==6)bassT(mf(root+7),e*5,.1,w);
  if(k%2==0)BUS(()=>pluckT(mf(ch.n[(k>>1)%3]+12),e*3,.022,w,2000));
  if(k==0||k==6)sleighT(w,.022);
  if(ev){const f=mf(ev.m),d=e*ev.l;dingT(f,d*.8,.12,w);pluckT(f,d*.9,.04,w,2400)}return}
 if(kind=='jazz'){/* swing: off-beat 8ths are delayed */
  const sk=k%4==2?sw:0;
  if([0,4,8,12].includes(k))rideT(w,.045);if(k==6||k==14)rideT(w+sw,.032);if(k==4||k==12)hhT(w,.05);
  if(k==0||k==10)kickT(w,.16);if(k==10||(k==6&&bar%2))snareT(w+(k==6?sw:0),.07);
  if(k%4==0){const t3=ch.n[1]-ch.n[0],nr=KT(P.ch[(bar+1)%P.ch.length].pc),sq=[root,root+t3,root+7,nr+(root>nr?1:-1)];bassT(mf(sq[k>>2]),e*3.4,.3,w)}
  if(k==0||k==10)ch.n.forEach(n=>rhodesT(mf(n),e*(k?4:7),.034,w));
  if(k==0&&bar%2==0)BUS(()=>choirT(ch.n.map(n=>n-12),e*32,.006,w));
  if(ev){const f=mf(ev.m);saxT(f,e*ev.l*.92,.17,w+sk);if(ev.l>=6)rhodesT(f*2,.6,.02,w+sk)}return}
 if(kind=='jungle'){/* dark jungle chill: toms, marimba, flute, drone, creatures */
  if(on(G.tl))tomT(70,.42,w);if(on(G.tm))tomT(110,.3,w);if(on(G.th))tomT(170,.22,w);if(on(G.wd))woodT(1300+(bar%2)*200,.06,w);if(on(G.sh))noiseHit(w+(k%4==2?e*.15:0),.016,'highpass',7000,.6,.04);
  if(k==0&&bar%2==0)droneT(mf(root),e*32,.05,w);if(k==0)bassT(mf(root),e*14,.2,w);if(k==10&&B2)bassT(mf(root+12),e*3,.1,w);
  if(k==0&&bar%2==1)BUS(()=>choirT(ch.n.map(n=>n-12),e*16,.007,w));
  if(k%4==2&&R()<.05)birdT(.02,w+R()*e);if(k%4==0&&R()<.06)cricketT(.012,w+R()*e*2);if(bar%4==3&&k==0)noiseHit(w,.06,'lowpass',160,1,1.6);
  if(ev){const f=mf(ev.m),d=Math.min(e*ev.l*.9,1.5);marimbaT(f,d,.15,w);if(ev.l>=6)bellT(f*2,.6,.025,w);if(pass>0&&ev.l>=4)fluteT(f,e*ev.l*.95,.06,w)}return}
 /* game: grooves + latin percussion + brass + arps */
 if(on(G.k)){kickT(w,tr.kv||.62);duck(w,e,tr.dk||.3)}
 if(on(G.s))snareT(w,.34);if(on(G.g))snareT(w,.09);
 if(G.h&&G.h[k]=='x')hhT(w,k%4==2?.05:.035);else if(G.h&&G.h[k]=='o')hhT(w,.05,true);
 if(on(G.sl))sleighT(w,k%4==0?.075:.045);
 if(on(G.cl))woodT(2500,.09,w);if(on(G.cg))congaT(w,.2,0);if(on(G.ch))congaT(w,.22,1);if(on(G.cb))cowbellT(w,G.cb[k]=='X'?.09:.05);if(on(G.mr))noiseHit(w,.02,'highpass',7500,.6,.03);
 if(on(G.b))bassT(mf(root+(G.b[k]=='x'?(tr.bf?7:12):0)),e*2.2,.3,w);
 if(on(G.st))BUS(()=>ch.n.slice(0,3).forEach(n=>pluckT(mf(n),e*2.5,.03,w,2800)));
 if(on(G.bs))ch.n.slice(0,3).forEach(n=>brassT(mf(n+12),e*1.8,.07,w));
 if(k==0)BUS(()=>choirT(ch.n.slice(0,3),e*bl,.013,w));
 if(B2&&tr.ar&&k%tr.ar==0){const sq=[[0,1,2,1],[0,2,1,2],[0,1,2,3]][tr.ap||0],i=sq[(k/tr.ar|0)%4];BUS(()=>{const nn=mf((i<3?ch.n[i]:ch.n[0]+12)+12);if(tr.ba)pingT(nn,.3,.04,w);else pluckT(nn,.16,.024,w,3200)})}
 if(k==0&&bar%4==0)noiseHit(w,.08,'highpass',6000,.6,1.1);
 if(fill){if(k==0)noiseHit(w,.05,'bandpass',500,2,e*bl,9000);if(k>=bl/2&&k%2==0)snareT(w,.1+(k-bl/2)*.03)}
 if(ev){const f=mf(ev.m),d=e*ev.l*.95;leadV(tr.ld,f,d,.16,w);if(ev.l>=6)bellT(f*2,.5,.04,w);if(B2&&ev.l>=4)bellT(f*2,.6,.05,w);if(tr.ld==0&&B2)pluckT(f*2,d,.02,w,3500);if(pass>0)celT(f*2,d,.05,w)}}

/* ===== music player: every track is rendered ONCE in the background into an audio buffer and then simply looped (near-zero CPU, no lag).
   Until a buffer is ready the same track is played live as a fallback, then cross-faded into the buffer. ===== */
const OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext,SR=32000,bufs={},BL={};
let MUS=null,BUFB=null,cur=null,curMode=-2,olds=[];const PC={};
function musInit(){if(MUS)return;MUS=ac.createGain();MUS.gain.value=0;MUS.connect(out);BUFB=ac.createGain();BUFB.gain.value=0;BUFB.connect(out);
 const dl=ac.createDelay(1),fb=ac.createGain(),lp=ac.createBiquadFilter(),wet=ac.createGain();dl.delayTime.value=.21;fb.gain.value=.3;lp.type='lowpass';lp.frequency.value=2600;wet.gain.value=.16;MUS.connect(dl);dl.connect(lp);lp.connect(fb);fb.connect(dl);lp.connect(wet);wet.connect(out)}
function renderTrack(key){return new Promise(done=>{try{const tr=TRK[key],P=PC[key]||(PC[key]=parseTrack(tr)),e=15/tr.bpm,steps=P.bars*P.bl*(tr.px||1),loopN=Math.round(steps*e*SR),tailN=Math.round(1.6*SR),off=new OAC(1,loopN+tailN,SR);
  const o=off.createGain(),mst=off.createGain(),dk=off.createGain(),dl=off.createDelay(1),fb=off.createGain(),lp=off.createBiquadFilter(),wet=off.createGain();
  o.gain.value=tr.vol||1;o.connect(mst);dk.connect(o);dl.delayTime.value=.21;fb.gain.value=.3;lp.type='lowpass';lp.frequency.value=2600;wet.gain.value=.16;o.connect(dl);dl.connect(lp);lp.connect(fb);fb.connect(dl);lp.connect(wet);wet.connect(mst);mst.connect(off.destination);
  let st=0;(function chunk(){const sA=ac,sO=out,sD=DK;ac=off;out=o;DK=dk;try{for(let n=0;n<10&&st<steps;n++,st++)songMusic(tr,P,st,st*e,e)}catch(err){console.error(err)}finally{ac=sA;out=sO;DK=sD}
   if(st<steps){setTimeout(chunk,6);return}
   off.startRendering().then(buf=>{const d=buf.getChannelData(0);for(let i=0;i<tailN;i++)d[i]+=d[loopN+i];bufs[key]=buf;BL[key]=loopN/SR;done()}).catch(err=>{console.error(err);done()})})()}catch(err){console.error(err);done()}})}
async function renderAll(){if(!OAC)return;if(!noise){const nb=new OAC(1,1,SR).createBuffer(1,SR*1.5|0,SR),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=R()*2-1;noise=nb}
 for(const k of['m_jingle','g_vibe','b_jungle','p_silent']){await renderTrack(k);await new Promise(r=>setTimeout(r,40))}}
setTimeout(renderAll,60);
function trackStart(key,t0){const tr=TRK[key],P=PC[key]||(PC[key]=parseTrack(tr)),g=ac.createGain(),dk=ac.createGain();g.gain.value=tr.vol||1;dk.connect(g);g.connect(MUS);
 return{type:'rt',key,tr,P,g,dk,e:15/tr.bpm,steps:P.bars*P.bl*(tr.px||1),st:0,t:t0}}
function playBuf(key,now,fade){const src=ac.createBufferSource(),g=ac.createGain();src.buffer=bufs[key];src.loop=true;src.loopStart=0;src.loopEnd=BL[key];g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(1,now+fade);src.connect(g);g.connect(BUFB);src.start(now);return{type:'buf',key,g,src}}
function stopCur(now,fade){if(!cur)return;const c=cur;cur=null;c.g.gain.cancelScheduledValues(now);c.g.gain.setTargetAtTime(0,now,fade/4);if(c.type=='buf')try{c.src.stop(now+fade+.4)}catch(e){}olds.push({g:c.g,until:now+fade+2.5})}
function modeNow(){return fight?3:paused?4:run?0:over?-1:1}
setInterval(()=>{if(!ac||!out)return;musInit();const now=ac.currentTime,mode=modeNow(),vol=document.hidden?0:set.mv/10*.9;
 MUS.gain.setTargetAtTime(vol,now,.08);BUFB.gain.setTargetAtTime(vol,now,.08);
 olds=olds.filter(o=>{if(now>o.until){try{o.g.disconnect()}catch(e){}return false}return true});
 if(mode!=curMode){stopCur(now,.2);curMode=mode;const k=MK[mode];if(k)cur=bufs[k]?playBuf(k,now,.15):trackStart(k,now+.05)}
 else if(cur&&cur.type=='rt'&&bufs[cur.key]){const k=cur.key;stopCur(now,.9);cur=playBuf(k,now,.9)}
 if(!cur||cur.type!='rt')return;
 if(vol<.002){cur.t=Math.max(cur.t,now+.3);return}
 if(cur.t<now-.15){const skip=Math.ceil((now+.05-cur.t)/cur.e);cur.st+=skip;cur.t+=skip*cur.e}
 const horizon=now+.7;let n=0;
 while(cur.t<horizon&&n++<48){if(cur.st>=cur.steps)cur.st=0;
  const sO=out,sD=DK;out=cur.g;DK=cur.dk;try{songMusic(cur.tr,cur.P,cur.st,cur.t,cur.e)}catch(err){console.error(err)}out=sO;DK=sD;cur.st++;cur.t+=cur.e}},50);
/* game */
let view='main',gm=0,bossN=0,slg=0,slUsed=0,fight=null,bossAt=1750,spawnT=0,ground=0,fairK=0,run=false,paused=false,lane=0,vy=0,y=0,slide=0,speed=16,dist=0,stars=0,mag=0,board=0,boards=3,fly=0,inv=0,near=0,t=0,shake=0,zoneName,best=0;
best=saveSystem.readNumber('xr_best');
function flash(id,text){const e=$(id);e.textContent=text;e.style.opacity=1;clearTimeout(e.t);e.t=setTimeout(()=>e.style.opacity=0,1300)}
function show(title,btn,main){$('menu').style.display='block';document.body.classList.add('ui');view=main?'main':'dlg';
 mainMenu.setVisible(main);$('dlg').style.display=main?'none':'block';$('locker').style.display=$('opt').style.display=$('donate').style.display=$('privacy').style.display='none';
 $('arena').style.display=$('armory').style.display=$('hb').style.display=$('sl').style.display='none';pauseMenu.setVisible(false);noteBest();if(!main)gameOver.present(title,btn);window.hideLiveAd&&hideLiveAd();window.nextAd&&nextAd();setAlert(false);setDot();if(main||over)checkMissions();window.signPrompt&&signPrompt()}
function home(){run=paused=false;dist=0;bossAt=gm?1e9:BOSS_MILESTONES[0];bossN=0;slg=slUsed=0;sleigh.visible=false;MS.forEach(q=>q.live=0);fight=null;reset();lane=0;pl.position.x=0;vy=y=ground=slide=dist=stars=mag=board=fly=inv=near=0;speed=16;boards=sv.bp;zoneName='';show('The crazy snowman is coming! Best '+best+' m','PLAY',true)}
let over=false;
function start(){initAudio();try{if(matchMedia('(pointer:coarse)').matches)document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}
 if(over){home();over=false}
 if(!paused){near=5;si=0}
 paused=false;run=true;$('menu').style.display='none';document.body.classList.remove('ui');body.rotation.y=0;view='';$('hb').style.display='';pauseMenu.setVisible(true);$('sl').style.display=sv.sleigh?'':'none';$('go').blur()}
$('go').onclick=start;$('hm').onclick=()=>{over=false;home()};
let sv={coins:0,own:[],ch:0,suit:0,bd:0,rk:0,bp:3,gift:'',best:0,cl:[],wp:[0],w:0,inv:{fb:0,ice:0,thd:0,met:0,heal:0},sleigh:0,seen:0,cart:0,car:0,veh:0,rid:0,mv:0};
Object.assign(sv,saveSystem.readJSON('xr_shop',{}));
if(sv.mv!=2){sv.mv=2;sv.cl=[]}sv.sleigh=0;/* v8: new mission list, old claims reset; the old 🦌 ride button is replaced by the Reindeer Cart */

const hm2=new T.MeshStandardMaterial({color:0xffffff,roughness:.48,metalness:.18});hover.children[0].material=hm2;
function counts(){document.querySelectorAll('.wc').forEach(e=>e.textContent=sv.coins);document.querySelectorAll('.wb').forEach(e=>e.textContent=sv.bp);$('bs').textContent=best+'m'}
const save=()=>{saveSystem.writeJSON('xr_shop',sv);counts()};
function look(c,suit,bd){wear(c);if(suit)C1.color.setHex(SUITS[suit]);hm2.color.setHex(BOARDS[bd])}
function dress(){look(sv.ch,sv.suit,sv.bd);counts()}
/* 3D portraits for the tiles */
let s2,c2;const pics={};
function pic(tab,i){const key=tab+i+(tab=='suit'?'-'+sv.ch:'');if(pics[key])return pics[key];
 if(!s2){s2=new T.Scene();s2.add(new T.HemisphereLight(0xffffff,0x665588,1.1));c2=new T.PerspectiveCamera(40,200/190,.1,50)}
 const bd=tab=='bd';look(tab=='ch'?i:sv.ch,tab=='suit'?i:sv.suit,bd?i:sv.bd);
 s2.add(pl);pl.position.set(0,0,0);body.rotation.set(0,0,0);body.scale.y=1;body.position.y=0;body.visible=!bd;hover.visible=bd;jet.visible=false;carG.visible=sleigh.visible=false;pl.rotation.y=0;
 if(bd){c2.position.set(2.2,2.2,-1.6);c2.lookAt(0,-.1,0)}else{c2.position.set(1.2,2.1,-4.6);c2.lookAt(0,1.45,0)}
 const image=renderPortrait(s2,c2);scene.add(pl);body.visible=true;hover.visible=false;return pics[key]=image}
/* locker: [id, name, price, value] */

const KEY={ch:'ch',suit:'suit',bd:'bd',upg:'rk'};
let tab='ch',sel=0;
const has=it=>it[0]!='bp'&&(!it[2]||sv.own.includes(it[0]));
function draw(){if(tab=='fi'){drawFi();return}if(tab=='rd'){drawRd();return}const L=LIST[tab],box=$('tiles');
 renderShopGrid(box,L,(it,i)=>{const b=document.createElement('button'),on=sv[KEY[tab]]==it[3]&&tab!='upg';b.className='tile'+(i==sel?' on':'');
  b.innerHTML=(tab=='upg'?`<em>${it[4]}</em>`:`<img alt="" src="${pic(tab,i)}">`)+`<span>${it[1]}</span><u>${on?'✔ Selected':has(it)?'Owned':'⭐ '+it[2]}</u>`;return b;
 },(i)=>{sel=i;beep(700,.08,'sine',.1);draw()});
 const it=L[sel];look(tab=='ch'?it[3]:sv.ch,tab=='suit'?it[3]:sv.suit,tab=='bd'?it[3]:sv.bd);
 $('nm').textContent=it[1];$('sub').textContent={ch:'Winter Runner',suit:'Outfit',bd:'Hoverboard',upg:'Power Upgrade'}[tab];
 $('act').textContent=has(it)?(sv[KEY[tab]]==it[3]?'✔ SELECTED':'SELECT'):'BUY ⭐ '+it[2];
 document.querySelectorAll('[data-t]').forEach(b=>b.className=b.dataset.t==tab?'on':'');counts()}
$('act').onclick=()=>{
 if(tab=='fi'){buyFi();return}
 if(tab=='rd'){useRd();return}
 const it=LIST[tab][sel];
 if(!has(it)){
  if(it[0]=='bp'){
   if(!ProgressionSystem.purchase(sv,it[2],()=>{sv.bp+=3;boards=sv.bp})){flash('pop','⭐ Not enough coins!');return}
   beep(1200,.3,'triangle',.15);save();draw();return
  }
  if(!ProgressionSystem.purchase(sv,it[2],()=>sv.own.push(it[0]))){flash('pop','⭐ Not enough coins!');return}
  beep(1200,.3,'triangle',.15)
 }
 sv[KEY[tab]]=it[3];save();draw()
};
function locker(to){tab=to;sel=Math.max(0,LIST[tab].findIndex(i=>i[3]==sv[KEY[tab]]));view='locker';$('main').style.display='none';$('locker').style.display='block';draw()}
document.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>locker(b.dataset.o));
document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>locker(b.dataset.t));
$('x').onclick=()=>{view='main';$('locker').style.display='none';$('main').style.display='block';dress()};
mainMenu.bind({play:()=>playMode(0),freePlay:()=>playMode(1),missions:openMap,settings:()=>$('opt').style.display='block'});
$('mapx').onclick=()=>{$('mapbox').style.display='none'};$('sl').onclick=()=>{sleighGo();$('sl').blur()};
$('dnb').onclick=()=>$('donate').style.display='block';$('dx').onclick=()=>$('donate').style.display='none';
$('pvb').onclick=()=>{$('privacy').style.display='block';$('pvtxt').scrollTop=0};$('pvx').onclick=()=>$('privacy').style.display='none';
$('bcopy').onclick=async()=>{const b=$('bcopy');let ok=false;try{await navigator.clipboard.writeText('824385234');ok=true}catch(e){try{const r=document.createRange();r.selectNodeContents($('bid'));const q=getSelection();q.removeAllRanges();q.addRange(r);ok=document.execCommand('copy');q.removeAllRanges()}catch(e2){}}
 b.textContent=ok?'✔ Copied!':'Press & hold the ID to copy';setTimeout(()=>b.textContent='📋 Copy ID',2000)};$('ok').onclick=()=>$('opt').style.display='none';
$('gift').onclick=()=>{const d=new Date().toDateString();if(sv.gift==d){flash('pop','Come back tomorrow 🎁');return}sv.gift=d;sv.coins+=30;save();flash('pop','🎁 +⭐30')};
dress();
/* ===== missions ===== */
const missionRewards=[
 ()=>{sv.inv.fb+=2},
 ()=>{sv.coins+=100},
 ()=>setTimeout(openCard,250),
 ()=>{sv.cart=1},
 ()=>{sv.car=1}
];
const MS=MISSION_DEFINITIONS.map((mission,index)=>({...mission,r:missionRewards[index],live:0}));
const done=i=>MissionSystem.isComplete(sv.best,MS[i]);
const claimed=i=>MissionSystem.isClaimed(sv.cl,i);
const pending=()=>MissionSystem.nextClaimable(MS,sv.best,sv.cl);
function noteBest(){if(!gm&&(dist|0)>sv.best){sv.best=scoreSystem.recordBest(dist,sv.best);save()}}
function checkLive(){if(dist>sv.best)sv.best=scoreSystem.recordBest(dist,sv.best);MS.forEach((q,i)=>{if(!q.live&&dist>=q.m&&!claimed(i)){q.live=1;flash('pop','🎯 Mission complete: '+q.m+' m!');beep(1400,.4,'triangle',.15)}})}
function setDot(){$('mdot').style.display=pending()>=0||!sv.seen?'block':'none'}
function playMode(m){gm=m;bossAt=m?1e9:BOSS_MILESTONES[0];bossN=0;start()}
function checkMissions(){const i=pending(),b=$('mdone');if(i<0||$('card').style.display=='flex'){hideMissionReward(b);return}
 presentMissionReward({dialog:b,titleElement:$('mdt'),prizeElement:$('mdp'),mission:MS[i],onClaim:()=>claim(i)})}
function claim(i){if(claimed(i)||!done(i))return;MS[i].r();sv.cl.push(i);save();beep(1200,.3,'triangle',.15);flash('pop','🎁 '+MS[i].s+'!');$('mdone').style.display='none';setDot();if($('mapbox').style.display=='block')openMap();else setTimeout(checkMissions,600)}
function openMap(){sv.seen=1;save();setDot();$('mdone').style.display='none';const D='M60 540 C20 450 300 470 290 390 S50 330 70 260 S310 200 275 130 S120 70 180 35',th=[0,2000,3800,4100,10000,15000],fr=[.03,.17,.31,.5,.75,.97];
 let pr=fr[5];for(let i=1;i<6;i++)if(sv.best<th[i]){pr=fr[i-1]+(fr[i]-fr[i-1])*(sv.best-th[i-1])/(th[i]-th[i-1]);break}
 let deco='';for(const [e,x,y,z] of[['🌙',300,50,30],['🎄',30,110,34],['🎄',320,300,30],['🏠',40,420,32],['🛖',320,480,30],['⛄',150,500,30],['🎄',200,300,28],['🎁',110,150,24],['❄️',60,40,20],['❄️',240,100,18],['⭐',150,20,16]])deco+=`<text x="${x}" y="${y}" font-size="${z}">${e}</text>`;
 deco='<ellipse cx="90" cy="580" rx="260" ry="70" fill="#eef4ff"/><ellipse cx="300" cy="590" rx="230" ry="80" fill="#fff"/>'+deco;
 $('mapsvg').innerHTML=`<svg viewBox="0 0 360 580" width="100%"><defs><linearGradient id="mg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1a5c"/><stop offset=".6" stop-color="#3b2a7a"/><stop offset="1" stop-color="#e98a7a"/></linearGradient></defs><rect width="360" height="580" rx="16" fill="url(#mg)"/>${deco}<path id="mrd" d="${D}" fill="none" stroke="#2c2146" stroke-width="26" stroke-linecap="round"/><path d="${D}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-dasharray="9 9"/><path id="mpr" d="${D}" fill="none" stroke="#ffd83d" stroke-width="9" stroke-linecap="round"/><g id="mnd"></g></svg>`;
 const rd=$('mrd'),L=rd.getTotalLength(),pg=$('mpr');pg.style.strokeDasharray=L;pg.style.strokeDashoffset=L*(1-pr);
 let h='';MS.forEach((q,i)=>{const p=rd.getPointAtLength(L*fr[i+1]),c=claimed(i)?'#2fa84f':done(i)?'#ffc61a':'#6b6b8a',ic=claimed(i)?'✔':done(i)?'🎁':'🔒',right=p.x<180;
  h+=`<g data-i="${i}" style="cursor:pointer"><circle cx="${p.x}" cy="${p.y}" r="34" fill="transparent"/><circle cx="${p.x}" cy="${p.y}" r="22" fill="${c}" stroke="#fff" stroke-width="4"/><text x="${p.x}" y="${p.y+7}" text-anchor="middle" font-size="20" fill="#fff">${ic}</text>
  <text x="${p.x+(right?32:-32)}" y="${p.y-2}" text-anchor="${right?'start':'end'}" font-size="15" font-weight="900" fill="#fff" stroke="#1a1040" stroke-width="3" paint-order="stroke">${q.m} m</text>
  <text x="${p.x+(right?32:-32)}" y="${p.y+16}" text-anchor="${right?'start':'end'}" font-size="12" font-weight="800" fill="#ffe9a8" stroke="#1a1040" stroke-width="3" paint-order="stroke">${claimed(i)?(i==2?'Completed ✔ 💌 Tap':'Completed ✔'):q.s}</text></g>`});
 const sp=rd.getPointAtLength(L*pr);h+=`<text x="${sp.x-14}" y="${sp.y+8}" font-size="26" style="pointer-events:none">🛷</text>`;$('mnd').innerHTML=h;
 $('mnd').querySelectorAll('[data-i]').forEach(g=>g.onclick=()=>{const i=+g.dataset.i;if(done(i)&&!claimed(i))claim(i);else if(i==2&&claimed(i))openCard();else flash('pop',claimed(i)?'Already completed ✔':MS[i].t+' in PLAY GAME')});
 $('mapnote').innerHTML='Best run in PLAY GAME: '+(+sv.best||0)+' m'+(claimed(2)?'<br><small>💌 Tap 4100 m to view your card</small>':'');$('mapbox').style.display='block'}
/* ===== Christmas card ===== */
function openCard(){$('card').style.display='flex';$('mdone').style.display='none';const go=()=>drawCard($('cardcv'));document.fonts&&document.fonts.load?document.fonts.load('80px "Mountains of Christmas"').then(go,go):go()}
function drawCard(cv){const W=720,H=1000,x=cv.getContext('2d');cv.width=W;cv.height=H;
 const F='"Mountains of Christmas",Georgia,serif',dm=MS[2].m,nm=window.cardName||'A Christmas Rush Runner';let sd=7;const rn=()=>(sd=sd*16807%2147483647)/2147483647;
 const spark=(cx,cy,r,c)=>{x.fillStyle=c||'#fff';x.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,q=i%2?r*.26:r;x.lineTo(cx+Math.cos(a)*q,cy+Math.sin(a)*q)}x.closePath();x.fill()};
 const gl=(c,b)=>{x.shadowColor=c;x.shadowBlur=b},ng=()=>{x.shadowBlur=0};
 const ell=(cx,cy,rx,ry,c)=>{x.fillStyle=c;x.beginPath();x.ellipse(cx,cy,rx,ry,0,0,7);x.fill()};
 const tri=(ax,ay,bx,by,cx,cy,c)=>{x.fillStyle=c;x.beginPath();x.moveTo(ax,ay);x.lineTo(bx,by);x.lineTo(cx,cy);x.closePath();x.fill()};
 const BC=['#ff3355','#ffd83d','#44bbff','#7cff4d','#ff8cf0'];
 /* sky + aurora + stars */
 let g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#040a38');g.addColorStop(.36,'#2b2a78');g.addColorStop(.6,'#8d3f8e');g.addColorStop(.76,'#f27c7c');g.addColorStop(1,'#ffc98e');x.fillStyle=g;x.fillRect(0,0,W,H);
 for(let k=0;k<3;k++){const a=x.createLinearGradient(0,230,0,560);a.addColorStop(0,'rgba(0,0,0,0)');a.addColorStop(.5,['rgba(90,255,190,.30)','rgba(130,170,255,.26)','rgba(255,130,220,.20)'][k]);a.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=a;x.beginPath();x.moveTo(0,600);for(let i=0;i<=W;i+=20)x.lineTo(i,330+k*34+Math.sin(i/90+k*2)*48);x.lineTo(W,600);x.fill()}
 for(let i=0;i<190;i++){x.globalAlpha=.3+rn()*.7;const sx=rn()*W,sy=rn()*H*.55,r=rn()*1.7+.4;if(i%10==0)spark(sx,sy,r*5.5,'#fff6c8');else{x.fillStyle='#fff';x.beginPath();x.arc(sx,sy,r,0,7);x.fill()}}x.globalAlpha=1;
 /* moon + Santa's sleigh */
 const mx=565,my=445;let mg=x.createRadialGradient(mx,my,40,mx,my,150);mg.addColorStop(0,'rgba(255,246,213,.55)');mg.addColorStop(1,'rgba(255,246,213,0)');x.fillStyle=mg;x.fillRect(mx-160,my-160,320,320);
 gl('#fff6d5',36);ell(mx,my,58,58,'#fff6d5');ng();ell(mx-18,my-12,11,11,'#efe2b8');ell(mx+16,my+18,8,8,'#efe2b8');ell(mx+20,my-22,6,6,'#efe2b8');
 x.save();x.translate(mx-108,my-12);x.scale(.62,.62);x.fillStyle='#150b34';x.strokeStyle='#150b34';x.lineWidth=5;
 x.beginPath();x.moveTo(-60,-10);x.lineTo(-48,-36);x.lineTo(40,-36);x.quadraticCurveTo(62,-30,64,-8);x.lineTo(44,8);x.lineTo(-50,8);x.closePath();x.fill();
 x.beginPath();x.moveTo(-66,18);x.lineTo(54,18);x.quadraticCurveTo(80,18,76,-6);x.stroke();
 ell(-16,-48,11,11,'#150b34');tri(-26,-52,-6,-52,2,-76,'#150b34');ell(-36,-44,16,14,'#150b34');
 for(let i=0;i<3;i++){const dx=100+i*66,by=-4-i*3;x.lineWidth=3;x.beginPath();x.moveTo(60,-6);x.lineTo(dx-6,by);x.stroke();
  ell(dx+6,by,26,11,'#150b34');ell(dx+30,by-17,8,8,'#150b34');x.lineWidth=3;x.beginPath();x.moveTo(dx+30,by-22);x.lineTo(dx+26,by-40);x.moveTo(dx+27,by-33);x.lineTo(dx+18,by-40);x.moveTo(dx+31,by-26);x.lineTo(dx+40,by-38);x.stroke();
  x.lineWidth=4;for(const [lx,lr] of[[-14,.7],[-4,-.4],[14,.6],[24,-.5]]){x.beginPath();x.moveTo(dx+lx,by+8);x.lineTo(dx+lx+lr*12,by+30);x.stroke()}}
 gl('#ff2a2a',18);ell(100+2*66+40,-4-6-17,6,6,'#ff2a2a');ng();x.restore();
 for(let i=0;i<3;i++){spark(mx-160-i*24,my-6+Math.sin(i)*6,7-i,i%2?'#ffe9a0':'#fff')}
 /* mountains, hills, village */
 tri(-40,720,150,520,340,720,'#6d79c8');tri(200,720,400,490,610,720,'#5a67b8');tri(430,720,640,540,800,720,'#7a86d2');
 tri(150,520,118,566,182,560,'#fff');tri(400,490,360,550,440,552,'#fff');tri(640,540,610,586,672,580,'#fff');
 ell(150,800,420,150,'#cfdcff');ell(600,820,420,150,'#e4ecff');
 const pine=(px,py,sc)=>{x.fillStyle='#5a3212';x.fillRect(px-3*sc,py-4*sc,6*sc,14*sc);for(let i=0;i<3;i++){const w=(34-i*8)*sc,yy=py-i*20*sc;tri(px,yy-34*sc,px-w,yy,px+w,yy,i%2?'#1f8a4e':'#17703f');tri(px,yy-34*sc,px-w*.45,yy-14*sc,px+w*.45,yy-14*sc,'rgba(255,255,255,.85)')}};
 const house=(hx,hy,w,h,wall,roof)=>{x.fillStyle=wall;x.fillRect(hx-w/2,hy-h,w,h);tri(hx-w/2-10,hy-h,hx,hy-h-w*.5,hx+w/2+10,hy-h,roof);tri(hx-w/2-4,hy-h-3,hx,hy-h-w*.5+6,hx+w/2+4,hy-h-3,'rgba(255,255,255,.9)');
  x.fillStyle='#5a3212';x.fillRect(hx+w*.12,hy-h*.5,w*.2,h*.5);gl('#ffd24d',16);x.fillStyle='#ffe27a';x.fillRect(hx-w*.36,hy-h*.72,w*.26,w*.26);ng();x.fillStyle='#fff';x.fillRect(hx-w*.24,hy-h*.72,2,w*.26);
  x.fillStyle='#7a4a22';x.fillRect(hx+w*.22,hy-h-w*.4,12,26);for(let i=0;i<3;i++){x.globalAlpha=.5-i*.14;ell(hx+w*.22+8+i*7,hy-h-w*.4-14-i*16,8+i*3,8+i*3,'#fff')}x.globalAlpha=1};
 house(120,775,100,64,'#c0485a','#7a2a3a');house(250,790,84,56,'#e0a040','#8a3f2a');house(520,780,96,60,'#4f87d6','#2d4a8a');house(640,800,80,52,'#d86b8a','#6b2a5a');
 pine(40,800,1);pine(190,800,.8);pine(360,810,.7);pine(430,800,.9);pine(700,820,1.1);
 ell(180,960,520,150,'#f2f6ff');ell(620,975,480,140,'#fff');
 /* Christmas tree */
 const tx=W/2,ty=880;x.fillStyle='#5a3212';x.fillRect(tx-24,ty-14,48,54);
 for(let i=0;i<4;i++){const w=262-i*54,y0=ty-30-i*92;x.fillStyle=i%2?'#1f8e50':'#15723f';x.beginPath();x.moveTo(tx,y0-124);x.lineTo(tx-w/2,y0);x.lineTo(tx+w/2,y0);x.closePath();x.fill();
  tri(tx,y0-124,tx-26,y0-96,tx+26,y0-96,'rgba(255,255,255,.9)');
  x.strokeStyle='#ffd83d';x.lineWidth=5;gl('#ffd83d',10);x.beginPath();x.moveTo(tx-w*.4,y0-12);x.quadraticCurveTo(tx,y0+12,tx+w*.4,y0-12);x.stroke();ng()}
 for(let i=0;i<34;i++){const yy=470+rn()*390,half=(yy-440)*.34;x.fillStyle=BC[i%5];gl(x.fillStyle,14);x.beginPath();x.arc(tx+(rn()*2-1)*half,yy,8.5,0,7);x.fill()}ng();
 gl('#ffe14d',44);x.fillStyle='#ffe14d';x.beginPath();for(let i=0;i<10;i++){const r=i%2?15:36,a=i*Math.PI/5-Math.PI/2;x.lineTo(tx+Math.cos(a)*r,432+Math.sin(a)*r)}x.fill();ng();
 const box=(bx,by,w,h,c1,c2)=>{x.fillStyle=c1;x.fillRect(bx,by-h,w,h);x.fillStyle=c2;x.fillRect(bx+w/2-6,by-h,12,h);x.fillRect(bx,by-h*.55,w,10);ell(bx+w/2-12,by-h-6,13,8,c2);ell(bx+w/2+12,by-h-6,13,8,c2)};
 box(210,905,84,62,'#d61f3c','#ffd83d');box(300,912,66,46,'#2b6fd6','#fff');box(380,908,78,56,'#1f9d55','#ffd83d');box(466,902,70,66,'#8b3fd1','#ffd83d');
 /* snowman + candy canes */
 const sx=120,sy=925;ell(sx,sy-20,44,44,'#fff');ell(sx,sy-78,32,32,'#fff');ell(sx,sy-124,23,23,'#fff');
 x.fillStyle='#222';x.fillRect(sx-24,sy-158,48,8);x.fillRect(sx-15,sy-190,30,34);x.fillStyle='#d61f3c';x.fillRect(sx-15,sy-165,30,8);
 ell(sx-8,sy-128,3,3,'#111');ell(sx+8,sy-128,3,3,'#111');tri(sx,sy-122,sx+30,sy-117,sx,sy-112,'#ff7a1a');
 x.fillStyle='#d61f3c';x.fillRect(sx-27,sy-104,54,10);x.fillRect(sx+14,sy-100,10,34);for(let i=0;i<3;i++)ell(sx,sy-84+i*20,4,4,'#222');
 x.strokeStyle='#5a3212';x.lineWidth=5;x.beginPath();x.moveTo(sx-34,sy-82);x.lineTo(sx-78,sy-112);x.moveTo(sx+34,sy-82);x.lineTo(sx+78,sy-108);x.stroke();
 const cane=(cx,cy,h)=>{x.lineCap='round';x.lineWidth=15;x.strokeStyle='#fff';x.beginPath();x.moveTo(cx,cy);x.lineTo(cx,cy-h);x.arc(cx+17,cy-h,17,Math.PI,0);x.stroke();x.lineWidth=15;x.strokeStyle='#e0183a';x.setLineDash([11,11]);x.beginPath();x.moveTo(cx,cy);x.lineTo(cx,cy-h);x.arc(cx+17,cy-h,17,Math.PI,0);x.stroke();x.setLineDash([]);x.lineCap='butt'};
 cane(600,930,110);cane(650,935,90);
 /* garland lights across the top */
 x.strokeStyle='#103a2a';x.lineWidth=5;x.beginPath();x.moveTo(30,40);for(let i=0;i<=6;i++)x.quadraticCurveTo(30+i*110+55,92,30+(i+1)*110,40);x.stroke();
 for(let i=0;i<14;i++){const px=60+i*48,py=48+Math.sin(i*Math.PI/1.2)*0+Math.abs(Math.sin((px-30)/110*Math.PI))*46;gl(BC[i%5],18);ell(px,py+8,8,11,BC[i%5])}ng();
 /* falling snow */
 for(let i=0;i<110;i++){x.globalAlpha=.4+rn()*.6;x.fillStyle='#fff';x.beginPath();x.arc(rn()*W,rn()*H,rn()*3.2+.8,0,7);x.fill()}x.globalAlpha=1;
 /* gold frame + holly corners */
 x.strokeStyle='#ffd83d';x.lineWidth=10;x.strokeRect(22,22,W-44,H-44);x.lineWidth=3;x.strokeRect(42,42,W-84,H-84);
 const holly=(cx,cy,r)=>{x.save();x.translate(cx,cy);x.rotate(r);for(const a of[-.7,.7]){x.fillStyle='#1f8e50';x.beginPath();x.ellipse(Math.sin(a)*20,-Math.cos(a)*14,24,10,a*1.4,0,7);x.fill()}for(const [bx,by] of[[-7,4],[7,4],[0,-6]]){gl('#ff3355',8);ell(bx,by,7,7,'#e0183a');ng()}x.restore()};
 holly(42,42,.8);holly(W-42,42,-.8);holly(42,H-42,2.4);holly(W-42,H-42,-2.4);
 /* title ribbon */
 x.fillStyle='#8f0f26';tri(70,120,120,120,92,160,'#8f0f26');x.beginPath();x.moveTo(60,112);x.lineTo(130,112);x.lineTo(130,198);x.lineTo(60,198);x.lineTo(82,155);x.closePath();x.fill();
 x.beginPath();x.moveTo(660,112);x.lineTo(590,112);x.lineTo(590,198);x.lineTo(660,198);x.lineTo(638,155);x.closePath();x.fill();
 let rg=x.createLinearGradient(0,100,0,190);rg.addColorStop(0,'#ee2f4d');rg.addColorStop(1,'#b3122f');x.fillStyle=rg;x.shadowColor='#0008';x.shadowBlur=14;x.fillRect(100,100,520,92);ng();
 x.fillStyle='rgba(255,255,255,.22)';x.fillRect(100,104,520,5);x.fillStyle='rgba(0,0,0,.2)';x.fillRect(100,184,520,6);
 x.textAlign='center';let fs=84;x.font='900 '+fs+'px '+F;while(x.measureText('Merry Christmas').width>480)x.font='900 '+(fs-=4)+'px '+F;
 x.lineJoin='round';x.lineWidth=8;x.strokeStyle='#6b0a1c';x.strokeText('Merry Christmas',W/2,172);x.fillStyle='#fff3c4';gl('#0007',6);x.fillText('Merry Christmas',W/2,172);ng();
 x.font='700 26px Georgia,serif';x.fillStyle='#ffd83d';gl('#000a',6);try{x.letterSpacing='3px'}catch(e){}x.fillText('✦ GRAND CHRISTMAS WISH CARD ✦',W/2,238);try{x.letterSpacing='0px'}catch(e){}
 x.font='italic 27px Georgia,serif';x.fillStyle='#fff';['May your days be merry and bright,','your heart warm, your road long,','and every dream a great success!'].forEach((l,i)=>x.fillText(l,W/2,290+i*38));ng();
 /* achievement seal */
 const ax=122,ay=455;gl('#ffd83d',20);ell(ax,ay,62,62,'#e8a812');ng();ell(ax,ay,54,54,'#ffd83d');x.strokeStyle='#b57a0c';x.lineWidth=3;x.beginPath();x.arc(ax,ay,46,0,7);x.stroke();
 x.fillStyle='#d61f3c';tri(ax-26,ay+50,ax-50,ay+100,ax-8,ay+84,'#d61f3c');tri(ax+26,ay+50,ax+50,ay+100,ax+8,ay+84,'#b3122f');
 x.fillStyle='#7a1230';x.font='900 30px Georgia,serif';x.fillText(dm+' m',ax,ay+4);x.font='800 12px Georgia,serif';x.fillText('MISSION',ax,ay-18);x.fillText('COMPLETE',ax,ay+24);spark(ax,ay-36,8,'#fff');
 /* signature */
 x.font='700 25px Georgia,serif';x.fillStyle='#7a1230';x.fillText('— '+nm+' —',W/2,953);x.font='600 18px Georgia,serif';x.fillStyle='#8a3f5a';x.fillText('Christmas Rush · '+new Date().getFullYear(),W/2,978)}
$('cx').onclick=()=>{$('card').style.display='none';setTimeout(checkMissions,300)};
$('cdl').onclick=()=>{const a=document.createElement('a');a.href=$('cardcv').toDataURL('image/png');a.download='christmas-wish-card.png';a.click()};
$('csh').onclick=()=>$('cardcv').toBlob(b=>{const f=new File([b],'christmas-wish-card.png',{type:'image/png'});if(navigator.canShare&&navigator.canShare({files:[f]}))navigator.share({files:[f],title:'My Christmas Rush card'}).catch(()=>{});else{$('cdl').onclick();flash('pop','Sharing is not supported here, so the card was downloaded')}});
/* ===== reindeer sleigh ===== */
const sleigh=grp(pl);sleigh.visible=false;
m(sleigh,'box',0xc4162f,1.9,.5,3,0,.5,.3);m(sleigh,'box',0xc4162f,1.9,1,.35,0,.95,1.8);m(sleigh,'box',0xffd83d,.14,.14,3.6,-.8,.12,.3);m(sleigh,'box',0xffd83d,.14,.14,3.6,.8,.12,.3);m(sleigh,'ball',0x1f9d55,1.1,.9,1,0,1,1.2);
m(sleigh,'box',0x2b6fd6,.55,.55,.55,-.5,1.0,1.35);m(sleigh,'box',0xffd83d,.58,.1,.58,-.5,1.0,1.35);m(sleigh,'box',0x8b3fd1,.5,.46,.5,.5,.98,1.4);m(sleigh,'box',0xffd83d,.1,.48,.52,.5,.98,1.4);
m(sleigh,'ball',bulbs[0],.2,.2,.2,-.98,1.05,-.7);m(sleigh,'ball',bulbs[1],.2,.2,.2,.98,1.05,-.7);m(sleigh,'ball',bulbs[2],.2,.2,.2,-.98,1.05,.5);m(sleigh,'ball',bulbs[3],.2,.2,.2,.98,1.05,.5);
const trail=[];for(let i=0;i<7;i++)trail.push(m(sleigh,'star',i%2?0xfff2a0:0xffffff,.5,.5,.5,Math.sin(i*2)*.5,.9+Math.cos(i*3)*.25,2.1+i*.32));
const deerG=grp(sleigh,0,0,-3.6);m(deerG,'box',0x222222,.05,.05,3.4,0,.95,1.8);
for(const d of[-.8,.8]){const r=grp(deerG,d,0,0);m(r,'ball',0x8b5a2b,.8,.8,1.5,0,1,0);m(r,'ball',0x8b5a2b,.5,.5,.6,0,1.6,-.8);m(r,'ball',0xff2a2a,.2,.2,.2,0,1.55,-1.15);for(const a of[-.18,.18])m(r,'cone',0xe0d0b0,.08,.6,.08,a,2.1,-.8).rotation.z=-a*3;for(const [lx,lz] of[[-.2,-.5],[.2,-.5],[-.2,.5],[.2,.5]])m(r,'box',0x5a3a1c,.14,.8,.14,lx,.4,lz)}
function sleighGo(){if(run&&sv.sleigh&&!slUsed&&!slg&&!fight){slUsed=1;slg=18;sleigh.visible=true;flash('pop','🦌 Reindeer Sleigh!');boom(5)}}

/* ===== Christmas Car (15000 m reward) ===== */
const carG=grp(pl);carG.visible=false;const wheelsG=[];
m(carG,'box',0xa8102a,1.9,.18,3.5,0,.3,0);m(carG,'box',0xc4162f,1.9,.55,3.5,0,.55,0);m(carG,'box',0xffffff,.3,.04,3.52,0,.84,0);
m(carG,'box',0xc4162f,.14,.42,1.7,-.92,.98,.35);m(carG,'box',0xc4162f,.14,.42,1.7,.92,.98,.35);m(carG,'box',0xc4162f,1.9,.55,.55,0,.98,1.45);
m(carG,'box',0x6b1020,1.7,.6,.3,0,.98,-.65);m(carG,'box',0x2a2a3a,1.3,.2,.9,0,.75,.3);
m(carG,'box',0x9fe3ff,1.6,.55,.08,0,1.38,-.82).rotation.x=-.45;m(carG,'box',0xffd83d,1.7,.07,.07,0,1.62,-.95);
for(const x of[-.6,.6]){m(carG,'ball',flat(0xfff2a0),.34,.3,.2,x,.62,-1.78);m(carG,'ball',flat(0xff2a2a),.3,.26,.16,x,.62,1.78)}
m(carG,'box',0xdddddd,1.95,.12,.14,0,.4,-1.8);m(carG,'box',0xdddddd,1.95,.12,.14,0,.4,1.8);
m(carG,'ring',0x1f9d55,.75,.75,.5,0,.66,-1.8);m(carG,'ball',flat(0xff2a2a),.3,.3,.3,0,.66,-1.86);
for(const x of[-.5,.5]){const a=m(carG,'box',0x7a4a22,.07,.6,.07,x,1.15,-1.3);a.rotation.z=-x*.8;m(carG,'box',0x7a4a22,.3,.06,.06,x*1.7,1.36,-1.3)}
m(carG,'cone',0x1f9d55,.7,.6,.7,-.6,1.58,1.5);m(carG,'cone',0x15723f,.55,.55,.55,-.6,1.9,1.5);m(carG,'cone',0x1f9d55,.4,.5,.4,-.6,2.2,1.5);m(carG,'star',flat(0xffe14d),.4,.4,.4,-.6,2.52,1.5);
for(let i=0;i<5;i++)m(carG,'ball',bulbs[i%4],.11,.11,.11,-.6+Math.cos(i*1.7)*.22,1.55+i*.18,1.5+Math.sin(i*1.7)*.22);
m(carG,'box',0x2b6fd6,.5,.45,.5,.55,1.47,1.5);m(carG,'box',0xffd83d,.52,.08,.52,.55,1.47,1.5);m(carG,'box',0x8b3fd1,.38,.34,.38,.55,1.86,1.5);m(carG,'box',0xffd83d,.08,.36,.4,.55,1.86,1.5);
for(let i=0;i<6;i++)for(const sx of[-1,1])m(carG,'ball',bulbs[(i+(sx>0?2:0))%4],.13,.13,.13,sx*.99,.8,-1.2+i*.5);
for(const [sx,sz] of[[-1,-1.1],[1,-1.1],[-1,1.1],[1,1.1]]){const w=grp(carG,sx*.98,.42,sz);m(w,'cyl',0x16161e,.84,.42,.84,0,0,0).rotation.z=Math.PI/2;m(w,'cyl',0xffd83d,.4,.46,.4,0,0,0).rotation.z=Math.PI/2;m(w,'box',0xdddddd,.04,.62,.1,sx*.23,0,0);m(w,'box',0xdddddd,.04,.1,.62,sx*.23,0,0);wheelsG.push(w)}
/* ===== Rides tab (Rocket / Reindeer Cart, On Foot / Christmas Car) ===== */

KEY.rd='veh';
const rdLock=i=>i==1?!sv.cart:i==3?!sv.car:false,rdReq=i=>i==1?'10000 m':'15000 m';
const rdOn=i=>i==0?!(sv.cart&&sv.veh==1):i==1?!!(sv.cart&&sv.veh==1):i==2?!(sv.car&&sv.rid==1):!!(sv.car&&sv.rid==1);
function picRide(i){const key='rd'+i+'-'+sv.ch+'-'+sv.suit;if(pics[key])return pics[key];pic('ch',sv.ch);
 look(sv.ch,sv.suit,sv.bd);s2.add(pl);pl.position.set(0,0,0);body.visible=true;hover.visible=false;body.scale.y=1;carG.visible=sleigh.visible=jet.visible=false;body.rotation.set(0,0,0);body.position.y=0;pl.rotation.y=0;
 legL.rotation.x=legR.rotation.x=armL.rotation.x=armR.rotation.x=0;
 if(i==0){jet.visible=true;body.rotation.x=-.9;pl.rotation.y=.9;c2.position.set(1.2,2.1,-4.6);c2.lookAt(0,1.45,0)}
 else if(i==2){c2.position.set(1.2,2.1,-4.6);c2.lookAt(0,1.45,0)}
 else{armL.rotation.x=armR.rotation.x=-1.15;if(i==1){sleigh.visible=true;legL.rotation.x=legR.rotation.x=-1.45;body.position.y=.55;pl.rotation.y=1.2;c2.position.set(0,3.4,-11);c2.lookAt(-1.3,1.1,-.5)}
  else{carG.visible=true;body.position.y=.05;pl.rotation.y=.85;c2.position.set(0,2.9,-8);c2.lookAt(-.2,1,-.1)}}
 const image=renderPortrait(s2,c2);scene.add(pl);pl.rotation.y=0;carG.visible=sleigh.visible=jet.visible=false;body.visible=true;hover.visible=false;body.position.y=0;body.rotation.set(0,0,0);legL.rotation.x=legR.rotation.x=armL.rotation.x=armR.rotation.x=0;return pics[key]=image}
function drawRd(){const box=$('tiles');box.innerHTML='';RIDES.forEach((it,i)=>{const b=document.createElement('button'),lk=rdLock(i);b.className='tile'+(i==sel?' on':'');
  b.innerHTML=`<img class="${lk?'lk':''}" alt="" src="${picRide(i)}"><span>${it[1]}</span><u>${lk?'🔒 '+rdReq(i):rdOn(i)?'✔ In use':'Unlocked'}</u>`;b.onclick=()=>{sel=i;beep(700,.08,'sine',.1);draw()};box.appendChild(b)});
 if(sel>=RIDES.length)sel=0;const it=RIDES[sel];look(sv.ch,sv.suit,sv.bd);$('nm').textContent=it[1];$('sub').textContent=it[5];
 $('act').textContent=rdLock(sel)?'🔒 LOCKED':rdOn(sel)?'✔ IN USE':'USE THIS';document.querySelectorAll('[data-t]').forEach(b=>b.className=b.dataset.t==tab?'on':'');counts()}
function useRd(){const i=sel;if(rdLock(i)){flash('pop','🔒 Reach '+rdReq(i)+' in PLAY GAME');return}if(i<2)sv.veh=i;else sv.rid=i-2;save();beep(1200,.2,'triangle',.1);draw()}
/* ===== gear tab ===== */
function fiStat(it){const [id,n,p,ty,v]=it;return ty=='w'?(ownedW(v)?(sv.w==v?'✔ Equipped':'Owned'):'⭐ '+p):'x'+sv.inv[v]+' · ⭐ '+p}
const ownedW=i=>!WEPS[i][2]||sv.wp.includes(i);
function fiBuy(it){const [id,n,p,ty,v]=it;
 if(ty=='w'&&ownedW(v)){sv.w=v;save();return}
 const purchased=ProgressionSystem.purchase(sv,p,()=>{if(ty=='w'){sv.wp.push(v);sv.w=v}else sv.inv[v]++});
 if(!purchased){flash('pop','⭐ Not enough coins!');return}
 beep(1200,.2,'triangle',.1);save()}
function drawFi(){const box=$('tiles');box.innerHTML='';FI.forEach((it,i)=>{const b=document.createElement('button');b.className='tile'+(i==sel?' on':'');b.innerHTML=`<em>${it[5]}</em><span>${it[1]}</span><u>${fiStat(it)}</u>`;b.onclick=()=>{sel=i;beep(700,.08,'sine',.1);draw()};box.appendChild(b)});
 if(sel>=FI.length)sel=0;const it=FI[sel];look(sv.ch,sv.suit,sv.bd);$('nm').textContent=it[1];$('sub').textContent={w:'Weapon',c:'Battle item',s:'Mission reward'}[it[3]];
 $('act').textContent=it[3]=='w'&&ownedW(it[4])?(sv.w==it[4]?'EQUIPPED':'EQUIP'):'BUY ⭐ '+it[2];
 document.querySelectorAll('[data-t]').forEach(b=>b.className=b.dataset.t==tab?'on':'');counts()}
function buyFi(){fiBuy(FI[sel]);draw()}
function pause(){if(run){save();run=false;paused=true;show('Paused','RESUME')}}
$('pz').onclick=pause;
function ride(){if(run&&!board&&!fly&&boards>0){boards--;sv.bp=boards;save();board=10;beep(700,.3,'sawtooth')}}
$('hb').onclick=()=>{ride();$('hb').blur()};
listen(document,'visibilitychange',()=>{if(document.hidden)pause()});
function act(a){if(fight){move(a);return}if(!run)return;
 if(a=='l'&&lane>-1){lane--;beep(300,.06)}
 if(a=='r'&&lane<1){lane++;beep(340,.06)}
 if(fly)return;
 if(a=='u'&&y<=ground+.05){vy=10.5;slide=0;beep(500,.15,'sine',.12)}
 if(a=='d'){slide=.65;if(y>ground+.05)vy=-18;beep(180,.15,'sawtooth')}}
listen(window,'keydown',e=>{const k={ArrowLeft:'l',a:'l',ArrowRight:'r',d:'r',ArrowUp:'u',w:'u',' ':'u',ArrowDown:'d',s:'d'}[e.key];
 if(k){if(run)e.preventDefault();act(k)}else if(e.key=='h')ride();else if(e.key=='e')sleighGo();else if(e.key=='p')pause()});
let tx=null,ty;
listen(window,'pointerdown',e=>{if(e.target==ren.domElement){tx=e.clientX;ty=e.clientY}});
listen(window,'pointermove',e=>{if(tx==null)return;const dx=e.clientX-tx,dy=e.clientY-ty;if(Math.max(Math.abs(dx),Math.abs(dy))<28)return;
 act(Math.abs(dx)>Math.abs(dy)?(dx<0?'l':'r'):(dy<0?'u':'d'));tx=null});
let tap=0;listen(window,'pointerup',e=>{if(tx!=null&&e.target==ren.domElement){const n=Date.now();if(n-tap<300)ride();tap=n}tx=null});
function crash(){
 if(inv>0||fly||slg>0)return;shake=.5;navigator.vibrate&&navigator.vibrate(200);boom(near>0&&!board?16:7);
 if(board){board=0;inv=1.6;flash('pop','🛹 Board broken!');return}
 if(near<=0){near=8;inv=1.6;speed=Math.max(16,speed-5);flash('pop','⛄ The snowman is here!');return}
 const d=dist|0;if(d>best){best=scoreSystem.recordBest(dist,best);saveSystem.writeJSON('xr_best',best)}
 save();run=false;over=true;show(`Caught! ⛄ ${d} m · ⭐ ${stars} · Best ${best} m`,'RUN AGAIN')}

/* flying monsters: ice owl, fire bat, gremlin */
function mon(g,k){const col=[0xcfeaff,0xb3122f,0x3d9a3d][k],dk=[0x6fa8d8,0x4a0a18,0x1f5f1f][k],ey=[0xffd83d,0xffe24a,0xff2a2a][k];
 m(g,'ball',col,1.1,1.25,1,0,0,0);m(g,'ball',dk,.7,.8,.1,0,-.15,.45);m(g,'ball',col,.85,.8,.85,0,.75,.1);
 for(const d of[-.2,.2]){m(g,'ball',0xffffff,.32,.32,.2,d,.8,.45);m(g,'ball',ey,.24,.24,.2,d,.8,.5);m(g,'ball',0,.1,.14,.1,d,.8,.58);m(g,'cone',k==2?0xffffff:dk,.2,.6,.2,d*1.8,1.25,0).rotation.z=-d*1.6;if(k)m(g,'cone',0xffffff,.1,.25,.1,d*.5,.5,.55).rotation.x=Math.PI}
 m(g,'cone',k?0xffb000:0xff9a1a,.22,.4,.22,0,.68,.6).rotation.x=1.57;m(g,'cone',dk,.3,1.1,.3,0,-.9,-.35).rotation.x=-.9;
 return[-1,1].map(d=>{const w=grp(g,d*.45,.2,0);for(let i=0;i<4;i++)m(w,'box',i%2?dk:col,.9-i*.1,.07,.7-i*.08,d*(.7+i*.6),-i*.08,-.05*i);return w})}
function haunting(dt){
 if(gm)return;checkLive();
 for(let i=items.length-1;i>=0;i--){const it=items[i];if(it.c!=air)continue;const u=it.o.userData;u.w.forEach((w,j)=>w.rotation.z=Math.sin(t*16)*(j?-.8:.8));if(it.o.position.z>10){air.remove(it.o);items.splice(i,1)}}
 setAlert(dist>bossAt+160&&dist<bossAt+250);if(dist>=bossAt+250){meet();return}
 spawnT-=dt;if(dist<bossAt||spawnT>0)return;spawnT=1.3;
 const l=(R()*3|0)-1,high=R()<.5,k=R()*3|0,o=item(air,high?'slide':'jump',l,-70),g=grp(o,0,high?2.3:.65,0);items[items.length-1].v=speed*.3+speed;g.scale.setScalar(1.25);o.userData.w=mon(g,k);
 ac&&noiseHit(ac.currentTime,.05*set.sv/7,'bandpass',2600,6,.3,900)}

/* boss fight */
const eyeMat=new T.MeshBasicMaterial({color:0xffd83d}),FUR=0xcfe4ff,FUR2=0x9fbfe8;
const boss=grp(scene,0,0,-7);boss.visible=false;
m(boss,'ball',FUR,3.6,3.9,2.8,0,2.3,0);m(boss,'ball',0xf4f9ff,2.2,2.4,1,0,2,1.05);m(boss,'ball',FUR,2.1,1.9,1.9,0,4.3,.1);m(boss,'box',FUR2,1.9,.35,.5,0,4.65,1);
for(const d of[-1,1]){m(boss,'ball',eyeMat,.55,.4,.3,d*.5,4.35,1);m(boss,'box',0x223355,.9,.2,.3,d*.5,4.62,1).rotation.z=-d*.35;
 m(boss,'cone',0xfff1c9,.55,2.2,.55,d,5.4,0).rotation.z=-d*.55;m(boss,'cone',0xfff1c9,.4,1.2,.4,d*1.9,6.2,0).rotation.z=-d*1.1;
 m(boss,'cone',0x8fd8ff,.9,1.8,.9,d*2,4,-.2).rotation.z=-d*.5;m(boss,'cone',0x8fd8ff,.6,1.3,.6,d*1.5,4.6,-.4).rotation.z=-d*.3;
 m(boss,'box',0x4a2f20,.9,1,1.1,d*.8,.5,0);m(boss,'box',0x3a2418,1,.25,1.4,d*.8,.05,.2)}
m(boss,'box',0x1a0a14,1.2,.5,.3,0,3.75,1);for(let i=0;i<5;i++)m(boss,'cone',0xffffff,.15,.35,.15,-.5+i*.25,3.9,1.08).rotation.x=Math.PI;
m(boss,'box',0xd61f3c,2.4,.4,2.1,0,3.35,.2);
const hatT=grp(boss,.5,5.2,.1);hatT.rotation.z=-.6;m(hatT,'cone',0xd61f3c,1.4,1.8,1.4,0,.5,0);m(hatT,'ball',0xffffff,.4,.4,.4,0,1.5,0);
for(let i=0;i<14;i++)m(boss,'ball',0xffffff,.5,.5,.5,R()*3-1.5,1+R()*3,R()*1.4);
const paws=[-1,1].map(d=>{const a=grp(boss,d*1.9,3.2,0);m(a,'box',FUR,.8,2.4,.8,d*.2,-1.1,0);m(a,'ball',FUR2,1.1,1.1,1.1,d*.3,-2.4,0);for(const q of[-.3,0,.3])m(a,'cone',0x223355,.18,.6,.18,d*.3+q,-3,.3).rotation.x=Math.PI;return a});
const BOSS_NAMES=['👹 Frost Krampus','🐉 Magma Dragon'];
/* second boss: magma dragon */
const bossD=grp(scene,0,0,-7);bossD.visible=false;const eyeD=new T.MeshBasicMaterial({color:0xffe24a}),wingsD=[],LAVC=0xc0392b;
m(bossD,'ball',LAVC,3.4,3.2,5,0,2.8,0);m(bossD,'ball',0xffb347,2.2,2.2,3.6,0,2.4,.4);m(bossD,'ball',0xd8402a,2.1,1.9,2.4,0,4.6,2.1);m(bossD,'box',0xb8321f,1.3,.9,1.6,0,4.3,3.4);m(bossD,'cone',0xff8a00,.9,1.6,.9,0,4.2,4.6).rotation.x=1.57;
for(const d of[-1,1]){m(bossD,'ball',eyeD,.5,.4,.3,d*.55,5.1,3);m(bossD,'cone',0x2a1a1a,.45,1.8,.45,d*.8,6,1.7).rotation.z=-d*.4;
 const w=grp(bossD,d*1.5,4.6,0);for(let k=0;k<3;k++)m(w,'box',0x7a1a1a,2.2,.12,2.4-k*.5,d*(1.3+k*1.4),k*.35,-.6);m(w,'box',0x2a1a1a,3.8,.2,.25,d*2,.3,-1.2);wingsD.push([w,d]);
 m(bossD,'box',0x8a2a1a,1,1.4,1,d*1.1,.7,1.6);m(bossD,'box',0x8a2a1a,1,1.4,1,d*1.1,.7,-1.6)}
for(let k=0;k<7;k++)m(bossD,'cone',0x2a1a1a,.5,.9-k*.08,.5,0,4.6-k*.05,1.8-k*.9);
for(let k=0;k<5;k++)m(bossD,'cone',LAVC,1.3-k*.2,1.6,1.3-k*.2,0,2.2-k*.1,-2.8-k*.9).rotation.x=-1.4;
const pawsD=[-1,1].map(d=>{const a=grp(bossD,d*1.7,3,1.2);m(a,'box',0xb8321f,.7,2.2,.7,d*.2,-1,0);m(a,'ball',0x7a1a1a,1,1,1,d*.3,-2.2,0);for(const q of[-.3,0,.3])m(a,'cone',0xfff1c9,.16,.6,.16,d*.3+q,-2.8,.3).rotation.x=Math.PI;return a});
let B=boss,P=paws;
/* weapons, battle items, super powers */


const blade=grp(armR,0,-.65,-.15),bm=flat(0xdfe8ff),steel=new T.Mesh(G.box,bm);blade.add(steel);blade.visible=false;
function sword(i){const L=[0,.6,1.3,1.7,0][i];blade.visible=L>0;steel.scale.set(.12,.08,L||.1);steel.position.z=-L/2;bm.color.setHex(i==3?0xff6a00:0xdfe8ff)}
const mark=new T.Mesh(G.box,new T.MeshBasicMaterial({color:0xff1030,transparent:true,opacity:.55}));scene.add(mark);
const ball=new T.Mesh(G.ball,flat(0xff7a00));scene.add(ball);mark.visible=ball.visible=false;
const bits=[],shots=[];for(let i=0;i<30;i++){const o=m(scene,'star',bulbs[i%4],.6,.6,.6,0,-9,0);bits.push({o,v:[0,0,0],t:0})}
function burst(x,y,z,n){let c=0;for(const b of bits){if(b.t>0)continue;b.t=.6;b.o.position.set(x,y,z);b.v=[R()*10-5,R()*8,R()*10-5];if(++c>=n)break}}
function shoot(col,sz,from,fn,delay=0){const o=new T.Mesh(G.ball,flat(col));o.scale.set(sz,sz,sz<.3?sz*5:sz);o.position.set(...from);o.visible=false;scene.add(o);shots.push({o,t:-delay/.28,fn,from})}
function clearRoad(){for(let i=items.length-1;i>=0;i--){const it=items[i];if(it.c.position.z+it.o.position.z>-90){it.c.remove(it.o);items.splice(i,1)}}}
function armory(){$('wal').textContent='⭐ '+sv.coins+' coins';const box=$('weps');box.innerHTML='';FI.filter(i=>i[3]!='s').forEach(it=>{const b=document.createElement('button');b.className=it[3]=='w'&&sv.w==it[4]?'on':'';b.innerHTML=`<em>${it[5]}</em><span>${it[1]}</span><small>${fiStat(it)}</small>`;b.onclick=()=>{fiBuy(it);sword(sv.w);armory()};box.appendChild(b)})}
function refreshItems(){const box=$('items');box.innerHTML='';CONS.forEach(c=>{const n=sv.inv[c[0]];if(n>0){const b=document.createElement('button');b.innerHTML=c[1]+'<b>'+n+'</b>';b.onpointerdown=()=>use(c[0]);box.appendChild(b)}})}
function meet(){run=false;slg=0;sleigh.visible=false;clearRoad();y=ground=slide=vy=0;lane=0;pl.position.x=0;body.scale.y=1;near=0;frosty.position.z=17;
 const ty=BossSystem.bossType(bossN);B=ty?bossD:boss;P=ty?pawsD:paws;boss.visible=bossD.visible=false;B.visible=true;$('bn').textContent=BOSS_NAMES[ty];
 fight={on:false,type:ty,hp:ty?650:300,max:ty?650:300,dmg:ty?20:12,me:100,eng:0,combo:0,cool:0,next:1.8,guard:0,at:null,stun:0,hit:0,jy:0,jv:0};si=0;sword(sv.w);
 $('armory').style.display='flex';$('hb').style.display=$('pz').style.display=$('sl').style.display='none';armory();window.hideLiveAd&&hideLiveAd();window.armoryAd&&armoryAd()}
let alertOn=false;
function begin(){if(!fight||fight.on)return;window.hideLiveAd&&hideLiveAd();$('how').style.display='none';fight.on=true;$('arena').style.display='flex';refreshItems();flash('zone','⚔️ FIGHT!');bars()}
$('fgo').onclick=()=>{$('armory').style.display='none';$('hcnt').textContent='Read the steps, then press the button to start the fight.';$('how').style.display='flex'};
$('hgo').onclick=begin;
function setAlert(w){if(w==alertOn)return;alertOn=w;$('alert').style.display=w?'block':'none';if(w&&ac)for(let k=0;k<3;k++)bellT(mf(50),1.4,.2*set.sv/7,ac.currentTime+k*.5)}
function bars(){const f=fight;if(!f)return;$('bhp').style.width=f.hp/f.max*100+'%';$('php').style.width=f.me+'%';$('eng').style.width=f.eng+'%';$('pow').disabled=f.eng<100;$('combo').textContent=f.combo>1?f.combo+' COMBO!':''}
function num(t){const e=document.createElement('span');e.textContent=t;e.style.left=30+R()*40+'%';e.style.top=28+R()*14+'%';$('nums').appendChild(e);setTimeout(()=>e.remove(),700)}
function damage(n){const f=fight;if(!f)return;n=Math.round(n*(f.stun>0?2:1));f.hp=Math.max(0,f.hp-n);f.hit=.15;shake=.15;num('-'+n);burst(B.position.x,2.5,-5.5,6);thumpT(.12*set.sv/7,ac.currentTime);bars();if(!f.hp)win()}
function strike(){const f=fight;if(!f||!f.on||f.cool>0)return;animation.trigger('bossAttack',.32);const w=sv.w;f.cool=w==4?.38:.28;f.combo++;f.eng=Math.min(100,f.eng+5);const d=WEPS[w][3]*(1+Math.min(f.combo,20)*.03);
 if(w==4)shoot(0x7cff4d,.22,[pl.position.x,1.6,0],()=>damage(d));else damage(d)}
function power(){const f=fight;if(!f||!f.on||f.eng<100)return;f.eng=0;flash('pop','⚡ ULTIMATE!');boom(14);burst(0,3,-6,30);damage(90)}
function use(k){const f=fight;if(!f||!f.on||!(sv.inv[k]>0))return;
 if(k=='heal'){if(f.me>=100){flash('pop','HP is full');return}f.me=Math.min(100,f.me+50);flash('pop','❤️ +50 HP')}
 else if(k=='fb')shoot(0xff6a00,.7,[pl.position.x,1.6,0],()=>{boom(6);damage(45)});
 else if(k=='ice')shoot(0x8fd8ff,.8,[pl.position.x,1.6,0],()=>{f.stun=3;flash('pop','❄️ FROZEN! 2x damage');damage(25)});
 else if(k=='thd'){flash('pop','⚡ THUNDER!');boom(10);burst(B.position.x,5,-6,20);damage(90)}
 else if(k=='met'){flash('pop','🌠 METEOR SHOWER!');for(let i=0;i<3;i++)shoot(0xff9a1a,1,[(i-1)*3,16,-7],()=>{boom(5);damage(50)},i*.35)}
 sv.inv[k]--;save();refreshItems();bars()}
function move(a){const f=fight;if(!f||!f.on)return;if(a=='l'&&lane>-1)lane--;if(a=='r'&&lane<1)lane++;if(a=='u'&&!f.jy)f.jv=10;if(a=='d'&&f.guard<-.25){f.guard=.45;beep(600,.12,'triangle',.12)}}
$('atk').onpointerdown=strike;$('blk').onpointerdown=()=>move('d');$('pow').onpointerdown=power;
document.querySelectorAll('[data-a]').forEach(b=>b.onpointerdown=()=>move(b.dataset.a));
listen(window,'keydown',e=>{if(e.key=='j'||e.key=='Enter')strike();else if(e.key=='k')power()});
function endFight(){fight=null;B.visible=boss.visible=bossD.visible=blade.visible=mark.visible=ball.visible=false;bits.forEach(b=>{b.t=0;b.o.position.y=-9});shots.forEach(q=>scene.remove(q.o));shots.length=0;$('how').style.display='none';$('arena').style.display='none';$('hurt').style.opacity=0;$('warn').style.visibility='hidden'}
function win(){animation.trigger('victory',1.1);burst(0,3,-7,30);const ty=fight.type;endFight();bossN++;bossAt=BossSystem.encounterDistance(bossN,dist);sv.coins+=ty?120:50;save();clearRoad();lane=0;run=true;inv=3;$('hb').style.display=$('pz').style.display='';$('sl').style.display=sv.sleigh?'':'none';flash('pop','🏆 VICTORY! ⭐+'+(ty?120:50))}
function hurt(){const f=fight;f.me=Math.max(0,f.me-f.dmg);f.combo=0;shake=.6;boom(6);navigator.vibrate&&navigator.vibrate(150);$('hurt').style.opacity=1;setTimeout(()=>$('hurt').style.opacity=0,200);bars();
 if(!f.me){const d=dist|0;if(d>best){best=scoreSystem.recordBest(dist,best);saveSystem.writeJSON('xr_best',best)}endFight();save();over=true;boom(16);show(`The monster won! 👹 ${d} m`,'RUN AGAIN')}}
const TIPS={slam:'◀ ▶ DODGE SIDEWAYS!',wave:'⤒ JUMP!',fire:'🛡️ BLOCK!'};
function battle(dt){if(!fight)return;const f=fight,rage=f.hp<f.max/2;
 f.hit=Math.max(0,f.hit-dt);f.cool-=dt;f.guard-=dt;f.stun-=dt;
 f.jv-=28*dt;f.jy=Math.max(0,f.jy+f.jv*dt);if(!f.jy)f.jv=0;
 player.moveTowardLane(lane,LANE,dt,16);player.setHeight(f.jy);
 B.scale.setScalar(rage?1.12:1);if(!f.type)eyeMat.color.setHex(rage?0xff0000:0xffd83d);
 B.position.set(f.hit?R()-.5:Math.sin(t*(rage?4:2))*.8,Math.abs(Math.sin(t*4))*.25,-8);B.rotation.z=f.stun>0?Math.sin(t*12)*.2:0;
 P.forEach((a,i)=>a.rotation.x=f.at?-2.5:Math.sin(t*5+i*3)*.4);wingsD.forEach(([w,d])=>w.rotation.z=d*Math.sin(t*3)*.35);
 for(let i=shots.length-1;i>=0;i--){const q=shots[i];q.t+=dt/.28;if(q.t<0)continue;q.o.visible=true;const k=Math.min(1,q.t);q.o.position.set(q.from[0]+(B.position.x-q.from[0])*k,q.from[1]+(3-q.from[1])*k,q.from[2]+(-7-q.from[2])*k);if(k>=1){scene.remove(q.o);shots.splice(i,1);q.fn()}}
 bits.forEach(b=>{if(b.t<=0)return;b.t-=dt;b.v[1]-=18*dt;b.o.position.x+=b.v[0]*dt;b.o.position.y+=b.v[1]*dt;b.o.position.z+=b.v[2]*dt;if(b.t<=0)b.o.position.y=-9});
 if(!fight)return;
 cam.position.set(Math.sin(t*.4)*1.2+(R()-.5)*shake,4.6+(R()-.5)*shake,7.5);cam.lookAt(0,1.8,-5);
 if(!f.on)return;
 const a=f.at;
 if(!a){f.next-=f.stun>0?0:dt;if(f.next<=0){const type=pick(['slam','wave','fire']),T0=f.type?(rage?.7:1):(rage?1.05:1.35);f.at={type,t:T0,max:T0,lane};$('warn').textContent=TIPS[type];$('warn').style.visibility='visible';beep(220,.25,'sawtooth',.1)}}
 else{a.t-=dt;const k=1-Math.max(0,a.t)/a.max;mark.visible=a.type!='fire';ball.visible=a.type=='fire';
  if(a.type=='slam'){mark.scale.set(2.2,.1,9);mark.position.set(a.lane*LANE,.1,-2)}
  if(a.type=='wave'){mark.scale.set(8,.5,.6);mark.position.set(0,.35,-7+k*7)}
  ball.scale.setScalar(1+k);ball.position.set(B.position.x+(pl.position.x-B.position.x)*k,3-k*1.6,-7+k*6.5);
  if(a.t<=0){f.at=null;f.next=f.type?(rage?.5:.9)+R():(rage?.8:1.4)+R()*1.2;mark.visible=ball.visible=false;$('warn').style.visibility='hidden';
   if(a.type=='fire'&&f.guard>0){f.stun=2;flash('pop','✨ PERFECT! 2x damage');burst(pl.position.x,1.5,0,12);f.eng=Math.min(100,f.eng+25)}
   else if(a.type=='fire'||a.type=='slam'&&lane==a.lane||a.type=='wave'&&f.jy<.6)hurt();
   else{flash('pop','💨 Dodged!');f.eng=Math.min(100,f.eng+12)}
   bars()}}}

let last=performance.now();
function loop(now){
 const raw=(now-last)/1000,dt=Math.min(raw,.04);last=now;t+=dt;fAcc+=raw;fN++;
 if(fAcc>1.5){const ms=fAcc/fN*1000;fAcc=fN=0;if(ms>19&&curR>.75){curR=Math.max(.75,curR*.82);ren.setPixelRatio(curR);size()}}
 bulbs.forEach((b,i)=>b.color.setHSL((i*.25+Math.floor(t*2)*.13)%1,1,.6));
 snow.visible=set.snow;
 const nt=getDayPhase(dist);
 const now2=chunks.find(c=>Math.abs(c.position.z)<=CL/2),inFair=now2&&now2.userData.z[2]=='fair'&&(run||paused);
 fairK+=((inFair?1:0)-fairK)*Math.min(1,dt*2);const nk=getEnvironmentPhase(dist,fairK);
 snow.material.opacity=(.9-.65*nk)*(1-fairK);snow.material.color.setHex(0xffffff).lerp(SNOWN,nk);stars2.visible=nk>.5;
 chunks.forEach(c=>c.userData.bal&&c.userData.bal.forEach(b=>{b.position.y+=dt*1.6;if(b.position.y>11)b.position.y=2}));
 scene.background.copy(DAY).lerp(NIGHT,nk);if(Math.abs(nk-skyK)>.004){skyK=nk;paintSky(nk)}scene.fog.color.copy(cH);sky.position.copy(cam.position);hemi.intensity=.9-.55*nk;glow.intensity=nk*1.5;glow.position.set(pl.position.x,5,2);sun.intensity=.55-.4*nk;moon.visible=nk>.3;
 if(run&&(nt>.5)!=dark){dark=nt>.5;flash('pop',dark?'🌙 Night falls!':'🌅 Dawn breaks!')}
 for(let i=0;i<7200;i+=3){sp[i+1]-=dt*(2+i%5*.4);sp[i+2]+=run?dt*speed*.4:0;sp[i]+=Math.sin(t+i)*dt*.5;if(sp[i+1]<0)sp[i+1]=18;if(sp[i+2]>10)sp[i+2]-=60}
 sg.attributes.position.needsUpdate=true;
 if(run){
  speed=Math.min(34,speed+dt*.28);const mv=speed*dt;dist=scoreSystem.advance(dist,mv);haunting(dt);
  chunks.forEach(c=>{c.position.z+=mv;if(c.userData.spin)c.userData.spin.rotation.z+=dt*.6});
  made=worldManager.recycle(chunks,made);
  const here=chunks.find(c=>Math.abs(c.position.z)<=CL/2);
  if(here&&here.userData.z[0]!=zoneName){zoneName=here.userData.z[0];flash('zone',zoneName)}
  player.moveTowardLane(lane,LANE,dt);
  if(fly){fly=Math.max(0,fly-dt);y+=(5-y)*Math.min(1,dt*5);vy=0;slide=0;if(!fly)inv=2}
  else{vy-=30*dt;y=Math.max(ground,y+vy*dt);if(y==ground)vy=0}
  slide=Math.max(0,slide-dt);mag=Math.max(0,mag-dt);inv=Math.max(0,inv-dt);near=Math.max(0,near-dt);board=Math.max(0,board-dt);
  if(slg>0){slg=Math.max(0,slg-dt);deerG.position.y=Math.abs(Math.sin(t*12))*.15;if(!slg){inv=2;sleigh.visible=false}}
  let floor=0;
  for(let i=items.length-1;i>=0;i--){const it=items[i],o=it.o;
   if(it.v&&it.c.position.z>-55)o.position.z+=it.v*dt;
   let z=it.c.position.z+o.position.z;
   if(it.type!='full'&&it.type!='jump'&&it.type!='slide'){o.rotation.y+=dt*4;
    if((mag||fly||slg>0)&&it.type=='star'&&z>-14&&z<2){magnetize(o,pl.position.x,y+1,dt);z=it.c.position.z+o.position.z}
    if(CollisionSystem.touchesCollectible(z,pl.position.x,o.position.x,o.position.y,y)){
     if(it.type=='star'){stars++;sv.coins++;coinT()}
     else{if(it.type=='magnet'){mag=8;flash('pop','🧲 Magnet!')}else if(it.type=='rocket'){fly=6+sv.rk*3;flash('pop',sv.cart&&sv.veh==1?'🦌 Reindeer Cart!':'🚀 Rocket!')}else{boards++;sv.bp=boards;flash('pop','🛹 +1 Board')}beep(1200,.3,'triangle',.15)}
     it.c.remove(o);items.splice(i,1)}}
   else if(it.type=='full'){const half=it.len/2;if(CollisionSystem.sharesLane(it.lane,LANE,pl.position.x)){let h=0;if(Math.abs(z)<half+.3)h=it.h;else if(it.ramp&&z<-half&&z+half+6>0)h=it.h*(z+half+6)/6;
     if(h){if(y>=h-.9||fly)floor=Math.max(floor,h);else crash()}}}
   else if(CollisionSystem.overlapsObstacle(z,it.len,it.lane,LANE,pl.position.x)){
    if(it.type=='jump'&&y<1||it.type=='slide'&&!slide&&y<2)crash()}
   if(!run)break}
  ground=floor;if(y<ground&&!fly){y=ground;vy=0}
 }
 const low=slide>0,lift=board?.35+Math.sin(t*8)*.08:0;
 player.setHeight(y+lift);hover.visible=board>0;
 body.scale.y+=((low?.5:1)-body.scale.y)*(1-Math.exp(-dt*14));
 body.visible=!inv||(t*12|0)%2==0;
 /* rides: cart replaces the rocket, car replaces running; Rides tab previews the highlighted ride */
 const cartF=fly>0&&sv.cart&&sv.veh==1,pv=(view=='locker'&&tab=='rd'&&!run)?sel:-1,
  seat=pv>=0?(pv==3?2:pv==1?1:0):cartF?1:(sv.car&&sv.rid==1&&!fight&&!fly&&view!='locker')?2:0;
 jet.visible=pv>=0?pv==0:fly>0&&!cartF;sleigh.visible=seat==1&&body.visible;carG.visible=seat==2&&body.visible;
 let animationState='idle';
 if(over)animationState='defeat';
 else if(fight)animationState='bossBattle';
 else if(run){
  if(fly>0&&!cartF)animationState='rocketFlying';
  else if(seat||board>0||slg>0)animationState='ridingBoard';
  else if(low)animationState='sliding';
  else if(y>ground+.05)animationState=vy>0?'jumping':'falling';
  else animationState='running';
 }
 const bounce=animation.update(animationState,t,speed,dt);
 const rideHeight=slg>0||seat==1?0.55:seat==2?0.05:0;
 body.position.y=rideHeight+bounce;
 if(seat){
  if(seat==2){carG.scale.y=body.scale.y;wheelsG.forEach(w=>w.rotation.x-=speed*dt*(run?1:.15)/.42)}
  else{deerG.position.y=Math.abs(Math.sin(t*12))*.15;trail.forEach((q,i)=>q.scale.setScalar(.06+.2*Math.abs(Math.sin(t*9+i*1.3))))}}
 const menu=!run&&!paused&&!over&&!fight;
 if(run){frosty.position.z+=((near?2.8:17)-frosty.position.z)*Math.min(1,dt*(near?5:1.2))}
 else if(menu)frosty.position.z=17;
 frosty.visible=frosty.position.z<9;frosty.position.x+=(pl.position.x+1-frosty.position.x)*Math.min(1,dt*4);
 frosty.position.y=Math.abs(Math.sin(t*9))*.3;fz.rotation.z=Math.sin(t*9)*.15;arms.forEach((a,i)=>a.rotation.z=Math.sin(t*16+i*3)*.8);
 shake=Math.max(0,shake-dt);
 if(menu){const lk=view=='locker';hover.visible=lk&&tab=='bd';const cx=pv==1?-1.4:0;cam.position.set(cx,pv==1?3.4:2.6,pv==1?-11.5:pv==3?-9.5:-6);cam.lookAt(cx,lk?(pv==1?-2.6:pv==3?-2:-1.2):.9,0)}
 else{cam.position.set(pl.position.x*.65+(R()-.5)*shake,4.6+y*.6+(R()-.5)*shake,7.2);cam.lookAt(pl.position.x*.4,1.6+y*.5,-8)}
 if((hudN++&7)==0)gameHUD.update({
  distance:dist,
  stars,
  boards,
  powerups:(mag?'🧲'+Math.ceil(mag)+' ':'')+(fly?(cartF?'🦌':'🚀')+Math.ceil(fly)+' ':'')+(board?'🛹'+Math.ceil(board)+' ':'')+(slg?'🦌'+Math.ceil(slg):'')
 });
 erupt(dt);battle(dt);
 blob.position.x=pl.position.x;blob.position.y=(fight?0:ground)+.05;blob.scale.setScalar(Math.max(.4,1-Math.max(0,pl.position.y-(fight?0:ground))*.12));blob.visible=body.visible;
 ren.render(scene,cam)}
window.gameBridge = {
 get view(){return view},
 get run(){return run},
 get paused(){return paused},
 get fight(){return fight},
 authReady:false,
 user:null,
 destroy(){gameLoop.stop();eventDisposers.forEach((dispose)=>dispose());disposeAudio();disposeScene()}
};
const gameLoop=new GameLoop(loop);home();gameLoop.start();
}

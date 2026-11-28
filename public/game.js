
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const socket=io();
const mount=document.querySelector('#game');
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x91b8d0);
scene.fog=new THREE.Fog(0x91b8d0,65,125);

const camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.1,180);
camera.position.set(0,15,19);

const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setSize(innerWidth,innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
mount.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xc9eaff,0x45404b,2));

const sun=new THREE.DirectionalLight(0xffe2bd,2.5);
sun.position.set(-25,45,20);
sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);
scene.add(sun);

const mat=(color,roughness=.8,metalness=0)=>
 new THREE.MeshStandardMaterial({color,roughness,metalness});

function cube(w,h,d,x,y,z,material,parent=scene){
 const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
 m.position.set(x,y,z);
 m.castShadow=true;
 m.receiveShadow=true;
 parent.add(m);
 return m;
}

// Ground
const ground=new THREE.Mesh(
 new THREE.PlaneGeometry(110,110),
 mat(0x59635f)
);
ground.rotation.x=-Math.PI/2;
ground.receiveShadow=true;
scene.add(ground);

// Roads
const roadMat=mat(0x242a30);
const lineMat=mat(0xe5dcae);
const sidewalkMat=mat(0x9a9b95);

function road(w,d,x,z){
 cube(w,.08,d,x,.05,z,roadMat);
}
road(110,13,0,0);
road(13,110,0,0);
road(110,9,0,30);
road(110,9,0,-30);
road(9,110,30,0);
road(9,110,-30,0);

for(let i=-48;i<=48;i+=6){
 cube(2,.025,.16,i,.11,0,lineMat);
 cube(.16,.025,2,0,.11,i,lineMat);
}

for(const z of [-8,8,-25,-35]){
 cube(110,.35,1.5,0,.18,z,sidewalkMat);
}
for(const x of [-8,8,-25,-35]){
 cube(1.5,.35,110,x,.18,0,sidewalkMat);
}

// Buildings
const buildingColors=[
 0x899ba7,0x697d89,0xb0a18f,
 0x566875,0x9cabb1,0x777b84
];

function building(x,z,w,d,h,color){
 const group=new THREE.Group();
 group.position.set(x,0,z);
 scene.add(group);

 cube(w,h,d,0,h/2,0,mat(color,.65),group);
 cube(w+.3,.5,d+.3,0,h+.25,0,mat(0x333c45),group);

 const windowMat=mat(0x294b5c,.25,.35);
 const floors=Math.floor(h/2.5);
 const cols=Math.max(2,Math.floor(w/2.2));

 for(let f=0;f<floors;f++){
  for(let c=0;c<cols;c++){
   const wx=-w/2+1+c*(w-2)/Math.max(1,cols-1);
   const wy=1.5+f*2.5;
   if(wy>h-1)continue;

   cube(.85,1.15,.06,wx,wy,d/2+.035,windowMat,group);
   cube(.85,1.15,.06,wx,wy,-d/2-.035,windowMat,group);
   cube(.06,1.15,d*.75,w/2+.035,wy,-d/4,windowMat,group);
   cube(.06,1.15,d*.75,-w/2-.035,wy,-d/4,windowMat,group);
  }
 }
}

for(let x=-45;x<=45;x+=15){
 for(let z=-45;z<=45;z+=15){
  if(Math.abs(x)<12||Math.abs(z)<12)continue;
  const w=8+Math.random()*3;
  const d=8+Math.random()*3;
  const h=9+Math.random()*22;
  const color=buildingColors[
   Math.floor(Math.random()*buildingColors.length)
  ];
  building(x,z,w,d,h,color);
 }
}

// Streetlights
function streetlight(x,z){
 const poleMat=mat(0x343b42,.35,.7);
 cube(.16,5,.16,x,2.5,z,poleMat);
 cube(1.5,.12,.12,x+.65,4.9,z,poleMat);

 const lamp=new THREE.Mesh(
  new THREE.SphereGeometry(.22,12,8),
  new THREE.MeshBasicMaterial({color:0xffe6a1})
 );
 lamp.position.set(x+1.3,4.8,z);
 scene.add(lamp);
}
for(let i=-45;i<=45;i+=15){
 streetlight(i,-9);
 streetlight(i,9);
}

// Player
const geo=new THREE.CapsuleGeometry(.48,.8,4,8);
const me=new THREE.Mesh(geo,mat(0x00dff5,.4,.3));
me.position.y=.9;
scene.add(me);

const others=new Map();

// Cars
const vehicleList=[];

function makeCar(x,z,color){
 const g=new THREE.Group();
 const bodyMat=mat(color,.3,.55);
 const glassMat=mat(0x152d3c,.18,.4);
 const tireMat=mat(0x111316);

 cube(2.1,.65,4,0,.75,0,bodyMat,g);
 cube(1.65,.8,1.9,0,1.42,-.25,glassMat,g);
 cube(2.05,.15,1,0,.45,1.5,bodyMat,g);

 for(const wx of [-1,1]){
  for(const wz of [-1.3,1.3]){
   const wheel=new THREE.Mesh(
    new THREE.CylinderGeometry(.38,.38,.22,16),
    tireMat
   );
   wheel.rotation.z=Math.PI/2;
   wheel.position.set(wx,.4,wz);
   g.add(wheel);
  }
 }

 for(const wx of [-.72,.72]){
  const lamp=new THREE.Mesh(
   new THREE.BoxGeometry(.35,.2,.08),
   new THREE.MeshBasicMaterial({color:0xfff0c0})
  );
  lamp.position.set(wx,.85,2.02);
  g.add(lamp);
 }

 g.position.set(x,0,z);
 scene.add(g);
 vehicleList.push({group:g,type:'car'});
}

// Bikes
function makeBike(x,z,color){
 const g=new THREE.Group();
 const frame=mat(color,.3,.6);
 const rubber=mat(0x101214);
 const metal=mat(0x89949b,.25,.8);

 for(const wz of [-.85,.85]){
  const wheel=new THREE.Mesh(
   new THREE.TorusGeometry(.38,.1,10,20),
   rubber
  );
  wheel.rotation.y=Math.PI/2;
  wheel.position.set(0,.45,wz);
  g.add(wheel);
 }

 cube(.18,.2,1.1,0,.85,0,frame,g);
 cube(.48,.35,.55,0,1.1,-.1,frame,g);
 cube(.55,.13,.4,0,1.4,-.12,mat(0x171d23),g);
 cube(.08,.7,.08,0,.95,.82,metal,g);

 g.position.set(x,0,z);
 scene.add(g);
 vehicleList.push({group:g,type:'bike'});
}

makeCar(-5,-3,0xd52f42);
makeCar(5,3,0x2878c8);
makeCar(-5,33,0xe7b83e);
makeCar(5,-33,0xeeeeee);

makeBike(-10,-4,0x00c9a7);
makeBike(10,4,0xe83e8c);
makeBike(-10,33,0xf5a623);

// Shards
const shards=[];
function addShard(){
 const m=new THREE.Mesh(
  new THREE.OctahedronGeometry(.45),
  new THREE.MeshStandardMaterial({
   color:0xff38d1,
   emissive:0x9b087c
  })
 );
 m.position.set(
  (Math.random()-.5)*90,
  .8,
  (Math.random()-.5)*90
 );
 scene.add(m);
 shards.push(m);
}
for(let i=0;i<12;i++)addShard();

let x=0,z=0,score=0,joined=false,last=0;
let currentVehicle=null;
let vehicleSpeed=0;
let heading=0;

const keys={};

// Mobile controls
const style=document.createElement('style');
style.textContent=`
#mobileControls{
 position:fixed;bottom:24px;left:18px;
 width:130px;height:130px;border-radius:50%;
 background:#12334ecc;border:2px solid #00eaff;
 touch-action:none;display:none;z-index:10
}
#stick{
 position:absolute;width:52px;height:52px;
 border-radius:50%;background:#00dff0;
 border:2px solid white;left:37px;top:37px;
 pointer-events:none
}
#vehicleBtn{
 position:fixed;right:18px;bottom:28px;
 width:125px;padding:15px;background:#00cbdc;
 color:#00121a;border:2px solid white;
 border-radius:12px;font-weight:bold;
 z-index:12;display:none
}
#vehicleInfo{
 position:fixed;right:18px;bottom:95px;
 background:#09152bee;color:white;
 padding:9px;border-radius:9px;
 display:none;z-index:12
}
@media(pointer:coarse){
 #mobileControls,#vehicleBtn{display:block}
 #right{top:10px;right:8px;width:135px;font-size:12px}
 #status{bottom:165px;font-size:12px}
}`;
document.head.appendChild(style);

const controls=document.createElement('div');
controls.id='mobileControls';
controls.innerHTML='<div id="stick"></div>';
document.body.appendChild(controls);

const stick=document.querySelector('#stick');

const vehicleBtn=document.createElement('button');
vehicleBtn.id='vehicleBtn';
vehicleBtn.textContent='ENTER VEHICLE';
document.body.appendChild(vehicleBtn);

const vehicleInfo=document.createElement('div');
vehicleInfo.id='vehicleInfo';
vehicleInfo.textContent='On foot';
document.body.appendChild(vehicleInfo);

let joyX=0,joyY=0,activeTouch=false;

function resetStick(){
 joyX=0;
 joyY=0;
 activeTouch=false;
 stick.style.left='37px';
 stick.style.top='37px';
}

function moveStick(e){
 const r=controls.getBoundingClientRect();
 let dx=e.clientX-(r.left+r.width/2);
 let dy=e.clientY-(r.top+r.height/2);
 const max=38,len=Math.hypot(dx,dy);

 if(len>max){
  dx=dx/len*max;
  dy=dy/len*max;
 }

 joyX=dx/max;
 joyY=dy/max;
 stick.style.left=(37+dx)+'px';
 stick.style.top=(37+dy)+'px';
}

controls.addEventListener('pointerdown',e=>{
 activeTouch=true;
 controls.setPointerCapture(e.pointerId);
 moveStick(e);
});
controls.addEventListener('pointermove',e=>{
 if(activeTouch)moveStick(e);
});
controls.addEventListener('pointerup',resetStick);
controls.addEventListener('pointercancel',resetStick);

// Vehicle enter/exit
function toggleVehicle(){
 if(currentVehicle){
  currentVehicle=null;
  vehicleSpeed=0;
  me.visible=true;
  vehicleInfo.textContent='On foot';
  vehicleBtn.textContent='ENTER VEHICLE';
  return;
 }

 let nearest=null,dist=5;
 for(const v of vehicleList){
  const d=Math.hypot(
   v.group.position.x-x,
   v.group.position.z-z
  );
  if(d<dist){
   dist=d;
   nearest=v;
  }
 }

 if(nearest){
  currentVehicle=nearest;
  me.visible=false;
  heading=nearest.group.rotation.y;
  vehicleInfo.textContent=nearest.type.toUpperCase()+' MODE';
  vehicleBtn.textContent='EXIT VEHICLE';
 }
}

vehicleBtn.addEventListener('click',toggleVehicle);

onkeydown=e=>{
 keys[e.key.toLowerCase()]=true;
 if(e.key.toLowerCase()==='e')toggleVehicle();
};
onkeyup=e=>{
 keys[e.key.toLowerCase()]=false;
};

document.querySelector('#joinForm').onsubmit=e=>{
 e.preventDefault();
 socket.emit('join',{
  name:document.querySelector('#name').value,
  room:document.querySelector('#roomInput').value||'WORLD'
 });
 joined=true;
 document.querySelector('#join').style.display='none';
};

function safe(s){
 return String(s).replace(/[&<>"']/g,c=>({
  '&':'&amp;',
  '<':'&lt;',
  '>':'&gt;',
  '"':'&quot;',
  "'":'&#39;'
 }[c]));
}

function board(a){
 document.querySelector('#board').innerHTML=
  a.map((p,i)=>`${i+1}. ${safe(p.name)} — ${p.score}`).join('<br>')||
  'No scores yet';
}

function show(a){
 document.querySelector('#count').textContent=a.length;
 document.querySelector('#players').innerHTML=
  a.map(p=>safe(p.name)).join('<br>')||'Just you so far';

 a.forEach(p=>{
  if(p.id===socket.id)return;

  let m=others.get(p.id);
  if(!m){
   m=new THREE.Mesh(geo,mat(0xffa52b));
   m.position.y=.9;
   scene.add(m);
   others.set(p.id,m);
  }
  m.position.x=p.x;
  m.position.z=p.z;
 });
}

socket.on('welcome',d=>{
 document.querySelector('#room').textContent=d.room;
 show(d.players);
 board(d.leaderboard);
});

socket.on('players',show);

socket.on('player-moved',p=>{
 const m=others.get(p.id);
 if(m){
  m.position.x=p.x;
  m.position.z=p.z;
 }
});

socket.on('score',d=>{
 if(d.id===socket.id){
  score=d.score;
  document.querySelector('#score').textContent=score;
 }
 board(d.leaderboard);
});

// Game loop
function animate(t){
 requestAnimationFrame(animate);

 let dx=0,dz=0;

 if(keys.w||keys.arrowup)dz--;
 if(keys.s||keys.arrowdown)dz++;
 if(keys.a||keys.arrowleft)dx--;
 if(keys.d||keys.arrowright)dx++;

 if(currentVehicle){
  dx+=joyX;
  dz+=joyY;

  const throttle=-dz;
  const steering=dx;

  vehicleSpeed+=throttle*.012;
  vehicleSpeed*=.985;
  vehicleSpeed=Math.max(-.18,Math.min(.38,vehicleSpeed));

  heading-=steering*vehicleSpeed*.055;
  currentVehicle.group.rotation.y=heading;

  x+=Math.sin(heading)*vehicleSpeed;
  z+=Math.cos(heading)*vehicleSpeed;

  x=Math.max(-52,Math.min(52,x));
  z=Math.max(-52,Math.min(52,z));

  currentVehicle.group.position.set(x,0,z);
 }else{
  dx+=joyX;
  dz+=joyY;

  const n=Math.hypot(dx,dz)||1;
  if(n>1){
   dx/=n;
   dz/=n;
  }

  x=Math.max(-52,Math.min(52,x+dx*.16));
  z=Math.max(-52,Math.min(52,z+dz*.16));
  me.position.set(x,.9,z);
 }

 if(joined&&t-last>50){
  socket.emit('move',{x,z});
  last=t;
 }

 for(const m of [...shards]){
  m.rotation.y+=.025;
  if(me.visible&&me.position.distanceTo(m.position)<1){
   scene.remove(m);
   shards.splice(shards.indexOf(m),1);
   socket.emit('collect');
   setTimeout(addShard,800);
  }
 }

 camera.position.x+=(x-camera.position.x)*.06;
 camera.position.z+=(z+13-camera.position.z)*.06;
 camera.position.y+=(currentVehicle?8:13-camera.position.y)*.04;
 camera.lookAt(x,0,z);

 renderer.render(scene,camera);
}

animate(0);

onresize=()=>{
 camera.aspect=innerWidth/innerHeight;
 camera.updateProjectionMatrix();
 renderer.setSize(innerWidth,innerHeight);
};

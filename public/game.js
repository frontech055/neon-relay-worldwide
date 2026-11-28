
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const socket=io(),mount=document.querySelector('#game'),scene=new THREE.Scene();
scene.background=new THREE.Color(0x050816);
scene.fog=new THREE.Fog(0x050816,25,65);

const camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.1,100);
camera.position.set(0,15,19);

const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setSize(innerWidth,innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
mount.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0x8ceeff,0x15102d,2));

const floor=new THREE.Mesh(new THREE.PlaneGeometry(54,54),new THREE.MeshStandardMaterial({color:0x09142a}));
floor.rotation.x=-Math.PI/2;
scene.add(floor);
scene.add(new THREE.GridHelper(54,54,0x087e9b,0x12334e));

const geo=new THREE.CapsuleGeometry(.48,.8,4,8);
const me=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0x00eaff,emissive:0x005b77}));
me.position.y=.9;
scene.add(me);

const others=new Map(),shards=[];
function addShard(){
 const m=new THREE.Mesh(new THREE.OctahedronGeometry(.45),new THREE.MeshStandardMaterial({color:0xff38d1,emissive:0x9b087c}));
 m.position.set((Math.random()-.5)*44,.8,(Math.random()-.5)*44);
 scene.add(m);
 shards.push(m);
}
for(let i=0;i<12;i++)addShard();

let x=0,z=0,score=0,joined=false,last=0;
const keys={};
onkeydown=e=>keys[e.key.toLowerCase()]=true;
onkeyup=e=>keys[e.key.toLowerCase()]=false;

// Mobile joystick
const style=document.createElement('style');
style.textContent=`
#mobileControls{position:fixed;bottom:25px;left:22px;width:130px;height:130px;border-radius:50%;background:#12334eaa;border:2px solid #00eaff;touch-action:none;display:none;z-index:10}
#stick{position:absolute;width:52px;height:52px;border-radius:50%;background:#00dff0;border:2px solid white;left:37px;top:37px;pointer-events:none}
@media (pointer:coarse){#mobileControls{display:block}#right{top:12px;right:8px;width:135px;font-size:12px}#status{bottom:165px;font-size:12px}}
`;
document.head.appendChild(style);

const controls=document.createElement('div');
controls.id='mobileControls';
controls.innerHTML='<div id="stick"></div>';
document.body.appendChild(controls);

const stick=document.querySelector('#stick');
let joyX=0,joyY=0,activeTouch=false;

function resetStick(){
 joyX=0;joyY=0;activeTouch=false;
 stick.style.left='37px';
 stick.style.top='37px';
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

function moveStick(e){
 const r=controls.getBoundingClientRect();
 let dx=e.clientX-(r.left+r.width/2);
 let dy=e.clientY-(r.top+r.height/2);
 const max=38,len=Math.hypot(dx,dy);
 if(len>max){dx=dx/len*max;dy=dy/len*max}
 joyX=dx/max;
 joyY=dy/max;
 stick.style.left=(37+dx)+'px';
 stick.style.top=(37+dy)+'px';
}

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
 return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function board(a){
 document.querySelector('#board').innerHTML=a.map((p,i)=>`${i+1}. ${safe(p.name)} — ${p.score}`).join('<br>')||'No scores yet';
}
function show(a){
 document.querySelector('#count').textContent=a.length;
 document.querySelector('#players').innerHTML=a.map(p=>safe(p.name)).join('<br>')||'Just you so far';
 a.forEach(p=>{
  if(p.id===socket.id)return;
  let m=others.get(p.id);
  if(!m){
   m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0xffa52b}));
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
 if(m){m.position.x=p.x;m.position.z=p.z}
});
socket.on('score',d=>{
 if(d.id===socket.id){
  score=d.score;
  document.querySelector('#score').textContent=score;
 }
 board(d.leaderboard);
});

function animate(t){
 requestAnimationFrame(animate);
 let dx=0,dz=0;
 if(keys.w||keys.arrowup)dz--;
 if(keys.s||keys.arrowdown)dz++;
 if(keys.a||keys.arrowleft)dx--;
 if(keys.d||keys.arrowright)dx++;

 dx+=joyX;
 dz+=joyY;

 const n=Math.hypot(dx,dz)||1;
 if(n>1){dx/=n;dz/=n}
 x=Math.max(-25,Math.min(25,x+dx*.16));
 z=Math.max(-25,Math.min(25,z+dz*.16));
 me.position.set(x,.9,z);

 if(joined&&t-last>50){
  socket.emit('move',{x,z});
  last=t;
 }

 for(const m of [...shards]){
  m.rotation.y+=.025;
  if(me.position.distanceTo(m.position)<1){
   scene.remove(m);
   shards.splice(shards.indexOf(m),1);
   socket.emit('collect');
   setTimeout(addShard,800);
  }
 }

 camera.position.x+=(x-camera.position.x)*.04;
 camera.position.z+=(z+19-camera.position.z)*.04;
 camera.lookAt(x,0,z);
 renderer.render(scene,camera);
}
animate(0);

onresize=()=>{
 camera.aspect=innerWidth/innerHeight;
 camera.updateProjectionMatrix();
 renderer.setSize(innerWidth,innerHeight);
};

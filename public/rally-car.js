import * as THREE from 'three';
import {wheels} from './vehicle.js';
import {normalizeCountry,drawFlag} from './countries.js';
export const carStyles={
 expedition:{name:'Expedition 4×4',paint:0x9e2824,shape:[1,1,1],accent:0xd8854b},
 hatch:{name:'Rally Hatch',paint:0xe55935,shape:[.96,.91,.94],accent:0xffe3b2},
 coupe:{name:'Sport Coupe',paint:0xe5aa34,shape:[1.02,.76,1.04],accent:0x273844},
 buggy:{name:'Desert Buggy',paint:0x267d75,shape:[.93,.82,.93],accent:0xf2bd68},
 truck:{name:'Baja Truck',paint:0x4d5895,shape:[1.04,.94,1.1],accent:0xbcdbeb}
};

export function createRallyCarBuilder(scene,defaultCountry=()=>null){
 const standard=(color,options={})=>new THREE.MeshStandardMaterial({color,roughness:.88,...options});
 const boxGeo=new THREE.BoxGeometry(1,1,1);
 const black=standard(0x263332);
 function makeBox(parent,material,x,y,z,width,height,depth){
  const mesh=new THREE.Mesh(boxGeo,material);
  mesh.position.set(x,y,z);mesh.scale.set(width,height,depth);
  mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
 }
 const wheelGeo=new THREE.CylinderGeometry(.49,.49,.39,13);wheelGeo.rotateZ(Math.PI/2);
 const archGeo=new THREE.TorusGeometry(.57,.075,5,12,Math.PI);
 archGeo.rotateY(Math.PI/2);
 const rim=standard(0xadbcbf,{metalness:.5});
 const tail=standard(0xe84734,{emissive:0x581109}),lamp=standard(0xfff0c5,{emissive:0x534321});
 const graphite=standard(0x202b2c,{roughness:.64});
 const antennaGeo=new THREE.CylinderGeometry(.014,.023,.49,5);
 const cargoBlue=standard(0x245e91),cargoCanvas=standard(0x8c793c),rackMat=standard(0x22262c);
 const expeditionGlass=standard(0x68849b,{metalness:.12,roughness:.28});
 const tireLugMaterial=standard(0x171b20);
 const exhaustGeo=new THREE.CylinderGeometry(.077,.077,.27,8);exhaustGeo.rotateX(Math.PI/2);
 const beadGeo=new THREE.CylinderGeometry(.305,.305,.43,12);beadGeo.rotateZ(Math.PI/2);
 function addTreads(parent,mat){
  const blocks=new THREE.InstancedMesh(boxGeo,mat,36);
  const lug=new THREE.Object3D();
  for(let i=0;i<36;i++){
   const angle=((i%18)+(i>=18?.5:0))*2*Math.PI/18;
   lug.position.set(i>=18?.106:-.106,Math.cos(angle)*.48,Math.sin(angle)*.48);
   lug.rotation.set(angle,0,0);lug.scale.set(.22,.081,.125);
   lug.updateMatrix();blocks.setMatrixAt(i,lug.matrix);
  }
  blocks.castShadow=true;parent.add(blocks);
 }
 function expeditionBody(root,paint,ghost,styleId,accent){
  const trim=ghost??rackMat,window=ghost??expeditionGlass;
  makeBox(root,paint,0,.34,-.02,2.12,.57,3.81);
  makeBox(root,paint,0,.68,.99,2.01,.21,1.67);
  makeBox(root,paint,0,1.01,-.50,1.95,.83,2.38);
  makeBox(root,paint,0,1.47,-.49,2.05,.14,2.49);
  makeBox(root,window,0,1.13,.704,1.72,.51,.04);
  makeBox(root,window,0,1.12,-1.703,1.72,.47,.035);
  makeBox(root,trim,0,.31,1.98,2.24,.24,.27);
  makeBox(root,trim,0,.33,-2.00,2.24,.22,.28);
  makeBox(root,trim,0,.59,1.846,1.06,.20,.055);
  for(let i=0;i<5;i++)makeBox(root,ghost??rim,(i-2)*.178,.59,1.881,.026,.143,.018);
  for(const side of [-1,1]){
   for(const z of [.16,-.99])makeBox(root,window,side*.986,1.13,z,.028,.48,.93);
   makeBox(root,trim,side*1.012,.755,-.32,.04,.055,.21);
   makeBox(root,trim,side*1.059,.29,-.07,.16,.115,1.42);
   makeBox(root,trim,side*1.071,.87,.63,.22,.145,.23);
   makeBox(root,ghost??lamp,side*.77,.61,1.859,.38,.22,.042);
   makeBox(root,ghost??tail,side*.79,.64,-1.94,.27,.195,.052);
   makeBox(root,trim,side*.88,1.57,-.55,.067,.085,2.04);
   makeBox(root,trim,side*.77,1.60,-1.53,.065,.18,.075);
   makeBox(root,trim,side*.77,1.60,.43,.065,.18,.075);
  }
  for(const z of [-1.51,-.87,-.22,.43])makeBox(root,trim,0,1.61,z,1.76,.075,.067);
  for(const side of [-1,1]){
   makeBox(root,accent,side*1.064,.54,-.25,.025,.064,2.27);
   if(styleId==='buggy')makeBox(root,trim,side*1.07,1.05,-.55,.07,.085,1.94);
   if(styleId==='truck')makeBox(root,trim,side*1.08,.48,-1.24,.12,.31,1.20);
  }
  if(styleId==='hatch'||styleId==='coupe'){
   makeBox(root,accent,0,.794,.95,.22,.024,1.51);
   makeBox(root,trim,0,1.37,-1.78,1.91,.11,.34);
  }
  if(styleId==='buggy'||styleId==='truck'){
   for(let i=0;i<3;i++)makeBox(root,ghost??lamp,(i-1)*.39,1.652,.515,.23,.157,.132);
  }
  makeBox(root,ghost??cargoBlue,-.28,1.77,-.62,.95,.27,.54);
  makeBox(root,ghost??cargoCanvas,.59,1.77,-1.16,.42,.27,.51);
  makeBox(root,ghost??rim,-.54,1.91,-.62,.07,.04,.55);
  makeBox(root,ghost??rim,-.04,1.91,-.62,.07,.04,.55);
  const spare=new THREE.Group();
  spare.position.set(.03,.99,-2.09);spare.rotation.y=Math.PI/2;spare.scale.setScalar(.84);
  root.add(spare);
  spare.add(new THREE.Mesh(wheelGeo,ghost??tireLugMaterial),new THREE.Mesh(beadGeo,ghost??rim));
  if(!ghost)addTreads(spare,tireLugMaterial);
  makeBox(root,trim,.72,.42,-1.94,.39,.12,.047);
  const pipe=new THREE.Mesh(exhaustGeo,ghost??rim);pipe.position.set(.65,.19,-2.12);root.add(pipe);
 }
 function buildCar(styleId,isGhost=false,country=defaultCountry()){
  const style=carStyles[styleId]??carStyles.hatch,root=new THREE.Group();
  const ghost=isGhost?standard(0x7affed,{transparent:true,opacity:.45,depthWrite:false,emissive:0x229980}):null;
  const paint=ghost??standard(style.paint,{roughness:.49}),dark=ghost??black;
  const accent=ghost??standard(style.accent,{roughness:.65});
  const beams=[];
  if(!isGhost){
   for(const side of [-1,1]){
    const beam=new THREE.SpotLight(0xffeee2,0,57,.34,.67,1.36);
    beam.position.set(side*.77*style.shape[0],.62*style.shape[1],1.94*style.shape[2]);
    beam.target.position.set(side*2.4,-1.65,24);
    root.add(beam,beam.target);beams.push(beam);
   }
  }
  const shell=new THREE.Group();
  shell.scale.set(...style.shape);
  root.add(shell);
  expeditionBody(shell,paint,ghost,styleId,accent);
  const wheelModels=wheels.map(([x,z])=>{
   const axle=new THREE.Group(),spinner=new THREE.Group();
   axle.position.set(x,.14-.52,z);root.add(axle);axle.add(spinner);
   for(const [shape,mat] of [[wheelGeo,dark],[beadGeo,ghost??rim]]){
    const mesh=new THREE.Mesh(shape,mat);mesh.castShadow=!isGhost;spinner.add(mesh);
   }
   if(!isGhost){
    addTreads(spinner,tireLugMaterial);
    for(const face of [-1,1])for(let i=0;i<6;i++){
     const angle=i*Math.PI/3;
     makeBox(spinner,rackMat,face*.218,Math.sin(angle)*.19,Math.cos(angle)*.19,.017,.068,.068);
    }
   }
   const side=Math.sign(x);
   const hub=makeBox(root,dark,side*.59,axle.position.y,z,.75,.13,.16);
   const strut=makeBox(root,ghost??rim,side*.78,0,z,.11,.50,.13);
   const arch=new THREE.Mesh(archGeo,ghost??rackMat);
   arch.position.set(side*1.13,-.055,z);
   arch.castShadow=!isGhost;root.add(arch);
   return {axle,spinner,hub,strut};
  });
  let pennant,flagTexture,flagMaterial,flagGeometry;
  if(normalizeCountry(country)){
   const mountX=-.64*style.shape[0],mountY=1.54*style.shape[1],mountZ=-1.1*style.shape[2];
   makeBox(root,graphite,mountX,mountY+.024,mountZ,.13,.073,.13);
   const mast=new THREE.Mesh(antennaGeo,graphite);
   mast.scale.y=1.65;
   mast.position.set(mountX,mountY+.39,mountZ);root.add(mast);
   flagTexture=new THREE.CanvasTexture(drawFlag(country));
   flagTexture.colorSpace=THREE.SRGBColorSpace;
   flagMaterial=new THREE.MeshBasicMaterial({map:flagTexture,side:THREE.DoubleSide,transparent:true,alphaTest:.22,toneMapped:false});
   flagGeometry=new THREE.PlaneGeometry(.73,.48,10,2);
   flagGeometry.translate(.365,0,0);
   pennant=new THREE.Mesh(flagGeometry,flagMaterial);
   pennant.position.set(mountX,mountY+.558,mountZ);
   pennant.rotation.y=-.17;
   root.add(pennant);
  }
  root.traverse(mesh=>{if(isGhost&&mesh.isMesh)mesh.castShadow=false;});
  scene.add(root);
  return {root,wheelModels,pennant,beams,dispose(){
   root.removeFromParent();paint.dispose();if(!ghost)accent.dispose();
   for(const beam of beams)beam.dispose();
   flagTexture?.dispose();flagMaterial?.dispose();flagGeometry?.dispose();
   root.traverse(node=>{if(node.isInstancedMesh)node.dispose();});
  }};
 }

 return {buildCar,lamp,tail};
}
import GUI from 'lil-gui';
import * as THREE from 'three';
import { DRACOLoader, GLTFLoader, RGBELoader } from 'three/examples/jsm/Addons.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { depth } from 'three/tsl';

const canvas = document.querySelector('.webgl');

const scene = new THREE.Scene();

const gui = new GUI();
const rgbeLoader = new RGBELoader();
const gltfLoader = new GLTFLoader();
const dracoLoader = new DRACOLoader()
dracoLoader.setDecoderPath('./static/models/draco/');
gltfLoader.setDRACOLoader(dracoLoader);


const textureLoader = new THREE.TextureLoader();
const colorTexture = textureLoader.load('./static/models/LeePerrySmith/color.jpg')
colorTexture.colorSpace = THREE.SRGBColorSpace
const normalTexture = textureLoader.load('./static/models/LeePerrySmith/normal.jpg')

// const castleARMTexture = textureLoader.load('./static/textures/castle_brick/castle_brick_broken_06_arm_1k.jpg');
// const castlediffTexture = textureLoader.load('./static/textures/castle_brick/castle_brick_broken_06_diff_1k.jpg');
// castlediffTexture.colorSpace = THREE.SRGBColorSpace;
// const castleNormalTexture = textureLoader.load('./static/textures/castle_brick/castle_brick_broken_06_nor_gl_1k.png');
// const woodARMTexture = textureLoader.load('./static/textures/wood_cabin/wood_cabinet_worn_long_arm_1k.jpg');
// const wooddiffTexture = textureLoader.load('./static/textures/wood_cabin/wood_cabinet_worn_long_diff_1k.jpg');
// wooddiffTexture.colorSpace = THREE.SRGBColorSpace;
// const woodNormalTexture = textureLoader.load('./static/textures/wood_cabin/wood_cabinet_worn_long_nor_gl_1k.png');



const directionalLight = new THREE.DirectionalLight('#ffffff',3);
directionalLight.position.set(1.395,-0.3260,6.804);
scene.add(directionalLight);

gui.add(directionalLight,'intensity',0,10,0.001).name('lightIntensity');
gui.add(directionalLight.position,'x',-10,10,0.001).name('lightX');
gui.add(directionalLight.position,'y',-10,10,0.001).name('lightY');
gui.add(directionalLight.position,'z',-10,10,0.001).name('lightZ');
gui.add(directionalLight.shadow, 'bias',-0.05,0.05,0.001)
gui.add(directionalLight.shadow, 'normalBias',-0.05,0.05,0.001)
directionalLight.castShadow = true;
gui.add(directionalLight,'castShadow').name('castShadow');
directionalLight.shadow.mapSize.width = 512;
directionalLight.shadow.mapSize.height = 512;
directionalLight.shadow.camera.far = 15;
directionalLight.target.position.set(0,1,0)

const directionalLigthCameraHelper = new THREE.CameraHelper(directionalLight.shadow.camera)
// scene.add(directionalLigthCameraHelper);
directionalLight.target.updateMatrixWorld();

directionalLight.shadow.bias = -0.002;
directionalLight.shadow.normalBias = 0.034;


rgbeLoader.load(
  './static/teutonic_castle_moat_2k.hdr',
  (environmentMap) =>{
    environmentMap.mapping = THREE.EquirectangularReflectionMapping;
    environmentMap.colorSpace = THREE.SRGBColorSpace;
    scene.background = environmentMap;
    scene.environment = environmentMap;
    scene.environmentIntensity = 1;
  }

)




gui.add(scene,'environmentIntensity',0,10,0.001)


const updateAllMaterials = ()=>{
  scene.traverse((child)=>{
    if(child.isMesh && child.material.isMeshStandardMaterial){
      child.material.envMapIntensity = 1;
      child.material.needsUpdate = true
      child.castShadow = true;
      child.receiveShadow = true;
    }
  })
}
const plane = new THREE.Mesh(
  new THREE.PlaneGeometry(15,15,15),
  new THREE.MeshStandardMaterial()
)
plane .position.z = -5
plane.position.x = -3
plane.rotation.x = Math.PI * 2
// plane.rotation.y = Math.PI

scene.add(plane)
const depthMaterial = new THREE.MeshDepthMaterial({
  depthPacking:THREE.RGBADepthPacking
})
const material = new THREE.MeshStandardMaterial({
  map:colorTexture,
  normalMap:normalTexture
})
const customUniforms ={
  uTime : {value:0}
}

material.onBeforeCompile=(shader)=>{
  shader.uniforms.uTime =customUniforms.uTime
  shader.vertexShader = shader.vertexShader.replace(
    '#include <common>',
    `#include <common>
    uniform float uTime;
     mat2 get2dRotateMatrix(float _angle)
     {
        return mat2(cos(_angle),-sin(_angle),sin(_angle),cos(_angle));
     }
    `
  )
  shader.vertexShader = shader.vertexShader.replace(
    '#include <beginnormal_vertex>',
    `
    #include <beginnormal_vertex>
    float angle = abs((sin(position.y + uTime) * cos(position.y + uTime))) * 0.9;
    mat2 rotateMatrix = get2dRotateMatrix(angle);
    objectNormal.xz = objectNormal.xz * rotateMatrix;
     
    `
  )
  shader.vertexShader = shader.vertexShader.replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>
    
    transformed.xz = transformed.xz * rotateMatrix;
    `
  )
}

depthMaterial.onBeforeCompile = (shader)=>{
  shader.uniforms.uTime =customUniforms.uTime
  shader.vertexShader = shader.vertexShader.replace(
    '#include <common>',
    `#include <common>
    uniform float uTime;
     mat2 get2dRotateMatrix(float _angle)
     {
        return mat2(cos(_angle),-sin(_angle),sin(_angle),cos(_angle));
     }
    `
  )
  shader.vertexShader = shader.vertexShader.replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>
    float angle = abs((sin(position.y + uTime) * cos(position.y + uTime))) * 0.9;
    mat2 rotateMatrix = get2dRotateMatrix(angle);
    transformed.xz = transformed.xz * rotateMatrix;
    `
  )
}

gltfLoader.load(
  '../static/models/LeePerrySmith/LeePerrySmith.glb',
  (gltf) =>{
    // gltf.scene.scale.set(0.2, 0.2,0.2);
    const mesh = gltf.scene.children[0];
    mesh.material = material
    mesh.customDepthMaterial = depthMaterial
    gltf.scene.position.set(0, 0,0 );
    scene.add(mesh);
    updateAllMaterials();
  }
)


const sizes ={
  width: window.innerWidth,
  height: window.innerHeight
}

window.addEventListener('resize',()=>{
  sizes.width = window.innerWidth;
  sizes.height = window.innerHeight;

  camera.aspect = sizes.width / sizes.height;
  camera.updateProjectionMatrix();

  renderer.setSize(sizes.width, sizes.height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
})

const camera = new THREE.PerspectiveCamera(75, sizes.width / sizes.height, 0.1, 100);
camera.position.z = 7;
camera.position.y = 5;
// camera.lookAt(mesh.position);
scene.add(camera);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;

const renderer = new THREE.WebGLRenderer({
  canvas: canvas,
  antialias:true //if devicePixelRatio is more than 1, it will cause performance issues
})
renderer.setSize(sizes.width, sizes.height);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1;

const renderOptions = {
  NoToneMapping: THREE.NoToneMapping,
  LinearToneMapping: THREE.LinearToneMapping,
  ReinhardToneMapping: THREE.ReinhardToneMapping,
  CineonToneMapping: THREE.CineonToneMapping,
  ACESFilmicToneMapping: THREE.ACESFilmicToneMapping,
}
gui.add(renderer,'toneMapping',renderOptions).onChange((value)=>{
  renderer.toneMapping = value;
})
gui.add(renderer,'toneMappingExposure',0,10,0.001)



const clock = new THREE.Clock();

function tick(){
  const elapsedTime = clock.getElapsedTime()

  customUniforms.uTime.value = elapsedTime;
  
  controls.update();
  renderer.render(scene, camera);
  window.requestAnimationFrame(tick);
}
tick();
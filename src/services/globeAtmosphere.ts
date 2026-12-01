import * as THREE from 'three';
import { getSubsolarPoint } from './sunPosition';

export function getWorldSunDirection(date: Date): THREE.Vector3 {
  const { lat, lng } = getSubsolarPoint(date);
  const latitude = THREE.MathUtils.degToRad(lat);
  const longitude = THREE.MathUtils.degToRad(lng);
  return new THREE.Vector3(
    Math.cos(latitude) * Math.sin(longitude),
    Math.sin(latitude),
    Math.cos(latitude) * Math.cos(longitude)
  )
    .applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2)
    .normalize();
}

export function loadTextureWithFallback(loader: THREE.TextureLoader, url: string): THREE.Texture {
  const texture = new THREE.Texture();
  loader.load(
    url,
    (loaded) => {
      if (texture.userData.disposed) {
        loaded.dispose();
        return;
      }
      texture.image = loaded.image;
      texture.colorSpace = loaded.colorSpace;
      texture.needsUpdate = true;
      loaded.dispose();
    },
    undefined,
    (err) => {
      console.debug('Doku yüklenemedi, nötr yedek renk kullanılıyor:', url, err);
    }
  );
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createStarfieldPoints(starCount: number): THREE.Points {
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 600 + Math.random() * 950;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    starPositions[i * 3 + 2] = r * Math.cos(phi);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xe2e8f0,
    size: 1.4,
    transparent: true,
    opacity: 0.75,
  });
  return new THREE.Points(starGeo, starMat);
}

export function createNightTerminatorLayer(nightTextureUrl: string): {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  updateSun: () => void;
} {
  const textureLoader = new THREE.TextureLoader();
  textureLoader.setCrossOrigin('anonymous');
  const nightTex = loadTextureWithFallback(textureLoader, nightTextureUrl);
  const nightGeo = new THREE.SphereGeometry(100.28, 64, 64);
  const nightMat = new THREE.ShaderMaterial({
    uniforms: {
      nightMap: { value: nightTex },
      sunDirection: { value: new THREE.Vector3(0, 0, 1) },
      nightOpacity: { value: 0.62 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vSphereNormal;
      void main() {
        vUv = uv;
        vSphereNormal = normalize(normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D nightMap;
      uniform vec3 sunDirection;
      uniform float nightOpacity;
      varying vec2 vUv;
      varying vec3 vSphereNormal;
      void main() {
        float daylight = dot(normalize(vSphereNormal), normalize(sunDirection));
        float nightMask = 1.0 - smoothstep(-0.12, 0.08, daylight);
        vec4 nightColor = texture2D(nightMap, vUv);
        gl_FragColor = vec4(nightColor.rgb, nightMask * nightOpacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    blending: THREE.NormalBlending,
    depthWrite: false,
  });
  nightMat.userData.ownedTexture = nightTex;
  const nightMesh = new THREE.Mesh(nightGeo, nightMat);
  nightMesh.rotation.y = -Math.PI / 2;
  const updateSun = () => {
    nightMat.uniforms.sunDirection.value.copy(getWorldSunDirection(new Date()));
  };
  updateSun();
  return { mesh: nightMesh, material: nightMat, updateSun };
}

export function createAtmosphereHaloMesh(): THREE.Mesh {
  const haloGeo = new THREE.SphereGeometry(113.8, 64, 64);
  const haloMat = new THREE.ShaderMaterial({
    uniforms: { glowColor: { value: new THREE.Color('#0c5b87') } },
    vertexShader: `
      varying vec3 vNormal;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 glowColor;
      varying vec3 vNormal;
      void main() {
        float intensity = pow(0.72 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.0);
        gl_FragColor = vec4(glowColor, 1.0) * intensity * 0.34;
      }
    `,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  return new THREE.Mesh(haloGeo, haloMat);
}

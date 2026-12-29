// ===== External .glb 3D Asset Loader (GLTFLoader + DRACOLoader + Manifest Pipeline) =====
// Loads external sculpted .glb models from assets/models/ driven strictly by assets/manifest.json
// as the single source of truth for scale, pivot grounding, yaw, shadows, and bounding boxes.
// Intentionally does NOT construct characters, trees, or props out of Box/Sphere/Cylinder primitives.
//
// Rendering rig configuration (when initializing a renderer or scene):
//   - ACESFilmicToneMapping + sRGBEncoding
//   - Soft PCF shadows (PCFShadowMap)
//   - Subtle hemisphere + directional key + directional rim light rig
//   - PMREMGenerator environment reflections
//   - Optional thin back-face outline pass ONLY where manifest entry specifies outline: true

const WorldGLB = (() => {
  const MANIFEST_URL = 'assets/manifest.json';
  const CDN_GLTF = 'https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/loaders/GLTFLoader.js';
  const CDN_DRACO = 'https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/loaders/DRACOLoader.js';

  let manifest = null;
  let gltfLoader = null;
  let dracoLoader = null;
  let loadersPromise = null;
  let envRT = null;
  const templates = new Map(); // id -> { scene, animations, entry, box, size }
  const failed = new Set();

  function loadScriptOnce(url) {
    return new Promise((resolve, reject) => {
      const existing = [...document.scripts].find((s) => s.src === url);
      if (existing) { resolve(); return; }
      const el = document.createElement('script');
      el.src = url;
      el.async = true;
      el.onload = () => resolve();
      el.onerror = () => reject(new Error('Failed to load ' + url));
      document.head.appendChild(el);
    });
  }

  async function ensureLoaders() {
    if (gltfLoader) return gltfLoader;
    if (loadersPromise) return loadersPromise;
    loadersPromise = (async () => {
      if (!window.THREE) throw new Error('THREE must be loaded before WorldGLB.ensureLoaders()');
      if (!THREE.DRACOLoader) await loadScriptOnce(CDN_DRACO);
      if (!THREE.GLTFLoader) await loadScriptOnce(CDN_GLTF);
      dracoLoader = new THREE.DRACOLoader();
      const dPath = (manifest && manifest.defaults && manifest.defaults.dracoDecoderPath) ||
        'https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/libs/draco/gltf/';
      dracoLoader.setDecoderPath(dPath);
      gltfLoader = new THREE.GLTFLoader();
      gltfLoader.setDRACOLoader(dracoLoader);
      return gltfLoader;
    })().catch((err) => {
      loadersPromise = null;
      throw err;
    });
    return loadersPromise;
  }

  // Configure any Three.js renderer with ACESFilmicToneMapping + soft PCF shadows
  function configureRenderer(renderer) {
    if (!renderer || !window.THREE) return renderer;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    return renderer;
  }

  // Subtle hemisphere + directional key + directional rim light rig
  function createLightRig(scene) {
    if (!scene || !window.THREE) return null;
    const hemi = new THREE.HemisphereLight('#d6d4cf', '#463b2d', 0.65);
    const key = new THREE.DirectionalLight('#ffecd2', 1.85);
    key.position.set(-5, 8, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.02;
    key.shadow.radius = 2.5;
    const rim = new THREE.DirectionalLight('#c4d4ee', 0.90);
    rim.position.set(5, 4.5, -6);
    scene.add(hemi, key, rim);
    return { hemi, key, rim };
  }

  // PMREMGenerator studio environment reflections for external PBR .glb assets
  function buildEnv(renderer) {
    if (envRT || !renderer || !window.THREE || !THREE.PMREMGenerator) return envRT;
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new THREE.Scene();
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(24, 24, 16),
        new THREE.ShaderMaterial({
          side: THREE.BackSide,
          vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
          fragmentShader: `varying vec3 vP; void main(){
            float y = vP.y;
            vec3 base = mix(vec3(0.10,0.09,0.08), vec3(0.32,0.32,0.34), smoothstep(-0.2,0.8,y));
            float sun = pow(max(dot(vP, normalize(vec3(-0.6,0.65,0.55))), 0.0), 18.0);
            float rim = pow(max(dot(vP, normalize(vec3(0.75,0.35,-0.6))), 0.0), 10.0);
            gl_FragColor = vec4(base + vec3(0.92,0.78,0.58)*sun + vec3(0.38,0.44,0.54)*rim, 1.0);
          }`,
        })
      );
      envScene.add(dome);
      envRT = pmrem.fromScene(envScene, 0.025);
      pmrem.dispose();
    } catch (e) {
      envRT = null;
    }
    return envRT;
  }

  // Optional thin inverted-hull outline pass ONLY when entry.outline === true
  function applyOutline(root, thickness, colorHex) {
    const addList = [];
    const outlineMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(colorHex || '#14110e'),
      side: THREE.BackSide,
    });
    root.traverse((o) => {
      if (!o.isMesh || !o.geometry || o.userData.isOutline) return;
      const hull = new THREE.Mesh(o.geometry, outlineMat);
      hull.scale.setScalar(1 + (thickness || 0.018));
      hull.userData.isOutline = true;
      hull.castShadow = false;
      hull.receiveShadow = false;
      addList.push({ parent: o, hull });
    });
    for (const item of addList) item.parent.add(item.hull);
  }

  function applyManifestTransform(wrapper, sceneObj, entry) {
    const defs = (manifest && manifest.defaults) || {};
    const yaw = entry.yaw != null ? entry.yaw : (defs.yaw || 0);
    if (yaw) sceneObj.rotation.y = yaw;
    wrapper.add(sceneObj);
    wrapper.updateMatrixWorld(true);

    // Measure true bounding box and scale to manifest targetHeight (or explicit scale)
    let box = new THREE.Box3().setFromObject(wrapper);
    let size = box.getSize(new THREE.Vector3());
    let scale = entry.scale != null ? entry.scale : 1;
    if (entry.scale == null && entry.targetHeight && size.y > 1e-4) {
      scale = entry.targetHeight / size.y;
    }
    sceneObj.scale.multiplyScalar(scale);
    wrapper.updateMatrixWorld(true);

    // Ground pivot strictly to y = 0 and center X/Z footprint
    box = new THREE.Box3().setFromObject(wrapper);
    const center = box.getCenter(new THREE.Vector3());
    if (entry.ground !== false && defs.ground !== false) {
      sceneObj.position.y -= box.min.y;
      sceneObj.position.x -= center.x;
      sceneObj.position.z -= center.z;
    }
    wrapper.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(wrapper);
    size = box.getSize(new THREE.Vector3());

    const cast = entry.castShadow != null ? entry.castShadow : (defs.castShadow !== false);
    const recv = entry.receiveShadow != null ? entry.receiveShadow : (defs.receiveShadow !== false);
    const envI = entry.envIntensity != null ? entry.envIntensity : (defs.envIntensity || 0.95);
    sceneObj.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = cast;
      o.receiveShadow = recv;
      if (o.material && o.material.isMeshStandardMaterial) {
        if (envRT && envRT.texture) o.material.envMap = envRT.texture;
        o.material.envMapIntensity = envI;
        o.material.needsUpdate = true;
      }
    });

    if (entry.outline === true) {
      applyOutline(sceneObj, entry.outlineThickness || defs.outlineThickness, entry.outlineColor || defs.outlineColor);
    }
    return { box, size };
  }

  async function init(renderer) {
    if (renderer) buildEnv(renderer);
    if (!manifest) {
      try {
        const res = await fetch(MANIFEST_URL, { cache: 'no-cache' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        manifest = await res.json();
      } catch (e) {
        manifest = { defaults: { modelsPath: 'assets/models/' }, models: {} };
        return manifest;
      }
    }
    // Preload ONLY entries explicitly marked enabled: true so missing .glb files never produce 404 console errors
    const entries = Object.entries(manifest.models || {}).filter(([, v]) => v && v.enabled && v.file);
    if (!entries.length) return manifest;
    await ensureLoaders();
    await Promise.all(entries.map(([id]) => load(id)));
    return manifest;
  }

  async function load(id) {
    if (templates.has(id)) return templates.get(id);
    if (failed.has(id) || !manifest || !manifest.models || !manifest.models[id]) return null;
    const entry = manifest.models[id];
    if (!entry.enabled || !entry.file) return null;
    await ensureLoaders();
    const base = (manifest.defaults && manifest.defaults.modelsPath) || 'assets/models/';
    const url = base + entry.file;
    return new Promise((resolve) => {
      gltfLoader.load(
        url,
        (gltf) => {
          const rec = { scene: gltf.scene, animations: gltf.animations || [], entry };
          templates.set(id, rec);
          resolve(rec);
        },
        undefined,
        () => {
          failed.add(id);
          resolve(null);
        }
      );
    });
  }

  function has(id) {
    return templates.has(id);
  }

  function listManifest() {
    return manifest && manifest.models ? Object.keys(manifest.models) : [];
  }

  function listLoaded() {
    return [...templates.keys()];
  }

  function build(id) {
    const rec = templates.get(id);
    if (!rec) return null;
    const root = new THREE.Group();
    const clone = rec.scene.clone(true);
    const { size } = applyManifestTransform(root, clone, rec.entry);
    let mixer = null;
    if (rec.entry.anim !== false && rec.animations && rec.animations.length && THREE.AnimationMixer) {
      mixer = new THREE.AnimationMixer(clone);
      mixer.clipAction(rec.animations[0]).play();
    }
    let lastT = null;
    const anim = (t) => {
      if (!mixer) return;
      const dt = lastT == null ? 0.016 : Math.max(0, Math.min(0.1, t - lastT));
      lastT = t;
      mixer.update(dt);
    };
    const rad = Math.max(size.x, size.z) * 0.55 || 1.5;
    return {
      root,
      anim,
      height: size.y || 2.0,
      radius: rad,
      centerY: (size.y || 2.0) * 0.5,
      snapDist: Math.max(4.5, Math.max(size.x, size.y, size.z) * 2.15),
      snapYaw: 0.65,
      snapPitch: 0.20,
      externalGLB: true,
    };
  }

  return {
    init,
    load,
    has,
    build,
    listManifest,
    listLoaded,
    getManifest: () => manifest,
    configureRenderer,
    createLightRig,
    buildEnv,
    ensureLoaders,
  };
})();

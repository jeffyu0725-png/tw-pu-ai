// 成功畢業島 3D 世界核心引擎（冰雪群島 × 上帝視角 × 地面漫遊 × 日夜光影 × 生活感）
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { STYLE, makeMat, makeGlowSpriteTexture } from './style-kit.js';
import {
  buildProfessorHero,
  buildResident,
  buildHouse,
  buildLandmark,
  buildWindmill,
  buildSnowPine,
  buildSakuraTree,
  buildFlowerField,
  buildLampPost,
  buildBench,
  buildSignpost,
  buildCrates,
  buildWell,
  buildDockAndBoat,
  buildRockCluster,
  buildAnimal,
  buildCloud,
  buildBirdFlock,
  buildSailboat,
  buildIceberg,
} from './models.js';

const ISLAND_LAYOUT = {
  center: { x: 0, z: 0, radius: 14.2, height: 2.35 },
  'island-01': { x: -33.5, z: -11.0, radius: 11.4, height: 2.35 },
  'island-02': { x: 0, z: -35.5, radius: 11.4, height: 2.35 },
  'island-03': { x: 33.5, z: -11.0, radius: 11.4, height: 2.35 },
  'island-04': { x: 20.8, z: 28.6, radius: 11.4, height: 2.35 },
  'island-05': { x: -20.8, z: 28.6, radius: 11.4, height: 2.35 },
};

const DEFAULT_CAM_POS = new THREE.Vector3(0, 46, 68);
const DEFAULT_CAM_TARGET = new THREE.Vector3(0, 1.5, 2);

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export class IslandWorld {
  constructor(container, content, callbacks) {
    this.container = container;
    this.content = content;
    this.cb = callbacks;
    this.isMobile = window.innerWidth < 768;
    this.quality = this.isMobile ? 'medium' : 'high';
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.islandMeshes = new Map();
    this.buildingRegistry = new Map(); // buildingId -> { islandId, building, group, doorWorldPos, doorForward, centerWorld, radius }
    this.islandEntries = [];
    this.residents = [];
    this.animals = [];
    this.bridges = [];
    this.obstacles = [];
    this.nightWindows = [];
    this.nightLamps = [];
    this.glowAnchors = [];
    this.glowSprites = [];
    this.animatedParts = [];
    this.clouds = [];
    this.birdFlocks = [];
    this.sailboats = [];
    this.icebergs = [];

    this.timeMode = 'auto'; // 'day' | 'dusk' | 'night' | 'auto' | 'realtime'
    this.themeMode = 'auto'; // 'auto' | 'sunset' | 'sand' | 'dusk'
    this.clockHour = 10.5;
    this.currentSkyState = this._cloneTheme(STYLE.themes.sunset);
    this.targetSkyState = this._cloneTheme(STYLE.themes.sunset);

    // 漫遊與主角狀態
    this.walkMode = false;
    this.firstPerson = false;
    this.keys = {};
    this.dpad = { up: false, down: false, left: false, right: false };
    this.heroYaw = 0;
    this.heroPos = new THREE.Vector3(0, 2.38, 4.8);
    this.heroTargetPos = null;
    this.walkCamYaw = 0;
    this.walkCamPitch = 0.22;
    this.isDraggingLook = false;

    // 鏡頭運鏡狀態（上帝視角）
    this.cinema = null;
    this.activeEntityForBubble = null;

    // FPS 監控自動降級
    this.fpsSamples = [];
    this.lastTime = performance.now();
    this.elapsed = 0;
    this.disposed = false;
    this.pausedByVisibility = false;

    this._initRenderer();
    this._initScene();
    this._buildEnvironment();
    this._buildArchipelago();
    this._buildHero();
    this._buildResidents();
    this._buildAnimals();
    this._buildSkyAndSeaLife();
    this._bindEvents();

    this.setQuality(this.quality);
    this._animate();
  }

  _cloneTheme(t) {
    return {
      skyTop: new THREE.Color(t.skyTop),
      skyMid: new THREE.Color(t.skyMid),
      skyHorizon: new THREE.Color(t.skyHorizon),
      fogColor: new THREE.Color(t.fogColor),
      seaColor: new THREE.Color(t.seaColor),
      cloudColor: new THREE.Color(t.cloudColor),
      sunColor: new THREE.Color(t.sunColor),
      sunIntensity: t.sunIntensity,
      hemiSky: new THREE.Color(t.hemiSky),
      hemiGround: new THREE.Color(t.hemiGround),
      hemiIntensity: t.hemiIntensity,
      nightFactor: t.nightFactor,
    };
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2));
    this.renderer.setSize(this.container.clientWidth || window.innerWidth, this.container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.appendChild(this.renderer.domElement);
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(STYLE.themes.sunset.fogColor, 0.0046);

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(44, w / h, 0.4, 420);
    this.camera.position.copy(DEFAULT_CAM_POS);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.maxPolarAngle = Math.PI * 0.46;
    this.controls.minPolarAngle = 0.14;
    this.controls.minDistance = 12;
    this.controls.maxDistance = 132;
    this.controls.target.copy(DEFAULT_CAM_TARGET);

    // 燈光（方向光＋陰影＋半球光＋最多 4 盞夜晚點光）
    this.hemiLight = new THREE.HemisphereLight(STYLE.themes.sunset.hemiSky, STYLE.themes.sunset.hemiGround, 0.9);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(STYLE.themes.sunset.sunColor, 1.55);
    this.sunLight.position.set(42, 62, 34);
    this.sunLight.castShadow = true;
    const smSize = this.isMobile ? 1024 : 2048;
    this.sunLight.shadow.mapSize.set(smSize, smSize);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 190;
    const d = 62;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0007;
    this.scene.add(this.sunLight);

    // 中央廣場與重點暖光（總共 3 盞 PointLight，嚴格 <= 4 盞規範）
    this.nightPointLights = [];
    const plPositions = [
      [0, 5.5, 0, 28],
      [-33.5, 6.2, -11.0, 20],
      [20.8, 5.5, 28.6, 20],
    ];
    for (const [x, y, z, dist] of plPositions) {
      const pl = new THREE.PointLight(0xffd384, 0, dist, 1.8);
      pl.position.set(x, y, z);
      this.scene.add(pl);
      this.nightPointLights.push(pl);
    }

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.glowTex = makeGlowSpriteTexture();
  }

  _buildEnvironment() {
    // 漸層天空穹頂
    const skyGeo = new THREE.SphereGeometry(210, 24, 16);
    this.skyUniforms = {
      uTop: { value: new THREE.Color(STYLE.themes.sunset.skyTop) },
      uMid: { value: new THREE.Color(STYLE.themes.sunset.skyMid) },
      uBot: { value: new THREE.Color(STYLE.themes.sunset.skyHorizon) },
    };
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: this.skyUniforms,
      vertexShader: `
        varying vec3 vPos;
        void main() {
          vPos = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uBot;
        varying vec3 vPos;
        void main() {
          float h = clamp(vPos.y, 0.0, 1.0);
          vec3 col = h < 0.28 ? mix(uBot, uMid, h / 0.28) : mix(uMid, uTop, (h - 0.28) / 0.72);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyDome);

    // 太陽與月亮光暈
    this.sunSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: makeGlowSpriteTexture('#fff9d6', 'rgba(255,210,120,0)'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    this.sunSprite.scale.set(24, 24, 1);
    this.sunSprite.position.set(68, 72, -85);
    this.scene.add(this.sunSprite);

    this.moonSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: makeGlowSpriteTexture('#e8f2ff', 'rgba(140,185,255,0)'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    this.moonSprite.scale.set(18, 18, 1);
    this.moonSprite.position.set(-72, 65, -75);
    this.scene.add(this.moonSprite);

    // 夜晚星空
    const starCount = 320;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.18 + Math.random() * 0.82);
      const r = 185;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi);
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starsMat = new THREE.PointsMaterial({ color: 0xfff8dc, size: 1.45, transparent: true, opacity: 0, depthWrite: false });
    this.stars = new THREE.Points(starGeo, this.starsMat);
    this.scene.add(this.stars);

    // 有起伏的低多邊形海面
    this._buildSea(this.isMobile ? 28 : 44);

    // 外海遠山與雪松剪影（讓世界有邊界框景）
    this.horizonGroup = new THREE.Group();
    const mountainMat1 = makeMat(0x889cb3, { roughness: 0.95 });
    const mountainMat2 = makeMat(0xc5d8ea, { roughness: 0.92 });
    const count = 26;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (i % 2) * 0.06;
      const dist = 112 + (i % 3) * 10;
      const mh = 11 + ((i * 7) % 13);
      const mr = 10 + ((i * 5) % 8);
      const peak = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 6), mountainMat1);
      peak.position.set(Math.cos(ang) * dist, mh * 0.42 - 1.2, Math.sin(ang) * dist);
      const snow = new THREE.Mesh(new THREE.ConeGeometry(mr * 0.56, mh * 0.52, 6), mountainMat2);
      snow.position.set(peak.position.x, peak.position.y + mh * 0.26, peak.position.z);
      this.horizonGroup.add(peak, snow);
    }
    this.scene.add(this.horizonGroup);

    // 冰雪飄雪粒子
    const snowCount = this.isMobile ? 160 : 320;
    const sPos = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      sPos[i * 3] = (Math.random() - 0.5) * 125;
      sPos[i * 3 + 1] = 2 + Math.random() * 44;
      sPos[i * 3 + 2] = (Math.random() - 0.5) * 125;
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    this.snowParticles = new THREE.Points(
      sGeo,
      new THREE.PointsMaterial({ color: 0xffffff, size: 0.46, transparent: true, opacity: 0.72, depthWrite: false })
    );
    this.scene.add(this.snowParticles);

    // 夜晚螢火蟲
    const ffCount = 55;
    const ffPos = new Float32Array(ffCount * 3);
    this.fireflyBases = [];
    const islandKeys = Object.keys(ISLAND_LAYOUT);
    for (let i = 0; i < ffCount; i++) {
      const k = islandKeys[i % islandKeys.length];
      const lay = ISLAND_LAYOUT[k];
      const ang = Math.random() * Math.PI * 2;
      const rad = 2 + Math.random() * (lay.radius - 2.5);
      const bx = lay.x + Math.cos(ang) * rad;
      const by = lay.height + 0.9 + Math.random() * 2.4;
      const bz = lay.z + Math.sin(ang) * rad;
      ffPos[i * 3] = bx;
      ffPos[i * 3 + 1] = by;
      ffPos[i * 3 + 2] = bz;
      this.fireflyBases.push({ bx, by, bz, phase: Math.random() * 6.28 });
    }
    const ffGeo = new THREE.BufferGeometry();
    ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
    this.firefliesMat = new THREE.PointsMaterial({ color: 0xffee77, size: 0.55, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    this.fireflies = new THREE.Points(ffGeo, this.firefliesMat);
    this.scene.add(this.fireflies);
  }

  _buildSea(segments) {
    if (this.seaMesh) {
      this.scene.remove(this.seaMesh);
      this.seaMesh.geometry.dispose();
    }
    const geo = new THREE.PlaneGeometry(340, 340, segments, segments);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    this.seaBaseY = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      this.seaBaseY[i] = pos.getY(i);
    }
    this.seaMat = makeMat(STYLE.themes.sunset.seaColor, { roughness: 0.52, metalness: 0.12, flatShading: true, cache: false });
    this.seaMesh = new THREE.Mesh(geo, this.seaMat);
    this.seaMesh.position.y = -0.35;
    this.seaMesh.receiveShadow = true;
    this.scene.add(this.seaMesh);
  }

  _createOrganicIslandMesh(radius, height, seed) {
    const group = new THREE.Group();
    const segs = 28;
    const jitter = (ang) =>
      1 + 0.1 * Math.sin(ang * 3 + seed) + 0.06 * Math.cos(ang * 5 - seed * 1.4) + 0.035 * Math.sin(ang * 7 + seed * 2);

    const makeLayer = (rTop, rBot, h, yPos, color, cast = true) => {
      const geo = new THREE.CylinderGeometry(rTop, rBot, h, segs, 1);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vz = pos.getZ(i);
        const d = Math.hypot(vx, vz);
        if (d > 0.01) {
          const ang = Math.atan2(vz, vx);
          const f = jitter(ang);
          pos.setX(i, vx * f);
          pos.setZ(i, vz * f);
        }
      }
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, makeMat(color));
      mesh.position.y = yPos;
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      return mesh;
    };

    // 四層分色：深岩層 → 灰藍岩壁 → 淺色冰岸 → 三層色階雪頂
    group.add(makeLayer(radius * 1.02, radius * 0.84, 2.2, -0.75, STYLE.rockDeep, false));
    group.add(makeLayer(radius * 1.07, radius * 1.02, 0.72, 0.65, STYLE.iceShore, true));
    group.add(makeLayer(radius * 0.99, radius * 1.04, 0.95, 1.4, STYLE.rockMid, true));
    group.add(makeLayer(radius * 0.94, radius * 0.99, 0.56, height - 0.25, STYLE.snowShadow, true));
    const snowTop = makeLayer(radius * 0.9, radius * 0.94, 0.26, height - 0.05, STYLE.snowTop, false);
    snowTop.userData.isWalkGround = true;
    group.add(snowTop);

    // 海岸白色浪花圈（會呼吸起伏）
    const foamGeo = new THREE.RingGeometry(radius * 1.04, radius * 1.19, segs);
    foamGeo.rotateX(-Math.PI / 2);
    const fPos = foamGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
      const vx = fPos.getX(i);
      const vz = fPos.getZ(i);
      const ang = Math.atan2(vz, vx);
      const f = jitter(ang);
      fPos.setX(i, vx * f);
      fPos.setZ(i, vz * f);
    }
    const foam = new THREE.Mesh(
      foamGeo,
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.62, side: THREE.DoubleSide })
    );
    foam.position.y = -0.22;
    group.add(foam);
    this.animatedParts.push({ type: 'foam', obj: foam, phase: seed });

    return group;
  }

  _buildArchipelago() {
    this.content.islands.forEach((isl, idx) => {
      const lay = ISLAND_LAYOUT[isl.id];
      const islandGroup = new THREE.Group();
      islandGroup.position.set(lay.x, 0, lay.z);

      const terrain = this._createOrganicIslandMesh(lay.radius, lay.height, idx * 1.7 + 0.5);
      terrain.userData = { clickKind: 'island', islandId: isl.id };
      islandGroup.add(terrain);

      const groundY = lay.height + 0.06;

      // 獨特地標放中央（留白廣場）
      const lm = buildLandmark(isl.id, this.nightWindows, this.animatedParts, this.glowAnchors = this.glowAnchors || []);
      lm.group.position.set(0, groundY, 0);
      lm.group.userData = { clickKind: 'island', islandId: isl.id };
      islandGroup.add(lm.group);
      this.obstacles.push({ x: lay.x, z: lay.z, r: lm.radius });

      // 廣場石板地
      const plaza = new THREE.Mesh(new THREE.CylinderGeometry(lm.radius + 1.35, lm.radius + 1.45, 0.09, 14), makeMat(STYLE.stonePath));
      plaza.position.y = groundY + 0.02;
      plaza.receiveShadow = true;
      islandGroup.add(plaza);

      // 依建築數量環狀擺放小屋（每棟面向廣場並鋪石板路）
      const bCount = isl.buildings.length;
      const bRingR = isl.isCenter ? 8.3 : 6.5;
      const baseAngle = isl.isCenter ? Math.PI * 0.25 : Math.PI * 0.22;

      isl.buildings.forEach((b, bIdx) => {
        const ang = baseAngle + (bIdx / bCount) * Math.PI * 2;
        const bx = Math.cos(ang) * bRingR;
        const bz = Math.sin(ang) * bRingR;
        const house = buildHouse({
          roofKey: b.roofKey || 'roofBlue',
          variant: bIdx,
          scale: isl.isCenter ? 0.92 : 0.78,
          nightWindows: this.nightWindows,
        });
        house.group.position.set(bx, groundY, bz);
        // 房子正面朝向中央廣場
        house.group.lookAt(0, groundY, 0);
        house.group.traverse((ch) => {
          ch.userData.clickKind = 'building';
          ch.userData.islandId = isl.id;
          ch.userData.buildingId = b.id;
        });
        islandGroup.add(house.group);

        // 石板小路從廣場通到房子門口
        const steps = 4;
        for (let s = 1; s <= steps; s++) {
          const t = s / (steps + 1);
          const sx = bx * t;
          const sz = bz * t;
          const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.08, 7), makeMat(s % 2 === 0 ? STYLE.stonePath : STYLE.stoneDark));
          stone.position.set(sx, groundY + 0.03, sz);
          stone.receiveShadow = true;
          islandGroup.add(stone);
        }

        // 計算世界座標的「房子門口旁」傳送點
        islandGroup.updateMatrixWorld(true);
        house.group.updateMatrixWorld(true);
        const doorWorldPos = house.doorLocalPos.clone().applyMatrix4(house.group.matrixWorld);
        doorWorldPos.y = groundY + 0.02;
        const centerWorld = new THREE.Vector3(lay.x + bx, groundY, lay.z + bz);
        const doorForward = doorWorldPos.clone().sub(centerWorld).setY(0).normalize();

        this.obstacles.push({ x: lay.x + bx, z: lay.z + bz, r: house.radius + 0.35 });
        this.buildingRegistry.set(b.id, {
          islandId: isl.id,
          island: isl,
          building: b,
          group: house.group,
          doorWorldPos,
          doorForward,
          centerWorld,
          radius: house.radius,
        });
      });

      // 精緻等級點綴：覆雪松樹、櫻花樹、彩色花田、路燈、小道具（長椅、告示牌、木箱、水井）、岩石草叢、碼頭小船
      const propAngles = [];
      for (let i = 0; i < bCount; i++) {
        propAngles.push(baseAngle + ((i + 0.5) / bCount) * Math.PI * 2);
      }
      const edgeR = lay.radius - 2.3;

      propAngles.forEach((a, pIdx) => {
        // 覆雪松樹
        const pine = buildSnowPine(0.85 + (pIdx % 2) * 0.22);
        pine.position.set(Math.cos(a) * (edgeR - 0.5), groundY, Math.sin(a) * (edgeR - 0.5));
        islandGroup.add(pine);

        // 粉紅櫻花樹（每座島都有！）
        const sakA = a + 0.28;
        const sakura = buildSakuraTree(0.82 + (pIdx % 2) * 0.16);
        sakura.position.set(Math.cos(sakA) * (edgeR - 0.9), groundY, Math.sin(sakA) * (edgeR - 0.9));
        islandGroup.add(sakura);

        // 邊緣岩石與草叢
        const rockA = a - 0.25;
        const rock = buildRockCluster(0.8 + (pIdx % 2) * 0.25);
        rock.position.set(Math.cos(rockA) * (lay.radius - 1.5), groundY, Math.sin(rockA) * (lay.radius - 1.5));
        islandGroup.add(rock);
      });

      // 彩色花田（每座島 1~2 片）
      const flowerA = propAngles[0] + 0.12;
      const flower = buildFlowerField(isl.isCenter ? 3.2 : 2.6, 1.6);
      flower.position.set(Math.cos(flowerA) * (bRingR + 0.2), groundY, Math.sin(flowerA) * (bRingR + 0.2));
      flower.rotation.y = -flowerA;
      islandGroup.add(flower);

      // 路燈（每座島 2~4 盞）
      const lampCount = isl.isCenter ? 4 : 2;
      for (let l = 0; l < lampCount; l++) {
        const la = (l / lampCount) * Math.PI * 2 + 0.4;
        const lamp = buildLampPost(this.nightLamps, this.glowAnchors);
        lamp.position.set(Math.cos(la) * (lm.radius + 1.15), groundY, Math.sin(la) * (lm.radius + 1.15));
        lamp.rotation.y = -la + Math.PI;
        islandGroup.add(lamp);
      }

      // 2 個以上小道具（長椅、告示牌、木箱、水井）
      const bench = buildBench();
      bench.position.set(Math.cos(propAngles[0]) * (lm.radius + 1.45), groundY, Math.sin(propAngles[0]) * (lm.radius + 1.45));
      bench.lookAt(0, groundY, 0);
      islandGroup.add(bench);

      const sign = buildSignpost();
      const signA = propAngles[1 % propAngles.length];
      sign.position.set(Math.cos(signA) * (lm.radius + 1.5), groundY, Math.sin(signA) * (lm.radius + 1.5));
      sign.rotation.y = -signA;
      islandGroup.add(sign);

      const extraProp = idx % 2 === 0 ? buildWell() : buildCrates();
      const epA = propAngles[propAngles.length - 1];
      extraProp.position.set(Math.cos(epA) * (edgeR - 1.4), groundY, Math.sin(epA) * (edgeR - 1.4));
      islandGroup.add(extraProp);

      // 風車點綴（除了地標已帶風車的島，也在島 1 與中央島加可愛風車或確保全群島處處可見風車）
      if (isl.id === 'island-01' || isl.id === 'island-03') {
        const wm = buildWindmill(0.72, this.animatedParts);
        const wa = propAngles[1] - 0.14;
        wm.position.set(Math.cos(wa) * (edgeR - 1.1), groundY, Math.sin(wa) * (edgeR - 1.1));
        islandGroup.add(wm);
      }

      // 每座島外海側加碼頭＋小船
      const dockAng = isl.isCenter ? Math.PI * 0.5 : Math.atan2(lay.z, lay.x);
      const dock = buildDockAndBoat(this.animatedParts);
      dock.position.set(Math.cos(dockAng) * (lay.radius - 0.4), 0.72, Math.sin(dockAng) * (lay.radius - 0.4));
      dock.rotation.y = Math.atan2(Math.cos(dockAng), Math.sin(dockAng));
      islandGroup.add(dock);

      this.scene.add(islandGroup);
      this.islandMeshes.set(isl.id, islandGroup);
      this.islandEntries.push({
        id: isl.id,
        island: isl,
        pos: new THREE.Vector3(lay.x, groundY, lay.z),
        labelAnchor: new THREE.Vector3(lay.x, groundY + (isl.isCenter ? 11.2 : 9.4), lay.z),
        radius: lay.radius,
        height: groundY,
      });

      // 中央島到各外島的木石拱橋
      if (!isl.isCenter) {
        this._buildBridge(ISLAND_LAYOUT.center, lay, groundY);
      }
    });

    // 建立所有夜燈光暈 Sprite
    for (const anchor of this.glowAnchors || []) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.glowTex,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      sp.position.copy(anchor.localPos);
      sp.scale.set(anchor.size, anchor.size, 1);
      anchor.parent.add(sp);
      this.glowSprites.push(sp);
    }
  }

  _buildBridge(a, b, groundY) {
    const dir = new THREE.Vector2(b.x - a.x, b.z - a.z);
    const totalDist = dir.length();
    const ux = dir.x / totalDist;
    const uz = dir.y / totalDist;
    const startDist = a.radius - 1.4;
    const endDist = totalDist - (b.radius - 1.4);
    const len = endDist - startDist;

    const sx = a.x + ux * startDist;
    const sz = a.z + uz * startDist;
    const ex = a.x + ux * endDist;
    const ez = a.z + uz * endDist;
    const mx = (sx + ex) / 2;
    const mz = (sz + ez) / 2;

    const bridgeGroup = new THREE.Group();
    bridgeGroup.position.set(mx, groundY, mz);
    bridgeGroup.rotation.y = Math.atan2(ux, uz);

    const width = 2.6;
    const plankCount = Math.max(8, Math.floor(len / 0.95));
    const plankMat = makeMat(STYLE.woodWarm);
    const postMat = makeMat(STYLE.woodDark);
    const snowMat = makeMat(STYLE.snowTop);

    for (let i = 0; i <= plankCount; i++) {
      const t = i / plankCount;
      const z = (t - 0.5) * len;
      const archY = Math.sin(t * Math.PI) * 1.15;
      const plank = new THREE.Mesh(new THREE.BoxGeometry(width, 0.18, 0.72), plankMat);
      plank.position.set(0, archY, z);
      plank.castShadow = true;
      plank.receiveShadow = true;
      plank.userData.isWalkGround = true;
      bridgeGroup.add(plank);

      if (i % 3 === 0) {
        for (const side of [-width / 2 + 0.1, width / 2 - 0.1]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.95, 0.16), postMat);
          post.position.set(side, archY + 0.48, z);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.2), snowMat);
          cap.position.set(side, archY + 0.98, z);
          bridgeGroup.add(post, cap);
        }
      }
    }
    this.scene.add(bridgeGroup);
    this.bridges.push({ sx, sz, ex, ez, ux, uz, len, width: width * 0.55, groundY });
  }

  _buildHero() {
    this.hero = buildProfessorHero();
    const startBuilding = this.buildingRegistry.get('center-overview');
    if (startBuilding) {
      this.heroPos.copy(startBuilding.doorWorldPos);
      this.heroYaw = Math.atan2(startBuilding.doorForward.x, startBuilding.doorForward.z);
    }
    this.hero.position.copy(this.heroPos);
    this.hero.rotation.y = this.heroYaw;
    this.scene.add(this.hero);
  }

  _buildResidents() {
    let seed = 0;
    this.content.islands.forEach((isl) => {
      const lay = ISLAND_LAYOUT[isl.id];
      const groundY = lay.height + 0.06;
      (isl.residents || []).forEach((resData, rIdx) => {
        const mesh = buildResident(seed++);
        const ringR = isl.isCenter ? 5.2 : 4.2;
        const startAng = rIdx * Math.PI + 0.6;
        const rx = lay.x + Math.cos(startAng) * ringR;
        const rz = lay.z + Math.sin(startAng) * ringR;
        mesh.position.set(rx, groundY, rz);
        mesh.traverse((ch) => {
          ch.userData.clickKind = 'resident';
          ch.userData.residentId = resData.id;
        });
        this.scene.add(mesh);

        this.residents.push({
          id: resData.id,
          data: resData,
          islandId: isl.id,
          islandName: isl.name,
          mesh,
          centerX: lay.x,
          centerZ: lay.z,
          groundY,
          ringR,
          angle: startAng,
          targetAngle: startAng + 0.9,
          state: 'walk', // 'walk' | 'pause' | 'talk'
          timer: 2 + Math.random() * 3,
          speed: 0.28 + Math.random() * 0.12,
          lineIndex: 0,
          nightSleeper: rIdx === 1,
        });
      });
    });
  }

  _buildAnimals() {
    (this.content.animals || []).forEach((aniData, idx) => {
      const lay = ISLAND_LAYOUT[aniData.islandId] || ISLAND_LAYOUT.center;
      const groundY = lay.height + 0.06;
      const mesh = buildAnimal(aniData.species, idx);
      let startX = lay.x;
      let startY = groundY;
      let startZ = lay.z;
      let orbitR = 4.6;

      if (aniData.species === 'butterfly') {
        orbitR = 5.4;
        startY = groundY + 2.3;
      } else if (aniData.species === 'seal') {
        orbitR = lay.radius - 0.85;
        startY = 1.05;
      } else {
        orbitR = lay.radius - 3.6;
        startY = groundY;
      }

      const startAng = idx * 1.45 + 0.4;
      startX = lay.x + Math.cos(startAng) * orbitR;
      startZ = lay.z + Math.sin(startAng) * orbitR;
      mesh.position.set(startX, startY, startZ);
      mesh.traverse((ch) => {
        ch.userData.clickKind = 'animal';
        ch.userData.animalId = aniData.id;
      });
      this.scene.add(mesh);

      this.animals.push({
        id: aniData.id,
        data: aniData,
        mesh,
        centerX: lay.x,
        centerZ: lay.z,
        baseY: startY,
        orbitR,
        angle: startAng,
        speed: aniData.species === 'butterfly' ? 0.55 : aniData.species === 'seal' ? 0.14 : 0.24,
        hopTimer: 0,
        lineIndex: 0,
        indexInSpecies: idx,
      });
    });
  }

  _buildSkyAndSeaLife() {
    // 雲朵（10 朵高懸外圈，絕不擋住鏡頭與島）
    this.cloudMat = makeMat(STYLE.themes.sunset.cloudColor, { roughness: 0.95, cache: false });
    for (let i = 0; i < 10; i++) {
      const c = buildCloud(this.cloudMat);
      const ang = (i / 10) * Math.PI * 2;
      const rad = 64 + (i % 3) * 14;
      const y = 34 + (i % 4) * 4.5;
      c.position.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
      c.scale.setScalar(1.0 + (i % 3) * 0.35);
      this.scene.add(c);
      this.clouds.push({ obj: c, angle: ang, rad, y, speed: 0.018 + (i % 3) * 0.005 });
    }

    // 鳥群（2 群 V 字隊形，夜晚隱藏）
    for (let f = 0; f < 2; f++) {
      const flock = buildBirdFlock(6);
      const rad = 32 + f * 18;
      const y = 23 + f * 6;
      this.scene.add(flock);
      this.birdFlocks.push({ obj: flock, angle: f * Math.PI, rad, y, speed: 0.16 + f * 0.04 });
    }

    // 外海帆船（2 艘）
    for (let s = 0; s < 2; s++) {
      const boat = buildSailboat(s === 0 ? STYLE.wallCream : 0xe9f3ff);
      const rad = 52 + s * 11;
      this.scene.add(boat);
      this.sailboats.push({ obj: boat, angle: s * 2.8 + 0.7, rad, speed: 0.055 + s * 0.015 });
    }

    // 冰雪群島漂浮小冰山（8 座）
    const bergCoords = [
      [-52, -34, 1.3], [-48, 22, 1.1], [50, -34, 1.4], [52, 24, 1.0],
      [0, 54, 1.25], [-26, -54, 1.15], [28, -54, 1.2], [-44, 48, 0.95],
    ];
    bergCoords.forEach(([bx, bz, sc], i) => {
      const b = buildIceberg(sc);
      b.position.set(bx, -0.35, bz);
      b.rotation.y = i * 1.1;
      this.scene.add(b);
      this.icebergs.push({ obj: b, baseY: -0.35, phase: i * 0.9 });
    });
  }

  _bindEvents() {
    const dom = this.renderer.domElement;
    let downX = 0;
    let downY = 0;
    let moved = false;

    const onPointerDown = (e) => {
      if (this.cinema && this.cinema.skippable) {
        this.skipCinema();
        return;
      }
      downX = e.clientX;
      downY = e.clientY;
      moved = false;
      if (this.walkMode) {
        this.isDraggingLook = true;
      }
    };

    const onPointerMove = (e) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 7) moved = true;
      if (this.walkMode && this.isDraggingLook && e.buttons > 0) {
        this.walkCamYaw -= (e.movementX || 0) * 0.0055;
        this.walkCamPitch = THREE.MathUtils.clamp(this.walkCamPitch + (e.movementY || 0) * 0.004, -0.25, 0.72);
      }
    };

    const onPointerUp = (e) => {
      this.isDraggingLook = false;
      if (moved) return;
      this._handleTap(e.clientX, e.clientY);
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerUp);

    window.addEventListener('keydown', (e) => {
      if (this.cinema && this.cinema.skippable) {
        this.skipCinema();
      }
      if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      this.keys[e.code] = true;
    });
    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    window.addEventListener('resize', () => this.resize());
    document.addEventListener('visibilitychange', () => {
      this.pausedByVisibility = document.hidden;
    });
  }

  _handleTap(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    // 1) 手機與桌機友善：優先檢查螢幕距離最近的居民或動物（放大點擊半徑）
    const hitRadius = this.isMobile ? 42 : 28;
    let bestEntity = null;
    let bestDist = hitRadius;

    for (const r of this.residents) {
      if (!r.mesh.visible) continue;
      const p = r.mesh.position.clone().add(new THREE.Vector3(0, 0.85, 0));
      const sc = this.projectToScreen(p);
      if (!sc.visible) continue;
      const d = Math.hypot(sc.x - (clientX - rect.left), sc.y - (clientY - rect.top));
      if (d < bestDist) {
        bestDist = d;
        bestEntity = { kind: 'resident', item: r };
      }
    }
    for (const a of this.animals) {
      if (!a.mesh.visible) continue;
      const p = a.mesh.position.clone().add(new THREE.Vector3(0, 0.45, 0));
      const sc = this.projectToScreen(p);
      if (!sc.visible) continue;
      const d = Math.hypot(sc.x - (clientX - rect.left), sc.y - (clientY - rect.top));
      if (d < bestDist) {
        bestDist = d;
        bestEntity = { kind: 'animal', item: a };
      }
    }

    if (bestEntity) {
      if (bestEntity.kind === 'resident') this._interactResident(bestEntity.item);
      else this._interactAnimal(bestEntity.item);
      return;
    }

    // 2) Raycast 建築、島嶼或漫遊地板
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.scene.children, true);

    for (const hit of hits) {
      const ud = hit.object.userData || {};
      if (ud.clickKind === 'building' && ud.buildingId) {
        this.cb.onSelectBuilding(ud.buildingId);
        return;
      }
      if (this.walkMode && ud.isWalkGround) {
        if (this.isWalkable(hit.point.x, hit.point.z)) {
          this.heroTargetPos = new THREE.Vector3(hit.point.x, this.getWalkHeight(hit.point.x, hit.point.z), hit.point.z);
        }
        return;
      }
      if (ud.clickKind === 'island' && ud.islandId) {
        this.cb.onSelectIsland(ud.islandId);
        return;
      }
    }

    this.cb.onClickBlank();
  }

  _interactResident(r) {
    r.state = 'talk';
    r.timer = 7;
    // 面向鏡頭
    const dx = this.camera.position.x - r.mesh.position.x;
    const dz = this.camera.position.z - r.mesh.position.z;
    r.mesh.rotation.y = Math.atan2(dx, dz);
    this.activeEntityForBubble = { kind: 'resident', obj: r.mesh, offsetY: 1.55, item: r };
    const line = r.data.lines[r.lineIndex % r.data.lines.length];
    this.cb.onShowBubble({
      kind: 'resident',
      id: r.id,
      name: r.data.name,
      sub: `${r.data.role}・${r.islandName}`,
      text: line,
      canNext: r.data.lines.length > 1,
    });
  }

  _interactAnimal(a) {
    a.hopTimer = 0.7;
    const dx = this.camera.position.x - a.mesh.position.x;
    const dz = this.camera.position.z - a.mesh.position.z;
    a.mesh.rotation.y = Math.atan2(dx, dz);
    this.activeEntityForBubble = { kind: 'animal', obj: a.mesh, offsetY: 1.25, item: a };
    const line = a.data.lines[a.lineIndex % a.data.lines.length];
    this.cb.onShowBubble({
      kind: 'animal',
      id: a.id,
      name: `${a.data.icon} ${a.data.name}`,
      sub: '島上可愛夥伴',
      text: line,
      canNext: a.data.lines.length > 1,
    });
  }

  nextBubbleLine() {
    if (!this.activeEntityForBubble) return;
    const { kind, item } = this.activeEntityForBubble;
    item.lineIndex = (item.lineIndex + 1) % item.data.lines.length;
    if (kind === 'resident') this._interactResident(item);
    else this._interactAnimal(item);
  }

  clearBubbleEntity() {
    if (this.activeEntityForBubble?.kind === 'resident') {
      this.activeEntityForBubble.item.state = 'walk';
    }
    this.activeEntityForBubble = null;
  }

  getDefaultCamPos() {
    const aspect = (this.container.clientWidth || window.innerWidth) / Math.max(1, this.container.clientHeight || window.innerHeight);
    if (aspect < 0.8) {
      // 手機直式拉遠拉高，完整看見 6 座群島
      return new THREE.Vector3(0, 74, 108);
    }
    return DEFAULT_CAM_POS.clone();
  }

  // ========= 上帝視角運鏡（開場 85 度俯降 + 點島/點屋先拉高再落正面） =========
  playIntroCinema(short = false) {
    const defPos = this.getDefaultCamPos();
    if (this.reducedMotion) {
      this.camera.position.copy(defPos);
      this.controls.target.copy(DEFAULT_CAM_TARGET);
      this.controls.update();
      return;
    }
    const baseDur = short ? 1.0 : 3.2;
    const dur = this.isMobile ? baseDur * 0.72 : baseDur;
    this.cinema = {
      type: 'intro',
      startMs: performance.now(),
      duration: dur,
      endPos: defPos,
      endTarget: DEFAULT_CAM_TARGET.clone(),
      skippable: true,
      onDone: null,
    };
    this.controls.enabled = false;
  }

  skipCinema() {
    if (!this.cinema) return;
    const cb = this.cinema.onDone;
    if (this.cinema.type === 'intro') {
      this.camera.position.copy(this.getDefaultCamPos());
      this.controls.target.copy(DEFAULT_CAM_TARGET);
    } else if (this.cinema.endPos && this.cinema.endTarget) {
      this.camera.position.copy(this.cinema.endPos);
      this.controls.target.copy(this.cinema.endTarget);
    }
    this.cinema = null;
    this.controls.enabled = !this.walkMode;
    this.controls.update();
    if (cb) cb();
  }

  focusOverview() {
    this.exitWalkMode();
    this._flyTopDown(this.getDefaultCamPos(), DEFAULT_CAM_TARGET, null, 0.85);
  }

  /**
   * 依使用者需求：點擊房子或地點清單時，自動把主角小明傳送到該棟房子門口旁，並以上帝視角拉高再落到房子正面
   */
  teleportHeroAndFocusBuilding(buildingId, onArrived) {
    const info = this.buildingRegistry.get(buildingId);
    if (!info) return;

    // 1. 主角瞬間傳送到該棟房子門口旁並開心揮手跳一下
    this.heroTargetPos = null;
    this.heroPos.copy(info.doorWorldPos);
    this.heroYaw = Math.atan2(info.doorForward.x, info.doorForward.z);
    this.hero.position.copy(this.heroPos);
    this.hero.rotation.y = this.heroYaw;
    this.hero.userData.rig.waveTimer = 2.6;
    this.hero.userData.rig.hopTimer = 0.65;

    if (this.walkMode) {
      this.walkCamYaw = this.heroYaw;
      if (onArrived) onArrived();
      return;
    }

    // 2. 上帝視角運鏡：先拉高俯視，再平順落到該棟房子正面
    const frontDir = info.doorForward.clone().normalize();
    const endTarget = info.centerWorld.clone().add(new THREE.Vector3(0, 1.5, 0));
    const endPos = info.doorWorldPos
      .clone()
      .add(frontDir.multiplyScalar(this.isMobile ? 16 : 13.5))
      .add(new THREE.Vector3(0, this.isMobile ? 11.5 : 9.2, 0));

    this._flyTopDown(endPos, endTarget, onArrived, 0.95);
  }

  focusIsland(islandId, onArrived) {
    const entry = this.islandEntries.find((e) => e.id === islandId);
    if (!entry) return;
    // 若該島有第一棟建築，同步將主角傳送到第一棟門口旁
    const firstB = entry.island.buildings[0];
    if (firstB) {
      const bInfo = this.buildingRegistry.get(firstB.id);
      if (bInfo) {
        this.heroTargetPos = null;
        this.heroPos.copy(bInfo.doorWorldPos);
        this.heroYaw = Math.atan2(bInfo.doorForward.x, bInfo.doorForward.z);
        this.hero.position.copy(this.heroPos);
        this.hero.rotation.y = this.heroYaw;
        this.hero.userData.rig.waveTimer = 2.2;
      }
    }
    if (this.walkMode) {
      if (onArrived) onArrived();
      return;
    }
    const endTarget = entry.pos.clone().add(new THREE.Vector3(0, 1.8, 0));
    const endPos = entry.pos.clone().add(new THREE.Vector3(0, 21, 27));
    this._flyTopDown(endPos, endTarget, onArrived, 1.15);
  }

  _flyTopDown(endPos, endTarget, onDone, duration = 1.15) {
    if (this.reducedMotion) {
      this.camera.position.copy(endPos);
      this.controls.target.copy(endTarget);
      this.controls.update();
      if (onDone) onDone();
      return;
    }
    const startPos = this.camera.position.clone();
    const startTarget = this.controls.target.clone();
    const midPos = startPos.clone().lerp(endPos, 0.45);
    midPos.y = Math.max(startPos.y, endPos.y) + 22; // 上帝視角先拉高俯視

    this.cinema = {
      type: 'fly',
      startMs: performance.now(),
      duration: this.isMobile ? duration * 0.72 : duration,
      startPos,
      midPos,
      endPos: endPos.clone(),
      startTarget,
      endTarget: endTarget.clone(),
      skippable: true,
      onDone,
    };
    this.controls.enabled = false;
  }

  // ========= 地面漫遊與碰撞邊界 =========
  enterWalkMode(firstPerson = false) {
    this.cinema = null;
    this.walkMode = true;
    this.firstPerson = firstPerson;
    this.controls.enabled = false;
    this.hero.visible = !firstPerson;
    // 讓漫遊初始面向沿著開闊的環島雪地步道切線方向：鏡頭在步道後方不被屋頂遮擋，按 W 即可順暢前行
    const nearest = this.islandEntries.reduce((best, cur) => {
      const d = Math.hypot(cur.pos.x - this.heroPos.x, cur.pos.z - this.heroPos.z);
      return !best || d < best.d ? { e: cur, d } : best;
    }, null);
    if (nearest) {
      const toCenter = Math.atan2(nearest.e.pos.x - this.heroPos.x, nearest.e.pos.z - this.heroPos.z);
      const tangentMove = toCenter + Math.PI / 2;
      this.heroYaw = tangentMove;
      this.walkCamYaw = tangentMove + Math.PI;
    } else {
      this.walkCamYaw = this.heroYaw + Math.PI;
    }
    this.walkCamPitch = firstPerson ? 0.04 : 0.14;
  }

  toggleWalkPerspective() {
    if (!this.walkMode) return false;
    this.firstPerson = !this.firstPerson;
    this.hero.visible = !this.firstPerson;
    this.walkCamPitch = this.firstPerson ? 0.04 : 0.24;
    return this.firstPerson;
  }

  exitWalkMode() {
    if (!this.walkMode) return;
    this.walkMode = false;
    this.firstPerson = false;
    this.hero.visible = true;
    this.heroTargetPos = null;
    this.controls.enabled = true;
    this._flyTopDown(DEFAULT_CAM_POS, DEFAULT_CAM_TARGET, null, 0.9);
  }

  isWalkable(x, z) {
    // 不可穿過房子或地標
    for (const o of this.obstacles) {
      if (Math.hypot(x - o.x, z - o.z) < o.r) return false;
    }
    // 在任一座島的雪地範圍內
    for (const e of this.islandEntries) {
      if (Math.hypot(x - e.pos.x, z - e.pos.z) < e.radius - 1.15) return true;
    }
    // 在任一座拱橋上
    for (const br of this.bridges) {
      const dx = x - br.sx;
      const dz = z - br.sz;
      const proj = dx * br.ux + dz * br.uz;
      if (proj >= -0.8 && proj <= br.len + 0.8) {
        const perp = Math.abs(dx * -br.uz + dz * br.ux);
        if (perp <= br.width) return true;
      }
    }
    return false;
  }

  getWalkHeight(x, z) {
    for (const br of this.bridges) {
      const dx = x - br.sx;
      const dz = z - br.sz;
      const proj = dx * br.ux + dz * br.uz;
      if (proj >= 0 && proj <= br.len) {
        const perp = Math.abs(dx * -br.uz + dz * br.ux);
        if (perp <= br.width + 0.3) {
          const t = THREE.MathUtils.clamp(proj / br.len, 0, 1);
          return br.groundY + Math.sin(t * Math.PI) * 1.15 + 0.1;
        }
      }
    }
    return 2.42;
  }

  // ========= 日夜時段、三組底色主題與畫質設定 =========
  setTimeMode(mode) {
    this.timeMode = mode;
    if (mode === 'day') this.clockHour = 11.0;
    else if (mode === 'dusk') this.clockHour = 17.6;
    else if (mode === 'night') this.clockHour = 21.5;
    else if (mode === 'realtime') {
      const now = new Date();
      this.clockHour = now.getHours() + now.getMinutes() / 60;
    }
    this._recomputeTargetAtmosphere();
  }

  setThemeMode(mode) {
    this.themeMode = mode; // 'auto' | 'sunset' | 'sand' | 'dusk'
    if (mode === 'dusk' && this.timeMode === 'day') {
      this.timeMode = 'night';
      this.clockHour = 21.5;
    }
    this._recomputeTargetAtmosphere();
  }

  setReducedMotion(flag) {
    this.reducedMotion = flag;
    if (flag && this.cinema) this.skipCinema();
  }

  setQuality(level) {
    this.quality = level; // 'high' | 'medium' | 'low'
    const isLow = level === 'low';
    this.renderer.shadowMap.enabled = !isLow;
    this.sunLight.castShadow = !isLow;
    this.renderer.setPixelRatio(isLow ? 1 : Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2));
    this._buildSea(isLow ? 18 : this.isMobile ? 28 : 44);

    // 動物與居民依畫質調整
    const seenSpecies = new Set();
    for (const a of this.animals) {
      if (isLow) {
        if (seenSpecies.has(a.data.species)) a.mesh.visible = false;
        else {
          seenSpecies.add(a.data.species);
          a.mesh.visible = true;
        }
      } else {
        a.mesh.visible = true;
      }
    }
    this.residents.forEach((r, idx) => {
      r.mesh.visible = isLow ? idx % 2 === 0 : true;
    });
  }

  getTimePhase(hour) {
    if (hour >= 6 && hour < 16) return 'day';
    if ((hour >= 16 && hour < 19) || (hour >= 5 && hour < 6)) return 'dusk';
    return 'night';
  }

  _recomputeTargetAtmosphere() {
    const phase = this.getTimePhase(this.clockHour);
    const autoThemeId = phase === 'day' ? 'sunset' : phase === 'dusk' ? 'sand' : 'dusk';
    const effectiveThemeId = this.themeMode === 'auto' ? autoThemeId : this.themeMode;
    const baseTheme = STYLE.themes[effectiveThemeId] || STYLE.themes.sunset;
    const lightTheme = phase === 'day' ? STYLE.themes.sunset : phase === 'dusk' ? STYLE.themes.sand : STYLE.themes.dusk;

    // 主題控制天空、海面與霧；晝夜控制光線強度與夜燈
    this.targetSkyState = {
      skyTop: new THREE.Color(baseTheme.skyTop),
      skyMid: new THREE.Color(baseTheme.skyMid),
      skyHorizon: new THREE.Color(baseTheme.skyHorizon),
      fogColor: new THREE.Color(baseTheme.fogColor),
      seaColor: new THREE.Color(baseTheme.seaColor),
      cloudColor: new THREE.Color(baseTheme.cloudColor),
      sunColor: new THREE.Color(lightTheme.sunColor),
      sunIntensity: lightTheme.sunIntensity,
      hemiSky: new THREE.Color(lightTheme.hemiSky),
      hemiGround: new THREE.Color(lightTheme.hemiGround),
      hemiIntensity: lightTheme.hemiIntensity,
      nightFactor: effectiveThemeId === 'dusk' ? Math.max(0.75, lightTheme.nightFactor) : lightTheme.nightFactor,
    };

    this.cb.onAtmosphereUpdate({
      themeId: effectiveThemeId,
      phase,
      hour: this.clockHour,
    });
  }

  projectToScreen(vec3) {
    const v = vec3.clone().project(this.camera);
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    return {
      x: (v.x * 0.5 + 0.5) * w,
      y: (-v.y * 0.5 + 0.5) * h,
      visible: v.z < 1 && v.z > -1,
    };
  }

  getScreenLabels() {
    const raw = this.islandEntries.map((e) => {
      const p = this.projectToScreen(e.labelAnchor);
      return {
        id: e.id,
        order: e.island.order,
        name: e.island.name,
        isCenter: !!e.island.isCenter,
        x: p.x,
        y: p.y,
        visible: p.visible,
      };
    });
    // 簡易防重疊微調，確保任何角度下島名標籤都清楚不互擋
    const minDx = this.isMobile ? 96 : 126;
    const minDy = 30;
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < raw.length; i++) {
        for (let j = i + 1; j < raw.length; j++) {
          if (!raw[i].visible || !raw[j].visible) continue;
          const dx = raw[j].x - raw[i].x;
          const dy = raw[j].y - raw[i].y;
          if (Math.abs(dx) < minDx && Math.abs(dy) < minDy) {
            const push = (minDy - Math.abs(dy)) * 0.55;
            if (dy >= 0) {
              raw[i].y -= push;
              raw[j].y += push;
            } else {
              raw[i].y += push;
              raw[j].y -= push;
            }
          }
        }
      }
    }
    return raw;
  }

  getBuildingLabelsForIsland(islandId) {
    if (!islandId) return [];
    const list = [];
    for (const [bId, info] of this.buildingRegistry.entries()) {
      if (info.islandId !== islandId) continue;
      const anchor = info.centerWorld.clone().add(new THREE.Vector3(0, 4.7, 0));
      const p = this.projectToScreen(anchor);
      if (p.visible) {
        list.push({
          id: bId,
          islandId,
          label: info.building.shortLabel || info.building.name,
          x: p.x,
          y: p.y,
        });
      }
    }
    return list;
  }

  getActiveBubbleScreenPos() {
    if (!this.activeEntityForBubble) return null;
    const pos = this.activeEntityForBubble.obj.position.clone();
    pos.y += this.activeEntityForBubble.offsetY;
    return this.projectToScreen(pos);
  }

  resize() {
    this.isMobile = window.innerWidth < 768;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  // ========= 每幀更新 =========
  _animate() {
    if (this.disposed) return;
    requestAnimationFrame(() => this._animate());
    if (this.pausedByVisibility) return;

    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    if (!this.reducedMotion) this.elapsed += dt;

    // FPS 自動降級監測（連續偏低自動切低畫質）
    if (dt > 0.001 && this.quality !== 'low') {
      this.fpsSamples.push(1 / dt);
      if (this.fpsSamples.length > 90) {
        const avg = this.fpsSamples.reduce((s, v) => s + v, 0) / this.fpsSamples.length;
        this.fpsSamples.length = 0;
        if (avg < 23) {
          this.setQuality('low');
          this.cb.onQualityAutoDowngraded?.();
        }
      }
    }

    this._updateClockAndSky(dt);
    this._updateCinema(dt);
    this._updateHero(dt);
    if (!this.reducedMotion) {
      this._updateSeaAndLife(dt);
      this._updateResidents(dt);
      this._updateAnimals(dt);
    }

    if (!this.walkMode && !this.cinema) {
      this.controls.update();
    }

    this.renderer.render(this.scene, this.camera);
    this.cb.onFrameOverlay(this.getScreenLabels(), this.getActiveBubbleScreenPos());
  }

  _updateClockAndSky(dt) {
    if (!this.reducedMotion) {
      if (this.timeMode === 'auto') {
        // 約 2.5 分鐘走完一整天
        this.clockHour = (this.clockHour + dt * (24 / 150)) % 24;
        this._recomputeTargetAtmosphere();
      } else if (this.timeMode === 'realtime') {
        const now = new Date();
        this.clockHour = now.getHours() + now.getMinutes() / 60;
        this._recomputeTargetAtmosphere();
      }
    }

    const lerpRate = this.reducedMotion ? 1 : Math.min(1, dt * 1.4);
    const cur = this.currentSkyState;
    const tgt = this.targetSkyState;

    cur.skyTop.lerp(tgt.skyTop, lerpRate);
    cur.skyMid.lerp(tgt.skyMid, lerpRate);
    cur.skyHorizon.lerp(tgt.skyHorizon, lerpRate);
    cur.fogColor.lerp(tgt.fogColor, lerpRate);
    cur.seaColor.lerp(tgt.seaColor, lerpRate);
    cur.cloudColor.lerp(tgt.cloudColor, lerpRate);
    cur.sunColor.lerp(tgt.sunColor, lerpRate);
    cur.hemiSky.lerp(tgt.hemiSky, lerpRate);
    cur.hemiGround.lerp(tgt.hemiGround, lerpRate);
    cur.sunIntensity = THREE.MathUtils.lerp(cur.sunIntensity, tgt.sunIntensity, lerpRate);
    cur.hemiIntensity = THREE.MathUtils.lerp(cur.hemiIntensity, tgt.hemiIntensity, lerpRate);
    cur.nightFactor = THREE.MathUtils.lerp(cur.nightFactor, tgt.nightFactor, lerpRate);

    this.skyUniforms.uTop.value.copy(cur.skyTop);
    this.skyUniforms.uMid.value.copy(cur.skyMid);
    this.skyUniforms.uBot.value.copy(cur.skyHorizon);
    this.scene.fog.color.copy(cur.fogColor);
    this.seaMat.color.copy(cur.seaColor);
    this.cloudMat.color.copy(cur.cloudColor);
    this.sunLight.color.copy(cur.sunColor);
    this.sunLight.intensity = cur.sunIntensity;
    this.hemiLight.color.copy(cur.hemiSky);
    this.hemiLight.groundColor.copy(cur.hemiGround);
    this.hemiLight.intensity = cur.hemiIntensity;

    // 太陽角度依時段緩慢變化
    const sunAngle = ((this.clockHour - 6) / 12) * Math.PI;
    this.sunLight.position.set(Math.cos(sunAngle) * 58, Math.max(18, Math.sin(sunAngle) * 65), 34);

    // 夜晚特效：窗戶暖光、路燈、星星、螢火蟲、月亮
    const nf = cur.nightFactor;
    const dayWin = new THREE.Color(STYLE.windowDay);
    const nightWin = new THREE.Color(STYLE.windowNight);
    const blendedWin = dayWin.lerp(nightWin, nf);
    for (const m of this.nightWindows) m.color.copy(blendedWin);

    const lampDay = new THREE.Color(0xeaf0f8);
    const lampNight = new THREE.Color(STYLE.lampNight);
    const blendedLamp = lampDay.lerp(lampNight, nf);
    for (const m of this.nightLamps) m.color.copy(blendedLamp);

    for (const sp of this.glowSprites) sp.material.opacity = nf * 0.92;
    for (const pl of this.nightPointLights) pl.intensity = nf * 2.4;

    this.starsMat.opacity = Math.max(0, (nf - 0.35) * 1.45);
    this.firefliesMat.opacity = Math.max(0, (nf - 0.4) * 1.5);
    this.sunSprite.material.opacity = Math.max(0, 1 - nf * 1.3);
    this.moonSprite.material.opacity = Math.max(0, (nf - 0.35) * 1.35);

    // 夜晚隱藏鳥群
    for (const bf of this.birdFlocks) bf.obj.visible = nf < 0.65;
  }

  _updateCinema() {
    if (!this.cinema) return;
    const elapsedSec = (performance.now() - this.cinema.startMs) / 1000;
    const t = Math.min(1, elapsedSec / this.cinema.duration);
    const e = easeInOutCubic(t);

    if (this.cinema.type === 'intro') {
      // 上帝視角：85度俯角正上方旋轉半圈，平順下降到預設全景
      const endPos = this.cinema.endPos || this.getDefaultCamPos();
      const radius = THREE.MathUtils.lerp(9, endPos.z, e);
      const height = THREE.MathUtils.lerp(endPos.y + 62, endPos.y, e);
      const angle = THREE.MathUtils.lerp(-Math.PI, 0, e);
      this.camera.position.set(Math.sin(angle) * radius, height, Math.cos(angle) * radius);
      this.controls.target.lerpVectors(new THREE.Vector3(0, 0, 0), DEFAULT_CAM_TARGET, e);
      this.camera.lookAt(this.controls.target);
    } else if (this.cinema.type === 'fly') {
      // 二次貝茲曲線：先拉高俯視，再平順落到目標正面
      const omt = 1 - e;
      const p = new THREE.Vector3()
        .addScaledVector(this.cinema.startPos, omt * omt)
        .addScaledVector(this.cinema.midPos, 2 * omt * e)
        .addScaledVector(this.cinema.endPos, e * e);
      this.camera.position.copy(p);
      this.controls.target.lerpVectors(this.cinema.startTarget, this.cinema.endTarget, e);
      this.camera.lookAt(this.controls.target);
    }

    if (t >= 1) {
      const cb = this.cinema.onDone;
      this.cinema = null;
      this.controls.enabled = !this.walkMode;
      this.controls.update();
      if (cb) cb();
    }
  }

  _updateHero(dt) {
    const rig = this.hero.userData.rig;
    let moving = false;

    if (this.walkMode) {
      const speed = (this.keys.ShiftLeft || this.keys.ShiftRight ? 9.2 : 6.0) * dt;
      let fwd = 0;
      let turn = 0;
      if (this.keys.KeyW || this.keys.ArrowUp || this.dpad.up) fwd += 1;
      if (this.keys.KeyS || this.keys.ArrowDown || this.dpad.down) fwd -= 1;
      if (this.keys.KeyA || this.keys.ArrowLeft || this.dpad.left) turn += 1;
      if (this.keys.KeyD || this.keys.ArrowRight || this.dpad.right) turn -= 1;

      if (turn !== 0) {
        this.walkCamYaw += turn * 2.1 * dt;
      }

      if (fwd !== 0) {
        this.heroTargetPos = null;
        const moveYaw = this.walkCamYaw + Math.PI;
        const nx = this.heroPos.x + Math.sin(moveYaw) * fwd * speed;
        const nz = this.heroPos.z + Math.cos(moveYaw) * fwd * speed;
        if (this.isWalkable(nx, nz)) {
          this.heroPos.x = nx;
          this.heroPos.z = nz;
          this.heroPos.y = this.getWalkHeight(nx, nz);
          this.heroYaw = fwd > 0 ? moveYaw : moveYaw + Math.PI;
          moving = true;
        }
      } else if (this.heroTargetPos) {
        const dx = this.heroTargetPos.x - this.heroPos.x;
        const dz = this.heroTargetPos.z - this.heroPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.35) {
          this.heroTargetPos = null;
        } else {
          const nx = this.heroPos.x + (dx / dist) * speed;
          const nz = this.heroPos.z + (dz / dist) * speed;
          if (this.isWalkable(nx, nz)) {
            this.heroPos.x = nx;
            this.heroPos.z = nz;
            this.heroPos.y = this.getWalkHeight(nx, nz);
            this.heroYaw = Math.atan2(dx, dz);
            moving = true;
          } else {
            this.heroTargetPos = null;
          }
        }
      }

      if (this.keys.Space && rig.hopTimer <= 0) {
        rig.hopTimer = 0.55;
      }

      // 更新漫遊鏡頭（支援第一人稱與第三人稱跟隨）
      if (this.firstPerson) {
        const eyePos = new THREE.Vector3(this.heroPos.x, this.heroPos.y + 1.48, this.heroPos.z);
        this.camera.position.lerp(eyePos, this.reducedMotion ? 1 : Math.min(1, dt * 14));
        const lookDir = new THREE.Vector3(
          -Math.sin(this.walkCamYaw) * Math.cos(this.walkCamPitch),
          -Math.sin(this.walkCamPitch),
          -Math.cos(this.walkCamYaw) * Math.cos(this.walkCamPitch)
        );
        this.camera.lookAt(eyePos.clone().add(lookDir));
      } else {
        const dist = 5.4;
        const camOffset = new THREE.Vector3(
          Math.sin(this.walkCamYaw) * dist,
          2.6 + this.walkCamPitch * 4.2,
          Math.cos(this.walkCamYaw) * dist
        );
        const targetPos = this.heroPos.clone().add(camOffset);
        this.camera.position.lerp(targetPos, this.reducedMotion ? 1 : Math.min(1, dt * 8));
        this.camera.lookAt(this.heroPos.x, this.heroPos.y + 1.15, this.heroPos.z);
      }
    }

    this.hero.position.copy(this.heroPos);
    this.hero.rotation.y = this.heroYaw;

    // 待機呼吸、走路擺動、跳躍、揮手
    if (!this.reducedMotion) {
      const t = this.elapsed;
      if (rig.hopTimer > 0) {
        rig.hopTimer = Math.max(0, rig.hopTimer - dt);
        const hp = Math.sin((rig.hopTimer / 0.55) * Math.PI);
        rig.bodyRig.position.y = Math.max(0, hp * 0.58);
      } else {
        rig.bodyRig.position.y = moving ? Math.abs(Math.sin(t * 10)) * 0.1 : Math.sin(t * 2.6) * 0.035;
      }

      if (moving) {
        const sw = Math.sin(t * 10) * 0.62;
        rig.leftLegPivot.rotation.x = sw;
        rig.rightLegPivot.rotation.x = -sw;
        rig.leftArmPivot.rotation.x = -sw * 0.7;
        rig.rightArmPivot.rotation.x = sw * 0.35;
      } else {
        rig.leftLegPivot.rotation.x *= 0.85;
        rig.rightLegPivot.rotation.x *= 0.85;
        if (rig.waveTimer > 0) {
          rig.waveTimer = Math.max(0, rig.waveTimer - dt);
          rig.leftArmPivot.rotation.z = -2.35 + Math.sin(t * 12) * 0.32;
          rig.leftArmPivot.rotation.x = 0;
        } else {
          rig.leftArmPivot.rotation.z *= 0.85;
          rig.leftArmPivot.rotation.x *= 0.85;
        }
      }
      rig.ring.scale.setScalar(1 + Math.sin(t * 3.2) * 0.07);
    }
  }

  _updateSeaAndLife(dt) {
    const t = this.elapsed;
    // 海浪低多邊形頂點起伏
    const pos = this.seaMesh.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, this.seaBaseY[i] + Math.sin(x * 0.09 + t * 1.35) * 0.22 + Math.cos(z * 0.09 + t * 1.1) * 0.18);
    }
    pos.needsUpdate = true;

    // 地標與機關動畫（風車轉、燈塔掃射、小船起伏、浪花呼吸）
    for (const p of this.animatedParts) {
      if (p.type === 'spinZ') p.obj.rotation.z += dt * p.speed;
      else if (p.type === 'spinY') p.obj.rotation.y += dt * p.speed;
      else if (p.type === 'bob') p.obj.position.y = p.baseY + Math.sin(t * p.speed) * p.amp;
      else if (p.type === 'bobSpin') {
        p.obj.position.y = p.baseY + Math.sin(t * 2.2) * 0.14;
        p.obj.rotation.y += dt * 1.1;
      } else if (p.type === 'foam') {
        const s = 1 + Math.sin(t * 2.0 + p.phase) * 0.025;
        p.obj.scale.set(s, 1, s);
      }
    }

    // 雲朵外圈慢飄
    for (const c of this.clouds) {
      c.angle += dt * c.speed;
      c.obj.position.set(Math.cos(c.angle) * c.rad, c.y + Math.sin(t * 0.5 + c.angle) * 0.6, Math.sin(c.angle) * c.rad);
    }

    // 鳥群 V 字盤旋
    for (const bf of this.birdFlocks) {
      if (!bf.obj.visible) continue;
      bf.angle += dt * bf.speed;
      const nx = Math.cos(bf.angle) * bf.rad;
      const nz = Math.sin(bf.angle) * bf.rad;
      bf.obj.position.set(nx, bf.y + Math.sin(t + bf.angle) * 0.8, nz);
      bf.obj.rotation.y = -bf.angle;
      for (const b of bf.obj.userData.birds) {
        const flap = Math.sin(t * 9.5 + b.phase) * 0.55;
        b.lp.rotation.z = flap;
        b.rp.rotation.z = -flap;
      }
    }

    // 外海帆船航行與隨浪搖擺
    for (const sb of this.sailboats) {
      sb.angle += dt * sb.speed;
      sb.obj.position.set(Math.cos(sb.angle) * sb.rad, -0.25 + Math.sin(t * 1.8 + sb.angle) * 0.12, Math.sin(sb.angle) * sb.rad);
      sb.obj.rotation.y = -sb.angle;
      sb.obj.rotation.z = Math.sin(t * 1.5 + sb.angle) * 0.08;
    }

    // 小冰山浮動
    for (const berg of this.icebergs) {
      berg.obj.position.y = berg.baseY + Math.sin(t * 1.1 + berg.phase) * 0.16;
    }

    // 飄雪粒子
    const sPos = this.snowParticles.geometry.attributes.position;
    for (let i = 0; i < sPos.count; i++) {
      let y = sPos.getY(i) - dt * 2.2;
      let x = sPos.getX(i) + Math.sin(t + i) * dt * 0.45;
      if (y < 0.5) y = 44;
      sPos.setY(i, y);
      sPos.setX(i, x);
    }
    sPos.needsUpdate = true;

    // 夜晚螢火蟲飄舞
    if (this.firefliesMat.opacity > 0.02) {
      const fPos = this.fireflies.geometry.attributes.position;
      for (let i = 0; i < this.fireflyBases.length; i++) {
        const b = this.fireflyBases[i];
        fPos.setXYZ(i, b.bx + Math.sin(t * 1.3 + b.phase) * 0.7, b.by + Math.cos(t * 1.8 + b.phase) * 0.4, b.bz + Math.cos(t * 1.1 + b.phase) * 0.7);
      }
      fPos.needsUpdate = true;
    }
  }

  _updateResidents(dt) {
    const isNight = this.currentSkyState.nightFactor > 0.65;
    const t = this.elapsed;

    for (const r of this.residents) {
      if (this.quality === 'low' && r.nightSleeper) {
        r.mesh.visible = false;
        continue;
      }
      if (isNight && r.nightSleeper) {
        r.mesh.visible = false;
        continue;
      }
      r.mesh.visible = true;

      const rig = r.mesh.userData.rig;
      if (r.state === 'talk') {
        rig.leftArmPivot.rotation.z = -2.2 + Math.sin(t * 10) * 0.28;
        rig.leftLegPivot.rotation.x = 0;
        rig.rightLegPivot.rotation.x = 0;
        continue;
      }

      r.timer -= dt;
      if (r.state === 'walk') {
        r.angle += dt * r.speed;
        const nx = r.centerX + Math.cos(r.angle) * r.ringR;
        const nz = r.centerZ + Math.sin(r.angle) * r.ringR;
        const dx = nx - r.mesh.position.x;
        const dz = nz - r.mesh.position.z;
        r.mesh.position.set(nx, r.groundY, nz);
        r.mesh.rotation.y = Math.atan2(dx, dz);

        const sw = Math.sin(t * 7.5 + r.ringR) * 0.52;
        rig.leftLegPivot.rotation.x = sw;
        rig.rightLegPivot.rotation.x = -sw;
        rig.leftArmPivot.rotation.x = -sw * 0.7;
        rig.rightArmPivot.rotation.x = sw * 0.7;
        rig.leftArmPivot.rotation.z *= 0.85;

        if (r.timer <= 0) {
          r.state = 'pause';
          r.timer = 1.6 + Math.random() * 2.5;
        }
      } else {
        rig.leftLegPivot.rotation.x *= 0.82;
        rig.rightLegPivot.rotation.x *= 0.82;
        rig.leftArmPivot.rotation.z = -1.7 + Math.sin(t * 8) * 0.25;
        if (r.timer <= 0) {
          r.state = 'walk';
          r.timer = 3 + Math.random() * 4;
        }
      }
    }
  }

  _updateAnimals(dt) {
    const isNight = this.currentSkyState.nightFactor > 0.72;
    const t = this.elapsed;

    for (const a of this.animals) {
      if (!a.mesh.visible) continue;
      const rig = a.mesh.userData.animRig || {};
      let hopY = 0;
      if (a.hopTimer > 0) {
        a.hopTimer = Math.max(0, a.hopTimer - dt);
        hopY = Math.sin((a.hopTimer / 0.7) * Math.PI) * 0.65;
      }

      if (a.data.species === 'butterfly') {
        if (isNight) {
          a.mesh.position.y = a.baseY - 1.2;
          continue;
        }
        a.angle += dt * a.speed;
        const nx = a.centerX + Math.cos(a.angle) * a.orbitR;
        const nz = a.centerZ + Math.sin(a.angle * 2) * (a.orbitR * 0.55);
        const dx = nx - a.mesh.position.x;
        const dz = nz - a.mesh.position.z;
        a.mesh.position.set(nx, a.baseY + Math.sin(t * 4.5 + a.angle) * 0.35 + hopY, nz);
        a.mesh.rotation.y = Math.atan2(dx, dz);
        const flap = Math.sin(t * 18) * 0.72;
        rig.leftWing.rotation.z = flap;
        rig.rightWing.rotation.z = -flap;
        continue;
      }

      // 陸地／冰岸動物夜晚休息停止走動
      if (isNight) {
        a.mesh.position.y = a.baseY + hopY;
        continue;
      }

      a.angle += dt * a.speed;
      const nx = a.centerX + Math.cos(a.angle) * a.orbitR;
      const nz = a.centerZ + Math.sin(a.angle) * a.orbitR;
      const dx = nx - a.mesh.position.x;
      const dz = nz - a.mesh.position.z;
      const bob = Math.abs(Math.sin(t * 6.5 + a.angle)) * 0.1;
      a.mesh.position.set(nx, a.baseY + bob + hopY, nz);
      a.mesh.rotation.y = Math.atan2(dx, dz);
      if (rig.tail) rig.tail.rotation.z = Math.sin(t * 9) * 0.35;
    }
  }
}

// 原創低多邊形 3D 模型庫（角色、建築、地標、動物、點綴與天空海景）
// 全部共用 style-kit.js 的配色與 makeMat() 材質工廠
import * as THREE from 'three';
import { STYLE, makeMat } from './style-kit.js';

function enableShadow(obj, cast = true, receive = true) {
  obj.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
  return obj;
}

/**
 * 吉祥物與主角「小明」老教授（多部件關節分組，可待機呼吸、走路擺手腳、跳躍、揮手）
 */
export function buildProfessorHero() {
  const root = new THREE.Group();
  root.name = 'hero-xiaoming';

  const bodyRig = new THREE.Group();
  root.add(bodyRig);

  // 腿部（含轉軸）
  const legGeo = new THREE.CylinderGeometry(0.11, 0.1, 0.36, 7);
  const shoeGeo = new THREE.BoxGeometry(0.18, 0.1, 0.28);
  const pantsMat = makeMat(0x3a4358);
  const shoeMat = makeMat(0x3b281d);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.13, 0.36, 0);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.y = -0.16;
  const leftShoe = new THREE.Mesh(shoeGeo, shoeMat);
  leftShoe.position.set(0, -0.32, 0.05);
  leftLegPivot.add(leftLeg, leftShoe);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.13, 0.36, 0);
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.y = -0.16;
  const rightShoe = new THREE.Mesh(shoeGeo, shoeMat);
  rightShoe.position.set(0, -0.32, 0.05);
  rightLegPivot.add(rightLeg, rightShoe);

  bodyRig.add(leftLegPivot, rightLegPivot);

  // 軀幹（棕色西裝外套＋白襯衫＋紅領結）
  const torso = new THREE.Group();
  torso.position.y = 0.64;
  const jacket = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.56, 8), makeMat(STYLE.suitBrown));
  torso.add(jacket);

  const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 0.08), makeMat(STYLE.shirtWhite));
  shirt.position.set(0, 0.04, 0.24);
  torso.add(shirt);

  // 西裝領片
  const lapelGeo = new THREE.BoxGeometry(0.08, 0.32, 0.09);
  const lapelMat = makeMat(STYLE.suitLapel);
  const lapelL = new THREE.Mesh(lapelGeo, lapelMat);
  lapelL.position.set(-0.1, 0.06, 0.23);
  lapelL.rotation.z = 0.16;
  const lapelR = new THREE.Mesh(lapelGeo, lapelMat);
  lapelR.position.set(0.1, 0.06, 0.23);
  lapelR.rotation.z = -0.16;
  torso.add(lapelL, lapelR);

  // 可愛紅領結
  const bowMat = makeMat(STYLE.bowtieRed);
  const bowL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.1, 4), bowMat);
  bowL.rotation.z = -Math.PI / 2;
  bowL.position.set(-0.05, 0.22, 0.29);
  const bowR = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.1, 4), bowMat);
  bowR.rotation.z = Math.PI / 2;
  bowR.position.set(0.05, 0.22, 0.29);
  const bowC = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), bowMat);
  bowC.position.set(0, 0.22, 0.3);
  torso.add(bowL, bowR, bowC);
  bodyRig.add(torso);

  // 左手臂（空手自然擺動與揮手）
  const armGeo = new THREE.CylinderGeometry(0.085, 0.075, 0.38, 7);
  const handGeo = new THREE.SphereGeometry(0.08, 7, 6);
  const suitMat = makeMat(STYLE.suitBrown);
  const skinMat = makeMat(STYLE.skin);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.31, 0.85, 0);
  const leftArm = new THREE.Mesh(armGeo, suitMat);
  leftArm.position.y = -0.16;
  const leftHand = new THREE.Mesh(handGeo, skinMat);
  leftHand.position.y = -0.36;
  leftArmPivot.add(leftArm, leftHand);
  bodyRig.add(leftArmPivot);

  // 右手臂（手持藍色課程指南書）
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.31, 0.85, 0);
  const rightArm = new THREE.Mesh(armGeo, suitMat);
  rightArm.position.y = -0.16;
  const rightHand = new THREE.Mesh(handGeo, skinMat);
  rightHand.position.y = -0.36;
  const book = new THREE.Group();
  book.position.set(0.04, -0.36, 0.14);
  book.rotation.set(0.3, -0.2, 0.1);
  const cover = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.06), makeMat(STYLE.bookCover));
  const pages = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.27, 0.068), makeMat(STYLE.shirtWhite));
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.066), makeMat(STYLE.accent));
  stripe.position.y = 0.06;
  book.add(cover, pages, stripe);
  rightArmPivot.add(rightArm, rightHand, book);
  bodyRig.add(rightArmPivot);

  // 頭部（Q 版大頭＋白灰髮＋整齊八字鬍＋方框眼鏡）
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.18, 0);

  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.33, 2), skinMat);
  headGroup.add(head);

  // 銀灰頭髮（兩側與後方，呈現親切老教授造型）
  const hairMat = makeMat(STYLE.hairGray);
  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 7, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
  hairBack.rotation.x = -0.42;
  hairBack.position.set(0, 0.03, -0.04);
  const hairSideL = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 6), hairMat);
  hairSideL.position.set(-0.29, 0.02, -0.02);
  const hairSideR = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 6), hairMat);
  hairSideR.position.set(0.29, 0.02, -0.02);
  headGroup.add(hairBack, hairSideL, hairSideR);

  // 眼睛
  const eyeMat = makeMat(0x222633, { roughness: 0.3 });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.038, 6, 6), eyeMat);
  eyeL.position.set(-0.11, 0.04, 0.29);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.038, 6, 6), eyeMat);
  eyeR.position.set(0.11, 0.04, 0.29);
  headGroup.add(eyeL, eyeR);

  // 方框眼鏡
  const frameMat = makeMat(STYLE.glassesDark, { roughness: 0.4 });
  const lensMat = makeMat(0xdff2ff, { transparent: true, opacity: 0.35, roughness: 0.15 });
  for (const sx of [-0.115, 0.115]) {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.028), frameMat);
    rim.position.set(sx, 0.04, 0.315);
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.085, 0.034), lensMat);
    lens.position.set(sx, 0.04, 0.317);
    headGroup.add(rim, lens);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.024, 0.026), frameMat);
  bridge.position.set(0, 0.05, 0.32);
  headGroup.add(bridge);

  // 可愛小鼻子
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 6), makeMat(0xebb897));
  nose.position.set(0, -0.01, 0.32);
  headGroup.add(nose);

  // 整齊八字鬍
  const stacheL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.05, 0.05), hairMat);
  stacheL.position.set(-0.07, -0.08, 0.31);
  stacheL.rotation.z = 0.26;
  const stacheR = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.05, 0.05), hairMat);
  stacheR.position.set(0.07, -0.08, 0.31);
  stacheR.rotation.z = -0.26;
  headGroup.add(stacheL, stacheR);

  // 溫暖腮紅
  const blushMat = makeMat(0xf29f9b, { roughness: 0.9 });
  const blushL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), blushMat);
  blushL.scale.set(1.2, 0.7, 0.4);
  blushL.position.set(-0.18, -0.04, 0.26);
  const blushR = blushL.clone();
  blushR.position.x = 0.18;
  headGroup.add(blushL, blushR);

  bodyRig.add(headGroup);

  // 底部微光定位環（讓訪客在鳥瞰時也能清楚找到小明）
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.62, 20),
    new THREE.MeshBasicMaterial({ color: STYLE.accent, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  root.add(ring);

  enableShadow(root, true, true);
  ring.castShadow = false;
  ring.receiveShadow = false;

  root.userData.rig = {
    bodyRig,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    ring,
    waveTimer: 0,
    hopTimer: 0,
  };
  return root;
}

/**
 * 島上居民（原創 Q 版低多邊形小人，可散步擺手腳與停下揮手）
 */
const RESIDENT_COATS = [0x4c79c9, 0xd86f67, 0x4b9987, 0x916bb8, 0xd99b43, 0x5d8cb8];
const RESIDENT_HATS = [0xe86b6b, 0x3b67b8, 0x5da882, 0xe3b448, 0xc777a8, 0x6b7c93];
const SKIN_TONES = [0xf6cfb2, 0xf2c2a2, 0xfae0c8, 0xe8b594];

export function buildResident(seed = 0) {
  const root = new THREE.Group();
  const coatColor = RESIDENT_COATS[seed % RESIDENT_COATS.length];
  const hatColor = RESIDENT_HATS[(seed * 2 + 1) % RESIDENT_HATS.length];
  const skinColor = SKIN_TONES[seed % SKIN_TONES.length];

  const legMat = makeMat(0x414d63);
  const coatMat = makeMat(coatColor);
  const hatMat = makeMat(hatColor);
  const skinMat = makeMat(skinColor);
  const scarfMat = makeMat(seed % 2 === 0 ? STYLE.accent : 0xf4ece1);

  const bodyRig = new THREE.Group();
  root.add(bodyRig);

  const legGeo = new THREE.CylinderGeometry(0.085, 0.08, 0.3, 6);
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.1, 0.3, 0);
  const lLeg = new THREE.Mesh(legGeo, legMat);
  lLeg.position.y = -0.15;
  leftLegPivot.add(lLeg);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.1, 0.3, 0);
  const rLeg = new THREE.Mesh(legGeo, legMat);
  rLeg.position.y = -0.15;
  rightLegPivot.add(rLeg);
  bodyRig.add(leftLegPivot, rightLegPivot);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.26, 0.48, 7), coatMat);
  torso.position.y = 0.54;
  bodyRig.add(torso);

  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.055, 5, 10), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.78;
  bodyRig.add(scarf);

  const armGeo = new THREE.CylinderGeometry(0.068, 0.06, 0.32, 6);
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.24, 0.72, 0);
  const lArm = new THREE.Mesh(armGeo, coatMat);
  lArm.position.y = -0.14;
  leftArmPivot.add(lArm);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.24, 0.72, 0);
  const rArm = new THREE.Mesh(armGeo, coatMat);
  rArm.position.y = -0.14;
  rightArmPivot.add(rArm);
  bodyRig.add(leftArmPivot, rightArmPivot);

  const head = new THREE.Group();
  head.position.y = 0.98;
  const skull = new THREE.Mesh(new THREE.IcosahedronGeometry(0.25, 1), skinMat);
  head.add(skull);

  const eyeMat = makeMat(0x222633, { roughness: 0.3 });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 5, 5), eyeMat);
  eyeL.position.set(-0.09, 0.02, 0.21);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.09;
  head.add(eyeL, eyeR);

  // 冬日毛帽＋白色毛球
  const beanie = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.32, 7), hatMat);
  beanie.position.set(0, 0.21, -0.02);
  beanie.rotation.x = -0.15;
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 5), makeMat(STYLE.snowTop));
  pom.position.set(0, 0.38, -0.05);
  head.add(beanie, pom);
  bodyRig.add(head);

  enableShadow(root, true, true);
  root.userData.rig = { bodyRig, head, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot };
  return root;
}

/**
 * 覆雪低多邊形小屋（含門廊、窗戶夜燈清單與精準門口座標）
 */
export function buildHouse({ roofKey = 'roofBlue', variant = 0, scale = 1, nightWindows = [] } = {}) {
  const group = new THREE.Group();
  const roofColor = STYLE[roofKey] || STYLE.roofBlue;
  const w = variant % 2 === 0 ? 3.2 : 3.5;
  const d = variant % 2 === 0 ? 2.7 : 2.9;
  const h = 2.35;

  // 石砌地基（顏色較深，產生自然環境光遮蔽感）
  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.32, 0.42, d + 0.32), makeMat(STYLE.rockMid));
  base.position.y = 0.21;
  group.add(base);

  // 牆面
  const wallColor = variant % 2 === 0 ? STYLE.wallCream : STYLE.wallWarm;
  const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), makeMat(wallColor));
  walls.position.y = 0.42 + h / 2;
  group.add(walls);

  // 四角木柱（溫暖手繪感細節）
  const beamMat = makeMat(STYLE.woodWarm);
  for (const sx of [-w / 2 + 0.04, w / 2 - 0.04]) {
    for (const sz of [-d / 2 + 0.04, d / 2 - 0.04]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.18, h + 0.04, 0.18), beamMat);
      beam.position.set(sx, 0.42 + h / 2, sz);
      group.add(beam);
    }
  }

  // 雙層斜屋頂（彩色屋簷＋厚實雪被）
  const roofH = 1.65;
  const roofGeo = new THREE.ConeGeometry(Math.max(w, d) * 0.78, roofH, 4);
  roofGeo.rotateY(Math.PI / 4);
  const roof = new THREE.Mesh(roofGeo, makeMat(roofColor));
  roof.position.y = 0.42 + h + roofH / 2 - 0.08;
  group.add(roof);

  const snowRoofGeo = new THREE.ConeGeometry(Math.max(w, d) * 0.73, roofH * 0.88, 4);
  snowRoofGeo.rotateY(Math.PI / 4);
  const snowRoof = new THREE.Mesh(snowRoofGeo, makeMat(STYLE.snowTop));
  snowRoof.position.y = roof.position.y + 0.16;
  group.add(snowRoof);

  // 煙囪＋積雪帽
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.95, 0.42), makeMat(STYLE.rockTop));
  chimney.position.set(w * 0.26, 0.42 + h + 0.75, -d * 0.18);
  const chimSnow = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.48), makeMat(STYLE.snowTop));
  chimSnow.position.set(chimney.position.x, chimney.position.y + 0.5, chimney.position.z);
  group.add(chimney, chimSnow);

  // 前門與雨遮（門高 1.65~1.8，與角色比例協調）
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.72, 0.18), makeMat(STYLE.woodDark));
  doorFrame.position.set(0, 0.42 + 0.86, d / 2 + 0.02);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.56, 0.2), makeMat(STYLE.woodWarm));
  door.position.set(0, 0.42 + 0.78, d / 2 + 0.05);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), makeMat(STYLE.accent));
  knob.position.set(0.24, 0.42 + 0.78, d / 2 + 0.17);
  const step = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.2, 0.62), makeMat(STYLE.stonePath));
  step.position.set(0, 0.1, d / 2 + 0.36);
  const awning = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.16, 0.58), makeMat(STYLE.snowTop));
  awning.position.set(0, 0.42 + 1.82, d / 2 + 0.26);
  awning.rotation.x = 0.22;
  group.add(doorFrame, door, knob, step, awning);

  // 窗戶（夜晚亮暖黃光）
  const winMat = new THREE.MeshBasicMaterial({ color: STYLE.windowDay });
  const winFrameMat = makeMat(STYLE.woodDark);
  const winPositions = [
    [-w * 0.32, 0.42 + 1.28, d / 2 + 0.04, 0],
    [w * 0.32, 0.42 + 1.28, d / 2 + 0.04, 0],
    [w / 2 + 0.04, 0.42 + 1.28, 0, Math.PI / 2],
    [-w / 2 - 0.04, 0.42 + 1.28, 0, Math.PI / 2],
  ];
  for (const [wx, wy, wz, ry] of winPositions) {
    const wf = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.1), winFrameMat);
    wf.position.set(wx, wy, wz);
    wf.rotation.y = ry;
    const wg = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.52, 0.13), winMat);
    wg.position.set(wx, wy, wz);
    wg.rotation.y = ry;
    group.add(wf, wg);
  }
  nightWindows.push(winMat);

  group.scale.setScalar(scale);
  enableShadow(group, true, true);

  return {
    group,
    // 注意：doorLocalPos 會在 world.js 乘上 group.matrixWorld（已含 scale），不可重複乘以 scale
    doorLocalPos: new THREE.Vector3(0, 0, d / 2 + 1.48),
    radius: Math.max(w, d) * 0.62 * scale,
  };
}

/**
 * 六座島專屬地標（每座外型截然不同、辨識度極高）
 */
export function buildLandmark(islandId, nightWindows = [], animatedParts = [], glowAnchors = []) {
  const g = new THREE.Group();
  const winMat = new THREE.MeshBasicMaterial({ color: STYLE.windowDay });
  nightWindows.push(winMat);

  if (islandId === 'center') {
    // 行銷鐘樓學院
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 1.0, 8), makeMat(STYLE.rockMid));
    base.position.y = 0.5;
    const body = new THREE.Mesh(new THREE.BoxGeometry(3.2, 5.2, 3.2), makeMat(STYLE.wallCream));
    body.position.y = 3.6;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.35, 3.55), makeMat(STYLE.snowTop));
    trim.position.y = 6.25;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(2.4, 3.4, 4), makeMat(STYLE.roofBlue));
    spire.rotation.y = Math.PI / 4;
    spire.position.y = 8.05;
    const snowTip = new THREE.Mesh(new THREE.ConeGeometry(1.45, 2.0, 4), makeMat(STYLE.snowTop));
    snowTip.rotation.y = Math.PI / 4;
    snowTip.position.y = 8.95;
    const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), makeMat(STYLE.accent, { emissive: 0xd9c236, emissiveIntensity: 0.3 }));
    finial.position.y = 10.2;
    g.add(base, body, trim, spire, snowTip, finial);

    // 四面鐘面
    const clockFaceMat = makeMat(0xfff9e6);
    const clockRimMat = makeMat(STYLE.primary);
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2;
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.14, 12), clockRimMat);
      rim.rotation.x = Math.PI / 2;
      rim.rotation.z = ang;
      rim.position.set(Math.sin(ang) * 1.62, 4.9, Math.cos(ang) * 1.62);
      const face = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.18, 12), clockFaceMat);
      face.rotation.copy(rim.rotation);
      face.position.copy(rim.position);
      g.add(rim, face);
    }
    const winF = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.3, 3.3), winMat);
    winF.position.y = 2.6;
    g.add(winF);
    glowAnchors.push({ parent: g, localPos: new THREE.Vector3(0, 10.2, 0), size: 3.4 });
    animatedParts.push({ type: 'bobSpin', obj: finial, baseY: 10.2 });
    return { group: enableShadow(g), radius: 3.3 };
  }

  if (islandId === 'island-01') {
    // 智慧行銷：星辰行銷燈塔
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.6, 0.9, 8), makeMat(STYLE.rockMid));
    base.position.y = 0.45;
    const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.9, 2.1, 8), makeMat(STYLE.wallCream));
    seg1.position.y = 1.9;
    const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.5, 1.6, 8), makeMat(STYLE.roofCoral));
    seg2.position.y = 3.7;
    const seg3 = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.25, 1.6, 8), makeMat(STYLE.wallCream));
    seg3.position.y = 5.3;
    const balcony = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.35, 0.35, 8), makeMat(STYLE.snowTop));
    balcony.position.y = 6.2;
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.15, 8), winMat);
    lantern.position.y = 6.95;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.3, 1.4, 8), makeMat(STYLE.roofCoral));
    cap.position.y = 8.2;
    const capSnow = new THREE.Mesh(new THREE.ConeGeometry(0.85, 0.95, 8), makeMat(STYLE.snowTop));
    capSnow.position.y = 8.6;
    // 旋轉光束（燈塔特色）
    const beamPivot = new THREE.Group();
    beamPivot.position.y = 7.0;
    const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff0a3, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
    const beam = new THREE.Mesh(new THREE.ConeGeometry(1.6, 8.5, 8, 1, true), beamMat);
    beam.rotation.z = -Math.PI / 2;
    beam.position.x = 4.5;
    beamPivot.add(beam);
    g.add(base, seg1, seg2, seg3, balcony, lantern, cap, capSnow, beamPivot);
    glowAnchors.push({ parent: g, localPos: new THREE.Vector3(0, 7.0, 0), size: 4.0 });
    animatedParts.push({ type: 'spinY', obj: beamPivot, speed: 0.7 });
    return { group: enableShadow(g), radius: 2.8 };
  }

  if (islandId === 'island-02') {
    // 數位經營分析：數據天文風車觀測站
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 2.8, 8), makeMat(STYLE.wallCream));
    base.position.y = 1.4;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.15, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), makeMat(STYLE.roofTeal));
    dome.position.y = 2.8;
    const domeSnow = new THREE.Mesh(new THREE.SphereGeometry(1.65, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.38), makeMat(STYLE.snowTop));
    domeSnow.position.y = 3.4;
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 2.4, 7), makeMat(STYLE.primary));
    scope.position.set(1.1, 4.3, 0.6);
    scope.rotation.set(0.3, 0, -0.65);
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.9, 4.6), winMat);
    win.position.y = 1.5;
    const mill = buildWindmill(0.95, animatedParts);
    mill.position.set(-2.3, 0, -1.2);
    g.add(base, dome, domeSnow, scope, win, mill);
    glowAnchors.push({ parent: g, localPos: new THREE.Vector3(0, 4.8, 0), size: 3.0 });
    return { group: enableShadow(g), radius: 3.2 };
  }

  if (islandId === 'island-03') {
    // 人資與科技創新管理：齒輪創新工坊鐘塔
    const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.6, 3.2), makeMat(STYLE.wallWarm));
    base.position.y = 1.8;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 2.3, 4), makeMat(STYLE.roofPlum));
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 4.75;
    const snow = new THREE.Mesh(new THREE.ConeGeometry(1.9, 1.65, 4), makeMat(STYLE.snowTop));
    snow.rotation.y = Math.PI / 4;
    snow.position.y = 5.25;
    // 前面立體旋轉齒輪
    const gearGroup = new THREE.Group();
    gearGroup.position.set(0, 2.4, 1.72);
    const gearMat = makeMat(STYLE.accent, { roughness: 0.55 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.18, 6, 12), gearMat);
    gearGroup.add(ring);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.24), gearMat);
      tooth.position.set(Math.cos(a) * 0.92, Math.sin(a) * 0.92, 0);
      tooth.rotation.z = a + Math.PI / 2;
      gearGroup.add(tooth);
    }
    const win = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.85, 1.1), winMat);
    win.position.y = 1.5;
    g.add(base, roof, snow, gearGroup, win);
    animatedParts.push({ type: 'spinZ', obj: gearGroup, speed: 0.9 });
    glowAnchors.push({ parent: g, localPos: new THREE.Vector3(0, 5.9, 0), size: 3.0 });
    return { group: enableShadow(g), radius: 2.9 };
  }

  if (islandId === 'island-04') {
    // 通識課程：四季通識風車涼亭
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.9, 0.5, 8), makeMat(STYLE.stonePath));
    plinth.position.y = 0.25;
    const pillarMat = makeMat(STYLE.woodWarm);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.7, 6), pillarMat);
      p.position.set(Math.cos(a) * 2.0, 1.8, Math.sin(a) * 2.0);
      g.add(p);
    }
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.1, 1.8, 8), makeMat(STYLE.roofAmber));
    roof.position.y = 4.0;
    const roofSnow = new THREE.Mesh(new THREE.ConeGeometry(2.4, 1.35, 8), makeMat(STYLE.snowTop));
    roofSnow.position.y = 4.45;
    const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), winMat);
    lantern.position.y = 2.6;
    const mill = buildWindmill(0.9, animatedParts);
    mill.position.set(2.4, 0, -1.6);
    g.add(plinth, roof, roofSnow, lantern, mill);
    glowAnchors.push({ parent: g, localPos: new THREE.Vector3(0, 2.6, 0), size: 3.4 });
    return { group: enableShadow(g), radius: 3.1 };
  }

  // island-05 人文素養：靜宜藝文迴廊圓頂廳
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.1, 0.55, 10), makeMat(STYLE.stonePath));
  plinth.position.y = 0.275;
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.1, 2.6, 10), makeMat(STYLE.wallCream));
  drum.position.y = 1.8;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.15, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), makeMat(STYLE.roofForest));
  dome.position.y = 3.1;
  const snowCap = new THREE.Mesh(new THREE.SphereGeometry(1.55, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.36), makeMat(STYLE.snowTop));
  snowCap.position.y = 3.72;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.32, 7, 6), makeMat(STYLE.accent));
  finial.position.y = 5.45;
  const colMat = makeMat(STYLE.snowTop);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 2.5, 6), colMat);
    col.position.set(Math.cos(a) * 2.45, 1.75, Math.sin(a) * 2.45);
    g.add(col);
  }
  const winBand = new THREE.Mesh(new THREE.CylinderGeometry(2.06, 2.06, 0.72, 10), winMat);
  winBand.position.y = 2.0;
  g.add(plinth, drum, dome, snowCap, finial, winBand);
  glowAnchors.push({ parent: g, localPos: new THREE.Vector3(0, 5.45, 0), size: 3.4 });
  return { group: enableShadow(g), radius: 3.2 };
}

/**
 * 會轉動的覆雪風車（地景點綴）
 */
export function buildWindmill(scale = 1, animatedParts = []) {
  const g = new THREE.Group();
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.05, 3.6, 7), makeMat(STYLE.wallCream));
  tower.position.y = 1.8;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.82, 0.9, 7), makeMat(STYLE.roofBlue));
  cap.position.y = 4.0;
  const capSnow = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.65, 7), makeMat(STYLE.snowTop));
  capSnow.position.y = 4.22;
  const hub = new THREE.Group();
  hub.position.set(0, 3.35, 0.72);
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.35, 6), makeMat(STYLE.woodDark));
  axle.rotation.x = Math.PI / 2;
  hub.add(axle);

  const sailMat = makeMat(STYLE.wallWarm);
  const armMat = makeMat(STYLE.woodWarm);
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Group();
    blade.rotation.z = (i * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.8, 0.08), armMat);
    spar.position.y = 0.9;
    const sail = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.25, 0.05), sailMat);
    sail.position.set(0.24, 1.1, 0.03);
    blade.add(spar, sail);
    hub.add(blade);
  }
  g.add(tower, cap, capSnow, hub);
  g.scale.setScalar(scale);
  animatedParts.push({ type: 'spinZ', obj: hub, speed: -1.15 });
  return enableShadow(g);
}

/**
 * 覆雪松樹（冰雪群島核心樹種）
 */
export function buildSnowPine(scale = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.9, 6), makeMat(STYLE.woodDark));
  trunk.position.y = 0.45;
  g.add(trunk);

  const tiers = [
    { y: 1.35, r: 1.05, h: 1.35, col: STYLE.pineDark },
    { y: 2.25, r: 0.84, h: 1.2, col: STYLE.pineMid },
    { y: 3.05, r: 0.6, h: 1.0, col: STYLE.pineLight },
  ];
  for (const t of tiers) {
    const foliage = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 7), makeMat(t.col));
    foliage.position.y = t.y;
    const snowCap = new THREE.Mesh(new THREE.ConeGeometry(t.r * 0.78, t.h * 0.68, 7), makeMat(STYLE.snowTop));
    snowCap.position.y = t.y + t.h * 0.22;
    g.add(foliage, snowCap);
  }
  g.scale.setScalar(scale);
  return enableShadow(g);
}

/**
 * 粉紅櫻花樹（每座島必備地景點綴）
 */
export function buildSakuraTree(scale = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, 1.75, 6), makeMat(STYLE.woodDark));
  trunk.position.y = 0.88;
  g.add(trunk);

  const puffs = [
    [0, 2.25, 0, 0.92, STYLE.sakuraMid],
    [-0.68, 1.95, 0.3, 0.68, STYLE.sakuraLight],
    [0.65, 2.0, -0.25, 0.72, STYLE.sakuraLight],
    [0.2, 2.05, 0.62, 0.62, STYLE.sakuraDeep],
    [-0.25, 2.55, -0.35, 0.62, STYLE.sakuraLight],
  ];
  for (const [x, y, z, r, col] of puffs) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), makeMat(col));
    m.position.set(x, y, z);
    g.add(m);
  }
  g.scale.setScalar(scale);
  return enableShadow(g);
}

/**
 * 彩色花田（含木圍籬邊框，地景點綴）
 */
export function buildFlowerField(width = 3.2, depth = 2.0) {
  const g = new THREE.Group();
  const bed = new THREE.Mesh(new THREE.BoxGeometry(width, 0.16, depth), makeMat(0x5b8262));
  bed.position.y = 0.08;
  g.add(bed);

  const count = Math.floor(width * depth * 3.5);
  const stemMat = makeMat(0x497553);
  for (let i = 0; i < count; i++) {
    const fx = ((i * 37) % 100 / 100 - 0.5) * (width - 0.45);
    const fz = ((i * 73) % 100 / 100 - 0.5) * (depth - 0.45);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.25, 4), stemMat);
    stem.position.set(fx, 0.22, fz);
    const petal = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.14, 0),
      makeMat(STYLE.flowerPalette[i % STYLE.flowerPalette.length])
    );
    petal.position.set(fx, 0.36, fz);
    g.add(stem, petal);
  }

  // 小圍籬框住花田
  const postMat = makeMat(STYLE.woodLight);
  const railGeoX = new THREE.BoxGeometry(width + 0.1, 0.07, 0.07);
  for (const sz of [-depth / 2, depth / 2]) {
    const rail = new THREE.Mesh(railGeoX, postMat);
    rail.position.set(0, 0.38, sz);
    g.add(rail);
  }
  for (const sx of [-width / 2, 0, width / 2]) {
    for (const sz of [-depth / 2, depth / 2]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.52, 0.1), postMat);
      post.position.set(sx, 0.26, sz);
      g.add(post);
    }
  }
  return enableShadow(g, false, true);
}

/**
 * 精緻度小道具：路燈、長椅、告示牌、木箱、水井、碼頭小船、石塊草叢
 */
export function buildLampPost(nightLamps = [], glowAnchors = []) {
  const g = new THREE.Group();
  const poleMat = makeMat(0x3a4252);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.35, 6), poleMat);
  base.position.y = 0.175;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, STYLE.scale.lampHeight - 0.4, 6), poleMat);
  pole.position.y = (STYLE.scale.lampHeight - 0.4) / 2 + 0.2;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.08), poleMat);
  arm.position.set(0.24, STYLE.scale.lampHeight - 0.22, 0);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xeaf0f8 });
  const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), bulbMat);
  bulb.position.set(0.46, STYLE.scale.lampHeight - 0.38, 0);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.18, 6), poleMat);
  cap.position.set(0.46, STYLE.scale.lampHeight - 0.18, 0);
  g.add(base, pole, arm, bulb, cap);
  nightLamps.push(bulbMat);
  glowAnchors.push({ parent: g, localPos: new THREE.Vector3(0.46, STYLE.scale.lampHeight - 0.38, 0), size: 2.3 });
  return enableShadow(g, true, false);
}

export function buildBench() {
  const g = new THREE.Group();
  const wood = makeMat(STYLE.woodWarm);
  const dark = makeMat(STYLE.woodDark);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.5), wood);
  seat.position.y = 0.42;
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.42, 0.09), wood);
  back.position.set(0, 0.72, -0.22);
  const snow = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.06, 0.12), makeMat(STYLE.snowTop));
  snow.position.set(0, 0.94, -0.22);
  for (const sx of [-0.58, 0.58]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.44), dark);
    leg.position.set(sx, 0.21, 0);
    g.add(leg);
  }
  g.add(seat, back, snow);
  return enableShadow(g);
}

export function buildSignpost() {
  const g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.75, 6), makeMat(STYLE.woodDark));
  post.position.y = 0.88;
  const board1 = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.3, 0.08), makeMat(STYLE.woodLight));
  board1.position.set(0.15, 1.48, 0.06);
  const board2 = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.26, 0.08), makeMat(STYLE.wallCream));
  board2.position.set(-0.12, 1.14, 0.06);
  const snow = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.07, 0.1), makeMat(STYLE.snowTop));
  snow.position.set(0.15, 1.65, 0.06);
  g.add(post, board1, board2, snow);
  return enableShadow(g);
}

export function buildCrates() {
  const g = new THREE.Group();
  const m1 = makeMat(STYLE.woodLight);
  const m2 = makeMat(STYLE.woodWarm);
  const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.68), m1);
  c1.position.set(0, 0.34, 0);
  const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.56), m2);
  c2.position.set(0.64, 0.28, 0.12);
  c2.rotation.y = 0.35;
  const c3 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), m1);
  c3.position.set(0.24, 0.86, 0.05);
  c3.rotation.y = -0.2;
  g.add(c1, c2, c3);
  return enableShadow(g);
}

export function buildWell() {
  const g = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.82, 0.82, 8), makeMat(STYLE.stoneDark));
  wall.position.y = 0.41;
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.08, 8), makeMat(0x5293c4, { roughness: 0.2 }));
  water.position.y = 0.68;
  const pL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.2, 0.1), makeMat(STYLE.woodDark));
  pL.position.set(-0.62, 1.35, 0);
  const pR = pL.clone();
  pR.position.x = 0.62;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.85, 4), makeMat(STYLE.roofBlue));
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 2.25;
  const snow = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.68, 4), makeMat(STYLE.snowTop));
  snow.rotation.y = Math.PI / 4;
  snow.position.y = 2.4;
  g.add(wall, water, pL, pR, roof, snow);
  return enableShadow(g);
}

export function buildDockAndBoat(animatedParts = []) {
  const g = new THREE.Group();
  const plankMat = makeMat(STYLE.woodWarm);
  const postMat = makeMat(STYLE.woodDark);
  for (let i = 0; i < 6; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 0.46), plankMat);
    plank.position.set(0, 0.18, i * 0.55);
    g.add(plank);
  }
  for (const sx of [-0.78, 0.78]) {
    for (const sz of [0.4, 2.75]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.5, 6), postMat);
      p.position.set(sx, -0.35, sz);
      g.add(p);
    }
  }
  // 碼頭旁小木船
  const boat = new THREE.Group();
  boat.position.set(1.55, -0.42, 2.5);
  boat.rotation.y = 0.4;
  const hull = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.34, 1.9), makeMat(STYLE.roofCoral));
  const inner = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.24, 1.55), makeMat(STYLE.woodLight));
  inner.position.y = 0.1;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.26), makeMat(STYLE.woodWarm));
  seat.position.y = 0.18;
  boat.add(hull, inner, seat);
  g.add(boat);
  animatedParts.push({ type: 'bob', obj: boat, baseY: -0.42, amp: 0.09, speed: 1.7 });
  return enableShadow(g);
}

export function buildRockCluster(scale = 1) {
  const g = new THREE.Group();
  const r1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), makeMat(STYLE.rockMid));
  r1.scale.set(1.2, 0.72, 1.0);
  r1.position.y = 0.26;
  const r2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), makeMat(STYLE.rockTop));
  r2.position.set(0.48, 0.2, 0.22);
  const snow = new THREE.Mesh(new THREE.DodecahedronGeometry(0.35, 0), makeMat(STYLE.snowTop));
  snow.scale.set(1.2, 0.38, 1.0);
  snow.position.set(-0.04, 0.56, 0);
  // 邊緣雪地小草叢
  const grassMat = makeMat(STYLE.pineLight);
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.36, 4), grassMat);
    blade.position.set(-0.46 + i * 0.12, 0.18, 0.36);
    blade.rotation.z = (i - 1) * 0.22;
    g.add(blade);
  }
  g.add(r1, r2, snow);
  g.scale.setScalar(scale);
  return enableShadow(g);
}

/**
 * 四種原創低多邊形動物：🦋 蝴蝶、🦭 海豹、🐱 貓咪、🐶 小狗
 */
export function buildAnimal(species, seed = 0) {
  const g = new THREE.Group();

  if (species === 'butterfly') {
    const wingColors = [0x6bbcff, 0xff9ec4, 0xffe46b];
    const wMat = makeMat(wingColors[seed % wingColors.length], { side: THREE.DoubleSide, roughness: 0.6 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.34, 5), makeMat(0x3a3245));
    body.rotation.x = Math.PI / 2;
    const leftWing = new THREE.Group();
    const lwUpper = new THREE.Mesh(new THREE.CircleGeometry(0.28, 6), wMat);
    lwUpper.rotation.x = -Math.PI / 2;
    lwUpper.position.set(-0.22, 0, -0.05);
    const lwLower = new THREE.Mesh(new THREE.CircleGeometry(0.18, 6), wMat);
    lwLower.rotation.x = -Math.PI / 2;
    lwLower.position.set(-0.16, 0, 0.14);
    leftWing.add(lwUpper, lwLower);

    const rightWing = new THREE.Group();
    const rwUpper = lwUpper.clone();
    rwUpper.position.x = 0.22;
    const rwLower = lwLower.clone();
    rwLower.position.x = 0.16;
    rightWing.add(rwUpper, rwLower);

    g.add(body, leftWing, rightWing);
    g.userData.animRig = { leftWing, rightWing };
    return g;
  }

  if (species === 'seal') {
    const mat = makeMat(0xbcd0df);
    const belly = makeMat(0xeef6fc);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.44, 8, 7), mat);
    body.scale.set(0.95, 0.72, 1.48);
    body.position.y = 0.34;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 7), mat);
    head.position.set(0, 0.56, 0.52);
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 5), belly);
    snout.position.set(0, 0.49, 0.76);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 5, 5), makeMat(0x28303d));
    nose.position.set(0, 0.53, 0.87);
    const eyeMat = makeMat(0x1f2530);
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.04, 5, 5), eyeMat);
    eyeL.position.set(-0.11, 0.62, 0.73);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.11;
    const flipL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.22), mat);
    flipL.position.set(-0.46, 0.16, 0.15);
    flipL.rotation.z = -0.25;
    const flipR = flipL.clone();
    flipR.position.x = 0.46;
    flipR.rotation.z = 0.25;
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.5, 5), mat);
    tail.rotation.x = -Math.PI / 2;
    tail.position.set(0, 0.24, -0.78);
    g.add(body, head, snout, nose, eyeL, eyeR, flipL, flipR, tail);
    g.userData.animRig = { body, flipL, flipR };
    return enableShadow(g);
  }

  if (species === 'cat') {
    const coat = seed % 2 === 0 ? 0xf2a968 : 0xf7f5f2;
    const mat = makeMat(coat);
    const innerEar = makeMat(0xf4a8b8);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.66), mat);
    body.position.y = 0.36;
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.25, 1), mat);
    head.position.set(0, 0.64, 0.32);
    const earGeo = new THREE.ConeGeometry(0.09, 0.18, 4);
    const earL = new THREE.Mesh(earGeo, mat);
    earL.position.set(-0.14, 0.86, 0.3);
    const earR = earL.clone();
    earR.position.x = 0.14;
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.035, 5, 5), innerEar);
    nose.position.set(0, 0.61, 0.55);
    const eyeMat = makeMat(0x222633);
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 5, 5), eyeMat);
    eyeL.position.set(-0.09, 0.67, 0.52);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.09;
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.52, 5), mat);
    tail.position.set(0, 0.58, -0.38);
    tail.rotation.x = -0.45;
    for (const lx of [-0.13, 0.13]) {
      for (const lz of [-0.22, 0.22]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.24, 5), mat);
        leg.position.set(lx, 0.12, lz);
        g.add(leg);
      }
    }
    g.add(body, head, earL, earR, nose, eyeL, eyeR, tail);
    g.userData.animRig = { tail, head };
    return enableShadow(g);
  }

  // dog 🐶
  const fur = seed % 2 === 0 ? 0xd99c5b : 0xefe3d0;
  const mat = makeMat(fur);
  const cream = makeMat(0xfdf7ee);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.38, 0.74), mat);
  body.position.y = 0.4;
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 0.2), cream);
  chest.position.set(0, 0.38, 0.33);
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.27, 1), mat);
  head.position.set(0, 0.7, 0.38);
  const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.22), cream);
  muzzle.position.set(0, 0.64, 0.62);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 5, 5), makeMat(0x282423));
  nose.position.set(0, 0.69, 0.73);
  const earL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.2, 0.12), makeMat(STYLE.woodWarm));
  earL.position.set(-0.22, 0.76, 0.35);
  earL.rotation.z = 0.25;
  const earR = earL.clone();
  earR.position.x = 0.22;
  earR.rotation.z = -0.25;
  const eyeMat = makeMat(0x1f2430);
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.036, 5, 5), eyeMat);
  eyeL.position.set(-0.1, 0.75, 0.59);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.1;
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.42, 5), mat);
  tail.position.set(0, 0.62, -0.42);
  tail.rotation.x = -0.6;
  for (const lx of [-0.15, 0.15]) {
    for (const lz of [-0.25, 0.24]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.058, 0.28, 5), cream);
      leg.position.set(lx, 0.14, lz);
      g.add(leg);
    }
  }
  g.add(body, chest, head, muzzle, nose, earL, earR, eyeL, eyeR, tail);
  g.userData.animRig = { tail, head };
  return enableShadow(g);
}

/**
 * 雲朵、鳥群、帆船、小冰山
 */
export function buildCloud(mat) {
  const g = new THREE.Group();
  const puffs = [
    [0, 0, 0, 2.2],
    [-1.8, -0.35, 0.3, 1.55],
    [1.85, -0.3, -0.2, 1.65],
    [0.6, 0.55, 0.4, 1.35],
  ];
  for (const [x, y, z, r] of puffs) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
    m.scale.set(1.25, 0.72, 0.95);
    m.position.set(x, y, z);
    g.add(m);
  }
  return g;
}

export function buildBirdFlock(count = 6) {
  const flock = new THREE.Group();
  const wingMat = makeMat(0xfffaf2, { side: THREE.DoubleSide });
  const birds = [];
  for (let i = 0; i < count; i++) {
    const b = new THREE.Group();
    const row = Math.ceil(i / 2);
    const side = i === 0 ? 0 : (i % 2 === 1 ? -1 : 1);
    b.position.set(side * row * 1.45, (i % 3) * 0.22, -row * 1.35);
    const wGeo = new THREE.PlaneGeometry(0.75, 0.28);
    const lw = new THREE.Mesh(wGeo, wingMat);
    lw.rotation.x = -Math.PI / 2;
    lw.position.x = -0.36;
    const rw = new THREE.Mesh(wGeo, wingMat);
    rw.rotation.x = -Math.PI / 2;
    rw.position.x = 0.36;
    const lp = new THREE.Group();
    lp.add(lw);
    const rp = new THREE.Group();
    rp.add(rw);
    b.add(lp, rp);
    flock.add(b);
    birds.push({ lp, rp, phase: i * 0.65 });
  }
  flock.userData.birds = birds;
  return flock;
}

export function buildSailboat(sailColor = STYLE.wallCream) {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.65, 3.6), makeMat(STYLE.woodWarm));
  hull.position.y = 0.15;
  const prow = new THREE.Mesh(new THREE.ConeGeometry(0.82, 1.3, 4), makeMat(STYLE.woodWarm));
  prow.rotation.x = Math.PI / 2;
  prow.rotation.y = Math.PI / 4;
  prow.position.set(0, 0.15, 2.35);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.8, 6), makeMat(STYLE.woodDark));
  mast.position.y = 2.05;
  const sail = new THREE.Mesh(new THREE.ConeGeometry(1.55, 2.9, 3), makeMat(sailColor, { side: THREE.DoubleSide }));
  sail.scale.set(0.18, 1, 1);
  sail.position.set(0, 2.35, 0.3);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.72), makeMat(STYLE.roofCoral));
  flag.position.set(0, 3.85, -0.35);
  g.add(hull, prow, mast, sail, flag);
  return enableShadow(g, true, false);
}

export function buildIceberg(scale = 1) {
  const g = new THREE.Group();
  const main = new THREE.Mesh(new THREE.ConeGeometry(2.6, 3.2, 6), makeMat(STYLE.iceBergLight));
  main.position.y = 0.7;
  const sub = new THREE.Mesh(new THREE.DodecahedronGeometry(1.8, 0), makeMat(STYLE.iceBergDeep));
  sub.scale.set(1.25, 0.65, 1.1);
  sub.position.set(1.2, 0.1, 0.6);
  const snow = new THREE.Mesh(new THREE.ConeGeometry(1.9, 1.8, 6), makeMat(STYLE.snowTop));
  snow.position.y = 1.45;
  g.add(main, sub, snow);
  g.scale.setScalar(scale);
  return enableShadow(g, false, true);
}

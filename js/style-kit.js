// 統一風格常數與材質工廠（溫暖手繪插畫 × 冰雪群島 × 精緻等級）
// 全站 3D 角色、建築、地標、植物、動物、道具共用本檔配色與材質
import * as THREE from 'three';

export const STYLE = {
  // 主色與強調色（來自 project.json / references/theme.md）
  primary: 0x2c52c3,
  accent: 0xe9ec3c,

  // 冰雪群島三層以上色階與柔和手繪輔助色
  snowTop: 0xf7fbff,
  snowMid: 0xe4effa,
  snowShadow: 0xc8dcf0,
  iceShore: 0xb7dff0,
  iceBergLight: 0xdff4ff,
  iceBergDeep: 0x8ec3de,
  rockTop: 0x8799ad,
  rockMid: 0x6c7e94,
  rockDeep: 0x506175,

  // 建築、木頭、屋頂、花草與角色中性色
  woodLight: 0xc99a6b,
  woodWarm: 0x9b6b43,
  woodDark: 0x6b452a,
  stonePath: 0xcbd3dc,
  stoneDark: 0x9aa6b5,
  wallCream: 0xf7f1e6,
  wallWarm: 0xefe3cf,
  wallBlue: 0xdbe6f6,

  roofBlue: 0x3a61cc,
  roofCoral: 0xd96b5b,
  roofTeal: 0x3b8f8c,
  roofPlum: 0x7b5ca8,
  roofAmber: 0xd6963c,
  roofForest: 0x457d64,

  pineDark: 0x2e6453,
  pineMid: 0x3e7e67,
  pineLight: 0x57997d,
  sakuraLight: 0xffc7d8,
  sakuraMid: 0xf59bb8,
  sakuraDeep: 0xe0789b,

  flowerPalette: [0xf47c7c, 0xf7d154, 0x88c9f9, 0xf59bb8, 0xb89cf7, 0xffa86b],

  // 吉祥物「小明」老教授專屬色
  skin: 0xf6cfb2,
  suitBrown: 0x7a4e32,
  suitLapel: 0x5d3923,
  shirtWhite: 0xfaf7f2,
  bowtieRed: 0xc84343,
  hairGray: 0xdce1e8,
  glassesDark: 0x2a2f3d,
  bookCover: 0x2c52c3,

  // 夜晚暖光色
  windowDay: 0x6c8bb8,
  windowNight: 0xffe494,
  lampNight: 0xffdf7d,

  // 統一比例尺（角色頭身比約 1:1.6，門高約角色 1.6 倍，路燈約 2.5 倍）
  scale: {
    heroHeight: 1.35,
    doorHeight: 2.15,
    lampHeight: 3.4,
    bevelSegments: 2,
    cylinderSegments: 7,
    sphereDetail: 1,
  },

  // 三組底色主題與日夜光影色盤（對應 theme.md）
  themes: {
    sunset: {
      id: 'sunset',
      label: '夕陽',
      bgHex: '#fbefe3',
      skyTop: 0x7da4e8,
      skyMid: 0xf5d4be,
      skyHorizon: 0xfbefe3,
      fogColor: 0xf7e4d3,
      seaColor: 0x5f9bc9,
      seaDeep: 0x3b71a8,
      cloudColor: 0xfff8f1,
      sunColor: 0xfff1d6,
      sunIntensity: 1.55,
      hemiSky: 0xddeaff,
      hemiGround: 0xd8bda6,
      hemiIntensity: 0.9,
      nightFactor: 0,
    },
    sand: {
      id: 'sand',
      label: '沙灘',
      bgHex: '#f6ead2',
      skyTop: 0x6f68a6,
      skyMid: 0xeb9b78,
      skyHorizon: 0xf6d8b0,
      fogColor: 0xf2cfa8,
      seaColor: 0x5c80a6,
      seaDeep: 0x3b537a,
      cloudColor: 0xffe2c7,
      sunColor: 0xffb36b,
      sunIntensity: 1.25,
      hemiSky: 0xffd0a6,
      hemiGround: 0x8f6b58,
      hemiIntensity: 0.78,
      nightFactor: 0.35,
    },
    dusk: {
      id: 'dusk',
      label: '暮色',
      bgHex: '#2b1e1a',
      skyTop: 0x10182e,
      skyMid: 0x262945,
      skyHorizon: 0x3c2b2b,
      fogColor: 0x272027,
      seaColor: 0x203554,
      seaDeep: 0x132036,
      cloudColor: 0x4b4a64,
      sunColor: 0x9bbcff,
      sunIntensity: 0.55,
      hemiSky: 0x4c5d8f,
      hemiGround: 0x2d2122,
      hemiIntensity: 0.55,
      nightFactor: 1.0,
    },
  },
};

const _matCache = new Map();

/**
 * 統一低多邊形黏土／溫暖手繪材質工廠
 * 全站物件均透過此函式建立材質，確保視覺一致不拼湊
 */
export function makeMat(color, opts = {}) {
  const {
    roughness = 0.86,
    metalness = 0.04,
    flatShading = true,
    transparent = false,
    opacity = 1,
    emissive = 0x000000,
    emissiveIntensity = 0,
    side = THREE.FrontSide,
    cache = true,
  } = opts;

  const key = `${color}_${roughness}_${metalness}_${flatShading}_${transparent}_${opacity}_${emissive}_${emissiveIntensity}_${side}`;
  if (cache && _matCache.has(key)) {
    return _matCache.get(key);
  }
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    flatShading,
    transparent,
    opacity,
    emissive,
    emissiveIntensity,
    side,
  });
  if (cache) _matCache.set(key, mat);
  return mat;
}

export function makeGlowSpriteTexture(innerColor = '#fff4b8', outerColor = 'rgba(255, 214, 110, 0)') {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.45, 'rgba(255, 224, 128, 0.55)');
  g.addColorStop(1, outerColor);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

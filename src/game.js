/* 던전 블레이즈 (DUNGEON BLAZE) — 게임 엔진 (config.js 의 데이터를 사용) */
'use strict';
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const fmt = n => Math.round(n).toLocaleString('ko-KR');
const FX_SCALE = 0.5;   // 이펙트 강도 (사용자 피드백: 너무 화려해서 절반으로) — 판정/범위는 그대로, 연출만 축소
const SHAKE_CAP = 16;   // v3.0.5: 화면 흔들림 상한(멀미 방지) — G.shake 가 이 값을 넘어도 이 이상 흔들리지 않는다
function seeded(n) { let x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

/* ================= 픽셀 스프라이트 (코드로 그림) ================= */
function makeSprite(rows, palette) {
  const h = rows.length, w = Math.max(...rows.map(r => r.length));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) {
    const col = palette[row[x]]; if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); } } });
  return c;
}
const BODY = [
  '.....HHHHHH.....','....HHHHHHHH....','....HHHHHHHH....','....SSSSSSSS....',
  '....SESSSSES....','....SSSSSSSS....','.....SSSSSS.....','..AAAAAAAAAAAA..',
  '.AAAAAAAAAAAAAA.','.SAAAAAAAAAAAAS.','.SAAAAGGGGAAAAS.','..AAAAAAAAAAAA..',
];
const LEGS_A = ['....PPPPPPPP....','....PPP..PPP....','....PPP..PPP....','....PPP..PPP....','...BBBB..BBBB...','...BBBB..BBBB...'];
const LEGS_B = ['....PPPPPPPP....','...PPP....PPP...','...PP......PP...','..PPP......PPP..','..BBB......BBB..','..BBB......BBB..'];
const HEADGEAR = {
  swordsman: ['....HHHHHHHH....','...HHHHHHHHHH...','...RRRRRRRRRRR..'],
  spearman:  ['.......RR.......','....MMMMMMMM....','...MMMMMMMMMM...'],
  mage:      ['.......HH.......','......HHHH......','.....HHHHHH.....','...HHHHHHHHHH...'],
  healer:    ['....AAAAAAAA....','...AAAAAAAAAA...','...AAHHHHHHAA...'],
  gunner:    ['....HHHHHHHH....','...HHHHHHHHHH...','....RRRRRRRR....'],
  fighter:   ['....HHHHHHHH....','...HHHHHHHHHH...','...RRRRRRRRRR...'],
};
const jobSprites = {};
JOBS.forEach(job => {
  const pal = { ...job.palette, M:'#c9d4e8' };
  const head = HEADGEAR[job.id] || [];
  const rowsA = [...head, ...BODY.slice(head.length), ...LEGS_A];
  const rowsB = [...head, ...BODY.slice(head.length), ...LEGS_B];
  jobSprites[job.id] = [makeSprite(rowsA, pal), makeSprite(rowsB, pal)];
});
const ENEMY_SPRITES = {
  slime: rows => makeSprite(rows, {}),
};
function enemySprite(type, color) {
  const dark = shade(color, -45), light = shade(color, 45);
  const P = { C: color, D: dark, L: light, E: '#14101f', W: '#f2f2e8', R: '#ff3c3c', B: '#3a2a1c' };
  const MAPS = {
    slime: ['....CCCCCC....','..CCCCCCCCCC..','.CLLCCCCCCCCD.','.CLCCCCCCCCCD.','CCCCECCCCECCCC','CCCCCCCCCCCCCD','DCCCCCCCCCCCD.','.DDDDDDDDDDD..'],
    goblin: ['.C..........C.','.CC..CCCC..CC.','..CCCCCCCCCC..','..CERC..CREC..','..CCCCCCCCCC..','...CCDDDDCC...','..BBBBBBBBBB..','.CBBBBBBBBBBC.','.CBBDDDDDDBBC.','..BBBBBBBBBB..','...DDD..DDD...','...DD....DD...','..BBB....BBB..'],
    wolf: ['..C...........','..CC....CCCC..','.CCCCCCCCCCCC.','CCCCCCCCCCCEC.','.CCCCCCCCCCCCD','..DDCCCCCCDD..','..D.D....D.D..','..D.D....D.D..'],
    bat: ['CC..........CC','CCC..CCCC..CCC','.CCCCCCCCCCCC.','..CCERCCRECC..','...CCCCCCCC...','....CDDDDC....','.....C..C.....'],
    skeleton: ['...WWWWWW...','..WWWWWWWW..','..WEWWWW EW..'.replace(' ',''),'..WWWWWWWW..','...WDDDDW...','..WWWWWWWW..','.WW.WDDW.WW.','.W..WWWW..W.','....W..W....','...WW..WW...','...W....W...','..WW....WW..'],
    cultist: ['.....CCCC.....','....CCCCCC....','...CCCCCCCC...','...CDDDDDDC...','...CDERE DC...'.replace(' ',''),'..CCCCCCCCCC..','.CCCCCCCCCCCC.','.CDCCCCCCCCDC.','.CCCCDDDDCCCC.','..CCCCCCCCCC..','..CCCCCCCCCC..','.DDD......DDD.'],
    brute: ['..C..........C..','..CC..CCCC..CC..','...CCCCCCCCCC...','...CERC..CREC...','...CCCCCCCCCC...','....CCDDDDCC....','..CCCCCCCCCCCC..','.CCCCCCCCCCCCCC.','CC.CCBBBBBBCC.CC','CC.CBBBBBBBBC.CC','...CBBBBBBBBC...','...CCCCCCCCCC...','....DDD..DDD....','....DD....DD....','...BBB....BBB...','...BBB....BBB...'],
  };
  return makeSprite(MAPS[type] || MAPS.goblin, P);
}
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp((n >> 16) + amt, 0, 255), g = clamp((n >> 8 & 255) + amt, 0, 255), b = clamp((n & 255) + amt, 0, 255);
  return `rgb(${r},${g},${b})`;
}
/* 색상 유틸: 스킬 이펙트 팔레트(흰색 도배 방지)와 캐릭터 컬러 커스터마이징 공용 */
function hexRgb(hex){ if(!hex||hex[0]!=='#') return [255,255,255]; const n=parseInt(hex.slice(1,7),16); return [n>>16&255,n>>8&255,n&255]; }
function rgbHex(r,g,b){ return '#'+[r,g,b].map(v=>clamp(Math.round(v),0,255).toString(16).padStart(2,'0')).join(''); }
function rgbHsl(r,g,b){ r/=255;g/=255;b/=255; const mx=Math.max(r,g,b),mn=Math.min(r,g,b); let h=0; const l=(mx+mn)/2, d=mx-mn;
  const sat=d===0?0:d/(1-Math.abs(2*l-1)||1);
  if(d){ if(mx===r)h=((g-b)/d)%6; else if(mx===g)h=(b-r)/d+2; else h=(r-g)/d+4; h*=60; if(h<0)h+=360; }
  return [h,clamp(sat,0,1),l]; }
function hslRgb(h,sat,l){ h=((h%360)+360)%360/360; const q=l<0.5?l*(1+sat):l+sat-l*sat, pp=2*l-q;
  const f=t=>{ t=((t%1)+1)%1; if(t<1/6)return pp+(q-pp)*6*t; if(t<1/2)return q; if(t<2/3)return pp+(q-pp)*(2/3-t)*6; return pp; };
  return sat===0?[l*255,l*255,l*255]:[f(h+1/3)*255,f(h)*255,f(h-1/3)*255]; }
function hslHex(h,sat,l){ const [r,g,b]=hslRgb(h,sat,l); return rgbHex(r,g,b); }
/* 스킬 색에서 입체 음영 팔레트 파생: deep(그림자면)/main/light(밝은면)/core(중심, 흰색 아님)/accent(보색 포인트) */
const _fxPalCache={};
function fxPal(color){
  if(_fxPalCache[color]) return _fxPalCache[color];
  const [r,g,b]=hexRgb(color); let [h,sat,l]=rgbHsl(r,g,b);
  sat=clamp(Math.max(sat,0.55),0,1); l=clamp(l,0.34,0.62);   // 너무 옅은 스킬색도 색이 읽히게
  // 단색 금지: 색상환을 크게 이동하는 다색 팔레트 (예: 파랑->시안->보라, 주황->노랑->붉은자홍, 청록->파랑->보라, 초록->민트->금색)
  const warm = h < 75 || h > 330;                 // 따뜻한 색은 노랑/붉은자홍 쪽으로, 차가운 색은 보라 쪽으로 이동
  const dirH = warm ? -1 : 1;
  const pal={
    deep:  hslHex(h - dirH*18, clamp(sat*1.08,0,1), Math.max(0.09,l*0.40)),
    main:  hslHex(h, sat, l),
    light: hslHex(h + dirH*16, clamp(sat*0.96,0,1), Math.min(0.72,l+0.19)),
    core:  hslHex(h + dirH*30, clamp(sat*0.88,0,1), Math.min(0.82,l+0.32)),
    alt:   hslHex(h + dirH*58, clamp(sat,0,1), Math.min(0.66,l+0.10)),   // 두 번째 색 (그라데이션 중간/끝)
    accent:hslHex(h + dirH*96, clamp(sat,0,1), Math.min(0.64,l+0.06)),  // 대비색 포인트
    gold:  '#ffd76a',
  };
  _fxPalCache[color]=pal; return pal;
}

/* ================= HQ 그래픽 (시안 톤 스프라이트/배경) ================= */
const HQ_SRC = {
  'sheet-swordsman':'assets/hq/sheet-swordsman.webp','sheet-spearman':'assets/hq/sheet-spearman.webp','sheet-mage':'assets/hq/sheet-mage.webp','sheet-healer':'assets/hq/sheet-healer.webp','sheet-gunner':'assets/hq/sheet-gunner.webp','sheet-fighter':'assets/hq/sheet-fighter.webp',
  'mob-slime':'assets/hq/mob-slime.webp','mob-goblin':'assets/hq/mob-goblin.webp','mob-wolf':'assets/hq/mob-wolf.webp',
  'mob-bat':'assets/hq/mob-bat.webp','mob-treant':'assets/hq/mob-treant.webp','mob-crystalgolem':'assets/hq/mob-crystalgolem.webp','mob-magmaimp':'assets/hq/mob-magmaimp.webp','mob-yeti':'assets/hq/mob-yeti.webp','mob-mummy':'assets/hq/mob-mummy.webp','mob-octopus':'assets/hq/mob-octopus.webp','mob-harpy':'assets/hq/mob-harpy.webp','mob-demonimp':'assets/hq/mob-demonimp.webp','mob-skeleton':'assets/hq/mob-skeleton.webp','mob-cultist':'assets/hq/mob-cultist.webp','mob-wraith':'assets/hq/mob-cultist.webp','mob-brute':'assets/hq/mob-brute.webp',
  'bg-forest':'assets/hq/bg-forest.webp','bg-cave':'assets/hq/bg-cave.webp','bg-volcano':'assets/hq/bg-volcano.webp','bg-snow':'assets/hq/bg-snow.webp',
  'bg-desert':'assets/hq/bg-desert.webp','bg-deepsea':'assets/hq/bg-deepsea.webp','bg-sky':'assets/hq/bg-sky.webp','bg-demon':'assets/hq/bg-demon.webp',
  'icon-slash':'assets/hq/icon-slash.png','icon-dash':'assets/hq/icon-dash.png','icon-fire':'assets/hq/icon-fire.png',
  'icon-bolt':'assets/hq/icon-bolt.png','icon-void':'assets/hq/icon-void.png','icon-ult':'assets/hq/icon-ult.png',
  'icon-heal':'assets/hq/icon-heal.png','icon-meteor':'assets/hq/icon-meteor.png','icon-gun':'assets/hq/icon-gun.png','icon-potion':'assets/hq/icon-potion.png','icon-mana':'assets/hq/icon-mana.png',
  /* 2단계: 격투가 기본 공격 버튼 전용 주먹/건틀릿 아이콘 */
  'icon-fist':'assets/hq/icon-fist.png',
  /* 1.5단계 신규 스킬 아이콘 15종 (5직업 × 3스킬) — 단독 실행본은 window.__EW_HQ_EXTRA 로 주입 */
  'sk-swordsman-1':'assets/hq/sk-swordsman-1.webp','sk-swordsman-2':'assets/hq/sk-swordsman-2.webp','sk-swordsman-3':'assets/hq/sk-swordsman-3.webp',
  'sk-spearman-1':'assets/hq/sk-spearman-1.webp','sk-spearman-2':'assets/hq/sk-spearman-2.webp','sk-spearman-3':'assets/hq/sk-spearman-3.webp',
  'sk-mage-1':'assets/hq/sk-mage-1.webp','sk-mage-2':'assets/hq/sk-mage-2.webp','sk-mage-3':'assets/hq/sk-mage-3.webp',
  'sk-healer-1':'assets/hq/sk-healer-1.webp','sk-healer-2':'assets/hq/sk-healer-2.webp','sk-healer-3':'assets/hq/sk-healer-3.webp',
  'sk-gunner-1':'assets/hq/sk-gunner-1.webp','sk-gunner-2':'assets/hq/sk-gunner-2.webp','sk-gunner-3':'assets/hq/sk-gunner-3.webp',
  /* 1.6A 신규 직업 격투가 스킬 아이콘 3종 */
  'sk-fighter-1':'assets/hq/sk-fighter-1.webp','sk-fighter-2':'assets/hq/sk-fighter-2.webp','sk-fighter-3':'assets/hq/sk-fighter-3.webp',
  'fx-ice':'assets/hq/fx-ice.webp','fx-meteor':'assets/hq/fx-meteor.webp',
  'fx-moon':'assets/hq/fx-moon.webp','fx-holy':'assets/hq/fx-holy.webp','fx-orb':'assets/hq/fx-orb.webp',
  'fx-lightning':'assets/hq/fx-lightning.webp','fx-flame':'assets/hq/fx-flame.webp','fx-dove':'assets/hq/fx-dove.webp','fx-muzzle':'assets/hq/fx-muzzle.webp',
  'fx-spear':'assets/hq/fx-spear.webp','fx-sword':'assets/hq/fx-sword.webp','fx-bomb':'assets/hq/fx-bomb.webp',
  'weapon-swordsman':'assets/hq/weapon-swordsman.webp','weapon-spearman':'assets/hq/weapon-spearman.webp',
  'weapon-mage':'assets/hq/weapon-mage.webp','weapon-healer':'assets/hq/weapon-healer.webp','weapon-gunner':'assets/hq/weapon-gunner.webp','weapon-fighter':'assets/hq/weapon-fighter.webp',
  'prop-forest-tree':'assets/hq/prop-forest-tree.webp','prop-forest-arch':'assets/hq/prop-forest-arch.webp',
  'prop-cave-stalactite':'assets/hq/prop-cave-stalactite.webp','prop-cave-crystal':'assets/hq/prop-cave-crystal.webp',
  'prop-volcano-rock':'assets/hq/prop-volcano-rock.webp','prop-volcano-spire':'assets/hq/prop-volcano-spire.webp',
  'prop-snow-pine':'assets/hq/prop-snow-pine.webp','prop-snow-ice':'assets/hq/prop-snow-ice.webp',
  'prop-desert-obelisk':'assets/hq/prop-desert-obelisk.webp','prop-desert-pillar':'assets/hq/prop-desert-pillar.webp',
  'prop-deepsea-coral':'assets/hq/prop-deepsea-coral.webp','prop-deepsea-shell':'assets/hq/prop-deepsea-shell.webp',
  'prop-sky-island':'assets/hq/prop-sky-island.webp','prop-sky-ship':'assets/hq/prop-sky-ship.webp',
  'prop-demon-tower':'assets/hq/prop-demon-tower.webp','prop-demon-throne':'assets/hq/prop-demon-throne.webp',
  'thumb-forest':'assets/hq/thumb-forest.jpg','thumb-cave':'assets/hq/thumb-cave.jpg','thumb-volcano':'assets/hq/thumb-volcano.jpg',
  'thumb-snow':'assets/hq/thumb-snow.jpg','stage-map-bg':'assets/hq/stage-map-bg.jpg','mockup-job-bg':'assets/hq/mockup-job-bg.jpg',
};
const HQ_IMG = {};
Object.entries(HQ_SRC).forEach(([k,src])=>{ const im=new Image(); im.src=src; HQ_IMG[k]=im; });
/* 1.5단계: 단독 실행본(__EW_HQ_EXTRA)에 주입된 추가 에셋(신규 스킬 아이콘)도 같은 방식으로 로드 */
Object.entries(window.__EW_HQ_EXTRA || {}).forEach(([k,src])=>{ if (HQ_IMG[k]) return; const im=new Image(); im.src=src; HQ_IMG[k]=im; });
function hqImg(key){ const im=HQ_IMG[key]; return (im && im.complete && im.naturalWidth>0) ? im : null; }
/* 배경 필터(brightness/saturate/contrast)를 매 프레임 전체화면에 거는 건 폰에서 가장 비싼 연산 중 하나라,
   던전별로 한 번만 오프스크린에 구워 캐시하고 매 프레임은 필터 없이 그린다. */
const _bgCache={};
function filteredBg(key, filter){
  const im=hqImg(key); if(!im) return null;
  const ck=key+'|'+filter;
  if(_bgCache[ck]) return _bgCache[ck];
  // 1.55: 배경이 1152x648 로 고해상도화 → 필터 캐시 캔버스 메모리 상한(최근 4장만 유지)
  const keys=Object.keys(_bgCache); if(keys.length>=4) keys.forEach(k=>{ delete _bgCache[k]; });
  const c=document.createElement('canvas'); c.width=im.naturalWidth; c.height=im.naturalHeight;
  const g=c.getContext('2d'); g.filter=filter; g.drawImage(im,0,0);
  _bgCache[ck]=c; return c;
}
function hqSrc(key){ return HQ_SRC[key] || (window.__EW_HQ_EXTRA && window.__EW_HQ_EXTRA[key]) || ''; }
/* 고퀄리티 소재 에셋(얼음/운석/화염구/창/검/폭탄/성십자/마법구) 그리기.
   anchorY: 0.5=중심, 1=바닥 기준 */
function drawFxImg(key, cx, cy, w, h, rot = 0, alpha = 1, anchorY = 0.5) {
  const im = hqImg(key); if (!im) return false;
  ctx.save(); ctx.translate(cx, cy); if (rot) ctx.rotate(rot);
  ctx.globalAlpha = alpha;   // 소재별 투명도는 호출부 규칙표대로 (얼음=반투명, 운석/화염구/창/폭탄=불투명)
  ctx.drawImage(im, -w / 2, -h * anchorY, w, h);
  ctx.restore(); return true;
}

/* ================= 1.55단계 신규 VFX 스프라이트 시트 (검사 천검폭풍 · 마법사 유성우) =================
   images CLI 로 제작한 고디테일 일러스트 프레임(순수 검은 배경)을 가로 스트립 WebP 아틀라스로 패킹.
   검은 배경 = 가산(lighter)/스크린(screen) 합성에서 배경에 영향을 주지 않으므로 알파 없이 그대로 더한다.
   단독 실행본은 window.__EW_VFX_EMBED[key] 로 주입, src 빌드는 assets/vfx/<key>.webp 로드. */
const VFX_SHEETS = {
  sw_aura:   { file: 'assets/vfx/sw_aura.webp',   cols: 4, frames: 4, blend: 'lighter' },
  sw_slash:  { file: 'assets/vfx/sw_slash.webp',  cols: 4, frames: 4, blend: 'lighter' },
  sw_final:  { file: 'assets/vfx/sw_final.webp',  cols: 5, frames: 5, blend: 'lighter' },
  mt_impact: { file: 'assets/vfx/mt_impact.webp', cols: 5, frames: 5, blend: 'lighter' },
  mt_crater: { file: 'assets/vfx/mt_crater.webp', cols: 3, frames: 3, blend: 'screen'  },
  /* 1.6A 격투가 전용 VFX 시트 4종 (황금 충격 섬광 · 투기 flame vortex · 홍련 폭발 · 대지 파쇄) */
  fb_hit:    { file: 'assets/vfx/fb_hit.webp',    cols: 4, frames: 4, blend: 'lighter' },
  fb_aura:   { file: 'assets/vfx/fb_aura.webp',   cols: 4, frames: 4, blend: 'lighter' },
  fb_lotus:  { file: 'assets/vfx/fb_lotus.webp',  cols: 5, frames: 5, blend: 'lighter' },
  fb_quake:  { file: 'assets/vfx/fb_quake.webp',  cols: 3, frames: 3, blend: 'lighter' },
  /* 1.6B 5직업 스킬 VFX 시트 17종 (검사 2 · 창술사 4 · 마법사 3 · 힐러 4 · 거너 4) — 콘셉트별 일러스트 프레임 가로 스트립 */
  sw_moon:   { file: 'assets/vfx/sw_moon.webp',   cols: 4, frames: 4, blend: 'lighter' },
  sw_quake:  { file: 'assets/vfx/sw_quake.webp',  cols: 4, frames: 4, blend: 'lighter' },
  sp_thrust: { file: 'assets/vfx/sp_thrust.webp', cols: 4, frames: 4, blend: 'lighter' },
  sp_vortex: { file: 'assets/vfx/sp_vortex.webp', cols: 4, frames: 4, blend: 'lighter' },
  sp_rain:   { file: 'assets/vfx/sp_rain.webp',   cols: 3, frames: 3, blend: 'lighter' },
  sp_final:  { file: 'assets/vfx/sp_final.webp',  cols: 5, frames: 5, blend: 'lighter' },
  mg_cast:   { file: 'assets/vfx/mg_cast.webp',   cols: 3, frames: 3, blend: 'lighter' },
  mg_fire:   { file: 'assets/vfx/mg_fire.webp',   cols: 4, frames: 4, blend: 'lighter' },
  mg_frost:  { file: 'assets/vfx/mg_frost.webp',  cols: 4, frames: 4, blend: 'lighter' },
  hl_strike: { file: 'assets/vfx/hl_strike.webp', cols: 4, frames: 4, blend: 'lighter' },
  hl_heal:   { file: 'assets/vfx/hl_heal.webp',   cols: 4, frames: 4, blend: 'lighter' },
  hl_judge:  { file: 'assets/vfx/hl_judge.webp',  cols: 5, frames: 5, blend: 'lighter' },
  hl_bolt:   { file: 'assets/vfx/hl_bolt.webp',   cols: 3, frames: 3, blend: 'lighter' },
  gn_rail:   { file: 'assets/vfx/gn_rail.webp',   cols: 4, frames: 4, blend: 'lighter' },
  gn_flame:  { file: 'assets/vfx/gn_flame.webp',  cols: 4, frames: 4, blend: 'lighter' },
  gn_bomb:   { file: 'assets/vfx/gn_bomb.webp',   cols: 5, frames: 5, blend: 'lighter' },
  gn_smoke:  { file: 'assets/vfx/gn_smoke.webp',  cols: 3, frames: 3, blend: 'lighter' },
};
const VFX_IMG = {}, VFX_STATE = {};
Object.keys(VFX_SHEETS).forEach(key => {
  const def = VFX_SHEETS[key], im = new Image();
  VFX_STATE[key] = { status: 'loading', w: 0, h: 0 };
  im.onload = () => { const st = VFX_STATE[key]; st.status = 'ok'; st.w = im.naturalWidth; st.h = im.naturalHeight; };
  im.onerror = () => { VFX_STATE[key].status = 'error'; };
  im.src = (window.__EW_VFX_EMBED && window.__EW_VFX_EMBED[key]) || def.file;
  VFX_IMG[key] = im;
});
function vfxImg(key) { const im = VFX_IMG[key]; return (im && im.complete && im.naturalWidth > 0) ? im : null; }
function vfxReady(key) { return !!vfxImg(key); }
/* VFX 시트 1프레임 그리기. u=0..1 진행률 → cols 중 한 프레임. anchorY: 0.5=중심, 1=하단(지면) 기준.
   blend: 'lighter'(가산 글로우) | 'screen'(지면 데칼) — 시트별 기본값은 def.blend. */
function drawVfxSheet(key, cx, cy, w, h, u, alpha = 1, rot = 0, anchorY = 0.5, blend = null) {
  const im = vfxImg(key); if (!im) return false;
  const def = VFX_SHEETS[key], n = def.frames;
  const fi = Math.max(0, Math.min(n - 1, Math.floor(clamp(u, 0, 0.9999) * n)));
  const fw = im.naturalWidth / def.cols, fh = im.naturalHeight;
  const a = clamp(alpha, 0, 1); if (a <= 0.004) return true;
  ctx.save(); ctx.translate(cx, cy); if (rot) ctx.rotate(rot);
  ctx.globalCompositeOperation = blend || def.blend || 'lighter';
  ctx.globalAlpha *= a;
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(im, fi * fw, 0, fw, fh, -w / 2, -h * anchorY, w, h);
  ctx.restore(); return true;
}

/* 실제 쥐고 있는 무기 이미지: 영웅 스프라이트에서 오려낸 무기(파란 대검/은창/파란 구슬 지팡이/
   황금 성물 지팡이/쌍권총)를 그대로 쓴다. 세모/네모/짝대기 도형으로 무기를 그리지 않는다.
   grip=손잡이 위치(비율), tip=무기 끝(비율). len=손잡이~끝 길이, ang=끝이 향할 각도. */
const WEAPON_FX = {
  swordsman: { grip: [0.26, 0.29], tip: [0.99, 0.95] },
  spearman:  { grip: [0.49, 0.52], tip: [0.56, 0.01] },
  mage:      { grip: [0.39, 0.67], tip: [0.51, 0.18] },
  healer:    { grip: [0.41, 0.84], tip: [0.51, 0.19] },
  gunner:    { grip: [0.20, 0.58], tip: [0.99, 0.42] },
  fighter:   { grip: [0.14, 0.56], tip: [0.90, 0.42] },
};
const WEAPON_LEN = { swordsman: 78, spearman: 108, mage: 88, healer: 84, gunner: 56, fighter: 62 };
function drawWeapon(jobId, cx, cy, len, ang, alpha = 1, glow = null) {
  const im = hqImg('weapon-' + jobId), meta = WEAPON_FX[jobId];
  if (!im || !meta) return false;
  const W = im.naturalWidth, H = im.naturalHeight;
  const dx = (meta.tip[0] - meta.grip[0]) * W, dy = (meta.tip[1] - meta.grip[1]) * H;
  const dist = Math.hypot(dx, dy) || 1, baseAng = Math.atan2(dy, dx), sc = len / dist;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang - baseAng); ctx.scale(sc, sc);
  ctx.globalAlpha = alpha;
  // 무기 이미지 자체만 보여준다: 색상 글로우/그림자 없음 (glow 인자는 호환용으로 무시)
  ctx.drawImage(im, -meta.grip[0] * W, -meta.grip[1] * H, W, H);
  ctx.restore(); return true;
}


/* 거너 총알 이미지: 도형 캡슐이 아니라 실제 탄두/펠릿/포탄 형태를 고해상도 스프라이트로 렌더링.
   기본공격=FMJ 탄두, 관통탄=철갑탄(강철 침투체+구리 구동대), 산탄=구리 도금 벅샷+와드 조각,
   융단 폭격=신관·구리 구동대·꼬리날개가 있는 박격포탄. 전부 오른쪽을 향한다. */
const bulletSpriteCache = {};
function bulletSprite(kind) {
  if (bulletSpriteCache[kind]) return bulletSpriteCache[kind];
  const dims = { basic:[192,64], pierce:[256,64], shotgun:[128,128], shell:[256,96] }[kind] || [192,64];
  const c = document.createElement('canvas'); c.width = dims[0]; c.height = dims[1];
  const g = c.getContext('2d'); g.lineJoin = 'round'; g.lineCap = 'round';
  const metal = (x0,y0,x1,y1,stops)=>{ const gr=g.createLinearGradient(x0,y0,x1,y1);
    stops.forEach(([o,col])=>gr.addColorStop(o,col)); return gr; };
  const copper = (top,bot)=>metal(0,top,0,bot,[[0,'#5a2410'],[0.16,'#a65324'],[0.34,'#e99a55'],[0.47,'#ffd9a3'],[0.58,'#c87535'],[0.78,'#7c3a18'],[1,'#381708']]);
  const steel = (top,bot)=>metal(0,top,0,bot,[[0,'#20242c'],[0.18,'#596372'],[0.36,'#c8d2de'],[0.48,'#f4f8fc'],[0.60,'#8d9aa9'],[0.82,'#3c4450'],[1,'#14181f']]);
  const brass = (top,bot)=>metal(0,top,0,bot,[[0,'#4d3208'],[0.18,'#9a6a1d'],[0.38,'#e8bc62'],[0.5,'#fff0b0'],[0.64,'#c39236'],[0.85,'#6d4a12'],[1,'#2c1c05']]);
  const shine=(x,y,w,h,a=0.75)=>{ g.save(); g.globalAlpha=a; g.fillStyle='#fff8e8';
    g.beginPath(); g.ellipse(x,y,w,h,-0.08,0,7); g.fill(); g.restore(); };
  const groove=(x,top,bot,w=5,col='rgba(45,18,6,.72)')=>{ g.fillStyle=col; g.fillRect(x,top,w,bot-top);
    g.fillStyle='rgba(255,220,170,.55)'; g.fillRect(x+w,top,2,bot-top); };
  if (kind === 'basic') {
    // FMJ: 둥근 오자이브 탄두, 구리 재킷, 캐널루어 홈, 납 밑면
    g.beginPath(); g.moveTo(18,14); g.lineTo(104,14);
    g.bezierCurveTo(142,15,168,24,184,32); g.bezierCurveTo(168,40,142,49,104,50);
    g.lineTo(18,50); g.quadraticCurveTo(10,32,18,14); g.closePath();
    g.fillStyle=copper(12,52); g.fill(); g.strokeStyle='rgba(43,17,5,.9)'; g.lineWidth=2; g.stroke();
    g.save(); g.clip();
    g.fillStyle='rgba(255,255,255,.20)'; g.fillRect(18,18,150,5);
    g.fillStyle='rgba(0,0,0,.22)'; g.fillRect(18,43,150,7);
    for(let i=0;i<7;i++){ g.strokeStyle='rgba(70,30,10,.28)'; g.lineWidth=2;
      g.beginPath(); g.moveTo(34+i*15,51); g.lineTo(48+i*15,13); g.stroke(); } // 강선 자국
    g.restore();
    groove(38,14,50,6); groove(52,14,50,4);
    g.fillStyle=metal(0,16,0,48,[[0,'#777d86'],[.45,'#d7dce2'],[1,'#3d434c']]);
    g.beginPath(); g.ellipse(17,32,7,17,0,0,7); g.fill();
    shine(112,21,42,4,0.8); shine(154,27,18,2.6,0.65);
  } else if (kind === 'pierce') {
    // 철갑탄: 길고 가는 강철 침투체 + 검은 몸통 + 구리 구동대 + 보트테일/예광 밑면
    g.beginPath(); g.moveTo(34,20); g.lineTo(150,20);
    g.bezierCurveTo(196,21,228,26,248,32); g.bezierCurveTo(228,38,196,43,150,44);
    g.lineTo(34,44); g.lineTo(18,38); g.lineTo(18,26); g.closePath();
    g.fillStyle=metal(0,18,0,46,[[0,'#11151c'],[.2,'#39424f'],[.42,'#aeb9c6'],[.52,'#eef4fa'],[.64,'#667384'],[.85,'#252c36'],[1,'#090c11']]);
    g.fill(); g.strokeStyle='rgba(5,8,12,.95)'; g.lineWidth=2; g.stroke();
    g.save(); g.clip();
    g.fillStyle=copper(19,45); g.fillRect(58,19,34,26);       // 구리 구동대
    g.fillStyle=brass(19,45); g.fillRect(96,19,10,26);
    for(let i=0;i<5;i++) groove(62+i*6,19,45,2.4,'rgba(58,24,7,.65)');
    g.fillStyle='rgba(255,255,255,.24)'; g.fillRect(20,23,220,4);
    g.fillStyle='rgba(0,0,0,.30)'; g.fillRect(20,39,220,6);
    g.restore();
    groove(112,20,44,4,'rgba(10,14,20,.8)');
    g.fillStyle='#ff7a2b'; g.beginPath(); g.ellipse(19,32,5,9,0,0,7); g.fill(); // 예광제
    g.fillStyle='#ffd76a'; g.beginPath(); g.ellipse(19,32,2.4,5,0,0,7); g.fill();
    shine(178,25,46,3.2,0.85); shine(72,24,15,3,0.7);
  } else if (kind === 'shotgun') {
    // 산탄: 구리 도금 벅샷 펠릿(움푹한 질감) + 뒤로 벌어진 플라스틱 와드 조각
    g.fillStyle=metal(0,34,0,94,[[0,'#e8e2d2'],[.5,'#fffaf0'],[1,'#9b927e']]);
    [[18,38,52,58],[14,64,50,64],[20,90,52,70]].forEach(([x1,y1,x2,y2])=>{
      g.beginPath(); g.moveTo(x1,y1); g.lineTo(x2,y2); g.lineTo(x2+8,y2+7); g.lineTo(x1+8,y1+13); g.closePath(); g.fill();
      g.strokeStyle='rgba(90,80,60,.55)'; g.lineWidth=2; g.stroke(); });
    const rg=g.createRadialGradient(66,42,5,78,64,43);
    rg.addColorStop(0,'#fff0cf'); rg.addColorStop(.24,'#f2b06d'); rg.addColorStop(.52,'#c87535');
    rg.addColorStop(.78,'#7c3a18'); rg.addColorStop(1,'#331407');
    g.fillStyle=rg; g.beginPath(); g.arc(78,64,40,0,7); g.fill();
    g.strokeStyle='rgba(43,17,5,.9)'; g.lineWidth=2.5; g.stroke();
    g.save(); g.beginPath(); g.arc(78,64,39,0,7); g.clip();
    for(let i=0;i<26;i++){ const a=i*2.399, rr=8+(i%6)*5.4, x=78+Math.cos(a)*rr, y=64+Math.sin(a)*rr*0.92;
      g.fillStyle='rgba(58,24,7,.34)'; g.beginPath(); g.ellipse(x,y,4.6,3.2,a,0,7); g.fill();
      g.fillStyle='rgba(255,226,180,.42)'; g.beginPath(); g.ellipse(x-1.4,y-1.6,2.5,1.5,a,0,7); g.fill(); }
    g.fillStyle='rgba(0,0,0,.24)'; g.beginPath(); g.ellipse(88,92,34,16,0,0,7); g.fill();
    g.restore(); shine(61,43,15,8,0.9); shine(52,55,6,4,0.65);
  } else { // shell: 융단 폭격 박격포탄
    // 꼬리날개
    g.fillStyle=metal(0,18,0,78,[[0,'#2e3328'],[.45,'#77806a'],[1,'#20241c']]);
    [[8,20,48,42],[8,76,48,54],[4,40,46,45],[4,56,46,51]].forEach(([x1,y1,x2,y2])=>{
      g.beginPath(); g.moveTo(x1,y1); g.lineTo(x2,y2); g.lineTo(x2+10,y2+4); g.lineTo(x1+12,y1+8); g.closePath(); g.fill();
      g.strokeStyle='rgba(12,16,10,.8)'; g.lineWidth=2; g.stroke(); });
    // 몸통: 올리브 강철 + 황색 각인 + 구리 구동대
    g.beginPath(); g.moveTo(42,30); g.lineTo(158,24);
    g.bezierCurveTo(196,26,220,34,232,48); g.bezierCurveTo(220,62,196,70,158,72);
    g.lineTo(42,66); g.quadraticCurveTo(32,48,42,30); g.closePath();
    g.fillStyle=metal(0,22,0,74,[[0,'#23281e'],[.18,'#4c563e'],[.38,'#96a37c'],[.5,'#d5ddba'],[.63,'#74805e'],[.84,'#39412f'],[1,'#171b13']]);
    g.fill(); g.strokeStyle='rgba(10,14,8,.95)'; g.lineWidth=2.5; g.stroke();
    g.save(); g.clip();
    g.fillStyle=copper(23,73); g.fillRect(76,23,20,50);
    for(let i=0;i<4;i++) groove(79+i*5,23,73,2.2,'rgba(58,24,7,.65)');
    g.fillStyle='rgba(255,255,255,.20)'; g.fillRect(42,31,180,6);
    g.fillStyle='rgba(0,0,0,.26)'; g.fillRect(42,62,180,10);
    g.fillStyle='#f2c94c'; g.font='900 17px sans-serif'; g.textAlign='center';
    g.fillText('HE 81',132,55);
    g.fillRect(108,60,48,3);
    g.restore();
    // 신관: 황동 캡 + 강철 팁
    g.fillStyle=brass(34,62); g.beginPath(); g.moveTo(214,35); g.lineTo(238,42); g.lineTo(246,48);
    g.lineTo(238,54); g.lineTo(214,61); g.closePath(); g.fill(); g.stroke();
    g.fillStyle=steel(42,54); g.beginPath(); g.moveTo(238,42); g.lineTo(254,48); g.lineTo(238,54); g.closePath(); g.fill();
    groove(222,36,60,4,'rgba(60,40,8,.7)');
    shine(150,34,48,4.5,0.72);
  }
  bulletSpriteCache[kind]=c; return c;
}
function drawBullet(kind, cx, cy, len, ang, alpha=1) {
  const im=bulletSprite(kind); if(!im) return false;
  const h=len*im.height/im.width;
  ctx.save(); ctx.translate(cx,cy); ctx.rotate(ang); ctx.globalAlpha=alpha;
  ctx.drawImage(im,-len/2,-h/2,len,h); ctx.restore(); return true;   // shadowBlur는 총알마다 비싸서 제거(탄두 자체 음영으로 충분)
}

const spriteCache = {};
function getEnemySprite(type, color) {
  const k = type + color;
  if (!spriteCache[k]) spriteCache[k] = enemySprite(type, color);
  return spriteCache[k];
}
/* 아이템 썸네일: 종류(검/창/지팡이/…)마다 다른 모습, 등급마다 색·보석·글로우 다르게 */
const RARITY_COLS = ['#cfcfcf', '#7ae07a', '#5cb8ff', '#c77aff', '#ffb84d'];
function itemKind(it) {
  if (!it) return '검';
  if (it.slot === 'potion') return '포션';
  if (it.slot === 'material') return '소재-' + (it.matId || 'ore');
  if (it.slot === 'coin') return '코인';
  if (it.slot === 'exp') return '경험치구슬';
  if (it.slot === 'buff') return '버프-' + (it.buffType || 'atk');
  const names = [...(ITEM_SLOTS[it.slot]?.names || [])].sort((a, b) => b.length - a.length);
  return names.find(n => (it.name || '').endsWith(n)) || names[0] || '검';
}
const thumbCache = {};
function itemThumb(it) {
  const kind = itemKind(it), rarity = it ? it.rarity : 0;
  const set = it && it.setId !== undefined && typeof ITEM_SETS !== 'undefined' ? ITEM_SETS[it.setId] : null;
  const weaponJob = { '검':'swordsman', '단검':'swordsman', '창':'spearman', '지팡이':'mage', '둔기':'healer', '총':'gunner', '건틀릿':'fighter' }[kind];
  const weaponImg = weaponJob ? hqImg('weapon-' + weaponJob) : null;
  const key = kind + '|' + rarity + '|' + (set ? set.id : '-') + '|' + (weaponJob ? (weaponImg ? 'img' : 'wait') : 'draw');
  if (thumbCache[key]) return thumbCache[key];
  const S = 224, c = document.createElement('canvas'); c.width = S; c.height = S;
  const g = c.getContext('2d'); g.scale(4, 4);   // 56 좌표계를 4배 해상도로 렌더링
  const col = RARITY_COLS[rarity], setCol = set ? set.color : col;
  const dark = shade(col === '#cfcfcf' ? '#9a9a9a' : col, -55), lite = shade(col === '#cfcfcf' ? '#e8e8e8' : col, 45);
  const bg = g.createRadialGradient(28, 23, 3, 28, 28, 31);
  bg.addColorStop(0, setCol + '66'); bg.addColorStop(.55, col + '2e'); bg.addColorStop(1, 'rgba(8,6,24,0)');
  g.fillStyle = bg; g.fillRect(0, 0, 56, 56);
  // 등급 프레임: 희귀 이상 모서리 장식, 영웅/전설 이중 링
  if (rarity >= 2) {
    g.strokeStyle = col; g.lineWidth = rarity >= 4 ? 1.7 : 1.2;
    g.beginPath(); g.arc(28, 27, 24.5, 0, 7); g.stroke();
    if (rarity >= 3) { g.strokeStyle = '#ffd76a'; g.lineWidth = .8; g.beginPath(); g.arc(28, 27, 22.6, 0, 7); g.stroke(); }
    g.fillStyle = '#fff2b8';
    [[28,2.5],[28,51.5],[3.5,27],[52.5,27]].forEach(([x,y])=>{ g.beginPath(); g.moveTo(x,y-2.2); g.lineTo(x+1.6,y); g.lineTo(x,y+2.2); g.lineTo(x-1.6,y); g.closePath(); g.fill(); });
  }
  if (rarity >= 3) { g.shadowColor = col; g.shadowBlur = rarity === 4 ? 5 : 3.5; }
  g.lineJoin = 'round'; g.lineCap = 'round';
  const poly = pts => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); };
  const blade = (x1, y1, x2, y2, w) => {
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), nx = -dy / L * w, ny = dx / L * w;
    const bgd = g.createLinearGradient(x1, y1, x2, y2);
    bgd.addColorStop(0, '#77879f'); bgd.addColorStop(.32, '#f4f8fc'); bgd.addColorStop(.62, '#aebdd2'); bgd.addColorStop(.84, col); bgd.addColorStop(1, '#ffd76a');
    poly([[x1 + nx, y1 + ny], [x2, y2], [x1 - nx, y1 - ny]]); g.fillStyle = bgd; g.fill();
    poly([[x1, y1], [x2, y2], [x1 - nx, y1 - ny]]); g.fillStyle = 'rgba(55,70,100,.48)'; g.fill();
    g.strokeStyle = 'rgba(15,20,36,.72)'; g.lineWidth = .65; g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.82)'; g.lineWidth = .55; g.beginPath(); g.moveTo(x1 + nx*.45, y1 + ny*.45); g.lineTo(x2, y2); g.stroke();
  };
  const grip = (x1, y1, x2, y2) => {
    g.strokeStyle = '#3a2412'; g.lineWidth = 5; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    g.strokeStyle = '#8a5a2b'; g.lineWidth = 3.2; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    g.strokeStyle = '#ffd76a'; g.lineWidth = .8;
    for (let i=1;i<4;i++){ const x=x1+(x2-x1)*i/4, y=y1+(y2-y1)*i/4; g.beginPath(); g.moveTo(x-1.6,y-1.6); g.lineTo(x+1.6,y+1.6); g.stroke(); }
  };
  const gem = (x, y, r, c1 = col) => {
    poly([[x, y - r], [x + r * .8, y], [x, y + r], [x - r * .8, y]]);
    const gg2 = g.createRadialGradient(x - r*.35, y - r*.4, r*.08, x, y, r*1.25);
    gg2.addColorStop(0, '#ffffff'); gg2.addColorStop(.35, shade(c1 === '#cfcfcf' ? '#e8e8e8' : c1, 45));
    gg2.addColorStop(.72, c1); gg2.addColorStop(1, shade(c1 === '#cfcfcf' ? '#9a9a9a' : c1, -55));
    g.fillStyle = gg2; g.fill(); g.strokeStyle = 'rgba(255,248,220,.9)'; g.lineWidth = .55; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(x-r*.28,y-r*.34,Math.max(.55,r*.16),0,7); g.fill();
  };
  const metalFill = (x0,y0,x1,y1,base='#9fb2cc') => {
    const gr=g.createLinearGradient(x0,y0,x1,y1);
    gr.addColorStop(0,shade(base,-58)); gr.addColorStop(.28,shade(base,38)); gr.addColorStop(.52,'#f7fbff');
    gr.addColorStop(.74,shade(base,4)); gr.addColorStop(1,shade(base,-66)); return gr;
  };
  if (weaponImg) {
    // 실제 캐릭터가 쥔 무기 이미지를 그대로 썸네일로 사용
    const rot = { swordsman:-.08, spearman:.72, mage:.58, healer:.58, gunner:-.22, fighter:-.06 }[weaponJob] || 0;
    const box = kind === '단검' ? 39 : 47;
    const sc = Math.min(box / weaponImg.naturalWidth, box / weaponImg.naturalHeight);
    const dw = weaponImg.naturalWidth * sc, dh = weaponImg.naturalHeight * sc;
    g.save(); g.translate(28, 27); g.rotate(rot);
    g.shadowColor = 'rgba(0,0,0,.65)'; g.shadowBlur = 2.4; g.shadowOffsetY = 1.6;
    g.drawImage(weaponImg, -dw/2, -dh/2, dw, dh); g.restore();
    if (rarity >= 2) gem(45, 11, 3.4 + rarity * .35);
  } else switch (kind) {
    case '검': blade(20, 36, 45, 9, 4.6); grip(20, 36, 11, 45); g.strokeStyle = '#ffd76a'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(15, 30); g.lineTo(26, 41); g.stroke(); gem(10, 46, 3.4); break;
    case '단검': blade(24, 34, 43, 15, 3.6); grip(24, 34, 15, 43); g.strokeStyle = '#ffd76a'; g.lineWidth = 3; g.beginPath(); g.moveTo(20, 29); g.lineTo(29, 38); g.stroke(); break;
    case '창': g.strokeStyle = '#7a5230'; g.lineWidth = 3.6; g.beginPath(); g.moveTo(12, 46); g.lineTo(38, 18); g.stroke(); blade(38, 18, 49, 6, 3.4); g.fillStyle = col; poly([[34, 24], [27, 30], [36, 31]]); g.fill(); break;
    case '지팡이': g.strokeStyle = '#6b4423'; g.lineWidth = 4; g.beginPath(); g.moveTo(18, 48); g.lineTo(36, 16); g.stroke(); gem(39, 12, 8); g.strokeStyle = '#ffd76a'; g.lineWidth = 2; g.beginPath(); g.arc(39, 12, 10.5, 0, 7); g.stroke(); break;
    case '둔기': grip(14, 44, 30, 27); g.fillStyle = metalFill(27,8,47,30,dark); g.beginPath(); g.arc(37, 19, 10, 0, 7); g.fill(); g.strokeStyle='rgba(15,20,36,.6)'; g.lineWidth=.8; g.stroke(); gem(37, 19, 3.8); break;
    case '총': g.fillStyle = metalFill(10,18,46,38,'#596372'); poly([[10, 24], [42, 20], [46, 25], [30, 29], [32, 37], [24, 38], [20, 30], [10, 30]]); g.fill(); g.strokeStyle='rgba(10,12,20,.7)'; g.lineWidth=.8; g.stroke(); g.fillStyle = col; g.fillRect(38, 21.5, 7, 3); g.fillStyle = '#ffd76a'; g.fillRect(14, 25, 5, 4); break;
    case '도끼': grip(16, 47, 34, 15); g.fillStyle = metalFill(29,7,49,31,'#b8c6da'); poly([[30, 8], [48, 12], [46, 28], [33, 26]]); g.fill(); g.strokeStyle='rgba(15,20,36,.65)'; g.lineWidth=.8; g.stroke(); g.fillStyle = 'rgba(70,85,115,.5)'; poly([[33, 26], [46, 28], [40, 30], [32, 29]]); g.fill(); gem(35, 18, 3.4); break;
    case '활': g.strokeStyle = '#5e3c1a'; g.lineWidth = 4.4; g.beginPath(); g.arc(22, 28, 19, -1.15, 1.15); g.stroke(); g.strokeStyle = '#a8733c'; g.lineWidth = 2.4; g.beginPath(); g.arc(22, 28, 19, -1.15, 1.15); g.stroke(); g.strokeStyle = '#f3ead8'; g.lineWidth = .8; g.beginPath(); g.moveTo(29.5, 11.5); g.lineTo(29.5, 44.5); g.stroke(); g.strokeStyle = '#c9a86a'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(15, 28); g.lineTo(45, 28); g.stroke(); poly([[46, 28], [38, 24.5], [38, 31.5]]); g.fillStyle = metalFill(38,24,46,32,col); g.fill(); gem(29.5,28,2.6); break;
    case '갑옷': case '판금갑옷': {
      poly([[19, 11], [37, 11], [45, 19], [40, 24], [40, 45], [16, 45], [16, 24], [11, 19]]);
      g.fillStyle = metalFill(12,10,44,46, kind === '판금갑옷' ? '#aebdd2' : dark); g.fill();
      g.strokeStyle = '#ffd76a'; g.lineWidth = 1.25; g.stroke();
      g.fillStyle='rgba(255,255,255,.20)'; poly([[20,13],[27,13],[25,43],[18,43],[18,24],[14,20]]); g.fill();
      g.strokeStyle = 'rgba(25,32,52,.55)'; g.lineWidth = .9; [22, 30, 38].forEach(y => { g.beginPath(); g.moveTo(17, y); g.lineTo(39, y); g.stroke(); });
      g.strokeStyle = setCol; g.lineWidth = 1.5; g.beginPath(); g.moveTo(28,13); g.lineTo(28,43); g.stroke();
      gem(28, 26, 4.2, setCol); break; }
    case '로브': {
      const gr=g.createLinearGradient(14,8,44,47); gr.addColorStop(0,shade(dark,42)); gr.addColorStop(.45,dark); gr.addColorStop(1,shade(dark,-45));
      poly([[28, 7], [40, 15], [45, 47], [11, 47], [16, 15]]); g.fillStyle = gr; g.fill(); g.strokeStyle = col; g.lineWidth = 1.5; g.stroke();
      g.strokeStyle='rgba(255,255,255,.28)'; g.lineWidth=.8; [21,28,35].forEach(x=>{g.beginPath();g.moveTo(x,18);g.lineTo(x+(x-28)*.35,45);g.stroke();});
      g.strokeStyle = '#ffd76a'; g.lineWidth=1.6; g.beginPath(); g.moveTo(19, 31); g.lineTo(37, 31); g.stroke(); gem(28, 20, 3.8, setCol); break; }
    case '가죽옷': {
      const gr=g.createLinearGradient(15,10,42,46); gr.addColorStop(0,'#b87c3c'); gr.addColorStop(.5,'#8a5a2b'); gr.addColorStop(1,'#543314');
      poly([[19, 11], [37, 11], [44, 20], [39, 25], [39, 45], [17, 45], [17, 25], [12, 20]]); g.fillStyle = gr; g.fill(); g.strokeStyle = '#3a2412'; g.lineWidth = 1.2; g.stroke();
      g.strokeStyle='rgba(255,225,180,.5)'; g.lineWidth=.7; g.setLineDash([2,2]); g.beginPath(); g.moveTo(19,15); g.lineTo(37,15); g.lineTo(37,42); g.lineTo(19,42); g.closePath(); g.stroke(); g.setLineDash([]);
      g.strokeStyle = setCol; g.lineWidth = 2; g.beginPath(); g.moveTo(17, 34); g.lineTo(39, 34); g.stroke(); gem(28,26,3.2,setCol); break; }
    case '망토': {
      const gr=g.createLinearGradient(12,8,45,48); gr.addColorStop(0,shade(dark,48)); gr.addColorStop(.5,dark); gr.addColorStop(1,shade(dark,-52));
      poly([[20, 9], [36, 9], [47, 47], [34, 40], [28, 48], [22, 40], [9, 47]]); g.fillStyle = gr; g.fill(); g.strokeStyle = col; g.lineWidth = 1.4; g.stroke();
      g.strokeStyle='rgba(255,255,255,.25)'; g.lineWidth=.8; [21,28,35].forEach(x=>{g.beginPath();g.moveTo(x,13);g.lineTo(x+(x-28)*.7,43);g.stroke();});
      gem(28, 14, 3.8, setCol); break; }
    case '투구': {
      g.fillStyle = metalFill(13,12,43,44,'#aebdd2'); g.beginPath(); g.arc(28, 30, 15.5, Math.PI, 0); g.fill(); g.fillRect(12.5, 30, 31, 13);
      g.strokeStyle='rgba(15,20,36,.65)'; g.lineWidth=.9; g.strokeRect(12.5,30,31,13);
      g.fillStyle = '#101426'; g.fillRect(18, 32, 20, 4.5);
      g.fillStyle = setCol; for(let i=0;i<5;i++){ const x=19+i*4.5; poly([[x,15],[x+2,7],[x+4,15]]); g.fill(); }
      gem(28, 24, 3.6, setCol); break; }
    case '반지': g.strokeStyle = metalFill(15,20,41,47,'#c98a2b'); g.lineWidth = 5; g.beginPath(); g.arc(28, 34, 12, 0, 7); g.stroke(); g.strokeStyle='rgba(255,255,255,.65)'; g.lineWidth=1; g.beginPath(); g.arc(28,34,12,Math.PI*1.05,Math.PI*1.55); g.stroke(); gem(28, 15, 8.5, setCol); break;
    case '목걸이': g.strokeStyle = '#ffd76a'; g.lineWidth = 2; g.beginPath(); g.arc(28, 17, 15.5, .2, Math.PI - .2); g.stroke(); for(let i=0;i<7;i++){const a=.35+i*(Math.PI-.7)/6; gem(28+Math.cos(a)*15.5,17+Math.sin(a)*15.5,1.7,setCol);} gem(28, 39, 8.5, setCol); break;
    case '귀걸이': g.strokeStyle = '#ffd76a'; g.lineWidth = 2; g.beginPath(); g.arc(28, 15, 6, 0, 7); g.stroke(); g.beginPath(); g.moveTo(28, 21); g.lineTo(28, 29); g.stroke(); gem(28, 39, 8.5, setCol); gem(28,27,2.6); break;
    case '팔찌': g.strokeStyle = metalFill(13,12,43,44,col); g.lineWidth = 6.5; g.beginPath(); g.arc(28, 28, 14, 0, 7); g.stroke(); g.strokeStyle = '#ffd76a'; g.lineWidth = 1.4; g.beginPath(); g.arc(28, 28, 14, -.7, .7); g.stroke(); gem(42, 28, 4.4, setCol); gem(14,28,3); break;
    case '부적': { const gr=g.createLinearGradient(18,9,38,45); gr.addColorStop(0,'#fff8e8'); gr.addColorStop(1,'#e8d5ae'); poly([[20, 9], [36, 9], [38, 45], [28, 39], [18, 45]]); g.fillStyle = gr; g.fill(); g.strokeStyle = '#c0392b'; g.lineWidth = 1.6; g.stroke(); g.fillStyle = '#c0392b'; g.font = '700 15px serif'; g.textAlign = 'center'; g.fillText('福', 28, 30); gem(28,13,2.5,setCol); break; }
    case '소재-ore': case '소재-crystal': case '소재-core': {
      const mc = { '소재-ore':'#9ad4f2', '소재-crystal':'#c77aff', '소재-core':'#ffb84d' }[kind];
      // 바위 덩어리 위에 박힌 결정 (소재마다 색 다름)
      poly([[10,44],[16,30],[28,24],[42,30],[47,44]]); g.fillStyle = metalFill(10,24,47,45,'#6e7a92'); g.fill();
      g.strokeStyle='rgba(15,20,36,.65)'; g.lineWidth=.9; g.stroke();
      gem(28, 22, kind === '소재-core' ? 13 : 11, mc); gem(17, 33, 5.5, mc); gem(40, 34, 4.6, mc); break; }
    case '코인': {
      const cg=g.createRadialGradient(21,20,3,28,28,19);
      cg.addColorStop(0,'#fff3b0'); cg.addColorStop(.45,'#ffd76a'); cg.addColorStop(.8,'#c98a2b'); cg.addColorStop(1,'#8a5a12');
      g.fillStyle=cg; g.beginPath(); g.arc(28,28,17,0,7); g.fill();
      g.strokeStyle='#8a5a12'; g.lineWidth=2; g.stroke();
      g.strokeStyle='rgba(138,90,18,.75)'; g.lineWidth=1.2; g.beginPath(); g.arc(28,28,12.5,0,7); g.stroke();
      g.fillStyle='#8a5a12'; g.font='900 15px sans-serif'; g.textAlign='center'; g.fillText('G',28,33.5); break; }
    case '버프-atk': case '버프-def': case '버프-speed': {
      const bc = { '버프-atk':'#ff3b30', '버프-def':'#2f7bff', '버프-speed':'#ffd21f' }[kind];
      const bg3=g.createRadialGradient(21,19,2,28,28,19);
      bg3.addColorStop(0,'#ffffff'); bg3.addColorStop(.35,shade(bc,45)); bg3.addColorStop(.75,bc); bg3.addColorStop(1,shade(bc,-55));
      g.fillStyle=bg3; g.beginPath(); g.arc(28,28,16,0,7); g.fill();
      g.strokeStyle='#fff2b8'; g.lineWidth=1.6; g.stroke();
      g.fillStyle='#fff'; g.font='900 17px sans-serif'; g.textAlign='center';
      g.fillText(kind === '버프-atk' ? '⚔' : kind === '버프-def' ? '🛡' : '💨', 28, 34.5); break; }
    case '경험치구슬': {
      const eg=g.createRadialGradient(21,19,2,28,28,19);
      eg.addColorStop(0,'#ffffff'); eg.addColorStop(.3,'#b8f2ff'); eg.addColorStop(.68,'#38b6ff'); eg.addColorStop(1,'#1f4dd9');
      g.fillStyle=eg; g.beginPath(); g.arc(28,28,16,0,7); g.fill();
      g.strokeStyle='rgba(220,245,255,.9)'; g.lineWidth=1.2; g.stroke();
      g.fillStyle='rgba(255,255,255,.95)'; g.beginPath(); g.arc(21,20,4.2,0,7); g.fill();
      g.strokeStyle='rgba(255,255,255,.75)'; g.lineWidth=1.4; g.beginPath(); g.arc(28,28,20,-.6,1.5); g.stroke(); break; }
    default: {
      g.fillStyle = '#6b4423'; g.fillRect(23.5, 7, 9, 7);
      const glass=g.createLinearGradient(17,13,39,44); glass.addColorStop(0,'rgba(235,248,255,.95)'); glass.addColorStop(.45,'rgba(160,210,245,.72)'); glass.addColorStop(1,'rgba(90,140,205,.88)');
      poly([[24, 14], [32, 14], [39, 28], [39, 43], [17, 43], [17, 28]]); g.fillStyle = glass; g.fill(); g.strokeStyle='rgba(220,245,255,.9)'; g.lineWidth=.9; g.stroke();
      const liq=g.createLinearGradient(18,29,38,43); liq.addColorStop(0,'#ff7a8a'); liq.addColorStop(.55,'#e83a4d'); liq.addColorStop(1,'#8f1024');
      poly([[18.5, 30], [37.5, 30], [37.5, 42], [18.5, 42]]); g.fillStyle = liq; g.fill();
      g.fillStyle = 'rgba(255,255,255,.88)'; [[23,36,2.2],[31,39,1.5],[28,33.5,1.1]].forEach(([x,y,r])=>{g.beginPath();g.arc(x,y,r,0,7);g.fill();}); break; }
  }
  g.shadowBlur = 0; g.shadowOffsetY = 0;
  // 세트 문장 + 등급 보석
  if (set) { gem(9, 9, 4.6, setCol); g.strokeStyle='#fff2b8'; g.lineWidth=.8; g.beginPath(); g.arc(9,9,6,0,7); g.stroke(); }
  for (let i = 0; i < rarity; i++) gem(28 + (i - (rarity - 1) / 2) * 7, 52, 2.15);
  if (!weaponJob || weaponImg) thumbCache[key] = c;
  return c;
}
function itemIcon(slot, rarity) { return itemThumb({ slot, rarity, name: '' }); }

/* ================= 오디오 (v3.0.5: 실악기 MP3 SFX + WebAudio 합성 폴백) ================= */
/* 기존 합성 효과음 이름 → 실악기 MP3 SFX 슬롯(assets/audio/sfx/sfx_<slot>.mp3) 매핑.
   호출부(AudioSys.sfx('hit') 등)는 그대로 두고 여기서 슬롯으로 연결한다. */
const SFX_ALIAS = {
  click: 'ui_click', equip: 'ui_confirm', gate: 'ui_confirm', levelup: 'ui_confirm',
  pickup: 'coin_drop', rare: 'coin_drop', potion: 'coin_drop',
  swing: 'attack_swing', thrust: 'attack_swing', spin: 'attack_swing',
  hit: 'hit_light', shot: 'hit_light', shotgun: 'hit_light',
  crit: 'hit_heavy', slashBig: 'hit_heavy', earth: 'hit_heavy', meteor: 'hit_heavy', bomb: 'hit_heavy', rain: 'hit_heavy',
  magic: 'skill_cast', fire: 'skill_cast', ice: 'skill_cast', heal: 'skill_cast', holy: 'skill_cast', ult: 'skill_cast',
  dash: 'jump_dodge', hurt: 'player_hurt', die: 'enemy_ko', roar: 'boss_roar', clear: 'stage_clear',
};
const AudioSys = {
  ctx: null, muted: false, musicTimer: null, step: 0, nextTime: 0, bgm: null,
  useSynthSfx: false,        // v3.0.5: 합성 SFX 기본 OFF — 실악기 MP3 SFX 슬롯을 재생한다(합성 폴백은 명시적으로 켤 때만)
  _sfxPool: {}, activeSfx: new Set(),   // 재생 중인 SFX Audio 인스턴스 추적(백그라운드 즉시 정지용)
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    // 마스터 컴프레서: 여러 레이어가 겹쳐도 찌그러지지 않고 풍성하게
    this.comp = this.ctx.createDynamicsCompressor();
    this.comp.threshold.value = -18; this.comp.knee.value = 24; this.comp.ratio.value = 5;
    this.comp.attack.value = 0.004; this.comp.release.value = 0.18;
    this.comp.connect(this.ctx.destination);
    this.master = this.ctx.createGain(); this.master.gain.value = 0.9; this.master.connect(this.comp);
    this.musicGain = this.ctx.createGain(); this.musicGain.gain.value = 0.55;
    const musicLp = this.ctx.createBiquadFilter(); musicLp.type = 'lowpass'; musicLp.frequency.value = 3400; // 오케스트라 톤: 밝은 고역 제거
    this.musicGain.connect(musicLp); musicLp.connect(this.master);
    this.sfxGain = this.ctx.createGain(); this.sfxGain.gain.value = 0.7; this.sfxGain.connect(this.master);
    // BGM 에코(딜레이) 버스: 멜로디에 공간감을 줌. 딜레이 타임은 곡 템포에 맞춰 startBgm에서 설정
    this.echoIn = this.ctx.createGain(); this.echoIn.gain.value = 1;
    this.echoDelay = this.ctx.createDelay(1); this.echoDelay.delayTime.value = 0.32;
    this.echoFb = this.ctx.createGain(); this.echoFb.gain.value = 0.34;
    this.echoWet = this.ctx.createGain(); this.echoWet.gain.value = 0.24;
    const echoLp = this.ctx.createBiquadFilter(); echoLp.type = 'lowpass'; echoLp.frequency.value = 2600;
    this.echoIn.connect(this.echoDelay); this.echoDelay.connect(echoLp);
    echoLp.connect(this.echoFb); this.echoFb.connect(this.echoDelay);
    echoLp.connect(this.echoWet); this.echoWet.connect(this.musicGain);
  },
  tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, when = 0, dest = null) {
    // 효과음 전용: 삑삑 비트음/신스 질감 제거 — 사각파·톱니파는 사인/삼각으로 바꾸고
    // 로우패스로 고역을 눌러 목재·물방울·종 같은 부드러운 질감으로 만든다. (BGM은 _note 별도)
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + when, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = (type === 'square' || type === 'sawtooth') ? 'sine' : type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1900; lp.Q.value = 0.4;
    const atk = Math.min(0.018, dur * 0.25);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + atk);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(lp); lp.connect(g); g.connect(dest || this.sfxGain); o.start(t); o.stop(t + dur + 0.03);
  },
  noise(dur, vol = 0.2, freq = 1200, when = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + when;
    // 노이즈 버퍼는 길이별로 캐시 (타격마다 버퍼 생성+채우기는 비쌈)
    this._noiseCache = this._noiseCache || {};
    const bk = Math.round(dur * 20);
    let buf = this._noiseCache[bk];
    if (!buf) { const len = Math.max(1, this.ctx.sampleRate * dur);
      buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      // 핑크빛으로 적분한 노이즈: 바람/천/모래 같은 부드러운 질감 (백색 노이즈의 쉿 소리 제거)
      let acc = 0;
      for (let i = 0; i < len; i++) { acc = acc * 0.94 + (Math.random() * 2 - 1) * 0.32; d[i] = acc * 2.4 * (1 - i / len); }
      this._noiseCache[bk] = buf; }
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.65;
    f.frequency.setValueAtTime(Math.min(freq, 2600), t);
    if (slideTo) f.frequency.exponentialRampToValueAtTime(Math.max(60, Math.min(slideTo, 2600)), t + dur);
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2800;
    const g = this.ctx.createGain();
    const atk = Math.min(0.03, dur * 0.3);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + atk);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(lp); lp.connect(g); g.connect(this.sfxGain); src.start(t);
  },
  /* v3.0.5 실악기 MP3 SFX: 슬롯별 <audio> 풀(동시 최대 6개)에서 재생하고 activeSfx Set 에 추적한다. */
  _playSfxFile(slot) {
    const man = window.__EW_SFX_MANIFEST && window.__EW_SFX_MANIFEST[slot];
    if (!man) return false;
    if (this.muted) return true;
    const src = man.file || ('assets/audio/sfx/sfx_' + slot + '.mp3');
    const pool = this._sfxPool[slot] || (this._sfxPool[slot] = []);
    let a = pool.find(x => x.paused || x.ended);
    if (!a) { if (pool.length >= 6) a = pool[0]; else { a = new Audio(); a.preload = 'auto'; a.src = src; pool.push(a); } }
    try { a.currentTime = 0; } catch (e) {}
    a.volume = clamp(man.volume === undefined ? 0.6 : man.volume, 0, 1);
    a.muted = false;
    const set = this.activeSfx; set.add(a);
    a.onended = () => set.delete(a);
    const pr = a.play(); if (pr && pr.catch) pr.catch(() => set.delete(a));
    return true;
  },
  stopAllSfx() {
    if (this.activeSfx && this.activeSfx.size) { this.activeSfx.forEach(a => { try { a.pause(); a.currentTime = 0; } catch (e) {} }); this.activeSfx.clear(); }
    const pool = this._sfxPool || {}; Object.keys(pool).forEach(k => pool[k].forEach(a => { try { if (!a.paused) { a.pause(); a.currentTime = 0; } } catch (e) {} }));
  },
  stopAllAudio() {
    // BGM(트랙·합성 타이머·WebAudio 컨텍스트) + 재생 중인 모든 SFX 즉시 정지 (뒤로가기·앱 이탈용)
    this.stopAllSfx(); this.stopBgm();
    if (this.ctx && this.ctx.state === 'running') { try { this.ctx.suspend(); } catch (e) {} }
  },
  sfx(name) {
    if (this.muted) return;
    // 다단히트(융단/산탄) 때 같은 타격음이 수십 개 겹치지 않게 스로틀
    const now = performance.now();
    this._sfxLast = this._sfxLast || {};
    const minGap = { hit: 55, crit: 70, die: 80, shot: 60, shotgun: 90, click: 28, pickup: 45 }[name] || 0;
    if (minGap && now - (this._sfxLast[name] || 0) < minGap) return;
    this._sfxLast[name] = now;
    // v3.0.5: 실악기 MP3 SFX 슬롯 재생(기본). 슬롯이 없으면 합성 폴백 없이 조용히 넘어간다(useSynthSfx=false 기본).
    if (this._playSfxFile(SFX_ALIAS[name] || 'hit_light')) return;
    if (!this.useSynthSfx || !this.ctx) return;
    const T = this.tone.bind(this), N = this.noise.bind(this);
    // 질감 헬퍼: thud=부드러운 타격(북/흙), knock=목재 두드림, whoosh=바람/천, drop=물방울, bell=작은 종
    const thud = (v=0.3, f=150, w=0) => { T(f, 0.22, 'sine', v, f*0.45, w); N(0.16, v*0.55, 420, w, 160); };
    const knock = (f=520, v=0.16, w=0) => { T(f, 0.13, 'sine', v, f*0.82, w); T(f*2.76, 0.07, 'sine', v*0.35, null, w); N(0.05, v*0.5, 900, w, 500); };
    const whoosh = (v=0.16, f0=500, f1=1400, dur=0.22, w=0) => N(dur, v, f0, w, f1);
    const drop = (f=760, v=0.16, w=0) => { T(f, 0.20, 'sine', v, f*0.55, w); T(f*1.5, 0.12, 'sine', v*0.4, f*0.9, w+0.02); };
    const bell = (f, v=0.15, w=0, dur=0.5) => { T(f, dur, 'sine', v, null, w); T(f*2.02, dur*0.6, 'sine', v*0.45, null, w); T(f*2.94, dur*0.35, 'sine', v*0.2, null, w); };
    switch (name) {
      case 'swing': whoosh(0.15, 700, 1800, 0.18); break;                       // 바람 가르는 소리
      case 'hit': thud(0.30, 170); knock(430, 0.10); break;                     // 둔탁한 타격+목재
      case 'crit': thud(0.38, 130); knock(660, 0.16); whoosh(0.12, 1200, 500, 0.16); break;
      case 'hurt': T(240, 0.22, 'triangle', 0.20, 130); N(0.14, 0.10, 500, 0, 240); break;
      case 'die': T(300, 0.45, 'triangle', 0.16, 90); whoosh(0.12, 600, 180, 0.4); break;
      case 'shoot': case 'shot': N(0.13, 0.26, 1100, 0, 320); thud(0.20, 120); break;  // 천 터지는 듯한 발사음
      case 'shotgun': N(0.26, 0.36, 800, 0, 220); thud(0.34, 95); break;
      case 'magic': drop(880, 0.14); drop(1175, 0.11, 0.07); whoosh(0.07, 900, 1700, 0.3); break; // 물방울
      case 'fire': N(0.45, 0.26, 480, 0, 180); thud(0.18, 110); break;          // 모닥불 바람
      case 'ice': bell(1568, 0.10, 0, 0.4); bell(2093, 0.08, 0.06, 0.35); N(0.18, 0.05, 2400, 0, 1400); break; // 얼음 종
      case 'slashBig': whoosh(0.22, 900, 2400, 0.28); thud(0.16, 150, 0.08); break;
      case 'thrust': whoosh(0.18, 1500, 2600, 0.14); break;                     // 전방으로 찌르는 바람
      case 'spin': whoosh(0.18, 500, 1900, 0.4); whoosh(0.12, 1900, 600, 0.35, 0.18); break;
      case 'dash': whoosh(0.16, 450, 1600, 0.24); break;
      case 'earth': thud(0.5, 72, 0.02); whoosh(0.32, 700, 160, 0.36); bell(196, 0.10, 0.05, 0.5); break; // 대지 강타
      case 'rain': case 'meteor': case 'bomb': thud(0.42, 85); N(0.55, 0.24, 380, 0, 110); break; // 땅 울림
      case 'heal': [659, 880, 1175].forEach((f, i) => bell(f, 0.12, i * 0.11, 0.55)); break;
      case 'buff': [523, 659, 784].forEach((f, i) => bell(f, 0.12, i * 0.09, 0.5)); break;
      case 'holy': bell(784, 0.16, 0, 0.8); bell(1175, 0.12, 0.1, 0.7); whoosh(0.08, 800, 1600, 0.5); break;
      case 'ult': whoosh(0.22, 500, 2200, 0.5); thud(0.30, 110, 0.18); bell(1046, 0.12, 0.22, 0.6); break;
      case 'pickup': drop(1046, 0.14); drop(1568, 0.12, 0.07); break;           // 물방울 두 개
      case 'rare': [880, 1175, 1568].forEach((f, i) => bell(f, 0.13, i * 0.09, 0.55)); break;
      case 'levelup': [659, 880, 1175, 1568].forEach((f, i) => bell(f, 0.14, i * 0.11, 0.6)); break;
      case 'clear': [523, 659, 784, 1046].forEach((f, i) => bell(f, 0.15, i * 0.16, 0.75)); break;
      case 'roar': T(98, 0.8, 'triangle', 0.30, 62); T(147, 0.7, 'sine', 0.18, 92); N(0.65, 0.16, 320, 0, 130); break; // 낮은 울림
      case 'potion': drop(620, 0.15); drop(830, 0.13, 0.09); drop(1100, 0.11, 0.18); break; // 꿀꺽 물방울
      case 'equip': knock(740, 0.15); knock(988, 0.13, 0.08); break;            // 목재+금속 가볍게
      case 'click': knock(620, 0.10); break;                                    // UI: 나무 버튼 톡
      case 'gate': bell(392, 0.16, 0, 0.7); bell(587, 0.13, 0.14, 0.65); break;
    }
  },
  /* BGM: 던전별 템포/음계/파형/시드로 4마디 코드 진행 곡을 합성.
     레이어: 패드 코드 + 아르페지오 + 베이스 + 드럼(킥/스네어/햇) + 멜로디(화음·에코).
     intensity 0.55=로비(잔잔, 드럼 약하게) / 1=전투(풀 레이어) */
  _midi(m) { return 440 * Math.pow(2, (m - 69) / 12); },
  _degMidi(bgm, deg, oct = 0) { // 음계 도수(확장 가능) -> MIDI
    const mode = bgm.mode, L = mode.length;
    return bgm.root + oct * 12 + mode[((deg % L) + L) % L] + 12 * Math.floor(deg / L);
  },
  _note(midi, dur, type, vol, when, opt = {}) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(this._midi(midi), t);
    if (opt.detune) o.detune.value = opt.detune;
    const atk = opt.attack || 0.008;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + atk);
    g.gain.exponentialRampToValueAtTime(0.001, t + Math.max(dur, atk + 0.02));
    let head = o;
    if (opt.filter) { const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = opt.filter; o.connect(f); head = f; }
    head.connect(g); g.connect(this.musicGain);
    if (opt.echo && this.echoIn) { const s = this.ctx.createGain(); s.gain.value = opt.echo; g.connect(s); s.connect(this.echoIn); }
    o.start(t); o.stop(t + dur + 0.05);
  },
  _drum(kind, vol, when) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + when;
    if (kind === 'kick') {
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(44, t + 0.11);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      o.connect(g); g.connect(this.musicGain); o.start(t); o.stop(t + 0.18);
      return;
    }
    // 노이즈 버퍼 캐시 (햇/스네어 공용)
    if (!this._drumBuf) {
      const len = Math.floor(this.ctx.sampleRate * 0.25);
      this._drumBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this._drumBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    const src = this.ctx.createBufferSource(); src.buffer = this._drumBuf;
    const f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    if (kind === 'snare') { f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 0.8; }
    else { f.type = 'highpass'; f.frequency.value = 7500; }
    const dur = kind === 'snare' ? 0.14 : kind === 'openhat' ? 0.22 : 0.045;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.musicGain);
    src.start(t, Math.random() * 0.1); src.stop(t + dur + 0.02);
    if (kind === 'snare') this._note(50, 0.09, 'triangle', vol * 0.5, when); // 스네어 몸통
  },
  _composeBgm(bgm) {
    const mode = bgm.mode, L = mode.length, seed = bgm.seed;
    // 코드 진행 (음계 도수): 단조 i-VI-III-VII / 장조 I-vi-IV-V / 5음계 전용
    const prog = L === 5 ? [0, 3, 1, 4] : (mode[2] === 4 ? [0, 5, 3, 4] : [0, 5, 2, 6]);
    // 멜로디: 2마디 모티프 -> 3마디 변형(+2도) -> 4마디 하행 마무리. 도수 워크 + 코드톤 앵커
    const mel = new Array(64).fill(null); // {deg, len}
    let deg = L; // 한 옥타브 위 루트에서 시작
    const motif = [];
    for (let s = 0; s < 32;) {
      const bar = Math.floor(s / 16), chordDeg = prog[bar % 4];
      const r = seeded(seed * 1000 + s * 7);
      const onBeat = s % 4 === 0;
      if (!onBeat && r < 0.30) { s += 2; continue; } // 쉼표
      const len = r < 0.45 ? 2 : r < 0.75 ? 4 : r < 0.9 ? 6 : 8; // 16분음표 단위 길이
      if (onBeat) { // 박자 머리는 코드톤(루트/3도/5도) 중 가까운 음으로
        const tones = [chordDeg + L, chordDeg + 2 + L, chordDeg + 4 + L, chordDeg + 2 * L];
        deg = tones.reduce((a, b) => Math.abs(b - deg) < Math.abs(a - deg) ? b : a);
      } else {
        const stepPick = seeded(seed * 2000 + s * 13);
        deg += stepPick < 0.35 ? 1 : stepPick < 0.7 ? -1 : stepPick < 0.85 ? 2 : stepPick < 0.95 ? -2 : (seeded(seed + s) < 0.5 ? 4 : -4);
        deg = Math.max(L - 2, Math.min(2 * L + 2, deg));
      }
      motif.push({ s, deg, len: Math.min(len, 32 - s) });
      s += Math.min(len, 32 - s);
    }
    motif.forEach(n => { mel[n.s] = n; });
    motif.forEach(n => { // 3마디: 모티프를 +2도 올려 변형 (앞 절반만)
      if (n.s < 16) mel[32 + n.s] = { s: 32 + n.s, deg: Math.min(n.deg + 2, 2 * L + 2), len: n.len };
    });
    // 4마디: 하행 스케일로 루트에 착지
    let d4 = L + 4;
    for (let s = 48; s < 64; s += 4) { mel[s] = { s, deg: d4, len: 4 }; d4 = Math.max(L, d4 - 1); }
    mel[60] = { s: 60, deg: L, len: 4 };
    return { prog, mel };
  },
  /* ===== 3단계 공통 규칙: 배경음악(BGM) =====
     · 기존 WebAudio 합성(오실레이터) BGM 은 **기본 무음**이다. (useSynthBgm=true 일 때만 합성)
     · 실제 악기 MP3 는 src/assets/audio/<key>.mp3 슬롯으로 연결한다 — 빌드 시 tracks.json/manifest 가
       있으면 window.__EW_BGM_MANIFEST / __EW_AUDIO_EMBED 로 주입되어 startBgm(key) 이 그 트랙을 재생한다.
     · 백그라운드 전환(웹 5종 이벤트 + Capacitor 2종) 시 suspendForBackground() 가 <audio> 와 WebAudio 를 함께 멈춘다. */
  useSynthBgm: false,      // 합성 BGM 스위치(기본 꺼짐 = 무음)
  trackAudio: null, trackKey: null, _bgTrackWasPlaying: false,
  _bgmKeyOf(bgm) {
    if (!bgm) return null;
    const dk = (typeof DUNGEONS !== 'undefined') && DUNGEONS.find(d => d.bgm === bgm);
    return dk ? dk.id : (bgm.id || null);
  },
  _playTrack(key) {
    const man = (window.__EW_BGM_MANIFEST && window.__EW_BGM_MANIFEST[key]) || null;
    if (!man) return false;                       // 연결된 실제 음원 슬롯이 없으면 무음 유지
    const src = (window.__EW_AUDIO_EMBED && window.__EW_AUDIO_EMBED[key]) || man.file || ('assets/audio/' + key + '.mp3');
    if (!this.trackAudio) this.trackAudio = new Audio();
    const a = this.trackAudio;
    if (this.trackKey !== key) {
      this.trackKey = key; a.src = src; a.loop = man.loop !== false; a.preload = 'auto';
    }
    a.volume = clamp((man.volume === undefined ? 0.55 : man.volume) * (this.intensity >= 0.9 ? 1 : 0.8), 0, 1);
    a.muted = !!this.muted;
    if (this.muted) { try { a.pause(); } catch (e) {} return true; }
    const pr = a.play(); if (pr && pr.catch) pr.catch(() => {});
    return true;
  },
  _stopTrack() {
    if (this.trackAudio) { try { this.trackAudio.pause(); this.trackAudio.currentTime = 0; } catch (e) {} }
    this.trackKey = null; this._bgTrackWasPlaying = false;
  },
  applyMuteToTrack() {
    if (!this.trackAudio) return;
    this.trackAudio.muted = !!this.muted;
    if (this.muted) { try { this.trackAudio.pause(); } catch (e) {} }
    else if (this.trackKey) { const pr = this.trackAudio.play(); if (pr && pr.catch) pr.catch(() => {}); }
  },
  startBgm(bgm, intensity = 1) {
    this.intensity = intensity; this.bgm = bgm;
    const key = this._bgmKeyOf(bgm);
    if (this._playTrack(key)) { if (this.musicTimer) this.stopSynthBgmOnly(); return; }   // 실제 음원 재생
    if (!this.useSynthBgm) { if (this.musicTimer) this.stopSynthBgmOnly(); return; }       // 기본: 무음
    this._startSynthBgm(bgm, intensity);
  },
  _startSynthBgm(bgm, intensity = 1) {
    this.init(); if (!this.ctx || !bgm) return;
    // 같은 곡이 이미 돌고 있으면 처음부터 다시 시작하지 않고 세기만 바꿈 (로비<->전투, 월드 이동)
    if (this.musicTimer && this.bgm === bgm) { this.intensity = intensity; return; }
    this.stopBgm();
    this.bgm = bgm; this.intensity = intensity; this.step = 0; this.loopCount = 0;
    this.nextTime = this.ctx.currentTime + 0.06;
    if (this.echoDelay) this.echoDelay.delayTime.value = 60 / bgm.tempo * 0.75; // 점8분 에코
    const { prog, mel } = this._composeBgm(bgm);
    const spb = 60 / bgm.tempo / 4; // 16분음표
    const barDur = spb * 16;
    this.musicTimer = setInterval(() => {
      if (!this.ctx) return;
      if (this.muted || this.ctx.state !== 'running') { this.nextTime = this.ctx.currentTime + 0.06; return; }
      // 백그라운드 복귀 등으로 스케줄이 한참 밀렸으면 몰아서 울리지 말고 지금부터 다시
      if (this.nextTime < this.ctx.currentTime - 0.25) this.nextTime = this.ctx.currentTime + 0.06;
      while (this.nextTime < this.ctx.currentTime + 0.18) {
        const when = Math.max(0, this.nextTime - this.ctx.currentTime);
        const s = this.step % 64, bar = Math.floor(s / 16), bs = s % 16;
        const chordDeg = prog[bar];
        const full = this.intensity >= 0.9;              // 전투: 풀 레이어
        const vary = this.loopCount % 2 === 1;           // 루프마다 살짝 변주
        // 현악 섹션 패드 (바이올린/비올라: 디튠 톱니 3겹 + 로우패스, 느린 어택)
        if (bs === 0) {
          [0, 2, 4].forEach((iv, i) => {
            const m = this._degMidi(bgm, chordDeg + iv, 0);
            [-9, 0, 9].forEach(dt => this._note(m, barDur * 1.08, 'sawtooth', 0.026, when,
              { attack: barDur * 0.32, detune: dt, filter: 950 }));
            if (bgm.mood === 'mystic' || bgm.mood === 'abyss' || bgm.mood === 'demon')  // 합창 패드
              this._note(m + 12, barDur * 1.05, 'sine', 0.02, when, { attack: barDur * 0.4, detune: 5, filter: 1400 });
            if (i === 0) this._note(m - 12, barDur, 'sine', 0.07, when, { attack: 0.06 }); // 콘트라베이스 서브
          });
        }
        // 하프 아르페지오 (드물게, 코드톤) + 월드별 종/글로켄
        if (bs % 4 === 0) {
          const arpPat = [4, 2, 4, 7];
          const iv = arpPat[(bs / 4) | 0];
          this._note(this._degMidi(bgm, chordDeg + iv, 1), spb * 3.4, 'triangle', full ? 0.04 : 0.034, when, { echo: 0.4, filter: 2200 });
        }
        if ((bgm.mood === 'cold' || bgm.mood === 'mystic' || bgm.mood === 'abyss') && bs === 8 && bar % 2 === 1)
          this._note(this._degMidi(bgm, chordDeg + 7, 1), spb * 6, 'sine', 0.035, when, { echo: 0.7 }); // 먼 종소리
        // 첼로 베이스 (긴 음, 활 긋는 어택)
        const bassPat = { 0: 0, 8: 4 };
        if (bs in bassPat) {
          const m = this._degMidi(bgm, chordDeg + bassPat[bs], -1);
          this._note(m, spb * 7.6, 'sawtooth', 0.11, when, { attack: spb * 1.2, filter: 520 });
          this._note(m, spb * 7.6, 'sine', 0.13, when, { attack: spb * 0.8 });
        }
        // 타악: 팀파니/태고 (킥·스네어·햇 비트 제거)
        const heavy = bgm.mood === 'epic' || bgm.mood === 'demon' || bgm.mood === 'ancient';
        if (full) {
          if (bs === 0) { this._drum('kick', heavy ? 0.62 : 0.42, when);
            this._note(this._degMidi(bgm, chordDeg, -2), spb * 5, 'sine', 0.16, when, { attack: 0.01 }); } // 팀파니 음정
          if (bs === 8) this._drum('kick', heavy ? 0.45 : 0.3, when);
          if (heavy && (bs === 6 || bs === 14)) this._drum('kick', 0.34, when);       // 태고 액센트
          if (bar === 3 && bs >= 12) this._drum('kick', 0.12 + (bs - 12) * 0.09, when); // 팀파니 롤 크레셴도
        } else if (bs === 0) this._drum('kick', 0.18, when); // 로비: 마디 머리 팀파니만
        // 멜로디 (+긴 음에는 3도 화음, 에코)
        const n = mel[s];
        if (n) {
          const dur = spb * n.len * 0.98;
          // 프렌치호른 리드 (톱니+로우패스+느린 어택) + 현악 옥타브 아래 겹침
          this._note(this._degMidi(bgm, n.deg, 0), dur, 'sawtooth', 0.075, when,
            { filter: 1150, echo: 0.45, attack: Math.min(0.09, dur * 0.25) });
          this._note(this._degMidi(bgm, n.deg, 0), dur, 'sine', 0.06, when, { detune: 4, attack: 0.05 });
          this._note(this._degMidi(bgm, n.deg, -1), dur, 'sawtooth', 0.032, when,
            { filter: 800, attack: Math.min(0.12, dur * 0.3), detune: -5 }); // 첼로 겹침
          if (n.len >= 4) this._note(this._degMidi(bgm, n.deg + 2, 0), dur, 'sawtooth', 0.03, when,
            { filter: 1000, echo: 0.35, attack: 0.08 }); // 비올라 화음
        }
        this.step++;
        if (this.step % 64 === 0) this.loopCount++;
        this.nextTime += spb;
      }
    }, 40);
  },
  stopSynthBgmOnly() {
    if (this.musicTimer) clearInterval(this.musicTimer);
    this.musicTimer = null;
  },
  stopBgm() {
    this.stopSynthBgmOnly();
    this._stopTrack();
    this.bgm = null;
  },
  /* 앱을 뒤로 보내거나 화면을 끄면 소리 전체를 멈추고, 돌아오면 이어서 재생 */
  _bgSuspended: false,
  _adBlockResume: false,   // v3.0.7: 보상형·전면 광고가 화면에 떠 있는 동안에는 복귀 이벤트가 와도 BGM 을 다시 켜지 않는다
  suspendForBackground() {
    if (this.trackAudio && !this.trackAudio.paused) { this._bgTrackWasPlaying = true; try { this.trackAudio.pause(); } catch (e) {} }
    this.stopAllSfx();   // v3.0.5: 재생 중인 SFX 도 즉시 정지(복귀 시 재개 없음)
    if (this.ctx && this.ctx.state === 'running') { this._bgSuspended = true; this.ctx.suspend(); }
  },
  resumeFromBackground() {
    if (this._adBlockResume) return;   // 광고 표시 중에는 재개하지 않는다(광고가 닫힌 뒤 AdSys 가 직접 복귀)
    if (this._bgTrackWasPlaying && this.trackAudio && !this.muted) {
      this._bgTrackWasPlaying = false;
      const pr = this.trackAudio.play(); if (pr && pr.catch) pr.catch(() => {});
    }
    if (this.ctx && this._bgSuspended) {
      this._bgSuspended = false;
      this.nextTime = this.ctx.currentTime + 0.06;
      this.ctx.resume();
    }
  },
};

/* ================= AdMob 광고 (v3.0.7) =================
   @capacitor-community/admob(7.2.0) 네이티브 플러그인을 Capacitor 브리지(window.Capacitor.Plugins.AdMob)로 직접 호출한다.
   · 보상형(db_rewarded_stamina): 스태미나 전체 초기화 — Rewarded 콜백이 왔을 때만 지급(실패·중도 닫기에는 절대 지급 없음)
   · 전면(db_interstitial_stage): 스테이지 클리어 결과에서 로비/다음 스테이지로 넘어갈 때(2클리어마다 1회)
   · 배너(db_banner_home): 메인 로비 하단 — 표시되는 동안에는 허브 하단 UI 가 가리지 않게 공간을 비워 둔다
   실제 단위 ID + isTesting:false 가 release 기본값이고, 테스트 빌드(DB_ADMOB_TEST_UNITS=1)만
   Google 공식 샘플 광고 단위를 쓴다. 기기를 테스트 기기로 등록하는 초기화 옵션은 쓰지 않는다.
   보상형·전면 광고가 화면에 떠 있는 동안에는 BGM/SFX 를 정지하고, 닫히면 앱이 포그라운드일 때만 되돌린다. */
const AdSys = {
  _initPromise: null, _bound: false,
  _appActive: true,            // Capacitor App appStateChange 로 갱신(앱 포그라운드 여부)
  _showing: 0,                 // 전체 화면 광고(보상형·전면) 표시 중 개수
  _reward: null,               // 진행 중인 보상형 광고 상태 { granted, shown }
  _interstitial: null,         // 표시 중인 전면 광고 상태 { next, done, shown }
  _interstitialReady: false, _interstitialLoading: false, _interstitialCooldown: 0,
  _clearCount: 0,              // 전면 광고 빈도(클리어 횟수) 계산용
  _banner: { wanted: false, exists: false, visible: false, nextTry: 0 },

  plugin() {
    try {
      const cap = window.Capacitor;
      if (!cap || !cap.Plugins) return null;
      const P = cap.Plugins.AdMob;
      if (!P || typeof P.initialize !== 'function' || typeof P.prepareRewardVideoAd !== 'function') return null;
      if (typeof cap.isNativePlatform === 'function' && !cap.isNativePlatform()) return null;
      return P;
    } catch (e) { return null; }
  },
  unit(kind) {
    const U = AD_USE_SAMPLE_UNITS ? AD_SAMPLE_UNITS : AD_UNITS;
    const F = AD_USE_SAMPLE_UNITS ? AD_UNITS : AD_SAMPLE_UNITS;
    return (U && U[kind]) || (F && F[kind]) || '';
  },
  isTesting() { return !!AD_USE_SAMPLE_UNITS; },
  isForeground() { return !document.hidden && this._appActive; },
  isShowingAd() { return this._showing > 0; },
  rewardBusy() { return !!this._reward; },

  _ensureInit() {
    if (this._initPromise) return this._initPromise;
    const P = this.plugin();
    if (!P) {
      this._initPromise = Promise.reject(new Error('admob-unavailable'));
      this._initPromise.catch(() => {});
      return this._initPromise;
    }
    this._bindEvents(P);
    // 프로덕션 초기화: 기기 테스트 등록 옵션을 넘기지 않는다.
    this._initPromise = Promise.resolve().then(() => P.initialize({})).catch(e => { this._initPromise = null; throw e; });
    return this._initPromise;
  },
  _on(P, event, fn) {
    try { return P.addListener(event, fn); } catch (e) { return null; }
  },
  _bindEvents(P) {
    if (this._bound) return; this._bound = true;
    // ---- 보상형 ----
    this._on(P, 'onRewardedVideoAdReward', () => this._onRewarded());
    this._on(P, 'onRewardedVideoAdDismissed', () => this._finishReward('dismissed'));
    this._on(P, 'onRewardedVideoAdFailedToLoad', () => this._finishReward('load_failed'));
    this._on(P, 'onRewardedVideoAdFailedToShow', () => this._finishReward('show_failed'));
    // ---- 전면 ----
    this._on(P, 'interstitialAdDismissed', () => this._finishInterstitial());
    this._on(P, 'interstitialAdFailedToShow', () => this._finishInterstitial());
    this._on(P, 'interstitialAdFailedToLoad', () => {
      this._interstitialLoading = false; this._interstitialReady = false; this._interstitialCooldown = Date.now() + 30000;
    });
    // ---- 배너 ----
    this._on(P, 'bannerAdSizeChanged', info => this._onBannerSize(info));
    this._on(P, 'bannerAdLoaded', () => { this._banner.exists = true; });
    this._on(P, 'bannerAdFailedToLoad', () => {
      const b = this._banner; b.exists = false; b.visible = false; b.wanted = false; b.nextTry = Date.now() + 60000;
      this._reserveBanner(0);
    });
  },

  /* ---------- 오디오: 광고 표시 동안 정지 / 닫히면 포그라운드일 때만 복귀 ---------- */
  _pauseAudioForAd() {
    AudioSys._adBlockResume = true;
    AudioSys.suspendForBackground();
  },
  _resumeAudioAfterAd() {
    AudioSys._adBlockResume = false;
    if (this._showing > 0) return;
    if (this.isForeground()) AudioSys.resumeFromBackground();
  },

  /* ---------- 보상형: 스태미나 전체 초기화 ---------- */
  rewardStamina() {
    if (this._reward) return;                                  // 이미 진행 중
    if (staminaCur() >= STAMINA_MAX) { renderStamina(); return; }
    AudioSys.init();
    const P = this.plugin();
    if (!P) { this._staminaAdFail('load_failed'); return; }     // 웹 미리보기·미지원 환경: 지급 없음, 안내만
    this._reward = { granted: false, shown: false };
    renderStamina();                                            // 버튼: '광고 불러오는 중…' + 비활성
    this._ensureInit()
      .then(() => P.prepareRewardVideoAd({ adId: this.unit('rewarded'), isTesting: this.isTesting(), immersiveMode: true }))
      .then(() => {
        if (!this._reward) return;
        this._reward.shown = true;
        this._showing++; this._pauseAudioForAd();               // 광고 화면을 띄우기 전에 BGM/SFX 정지
        let p;
        try { p = P.showRewardVideoAd(); } catch (e) { this._finishReward('show_failed'); return; }
        if (p && p.catch) p.catch(() => this._finishReward('show_failed'));
      })
      .catch(() => this._finishReward('load_failed'));
  },
  _onRewarded() {
    const r = this._reward; if (!r || r.granted) return;
    r.granted = true;
    // Rewarded 콜백이 온 순간에만 스태미나를 가득 채운다. (실패·중도 닫기에는 지급하지 않는다)
    staminaHint = '';
    afterStaminaRefill('📺 광고 시청 완료! ⚡ 스태미나 초기화 완료! 다시 입장해 주세요.');
  },
  _finishReward(reason) {
    const r = this._reward; if (!r) return;
    this._reward = null;
    if (r.shown) {
      this._showing = Math.max(0, this._showing - 1);
      this._resumeAudioAfterAd();
    } else if (this._showing === 0) {
      AudioSys._adBlockResume = false;
    }
    if (r.granted) { renderStamina(); return; }                 // 지급 완료 — afterStaminaRefill 이 이미 안내·갱신
    this._staminaAdFail(reason === 'dismissed' ? 'dismissed' : 'load_failed');
  },
  _staminaAdFail(reason) {
    const msg = reason === 'dismissed'
      ? '광고를 끝까지 시청해야 보상이 지급돼요.'
      : '광고를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.';
    staminaHint = msg;
    renderStamina();
    toast(msg, 3200);
  },

  /* ---------- 전면: 스테이지 클리어 결과 → 로비/다음 스테이지 전환 ---------- */
  onStageCleared() {
    this._clearCount++;
    if (this._clearCount % 2 !== 0) return;                     // 2클리어마다 1회 시도(과다 노출 방지)
    this.prepareInterstitial();
  },
  prepareInterstitial() {
    if (this._interstitialReady || this._interstitialLoading || this._showing > 0) return;
    if (Date.now() < this._interstitialCooldown) return;
    const P = this.plugin(); if (!P) return;
    this._interstitialLoading = true;
    this._ensureInit()
      .then(() => P.prepareInterstitial({ adId: this.unit('interstitial'), isTesting: this.isTesting(), immersiveMode: true }))
      .then(() => { this._interstitialReady = true; this._interstitialLoading = false; })
      .catch(() => { this._interstitialReady = false; this._interstitialLoading = false; this._interstitialCooldown = Date.now() + 30000; });
  },
  /* 다음 화면으로 넘어가기 직전 호출. 광고가 준비돼 있으면 표시하고 닫힌 뒤에 next(), 없으면 즉시 next(). */
  interstitialThen(next) {
    const go = () => { try { if (typeof next === 'function') next(); } catch (e) {} };
    const P = this.plugin();
    if (!P || !this._interstitialReady || this._showing > 0) { go(); return; }
    this._interstitialReady = false;
    this._interstitial = { next: go, done: false, shown: true };
    this._showing++; this._pauseAudioForAd();
    let p;
    try { p = P.showInterstitial(); } catch (e) { this._finishInterstitial(); return; }
    if (p && p.catch) p.catch(() => this._finishInterstitial());
  },
  _finishInterstitial() {
    const it = this._interstitial; if (!it || it.done) return;
    it.done = true; this._interstitial = null;
    if (it.shown) this._showing = Math.max(0, this._showing - 1);
    this._resumeAudioAfterAd();
    it.next();
  },

  /* ---------- 배너: 메인 로비 하단(허브 화면에서만) ---------- */
  showBanner() {
    const b = this._banner;
    b.wanted = true;
    const P = this.plugin(); if (!P) return;
    if (b.exists) {
      if (!b.visible) {
        b.visible = true;
        try { const r = P.resumeBanner(); if (r && r.catch) r.catch(() => {}); } catch (e) {}
      }
      return;
    }
    if (Date.now() < b.nextTry || this._showing > 0) return;
    this._ensureInit()
      .then(() => P.showBanner({ adId: this.unit('banner'), isTesting: this.isTesting(),
        adSize: 'ADAPTIVE_BANNER', position: 'BOTTOM_CENTER', margin: 0 }))
      .then(() => { if (b.wanted) b.exists = true; else { b.exists = true; try { P.hideBanner(); } catch (e) {} } })
      .catch(() => { b.exists = false; b.visible = false; b.wanted = false; b.nextTry = Date.now() + 60000; this._reserveBanner(0); });
  },
  hideBanner() {
    const b = this._banner;
    b.wanted = false;
    if (!b.exists || !b.visible) return;
    b.visible = false;
    const P = this.plugin(); if (!P) return;
    try { const r = P.hideBanner(); if (r && r.catch) r.catch(() => {}); } catch (e) {}
    this._reserveBanner(0);
  },
  _onBannerSize(info) {
    const b = this._banner;
    const h = info && typeof info.height === 'number' ? info.height : 0;
    if (h <= 0) { this._reserveBanner(0); return; }
    b.exists = true;
    if (!b.wanted) {                                            // 허브를 떠난 뒤에 로드된 배너는 즉시 숨긴다
      const P = this.plugin();
      if (P) { try { const r = P.hideBanner(); if (r && r.catch) r.catch(() => {}); } catch (e) {} }
      this._reserveBanner(0); return;
    }
    b.visible = true;
    this._reserveBanner(h);
  },
  _reserveBanner(hCss) {
    const hub = $('screen-hub'); if (!hub) return;
    if (!(hCss > 0)) {
      hub.classList.remove('ad-banner-on');
      document.documentElement.style.removeProperty('--ad-banner-h');
      return;
    }
    // 배너는 웹뷰 창의 하단(창 CSS px)에 뜬다. 스테이지가 창 하단보다 위에 있으면 겹치는 만큼만 스테이지 좌표로 환산해 비워 둔다.
    let overlap = hCss;
    try {
      const stage = $('stage16x9'), rect = stage && stage.getBoundingClientRect ? stage.getBoundingClientRect() : null;
      if (rect && typeof innerHeight === 'number') overlap = Math.max(0, rect.bottom - (innerHeight - hCss));
      const sc = (typeof STAGE_SCALE === 'number' && STAGE_SCALE > 0) ? STAGE_SCALE : 1;
      overlap = overlap / sc;
    } catch (e) {}
    if (overlap > 1) {
      document.documentElement.style.setProperty('--ad-banner-h', overlap.toFixed(1) + 'px');
      hub.classList.add('ad-banner-on');
    } else hub.classList.remove('ad-banner-on');
  },
  /* 화면 전환 훅: 허브(메인 로비)에서만 배너를 보여 준다 */
  onScreen(id) {
    if (id === 'screen-hub') this.showBanner(); else this.hideBanner();
  },
};

/* ================= 상태 / 저장 ================= */
const SAVE_KEY = 'dungeon-action-save-v1';
let save = { chars: {}, unlocked: 0, cleared: {}, diff: 0, name: '', sound: true, screenShake: true, gems: 300, invCap: 40, gachaPity: 0, starterPack: false, lang: 'auto',
  materials: { ore: 0, crystal: 0, core: 0 }, special: { date: '', used: {} },
  stamina: { cur: STAMINA_MAX, adDate: '', lastAt: Date.now() },
  skillLv: {}, skillSlots: {}, attend: { lastDate: '', streak: 0 }, daily: null, mailClaimed: {} };
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s) save = { ...save, ...s }; } catch (e) {}
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }
/* ================= 언어 설정 (한국어/영어/일본어/중국어, 기본=단말기 언어 자동) ================= */
const I18N_DICT = {
'던전 블레이즈 (DUNGEON BLAZE) — 끝을 향한 4인 파티 액션':['DUNGEON BLAZE — 4-player party action toward the end','DUNGEON BLAZE — 終わりへ向かう4人パーティアクション','DUNGEON BLAZE — 向终点进发的4人组队动作'],
'설정':['Settings','設定','设置'],'언어':['Language','言語','语言'],
'기본값은 단말기 언어를 자동으로 따릅니다.':['By default, the device language is used automatically.','初期設定では端末の言語を自動で使用します。','默认自动使用设备语言。'],
'자동 (단말기 언어)':['Auto (device language)','自動（端末の言語）','自动（设备语言）'],
'몬스터를 처치하세요!':['Defeat the monsters!','モンスターを倒そう！','消灭怪物！'],
'몬스터를 처치하며 앞으로 나아가세요!':['Defeat monsters and push forward!','モンスターを倒して進もう！','消灭怪物，向前推进！'],
'가방':['Bag','バッグ','背包'],'인벤토리':['Inventory','インベントリ','背包'],'사운드':['Sound','サウンド','声音'],
'전체화면':['Fullscreen','全画面','全屏'],'나가기':['Exit','退出','退出'],'콤보':['Combo','コンボ','连击'],
'스킬1':['Skill 1','スキル1','技能1'],'스킬2':['Skill 2','スキル2','技能2'],'궁극기':['Ultimate','必殺技','终极技能'],
'대시':['Dash','ダッシュ','冲刺'],'포션':['Potion','ポーション','药水'],'공격':['Attack','攻撃','攻击'],
'▶ 화면을 눌러 시작':['▶ Tap to start','▶ タップして開始','▶ 点击开始'],
'검사 · 창술사 · 마법사 · 힐러 · 거너 · 격투가 — 8던전 × 5스테이지, 총 40스테이지':['Swordsman · Spearwoman · Mage · Healer · Gunner · Brawler — 8 dungeons × 5 stages, 40 total','剣士・槍術士・魔法使い・ヒーラー・ガンナー・格闘家 — 8ダンジョン×5ステージ、全40ステージ','剑士·枪术师·法师·治疗师·枪手·格斗家 — 8座地牢×5关，共40关'],
'격투가':['Brawler','格闘家','格斗家'],'근접 · 연타':['Melee · Rapid Strikes','近接・連打','近战·连击'],'BRAWLER':['BRAWLER','BRAWLER','BRAWLER'],
'불꽃 주먹으로 연타를 퍼붓는 초근접 격투가.':['An up-close brawler raining blazing punches.','炎の拳で連打を浴びせる超近接格闘家。','以烈焰之拳连续猛击的超近战格斗家。'],
'질풍연격':['Gale Barrage','疾風連撃','疾风连击'],'파쇄격':['Crushing Strike','破砕撃','粉碎击'],'홍련폭쇄권':['Crimson Lotus Fist','紅蓮爆砕拳','红莲爆碎拳'],
'클래스 선택':['Choose Your Class','クラス選択','选择职业'],
'⚔ 모험을 시작할 영웅을 선택하세요':['⚔ Choose a hero to begin your adventure','⚔ 冒険を始める英雄を選ぼう','⚔ 选择开始冒险的英雄'],
'캐릭터는 게임 내에서도 변경할 수 있습니다. · 카드를 두 번 누르면 바로 시작':['You can change characters in-game. · Double-tap a card to start','キャラクターはゲーム内でも変更できます。・カードを2回タップで開始','可在游戏内更换角色。· 双击卡片立即开始'],
'📍 스테이지 선택':['📍 Stage Select','📍 ステージ選択','📍 选择关卡'],
'노멀':['Normal','ノーマル','普通'],'하드':['Hard','ハード','困难'],'헬':['Hell','ヘル','地狱'],
'이전 난이도를 클리어해야 열립니다':['Clear the previous difficulty to unlock','前の難易度をクリアすると解放','通关前一难度后解锁'],'🛒 상점':['🛒 Shop','🛒 ショップ','🛒 商店'],
'✨ 특수 던전':['✨ Special Dungeons','✨ 特殊ダンジョン','✨ 特殊地牢'],
'⚒ 대장간':['⚒ Forge','⚒ 鍛冶屋','⚒ 铁匠铺'],'제작·강화':['Craft · Enhance','製作・強化','制作·强化'],
'소재 광산':['Material Mine','素材鉱山','材料矿洞'],'황금 금고':['Golden Vault','黄金金庫','黄金宝库'],
'수련의 탑':['Tower of Training','修練の塔','修炼之塔'],
'단단한 광석':['Hard Ore','硬い鉱石','坚硬矿石'],'마력 결정':['Mana Crystal','魔力結晶','魔力结晶'],
'전설의 핵':['Legendary Core','伝説の核','传说之核'],
'장비 제작':['Craft Equipment','装備製作','制作装备'],'장비 강화':['Enhance Equipment','装備強化','强化装备'],
'희귀+ 제작':['Rare+ Craft','希少+製作','稀有+制作'],'전설 제작':['Legendary Craft','伝説製作','传说制作'],
'무기 제작':['Craft Weapon','武器製作','制作武器'],'방어구 제작':['Craft Armor','防具製作','制作防具'],
'장신구 제작':['Craft Accessory','アクセサリー製作','制作饰品'],
'입장하기':['Enter','入場する','进入'],'오늘 남은 입장':['Entries left today','今日の残り入場','今日剩余次数'],
'황금 코인':['Golden Coin','黄金コイン','黄金币'],'경험치 구슬':['EXP Orb','経験値オーブ','经验珠'],
'강화하기':['Enhance','強化する','强化'],'바로 장착':['Equip Now','今すぐ装備','立即装备'],
'🎒 가방':['🎒 Bag','🎒 バッグ','🎒 背包'],'🌍 월드':['🌍 World','🌍 ワールド','🌍 世界'],'🌍 월드 선택':['🌍 Select World','🌍 ワールド選択','🌍 选择世界'],'← 월드 선택':['← Worlds','← ワールド選択','← 世界选择'],'들어갈 월드를 골라주세요':['Choose a world to enter','入るワールドを選んでください','请选择要进入的世界'],'스테이지 선택':['Select Stage','ステージ選択','选择关卡'],'진행':['Progress','進行','进度'],'보스':['Boss','ボス','Boss'],'이전 월드를 먼저 클리어하세요':['Clear the previous world first','前のワールドを先にクリアしよう','请先通关上一个世界'],'현재 위치':['You are here','現在地','当前位置'],'클리어':['Cleared','クリア','已通关'],
'👥 파티원':['👥 Party','👥 パーティ','👥 队员'],'💬 파티 로비':['💬 Party Lobby','💬 パーティロビー','💬 组队大厅'],
'캐릭터 이름':['Character name','キャラクター名','角色名'],'방 만들기':['Create Room','部屋を作る','创建房间'],
'방 코드':['Room code','部屋コード','房间代码'],'입장':['Join','入場','进入'],
'서버 없이도 혼자 플레이할 수 있어요.':['You can play solo without a server.','サーバーなしでソロプレイできます。','无需服务器也可单人游玩。'],
'⚔ 게임 시작':['⚔ Start Game','⚔ ゲーム開始','⚔ 开始游戏'],'▶ 파티로 시작':['▶ Start as Party','▶ パーティで開始','▶ 组队开始'],
'← 직업 변경':['← Change Class','← クラス変更','← 更换职业'],
'이동: WASD/방향키 · ←/→ 두 번 = 대시 · 공격: J · 스킬: K / L / ; (또는 1·2·3) · 대시: Space · 인벤토리: I · 포션: Q':['Move: WASD/Arrows · ←/→ twice = Dash · Attack: J · Skills: K / L / ; (or 1·2·3) · Dash: Space · Inventory: I · Potion: Q','移動: WASD/矢印 · ←/→2回=ダッシュ · 攻撃: J · スキル: K / L / ;（1·2·3）· ダッシュ: Space · インベントリ: I · ポーション: Q','移动：WASD/方向键 · ←/→两次=冲刺 · 攻击：J · 技能：K / L / ;（或1·2·3）· 冲刺：Space · 背包：I · 药水：Q'],
'🎒 인벤토리':['🎒 Inventory','🎒 インベントリ','🎒 背包'],'🛒 상점·뽑기':['🛒 Shop · Gacha','🛒 ショップ・ガチャ','🛒 商店·抽卡'],
'⚡ 자동장착':['⚡ Auto-equip','⚡ 自動装備','⚡ 自动装备'],'일괄 판매':['Bulk Sell','一括売却','批量出售'],
'아이템을 선택하세요.':['Select an item.','アイテムを選んでください。','请选择物品。'],
'아이템을 선택하세요. 더블클릭하면 바로 장착/사용합니다.':['Select an item. Double-click to equip/use.','アイテムを選択。ダブルクリックで装備/使用。','请选择物品。双击可装备/使用。'],
'✨ 장비 뽑기':['✨ Equipment Gacha','✨ 装備ガチャ','✨ 装备抽卡'],
'착용 가능한 무기·방어구·장신구가 인벤토리로 바로 들어갑니다.':['Weapons, armor and accessories go straight to your bag.','武器・防具・アクセサリーが直接バッグに入ります。','武器、防具和饰品将直接进入背包。'],
'1회 뽑기':['Pull ×1','1回引く','抽1次'],'10회 뽑기':['Pull ×10','10回引く','抽10次'],
'💎 270 · 영웅 이상 1개 보장':['💎 270 · 1 Hero+ guaranteed','💎 270 · 英雄以上1個保証','💎 270 · 保底1件英雄以上'],
'✨ 소환 중…':['✨ Summoning…','✨ 召喚中…','✨ 召唤中…'],'결과 확인':['See Results','結果を見る','查看结果'],
'건너뛰기':['Skip','スキップ','跳过'],'뽑기 결과':['Gacha Results','ガチャ結果','抽卡结果'],'닫기':['Close','閉じる','关闭'],
'💎 보석 충전':['💎 Buy Gems','💎 ジェム購入','💎 充值宝石'],'출시 준비 중':['Coming soon','準備中','即将上线'],
'🎁 패키지 · 편의':['🎁 Packs · Convenience','🎁 パック・便利','🎁 礼包·便利'],
'스테이지 클리어!':['Stage Clear!','ステージクリア！','关卡通关！'],'로비로':['To Lobby','ロビーへ','返回大厅'],
'다음 스테이지 ▶':['Next Stage ▶','次のステージ ▶','下一关 ▶'],'💀 쓰러졌습니다…':['💀 You have fallen…','💀 倒れてしまった…','💀 你倒下了…'],
'마을에서 정신을 차렸습니다.':['You woke up in town.','町で目を覚ました。','你在村庄醒来。'],
'💎 30 부활하기':['💎 30 Revive','💎 30 復活','💎 30 复活'],'다시 도전':['Retry','再挑戦','再次挑战'],
'검사':['Swordsman','剣士','剑士'],'창술사':['Spearwoman','槍術士','枪术师'],'마법사':['Mage','魔法使い','法师'],
'힐러':['Healer','ヒーラー','治疗师'],'거너':['Gunner','ガンナー','枪手'],
'근접 · 균형형':['Melee · Balanced','近接・バランス','近战·均衡'],'근접 · 긴 리치':['Melee · Long Reach','近接・長リーチ','近战·长距离'],
'원거리 · 광역 마법':['Ranged · AoE Magic','遠距離・範囲魔法','远程·范围魔法'],'지원 · 회복':['Support · Healing','支援・回復','支援·治疗'],
'원거리 · 연사':['Ranged · Rapid Fire','遠距離・連射','远程·连射'],
'월광검':['Moonlight Slash','月光剣','月光剑'],'돌진 베기':['Dash Slash','突進斬り','冲锋斩'],'천검난무':['Thousand Blade Dance','千剣乱舞','千剑乱舞'],
'연속 찌르기':['Rapid Thrust','連続突き','连续突刺'],'회전 창격':['Spinning Spear','回転槍撃','旋转枪击'],'창의 비':['Rain of Spears','槍の雨','枪雨'],
'화염구':['Fireball','火炎球','火球术'],'빙결 폭발':['Frost Nova','氷結爆発','冰冻爆发'],'메테오':['Meteor','メテオ','陨石术'],
'치유의 빛':['Healing Light','癒しの光','治愈之光'],'축복':['Blessing','祝福','祝福'],'신성 폭발':['Holy Nova','神聖爆発','神圣爆发'],
'관통탄':['Piercing Shot','貫通弾','穿透弹'],'산탄 사격':['Scatter Shot','散弾射撃','散弹射击'],'융단 폭격':['Carpet Bombardment','絨毯爆撃','地毯式轰炸'],
'새 캐릭터':['New Character','新規キャラ','新角色'],'공격력':['Attack','攻撃力','攻击力'],'방어력':['Defense','防御力','防御力'],
'체력':['Health','体力','体力'],'마나':['Mana','マナ','法力'],'이동속도':['Move Speed','移動速度','移动速度'],
'✦ 대표 스킬':['✦ Signature Skills','✦ 代表スキル','✦ 代表技能'],'🎨 컬러 커스터마이징':['🎨 Color Customization','🎨 カラーカスタム','🎨 颜色定制'],
'장비색':['Gear Color','装備色','装备色'],'피부색':['Skin Color','肌の色','肤色'],'머리색':['Hair Color','髪色','发色'],'기본색':['Default','デフォルト','默认'],'기본':['Def.','標準','默认'],
'대검으로 적을 쓸어버리는 근접 전사.':['A melee warrior sweeping foes with a greatsword.','大剣で敵を薙ぎ払う近接戦士。','以大剑横扫敌人的近战战士。'],
'긴 창으로 찌르는 기동형 전사.':['A mobile warrior striking with a long spear.','長い槍で突く機動型戦士。','以长枪突刺的机动型战士。'],
'원소 마법으로 전장을 지배하는 법사.':['A mage ruling the field with elemental magic.','元素魔法で戦場を支配する魔法使い。','以元素魔法统治战场的法师。'],
'빛으로 아군을 치유하는 지원가.':['A supporter healing allies with light.','光で味方を癒す支援者。','以光芒治疗队友的支援者。'],
'연속 사격으로 적을 녹이는 저격수.':['A marksman melting foes with rapid fire.','連射で敵を溶かす射手。','以连续射击融化敌人的射手。'],
'대검 콤보로 전방을 쓸어버리는 근접 딜러.':['A melee dealer sweeping the front with greatsword combos.','大剣コンボで前方を薙ぎ払う近接火力。','以大剑连招横扫前方的近战输出。'],
'으로 넓게 베고':[' for wide slashes, and ','で広く斬り、','大范围斩击，'],'로 파고듭니다.':[' to dive in.','で切り込む。','突入敌阵。'],
'긴 창으로 안전거리에서 찌르는 창술사.':['A spearwoman thrusting from a safe distance.','長い槍で安全距離から突く槍術士。','在安全距离以长枪突刺的枪术师。'],
'와 하늘에서 떨어지는':[' and the sky-falling ','と空から降る','与从天而降的'],'가 특기입니다.':[' are her specialties.','が得意。','是她的绝技。'],
'화염구와 메테오로 화면을 지우는 광역 마법사. 체력은 낮지만 화력은 최강입니다.':['An AoE mage clearing the screen with fireballs and meteors. Low HP, unmatched firepower.','火炎球とメテオで画面を消す範囲魔法使い。体力は低いが火力は最強。','以火球和陨石清屏的范围法师。体力低但火力最强。'],
'파티의 생명줄.':['The party lifeline.','パーティの生命線。','队伍的生命线。'],'으로 자신과 파티원을 회복하고':[' heals herself and allies, and ','で自身と味方を回復し、','治疗自己与队友，'],
'으로 공격력을 올립니다.':[' raises attack power.','で攻撃力を上げる。','提升攻击力。'],
'빠른 연사와 관통탄으로 적을 녹이는 거너.':['A gunner melting foes with rapid fire and piercing shots.','速射と貫通弾で敵を溶かすガンナー。','以快速连射和穿透弹融化敌人的枪手。'],
'주먹에 불꽃을 두른 초근접 연타 격투가.':['A close-range brawler whose fists burn with flame.','拳に炎を纏う超近接連打の格闘家。','拳上缠满火焰的超近战连击格斗家。'],
'과':[' and ','と','与'],'으로 전장을 뒤집습니다.':[' turn the tide of battle.','で戦場を覆す。','扭转战局。'],
'어둠의 숲':['Dark Forest','闇の森','黑暗森林'],'수정 동굴':['Crystal Cave','水晶洞窟','水晶洞窟'],'용암 화산':['Lava Volcano','溶岩火山','熔岩火山'],
'설원 요새':['Snowfield Fortress','雪原要塞','雪原要塞'],'사막 유적':['Desert Ruins','砂漠遺跡','沙漠遗迹'],'심해 신전':['Deep Sea Temple','深海神殿','深海神殿'],
'하늘 섬':['Sky Island','空島','天空岛'],'마왕성':['Demon Castle','魔王城','魔王城'],
'입구':['Entrance','入口','入口'],'깊은 곳':['Depths','深部','深处'],'함정 지대':['Trap Zone','罠地帯','陷阱地带'],'최심부':['Deepest Depths','最深部','最深处'],'보스전':['Boss Battle','ボス戦','Boss战'],
'달빛조차 닿지 않는 숲. 고블린 무리가 길목을 지키고 있다.':['A forest untouched by moonlight. Goblins guard the path.','月明かりも届かない森。ゴブリンが道を守っている。','月光也照不到的森林。哥布林守着路口。'],
'벽마다 빛나는 수정이 박힌 동굴. 박쥐 떼와 되살아난 광부들이 배회한다.':['A cave lined with glowing crystals. Bats and undead miners roam.','壁一面に光る水晶の洞窟。コウモリと蘇った鉱夫が彷徨う。','墙壁镶满发光水晶的洞窟。蝙蝠与复活的矿工游荡其中。'],
'발밑에서 용암이 끓는 화산 지대. 열기에 미친 몬스터들이 달려든다.':['Lava boils underfoot. Heat-maddened monsters charge in.','足元で溶岩が沸く火山地帯。熱に狂ったモンスターが襲う。','脚下熔岩沸腾。被热气逼疯的怪物冲来。'],
'눈보라 속 버려진 요새. 얼어붙은 병사들이 아직도 성벽을 지킨다.':['An abandoned fortress in a blizzard. Frozen soldiers still guard its walls.','吹雪の中の廃要塞。凍った兵士が今も城壁を守る。','暴风雪中的废弃要塞。冻结的士兵仍守着城墙。'],
'모래에 파묻힌 고대 유적. 태양 사제들이 침입자를 제물로 바치려 한다.':['Ancient ruins buried in sand. Sun priests seek sacrifices.','砂に埋もれた古代遺跡。太陽神官が生贄を狙う。','埋在沙中的古代遗迹。太阳祭司想把入侵者献祭。'],
'빛이 닿지 않는 바다 밑 신전. 물결 소리 너머로 노랫소리가 들린다.':['A temple beneath lightless seas. Singing echoes beyond the waves.','光の届かない海底神殿。波の向こうから歌声が聞こえる。','光照不到的海底神殿。波涛之外传来歌声。'],
'구름 위에 떠 있는 섬. 하늘 해적단이 보물을 노리고 진을 쳤다.':['An island above the clouds. Sky pirates hunt its treasure.','雲の上に浮かぶ島。空海賊団が宝を狙う。','云端之上的岛屿。天空海盗团觊觎宝藏。'],
'모든 어둠의 근원. 마왕이 성의 가장 깊은 곳에서 기다리고 있다.':['The source of all darkness. The Demon King awaits in the deepest hall.','全ての闇の根源。魔王が城の最深部で待つ。','一切黑暗的源头。魔王在城堡最深处等待。'],
'일반':['Common','通常','普通'],'고급':['Uncommon','高級','高级'],'희귀':['Rare','希少','稀有'],'영웅':['Heroic','英雄','英雄'],'전설':['Legendary','伝説','传说'],
'무기':['Weapon','武器','武器'],'방어구':['Armor','防具','防具'],'장신구':['Accessory','アクセサリー','饰品'],
'검':['Sword','剣','剑'],'창':['Spear','槍','枪'],'지팡이':['Staff','杖','法杖'],'둔기':['Mace','鈍器','钝器'],'총':['Gun','銃','枪械'],
'도끼':['Axe','斧','斧'],'활':['Bow','弓','弓'],'단검':['Dagger','短剣','匕首'],'갑옷':['Armor','鎧','铠甲'],'로브':['Robe','ローブ','长袍'],
'가죽옷':['Leather Armor','革鎧','皮甲'],'판금갑옷':['Plate Armor','プレートアーマー','板甲'],'망토':['Cloak','マント','斗篷'],'투구':['Helm','兜','头盔'],
'반지':['Ring','指輪','戒指'],'목걸이':['Necklace','ネックレス','项链'],'귀걸이':['Earring','イヤリング','耳环'],'팔찌':['Bracelet','ブレスレット','手镯'],'부적':['Talisman','お守り','护符'],
'숲의':['Forest','森の','森林'],'수정의':['Crystal','水晶の','水晶'],'용암의':['Lava','溶岩の','熔岩'],'서리의':['Frost','霜の','寒霜'],
'태양의':['Sun','太陽の','太阳'],'심해의':['Deep Sea','深海の','深海'],'하늘의':['Sky','空の','天空'],'마왕의':['Demon','魔王の','魔王'],
'숲의 파수꾼':['Forest Warden','森の番人','森林守望者'],'수정 수호자':['Crystal Guardian','水晶の守護者','水晶守护者'],
'용암 군주':['Lava Lord','溶岩の君主','熔岩君主'],'서리 기사':['Frost Knight','霜の騎士','寒霜骑士'],
'태양 사제':['Sun Priest','太陽神官','太阳祭司'],'심해 여왕':['Deep Sea Queen','深海の女王','深海女王'],
'폭풍 선장':['Storm Captain','嵐の船長','风暴船长'],'마왕':['Demon King','魔王','魔王'],'세트':['Set','セット','套装'],
'최대 HP':['Max HP','最大HP','最大HP'],'최대 MP':['Max MP','最大MP','最大MP'],'치명타 피해':['Crit Damage','会心ダメージ','暴击伤害'],
'치명타':['Crit','会心','暴击'],'받는 피해':['Damage Taken','被ダメージ','受到伤害'],'피해의':['Lifesteal ','ダメージの','吸血'],
'흡혈':[' lifesteal','吸血',''],'공격 시':['On hit ','攻撃時','攻击时'],'둔화':[' slow','鈍化','减速'],
'HP 포션':['HP Potion','HPポーション','HP药水'],'HP 40% 회복':['Restore 40% HP','HP40%回復','恢复40% HP'],
'전투 중 HP 40% 회복':['Restore 40% HP in battle','戦闘中HP40%回復','战斗中恢复40% HP'],
'바로 장착':['Equip Now','今すぐ装備','立即装备'],'장착 중':['Equipped','装備中','已装备'],'✔ 장착 중':['✔ Equipped','✔ 装備中','✔ 已装备'],
'빈 슬롯':['Empty Slot','空きスロット','空槽位'],'클릭하면 해제':['Click to unequip','クリックで解除','点击卸下'],
'현재 대비 점수':['Score vs current','現在比スコア','与当前相比分数'],
'이전 스테이지를 먼저 클리어하세요':['Clear the previous stage first','前のステージを先にクリアしよう','请先通关上一关'],
'MP가 부족합니다':['Not enough MP','MPが不足しています','MP不足'],'포션이 없습니다':['No potions','ポーションがありません','没有药水'],
'인벤토리가 가득 찼습니다! 상점에서 확장할 수 있어요.':['Bag is full! Expand it in the shop.','バッグがいっぱい！ショップで拡張できます。','背包已满！可在商店扩容。'],
'▶ 앞으로 나아가세요! GO!':['▶ Move forward! GO!','▶ 前へ進もう！GO！','▶ 向前走！GO！'],
'⚔ 중간보스 처치!':['⚔ Mid-boss defeated!','⚔ 中ボス撃破！','⚔ 击败中Boss！'],'등장!':['appears!','登場！','登场！'],
'⚠ 보스 돌진!':['⚠ Boss charge!','⚠ ボスの突進！','⚠ Boss冲锋！'],'⚠ 중간보스 돌진!':['⚠ Mid-boss charge!','⚠ 中ボスの突進！','⚠ 中Boss冲锋！'],
'보스가 부하를 소환했습니다!':['The boss summoned minions!','ボスが部下を召喚した！','Boss召唤了部下！'],
'레벨 업!':['Level Up!','レベルアップ！','升级！'],'획득!':['obtained!','獲得！','获得！'],'치명타!':['Critical!','会心！','暴击！'],
'공격력 UP!':['Attack UP!','攻撃力UP！','攻击力提升！'],
'방 코드를 입력하세요':['Enter a room code','部屋コードを入力','请输入房间代码'],
'파티장이 게임을 시작합니다!':['The host is starting the game!','ホストがゲームを開始します！','房主正在开始游戏！'],
'💚 파티원의 치유를 받았습니다!':['💚 Healed by a party member!','💚 味方に回復してもらった！','💚 受到队友治疗！'],
'💎 부활했습니다! (보석 30개 사용)':['💎 Revived! (30 gems used)','💎 復活！（ジェム30個使用）','💎 已复活！（消耗30宝石）'],
'보석이':['Need ','ジェムがあと','还差'],'개 부족해요':[' more gems','個不足','颗宝石'],
'가방 확장 +20칸':['Bag Expansion +20 slots','バッグ拡張 +20枠','背包扩容 +20格'],
'골드 주머니':['Gold Pouch','ゴールド袋','金币袋'],'초보자 패키지':['Starter Pack','初心者パック','新手礼包'],
'포션 5개':['5 Potions','ポーション5個','药水5瓶'],'최대 혜택':['Best Value','最大特典','最大优惠'],'인기':['Popular','人気','热门'],
'+10% 보너스':['+10% Bonus','+10%ボーナス','+10%奖励'],
'이미 가장 좋은 장비예요.':['Already your best gear.','すでに最良の装備です。','已经是最好的装备了。'],
'포션은 전투 중에 사용할 수 있어요.':['Potions can be used in battle.','ポーションは戦闘中に使えます。','药水可在战斗中使用。'],
'가방이 가득 차서 해제할 수 없어요. 상점에서 확장하세요.':['Bag is full, cannot unequip. Expand in shop.','バッグがいっぱいで解除不可。ショップで拡張を。','背包已满无法卸下，请在商店扩容。'],
'이 등급 이하 일괄 판매':['Bulk sell at/below this rarity','この等級以下を一括売却','批量出售该品级及以下'],
' 이하':[' or below','以下','及以下'],'판매 완료!':['sold!','売却完了！','出售完成！'],
'장착 완료!':['equipped!','装備完了！','装备完成！'],
'스탯이 올랐는지 가방에서 확인하세요.':['Check your stats in the bag.','ステータスはバッグで確認。','请在背包查看属性。'],
'부위 자동장착 완료!':['slots auto-equipped!','部位を自動装備完了！','个部位自动装备完成！'],
'✦ 전설 등장! ✦':['✦ Legendary! ✦','✦ 伝説登場！ ✦','✦ 传说登场！ ✦'],'✧ 영웅 등장! ✧':['✧ Heroic! ✧','✧ 英雄登場！ ✧','✧ 英雄登场！ ✧'],
'✦ 전설 장비를 뽑았어요! ✦':['✦ You pulled Legendary gear! ✦','✦ 伝説装備を引いた！ ✦','✦ 抽到传说装备！ ✦'],
'✧ 영웅 장비를 뽑았어요! ✧':['✧ You pulled Heroic gear! ✧','✧ 英雄装備を引いた！ ✧','✧ 抽到英雄装备！ ✧'],
'🎉 뽑기 결과':['🎉 Gacha Results','🎉 ガチャ結果','🎉 抽卡结果'],'개 획득':['obtained','個獲得','件获得'],
'카드에서 바로 장착할 수 있어요. 닫으면 상점으로 돌아갑니다.':['Equip from the cards. Close to return to the shop.','カードからすぐ装備できます。閉じるとショップに戻ります。','可在卡片上立即装备。关闭后返回商店。'],
'팝업에서 바로 장착할 수 있어요.':['Equip right away in the popup.','ポップアップからすぐ装備できます。','可在弹窗中立即装备。'],
'회 뽑기 완료! 최고 등급':['pull complete! Best rarity','回ガチャ完了！最高等級','抽完成！最高品级'],
'가방 공간이 부족해요':['Not enough bag space','バッグの空き不足','背包空间不足'],
'비우거나 아래에서 가방을 확장하세요.':['Clear space or expand below.','空けるか下で拡張してください。','请清理或在下方扩容。'],
'확률':['Rates','確率','概率'],'확률 보기':['View odds','確率を見る','查看概率'],
'10연차 영웅 이상 1개 보장 · 30회째 전설 확정':['10 pulls: 1 Hero+ guaranteed · Legendary at pull 30','10連で英雄以上1個保証 · 30回目で伝説確定','十连保底1个英雄以上 · 第30抽传说必得'],
'10회 뽑기 영웅 이상 1개 보장':['10 pulls guarantee 1 Hero+','10連は英雄以上1個保証','十连保底1个英雄以上'],'30회 천장 전설 보장 (현재':['Legendary pity at 30 (now ','30回天井で伝説保証（現在','30抽保底传说（当前'],
'추천 레벨':['Rec. Level','推奨レベル','推荐等级'],'몬스터':['Monsters','モンスター','怪物'],'마리':['','体','只'],
'클리어 보상':['Clear Rewards','クリア報酬','通关奖励'],'등장:':['Enemies:','登場:','登场：'],'다음:':['Next:','次:','下一关：'],
'처치':['Defeated','撃破','击杀'],'보스':['Boss','ボス','Boss'],'중간보스':['Mid-boss','中ボス','中Boss'],
'이(가) 기다리고 있습니다!':[' awaits!','が待ち受けている！','正在等待！'],'을(를) 처치하세요!':[' — defeat it!','を倒そう！',' — 击败它！'],
'을 처치하세요!':[' — defeat it!','を倒そう！',' — 击败它！'],'를 처치하세요!':[' — defeat it!','を倒そう！',' — 击败它！'],
'이 기다리고 있습니다!':[' awaits!','が待ち受けている！','正在等待！'],'가 기다리고 있습니다!':[' awaits!','が待ち受けている！','正在等待！'],
'⚔ 함정 지대 — 중간보스':['⚔ Trap Zone — Mid-boss','⚔ 罠地帯 — 中ボス','⚔ 陷阱地带 — 中Boss'],
'🚪 입구 — 첫 교전':['🚪 Entrance — First Clash','🚪 入口 — 初戦','🚪 入口 — 初次交战'],
'🌑 깊은 곳 — 매복 주의':['🌑 Depths — Beware Ambush','🌑 深部 — 待ち伏せ注意','🌑 深处 — 小心埋伏'],
'🔥 최심부 — 정예 출현':['🔥 Deepest — Elites Appear','🔥 最深部 — 精鋭出現','🔥 最深处 — 精英出现'],
'👹 보스전 — 최종 결전':['👹 Boss Battle — Final Clash','👹 ボス戦 — 最終決戦','👹 Boss战 — 最终决战'],
'🌙 달빛 없는 숲 · 고블린 소굴':['🌙 Moonless Forest · Goblin Den','🌙 月明かりなき森・ゴブリンの巣','🌙 无月森林·哥布林巢穴'],
'💎 빛나는 수정 · 박쥐 동굴':['💎 Glowing Crystals · Bat Cave','💎 光る水晶・コウモリ洞窟','💎 发光水晶·蝙蝠洞窟'],
'🌋 끓는 용암 · 화염 지대':['🌋 Boiling Lava · Flame Zone','🌋 沸く溶岩・炎地帯','🌋 沸腾熔岩·火焰地带'],
'❄ 눈보라 요새 · 얼어붙은 병사':['❄ Blizzard Fortress · Frozen Soldiers','❄ 吹雪の要塞・凍った兵士','❄ 暴风雪要塞·冻结士兵'],
'🏜 모래 유적 · 태양 사제':['🏜 Sand Ruins · Sun Priests','🏜 砂の遺跡・太陽神官','🏜 沙漠遗迹·太阳祭司'],
'🌊 빛 없는 심해 · 해저 신전':['🌊 Lightless Deep · Undersea Temple','🌊 光なき深海・海底神殿','🌊 无光深海·海底神殿'],
'☁ 구름 위 섬 · 하늘 해적':['☁ Island Above Clouds · Sky Pirates','☁ 雲上の島・空海賊','☁ 云端岛屿·天空海盗'],
'👹 어둠의 근원 · 마왕성':['👹 Source of Darkness · Demon Castle','👹 闇の根源・魔王城','👹 黑暗源头·魔王城'],
'숲 슬라임':['Forest Slime','森スライム','森林史莱姆'],'숲 고블린':['Forest Goblin','森ゴブリン','森林哥布林'],
'그림자 늑대':['Shadow Wolf','影狼','影狼'],'고블린 투사':['Goblin Brute','ゴブリン闘士','哥布林斗士'],
'고블린 대장 그루크':['Goblin Chief Gruk','ゴブリン大将グルク','哥布林首领格鲁克'],'고블린 투사장':['Goblin Champion','ゴブリン闘将','哥布林斗将'],
'동굴 박쥐':['Cave Bat','洞窟コウモリ','洞窟蝙蝠'],'수정 슬라임':['Crystal Slime','水晶スライム','水晶史莱姆'],
'광부 해골':['Miner Skeleton','鉱夫スケルトン','矿工骷髅'],'수정 술사':['Crystal Cultist','水晶術師','水晶术士'],
'수정 골렘 카르자':['Crystal Golem Karza','水晶ゴーレム・カルザ','水晶魔像卡尔扎'],'수정 수호자':['Crystal Guardian','水晶の守護者','水晶守护者'],
'용암 슬라임':['Lava Slime','溶岩スライム','熔岩史莱姆'],'화염 고블린':['Flame Goblin','炎ゴブリン','火焰哥布林'],
'불꽃 박쥐':['Ember Bat','炎コウモリ','火焰蝙蝠'],'용암 거인':['Lava Giant','溶岩巨人','熔岩巨人'],
'화산의 군주 이그니스':['Ignis, Lord of the Volcano','火山の君主イグニス','火山君主伊格尼斯'],'용암 투사':['Lava Brute','溶岩闘士','熔岩斗士'],
'설원 늑대':['Snow Wolf','雪原狼','雪原狼'],'얼어붙은 병사':['Frozen Soldier','凍った兵士','冻结士兵'],
'눈 슬라임':['Snow Slime','雪スライム','雪史莱姆'],'서리 술사':['Frost Cultist','霜術師','寒霜术士'],
'서리 기사 발두르':['Frost Knight Baldur','霜の騎士バルドゥル','寒霜骑士巴尔杜尔'],'서리 술사장':['Frost Archmage','霜の大術師','寒霜大术士'],
'유적 해골':['Ruin Skeleton','遺跡スケルトン','遗迹骷髅'],'사막 도적':['Desert Bandit','砂漠盗賊','沙漠盗贼'],
'모래 박쥐':['Sand Bat','砂コウモリ','沙漠蝙蝠'],'모래의 왕 아누비스':['Anubis, King of Sand','砂の王アヌビス','沙之王阿努比斯'],
'태양 대사제':['Sun High Priest','太陽大神官','太阳大祭司'],
'심해 해파리':['Deep Sea Jellyfish','深海クラゲ','深海水母'],'심해 가오리':['Deep Sea Ray','深海エイ','深海鳐鱼'],
'익사한 선원':['Drowned Sailor','溺れた船員','溺亡水手'],'심해 거인':['Deep Sea Giant','深海巨人','深海巨人'],
'심해의 여왕 네레이아':['Nereia, Queen of the Deep','深海の女王ネレイア','深海女王涅瑞亚'],'심해 파수꾼':['Deep Sea Warden','深海の番人','深海守望者'],
'하늘 박쥐':['Sky Bat','空コウモリ','天空蝙蝠'],'하늘 해적':['Sky Pirate','空海賊','天空海盗'],
'구름 늑대':['Cloud Wolf','雲狼','云狼'],'폭풍 술사':['Storm Cultist','嵐術師','风暴术士'],
'폭풍의 선장 제피르':['Zephyr, Storm Captain','嵐の船長ゼフィル','风暴船长泽菲尔'],'폭풍 부선장':['Storm Vice-Captain','嵐の副船長','风暴副船长'],
'마왕군 해골':['Demon Army Skeleton','魔王軍スケルトン','魔王军骷髅'],'어둠 술사':['Dark Cultist','闇術師','黑暗术士'],
'지옥 늑대':['Hell Wolf','地獄狼','地狱狼'],'마왕군 장교':['Demon Officer','魔王軍将校','魔王军军官'],
'마왕 아스모데우스':['Demon King Asmodeus','魔王アスモデウス','魔王阿斯莫德乌斯'],'마왕군 대장군':['Demon Grand General','魔王軍大将軍','魔王军大将军'],
'용기사':['Dragon Knight','竜騎士','龙骑士'],'쿨':['CD','クール','冷却'],'초':['s','秒','秒'],'개':['','個','个'],'칸':[' slots','枠','格'],
'현재':['Now ','現在','当前'],'최대 100칸':['max 100 slots','最大100枠','最多100格'],
'골드 +5,000 (판매·강화 자금)':['Gold +5,000 (selling/enhancing funds)','ゴールド+5,000（売却・強化資金）','金币+5,000（出售·强化资金）'],
'💎300 + 포션 5개 + 영웅 장비 1개':['💎300 + 5 Potions + 1 Heroic gear','💎300+ポーション5個+英雄装備1個','💎300+药水5瓶+英雄装备1件'],
'🧪 포션 5개를 가방에 넣었어요!':['🧪 5 potions added to bag!','🧪 ポーション5個をバッグへ！','🧪 5瓶药水已放入背包！'],
'🪙 골드 5,000개를 받았어요!':['🪙 Received 5,000 gold!','🪙 ゴールド5,000獲得！','🪙 获得5,000金币！'],
'💎 보석 충전은 출시 준비 중이에요. 실제 결제가 연결되면 열립니다.':['💎 Gem top-up is coming soon. It will open once real payments are connected.','💎 ジェム購入は準備中です。決済連携後に開きます。','💎 宝石充值为即将上线。接入真实支付后开放。'],
'🎁 패키지 구매는 출시 준비 중이에요. 실제 결제가 연결되면 열립니다.':['🎁 Package purchases are coming soon. They will open once real payments are connected.','🎁 パック購入は準備中です。決済連携後に開きます。','🎁 礼包购买为即将上线。接入真实支付后开放。'],
'📺 광고 보고 전체 초기화':['📺 Watch an ad to refill','📺 広告を見て全回復','📺 看广告全部恢复'],
'광고를 끝까지 시청하면 스태미나가 가득 찹니다.':['Watch the ad to the end to fill your stamina.','広告を最後まで視聴するとスタミナが満タンになります。','观看到最后即可将体力补满。'],
'광고 불러오는 중…':['Loading ad…','広告を読み込み中…','广告加载中…'],
'광고를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.':['Could not load the ad. Please try again in a moment.','広告を読み込めませんでした。しばらくしてからもう一度お試しください。','无法加载广告。请稍后再试。'],
'광고를 끝까지 시청해야 보상이 지급돼요.':['Watch the ad to the end to get the reward.','報酬を受け取るには広告を最後まで視聴してください。','需要完整观看广告才能获得奖励。'],
'📺 광고 시청 완료! ⚡ 스태미나 초기화 완료! 다시 입장해 주세요.':['📺 Ad complete! ⚡ Stamina refilled! You can enter again.','📺 広告視聴完了！⚡ スタミナ全回復！もう一度入場できます。','📺 广告观看完成！⚡ 体力已回满！可以再次入场了。'],
'아래에서 충전하거나 스테이지 첫 클리어·보스 처치로 모을 수 있어요.':['Charge below or earn from first clears/boss kills.','下で購入するか初クリア・ボス撃破で集めよう。','可在下方充值，或通过首通/Boss击杀获得。'],
'으로 확장됐어요!':[' slots!','枠に拡張！','格！'],'🎒 가방이':['🎒 Bag expanded to ','🎒 バッグが','🎒 背包扩容至'],
'정말 판매?':['Really sell?','本当に売却？','确定出售？'],'개를 팔까요? 한 번 더 누르면 판매돼요.':[' items? Tap again to sell.','個を売る？もう一度タップで売却。','件？再点一次出售。'],
'인벤토리 (I) — 장비 착용':['Inventory (I) — Equip gear','インベントリ (I) — 装備','背包 (I) — 装备'],
'캐릭터 이름 (비우면':['Character name (blank = ','キャラクター名（空欄=','角色名（留空='],
'대시 (쿨':['Dash (CD ','ダッシュ（クール','冲刺（冷却'],
'스태미나':['Stamina','スタミナ','体力'],'스태미나 — 눌러서 초기화':['Stamina — tap to refill','スタミナ — タップで回復','体力 — 点击恢复'],
'던전 입장마다':['Each dungeon entry costs ','ダンジョン入場ごとに','每次进入地牢消耗'],'소비':['','消費',''],
'일반 스테이지·특수 던전 공통':['normal & special dungeons','通常・特殊共通','普通与特殊地牢通用'],
'으로 전체 초기화':[' full refill','で全回復','全恢复'],
'보석 충전하러 가기':['Buy Gems','ジェム購入へ','去充值宝石'],
'이미 가득 찼어요':['Already full','すでに満タン','已经满了'],
'입장에':['Entry needs ','入場に','进入需要'],'필요해요':['','必要',''],
'부족해요':[' short','不足','不足'],
'보석으로 스태미나를 가득 채울 수 있어요. (':['Refill your stamina with gems. (','ジェムでスタミナを全回復できます。（','可用宝石回满体力。（'],
'보석 잔액':['Gem balance','ジェム残高','宝石余额'],
'초기화 완료! 다시 입장해 주세요':['Refilled! Please enter again','回復完了！もう一度入場してください','恢复完成！请重新进入'],
'스태미나 초기화':['Stamina refill','スタミナ回復','体力恢复'],
'입장 스태미나':['Entry stamina','入場スタミナ','进入体力'],
'1분마다 ⚡1 회복':['⚡1 every minute','1分ごとに⚡1回復','每分钟恢复⚡1'],'접속하지 않아도 회복돼요':['regenerates while offline','オフラインでも回復','离线也会恢复'],
'마력 망령':['Mana Wraith','魔力の亡霊','魔力亡灵'],'물리 면역!':['Physical immune!','物理無効！','物理免疫！'],'스킬·마법만 통해요':['Skills/magic only','スキル・魔法のみ有効','仅技能/魔法有效'],
'공격력 버프':['Attack Buff','攻撃力バフ','攻击力增益'],'방어력 버프':['Defense Buff','防御力バフ','防御力增益'],'이동속도 버프':['Speed Buff','移動速度バフ','移动速度增益'],
'고목 아치문':['Old Tree Arch','古木のアーチ門','古树拱门'],
'덩굴 고목 군락':['Vine Old Trees','蔓の古木群','藤蔓古树群'],
'가시덩굴 함정':['Thorn Vine Trap','茨の罠','荆棘陷阱'],
'고목 제단':['Old Tree Altar','古木の祭壇','古树祭坛'],
'고블린 왕좌':['Goblin Throne','ゴブリンの玉座','哥布林王座'],
'광산 입구 아치':['Mine Entrance Arch','鉱山入口アーチ','矿洞入口拱门'],
'수정 기둥 군락':['Crystal Pillars','水晶柱群','水晶柱群'],
'낙석 함정 장치':['Falling Rock Trap','落石罠装置','落石陷阱'],
'거대 수정 제단':['Giant Crystal Altar','巨大水晶祭壇','巨型水晶祭坛'],
'수정 골렘 왕좌':['Crystal Golem Throne','水晶ゴーレム玉座','水晶魔像王座'],
'용암 다리 입구':['Lava Bridge Gate','溶岩橋入口','熔岩桥入口'],
'현무암 기둥 숲':['Basalt Pillar Forest','玄武岩柱の森','玄武岩柱林'],
'분출 함정 장치':['Eruption Trap','噴出罠装置','喷发陷阱'],
'흑요석 제단':['Obsidian Altar','黒曜石祭壇','黑曜石祭坛'],
'화산 군주 왕좌':['Volcano Lord Throne','火山君主玉座','火山君主王座'],
'요새 성문':['Fortress Gate','要塞の城門','要塞城门'],
'얼음 기둥·망루':['Ice Pillars & Watchtower','氷柱・物見櫓','冰柱·瞭望塔'],
'얼음 가시 함정':['Ice Spike Trap','氷棘の罠','冰刺陷阱'],
'서리 기사 제단':['Frost Knight Altar','霜騎士祭壇','寒霜骑士祭坛'],
'서리 왕좌':['Frost Throne','霜の玉座','寒霜王座'],
'유적 오벨리스크 문':['Obelisk Gate','オベリスク門','方尖碑门'],
'피라미드·기둥 군락':['Pyramid & Pillars','ピラミッド・柱群','金字塔·柱群'],
'모래 가시 함정':['Sand Spike Trap','砂棘の罠','沙刺陷阱'],
'태양 제단':['Sun Altar','太陽祭壇','太阳祭坛'],
'파라오 왕좌':['Pharaoh Throne','ファラオ玉座','法老王座'],
'산호 신전 아치':['Coral Temple Arch','珊瑚神殿アーチ','珊瑚神殿拱门'],
'산호 기둥 군락':['Coral Pillars','珊瑚柱群','珊瑚柱群'],
'조개·닻 함정':['Shell & Anchor Trap','貝・錨の罠','贝壳·锚陷阱'],
'심해 진주 제단':['Deep Pearl Altar','深海真珠祭壇','深海珍珠祭坛'],
'심해 여왕 왕좌':['Deep Queen Throne','深海女王玉座','深海女王王座'],
'구름 다리 입구':['Cloud Bridge Gate','雲橋入口','云桥入口'],
'떠섬·돛대 군락':['Sky Isles & Masts','浮島・マスト群','浮岛·桅杆群'],
'번개 쇠사슬 함정':['Lightning Chain Trap','雷鎖の罠','闪电锁链陷阱'],
'폭풍 제단':['Storm Altar','嵐祭壇','风暴祭坛'],
'해적 선장 왕좌':['Pirate Captain Throne','海賊船長玉座','海盗船长王座'],
'마왕성 성문':['Demon Castle Gate','魔王城の城門','魔王城城门'],
'성탑·스테인드글라스':['Towers & Stained Glass','城塔・ステンドグラス','城塔·彩窗'],
'철창 함정 장치':['Iron Cage Trap','鉄格子罠装置','铁笼陷阱'],
'악마 제단':['Demon Altar','悪魔祭壇','恶魔祭坛'],
'마왕 왕좌':['Demon King Throne','魔王玉座','魔王王座'],
};
/* 3단계 메뉴 개편 신규 문자열 (허브 · 스킬 · 출석/미션/우편함) */
Object.assign(I18N_DICT, {
  '메인 로비':['Main Lobby','メインロビー','主大厅'],
  '출석':['Attendance','出席','签到'],'미션':['Missions','ミッション','任务'],'우편함':['Mailbox','メールボックス','邮箱'],
  '던전 출격':['Sortie','ダンジョン出撃','地牢出击'],'장비 · 가방':['Gear · Bag','装備・カバン','装备·背包'],
  '스킬':['Skills','スキル','技能'],'상점 · 보상':['Shop · Rewards','ショップ・報酬','商店·奖励'],
  '전투력':['Power','戦闘力','战斗力'],'직업 변경':['Change Class','クラス変更','更换职业'],'← 로비':['← Lobby','← ロビー','← 大厅'],'← 로비로':['← To Lobby','← ロビーへ','← 返回大厅'],
  '스킬 강화':['Skill Up','スキル強化','技能强化'],'스킬 슬롯':['Skill Slots','スキルスロット','技能槽位'],
  '오늘 출석 체크':['Check In Today','今日の出席チェック','今日签到'],'받기':['Claim','受け取る','领取'],'받음':['Claimed','受取済','已领取'],
  '진행 중':['In Progress','進行中','进行中'],'메인 메뉴':['Main Menu','メインメニュー','主菜单'],
  '오늘의 미션':['Daily Missions','今日のミッション','今日任务'],
});
/* v3.0.5 신규 문자열 (설정: 화면 흔들림 토글) */
Object.assign(I18N_DICT, {
  '화면 흔들림: 켜짐':['Screen Shake: On','画面揺れ: オン','画面震动: 开'],
  '화면 흔들림: 꺼짐':['Screen Shake: Off','画面揺れ: オフ','画面震动: 关'],
  '화면 흔들림':['Screen Shake','画面揺れ','画面震动'],
  '타격·보스 등장 시 카메라 흔들림 효과를 켜거나 끕니다.':['Turns camera shake on hits and boss entrances on or off.','攻撃・ボス登場時の画面揺れを切り替えます。','开关攻击与首领登场时的镜头震动效果。'],
});
const LANGS = ['ko','en','ja','zh'];
function deviceLang() {
  const list = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || 'en'];
  for (const raw of list) { const code = String(raw || '').toLowerCase().split('-')[0];
    if (LANGS.includes(code)) return code; }
  return 'en';
}
function curLang() { return save.lang && save.lang !== 'auto' && LANGS.includes(save.lang) ? save.lang : deviceLang(); }
const _i18nKeys = Object.keys(I18N_DICT).sort((a,b) => b.length - a.length);
function trText(s) {
  if (typeof s !== 'string' || !/[가-힣]/.test(s)) return s;
  const lang = curLang(); if (lang === 'ko') return s;
  const li = LANGS.indexOf(lang) - 1;
  let out = s;
  for (const ko of _i18nKeys) { if (out.includes(ko)) out = out.split(ko).join(I18N_DICT[ko][li]); }
  return out;
}
const _i18nOrig = new WeakMap(), _i18nAttr = new WeakMap();
let _i18nApplying = false;
function translateSubtree(root) {
  if (!root || _i18nApplying) return;
  _i18nApplying = true;
  try {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      const cur = node.nodeValue;
      if (!_i18nOrig.has(node) || (/[가-힣]/.test(cur) && cur !== trText(_i18nOrig.get(node)))) _i18nOrig.set(node, cur);
      const next = trText(_i18nOrig.get(node));
      if (cur !== next) node.nodeValue = next;
    });
    const els = root.querySelectorAll ? root.querySelectorAll('[placeholder],[title],[aria-label]') : [];
    els.forEach(el => {
      ['placeholder','title','aria-label'].forEach(attr => {
        const cur = el.getAttribute(attr); if (!cur) return;
        let rec = _i18nAttr.get(el); if (!rec) { rec = {}; _i18nAttr.set(el, rec); }
        if (!rec[attr] || (/[가-힣]/.test(cur) && cur !== trText(rec[attr]))) rec[attr] = cur;
        const next = trText(rec[attr]); if (cur !== next) el.setAttribute(attr, next);
      });
    });
    document.title = trText('던전 블레이즈 (DUNGEON BLAZE) — 끝을 향한 4인 파티 액션');
    document.documentElement.lang = curLang() === 'zh' ? 'zh-CN' : curLang();
  } finally { _i18nApplying = false; }
}
let _i18nObserver = null;
function startI18nObserver() {
  if (_i18nObserver || typeof MutationObserver === 'undefined') return;
  _i18nObserver = new MutationObserver(muts => {
    if (_i18nApplying) return;
    const roots = new Set();
    muts.forEach(m => { if (m.type === 'characterData') roots.add(m.target.parentNode || document.body);
      m.addedNodes && m.addedNodes.forEach(n => roots.add(n.nodeType === 1 ? n : (n.parentNode || document.body))); });
    roots.forEach(r => { if (r && r.nodeType === 1) translateSubtree(r); });
  });
  _i18nObserver.observe(document.body, { childList: true, subtree: true, characterData: true });
}
function applyLanguage() {
  document.querySelectorAll('#lang-options .lang-btn').forEach(b =>
    b.classList.toggle('sel', b.dataset.lang === (save.lang || 'auto')));
  translateSubtree(document.body);
  if (typeof fitStageTitle === 'function') fitStageTitle();
}
function setLanguage(lang) {
  save.lang = LANGS.includes(lang) || lang === 'auto' ? lang : 'auto'; persist(); applyLanguage();
  if (typeof buildJobCards === 'function' && G && G.screen === 'job') buildJobCards();
  if (typeof buildDungeonTabs === 'function' && G && G.screen === 'lobby') { buildDungeonTabs(); buildStageCards(); buildPartySlots(); updateLobbyTop(); }
  if (typeof updateHub === 'function' && G && G.screen === 'hub') updateHub();
  if (typeof updateHud === 'function' && G && G.screen === 'game') updateHud();
  translateSubtree(document.body);
}
let _settingsWasPaused = false;
function openSettings() {
  _settingsWasPaused = !!(typeof G !== 'undefined' && G.paused);
  if (typeof G !== 'undefined' && G.screen === 'game') G.paused = true;
  $('screen-settings').classList.remove('hidden'); applyLanguage(); syncShakeToggle();
}
/* v3.0.5: 설정 → 화면 흔들림 토글 (기존 세이브에 screenShake 가 없으면 ON 으로 동작) */
function syncShakeToggle() {
  const b = $('btn-shake-toggle'), l = $('shake-toggle-label'); if (!b) return;
  const on = save.screenShake !== false;
  b.classList.toggle('sel', on);
  if (l) l.textContent = on ? '화면 흔들림: 켜짐' : '화면 흔들림: 꺼짐';
}
function closeSettings() {
  $('screen-settings').classList.add('hidden');
  if (typeof G !== 'undefined' && G.screen === 'game' && !_settingsWasPaused &&
      $('screen-inv').classList.contains('hidden') && $('screen-shop').classList.contains('hidden')) G.paused = false;
}

/* 버그 수정: 예전 버전이 이름 칸이 비면 직업명(예: 검사)을 캐릭터 이름으로 저장해,
   다른 직업(창술사)을 골라도 로비·파티 슬롯에 옛 직업명이 이름처럼 남았다.
   저장된 이름이 직업명과 같으면 자동 저장된 것으로 보고 비운다(표시는 현재 직업명). */
if (JOBS.some(j => j.name === save.name)) { save.name = ''; }
if (save.gems === undefined) save.gems = 300;            // 과금 재화(보석) — 기존 세이브에도 시작 보석 지급
if (!save.invCap) save.invCap = 40;
if (save.gachaPity === undefined) save.gachaPity = 0;
/* 해금 진행도 정합성 복구:
   해금(unlocked)은 저장값을 그대로 믿지 않고 클리어 기록(cleared)에서만 도출한다.
   예전 '전체 해금' 테스트 버튼이나 마이그레이션이 만든 오염 세이브
   (전 스테이지 헬 클리어 / 0~38 노멀 클리어인데 캐릭터 레벨이 한참 낮음)는
   레벨로 도달 가능한 범위까지만 남기고 1회 복구한다. */
function sanitizeProgress() {
  // 사용자 요청(2026-12-28): 스테이지 진행만 처음부터 다시 시작하도록 기존 세이브를 1회 리셋한다.
  // 캐릭터 레벨·장비·인벤토리·재화는 유지하고, 이후 새 진행은 다시 리셋되지 않는다.
  if (!save.progressReset20261228) {
    save.progressReset20261228 = 1;
    save.cleared = {};
    save.unlocked = 0;
    save.diff = 0;
  }
  if (!save.cleared || typeof save.cleared !== 'object') save.cleared = {};
  // 키·값 정규화 (0~39 스테이지, 0노멀/1하드/2헬)
  const clean = {};
  Object.keys(save.cleared).forEach(k => {
    const i = Number(k), v = save.cleared[k];
    if (Number.isInteger(i) && i >= 0 && i < 40 && Number.isInteger(v) && v >= 0 && v <= 2) clean[i] = v;
  });
  save.cleared = clean;
  // 난이도 도입 전 세이브: 클리어 기록이 없고 unlocked만 있으면 지나온 스테이지를 노멀 클리어로 인정
  if (!Object.keys(save.cleared).length && save.unlocked > 0)
    for (let i = 0; i < Math.min(save.unlocked, 40); i++) save.cleared[i] = 0;
  if (!save.progressFixV2) {
    save.progressFixV2 = 1;
    const maxLv = Math.max(1, ...Object.values(save.chars || {}).map(c => (c && c.level) || 1));
    const allHell = Array.from({ length: 40 }, (_, i) => save.cleared[i] === 2).every(Boolean);
    const migrationArtifact = save.cleared[39] === undefined &&
      Array.from({ length: 39 }, (_, i) => save.cleared[i] === 0).every(Boolean);
    if ((allHell || migrationArtifact) && maxLv < 30) {
      // 실제 클리어로 볼 수 없는 기록: 권장 레벨이 캐릭터 레벨보다 낮은 스테이지까지만 유지
      Object.keys(save.cleared).forEach(k => { if (BALANCE.recLevel(Number(k)) >= maxLv) delete save.cleared[k]; });
    }
  }
  // 스테이지는 순서대로만 열리므로, 첫 미클리어 뒤의 기록은 버린다 (건너뛴 클리어 무효)
  let prefix = 0;
  while (prefix < 40 && save.cleared[prefix] !== undefined) prefix++;
  Object.keys(save.cleared).forEach(k => { if (Number(k) >= prefix) delete save.cleared[k]; });
  save.unlocked = Math.min(39, prefix);   // 다음 도전 스테이지 (전부 클리어면 39)
}
sanitizeProgress();
if (save.diff === undefined) save.diff = 0;
if (!save.materials || typeof save.materials !== 'object') save.materials = { ore: 0, crystal: 0, core: 0 };
MATERIALS.forEach(m => { if (typeof save.materials[m.id] !== 'number') save.materials[m.id] = 0; });
if (!save.special || typeof save.special !== 'object') save.special = { date: '', used: {} };
if (!save.special.used || typeof save.special.used !== 'object') save.special.used = {};
/* 스태미나 마이그레이션: 기존 세이브는 가득 찬 상태로 시작.
   lastAt(마지막 회복 기준 시각)이 없으면 지금부터 1분 회복을 센다 (과거분 소급 없음). */
if (!save.stamina || typeof save.stamina !== 'object') save.stamina = { cur: STAMINA_MAX, adDate: '', lastAt: Date.now() };
if (typeof save.stamina.cur !== 'number' || !isFinite(save.stamina.cur)) save.stamina.cur = STAMINA_MAX;
save.stamina.cur = clamp(Math.round(save.stamina.cur), 0, STAMINA_MAX);
if (typeof save.stamina.adDate !== 'string') save.stamina.adDate = '';
if (typeof save.stamina.lastAt !== 'number' || !isFinite(save.stamina.lastAt) || save.stamina.lastAt > Date.now()) save.stamina.lastAt = Date.now();
persist();
/* ================= 스태미나 (입장 소비 · 1분마다 1 회복 · 보석 초기화) =================
   P0 패치: 광고 보상 무료 초기화(5초 후 지급)를 제거했다 — 광고 보상 버튼은 '출시 준비 중' 안내만 하고 지급하지 않는다.
   초기화는 보석 STAMINA_REFILL_GEMS개로만 가능하다. (세이브 필드 stamina.adDate 는 구버전 호환용으로 유지)
   자연 회복: 1분마다 ⚡1. lastAt 기준으로 계산하므로 게임에 접속하지 않아도
   다음 접속 때 지난 시간만큼 한꺼번에 회복된다 (가득 차면 초과분은 쌓이지 않음). */
function staminaToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function syncStaminaRegen(now = Date.now()) {
  const st = save.stamina;
  st.cur = clamp(Math.round(st.cur), 0, STAMINA_MAX);
  if (st.cur >= STAMINA_MAX) { st.lastAt = now; return 0; }   // 가득 차면 회복 타이머를 지금으로 리셋 (초과분 적립 금지)
  if (!st.lastAt || st.lastAt > now) { st.lastAt = now; persist(); return 0; }
  const gained = Math.floor((now - st.lastAt) / STAMINA_REGEN_MS);
  if (gained <= 0) return 0;
  const before = st.cur;
  st.cur = Math.min(STAMINA_MAX, st.cur + gained);
  st.lastAt = st.cur >= STAMINA_MAX ? now : st.lastAt + gained * STAMINA_REGEN_MS;   // 남은 초는 다음 회복에 이어짐
  persist();
  return st.cur - before;
}
function staminaCur() { syncStaminaRegen(); return clamp(Math.round(save.stamina.cur), 0, STAMINA_MAX); }
function staminaNextRegenSec() {
  if (staminaCur() >= STAMINA_MAX) return 0;
  return Math.max(1, Math.ceil((save.stamina.lastAt + STAMINA_REGEN_MS - Date.now()) / 1000));
}
let staminaNeed = 0, staminaHint = '';   // staminaHint: 광고 보상 '출시 준비 중' 안내(다음 renderStamina 에도 유지)
function updateStaminaUI() {
  const cur = staminaCur(), pct = cur / STAMINA_MAX * 100;
  [['lobby-stamina', 'lobby-stamina-num', 'lobby-stamina-fill'],
   ['hub-stamina', 'hub-stamina-num', 'hub-stamina-fill'],
   ['shop-stamina', 'shop-stamina-num', null]].forEach(([pill, num, fill]) => {
    const el = $(pill); if (!el) return;
    el.classList.toggle('low', cur < STAMINA_COST);
    const n = $(num); if (n) n.textContent = `${cur}/${STAMINA_MAX}`;
    const f = fill && $(fill); if (f) f.style.width = pct + '%';
  });
  const solo = $('btn-start-solo'), party = $('btn-start-party');
  if (solo) solo.innerHTML = `⚔ 게임 시작<br><small style="font-size:14px">⚡ ${STAMINA_COST}</small>`;
  if (party) party.textContent = `▶ 파티로 시작 · ⚡ ${STAMINA_COST}`;
}
function renderStamina() {
  const cur = staminaCur(), full = cur >= STAMINA_MAX;
  $('stamina-fill').style.width = (cur / STAMINA_MAX * 100) + '%';
  $('stamina-bar').classList.toggle('full', full);
  $('stamina-num').textContent = `⚡ ${cur}/${STAMINA_MAX}`;
  $('stamina-desc').innerHTML =
    `던전 입장마다 <b style="color:#8fe38f">⚡ ${STAMINA_COST}</b> 소비 (일반 스테이지·특수 던전 공통)<br>` +
    `⏱ <b>1분마다 ⚡1 회복</b> · 접속하지 않아도 회복돼요` + (full ? '' : ` (다음 회복까지 ${staminaNextRegenSec()}초)`) + `<br>` +
    `초기화하면 <b>⚡ ${STAMINA_MAX}</b>까지 가득 차요.`;
  $('stamina-msg').textContent = staminaHint || (full ? '이미 가득 찼어요'
    : staminaNeed > cur ? `입장에 ⚡ ${staminaNeed} 필요해요. 현재 ⚡ ${cur}라 ⚡ ${staminaNeed - cur} 부족해요.` : '');
  // 광고 초기화 (v3.0.7): AdMob 보상형 광고 — Rewarded 콜백이 왔을 때만 스태미나를 지급한다.
  const adBtn = $('btn-stamina-ad'), adBusy = AdSys.rewardBusy();
  adBtn.textContent = adBusy ? '광고 불러오는 중…' : '📺 광고 보고 전체 초기화';
  adBtn.classList.remove('locked');
  adBtn.disabled = full || adBusy;
  $('stamina-ad-note').textContent = '광고를 끝까지 시청하면 스태미나가 가득 찹니다.';
  const paidBtn = $('btn-stamina-paid');
  paidBtn.textContent = `💎 ${STAMINA_REFILL_GEMS}으로 전체 초기화`;
  paidBtn.disabled = full || save.gems < STAMINA_REFILL_GEMS;
  $('stamina-paid-note').textContent = save.gems < STAMINA_REFILL_GEMS
    ? `보석이 ${STAMINA_REFILL_GEMS - save.gems}개 부족해요. (보석 잔액 💎 ${fmt(save.gems)})`
    : `보석으로 스태미나를 가득 채울 수 있어요. (보석 잔액 💎 ${fmt(save.gems)})`;
  $('btn-stamina-shop').classList.toggle('hidden', full || save.gems >= STAMINA_REFILL_GEMS);
  updateStaminaUI();
}
function openStamina(need) {
  staminaNeed = need || 0; staminaHint = '';
  renderStamina();
  $('screen-stamina').classList.remove('hidden');
}
function closeStamina() { $('screen-stamina').classList.add('hidden'); staminaNeed = 0; staminaHint = ''; }
function afterStaminaRefill(msg) {
  save.stamina.cur = STAMINA_MAX; save.stamina.lastAt = Date.now();
  persist(); AudioSys.sfx('levelup');
  renderStamina(); updateLobbyTop();
  if (!$('screen-special').classList.contains('hidden')) renderSpecial();
  if (!$('screen-shop').classList.contains('hidden')) renderShop();
  if (G.screen === 'lobby') buildStageCards();
  toast(msg, 3000);
}
/* v3.0.7: 확률형 아이템(장비 뽑기·장비 강화) 확률 공개 — 공식 확률표 페이지를 인앱 브라우저로 열고 닫으면 게임으로 복귀
   · 우선순위 1(Android APK): @capacitor/browser — Android Chrome Custom Tab(별도 액티비티).
     상단 ✕ 를 누르면 액티비티가 끝나고 게임 WebView 는 그대로 살아 있어 즉시 인게임으로 돌아온다.
     Custom Tab 이 동안 앱은 백그라운드 상태가 되므로 기존 appStateChange/onPause 훅이 BGM·SFX 를 즉시 정지하고, 복귀 시 재개한다.
   · 웹 미리보기: window.open(_blank) 새 탭. 그 외 실패 시 외부 URL 로 이동(브라우저/시스템 링크 폴백). */
const RATES_URL = 'https://jinguni.com/rates/dungeon-blaze/';
/* 대만(번체) 고정 문구 — 기회형 상품 고지. 번체 로케일을 따로 열 때도 이 문구를 그대로 유지한다. */
const RATES_TW_NOTICE = '此為機會中獎商品，消費者購買或參與活動不代表即可獲得特定商品。';
function browserPlugin() {
  try {
    const cap = window.Capacitor;
    if (!cap || !cap.Plugins) return null;
    if (typeof cap.isNativePlatform === 'function' && !cap.isNativePlatform()) return null;
    const B = cap.Plugins.Browser;
    return (B && typeof B.open === 'function') ? B : null;
  } catch (e) { return null; }
}
function openRates() {
  AudioSys.sfx('click');
  const B = browserPlugin();
  if (B) {
    try {
      const p = B.open({ url: RATES_URL, presentationStyle: 'fullscreen', toolbarColor: '#0d0a1e' });
      if (p && p.catch) p.catch(() => { try { window.location.href = RATES_URL; } catch (e) {} });
      return;   // Custom Tab → ✕ 닫기 시 액티비티 종료, 게임 상태 그대로 복귀
    } catch (e) {}
  }
  try {
    const w = window.open(RATES_URL, '_blank', 'noopener');
    if (w) return;
  } catch (e) {}
  try { window.location.href = RATES_URL; } catch (e) {}
}

/* v3.0.7: 광고 시청 보상은 AdSys.rewardStamina() 가 처리한다 — 광고를 끝까지 시청해 Rewarded 콜백이 왔을 때만 지급. */
function paidStaminaRefill() {
  if (staminaCur() >= STAMINA_MAX) { renderStamina(); return; }
  if (save.gems < STAMINA_REFILL_GEMS) { renderStamina(); return; }
  save.gems -= STAMINA_REFILL_GEMS; staminaHint = '';
  afterStaminaRefill(`💎 ${STAMINA_REFILL_GEMS} 사용! ⚡ 스태미나 초기화 완료! 다시 입장해 주세요. (잔액 💎 ${fmt(save.gems)})`);
}
/* 입장 직전에만 호출: 부족하면 팝업을 열고 false (다른 재화·횟수는 차감하지 않음) */
function spendStamina() {
  if (staminaCur() < STAMINA_COST) { openStamina(STAMINA_COST); return false; }
  save.stamina.cur = staminaCur() - STAMINA_COST;
  persist(); updateStaminaUI();
  dailyInc('run');
  return true;
}
function checkStamina() {   // 파티 시작처럼 '보내기 전' 확인용 (차감 없음)
  if (staminaCur() < STAMINA_COST) { openStamina(STAMINA_COST); return false; }
  return true;
}
/* 스테이지별 난이도: cleared[stageIdx]=클리어한 최고 난이도(0노멀/1하드/2헬), 없으면 -1.
   노멀은 스테이지 해금으로, 하드는 그 스테이지 노멀 클리어, 헬은 하드 클리어로 열린다. */
function clearedDiff(stageIdx) { const v = save.cleared[stageIdx]; return v === undefined ? -1 : v; }
function diffUnlocked(stageIdx, diff) {
  if (stageIdx > save.unlocked) return false;
  return diff === 0 || clearedDiff(stageIdx) >= diff - 1;
}
function maxUnlockedDiff(stageIdx) { return diffUnlocked(stageIdx, 2) ? 2 : diffUnlocked(stageIdx, 1) ? 1 : 0; }
function curDiff() { return DIFFS[clamp(G.diff || 0, 0, 2)]; }
function invCap() { return save.invCap || 40; }
function displayName() { return save.name || (G.job ? G.job.name : ''); }
function syncNameFromInput() { save.name = $('input-name').value.trim(); persist(); }
function charSave(jobId) {
  if (!save.chars[jobId]) save.chars[jobId] = { level: 1, exp: 0, gold: 100, inventory: [], equip: { weapon: null, armor: null, acc: null }, colors: { equip: null, skin: null, hair: null } };
  if (!save.chars[jobId].colors) save.chars[jobId].colors = { equip: null, skin: null, hair: null };
  const ch0 = save.chars[jobId];
  [...(ch0.inventory || []), ...Object.values(ch0.equip || {})].forEach(it => {
    if (it && it.slot !== 'potion' && it.rarity >= 2 && it.setId === undefined)
      it.setId = clamp(Math.floor((it.tier || 0) / 5), 0, 7);   // 기존 희귀 이상 장비도 세트로 인정
  });
  return ch0;
}
const G = {
  screen: 'title', job: null, dungeonTab: 0, stageIdx: 0, diff: 0, lobbyView: 'world',
  player: null, enemies: [], projectiles: [], particles: [], texts: [], drops: [], effects: [], skillEvents: [],
  camX: 0, shake: 0, hitstop: 0, slowmo: 0, slowScale: 0.35, time: 0, stage: null, waveIdx: 0, gates: [], kills: 0, totalMobs: 0,
  combo: 0, comboTimer: 0, paused: false, cleared: false, bossRef: null,
  cinema: null,   // 궁극기 임팩트 연출(짧은 화면 암전 + 집중선 + 타이틀) — 1.5단계
  remote: new Map(), party: { roomId: null, playerId: null, host: false, members: [], es: null },
  keys: {}, joy: { x: 0, y: 0, active: false }, atkHeld: false,
  titleReady: false, jobFromHub: false,
};
const WORLD_W = 5400, LANE_TOP = 338, LANE_BOT = 502;   // 스테이지 길이 2배 (구간 수·몬스터 수·맵 폭 모두 2배)
/* 1.55단계: Y/Z축 깊이 원근 스케일링 완전 제거 — 위/아래 레인 어느 깊이에서도 균일 크기(scale = 1 고정).
   (기존: 0.78 ~ 1.20 로 y 에 따라 커졌다 작아졌다 → 레인과 무관하게 항상 1) */
const depthAt = y => 1;
/* 전 캐릭터·적 공통 기준 좌표계: (x,y)=발밑 중심. 높이/중심/무기 높이는 여기서만 정한다.
   스프라이트 원본 비율이 달라도 발밑·몸통 중심·무기 높이·피격 중심은 동일 기준을 쓴다. */
const ANCHOR = { heroH:124, enemyH:112, center:62, weapon:78, head:106, laneHalf:54, hitHalfX:38, hitHalfY:60 };
const bodyCenterY = y => y - ANCHOR.center * depthAt(y);
const weaponY = y => y - ANCHOR.weapon * depthAt(y);
const headY = y => y - ANCHOR.head * depthAt(y);
function scheduleSkill(delay, fn){ (G.skillEvents = G.skillEvents || []).push({ t: delay, fn }); }
/* v3.0.5 타격감: 히트스톱·보스 처치 슬로우모션 설정기 (상한으로 시간이 영영 멈추지 않게 보호)
   - 일반 타격 30ms / 크리티컬·강타 65ms / 스킬 마무리·보스 처치 90~100ms */
const HITSTOP_MAX = 0.11, SLOWMO_MAX = 0.55;
function hitstop(sec) { if (sec > 0) G.hitstop = Math.min(HITSTOP_MAX, Math.max(G.hitstop, sec)); }
function bossSlowmo(sec) { G.slowmo = Math.min(SLOWMO_MAX, Math.max(G.slowmo, sec || 0.45)); G.slowScale = 0.35; }
/* 보스 HP 바: 폭·% 숫자·저체력(30% 이하) 위험 펄스 */
function updateBossBar(e) {
  const pct = clamp(e.hp / e.maxHp * 100, 0, 100);
  const f = $('boss-fill'); if (f) f.style.width = pct + '%';
  const t = $('boss-hp'); if (t) t.textContent = Math.ceil(pct) + '%';
  const bar = $('boss-bar'); if (bar) bar.classList.toggle('rage', e.hp > 0 && pct <= 30);
}
/* 보스 등장 경고 배너 (roar SFX·카메라 흔들림과 같은 순간에 표시) */
function showBossWarn(name, ms) {
  const el = $('boss-warn'); if (!el) return;
  $('boss-warn-name').textContent = name || '';
  el.classList.remove('hidden');
  clearTimeout(el._h); el._h = setTimeout(() => el.classList.add('hidden'), ms || 2200);
}
function hideBossWarn() { const el = $('boss-warn'); if (el) { clearTimeout(el._h); el.classList.add('hidden'); } }
/* 3D식 회전: dir(±1)이 아니라 yaw 각도를 스프링으로 돌린다.
   face=cos(yaw) (정면 폭), turnAmt=|sin(yaw)| (옆/뒤를 지나는 정도).
   뒤돌 때 종이처럼 뒤집히지 않고 몸통 두께를 유지하며 피벗 스텝을 밟는다. */
function updateFacing(ent, dt, fast) {
  if (ent.yaw === undefined) { ent.yaw = ent.dir > 0 ? 0 : Math.PI; ent.yawVel = 0; }
  const target = ent.dir > 0 ? 0 : Math.PI;
  let diff = ((target - ent.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  // 방향 전환 디벨롭: 스프링 진동 대신 각속도 상한 + 감쇠로 정면/후면을 지나며
  // 일정하게 돌아선다. 전환 시작 방향(turnSign)을 기록해 정면(밝음)/후면(어둠) 음영을 가른다.
  if (Math.abs(diff) > 0.35) ent.turnSign = Math.sign(diff);
  const maxVel = fast ? 19 : 13.5;                          // 플레이어는 약 0.28초에 반 바퀴 (전환 반응 빠르게)
  const desired = clamp(diff * 20, -maxVel, maxVel);         // 목표 근처에서 감속 (오버슈트 없음)
  ent.yawVel = (ent.yawVel || 0) + (desired - (ent.yawVel || 0)) * Math.min(1, dt * 22);
  if (Math.abs(diff) < 0.012 && Math.abs(ent.yawVel) < 0.25) { ent.yaw = target; ent.yawVel = 0; }
  else ent.yaw += ent.yawVel * dt;
  ent.face = Math.cos(ent.yaw);
  ent.turnAmt = Math.abs(Math.sin(ent.yaw));
  ent.turnPhase = clamp(1 - Math.abs(diff) / Math.PI, 0, 1); // 0=전환 시작, 1=완료
  return ent;
}
/* ================= 아이템 생성 ================= */
let itemSeq = Date.now() % 100000;
function rollRarity(stageIdx, bonus = 0) {
  const w = BALANCE.rarityWeights(stageIdx).map((v, i) => v * (i >= 2 ? 1 + bonus : 1));
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < 5; i++) { r -= w[i]; if (r <= 0) return i; }
  return 0;
}
function setOf(it) { return it && it.setId !== undefined && typeof ITEM_SETS !== 'undefined' ? ITEM_SETS[it.setId] : null; }
function setCounts(ch) {
  const counts = {};
  Object.values(ch.equip || {}).forEach(it => { if (it && it.setId !== undefined) counts[it.setId] = (counts[it.setId] || 0) + 1; });
  return counts;
}
function setInfoText(it, ch) {
  const set = setOf(it); if (!set) return '';
  const count = ch ? (setCounts(ch)[it.setId] || 0) : 0;
  return `🧩 ${set.name} 세트 (${count}/3) · 2개: ${set.desc[2]} · 3개: ${set.desc[3]}`;
}
function makeItem(stageIdx, opts = {}) {
  const dungeonIdx = Math.floor(stageIdx / 5), dungeon = DUNGEONS[dungeonIdx];
  const slot = opts.slot || pick(['weapon', 'weapon', 'armor', 'armor', 'acc']);
  const rarity = opts.rarity !== undefined ? opts.rarity : rollRarity(stageIdx, opts.bonus || 0);
  const kind = pick(ITEM_SLOTS[slot].names);
  // 세트 확률: 고급 12% · 희귀 45% · 영웅 75% · 전설 100% (뽑기/드롭 공통)
  const setChance = [0, .12, .45, .75, 1][rarity];
  const setId = opts.setId !== undefined ? opts.setId : (Math.random() < setChance ? dungeonIdx : undefined);
  const set = setId !== undefined && typeof ITEM_SETS !== 'undefined' ? ITEM_SETS[setId] : null;
  const item = { uid: ++itemSeq, slot, rarity, tier: stageIdx, kind,
    name: set ? `${set.name} ${kind}` : `${dungeon.itemPrefix} ${kind}`, stats: {} };
  if (set) item.setId = setId;
  // 등급별 스탯: 주스탯 배율 + 등급이 오를수록 부가 스탯이 하나씩 붙음
  if (slot === 'weapon') {
    item.stats.atk = BALANCE.itemWeaponAtk(stageIdx, rarity);
    if (rarity >= 1) item.stats.crit = rarity * 2;
    if (rarity >= 2) item.stats.hp = Math.round((10 + stageIdx * 4) * BALANCE.rarityMult[rarity] / 2);
    if (rarity >= 3) item.stats.def = Math.round((1 + stageIdx * .3) * rarity / 2);
  }
  if (slot === 'armor') {
    item.stats.hp = BALANCE.itemArmorHp(stageIdx, rarity);
    item.stats.def = BALANCE.itemArmorDef(stageIdx, rarity);
    if (rarity >= 2) item.stats.atk = Math.round((1 + stageIdx * .55) * BALANCE.rarityMult[rarity] / 2);
    if (rarity >= 3) item.stats.crit = (rarity - 1) * 2;
  }
  if (slot === 'acc') {
    item.stats.atk = BALANCE.itemAccAtk(stageIdx, rarity);
    item.stats.crit = 2 + rarity * 3;
    if (rarity >= 1) item.stats.hp = Math.round((8 + stageIdx * 3) * BALANCE.rarityMult[rarity] / 2);
    if (rarity >= 3) item.stats.def = Math.round((1 + stageIdx * .35) * rarity / 2);
  }
  if (rarity >= 3) item.name = (rarity === 4 ? '✦전설의 ' : '✧영웅의 ') + item.name;
  return item;
}
function makePotion() { return { uid: ++itemSeq, slot: 'potion', rarity: 0, tier: 0, name: 'HP 포션', stats: {}, count: 1 }; }
/* 강화 반영 실효 스탯: +1마다 장비 스탯 +8% */
function effStat(item, k) { return Math.round(((item.stats || {})[k] || 0) * (1 + (item.plus || 0) * ENHANCE.statPerPlus)); }
function plusLabel(item) { return item && item.plus ? ` +${item.plus}` : ''; }
function itemStatText(item) {
  const parts = [];
  if (item.stats.atk) parts.push(`공격력 +${effStat(item, 'atk')}`);
  if (item.stats.hp) parts.push(`최대 HP +${effStat(item, 'hp')}`);
  if (item.stats.def) parts.push(`방어력 +${effStat(item, 'def')}`);
  if (item.stats.crit) parts.push(`치명타 +${effStat(item, 'crit')}%`);
  if (item.plus) parts.push(`⚒ +${item.plus} 강화`);
  if (item.slot === 'potion') parts.push('HP 40% 회복');
  if (item.slot === 'buff') parts.push(`주우면 즉시 10초간 ${BUFF_DROP[item.buffType].label} +${item.pct}%`);
  if (item.slot === 'material') parts.push('대장간 제작·강화 소재');
  if (item.slot === 'coin') parts.push(`골드 +${fmt(item.gold || 0)}`);
  if (item.slot === 'exp') parts.push(`경험치 +${fmt(item.exp || 0)}`);
  return parts.join(' · ');
}

/* ================= 플레이어 스탯 ================= */
const _statsCache = new WeakMap();
function calcStats(job, ch) {
  // 융단 폭격처럼 한 프레임에 수십 번 맞아도 스탯 재계산은 장비/레벨이 바뀔 때만
  const eq = ch.equip || {};
  const key = job.id + '|' + ch.level + '|' + ['weapon','armor','acc'].map(k => {
    const it = eq[k]; return it ? [it.stats.atk||0, it.stats.hp||0, it.stats.def||0, it.stats.crit||0, it.setId, it.plus||0].join(',') : '-';
  }).join('|');
  const hit = _statsCache.get(ch);
  if (hit && hit.key === key) return hit.st;
  const st = calcStatsRaw(job, ch);
  _statsCache.set(ch, { key, st });
  return st;
}
function calcStatsRaw(job, ch) {
  const lv = ch.level, st = {
    maxHp: Math.round(job.hp + job.growth.hp * (lv - 1)),
    maxMp: Math.round(job.mp + job.growth.mp * (lv - 1)),
    atk: Math.round(job.atk + job.growth.atk * (lv - 1)),
    def: Math.round(job.def + job.growth.def * (lv - 1)),
    crit: 12, speed: job.speed, critDmg: 1.65, lifesteal: 0, damageReduction: 0, slowChance: 0,
    setCounts: setCounts(ch), activeSets: [],
  };
  Object.values(ch.equip).forEach(it => { if (!it) return;
    st.atk += effStat(it, 'atk'); st.maxHp += effStat(it, 'hp');
    st.def += effStat(it, 'def'); st.crit += effStat(it, 'crit'); });
  // 세트 특수효과: 같은 세트 2개/3개 착용 시 누적 발동
  if (typeof ITEM_SETS !== 'undefined') Object.entries(st.setCounts).forEach(([setId, count]) => {
    const set = ITEM_SETS[+setId]; if (!set || count < 2) return;
    st.activeSets.push({ set, count });
    [2, 3].forEach(need => {
      if (count < need) return;
      const b = set.bonus[need] || {};
      if (b.atkPct) st.atk *= 1 + b.atkPct;
      if (b.hpPct) st.maxHp *= 1 + b.hpPct;
      if (b.mpPct) st.maxMp *= 1 + b.mpPct;
      if (b.speedPct) st.speed *= 1 + b.speedPct;
      st.atk += b.atk || 0; st.maxHp += b.hp || 0; st.def += b.def || 0; st.crit += b.crit || 0;
      st.critDmg += b.critDmg || 0; st.lifesteal += b.lifesteal || 0;
      st.damageReduction += b.damageReduction || 0; st.slowChance += b.slowChance || 0;
    });
  });
  st.atk = Math.round(st.atk); st.maxHp = Math.round(st.maxHp);
  st.maxMp = Math.round(st.maxMp); st.speed = Math.round(st.speed);
  return st;
}
function gainExp(amount) {
  const ch = G.player.ch; if (ch.level >= BALANCE.maxLevel) return;
  ch.exp += amount;
  while (ch.level < BALANCE.maxLevel && ch.exp >= BALANCE.expNeed(ch.level)) {
    ch.exp -= BALANCE.expNeed(ch.level); ch.level++;
    const st = calcStats(G.job, ch); G.player.hp = st.maxHp; G.player.mp = st.maxMp;
    AudioSys.sfx('levelup'); toast(`🎉 레벨 업! Lv.${ch.level}`);
    burst(G.player.x, G.player.y - 50, '#ffe98a', 26, 190);
    addText(G.player.x, G.player.y - 110, 'LEVEL UP!', '#ffe98a', 26);
  }
  persist(); updateHud();
}

/* ================= 화면 전환 / 레이아웃 ================= */
function show(id) {
  ['screen-title', 'screen-job', 'screen-hub', 'screen-lobby', 'screen-inv', 'screen-shop', 'screen-result', 'screen-dead']
    .forEach(s => $(s).classList.toggle('hidden', s !== id));
  $('hud').classList.toggle('hidden', !(G.screen === 'game'));
  AdSys.onScreen(id);   // v3.0.7: 허브(메인 로비)에서만 배너 광고 표시
}
let STAGE_ROT=0, STAGE_SCALE=1, RENDER_SCALE=1.5;   // 캔버스 백킹 배율(기기 픽셀에 맞춰 fitStage에서 조정)
function fitStage() {
  const w = innerWidth, h = innerHeight, el = $('stage16x9');
  const portrait = h > w;
  let sw, sh;
  if (portrait) { // 세로 화면: 90도 회전해 가로 게임 표시 (방향은 기기 각도 따라)
    sw = h; sh = w;
    const angle = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
    const deg = angle === 180 || angle === -90 ? -90 : 90;
    STAGE_ROT=deg;
    el.style.transform = `rotate(${deg}deg)`;
    const scale = Math.min(h / 960, w / 540); STAGE_SCALE=scale;
    el.style.width = '960px'; el.style.height = '540px';
    el.style.transform += ` scale(${scale})`;
  } else {
    el.style.transform = ''; STAGE_ROT=0;
    const scale = Math.min(w / 960, h / 540); STAGE_SCALE=scale;
    el.style.width = '960px'; el.style.height = '540px';
    el.style.transform = `scale(${scale})`;
  }
  // 캔버스 백킹 스토어를 실제 표시 픽셀(스테이지 배율 x DPR)에 맞춤: 고정 1440x810 확대 흐림 제거
  // 1.55: DPR 최대 3x 캡핑, 백킹 배율 상한 2.5 → 3.0 (고해상도 화면에서도 1:1 선명도)
  const cv = $('game'), dpr = Math.min(3, window.devicePixelRatio || 1);
  RENDER_SCALE = Math.min(3.0, Math.max(1.5, STAGE_SCALE * dpr));
  const bw = Math.round(960 * RENDER_SCALE), bh = Math.round(540 * RENDER_SCALE);
  if (cv.width !== bw || cv.height !== bh) {
    cv.width = bw; cv.height = bh;
    // 캔버스 크기 변경은 2D 컨텍스트 상태를 초기화(스무딩 품질 'low'로 리셋)하므로 고품질 스무딩을 다시 적용
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  }
}
addEventListener('resize', fitStage);
addEventListener('orientationchange', () => setTimeout(fitStage, 60));
if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', () => setTimeout(fitStage, 60));

function toast(msg, ms = 2200) {
  const t = $('toast'); t.textContent = trText(msg); t.style.opacity = 1;
  clearTimeout(t._h); t._h = setTimeout(() => t.style.opacity = 0, ms);
}

/* ================= 직업 선택 ================= */
const JOB_EN = { swordsman:'SWORDSMAN', spearman:'SPEARWOMAN', mage:'MAGE', healer:'HEALER', gunner:'GUNNER', fighter:'BRAWLER' };
const JOB_STARS = { swordsman:5, spearman:4, mage:5, healer:4, gunner:4, fighter:4 };
function buildJobCards() {
  const wrap = $('job-cards'); wrap.innerHTML = '';
  const toHubBtn = $('btn-job-tohub'); if (toHubBtn) toHubBtn.classList.toggle('hidden', !G.jobFromHub);
  _mfCardJobs.length = 0; _mfCardLastFrame = -1; _mfCardLastReady = null;
  JOBS.forEach(job => {
    const ch = save.chars[job.id];
    const card = document.createElement('div');
    card.className = 'job-card' + (G.job && G.job.id === job.id ? ' sel' : '');
    card.style.setProperty('--accent', job.palette.R);
    const cv = document.createElement('canvas');
    cv.className = 'job-3d'; cv.width = 190; cv.height = 205;
    card.appendChild(cv);
    const SHORT = { swordsman:'대검으로 적을 쓸어버리는 근접 전사.', spearman:'긴 창으로 찌르는 기동형 전사.',
      mage:'원소 마법으로 전장을 지배하는 법사.', healer:'빛으로 아군을 치유하는 지원가.',
      gunner:'연속 사격으로 적을 녹이는 저격수.', fighter:'불꽃 주먹으로 연타를 퍼붓는 격투가.' };
    card.insertAdjacentHTML('beforeend',
      `<div class="job-plate"><h3>${job.name}</h3><div class="job-en">${JOB_EN[job.id]}</div>` +
      `<div class="job-short">${SHORT[job.id]}</div>` +
      `<div class="role">${job.role}</div><div class="job-stars">${'★'.repeat(JOB_STARS[job.id])}${'☆'.repeat(5 - JOB_STARS[job.id])}</div>` +
      `<div class="lv">${ch ? 'Lv.' + ch.level : '새 캐릭터'}</div></div>`);
    card.onclick = () => { AudioSys.init(); AudioSys.sfx('click'); selectJob(job); };
    card.ondblclick = () => { selectJob(job); gotoHub(); };
    wrap.appendChild(card);
    const g = cv.getContext('2d');
    g.fillStyle = 'rgba(8,10,34,.4)'; g.beginPath(); g.ellipse(95, 196, 62, 11, 0, 0, 7); g.fill();
    drawSheetFrame(g, job.id, 95, 198, 168, charColors(job.id));
    _mfCardJobs.push({ cv, jobId: job.id });     // 대기 2프레임 호흡 재생용 (render()에서 mfTickJobCards)
  });
  if (!G.job) selectJob(JOBS[0], true);
}
function selectJob(job, silent) {
  G.job = job;
  document.querySelectorAll('.job-card').forEach((c, i) => c.classList.toggle('sel', JOBS[i].id === job.id));
  const ch = charSave(job.id), st = calcStats(job, ch);
  const bar=(label,v,max,color)=>`<div class="stat-row"><span>${label}</span><div class="stat-track"><i style="width:${clamp(v/max*100,4,100)}%;background:${color}"></i></div><b>${v}</b></div>`;
  $('job-detail').innerHTML =
    `<h3>${job.name} <small>${JOB_EN[job.id]}</small></h3><div class="job-role">${job.role} · Lv.${ch.level}</div>` +
    `<p class="job-desc2">${job.desc}</p>` +
    `<div class="stat-bars">${bar('공격력',st.atk,55,'linear-gradient(90deg,#d92b1f,#ff8a7a)')}${bar('방어력',st.def,16,'linear-gradient(90deg,#1f6fd9,#7ac7ff)')}${bar('체력',st.maxHp,520,'linear-gradient(90deg,#2b8f3e,#8fe38f)')}${bar('마나',st.maxMp,340,'linear-gradient(90deg,#7a3ad9,#c77aff)')}${bar('이동속도',job.speed,280,'linear-gradient(90deg,#c98a2b,#ffd76a)')}</div>` +
    `<div class="skill-title">✦ 대표 스킬</div><div class="skill-cards">` +
    job.skills.map((s,i)=>`<div class="skill-card" title="${(s.desc || s.name).replace(/"/g, '&quot;')}"><img src="${hqSrc(skillIcon(job, s, i))}" alt=""><b>${s.name}</b><small>MP ${s.mp} · 쿨 ${s.cd}초</small></div>`).join('') +
    `</div><div class="color-custom"><div class="skill-title">🎨 컬러 커스터마이징</div>` +
    ['equip', 'skin', 'hair'].map(kind => {
      const cur = (ch.colors || {})[kind] || null;
      const defCol = kind === 'equip' ? job.palette.A : kind === 'skin' ? job.palette.S : job.palette.H;
      return `<div class="color-row"><span>${COLOR_LABELS[kind]}</span><div class="swatches">` +
        COLOR_OPTIONS[kind].map(col => `<button class="swatch${cur === col ? ' sel' : ''}" data-kind="${kind}" data-col="${col || ''}" title="${col ? col : '기본색'}" style="background:${col || defCol}">${col ? '' : '기본'}</button>`).join('') +
        `</div></div>`;
    }).join('') +
    `</div><button class="gold-btn big job-start" id="btn-job-ok">⚔ 이 클래스로 시작 ▶</button>`;
  $('btn-job-ok').onclick = () => { AudioSys.init(); AudioSys.sfx('click'); G.jobFromHub = false; gotoHub(); };
  const toHub = $('btn-job-tohub'); if (toHub) toHub.classList.toggle('hidden', !G.jobFromHub);
  if (toHub) toHub.onclick = () => { AudioSys.sfx('click'); G.jobFromHub = false; gotoHub(); };
  document.querySelectorAll('#job-detail .swatch').forEach(btn => {
    btn.onclick = () => {
      AudioSys.init(); AudioSys.sfx('click');
      if (!ch.colors) ch.colors = { equip: null, skin: null, hair: null };
      ch.colors[btn.dataset.kind] = btn.dataset.col || null;
      persist(); buildJobCards(); selectJob(job, true);
    };
  });
}
function drawWeaponIcon(g, weapon, x, y, color) {
  const jobId = { sword: 'swordsman', spear: 'spearman', staff: 'mage', mace: 'healer', gun: 'gunner', glove: 'fighter' }[weapon];
  const im = jobId && hqImg('weapon-' + jobId);
  if (!im) return;
  g.save(); g.translate(x, y); g.rotate(-0.7);
  const h = 64, w = h * im.naturalWidth / im.naturalHeight;
  g.drawImage(im, -w / 2, -h / 2, w, h); g.restore();
}

/* ================= 로비: 8던전 × 5스테이지 ================= */
const DUNGEON_CONCEPTS = {
  forest:  { mood: '🌙 달빛 없는 숲 · 고블린 소굴', chips: ['고블린 무리', '그림자 늑대', '반딧불'] },
  cave:    { mood: '💎 빛나는 수정 · 박쥐 동굴', chips: ['수정 결정', '박쥐 떼', '되살아난 광부'] },
  volcano: { mood: '🌋 끓는 용암 · 화염 지대', chips: ['용암 강', '불꽃 박쥐', '열기'] },
  snow:    { mood: '❄ 눈보라 요새 · 얼어붙은 병사', chips: ['눈보라', '서리 기사', '얼음 성벽'] },
  desert:  { mood: '🏜 모래 유적 · 태양 사제', chips: ['피라미드', '태양 제단', '모래바람'] },
  deepsea: { mood: '🌊 빛 없는 심해 · 해저 신전', chips: ['해파리', '산호 기둥', '물결 노래'] },
  sky:     { mood: '☁ 구름 위 섬 · 하늘 해적', chips: ['떠 있는 섬', '폭풍', '해적선'] },
  demon:   { mood: '👹 어둠의 근원 · 마왕성', chips: ['마왕군', '어둠 술사', '지옥 늑대'] },
};
const SUB_CONCEPTS = ['🚪 입구 — 첫 교전', '🌑 깊은 곳 — 매복 주의', '⚔ 함정 지대 — 중간보스', '🔥 최심부 — 정예 출현', '👹 보스전 — 최종 결전'];
function gotoLobby(view) {
  closeSpecial(); closeForge(); closeStamina();
  if (view === 'world' || view === 'stage') G.lobbyView = view;
  G.screen = 'lobby'; show('screen-lobby');
  G.diff = clamp(save.diff || 0, 0, 2);
  if (!diffUnlocked(G.stageIdx, G.diff)) G.diff = maxUnlockedDiff(G.stageIdx);
  $('input-name').value = save.name || '';
  $('input-name').placeholder = `캐릭터 이름 (비우면 ${G.job.name})`;
  buildDungeonTabs(); buildStageCards();
  AudioSys.startBgm(DUNGEONS[G.dungeonTab].bgm, 0.55);
}
const DUNGEON_THUMB = { forest:'thumb-forest', cave:'thumb-cave', volcano:'thumb-volcano', snow:'thumb-snow' };
function dungeonThumb(d) { return hqSrc(DUNGEON_THUMB[d.id] || ('bg-' + d.id)); }
/* 세부 스테이지 썸네일: 같은 던전이라도 1~5가 조금씩 다르게 보이도록
   배경 크롭 위치/줌, 밝기·색감, 대표 몬스터(입구→깊은 곳→중간보스→정예→보스),
   분위기 글로우/입자를 단계마다 바꿔 런타임 캔버스로 구워 캐시한다.
   (이미지 파일을 40장 추가하면 단일 실행파일이 2MB를 넘겨서 런타임 생성이 정답) */
const _stageThumbCache = {};
let _stageThumbWait = false;
function stageThumb(d, k) {
  const key = d.id + '-' + k;
  if (_stageThumbCache[key]) return _stageThumbCache[key];
  const bg = hqImg('bg-' + d.id);
  const mobType = k === 4 ? 'brute' : d.monsters[[0, 1, 3, 2][k]][0];
  const mob = hqImg('mob-' + mobType);
  if (!bg || !mob) {   // 아직 로딩 중이면 기존 썸네일을 쓰고, 로드되면 로비 카드만 다시 그림
    if (!_stageThumbWait) {
      _stageThumbWait = true;
      [HQ_IMG['bg-' + d.id], HQ_IMG['mob-' + mobType]].forEach(im => {
        if (im) im.addEventListener('load', () => {
          _stageThumbWait = false;
          if (G.screen === 'lobby') buildStageCards();
        }, { once: true });
      });
    }
    return dungeonThumb(d);
  }
  const W = 308, H = 172, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  // 1) 크롭: 뒤로 갈수록 오른쪽·아래쪽을 더 당겨(줌) 본다
  const zoom = [1, 1.22, 1.42, 1.62, 1.85][k];
  const cw = bg.naturalWidth / zoom, ch = cw * H / W;
  const cx = (bg.naturalWidth - cw) * [0.02, 0.28, 0.5, 0.74, 0.96][k];
  const cy = Math.max(0, Math.min(bg.naturalHeight - ch, (bg.naturalHeight - ch) * [0.3, 0.42, 0.55, 0.68, 0.82][k]));
  // 2) 색감: 입구는 밝게, 깊어질수록 어둡고 진하게, 보스전은 가장 어둡게
  g.filter = ['brightness(1.1) saturate(1.05)', 'brightness(.98) saturate(1.12)',
    'brightness(.92) saturate(1.18) contrast(1.05)', 'brightness(.84) saturate(1.24) contrast(1.08)',
    'brightness(.76) saturate(1.32) contrast(1.12)'][k];
  g.drawImage(bg, cx, cy, cw, ch, 0, 0, W, H);
  g.filter = 'none';
  // 3) 분위기 틴트: 던전 강조색 글로우 위치/세기 + 아래쪽 어둠이 단계마다 달라짐
  const glowX = [52, 110, 168, 224, 238][k], glowY = [58, 48, 66, 54, 78][k];
  const glowCol = k === 4 ? d.boss.color : d.accent;
  const rg = g.createRadialGradient(glowX, glowY, 4, glowX, glowY, 150);
  rg.addColorStop(0, glowCol + (k === 4 ? '59' : '3d'));
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rg; g.fillRect(0, 0, W, H);
  const vg = g.createLinearGradient(0, H * 0.45, 0, H);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, `rgba(4,2,14,${0.28 + k * 0.11})`);
  g.fillStyle = vg; g.fillRect(0, 0, W, H);
  if (k === 2) {   // 함정 지대: 바닥 경고빛
    const wg = g.createLinearGradient(0, H - 34, 0, H);
    wg.addColorStop(0, 'rgba(255,90,40,0)'); wg.addColorStop(1, 'rgba(255,90,40,.34)');
    g.fillStyle = wg; g.fillRect(0, H - 34, W, 34);
  }
  // 4) 입자(반딧불/불티/눈 등 던전 강조색): 던전+단계 시드라 배치도 각각 다름
  let seed = (d.id.charCodeAt(0) * 31 + d.id.length * 7 + k * 101) >>> 0;
  const rnd = () => (seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296;
  g.fillStyle = d.glow;
  for (let i = 0, n = 10 + k * 5; i < n; i++) {
    g.globalAlpha = 0.25 + rnd() * 0.55;
    g.beginPath(); g.arc(rnd() * W, rnd() * H * 0.78, 0.8 + rnd() * 1.9, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
  // 4.5) 세부 스테이지 구조물 (인게임과 같은 구성: 성문→기둥군→함정→제단→왕좌)
  try { const pk = (THEME_PROPS[d.theme] || [])[k % 2], pim = pk && hqImg(pk);
    if (pim) { const ph = [118, 128, 138, 148, 162][k], pw = ph * pim.naturalWidth / pim.naturalHeight;
      g.globalAlpha = 0.97; g.drawImage(pim, 58 - pw / 2, H - ph + 4, pw, ph); g.globalAlpha = 1; } } catch (e) {}
  // 5) 대표 몬스터: 뒤로 갈수록 크고 오른쪽으로 (보스는 크게 + 보스색 후광)
  const mh = [66, 76, 98, 88, 128][k];
  const mw = mh * mob.naturalWidth / mob.naturalHeight;
  const mx = Math.min([196, 208, 196, 214, 176][k], W - mw - 8), my = H - mh + [4, 2, 0, 2, 6][k];
  g.fillStyle = 'rgba(0,0,0,.42)';
  g.beginPath(); g.ellipse(mx + mw / 2, H - 7, mw * 0.42, 7, 0, 0, 7); g.fill();
  if (k >= 2) {
    const bg2 = g.createRadialGradient(mx + mw / 2, my + mh / 2, 6, mx + mw / 2, my + mh / 2, mh * 0.72);
    bg2.addColorStop(0, (k === 4 ? d.boss.color : d.accent) + '4d');
    bg2.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = bg2; g.fillRect(mx - mh / 2, my - mh / 2, mw + mh, mh * 2);
  }
  g.drawImage(mob, mx, my, mw, mh);
  const url = c.toDataURL('image/jpeg', 0.82);
  _stageThumbCache[key] = url;
  return url;
}
/* 로비 2단계 구조: ① 월드 선택(한 화면에 월드만) → ② 그 월드 분위기에서 스테이지만.
   뎁스는 한 단계 깊어지지만 한 번에 고를 것만 보여 가독성·조작성을 높인다. */
function applyLobbyView() {
  const scr = $('screen-lobby'); if (!scr) return;
  const world = G.lobbyView !== 'stage';
  scr.classList.toggle('world-view', world);
  scr.classList.toggle('stage-view', !world);
  const back = $('btn-lobby-back'); if (back) back.classList.toggle('hidden', world);
  const d = DUNGEONS[G.dungeonTab], concept = DUNGEON_CONCEPTS[d.id];
  const title = $('lobby-world'), sub = $('lobby-nav-sub');
  if (world) {
    if (title) title.textContent = '🌍 월드 선택';
    if (sub) sub.textContent = '월드를 눌러주세요 👆';
    scr.style.backgroundImage = `url(${hqSrc('stage-map-bg')})`;
    scr.style.setProperty('--world-accent', '#ffd76a');
  } else {
    if (title) title.textContent = `${d.icon} ${d.name}`;
    if (sub) sub.textContent = `${concept.mood}`;
    scr.style.backgroundImage = `url(${hqSrc('bg-' + d.id)})`;   // 해당 월드 분위기 배경
    scr.style.setProperty('--world-accent', d.accent);
  }
  const dn = $('lobby-dungeon-name');
  if (dn) dn.textContent = world ? '' : `${d.icon} ${d.name} · Lv.${STAGES[G.dungeonTab * 5].recLevel}~${STAGES[G.dungeonTab * 5 + 4].recLevel}`;
}
function enterWorld(di) {
  const d = DUNGEONS[di];
  G.dungeonTab = di;
  if (Math.floor(G.stageIdx / 5) !== di) {
    // 그 월드에서 아직 안 깬 첫 스테이지(해금 범위 안), 다 깼으면 입구부터
    let pick = di * 5;
    for (let k = 0; k < 5; k++) {
      const idx = di * 5 + k;
      if (idx <= save.unlocked && clearedDiff(idx) < 0) { pick = idx; break; }
    }
    G.stageIdx = pick;
  }
  if (!diffUnlocked(G.stageIdx, G.diff)) G.diff = maxUnlockedDiff(G.stageIdx);
  G.lobbyView = 'stage';
  buildDungeonTabs(); buildStageCards(); AudioSys.startBgm(d.bgm, 0.55);
}
function buildDungeonTabs() {
  const wrap = $('dungeon-tabs'); wrap.innerHTML = '';
  applyLobbyView();
  const anyProgress = STAGES.some((s, i) => clearedDiff(i) >= 0);   // 진행한 적 없으면 현재 위치 표시 안 함
  DUNGEONS.forEach((d, di) => {
    const locked = di * 5 > save.unlocked;
    const clearedN = [0, 1, 2, 3, 4].filter(k => clearedDiff(di * 5 + k) >= 0).length;
    const here = anyProgress && Math.floor(Math.min(save.unlocked, 39) / 5) === di && clearedN < 5;
    const concept = DUNGEON_CONCEPTS[d.id];
    const b = document.createElement('button');
    b.className = 'world-card' + (di === G.dungeonTab ? ' sel' : '') + (locked ? ' locked' : '') + (here ? ' here' : '');
    b.style.setProperty('--accent', d.accent);
    b.innerHTML =
      `<span class="world-thumb" style="background-image:url(${dungeonThumb(d)})">` +
      `${locked ? '<span class="world-lock">🔒</span>' : ''}` +
      `${here ? '<span class="world-here">🚩 현재 위치</span>' : ''}` +
      `<span class="world-num">${di + 1}</span></span>` +
      `<span class="world-body"><b>${d.icon} ${d.name}</b>` +
      `<span class="world-row"><small class="world-lv">Lv.${STAGES[di * 5].recLevel}~${STAGES[di * 5 + 4].recLevel}</small>` +
      `<span class="world-dots">${[0,1,2,3,4].map(k => `<i class="${k < clearedN ? 'on' : ''}"></i>`).join('')}</span>` +
      `${clearedN === 5 ? '<small class="world-clear">✔</small>' : ''}</span></span>`;
    b.onclick = () => {
      if (locked) { AudioSys.sfx('click'); toast('🔒 이전 월드를 먼저 클리어하세요'); return; }
      AudioSys.sfx('click'); enterWorld(di);
    };
    wrap.appendChild(b);
  });
}
function updateLobbyTop() {
  if (!G.job) return;
  const ch = charSave(G.job.id);
  $('lobby-avatar').style.backgroundImage = `url(${hqSrc('sheet-' + G.job.id)})`; $('lobby-avatar').style.backgroundSize = '1000% 670%'; $('lobby-avatar').style.backgroundPosition = '0% 0%';
  const mfa = mfCssCrop(G.job.id);
  if (mfa) { $('lobby-avatar').style.backgroundImage = `url(${mfa.image})`; $('lobby-avatar').style.backgroundSize = mfa.size; $('lobby-avatar').style.backgroundPosition = mfa.pos; }
  $('lobby-myname').textContent = displayName();
  $('lobby-mylv').textContent = `${G.job.name} Lv.${ch.level}`;
  $('lobby-expfill').style.width = Math.min(100, ch.exp / BALANCE.expNeed(ch.level) * 100) + '%';
  $('lobby-gold').textContent = `🪙 ${fmt(ch.gold)}`;
  $('lobby-gems').textContent = `💎 ${fmt(save.gems)}`;
  updateStaminaUI();
  $('lobby-inv-count').textContent = `${ch.inventory.length}/${invCap()}`;
  const diffClears = Object.values(save.cleared || {}).reduce((a, v) => a + v + 1, 0);
  $('lobby-progress').textContent = `⭐ ${Math.min(save.unlocked, 39) + 1}/40 · 🏆 ${diffClears}/120`;
}
function buildPartySlots() {
  const wrap = $('party-slots'); if (!wrap || !G.job) return;
  const members = G.party.members.length ? G.party.members
    : [{ name: displayName(), job: G.job.id, level: charSave(G.job.id).level, host: true, solo: true }];
  $('party-count').textContent = `(${members.length}/4)`;
  wrap.innerHTML = '';
  for (let i = 0; i < 4; i++) {
    const m = members[i], div = document.createElement('div');
    if (!m) { div.className = 'party-slot empty'; div.textContent = '+'; wrap.appendChild(div); continue; }
    const job = JOBS.find(j => j.id === m.job) || JOBS[0];
    div.className = 'party-slot';
    const mfps = mfCssCrop(job.id);
    const psImg = mfps ? `<div class="ps-img" style="background-image:url(${mfps.image});background-size:${mfps.size};background-position:${mfps.pos}"></div>`
      : `<div class="ps-img" style="background-image:url(${hqSrc('sheet-' + job.id)});background-size:1000% 900%;background-position:0% 0%"></div>`;
    div.innerHTML = `<div class="ps-ready">✔ ${m.solo ? '혼자 출발' : m.host ? '방장' : '준비 완료'}</div>` +
      psImg +
      `<div class="ps-txt"><b>${m.name}</b><small>${job.name} Lv.${m.level}</small></div>`;
    wrap.appendChild(div);
  }
}
function buildDiffSelect() {
  const wrap = $('diff-select'); if (!wrap) return;
  // 선택 스테이지에서 잠긴 난이도가 골라져 있으면 열린 최고 난이도로 내린다
  if (!diffUnlocked(G.stageIdx, G.diff)) G.diff = maxUnlockedDiff(G.stageIdx);
  wrap.innerHTML = '';
  DIFFS.forEach((df, di) => {
    const locked = !diffUnlocked(G.stageIdx, di);
    const cleared = clearedDiff(G.stageIdx) >= di;
    const b = document.createElement('button');
    b.className = 'diff-btn' + (di === G.diff ? ' sel' : '') + (locked ? ' locked' : '');
    b.style.setProperty('--diff', df.color);
    b.innerHTML = `${locked ? '🔒 ' : df.icon + ' '}${df.name}${cleared ? ' ✔' : ''}${df.party > 1 ? `<small> 👥${df.party}인+</small>` : ''}`;
    b.onclick = () => {
      if (locked) { toast(`🔒 ${DIFFS[di - 1].name} 난이도를 먼저 클리어하세요`); return; }
      AudioSys.sfx('click'); G.diff = di; save.diff = di; persist(); buildStageCards();
    };
    wrap.appendChild(b);
  });
}
function buildStageCards() {
  const wrap = $('stage-cards'); wrap.innerHTML = '';
  const d = DUNGEONS[G.dungeonTab];
  applyLobbyView();   // 월드 화면=월드맵, 스테이지 화면=해당 월드 배경
  updateLobbyTop(); buildPartySlots(); buildDiffSelect();
  for (let k = 0; k < 5; k++) {
    const st = STAGES[G.dungeonTab * 5 + k], locked = st.index > save.unlocked;
    const card = document.createElement('div');
    card.className = 'stage-card' + (st.index === G.stageIdx ? ' sel' : '') + (locked ? ' locked' : '') + (st.bossStage ? ' boss' : '');
    card.style.setProperty('--accent', d.accent);
    const stars = '★'.repeat(k + 1) + '☆'.repeat(4 - k);
    const cd = clearedDiff(st.index);
    const diffBadge = cd >= 0 ? `<div class="card-diff" style="color:${DIFFS[cd].color}">${DIFFS[cd].icon} ${DIFFS[cd].name} 클리어</div>` : '';
    card.innerHTML =
      `<div class="card-flag">🚩 현재 선택</div>` +
      `<div class="card-head">${st.shortName} ${SUB_NAMES[k]}</div>` +
      `<div class="card-thumb" style="background-image:url(${stageThumb(d, k)})">` +
      `<span class="card-subicon">${['🚪', '🌑', '⚔', '🔥', '👹'][k]}</span>` +
      `<span class="card-stars">${stars}</span>${locked ? '<span class="card-lock">🔒</span>' : ''}</div>` +
      `<div class="card-foot"><div class="card-foot-txt"><b>${d.icon} ${d.name}</b><small>Lv.${st.recLevel} 권장</small></div>` +
      `<span class="card-shield">${k + 1}</span></div>` +
      diffBadge +
      `<div class="card-meta">👹 ${Math.round(st.mobCount * curDiff().mobMult)}${st.bossStage ? ' +👑' : st.sub === 2 ? ' +⚔' : ''} · ⭐ ${fmt(st.clearExp * curDiff().expMult)} · 🪙 ${fmt(st.clearGold * curDiff().goldMult)}</div>`;
    card.onclick = () => { if (locked) { toast('이전 스테이지를 먼저 클리어하세요'); return; }
      AudioSys.sfx('click'); G.stageIdx = st.index;
      if (!diffUnlocked(st.index, G.diff)) G.diff = maxUnlockedDiff(st.index);
      buildStageCards(); };
    wrap.appendChild(card);
  }
  const st = STAGES[G.stageIdx], dd = DUNGEONS[Math.floor(st.index / 5)], df = curDiff();
  const rw = BALANCE.rarityWeights(st.index);
  const concept = DUNGEON_CONCEPTS[dd.id];
  $('stage-detail').innerHTML =
    `<div class="detail-banner" style="--accent:${dd.accent}">${dd.icon} <b>${st.name}</b> <span>${'★'.repeat(st.sub + 1)}</span></div>` +
    `<span style="color:${df.color}">${df.icon} ${df.name}</span> · 권장 Lv.${st.recLevel + df.recAdd} · ⚡ ${STAMINA_COST}` +
    (df.party > 1 ? ` · <b style="color:${df.color}">👥 파티 ${df.party}인 이상 권장</b>` : ' · 👤 솔로 가능') + '<br>' +
    `👹 ${dd.monsters.map(m => m[1]).join(' · ')} · <span style="color:#d9c2ff">✨ 마력 망령(물리 면역·스킬/마법만)</span>${st.bossStage ? `<br>👑 <b>${dd.boss.name}</b>` : st.sub === 2 ? `<br>⚔ ${MIDBOSS_NAMES[dd.id]}` : ''}<br>` +
    `🎁 ⭐ <b>${fmt(st.clearExp * df.expMult)}</b> · 🪙 <b>${fmt(st.clearGold * df.goldMult)}</b> · 🎒 랜덤 장비` +
    (G.diff < 2 ? ` · 🔓 ${DIFFS[G.diff + 1].icon} ${DIFFS[G.diff + 1].name}` : '');
}
/* ================= 게임 시작 ================= */
/* v3.0.5: 한국어 받침 판별 조사 — 동적 이름 뒤에 자연스러운 조사(을/를 · 이/가)를 붙인다 */
function koHasBatchim(word) {
  const s = String(word == null ? '' : word).trim();
  if (!s) return false;
  const c = s.charCodeAt(s.length - 1);
  if (c >= 0xAC00 && c <= 0xD7A3) return ((c - 0xAC00) % 28) !== 0;   // 완성형 한글 음절의 종성(받침) 유무
  return false;   // 숫자·영문 등은 받침 없음으로 처리
}
function koJosa(word, withBatchim, withoutBatchim) { return koHasBatchim(word) ? withBatchim : withoutBatchim; }
function startGame(stageIdx, diff) {
  if (!STAGES[stageIdx] || stageIdx > save.unlocked) { toast('🔒 이전 스테이지를 먼저 클리어하세요'); return; }   // 잠긴 스테이지 시작 차단 (파티 초대 포함)
  if (!spendStamina()) return;   // 던전 입장마다 스태미나 소비 (부족하면 초기화 팝업)
  closeStamina();
  if (diff !== undefined) G.diff = clamp(diff, 0, 2);
  if (!diffUnlocked(stageIdx, G.diff)) G.diff = maxUnlockedDiff(stageIdx);
  const df = curDiff(), base = STAGES[stageIdx];
  const partySize = Math.max(1, (G.party.members || []).length);
  const partyHpMult = 1 + (partySize - 1) * 0.55;   // 파티 인원만큼 적 HP 스케일 (하드 2인/헬 4인 기준 밸런스)
  if (df.party > 1 && partySize < df.party)
    setTimeout(() => toast(`⚠ ${df.name} 난이도는 파티 ${df.party}인 이상 권장! (현재 ${partySize}인)`, 3400), 900);
  // 난이도 배율을 스테이지 사본에 적용 (원본 STAGES는 건드리지 않음)
  G.stage = { ...base,
    mobCount: Math.round(base.mobCount * df.mobMult),
    enemyHp: Math.round(base.enemyHp * df.hpMult * partyHpMult), enemyAtk: Math.round(base.enemyAtk * df.atkMult),
    enemyExp: Math.round(base.enemyExp * df.expMult),
    clearExp: Math.round(base.clearExp * df.expMult), clearGold: Math.round(base.clearGold * df.goldMult),
    bossHp: Math.round(base.bossHp * df.hpMult * partyHpMult), bossAtk: Math.round(base.bossAtk * df.atkMult),
    recLevel: base.recLevel + df.recAdd, diff: G.diff };
  G.stageIdx = stageIdx; G.dungeonTab = Math.floor(stageIdx / 5); G.special = null;
  closeSpecial(); closeForge();
  const bossNm = DUNGEONS[G.dungeonTab].boss.name, midNm = MIDBOSS_NAMES[DUNGEONS[G.dungeonTab].id];
  beginStageRun(`${DUNGEONS[G.dungeonTab].icon} ${G.stage.name} · ${curDiff().icon} ${curDiff().name}`,
    G.stage.bossStage ? `보스 ${bossNm}${koJosa(bossNm, '을', '를')} 처치하세요!` : G.stage.sub === 2 ? `⚔ 중간보스 ${midNm}${koJosa(midNm, '이', '가')} 기다리고 있습니다!` : '몬스터를 처치하며 앞으로 나아가세요!');
}
const SKILL_ICON = { melee:'icon-slash', thrust:'icon-slash', barrage:'icon-ult', dash:'icon-dash', projectile:'icon-fire', aoe:'icon-void', rain:'icon-fire', heal:'icon-heal', buff:'icon-ult' };
function skillIcon(job, sk, i) {  // 1.5단계: 스킬 전용 아이콘(iconKey) 우선, 없으면 기존 공통 아이콘 폴백
  if (sk.iconKey && hqSrc(sk.iconKey)) return sk.iconKey;
  if (sk.fx === 'meteor') return 'icon-meteor';
  if (i === 2) return 'icon-ult';
  if (job.weapon === 'gun' && sk.type === 'projectile') return 'icon-gun';
  return SKILL_ICON[sk.type];
}
/* 스킬 버튼 이름표 자동 축소: 버튼 폭에 안 맞으면 글자 크기를 줄여 오른쪽 잘림(예: 연속 찌르ㄱ) 0건 보장 */
function fitSkillNames() {
  document.querySelectorAll('.skill-btn .sk-name').forEach(el => {
    el.style.fontSize = '';
    let fs = parseFloat(getComputedStyle(el).fontSize) || 10;
    let guard = 0;
    while (el.scrollWidth > el.clientWidth + 0.5 && fs > 7 && guard++ < 30) {
      fs -= 0.4; el.style.fontSize = fs.toFixed(1) + 'px';
    }
    el.dataset.fs = fs.toFixed(1);
  });
}
addEventListener('resize', () => setTimeout(fitSkillNames, 120));
/* v3.0.5: 상단 중앙 스테이지 제목 — 1줄 고정(nowrap) + 좌우 HUD(파티 프레임·우상단 버튼)와 겹치지 않게 폰트 크기 자동 축소 */
function fitStageTitle() {
  const el = $('stage-title'); if (!el) return;
  const pf = $('party-frames'), tr = $('top-right');
  if (!tr.offsetWidth) return;   // HUD 숨김 상태
  el.style.fontSize = '';
  const base = parseFloat(getComputedStyle(el).fontSize) || 23;
  const pfRight = pf.offsetWidth ? pf.offsetLeft + pf.offsetWidth : pf.offsetLeft;
  const avail = Math.max(140, 2 * Math.min(480 - pfRight, tr.offsetLeft - 480) - 16);   // 스테이지 960px 기준 좌우 여유
  const m = document.createElement('span');
  m.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;white-space:nowrap;font-weight:bold;font-size:' + base + 'px';
  m.textContent = el.textContent;
  document.body.appendChild(m);
  let fs = base, guard = 0;
  while (m.getBoundingClientRect().width > avail && fs > 13 && guard++ < 40) { fs -= 0.5; m.style.fontSize = fs.toFixed(1) + 'px'; }
  const tw = m.getBoundingClientRect().width;
  m.remove();
  el.style.fontSize = fs.toFixed(1) + 'px';
  // #top-center(340px)보다 긴 제목은 왼쪽 기준으로 넘쳐 흐르므로, 넘칠 때만 좌우 대칭으로 가운데 정렬
  el.style.transform = tw > 340 ? `translateX(${((340 - tw) / 2).toFixed(1)}px)` : '';
  el.dataset.fs = fs.toFixed(1); el.dataset.tw = tw.toFixed(1); el.dataset.avail = avail.toFixed(1);
}
addEventListener('resize', () => setTimeout(fitStageTitle, 120));
function setupSkillButtons() {
  const setIcon = (b, icon) => {
    b.style.backgroundImage = `url(${hqSrc(icon)})`;
    b.style.backgroundSize = '84% 84%';           // 원형 버튼 안에 아이콘 전체가 잘리지 않게
    b.style.backgroundPosition = 'center 38%';    // 아래 이름표와 겹치지 않게 살짝 위 중심
    b.style.backgroundRepeat = 'no-repeat';
  };
  for (let i = 0; i < 3; i++) {
    const si = skillSlotAt(G.job.id, i), sk = G.job.skills[si];
    const b = $('btn-skill' + (i + 1));
    b.querySelector('.sk-icon').textContent = '';
    b.querySelector('.sk-name').textContent = sk.btn || sk.name;
    const mp = b.querySelector('.sk-mp'); if (mp) mp.textContent = 'MP ' + sk.mp;
    b.title = `${sk.name} (MP ${sk.mp}, 쿨 ${sk.cd}초)` + (sk.desc ? `\n${sk.desc}` : '');
    const icon = skillIcon(G.job, sk, si);
    setIcon(b, icon);
  }
  setIcon($('btn-atk'), (G.job.weapon === 'glove' || G.job.id === 'fighter') ? 'icon-fist' : 'icon-slash');   // 2단계: 격투가는 주먹/건틀릿 아이콘
  setIcon($('btn-potion'), 'icon-potion');
  setIcon($('btn-dash'), 'icon-dash');
  $('btn-atk').querySelector('.sk-icon').textContent = '';
  $('btn-potion').querySelector('.sk-icon').textContent = '';
  $('btn-dash').querySelector('.sk-icon').textContent = '';
  fitSkillNames();
}
function spawnWave(gate) {
  gate.spawned = true;
  const d = DUNGEONS[G.dungeonTab], st = G.stage;
  const gateIdx0 = G.gates.indexOf(gate);
  const namedQuota = (st.special ? 0 : curDiff().named || 0);   // 하드 웨이브마다 1, 헬 2 (첫 웨이브부터 보장)
  for (let i = 0; i < gate.count; i++) {
    const named = i < namedQuota;
    /* 구간마다 물리 면역 마력 망령 1마리: 기본 물리공격은 안 통하고 스킬/마법만 통한다.
       처치하면 버프 아이템이 확정으로 떨어진다 (killEnemy). 네임드/정예와 겹치지 않게 마지막 슬롯. */
    const wraith = !named && i === gate.count - 1 && gate.count >= 3;
    const m = wraith ? ['wraith', '✨ 마력 망령', '#b78cff']
            : named ? (st.monsters || d.monsters)[(st.monsters || d.monsters).length - 1]
                    : pick(st.monsters || d.monsters), type = ENEMY_TYPES[m[0]];
    const elite = !wraith && (named || (st.sub >= 2 && Math.random() < 0.12 + curDiff().eliteBonus));
    const namedName = named ? '★ 네임드 ' + (NAMED_MONSTERS[d.id] || [])[Math.min(i, 1)] : null;
    if (named && gateIdx0 === 0 && i === 0) setTimeout(() => toast(`★ 네임드 몬스터 등장! ${namedName}`, 2800), 600);
    G.enemies.push({
      type: m[0], name: namedName || ((elite ? '★' : '') + m[1]), color: m[2], named, sprite: getEnemySprite(type.sprite, m[2]),
      x: gate.x + (gateIdx0 === 0 ? rand(-180, 80) : rand(-60, 300)), y: rand(LANE_TOP + 30, LANE_BOT - 10),   // 첫 웨이브는 화면 안쪽에서 등장
      hp: st.enemyHp * type.hp * (named ? (G.diff >= 2 ? 5.5 : 3.6) : elite ? 2.2 : 1), maxHp: st.enemyHp * type.hp * (named ? (G.diff >= 2 ? 5.5 : 3.6) : elite ? 2.2 : 1),
      atk: st.enemyAtk * type.atk * (named ? 1.65 : elite ? 1.4 : 1), speed: type.speed * rand(0.85, 1.15),
      scale: type.scale * (named ? 1.5 : elite ? 1.25 : 1), exp: st.enemyExp * type.exp * (named ? 6 : elite ? 2.5 : 1),
      fly: !!type.fly, ranged: !!type.ranged, elite, physImmune: !!type.physImmune, dir: -1, state: 'chase', atkT: rand(0.3, 1),
      windup: 0, windupDur: 0.34, atkAnim: 0, flash: 0, kbx: 0, slowT: 0, walkT: rand(0, 9), boss: false, midboss: false,
      face: -1, moveBlend: 0, seed: rand(0, 9), hurtT: 0, deathT: 0, skillCd: rand(2.5, 4), skillIdx: 0, chargeTele: 0, chargeT: 0, castT: 0, jumpT: 0 });
  }
  const gateIdx = G.gates.indexOf(gate);
  if (st.sub === 2 && !st.special && gateIdx === G.gates.length - 1) {  // 중간보스 (3번째 스테이지 마지막 구간)
    const mm = d.monsters[3], mtype = ENEMY_TYPES[mm[0]];
    const mid = { type: mm[0], name: '⚔ 중간보스 ' + MIDBOSS_NAMES[d.id], color: mm[2],
      sprite: getEnemySprite(mtype.sprite, mm[2]),
      x: gate.x + 280, y: 430, hp: st.enemyHp * mtype.hp * 6.5, maxHp: st.enemyHp * mtype.hp * 6.5,
      atk: st.enemyAtk * mtype.atk * 1.35, speed: mtype.speed * 1.05, scale: mtype.scale * 1.5,
      exp: st.enemyExp * 8, fly: !!mtype.fly, ranged: !!mtype.ranged, elite: true, dir: -1, state: 'chase', atkT: 1.2,
      windup: 0, windupDur: 0.4, atkAnim: 0, flash: 0, kbx: 0, slowT: 0, walkT: 0, boss: false, midboss: true,
      face: -1, moveBlend: 0, seed: rand(0, 9), hurtT: 0, deathT: 0, skillCd: 2.2, skillIdx: 0, chargeTele: 0, chargeT: 0, castT: 0, jumpT: 0, summoned: 0, slamT: 99 };
    G.enemies.push(mid); G.bossRef = mid;
    $('boss-name').textContent = mid.name;
    $('boss-bar').classList.remove('hidden'); updateBossBar(mid);
    AudioSys.sfx('roar'); G.shake = 12; showBossWarn('⚔ 중간보스 ' + MIDBOSS_NAMES[d.id], 2200);
  }
  if (gate.boss) {
    const d2 = DUNGEONS[G.dungeonTab];
    const bossDef = st.boss || d2.boss;
    const boss = { type: 'boss', name: bossDef.name, color: bossDef.color,
      sprite: getEnemySprite('brute', bossDef.color),
      x: gate.x + 260, y: 430, hp: st.bossHp, maxHp: st.bossHp, atk: st.bossAtk,
      speed: 74, scale: 2.1, exp: st.enemyExp * (st.special ? 4 : BALANCE.bossExpMult),
      fly: false, ranged: false, elite: true, dir: -1, state: 'chase', atkT: 1.2,
      windup: 0, windupDur: 0.42, atkAnim: 0, flash: 0, kbx: 0, slowT: 0, walkT: 0, boss: true, midboss: false, summoned: 0, slamT: 4,
      face: -1, moveBlend: 0, seed: rand(0, 9), hurtT: 0, deathT: 0, skillCd: 2.6, skillIdx: 0, chargeTele: 0, chargeT: 0, castT: 0, jumpT: 0 };
    G.enemies.push(boss); G.bossRef = boss;
    $('boss-name').textContent = '👹 ' + boss.name;
    $('boss-bar').classList.remove('hidden'); updateBossBar(boss);
    AudioSys.sfx('roar'); G.shake = 14; showBossWarn('👹 ' + boss.name, 2400);
  }
  updateWaveHud();
}
function updateWaveHud() {
  $('wave-fill').style.width = (G.totalMobs ? G.kills / G.totalMobs * 100 : 0) + '%';
  $('wave-text').textContent = `처치 ${G.kills} / ${G.totalMobs}`;
}

/* ================= 전투 ================= */
function dropBuffPct(p, kind) { const b = p && p.dropBuffs && p.dropBuffs[kind]; return b && b.t > 0 ? b.pct / 100 : 0; }
function playerAtk() { const st = calcStats(G.job, G.player.ch); return st.atk * (1 + G.player.buffAtk + dropBuffPct(G.player, 'atk')); }
const BUFF_DROP = { atk: { icon:'⚔', name:'공격력 버프', label:'공격력', color:'#ff3b30' },   // 붉은색
                    def: { icon:'🛡', name:'방어력 버프', label:'방어력', color:'#2f7bff' },   // 파란색
                    speed:{ icon:'💨', name:'이동속도 버프', label:'이동속도', color:'#ffd21f' } }; // 노란색
function makeBuffDrop() {
  const kind = pick(Object.keys(BUFF_DROP)), pct = randi(20, 30);   // 10초간 20~30% 상승
  return { uid: ++itemSeq, slot: 'buff', buffType: kind, pct, rarity: 2, tier: G.stage ? G.stage.index : 0,
           name: BUFF_DROP[kind].name, stats: {} };
}
function applyBuffDrop(item) {
  const p = G.player; if (!p) return;
  p.dropBuffs = p.dropBuffs || {};
  // 종류별 독립 키(atk/def/speed): 다른 종류는 서로 지우지 않고 동시/중복 적용, 같은 종류만 %·시간 갱신
  const prev = p.dropBuffs[item.buffType];
  p.dropBuffs[item.buffType] = { pct: Math.max(prev && prev.t > 0 ? prev.pct : 0, item.pct), t: 10 };
  const bd = BUFF_DROP[item.buffType];
  burst(p.x, bodyCenterY(p.y), bd.color, 42, 320, true);
  addText(p.x, p.y - 132, `${bd.icon} ${bd.label} +${item.pct}% · 10초!`, bd.color, 21);
  AudioSys.sfx('levelup');
}
function addText(x, y, str, color, size = 17) { G.texts.push({ x, y, str, color, size, t: 0 }); }
const JOB_PARTICLE = { swordsman:'dot', spearman:'dot', mage:'dot', healer:'dot', gunner:'dot', fighter:'dot' };
/* 파편 도형(샤드/바늘/다이아 등) 제거: 작은 둥근 도트가 부드럽게 튄다.
   적/플레이어 피격은 bloodBurst의 작은 피 방울로 표현한다. */
function burst(x, y, color, n = 10, spd = 150, boost = false, shape) {
  n = Math.max(3, Math.round(n * (boost ? 2.4 : FX_SCALE * 1.6))); spd *= boost ? 1.0 : 0.75;
  const pal = fxPal(color), cols = [pal.main, pal.alt, pal.light, pal.core, pal.accent];
  for (let i = 0; i < n; i++) { const a = rand(0, Math.PI * 2), v = rand(spd * 0.25, spd);
    G.particles.push({ x: x + rand(-6, 6), y: y + rand(-8, 8),
      vx: Math.cos(a) * v, vy: Math.sin(a) * v - 55, t: 0, life: rand(0.4, 0.85),
      color: cols[i % cols.length], size: boost ? rand(1.1, 2.6) : rand(0.8, 1.9),
      shape: 'dot', drag: 2.4, grav: 360 }); }
}
const BLOOD_COLS = ['#6e0a10', '#8f1016', '#a9141c', '#c21b22', '#d92b2b', '#e8453c'];
function bloodBurst(x, y, dir = 1, n = 22, spd = 240) {
  // 작은 피 방울: 대부분 0.8~1.8px, 가끔 조금 큰 방울. 공격 방향으로 부드럽게 튀고 공기저항으로 감속한다.
  const d = dir >= 0 ? 1 : -1;
  for (let i = 0; i < n; i++) {
    const cone = Math.random() < 0.78;
    const a = cone ? rand(-1.15, 0.45) : rand(0, Math.PI * 2);   // 주로 맞은 반대쪽으로, 일부는 사방으로
    const v = rand(spd * 0.22, spd) * (cone ? 1 : 0.55);
    const big = Math.random() < 0.12;
    G.particles.push({ x: x + rand(-10, 10), y: y + rand(-20, 14),
      vx: Math.cos(a) * v * d, vy: Math.sin(a) * v - rand(30, 110),
      t: 0, life: rand(0.45, 0.95),
      color: BLOOD_COLS[randi(0, BLOOD_COLS.length - 1)],
      size: big ? rand(2.0, 2.9) : rand(0.75, 1.8),
      shape: 'blood', drag: 2.6, grav: 520 });
  }
}
function damageEnemy(e, mult, opts = {}) {
  if (e.hp <= 0) return false;
  /* 물리 면역(마력 망령): 기본 물리공격은 통하지 않고 스킬/마법 데미지만 받는다.
     opts.dmgType: 'physical'(기본공격) | 'magic'(마법구 기본공격) | 'skill'(모든 스킬) */
  if (e.physImmune && (opts.dmgType || 'physical') === 'physical') {
    e.flash = 0.12;
    if (!e.immuneTextT || G.time - e.immuneTextT > 0.45) {
      e.immuneTextT = G.time;
      addText(e.x, headY(e.y) + 8, '🛡 물리 면역! 스킬·마법만 통해요', '#c9a8ff', 16);
    }
    burst(e.x, bodyCenterY(e.y), '#b78cff', 12, 200);
    AudioSys.sfx('hit');
    return false;
  }
  const st = calcStats(G.job, G.player.ch);
  const crit = Math.random() * 100 < st.crit;
  /* 높낮이 보정: 공중 적은 지상 근접 베기가 닿기 어려워 감소, 긴 창 찌르기는 거의 그대로,
     마법·스킬·총격은 공중 표적을 노리기 쉬워 증가. 지상 적은 보정 없음. */
  let heightMult = 1, heightTag = '';
  if (e.fly) {
    const dt = opts.dmgType || 'physical';
    if (dt === 'magic' || dt === 'skill') { heightMult = 1.15; heightTag = ' 공중 +15%'; }
    else if (opts.hitFx === 'pierce') { heightMult = 0.95; heightTag = ' 공중 -5%'; }
    else if (opts.hitFx === 'bullet' || opts.hitFx === 'pellet') { heightMult = 1.10; heightTag = ' 공중 +10%'; }
    else { heightMult = 0.70; heightTag = ' 공중 -30%'; }
  }
  let dmg = st.atk * (1 + G.player.buffAtk + dropBuffPct(G.player, 'atk')) * mult * heightMult * rand(0.9, 1.1) * (crit ? (st.critDmg || 1.65) : 1);
  e.hp -= dmg; e.flash = 0.12; e.hurtT = 0.22;
  if (!e.boss && !e.midboss) e.kbx += (opts.kb || 130) * (opts.dir || G.player.dir);
  G.combo++; G.comboTimer = 2.2; updateCombo();
  addText(e.x + rand(-14, 14), headY(e.y) + 8, fmt(dmg) + (crit ? ' 치명타!' : '') + heightTag, crit ? '#ffb84d' : heightTag ? '#aee6ff' : '#ffffff', crit ? 23 : 17);
  bloodBurst(e.x, bodyCenterY(e.y), opts.dir || G.player.dir, Math.round((crit ? 34 : 20) * (opts.bloodScale || 1)), crit ? 300 : 230);
  // 판정(명중) 결과 이펙트도 스킬마다 다른 형태: 베인 자국/관통 구멍/화염/서리/십자/탄흔 등
  if (opts.hitFx) G.effects.push({ kind: 'hitfx', fx: opts.hitFx, x: e.x, y: e.y, dir: opts.dir || G.player.dir,
    t: 0, life: 0.40, color: opts.color || '#ffe98a', r: (crit ? 92 : 68) * (opts.hitR || 1) });
  AudioSys.sfx(crit ? 'crit' : 'hit');
  const heavy = crit || opts.dmgType === 'skill';   // v3.0.5: 크리티컬·스킬 타격은 강타 히트스톱
  if (G.hitstop <= 0) G.hitstop = heavy ? 0.065 : 0.03;   // 다단히트마다 갱신하면 멈춘 것처럼 됨
  G.shake = Math.max(G.shake, heavy ? 6 : 3);
  if (opts.slow || (st.slowChance && Math.random() < st.slowChance)) e.slowT = Math.max(e.slowT, typeof opts.slow === 'number' ? opts.slow : 2.5);
  if (st.lifesteal && G.player.hp > 0) G.player.hp = Math.min(st.maxHp, G.player.hp + dmg * st.lifesteal);
  if (e.hp <= 0) killEnemy(e);
  return true;
}
function killEnemy(e) {
  G.kills++; updateWaveHud();
  bloodBurst(e.x, bodyCenterY(e.y), G.player.dir, e.boss ? 90 : e.midboss ? 64 : 38, e.boss ? 360 : 280);
  monsterDeathFx(e);   // 2단계: 종별 색 파편 + 먼지 퍼프
  AudioSys.sfx('die');
  const sp = G.stage.special, rwMult = G.stage.rewardMult || 1;
  const expGain = Math.round(e.exp * rwMult);
  gainExp(expGain);
  addText(e.x, headY(e.y) - 12, `+${fmt(expGain)} EXP`, '#7ae0ff', 14);
  const ch = G.player.ch;
  const gold = Math.round(BALANCE.enemyGold(G.stage.index) * curDiff().goldMult * rand(0.7, 1.5) *
    (e.boss ? (sp ? 5 : 14) : e.midboss ? 8 : e.elite ? 3 : 1) * (sp ? G.stage.goldMultSpecial : 1) * rwMult);
  ch.gold += gold;
  if (gold > 0) addText(e.x, headY(e.y) + 4, `+${fmt(gold)} 🪙`, '#ffd76a', 13);
  // 드롭
  const drops = [];
  if (sp === 'material') {
    // 소재 광산: 광석/결정 드롭이 주인공, 장비는 보스만
    if (e.boss) {
      drops.push(makeMaterialDrop('ore', 3), makeMaterialDrop('crystal', 2));
      if (Math.random() < (G.stage.materialsReward.coreChance || 0.35)) drops.push(makeMaterialDrop('core', 1));
      drops.push(makeItem(G.stage.index, { bonus: 1.0 + curDiff().itemBonus }));
    } else {
      if (Math.random() < 0.45) drops.push(makeMaterialDrop('ore', e.elite ? 2 : 1));
      if (Math.random() < 0.12 + (e.elite ? 0.18 : 0)) drops.push(makeMaterialDrop('crystal', 1));
    }
  } else if (sp === 'coin') {
    if (Math.random() < 0.75 || e.boss || e.elite)
      drops.push({ uid: ++itemSeq, slot: 'coin', rarity: e.boss ? 4 : 1, tier: G.stage.index, name: '황금 코인', stats: {},
        gold: Math.round(BALANCE.enemyGold(G.stage.index) * rand(2.5, 5) * (e.boss ? 6 : e.elite ? 2.5 : 1) * rwMult) });
    if (e.boss) drops.push(makeItem(G.stage.index, { bonus: 1.0 + curDiff().itemBonus }));
  } else if (sp === 'exp') {
    if (Math.random() < 0.75 || e.boss || e.elite)
      drops.push({ uid: ++itemSeq, slot: 'exp', rarity: e.boss ? 4 : 2, tier: G.stage.index, name: '경험치 구슬', stats: {},
        exp: Math.round(G.stage.enemyExp * rand(0.7, 1.3) * (e.boss ? 5 : e.elite ? 2.5 : 1) * rwMult) });
    if (e.boss) drops.push(makeItem(G.stage.index, { bonus: 1.0 + curDiff().itemBonus }));
  } else if (e.boss || e.midboss) { drops.push(makeItem(G.stage.index, { bonus: 1.2 + curDiff().itemBonus }), makeItem(G.stage.index, { bonus: 0.8 + curDiff().itemBonus })); }
  else if (Math.random() < (BALANCE.dropChance + curDiff().dropBonus) * (e.elite ? 2.2 : 1)) drops.push(makeItem(G.stage.index, { bonus: (e.elite ? 0.7 : 0) + curDiff().itemBonus }));
  if (e.physImmune) drops.push(makeBuffDrop());   // 물리 면역 적 처치 시 버프 아이템 확정 드롭 (주우면 즉시 적용)
  if (Math.random() < BALANCE.potionChance) drops.push(makePotion());
  drops.forEach((item, i) => G.drops.push({ item, x: e.x + rand(-30, 30) + i * 26, y: e.y + rand(-8, 14), t: 0 }));
  if (e.boss || e.midboss) { $('boss-bar').classList.add('hidden'); $('boss-bar').classList.remove('rage');
    G.shake = 16; hitstop(e.boss ? 0.1 : 0.085);
    if (e.boss) bossSlowmo(0.45);   // v3.0.5: 보스 처치 슬로우모션 0.45s (0.35~0.55 범위)
    if (e.midboss) toast('⚔ 중간보스 처치!', 2600); }
  persist(); updateHud();
  checkGateClear();
}
function checkGateClear() {
  if (G.enemies.some(e => e.hp > 0)) return;
  let progressed = false;
  G.gates.forEach(g => { if (g.spawned && !g.cleared) { g.cleared = true; progressed = true; } });
  if (!progressed) return;
  if (G.gates.every(g => g.cleared)) stageClear();
  else { AudioSys.sfx('gate'); toast('▶ 앞으로 나아가세요! GO!', 1800); }
}
function hurtPlayer(dmg) {
  const p = G.player; if (p.dead || p.dashT > 0) return;
  const st = calcStats(G.job, p.ch);
  const real = Math.max(1, Math.round(dmg * (1 - (st.damageReduction || 0)) * (1 - dropBuffPct(p, 'def')) * 100 / (100 + st.def * 2.2)));   // 방어력 버프: 받는 피해 20~30% 감소
  p.hp -= real; p.hurtT = 0.25; G.shake = Math.max(G.shake, 5);
  addText(p.x, p.y - 104, '-' + fmt(real), '#ff6a5c', 18);
  bloodBurst(p.x, p.y - 50, -p.dir, 18, 210);
  AudioSys.sfx('hurt'); updateHud();
  if (p.hp <= 0) { p.hp = 0; p.dead = true; AudioSys.sfx('die'); AudioSys.stopBgm();
    setTimeout(() => { G.screen = 'dead'; show('screen-dead'); }, 900); }
}
function faceNearestEnemy(p, range) {
  let best = null, bd = range;
  G.enemies.forEach(e => { if (e.hp <= 0) return;
    const d = Math.hypot(e.x - p.x, (e.y - p.y) * 1.6);
    if (d < bd) { bd = d; best = e; } });
  if (best && Math.abs(best.x - p.x) > 12) p.dir = best.x >= p.x ? 1 : -1;
}
function basicAttack() {
  const p = G.player, job = G.job;
  if (p.dead || p.atkTimer > 0 || G.paused || G.screen !== 'game') return;
  const mvAtk = resolveMoveInput();
  if (Math.abs(mvAtk.x) > 0.35) p.dir = mvAtk.x > 0 ? 1 : -1;   // 이동 입력 중이면 그 방향으로 공격 (자동 조준이 전환을 막지 않게)
  else if (p.atkLockT <= 0) faceNearestEnemy(p, job.ranged ? 520 : 230);
  p.lockDir = p.dir; p.atkLockT = job.atkRate + 0.18;
  p.atkTimer = job.atkRate; p.comboStep = (p.comboStep + 1) % 3;
  // 검사 베기는 15단계 재생(약 0.6초) — 쿨다운(atkRate)은 그대로
  const atkDur = job.id === 'swordsman' ? 0.8 : job.atkRate * 0.98;   // 칼날이 보이게 프레임 재생을 늦춤(쿨다운 0.5초와 맞춤)
  p.atkAnim = atkDur;
  p.anim = { kind: 'atk', t: atkDur, dur: atkDur, step: p.comboStep };
  const mult = (job.id === 'swordsman' ? [1.45, 1.6, 2.1] : [1, 1.1, 1.45])[p.comboStep];   // 검사: 느려진 연타만큼 배율 상향해 DPS 유지
  sendPartyAction({ type: 'attack', x: p.x, y: p.y, dir: p.dir });
  if (job.ranged) {
    AudioSys.sfx(job.weapon === 'gun' ? 'shot' : 'magic');
    // 무기 오버레이 없음: 스프라이트가 든 무기와 겹쳐 잔상처럼 보임
    // 마법사/힐러 기본공격 = 지팡이 끝에서 날아가는 마법구 (총알과 구분되는 큰 구체)
    const orb = job.weapon === 'staff' || job.weapon === 'mace';
    G.projectiles.push({ x: p.x + p.dir * 42, y: weaponY(p.y) - (orb ? 14 : 0), gy: p.y,
      vx: p.dir * (orb ? 560 : 720), vy: 0, mult,
      color: job.weapon === 'staff' ? '#c77aff' : job.weapon === 'mace' ? '#ffe98a' : job.palette.R,
      hitFx: job.weapon === 'staff' ? 'arcane' : job.weapon === 'mace' ? 'holy' : 'bullet', shape: JOB_PARTICLE[job.id],
      friendly: true, pierce: false, r: orb ? 14 : 7, life: orb ? 1.15 : 0.85,
      kind: job.weapon, fx: orb ? 'orb' : undefined, dmgType: orb ? 'magic' : 'physical' });   // 마법구=마법, 총알=물리
  } else {
    AudioSys.sfx(job.id === 'spearman' ? 'thrust' : 'swing');
    // 기본공격: 검사·창술사 모두 궤적/잔상 이펙트 없음 (모션만)
    let hitAny = false;
    G.enemies.forEach(e => { if (e.hp <= 0) return;
      const dx = (e.x - p.x) * p.dir, dy = Math.abs(e.y - p.y);
      if (dx > -20 && dx < job.atkRange + ANCHOR.hitHalfX && dy < ANCHOR.laneHalf) { damageEnemy(e, mult, { kb: p.comboStep === 2 ? 300 : 150, color: job.palette.R, dmgType: 'physical', hitFx: job.id === 'spearman' ? 'pierce' : 'cut', shape: JOB_PARTICLE[job.id] }); hitAny = true; } });
    if (hitAny && p.comboStep === 2) G.shake = Math.max(G.shake, 5);
  }
}
/* ===== 1.5단계: 스킬 15종 전면 리뉴얼 — 각 스킬(fx) 전용 동작·다단히트·제어·타격감 =====
   역할 분담: 1번=주력 타격/돌진/연타 · 2번=범위/제어(기절·속박·끌어당김)/유틸·버프·힐 · 3번=궁극기(다단히트·광역 폭발·임팩트 연출) */
function startUltCinema(sk, dur) {
  G.cinema = { t: 0, dur: Math.max(0.62, dur * 1.05), color: sk.color || '#ffd76a', accent: sk.accent || '#fff2b8', name: sk.name || '' };
}
function applyEnemyControl(e, stun, bind) {
  const k = (e.boss || e.midboss) ? 0.35 : 1;
  if (stun) e.stunT = Math.max(e.stunT || 0, stun * k);
  if (bind) e.bindT = Math.max(e.bindT || 0, bind * k);
}
function useSkill(i) {
  const p = G.player;
  if (!p || p.dead || G.paused || G.screen !== 'game') return;
  const si = skillSlotAt(G.job.id, i);                       // 장착 슬롯(1·2·3) → 직업 스킬 인덱스
  const baseSk = G.job.skills[si] || G.job.skills[i];
  const slv = skillLvOf(G.job.id)[si] || 0;                  // 스킬 강화 레벨(0~10): 레벨당 위력 +8%
  const sk = slv > 0 ? Object.assign({}, baseSk, { mult: baseSk.mult * (1 + slv * SKILL_LV_BONUS) }) : baseSk;
  if (p.cd[i] > 0) return;
  if (p.mp < sk.mp) { toast('MP가 부족합니다'); return; }
  const mvSk = resolveMoveInput();
  if (Math.abs(mvSk.x) > 0.35) p.dir = mvSk.x > 0 ? 1 : -1;
  else if (p.atkLockT <= 0) faceNearestEnemy(p, 560);
  let animT = sk.animT || (si === 2 ? 0.95 : 0.58);
  if (sk.fx === 'swordStorm' || sk.fx === 'lotusFist') animT = 1.5;
  p.lockDir = p.dir; p.atkLockT = Math.max(p.atkLockT, animT + 0.12);
  p.mp -= sk.mp; p.cd[i] = sk.cd; p.atkAnim = 0.3;
  p.anim = { kind: 'skill', t: animT, dur: animT, skillType: sk.type, skillIdx: si, fx: sk.fx, color: sk.color };
  if (si === 2) startUltCinema(sk, animT);
  AudioSys.sfx(sk.sfx);
  addText(p.x, headY(p.y) - 34, (si === 2 ? '★ ' : '') + sk.name + '!', sk.color, si === 2 ? 30 : 24);
  G._fxShape = JOB_PARTICLE[G.job.id];
  burst(p.x + p.dir * 34, weaponY(p.y), sk.color, si === 2 ? 80 : 44, si === 2 ? 520 : 430, G.job.id === 'swordsman');
  G.shake = Math.max(G.shake, si === 2 ? (sk.shake || 14) : Math.min(12, (sk.shake || 8)));
  hitstop(si === 2 ? (sk.hitstop || 0.085) : 0.035);
  sendPartyAction({ type: 'skill', skill: si, x: p.x, y: p.y, dir: p.dir });
  const st = calcStats(G.job, p.ch);
  const wy = weaponY(p.y), cy = bodyCenterY(p.y);
  const acc = sk.accent || sk.color;
  const inFront = (e, range, halfW) => e.hp > 0 && (e.x - p.x) * p.dir > -24 && (e.x - p.x) * p.dir < range + ANCHOR.hitHalfX && Math.abs(e.y - p.y) < (halfW || ANCHOR.laneHalf + 30);
  const inCircle = (e, cx, radius) => e.hp > 0 && Math.hypot(e.x - cx, (e.y - p.y) * 1.7) < radius + ANCHOR.hitHalfX;
  const kbDir = e => e.x >= p.x ? 1 : -1;
  switch (sk.fx) {
    /* ---------- 검사 ---------- */
    case 'moonRift': {   // 월광참: 초승달 검기 2연타 (전방 330px)
      const per = sk.mult / sk.hits;
      for (let n = 0; n < sk.hits; n++) scheduleSkill(n * 0.15, () => {
        if (p.dead) return;
        G.effects.push({ kind: 'moonRift', x: p.x + p.dir * 54, y: wy - 40 - n * 8, dir: p.dir, vx: p.dir * 900, vy: n ? -22 : 30, t: 0, life: 0.42, color: sk.color, accent: acc, r: 118, tier: n });
        burst(p.x + p.dir * 120, wy - 10, sk.color, 24, 430);
        G.enemies.forEach(e => { if (inFront(e, sk.range)) damageEnemy(e, per, { kb: n === sk.hits - 1 ? sk.kb : 140, dir: kbDir(e), color: sk.color, dmgType: 'skill', hitFx: 'cut' }); });
        G.shake = Math.max(G.shake, n ? 10 : 7); hitstop(0.06);
        AudioSys.sfx('slashBig');
      });
      break; }
    case 'swordQuake': { // 검파진: 전방 지면 강타 — 밀쳐내기 + 기절
      const cx = p.x + p.dir * 110;
      G.effects.push({ kind: 'swordQuake', x: cx, y: p.y, dir: p.dir, t: 0, life: 0.86, color: sk.color, accent: acc, r: sk.radius });
      scheduleSkill(0.12, () => {
        if (p.dead) return;
        G.enemies.forEach(e => { if (e.hp <= 0) return;
          const dx = (e.x - p.x) * p.dir, dy = Math.abs(e.y - p.y);
          if (dx > -46 && dx < sk.radius + ANCHOR.hitHalfX && dy < 96 + ANCHOR.laneHalf * 0.4)
            damageEnemy(e, sk.mult, { kb: sk.kb, dir: e.x >= cx ? 1 : -1, color: sk.color, dmgType: 'skill', hitFx: 'stun' }) && applyEnemyControl(e, sk.stun, 0); });
        G.shake = Math.max(G.shake, sk.shake || 12); hitstop(sk.hitstop || 0.065);
        AudioSys.sfx('earth');
      });
      break; }
    case 'swordStorm': { // 천검폭풍: 16연타 + 십자 대폭발
      const per = (sk.mult * 0.72) / sk.hits, fin = sk.mult * 0.28;
      p.anim = { kind: 'skill', t: 1.5, dur: 1.5, skillType: 'barrage', skillIdx: si, fx: sk.fx, color: sk.color };
      G.effects.push({ kind: 'swordStormAura', x: p.x, y: p.y, dir: p.dir, t: 0, life: 1.42, color: sk.color, accent: acc, r: sk.radius });
      for (let n = 0; n < sk.hits; n++) scheduleSkill(0.08 + n * 0.075, () => {
        if (p.dead) return;
        const targets = G.enemies.filter(e => inCircle(e, p.x, sk.radius));
        const t = targets.length ? targets[n % targets.length] : null;
        const ex = t ? t.x : p.x + p.dir * rand(110, 320), ey = t ? t.y : p.y + rand(-40, 40);
        G.effects.push({ kind: 'swordStormSlash', x: ex, y: ey, dir: t ? (t.x >= p.x ? 1 : -1) : p.dir, t: 0, life: 0.28, color: sk.color, accent: acc, r: rand(86, 128), rot: rand(-0.7, 0.7) + (n % 2 ? 0.8 : -0.8), n });
        burst(ex, bodyCenterY(ey), sk.color, 14, 380, true); AudioSys.sfx('swing');
        targets.forEach(e => damageEnemy(e, per, { kb: 55, dir: e.x >= p.x ? 1 : -1, color: sk.color, dmgType: 'skill', hitFx: 'cut' }));
        G.shake = Math.max(G.shake, 6); hitstop(0.025);
      });
      scheduleSkill(0.08 + sk.hits * 0.075 + 0.26, () => { // 마무리: 십자 대폭발
        if (p.dead) return;
        const tx = p.x + p.dir * 130;
        G.effects.push({ kind: 'swordStormFinal', x: tx, y: p.y, dir: p.dir, t: 0, life: 0.95, color: sk.color, accent: acc, r: 420 });
        hitstop(0.1); burst(tx, wy, sk.color, 74, 620, true);
        AudioSys.sfx('ult'); G.shake = Math.max(G.shake, 18);
        G.enemies.forEach(e => { if (inCircle(e, tx, 360)) damageEnemy(e, fin, { kb: sk.kb, dir: e.x >= tx ? 1 : -1, color: sk.color, dmgType: 'skill', hitFx: 'xcut' }); });
      });
      break; }
    /* ---------- 창술사 ---------- */
    case 'thrustCombo': { // 연쇄 관통: 6연속 찌르기 + 마무리 관통
      const per = sk.mult / sk.hits;
      for (let n = 0; n < sk.hits; n++) scheduleSkill(n * 0.085, () => {
        if (p.dead) return;
        const off = ((n % 3) - 1) * 15;
        const big = n === sk.hits - 1;
        G.effects.push({ kind: 'spearThrust', x: p.x + p.dir * 60, y: wy - 6 + off, dir: p.dir, t: 0, life: big ? 0.36 : 0.24, color: sk.color, accent: acc, r: sk.range + (big ? 60 : 0), big, n });
        AudioSys.sfx('thrust');
        G.enemies.forEach(e => { if (inFront(e, sk.range + (big ? 60 : 0), ANCHOR.laneHalf + 8))
          damageEnemy(e, per * (big ? 1.5 : 1), { kb: big ? sk.kb : 56, dir: p.dir, color: sk.color, dmgType: 'skill', hitFx: 'pierce' }); });
        G.shake = Math.max(G.shake, big ? 9 : 3); if (big) hitstop(0.065);
      });
      break; }
    case 'spearVortex': { // 창풍 소용돌이: 끌어당김 + 속박 + 4연타
      const per = sk.mult / sk.hits;
      G.effects.push({ kind: 'spearVortex', x: p.x, y: p.y, dir: p.dir, t: 0, life: 0.86, color: sk.color, accent: acc, r: sk.radius });
      for (let n = 0; n < sk.hits; n++) scheduleSkill(0.06 + n * 0.14, () => {
        if (p.dead) return;
        G.enemies.forEach(e => { if (!inCircle(e, p.x, sk.radius)) return;
          if (!(e.boss || e.midboss) && sk.pull) { e.x += (p.x - e.x) * 0.24; e.y += (p.y - e.y) * 0.16; }
          damageEnemy(e, per, { kb: n === sk.hits - 1 ? sk.kb : 40, dir: e.x >= p.x ? 1 : -1, color: sk.color, dmgType: 'skill', hitFx: 'spiral' });
          applyEnemyControl(e, 0, sk.bind); });
        G.shake = Math.max(G.shake, n === sk.hits - 1 ? 11 : 4); hitstop(0.03);
      });
      break; }
    case 'spearRain': { // 천창 폭우: 22창 낙하 + 거대 천창 마무리
      const targets = G.enemies.filter(e => e.hp > 0);
      const per = sk.mult / Math.sqrt(sk.count) * 1.55;
      for (let n = 0; n < sk.count; n++) {
        const t = targets.length ? pick(targets) : null;
        const tx = t ? t.x + rand(-56, 70) : p.x + p.dir * rand(200, 560);
        const ty = (t ? t.y : p.y) + rand(-30, 24);
        G.effects.push({ kind: 'rain', fx: 'spearRain', x: tx, y: ty, dir: p.dir, t: -(n * 0.042), life: 0.40, color: sk.color, accent: acc, mult: per, hit: false });
      }
      scheduleSkill(0.08 + sk.count * 0.042 + 0.34, () => {
        if (p.dead) return;
        const near = G.enemies.filter(e => e.hp > 0 && Math.abs(e.x - (p.x + p.dir * 300)) < 420);
        const tx = near.length ? pick(near).x : p.x + p.dir * 310;
        G.effects.push({ kind: 'spearRainFinal', x: tx, y: p.y, dir: p.dir, t: 0, life: 0.82, color: sk.color, accent: acc, r: 250 });
        hitstop(0.09); G.shake = Math.max(G.shake, 16);
        burst(tx, p.y - 30, sk.color, 58, 560); AudioSys.sfx('rain');
        G.enemies.forEach(e => { if (inCircle(e, tx, 220)) damageEnemy(e, 2.4, { kb: 420, dir: e.x >= tx ? 1 : -1, color: sk.color, dmgType: 'skill', hitFx: 'pierce' }); });
      });
      break; }
    /* ---------- 마법사 ---------- */
    case 'fireball': { // 작열 화염구: 관통 + 연쇄 폭발
      G.effects.push({ kind: 'fireCast', x: p.x + p.dir * 58, y: wy - 4, dir: p.dir, t: 0, life: 0.28, color: sk.color, accent: acc, r: 74 });
      G.projectiles.push({ x: p.x + p.dir * 52, y: wy - 4, gy: p.y, vx: p.dir * 950, vy: 0,
        mult: sk.mult, color: sk.color, accent: acc, friendly: true, pierce: true, kb: sk.kb,
        r: 26, life: 1.7, kind: 'skill', fx: 'fireball', hitFx: 'flame', shape: JOB_PARTICLE[G.job.id], dmgType: 'skill' });
      break; }
    case 'frostPrison': { // 빙결 감옥: 얼음 기둥 + 1.6초 속박
      const cx = p.x + p.dir * 130;
      G.effects.push({ kind: 'frostPrison', x: cx, y: p.y, dir: p.dir, t: 0, life: 0.95, color: sk.color, accent: acc, r: sk.radius });
      scheduleSkill(0.16, () => {
        if (p.dead) return;
        G.enemies.forEach(e => { if (inCircle(e, cx, sk.radius))
          damageEnemy(e, sk.mult, { kb: sk.kb, dir: e.x >= cx ? 1 : -1, color: sk.color, dmgType: 'skill', slow: sk.slow, hitFx: 'frost' }) && applyEnemyControl(e, 0, sk.bind); });
        G.shake = Math.max(G.shake, sk.shake || 11); hitstop(0.065);
        AudioSys.sfx('ice');
      });
      break; }
    case 'meteor': { // 유성우: 18발 유성 + 초대형 유성 마무리
      const targets = G.enemies.filter(e => e.hp > 0);
      const per = sk.mult / Math.sqrt(sk.count) * 1.55;
      for (let n = 0; n < sk.count; n++) {
        const t = targets.length ? pick(targets) : null;
        const tx = t ? t.x + rand(-90, 90) : p.x + p.dir * rand(90, 560);
        const ty = t ? t.y + rand(-16, 16) : p.y + rand(-40, 40);
        G.effects.push({ kind: 'rain', fx: 'meteor', x: tx, y: ty, dir: p.dir, t: -(n * 0.062), life: 0.66, color: sk.color, accent: acc, mult: per, hit: false });
      }
      scheduleSkill(0.10 + sk.count * 0.062 + 0.40, () => {
        if (p.dead) return;
        const near = G.enemies.filter(e => e.hp > 0 && Math.abs(e.x - (p.x + p.dir * 300)) < 460);
        const tx = near.length ? pick(near).x : p.x + p.dir * 300;
        G.effects.push({ kind: 'meteorFinal', x: tx, y: p.y, dir: p.dir, t: 0, life: 0.9, color: sk.color, accent: acc, r: 280 });
        hitstop(0.1); G.shake = Math.max(G.shake, 20);
        AudioSys.sfx('meteor');
        G.enemies.forEach(e => { if (inCircle(e, tx, 230)) damageEnemy(e, 2.6, { kb: 460, dir: e.x >= tx ? 1 : -1, color: sk.color, dmgType: 'skill', hitFx: 'craterHit' }); });
      });
      break; }
    /* ---------- 힐러 ---------- */
    case 'holyStrike': { // 성광 강타: 성광 돌진 강타 + 밀쳐내기
      p.dashT = 0.22; p.dashSpeed = 980; p.dashDir = p.dir;
      G.effects.push({ kind: 'holyStrike', x: p.x, y: p.y, dir: p.dir, t: 0, life: 0.44, color: sk.color, accent: acc, r: sk.range });
      G.enemies.forEach(e => { if (inFront(e, sk.range, ANCHOR.laneHalf + 24))
        damageEnemy(e, sk.mult, { kb: sk.kb, dir: p.dir, color: sk.color, dmgType: 'skill', hitFx: 'holy' }); });
      G.shake = Math.max(G.shake, sk.shake || 9); hitstop(0.065);
      break; }
    case 'healBloom': { // 치유의 빛: 회복 + 공격력·이속 버프 + 주변 정화
      const amount = playerAtk() * sk.mult + st.maxHp * 0.12;
      G.effects.push({ kind: 'healBloom', x: p.x, y: p.y, t: 0, life: 1.08, color: sk.color, accent: acc, r: sk.radius });
      G.effects.push({ kind: 'realfx', fx: 'fx-dove', x: p.x, y: headY(p.y) - 26, dir: p.dir, t: 0, life: 1.0, color: sk.color, r: 180, rise: 52 });
      healPlayer(amount);
      sendPartyAction({ type: 'heal', amount: Math.round(amount), x: p.x, y: p.y });
      p.buffAtk = sk.buffAtk; p.buffSpeed = sk.buffSpeed; p.buffT = sk.dur;
      addText(p.x, headY(p.y) - 12, `공격력 +${Math.round(sk.buffAtk * 100)}% · 이동속도 UP!`, '#ffe98a', 18);
      G.enemies.forEach(e => { if (inCircle(e, p.x, sk.radius))
        damageEnemy(e, sk.healMult, { kb: 90, dir: e.x >= p.x ? 1 : -1, color: sk.color, dmgType: 'skill', hitFx: 'holy' }); });
      break; }
    case 'holyJudgment': { // 신성 심판: 성광 기둥 5연타 + 시전자 회복
      const cx = p.x + p.dir * 130;
      G.effects.push({ kind: 'holyJudgment', x: cx, y: p.y, dir: p.dir, t: 0, life: 1.2, color: sk.color, accent: acc, r: sk.radius });
      const per = sk.mult / sk.hits;
      for (let n = 0; n < sk.hits; n++) scheduleSkill(0.14 + n * 0.15, () => {
        if (p.dead) return;
        G.effects.push({ kind: 'holyBolt', x: cx + rand(-90, 90), y: p.y + rand(-24, 24), dir: p.dir, t: 0, life: 0.42, color: sk.color, accent: acc, r: rand(150, 190), n });
        G.enemies.forEach(e => { if (inCircle(e, cx, sk.radius))
          damageEnemy(e, per, { kb: n === sk.hits - 1 ? sk.kb : 70, dir: e.x >= cx ? 1 : -1, color: sk.color, dmgType: 'skill', hitFx: 'holy' }); });
        G.shake = Math.max(G.shake, n === sk.hits - 1 ? 18 : 7); hitstop(n === sk.hits - 1 ? 0.095 : 0.03);
        AudioSys.sfx(n % 2 ? 'holy' : 'hit');
      });
      if (sk.healSelf) healPlayer(st.maxHp * sk.healSelf);
      break; }
    /* ---------- 거너 ---------- */
    case 'railPierce': { // 철갑 관통탄: 초고속 레일 빔 관통
      G.effects.push({ kind: 'railBeam', x: p.x + p.dir * 60, y: wy, dir: p.dir, t: 0, life: 0.42, color: sk.color, accent: acc, r: 660 });
      G.effects.push({ kind: 'realfx', fx: 'fx-muzzle', x: p.x + p.dir * 92, y: wy, dir: p.dir, t: 0, life: 0.22, color: sk.color, r: 170 });
      G.enemies.forEach(e => { if (e.hp <= 0) return;
        const dx = (e.x - p.x) * p.dir;
        if (dx > -20 && dx < 660 && Math.abs(e.y - p.y) < ANCHOR.laneHalf + 14)
          damageEnemy(e, sk.mult, { kb: sk.kb, dir: p.dir, color: sk.color, dmgType: 'skill', hitFx: 'bullet', hitR: 0.8 }); });
      G.shake = Math.max(G.shake, sk.shake || 9); hitstop(0.06);
      break; }
    case 'flameShotgun': { // 화염 산탄: 부채꼴 7발 + 밀쳐내기 + 둔화
      G.effects.push({ kind: 'flameCone', x: p.x + p.dir * 64, y: wy, dir: p.dir, t: 0, life: 0.28, color: sk.color, accent: acc, r: 78 });
      G.effects.push({ kind: 'realfx', fx: 'fx-muzzle', x: p.x + p.dir * 92, y: wy, dir: p.dir, t: 0, life: 0.22, color: sk.color, r: 190 });
      for (let n = 0; n < sk.count; n++) {
        const spread = (n - (sk.count - 1) / 2) * 0.125;
        G.projectiles.push({ x: p.x + p.dir * 50, y: wy, gy: p.y, vx: p.dir * 940 * Math.cos(spread), vy: 940 * Math.sin(spread) * 0.5,
          mult: sk.mult, color: sk.color, accent: acc, friendly: true, pierce: false, kb: sk.kb, slow: sk.slow,
          r: 8, life: 0.5, kind: 'skill', fx: 'flameShotgun', hitFx: 'pellet', hitR: 0.55, shape: JOB_PARTICLE[G.job.id], dmgType: 'skill' });
      }
      G.shake = Math.max(G.shake, sk.shake || 10); hitstop(0.06);
      break; }
    case 'bomb': { // 융단 폭격: 26발 곡사 박격포 + 대형 폭발 마무리
      const targets = G.enemies.filter(e => e.hp > 0);
      const per = sk.mult / Math.sqrt(sk.count) * 1.55;
      for (let n = 0; n < sk.count; n++) {
        let tx, ty;
        if (targets.length && n % 2) { const t = pick(targets); tx = t.x + rand(-70, 70); ty = t.y + rand(-30, 30); }
        else { tx = p.x + p.dir * (110 + n * 26 + rand(-16, 16)); ty = p.y + rand(-42, 42); }
        G.effects.push({ kind: 'rain', fx: 'bomb', x: tx, y: ty, dir: p.dir, t: -(n * 0.05), life: 0.6, color: sk.color, accent: acc, mult: per, hit: false });
      }
      for (let n = 0; n < 7; n++)
        G.effects.push({ kind: 'muzzle', fx: 'bomb', x: p.x + p.dir * 58, y: wy - 26, dir: p.dir, t: -n * 0.11, life: 0.16, color: '#ffd76a', r: 46 });
      G.effects.push({ kind: 'realfx', fx: 'fx-muzzle', x: p.x + p.dir * 86, y: wy - 8, dir: p.dir, t: 0, life: 0.25, color: sk.color, r: 180 });
      scheduleSkill(0.12 + sk.count * 0.05 + 0.34, () => {
        if (p.dead) return;
        const tx = p.x + p.dir * 430;
        G.effects.push({ kind: 'bombFinal', x: tx, y: p.y, dir: p.dir, t: 0, life: 0.88, color: sk.color, accent: acc, r: 270 });
        hitstop(0.09); G.shake = Math.max(G.shake, 18);
        burst(tx, p.y - 24, sk.color, 62, 580); AudioSys.sfx('bomb');
        G.enemies.forEach(e => { if (inCircle(e, tx, 230)) damageEnemy(e, 2.4, { kb: 440, dir: e.x >= tx ? 1 : -1, color: sk.color, dmgType: 'skill', hitFx: 'bombHit' }); });
      });
      break; }
    /* ---------- 격투가 (1.6A 신규) ---------- */
    case 'galeCombo': { // 질풍연격: 6연속 정권 + 마무리 강타
      const per = sk.mult / sk.hits;
      for (let n = 0; n < sk.hits; n++) scheduleSkill(n * 0.085, () => {
        if (p.dead) return;
        const off = ((n % 3) - 1) * 15, big = n === sk.hits - 1;
        const tx = p.x + p.dir * (big ? 132 : 104);
        G.effects.push({ kind: 'galeHit', x: tx, y: wy - 4 + off, dir: p.dir, t: 0, life: big ? 0.36 : 0.26, color: sk.color, accent: acc, r: big ? 205 : 122, big, n });
        AudioSys.sfx('thrust');
        G.enemies.forEach(e => { if (inFront(e, sk.range + (big ? 60 : 0), ANCHOR.laneHalf + 12))
          damageEnemy(e, per * (big ? 1.5 : 1), { kb: big ? sk.kb : 50, dir: p.dir, color: sk.color, dmgType: 'skill', hitFx: 'cut' }); });
        G.shake = Math.max(G.shake, big ? 9 : 3); if (big) hitstop(0.065);
      });
      break; }
    case 'crushQuake': { // 파쇄격: 전방 지면 강타 — 대지 파쇄 충격파 + 밀쳐내기 + 기절
      const cx = p.x + p.dir * 118;
      G.effects.push({ kind: 'crushQuake', x: cx, y: p.y, dir: p.dir, t: 0, life: 0.86, color: sk.color, accent: acc, r: sk.radius });
      scheduleSkill(0.12, () => {
        if (p.dead) return;
        G.enemies.forEach(e => { if (e.hp <= 0) return;
          const dx = (e.x - p.x) * p.dir, dy = Math.abs(e.y - p.y);
          if (dx > -46 && dx < sk.radius + ANCHOR.hitHalfX && dy < 96 + ANCHOR.laneHalf * 0.4)
            damageEnemy(e, sk.mult, { kb: sk.kb, dir: e.x >= cx ? 1 : -1, color: sk.color, dmgType: 'skill', hitFx: 'stun' }) && applyEnemyControl(e, sk.stun, 0); });
        G.shake = Math.max(G.shake, sk.shake || 12); hitstop(sk.hitstop || 0.065);
        AudioSys.sfx('earth');
      });
      break; }
    case 'lotusFist': { // 홍련폭쇄권: 14연타 + 홍련 불꽃 대폭발
      const per = (sk.mult * 0.72) / sk.hits, fin = sk.mult * 0.28;
      p.anim = { kind: 'skill', t: 1.5, dur: 1.5, skillType: 'barrage', skillIdx: si, fx: sk.fx, color: sk.color };
      G.effects.push({ kind: 'lotusAura', x: p.x, y: p.y, dir: p.dir, t: 0, life: 1.42, color: sk.color, accent: acc, r: sk.radius });
      for (let n = 0; n < sk.hits; n++) scheduleSkill(0.08 + n * 0.085, () => {
        if (p.dead) return;
        const targets = G.enemies.filter(e => inCircle(e, p.x, sk.radius));
        const t = targets.length ? targets[n % targets.length] : null;
        const ex = t ? t.x : p.x + p.dir * rand(110, 320), ey = t ? t.y : p.y + rand(-40, 40);
        G.effects.push({ kind: 'lotusHit', x: ex, y: ey, dir: t ? (t.x >= p.x ? 1 : -1) : p.dir, t: 0, life: 0.28, color: sk.color, accent: acc, r: rand(94, 138), n });
        burst(ex, bodyCenterY(ey), sk.color, 14, 380, true); AudioSys.sfx('swing');
        targets.forEach(e => damageEnemy(e, per, { kb: 55, dir: e.x >= p.x ? 1 : -1, color: sk.color, dmgType: 'skill', hitFx: 'cut' }));
        G.shake = Math.max(G.shake, 6); hitstop(0.025);
      });
      scheduleSkill(0.08 + sk.hits * 0.085 + 0.28, () => { // 마무리: 홍련 불꽃 대폭발
        if (p.dead) return;
        const tx = p.x + p.dir * 140;
        G.effects.push({ kind: 'lotusFinal', x: tx, y: p.y, dir: p.dir, t: 0, life: 0.95, color: sk.color, accent: acc, r: 420 });
        hitstop(0.1); burst(tx, wy, sk.color, 74, 620, true);
        AudioSys.sfx('ult'); G.shake = Math.max(G.shake, 18);
        G.enemies.forEach(e => { if (inCircle(e, tx, 360)) damageEnemy(e, fin, { kb: sk.kb, dir: e.x >= tx ? 1 : -1, color: sk.color, dmgType: 'skill', hitFx: 'xcut' }); });
      });
      break; }
  }
  updateHud();
}

function healPlayer(amount) {
  const p = G.player, st = calcStats(G.job, p.ch);
  const real = Math.min(st.maxHp - p.hp, Math.round(amount));
  p.hp += real;
  addText(p.x, p.y - 108, '+' + fmt(real), '#8fe38f', 20);
  burst(p.x, p.y - 50, '#8fe38f', 18, 140);
  updateHud();
}
function usePotion() {
  const p = G.player; if (!p || p.dead) return;
  const idx = p.ch.inventory.findIndex(it => it.slot === 'potion');
  if (idx < 0) { toast('포션이 없습니다'); return; }
  const it = p.ch.inventory[idx];
  if ((it.count || 1) > 1) it.count--; else p.ch.inventory.splice(idx, 1);
  AudioSys.sfx('potion');
  healPlayer(calcStats(G.job, p.ch).maxHp * 0.4);
  persist(); updateHud();
}
function stageClear() {
  if (G.cleared) return; G.cleared = true;
  const st = G.stage, ch = G.player.ch;
  AudioSys.sfx('clear');
  const loot = [makeItem(st.index, { bonus: (st.bossStage ? 0.9 : 0.25) + curDiff().itemBonus })];
  if (!st.special && (st.bossStage || Math.random() < 0.4)) loot.push(makeItem(st.index, { bonus: 0.4 + curDiff().itemBonus }));
  loot.forEach(it => addToInventory(it));
  ch.gold += st.clearGold;
  // 특수 던전 클리어 확정 소재 (일반 스테이지 진행도/보석과는 무관)
  let specialLine = '';
  if (st.special === 'material' && st.materialsReward) {
    const mr = st.materialsReward, rwMult = st.rewardMult || 1;
    const gotOre = Math.round(mr.ore * rwMult), gotCrystal = Math.round(mr.crystal * rwMult);
    save.materials.ore += gotOre; save.materials.crystal += gotCrystal;
    specialLine = `<br>⛏️ 소재 확정 획득: 🪨 단단한 광석 +${gotOre} · 🔮 마력 결정 +${gotCrystal}` +
      `<br><small>보유: 🪨 ${fmt(save.materials.ore)} · 🔮 ${fmt(save.materials.crystal)} · 🌟 ${fmt(save.materials.core)} — ⚒ 대장간에서 제작·강화하세요.</small>`;
  } else if (st.special === 'coin') {
    specialLine = `<br>🪙 황금 금고 클리어! 골드 보너스를 받았어요.`;
  } else if (st.special === 'exp') {
    specialLine = `<br>✨ 수련의 탑 클리어! 경험치 보너스를 받았어요.`;
  }
  if (st.special) specialLine += `<br><small>오늘 남은 입장: ${specialLeft(st.special)}/${SPECIAL_DAILY_LIMIT}회</small>`;
  const firstDiffClear = !st.special && clearedDiff(st.index) < G.diff;   // 이 난이도 첫 클리어
  const gemReward = st.special ? 0 : (firstDiffClear ? curDiff().gemFirst : 0) + (st.bossStage ? 10 : 0);
  if (gemReward) save.gems += gemReward;
  if (firstDiffClear) save.cleared[st.index] = G.diff;
  dailyInc('clear');
  const nextDiffOpened = firstDiffClear && G.diff < 2;
  if (!st.special && st.index === save.unlocked && st.index < 39) save.unlocked = st.index + 1;   // 최전선 스테이지를 깼을 때만 다음 해금 (점프 금지)
  gainExp(st.clearExp); persist();
  $('result-title').textContent = st.special ? `${SPECIAL_DUNGEONS.find(x => x.id === st.special).icon} ${st.name} 클리어!` : (st.bossStage ? '👹 보스 처치! 던전 클리어!' : '🎉 스테이지 클리어!') + ` (${curDiff().name})`;
  $('result-body').innerHTML =
    `<b>${st.name}</b><br>경험치 <b style="color:#7ae0ff">+${fmt(st.clearExp)}</b> · 골드 <b style="color:#ffd76a">+${fmt(st.clearGold)}</b><br>` +
    (gemReward ? `<br>보석 <b style="color:#7ae0ff">💎 +${gemReward}</b>` : '') +
    (nextDiffOpened ? `<br>🔓 <b style="color:${DIFFS[G.diff + 1].color}">${DIFFS[G.diff + 1].icon} ${DIFFS[G.diff + 1].name} 난이도 오픈!</b>` : '') + specialLine +
    loot.map(it => `<span class="loot r${it.rarity}">${RARITIES[it.rarity]} ${it.name}<br><small>${itemStatText(it)}</small></span>`).join('') +
    `<br><small>🎒 가방 버튼 또는 로비에서 장착할 수 있어요.</small>`;
  $('btn-result-next').style.display = st.special || st.index < 39 ? '' : 'none';
  if (st.special) {
    const left = specialLeft(st.special);
    $('btn-result-next').textContent = left > 0 ? `✨ 한 번 더 (${left}회 남음) · ⚡ ${STAMINA_COST} ▶` : '✨ 특수 던전 목록 ▶';
  } else if (st.index < 39) {
    const nd = diffUnlocked(st.index + 1, G.diff) ? G.diff : maxUnlockedDiff(st.index + 1);
    $('btn-result-next').textContent = `다음: ${STAGES[st.index + 1].shortName} ${STAGES[st.index + 1].name.split('—')[0]} (${DIFFS[nd].name}) · ⚡ ${STAMINA_COST} ▶`;
  }
  setTimeout(() => { G.screen = 'result'; show('screen-result'); AdSys.onStageCleared(); }, 700);
}
function addToInventory(item, ch) {
  const owner = ch || G.player.ch;
  if (item.slot === 'buff') { applyBuffDrop(item); return true; }   // 버프는 인벤토리에 넣지 않고 즉시 적용
  if (item.slot === 'material') { save.materials[item.matId] = (save.materials[item.matId] || 0) + (item.count || 1); return true; }
  if (item.slot === 'coin') { owner.gold += item.gold || 0; return true; }
  if (item.slot === 'exp') { if (G.player && owner === G.player.ch) gainExp(item.exp || 0); else owner.exp += item.exp || 0; return true; }
  const inv = owner.inventory;
  if (item.slot === 'potion') { const ex = inv.find(i => i.slot === 'potion');
    if (ex) { ex.count = (ex.count || 1) + (item.count || 1); return true; } }
  if (inv.length >= invCap()) { toast('인벤토리가 가득 찼습니다! 상점에서 확장할 수 있어요.'); return false; }
  inv.push(item); return true;
}

/* ================= 특수 던전 (소재/코인/경험치) ================= */
function specialToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function specialUsed(id) {
  if (save.special.date !== specialToday()) { save.special = { date: specialToday(), used: {} }; persist(); }
  return save.special.used[id] || 0;
}
function specialLeft(id) { return Math.max(0, SPECIAL_DAILY_LIMIT - specialUsed(id)); }
function specialScaleIdx() {
  const lv = G.job ? charSave(G.job.id).level : 1;
  return clamp(Math.max(save.unlocked || 0, Math.round((lv - 1) / 0.9)), 0, 39);
}
function makeMaterialDrop(matId, count) {
  const m = MATERIALS.find(x => x.id === matId);
  return { uid: ++itemSeq, slot: 'material', matId, rarity: m.rarity, tier: 0, name: m.name, stats: {}, count: count || 1 };
}
function openSpecial() {
  if (!G.job) return;
  renderSpecial();
  $('screen-special').classList.remove('hidden');
}
function closeSpecial() { $('screen-special').classList.add('hidden'); }
function renderSpecial() {
  const idx = specialScaleIdx(), df = curDiff();
  $('special-note').innerHTML =
    `하루 각 <b>${SPECIAL_DAILY_LIMIT}회</b> 입장 (입장 시 차감 · 자정 초기화) · 입장마다 <b style="color:#8fe38f">⚡ 스태미나 ${STAMINA_COST}</b> 소비 (현재 ${staminaCur()}/${STAMINA_MAX}) · 로비 난이도 <b style="color:${df.color}">${df.icon} ${df.name}</b> 적용 · 권장 Lv.${BALANCE.recLevel(idx) + df.recAdd}<br>` +
    `보유 소재: ${MATERIALS.map(m => `${m.icon} ${m.name} <b>${fmt(save.materials[m.id] || 0)}</b>`).join(' · ')} — 소재는 <b>⚒ 대장간</b>에서 장비 제작·강화에 써요.`;
  const wrap = $('special-cards'); wrap.innerHTML = '';
  SPECIAL_DUNGEONS.forEach(sp => {
    const left = specialLeft(sp.id), rw = specialRewards(sp.id, idx, G.diff);
    const card = document.createElement('div');
    card.className = 'special-card';
    card.style.setProperty('--sp', sp.color);
    card.style.backgroundImage = `linear-gradient(180deg,rgba(7,13,38,.25),rgba(7,13,38,.94) 78%),url(${stageThumb(DUNGEONS[sp.baseDungeon], 4)})`;
    const rewardLine = sp.id === 'material'
      ? `클리어 확정 🪨+${rw.materials.ore} 🔮+${rw.materials.crystal} · 보스 🌟 ${Math.round(rw.materials.coreChance * 100)}%`
      : sp.id === 'coin' ? `예상 골드 약 🪙 ${fmt(rw.clearGold + 36 * BALANCE.enemyGold(idx) * rw.goldMult)}`
      : `예상 경험치 약 ✨ ${fmt(rw.clearExp + rw.enemyExp * 36)} (약 반 레벨)`;
    card.innerHTML =
      `<div class="sp-icon">${sp.icon}</div><h3>${sp.name}</h3>` +
      `<p>${sp.desc}</p><div class="sp-reward">${sp.reward}<br><b>${rewardLine}</b></div>` +
      `<div class="sp-left">오늘 남은 입장 <b>${left}/${SPECIAL_DAILY_LIMIT}</b> · ⚡ 스태미나 ${STAMINA_COST} (현재 ${staminaCur()})</div>` +
      (left > 0
        ? `<button class="gold-btn big sp-enter">⚔ 입장하기 · ⚡ ${STAMINA_COST}</button>`
        : `<button class="gold-btn big sp-refill">💎 ${SPECIAL_REFILL_GEMS}개로 1회 충전</button>`);
    const btn = card.querySelector('button');
    btn.onclick = () => {
      AudioSys.init();
      if (left <= 0) {
        if (save.gems < SPECIAL_REFILL_GEMS) { toast(`💎 보석이 ${SPECIAL_REFILL_GEMS - save.gems}개 부족해요`); return; }
        save.gems -= SPECIAL_REFILL_GEMS;
        save.special.used[sp.id] = Math.max(0, specialUsed(sp.id) - 1);
        persist(); AudioSys.sfx('pickup'); renderSpecial(); updateLobbyTop();
        toast(`✨ ${sp.name} 입장 횟수 +1 충전!`);
        return;
      }
      startSpecial(sp.id);
    };
    wrap.appendChild(card);
  });
}
/* 특수 던전 시작: 일반 스테이지 구조를 재사용하되 몬스터/보스/보상만 전용으로 교체.
   파티장이 시작하면 파티원도 함께 입장하고 각자 횟수를 차감한다.
   횟수가 없는 파티원은 보상 절반으로 함께 입장한다 (혼자 남지 않게). */
function startSpecial(id, opts = {}) {
  const sp = SPECIAL_DUNGEONS.find(x => x.id === id);
  if (!sp || !G.job) return;
  if (G.party.roomId && !G.party.host && !opts.fromParty) { toast('👑 파티장만 특수 던전을 시작할 수 있어요'); return; }
  const left = specialLeft(id);
  let rewardMult = 1;
  if (left <= 0 && !opts.fromParty) { toast(`오늘 ${sp.name} 입장 횟수를 다 썼어요. 💎 ${SPECIAL_REFILL_GEMS}개로 충전할 수 있어요.`); renderSpecial(); return; }
  if (!spendStamina()) return;   // 스태미나 부족 시 입장 횟수는 차감하지 않음
  closeStamina();
  if (left > 0) { save.special.used[id] = specialUsed(id) + 1; }
  else { rewardMult = 0.5; }
  persist();
  if (G.party.roomId && G.party.host && !opts.fromParty)
    sendPartyAction({ type: 'start', special: id, diff: G.diff });
  closeSpecial(); closeForge();
  const idx = specialScaleIdx(), df = curDiff(), rw = specialRewards(id, idx, G.diff);
  G.special = id;
  G.dungeonTab = sp.baseDungeon;
  G.stage = {
    index: idx, dungeon: sp.baseDungeon, sub: 4, bossStage: true, special: id, rewardMult,
    id: 'special-' + id, name: `${sp.name} (${df.name})`, shortName: sp.icon,
    recLevel: BALANCE.recLevel(idx) + df.recAdd, mobCount: 36,   // 특수 던전도 길이 2배
    enemyHp: Math.round(BALANCE.enemyHp(idx) * 1.1 * df.hpMult),
    enemyAtk: Math.round(BALANCE.enemyAtk(idx) * 0.95 * df.atkMult),
    enemyExp: rw.enemyExp, clearExp: Math.round(rw.clearExp * rewardMult),
    clearGold: Math.round(rw.clearGold * rewardMult),
    bossHp: Math.round(BALANCE.enemyHp(idx) * BALANCE.bossHpMult * 0.8 * df.hpMult),
    bossAtk: Math.round(BALANCE.enemyAtk(idx) * BALANCE.bossAtkMult * df.atkMult),
    goldMultSpecial: rw.goldMult, materialsReward: rw.materials,
    monsters: sp.monsters, boss: sp.boss, diff: G.diff,
  };
  beginStageRun(`${sp.icon} ${sp.name} · ${df.icon} ${df.name}`,
    id === 'material' ? '⛏️ 몬스터를 처치해 소재를 모으세요!' : id === 'coin' ? '🪙 황금 코인을 쓸어 담으세요!' : '✨ 경험치 구슬을 모아 레벨업하세요!');
}
/* 일반/특수 공용 전투 시작 (플레이어·게이트 초기화) */
function beginStageRun(title, objective) {
  const ch = charSave(G.job.id), st = calcStats(G.job, ch);
  G.player = { ch, x: 140, y: 430, dir: 1, hp: st.maxHp, mp: st.maxMp, vx: 0, vy: 0,
    atkTimer: 0, atkAnim: 0, comboStep: -1, cd: [0, 0, 0], dashCd: 0, dashT: 0,
    buffAtk: 0, buffSpeed: 0, buffT: 0, dropBuffs: {}, hurtT: 0, walkT: 0, dead: false, name: displayName(),
    face: 1, moveBlend: 0, seed: 0, anim: null, deathT: 0, ghosts: [], atkLockT: 0, lockDir: 1 };
  G.enemies = []; G.projectiles = []; G.particles = []; G.texts = []; G.drops = []; G.effects = [];
  G.camX = 0; G.kills = 0; G.combo = 0; G.cleared = false; G.bossRef = null; G.paused = false;
  G.hitstop = 0; G.slowmo = 0; G.shake = 0; hideBossWarn();   // v3.0.5: 스테이지 시작 시 연출 타이머 초기화
  const total = G.stage.mobCount, waveCount = G.stage.bossStage ? 6 : 8;   // 스테이지 길이 2배: 구간 수 2배
  G.gates = []; let remain = total;
  for (let i = 0; i < waveCount; i++) {
    const n = i === waveCount - 1 ? remain : Math.round(total / waveCount);
    remain -= n;
    G.gates.push({ x: 620 + i * 560, count: n, spawned: false, cleared: false, boss: G.stage.bossStage && i === waveCount - 1 });
  }
  G.totalMobs = total + (G.stage.bossStage ? 1 : 0) + (G.stage.sub === 2 && !G.stage.special ? 1 : 0);
  G.screen = 'game'; show(null);
  $('stage-title').textContent = title;
  $('objective').textContent = objective;
  $('boss-bar').classList.add('hidden'); $('boss-bar').classList.remove('rage');
  setupSkillButtons(); updateHud(); buildPartyFrames();
  fitStageTitle();   // v3.0.5: 제목 1줄 + 좌우 HUD 겹침 0 (파티 프레임 생성 후 측정)
  AudioSys.init(); AudioSys.startBgm(DUNGEONS[G.dungeonTab].bgm, 1);
  toast(title, 2600);
  spawnWave(G.gates[0]);   // 첫 웨이브는 입장 즉시 등장 (오른쪽으로 걸어가야만 적이 나오는 문제 수정)
  sendPartyState(true);
}

/* ================= 대장간 (제작 + 강화) ================= */
let forgeMode = 'rare', forgeSel = null;   // forgeSel: {where:'equip'|'inv', slot/index}
function openForge() {
  if (!G.job) return;
  forgeSel = null;
  renderForge();
  $('screen-forge').classList.remove('hidden');
}
function closeForge() { const el = $('screen-forge'); if (el) el.classList.add('hidden'); }
function matText(cost) {
  return MATERIALS.filter(m => cost[m.id]).map(m => `${m.icon} ${m.name} ${cost[m.id]}`).join(' · ');
}
function canAfford(ch, cost) {
  if (ch.gold < (cost.gold || 0)) return `골드가 ${(cost.gold || 0) - ch.gold} 부족해요`;
  for (const m of MATERIALS)
    if ((save.materials[m.id] || 0) < (cost[m.id] || 0))
      return `${m.icon} ${m.name}이(가) ${(cost[m.id] || 0) - (save.materials[m.id] || 0)}개 부족해요 (소재 광산에서 모으세요)`;
  return '';
}
function payCost(ch, cost) {
  ch.gold -= cost.gold || 0;
  MATERIALS.forEach(m => { save.materials[m.id] -= cost[m.id] || 0; });
}
function forgeEffect(success, big) {
  const fx = $('forge-fx'); if (!fx) return;
  fx.innerHTML = '';
  const hammer = document.createElement('div');
  hammer.className = 'forge-hammer'; hammer.textContent = '🔨';
  fx.appendChild(hammer);
  for (let i = 0; i < (big ? 46 : 28); i++) {
    const s = document.createElement('span');
    s.className = 'forge-spark' + (success ? '' : ' fail');
    const a = Math.random() * Math.PI * 2, dist = 46 + Math.random() * (big ? 150 : 105);
    s.style.setProperty('--dx', Math.cos(a) * dist + 'px');
    s.style.setProperty('--dy', (Math.sin(a) * dist - 34) + 'px');
    s.style.animationDelay = (0.22 + Math.random() * 0.18) + 's';
    fx.appendChild(s);
  }
  const flash = document.createElement('div');
  flash.className = 'forge-flash' + (success ? '' : ' fail');
  fx.appendChild(flash);
  AudioSys.sfx(success ? 'rare' : 'hurt');
  setTimeout(() => { fx.innerHTML = ''; }, 1250);
}
function craftItem(slot) {
  const ch = charSave(G.job.id), idx = gachaTier();
  const recipe = CRAFT[forgeMode];
  const cost = { ore: recipe.ore, crystal: recipe.crystal, core: recipe.core, gold: recipe.gold(idx) };
  if (ch.inventory.length >= invCap()) { $('forge-msg').textContent = '🎒 가방이 가득 찼어요. 먼저 비우거나 확장하세요.'; return; }
  const lack = canAfford(ch, cost);
  if (lack) { $('forge-msg').textContent = '⚠ ' + lack; AudioSys.sfx('hurt'); return; }
  payCost(ch, cost);
  let rarity;
  if (forgeMode === 'legend') rarity = 4;
  else { rarity = rollRarity(idx, 0.9); if (rarity < 2) rarity = 2; }   // 희귀 이상 보장
  const it = makeItem(idx, { slot, rarity });
  it.crafted = true;
  ch.inventory.push(it);
  persist();
  forgeEffect(true, rarity >= 4);
  $('forge-result').innerHTML =
    `<div class="forge-made r${it.rarity}"><canvas width="72" height="72"></canvas>` +
    `<b>[${RARITIES[it.rarity]}] ${it.name}</b><small>${itemStatText(it)}${setOf(it) ? '<br>🧩 ' + setOf(it).name + ' 세트' : ''}</small>` +
    `<button class="gold-btn" id="btn-forge-equip">바로 장착</button></div>`;
  $('forge-result').querySelector('canvas').getContext('2d').drawImage(itemThumb(it), 0, 0, 72, 72);
  $('btn-forge-equip').onclick = () => {
    if (equipItem(ch, it)) { AudioSys.sfx('equip'); $('forge-msg').textContent = `⚔ [${it.name}] 장착 완료!`; persist(); renderForge(true); }
  };
  $('forge-msg').textContent = `⚒ ${recipe.label} 완료! [${RARITIES[it.rarity]}] ${it.name}을(를) 만들었어요.`;
  renderForge(true);
}
function forgeTargets(ch) {
  const list = [];
  ['weapon', 'armor', 'acc'].forEach(slot => { if (ch.equip[slot]) list.push({ where: 'equip', slot, item: ch.equip[slot] }); });
  ch.inventory.forEach((it, i) => { if (it.slot !== 'potion') list.push({ where: 'inv', index: i, item: it }); });
  return list;
}
function enhanceSelected() {
  const ch = charSave(G.job.id);
  const targets = forgeTargets(ch);
  const sel = targets.find(t => forgeSel && t.where === forgeSel.where &&
    (t.where === 'equip' ? t.slot === forgeSel.slot : t.index === forgeSel.index));
  if (!sel) { $('forge-msg').textContent = '강화할 장비를 먼저 선택하세요.'; return; }
  const it = sel.item, plus = it.plus || 0;
  if (plus >= ENHANCE.max) { $('forge-msg').textContent = '이미 최대 강화(+10)예요.'; return; }
  const cost = ENHANCE.cost(plus, it);
  const lack = canAfford(ch, cost);
  if (lack) { $('forge-msg').textContent = '⚠ ' + lack; AudioSys.sfx('hurt'); return; }
  payCost(ch, cost);
  const rate = ENHANCE.rate(plus);
  const ok = Math.random() * 100 < rate;
  if (ok) it.plus = plus + 1;
  if (ok) dailyInc('enh');
  persist();
  forgeEffect(ok, ok && it.plus >= 7);
  $('forge-result').innerHTML =
    `<div class="forge-made r${it.rarity}"><canvas width="72" height="72"></canvas>` +
    `<b>${ok ? '✨ 강화 성공!' : '💨 강화 실패'} [${RARITIES[it.rarity]}] ${it.name}${plusLabel(it)}</b>` +
    `<small>${itemStatText(it)}${ok ? '' : '<br>단계는 떨어지지 않았어요. 재료만 소모됐습니다.'}</small></div>`;
  $('forge-result').querySelector('canvas').getContext('2d').drawImage(itemThumb(it), 0, 0, 72, 72);
  $('forge-msg').textContent = ok ? `⚒ +${it.plus} 강화 성공! (성공률 ${rate}%)` : `강화 실패… (성공률 ${rate}%, 단계 유지)`;
  if (G.player && G.player.ch === ch) updateHud();
  renderForge(true);
}
function renderForge(keepResult) {
  const ch = charSave(G.job.id), idx = gachaTier();
  $('forge-mats').innerHTML =
    MATERIALS.map(m => `<span class="lobby-currency">${m.icon} ${m.name} <b>${fmt(save.materials[m.id] || 0)}</b></span>`).join('') +
    `<span class="lobby-currency">🪙 ${fmt(ch.gold)}</span><span class="lobby-currency">💎 ${fmt(save.gems)}</span>`;
  // 제작
  document.querySelectorAll('#forge-mode .forge-mode-btn').forEach(b =>
    b.classList.toggle('sel', b.dataset.mode === forgeMode));
  const recipe = CRAFT[forgeMode];
  const cost = { ore: recipe.ore, crystal: recipe.crystal, core: recipe.core, gold: recipe.gold(idx) };
  $('forge-craft-cost').innerHTML =
    `${recipe.label}: ${matText(cost)} · 🪙 ${fmt(cost.gold)}` +
    (forgeMode === 'rare' ? ' · <b>희귀 이상 보장</b>' : ' · <b>전설 확정</b>') +
    `<br><small>소재는 ✨ 특수 던전 &gt; ⛏️ 소재 광산에서 모아요. 제작 장비 티어는 현재 해금 스테이지 기준이에요.</small>`;
  const lackCraft = canAfford(ch, cost);
  document.querySelectorAll('#forge-craft-btns button').forEach(b => {
    b.disabled = !!lackCraft || ch.inventory.length >= invCap();
    b.title = lackCraft || '';
  });
  // 강화 대상 목록
  const targets = forgeTargets(ch);
  if (!forgeSel && targets.length) forgeSel = { where: targets[0].where, slot: targets[0].slot, index: targets[0].index };
  const list = $('forge-list'); list.innerHTML = '';
  if (!targets.length) list.innerHTML = '<p class="forge-empty">강화할 장비가 없어요. 먼저 장비를 얻거나 제작하세요.</p>';
  targets.forEach(t => {
    const it = t.item;
    const b = document.createElement('button');
    const selected = forgeSel && t.where === forgeSel.where &&
      (t.where === 'equip' ? t.slot === forgeSel.slot : t.index === forgeSel.index);
    b.className = 'forge-item' + (selected ? ' sel' : '');
    b.innerHTML = `<canvas width="40" height="40"></canvas><span><b class="r${it.rarity}">[${RARITIES[it.rarity]}] ${it.name}${plusLabel(it)}</b>` +
      `<small>${t.where === 'equip' ? '⚔ 장착 중' : '🎒 가방'} · ${itemStatText(it)}</small></span>`;
    b.querySelector('canvas').getContext('2d').drawImage(itemThumb(it), 0, 0, 40, 40);
    b.onclick = () => { forgeSel = { where: t.where, slot: t.slot, index: t.index }; AudioSys.sfx('click'); renderForge(true); };
    list.appendChild(b);
  });
  // 강화 상세
  const sel = targets.find(t => forgeSel && t.where === forgeSel.where &&
    (t.where === 'equip' ? t.slot === forgeSel.slot : t.index === forgeSel.index));
  const detail = $('forge-enhance-detail');
  if (!sel) { detail.innerHTML = ''; $('btn-enhance').disabled = true; }
  else {
    const it = sel.item, plus = it.plus || 0;
    if (plus >= ENHANCE.max) {
      detail.innerHTML = `<b>[${RARITIES[it.rarity]}] ${it.name} +${plus}</b> — 최대 강화 완료! 스탯 +${Math.round(plus * ENHANCE.statPerPlus * 100)}%`;
      $('btn-enhance').disabled = true; $('btn-enhance').textContent = '최대 강화';
    } else {
      const c2 = ENHANCE.cost(plus, it), rate = ENHANCE.rate(plus), lack = canAfford(ch, c2);
      detail.innerHTML =
        `<b>[${RARITIES[it.rarity]}] ${it.name}${plusLabel(it)}</b> → <b style="color:#ffd76a">+${plus + 1}</b> ` +
        `(스탯 +${Math.round(plus * ENHANCE.statPerPlus * 100)}% → +${Math.round((plus + 1) * ENHANCE.statPerPlus * 100)}%)<br>` +
        `성공률 <b>${rate}%</b> · 비용 ${matText(c2)} · 🪙 ${fmt(c2.gold)}` +
        `<br><small>실패해도 강화 단계는 떨어지지 않아요. 재료만 소모됩니다.</small>` +
        (lack ? `<br><span style="color:#ff8a7a">⚠ ${lack}</span>` : '');
      $('btn-enhance').disabled = !!lack;
      $('btn-enhance').textContent = `⚒ +${plus + 1} 강화하기 (${rate}%)`;
    }
  }
  if (!keepResult) { $('forge-result').innerHTML = ''; $('forge-msg').textContent = ''; }
}

/* ================= 업데이트 ================= */
function update(dt) {
  if (G.screen !== 'game' || G.paused) return;
  const realDt = dt;   // v3.0.5: 히트스톱 상한·실시간 감소로 타이머/쿨다운이 꼬이지 않게
  if (G.hitstop > HITSTOP_MAX) G.hitstop = HITSTOP_MAX;
  if (G.hitstop > 0) { G.hitstop = Math.max(0, G.hitstop - realDt); dt *= 0.12; }
  if (G.slowmo > 0) { G.slowmo = Math.max(0, G.slowmo - realDt); dt *= G.slowScale || 0.35; }   // 보스 처치 슬로우모션
  G.time += dt;
  if (G.cinema) { G.cinema.t += dt; if (G.cinema.t >= G.cinema.dur) G.cinema = null; }
  const p = G.player, st = calcStats(G.job, p.ch);
  // 이동 입력
  const mv = resolveMoveInput();
  let mx = mv.x, my = mv.y;
  const len = Math.hypot(mx, my); if (len > 1) { mx /= len; my /= len; }
  const gate = G.gates.find(g => g.spawned && !g.cleared);
  const maxX = gate ? gate.x + 430 : WORLD_W - 60;
  if (!p.dead) {
    const pivot = 0.68 + 0.32 * Math.abs(p.face === undefined ? 1 : p.face);  // 뒤도는 중 피벗 감속 완화 (전환이 답답하지 않게)
    const spd = st.speed * (1 + p.buffSpeed + dropBuffPct(p, 'speed')) * (p.atkAnim > 0.1 && !G.job.ranged ? 0.35 : 1) * pivot;
    p.x = clamp(p.x + mx * spd * dt, 36, maxX);
    p.y = clamp(p.y + my * spd * 0.62 * dt, LANE_TOP, LANE_BOT);
    // 반대쪽 이동 입력이 있으면 공격 방향 고정을 바로 풀어 전환이 막히지 않게
    if (Math.abs(mx) > 0.35 && Math.sign(mx) !== p.lockDir) p.atkLockT = Math.min(p.atkLockT || 0, 0.06);
    if (p.atkLockT > 0 && Math.abs(mx) <= 0.35) p.dir = p.lockDir;
    else if (mx !== 0) p.dir = mx > 0 ? 1 : -1;
    const moveMag = Math.min(1, Math.hypot(mx, my));
    p.moveBlend += (moveMag - p.moveBlend) * Math.min(1, dt * 10);
    if (moveMag > 0.08) p.walkT += dt * 12.5 * (0.35 + moveMag * 0.65);
    if (p.dashT > 0) { p.dashT -= dt; p.x = clamp(p.x + p.dashDir * (p.dashSpeed || 760) * dt, 36, maxX);
      G.particles.push({ x: p.x, y: p.y - 40, vx: -p.dashDir * 60, vy: 0, t: 0, life: 0.3, color: '#bfe9ff', size: 1.8, shape: 'dot', drag: 2.0, grav: 0 }); }
    if (G.atkHeld) basicAttack();
  }
  p.atkTimer = Math.max(0, p.atkTimer - dt); p.atkAnim = Math.max(0, p.atkAnim - dt);
  if (p.anim) { p.anim.t -= dt; if (p.anim.t <= 0) p.anim = null; }
  if (p.dead) p.deathT += dt;
  updateFacing(p, dt, true);
  p.ghosts = [];   // 몸 잔상 없음 (사용자 지적: 휘두를 때 잔상 남지 않게)
  p.hurtT = Math.max(0, p.hurtT - dt); p.dashCd = Math.max(0, p.dashCd - dt); p.atkLockT = Math.max(0, (p.atkLockT || 0) - dt);
  p.cd = p.cd.map(c => Math.max(0, c - dt));
  if (p.buffT > 0) { p.buffT -= dt; if (p.buffT <= 0) { p.buffAtk = 0; p.buffSpeed = 0; } }
  if (p.dropBuffs) Object.keys(p.dropBuffs).forEach(k => { const b = p.dropBuffs[k];
    if (b.t > 0) { b.t -= dt; if (b.t <= 0) { b.t = 0; b.pct = 0;
      addText(p.x, p.y - 124, `${BUFF_DROP[k].icon} ${BUFF_DROP[k].label} 버프 종료`, '#cfcfcf', 14); } } });
  p.mp = Math.min(st.maxMp, p.mp + st.maxMp * 0.022 * dt + 2.2 * dt);
  if (G.comboTimer > 0) { G.comboTimer -= dt; if (G.comboTimer <= 0) { G.combo = 0; updateCombo(); } }
  // 게이트 스폰 (이전 구간을 클리어한 뒤에만 다음 웨이브 등장)
  G.gates.forEach((g, i) => { if (!g.spawned && (i === 0 || G.gates[i - 1].cleared) && p.x > g.x - 430) spawnWave(g); });
  // 적 AI
  G.enemies = G.enemies.filter(e => e.hp > 0 || (e.deathT || 0) < 0.7);
  G.enemies.forEach(e => {
    if (e.hp <= 0) { e.deathT = (e.deathT || 0) + dt; return; }
    e.flash = Math.max(0, e.flash - dt); e.slowT = Math.max(0, e.slowT - dt);
    e.hurtT = Math.max(0, (e.hurtT || 0) - dt);
    e.stunT = Math.max(0, (e.stunT || 0) - dt); e.bindT = Math.max(0, (e.bindT || 0) - dt);   // 1.5단계: 기절·속박
    e.atkAnim = Math.max(0, (e.atkAnim || 0) - dt);
    e.castT = Math.max(0, (e.castT || 0) - dt);
    if (e.jumpT > 0) { e.jumpT = Math.max(0, e.jumpT - dt);
      if (e.jumpT <= 0) { burst(e.x, e.y - 8, '#ffb84d', 16, 240); G.shake = Math.max(G.shake, e.boss ? 9 : 6); } }   // 2단계: 보스 점프 슬램 착지 먼지
    updateFacing(e, dt);
    e.x += e.kbx * dt; e.kbx *= Math.pow(0.0018, dt);
    const dx = p.x - e.x, dy = p.y - e.y, dist = Math.hypot(dx, dy * 1.6);
    e.dir = dx >= 0 ? 1 : -1;
    const range = e.ranged ? 300 : 76;
    e.atkT -= dt;
    const stunned = (e.stunT || 0) > 0, bound = (e.bindT || 0) > 0;   // 1.5단계: 기절(행동 불가) · 속박(이동 불가)
    if (stunned) { e.moveBlend = Math.max(0, (e.moveBlend || 0) - dt * 6); e.windup = 0; }
    else if (e.windup > 0) {
      e.windup -= dt;
      if (e.windup <= 0) {
        e.atkAnim = 0.3;
        if (e.ranged) { G.projectiles.push({ x: e.x + e.dir * 34, y: weaponY(e.y), gy: e.y, vx: e.dir * 330, vy: clamp(dy, -60, 60),
          mult: 0, atk: e.atk, color: '#c77aff', friendly: false, r: 8, life: 1.6, kind: 'enemy' }); AudioSys.sfx('magic'); }
        else if (Math.abs(dx) < 104 && Math.abs(dy) < ANCHOR.laneHalf) hurtPlayer(e.atk * rand(0.85, 1.15));
        e.atkT = rand(0.9, 1.5);
      }
    } else if (e.chargeTele > 0) {
      e.chargeTele -= dt; e.moveBlend = 0;
      if (e.chargeTele <= 0) { e.chargeT = 0.48; e.chargeHit = false; AudioSys.sfx('roar'); }
    } else if (e.chargeT > 0) {
      e.chargeT -= dt; e.moveBlend = 1; e.walkT += dt * 14;
      e.x = clamp(e.x + e.dir * 580 * dt, 40, WORLD_W - 40);
      G.particles.push({ x: e.x, y: e.y - 6, vx: -e.dir * 90, vy: -30, t: 0, life: 0.4, color: '#c9b8a8', size: 1.7, shape: 'dot', drag: 2.0, grav: 60 });
      if (!e.chargeHit && !p.dead && Math.abs(p.x - e.x) < 56 * e.scale && Math.abs(p.y - e.y) < 56) {
        e.chargeHit = true; hurtPlayer(e.atk * 1.35); }
    } else if (!p.dead && dist > range && !bound) {
      const sp = e.speed * (e.slowT > 0 ? 0.45 : 1) * (e.boss && e.hp / e.maxHp < 0.3 ? 1.35 : 1) * (0.5 + 0.5 * Math.abs(e.face === undefined ? 1 : e.face));
      e.x += Math.sign(dx) * sp * dt * clamp(Math.abs(dx) / 90, 0.25, 1);
      e.y = clamp(e.y + Math.sign(dy) * sp * 0.55 * dt, LANE_TOP, LANE_BOT);
      e.walkT += dt * 10.5; e.moveBlend = Math.min(1, (e.moveBlend || 0) + dt * 6);
    } else if (!p.dead && e.atkT <= 0) {
      e.windupDur = e.boss || e.midboss ? 0.42 : 0.34;
      e.windup = e.windupDur; e.moveBlend = 0;
    } else e.moveBlend = Math.max(0, (e.moveBlend || 0) - dt * 6);
    // 중간보스/보스 스킬: 돌진 / 탄막 / 점프 슬램 순환
    if ((e.boss || e.midboss) && !p.dead && e.chargeT <= 0 && e.chargeTele <= 0 && !stunned && !bound) {
      e.skillCd -= dt;
      if (e.skillCd <= 0 && dist < 560) {
        e.skillCd = (e.boss ? rand(3.0, 4.2) : rand(3.8, 5.0)) * (e.boss && e.hp / e.maxHp < 0.3 ? 0.7 : 1);
        const sk = e.skillIdx++ % 3;
        if (sk === 0) { e.chargeTele = 0.62; e.dir = dx >= 0 ? 1 : -1;
          G.effects.push({ kind: 'chargeTele', x: e.x, y: e.y, dir: e.dir, t: 0, life: 0.62, color: '#ff5c3c', r: 520 });
          toast(e.midboss ? '⚠ 중간보스 돌진!' : '⚠ 보스 돌진!', 1200); }
        else if (sk === 1) { e.castT = 0.55; AudioSys.sfx('magic');
          for (let n = 0; n < 5; n++) { const ang = Math.atan2(bodyCenterY(p.y) - weaponY(e.y), p.x - e.x) + (n - 2) * 0.17;
            G.projectiles.push({ x: e.x + e.dir * 36, y: weaponY(e.y), gy: e.y, vx: Math.cos(ang) * 360, vy: Math.sin(ang) * 360,
              mult: 0, atk: e.atk * 0.85, color: '#ff7a5c', friendly: false, r: 9, life: 1.8, kind: 'enemy' }); } }
        else { e.jumpT = 0.7;
          G.effects.push({ kind: 'telegraph', x: p.x, y: p.y, t: 0, life: 0.72, color: '#ff5c3c', r: 126, atk: e.atk * 1.5 }); }
      }
      if (G.bossRef === e) updateBossBar(e);
    }
    // 보스 패턴: 슬램 + 소환
    if (e.boss && !p.dead && !stunned && !bound) {
      e.slamT -= dt;
      if (e.slamT <= 0 && dist < 300) { e.slamT = rand(3.6, 5);
        G.effects.push({ kind: 'telegraph', x: p.x, y: p.y, t: 0, life: 0.75, color: '#ff5c3c', r: 118, atk: e.atk * 1.5 }); }
      const phase = e.hp / e.maxHp;
      if ((phase < 0.66 && e.summoned === 0) || (phase < 0.33 && e.summoned === 1)) {
        e.summoned++; AudioSys.sfx('roar'); toast('보스가 부하를 소환했습니다!');
        const d = DUNGEONS[G.dungeonTab];
        for (let i = 0; i < 3; i++) { const m = pick(d.monsters), type = ENEMY_TYPES[m[0]];
          G.enemies.push({ type: m[0], name: m[1], color: m[2], sprite: getEnemySprite(type.sprite, m[2]),
            x: e.x + rand(-220, 220), y: rand(LANE_TOP + 30, LANE_BOT - 10),
            hp: G.stage.enemyHp * type.hp, maxHp: G.stage.enemyHp * type.hp,
            atk: G.stage.enemyAtk * type.atk, speed: type.speed, scale: type.scale,
            exp: G.stage.enemyExp * type.exp, fly: !!type.fly, ranged: !!type.ranged,
            dir: -1, state: 'chase', atkT: 1, windup: 0, windupDur: 0.34, atkAnim: 0, flash: 0, kbx: 0, slowT: 0, walkT: 0, boss: false, midboss: false,
            face: -1, moveBlend: 0, seed: rand(0, 9), hurtT: 0, deathT: 0, skillCd: 99, skillIdx: 0, chargeTele: 0, chargeT: 0, castT: 0, jumpT: 0 });
          G.totalMobs++; }
        updateWaveHud();
      }
      updateBossBar(e);
    }
  });
  // 투사체
  G.projectiles = G.projectiles.filter(pr => pr.life > 0);
  G.projectiles.forEach(pr => {
    pr.life -= dt; pr.x += pr.vx * dt; pr.y += pr.vy * dt;
    if (Math.random() < FX_SCALE) G.particles.push({ x: pr.x, y: pr.y, vx: rand(-30, 30) - pr.vx * 0.08, vy: rand(-30, 30), t: 0, life: pr.kind === 'skill' ? 0.5 : 0.25, color: pr.color, size: pr.kind === 'skill' ? rand(1.0, 2.2) : rand(0.7, 1.4), shape: 'dot', drag: 1.8, grav: 120 });
    if (pr.friendly) {
      G.enemies.forEach(e => { if (e.hp <= 0 || (pr.hitSet && pr.hitSet.has(e))) return;
        if (Math.abs(pr.x - e.x) < ANCHOR.hitHalfX + pr.r && Math.abs(pr.y - bodyCenterY(e.y)) < ANCHOR.hitHalfY) {
          damageEnemy(e, pr.mult, { kb: pr.kb || 190, dir: Math.sign(pr.vx), color: pr.color, dmgType: pr.dmgType || 'physical', hitFx: pr.hitFx, shape: pr.shape, slow: pr.slow, hitR: pr.hitR, bloodScale: (pr.fx === 'shotgun' || pr.fx === 'flameShotgun') ? 0.45 : 1 });
          if (pr.fx === 'fireball') { // 작열 화염구: 착탄 화염 폭발 + 주변 연쇄 폭발 (1.5단계)
            G.effects.push({ kind: 'fireBurst', x: e.x, y: e.y, dir: Math.sign(pr.vx), t: 0, life: 0.58, color: pr.color, accent: pr.accent || pr.color, r: 175, big: true });
            burst(pr.x, bodyCenterY(e.y), pr.color, 42, 380); G.shake = Math.max(G.shake, 9); hitstop(0.06);
            G.enemies.forEach(o => { if (o !== e && o.hp > 0 && Math.hypot(o.x - e.x, (o.y - e.y) * 1.7) < 175) {
              G.effects.push({ kind: 'fireBurst', x: o.x, y: o.y, dir: o.x >= e.x ? 1 : -1, t: 0, life: 0.46, color: pr.color, accent: pr.accent || pr.color, r: 132 });
              damageEnemy(o, pr.mult * 0.55, { kb: 240, dir: o.x >= e.x ? 1 : -1, color: pr.color, dmgType: 'skill', hitFx: 'flame' }); } }); }
          if (pr.pierce) { (pr.hitSet = pr.hitSet || new Set()).add(e); } else pr.life = 0;
        } });
    } else if (!p.dead && Math.abs(pr.x - p.x) < ANCHOR.hitHalfX && Math.abs(pr.y - bodyCenterY(p.y)) < ANCHOR.hitHalfY) {
      hurtPlayer(pr.atk); pr.life = 0;
    }
  });
  // 예약된 다단 히트 (난무/연속 찌르기/회전 창격)
  if (G.skillEvents && G.skillEvents.length) {
    G.skillEvents = G.skillEvents.filter(ev => { ev.t -= dt; if (ev.t <= 0) { ev.fn(); return false; } return true; });
  }
  // 이펙트
  G.effects = G.effects.filter(ef => ef.t < ef.life);
  G.effects.forEach(ef => { ef.t += dt;
    if ((ef.kind === 'wave' || ef.kind === 'moon' || ef.kind === 'moonRift') && ef.t >= 0) { ef.x += ef.vx * dt; if (ef.vy) ef.y += ef.vy * dt;
      G.particles.push({ x: ef.x, y: ef.y - rand(0, 60), vx: -ef.dir * rand(40, 160), vy: rand(-90, 10), t: 0, life: rand(0.3, 0.6), color: ef.color, size: rand(1.0, 2.2), shape: 'dot', drag: 1.8, grav: 160 });
      if (Math.random() < 0.7) G.particles.push({ x: ef.x - ef.dir * rand(20, 70), y: ef.y - rand(-30, 50), vx: -ef.dir * rand(80, 220), vy: rand(-120, 30), t: 0, life: rand(0.35, 0.7), color: fxPal(ef.color).accent, size: rand(0.9, 2.0), shape: 'dot', drag: 1.8, grav: 160 }); }
    if (ef.kind === 'rain' && !ef.hit && ef.t >= ef.life - 0.06) { ef.hit = true;
      burst(ef.x, ef.y - 10, ef.color, ef.fx === 'bomb' ? 18 : 36, 380);   // 융단 24발 동시 착탄 파편 과다 방지
      AudioSys.sfx('hit'); G.shake = Math.max(G.shake, 6);
      // 착탄 결과도 각자: 창=땅에 박힌 창+균열 / 메테오=용암 크레이터 / 폭탄=연기 크레이터
      G.effects.push({ kind: ef.fx === 'spearRain' ? 'spearStick' : ef.fx === 'meteor' ? 'crater' : 'smokeCrater',
        x: ef.x, y: ef.y, dir: ef.dir, t: 0, life: 0.65, color: ef.color, r: ef.fx === 'meteor' ? 195 : 160 });
      G.enemies.forEach(e => { if (e.hp > 0 && Math.hypot(e.x - ef.x, (e.y - ef.y) * 1.6) < 150)
        damageEnemy(e, ef.mult, { kb: 220, dir: e.x >= ef.x ? 1 : -1, color: ef.color, dmgType: 'skill', bloodScale: 0.4,
          hitFx: ef.fx === 'spearRain' ? 'pierce' : ef.fx === 'meteor' ? 'craterHit' : 'bombHit' }); }); }
    if (ef.kind === 'telegraph' && !ef.hit && ef.t >= ef.life) { ef.hit = true;
      burst(ef.x, ef.y - 16, ef.color, 30, 320); AudioSys.sfx('rain'); G.shake = Math.max(G.shake, 10);
      if (!p.dead && Math.hypot(p.x - ef.x, (p.y - ef.y) * 1.6) < ef.r) hurtPlayer(ef.atk); }
  });
  // 드롭 줍기
  G.drops = G.drops.filter(dr => !dr.got);
  G.drops.forEach(dr => { dr.t += dt;
    const dist = Math.hypot(p.x - dr.x, p.y - dr.y);
    if (dist < 130 && !p.dead) { dr.x += (p.x - dr.x) * dt * 7; dr.y += (p.y - dr.y) * dt * 7; }
    if (dist < 42 && !p.dead) { dr.got = true;
      if (dr.item.slot === 'buff') { applyBuffDrop(dr.item); persist(); updateHud(); }   // 인벤토리행 아님: 줍는 즉시 10초 버프
      else if (addToInventory(dr.item)) {
        AudioSys.sfx(dr.item.rarity >= 2 ? 'rare' : 'pickup');
        const pickupLabel = dr.item.slot === 'material' ? `${dr.item.name} +${dr.item.count || 1} 획득!`
          : dr.item.slot === 'coin' ? `🪙 황금 코인 +${fmt(dr.item.gold || 0)}`
          : dr.item.slot === 'exp' ? `✨ 경험치 구슬 +${fmt(dr.item.exp || 0)} EXP`
          : `${RARITIES[dr.item.rarity]} ${dr.item.name} 획득!`;
        addText(p.x, p.y - 116, pickupLabel,
          ['#cfcfcf', '#7ae07a', '#5cb8ff', '#c77aff', '#ffb84d'][dr.item.rarity], dr.item.rarity >= 2 ? 19 : 15);
      }
      persist(); updateHud(); }
  });
  if (G.particles.length > 520) G.particles.splice(0, G.particles.length - 520);
  if (G.effects.length > 90) G.effects.splice(0, G.effects.length - 90);
  if (G.texts.length > 40) G.texts.splice(0, G.texts.length - 40);
  G.particles = G.particles.filter(pt => (pt.t += dt) < pt.life);
  G.particles.forEach(pt => { const dr = 1 / (1 + (pt.drag || 0) * dt); pt.vx *= dr; pt.vy = pt.vy * dr + (pt.grav != null ? pt.grav : 420) * dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; });
  G.texts = G.texts.filter(t => (t.t += dt) < 0.95);
  G.shake = Math.max(0, G.shake - dt * 42);
  // 카메라
  const targetCam = clamp(p.x - 400, 0, WORLD_W - 960);
  G.camX += (targetCam - G.camX) * Math.min(1, dt * 6);
  // 원격 파티원 보간
  G.remote.forEach(r => { const ox = r.x, oy = r.y;
    r.x += (r.tx - r.x) * Math.min(1, dt * 10); r.y += (r.ty - r.y) * Math.min(1, dt * 10);
    const spd = Math.hypot(r.x - ox, r.y - oy) / Math.max(dt, 0.001);
    r.moveBlend = clamp(spd / 220, 0, 1);
    if (r.moveBlend > 0.08) r.walkT += dt * 9 * r.moveBlend;
    updateFacing(r, dt);
    if (r.anim) { r.anim.t -= dt; if (r.anim.t <= 0) r.anim = null; } });
  G._uiT = (G._uiT || 0) + dt;
  if (G._uiT > 0.083) { G._uiT = 0; updateSkillCdUi(); updatePartyFrames(); }   // DOM 갱신은 12Hz로 충분(대시 0.1초 표시 유지)
  // 파티 상태 전송 (10Hz)
  G._netT = (G._netT || 0) + dt;
  if (G._netT > 0.1) { G._netT = 0; sendPartyState(); }
}
function updateCombo() {
  const el = $('combo');
  if (G.combo >= 3) { el.classList.remove('hidden'); $('combo-num').textContent = G.combo; }
  else el.classList.add('hidden');
}
const DASH_CD = 2.0;   // 전 직업 공통 대시 쿨타임 (초)
function updateSkillCdUi() {
  if (!G.player) return;
  for (let i = 0; i < 3; i++) {
    const sk = G.job.skills[skillSlotAt(G.job.id, i)];
    const b = $('btn-skill' + (i + 1)), cd = G.player.cd[i];
    const overlay = b.querySelector('.sk-cd');
    overlay.style.height = cd > 0 ? (cd / sk.cd * 100) + '%' : '0';
    overlay.textContent = cd > 0 ? Math.ceil(cd) : '';
    b.classList.toggle('no-mp', G.player.mp < sk.mp);
  }
  const dashBtn = $('btn-dash'), dashCd = G.player.dashCd || 0;
  const dashOverlay = dashBtn.querySelector('.sk-cd');
  if (dashOverlay) { dashOverlay.style.height = dashCd > 0 ? (dashCd / DASH_CD * 100) + '%' : '0';
    dashOverlay.textContent = dashCd > 0 ? dashCd.toFixed(1) : ''; }
  dashBtn.classList.toggle('on-cd', dashCd > 0);
  dashBtn.title = `대시 (쿨 ${DASH_CD}초)`;
  const potions = G.player.ch.inventory.filter(i => i.slot === 'potion').reduce((a, i) => a + (i.count || 1), 0);
  $('potion-count').textContent = potions;
}

/* ================= HUD / 파티 프레임 ================= */
function frameHtml(id, name, jobId, level, hp, maxHp, mp, maxMp) {
  return `<div class="pframe" id="pf-${id}"><canvas width="36" height="40"></canvas><div>
    <div class="pname">Lv.${level} ${name}</div>
    <div class="bar hp"><i style="width:${clamp(hp / maxHp * 100, 0, 100)}%"></i><span>${fmt(hp)} / ${fmt(maxHp)}</span></div>
    <div class="bar mp"><i style="width:${maxMp ? clamp(mp / maxMp * 100, 0, 100) : 0}%"></i></div></div></div>`;
}
function drawFramePortrait(el, jobId) {
  const cv = el && el.querySelector('canvas'); if (!cv) return;
  const g = cv.getContext('2d'); g.clearRect(0, 0, 36, 40);
  const im = heroSource(jobId, charColors(jobId));
  if (im) g.drawImage(im, im.width*0.22, 0, im.width*0.56, im.height*0.52, 0, 0, 36, 40);
  else { g.imageSmoothingEnabled=false; g.drawImage(jobSprites[jobId][0], 0, 0, 16, 18, 2, 0, 32, 36); }
}
function buildPartyFrames() {
  const wrap = $('party-frames'); wrap.innerHTML = '';
  if (!G.player) return;
  const st = calcStats(G.job, G.player.ch);
  wrap.insertAdjacentHTML('beforeend', frameHtml('me', G.player.name, G.job.id, G.player.ch.level, G.player.hp, st.maxHp, G.player.mp, st.maxMp));
  drawFramePortrait($('pf-me'), G.job.id);
  G.remote.forEach((r, id) => {
    wrap.insertAdjacentHTML('beforeend', frameHtml(id, r.name, r.job, r.level, r.hp, r.maxHp, r.mp || 0, r.maxMp || 1));
    drawFramePortrait($('pf-' + id), r.job);
  });
}
function setFrame(id, hp, maxHp, mp, maxMp, level) {
  const el = $('pf-' + id); if (!el) { buildPartyFrames(); return; }
  const bars = el.querySelectorAll('.bar i'), spans = el.querySelectorAll('.bar span');
  if (bars[0]) bars[0].style.width = clamp(hp / maxHp * 100, 0, 100) + '%';
  if (spans[0]) spans[0].textContent = `${fmt(hp)} / ${fmt(maxHp)}`;
  if (bars[1] && maxMp) bars[1].style.width = clamp(mp / maxMp * 100, 0, 100) + '%';
  if (level) { const nm = el.querySelector('.pname'); if (nm) nm.textContent = nm.textContent.replace(/Lv\.\d+/, 'Lv.' + level); }
}
function updatePartyFrames() {
  if (!G.player) return;
  const st = calcStats(G.job, G.player.ch);
  setFrame('me', G.player.hp, st.maxHp, G.player.mp, st.maxMp, G.player.ch.level);
  G.remote.forEach((r, id) => setFrame(id, r.hp, r.maxHp, r.mp || 0, r.maxMp || 1, r.level));
}
function updateHud() {
  if (!G.player) return;
  const ch = G.player.ch;
  $('exp-label').textContent = `EXP Lv.${ch.level}`;
  const need = BALANCE.expNeed(ch.level), pct = ch.level >= BALANCE.maxLevel ? 100 : ch.exp / need * 100;
  $('exp-fill').style.width = pct + '%';
  $('exp-pct').textContent = pct.toFixed(1) + '%';
  $('gold-label').textContent = '🪙 ' + fmt(ch.gold) + ' · 💎 ' + fmt(save.gems);
  const better = ch.inventory.some(it => it.slot !== 'potion' &&
    (!ch.equip[it.slot] || itemScore(it) > itemScore(ch.equip[it.slot])));
  $('inv-badge').classList.toggle('hidden', !better);
  updateWaveHud(); updatePartyFrames(); updateSkillCdUi();
}

/* ================= 렌더링 ================= */
const canvas = $('game'), ctx = canvas.getContext('2d');
// 캔버스 백킹 스토어는 fitStage에서 기기 픽셀에 맞춰 조정(RENDER_SCALE, 최대 2.5배)
ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality='high';
function render() {
  if (G.screen === 'job' && _mfCardJobs.length) mfTickJobCards();   // 직업 선택 카드 idle 호흡(1단계 시트)
  if (G.screen === 'hub') drawHubHero();                             // 3단계: 메인 로비 허브 영웅 프리뷰(호흡 프레임)
  const d = DUNGEONS[G.dungeonTab] || DUNGEONS[0];
  const cam = G.screen === 'game' || G.player ? G.camX : (G.time * 24) % 600;
  ctx.save();
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';   // 1.55: 매 프레임 고품질 스무딩 보장
  ctx.scale(RENDER_SCALE, RENDER_SCALE);
  if (G.shake > 0 && save.screenShake !== false) { const sh = Math.min(G.shake, SHAKE_CAP) * FX_SCALE; ctx.translate(rand(-sh, sh), rand(-sh, sh) * 0.6); }
  drawBackground(d, cam);
  if (G.screen === 'game' || G.screen === 'result' || G.screen === 'dead') {
    // 게이트 장벽 / GO 화살표
    G.gates.forEach(g => {
      if (g.spawned && !g.cleared) drawBarrier(g.x + 452 - cam, d);
      else if (g.cleared && !G.cleared && G.gates.some(x => !x.cleared) &&
               g === [...G.gates].reverse().find(x => x.cleared))
        drawGoArrow(Math.min(g.x + 470, WORLD_W - 90) - cam);
    });
    // 드롭
    G.drops.forEach(dr => {
      if (dr.item.slot === 'buff') {   // 버프: 원/썸네일 없이 종류 색 반투명 이펙트만 (공격 붉은/방어 파란/이속 노란)
        const bd = BUFF_DROP[dr.item.buffType], bob2 = Math.sin(G.time * 5 + dr.x) * 3;
        drawBuffWisps(dr.x - cam, dr.y + 4, 64, bd.color, dr.item.buffType, dr.x);
        ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.fillStyle = bd.color;
        const bl = `${bd.icon} ${bd.label} +${dr.item.pct}%`;
        ctx.strokeText(bl, dr.x - cam, dr.y - 58 + bob2); ctx.fillText(bl, dr.x - cam, dr.y - 58 + bob2);
        return; }
      const bob = Math.sin(G.time * 5 + dr.x) * 4;
      const cols = ['#cfcfcf', '#7ae07a', '#5cb8ff', '#c77aff', '#ffb84d'];
      const dx = dr.x - cam, pulse = 0.5 + 0.5 * Math.sin(G.time * 6 + dr.x);
      if (dr.item.rarity >= 2) { // 희귀 이상: 빛기둥 + 반짝임
        const bg2 = ctx.createLinearGradient(0, dr.y - 92, 0, dr.y + 6);
        bg2.addColorStop(0, cols[dr.item.rarity] + '00'); bg2.addColorStop(1, cols[dr.item.rarity] + '66');
        ctx.fillStyle = bg2; ctx.beginPath();
        ctx.moveTo(dx - 5, dr.y - 92); ctx.lineTo(dx + 5, dr.y - 92);
        ctx.lineTo(dx + 15, dr.y + 5); ctx.lineTo(dx - 15, dr.y + 5); ctx.closePath(); ctx.fill();
        for (let i = 0; i < 3; i++) { const a = G.time * 3 + i * 2.1 + dr.x;
          const sx = dx + Math.cos(a) * 17, sy = dr.y - 18 + Math.sin(a * 1.3) * 13, ss = 3 + pulse * 2.5;
          ctx.strokeStyle = cols[dr.item.rarity]; ctx.lineWidth = 1.8; ctx.beginPath();
          ctx.moveTo(sx - ss, sy); ctx.lineTo(sx + ss, sy); ctx.moveTo(sx, sy - ss); ctx.lineTo(sx, sy + ss); ctx.stroke(); }
      }
      ctx.fillStyle = cols[dr.item.rarity] + '55';
      ctx.beginPath(); ctx.ellipse(dx, dr.y + 4, 17 + pulse * 3, 6 + pulse, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = cols[dr.item.rarity] + 'aa'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(dx, dr.y + 4, 15 + pulse * 5, (15 + pulse * 5) * 0.36, 0, 0, 7); ctx.stroke();
      ctx.drawImage(itemThumb(dr.item), dx - 17, dr.y - 36 + bob, 34, 34);   // shadowBlur 제거(빛기둥/링 글로우 유지)
      if (dr.item.rarity >= 2) { ctx.fillStyle = cols[dr.item.rarity]; ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center'; ctx.fillText(trText(RARITIES[dr.item.rarity]), dr.x - cam, dr.y - 36 + bob); }
    });
    // 엔티티 (y 정렬)
    const ents = [];
    G.enemies.forEach(e => ents.push({ y: e.y, draw: () => drawEnemy(e, cam) }));
    G.remote.forEach(r => ents.push({ y: r.y, draw: () => drawHero(r.x - cam, r.y, r.job, r.dir, r.walkT, 0, r.name, r.hp / r.maxHp, r) }));
    if (G.player) ents.push({ y: G.player.y, draw: () => drawPlayer(cam) });
    // 이펙트 3D 깊이 정렬: 지면 이펙트(링/충격파/예고)는 바닥에 먼저 깔고,
    // 공중 이펙트(검기/폭발/낙하 등)는 레인 깊이 기준으로 캐릭터와 섞어 그려
    // 앞 레인 이펙트는 캐릭터를 가리고 뒤 레인 이펙트는 캐릭터 뒤로 들어간다
    const GROUND_FX = ['scar', 'xscar', 'crater', 'smokeCrater', 'spearStick', 'telegraph', 'chargeTele', 'groundHit', 'shockwave', 'swordQuake'];
    G.effects.filter(ef => GROUND_FX.includes(ef.kind)).forEach(ef => drawEffect(ef, cam));
    G.effects.filter(ef => !GROUND_FX.includes(ef.kind))
      .forEach(ef => ents.push({ y: efLaneY(ef), draw: () => drawEffect(ef, cam) }));
    ents.sort((a, b) => a.y - b.y).forEach(e => e.draw());
    // 앞 레이어 구조물 제거: 이동 중 캐릭터를 가려서 없앰 (뒷줄 프롭/배경은 유지)
    // 투사체: 종류마다 형태가 다름 — 화염구=불꽃 에셋+혀 궤적 / 마법구=룬 다이아 궤도 /
    // 성광구=십자 궤도 / 거너 총알은 스킬마다 다른 실제 총알 이미지(FMJ·철갑탄·벅샷)
    G.projectiles.forEach(pr => {
      const px = pr.x - cam, dep = depthAt(pr.gy !== undefined ? pr.gy : pr.y + 54), rr = pr.r * dep * 0.5;   // 이펙트 크기 절반
      const pal = fxPal(pr.color), dir = Math.sign(pr.vx || 1);
      if (pr.gy !== undefined) { ctx.globalAlpha = 0.55; ctx.fillStyle = '#080418';
        ctx.beginPath(); ctx.ellipse(px, pr.gy + 6, rr * 1.15, rr * 0.3, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
      ctx.save(); ctx.globalCompositeOperation = 'source-over';
      const ang = Math.atan2(pr.vy, pr.vx);
      if (pr.fx === 'fireball' || pr.fx === 'orb' || pr.fx === 'flameShotgun') {
        const key = (pr.fx === 'fireball' || pr.fx === 'flameShotgun') ? 'fx-flame' : 'fx-orb';   // 마법사·거너 화염 산탄: 실제 화염 이미지
        const sz = rr * (pr.fx === 'fireball' ? 5.2 : pr.fx === 'flameShotgun' ? 5.0 : pr.kind === 'staff' ? 5.9 : 4.6);   // 마법사 기본 마법구 표시만 소폭 확대 (판정 r 그대로)
        // 궤적: 화염구는 불꽃 혀 3갈래, 마법구는 뒤로 흩어지는 룬 다이아/십자 (원통 궤적 아님)
        for (let i = 1; i <= 2; i++) {   // 궤적: 도형 혀/다이아/십자 대신 작은 소재 이미지·빛방울
          const bx = px - dir * rr * (2.2 + i * 1.6), by = pr.y + Math.sin(G.time * 14 + i * 2.1) * rr * 0.5;
          if (pr.fx === 'fireball' || pr.fx === 'flameShotgun') drawFxImg('fx-flame', bx, by, rr * (3.4 - i * 0.8), rr * (3.4 - i * 0.8), ang, 0.75 - i * 0.18);
          else { const og2 = ctx.createRadialGradient(bx - 2, by - 2, 1, bx, by, rr * 1.1);
            og2.addColorStop(0, pal.core); og2.addColorStop(0.55, pal.light); og2.addColorStop(1, pal.deep);
            ctx.globalAlpha = 0.8 - i * 0.2; ctx.fillStyle = og2;
            ctx.beginPath(); ctx.arc(bx, by, rr * (1.05 - i * 0.22), 0, 7); ctx.fill(); }
        }
        ctx.globalAlpha = 1;
        if (drawFxImg(key, px, pr.y, sz * (pr.fx === 'fireball' ? 1.25 : 1), sz * (pr.fx === 'fireball' ? 1.25 : 1), (pr.fx === 'fireball' || pr.fx === 'flameShotgun') ? ang + Math.sin(G.time * 9) * 0.18 : G.time * 3.5 * dir, 1)) {
          ctx.restore(); ctx.globalAlpha = 1; return;
        }
      }
      // 거너 총알: 스킬마다 다른 실제 총알 이미지 (기본 FMJ / 관통 철갑탄 / 산탄 벅샷+와드)
      const bulletKind = pr.fx === 'pierce' ? 'pierce' : pr.fx === 'shotgun' ? 'shotgun'
        : pr.kind === 'gun' ? 'basic' : null;
      if (bulletKind) {
        const blen = (bulletKind === 'pierce' ? 58 : bulletKind === 'shotgun' ? 30 : 40) * dep;
        // 예광 궤적은 총알 뒤에만 짧게: 관통탄만 길고, 산탄은 거의 없음
        if (bulletKind !== 'shotgun') {
          ctx.save(); ctx.translate(px, pr.y); ctx.rotate(ang);
          ctx.globalAlpha = bulletKind === 'pierce' ? 0.85 : 0.55;
          ctx.strokeStyle = bulletKind === 'pierce' ? '#ffb84d' : '#ffe2a8'; ctx.lineCap = 'round';
          ctx.lineWidth = (bulletKind === 'pierce' ? 2.6 : 2) * dep;
          ctx.beginPath(); ctx.moveTo(-blen * (bulletKind === 'pierce' ? 1.55 : 0.95), 0);
          ctx.lineTo(-blen * 0.48, 0); ctx.stroke(); ctx.restore();
        }
        drawBullet(bulletKind, px, pr.y, blen, ang, 1);
      } else {
        // 적 마법 투사체 등 총알이 아닌 것은 작은 빛 구체로 구분
        const og = ctx.createRadialGradient(px - rr * 0.35, pr.y - rr * 0.4, 1, px, pr.y, rr * 1.5);
        og.addColorStop(0, pal.core); og.addColorStop(0.45, pal.main); og.addColorStop(1, pal.deep);
        ctx.globalAlpha = 1; ctx.fillStyle = og;
        ctx.beginPath(); ctx.arc(px, pr.y, rr * 1.35, 0, 7); ctx.fill();
      }
      ctx.restore(); ctx.globalAlpha = 1;
    });
    // 파티클: 작은 둥근 도트/피 방울. 속도 방향으로 살짝 늘어나는 물방울, 끝에서 부드럽게 사라진다.
    ctx.save(); ctx.globalCompositeOperation = 'source-over';
    G.particles.forEach(pt => {
      const dep = depthAt(clamp(pt.y + 46, LANE_TOP, LANE_BOT));
      const lifeK = clamp(pt.t / pt.life, 0, 1);
      const fade = lifeK < 0.55 ? 1 : 1 - (lifeK - 0.55) / 0.45;        // 후반부만 부드럽게 페이드
      const rr = Math.max(0.45, (pt.size || 1.5) * dep * (1 - lifeK * 0.35));
      const px = pt.x - cam, py = pt.y;
      if (pt.shape === 'shard') {   // 2단계: 몬스터 사망 파편 — 회전하는 작은 다이아 조각
        const sz = Math.max(1.4, (pt.size || 1.6) * dep * (1 - lifeK * 0.45) * 1.8);
        ctx.save(); ctx.translate(px, py); ctx.rotate((pt.rot || 0) + (pt.vr || 0) * pt.t);
        ctx.globalAlpha = 0.92 * fade; ctx.fillStyle = pt.color;
        ctx.beginPath(); ctx.moveTo(0, -sz); ctx.lineTo(sz * 0.62, sz * 0.15); ctx.lineTo(0, sz); ctx.lineTo(-sz * 0.62, -sz * 0.15); ctx.closePath(); ctx.fill();
        ctx.restore(); return;
      }
      // 파티클마다 save/rotate/ellipse는 비싸서 작은 원으로 그린다 (도트 크기라 차이 없음)
      ctx.globalAlpha = (pt.shape === 'blood' ? 0.94 : 0.88) * fade * fade;
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(px, py, rr, 0, 7); ctx.fill();
      if (rr > 2.0) { ctx.globalAlpha *= 0.55; ctx.fillStyle = pt.shape === 'blood' ? '#ff8a7a' : '#ffffff';
        ctx.beginPath(); ctx.arc(px - rr * 0.35, py - rr * 0.4, rr * 0.36, 0, 7); ctx.fill(); }
    });
    ctx.restore(); ctx.globalAlpha = 1;
    // 데미지 텍스트
    ctx.textAlign = 'center';
    G.texts.forEach(t => { ctx.globalAlpha = Math.min(1, (1 - t.t / 0.95) * 1.6);
      const pop = t.t < 0.14 ? 0.6 + (t.t / 0.14) * 0.55 : 1.15 - Math.min(0.15, (t.t - 0.14) * 0.5);
      ctx.font = `900 ${Math.round(t.size * pop)}px sans-serif`;
      ctx.lineWidth = 4.5; ctx.strokeStyle = 'rgba(0,0,0,.8)';
      const y = t.y - t.t * 56 - Math.sin(Math.min(1, t.t / 0.3) * Math.PI) * 6;
      ctx.strokeText(trText(t.str), t.x - cam, y);   // shadowBlur 제거: 외곽선만으로 가독성 충분
      const tg = ctx.createLinearGradient(0, y - t.size, 0, y + 4);
      tg.addColorStop(0, fxPal(t.color).core); tg.addColorStop(0.45, t.color); tg.addColorStop(1, fxPal(t.color).deep);
      ctx.fillStyle = tg; ctx.fillText(trText(t.str), t.x - cam, y); });
    ctx.globalAlpha = 1;
    // 미니맵
    drawMinimap(d);
    drawBossDanger();   // v3.0.5: 보스 위험 패턴 예고 시 화면 가장자리 붉은 경고 비네트 + 플래시
    // 1.5단계: 궁극기 임팩트 연출 (짧은 암전 + 집중선 + 스킬명 타이틀)
    drawUltCinema(cam);
  }
  ctx.restore();
}
/* v3.0.5 보스 위험 패턴 예고 마감: 붉은 텔레그래프가 살아있는 동안 화면 가장자리 경고 비네트와
   예고 시작 직후 짧은 테두리 플래시를 그린다(캔버스 2D·960×540 스테이지 좌표). */
function drawBossDanger() {
  let tele = null;
  for (const ef of G.effects) if ((ef.kind === 'telegraph' || ef.kind === 'chargeTele') && ef.t >= 0 && (!tele || ef.t / ef.life > tele.t / tele.life)) tele = ef;
  if (!tele) return;
  const u = clamp(tele.t / tele.life, 0, 1), pulse = 0.55 + 0.45 * Math.sin(G.time * 24);
  ctx.save();
  const vg = ctx.createRadialGradient(480, 270, 200, 480, 270, 610);
  vg.addColorStop(0, 'rgba(255,40,20,0)');
  vg.addColorStop(0.72, 'rgba(255,40,20,' + (0.04 + 0.07 * pulse * (0.4 + u)).toFixed(3) + ')');
  vg.addColorStop(1, 'rgba(255,28,10,' + (0.14 + 0.20 * pulse * (0.4 + u)).toFixed(3) + ')');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, 960, 540);
  if (tele.t < 0.14) { const f = 1 - tele.t / 0.14;
    ctx.strokeStyle = 'rgba(255,96,64,' + (0.8 * f).toFixed(3) + ')'; ctx.lineWidth = 7 * f + 1;
    ctx.strokeRect(3.5, 3.5, 953, 533); }
  ctx.restore();
}
/* 궁극기 임팩트 연출: 짧은 화면 암전·비네트 + 방사 집중선 + 스킬명 큰 타이틀 (캔버스 2D 전용) */
function drawUltCinema(cam) {
  const c = G.cinema; if (!c) return;
  const u = clamp(c.t / c.dur, 0, 1);
  const dim = u < 0.22 ? u / 0.22 : Math.max(0, 1 - Math.pow((u - 0.22) / 0.78, 1.4));
  if (dim <= 0.01) return;
  const pal = fxPal(c.color), acc = fxPal(c.accent || c.color);
  ctx.save();
  const vg = ctx.createRadialGradient(480, 268, 120, 480, 268, 560);
  vg.addColorStop(0, 'rgba(4,2,12,0)'); vg.addColorStop(0.55, 'rgba(4,2,12,' + (0.30 * dim).toFixed(3) + ')'); vg.addColorStop(1, 'rgba(4,2,12,' + (0.62 * dim).toFixed(3) + ')');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, 960, 540);
  ctx.fillStyle = 'rgba(4,2,12,' + (0.18 * dim).toFixed(3) + ')'; ctx.fillRect(0, 0, 960, 540);
  const px = G.player ? G.player.x - cam : 480, py = G.player ? bodyCenterY(G.player.y) : 270;
  const n = 46; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (seeded(i * 7) - 0.5) * 0.14 + G.time * 0.25;
    const r0 = 190 + seeded(i * 13) * 90 + Math.sin(G.time * 24 + i) * 14 * (1 - u);
    const len = 150 + seeded(i * 5) * 210;
    ctx.globalAlpha = dim * (0.35 + seeded(i * 3) * 0.45);
    ctx.strokeStyle = i % 4 === 0 ? acc.light : pal.light;
    ctx.lineWidth = 1.2 + seeded(i * 11) * 2.6;
    ctx.beginPath(); ctx.moveTo(px + Math.cos(a) * r0, py + Math.sin(a) * r0 * 0.72);
    ctx.lineTo(px + Math.cos(a) * (r0 + len), py + Math.sin(a) * (r0 + len) * 0.72); ctx.stroke();
  }
  const rr = 90 + u * 420;
  ctx.globalAlpha = dim * 0.55; ctx.strokeStyle = acc.core; ctx.lineWidth = 5 * (1 - u) + 1;
  ctx.beginPath(); ctx.ellipse(px, py, rr, rr * 0.62, 0, 0, 7); ctx.stroke();
  ctx.globalAlpha = dim * 0.35; ctx.strokeStyle = pal.main; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(px, py, rr * 0.72, rr * 0.45, 0, 0, 7); ctx.stroke();
  if (c.name) {
    const pop = u < 0.16 ? 0.7 + (u / 0.16) * 0.42 : 1.12 - Math.min(0.12, (u - 0.16) * 0.6);
    ctx.globalAlpha = Math.min(1, dim * 1.35);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `900 ${Math.round(46 * pop)}px sans-serif`;
    ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(6,3,16,.9)';
    ctx.strokeText('★ ' + c.name, 480, 96);
    const tg = ctx.createLinearGradient(0, 70, 0, 122);
    tg.addColorStop(0, acc.core); tg.addColorStop(0.5, c.color); tg.addColorStop(1, pal.deep);
    ctx.fillStyle = tg; ctx.fillText('★ ' + c.name, 480, 96);
    ctx.textBaseline = 'alphabetic';
  }
  ctx.restore(); ctx.globalAlpha = 1;
}
/* ================= 세부 스테이지 구조물 (한 던전, 단계마다 다른 구성) =================
   같은 던전 배경 이미지·팔레트·분위기는 유지하되, 구조물은 단계마다 교체한다:
   1 입구=성문/아치 · 2 깊은 곳=기둥·탑 군락 · 3 함정 지대=함정 장치 ·
   4 최심부=제단·석상 · 5 보스전=왕좌·투기장. 테마 장식(덩굴/수정/용암/얼음/
   태양/산호/구름/뿔)이 던전 정체성을, 꼭대기 보석 개수(단계+1)가 진행도를 보여준다.
   구조물은 던전×단계로 1회만 오프스크린에 구워 캐시한다(프레임 비용 절감). */
const LANDMARK_NAMES = {
  forest: ['고목 아치문', '덩굴 고목 군락', '가시덩굴 함정', '고목 제단', '고블린 왕좌'],
  cave: ['광산 입구 아치', '수정 기둥 군락', '낙석 함정 장치', '거대 수정 제단', '수정 골렘 왕좌'],
  volcano: ['용암 다리 입구', '현무암 기둥 숲', '분출 함정 장치', '흑요석 제단', '화산 군주 왕좌'],
  snow: ['요새 성문', '얼음 기둥·망루', '얼음 가시 함정', '서리 기사 제단', '서리 왕좌'],
  desert: ['유적 오벨리스크 문', '피라미드·기둥 군락', '모래 가시 함정', '태양 제단', '파라오 왕좌'],
  deepsea: ['산호 신전 아치', '산호 기둥 군락', '조개·닻 함정', '심해 진주 제단', '심해 여왕 왕좌'],
  sky: ['구름 다리 입구', '떠섬·돛대 군락', '번개 쇠사슬 함정', '폭풍 제단', '해적 선장 왕좌'],
  demon: ['마왕성 성문', '성탑·스테인드글라스', '철창 함정 장치', '악마 제단', '마왕 왕좌'],
};
const _landmarkCache = {};
function landmarkCanvas(d, sub) {
  const key = d.id + '-' + sub;
  if (_landmarkCache[key]) return _landmarkCache[key];
  const c = document.createElement('canvas'); c.width = 380; c.height = 320;
  drawLandmark(c.getContext('2d'), d, sub, 190, 312, 340, 292);
  _landmarkCache[key] = c;
  return c;
}
function drawLandmark(g, d, sub, cx, baseY, W, H) {
  const stone = shade2(d.mid, 14), stoneD = shade2(d.far, 6), stoneL = shade2(d.mid, 46);
  const acc = d.accent, glow = d.glow, bossCol = d.boss.color;
  const u = W / 340;   // 단위 스케일
  g.save(); g.translate(cx, baseY); g.scale(u, u);
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const poly = (pts, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); g.fill(); };
  const ell = (x, y, rx, ry, col, a) => { g.save(); if (a !== undefined) g.globalAlpha = a;
    g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); g.restore(); };
  // 바닥 그림자 + 단상
  ell(0, 2, 158, 13, 'rgba(0,0,0,.45)');
  poly([[-150, 0], [-128, -16], [128, -16], [150, 0]], stoneD);
  R(-128, -20, 256, 6, stoneL);
  // 기둥 (받침+몸통 홈+머리장식)
  const pillar = (x, h, w, col) => {
    R(x - w * 0.72, -14, w * 1.44, 14, stoneD);
    const gr = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    gr.addColorStop(0, stoneD); gr.addColorStop(0.38, col || stoneL); gr.addColorStop(1, stoneD);
    g.fillStyle = gr; g.fillRect(x - w / 2, -h, w, h - 12);
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2;
    [-0.24, 0, 0.24].forEach(k => { g.beginPath(); g.moveTo(x + w * k, -h + 8); g.lineTo(x + w * k, -22); g.stroke(); });
    R(x - w * 0.74, -h - 12, w * 1.48, 13, stoneD); R(x - w * 0.74, -h - 12, w * 1.48, 4, stoneL);
  };
  const banner = (x, y, w, h, col) => {
    R(x - 2, y - 6, 4, 10, stoneD);
    poly([[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h], [x, y + h - 14], [x - w / 2, y + h]], col);
    ell(x, y + h * 0.38, w * 0.2, w * 0.2, glow, 0.95);
    g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 2; g.strokeRect(x - w / 2, y, w, h - 12);
  };
  const chain = (x1, y1, x2, y2) => {
    g.strokeStyle = '#9aa3b8'; g.lineWidth = 3; g.setLineDash([6, 5]);
    g.beginPath(); g.moveTo(x1, y1);
    g.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + 26, x2, y2); g.stroke(); g.setLineDash([]);
  };
  const spikes = (x, w, h, col) => { const n = Math.max(3, Math.round(w / 22));
    for (let i = 0; i < n; i++) { const sx = x - w / 2 + w * (i + 0.5) / n;
      poly([[sx - 9, -12], [sx, -12 - h * (0.75 + seeded(i * 7 + sub) * 0.45)], [sx + 9, -12]], col || stoneL); } };
  const torch = (x, y, s) => {
    R(x - 3, y, 6, 26 * s, stoneD);
    const gr = g.createRadialGradient(x, y - 12 * s, 1, x, y - 12 * s, 30 * s);
    gr.addColorStop(0, 'rgba(255,240,190,.98)'); gr.addColorStop(0.35, glow + 'cc'); gr.addColorStop(1, glow + '00');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y - 12 * s, 30 * s, 0, 7); g.fill();
    poly([[x - 8 * s, y], [x, y - 30 * s], [x + 8 * s, y]], '#ffb84d');
    poly([[x - 4 * s, y], [x, y - 19 * s], [x + 4 * s, y]], '#fff2b8');
  };
  // 테마 장식: 구조물 위에 던전 정체성을 입힌다
  const decorate = (topY) => {
    switch (d.theme) {
      case 'forest':   // 덩굴 + 잎 + 버섯
        g.strokeStyle = '#2c7434'; g.lineWidth = 5; g.lineCap = 'round';
        [-120, -40, 55, 125].forEach((x, i) => { g.beginPath(); g.moveTo(x, topY + 6);
          g.quadraticCurveTo(x + (i % 2 ? 16 : -16), topY + 70, x + (i % 2 ? -8 : 10), topY + 118 + i * 9); g.stroke();
          for (let lf = 0; lf < 5; lf++) ell(x + (lf % 2 ? 11 : -11), topY + 26 + lf * 22, 10, 5.5, lf % 2 ? '#4da34a' : '#2c7434'); });
        [-142, 138].forEach(x => { R(x - 3, -26, 6, 14, '#e8dcc0');
          g.fillStyle = '#c94d3c'; g.beginPath(); g.ellipse(x, -27, 15, 9, 0, Math.PI, 0); g.fill();
          ell(x - 5, -31, 2.6, 2, '#fff'); ell(x + 5, -29, 2.2, 1.8, '#fff'); });
        break;
      case 'cave':     // 수정 + 종유석
        [[-118, 64], [-64, 96], [70, 84], [124, 56]].forEach(([x, h]) => {
          poly([[x - 15, -14], [x, -14 - h], [x + 15, -14]], acc);
          poly([[x - 5, -14], [x, -14 - h], [x + 5, -14]], 'rgba(255,255,255,.55)'); });
        [-90, 0, 92].forEach(x => poly([[x - 13, topY - 26], [x + 13, topY - 26], [x, topY + 34]], stoneD));
        break;
      case 'volcano':  // 용암 균열 + 화로
        g.strokeStyle = '#ff7a2b'; g.lineWidth = 4; g.lineCap = 'round';
        [[-96, -150], [20, -190], [104, -130]].forEach(([x, y]) => { g.beginPath(); g.moveTo(x, y);
          g.lineTo(x + 12, y + 44); g.lineTo(x - 6, y + 92); g.lineTo(x + 8, -18); g.stroke(); });
        [-138, 138].forEach(x => torch(x, -34, 1.15));
        break;
      case 'snow':     // 눈 모자 + 고드름
        ell(0, topY - 4, 128, 13, 'rgba(240,248,255,.95)');
        [-110, -55, 0, 58, 112].forEach((x, i) => poly([[x - 7, topY + 2], [x + 7, topY + 2], [x, topY + 30 + (i % 3) * 12]], 'rgba(184,242,255,.9)'));
        ell(-128, -14, 34, 9, 'rgba(240,248,255,.9)'); ell(128, -14, 34, 9, 'rgba(240,248,255,.9)');
        break;
      case 'desert':   // 태양 원반 + 상형문자 줄
        ell(0, topY - 34, 27, 27, '#ffd76a'); ell(0, topY - 34, 19, 19, '#ffb84d');
        g.strokeStyle = '#ffd76a'; g.lineWidth = 4;
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4;
          g.beginPath(); g.moveTo(Math.cos(a) * 31, topY - 34 + Math.sin(a) * 31);
          g.lineTo(Math.cos(a) * 41, topY - 34 + Math.sin(a) * 41); g.stroke(); }
        g.fillStyle = 'rgba(255,215,106,.8)';
        [-120, -80, 80, 120].forEach(x => { for (let r2 = 0; r2 < 4; r2++) g.fillRect(x - 8, -150 + r2 * 30, 16, 5); });
        break;
      case 'deepsea':  // 산호 + 조개 + 거품
        [-128, 128].forEach(x => { g.strokeStyle = '#ff8ab8'; g.lineWidth = 7; g.lineCap = 'round';
          g.beginPath(); g.moveTo(x, -14); g.quadraticCurveTo(x - 14, -58, x - 26, -86); g.stroke();
          g.beginPath(); g.moveTo(x, -14); g.quadraticCurveTo(x + 12, -66, x + 24, -98); g.stroke();
          ell(x - 26, -88, 7, 7, '#ffb8d4'); ell(x + 24, -100, 7, 7, '#ffb8d4'); });
        for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(184,242,255,.75)'; g.lineWidth = 2;
          g.beginPath(); g.arc(-130 + seeded(i * 13 + sub) * 260, -60 - seeded(i * 7) * 170, 4 + seeded(i * 3) * 6, 0, 7); g.stroke(); }
        break;
      case 'sky':      // 구름 + 밧줄 + 깃발
        [-118, 0, 118].forEach((x, i) => { ell(x, -8, 52, 15, 'rgba(255,255,255,.92)');
          ell(x - 26, -16, 30, 13, 'rgba(255,255,255,.92)'); ell(x + 28, -15, 32, 12, 'rgba(240,248,255,.9)'); });
        chain(-130, topY + 10, 130, topY + 10);
        poly([[0, topY - 44], [44, topY - 34], [0, topY - 22]], bossCol); R(-2, topY - 46, 4, 52, stoneD);
        break;
      case 'demon':    // 뿔 + 촛대 + 스테인드글라스
        [-1, 1].forEach(dir => { g.strokeStyle = stoneL; g.lineWidth = 11; g.lineCap = 'round';
          g.beginPath(); g.moveTo(dir * 92, topY + 8);
          g.quadraticCurveTo(dir * 138, topY - 34, dir * 128, topY - 78); g.stroke(); });
        [-138, 138].forEach(x => torch(x, -40, 0.95));
        poly([[0, -196], [24, -158], [0, -116], [-24, -158]], acc);
        poly([[0, -182], [13, -158], [0, -132], [-13, -158]], glow);
        break;
    }
  };
  // 단계별 본체 구조
  if (sub === 0) {           // 입구: 아치문 + 표지판/등불
    pillar(-104, 196, 34); pillar(104, 196, 34);
    g.fillStyle = stone; g.beginPath();
    g.moveTo(-132, -196); g.quadraticCurveTo(0, -268, 132, -196);
    g.lineTo(132, -168); g.quadraticCurveTo(0, -232, -132, -168); g.closePath(); g.fill();
    g.strokeStyle = acc; g.lineWidth = 4; g.beginPath();
    g.moveTo(-132, -196); g.quadraticCurveTo(0, -268, 132, -196); g.stroke();
    banner(0, -214, 44, 64, bossCol);
    torch(-140, -64, 1); torch(140, -64, 1);
    R(122, -96, 7, 82, stoneD); poly([[118, -96], [168, -86], [118, -72]], '#8a6a3c');
    decorate(-196);
  } else if (sub === 1) {    // 깊은 곳: 높이가 다른 기둥·탑 군락 + 연결 다리/사슬
    pillar(-126, 168, 30); pillar(-58, 238, 36); pillar(22, 196, 32); pillar(96, 256, 38); pillar(142, 142, 26);
    R(-76, -196, 150, 12, stoneD); R(-76, -196, 150, 4, stoneL);
    chain(-58, -238, 96, -256); chain(-126, -168, -58, -238);
    banner(-58, -226, 36, 54, acc); banner(96, -244, 36, 54, bossCol);
    decorate(-226);
  } else if (sub === 2) {    // 함정 지대: 함정 프레임 + 매달린 위험물 + 가시 + 우리
    pillar(-122, 224, 32); pillar(122, 224, 32);
    R(-140, -248, 280, 20, stoneD); R(-140, -248, 280, 6, '#ff5c3c');
    for (let i = 0; i < 7; i++) poly([[-126 + i * 42, -248], [-108 + i * 42, -248], [-117 + i * 42, -230]], i % 2 ? '#ffd76a' : '#2c1c05');
    chain(-70, -228, -70, -168); chain(64, -228, 64, -150);
    ell(-70, -138, 34, 32, stone); ell(-82, -150, 12, 9, stoneL, 0.8);          // 매달린 바위
    poly([[34, -150], [94, -150], [64, -92]], stoneL);                            // 매달린 칼날/추
    R(58, -158, 12, 12, stoneD);
    spikes(0, 190, 44, '#c9d4ea');
    g.strokeStyle = '#8a93a8'; g.lineWidth = 4;                                   // 철창
    for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(96 + i * 11, -118); g.lineTo(96 + i * 11, -14); g.stroke(); }
    R(92, -122, 52, 7, '#8a93a8'); R(92, -20, 52, 7, '#8a93a8');
    banner(0, -226, 40, 52, '#c92b3a');
    decorate(-228);
  } else if (sub === 3) {    // 최심부: 계단 제단 + 중앙 기념물 + 양옆 석상/화로
    poly([[-148, -12], [-116, -44], [116, -44], [148, -12]], stoneD);
    poly([[-116, -44], [-88, -72], [88, -72], [116, -44]], stone);
    R(-88, -78, 176, 8, stoneL);
    pillar(-104, 150, 28); pillar(104, 150, 28);
    poly([[0, -252], [42, -168], [26, -78], [-26, -78], [-42, -168]], stone);     // 중앙 오벨리스크/석상 몸통
    ell(0, -262, 21, 24, stoneL);                                                  // 석상 머리
    poly([[-30, -238], [30, -238], [0, -196]], acc);                               // 가슴 문장
    ell(0, -222, 10, 10, glow);
    [-1, 1].forEach(dir => { poly([[dir * 34, -196], [dir * 74, -148], [dir * 62, -82], [dir * 30, -92]], stoneD); });  // 팔/날개
    torch(-140, -58, 1.2); torch(140, -58, 1.2);
    banner(-104, -150, 34, 58, acc); banner(104, -150, 34, 58, acc);
    decorate(-210);
  } else {                   // 보스전: 왕좌 + 뿔 아치 + 대형 배너 + 투기장 기둥
    pillar(-138, 248, 36); pillar(138, 248, 36); pillar(-84, 196, 28); pillar(84, 196, 28);
    g.strokeStyle = stoneL; g.lineWidth = 17; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-138, -248); g.quadraticCurveTo(0, -330, 138, -248); g.stroke();
    g.strokeStyle = bossCol; g.lineWidth = 5;
    g.beginPath(); g.moveTo(-138, -248); g.quadraticCurveTo(0, -330, 138, -248); g.stroke();
    poly([[-58, -16], [-58, -176], [-34, -150], [-18, -196], [0, -158], [18, -196], [34, -150], [58, -176], [58, -16]], stone);  // 왕좌 등받이
    poly([[-44, -158], [44, -158], [36, -34], [-36, -34]], shade2(bossCol, -34));
    R(-66, -52, 132, 22, stoneD); R(-66, -52, 132, 6, stoneL);
    ell(0, -128, 17, 17, glow); ell(0, -128, 10, 10, bossCol);
    banner(-138, -238, 46, 96, bossCol); banner(138, -238, 46, 96, bossCol);
    torch(-104, -72, 1.3); torch(104, -72, 1.3);
    spikes(-108, 62, 30, stoneL); spikes(108, 62, 30, stoneL);
    decorate(-238);
  }
  // 진행도 보석: 단계+1개 (같은 던전 안에서 깊어질수록 늘어남)
  for (let i = 0; i <= sub; i++) {
    const gx = (i - sub / 2) * 24, gy = sub === 4 ? -292 : sub === 0 ? -252 : -272;
    poly([[gx, gy - 9], [gx + 7, gy], [gx, gy + 9], [gx - 7, gy]], i === sub ? glow : acc);
    ell(gx, gy, 2.4, 2.4, '#ffffff', 0.9);
  }
  g.restore();
}

/* 실제 렌더링 이미지 프롭 (도형 실루엣/삼각 원뿔 금지)
   테마마다 실사 렌더링 누끼 2종을 패럴랙스 2겹으로 배치하고, 크기·좌우반전·간격을
   시드로 바꿔 복붙 티를 없앤다. 동굴 종유석은 천장에서 매달린 실제 이미지로 그린다. */
const THEME_PROPS = {
  forest: ['prop-forest-tree', 'prop-forest-arch'],
  cave: ['prop-cave-crystal', 'prop-cave-stalactite'],
  volcano: ['prop-volcano-rock', 'prop-volcano-spire'],
  snow: ['prop-snow-pine', 'prop-snow-ice'],
  desert: ['prop-desert-obelisk', 'prop-desert-pillar'],
  deepsea: ['prop-deepsea-coral', 'prop-deepsea-shell'],
  sky: ['prop-sky-island', 'prop-sky-ship'],
  demon: ['prop-demon-tower', 'prop-demon-throne'],
};
const _propShadeCache = {};
function shadedProp(key, filter) {
  const im = hqImg(key); if (!im) return null;
  const ck = key + '|' + filter;
  if (_propShadeCache[ck]) return _propShadeCache[ck];
  const c = document.createElement('canvas');
  c.width = im.naturalWidth; c.height = im.naturalHeight;
  const g = c.getContext('2d'); g.filter = filter; g.drawImage(im, 0, 0);
  _propShadeCache[ck] = c; return c;
}
function drawPropImg(key, cx, baseY, h, alpha, flip, filter) {
  const im = filter ? shadedProp(key, filter) : hqImg(key);
  if (!im) return false;
  const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
  const w = h * iw / ih;
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(cx, baseY);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(im, -w / 2, -h, w, h);
  ctx.restore(); return true;
}
function drawImageProps(d, cam) {
  const sub = G.stage ? clamp(G.stage.sub || 0, 0, 4) : 0;
  const keys = THEME_PROPS[d.theme] || [];
  if (!keys.length) return;
  // 천장 종유석 (동굴): 실제 종유석 이미지를 천장에 붙여 매단다
  if (d.theme === 'cave') {
    const step = 430, par = 0.5, off = cam * par;
    for (let i = -1; i < 4; i++) {
      const idx = Math.floor(off / step) + i;
      const x = i * step - (off % step) + 210 + seeded(idx * 31 + sub * 7) * 90;
      const h = (168 + seeded(idx * 13) * 92) * (0.9 + sub * 0.07);
      drawPropImg('prop-cave-stalactite', x, h - 14, h, 0.96, idx % 2 === 0,
        'brightness(.88) saturate(1.08) contrast(1.05)');
    }
  }
  // 원경 프롭 (어둡게 구워 배경에 녹임) + 근경 프롭
  const layers = [
    { par: 0.36, step: 520, baseY: 360, h0: 216, h1: 118, alpha: 0.8,
      filter: 'brightness(.74) saturate(1.05) contrast(1.04)' },
    { par: 0.74, step: 400, baseY: 364, h0: 128, h1: 72, alpha: 0.97,
      filter: 'brightness(.97) saturate(1.1) contrast(1.05)' },
  ];
  layers.forEach((L, li) => {
    const off = cam * L.par;
    for (let i = -1; i < 4; i++) {
      const idx = Math.floor(off / L.step) + i;
      const seed = idx * 37 + li * 101 + G.dungeonTab * 17 + sub * 613;
      // 동굴 근경/원경은 수정만 (종유석은 천장 전용), 나머지는 2종 교대
      let key = keys[Math.abs(idx + li) % keys.length];
      if (d.theme === 'cave') key = 'prop-cave-crystal';
      if (d.theme === 'demon' && sub < 3 && key === 'prop-demon-throne') key = 'prop-demon-tower';
      const x = i * L.step - (off % L.step) + 190 + seeded(seed) * 130;
      let h = (L.h0 + seeded(seed + 3) * L.h1) * (0.88 + sub * 0.06);
      let baseY = L.baseY;
      if (d.theme === 'sky') { baseY = L.baseY - 58 + Math.sin(G.time * 0.7 + idx * 1.7 + li) * 7; h *= 0.92; }
      // 바닥 그림자
      ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.38)';
      ctx.beginPath(); ctx.ellipse(x, baseY + 3, h * 0.34, 9, 0, 0, 7); ctx.fill(); ctx.restore();
      drawPropImg(key, x, baseY, h, L.alpha, seeded(seed + 5) > 0.5, L.filter);
    }
  });
}
function drawSubStructures(d, cam) {
  // 단계 랜드마크도 도형이 아닌 실제 렌더링 이미지로: 깊어질수록 크고 진하게,
  // 보스전(sub 4)은 테마 대표 구조물(왕좌/아치/섬 등)을 크게 세운다.
  const sub = G.stage ? clamp(G.stage.sub || 0, 0, 4) : 0;
  const keys = THEME_PROPS[d.theme] || [];
  if (!keys.length) return;
  const step = 760, par = 0.55, off = cam * par;
  const baseY = 362;
  for (let i = -1; i < 3; i++) {
    const idx = Math.floor(off / step) + i;
    const x = i * step - (off % step) + 330 + seeded(idx * 19 + G.dungeonTab * 7 + sub * 131) * 110;
    let key = keys[(sub + Math.abs(idx)) % keys.length];
    if (d.theme === 'cave') key = 'prop-cave-crystal';
    if (sub === 4) key = keys[1];
    if (d.theme === 'cave' && sub === 4) key = 'prop-cave-crystal';
    const h = [238, 256, 268, 284, 312][sub] * (0.94 + seeded(idx * 29 + sub * 17) * 0.12);
    const by = d.theme === 'sky' ? baseY - 66 + Math.sin(G.time * 0.6 + idx) * 6 : baseY;
    // 글로우 (깊어질수록 강하게, 보스전은 보스색)
    const gr = ctx.createRadialGradient(x, by - h * 0.52, 8, x, by - h * 0.52, h * 0.62);
    const col = sub === 4 ? d.boss.color : d.accent;
    gr.addColorStop(0, col + ['1f', '29', '33', '42', '59'][sub]); gr.addColorStop(1, col + '00');
    ctx.fillStyle = gr; ctx.fillRect(x - h * 0.62, by - h * 1.12, h * 1.24, h * 1.12);
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.42)';
    ctx.beginPath(); ctx.ellipse(x, by + 4, h * 0.36, 11, 0, 0, 7); ctx.fill(); ctx.restore();
    drawPropImg(key, x, by, h, 0.98, idx % 2 === 0,
      'brightness(1.0) saturate(1.12) contrast(1.06)');
    // 진행도 보석: 단계+1개
    // v3.0.5: 상단 중앙 HUD(제목·목표·웨이브 바·보스 바)와 겹치면 HUD 바로 아래로 내려 그린다(겹침 0)
    const gems = sub + 1;
    let gy = by - h - 16;
    const hudEl = $('top-center');
    if (hudEl && hudEl.offsetWidth) {
      const hudL = hudEl.offsetLeft - hudEl.offsetWidth / 2, hudR = hudL + hudEl.offsetWidth;
      const hudB = hudEl.offsetTop + hudEl.offsetHeight;
      const gx0 = x - sub / 2 * 24 - 9, gx1 = x + sub / 2 * 24 + 9;   // 보석 무리 좌우 범위(회전 사각 반대각 8.5 + 여유)
      if (gx1 > hudL && gx0 < hudR && gy - 9 < hudB + 4) gy = hudB + 4 + 9;
    }
    for (let gi = 0; gi < gems; gi++) {
      const gx = x + (gi - sub / 2) * 24;
      ctx.save(); ctx.translate(gx, gy); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = gi === sub ? d.glow : d.accent;
      ctx.fillRect(-6, -6, 12, 12);
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(-2, -2, 4, 4);
      ctx.restore();
    }
  }
}
function drawBackground(d, cam) {
  const bg = hqImg('bg-'+d.id);
  // 세부 스테이지: 같은 던전 배경·톤은 유지하고, 깊어질수록 크롭이 안쪽으로
  // 당겨지며 어두워지고 구조물(성문→기둥군→함정→제단→왕좌)이 교체된다.
  const sub = G.stage ? clamp(G.stage.sub || 0, 0, 4) : 0;
  if (bg) {
    // 원경(느리게, 확대) → 중경 2겹 패럴랙스
    const offFar = -((cam*0.16)%1152);
    const bgFar = filteredBg('bg-'+d.id, 'brightness(.92) saturate(1.18) contrast(1.05)') || bg;
    ctx.save(); ctx.globalAlpha = 0.92;
    ctx.drawImage(bgFar, offFar, -70, 1152, 648); ctx.drawImage(bgFar, offFar+1152, -70, 1152, 648);
    ctx.restore();
    const off = -((cam*0.42)%960);
    const subFilter = ['brightness(1.05) saturate(1.12) contrast(1.03)', 'brightness(.99) saturate(1.16) contrast(1.05)',
      'brightness(.94) saturate(1.20) contrast(1.07)', 'brightness(.88) saturate(1.24) contrast(1.09)',
      'brightness(.82) saturate(1.28) contrast(1.12)'][sub];
    const bgMid = filteredBg('bg-'+d.id, subFilter) || bg;
    const zoom = [1, 1.09, 1.18, 1.27, 1.36][sub];
    const sw = bgMid.width / zoom, sh = bgMid.height / zoom;
    const sx = (bgMid.width - sw) * [0.08, 0.30, 0.50, 0.70, 0.88][sub];
    const sy = (bgMid.height - sh) * [0.18, 0.36, 0.52, 0.68, 0.84][sub];
    ctx.drawImage(bgMid, sx, sy, sw, sh, off, 0, 960, 540);
    ctx.drawImage(bgMid, sx, sy, sw, sh, off + 960, 0, 960, 540);
    // 깊이 어둠 (입구는 밝게, 보스전은 가장 어둡게 — 같은 던전 톤 안에서)
    if (sub > 0) { ctx.fillStyle = `rgba(4,2,14,${[0, .05, .09, .14, .19][sub]})`; ctx.fillRect(0, 0, 960, 540); }
    // 세부 스테이지 구조물 + 중경 실루엣 + 뒷줄 프롭
    drawImageProps(d, cam);
    drawSubStructures(d, cam);
    // 바닥 가독성 + 비네트
    let gr = ctx.createLinearGradient(0,330,0,540);
    gr.addColorStop(0,'rgba(5,3,15,0)'); gr.addColorStop(1,'rgba(5,3,15,.30)');
    ctx.fillStyle=gr; ctx.fillRect(0,330,960,210);
    gr = ctx.createRadialGradient(480,270,320,480,270,720);
    gr.addColorStop(0,'rgba(0,0,0,0)'); gr.addColorStop(1,'rgba(0,0,0,.18)');
    ctx.fillStyle=gr; ctx.fillRect(0,0,960,540);
    // 반딧불/먼지 파티클
    for (let i=0;i<34;i++){
      const x=((seeded(i*3+G.dungeonTab)*1400-cam*0.5)%1000+1000)%1000-20;
      const y=seeded(i*7)*430+30+Math.sin(G.time*1.6+i)*8;
      ctx.globalAlpha=0.25+0.55*Math.abs(Math.sin(G.time*2+i)); ctx.fillStyle=d.glow;
      ctx.beginPath(); ctx.arc(x,y,2.2,0,7); ctx.fill();
    }
    ctx.globalAlpha=1;
    // 바닥은 그리드 선 없이 배경 지면에 녹인다: 지평선 안개 + 불규칙한 부드러운 음영 얼룩만
    const hz = ctx.createLinearGradient(0, 316, 0, 384);
    hz.addColorStop(0, d.accent + '00'); hz.addColorStop(0.45, d.accent + '12'); hz.addColorStop(1, d.accent + '00');
    ctx.fillStyle = hz; ctx.fillRect(0, 316, 960, 68);
    for (let i = 0; i < 14; i++) {
      const seg = Math.floor(cam * 0.9 / 340) + i - 2;
      const x = seg * 340 - cam * 0.9 + seeded(seg * 17 + G.dungeonTab * 31) * 260;
      const y = 368 + seeded(seg * 23 + 5) * 150;
      const rx = 100 + seeded(seg * 29 + 9) * 150, ry = 10 + seeded(seg * 37 + 3) * 18;
      ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx);
      const pg = ctx.createRadialGradient(0, 0, 1, 0, 0, rx);
      if (seg % 2 === 0) { pg.addColorStop(0, 'rgba(0,0,0,.15)'); pg.addColorStop(1, 'rgba(0,0,0,0)'); }
      else { pg.addColorStop(0, 'rgba(255,255,255,.055)'); pg.addColorStop(1, 'rgba(255,255,255,0)'); }
      ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(0, 0, rx, 0, 7); ctx.fill(); ctx.restore();
    }
    if (d.theme==='deepsea'||d.theme==='snow'||d.theme==='sky'){
      ctx.fillStyle='#ffffff';
      for(let i=0;i<50;i++){
        const x=(seeded(i*11)*960+G.time*(d.theme==='snow'?26:8))%960;
        const y=(seeded(i*23)*540+G.time*(d.theme==='deepsea'?-22:34))%540;
        ctx.globalAlpha=0.4; ctx.fillRect(x,(y+540)%540,3,3);
      } ctx.globalAlpha=1;
    }
    // 안개 밴드 (깊이감)
    for (let i = 0; i < 3; i++) {
      const fy = 300 + i * 62, fx = -((cam * (0.2 + i * 0.14) + G.time * (6 + i * 4)) % 1200);
      const fg = ctx.createLinearGradient(0, fy - 26, 0, fy + 26);
      fg.addColorStop(0, 'rgba(200,210,255,0)'); fg.addColorStop(0.5, `rgba(200,210,255,${0.05 + i * 0.025})`); fg.addColorStop(1, 'rgba(200,210,255,0)');
      ctx.fillStyle = fg; ctx.fillRect(fx, fy - 26, 1200, 52); ctx.fillRect(fx + 1200, fy - 26, 1200, 52);
    }
    // 전체 퀄리티 업: 사선 광선 + 바닥 광택 + 큰 글로우 오브 + 상단 컬러 그레이딩
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const lx = ((i * 340 - cam * 0.1 + Math.sin(G.time * 0.4 + i) * 30) % 1250 + 1250) % 1250 - 160;
      const lg = ctx.createLinearGradient(lx, 0, lx + 190, 420);
      lg.addColorStop(0, 'rgba(255,240,200,.10)'); lg.addColorStop(1, 'rgba(255,240,200,0)');
      ctx.fillStyle = lg; ctx.beginPath();
      ctx.moveTo(lx, -10); ctx.lineTo(lx + 74, -10); ctx.lineTo(lx + 268, 430); ctx.lineTo(lx + 150, 430);
      ctx.closePath(); ctx.fill();
    }
    for (let i = 0; i < 9; i++) {
      const x = ((seeded(i * 41 + G.dungeonTab) * 1300 - cam * 0.34) % 1080 + 1080) % 1080 - 60;
      const y = 90 + seeded(i * 53) * 330 + Math.sin(G.time * 0.9 + i * 2) * 12, r = 16 + seeded(i * 7) * 26;
      const og = ctx.createRadialGradient(x, y, 1, x, y, r);
      og.addColorStop(0, d.glow + '55'); og.addColorStop(1, d.glow + '00');
      ctx.fillStyle = og; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }
    ctx.restore();
    const sheen = ctx.createLinearGradient(0, 400, 0, 540);
    sheen.addColorStop(0, 'rgba(255,255,255,0)'); sheen.addColorStop(0.55, 'rgba(190,210,255,.07)'); sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen; ctx.fillRect(0, 400, 960, 140);
    const grade = ctx.createLinearGradient(0, 0, 0, 200);
    grade.addColorStop(0, d.accent + '22'); grade.addColorStop(1, d.accent + '00');
    ctx.fillStyle = grade; ctx.fillRect(0, 0, 960, 200);
    return;
  }
  // 하늘 (밴드 그라데이션)
  const bands = 9;
  for (let i = 0; i < bands; i++) {
    ctx.fillStyle = mixColor(d.sky[0], d.sky[2], i / (bands - 1));
    ctx.fillRect(0, i * 46, 960, 47);
  }
  // 달/태양
  ctx.fillStyle = d.glow; ctx.globalAlpha = 0.9;
  ctx.beginPath(); ctx.arc(800 - cam * 0.05 % 200, 86, 34, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  // 별/반딧불
  for (let i = 0; i < 46; i++) {
    const x = ((seeded(i * 3 + G.dungeonTab) * 1400 - cam * 0.12) % 1000 + 1000) % 1000 - 20;
    const y = seeded(i * 7) * 250 + 14, tw = 0.35 + 0.65 * Math.abs(Math.sin(G.time * 2 + i));
    ctx.globalAlpha = tw * 0.8; ctx.fillStyle = d.glow; ctx.fillRect(x, y, 3, 3);
  }
  ctx.globalAlpha = 1;
  drawImageProps(d, cam);
  drawSubStructures(d, cam);
  // 바닥 (배경 이미지 없을 때 폴백): 타일 그리드 없이 그라데이션 + 불규칙 음영 얼룩
  const gg = ctx.createLinearGradient(0, 352, 0, 540);
  gg.addColorStop(0, d.groundAlt); gg.addColorStop(0.35, d.ground); gg.addColorStop(1, shade2(d.ground, -34));
  ctx.fillStyle = gg; ctx.fillRect(0, 352, 960, 188);
  for (let i = 0; i < 16; i++) {
    const seg = Math.floor(cam / 300) + i - 2;
    const x = seg * 300 - cam + seeded(seg * 19 + G.dungeonTab * 41) * 240;
    const y = 384 + seeded(seg * 27 + 7) * 138;
    const rx = 90 + seeded(seg * 33 + 11) * 140, ry = 9 + seeded(seg * 39 + 4) * 16;
    ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx);
    const pg = ctx.createRadialGradient(0, 0, 1, 0, 0, rx);
    if (seg % 2 === 0) { pg.addColorStop(0, 'rgba(0,0,0,.18)'); pg.addColorStop(1, 'rgba(0,0,0,0)'); }
    else { pg.addColorStop(0, 'rgba(255,255,255,.06)'); pg.addColorStop(1, 'rgba(255,255,255,0)'); }
    ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(0, 0, rx, 0, 7); ctx.fill(); ctx.restore();
    // 작은 돌/풀 점 (불규칙 위치, 격자 아님)
    for (let s = 0; s < 3; s++) {
      const r = seeded(seg * 43 + s * 13 + G.dungeonTab * 101);
      if (r > 0.4) { ctx.globalAlpha = 0.5; ctx.fillStyle = r > 0.9 ? d.accent : shade2(d.ground, -30);
        ctx.beginPath(); ctx.ellipse(x + (r - 0.5) * 220, y + (seeded(seg + s) - 0.5) * 26, 3 + r * 5, 2 + r * 2, 0, 0, 7); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  }
  // 테마별 바닥 연출
  if (d.theme === 'volcano') { ctx.fillStyle = '#ff6a2b';
    for (let i = 0; i < 7; i++) { const x = ((seeded(i * 17) * 1300 - cam) % 1100 + 1100) % 1100 - 60;
      ctx.globalAlpha = 0.5 + 0.4 * Math.sin(G.time * 3 + i); ctx.fillRect(x, 486 + seeded(i) * 36, 74, 7); }
    ctx.globalAlpha = 1; }
  if (d.theme === 'deepsea' || d.theme === 'snow' || d.theme === 'sky') {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 60; i++) {
      const x = (seeded(i * 11) * 960 + G.time * (d.theme === 'snow' ? 26 : 8)) % 960;
      const y = (seeded(i * 23) * 540 + G.time * (d.theme === 'deepsea' ? -22 : 34)) % 540;
      ctx.globalAlpha = 0.35; ctx.fillRect(x, (y + 540) % 540, 3, 3);
    }
    ctx.globalAlpha = 1;
  }
}
/* 상세 나무: 테이퍼 줄기+껍질 결+뿌리+가지+잎 뭉치 층 (막대기+삼각형 금지)
   forest=활엽수 잎뭉치, snow=소나무 층+눈 모자. (x,baseY)=밑동 중심 */
function drawTreeDetailed(x, baseY, h, w, theme, seed, front) {
  const pine = theme === 'snow';
  const sway = Math.sin(G.time * 0.9 + seed) * h * 0.006;
  const trunkW = Math.max(5, w * 0.11), trunkH = h * (pine ? 0.34 : 0.46);
  ctx.save(); ctx.translate(x, baseY);
  // 뿌리
  ctx.fillStyle = front ? '#120d24' : '#2c1e33';
  [-1, -0.45, 0.45, 1].forEach((dir, i) => {
    ctx.beginPath(); ctx.moveTo(dir * trunkW * 0.3, -trunkH * 0.10);
    ctx.quadraticCurveTo(dir * w * 0.20, -h * 0.015, dir * w * (0.24 + seeded(seed + i) * 0.08), 2);
    ctx.quadraticCurveTo(dir * w * 0.10, h * 0.012, dir * trunkW * 0.15, 2); ctx.closePath(); ctx.fill();
  });
  // 줄기 (테이퍼+굽음+껍질 결)
  const tg = ctx.createLinearGradient(-trunkW, 0, trunkW, 0);
  if (front) { tg.addColorStop(0, '#0d0920'); tg.addColorStop(0.45, '#241a3d'); tg.addColorStop(1, '#0a0618'); }
  else { tg.addColorStop(0, '#241626'); tg.addColorStop(0.42, '#5a3d33'); tg.addColorStop(0.72, '#3d2a2e'); tg.addColorStop(1, '#1d1424'); }
  ctx.fillStyle = tg; ctx.beginPath();
  ctx.moveTo(-trunkW * 0.72, 2);
  ctx.quadraticCurveTo(-trunkW * 0.42 + sway * 0.3, -trunkH * 0.55, -trunkW * 0.30 + sway, -trunkH);
  ctx.lineTo(trunkW * 0.30 + sway, -trunkH);
  ctx.quadraticCurveTo(trunkW * 0.48 + sway * 0.3, -trunkH * 0.5, trunkW * 0.72, 2);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = front ? 'rgba(90,70,140,.35)' : 'rgba(20,10,16,.55)'; ctx.lineWidth = Math.max(1, trunkW * 0.09); ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) { const bx = (seeded(seed * 3 + i * 7) - 0.5) * trunkW * 0.9;
    ctx.beginPath(); ctx.moveTo(bx, -h * 0.03);
    ctx.quadraticCurveTo(bx + sway * 0.4 + (seeded(seed + i) - 0.5) * 6, -trunkH * 0.5, bx * 0.6 + sway, -trunkH * (0.82 + seeded(seed + i * 3) * 0.16)); ctx.stroke(); }
  // 가지
  ctx.strokeStyle = front ? '#17102c' : '#33202c';
  [[-1, 0.62], [1, 0.74], [-1, 0.88], [1, 0.96]].forEach(([dir, k], i) => {
    ctx.lineWidth = Math.max(2, trunkW * (0.34 - i * 0.05));
    ctx.beginPath(); ctx.moveTo(sway * k, -trunkH * k);
    ctx.quadraticCurveTo(dir * w * 0.20 + sway, -trunkH * k - h * 0.07, dir * w * (0.30 + seeded(seed + i * 5) * 0.12) + sway, -trunkH * k - h * (0.13 + seeded(seed + i) * 0.06));
    ctx.stroke();
  });
  const leafCols = front ? ['#0e1a2e', '#16283d', '#1f3a4d', '#2b4d5e']
    : pine ? ['#12352e', '#1a4d3d', '#256b4d', '#3d8f63'] : ['#14351f', '#1e5228', '#2c7434', '#4da34a'];
  if (pine) {
    // 소나무: 층마다 처진 가지 잎 + 바늘 결 + 눈
    for (let tier = 0; tier < 5; tier++) {
      const t = tier / 4, cy = -h * (0.30 + t * 0.58), tw = w * (0.98 - t * 0.62), th = h * 0.20;
      for (let b = 0; b < 9; b++) {
        const bx = sway + (seeded(seed + tier * 31 + b * 7) - 0.5) * tw * 0.92;
        const by = cy + (seeded(seed + tier * 17 + b * 11) - 0.5) * th * 0.55;
        const rx = tw * (0.20 + seeded(seed + b + tier) * 0.13), ry = th * (0.34 + seeded(seed + b * 3) * 0.2);
        const g = ctx.createRadialGradient(bx - rx * 0.35, by - ry * 0.5, 1, bx, by, rx);
        g.addColorStop(0, leafCols[3]); g.addColorStop(0.55, leafCols[1 + (b % 2)]); g.addColorStop(1, leafCols[0]);
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(bx, by, rx, ry, (seeded(seed + b) - 0.5) * 0.5, 0, 7); ctx.fill();
      }
      ctx.strokeStyle = front ? 'rgba(70,110,140,.4)' : 'rgba(90,190,130,.45)'; ctx.lineWidth = 1.1;
      for (let n = 0; n < 10; n++) { const nx = sway + (seeded(seed + tier * 41 + n * 13) - 0.5) * tw;
        const ny = cy + (seeded(seed + n * 7 + tier) - 0.5) * th * 0.7;
        ctx.beginPath(); ctx.moveTo(nx, ny); ctx.lineTo(nx + (seeded(seed + n) - 0.5) * 10, ny + 5 + seeded(seed + n * 3) * 6); ctx.stroke(); }
      ctx.fillStyle = front ? 'rgba(190,215,245,.55)' : 'rgba(240,248,255,.92)';
      ctx.beginPath(); ctx.ellipse(sway, cy - th * 0.34, tw * 0.34, th * 0.16, 0, Math.PI, 2 * Math.PI); ctx.fill();
    }
  } else {
    // 활엽수: 큰 잎뭉치 3층 (어둡게→밝게) + 잎 반짝임 + 열매/반딧불 점
    const crownY = -h * 0.72;
    for (let layer = 0; layer < 3; layer++) {
      const n = 11 - layer * 2;
      for (let b = 0; b < n; b++) {
        const ang = seeded(seed + layer * 53 + b * 7) * Math.PI * 2;
        const rad = (1 - layer * 0.26) * (0.35 + seeded(seed + b * 11 + layer) * 0.62);
        const bx = sway + Math.cos(ang) * w * 0.44 * rad;
        const by = crownY + Math.sin(ang) * h * 0.24 * rad - layer * h * 0.035;
        const rx = w * (0.20 + seeded(seed + b * 3 + layer) * 0.13) * (1 - layer * 0.12);
        const ry = rx * (0.72 + seeded(seed + b) * 0.25);
        const g = ctx.createRadialGradient(bx - rx * 0.38, by - ry * 0.52, 1, bx, by, rx * 1.05);
        g.addColorStop(0, leafCols[Math.min(3, 1 + layer)]); g.addColorStop(0.58, leafCols[Math.min(3, layer + (b % 2))]); g.addColorStop(1, leafCols[0]);
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(bx, by, rx, ry, ang * 0.3, 0, 7); ctx.fill();
      }
    }
    ctx.fillStyle = front ? 'rgba(140,220,170,.5)' : 'rgba(190,255,170,.85)';
    for (let i = 0; i < 16; i++) {
      const lx = sway + (seeded(seed + i * 19) - 0.5) * w * 0.86, ly = crownY + (seeded(seed + i * 23) - 0.5) * h * 0.42;
      ctx.globalAlpha *= 0.55 + 0.45 * Math.abs(Math.sin(G.time * 1.7 + i + seed));
      ctx.beginPath(); ctx.ellipse(lx, ly, 2.6, 1.5, seeded(seed + i) * 3, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = front ? 0.82 : 0.92;
  }
  ctx.restore();
}
/* 전경 식물: 고사리 잎+풀잎+바위 (삼각형 실루엣 금지) */
function drawForegroundPlant(x, baseY, h, theme, seed) {
  ctx.save(); ctx.translate(x, baseY);
  const dark = theme === 'snow' ? '#1c2c4d' : theme === 'volcano' ? '#2c1418' : '#101c2e';
  const mid = theme === 'snow' ? '#33507e' : theme === 'forest' ? '#1e4d2e' : '#2c2a4d';
  const lite = theme === 'snow' ? '#7aa3d9' : theme === 'forest' ? '#3d8f4d' : '#554a7a';
  // 바위
  const rg = ctx.createLinearGradient(-h * 0.4, -h * 0.4, h * 0.4, 0);
  rg.addColorStop(0, lite); rg.addColorStop(0.5, mid); rg.addColorStop(1, dark);
  ctx.fillStyle = rg; ctx.beginPath();
  ctx.moveTo(-h * 0.52, 0); ctx.quadraticCurveTo(-h * 0.44, -h * 0.34, -h * 0.12, -h * 0.42);
  ctx.quadraticCurveTo(h * 0.28, -h * 0.48, h * 0.48, -h * 0.20); ctx.quadraticCurveTo(h * 0.56, -h * 0.06, h * 0.52, 0);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(-h * 0.34, -h * 0.30); ctx.quadraticCurveTo(0, -h * 0.44, h * 0.34, -h * 0.26); ctx.stroke();
  // 고사리/풀잎: 휘어지는 잎줄기 + 잔잎
  for (let i = 0; i < 9; i++) {
    const dir = (i - 4) / 4, len = h * (0.62 + seeded(seed + i * 7) * 0.55);
    const sway = Math.sin(G.time * 1.6 + seed + i) * 3;
    ctx.strokeStyle = i % 2 ? mid : lite; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(dir * h * 0.18, 0);
    ctx.quadraticCurveTo(dir * len * 0.45 + sway, -len * 0.72, dir * len * 0.82 + sway * 1.6, -len);
    ctx.stroke();
    ctx.lineWidth = 1.3;
    for (let f = 1; f <= 4; f++) { const t = f / 5;
      const px = dir * len * 0.82 * t * t + sway * t, py = -len * (2 * t - t * t) * 0.92;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 7 - t * 5, py - 4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 7 + t * 5, py - 4); ctx.stroke(); }
  }
  if (theme === 'snow') { ctx.fillStyle = 'rgba(240,248,255,.9)';
    ctx.beginPath(); ctx.ellipse(0, -h * 0.42, h * 0.34, h * 0.09, 0, Math.PI, 2 * Math.PI); ctx.fill(); }
  ctx.restore();
}
function drawSilhouette(d, off, color, baseY, s) {
  ctx.fillStyle = color;
  const sub = G.stage ? clamp(G.stage.sub || 0, 0, 4) : 0;
  const step = [168, 156, 146, 138, 130][sub];   // 깊어질수록 촘촘하게
  for (let i = -1; i < 10; i++) {
    const idx = Math.floor(off / step) + i, x = i * step - (off % step) + seeded(idx * 3 + G.dungeonTab * 31 + sub * 977) * 50;
    const h = (120 + seeded(idx * 7 + sub * 131) * 130) * s * (0.88 + sub * 0.09);   // 깊어질수록 크게
    switch (d.theme) {
      case 'forest': case 'snow': // 나무 (상세: 줄기·가지·잎 뭉치)
        drawTreeDetailed(x + 32, baseY, h, 104 * s, d.theme, idx * 7 + G.dungeonTab, false);
        break;
      case 'cave': // 종유석 + 수정
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 56, 0); ctx.lineTo(x + 28, h * 0.95); ctx.fill();
        ctx.fillStyle = d.accent; ctx.globalAlpha = 0.75;
        ctx.beginPath(); ctx.moveTo(x + 74, baseY); ctx.lineTo(x + 88, baseY - h * 0.42); ctx.lineTo(x + 102, baseY); ctx.fill();
        ctx.globalAlpha = 1; ctx.fillStyle = color; break;
      case 'volcano': // 화산 봉우리
        ctx.beginPath(); ctx.moveTo(x - 30, baseY); ctx.lineTo(x + 44, baseY - h); ctx.lineTo(x + 118, baseY); ctx.fill();
        ctx.fillStyle = '#ff6a2b'; ctx.globalAlpha = 0.8; ctx.fillRect(x + 36, baseY - h, 17, 7); ctx.globalAlpha = 1; ctx.fillStyle = color; break;
      case 'desert': // 피라미드/기둥
        if (idx % 2 === 0) { ctx.beginPath(); ctx.moveTo(x - 26, baseY); ctx.lineTo(x + 48, baseY - h * 0.8); ctx.lineTo(x + 122, baseY); ctx.fill(); }
        else { ctx.fillRect(x + 18, baseY - h, 22, h); ctx.fillRect(x + 8, baseY - h - 12, 42, 13); }
        break;
      case 'deepsea': // 산호/해초 기둥
        ctx.fillRect(x + 24, baseY - h, 15, h);
        ctx.beginPath(); ctx.arc(x + 31, baseY - h, 26, 0, 7); ctx.fill();
        ctx.fillStyle = d.accent; ctx.globalAlpha = 0.6; ctx.fillRect(x + 66, baseY - h * 0.5, 6, h * 0.5); ctx.globalAlpha = 1; ctx.fillStyle = color; break;
      case 'sky': // 떠 있는 섬
        ctx.beginPath(); ctx.ellipse(x + 48, baseY - h * 0.72, 72, 17, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x - 6, baseY - h * 0.72); ctx.lineTo(x + 102, baseY - h * 0.72); ctx.lineTo(x + 48, baseY - h * 0.34); ctx.fill();
        break;
      case 'demon': // 성탑
        ctx.fillRect(x + 14, baseY - h, 52, h);
        ctx.beginPath(); ctx.moveTo(x + 6, baseY - h); ctx.lineTo(x + 74, baseY - h); ctx.lineTo(x + 40, baseY - h - 52 * s); ctx.fill();
        ctx.fillStyle = d.glow; ctx.globalAlpha = 0.85; ctx.fillRect(x + 33, baseY - h + 34, 12, 17); ctx.globalAlpha = 1; ctx.fillStyle = color; break;
    }
  }
}
function mixColor(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) + ((pb >> 16) - (pa >> 16)) * t));
  const g = Math.round(((pa >> 8 & 255) + ((pb >> 8 & 255) - (pa >> 8 & 255)) * t));
  const bl = Math.round(((pa & 255) + ((pb & 255) - (pa & 255)) * t));
  return `rgb(${r},${g},${bl})`;
}
function shade2(hex, amt) { return hex.startsWith('#') ? shade(hex, amt) : hex; }
function drawBarrier(x, d) {
  const pulse = 0.5 + 0.5 * Math.sin(G.time * 6);
  const bg3 = ctx.createLinearGradient(x - 14, 0, x + 24, 0);
  bg3.addColorStop(0, d.accent + '00'); bg3.addColorStop(0.5, d.accent + '88'); bg3.addColorStop(1, d.accent + '00');
  ctx.fillStyle = bg3; ctx.globalAlpha = 0.55 + pulse * 0.3; ctx.fillRect(x - 14, 298, 38, 224); ctx.globalAlpha = 1;
  ctx.save(); ctx.beginPath(); ctx.rect(x - 2, 300, 14, 220); ctx.clip();
  ctx.strokeStyle = d.accent; ctx.globalAlpha = 0.75; ctx.lineWidth = 5;
  const off = ((G.time * 70) % 34 + 34) % 34;
  for (let yy = 268 + off; yy < 540; yy += 34) { ctx.beginPath(); ctx.moveTo(x - 4, yy); ctx.lineTo(x + 14, yy - 16); ctx.stroke(); }
  ctx.restore(); ctx.globalAlpha = 1;
  ctx.fillStyle = d.accent; ctx.fillRect(x + 3, 300, 3.5, 220);
  ctx.font = '24px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('⛔', x + 5, 292);
}
function drawGoArrow(x) {
  const bob = Math.sin(G.time * 6) * 7;
  ctx.font = '900 34px sans-serif'; ctx.textAlign = 'center';
  ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,.7)';
  ctx.strokeText('GO ▶▶', x + bob, 300); ctx.fillStyle = '#ffd76a'; ctx.fillText('GO ▶▶', x + bob, 300);
}

/* 스테이지 구성 프롭: 던전 테마별 오브젝트를 뒷줄(layer0)/앞줄(layer1)에 배치 */
function drawStageProps(d, cam, layer) {
  const sub = G.stage ? clamp(G.stage.sub || 0, 0, 4) : 0;
  const step = layer ? 300 : [248, 222, 202, 186, 172][sub], par = layer ? 1.35 : 0.78, off = cam * par;
  const baseY = layer ? 556 : 348, sc = (layer ? 1.55 : 0.72) * (0.86 + sub * 0.09);
  for (let i = -1; i < 8; i++) {
    const idx = Math.floor(off / step) + i;
    const x = i * step - (off % step) + seeded(idx * 17 + G.dungeonTab * 31 + layer * 7 + sub * 613) * 90;
    const h = (86 + seeded(idx * 23 + layer + sub * 71) * 74) * sc, w = h * 0.62;
    ctx.save(); ctx.translate(x, baseY);
    if (layer) { ctx.globalAlpha = 0.78; }   // 앞줄 프롭마다 ctx.filter는 비싸서 제거(투명도로 깊이감 유지)
    else ctx.globalAlpha = 0.92;
    const rock = layer ? '#17122c' : shade2(d.mid, -8), acc = d.accent;
    switch (d.theme) {
      case 'forest': case 'snow':   // 나무 (상세) + 랜턴/버섯
        drawTreeDetailed(0, 0, h, w * 1.65, d.theme, idx * 13 + layer * 101, !!layer);
        if (!layer && seeded(idx * 3) > 0.45) { ctx.fillStyle = d.glow; ctx.globalAlpha *= 0.9;
          ctx.beginPath(); ctx.arc(w * 0.34, -h * 0.52, 5 + Math.sin(G.time * 4 + idx) * 1.4, 0, 7); ctx.fill(); }
        break;
      case 'cave': case 'deepsea':  // 수정/산호 결정
        [[-0.3, 0.55], [0, 1], [0.3, 0.7]].forEach(([ox, k]) => {
          ctx.fillStyle = acc; ctx.globalAlpha *= 0.55 + k * 0.4;
          ctx.beginPath(); ctx.moveTo(ox * w - w * 0.16, 0); ctx.lineTo(ox * w, -h * k); ctx.lineTo(ox * w + w * 0.16, 0); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.5)';
          ctx.beginPath(); ctx.moveTo(ox * w - w * 0.05, 0); ctx.lineTo(ox * w, -h * k); ctx.lineTo(ox * w + w * 0.05, 0); ctx.fill(); });
        break;
      case 'volcano':               // 바위 + 용암 균열
        ctx.fillStyle = rock;
        ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(-w * 0.18, -h); ctx.lineTo(w * 0.3, -h * 0.72); ctx.lineTo(w / 2, 0); ctx.fill();
        ctx.strokeStyle = '#ff7a2b'; ctx.lineWidth = 3 * sc; ctx.globalAlpha *= 0.75 + 0.25 * Math.sin(G.time * 3 + idx);
        ctx.beginPath(); ctx.moveTo(-w * 0.12, -h * 0.9); ctx.lineTo(w * 0.02, -h * 0.45); ctx.lineTo(-w * 0.08, 0); ctx.stroke();
        break;
      case 'desert': case 'demon':  // 기둥 + 횃불
        ctx.fillStyle = rock; ctx.fillRect(-w * 0.16, -h, w * 0.32, h);
        ctx.fillRect(-w * 0.26, -h - 8 * sc, w * 0.52, 10 * sc); ctx.fillRect(-w * 0.26, -10 * sc, w * 0.52, 10 * sc);
        if (!layer) { const fl = 1 + Math.sin(G.time * 11 + idx * 3) * 0.22;
          const gr = ctx.createRadialGradient(0, -h - 20 * sc, 1, 0, -h - 20 * sc, 30 * sc * fl);
          gr.addColorStop(0, 'rgba(255,220,150,.95)'); gr.addColorStop(0.4, 'rgba(255,140,60,.55)'); gr.addColorStop(1, 'rgba(255,120,40,0)');
          ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, -h - 20 * sc, 30 * sc * fl, 0, 7); ctx.fill(); }
        break;
      case 'sky':                   // 떠 있는 바위섬
        ctx.fillStyle = rock;
        ctx.beginPath(); ctx.ellipse(0, -h * 0.72, w * 0.62, h * 0.14, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-w * 0.55, -h * 0.72); ctx.lineTo(w * 0.55, -h * 0.72); ctx.lineTo(0, -h * 0.18); ctx.fill();
        ctx.fillStyle = acc; ctx.globalAlpha *= 0.8; ctx.fillRect(-w * 0.05, -h * 0.95, w * 0.1, h * 0.22);
        break;
      default:
        ctx.fillStyle = rock;
        ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(0, -h); ctx.lineTo(w / 2, 0); ctx.fill();
    }
    // 단계 표식: 함정 지대부터 가시, 최심부부터 빛나는 룬석, 보스전 배너 깃대
    if (!layer && sub >= 2 && seeded(idx * 41 + sub) > 0.35) {
      ctx.fillStyle = '#c9d4ea'; ctx.globalAlpha = 0.9;
      for (let sp2 = 0; sp2 < 4; sp2++) { const sx2 = -w * 0.42 + sp2 * w * 0.28;
        ctx.beginPath(); ctx.moveTo(sx2 - 6, 0); ctx.lineTo(sx2, -26 - seeded(idx + sp2) * 16); ctx.lineTo(sx2 + 6, 0); ctx.fill(); }
    }
    if (!layer && sub >= 3 && seeded(idx * 53 + sub) > 0.45) {
      ctx.fillStyle = acc; ctx.globalAlpha = 0.65 + 0.3 * Math.sin(G.time * 3 + idx);
      ctx.beginPath(); ctx.moveTo(w * 0.34, -34); ctx.lineTo(w * 0.42, -18); ctx.lineTo(w * 0.34, -2); ctx.lineTo(w * 0.26, -18);
      ctx.closePath(); ctx.fill(); ctx.globalAlpha = 0.92;
    }
    if (!layer && sub === 4 && seeded(idx * 67) > 0.4) {
      ctx.fillStyle = shade2(d.far, 4); ctx.fillRect(-w * 0.52, -h * 1.18, 5, h * 1.18);
      ctx.fillStyle = d.boss.color;
      ctx.beginPath(); ctx.moveTo(-w * 0.52 + 5, -h * 1.18); ctx.lineTo(-w * 0.52 + 34, -h * 1.08);
      ctx.lineTo(-w * 0.52 + 5, -h * 0.96); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
}
function drawForeground(d, cam) {
  // 카메라보다 빠르게 흐르는 전경 실루엣 (깊이감)
  ctx.save();
  const step = 210, off = cam * 1.45;
  for (let i = -1; i < 7; i++) {
    const idx = Math.floor(off / step) + i, x = i * step - (off % step) + seeded(idx * 13 + G.dungeonTab * 7) * 70;
    const h = 34 + seeded(idx * 29) * 58;
    drawForegroundPlant(x + 48, 542, h, d.theme, idx * 17 + G.dungeonTab);
  }
  ctx.restore();
  // 앞 레이어 도형 프롭 제거: 캐릭터를 가리고 허접해 보임 (실제 이미지 프롭은 배경 레이어)
}
function drawShadow(x, y, w) {
  const dep = depthAt(y);
  ctx.save(); ctx.translate(x + 6, y + 6); ctx.scale(1, 0.24);
  const sg = ctx.createRadialGradient(0, 0, 2, 0, 0, w * 1.18);
  sg.addColorStop(0, `rgba(0,0,0,${0.42 + dep * 0.14})`);
  sg.addColorStop(0.55, `rgba(0,0,0,${0.26 + dep * 0.1})`);
  sg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(0, 0, w * 1.18, 0, 7); ctx.fill();
  ctx.restore();
}


/* ================= 캐릭터 컬러 커스터마이징 (장비색/피부색/머리색) =================
   캐릭터(직업)마다 따로 저장. null=기본색. 스프라이트 픽셀을 부위별로 분류해
   색상만 바꾸고 명암(입체감)은 유지한다. */
const COLOR_OPTIONS = {
  equip: [null, '#d92b3a', '#2b6ed9', '#12a594', '#7a3ad9', '#e8a81c', '#2e2a3a', '#e8e4da', '#3f9e4d'],
  skin:  [null, '#ffe3c9', '#f6cfa5', '#e8b088', '#c98a5e', '#9c6642', '#6e452a'],
  hair:  [null, '#1c1a24', '#5e3a22', '#e8c85c', '#d94f2b', '#ff8ab8', '#3c7ae0', '#8a4dd9', '#d9dee8'],
};
const COLOR_LABELS = { equip: '장비색', skin: '피부색', hair: '머리색' };
function charColors(jobId) {
  const c = (save.chars[jobId] || {}).colors;
  return c && (c.equip || c.skin || c.hair) ? c : null;
}
function colorsKey(colors) { return colors ? `${colors.equip||''}|${colors.skin||''}|${colors.hair||''}` : ''; }
const _recolorCache = {};
function recolorHero(im, job, colors) {
  if (!colors || !job) return im;
  const ck = job.id + '|' + colorsKey(colors) + '|' + im.naturalWidth;
  if (_recolorCache[ck] && _recolorCache[ck].src === im) return _recolorCache[ck].canvas;
  const W = im.naturalWidth, H = im.naturalHeight;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); g.drawImage(im, 0, 0);
  let img;
  try { img = g.getImageData(0, 0, W, H); } catch (e) { return im; }
  const d = img.data, pal = job.palette;
  const ref = { hair: rgbHsl(...hexRgb(pal.H)), skin: rgbHsl(...hexRgb(pal.S)), equip: rgbHsl(...hexRgb(pal.A)) };
  const tgt = {};
  for (const k of ['hair', 'skin', 'equip']) if (colors[k]) tgt[k] = rgbHsl(...hexRgb(colors[k]));
  const remap = (h, sat, l, kind) => {
    const r = ref[kind], t = tgt[kind];
    let nh, ns, nl;
    nh = t[0] + (h - r[0]) * (kind === 'equip' ? 0.28 : 0.35);       // 목표색으로 모으되 부위별 색 차이(결)는 유지
    ns = t[1] < 0.15 ? sat * 0.30                                    // 검정/은발/흰 장비는 채도를 눌러줌
      : clamp(sat * Math.pow(t[1] / Math.max(r[1], 0.2), 0.6), 0.06, 1);
    if (kind === 'hair' && t[1] >= 0.15) ns = Math.max(ns, t[1] * 0.72);  // 은발→유채색도 색이 나게
    if (kind === 'equip' && t[1] > 0.3) ns = Math.max(ns, t[1] * 0.52);  // 은빛 갑옷/크림 로브도 장비색이 먹게
    nl = kind === 'skin' ? clamp(l * (t[2] / Math.max(r[2], 0.2)), 0.05, 0.95)
                         : clamp(l + (t[2] - r[2]) * (kind === 'equip' ? 0.75 : 0.6), 0.04, 0.92);
    return hslRgb(nh, ns, nl);
  };
  const cellH = im._sheet ? H / 6 : H, cellW = im._sheet ? W / 10 : W;
  for (let y = 0; y < H; y++) {
    const yN = im._sheet ? ((y % cellH) + cellH * 100 / 284) / (cellH * 384 / 284) : (y % cellH) / cellH;   // 시트 상단 크롭 보정
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4, a = d[i + 3];
      if (a < 24) continue;
      const r = d[i], gg = d[i + 1], b = d[i + 2], xN = (x % cellW) / cellW;
      const [h, sat, l] = rgbHsl(r, gg, b);
      const skinLike = r > gg && gg >= b && r > 85 && r - b > 28 && h >= 8 && h <= 48 && sat >= 0.14 && sat <= 0.86 && l >= 0.32 && l <= 0.92;
      let hairLike = false;
      if (yN < 0.74 && !skinLike) {
        if (job.id === 'swordsman') hairLike = (h >= 195 && h <= 290 && sat > 0.10) || (l < 0.17 && yN < 0.30 && xN > 0.36);
        else if (job.id === 'spearman') hairLike = sat < 0.45 && l > 0.28 && h >= 175 && h <= 285 && (yN < 0.40 || (yN < 0.72 && xN < 0.46));
        else if (job.id === 'mage') hairLike = h >= 245 && h <= 320 && sat > 0.16 && (yN < 0.44 || xN < 0.40);
        else if (job.id === 'healer') hairLike = h >= 30 && h <= 60 && sat > 0.40 && l > 0.40 && (yN < 0.44 || xN < 0.48);
        else if (job.id === 'gunner') hairLike = h <= 58 && sat > 0.34 && l >= 0.14 && l <= 0.66 && yN < 0.35;
      }
      const satMin = 0.06;   // 은빛 갑옷·크림 로브 같은 저채도 장비도 포함
      const equipLike = yN >= 0.24 && sat > satMin && l < 0.94 && !skinLike && !hairLike && !(r > gg && gg >= b && h >= 8 && h <= 48 && l > 0.40);  // 피부톤은 장비로 오분류 금지
      let kind = null;
      if (skinLike && yN < 0.72) kind = 'skin';
      else if (hairLike) kind = 'hair';
      else if (equipLike) kind = 'equip';
      if (!kind || !tgt[kind]) continue;
      const [nr, ng, nb] = remap(h, sat, l, kind);
      d[i] = nr; d[i + 1] = ng; d[i + 2] = nb;
    }
  }
  g.putImageData(img, 0, 0);
  _recolorCache[ck] = { src: im, canvas: c };
  return c;
}
function heroSource(jobId, colors) {
  const im = hqImg('hero-' + jobId);
  if (!im) return null;
  const job = JOBS.find(j => j.id === jobId);
  return colors ? recolorHero(im, job, colors) : im;
}

/* ================= 멀티프레임 스프라이트 시트 (5직업 13f: idle2 · run6 · attack3 · dash1 · hit1) =================
   P0/P1 패치: QA·개발용 런타임 전환 훅(전역 MF 상태 객체 · 스프라이트 전환 함수 · 전역 스위치 · URL 쿼리 · localStorage 키)을
   전부 제거했다 — 프로덕션에서는 항상 멀티프레임 스프라이트를 쓰고 외부에서 끄거나 상태를 조작할 수 없다.
   시트 미로드·로드 실패·렌더 오류 시 → 기존 10x6 스프라이트 시트(drawHeroSheet 기존 경로) → 관절 리그 순으로 자동 폴백.
   매니페스트는 이 파일에 내장(fetch 없음). src 빌드는 assets/sprites/<job>_sheet.webp,
   단독 실행본은 빌드 시 window.__EW_MF_EMBED[job] = 'data:image/webp;base64,...' 로 주입된다. */
function mfEnabled() { return true; }
const MF_SHEETS = {"swordsman":{"image":"assets/sprites/swordsman_sheet.webp","imageW":1934,"imageH":993,"refH":384,"clips":{"idle":{"fps":2.2,"loop":true,"frames":[0,1]},"run":{"fps":14,"loop":true,"frames":[2,3,4,5,6,7]},"attack":{"fps":10,"loop":false,"frames":[8,9,10],"cuts":[0.28,0.62]},"dash":{"fps":8,"loop":false,"frames":[11]},"hit":{"fps":8,"loop":false,"frames":[12]}},"frames":[{"i":0,"clip":"idle","x":6,"y":6,"w":331,"h":384,"ax":146.9},{"i":1,"clip":"idle","x":625,"y":6,"w":333,"h":368,"ax":144.8},{"i":2,"clip":"run","x":1566,"y":6,"w":318,"h":331,"ax":155.9},{"i":3,"clip":"run","x":651,"y":396,"w":328,"h":328,"ax":152.2},{"i":4,"clip":"run","x":964,"y":6,"w":310,"h":333,"ax":156.5},{"i":5,"clip":"run","x":366,"y":396,"w":279,"h":330,"ax":141.8},{"i":6,"clip":"run","x":985,"y":396,"w":284,"h":324,"ax":143.3},{"i":7,"clip":"run","x":1280,"y":6,"w":280,"h":333,"ax":140.9},{"i":8,"clip":"attack","x":343,"y":6,"w":276,"h":375,"ax":146.0},{"i":9,"clip":"attack","x":6,"y":396,"w":354,"h":331,"ax":175.6},{"i":10,"clip":"attack","x":1571,"y":396,"w":357,"h":292,"ax":158.9},{"i":11,"clip":"dash","x":6,"y":733,"w":407,"h":254,"ax":240.0},{"i":12,"clip":"hit","x":1275,"y":396,"w":290,"h":308,"ax":138.0}]},"spearman":{"image":"assets/sprites/spearman_sheet.webp","imageW":1692,"imageH":1062,"refH":384,"clips":{"idle":{"fps":2.2,"loop":true,"frames":[0,1]},"run":{"fps":14,"loop":true,"frames":[2,3,4,5,6,7]},"attack":{"fps":10,"loop":false,"frames":[8,9,10],"cuts":[0.28,0.62]},"dash":{"fps":8,"loop":false,"frames":[11]},"hit":{"fps":8,"loop":false,"frames":[12]}},"frames":[{"i":0,"clip":"idle","x":6,"y":6,"w":226,"h":384,"ax":113.2},{"i":1,"clip":"idle","x":238,"y":6,"w":228,"h":378,"ax":113.4},{"i":2,"clip":"run","x":472,"y":6,"w":355,"h":332,"ax":171.5},{"i":3,"clip":"run","x":1201,"y":396,"w":352,"h":323,"ax":167.3},{"i":4,"clip":"run","x":6,"y":396,"w":352,"h":331,"ax":166.2},{"i":5,"clip":"run","x":833,"y":6,"w":355,"h":332,"ax":172.9},{"i":6,"clip":"run","x":513,"y":733,"w":352,"h":316,"ax":167.4},{"i":7,"clip":"run","x":364,"y":396,"w":352,"h":330,"ax":166.2},{"i":8,"clip":"attack","x":722,"y":396,"w":473,"h":330,"ax":211.5},{"i":9,"clip":"attack","x":6,"y":733,"w":501,"h":323,"ax":214.5},{"i":10,"clip":"attack","x":1194,"y":6,"w":492,"h":332,"ax":177.1},{"i":11,"clip":"dash","x":1195,"y":733,"w":444,"h":254,"ax":207.7},{"i":12,"clip":"hit","x":871,"y":733,"w":318,"h":307,"ax":130.7}]},"mage":{"image":"assets/sprites/mage_sheet.webp","imageW":2006,"imageH":760,"refH":384,"clips":{"idle":{"fps":2.2,"loop":true,"frames":[0,1]},"run":{"fps":14,"loop":true,"frames":[2,3,4,5,6,7]},"attack":{"fps":10,"loop":false,"frames":[8,9,10],"cuts":[0.28,0.62]},"dash":{"fps":8,"loop":false,"frames":[11]},"hit":{"fps":8,"loop":false,"frames":[12]}},"frames":[{"i":0,"clip":"idle","x":248,"y":6,"w":300,"h":384,"ax":130.4},{"i":1,"clip":"idle","x":554,"y":6,"w":299,"h":372,"ax":128.2},{"i":2,"clip":"run","x":1429,"y":6,"w":284,"h":330,"ax":120.6},{"i":3,"clip":"run","x":277,"y":424,"w":278,"h":327,"ax":116.6},{"i":4,"clip":"run","x":859,"y":6,"w":280,"h":343,"ax":118.0},{"i":5,"clip":"run","x":1719,"y":6,"w":281,"h":330,"ax":117.2},{"i":6,"clip":"run","x":561,"y":424,"w":277,"h":326,"ax":115.8},{"i":7,"clip":"run","x":1145,"y":6,"w":278,"h":342,"ax":117.6},{"i":8,"clip":"attack","x":6,"y":6,"w":236,"h":412,"ax":112.8},{"i":9,"clip":"attack","x":844,"y":424,"w":349,"h":312,"ax":147.9},{"i":10,"clip":"attack","x":6,"y":424,"w":265,"h":330,"ax":114.9},{"i":11,"clip":"dash","x":1482,"y":424,"w":338,"h":253,"ax":191.5},{"i":12,"clip":"hit","x":1199,"y":424,"w":277,"h":308,"ax":125.7}]},"healer":{"image":"assets/sprites/healer_sheet.webp","imageW":1920,"imageH":996,"refH":384,"clips":{"idle":{"fps":2.2,"loop":true,"frames":[0,1]},"run":{"fps":14,"loop":true,"frames":[2,3,4,5,6,7]},"attack":{"fps":10,"loop":false,"frames":[8,9,10],"cuts":[0.28,0.62]},"dash":{"fps":8,"loop":false,"frames":[11]},"hit":{"fps":8,"loop":false,"frames":[12]}},"frames":[{"i":0,"clip":"idle","x":229,"y":6,"w":316,"h":383,"ax":143.6},{"i":1,"clip":"idle","x":551,"y":6,"w":328,"h":372,"ax":152.2},{"i":2,"clip":"run","x":1206,"y":6,"w":316,"h":331,"ax":151.6},{"i":3,"clip":"run","x":981,"y":400,"w":311,"h":325,"ax":144.7},{"i":4,"clip":"run","x":6,"y":400,"w":323,"h":330,"ax":151.3},{"i":5,"clip":"run","x":885,"y":6,"w":315,"h":335,"ax":150.5},{"i":6,"clip":"run","x":665,"y":400,"w":310,"h":326,"ax":143.5},{"i":7,"clip":"run","x":335,"y":400,"w":324,"h":330,"ax":155.1},{"i":8,"clip":"attack","x":6,"y":6,"w":217,"h":388,"ax":117.5},{"i":9,"clip":"attack","x":1528,"y":6,"w":315,"h":331,"ax":145.3},{"i":10,"clip":"attack","x":1648,"y":400,"w":266,"h":282,"ax":121.4},{"i":11,"clip":"dash","x":6,"y":736,"w":370,"h":254,"ax":219.5},{"i":12,"clip":"hit","x":1298,"y":400,"w":344,"h":307,"ax":178.0}]},"gunner":{"image":"assets/sprites/gunner_sheet.webp","imageW":1841,"imageH":732,"refH":384,"clips":{"idle":{"fps":2.2,"loop":true,"frames":[0,1]},"run":{"fps":14,"loop":true,"frames":[2,3,4,5,6,7]},"attack":{"fps":10,"loop":false,"frames":[8,9,10],"cuts":[0.28,0.62]},"dash":{"fps":8,"loop":false,"frames":[11]},"hit":{"fps":8,"loop":false,"frames":[12]}},"frames":[{"i":0,"clip":"idle","x":6,"y":6,"w":284,"h":384,"ax":124.6},{"i":1,"clip":"idle","x":296,"y":6,"w":281,"h":374,"ax":127.1},{"i":2,"clip":"run","x":1068,"y":6,"w":249,"h":331,"ax":127.8},{"i":3,"clip":"run","x":847,"y":396,"w":245,"h":328,"ax":122.2},{"i":4,"clip":"run","x":583,"y":6,"w":252,"h":344,"ax":120.1},{"i":5,"clip":"run","x":1590,"y":6,"w":245,"h":330,"ax":124.3},{"i":6,"clip":"run","x":604,"y":396,"w":237,"h":329,"ax":121.2},{"i":7,"clip":"run","x":1323,"y":6,"w":261,"h":331,"ax":126.6},{"i":8,"clip":"attack","x":6,"y":396,"w":259,"h":330,"ax":107.2},{"i":9,"clip":"attack","x":271,"y":396,"w":327,"h":330,"ax":117.2},{"i":10,"clip":"attack","x":841,"y":6,"w":221,"h":337,"ax":97.1},{"i":11,"clip":"dash","x":1332,"y":396,"w":302,"h":254,"ax":166.2},{"i":12,"clip":"hit","x":1098,"y":396,"w":228,"h":308,"ax":101.8}]},"fighter":{"image":"assets/sprites/fighter_sheet.webp","imageW":1846,"imageH":733,"refH":384,"clips":{"idle":{"fps":2.2,"loop":true,"frames":[0,1]},"run":{"fps":14,"loop":true,"frames":[2,3,4,5,6,7]},"attack":{"fps":10,"loop":false,"frames":[8,9,10],"cuts":[0.28,0.62]},"dash":{"fps":8,"loop":false,"frames":[11]},"hit":{"fps":8,"loop":false,"frames":[12]}},"frames":[{"i":0,"clip":"idle","x":252,"y":6,"w":247,"h":384,"ax":119.6},{"i":1,"clip":"idle","x":6,"y":6,"w":240,"h":385,"ax":118.0},{"i":2,"clip":"run","x":526,"y":397,"w":224,"h":320,"ax":123.3},{"i":3,"clip":"run","x":505,"y":6,"w":198,"h":337,"ax":93.9},{"i":4,"clip":"run","x":1152,"y":6,"w":244,"h":331,"ax":136.1},{"i":5,"clip":"run","x":709,"y":6,"w":219,"h":335,"ax":115.0},{"i":6,"clip":"run","x":1402,"y":6,"w":204,"h":331,"ax":95.5},{"i":7,"clip":"run","x":263,"y":397,"w":257,"h":325,"ax":144.9},{"i":8,"clip":"attack","x":934,"y":6,"w":212,"h":333,"ax":102.9},{"i":9,"clip":"attack","x":1612,"y":6,"w":228,"h":331,"ax":107.7},{"i":10,"clip":"attack","x":6,"y":397,"w":251,"h":330,"ax":112.8},{"i":11,"clip":"dash","x":999,"y":397,"w":397,"h":254,"ax":254.7},{"i":12,"clip":"hit","x":756,"y":397,"w":237,"h":307,"ax":105.5}]}};
const MF_IMG = {}, MF_STATE = {};
/* 1.5단계: 스킬 전용 포즈 시트(직업당 5f: sk1 2f · sk2 1f · sk3 2f) — 매니페스트 내장. 이미지는 단독 실행본 __EW_MF_SKILL_EMBED 또는 assets/sprites/<job>_skills_sheet.webp */
const MF_SKILL_DEFS = {"swordsman":{"image":"assets/sprites/swordsman_skills_sheet.webp","imageW":1922,"imageH":870,"refH":384,"clips":{"sk1":{"fps":12,"loop":false,"frames":[0,1],"cuts":[0.42]},"sk2":{"fps":10,"loop":false,"frames":[2]},"sk3":{"fps":8,"loop":false,"frames":[3,4],"cuts":[0.45]}},"frames":[{"i":0,"clip":"sk1","x":6,"y":6,"w":317,"h":505,"ax":189.0},{"i":1,"clip":"sk1","x":1412,"y":6,"w":504,"h":352,"ax":255.1},{"i":2,"clip":"sk2","x":6,"y":517,"w":370,"h":347,"ax":263.4},{"i":3,"clip":"sk3","x":329,"y":6,"w":571,"h":447,"ax":138.4},{"i":4,"clip":"sk3","x":906,"y":6,"w":500,"h":386,"ax":308.6}]},"spearman":{"image":"assets/sprites/spearman_skills_sheet.webp","imageW":1994,"imageH":601,"refH":384,"clips":{"sk1":{"fps":12,"loop":false,"frames":[0,1],"cuts":[0.42]},"sk2":{"fps":10,"loop":false,"frames":[2]},"sk3":{"fps":8,"loop":false,"frames":[3,4],"cuts":[0.45]}},"frames":[{"i":0,"clip":"sk1","x":1182,"y":6,"w":372,"h":251,"ax":180.1},{"i":1,"clip":"sk1","x":1560,"y":6,"w":428,"h":247,"ax":130.1},{"i":2,"clip":"sk2","x":804,"y":6,"w":372,"h":314,"ax":194.1},{"i":3,"clip":"sk3","x":6,"y":6,"w":274,"h":589,"ax":163.4},{"i":4,"clip":"sk3","x":286,"y":6,"w":512,"h":316,"ax":181.1}]},"mage":{"image":"assets/sprites/mage_skills_sheet.webp","imageW":2026,"imageH":641,"refH":384,"clips":{"sk1":{"fps":12,"loop":false,"frames":[0,1],"cuts":[0.42]},"sk2":{"fps":10,"loop":false,"frames":[2]},"sk3":{"fps":8,"loop":false,"frames":[3,4],"cuts":[0.45]}},"frames":[{"i":0,"clip":"sk1","x":899,"y":6,"w":292,"h":411,"ax":113.6},{"i":1,"clip":"sk1","x":1541,"y":6,"w":479,"h":313,"ax":128.3},{"i":2,"clip":"sk2","x":1197,"y":6,"w":338,"h":368,"ax":171.0},{"i":3,"clip":"sk3","x":6,"y":6,"w":353,"h":629,"ax":184.3},{"i":4,"clip":"sk3","x":365,"y":6,"w":528,"h":455,"ax":170.6}]},"healer":{"image":"assets/sprites/healer_skills_sheet.webp","imageW":2031,"imageH":681,"refH":384,"clips":{"sk1":{"fps":12,"loop":false,"frames":[0,1],"cuts":[0.42]},"sk2":{"fps":10,"loop":false,"frames":[2]},"sk3":{"fps":8,"loop":false,"frames":[3,4],"cuts":[0.45]}},"frames":[{"i":0,"clip":"sk1","x":906,"y":6,"w":293,"h":480,"ax":136.1},{"i":1,"clip":"sk1","x":1520,"y":6,"w":505,"h":331,"ax":158.1},{"i":2,"clip":"sk2","x":1205,"y":6,"w":309,"h":392,"ax":137.7},{"i":3,"clip":"sk3","x":6,"y":6,"w":357,"h":669,"ax":170.6},{"i":4,"clip":"sk3","x":369,"y":6,"w":531,"h":517,"ax":204.1}]},"gunner":{"image":"assets/sprites/gunner_skills_sheet.webp","imageW":1649,"imageH":960,"refH":384,"clips":{"sk1":{"fps":12,"loop":false,"frames":[0,1],"cuts":[0.42]},"sk2":{"fps":10,"loop":false,"frames":[2]},"sk3":{"fps":8,"loop":false,"frames":[3,4],"cuts":[0.45]}},"frames":[{"i":0,"clip":"sk1","x":1244,"y":6,"w":399,"h":366,"ax":115.7},{"i":1,"clip":"sk1","x":411,"y":6,"w":331,"h":437,"ax":125.0},{"i":2,"clip":"sk2","x":6,"y":594,"w":406,"h":360,"ax":128.6},{"i":3,"clip":"sk3","x":6,"y":6,"w":399,"h":582,"ax":149.8},{"i":4,"clip":"sk3","x":748,"y":6,"w":490,"h":413,"ax":169.0}]},"fighter":{"image":"assets/sprites/fighter_skills_sheet.webp","imageW":1583,"imageH":447,"refH":384,"clips":{"sk1":{"fps":12,"loop":false,"frames":[0,1],"cuts":[0.42]},"sk2":{"fps":10,"loop":false,"frames":[2]},"sk3":{"fps":8,"loop":false,"frames":[3,4],"cuts":[0.45]}},"frames":[{"i":0,"clip":"sk1","x":581,"y":6,"w":352,"h":367,"ax":131.9},{"i":1,"clip":"sk1","x":268,"y":6,"w":307,"h":372,"ax":125.4},{"i":2,"clip":"sk2","x":1298,"y":6,"w":279,"h":350,"ax":145.5},{"i":3,"clip":"sk3","x":6,"y":6,"w":256,"h":435,"ax":81.2},{"i":4,"clip":"sk3","x":939,"y":6,"w":353,"h":367,"ax":144.8}]}};
const MF_SKILL_IMG = {}, MF_SKILL_STATE = {};
Object.keys(MF_SKILL_DEFS).forEach(job => {
  const def = MF_SKILL_DEFS[job], im = new Image();
  MF_SKILL_STATE[job] = { status: 'loading', w: 0, h: 0 };
  im.onload = () => { const st = MF_SKILL_STATE[job]; st.status = 'ok'; st.w = im.naturalWidth; st.h = im.naturalHeight; mfNotify(); };
  im.onerror = () => { MF_SKILL_STATE[job].status = 'error'; mfNotify(); };
  im.src = (window.__EW_MF_SKILL_EMBED && window.__EW_MF_SKILL_EMBED[job]) || def.image;
  MF_SKILL_IMG[job] = im;
});
function mfSkillImg(jobId) { const im = MF_SKILL_IMG[jobId]; return (im && im.complete && im.naturalWidth > 0) ? im : null; }
function mfSkillReady(jobId) { return mfEnabled() && !!mfSkillImg(jobId) && !!MF_SKILL_DEFS[jobId]; }

const MF_REC = { on: true, last: '', rows: [], total: 0 };
const _mfCardJobs = [];
let _mfCardLastFrame = -1, _mfCardLastReady = null;
function mfNotify() {
  _mfCardLastReady = null;
  try {
    if (G.screen === 'lobby' && G.job) { updateLobbyTop(); buildPartySlots(); }
    if (G.screen === 'hub' && G.job) updateHub();
    if (G.screen === 'job' && _mfCardJobs.length) mfTickJobCards();
  } catch (e) {}
}
Object.keys(MF_SHEETS).forEach(job => {
  const def = MF_SHEETS[job], im = new Image();
  MF_STATE[job] = { status: 'loading', w: 0, h: 0 };
  im.onload = () => { const st = MF_STATE[job]; st.status = 'ok'; st.w = im.naturalWidth; st.h = im.naturalHeight; mfNotify(); };
  im.onerror = () => { MF_STATE[job].status = 'error'; mfNotify(); };
  im.src = (window.__EW_MF_EMBED && window.__EW_MF_EMBED[job]) || def.image;
  MF_IMG[job] = im;
});
function mfImg(jobId) { const im = MF_IMG[jobId]; return (im && im.complete && im.naturalWidth > 0) ? im : null; }
function mfReady(jobId) { return mfEnabled() && !!mfImg(jobId); }
function mfClipFrame(def, clip, u) {          // u(0..1 진행률) → 매니페스트 프레임 인덱스 (cuts 있으면 컷 구간별, 없으면 균등 분할)
  const c = def.clips[clip], fr = c.frames;
  if (fr.length <= 1) return fr[0];
  if (c.cuts) {
    const cuts = c.cuts; let k = 0;
    while (k < cuts.length && u >= cuts[k]) k++;
    return fr[Math.min(k, fr.length - 1)];
  }
  return fr[Math.min(fr.length - 1, Math.max(0, Math.floor(u * fr.length)))];
}
function mfResolve(jobId, ent) {              // 게임 상태 → { clip, frame, skill? }
  const def = MF_SHEETS[jobId], e = ent || {}, a = e.anim;
  if (e.dead) return { clip: 'hit', frame: def.clips.hit.frames[0] };
  if (e.dashT > 0 && (!a || a.kind !== 'skill')) return { clip: 'dash', frame: def.clips.dash.frames[0] };
  if (a && a.kind === 'skill') {
    const u = clamp(1 - a.t / a.dur, 0, 1);
    const sdef = MF_SKILL_DEFS[jobId], skKey = 'sk' + ((a.skillIdx | 0) + 1);
    if (sdef && sdef.clips && sdef.clips[skKey] && mfSkillReady(jobId))
      return { clip: skKey, frame: mfClipFrame(sdef, skKey, u), skill: true };   // 1.5단계 전용 스킬 포즈
    return { clip: 'attack', frame: mfClipFrame(def, 'attack', u) };   // 스킬 시트 미로드·실패 시 기존 13f attack 폴백
  }
  if (a && a.kind === 'atk') {
    const u = clamp(1 - a.t / a.dur, 0, 1);
    return { clip: 'attack', frame: mfClipFrame(def, 'attack', u) };
  }
  if (e.hurtT > 0) return { clip: 'hit', frame: def.clips.hit.frames[0] };
  if ((e.moveBlend || 0) > 0.15) {
    const fr = def.clips.run.frames;
    const i = ((Math.floor((e.walkT || 0) * 1.12 + (e.seed || 0) * 3) % fr.length) + fr.length) % fr.length;
    return { clip: 'run', frame: fr[i] };
  }
  const fr = def.clips.idle.frames;
  const i = ((Math.floor(G.time * def.clips.idle.fps + (e.seed || 0)) % fr.length) + fr.length) % fr.length;
  return { clip: 'idle', frame: fr[i] };
}
function drawHeroMF(x, y, jobId, dir, ent, h) {
  if (!mfEnabled()) return false;
  const im = mfImg(jobId), def = MF_SHEETS[jobId];
  if (!im || !def) return false;
  let pick, f, sim = im, sdef = def;
  try {
    pick = mfResolve(jobId, ent);
    if (pick.skill) {                           // 1.5단계 스킬 전용 포즈 시트(별도 이미지) 사용
      const skIm = mfSkillImg(jobId), skDef = MF_SKILL_DEFS[jobId];
      if (skIm && skDef && skDef.frames[pick.frame]) { sim = skIm; sdef = skDef; f = skDef.frames[pick.frame]; }
      else { pick = { clip: 'attack', frame: def.clips.attack.frames[0] }; f = def.frames[pick.frame]; }   // 스킬 시트 로드 실패 → 13f attack 폴백
    } else f = def.frames[pick.frame];
    if (!f) return false;
    const pose = heroPose(jobId, ent || {});
    const s = h / sdef.refH;                    // 시트 px → 표시 px (대기 자세 높이 = ANCHOR.heroH)
    const k = h / 124;
    ctx.save();
    ctx.translate(x + dir * (pose.lunge || 0) * k, y + (pose.bob || 0) * k - (pose.jump || 0) * k);
    ctx.scale(dir >= 0 ? 1 : -1, 1);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(sim, f.x, f.y, f.w, f.h, -f.ax * s, -f.h * s, f.w * s, f.h * s);
    ctx.restore();
  } catch (err) {
    try { ctx.restore(); } catch (e2) {}
    if (!drawHeroMF._err) { drawHeroMF._err = true; console.warn('MF 스프라이트 렌더 오류 → 기존 시트로 폴백:', err); }
    return false;
  }
  if (MF_REC.on) {
    const key = jobId + ':' + pick.clip + ':' + pick.frame;
    if (key !== MF_REC.last) {
      MF_REC.last = key; MF_REC.total++;
      if (MF_REC.rows.length < 6000) MF_REC.rows.push({ t: +(G.time || 0).toFixed(3), job: jobId, clip: pick.clip, frame: pick.frame, sk: pick.skill ? 1 : 0 });
    }
  }
  return true;
}
/* 미리보기(직업 선택 카드·인벤토리·로비 아바타)용: 대기 클립 프레임을 h 높이로 그린다(발 기준선 y) */
function drawSheetFrameMF(g, jobId, x, y, h, fi) {
  if (!mfEnabled()) return false;
  const im = mfImg(jobId), def = MF_SHEETS[jobId];
  if (!im || !def) return false;
  const fr = def.clips.idle.frames, f = def.frames[fr[((fi | 0) % fr.length + fr.length) % fr.length]];
  if (!f) return false;
  const s = h / def.refH;
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(im, f.x, f.y, f.w, f.h, x - f.ax * s, y - f.h * s, f.w * s, f.h * s);
  return true;
}
function mfCssCrop(jobId) {                   // CSS 배경 1칸 크롭(로비 아바타·파티 슬롯)
  const im = mfImg(jobId), def = MF_SHEETS[jobId];
  if (!im || !def) return null;
  const f = def.frames[def.clips.idle.frames[0]], W = def.imageW, H = def.imageH;
  const bx = W - f.w ? f.x / (W - f.w) * 100 : 0, by = H - f.h ? f.y / (H - f.h) * 100 : 0;
  return { image: im.src, size: `${(W / f.w * 100).toFixed(3)}% ${(H / f.h * 100).toFixed(3)}%`, pos: `${bx.toFixed(3)}% ${by.toFixed(3)}%` };
}
function mfDrawJobCard(cv, jobId, fi) {
  const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height);
  g.fillStyle = 'rgba(8,10,34,.4)'; g.beginPath(); g.ellipse(95, 196, 62, 11, 0, 0, 7); g.fill();
  drawSheetFrame(g, jobId, 95, 198, 168, charColors(jobId), 0, fi);
}
function mfTickJobCards() {                   // 직업 선택 카드 대기 2프레임 호흡 재생
  const fi = Math.floor(G.time * 2.2) % 2;
  const ready = mfEnabled() && JOBS.every(j => !!mfImg(j.id));
  if (fi === _mfCardLastFrame && ready === _mfCardLastReady) return;
  _mfCardLastFrame = fi; _mfCardLastReady = ready;
  _mfCardJobs.forEach(c => mfDrawJobCard(c.cv, c.jobId, fi));
}

/* ================= 관절 리그 (컷아웃 퍼펫 애니메이션) =================
   단일 포즈 스프라이트를 머리/몸통/팔/다리/무기 부위로 분리해
   각 관절을 회전시켜 걷기·공격·스킬 모션을 만든다.
   face: 스프라이트 원본이 바라보는 방향 (적 대부분 왼쪽=-1, 영웅 오른쪽=+1)
   표시 반전 = dir * face  (예: 왼쪽 보는 적 dir=-1 → 반전 없음) */
const RIGS = {
  'hero-swordsman': { face: 1, parts: [
    ['armB', [[.40,.36],[.56,.34],[.58,.60],[.42,.62]], [.48,.40], 0],
    ['legB', [[.34,.62],[.50,.62],[.50,1],[.30,1]], [.42,.66], 1],
    ['legF', [[.50,.62],[.70,.66],[.74,1],[.50,1]], [.58,.66], 3],
    ['armF', [[.44,.34],[.68,.38],[1.02,.78],[.94,1],[.46,.74],[.42,.48]], [.54,.42], 4],
    ['head', [[.44,.02],[.84,.02],[.82,.34],[.50,.36],[.42,.20]], [.60,.32], 5],
  ]},
  'hero-spearman': { face: 1, parts: [
    ['armB', [[.30,.40],[.46,.38],[.44,.66],[.30,.64]], [.38,.44], 0],
    ['legB', [[.34,.66],[.50,.66],[.48,1],[.30,1]], [.42,.70], 1],
    ['legF', [[.50,.66],[.68,.70],[.70,1],[.50,1]], [.57,.70], 3],
    ['armF', [[.54,.34],[.74,.32],[.90,0],[1,.04],[.82,1],[.66,1],[.60,.60],[.52,.46]], [.62,.42], 4],
    ['head', [[.28,.06],[.66,.04],[.68,.38],[.40,.42],[.26,.26]], [.48,.36], 5],
  ]},
  'hero-mage': { face: 1, parts: [
    ['armB', [[.30,.44],[.46,.42],[.42,.70],[.28,.68]], [.38,.48], 0],
    ['legB', [[.18,.62],[.50,.60],[.48,1],[.12,.98]], [.36,.64], 1],
    ['legF', [[.50,.60],[.78,.64],[.82,.98],[.50,1]], [.60,.64], 3],
    ['armF', [[.54,.38],[.72,.36],[.88,.02],[1,.10],[.86,.78],[.60,.76],[.56,.52]], [.62,.46], 4],
    ['head', [[.24,.02],[.62,.02],[.64,.40],[.36,.44],[.22,.24]], [.44,.38], 5],
  ]},
  'hero-healer': { face: 1, parts: [
    ['armB', [[.30,.42],[.46,.40],[.44,.64],[.30,.62]], [.38,.46], 0],
    ['legB', [[.14,.60],[.48,.58],[.46,1],[.08,.96]], [.34,.62], 1],
    ['legF', [[.48,.58],[.76,.62],[.80,.96],[.48,1]], [.58,.62], 3],
    ['armF', [[.52,.36],[.70,.34],[.86,.04],[.98,.12],[.82,.84],[.58,.80],[.54,.50]], [.60,.44], 4],
    ['head', [[.26,.04],[.64,.04],[.66,.40],[.38,.44],[.24,.24]], [.46,.38], 5],
  ]},
  'hero-gunner': { face: 1, parts: [
    ['legB', [[.16,.66],[.42,.64],[.40,1],[.12,1]], [.30,.70], 1],
    ['armB', [[.38,.44],[.54,.42],[.56,.60],[.40,.58]], [.44,.48], 2],
    ['legF', [[.42,.64],[.66,.68],[.68,1],[.42,1]], [.52,.68], 3],
    ['armF', [[.40,.22],[.62,.20],[.99,.23],[.99,.57],[.58,.59],[.44,.52],[.40,.36]], [.48,.34], 4],
    ['head', [[.24,.02],[.62,.02],[.64,.30],[.36,.34],[.22,.18]], [.44,.28], 5],
  ]},
  'mob-goblin': { face: -1, parts: [
    ['armB', [[.58,.48],[.76,.50],[.74,.78],[.58,.74]], [.64,.54], 0],
    ['legB', [[.44,.70],[.64,.70],[.66,1],[.46,1]], [.54,.74], 1],
    ['legF', [[.24,.70],[.46,.70],[.44,1],[.20,1]], [.36,.74], 3],
    ['armF', [[.38,.50],[.58,.52],[.42,.86],[.02,1],[0,.88],[.28,.70]], [.48,.58], 4],
    ['head', [[.18,.06],[.62,.02],[.98,.30],[.70,.52],[.34,.56],[.16,.34]], [.44,.48], 5],
  ]},
  'mob-skeleton': { face: -1, parts: [
    ['legB', [[.52,.68],[.70,.68],[.72,1],[.54,1]], [.60,.72], 1],
    ['armB', [[.58,.34],[.94,.38],[.96,.78],[.62,.80]], [.64,.42], 2],
    ['legF', [[.34,.68],[.54,.68],[.52,1],[.32,1]], [.44,.72], 3],
    ['armF', [[.36,.52],[.50,.54],[.34,.76],[.02,.90],[0,.82],[.26,.66]], [.42,.58], 4],
    ['head', [[.34,.04],[.66,.04],[.68,.42],[.40,.46],[.32,.24]], [.50,.40], 5],
  ]},
  'mob-brute': { face: -1, parts: [
    ['armB', [[.04,.34],[.26,.32],[.28,.68],[.06,.70]], [.16,.40], 0],
    ['legB', [[.50,.70],[.78,.70],[.80,1],[.52,1]], [.62,.74], 1],
    ['armF2', [[0,.72],[.50,.62],[.56,.74],[.08,.96],[0,.90]], [.64,.38], 3],
    ['legF', [[.18,.70],[.50,.70],[.48,1],[.14,1]], [.34,.74], 3],
    ['armF', [[.56,.30],[.86,.34],[.90,.66],[.60,.72],[.50,.50]], [.64,.38], 4],
    ['head', [[.08,.02],[.44,.02],[.46,.34],[.14,.36],[.04,.18]], [.26,.30], 5],
  ]},
  'mob-cultist': { face: -1, parts: [
    ['legB', [[.24,.62],[.50,.60],[.48,1],[.20,1]], [.38,.64], 1],
    ['armB', [[.62,.44],[.80,.46],[.82,.78],[.64,.76]], [.70,.50], 2],
    ['legF', [[.50,.60],[.78,.64],[.80,1],[.50,1]], [.60,.64], 3],
    ['armF', [[.08,.16],[.24,.14],[.30,.98],[.16,.98],[.12,.50]], [.24,.46], 4],
    ['head', [[.34,.02],[.72,.02],[.76,.42],[.44,.46],[.32,.24]], [.54,.40], 5],
  ]},
  'mob-wolf': { face: -1, parts: [
    ['tail', [[.80,.34],[1,.44],[.98,.72],[.80,.62]], [.82,.50], 0],
    ['legB', [[.60,.60],[.94,.62],[.92,1],[.62,1]], [.74,.66], 1],
    ['legF', [[.10,.60],[.42,.60],[.40,1],[.12,1]], [.26,.66], 3],
    ['head', [[0,.14],[.40,.10],[.44,.56],[.08,.62],[0,.44]], [.38,.42], 4],
  ]},
  'mob-bat': { face: -1, parts: [
    ['wingL', [[0,.24],[.34,.30],[.42,.52],[.30,.86],[.08,.62]], [.40,.50], 0],
    ['legF', [[.34,.72],[.66,.72],[.64,1],[.36,1]], [.50,.76], 2],
    ['wingR', [[.56,.36],[.98,.14],[1,.20],[.78,.78],[.58,.60]], [.58,.48], 3],
    ['head', [[.30,.36],[.62,.34],[.64,.72],[.34,.74]], [.47,.66], 4],
  ]},
  'mob-slime': { face: -1, parts: [] },  // 원본 눈동자가 왼쪽을 봄
};
/* 2단계: 나머지 8종 몬스터도 각자 스프라이트 실루엣에 맞춘 전용 리그를 가진다(이전 단계까지는 다른 몬스터 리그를 빌려 씀) */
RIGS['mob-treant'] = { face: -1, parts: [
  ['armB', [[.56,.34],[.90,.36],[.94,.68],[.62,.74]], [.66,.42], 0],
  ['legB', [[.46,.70],[.80,.70],[.84,1],[.48,1]], [.64,.74], 1],
  ['legF', [[.06,.72],[.42,.72],[.42,1],[.04,1]], [.26,.76], 3],
  ['armF', [[.00,.42],[.22,.40],[.34,.62],[.16,.80],[.02,.70]], [.24,.50], 4],
  ['head', [[.08,.02],[.74,.02],[.68,.24],[.46,.44],[.18,.42],[.06,.22]], [.32,.38], 5],
] };
RIGS['mob-crystalgolem'] = { face: -1, parts: [
  ['armB', [[.00,.48],[.28,.44],[.36,.68],[.16,.84],[.00,.74]], [.30,.54], 0],
  ['legB', [[.54,.76],[.96,.78],[.98,1],[.58,1]], [.76,.80], 1],
  ['legF', [[.12,.78],[.46,.78],[.44,1],[.08,1]], [.28,.82], 3],
  ['armF', [[.44,.42],[.86,.42],[.94,.88],[.58,.94],[.42,.68]], [.56,.48], 4],
  ['tail', [[.40,.04],[.88,.04],[.94,.38],[.60,.46],[.42,.28]], [.58,.24], 2],
  ['head', [[.10,.16],[.30,.04],[.46,.12],[.46,.34],[.26,.42],[.08,.34]], [.30,.36], 5],
] };
RIGS['mob-magmaimp'] = { face: -1, parts: [
  ['armB', [[.34,.32],[.58,.30],[.60,.58],[.36,.60]], [.46,.36], 0],
  ['legB', [[.44,.62],[.74,.64],[.80,.98],[.50,.98]], [.58,.66], 1],
  ['armF2', [[.30,.48],[.54,.46],[.56,.74],[.34,.78]], [.44,.52], 2],
  ['legF', [[.18,.62],[.46,.64],[.44,.98],[.14,.98]], [.30,.66], 3],
  ['armF', [[.00,.42],[.30,.40],[.36,.58],[.16,.70],[.00,.62]], [.30,.48], 4],
  ['tail', [[.70,.28],[.98,.30],[1.0,.74],[.74,.66]], [.76,.40], 2],
  ['head', [[.04,.04],[.36,.02],[.50,.20],[.44,.46],[.20,.50],[.04,.32]], [.34,.36], 5],
] };
RIGS['mob-yeti'] = { face: -1, parts: [
  ['armB', [[.42,.38],[.82,.40],[.80,.80],[.46,.82]], [.52,.44], 0],
  ['legB', [[.50,.68],[.88,.70],[.92,1],[.52,1]], [.70,.72], 1],
  ['legF', [[.14,.68],[.48,.70],[.44,.98],[.10,.98]], [.30,.72], 3],
  ['armF', [[.02,.44],[.28,.42],[.34,.66],[.14,.84],[.00,.72]], [.28,.50], 4],
  ['tail', [[.34,.04],[.86,.04],[.94,.46],[.60,.56],[.36,.34]], [.58,.26], 2],
  ['head', [[.02,.10],[.30,.08],[.42,.26],[.36,.48],[.14,.52],[.02,.32]], [.30,.36], 5],
] };
RIGS['mob-mummy'] = { face: -1, parts: [
  ['armB', [[.26,.36],[.50,.34],[.50,.62],[.26,.64]], [.34,.40], 0],
  ['legB', [[.42,.64],[.76,.66],[.84,.98],[.48,.98]], [.54,.68], 1],
  ['legF', [[.08,.66],[.42,.68],[.38,1],[.04,1]], [.24,.70], 3],
  ['armF', [[.00,.46],[.24,.44],[.32,.60],[.12,.74],[.00,.68]], [.24,.50], 4],
  ['tail', [[.44,.14],[.98,.22],[1.0,.74],[.52,.66]], [.50,.28], 2],
  ['head', [[.00,.02],[.22,.02],[.32,.16],[.26,.30],[.08,.30],[.00,.18]], [.20,.24], 5],
] };
RIGS['mob-octopus'] = { face: -1, parts: [
  ['armB', [[.78,.38],[1.0,.38],[1.0,.74],[.88,.96],[.72,.76]], [.82,.44], 0],
  ['limbA', [[.00,.42],[.20,.44],[.26,.72],[.24,1.0],[.06,1.0],[.00,.64]], [.14,.46], 1],
  ['limbB', [[.20,.50],[.42,.50],[.42,.76],[.32,1.0],[.16,.94],[.20,.68]], [.32,.52], 2],
  ['limbC', [[.40,.46],[.62,.46],[.64,.78],[.52,1.0],[.36,.94],[.42,.68]], [.50,.48], 3],
  ['limbD', [[.58,.48],[.80,.46],[.88,1.0],[.66,.96],[.58,.68]], [.66,.50], 4],
  ['armF', [[.00,.26],[.16,.24],[.24,.42],[.12,.56],[.00,.46]], [.14,.32], 4],
  ['head', [[.14,.04],[.54,.02],[.74,.18],[.72,.46],[.46,.58],[.20,.46],[.10,.22]], [.44,.44], 5],
] };
RIGS['mob-harpy'] = { face: -1, parts: [
  ['wingL', [[.26,.08],[.94,.02],[.98,.26],[.72,.44],[.36,.46]], [.44,.30], 0],
  ['legB', [[.32,.76],[.58,.78],[.60,1.0],[.36,1.0]], [.44,.80], 1],
  ['legF', [[.00,.78],[.30,.76],[.28,1.0],[.02,.98]], [.20,.80], 3],
  ['wingR', [[.30,.48],[.96,.50],[1.0,.94],[.56,.98],[.34,.72]], [.44,.58], 4],
  ['armF', [[.10,.46],[.32,.48],[.30,.72],[.12,.72]], [.28,.52], 4],
  ['head', [[.00,.16],[.24,.12],[.36,.28],[.28,.46],[.06,.46],[.00,.30]], [.26,.36], 5],
] };
RIGS['mob-demonimp'] = { face: -1, parts: [
  ['wingL', [[.22,.06],[.96,.04],[1.0,.42],[.66,.52],[.28,.44]], [.42,.36], 0],
  ['legB', [[.34,.70],[.60,.72],[.64,1.0],[.38,1.0]], [.46,.74], 1],
  ['wingR', [[.00,.20],[.24,.24],[.28,.50],[.10,.58],[.00,.40]], [.20,.34], 2],
  ['legF', [[.12,.70],[.38,.72],[.34,1.0],[.08,1.0]], [.26,.74], 3],
  ['armF', [[.00,.46],[.26,.44],[.34,.68],[.14,.82],[.00,.70]], [.24,.52], 4],
  ['tail', [[.62,.36],[1.0,.34],[1.0,.78],[.72,.66]], [.72,.44], 2],
  ['head', [[.06,.18],[.36,.12],[.52,.30],[.46,.54],[.22,.60],[.04,.44]], [.36,.42], 5],
] };
RIGS['mob-wraith'] = RIGS['mob-cultist'];   // 마력 망령: 술사 스프라이트/리그로 명확한 적으로 렌더링 (원 표시만 나오던 버그 수정)
const rigCache = {};
function polyPath(g, poly, W, H, shrink) {
  let cx = 0, cy = 0; poly.forEach(p => { cx += p[0]; cy += p[1]; });
  cx /= poly.length; cy /= poly.length;
  // 둥근 폴리곤: 직선 절단면 모서리가 움직일 때 깨져 보이지 않게 곡선으로 잇는다
  const pts = poly.map(p => [(cx + (p[0] - cx) * shrink) * W, (cy + (p[1] - cy) * shrink) * H]);
  g.beginPath();
  pts.forEach((pt, i) => {
    const prev = pts[(i + pts.length - 1) % pts.length], next = pts[(i + 1) % pts.length];
    const m1 = [(prev[0] + pt[0]) / 2, (prev[1] + pt[1]) / 2], m2 = [(pt[0] + next[0]) / 2, (pt[1] + next[1]) / 2];
    if (i === 0) g.moveTo(m1[0], m1[1]); else g.lineTo(m1[0], m1[1]);
    g.quadraticCurveTo(pt[0], pt[1], m2[0], m2[1]);
  });
  g.closePath();
}
const _tintCache = {};
function tintMobSource(im, color) {
  const ck = (im.src || '') + '|' + color;
  if (_tintCache[ck]) return _tintCache[ck];
  const W = im.width || im.naturalWidth, H = im.height || im.naturalHeight;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.drawImage(im, 0, 0);
  g.globalCompositeOperation = 'multiply';           // 월드 색으로 곱연산 톤 변경 (명암 유지)
  g.fillStyle = shade(color, 88); g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.42;
  g.fillStyle = color; g.fillRect(0, 0, W, H);
  g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in';
  g.drawImage(im, 0, 0);                              // 원본 알파로 마스킹
  _tintCache[ck] = c; return c;
}
function buildRig(key, colors, tint) {
  const rawIm = hqImg(key), rig = RIGS[key];
  if (!rawIm || !rig) return null;
  const cacheKey = key + '|' + colorsKey(colors) + '|' + (tint || '');
  if (rigCache[cacheKey] && rigCache[cacheKey].src === rawIm) return rigCache[cacheKey];
  const jobId = key.startsWith('hero-') ? key.slice(5) : null;
  let im = colors && jobId ? recolorHero(rawIm, JOBS.find(j => j.id === jobId), colors) : rawIm;
  if (tint && key.startsWith('mob-')) im = tintMobSource(rawIm, tint);   // 월드 색 톤 적용 (기존엔 color가 무시돼 전부 똑같았음)
  const W = im.width || im.naturalWidth, H = im.height || im.naturalHeight;
  // 몸통 베이스: 부위 영역을 오려내 이중 팔다리 방지 (가장자리 겹침 유지)
  const base = document.createElement('canvas'); base.width = W; base.height = H;
  const bg = base.getContext('2d');
  bg.drawImage(im, 0, 0);
  bg.globalCompositeOperation = 'destination-out';
  rig.parts.forEach(([name, poly]) => { const sh = name.startsWith('armF') ? 0.58 : name.startsWith('wing')||name==='tail' ? 0.60 : 0.34;  // 무기/관절 아래 원본을 남겨 쪼개짐 방지  // 베이스를 관절 아래에 남겨 이음새 메움
    polyPath(bg, poly, W, H, sh); bg.fill(); });
  const parts = rig.parts.map(([name, poly, piv, z]) => {
    const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]);
    const pad = name.startsWith('armF') ? 0.050 : 0.075;   // 관절 쪽 겹침 플랩 여유
    const box = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad];
    const c = document.createElement('canvas');
    c.width = Math.max(2, Math.round((box[2] - box[0]) * W));
    c.height = Math.max(2, Math.round((box[3] - box[1]) * H));
    const g = c.getContext('2d');
    g.save();
    g.translate(-box[0] * W, -box[1] * H);
    polyPath(g, poly, W, H, name.startsWith('armF') ? 1.12 : 1.24); g.clip();  // 부위를 넓혀 잡아 회전해도 틈이 안 벌어짐
    g.drawImage(im, 0, 0);
    g.restore();
    if (!name.startsWith('armF')) {  // 무기 잔상이 다리/머리 부위에 겹치지 않게 제외
      g.save();
      g.translate(-box[0] * W, -box[1] * H);
      g.globalCompositeOperation = 'destination-out';
      rig.parts.filter(([n]) => n.startsWith('armF')).forEach(([, wp]) => { polyPath(g, wp, W, H, 0.62); g.fill(); });
      g.restore();
      if (name.startsWith('leg')) {  // 무기에 가려 잘린 다리 중간을 갑옷 그림자로 메움
        g.save();
        g.translate(-box[0] * W, -box[1] * H);
        polyPath(g, poly, W, H, 0.45); g.clip();
        g.fillStyle = 'rgba(36,31,48,.35)';
        rig.parts.filter(([n]) => n.startsWith('armF')).forEach(([, wp]) => { polyPath(g, wp, W, H, 1.08); g.fill(); });
        g.restore();
      }
    }
    // 가장자리 페더링: 잘린 단면이 선으로 보이지 않게 알파를 부드럽게
    try {
      const m = document.createElement('canvas'); m.width = c.width; m.height = c.height;
      const mg = m.getContext('2d');
      mg.translate(-box[0] * W, -box[1] * H);
      mg.filter = `blur(${Math.max(5, H * 0.030)}px)`;
      mg.fillStyle = '#fff';
      polyPath(mg, poly, W, H, name.startsWith('armF') ? 1.10 : 1.20); mg.fill();
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(m, 0, 0);
      g.globalCompositeOperation = 'source-over';
    } catch (e) {}
    return { name, box, piv, z, canvas: c };
  }).sort((a, b) => a.z - b.z);
  // 관절 볼 패치: 어깨/골반/목 피벗에 원형 조각을 깔아 부위가 돌아도 이음새가 벌어지지 않음
  const joints = rig.parts.filter(([name]) => !name.startsWith('wing')).map(([name, poly, piv, z]) => {
    const R = H * (name === 'head' ? 0.110 : 0.140);
    const c = document.createElement('canvas'); c.width = c.height = Math.ceil(R * 2);
    const g = c.getContext('2d');
    g.beginPath(); g.arc(R, R, R, 0, 7); g.clip();
    g.drawImage(im, piv[0] * W - R, piv[1] * H - R, R * 2, R * 2, 0, 0, R * 2, R * 2);
    try { // 가장자리 페더
      const m = document.createElement('canvas'); m.width = m.height = c.width;
      const mg = m.getContext('2d'); mg.filter = `blur(${Math.max(3, H * 0.014)}px)`; mg.fillStyle = '#fff';
      mg.beginPath(); mg.arc(R, R, R * 0.92, 0, 7); mg.fill();
      g.globalCompositeOperation = 'destination-in'; g.drawImage(m, 0, 0); g.globalCompositeOperation = 'source-over';
    } catch (e) {}
    const rx = R / W, ry = R / H;
    return { name: name + 'Joint', part: name, box: [piv[0] - rx, piv[1] - ry, piv[0] + rx, piv[1] + ry], piv, z, canvas: c };
  });
  rigCache[cacheKey] = { src: rawIm, face: rig.face, base, parts, joints, aspect: W / H, full: im };
  return rigCache[cacheKey];
}
/* 키프레임 보간: kf(u, [[0,v],[.35,v],[.6,v],[1,v]]) */
function kf(u, keys) {
  if (u <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (u <= keys[i][0]) {
      const [t0, v0] = keys[i - 1], [t1, v1] = keys[i];
      let s = (u - t0) / Math.max(0.0001, t1 - t0); s = s * s * (3 - 2 * s);
      return v0 + (v1 - v0) * s;
    }
  }
  return keys[keys.length - 1][1];
}
function basePose(ent) {
  return { yaw: ent && ent.yaw !== undefined ? ent.yaw : undefined, turnAmt: ent ? (ent.turnAmt || 0) : 0,
    turnSign: ent ? (ent.turnSign || 1) : 1, turnPhase: ent ? (ent.turnPhase ?? 1) : 1,
    bob: 0, lean: 0, head: 0, armF: 0, armB: 0, legF: 0, legB: 0,
    armFx: 0, armBx: 0, armFy: 0, legFy: 1, legBy: 1, lunge: 0, jump: 0,
    squashX: 1, squashY: 1, spin: 1, wing: 0, tail: 0, rot: 0, glow: 0, glowColor: '#ffe98a', legFdy: 0, legBdy: 0,
    limbA: 0, limbB: 0, limbC: 0, limbD: 0, flashK: 0 };
}
/* 걷기/대기 공통: 팔다리 교차 스윙 + 호흡 */
function walkPose(p, ent, robe) {
  const blend = ent.moveBlend || 0, ph = (ent.walkT || 0) * 1.4, seed = ent.seed || 0;
  const sw = Math.sin(ph), amp = robe ? 0.32 : 0.70;
  p.legF = -sw * amp * blend;
  p.legB = sw * amp * blend;
  p.legFy = 1 - 0.20 * Math.max(0, Math.cos(ph)) * blend;   // 무릎 굽힘
  p.legBy = 1 - 0.20 * Math.max(0, -Math.cos(ph)) * blend;
  p.legFdy = -Math.max(0, Math.cos(ph)) * 11 * blend;        // 발 들어올리기
  p.legBdy = -Math.max(0, -Math.cos(ph)) * 11 * blend;
  p.armF = -sw * 0.42 * blend + Math.sin(G.time * 2.2 + seed) * 0.035;
  p.armB = sw * 0.54 * blend - Math.sin(G.time * 2.2 + seed) * 0.035;
  p.bob = -Math.abs(Math.cos(ph)) * 8 * blend + Math.sin(G.time * 2.4 + seed) * 1.6 * (1 - blend);
  const turn = ent.turnAmt || 0;   // 뒤도는 중 피벗 스텝: 한 발 들고 몸통 비틀기
  if (turn > 0.05) { // 피벗 스텝: 앞발 들고, 어깨 카운터 로테이션, 고개가 먼저 새 방향을 봄
    p.legFdy -= turn * 16; p.legF -= turn * 0.62; p.legB += turn * 0.46;
    p.armF += turn * 0.58; p.armB -= turn * 0.58; p.bob += turn * 3.5; p.lean += turn * 0.08;
    p.head += turn * 0.30; }
  p.lean = 0.13 * blend + Math.sin(ph * 2) * 0.035 * blend;
  p.head = -p.lean * 0.7 + Math.sin(G.time * 1.7 + seed) * 0.03;
  return p;
}
/* 영웅 포즈: 직업별 실제 무기 동작
   회전 부호: armF 양수 = 무기 끝이 위/앞으로 들림(검), 음수 = 수직 무기를 앞으로 눕힘(창/지팡이)
   - 검사: 베기 (머리 위로 들어 올려 내려베기 / 올려베기 / 점프 내려찍기)
   - 창술사: 찌르기 (창끝을 앞에 두고 당겼다 찔러넣기), 회전 창격만 풍차 회전
   - 마법사/힐러: 시전 (지팡이를 휘두르지 않고 들어 올리고/앞으로 내밀어 마법구 발사)
   - 거너: 사격 (조준 유지 + 반동) */
const READY_POSE = { sword: 0.68, spear: -1.18, staff: -0.22, mace: -0.18, gun: -0.02, glove: 0.52 };
function heroPose(jobId, ent) {
  const robe = jobId === 'mage' || jobId === 'healer';
  const p = walkPose(basePose(ent), ent, robe);
  const weapon = (JOBS.find(j => j.id === jobId) || {}).weapon || 'sword';
  const ready = READY_POSE[weapon] ?? 0;
  if (ent.dead) { const d = clamp((ent.deathT || 0) / 0.6, 0, 1); p.rot = -1.35 * d; p.bob = 4 * d; return p; }
  if (ent.hurtT > 0) { const k = ent.hurtT / 0.25; p.lean -= 0.24 * k; p.head -= 0.2 * k; p.armB += 0.5 * k; }
  const a = ent.anim;
  if (ent.dashT > 0 && (!a || a.kind !== 'skill')) {
    // 대시: 무기는 몸 뒤/앞으로 눕혀 속도감, 지팡이/총은 세운 채 이동
    p.lean += 0.5; p.legF = -0.7; p.legB = 0.55; p.bob -= 3; p.armB -= 0.6;
    p.armF = weapon === 'sword' ? 0.18 : weapon === 'spear' ? -1.32 : ready;
    return p;
  }
  if (!a) {
    // 기본 자세: 칼은 가슴 높이 가드(끝이 앞을 향함), 창은 창끝 전방, 지팡이는 세워 들고, 총은 조준
    const steady = weapon === 'gun' || weapon === 'staff' || weapon === 'mace' ? 0.15 : 0.35;
    p.armF = ready + p.armF * steady;
    p.armFy = weapon === 'sword' ? 4 : weapon === 'spear' ? 6 : 2;
    p.lean += 0.05;
    return p;
  }
  const u = clamp(1 - a.t / a.dur, 0, 1);
  if (a.kind === 'skill') {
    if (a.fx) {   // 1.5단계 전용 스킬 포즈 시트와 함께 쓰는 미세 이동만 (큰 동작은 프레임에 있음)
      const u2 = clamp(1 - a.t / a.dur, 0, 1);
      if (a.fx === 'holyStrike') p.lunge = kf(u2, [[0, 0], [0.2, 30], [0.62, 54], [1, 16]]);
      else if (a.fx === 'thrustCombo') p.lunge = 8 + Math.sin(u2 * Math.PI) * 12;
      else if (a.fx === 'swordQuake' || a.fx === 'frostPrison' || a.fx === 'holyJudgment') p.lunge = Math.sin(u2 * Math.PI) * 6;
      else if (a.fx === 'moonRift' || a.fx === 'swordStorm' || a.fx === 'spearRain' || a.fx === 'meteor' || a.fx === 'bomb' || a.fx === 'healBloom') { p.bob -= Math.sin(u2 * Math.PI) * 4; p.glow = Math.sin(u2 * Math.PI); }
      else if (a.fx === 'railPierce') p.lunge = kf(u2, [[0, 0], [0.15, -8], [0.4, 6], [1, 0]]);
      else if (a.fx === 'galeCombo') p.lunge = 10 + Math.sin(u2 * Math.PI) * 16;
      else if (a.fx === 'crushQuake') p.lunge = Math.sin(u2 * Math.PI) * 8;
      else if (a.fx === 'lotusFist') { p.bob -= Math.sin(u2 * Math.PI) * 5; p.glow = Math.sin(u2 * Math.PI); }
      if (a.color) p.glowColor = a.color;
      return p;
    }
    switch (a.skillType) {
      case 'melee': // 월광검: 머리 위로 들어 올려 크게 내려베기
        p.armF = kf(u, [[0,ready],[.35,2.55],[.58,0.12],[1,ready]]); p.armFy = 6;
        p.lean = kf(u, [[0,0],[.35,-0.16],[.58,0.34],[1,0]]);
        p.lunge = kf(u, [[0,0],[.35,-12],[.58,44],[1,0]]); p.jump = Math.sin(u*Math.PI)*12;
        p.legF = -0.5; p.legB = 0.45; p.head = p.lean * 0.4; break;
      case 'thrust': { // 연속 찌르기: 창끝 전방 고정, 당겼다 찔러넣기 반복
        const cyc = (u * 6) % 1;
        p.armFx = kf(cyc, [[0,-24],[.42,56],[.62,56],[1,-24]]);
        p.armF = -1.24 + Math.sin(u * Math.PI * 12) * 0.05; p.armFy = 6;
        p.lean = 0.32; p.lunge = 16 + kf(cyc, [[0,0],[.42,20],[1,0]]);
        p.legF = -0.55; p.legB = 0.5; p.armB = 0.55; break; }
      case 'barrage': { // 천검난무: 캐릭터 중심 360도 회전(3바퀴) 무쌍류 필살기
        const baseYaw = ent.dir >= 0 ? 0 : Math.PI;
        p.yaw = baseYaw + (ent.dir >= 0 ? 1 : -1) * u * Math.PI * 2 * 3;  // 몸 전체가 세 바퀴 돈다
        p.turnAmt = Math.abs(Math.sin(p.yaw)); p.turnSign = ent.dir >= 0 ? 1 : -1;
        p.armF = 0.12; p.armFy = 6;                 // 검을 수평으로 뻗은 채 회전
        p.armB = -0.9 + Math.sin(u * Math.PI * 6) * 0.35;
        p.lean = 0.22; p.lunge = 0;
        p.jump = Math.sin(u * Math.PI) * 16;        // 살짝 떠서 회전
        p.legF = -0.65; p.legB = 0.6; p.glow = 1; break; }
      case 'dash': // 돌진 베기: 들어 올렸다가 지나가며 베는 자세 유지
        p.lean = kf(u, [[0,0],[.25,0.55],[.75,0.55],[1,0]]);
        p.armF = kf(u, [[0,ready],[.25,2.15],[.45,0.30],[.8,0.30],[1,ready]]); p.armFy = 6;
        p.legF = -0.8; p.legB = 0.65; break;
      case 'aoe':
        if (weapon === 'spear') { // 회전 창격: 창을 수평으로 풍차처럼 회전
          p.armF = -1.30 - u * Math.PI * 2; p.armFy = 8; // 캐릭터 자세도 360도 한 바퀴
          p.lean = 0.18; p.jump = Math.sin(u * Math.PI) * 14;
          p.legF = -0.6; p.legB = 0.55; p.armB = Math.sin(u * Math.PI * 2) * 0.8;
        } else { // 빙결 폭발/신성 폭발: 시전 — 지팡이를 들어 올렸다 앞으로 내밀어 방출 (휘두르지 않음)
          p.armF = kf(u, [[0,ready],[.35,0.30],[.55,-0.85],[.82,-0.85],[1,ready]]);
          p.armFx = kf(u, [[0,0],[.35,-8],[.55,34],[.82,34],[1,0]]); p.armFy = 6;
          p.armB = kf(u, [[0,0],[.35,1.5],[.6,0.7],[1,0]]);
          p.head = kf(u, [[0,0],[.35,-0.28],[.6,0.08],[1,0]]);
          p.lean = kf(u, [[0,0],[.35,-0.10],[.6,0.20],[1,0]]);
          p.bob -= Math.sin(u * Math.PI) * 8; p.glow = Math.sin(u * Math.PI);
        }
        break;
      case 'rain':
        if (weapon === 'gun') { // 융단 폭격: 총구를 하늘로 조준해 사격 + 반동
          const kick = Math.max(0, Math.sin(u * Math.PI * 10)) * (u > 0.25 && u < 0.85 ? 1 : 0);
          p.armF = kf(u, [[0,ready],[.25,-0.68],[.85,-0.68],[1,ready]]) + kick * 0.08;
          p.armFx = -10 * kick; p.lean = -0.14; p.legF = -0.4; p.legB = 0.38; p.armB = -0.5;
        } else { // 창의 비/메테오: 무기를 하늘로 치켜들고 소환 시전 유지
          p.armF = kf(u, [[0,ready],[.3,0.32],[.78,0.32],[1,ready]]); p.armFy = 8;
          p.armB = kf(u, [[0,0],[.3,1.7],[.78,1.7],[1,0]]);
          p.head = kf(u, [[0,0],[.3,-0.35],[.78,-0.35],[1,0]]);
          p.lean = kf(u, [[0,0],[.3,-0.12],[.78,-0.05],[1,0]]);
          p.bob -= Math.sin(u * Math.PI) * 10; p.glow = Math.sin(u * Math.PI);
        }
        break;
      case 'heal': case 'buff': // 치유/축복: 둔기를 높이 들어 올리고 유지하는 시전
        p.armF = kf(u, [[0,ready],[.35,0.34],[.78,0.34],[1,ready]]); p.armFy = 8;
        p.armB = kf(u, [[0,0],[.35,1.9],[.78,1.9],[1,0]]);
        p.head = -0.30 * Math.sin(u * Math.PI);
        p.bob -= Math.sin(u * Math.PI) * 10; p.glow = Math.sin(u * Math.PI); break;
      case 'projectile':
        if (weapon === 'gun') { // 관통탄/산탄: 조준 사격 + 반동
          const kick = kf(u, [[0,0],[.18,1],[.5,0.25],[1,0]]);
          p.armF = -0.04 + kick * 0.10; p.armFx = -16 * kick; p.armBx = -10 * kick;
          p.lean = -0.12 * kick + 0.06; p.head = -0.06 * kick;
          p.legF = -0.45; p.legB = 0.42; p.armB = -0.35;
        } else { // 화염구: 지팡이 끝에 기를 모아 앞으로 내밀어 발사 (시전)
          p.armF = kf(u, [[0,ready],[.4,-0.02],[.58,-0.62],[1,ready]]);
          p.armFx = kf(u, [[0,0],[.4,-14],[.58,38],[1,0]]); p.armFy = 6;
          p.armB = kf(u, [[0,0],[.4,0.9],[.58,0.3],[1,0]]);
          p.lean = kf(u, [[0,0],[.4,-0.10],[.58,0.24],[1,0]]);
          p.glow = u < 0.45 ? u / 0.45 : Math.max(0, 1 - (u - 0.45) * 3);
        }
        break;
    }
    if (a.color) p.glowColor = a.color;
    return p;
  }
  /* 기본 공격 (직업별 실제 무기 동작) */
  const step = a.step || 0;
  if (weapon === 'sword') {
    if (step === 0) {           // 1타 휘두르기: 옆으로 크게 쓸기
      p.armF = kf(u, [[0,ready],[.35,1.9],[.60,-0.35],[1,ready]]); p.armFy = 6;
      p.lean = kf(u, [[0,0],[.35,-0.16],[.60,0.26],[1,0]]);
      p.lunge = kf(u, [[0,0],[.35,-8],[.60,18],[1,0]]);
      p.bob -= Math.sin(u * Math.PI) * 3;
    } else if (step === 1) {    // 2타 베기: 머리 위에서 아래로 내려치기
      p.armF = kf(u, [[0,ready],[.38,2.50],[.62,0.10],[1,ready]]); p.armFy = 6;
      p.lean = kf(u, [[0,0],[.38,-0.13],[.62,0.30],[1,0]]);
      p.lunge = kf(u, [[0,0],[.38,-6],[.62,20],[1,0]]);
    } else {                    // 3타 베기 마무리: 점프 내려찍기
      p.armF = kf(u, [[0,ready],[.34,2.70],[.60,-0.02],[1,ready]]); p.armFy = 6;
      p.armB = kf(u, [[0,0],[.34,1.6],[.6,-0.6],[1,0]]);
      p.lean = kf(u, [[0,0],[.34,-0.18],[.6,0.38],[1,0]]);
      p.jump = Math.sin(clamp(u / 0.62, 0, 1) * Math.PI) * 24;
      p.lunge = kf(u, [[0,0],[.6,32],[1,0]]);
    }
    p.legF = -0.5; p.legB = 0.45; p.head = p.lean * 0.4;
  } else if (weapon === 'spear') {
    if (step === 2) {           // 3타 강한 찌르기: 크게 당겼다 깊이 찔러넣기
      p.armFx = kf(u, [[0,0],[.36,-30],[.55,66],[.74,66],[1,0]]);
      p.armF = kf(u, [[0,ready],[.36,-1.05],[.55,-1.34],[1,ready]]); p.armFy = 6;
      p.armB = 0.6;
      p.lean = kf(u, [[0,0],[.36,-0.12],[.55,0.40],[1,0]]);
      p.lunge = kf(u, [[0,0],[.36,-6],[.55,28],[1,0]]);
    } else {                    // 찌르기: 당겼다 창끝으로 찔러넣기
      p.armFx = kf(u, [[0,0],[.36,-24],[.55,54],[.72,54],[1,0]]);
      p.armF = kf(u, [[0,ready],[.36,-1.10],[.55,-1.30],[1,ready]]); p.armFy = 6;
      p.lean = kf(u, [[0,0],[.36,-0.08],[.55,0.32],[1,0]]);
      p.lunge = kf(u, [[0,0],[.55,16],[1,0]]);
      p.armB = 0.55;
    }
    p.legF = -0.55; p.legB = 0.5;
  } else if (weapon === 'gun') { // 사격: 조준 유지 + 반동만
    const kick = kf(u, [[0,0],[.16,1],[1,0]]);
    p.armF = -0.03 + kick * 0.09; p.armB = -0.30;
    p.armFx = -13 * kick; p.armBx = -9 * kick;
    p.lean = 0.05 - 0.10 * kick; p.head = -0.06 * kick;
    p.legF = -0.4; p.legB = 0.36;
  } else {                        // 마법사/힐러 기본공격: 시전해 마법구 발사 (휘두르지 않음)
    p.armF = kf(u, [[0,ready],[.42,-0.02],[.62,-0.60],[1,ready]]);
    p.armFx = kf(u, [[0,0],[.42,-12],[.62,36],[1,0]]); p.armFy = 6;
    p.armB = kf(u, [[0,0],[.42,0.85],[.62,0.25],[1,0]]);
    p.lean = kf(u, [[0,0],[.42,-0.09],[.62,0.22],[1,0]]);
    p.head = -0.12 * Math.sin(u * Math.PI);
    p.legF = -0.35; p.legB = 0.32;
    p.glow = u < 0.5 ? u * 2 : Math.max(0, 1 - (u - 0.5) * 2.4);
    p.glowColor = weapon === 'staff' ? '#c77aff' : '#ffe98a';
  }
  return p;
}
/* 적 포즈: 몬스터 15종 전용 애니메이션 (2단계)
   - idle(제자리 호흡·부유·바운스) → walk(종별 보행) → windup(예고) → atkAnim(돌진/내려치기/시전)
   - 피격: hurtT(뒤로 젖힘) + flash(흰 실루엣은 drawRig3D) + kbx 넉백(update)
   - 사망: 종별 쓰러짐/비산/용해/퍼짐 + 페이드 + 파편(monsterDeathFx)
   - 보스·중간보스: 같은 리그 모션을 크게 + 돌진·점프 슬램·탄막 시전 상태 공통 적용 */
function enemyDeathPose(e, p, type, seed) {
  const d = clamp((e.deathT || 0) / 0.6, 0, 1);
  switch (type) {
    case 'slime': { const k = Math.min(1, d * 1.9); p.squashY = 1 - 0.55 * k; p.squashX = 1 + 0.42 * k;
      p.bob = 3 * Math.sin(Math.min(1, d * 2.2) * Math.PI * 2); break; }
    case 'bat': case 'harpy': case 'demonimp':
      p.rot = -1.7 * d * d; p.bob = 8 * d + 26 * d * d; p.wing = 0.45 * (1 - d); p.squashY = 1 - 0.18 * d; break;
    case 'wraith':
      p.bob = -2 - 20 * d; p.squashY = 1 - 0.28 * d; p.squashX = 1 - 0.12 * d; p.rot = -0.25 * d;
      p.lean = Math.sin(G.time * 6 + seed) * 0.08 * (1 - d); break;
    case 'brute': case 'treant': case 'crystalgolem': case 'yeti': {
      const e2 = d * d; p.rot = -1.42 * e2; p.bob = 6 * d; p.squashY = 1 - 0.30 * d; p.squashX = 1 + 0.10 * d;
      p.armF = 0.5 - 0.5 * d; p.head = 0.18 * d; break; }
    case 'wolf':
      p.rot = -1.5 * d; p.bob = 5 * d; p.squashY = 1 - 0.22 * d; p.tail = 0.4 * (1 - d); p.head = 0.25 * d; break;
    case 'octopus':
      p.squashY = 1 - 0.42 * d; p.squashX = 1 + 0.30 * d; p.bob = 4 * d;
      p.limbA = -0.5 * d; p.limbB = -0.35 * d; p.limbC = 0.15 * d; p.limbD = 0.4 * d; p.armB = 0.45 * d; p.armF = -0.4 * d;
      p.head = 0.2 * d; break;
    default:   // 인간형: 뒤로 쓰러지며 회전
      p.rot = -1.4 * d; p.bob = 6 * d; p.squashY = 1 - 0.25 * d; p.armF = 0.4 - 0.5 * d; p.head = 0.2 * d;
  }
  return p;
}
function enemyPose(e) {
  const p = basePose(e);
  const seed = e.seed || 0, t = G.time;
  const type = e.type === 'boss' ? 'brute' : e.type;
  const mv = e.moveBlend || 0, idle = 1 - mv;
  const atkU = e.atkAnim > 0 ? clamp(1 - e.atkAnim / 0.3, 0, 1) : -1;
  const windU = e.windup > 0 ? clamp(1 - e.windup / (e.windupDur || 0.34), 0, 1) : -1;
  const hurtK = e.hurtT > 0 ? clamp(e.hurtT / 0.22, 0, 1) : 0;
  const boss = !!(e.boss || e.midboss);
  if (e.flash > 0) p.flashK = clamp(e.flash / 0.12, 0, 1);
  if (e.hp <= 0) return enemyDeathPose(e, p, type, seed);
  const walkT = e.walkT || 0;
  switch (type) {
    case 'slime': {                    // 젤리: 대기 출렁임 → 콩콩 바운스 → 납작 예고 → 길게 튀는 돌진
      const hop = Math.abs(Math.sin(walkT * 1.5 + seed));
      p.squashY = 1 - 0.24 * (1 - hop) * (0.4 + mv) + 0.10 * hop * mv;
      p.squashX = clamp(1 + (1 - p.squashY) * 0.9, 0.82, 1.28);
      p.bob = -hop * 20 * mv + Math.sin(t * 2.7 + seed) * 2.2 * idle;
      p.lean = 0.16 * mv + Math.sin(t * 1.9 + seed) * 0.05 * idle;
      if (windU >= 0) { const w = windU; p.squashY -= 0.22 * w; p.squashX += 0.22 * w; p.lean -= 0.12 * w; }
      else if (atkU >= 0) { const s = Math.sin(atkU * Math.PI); p.lunge = s * 34; p.squashX *= 1 + 0.16 * s; p.squashY *= 1 + 0.12 * s; p.jump = s * 10; }
      break; }
    case 'goblin': {                   // 고블린: 깡충 발놀림 + 단검 들어 내려찍기
      walkPose(p, e, false);
      p.armF = 0.42 + p.armF * 0.35; p.armB = -0.12 + p.armB * 0.5;
      p.bob += Math.sin(t * 3.2 + seed) * 1.8 * idle;
      p.head += Math.sin(t * 2.4 + seed * 1.7) * 0.05 * idle;
      p.lean += Math.sin(t * 2.8 + seed) * 0.03 * idle;
      if (windU >= 0) { const w = windU; p.armF = 0.42 + 1.9 * w; p.lean -= 0.22 * w; p.lunge = -10 * w; p.legF = -0.45 * w; p.legB = 0.4 * w; p.head -= 0.14 * w; }
      else if (atkU >= 0) { const s = atkU; p.armF = kf(s, [[0,2.32],[.42,0.02],[1,0.42]]); p.armFy = 4; p.lean = kf(s, [[0,-0.22],[.42,0.36],[1,0]]); p.lunge = kf(s, [[0,-10],[.42,26],[1,0]]); p.legF = -0.55; p.legB = 0.5; p.jump = Math.sin(s * Math.PI) * 6; }
      break; }
    case 'skeleton': {                 // 해골: 뼈 딸그락 대기 + 검 휘두르기
      walkPose(p, e, false);
      p.armF = 0.58 + p.armF * 0.3; p.armFy = 4;
      p.head += Math.sin(t * 4.2 + seed) * 0.06 * idle;
      p.armB += Math.sin(t * 3.6 + seed) * 0.08 * idle;
      p.bob += Math.sin(t * 2.9 + seed) * 1.2 * idle;
      if (windU >= 0) { const w = windU; p.armF = 0.58 + 1.85 * w; p.lean -= 0.2 * w; p.lunge = -9 * w; p.legF = -0.45 * w; p.legB = 0.4 * w; p.head -= 0.12 * w; }
      else if (atkU >= 0) { const s = atkU; p.armF = kf(s, [[0,2.43],[.42,0.08],[1,0.58]]); p.armFy = 6; p.lean = kf(s, [[0,-0.2],[.42,0.34],[1,0]]); p.lunge = kf(s, [[0,-9],[.42,24],[1,0]]); p.legF = -0.55; p.legB = 0.5; }
      break; }
    case 'brute': {                    // 투사·보스: 거대한 어깨 숨쉬기 + 몽둥이 내려찍기 (보스는 진폭 확대)
      walkPose(p, e, false);
      const amp = boss ? 1.35 : 1;
      p.armF = 0.58 + p.armF * 0.22; p.armFy = 2; p.armB = -0.10 + p.armB * 0.4;
      const br = Math.sin(t * (boss ? 1.6 : 1.9) + seed);
      p.bob += br * 2.6 * idle * amp;
      p.lean += br * 0.035 * idle;
      p.armF += br * 0.06 * idle * amp; p.armB -= br * 0.08 * idle * amp;
      p.head += -br * 0.04 * idle;
      if (windU >= 0) { const w = kf(windU, [[0,0],[.55,1],[1,1]]);
        p.armF = 0.58 + 2.05 * w * amp; p.lean -= 0.26 * w; p.lunge = -12 * w; p.legF = -0.5 * w; p.legB = 0.45 * w; p.head -= 0.15 * w;
        p.bob += Math.sin(t * 46 + seed) * 1.6 * w; p.squashY *= 1 + 0.05 * w; }
      else if (atkU >= 0) { p.armF = kf(atkU, [[0,2.63],[.40,0.02],[1,0.58]]); p.armFy = 4;
        p.lean = kf(atkU, [[0,-0.26],[.40,0.42],[1,0]]); p.lunge = kf(atkU, [[0,-12],[.40,32],[1,0]]);
        p.legF = -0.6; p.legB = 0.55; p.jump = Math.sin(atkU * Math.PI) * 4;
        p.squashY *= kf(atkU, [[0,1.04],[.4,0.94],[1,1]]); }
      break; }
    case 'wolf': {                     // 늑대: 네발 트로트 + 꼬리 → 웅크렸다 도약 물기
      const ph = walkT * 1.7;
      p.legF = -Math.sin(ph) * 0.62 * mv; p.legB = Math.sin(ph) * 0.62 * mv;
      p.legFy = 1 - 0.16 * Math.max(0, Math.cos(ph)) * mv; p.legBy = 1 - 0.16 * Math.max(0, -Math.cos(ph)) * mv;
      p.legFdy = -Math.max(0, Math.cos(ph)) * 8 * mv; p.legBdy = -Math.max(0, -Math.cos(ph)) * 8 * mv;
      p.tail = Math.sin(t * 5 + seed) * 0.4;
      p.head = Math.sin(ph * 2 + 0.4) * 0.08 * mv + Math.sin(t * 2.3 + seed) * 0.05;
      p.bob = -Math.abs(Math.cos(ph)) * 6 * mv + Math.sin(t * 2.6 + seed) * 1.6 * idle;
      p.lean = 0.05 * mv + Math.sin(t * 1.8 + seed) * 0.02 * idle;
      if (windU >= 0) { const w = windU; p.lean -= 0.2 * w; p.head -= 0.28 * w; p.bob += 5 * w; p.legF = -0.5 * w; p.legB = 0.4 * w; p.squashY *= 1 - 0.08 * w; }
      else if (atkU >= 0) { const s = Math.sin(atkU * Math.PI); p.lunge = s * 54; p.jump = s * 22; p.head += 0.45 * s; p.lean += 0.24 * s; p.legF = -0.8 * s; p.legB = 0.7 * s; }
      break; }
    case 'bat': {                      // 박쥐: 제자리 맴돌기 날갯짓 → 뒤로 젖혔다 급강하
      p.wing = Math.sin(t * 14 + seed * 3) * 0.8;
      p.bob = Math.sin(t * 6.5 + seed) * 5;
      p.lean = 0.10 * mv + Math.sin(t * 2.2 + seed) * 0.04;
      p.head = Math.sin(t * 3 + seed) * 0.05;
      if (windU >= 0) { p.lean -= 0.32 * windU; p.wing = 0.5 + 0.35 * Math.sin(t * 26 + seed * 3); p.bob -= 4 * windU; }
      else if (atkU >= 0) { const s = Math.sin(atkU * Math.PI); p.lunge = s * 44; p.lean += 0.5 * s; p.wing = -0.2 + 0.55 * Math.sin(t * 32 + seed); p.jump = 8 * s; }
      break; }
    case 'cultist': case 'wraith': {   // 술사/망령: 로브 흔들림·부유 + 지팡이 빛 응집 → 방출
      walkPose(p, e, true);
      p.armF = -0.20 + p.armF * 0.3; p.armFy = 4;
      if (type === 'wraith') { p.bob += Math.sin(t * 2.4 + seed) * 4 - 6 * (0.5 + 0.5 * idle); p.lean += Math.sin(t * 1.7 + seed) * 0.06; p.squashY *= 1 + Math.sin(t * 2.4 + seed) * 0.02; }
      else { p.bob += Math.sin(t * 2.1 + seed) * 1.8 * idle; p.lean += Math.sin(t * 1.8 + seed) * 0.03 * idle; }
      if (windU >= 0) { const w = windU; p.armF = -0.2 - 0.8 * w; p.glow = w * 0.9; p.glowColor = '#c77aff';
        p.armB = 0.3 * w; p.head -= 0.12 * w; p.lean -= 0.06 * w; p.bob += Math.sin(t * 30 + seed) * 0.8 * w; }
      else if (atkU >= 0) { const s = atkU; p.armF = kf(s, [[0,-1.0],[.4,-0.85],[1,-0.2]]); p.glow = Math.max(0, 1 - s * 2.2); p.glowColor = '#c77aff';
        p.lean = kf(s, [[0,-0.06],[.4,0.12],[1,0]]); p.armB = kf(s, [[0,0],[.4,0.6],[1,0]]); }
      break; }
    case 'treant': {                   // 고목: 바람에 흔들리는 나뭇가지 팔 + 느린 뿌리 걸음 → 가지 내려치기
      const sway = Math.sin(t * 1.15 + seed), ph = walkT * 1.0;
      p.lean = 0.06 * mv + sway * 0.045 * (0.5 + 0.5 * idle);
      p.head = -p.lean * 0.6 + Math.sin(t * 1.4 + seed * 1.3) * 0.05;
      p.armF = Math.sin(t * 1.25 + seed + 1.2) * 0.14 * (0.5 + 0.5 * idle) - Math.sin(ph) * 0.35 * mv;
      p.armB = Math.sin(t * 1.25 + seed + 2.4) * 0.12 * (0.5 + 0.5 * idle) + Math.sin(ph) * 0.30 * mv;
      p.tail = sway * 0.12;
      p.legF = -Math.sin(ph) * 0.34 * mv; p.legB = Math.sin(ph) * 0.34 * mv;
      p.legFy = 1 - 0.10 * Math.max(0, Math.cos(ph)) * mv; p.legBy = 1 - 0.10 * Math.max(0, -Math.cos(ph)) * mv;
      p.bob = -Math.abs(Math.cos(ph)) * 6 * mv + Math.sin(t * 2.0 + seed) * 1.8 * idle;
      p.squashY *= 1 + Math.sin(t * 2.0 + seed) * 0.018 * idle;
      if (windU >= 0) { const w = windU; p.armF = 0.15 + 1.5 * w; p.lean -= 0.2 * w; p.lunge = -10 * w; p.head -= 0.12 * w; p.bob += Math.sin(t * 36 + seed) * 1.2 * w; }
      else if (atkU >= 0) { const s = atkU; p.armF = kf(s, [[0,1.65],[.42,0.02],[1,0.15]]); p.armFy = 3;
        p.lean = kf(s, [[0,-0.2],[.42,0.36],[1,0]]); p.lunge = kf(s, [[0,-10],[.42,30],[1,0]]);
        p.legF = -0.5; p.legB = 0.46; p.head = kf(s, [[0,-0.12],[.42,0.18],[1,0]]); }
      break; }
    case 'crystalgolem': {             // 수정 골렘: 결정 공명 일렁임 + 거대 수정팔 강타
      const sway = Math.sin(t * 1.3 + seed), ph = walkT * 1.2;
      p.lean = 0.03 * mv + sway * 0.02;
      p.tail = Math.sin(t * 1.9 + seed * 1.4) * 0.10 + sway * 0.05;
      p.head = Math.sin(t * 1.6 + seed) * 0.04;
      p.armF = 0.50 + Math.sin(t * 1.5 + seed) * 0.06 * idle - Math.sin(ph) * 0.30 * mv;
      p.armB = -0.08 + Math.sin(t * 1.4 + seed + 1.5) * 0.10 * idle + Math.sin(ph) * 0.30 * mv;
      p.legF = -Math.sin(ph) * 0.42 * mv; p.legB = Math.sin(ph) * 0.42 * mv;
      p.bob = -Math.abs(Math.cos(ph)) * 7 * mv + Math.sin(t * 1.8 + seed) * 1.6 * idle;
      p.squashY *= 1 + Math.sin(t * 1.8 + seed) * 0.015;
      if (windU >= 0) { const w = windU; p.armF = 0.50 + 1.9 * w; p.lean -= 0.18 * w; p.lunge = -9 * w; p.head -= 0.10 * w; p.tail += 0.25 * w; p.glow = w * 0.6; p.glowColor = '#7ae0ff'; }
      else if (atkU >= 0) { const s = atkU; p.armF = kf(s, [[0,2.4],[.42,0.0],[1,0.50]]); p.armFy = 3;
        p.lean = kf(s, [[0,-0.18],[.42,0.34],[1,0]]); p.lunge = kf(s, [[0,-9],[.42,28],[1,0]]);
        p.legF = -0.55; p.legB = 0.5; p.glow = Math.max(0, 0.6 - s * 1.2); p.glowColor = '#7ae0ff'; }
      break; }
    case 'magmaimp': {                 // 마그마 임프: 불꼬리 휘저으며 깡충 달리기 → 화염 할퀴기
      const ph = walkT * 1.7, tick = Math.sin(t * 5.2 + seed);
      p.lean = 0.12 * mv + 0.10 + tick * 0.04;
      p.bob = -Math.abs(Math.sin(walkT * 1.6)) * 7 * mv + tick * 1.8 * idle;
      p.tail = Math.sin(t * 6.5 + seed) * 0.5;
      p.armF = -0.1 + Math.sin(t * 4 + seed) * 0.12 * idle - Math.sin(ph) * 0.5 * mv;
      p.armB = 0.2 + Math.sin(t * 4 + seed + 2) * 0.10 * idle + Math.sin(ph) * 0.5 * mv;
      p.head = Math.sin(t * 3.1 + seed) * 0.06;
      p.legF = -Math.sin(ph) * 0.7 * mv; p.legB = Math.sin(ph) * 0.7 * mv;
      p.legFdy = -Math.max(0, Math.cos(ph)) * 9 * mv; p.legBdy = -Math.max(0, -Math.cos(ph)) * 9 * mv;
      if (windU >= 0) { const w = windU; p.lean -= 0.22 * w; p.armF = -0.1 + 0.9 * w; p.legF = -0.5 * w; p.legB = 0.55 * w; p.bob += 4 * w; }
      else if (atkU >= 0) { const s = Math.sin(atkU * Math.PI); p.lunge = s * 44; p.armF = kf(atkU, [[0,-0.1],[.4,1.0],[1,-0.1]]); p.lean += 0.35 * s; p.jump = s * 12; }
      break; }
    case 'yeti': {                     // 예티: 서리 어깨 숨쉬기 + 양팔 내려찍기
      const ph = walkT * 1.05, br = Math.sin(t * 1.7 + seed);
      p.lean = 0.05 * mv + br * 0.03;
      p.bob = -Math.abs(Math.cos(ph)) * 8 * mv + br * 2.4 * idle;
      p.head = -p.lean * 0.4 + Math.sin(t * 2.2 + seed * 1.3) * 0.05;
      p.armF = 0.25 + br * 0.08 * idle - Math.sin(ph) * 0.4 * mv;
      p.armB = -0.1 + br * 0.10 * idle + Math.sin(ph) * 0.4 * mv;
      p.tail = Math.sin(t * 1.4 + seed) * 0.07;
      p.squashY *= 1 + br * 0.02 * idle;
      p.legF = -Math.sin(ph) * 0.42 * mv; p.legB = Math.sin(ph) * 0.42 * mv;
      p.legFdy = -Math.max(0, Math.cos(ph)) * 8 * mv; p.legBdy = -Math.max(0, -Math.cos(ph)) * 8 * mv;
      if (windU >= 0) { const w = windU; p.armF = 0.25 + 2.0 * w; p.armB = -0.1 - 1.6 * w; p.lean -= 0.2 * w; p.lunge = -10 * w; p.head -= 0.14 * w; p.glow = w * 0.5; p.glowColor = '#b8f2ff'; }
      else if (atkU >= 0) { const s = atkU; p.armF = kf(s, [[0,2.25],[.4,0.0],[1,0.25]]); p.armB = kf(s, [[0,-1.7],[.4,-0.2],[1,-0.1]]);
        p.lean = kf(s, [[0,-0.2],[.4,0.38],[1,0]]); p.lunge = kf(s, [[0,-10],[.4,30],[1,0]]); p.legF = -0.5; p.legB = 0.46; }
      break; }
    case 'mummy': {                    // 미라: 앞으로 뻗은 팔 + 너덜너덜 붕대 + 절뚝거리기
      const ph = walkT * 1.0;
      p.legF = -Math.sin(ph) * 0.44 * mv; p.legB = Math.sin(ph) * 0.44 * mv;
      p.legFy = 1 - 0.14 * Math.max(0, Math.cos(ph)) * mv; p.legBy = 1 - 0.14 * Math.max(0, -Math.cos(ph)) * mv;
      p.lean = 0.14 + 0.10 * mv + Math.sin(t * 1.5 + seed) * 0.05;
      p.armF = -0.75 + Math.sin(t * 1.8 + seed) * 0.10 + Math.sin(ph) * 0.12 * mv;
      p.armB = -0.55 + Math.sin(t * 1.8 + seed + 1.2) * 0.10 - Math.sin(ph) * 0.10 * mv;
      p.armFx = 10 + Math.sin(t * 1.8 + seed) * 3;
      p.head = Math.sin(t * 1.6 + seed * 1.3) * 0.08 - 0.05;
      p.tail = Math.sin(t * 1.3 + seed) * 0.22;
      p.bob = -Math.abs(Math.cos(ph)) * 6 * mv + Math.sin(t * 1.8 + seed) * 1.5 * idle;
      if (windU >= 0) { const w = windU; p.armF = -0.75 - 0.55 * w; p.armB = -0.55 - 0.5 * w; p.lean -= 0.2 * w; p.lunge = -8 * w; p.glow = w * 0.5; p.glowColor = '#d9b86a'; }
      else if (atkU >= 0) { const s = atkU; p.lean = kf(s, [[0,-0.06],[.4,0.32],[1,0.14]]); p.lunge = kf(s, [[0,-8],[.4,26],[1,0]]);
        p.armF = kf(s, [[0,-1.3],[.4,-0.85],[1,-0.75]]); p.armB = kf(s, [[0,-1.05],[.4,-0.65],[1,-0.55]]); }
      break; }
    case 'octopus': {                  // 문어: 촉수 6갈래 파도치기 + 외투 숨쉬기 → 촉수 휘몰아치기
      const ph = walkT * 1.35, wv = t * 2.4 + seed;
      p.limbA = Math.sin(wv) * 0.24 - Math.sin(ph) * 0.34 * mv;
      p.limbB = Math.sin(wv + 0.9) * 0.27 - Math.sin(ph + 0.8) * 0.36 * mv;
      p.limbC = Math.sin(wv + 1.8) * 0.24 + Math.sin(ph) * 0.30 * mv;
      p.limbD = Math.sin(wv + 2.7) * 0.27 + Math.sin(ph + 0.8) * 0.36 * mv;
      p.armB = Math.sin(wv + 3.6) * 0.30 + Math.sin(ph) * 0.34 * mv;
      p.armF = Math.sin(wv - 0.6) * 0.26 - Math.sin(ph) * 0.24 * mv;
      p.head = Math.sin(t * 1.6 + seed) * 0.08 - 0.02;
      p.bob = Math.sin(t * 2.0 + seed) * 2.6 - Math.abs(Math.cos(ph)) * 3 * mv;
      p.squashY = 1 + Math.sin(t * 2.0 + seed) * 0.03; p.squashX = 1 - Math.sin(t * 2.0 + seed) * 0.02;
      p.lean = Math.sin(t * 1.3 + seed) * 0.05 + 0.06 * mv;
      if (windU >= 0) { const w = windU; p.limbA -= 0.5 * w; p.limbB -= 0.45 * w; p.limbC -= 0.25 * w; p.limbD += 0.35 * w; p.armB += 0.4 * w; p.armF -= 0.4 * w;
        p.head -= 0.15 * w; p.bob -= 5 * w; p.squashY *= 1 + 0.05 * w; p.glow = w * 0.6; p.glowColor = '#2fc9b8'; }
      else if (atkU >= 0) { const s = Math.sin(atkU * Math.PI); p.lunge = s * 30; p.limbA += 0.55 * s; p.limbB += 0.5 * s; p.limbC += 0.3 * s; p.limbD -= 0.35 * s; p.armB -= 0.4 * s;
        p.head += 0.12 * s; p.squashY *= 1 - 0.06 * s; p.bob -= 4 * s; }
      break; }
    case 'harpy': {                    // 하피: 날갯짓 호버링 + 매달린 발톱 → 급강하 발톱 공격
      p.wing = Math.sin(t * 12 + seed * 3) * 0.7;
      p.bob = Math.sin(t * 5.5 + seed) * 6 - 4;
      p.lean = 0.10 + 0.06 * mv + Math.sin(t * 2.1 + seed) * 0.04;
      p.head = Math.sin(t * 3.2 + seed) * 0.06;
      p.legF = -0.25 + Math.sin(t * 5 + seed) * 0.15; p.legB = 0.2 - Math.sin(t * 5 + seed) * 0.15;
      p.armF = -0.15 + Math.sin(t * 4 + seed) * 0.12;
      if (windU >= 0) { const w = windU; p.lean -= 0.3 * w; p.wing = 0.55 + 0.3 * Math.sin(t * 26 + seed); p.bob -= 4 * w; p.legF = -0.5 * w; p.legB = 0.45 * w; }
      else if (atkU >= 0) { const s = Math.sin(atkU * Math.PI); p.lunge = s * 48; p.lean += 0.5 * s; p.wing = -0.15 + 0.5 * Math.sin(t * 32 + seed); p.legF = -0.65 * s; p.legB = 0.6 * s; }
      break; }
    case 'demonimp': {                 // 악마 임프: 박쥐날개 + 불꼬리 채찍질 → 할퀴기 강습
      p.wing = Math.sin(t * 13 + seed * 3) * 0.75;
      p.bob = Math.sin(t * 6 + seed) * 5 - 3;
      p.lean = 0.10 * mv + 0.08 + Math.sin(t * 2.4 + seed) * 0.05;
      p.tail = Math.sin(t * 5 + seed) * 0.55;
      p.head = Math.sin(t * 3.3 + seed) * 0.06;
      p.armF = -0.1 + Math.sin(t * 4.4 + seed) * 0.12;
      p.legF = -0.2 + Math.sin(t * 4 + seed) * 0.12; p.legB = 0.15 - Math.sin(t * 4 + seed) * 0.12;
      if (windU >= 0) { const w = windU; p.lean -= 0.3 * w; p.wing = 0.55 + 0.3 * Math.sin(t * 26 + seed); p.armF = -0.1 + 0.9 * w; p.tail += 0.3 * w; }
      else if (atkU >= 0) { const s = Math.sin(atkU * Math.PI); p.lunge = s * 46; p.lean += 0.5 * s; p.armF = kf(atkU, [[0,-0.1],[.4,1.0],[1,-0.1]]); p.wing = -0.15 + 0.5 * Math.sin(t * 32 + seed); }
      break; }
    default: {                         // 미정의 타입 폴백: 기존 인간형 모션
      walkPose(p, e, false);
      p.armF = 0.62 + p.armF * 0.3; p.armFy = 4;
      if (windU >= 0) { const w = windU; p.armF = 0.62 + 1.85 * w; p.lean -= 0.2 * w; p.lunge = -9 * w; p.legF = -0.45 * w; p.legB = 0.4 * w; p.head -= 0.12 * w; }
      else if (atkU >= 0) { const s = atkU; p.armF = kf(s, [[0,2.47],[.42,0.08],[1,0.62]]); p.armFy = 6; p.lean = kf(s, [[0,-0.2],[.42,0.34],[1,0]]); p.lunge = kf(s, [[0,-9],[.42,24],[1,0]]); p.legF = -0.55; p.legB = 0.5; }
    }
  }
  /* ── 보스·중간보스 전용 상태 (돌진 예고 / 돌진 / 점프 슬램 / 탄막 시전) ── */
  if (e.chargeTele > 0) { const w = 1 - e.chargeTele / 0.62;
    p.squashY *= 1 - 0.10 * w; p.squashX *= 1 + 0.06 * w;
    p.lean -= 0.20 * w; p.legF = -0.6; p.legB = 0.55; p.bob += Math.sin(t * 42 + seed) * 1.8;
    p.glow = w * 0.8; p.glowColor = '#ff5c3c'; }
  if (e.chargeT > 0) { p.lean += 0.5; p.legF = -0.85; p.legB = 0.7; p.bob -= 3; p.armF = 0.3; }
  if (e.castT > 0) { const u = 1 - e.castT / 0.55;
    p.armF = kf(u, [[0,-0.2],[.4,0.32],[.7,-0.75],[1,-0.2]]); p.armB = kf(u, [[0,0],[.4,1.4],[1,0]]);
    p.glow = Math.sin(u * Math.PI); p.glowColor = '#c77aff'; p.head = -0.25 * Math.sin(u * Math.PI); p.bob -= 3 * Math.sin(u * Math.PI); }
  if (e.jumpT > 0) { const u = 1 - e.jumpT / 0.7;
    p.jump = Math.sin(u * Math.PI) * 74;
    p.armF = kf(u, [[0,0.5],[.45,2.6],[.8,0.05],[1,0.5]]); p.armFy = 6;
    p.armB = kf(u, [[0,0],[.45,2.0],[.8,-0.7],[1,0]]);
    p.legF = -0.5; p.legB = 0.4; p.lean = kf(u, [[0,0],[.45,-0.15],[.8,0.35],[1,0]]);
    p.squashY *= 1 - 0.16 * Math.max(0, (u - 0.82) / 0.18);   // 착지 압축
  }
  /* ── 피격 리액션: 뒤로 젖히고 움찔 (흰 실루엣 플래시는 drawRig3D에서) ── */
  if (hurtK > 0) {
    p.lean -= 0.26 * hurtK; p.head -= 0.20 * hurtK;
    p.squashX *= 1 - 0.05 * hurtK; p.squashY *= 1 + 0.03 * hurtK;
    if (type !== 'slime') p.armF += 0.5 * hurtK;
  }
  return p;
}
/* 관절 각도 시간 스무딩: 프레임마다 각도가 튀어 부위가 끊겨 보이는 것을 막고
   팔로스루(잔동작)를 만든다. 공격 키프레임 자체는 이미 부드러워 약하게만 건다. */
function smoothEntPose(ent, p) {
  if (!ent || ent.dead) return p;
  const prev = ent._poseSm;
  if (!prev) { ent._poseSm = { ...p }; return p; }
  const f = ent.type ? 0.38 : 0.55;   // 몬스터는 관절 보간을 더 강하게 (프레임 튐 방지)
  for (const k of ['armF', 'armB', 'legF', 'legB', 'head', 'lean', 'bob', 'lunge', 'armFx', 'armBx', 'limbA', 'limbB', 'limbC', 'limbD', 'tail']) {
    if (typeof p[k] === 'number' && typeof prev[k] === 'number') p[k] = prev[k] + (p[k] - prev[k]) * f;
  }
  ent._poseSm = { ...p };
  return p;
}
const _heroPoseRaw = heroPose, _enemyPoseRaw = enemyPose;
heroPose = (jobId, ent) => smoothEntPose(ent, _heroPoseRaw(jobId, ent));
enemyPose = e => smoothEntPose(e, _enemyPoseRaw(e));

/* ================= 카툰 렌더링 3D 좌표 리그 =================
   디자인/컨셉은 처음 시안 그대로: 고퀄리티 스프라이트(시안 톤 캐릭터)를
   텍스처로 유지하고, 몸만 3D 좌표로 잡는다.
   - 부위(머리/몸통/양팔/양다리/무기/날개/꼬리)마다 3D 위치(x 전방, y 위, z 카메라 쪽)와
     관절 회전(스윙 Rz · 비틀림 Ry · 벌림 Rx)을 가진다.
   - 몸 전체 yaw 회전(뒤돌기) + 원근 투영 + 깊이 정렬(먼 부위부터 그리기).
   - 부위 두께를 z축으로 압출(extrude)해 옆/정면을 지날 때 종이처럼 접히지 않는다.
   - 카툰 렌더링: 굵은 외곽선 실루엣 + 셀 셰이딩(밝기 단계) + 림라이트.
   yaw 0=오른쪽 프로필, yaw PI=왼쪽 프로필, 중간값에서는 정면/후면을 지나며 돌아선다. */
const _toonCache = new WeakMap();
function toonVariants(src) {
  if (_toonCache.has(src)) return _toonCache.get(src);
  const W = src.width, H = src.height;
  // 셀 셰이딩 단계 (원본 색 유지, 채도/대비만 카툰답게 살짝 올림)
  const shades = [0.60, 0.78, 0.92, 1.05].map(b => {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.filter = `brightness(${b}) saturate(1.18) contrast(1.07)`;
    g.drawImage(src, 0, 0);
    return c;
  });
  // 외곽선: 실루엣을 패딩 캔버스에 여러 방향으로 찍어 굵힌다 (그릴 때 1회 드로우)
  const PAD = 5;
  const oc = document.createElement('canvas'); oc.width = W + PAD * 2; oc.height = H + PAD * 2;
  const og = oc.getContext('2d');
  const sil = document.createElement('canvas'); sil.width = W; sil.height = H;
  const sg = sil.getContext('2d');
  sg.drawImage(src, 0, 0);
  sg.globalCompositeOperation = 'source-in';
  sg.fillStyle = '#16102a'; sg.fillRect(0, 0, W, H);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    og.drawImage(sil, PAD + Math.cos(a) * 2.6, PAD + Math.sin(a) * 2.6);
  }
  og.drawImage(sil, PAD, PAD);
  // 2단계: 피격 순간 부위를 흰색으로 번쩍이는 플래시 실루엣 (원본 알파 모양 그대로)
  const fl = document.createElement('canvas'); fl.width = W; fl.height = H;
  const fg = fl.getContext('2d');
  fg.drawImage(src, 0, 0);
  fg.globalCompositeOperation = 'source-in';
  fg.fillStyle = '#ffffff'; fg.fillRect(0, 0, W, H);
  const v = { shades, outline: oc, silhouette: sil, flash: fl, pad: PAD };
  _toonCache.set(src, v);
  return v;
}
/* 부위별 3D 깊이(z: +가 카메라 쪽 가까운 쪽)와 두께 — 몸통 중심 0 기준, 키 대비 비율 */
const PART_3D = {
  armB:  { z: -0.135, thick: 0.040 }, legB: { z: -0.105, thick: 0.045 },
  armF:  { z:  0.135, thick: 0.040 }, armF2:{ z:  0.100, thick: 0.038 },
  legF:  { z:  0.105, thick: 0.045 }, head: { z:  0.020, thick: 0.070 },
  wingL: { z: -0.160, thick: 0.025 }, wingR:{ z:  0.160, thick: 0.025 },
  tail:  { z: -0.050, thick: 0.032 }, base: { z:  0,     thick: 0.165 },
  /* 2단계: 문어 촉수 등 다중 연체 부위용 추가 관절 채널 */
  limbA: { z: -0.070, thick: 0.030 }, limbB: { z: -0.025, thick: 0.030 },
  limbC: { z:  0.030, thick: 0.030 }, limbD: { z:  0.075, thick: 0.030 },
};
/* 포즈 → 부위 관절 회전 {rz 스윙, ry 비틀림, rx 벌림, dx 전방 오프셋, dy 상하 오프셋, sy 세로 스케일} */
function partJoint(name, pose, k) {
  const j = { rz: 0, ry: 0, rx: 0, dx: 0, dy: 0, sy: 1 };
  switch (name) {
    case 'head':
      j.rz = pose.head || 0;
      j.ry = (pose.turnAmt || 0) * 0.55;                    // 뒤도는 중 고개가 먼저 돌아감
      break;
    case 'armF': case 'armF2': {
      const a = pose.armF || 0;   // 무기 부위도 팔과 같은 각도로 — 손에서 분리돼 보이지 않게
      j.rz = a;
      j.ry = clamp(a, -1.6, 1.6) * 0.22;                    // 베기 때 팔뚝 회전(프로네이션)
      j.rx = -0.10 - Math.max(0, -a) * 0.10;                // 들어올릴 때 몸에서 살짝 벌어짐
      j.dx = (pose.armFx || 0) * k;
      j.dy = (pose.armFy || 0) * k;   // 무기 든 높이 보정 (+면 위로)
      break;
    }
    case 'armB':
      j.rz = pose.armB || 0;
      j.ry = clamp(pose.armB || 0, -1.6, 1.6) * 0.18;
      j.rx = 0.10;
      j.dx = (pose.armBx || 0) * k;
      break;
    case 'legF':
      j.rz = pose.legF || 0;
      j.ry = -(pose.legF || 0) * 0.16;                      // 다리 스윙에 따른 골반 비틀림
      j.sy = pose.legFy === undefined ? 1 : pose.legFy;     // 무릎 굽힘
      j.dy = -(pose.legFdy || 0) * k;
      break;
    case 'legB':
      j.rz = pose.legB || 0;
      j.ry = -(pose.legB || 0) * 0.16;
      j.sy = pose.legBy === undefined ? 1 : pose.legBy;
      j.dy = -(pose.legBdy || 0) * k;
      break;
    case 'wingR': j.rz = -(pose.wing || 0); j.ry = (pose.wing || 0) * 0.65; j.rx = -(pose.wing || 0) * 0.4; break;
    case 'wingL': j.rz = (pose.wing || 0);  j.ry = -(pose.wing || 0) * 0.65; j.rx = (pose.wing || 0) * 0.4; break;
    case 'tail':  j.rz = pose.tail || 0; j.ry = (pose.tail || 0) * 1.4; break;
    case 'limbA': j.rz = pose.limbA || 0; j.ry = -(pose.limbA || 0) * 0.18; break;
    case 'limbB': j.rz = pose.limbB || 0; j.ry = -(pose.limbB || 0) * 0.18; break;
    case 'limbC': j.rz = pose.limbC || 0; j.ry = -(pose.limbC || 0) * 0.18; break;
    case 'limbD': j.rz = pose.limbD || 0; j.ry = -(pose.limbD || 0) * 0.18; break;
  }
  return j;
}
/* 3D 점 회전: 관절(Rx→Ry→Rz) → 몸 기울기/쓰러짐(Rz) → 몸 yaw(Ry) */
function rot3(p, rx, ry, rz) {
  let [x, y, z] = p;
  if (rx) { const c = Math.cos(rx), s = Math.sin(rx); [y, z] = [y * c - z * s, y * s + z * c]; }
  if (ry) { const c = Math.cos(ry), s = Math.sin(ry); [x, z] = [x * c + z * s, -x * s + z * c]; }
  if (rz) { const c = Math.cos(rz), s = Math.sin(rz); [x, y] = [x * c - y * s, x * s + y * c]; }
  return [x, y, z];
}
/* 부위 캔버스를 투영된 사각형(TL,TR,BL)에 아핀 매핑해 그린다 */
function drawQuad(g, img, tl, tr, bl, srcOx = 0, srcOy = 0) {
  const ws = img.width - srcOx * 2, hs = img.height - srcOy * 2;
  const a = (tr[0] - tl[0]) / ws, b = (tr[1] - tl[1]) / ws;
  const c = (bl[0] - tl[0]) / hs, d = (bl[1] - tl[1]) / hs;
  g.save();
  // setTransform(절대값)이면 render()의 RENDER_SCALE 배율이 지워져 리그 몸통만
  // 축소·좌상단으로 밀리고 이름/HP바/그림자(정상 좌표)와 떨어진다. 현재 변환에 합성한다.
  g.transform(a, b, c, d, tl[0] - a * srcOx - c * srcOy, tl[1] - b * srcOx - d * srcOy);
  g.drawImage(img, 0, 0);
  g.restore();
}
/* 카툰 3D 리그 렌더링. (x,y)=발밑 중심, h=화면상 높이(px) */
function drawRig3D(g, key, x, y, h, pose, opts = {}) {
  const rig = buildRig(key, opts.colors, opts.color);
  const im = opts.colors && key.startsWith('hero-') ? heroSource(key.slice(5), opts.colors) : hqImg(key);
  if (!rig) {  // 이미지 로딩 전 폴백: 원본 스프라이트 그대로
    if (!im) return false;
    const w = h * (im.width || im.naturalWidth) / (im.height || im.naturalHeight);
    g.drawImage(im, x - w / 2, y - h, w, h);
    return true;
  }
  const yaw = pose.yaw !== undefined ? pose.yaw : 0;
  const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
  const turnAmt = Math.abs(sinY);
  const w = h * rig.aspect, k = h / 124;                    // 포즈 오프셋 기준 스케일
  const dirSign = cosY >= 0 ? 1 : -1;
  const ox = Math.round((x + dirSign * (pose.lunge || 0) * k - (pose.turnSign || 1) * turnAmt * 4 * k) * 2) / 2;  // 런지 + 피벗 스텝 횡이동
  const oy = Math.round((y + (pose.bob || 0) * k - (pose.jump || 0) * k + turnAmt * 3 * k) * 2) / 2;              // 뒤도는 중 살짝 가라앉음
  const bodyRz = -(pose.lean || 0) - (pose.rot || 0);       // 앞 기울기 + 쓰러짐
  const sqX = pose.squashX || 1, sqY = pose.squashY || 1;
  const F = 1500;                                           // 원근 초점거리(px) — 과하면 정면/후면에서 세로로 늘어남
  const items = [];                                         // {depth, img, tl, tr, bl, pad, alpha}

  const project = p => {
    const persp = F / (F - p[2]);                           // 가까울수록 크게 (원근)
    return [ox + p[0] * persp, oy - p[1] * persp, p[2]];
  };
  const TURN_LEAD = { head: 0.32, armF: 0.07, armF2: 0.07, armB: -0.12, legF: -0.13, legB: 0.09, wingR: 0.14, wingL: -0.14, tail: -0.22, base: 0.04 };  // 머리→어깨→몸통→다리 순차 회전
  const addPart = (canvas, box, piv, name, alphaMul = 1) => {
    const meta = PART_3D[name.replace('Joint', '')] || PART_3D.base;
    const j = partJoint(name, pose, k);
    // 부위별 회전 보간: 머리/앞팔이 먼저 돌고 다리가 뒤따라 돌아 몸이 비틀리며 전환된다
    const partYaw = yaw + (TURN_LEAD[name.replace('Joint', '')] || 0) * 0.55 * sinY;
    const cosP = Math.cos(partYaw), sinP = Math.sin(partYaw);
    const piv3 = [rig.face * (piv[0] - 0.5) * w + j.dx, (1 - piv[1]) * h + j.dy, meta.z * h];
    // 부위 박스 네 모서리 (TL,TR,BL) — 관절 회전 → 몸 기울기 → yaw
    const corner = (u, v, dz) => {
      let p = [rig.face * (u - piv[0]) * w, (piv[1] - v) * h * j.sy, dz];
      p = rot3(p, j.rx, j.ry, j.rz);
      p = [p[0] + piv3[0], p[1] + piv3[1], p[2] + piv3[2]];
      p = [p[0] * sqX, p[1] * sqY, p[2]];
      p = rot3(p, 0, 0, bodyRz);
      // yaw 투영: 원통 회전 폭 곡선 sqrt(cos²+(0.62sin)²) — 정면/후면 프레임으로
      // 자연스럽게 보간돼 종이처럼 접히거나 뒤집히는 느낌이 없다
      const curveK = 0.62 + 0.09 * sinP;   // 정면(sin+)은 넓고 밝게, 후면(sin-)은 좁고 어둡게
      const cosEff = Math.sign(cosP || 1) * Math.sqrt(cosP * cosP + curveK * curveK * sinP * sinP);
      p = [p[0] * cosEff + p[2] * sinP, p[1], -p[0] * sinP + p[2] * cosP];
      return project(p);
    };
    const thick = meta.thick * h;
    const layers = 1;   // 압출 복제층 제거: 움직일 때 폴리곤이 겹쳐 깨져 보이는 주원인  // 무기 압출 복제 = 반 쪼개짐이라 1겹 고정
    const vars = toonVariants(canvas);
    // 셀 셰이딩 단계: 가까운 부위 밝게, 먼 부위 어둡게, 뒤도는 중 살짝 어둡게
    const depthShade = clamp(2 + meta.z * 9 + sinY * 0.5, 0, 3);   // 정면 밝게/후면 어둡게
    for (let i = 0; i < layers; i++) {
      const dz = layers === 1 ? 0 : -thick / 2 + thick * i / (layers - 1);
      const tl = corner(box[0], box[1], dz), tr = corner(box[2], box[1], dz), bl = corner(box[0], box[3], dz);
      const depth = (tl[2] + tr[2] + bl[2]) / 3;
      const isFront = i === layers - 1;
      // 압출 측면은 가장 어두운 셀 셰이딩으로 — 몸통 두께로 읽힌다
      if (isFront) {
        const lo = Math.floor(depthShade), frac = depthShade - lo;
        items.push({ depth, img: vars.shades[lo], fl: vars.flash, tl, tr, bl, pad: 0, alpha: alphaMul });
        if (frac > 0.03 && lo < 3)   // 셀 셰이딩 단계를 알파 보간해 회전 중 밝기 팝핑 제거
          items.push({ depth: depth + 0.01, img: vars.shades[lo + 1], fl: vars.flash, tl, tr, bl, pad: 0, alpha: frac * alphaMul });
      } else items.push({ depth, img: vars.shades[0], fl: vars.flash, tl, tr, bl, pad: 0, alpha: 0.88 * alphaMul });
      if (false && isFront && alphaMul >= 1) {   // 부위별 외곽선/림라이트 제거: 절단면 폴리곤 테두리가 드러남
        // 외곽선 (본체보다 살짝 뒤 깊이로 정렬해 이웃 부위에 자연스럽게 겹침)
        items.push({ depth: depth - 1.5, img: vars.outline, tl, tr, bl, pad: vars.pad, alpha: 1 });
        // 림라이트: 빛 방향(좌상단)으로 밝은 실루엣을 살짝 비껴 그림
        if (h > 72 && !name.startsWith('armF')) items.push({ depth: depth - 1, img: vars.shades[3],   // 무기 림라이트 이중상 제외
          tl: [tl[0] - 2, tl[1] - 2.5], tr: [tr[0] - 2, tr[1] - 2.5], bl: [bl[0] - 2, bl[1] - 2.5],
          pad: 0, alpha: 0.28 });
      }
    }
  };
  // 언더레이: 원본 전체를 옅게 깔아 관절 틈을 메움 (모션 잔상처럼 읽힘)
  if (rig.full) addPart(rig.full, [0, 0, 1, 1], [0.5, 1], 'base', 0.36 + turnAmt * 0.12);  // 관절 틈 메움 강화 (적 쪼개짐 방지)
  addPart(rig.base, [0, 0, 1, 1], [0.5, 1], 'base');        // 몸통
  (rig.joints || []).forEach(j => addPart(j.canvas, j.box, j.piv, j.name));   // 관절 볼 패치
  rig.parts.forEach(part => addPart(part.canvas, part.box, part.piv, part.name));
  items.sort((a, b) => a.depth - b.depth);                  // 먼 부위부터 (깊이 정렬)
  const prevAlpha = g.globalAlpha; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  for (const it of items) {
    g.globalAlpha = prevAlpha * it.alpha;
    drawQuad(g, it.img, it.tl, it.tr, it.bl, it.pad, it.pad);
  }
  g.globalAlpha = prevAlpha;
  if ((pose.flashK || 0) > 0.03) {                          // 2단계: 피격 플래시 — 전 부위를 흰 실루엣으로 덧입힘
    const fa = clamp(pose.flashK, 0, 1) * 0.75;
    for (const it of items) { g.globalAlpha = prevAlpha * fa * (it.alpha === undefined ? 1 : Math.min(1, it.alpha)); drawQuad(g, it.fl, it.tl, it.tr, it.bl, it.pad, it.pad); }
    g.globalAlpha = prevAlpha;
  }
  if ((pose.glow || 0) > 0.03) {                            // 스킬 글로우 (무기 끝)
    const gx = ox + dirSign * h * 0.36, gy = oy - h * 0.86;
    const r = 8 + pose.glow * 15;
    const gr = g.createRadialGradient(gx, gy, 1, gx, gy, r);
    gr.addColorStop(0, fxPal(pose.glowColor || '#ffe98a').core + '99');
    gr.addColorStop(0.35, (pose.glowColor || '#ffe98a') + 'cc');
    gr.addColorStop(1, (pose.glowColor || '#ffe98a') + '00');
    g.fillStyle = gr; g.beginPath(); g.arc(gx, gy, r, 0, 7); g.fill();
  }
  return true;
}
function idlePose3D(t = 0) {
  const p = basePose({});
  p.yaw = -0.22;                                            // 3/4 정면 (직업선택/인벤토리) — 길쭉해 보이지 않게 폭 유지
  p.bob = Math.sin(t * 2.4) * 1.6; p.armF = 0.16; p.armFy = 2;  // 무기 든 자세 원본에 가깝게 — 앞뒤 위치 자연스럽게 p.armB = -0.08;
  return p;
}
/* 캐릭터 렌더링: 시안 그래픽 유지 + 3D 좌표 리그 + 카툰 렌더링 */
function drawPuppet(key, x, y, h, faceSmooth, pose, opts) {
  if (pose.yaw === undefined) pose = { ...pose, yaw: faceSmooth >= 0 ? 0 : Math.PI };
  return drawRig3D(ctx, key, x, y, h, pose, opts || {});
}
const NAMED_MONSTERS = {   // 난이도별 네임드 (하드 1종 / 헬 추가 1종, 월드 전용 이름)
  forest: ['이끼투성이 그롬', '달빛을 삼킨 늑대왕'], cave: ['공명하는 수정핵 카르', '심연의 메아리'],
  volcano: ['재의 군주 라바크', '심장을 녹이는 이그나'], snow: ['눈보라의 발톱', '영원의 서리왕'],
  desert: ['모래무덤의 파수꾼', '태양을 훔친 자'], deepsea: ['심해의 노래꾼', '조수를 삼킨 여왕의 그림자'],
  sky: ['폭풍날개 제피리아', '하늘을 찢는 선장'], demon: ['피의 계약자', '마왕의 오른팔 아자젤'],
};
const MIDBOSS_NAMES = { forest:'고블린 투사장', cave:'수정 수호자', volcano:'용암 투사', snow:'서리 술사장',
  desert:'태양 대사제', deepsea:'심해 파수꾼', sky:'폭풍 부선장', demon:'마왕군 대장군' };


/* ================= 멀티프레임 스프라이트 시트 (플레이어 5직업) =================
   캐릭터 1명당 총 60프레임: 10열 x 6행. 행 = 대기/이동/기본공격/스킬/피격/사망, 열 = 프레임 1~10.
   검사 베기는 대각선 궤적+몸 회전(수직 내려찍기 아님), 창술사는 전방 찌르기(당기기-조준-관통-회수).
   검사 기본공격 3연격: 1타 휘두르기 → 2타 대각선 베기 → 3타 대각선 베기 마무리(런지, 스킬 행 사용).
   완성 프레임을 넘겨 재생하므로 잔상/쪼개짐이 없고 무기는 프레임 안 1개만 보인다.
   몬스터는 움직임이 단순해 이후 시트화 시 캐릭터보다 낮은 프레임 수로 적용한다(현재 리그 방식). */
const SHEET_ROWS = { idle: 0, walk: 1, atk: 2, skill: 3, hurt: 4, death: 5 };
const SHEET_COLS = 10;
function heroSheetSource(jobId, colors) {
  const im = hqImg('sheet-' + jobId);
  if (!im) return null;
  if (!colors) return im;
  im._sheet = true;
  const job = JOBS.find(j => j.id === jobId);
  return recolorHero(im, job, colors);
}
function drawHeroSheet(x, y, jobId, dir, ent, h, colors) {
  // 1단계 신규 멀티프레임 시트(13f) 우선 — 스위치 OFF·미로드·오류 시 아래 기존 10x6 시트 경로로 자동 폴백
  if (drawHeroMF(x, y, jobId, dir, ent, h)) {
    const poseM = heroPose(jobId, ent || {});
    if ((poseM.glow || 0) > 0.03) {
      const gx = x + dir * h * 0.36, gy = y - h * 0.86, r = 8 + poseM.glow * 15;
      const gr = ctx.createRadialGradient(gx, gy, 1, gx, gy, r);
      gr.addColorStop(0, fxPal(poseM.glowColor || '#ffe98a').core + '99');
      gr.addColorStop(0.35, (poseM.glowColor || '#ffe98a') + 'cc');
      gr.addColorStop(1, (poseM.glowColor || '#ffe98a') + '00');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(gx, gy, r, 0, 7); ctx.fill();
    }
    return true;
  }
  const im = heroSheetSource(jobId, colors);
  if (!im) return false;
  const W = im.width || im.naturalWidth, H = im.height || im.naturalHeight;
  const cw = W / SHEET_COLS, ch = H / 6;
  const e = ent || {};
  let row = SHEET_ROWS.idle, frame = Math.floor(G.time * 5 + (e.seed || 0)) % SHEET_COLS;
  let comboRot = 0, comboSX = 1, comboSY = 1;
  const a = e.anim;
  if (e.dead) { row = SHEET_ROWS.death; frame = clamp(Math.floor((e.deathT || 0) / 0.6 * SHEET_COLS), 0, SHEET_COLS - 1); }
  else if (a && a.kind === 'skill') {
    row = SHEET_ROWS.skill;
    const u = clamp(1 - a.t / a.dur, 0, 1);
    frame = a.skillType === 'barrage' ? Math.floor(u * 30) % SHEET_COLS : clamp(Math.floor(u * SHEET_COLS), 0, SHEET_COLS - 1);
  } else if (a && a.kind === 'atk') {
    // 검사 베기는 15단계로 끊어 재생: 시트 10프레임 + 단계별 미세 회전/스케일로 15단계 동작
    const uRaw = clamp(1 - a.t / a.dur, 0, 1);
    const u = jobId === 'swordsman' ? Math.min(1, Math.floor(uRaw * 15) / 14) : uRaw;
    const step = a.step || 0;
    if (jobId === 'swordsman' && step === 2) {
      row = SHEET_ROWS.skill;   // 3타 마무리 베기: 더 큰 동작의 스킬 행 + 점프(heroPose)
      frame = clamp(Math.floor(u * SHEET_COLS), 0, SHEET_COLS - 1);
      comboSX = 1.05; comboRot = -0.10 + 0.22 * u;   // 3타 마무리 대각선 베기: 몸 회전으로 가로질러 벰
    } else {
      row = SHEET_ROWS.atk;
      frame = clamp(Math.floor(u * SHEET_COLS), 0, SHEET_COLS - 1);
      if (jobId === 'swordsman' && step === 0) {
        // 1타 휘두르기: 뒤로 젖혔다 옆으로 크게 쓸어넘기는 회전
        comboRot = u < 0.35 ? 0.11 * (u / 0.35) : 0.11 - 0.30 * ((u - 0.35) / 0.65);
        comboSX = 1 + 0.07 * Math.sin(u * Math.PI);
      } else if (jobId === 'swordsman') {
        comboRot = 0.08 - 0.20 * u; comboSX = 1 + 0.05 * Math.sin(u * Math.PI);   // 2타 대각선 베기 몸 회전
      }
    }
  } else if ((e.hurtT || 0) > 0) {
    row = SHEET_ROWS.hurt;
    frame = clamp(Math.floor((1 - e.hurtT / 0.25) * SHEET_COLS), 0, SHEET_COLS - 1);
  } else if ((e.dashT || 0) > 0 || (e.moveBlend || 0) > 0.15) {
    row = SHEET_ROWS.walk;
    frame = Math.floor((e.walkT || 0) * 2.2) % SHEET_COLS;
  }
  // 셀(256x384) 안 캐릭터 높이 비율(약 213/384)에 맞춰 표시 높이 h가 실제 캐릭터 높이가 되게
  const drawH = h / 0.75, drawW = drawH * (cw / ch);   // 시트 상단 빈 공간(100px) 크롭 후 캐릭터 높이 비율 0.555->0.75
  const pose = heroPose(jobId, e);
  const k = h / 124;
  ctx.save();
  ctx.translate(x + dir * (pose.lunge || 0) * k, y + (pose.bob || 0) * k - (pose.jump || 0) * k);
  ctx.scale(dir >= 0 ? 1 : -1, 1);
  if (comboRot) ctx.rotate(comboRot);
  if (comboSX !== 1 || comboSY !== 1) ctx.scale(comboSX, comboSY);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(im, frame * cw, row * ch, cw, ch, -drawW / 2, -drawH, drawW, drawH);
  ctx.restore();
  if ((pose.glow || 0) > 0.03) {
    const gx = x + dir * h * 0.36, gy = y - h * 0.86, r = 8 + pose.glow * 15;
    const gr = ctx.createRadialGradient(gx, gy, 1, gx, gy, r);
    gr.addColorStop(0, fxPal(pose.glowColor || '#ffe98a').core + '99');
    gr.addColorStop(0.35, (pose.glowColor || '#ffe98a') + 'cc');
    gr.addColorStop(1, (pose.glowColor || '#ffe98a') + '00');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(gx, gy, r, 0, 7); ctx.fill();
  }
  return true;
}

function drawSheetFrame(g, jobId, x, y, h, colors, row = 0, frame = 0) {
  // 1단계 멀티프레임 시트: 대기 행(row=0)은 13f 시트의 idle 프레임으로 미리보기
  if (row === 0 && drawSheetFrameMF(g, jobId, x, y, h, frame)) return true;
  const im = heroSheetSource(jobId, colors);
  if (!im) return false;
  const W = im.width || im.naturalWidth, H = im.height || im.naturalHeight;
  const cw = W / SHEET_COLS, ch = H / 6, drawH = h / 0.75, drawW = drawH * (cw / ch);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(im, frame * cw, row * ch, cw, ch, x - drawW / 2, y - drawH, drawW, drawH);
  return true;
}
function drawHero(x, y, jobId, dir, walkT, atkAnim, name, hpRatio, ent) {
  const job = JOBS.find(j => j.id === jobId) || JOBS[0];
  const frame = Math.floor(walkT) % 2, bob = Math.abs(Math.sin(walkT * Math.PI)) * -4;
  const depth = depthAt(y);
  drawShadow(x, y, 34*depth);
  const im = true;
  if (im) {
    const h = ANCHOR.heroH*depth;
    const e2 = ent || { walkT, moveBlend: 0, seed: 0, anim: atkAnim>0 ? {kind:'atk',t:atkAnim,dur:0.3,step:0} : null };
    const face = e2.face !== undefined ? e2.face : dir;
    // 전투/파티 캐릭터는 멀티프레임 스프라이트 시트로 재생 (시트 로딩 전엔 리그 폴백)
    if (!drawHeroSheet(x, y, jobId, dir, e2, h, (e2 && e2.colors) || charColors(jobId)))
      drawPuppet('hero-'+jobId, x, y, h, face, heroPose(jobId, e2), { colors: (e2 && e2.colors) || charColors(jobId) });
  } else {
    const sc = 4.6 * depth;
    ctx.save(); ctx.translate(x, y + bob); ctx.scale(dir * sc, sc);
    ctx.drawImage(jobSprites[jobId][frame], -8, -18);
    ctx.restore();
    const swing = atkAnim > 0 ? (0.22 - atkAnim) / 0.22 : 0;
    ctx.save(); ctx.translate(x + dir * 24, y - 46 + bob); ctx.scale(dir, 1);
    ctx.rotate(job.ranged ? (atkAnim > 0 ? -0.18 : -0.05) : -0.9 + swing * 2.1);
    drawWeaponShape(job.weapon, job.palette.R);
    ctx.restore();
  }
  if (name) {
    ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
    ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(0,0,0,.8)';
    ctx.strokeText(name, x, headY(y) - 10); ctx.fillStyle = '#fff'; ctx.fillText(name, x, headY(y) - 10);
    if (hpRatio !== undefined) { ctx.fillStyle = '#1a0f14'; ctx.fillRect(x - 26, headY(y) - 4, 52, 6);
      ctx.fillStyle = '#d92b1f'; ctx.fillRect(x - 25, headY(y) - 3, 50 * clamp(hpRatio, 0, 1), 4); }
  }
}
function drawWeaponShape(weapon, color) {
  const jobId = { sword: 'swordsman', spear: 'spearman', staff: 'mage', mace: 'healer', gun: 'gunner', glove: 'fighter' }[weapon];
  if (jobId) drawWeapon(jobId, 0, 0, weapon === 'gun' ? 72 : weapon === 'glove' ? 64 : 96, weapon === 'staff' || weapon === 'mace' ? -Math.PI / 2 : 0, 1, color);
}

/* 버프 반투명 이펙트 (원/링 금지): 공격=붉은 불꽃결, 방어=파란 방패막, 이속=노란 속도결.
   종류마다 형태·색이 달라 여러 버프가 겹쳐도 각각 구분된다. (x,groundY)=발밑, h=높이 */
function drawBuffWisps(x, groundY, h, color, kind, seed = 0) {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const t = G.time;
  if (kind === 'def') {   // 파란 반투명 방패막
    const w = h * 0.46, top = groundY - h, sway = Math.sin(t * 3 + seed) * 2;
    ctx.globalAlpha = 0.20; ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - w, top + h * 0.10 + sway);
    ctx.quadraticCurveTo(x, top - h * 0.06 + sway, x + w, top + h * 0.10 + sway);
    ctx.quadraticCurveTo(x + w * 0.92, groundY - h * 0.34, x, groundY + 2);
    ctx.quadraticCurveTo(x - w * 0.92, groundY - h * 0.34, x - w, top + h * 0.10 + sway);
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 0.55; ctx.strokeStyle = color; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.globalAlpha = 0.35; ctx.strokeStyle = shade(color, 70); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x, top + h * 0.04 + sway); ctx.lineTo(x, groundY - h * 0.10); ctx.stroke();
  } else if (kind === 'speed') {   // 노란 반투명 속도결 (비스듬한 리본)
    for (let i = 0; i < 6; i++) {
      const ph = (t * 1.6 + i / 6 + (seed % 1)) % 1;
      const yy = groundY - ph * h, xx = x + Math.sin(i * 2.4 + seed) * h * 0.20 - ph * h * 0.12;
      const len = h * (0.34 + 0.22 * Math.sin(i * 1.7 + seed) ** 2);
      ctx.globalAlpha = 0.42 * (1 - ph * 0.55); ctx.strokeStyle = i % 2 ? shade(color, 45) : color;
      ctx.lineWidth = 3.2 - ph * 1.4;
      ctx.beginPath(); ctx.moveTo(xx - len * 0.5, yy + len * 0.28);
      ctx.quadraticCurveTo(xx, yy, xx + len * 0.5, yy - len * 0.28); ctx.stroke();
    }
  } else {   // 공격(붉은) 등: 솟아오르는 반투명 불꽃결
    for (let i = -2; i <= 2; i++) {
      const ph = 0.5 + 0.5 * Math.sin(t * 5.2 + i * 1.35 + seed);
      const bx = x + i * h * 0.16, bw = h * (0.13 - Math.abs(i) * 0.018);
      const fh = h * (0.62 + 0.38 * ph) * (1 - Math.abs(i) * 0.13);
      const sway = Math.sin(t * 4.4 + i * 2.1 + seed) * h * 0.07;
      ctx.globalAlpha = 0.30 + 0.16 * ph; ctx.fillStyle = i % 2 ? shade(color, 38) : color;
      ctx.beginPath();
      ctx.moveTo(bx - bw, groundY);
      ctx.quadraticCurveTo(bx - bw * 0.7, groundY - fh * 0.55, bx + sway, groundY - fh);
      ctx.quadraticCurveTo(bx + bw * 0.7, groundY - fh * 0.55, bx + bw, groundY);
      ctx.quadraticCurveTo(bx, groundY - fh * 0.10, bx - bw, groundY);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore(); ctx.globalAlpha = 1;
}
function drawPlayer(cam) {
  const p = G.player;
  const activeBuffs = p.dropBuffs ? ['atk', 'def', 'speed'].filter(k => p.dropBuffs[k] && p.dropBuffs[k].t > 0) : [];
  // 버프 오라: 원/링 없이 종류 색 반투명 이펙트. 다른 종류는 좌/중/우로 겹쳐 동시 표시
  const buffOffset = { atk: -24, def: 0, speed: 24 };
  activeBuffs.forEach(k => drawBuffWisps(p.x - cam + buffOffset[k] * depthAt(p.y), p.y + 2,
    118 * depthAt(p.y), BUFF_DROP[k].color, k, k.length * 1.7));
  if (p.buffT > 0) drawBuffWisps(p.x - cam, p.y + 2, 124 * depthAt(p.y), '#ffd76a', 'atk', 3.1);   // 힐러 축복도 반투명 오라로
  ctx.globalAlpha = 1;   // 잔상 캐릭터 그리지 않음
  if (p.hurtT > 0 && Math.floor(G.time * 18) % 2 === 0) ctx.globalAlpha = 0.45;
  drawHero(p.x - cam, p.y, G.job.id, p.dir, p.walkT, p.atkAnim, null, undefined, p);
  ctx.globalAlpha = 1;
  if (activeBuffs.length) {   // 버프 남은 시간 표시 (머리 위, 종류별 색 글자)
    ctx.font = 'bold 13px sans-serif';
    const segs = activeBuffs.map(k => ({ k, txt: `${BUFF_DROP[k].icon}+${p.dropBuffs[k].pct}% ${Math.ceil(p.dropBuffs[k].t)}초` }));
    const gap = 14, tw = segs.reduce((a, sg) => a + ctx.measureText(sg.txt).width, 0) + gap * (segs.length - 1) + 18;
    const tx = p.x - cam, ty = headY(p.y) - 30;
    ctx.fillStyle = 'rgba(8,6,24,.72)'; ctx.beginPath(); ctx.rect(tx - tw / 2, ty - 15, tw, 21); ctx.fill();
    ctx.textAlign = 'left';
    let cx = tx - tw / 2 + 9;
    segs.forEach(sg => { ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.85)';
      ctx.strokeText(sg.txt, cx, ty); ctx.fillStyle = BUFF_DROP[sg.k].color; ctx.fillText(sg.txt, cx, ty);
      cx += ctx.measureText(sg.txt).width + gap; });
    ctx.textAlign = 'center'; }
}
/* 2단계: 몬스터 종별 상시 연출 — 마그마 불티 · 망령/술사 연기 · 수정 반짝임 · 고목 나뭇잎 · 문어 기포 · 예티 서리 */
function drawEnemyAura(e, x, y, h, w, depth) {
  const t = G.time, seed = e.seed || 0, type = e.type;
  if (!(type === 'magmaimp' || type === 'wraith' || type === 'cultist' || type === 'crystalgolem' || type === 'treant' || type === 'octopus' || type === 'yeti' || type === 'demonimp')) return;
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const ph = (t * 0.85 + i / 3 + seed * 0.37) % 1;
    const sx = x + Math.sin(ph * 6.28 + i * 2.1 + seed) * w * 0.30;
    const sy = y - h * (0.18 + ph * 0.78);
    const a = Math.sin(Math.min(1, ph) * Math.PI) * 0.75;
    if (type === 'magmaimp' || type === 'demonimp') {
      ctx.globalAlpha = a * 0.8; ctx.fillStyle = type === 'magmaimp' ? (i % 2 ? '#ffb84d' : '#ff6a2f') : (i % 2 ? '#b04dff' : '#7a2ad9');
      ctx.beginPath(); ctx.arc(sx, sy, (1.6 + ph * 1.8) * depth, 0, 7); ctx.fill();
    } else if (type === 'wraith' || type === 'cultist') {
      ctx.globalAlpha = a * 0.45; ctx.fillStyle = type === 'wraith' ? '#c9a8ff' : '#8a6ae0';
      ctx.beginPath(); ctx.ellipse(sx, sy, (2.4 + ph * 3.2) * depth, (4.5 + ph * 4.5) * depth, 0, 0, 7); ctx.fill();
    } else if (type === 'crystalgolem') {
      ctx.globalAlpha = a * 0.85; ctx.fillStyle = i % 2 ? '#b8f2ff' : '#7ae0ff';
      const s2 = (2.2 + ph * 2.6) * depth;
      ctx.beginPath(); ctx.moveTo(sx, sy - s2); ctx.lineTo(sx + s2 * 0.42, sy); ctx.lineTo(sx, sy + s2); ctx.lineTo(sx - s2 * 0.42, sy); ctx.closePath(); ctx.fill();
    } else if (type === 'treant') {
      ctx.globalAlpha = a * 0.8; ctx.fillStyle = i % 2 ? '#8fe38f' : '#4fae5d';
      ctx.beginPath(); ctx.ellipse(sx + Math.sin(t * 2 + i) * 5, sy, (2.6 + ph * 1.4) * depth, (1.5 + ph * 0.9) * depth, 0.6 + i, 0, 7); ctx.fill();
    } else if (type === 'octopus') {
      ctx.globalAlpha = a * 0.6; ctx.strokeStyle = '#9affea'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(sx, sy, (2.2 + ph * 2.4) * depth, 0, 7); ctx.stroke();
    } else if (type === 'yeti') {
      ctx.globalAlpha = a * 0.4; ctx.fillStyle = '#dff6ff';
      ctx.beginPath(); ctx.arc(sx, sy, (2.0 + ph * 2.6) * depth, 0, 7); ctx.fill();
    }
  }
  ctx.restore(); ctx.globalAlpha = 1;
}
/* 2단계: 몬스터 사망 파편·먼지 — 종별 색 조각이 튀고 연기가 피어오른다 (보스/정예는 더 많이) */
function monsterDeathFx(e) {
  const col = e.color || '#ffffff';
  const cy = bodyCenterY(e.y);
  const big = e.boss || e.midboss;
  const n = big ? 24 : e.elite ? 13 : 9;
  for (let i = 0; i < n; i++) {
    const a = rand(-Math.PI, 0) + rand(-0.35, 0.35);
    const v = rand(100, big ? 360 : 260) * (e.fly ? 1.15 : 1);
    G.particles.push({ x: e.x + rand(-16, 16), y: cy + rand(-18, 18), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
      t: 0, life: rand(0.42, 0.82), color: i % 3 === 0 ? '#ffffff' : col, size: rand(1.5, 2.8) * (big ? 1.35 : 1),
      shape: 'shard', rot: rand(0, 6.28), vr: rand(-10, 10), drag: 1.7, grav: e.fly ? 320 : 560 });
  }
  for (let i = 0; i < (big ? 8 : 5); i++) {
    G.particles.push({ x: e.x + rand(-24, 24), y: e.y - rand(4, 30), vx: rand(-36, 36), vy: rand(-64, -18),
      t: 0, life: rand(0.32, 0.58), color: '#d9d2e8', size: rand(2.2, 3.6), shape: 'dot', drag: 2.4, grav: -24 });
  }
}
function drawEnemy(e, cam) {
  const x = e.x - cam; if (x < -140 || x > 1100) return;
  const pose = enemyPose(e);
  const flyBob = e.fly ? Math.sin(G.time * 7 + e.walkT) * 9 - 26 : 0;
  const wind = e.windup > 0 ? Math.sin(G.time * 40) * 2.2 : 0;
  const depth = depthAt(e.y);
  const typeH = {slime:0.58,goblin:0.92,wolf:0.74,bat:0.78,skeleton:1.0,cultist:1.02,brute:1.12,boss:1.12,treant:1.18,crystalgolem:1.15,magmaimp:0.92,yeti:1.18,mummy:1.02,octopus:0.95,harpy:1.0,demonimp:0.95,wraith:1.02}[e.type] || 1;
  const h = ANCHOR.enemyH*typeH*e.scale*depth, w = h*0.82;
  // 그림자: 점프/부양 높이에 따라 살짝 작아짐
  const jumpK = (pose.jump || 0) + (e.fly ? 26 : 0);
  const shK = clamp(1 - jumpK / 150, 0.62, 1);
  drawShadow(x, e.y, Math.min(70, w * 0.36) * (0.70 + 0.30 * shK));
  if (e.hp > 0) drawEnemyAura(e, x, e.y + flyBob, h, w, depth);
  ctx.save();
  if (e.hp <= 0) ctx.globalAlpha = clamp(1 - (e.deathT || 0) / 0.7, 0, 1);
  // 적마다 shadowBlur를 걸면 폰에서 프레임이 떨어져 제거 (바닥 그림자 drawShadow로 충분)
  // 마력 망령: 원/링 표시 없이 적 본체를 불투명하게 명확히 그린다 (보라 톤 + 이름/HP바로 구분)
  drawPuppet('mob-'+(e.type==='boss'?'brute':e.type), x + wind, e.y + flyBob, h, e.face !== undefined ? e.face : e.dir, pose, { color: e.color });
  ctx.restore();
  // 피격 플래시: 흰 실루엣(pose.flashK, drawRig3D) 위에 종별 색 은은한 글로우만 얹는다
  if (e.flash > 0 && e.hp > 0) { ctx.globalAlpha = e.flash / 0.12 * 0.16; ctx.fillStyle = fxPal(e.color).core;
    ctx.beginPath(); ctx.ellipse(x, e.y-h/2+flyBob, w/2, h/2, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
  if (e.hp > 0) {
    const bw = Math.max(46, w * 0.85), by = e.y - h - 16 + flyBob;
    const ratio = clamp(e.hp / e.maxHp, 0, 1);
    ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(x - bw / 2 - 1.5, by - 1.5, bw + 3, 9);
    ctx.strokeStyle = 'rgba(255,215,160,.55)'; ctx.lineWidth = 1; ctx.strokeRect(x - bw / 2 - 1.5, by - 1.5, bw + 3, 9);
    const hg = ctx.createLinearGradient(0, by, 0, by + 6);
    const hc = e.boss ? ['#ff9a6a', '#ff5c3c', '#c22e12'] : e.physImmune ? ['#e6d4ff', '#b78cff', '#6e3ad9'] : e.elite ? ['#ffd98a', '#ffb84d', '#c97a1f'] : ['#ff8a7a', '#d92b1f', '#8f1408'];
    hg.addColorStop(0, hc[0]); hg.addColorStop(0.5, hc[1]); hg.addColorStop(1, hc[2]);
    ctx.fillStyle = hg; ctx.fillRect(x - bw / 2, by, bw * ratio, 6);
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x - bw / 2, by, bw * ratio, 2);
    ctx.fillStyle = 'rgba(0,0,0,.45)';
    for (let sIdx = 1; sIdx < 4; sIdx++) ctx.fillRect(x - bw / 2 + bw * sIdx / 4, by, 1.2, 6);
    if (e.named) { ctx.save(); ctx.strokeStyle = '#ffd76a'; ctx.globalAlpha = 0.55 + 0.3 * Math.sin(G.time * 5); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(x, e.y + 2, w * 0.52, 13, 0, 0, 7); ctx.stroke(); ctx.restore(); }
    if (e.elite || e.boss || e.midboss || e.named || e.physImmune) { ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.8)';
      ctx.strokeText(trText(e.name), x, by - 5); ctx.fillStyle = e.boss ? '#ff9a7a' : e.physImmune ? '#d9c2ff' : '#ffd76a'; ctx.fillText(trText(e.name), x, by - 5); }
    if (e.slowT > 0) { ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('❄', x + bw / 2 + 10, by + 7); }
    if ((e.bindT || 0) > 0) {   // 속박(빙결/창풍): 발밑 얼음·바람 고리
      ctx.save(); ctx.globalAlpha = 0.85; ctx.strokeStyle = '#7ae0ff'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(x, e.y + 4, w * 0.5, 10, 0, 0, 7); ctx.stroke();
      ctx.strokeStyle = '#d7f7ff'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.ellipse(x, e.y + 4, w * 0.5 + 4, 13, 0, 0, 7); ctx.stroke(); ctx.restore(); }
    if ((e.stunT || 0) > 0) { ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('💫', x, by - 8); }
  }
}
/* 이펙트가 속한 레인 깊이(y): 무기 높이 기준 이펙트는 발밑으로 환산 */
function efLaneY(ef) {
  return ['slash', 'moon', 'moonRift', 'thrust', 'spearThrust', 'muzzle', 'fireCast', 'railBeam', 'flameCone', 'hitfx', 'cast', 'spearSpin', 'flameBurst', 'realfx'].includes(ef.kind) ? ef.y + 72 : ef.y;
}
function drawEffect(ef, cam) {
  if (ef.t < 0) return;
  const x = ef.x - cam, p = clamp(ef.t / ef.life, 0, 1);
  const depRaw = depthAt(clamp(ef.y + 46, LANE_TOP, LANE_BOT));
  const dep = depRaw * 0.5;   // 이펙트 크기 절반 (판정 범위/범위 표시 원은 그대로)
  const pal = fxPal(ef.color);                                  // deep/main/light/core/accent — 흰색 도배 금지
  ctx.save(); ctx.globalCompositeOperation = 'source-over';  // 스킬 이펙트 투명도 제거: 가산 합성/페이드 없이 불투명
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  /* 입체 초승달 검기: 압출 그림자면 → 메인면(그라데이션) → 밝은 날면 → 얇은 코어선 */
  const crescent = (R, thick, a0, a1, alpha) => {
    // 선(stroke)이 아니라 면(fill)으로 채운 검날형 초승달: 양끝 뾰족, 가운데 두툼. 전부 불투명 솔리드.
    const N = 18, prof = t => Math.pow(Math.sin(Math.PI * clamp(t, 0.001, 0.999)), 0.62);
    const bladePath = (Rc, th, dx, dy) => {
      ctx.beginPath();
      for (let i = 0; i <= N; i++) { const t = i / N, a = a0 + (a1 - a0) * t, w = th * (0.06 + 0.94 * prof(t));
        const rr = Rc + w / 2, px = dx + Math.cos(a) * rr, py = dy + Math.sin(a) * rr;
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      for (let i = N; i >= 0; i--) { const t = i / N, a = a0 + (a1 - a0) * t, w = th * (0.06 + 0.94 * prof(t));
        const rr = Rc - w / 2; ctx.lineTo(dx + Math.cos(a) * rr, dy + Math.sin(a) * rr); }
      ctx.closePath();
    };
    ctx.globalAlpha = alpha;   // 휘두르기/베기 검기는 반투명 (호출부 alpha)
    // 3D 압출: 깊이(z) 방향으로 층층이 쌓아 옆면 두께가 보이게 (렌더링된 입체 검기)
    for (let zi = 3; zi >= 1; zi--) {
      bladePath(R, thick, -thick * 0.11 * zi, thick * 0.075 * zi);
      ctx.fillStyle = zi % 2 ? pal.deep : shade(pal.deep.startsWith('#') ? pal.deep : '#223', 18); ctx.fill();
    }
    bladePath(R, thick, thick * 0.10, thick * 0.22); ctx.fillStyle = pal.deep; ctx.fill();   // 그림자면
    const gr = ctx.createLinearGradient(-R, -R, R, R);   // 다색 그라데이션: 코어->밝은색->메인->두 번째 색->그림자
    gr.addColorStop(0, pal.core); gr.addColorStop(0.24, pal.light);
    gr.addColorStop(0.50, pal.main); gr.addColorStop(0.76, pal.alt); gr.addColorStop(1, pal.deep);
    bladePath(R, thick, 0, 0); ctx.fillStyle = gr; ctx.fill();                                // 메인 면
    const gr2 = ctx.createLinearGradient(-R, 0, R, 0);
    gr2.addColorStop(0, pal.alt); gr2.addColorStop(0.5, pal.core); gr2.addColorStop(1, pal.gold);
    bladePath(R - thick * 0.16, thick * 0.46, 0, 0); ctx.fillStyle = gr2; ctx.fill();         // 밝은 날면 띠 (다색)
    const gr3 = ctx.createLinearGradient(0, -R, 0, R);
    gr3.addColorStop(0, pal.gold); gr3.addColorStop(0.5, pal.core); gr3.addColorStop(1, pal.accent);
    bladePath(R + thick * 0.20, thick * 0.20, 0, 0); ctx.fillStyle = gr3; ctx.fill();         // 바깥 코어 엣지 면 (다색)
    // 바깥 날선 + 안쪽 액센트선 (면 위에 얹는 마감)
    ctx.globalAlpha = Math.min(1, alpha + 0.3);
    ctx.strokeStyle = pal.core; ctx.lineWidth = Math.max(3, thick * 0.14);
    ctx.beginPath(); ctx.arc(0, 0, R + thick * 0.46, a0 + 0.05, a1 - 0.05); ctx.stroke();
    ctx.strokeStyle = pal.accent; ctx.lineWidth = Math.max(2.4, thick * 0.10);
    ctx.beginPath(); ctx.arc(0, 0, R - thick * 0.44, a0 + 0.10, a1 - 0.10); ctx.stroke();
    // 날 따라 박힌 파편 다이아몬드 (불투명)
    ctx.globalAlpha = Math.min(1, alpha + 0.2);
    for (let i = 0; i < 5; i++) { const t = 0.14 + i * 0.18, a = a0 + (a1 - a0) * t;
      const rr = R + thick * (0.52 + 0.16 * prof(t)), sz = thick * (0.16 + 0.14 * prof(t));
      const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
      ctx.fillStyle = [pal.accent, pal.core, pal.gold, pal.alt, pal.light][i % 5];
      ctx.beginPath(); ctx.moveTo(px, py - sz); ctx.lineTo(px + sz * 0.55, py);
      ctx.lineTo(px, py + sz); ctx.lineTo(px - sz * 0.55, py); ctx.closePath(); ctx.fill(); }
  };
  /* 음영 구체 폭발 */
  const orbBlast = (cx, cy, R, alpha) => {
    const gr = ctx.createRadialGradient(cx - R * 0.38, cy - R * 0.42, R * 0.06, cx, cy, R);
    gr.addColorStop(0, pal.gold); gr.addColorStop(0.18, pal.core); gr.addColorStop(0.40, pal.light);
    gr.addColorStop(0.62, pal.main); gr.addColorStop(0.82, pal.alt); gr.addColorStop(1, pal.deep);
    ctx.globalAlpha = alpha; ctx.fillStyle = gr;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
    ctx.globalAlpha = Math.min(1, alpha + 0.25); ctx.strokeStyle = pal.accent; ctx.lineWidth = Math.max(2, R * 0.045);
    ctx.beginPath(); ctx.ellipse(cx, cy, R * 0.94, R * 0.68, 0, Math.PI * 0.72, Math.PI * 1.5); ctx.stroke();
    // 3D 림라이트 + 하이라이트 점 + 적도 링
    ctx.strokeStyle = pal.core; ctx.lineWidth = Math.max(2, R * 0.06);
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.97, Math.PI * 1.05, Math.PI * 1.75); ctx.stroke();
    ctx.fillStyle = pal.core; ctx.beginPath(); ctx.arc(cx - R * 0.40, cy - R * 0.44, R * 0.13, 0, 7); ctx.fill();
    ctx.strokeStyle = pal.light; ctx.lineWidth = Math.max(1.6, R * 0.035);
    ctx.beginPath(); ctx.ellipse(cx, cy + R * 0.18, R * 0.92, R * 0.30, 0, Math.PI * 0.08, Math.PI * 0.92); ctx.stroke();
  };
  /* 지면 토러스 링: 뒷호(어둡게, 먼저) + 앞호(밝게) + 두께 */
  const groundRing = (cx, cy, R, alpha, thick) => {
    ctx.globalAlpha = clamp(alpha, 0.25, 0.72); ctx.strokeStyle = pal.deep; ctx.lineWidth = thick;
    ctx.beginPath(); ctx.ellipse(cx, cy + thick * 0.5, R, R * 0.34, 0, Math.PI, 2 * Math.PI); ctx.stroke();
    const rg = ctx.createLinearGradient(cx - R, cy, cx + R, cy);
    rg.addColorStop(0, pal.deep); rg.addColorStop(0.3, pal.main); rg.addColorStop(0.55, pal.core);
    rg.addColorStop(0.8, pal.alt); rg.addColorStop(1, pal.accent);
    ctx.globalAlpha = clamp(alpha + 0.12, 0.3, 0.85); ctx.strokeStyle = rg; ctx.lineWidth = thick;
    ctx.beginPath(); ctx.ellipse(cx, cy, R, R * 0.34, 0, 0, Math.PI); ctx.stroke();
    ctx.globalAlpha = clamp(alpha + 0.2, 0.35, 0.92); ctx.strokeStyle = pal.core; ctx.lineWidth = thick * 0.36;
    ctx.beginPath(); ctx.ellipse(cx, cy - thick * 0.32, R * 0.99, R * 0.34, 0, Math.PI * 0.08, Math.PI * 0.92); ctx.stroke();
  };
  const groundGlow = (cx, cy, R, alpha) => {
    // 터졌을 때 바닥 영역은 반투명 (본체 이펙트는 불투명)
    ctx.globalAlpha = clamp(alpha, 0.18, 0.45); ctx.fillStyle = '#080418';
    ctx.beginPath(); ctx.ellipse(cx + R * 0.08, cy + R * 0.10, R, R * 0.26, 0, 0, 7); ctx.fill();
    const gg = ctx.createRadialGradient(cx, cy, 2, cx, cy, R);
    gg.addColorStop(0, pal.core); gg.addColorStop(0.45, pal.main); gg.addColorStop(0.78, pal.alt); gg.addColorStop(1, pal.deep);
    ctx.globalAlpha = clamp(alpha + 0.08, 0.22, 0.52); ctx.fillStyle = gg;
    ctx.beginPath(); ctx.ellipse(cx, cy, R * 0.82, R * 0.21, 0, 0, 7); ctx.fill();
    ctx.globalAlpha = clamp(alpha + 0.14, 0.26, 0.60); ctx.fillStyle = pal.gold;
    ctx.beginPath(); ctx.ellipse(cx - R * 0.16, cy - R * 0.05, R * 0.42, R * 0.11, 0, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  };

  /* ===== 1.5단계 스킬 VFX 공용 다층 프리미티브 (직업별 시그니처 팔레트 사용 · 흰색 도배 금지) ===== */
  const accPal = ef.accent ? fxPal(ef.accent) : pal;
  const runeCircle = (cx, cy, R, alpha, spin = 0, colA = pal, colB = accPal) => {   // 회전 마법진: 이중 원 + 룬 눈금 + 중심 보주
    if (alpha <= 0.01) return;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(1, 0.38); ctx.globalAlpha = alpha;
    ctx.lineWidth = Math.max(1.6, R * 0.04); ctx.strokeStyle = colA.main;
    ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.stroke();
    ctx.lineWidth = Math.max(1.2, R * 0.022); ctx.strokeStyle = colB.light;
    ctx.beginPath(); ctx.arc(0, 0, R * 0.82, 0, 7); ctx.stroke();
    ctx.rotate(spin);
    for (let i = 0; i < 12; i++) { const q = i / 12 * Math.PI * 2;
      ctx.strokeStyle = i % 2 ? colB.main : colA.light; ctx.lineWidth = Math.max(1.2, R * 0.03);
      ctx.beginPath(); ctx.moveTo(Math.cos(q) * R * 0.86, Math.sin(q) * R * 0.86); ctx.lineTo(Math.cos(q) * R * 0.99, Math.sin(q) * R * 0.99); ctx.stroke();
      ctx.fillStyle = i % 3 ? colB.core : colA.core;
      ctx.beginPath(); ctx.arc(Math.cos(q + 0.26) * R * 0.73, Math.sin(q + 0.26) * R * 0.73, Math.max(1.6, R * 0.032), 0, 7); ctx.fill(); }
    ctx.restore();
  };
  const streakBurst = (cx, cy, R, n, seed, col, alpha, width = 2) => {   // 중심에서 퍼지는 스파크 선
    if (alpha <= 0.01) return;
    ctx.save(); ctx.globalAlpha = alpha; ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const a = seeded(i * 13 + seed) * Math.PI * 2, r0 = R * (0.35 + seeded(i * 7 + seed) * 0.3), r1 = r0 + R * (0.22 + seeded(i * 5 + seed) * 0.42);
      ctx.strokeStyle = i % 3 ? col.light : col.core; ctx.lineWidth = width * (0.6 + seeded(i * 3 + seed) * 0.8);
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 0.75);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1 * 0.75); ctx.stroke(); }
    ctx.restore();
  };
  const arcWave = (cx, cy, R, a0, a1, thick, col, alpha) => {   // 지면 부채꼴 충격파 호 (3겹)
    if (alpha <= 0.01) return;
    ctx.save(); ctx.globalAlpha = alpha; ctx.lineCap = 'round';
    ctx.strokeStyle = col.deep; ctx.lineWidth = thick * 1.5;
    ctx.beginPath(); ctx.ellipse(cx, cy, R, R * 0.46, 0, a0, a1); ctx.stroke();
    ctx.strokeStyle = col.main; ctx.lineWidth = thick;
    ctx.beginPath(); ctx.ellipse(cx, cy, R * 0.99, R * 0.46, 0, a0, a1); ctx.stroke();
    ctx.strokeStyle = col.core; ctx.lineWidth = Math.max(1, thick * 0.36);
    ctx.beginPath(); ctx.ellipse(cx, cy, R * 1.0, R * 0.46, 0, a0 + 0.06, a1 - 0.06); ctx.stroke();
    ctx.restore();
  };
  const shards = (cx, cy, R, n, seed, colA, colB, alpha) => {   // 다이아 조각 파편
    if (alpha <= 0.01) return;
    ctx.save();
    for (let i = 0; i < n; i++) {
      const a = seeded(i * 17 + seed) * Math.PI * 2, d = R * (0.22 + p * (0.42 + seeded(i * 9 + seed) * 0.5));
      const px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d * 0.62 - p * R * 0.32;
      const sz = Math.max(1.6, R * (0.032 + seeded(i * 5 + seed) * 0.04)) * (1 - p * 0.4);
      ctx.globalAlpha = alpha; ctx.fillStyle = i % 2 ? colA : colB;
      ctx.save(); ctx.translate(px, py); ctx.rotate(a + p * 5);
      ctx.beginPath(); ctx.moveTo(0, -sz * 1.5); ctx.lineTo(sz * 0.8, 0); ctx.lineTo(0, sz * 1.5); ctx.lineTo(-sz * 0.8, 0); ctx.closePath(); ctx.fill();
      ctx.restore(); }
    ctx.restore();
  };
  const lightPillar = (cx, topY, botY, w, col, alpha) => {   // 수직 성광 기둥 (가로 그라데이션 원통)
    if (alpha <= 0.01) return;
    const gr = ctx.createLinearGradient(cx - w, 0, cx + w, 0);
    gr.addColorStop(0, col.deep); gr.addColorStop(0.22, col.main); gr.addColorStop(0.48, col.core);
    gr.addColorStop(0.72, col.light); gr.addColorStop(1, col.deep);
    ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = gr;
    ctx.beginPath(); ctx.moveTo(cx - w * 0.6, topY); ctx.lineTo(cx + w * 0.6, topY);
    ctx.lineTo(cx + w, botY); ctx.lineTo(cx - w, botY); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = Math.min(1, alpha + 0.2); ctx.fillStyle = col.core;
    ctx.beginPath(); ctx.ellipse(cx, botY, w * 0.9, w * 0.26, 0, 0, 7); ctx.fill();
    ctx.restore();
  };

  if (ef.kind === 'realfx') { // 직업별 실제 이미지 이펙트 (검사 초승달과 같은 방식)
    const grow = 0.72 + Math.sin(Math.min(1, p * 1.15) * Math.PI * 0.5) * 0.38;
    const sz = ef.r * depRaw * grow;
    const yy = ef.y - (ef.rise ? ef.rise * p * depRaw : 0);
    const alpha = ef.fx === 'fx-dove' ? Math.sin(Math.min(1, p * 1.2) * Math.PI) * 0.96 : (p < 0.72 ? 1 : 1 - (p - 0.72) / 0.28);
    ctx.translate(x, yy); ctx.scale(ef.dir || 1, 1);
    drawFxImg(ef.fx, 0, 0, sz, sz * (ef.fx === 'fx-muzzle' ? 0.73 : 1), ef.rot || 0, Math.max(0, alpha));
  } else if (ef.kind === 'slash' && ef.fx === 'spearman') {
    // 창술사: 전방 수평 찌르기 궤적 — 가슴 높이에서 앞으로 곧게 뻗는 뾰족한 관통선 (위아래 호 아님)
    const R = ef.r * dep, ext = 0.35 + 0.65 * (1 - Math.pow(1 - p, 2.4));
    const fade = p < 0.65 ? 1 : 1 - (p - 0.65) / 0.35;
    ctx.translate(x, ef.y); ctx.scale(ef.dir, 1);
    const tipX = R * ext, thick = Math.max(5, R * 0.085) * (1 - p * 0.45);
    const grad = ctx.createLinearGradient(0, 0, tipX, 0);
    grad.addColorStop(0, pal.deep); grad.addColorStop(0.45, pal.main);
    grad.addColorStop(0.8, pal.light); grad.addColorStop(1, pal.core);
    ctx.globalAlpha = 0.55 * fade; ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-R * 0.12, -thick * 0.55);
    ctx.quadraticCurveTo(tipX * 0.55, -thick, tipX, 0);
    ctx.quadraticCurveTo(tipX * 0.55, thick, -R * 0.12, thick * 0.55);
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 0.9 * fade; ctx.strokeStyle = pal.core; ctx.lineWidth = Math.max(1.8, R * 0.022); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(tipX, 0); ctx.stroke();
    ctx.globalAlpha = 1;
  } else if (ef.kind === 'slash') { // 검사 칼 궤적 제거됨 — 그리지 않음
  } else if (ef.kind === 'wave') {
    // 그라데이션 검기 제거됨 — 무기 이미지 이펙트(slash/moon)로 대체
  } else if (ef.kind === 'blast') {
    const R = ef.r * dep * (0.35 + p * 0.85);
    groundGlow(x, ef.y + 8, R * 0.92, (1 - p) * 0.55);
    orbBlast(x, ef.y - 26 * dep, R, 0.28 + (1 - p) * 0.34);   // 폭발 영역은 반투명
  } else if (ef.kind === 'ring') {
    for (let i = 0; i < 2; i++) { const q = clamp(p * 1.25 - i * 0.14, 0, 1); if (q <= 0) continue;
      groundRing(x, ef.y + 28, Math.max(4, ef.r * dep * q), (1 - q) * (0.75 - i * 0.2), (12 - i * 3) * dep); }
    // 돔: 세로 그라데이션 + 경선으로 입체감
    const R = ef.r * dep * p;
    // 돔 반투명 막은 제거 (투명도 제거) — 경선 스트로크만 남김
    ctx.strokeStyle = pal.light; ctx.lineWidth = 3 * dep;
    for (let i = -2; i <= 2; i++) { ctx.globalAlpha = 0.5;
      ctx.beginPath(); ctx.ellipse(x + i * R * 0.34, ef.y + 28, R * (1 - Math.abs(i) * 0.30), R * 0.85, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke(); }
  } else if (ef.kind === 'rain') {
    const fall = clamp(ef.t / (ef.life - 0.06), 0, 1), R = 62 * dep;
    // 착탄 예고 링은 반투명 유지, 그라데이션 대신 단색 2겹 (융단 24발 동시 렌더 경량화)
    ctx.globalAlpha = clamp(0.35 + fall * 0.4, 0.25, 0.72); ctx.strokeStyle = pal.deep; ctx.lineWidth = 4.5 * dep;
    ctx.beginPath(); ctx.ellipse(x, ef.y + 4 + 2.2 * dep, R, R * 0.34, 0, Math.PI, 2 * Math.PI); ctx.stroke();
    ctx.globalAlpha = clamp(0.45 + fall * 0.4, 0.3, 0.85); ctx.strokeStyle = pal.main;
    ctx.beginPath(); ctx.ellipse(x, ef.y + 4, R, R * 0.34, 0, 0, Math.PI); ctx.stroke();
    ctx.globalAlpha = clamp(0.5 + fall * 0.4, 0.35, 0.92); ctx.strokeStyle = pal.core; ctx.lineWidth = 1.7 * dep;
    ctx.beginPath(); ctx.ellipse(x, ef.y + 4 - 1.4 * dep, R * 0.99, R * 0.34, 0, Math.PI * 0.08, Math.PI * 0.92); ctx.stroke();
    ctx.globalAlpha = 0.42; ctx.fillStyle = pal.main;
    ctx.beginPath(); ctx.ellipse(x, ef.y + 4, R * fall, R * fall * 0.32, 0, 0, 7); ctx.fill();
    const dirR = ef.dir || 1;
    let hx, hy;
    if (ef.fx === 'spearRain') { hx = x - dirR * 340 * (1 - fall); hy = ef.y - 300 * (1 - fall) - 40; }   // 위에서 아래로 꽂히는 창 (천창 폭우)
    else if (ef.fx === 'bomb') { hx = x - dirR * 300 * (1 - fall); hy = ef.y - 24 - Math.sin(fall * Math.PI) * 300; }
    else { hx = x + 150 * (1 - fall); hy = ef.y - 340 * (1 - fall) - 20; }
    if (ef.fx === 'meteor') {
      // [1.55] 메테오 착탄 예고: 검은 타원 얼룩 대신 따뜻한 용암 빛 번짐(가산) — 착탄 후에는 크레이터/플룸 시트가 이어받는다
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const mg = ctx.createRadialGradient(x, ef.y + 6, 1, x, ef.y + 6, (28 + fall * 46) * dep);
      mg.addColorStop(0, `rgba(255,170,80,${0.28 + fall * 0.26})`); mg.addColorStop(0.55, `rgba(255,110,40,${0.16 + fall * 0.16})`); mg.addColorStop(1, 'rgba(255,80,20,0)');
      ctx.fillStyle = mg; ctx.beginPath(); ctx.ellipse(x, ef.y + 6, (28 + fall * 46) * dep, (10 + fall * 16) * dep, 0, 0, 7); ctx.fill();
      ctx.restore(); ctx.globalAlpha = 1;
    } else {
      ctx.globalAlpha = 1; ctx.fillStyle = '#06030f';
      ctx.beginPath(); ctx.ellipse(x, ef.y + 6, (18 + fall * 44) * dep, (6 + fall * 14) * dep, 0, 0, 7); ctx.fill();
    }
    // 낙하 궤적: 어두운 면/메인/밝은 면 3겹 원통
    const trail = (x2, y2, wdt) => {
      [[wdt * 0.4, pal.deep, 0.7], [0, pal.main, 0.9], [-wdt * 0.36, pal.light, 0.75]].forEach(([dy, col, a]) => {
        const tg = ctx.createLinearGradient(x2, y2 + dy, hx, hy + dy);
        tg.addColorStop(0, pal.deep); tg.addColorStop(0.45, col); tg.addColorStop(0.8, pal.alt); tg.addColorStop(1, pal.core);
        ctx.globalAlpha = 1; ctx.strokeStyle = tg; ctx.lineWidth = wdt * 0.72;   // 떨어지는 것(메테오/폭탄)은 궤적까지 불투명
        ctx.beginPath(); ctx.moveTo(x2, y2 + dy); ctx.lineTo(hx, hy + dy * 0.4); ctx.stroke();
      });
    };
    if (ef.fx === 'spearRain') { // 천창 폭우: 창 1자루만, 위에서 아래로 대각으로 꽂힘 (잔상 복제 없음)
      drawWeapon('spearman', hx, hy, WEAPON_LEN.spearman * 1.05 * depRaw,
        Math.atan2(300, dirR * 340), 0.96);
    } else if (ef.fx === 'bomb') { // 융단 폭격: 곡사로 날아오는 폭탄 + 연기 궤적
      for (let i = 1; i <= 4; i++) { const bf = clamp(fall - i * 0.07, 0, 1);
        const bx2 = x - dirR * 300 * (1 - bf), by2 = ef.y - 24 - Math.sin(bf * Math.PI) * 300;
        const sr = (15 - i * 2) * dep, sg = ctx.createRadialGradient(bx2 - sr * 0.3, by2 - sr * 0.3, 1, bx2, by2, sr);
        sg.addColorStop(0, '#cbb9a0'); sg.addColorStop(0.45, '#8a7a72'); sg.addColorStop(1, '#4a4258');
        ctx.globalAlpha = 0.85 - i * 0.13; ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(bx2, by2, sr, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1;
      drawBullet('shell', hx, hy, 82 * dep, Math.atan2(-Math.cos(fall * Math.PI) * 1.18, dirR), 1); // 융단 폭격=신관·꼬리날개 박격포탄 이미지, 궤적 방향으로 회전
    } else { // 메테오: 둥근 구형 운석 (머리=좌하단, 꼬리=우상단이라 낙하 방향 그대로, 뒤집지 않음)
      for (let i = 1; i <= 5; i++) { const bf = clamp(fall - i * 0.055, 0, 1);
        const bx2 = x + 150 * (1 - bf) + 60, by2 = ef.y - 340 * (1 - bf) - 70;
        const sr = (26 - i * 3) * dep, sg = ctx.createRadialGradient(bx2, by2, 1, bx2, by2, sr);
        sg.addColorStop(0, i % 2 ? '#ffb84d' : '#cbb9a0'); sg.addColorStop(0.5, i % 2 ? '#e85d1a' : '#8a7a72'); sg.addColorStop(1, 'rgba(74,66,88,0)');
        ctx.globalAlpha = 0.75 - i * 0.11; ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(bx2, by2, sr, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1;
      const ms = 196 * dep;
      const okM = drawFxImg('fx-meteor', hx, hy, ms, ms * 0.96, -0.08, 1);   // 매 프레임 ctx.filter는 비싸서 제거
      if (!okM) orbBlast(hx, hy, 58 * dep, 0.95);
    }
  } else if (ef.kind === 'chargeTele') {
    // 공격범위/터지는 영역만 반투명 (스킬 본체는 불투명·화려하게) — 바닥이 비치는 경고 레인
    ctx.globalCompositeOperation = 'source-over';
    const x2 = x + ef.dir * ef.r, rx = Math.min(x, x2);
    const pulse = 0.5 + 0.5 * Math.sin(G.time * 18);
    const gr = ctx.createLinearGradient(0, ef.y - 34, 0, ef.y + 28);
    gr.addColorStop(0, `rgba(255,90,50,${0.10 + pulse * 0.06})`);
    gr.addColorStop(0.5, `rgba(255,60,35,${0.20 + pulse * 0.08})`);
    gr.addColorStop(1, `rgba(255,45,25,${0.12 + pulse * 0.05})`);
    ctx.fillStyle = gr; ctx.fillRect(rx, ef.y - 34, ef.r, 62);
    // 진행도: 돌진이 가까워질수록 진하게 차오름
    ctx.fillStyle = `rgba(255,70,40,${0.10 + p * 0.22})`;
    ctx.fillRect(ef.dir > 0 ? rx : rx + ef.r * (1 - p), ef.y - 34, ef.r * p, 62);
    // 위/아래 경계선 + 점선 테두리
    ctx.strokeStyle = `rgba(255,110,70,${0.75 + pulse * 0.25})`; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(rx, ef.y - 34); ctx.lineTo(rx + ef.r, ef.y - 34);
    ctx.moveTo(rx, ef.y + 28); ctx.lineTo(rx + ef.r, ef.y + 28); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,150,110,.55)'; ctx.lineWidth = 1.5; ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -G.time * 60 * ef.dir;
    ctx.strokeRect(rx, ef.y - 34, ef.r, 62); ctx.setLineDash([]);
    // 디테일: 레인 안 해저드 스트라이프(클립) + 흐르는 셰브론 + 경계 틱 + 끝 화살촉
    ctx.save(); ctx.beginPath(); ctx.rect(rx, ef.y - 34, ef.r, 62); ctx.clip();
    ctx.strokeStyle = 'rgba(255,120,70,.16)'; ctx.lineWidth = 9;
    const off = ((G.time * 90 * ef.dir) % 44 + 44) % 44;
    for (let sx = rx - 62 + off; sx < rx + ef.r + 62; sx += 44) {
      ctx.beginPath(); ctx.moveTo(sx, ef.y + 30); ctx.lineTo(sx + 34 * ef.dir, ef.y - 36); ctx.stroke(); }
    ctx.strokeStyle = `rgba(255,190,150,${0.45 + pulse * 0.3})`; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const cx3 = x + ef.dir * (70 + ((i * 96 + G.time * 150) % 430));
      if (cx3 < rx + 14 || cx3 > rx + ef.r - 14) continue;
      ctx.beginPath(); ctx.moveTo(cx3 - ef.dir * 9, ef.y - 16); ctx.lineTo(cx3 + ef.dir * 7, ef.y - 3);
      ctx.lineTo(cx3 - ef.dir * 9, ef.y + 10); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,160,120,.7)'; ctx.lineWidth = 2;
    for (let tx = rx + 26; tx < rx + ef.r - 10; tx += 52) {
      ctx.beginPath(); ctx.moveTo(tx, ef.y - 34); ctx.lineTo(tx, ef.y - 26);
      ctx.moveTo(tx, ef.y + 28); ctx.lineTo(tx, ef.y + 20); ctx.stroke(); }
    const tipX = x + ef.dir * ef.r;
    ctx.fillStyle = `rgba(255,110,70,${0.65 + pulse * 0.3})`;
    ctx.beginPath(); ctx.moveTo(tipX, ef.y - 3); ctx.lineTo(tipX - ef.dir * 20, ef.y - 24);
    ctx.lineTo(tipX - ef.dir * 20, ef.y + 18); ctx.closePath(); ctx.fill();
    ctx.fillStyle = `rgba(255,170,140,${0.75 + pulse * 0.25})`; ctx.font = '900 22px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(ef.dir > 0 ? '▶▶▶' : '◀◀◀', x + ef.dir * 90, ef.y - 42);
  } else if (ef.kind === 'shockwave') {
    for (let i = 0; i < 2; i++) { const q = clamp(p * 1.2 - i * 0.13, 0, 1); if (q <= 0) continue;
      groundRing(x, ef.y + 4, 24 + ef.r * dep * q, (1 - q) * 0.7, (9 - i * 2.5) * dep); }
    // 충격파 먼지/파편: 흙색+소재색 다톤
    for (let i = 0; i < 12; i++) {
      const aa = seeded(i * 17 + ef.r) * Math.PI * 2, dist = ef.r * dep * p * (0.5 + seeded(i * 23) * 0.7);
      const px2 = x + Math.cos(aa) * dist, py2 = ef.y + 4 + Math.sin(aa) * dist * 0.3 - p * 26 * dep;
      const sr = (10 + seeded(i * 11) * 16) * dep * (0.6 + p * 0.8);
      const dg = ctx.createRadialGradient(px2, py2, 1, px2, py2, sr);
      dg.addColorStop(0, i % 3 ? '#e8d3ac' : pal.light); dg.addColorStop(0.55, i % 3 ? '#a07a4e' : pal.main);
      dg.addColorStop(1, 'rgba(70,48,28,0)');
      ctx.globalAlpha = (0.6 - p * 0.35); ctx.fillStyle = dg;
      ctx.beginPath(); ctx.ellipse(px2, py2, sr * 1.3, sr * 0.7, 0, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (ef.kind === 'pillar') {
    // 원통 기둥: 가로 그라데이션(어둠-메인-코어-메인-어둠) + 나선 밴드 + 바닥 토러스
    const pw = ef.r * dep * (0.6 + p * 0.55), top = ef.y - 240, bot = ef.y + 4;
    const gr = ctx.createLinearGradient(x - pw, 0, x + pw, 0);
    gr.addColorStop(0, pal.deep); gr.addColorStop(0.20, pal.alt);
    gr.addColorStop(0.40, pal.main); gr.addColorStop(0.52, pal.gold);
    gr.addColorStop(0.64, pal.light); gr.addColorStop(0.84, pal.accent); gr.addColorStop(1, pal.deep);
    ctx.globalAlpha = 0.72; ctx.fillStyle = gr;   // 빛기둥 = 반투명
    ctx.beginPath();
    ctx.moveTo(x - pw, bot); ctx.lineTo(x - pw * 0.72, top + 40);
    ctx.quadraticCurveTo(x, top - 26, x + pw * 0.72, top + 40); ctx.lineTo(x + pw, bot);
    ctx.ellipse(x, bot, pw, pw * 0.26, 0, 0, Math.PI); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = pal.light; ctx.lineWidth = 3.4 * dep;
    for (let i = 0; i < 3; i++) { const yy = bot - ((G.time * 200 + i * 85) % 230);
      ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.ellipse(x, yy, pw * (0.82 - (bot - yy) / 380 * 0.18), pw * 0.20, 0, Math.PI * 0.05, Math.PI * 0.95); ctx.stroke(); }
    groundRing(x, bot, pw, Math.sin(p * Math.PI) * 0.85, 5 * dep);
    for (let i = 0; i < 12; i++) { const a = i * 2.4 + G.time * 3, rr = ef.r * dep * (0.5 + seeded(i * 7) * 0.6);
      const px2 = x + Math.cos(a) * rr, py2 = ef.y - ((G.time * 150 + i * 40) % 210);
      ctx.globalAlpha = 1; ctx.fillStyle = i % 3 ? pal.light : pal.accent;
      ctx.beginPath(); ctx.arc(px2, py2, 3.4, 0, 7); ctx.fill();
      ctx.fillStyle = pal.core; ctx.beginPath(); ctx.arc(px2 - 1, py2 - 1, 1.5, 0, 7); ctx.fill(); }
  } else if (ef.kind === 'moon') { // 월광검: 초승달 1개만, 내려치기 방향으로 기울며 전진 (작은 초승달/검 잔상 없음)
    ctx.translate(x, ef.y); ctx.scale(ef.dir, 1);
    const mh = ef.r * depRaw * 1.18, mw = mh * 0.33;
    const rot = -0.45 + p * 0.55;   // 대각선 베기 기울기 변화 (허리 높이로 가로질러 나감)
    if (!drawFxImg('fx-moon', 0, 0, mw, mh, rot, 0.80)) {
      ctx.globalAlpha = 0.55; ctx.fillStyle = pal.main;
      ctx.beginPath(); ctx.ellipse(0, 0, mw * 0.7, mh * 0.5, rot, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    }
  } else if (ef.kind === 'thrust') { // 궤적 제거됨
  } else if (ef.kind === 'swordfall') { // 대검 이미지 자체만 떨어짐 (궤적선/링 없음)
    const fall = clamp(ef.t / (ef.life - 0.08), 0, 1);
    const sx = x + 70 * (1 - fall), sy = ef.y - 330 * (1 - fall);
    ctx.translate(sx, sy); ctx.rotate(0.42);
    drawWeapon('swordsman', 0, -40 * depRaw, (ef.big ? 105 : 78) * depRaw, Math.PI / 2, 1);
  } else if (ef.kind === 'vortex') {
    // 그라데이션 소용돌이 제거됨 — 회전 창격은 spearSpin의 실제 은창 회전으로만 표시
  } else if (ef.kind === 'ice') { // 빙결 폭발: 실제 얼음 결정 에셋이 솟아오름
    groundGlow(x, ef.y + 8, ef.r * dep * p * 0.9, (1 - p) * 0.55);
    const grow = Math.sin(Math.min(1, p * 1.7) * Math.PI / 2);
    const fade = 1 - Math.max(0, p - 0.62) / 0.38;
    // 뒤줄(작고 어둡게) → 앞줄(크게) 순서로 얼음 군집
    const clusters = [[-0.78,0.62,-0.16],[-0.42,0.95,-0.07],[0,1.25,0],[0.42,0.95,0.07],[0.78,0.62,0.16],[-0.62,0.5,0.22],[0.62,0.5,-0.22]];
    clusters.forEach(([off, k, tilt], i) => {
      const bx = x + off * ef.r * dep * 0.92;
      const hh = 265 * dep * k * grow;
      const ww = hh * 0.99;
      const ok = drawFxImg('fx-ice', bx, ef.y + 10 - (i % 2) * 6 * dep, ww, hh, tilt, 0.62 * fade, 1);   // 얼음 솟아오름 = 반투명
      if (!ok) { ctx.globalAlpha = 0.5 * fade; ctx.fillStyle = pal.light;
        ctx.beginPath(); ctx.ellipse(bx, ef.y - hh * 0.4, 14 * dep, hh * 0.42, tilt, 0, 7); ctx.fill(); }
    });
    // 흩날리는 얼음 파편
    for (let i = 0; i < 10; i++) { const a = seeded(i * 31) * Math.PI * 2, rr = ef.r * dep * (0.3 + seeded(i * 17) * 0.7) * p;
      ctx.globalAlpha = 0.7; ctx.fillStyle = i % 2 ? pal.light : pal.core;
      ctx.save(); ctx.translate(x + Math.cos(a) * rr, ef.y - 30 * dep - Math.abs(Math.sin(a)) * 120 * dep * p);
      ctx.rotate(a + G.time * 6); ctx.beginPath(); ctx.ellipse(0, 0, 2.6 * dep, 5.5 * dep, 0, 0, 7); ctx.fill(); ctx.restore(); }
  } else if (ef.kind === 'holy') { // 신성 폭발: 실제 성십자 이미지+부드러운 빛 번짐 (삼각 광선/십자 도형 없음)
    groundGlow(x, ef.y + 6, ef.r * dep * p * 0.8, (1 - p) * 0.55);
    orbBlast(x, bodyCenterY(ef.y), ef.r * dep * (0.35 + p * 0.55), 0.30 + (1 - p) * 0.30);
    drawFxImg('fx-holy', x, bodyCenterY(ef.y) - 18 * dep, 320 * dep * (0.6 + p * 0.5), 300 * dep * (0.6 + p * 0.5), 0, 1);
  } else if (ef.kind === 'healfx' || ef.kind === 'blessfx') {
    groundRing(x, ef.y + 4, ef.r * dep * (0.6 + p * 0.5), Math.sin(p * Math.PI) * 0.9, 5.5 * dep);
    if (ef.kind === 'blessfx') { // 축복: 부드러운 반투명 돔 그라데이션 + 후광 (패싯 삼각형 없음)
      const cy3 = bodyCenterY(ef.y);
      const dg2 = ctx.createRadialGradient(x, cy3, 4, x, cy3, ef.r * dep * 1.15);
      dg2.addColorStop(0, pal.core); dg2.addColorStop(0.55, pal.light); dg2.addColorStop(1, pal.deep);
      ctx.globalAlpha = 0.30; ctx.fillStyle = dg2;
      ctx.beginPath(); ctx.ellipse(x, cy3 + ef.r * dep * 0.55, ef.r * dep * 1.02, ef.r * dep * 1.28, 0, Math.PI, 0); ctx.closePath(); ctx.fill();
      // 후광 토러스
      const hy = headY(ef.y) - 24 * dep;
      ctx.globalAlpha = 0.6; ctx.strokeStyle = pal.deep; ctx.lineWidth = 6 * dep;   // 축복 = 반투명
      ctx.beginPath(); ctx.ellipse(x, hy + 4 * dep, 34 * dep, 10 * dep, 0, 0, Math.PI); ctx.stroke();
      ctx.globalAlpha = 0.65; ctx.strokeStyle = pal.light; ctx.lineWidth = 5 * dep;
      ctx.beginPath(); ctx.ellipse(x, hy, 34 * dep, 10 * dep, 0, Math.PI, 2 * Math.PI); ctx.stroke();
      ctx.strokeStyle = pal.core; ctx.lineWidth = 2 * dep;
      ctx.beginPath(); ctx.ellipse(x, hy - 3 * dep, 33 * dep, 9.5 * dep, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    }
    for (let i = 0; i < 5; i++) {
      const px2 = x + Math.sin(i * 2.5 + G.time * 2) * ef.r * dep * 0.72, py2 = ef.y - ((G.time * 120 + i * 37) % 150) * dep;
      ctx.globalAlpha = 0.65;   // 치유의 빛/축복 = 반투명
      if (ef.kind === 'healfx') {   // 치유: 십자 도형 대신 부드러운 빛방울
        const hg = ctx.createRadialGradient(px2 - 1.5, py2 - 2, 1, px2, py2, 8);
        hg.addColorStop(0, pal.core); hg.addColorStop(0.55, pal.light); hg.addColorStop(1, pal.deep);
        ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(px2, py2, 6.5, 0, 7); ctx.fill();
      } else {
        ctx.fillStyle = pal.main; ctx.beginPath(); ctx.arc(px2, py2, 4.4, 0, 7); ctx.fill();
        ctx.fillStyle = pal.core; ctx.beginPath(); ctx.arc(px2 - 1.4, py2 - 1.6, 1.9, 0, 7); ctx.fill();
      }
    }
  } else if (ef.kind === 'muzzle') { // 총 복제 없음: 머즐 플래시 이미지(realfx)만 사용
  } else if (ef.kind === 'cast') { // 무기 오버레이 없음 (잔상 방지)
  } else if (ef.kind === 'hitfx') { // 판정 결과: 스킬마다 다른 명중 자국 (공통 파편 폭발 교체)
    const cy2 = bodyCenterY(ef.y), R = ef.r * dep * (0.6 + p * 0.55), a = 1 - p * 0.6;
    ctx.translate(x, cy2); ctx.scale(ef.dir || 1, 1);
    const poly = (pts, col, al, dx = 0, dy = 0) => { ctx.globalAlpha = al;
      const xs = pts.map(q => q[0] + dx), ys = pts.map(q => q[1] + dy);
      const pg = ctx.createLinearGradient(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys));
      pg.addColorStop(0, pal.deep); pg.addColorStop(0.38, col); pg.addColorStop(0.72, pal.alt); pg.addColorStop(1, pal.core);
      ctx.fillStyle = pg; ctx.beginPath();
      pts.forEach(([px2, py2], i) => i ? ctx.lineTo(px2 + dx, py2 + dy) : ctx.moveTo(px2 + dx, py2 + dy)); ctx.closePath(); ctx.fill(); };
    if (ef.fx === 'cut' || ef.fx === 'xcut') {   // 1.5단계: 다층 베기 자국 (어두운 밑면 + 메인 궤적 + 밝은 코어 날)
      ctx.save(); ctx.globalAlpha = a * 0.95; ctx.lineCap = 'round';
      const strokes = ef.fx === 'xcut' ? [-0.62, 0.62] : [-0.42];
      strokes.forEach(ang => {
        ctx.save(); ctx.rotate(ang);
        const lg = ctx.createLinearGradient(-R, 0, R, 0);
        lg.addColorStop(0, pal.deep); lg.addColorStop(0.45, pal.main); lg.addColorStop(0.8, pal.light); lg.addColorStop(1, pal.core);
        ctx.strokeStyle = lg; ctx.lineWidth = Math.max(3, R * 0.13);
        ctx.beginPath(); ctx.moveTo(-R * 0.95, 0); ctx.quadraticCurveTo(0, -R * 0.14, R * 0.95, 0); ctx.stroke();
        ctx.strokeStyle = pal.core; ctx.lineWidth = Math.max(1.2, R * 0.045);
        ctx.beginPath(); ctx.moveTo(-R * 0.85, 0); ctx.quadraticCurveTo(0, -R * 0.14, R * 0.85, 0); ctx.stroke();
        ctx.restore(); });
      ctx.restore();
    } else if (ef.fx === 'stun') {   // 검파진: 기절 충격 — 충격 고리 + 회전 별
      ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = pal.light; ctx.lineWidth = Math.max(2, R * 0.08);
      ctx.beginPath(); ctx.arc(0, 0, R * (0.5 + p * 0.5), 0, 7); ctx.stroke();
      ctx.font = `bold ${Math.round(22 * depRaw * 0.5)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = accPal.core;
      ctx.fillText('💫', 0, -R * 0.9 - p * 16); ctx.restore();
    }
    else if (ef.fx === 'pierce') {   // 창 관통: 무기 복제 없음, 뚫린 자국+바람결만
      ctx.globalAlpha = 0.9; ctx.lineCap = 'round';
      const pg2 = ctx.createLinearGradient(-R, 0, R, 0);
      pg2.addColorStop(0, pal.deep); pg2.addColorStop(0.55, pal.core); pg2.addColorStop(1, pal.main);
      ctx.strokeStyle = pg2; ctx.lineWidth = Math.max(2, R * 0.07);
      ctx.beginPath(); ctx.moveTo(-R * 0.9, 0); ctx.lineTo(R * 0.9, 0); ctx.stroke();
      ctx.globalAlpha = 0.55; ctx.lineWidth = Math.max(1.2, R * 0.035);
      [-1, 1].forEach(sg => { ctx.beginPath(); ctx.moveTo(-R * 0.5, sg * R * 0.22); ctx.quadraticCurveTo(R * 0.2, sg * R * 0.30, R * 0.8, sg * R * 0.10); ctx.stroke(); });
    } else if (ef.fx === 'spiral') {   // 회전 창격 명중: 무기 복제 없음, 회전 바람결 호만
      ctx.globalAlpha = 0.75; ctx.lineCap = 'round'; ctx.strokeStyle = pal.light; ctx.lineWidth = Math.max(2.5, R * 0.09);
      ctx.beginPath(); ctx.arc(0, 0, R * 0.85, p * 5.2, p * 5.2 + 2.4); ctx.stroke();
      ctx.globalAlpha = 0.5; ctx.strokeStyle = pal.core; ctx.lineWidth = Math.max(1.5, R * 0.045);
      ctx.beginPath(); ctx.arc(0, 0, R * 0.62, p * 5.2 + 0.6, p * 5.2 + 2.8); ctx.stroke();
    } else if (ef.fx === 'flame' || ef.fx === 'arcane' || ef.fx === 'frost' || ef.fx === 'holy') {
      // 소재 실제 이미지로 명중 표시 (삼각/다이아/십자 도형 없음)
      const key = ef.fx === 'flame' ? 'fx-flame' : ef.fx === 'arcane' ? 'fx-orb' : ef.fx === 'frost' ? 'fx-ice' : 'fx-holy';
      drawFxImg(key, 0, -R * 0.15, R * 2.1, R * 2.1, 0, ef.fx === 'frost' ? 0.72 : 0.95);
    } else if (ef.fx === 'bullet' || ef.fx === 'pellet') {                  // 탄흔: 관통탄=한 점+방사 스파크 / 산탄=펠릿 구멍 무리
      const holes = ef.fx === 'bullet' ? [[0, 0, 1]] : [[0, 0, 1], [-0.4, -0.34, 0.7], [0.36, -0.42, 0.75], [-0.3, 0.4, 0.65], [0.44, 0.3, 0.7], [0.02, -0.62, 0.55]];
      holes.forEach(([hx, hy, k]) => {
        ctx.globalAlpha = 1; ctx.fillStyle = '#14101e';
        ctx.beginPath(); ctx.ellipse(hx * R, hy * R, R * 0.17 * k, R * 0.22 * k, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = pal.light; ctx.lineWidth = 3 * dep;
        ctx.beginPath(); ctx.ellipse(hx * R, hy * R, R * 0.24 * k, R * 0.30 * k, 0, Math.PI * 0.9, Math.PI * 1.9); ctx.stroke();
        for (let i = 0; i < 6; i++) { const aa = i * 1.7 + hx * 5, rr2 = R * 0.55 * k * (0.5 + p);
          ctx.globalAlpha = 0.85; ctx.fillStyle = i % 2 ? pal.gold : pal.core;
          ctx.beginPath(); ctx.arc(hx * R + Math.cos(aa) * rr2, hy * R + Math.sin(aa) * rr2 * 0.8, Math.max(1.4, R * 0.045), 0, 7); ctx.fill(); } });
    } else if (ef.fx === 'craterHit' && vfxReady('mt_crater')) {
      // [1.55] 메테오 명중: 갈색 타원 파편 클러스터 대신 작은 용암 크레이터 데칼(스크린) + 불티(가산)
      const ah = 1 - p * 0.7;
      ctx.globalAlpha = 1;
      drawVfxSheet('mt_crater', 0, 56, R * 2.4, R * 2.4 * 0.44, clamp(0.12 + p * 0.85, 0, 0.999), 0.95 * ah, 0, 0.5, 'screen');
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 8; i++) { const aa = i / 8 * Math.PI * 2 + 0.4, rr = R * (0.35 + p * 0.95) * (0.65 + seeded(i * 7 + 3) * 0.4);
        const ex = Math.cos(aa) * rr, ey = Math.sin(aa) * rr * 0.45 - p * R * 0.5, sz = Math.max(2, R * 0.16);
        const eg = ctx.createRadialGradient(ex, ey, 0.4, ex, ey, sz);
        eg.addColorStop(0, '#fff2b8'); eg.addColorStop(0.45, i % 2 ? '#ffb84d' : pal.core); eg.addColorStop(1, 'rgba(255,90,20,0)');
        ctx.globalAlpha = 0.95 * ah; ctx.fillStyle = eg;
        ctx.beginPath(); ctx.arc(ex, ey, sz, 0, 7); ctx.fill(); }
      ctx.restore(); ctx.globalAlpha = 1;
    } else {   // 메테오/폭탄 명중: 둥근 흙·돌 덩어리 질감 (삼각 파편/균열 선 없음)
      for (let i = 0; i < 7; i++) { const aa = i / 7 * Math.PI * 2, rr = R * (0.30 + p * 0.55);
        const px2 = Math.cos(aa) * rr, py2 = Math.sin(aa) * rr * 0.62 - p * R * 0.30, sz = R * (0.20 - (i % 3) * 0.04);
        if (ef.fx === 'craterHit') {
          const rg2 = ctx.createRadialGradient(px2 - sz * 0.35, py2 - sz * 0.4, 1, px2, py2, sz * 1.25);
          rg2.addColorStop(0, i % 2 ? '#a97c50' : '#8a6238'); rg2.addColorStop(0.55, i % 2 ? '#5e3f22' : '#4a3220'); rg2.addColorStop(1, '#241407');
          ctx.globalAlpha = 0.95; ctx.fillStyle = rg2;
          ctx.beginPath(); ctx.ellipse(px2, py2, sz * 1.15, sz * 0.82, aa, 0, 7); ctx.fill();
          ctx.globalAlpha = 0.5; ctx.fillStyle = '#e8d3ac';
          ctx.beginPath(); ctx.ellipse(px2 - sz * 0.35, py2 - sz * 0.38, sz * 0.42, sz * 0.24, aa, 0, 7); ctx.fill();
          ctx.globalAlpha = 0.55; ctx.fillStyle = '#2a1a0e';
          ctx.beginPath(); ctx.arc(px2 + sz * 0.3, py2 + sz * 0.25, sz * 0.16, 0, 7); ctx.fill();
        } else {
          ctx.globalAlpha = 0.92; ctx.fillStyle = '#5c5470';
          ctx.beginPath(); ctx.arc(px2, py2, sz * 1.2, 0, 7); ctx.fill();
          ctx.fillStyle = '#9a92ad';
          ctx.beginPath(); ctx.arc(px2 - sz * 0.3, py2 - sz * 0.35, sz * 0.65, 0, 7); ctx.fill();
        } }
      ctx.globalAlpha = 1;
    }
  } else if (ef.kind === 'groundHit') {
    // 지면 충돌: 단색 금지 — 흙/먼지(갈색·베이지·회색) + 스킬 소재색 다색 그라데이션 + 파편 + 균열
    const R = ef.r * dep * (0.45 + p * 0.75), fade = 1 - p * 0.75;
    const gy = ef.y + 6;
    // 1) 파인 자국: 어두운 중심 -> 흙 -> 소재색 테두리 방사 그라데이션 타원
    const pit = ctx.createRadialGradient(x, gy, 2, x, gy, R);
    pit.addColorStop(0, '#1c110a'); pit.addColorStop(0.38, '#3d2716');
    pit.addColorStop(0.66, '#6e4a2a'); pit.addColorStop(0.86, pal.deep); pit.addColorStop(1, pal.main);
    ctx.globalAlpha = 0.88 * fade; ctx.fillStyle = pit;
    ctx.beginPath(); ctx.ellipse(x, gy, R, R * 0.30, 0, 0, 7); ctx.fill();
    // 2) 소재색 빛 번짐 (중심 코어 -> 메인 -> 투명)
    const glow = ctx.createRadialGradient(x, gy - R * 0.06, 1, x, gy - R * 0.06, R * 0.72);
    glow.addColorStop(0, pal.core); glow.addColorStop(0.35, pal.light);
    glow.addColorStop(0.7, pal.main); glow.addColorStop(1, pal.deep);
    ctx.globalAlpha = 0.55 * fade; ctx.fillStyle = glow;
    ctx.beginPath(); ctx.ellipse(x, gy - R * 0.05, R * 0.72, R * 0.22, 0, 0, 7); ctx.fill();
    // 3) 균열 선 없음 (분홍/흰 선 제거) — 파인 자국+먼지+돌덩이로만 표현
    // 4) 먼지 구름: 베이지/회갈색/소재색 방사 그라데이션 퍼프가 양옆으로 퍼지며 떠오름
    for (let i = 0; i < 9; i++) {
      const side = i % 2 ? 1 : -1, k = Math.floor(i / 2);
      const px2 = x + side * R * (0.25 + k * 0.30) * (0.4 + p * 0.9) + (seeded(i * 17) - 0.5) * R * 0.3;
      const py2 = gy - R * (0.10 + p * (0.35 + seeded(i * 5) * 0.4));
      const sr = R * (0.20 + seeded(i * 11) * 0.16) * (0.6 + p * 0.9);
      const dg = ctx.createRadialGradient(px2 - sr * 0.35, py2 - sr * 0.4, 1, px2, py2, sr);
      dg.addColorStop(0, i % 3 ? '#e8d3ac' : pal.light);
      dg.addColorStop(0.45, i % 3 ? '#b08d5e' : pal.main);
      dg.addColorStop(0.8, '#6e5136'); dg.addColorStop(1, 'rgba(60,40,24,0)');
      ctx.globalAlpha = (0.62 - p * 0.34) * fade; ctx.fillStyle = dg;
      ctx.beginPath(); ctx.ellipse(px2, py2, sr * 1.25, sr * 0.72, 0, 0, 7); ctx.fill();
    }
    // 5) 파편: 흙덩이/돌(갈색 다톤) + 소재색 조각이 포물선으로 튐
    for (let i = 0; i < 14; i++) {
      const aa = seeded(i * 19 + ef.r) * Math.PI * 2, dist = R * (0.25 + seeded(i * 23) * 0.95) * p;
      const px2 = x + Math.cos(aa) * dist;
      const py2 = gy - Math.sin(Math.min(1, p * 1.15) * Math.PI) * R * (0.35 + seeded(i * 29) * 0.75) + Math.abs(Math.sin(aa)) * dist * 0.22;
      const sz = Math.max(2, R * (0.045 + seeded(i * 31) * 0.06) * (1 - p * 0.4));
      const cols = ['#8a6238', '#5e3f22', '#c9a468', pal.main, pal.accent, '#7d7468'];
      const pg3 = ctx.createRadialGradient(px2 - sz * 0.35, py2 - sz * 0.4, 1, px2, py2, sz * 1.3);
      pg3.addColorStop(0, cols[i % cols.length]); pg3.addColorStop(1, '#2a1a0e');
      ctx.globalAlpha = fade; ctx.fillStyle = pg3;
      ctx.beginPath(); ctx.ellipse(px2, py2, sz * 1.15, sz * 0.82, aa + p * 2, 0, 7); ctx.fill();
      ctx.globalAlpha = fade * 0.5; ctx.fillStyle = '#e8d3ac';
      ctx.beginPath(); ctx.ellipse(px2 - sz * 0.35, py2 - sz * 0.38, sz * 0.4, sz * 0.22, aa, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (ef.kind === 'scar' || ef.kind === 'xscar') { // 검사 검흔 궤적 제거됨
  } else if (ef.kind === 'swordSpin') { // 사용 안 함 (회전 검 잔상 제거)
  } else if (ef.kind === 'spearSpin') { // 회전 창격: 창 복제 없음(스프라이트 창이 본체), 회전 바람결 호만
    const cy2 = bodyCenterY(ef.y), R = ef.r * dep;
    ctx.translate(x, cy2); ctx.lineCap = 'round';
    const base = (ef.dir >= 0 ? 1 : -1) * p * Math.PI * 2;
    for (let i = 0; i < 3; i++) { const a0 = base + i * 2.1;
      ctx.globalAlpha = 0.55 - i * 0.13; ctx.strokeStyle = i % 2 ? pal.light : pal.main;
      ctx.lineWidth = Math.max(3, R * (0.10 - i * 0.02));
      ctx.beginPath(); ctx.ellipse(0, 0, R * (0.95 - i * 0.14), R * (0.62 - i * 0.09), 0, a0, a0 + 2.2); ctx.stroke(); }
    ctx.globalAlpha = 1;
  } else if (ef.kind === 'dashTrail') { // 사용 안 함 (몸/검 잔상 제거)
  } else if (ef.kind === 'flameBurst') { // 제거됨: 화염구 지면 솟아오름 이펙트 없음
  } else if (ef.kind === 'crater' && vfxReady('mt_crater') && vfxReady('mt_impact')) {
    // [1.55] 메테오 착탄 지면: 고디테일 용암 균열 크레이터 데칼(스크린) + 화염·용암 폭발 플룸(가산) + 불티
    //   이전(1.5): 갈색 타원 파편·단순 균열 → 텍스처 기반 크레이터/폭발 플룸으로 교체
    const R = ef.r * dep, a = 1 - p * 0.55;
    // 1) 지면 크레이터 데칼 — 3프레임(발광 → 부분 냉각 → 그을린 잔해)
    drawVfxSheet('mt_crater', x, ef.y + 8, R * 2.35, R * 2.35 * 0.44, clamp(p * 0.98, 0, 0.999), 0.95 * (1 - p * 0.35), 0, 0.5, 'screen');
    // 2) 착탄 화염/용암 폭발 플룸 — 하단 지면 기준, 5프레임 (가산)
    const pw = R * 2.25;
    drawVfxSheet('mt_impact', x, ef.y + 10, pw, pw, clamp(p * 1.06, 0, 0.999), p > 0.75 ? Math.max(0, (1 - p) / 0.25) : 1, 0, 1, 'lighter');
    // 3) 잔광 불티 (가산)
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 10; i++) {
      const aa = seeded(i * 17 + (ef.x | 0)) * Math.PI * 2, dist = R * (0.25 + p * 1.05) * (0.55 + seeded(i * 7) * 0.5);
      const ex = x + Math.cos(aa) * dist, ey = ef.y + 4 - Math.sin(Math.min(1, p * 1.2) * Math.PI) * R * (0.35 + seeded(i * 5) * 0.55) - p * 12;
      const sr = (2.4 + seeded(i * 3) * 2.2) * (1 - p * 0.5);
      const eg = ctx.createRadialGradient(ex, ey, 0.5, ex, ey, sr * 2.4);
      eg.addColorStop(0, '#fff2b8'); eg.addColorStop(0.35, i % 2 ? '#ffb84d' : pal.light); eg.addColorStop(1, 'rgba(255,90,20,0)');
      ctx.globalAlpha = (1 - p) * 0.95; ctx.fillStyle = eg;
      ctx.beginPath(); ctx.arc(ex, ey, sr * 2.4, 0, 7); ctx.fill();
    }
    ctx.restore(); ctx.globalAlpha = 1;
  } else if (ef.kind === 'spearStick' || ef.kind === 'crater' || ef.kind === 'smokeCrater') { // 착탄 결과 각자
    const R = ef.r * dep, a = 1 - p * 0.65;
    // [1.6B] 폭탄 착탄은 VFX 시트가 바닥을 그리므로 검은 파인 자국을 생략
    if (!(ef.kind === 'smokeCrater' && vfxReady('gn_smoke'))) {
      // 크레이터 바닥 (원근 타원, 안쪽 어둡고 테두리 밝게 = 파인 입체감)
      const pitG = ctx.createRadialGradient(x, ef.y + 6, 2, x, ef.y + 6, R * 0.85);
      if (ef.kind === 'crater') { pitG.addColorStop(0, '#ff7a2a'); pitG.addColorStop(0.3, '#8f2e12');
        pitG.addColorStop(0.62, '#3d1c10'); pitG.addColorStop(0.88, '#5e3f22'); pitG.addColorStop(1, pal.main); }
      else { pitG.addColorStop(0, '#241a30'); pitG.addColorStop(0.45, '#4a3a2c');
        pitG.addColorStop(0.78, '#7a5c38'); pitG.addColorStop(1, pal.main); }
      ctx.globalAlpha = a * 0.95; ctx.fillStyle = pitG;
      ctx.beginPath(); ctx.ellipse(x, ef.y + 6, R * 0.85, R * 0.30, 0, 0, 7); ctx.fill();
      const rimG = ctx.createLinearGradient(x - R, ef.y, x + R, ef.y);
      rimG.addColorStop(0, pal.deep); rimG.addColorStop(0.35, '#c9a468');
      rimG.addColorStop(0.6, pal.light); rimG.addColorStop(1, pal.accent);
      ctx.globalAlpha = a; ctx.strokeStyle = rimG; ctx.lineWidth = 6 * dep;
      ctx.beginPath(); ctx.ellipse(x, ef.y + 6, R * 0.85, R * 0.30, 0, Math.PI * 0.05, Math.PI * 0.95); ctx.stroke();
    }
    if (ef.kind === 'spearStick') {       // 땅에 박혀 흔들리는 실제 은창 이미지 + 방사 균열
      if (vfxReady('sp_rain')) {   // [1.6B] 천창 폭우 착탄 VFX 시트(가산) — 하늘에서 꽂히는 창 충격
        const S = R * 2.5;
        ctx.globalAlpha = 1;
        drawVfxSheet('sp_rain', x, ef.y + 8, S * (0.82 + p * 0.34), S * (0.82 + p * 0.34), clamp(p * 1.04, 0, 0.999), (1 - p * 0.55) * 0.95, 0, 1, 'lighter');
      }
      const wob = Math.sin(p * 22) * (1 - p) * 0.16, dir = ef.dir || 1;
      const stickLen = WEAPON_LEN.spearman * 0.98 * depRaw;
      const tipAng = Math.atan2(stickLen * 0.5, dir * stickLen * 0.3) + wob * dir;
      drawWeapon('spearman', x - Math.cos(tipAng) * stickLen * 0.5, ef.y + 6 - Math.sin(tipAng) * stickLen * 0.5,
        stickLen, tipAng, 0.92);
      for (let i = 0; i < 6; i++) {   // 꽂힌 자리 먼지
        const px2 = x + (seeded(i * 13) - 0.5) * R * 1.1, py2 = ef.y + 2 - p * R * 0.22;
        const sr = R * (0.14 + seeded(i * 11) * 0.1) * (0.6 + p);
        const dg = ctx.createRadialGradient(px2, py2, 1, px2, py2, sr);
        dg.addColorStop(0, '#e8d3ac'); dg.addColorStop(0.55, pal.main); dg.addColorStop(1, 'rgba(70,48,28,0)');
        ctx.globalAlpha = (0.6 - p * 0.35) * a; ctx.fillStyle = dg;
        ctx.beginPath(); ctx.ellipse(px2, py2, sr * 1.3, sr * 0.7, 0, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (ef.kind === 'crater') {    // 메테오: 용암 빛 번짐+둥근 바위 테두리 (균열 선/삼각 바위 없음)
      for (let i = 0; i < 6; i++) { const aa = i / 6 * Math.PI * 2 + 0.5;
        const lx = x + Math.cos(aa) * R * 0.45, ly = ef.y + 6 + Math.sin(aa) * R * 0.16;
        const lg = ctx.createRadialGradient(lx, ly, 1, lx, ly, R * 0.30);
        lg.addColorStop(0, '#ffb84d'); lg.addColorStop(0.45, '#e85d1a'); lg.addColorStop(1, 'rgba(120,40,10,0)');
        ctx.globalAlpha = 0.8 * a; ctx.fillStyle = lg;
        ctx.beginPath(); ctx.ellipse(lx, ly, R * 0.30, R * 0.11, aa, 0, 7); ctx.fill(); }
      for (let i = 0; i < 8; i++) { const aa = i / 8 * Math.PI * 2, px2 = x + Math.cos(aa) * R * 0.88, py2 = ef.y + 6 + Math.sin(aa) * R * 0.31, sz = R * (0.13 + (i % 3) * 0.04);
        const rg3 = ctx.createRadialGradient(px2 - sz * 0.35, py2 - sz * 0.4, 1, px2, py2, sz * 1.3);
        rg3.addColorStop(0, i % 2 ? '#8a6238' : '#6e5136'); rg3.addColorStop(1, '#241407');
        ctx.globalAlpha = a; ctx.fillStyle = rg3;
        ctx.beginPath(); ctx.ellipse(px2, py2, sz * 1.2, sz * 0.85, aa, 0, 7); ctx.fill(); }
    } else {    // 폭탄: [1.6B] 소형 폭발 VFX 시트(가산) + 연기 구름이 피어오름 + 파편
      if (vfxReady('gn_smoke')) {
        const S = R * 2.6 * (0.86 + p * 0.26);
        ctx.globalAlpha = 1;
        drawVfxSheet('gn_smoke', x, ef.y + 8, S, S, clamp(p * 1.04, 0, 0.999), (1 - p * 0.45) * 0.95, 0, 1, 'lighter');
        ctx.globalAlpha = 1;
      } else {
        for (let i = 0; i < 7; i++) { const px2 = x + (seeded(i * 11) - 0.5) * R * 1.25;
          const py2 = ef.y - p * R * (0.55 + seeded(i * 5) * 0.6), sz = R * (0.30 + seeded(i * 3) * 0.22) * (0.6 + p * 0.7);
          const smg = ctx.createRadialGradient(px2 - sz * 0.35, py2 - sz * 0.4, 1, px2, py2, sz);
          smg.addColorStop(0, '#e6d7bd'); smg.addColorStop(0.35, '#a89cbd');
          smg.addColorStop(0.72, '#665c7d'); smg.addColorStop(1, 'rgba(50,42,66,0)');
          ctx.globalAlpha = 0.96 - p * 0.25; ctx.fillStyle = smg;
          ctx.beginPath(); ctx.arc(px2, py2, sz, 0, 7); ctx.fill(); }
        ctx.globalAlpha = 1; ctx.fillStyle = pal.accent;
        for (let i = 0; i < 6; i++) { const aa = seeded(i * 17) * Math.PI * 2, rr = R * (0.4 + p * 0.75);
          ctx.save(); ctx.translate(x + Math.cos(aa) * rr, ef.y - Math.abs(Math.sin(aa)) * R * 0.55 * p);
          ctx.rotate(aa + p * 6); ctx.beginPath(); ctx.ellipse(0, 0, 6 * dep, 3.4 * dep, 0, 0, 7); ctx.fill(); ctx.restore(); }
      }
    }
  } else if (ef.kind === 'moonRift') { // 월광참: [1.6B] 초승달 월광 검기 VFX 시트(가산) + 잔상 검기 + 월광 스파크 + 달 조각
    ctx.save(); ctx.translate(x, ef.y); ctx.scale(ef.dir, 1);
    const R = ef.r * depRaw * 1.05, grow = 0.72 + 0.42 * Math.sin(Math.min(1, p * 1.25) * Math.PI * 0.5), fade = 1 - Math.max(0, p - 0.6) / 0.4;
    if (vfxReady('sw_moon')) {
      const rot = -0.28 + (ef.tier ? 0.16 : -0.16) + p * 0.3;
      const W = R * 3.1 * (0.74 + p * 0.34), H = W * 252 / 448;
      ctx.globalAlpha = 1;
      // 잔상 1겹(살짝 늦게 퍼지는 회전) + 본체 초승달 월광 검기
      drawVfxSheet('sw_moon', 0, 0, W * 1.10, H * 1.10, clamp(p * 0.80, 0, 0.999), 0.36 * fade, rot - 0.16, 0.5, 'lighter');
      drawVfxSheet('sw_moon', 0, 0, W, H, clamp(p * 1.04, 0, 0.999), 0.98 * fade, rot, 0.5, 'lighter');
      // 중심 월광 섬광(가산) + 스파크 + 달 조각
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const fl = ctx.createRadialGradient(0, 0, 1, 0, 0, R * 1.1);
      fl.addColorStop(0, pal.core); fl.addColorStop(0.35, pal.main + '55'); fl.addColorStop(1, pal.deep + '00');
      ctx.globalAlpha = 0.5 * fade * fade; ctx.fillStyle = fl; ctx.beginPath(); ctx.arc(0, 0, R * 1.1, 0, 7); ctx.fill();
      ctx.restore(); ctx.globalAlpha = 1;
      streakBurst(0, 0, R * 1.15, 8, 3 + (ef.tier || 0) * 11, accPal, 0.85 * fade, 2);
      shards(0, 0, R * 1.1, 7, 3 + (ef.tier || 0) * 11, accPal.light, pal.core, 0.9 * fade);
    } else {
      const gg = ctx.createRadialGradient(0, 0, R * 0.1, 0, 0, R * 1.25);
      gg.addColorStop(0, pal.main); gg.addColorStop(0.55, pal.deep); gg.addColorStop(1, pal.deep + '00');
      ctx.globalAlpha = 0.45 * fade; ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0, 0, R * 1.25, 0, 7); ctx.fill();
      ctx.save(); ctx.rotate(-0.28 + (ef.tier ? 0.16 : -0.16) + p * 0.3);
      crescent(R * grow, R * 0.42, -1.25, 1.05, 0.96 * fade);
      ctx.restore();
      ctx.globalAlpha = 0.9 * fade; ctx.strokeStyle = accPal.light; ctx.lineWidth = Math.max(2, R * 0.03); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 0, R * grow * 1.03, -1.1 + (ef.tier ? 0.16 : -0.16), 0.9); ctx.stroke();
      ctx.strokeStyle = accPal.core; ctx.lineWidth = Math.max(1.2, R * 0.015);
      ctx.beginPath(); ctx.arc(0, 0, R * grow * 0.96, -1.0, 0.8); ctx.stroke();
      shards(0, 0, R * 1.1, 9, 3 + (ef.tier || 0) * 11, accPal.light, pal.core, 0.95 * fade);
    }
    ctx.restore();
  } else if (ef.kind === 'swordQuake') { // 검파진: [1.6B] 황금 대지 강타 VFX 시트(가산) + 지면 파인 자국 + 충격파 호 + 기절 별
    const gy = ef.y + 6, R = ef.r * depRaw * 0.72, q = Math.min(1, p * 1.5), fade = 1 - Math.max(0, p - 0.58) / 0.42;
    const pit = ctx.createRadialGradient(x, gy, 2, x, gy, R);
    pit.addColorStop(0, '#1a1020'); pit.addColorStop(0.5, '#3d2a14'); pit.addColorStop(0.82, pal.deep); pit.addColorStop(1, pal.deep + '00');
    ctx.globalAlpha = 0.85 * (1 - p * 0.5); ctx.fillStyle = pit;
    ctx.beginPath(); ctx.ellipse(x, gy, R * (0.4 + p * 0.75), R * (0.4 + p * 0.75) * 0.34, 0, 0, 7); ctx.fill();
    if (vfxReady('sw_quake')) {
      const W = R * 3.0 * (0.80 + q * 0.32), H = W * 252 / 448;
      ctx.globalAlpha = 1;
      drawVfxSheet('sw_quake', x, gy + 6, W, H, clamp(p * 1.04, 0, 0.999), fade, 0, 1, 'lighter');
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      streakBurst(x, gy - 22 * depRaw, R * 1.05, 12, 11, accPal, 0.9 * fade, 2);
      ctx.restore(); ctx.globalAlpha = 1;
    } else {
      arcWave(x, gy, R * q, -Math.PI * 0.15, Math.PI * 1.15, 14 * dep, pal, (1 - q * 0.6) * 0.95);
      arcWave(x, gy, R * q * 0.72, -Math.PI * 0.12, Math.PI * 1.12, 9 * dep, accPal, (1 - q * 0.6) * 0.85);
    }
    shards(x, gy - 20 * dep, R * 0.9, 14, 7, accPal.light, pal.light, 0.92 * (1 - p * 0.5));
    if (p < 0.8) { ctx.globalAlpha = (1 - p / 0.8) * 0.95; ctx.font = `bold ${Math.round(22 * depRaw)}px sans-serif`; ctx.textAlign = 'center';
      ctx.fillText('💫', x - R * 0.25, gy - 90 * dep - p * 26); ctx.fillText('💫', x + R * 0.22, gy - 70 * dep - p * 20); }
  } else if (ef.kind === 'swordStormAura') { // 천검폭풍 시전 오라: [1.55] 룬 마법진 VFX 시트(가산) + 소용돌이 검광
    const cy = bodyCenterY(ef.y), R = ef.r * depRaw * 0.55 * (0.7 + p * 0.5);
    if (vfxReady('sw_aura')) {
      const a = Math.min(1, p * 6) * (p > 0.8 ? (1 - p) / 0.2 : 1);
      // 지면 원근 타원(가로 2.35R × 세로 0.46) — 4프레임 루프
      drawVfxSheet('sw_aura', x, ef.y + 6, R * 2.35, R * 2.35 * 0.46, (G.time * 1.15) % 1, 0.95 * a, 0, 0.5, 'lighter');
      // 위로 솟는 검광 잔향(가산 레이어) + 궤도 검광 + 스파크
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const up = ctx.createLinearGradient(0, ef.y - 150 * depRaw, 0, ef.y + 6);
      up.addColorStop(0, 'rgba(120,230,255,0)'); up.addColorStop(0.65, 'rgba(120,230,255,.09)'); up.addColorStop(1, 'rgba(190,245,255,.20)');
      ctx.globalAlpha = a; ctx.fillStyle = up;
      ctx.beginPath(); ctx.ellipse(x, ef.y + 4, R * 0.95, 120 * depRaw, 0, 0, 7); ctx.fill();
      ctx.restore();
      for (let i = 0; i < 3; i++) { const aa = G.time * 6 + i * 2.1;
        ctx.save(); ctx.translate(x, cy); ctx.rotate(aa); ctx.translate(R * 0.72, 0);
        ctx.globalAlpha = 0.7 * a; ctx.strokeStyle = i % 2 ? accPal.light : pal.light; ctx.lineWidth = 4 * dep + 1.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(0, 0, 22 * depRaw, -1.1, 1.1); ctx.stroke(); ctx.restore(); }
      streakBurst(x, cy, R * 1.1, 10, 5, pal, 0.6 * a);
    } else {
      runeCircle(x, ef.y + 6, R, 0.85 * Math.min(1, p * 5), G.time * 5);
      for (let i = 0; i < 3; i++) { const a = G.time * 6 + i * 2.1;
        ctx.save(); ctx.translate(x, cy); ctx.rotate(a); ctx.translate(R * 0.72, 0);
        ctx.globalAlpha = 0.8; ctx.strokeStyle = i % 2 ? accPal.light : pal.light; ctx.lineWidth = 4 * dep + 1.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(0, 0, 22 * depRaw, -1.1, 1.1); ctx.stroke(); ctx.restore(); }
      streakBurst(x, cy, R * 1.1, 10, 5, pal, 0.7);
    }
  } else if (ef.kind === 'swordStormSlash') { // 천검폭풍 타격 검광: [1.55] 초승달 검기 VFX 시트(가산) + 스파크
    const R = ef.r * depRaw * 1.15, fade = 1 - p;
    if (vfxReady('sw_slash')) {
      const n = ef.n || 0, S = R * 2.55;
      const rot = (ef.rot || 0) + (n % 2 ? Math.PI : 0);   // 타격마다 대각 방향 반전
      // 잔상 1겹(살짝 늦게 퍼지는 회전) + 본체 검기
      drawVfxSheet('sw_slash', x, ef.y - 46 * depRaw, S * (0.82 + p * 0.30), S * (0.82 + p * 0.30), clamp(p * 0.85, 0, 0.999), 0.42 * fade, rot - 0.16, 0.5, 'lighter');
      drawVfxSheet('sw_slash', x, ef.y - 46 * depRaw, S * (0.90 + p * 0.22), S * (0.90 + p * 0.22), clamp(p * 1.08, 0, 0.999), 0.98 * fade, rot, 0.5, 'lighter');
      // 중심 섬광(가산) + 스파크
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const fl = ctx.createRadialGradient(x, ef.y - 46 * depRaw, 1, x, ef.y - 46 * depRaw, R * 0.95);
      fl.addColorStop(0, pal.core); fl.addColorStop(0.35, pal.main + '88'); fl.addColorStop(1, pal.deep + '00');
      ctx.globalAlpha = 0.55 * fade * fade; ctx.fillStyle = fl;
      ctx.beginPath(); ctx.arc(x, ef.y - 46 * depRaw, R * 0.95, 0, 7); ctx.fill();
      ctx.restore();
      ctx.save(); ctx.translate(x, ef.y - 46 * depRaw); ctx.rotate(rot);
      streakBurst(0, 0, R, 8, n * 7, accPal, 0.8 * fade);
      ctx.restore();
    } else {
      ctx.save(); ctx.translate(x, ef.y - 46 * depRaw); ctx.rotate(ef.rot || 0);
      ctx.globalAlpha = 0.5 * fade; ctx.fillStyle = pal.main; ctx.beginPath(); ctx.arc(0, 0, R * 0.8, 0, 7); ctx.fill();
      ctx.rotate(-0.5 + p * 0.7); crescent(R * (0.82 + p * 0.2), R * 0.34, -1.15, 1.05, 0.95 * fade);
      streakBurst(0, 0, R, 8, (ef.n || 0) * 7, accPal, 0.85 * fade);
      ctx.restore();
    }
  } else if (ef.kind === 'swordStormFinal') { // 천검폭풍 마무리: [1.55] 십자 대폭발 VFX 시트(가산) + 충격파 + 잔광 스파크
    const cy = bodyCenterY(ef.y), R = ef.r * depRaw * 0.62 * (0.55 + p * 0.55), fade = 1 - Math.max(0, p - 0.55) / 0.45;
    if (vfxReady('sw_final')) {
      const aIn = Math.min(1, p * 8), aOut = p > 0.72 ? Math.max(0, (1 - p) / 0.28) : 1;
      // 지면 충격파 링 2겹 (기존 룬 마법진은 시트 내장 룬 링으로 대체)
      for (let i = 0; i < 2; i++) { const q = clamp(p * 1.25 - i * 0.16, 0, 1); if (q <= 0) continue; groundRing(x, ef.y + 4, 30 + ef.r * depRaw * 0.55 * q, (1 - q) * 0.8, (13 - i * 4) * dep); }
      // 십자 대폭발 시트: 0 점화 섬광 → 1~2 최대 → 3 분산 → 4 잔광
      const S = R * 3.0;
      ctx.globalAlpha = 1;   // groundRing 이 남긴 알파와 무관하게 시트는 원래 밝기로
      drawVfxSheet('sw_final', x, cy, S, S, clamp(p * 1.04, 0, 0.999), aIn * aOut, 0, 0.5, 'lighter');
      // 중심 섬광(가산) — 첫 0.3 구간
      if (p < 0.3) { ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const fl = ctx.createRadialGradient(x, cy, 1, x, cy, R * 1.5);
        fl.addColorStop(0, '#ffffff'); fl.addColorStop(0.25, pal.core); fl.addColorStop(0.6, pal.main + '77'); fl.addColorStop(1, pal.deep + '00');
        ctx.globalAlpha = (1 - p / 0.3) * 0.85; ctx.fillStyle = fl;
        ctx.beginPath(); ctx.arc(x, cy, R * 1.5, 0, 7); ctx.fill(); ctx.restore(); }
      // 잔광 스파크 + 룬 조각 파편
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, cy);
      streakBurst(0, 0, R * 2.1, 16, 9, accPal, 0.85 * fade, 2.6);
      ctx.restore();
      shards(x, cy, R * 1.5, 14, 13, pal.light, accPal.light, 0.85 * fade);
    } else {
      runeCircle(x, ef.y + 4, ef.r * depRaw * 0.5, 0.9 * fade * Math.min(1, p * 4), G.time * 3);
      for (let i = 0; i < 2; i++) { const q = clamp(p * 1.25 - i * 0.16, 0, 1); if (q <= 0) continue; groundRing(x, ef.y + 4, 30 + ef.r * depRaw * 0.55 * q, (1 - q) * 0.8, (13 - i * 4) * dep); }
      orbBlast(x, cy, R * 0.55, 0.55 * fade);
      ctx.save(); ctx.translate(x, cy);
      for (let k = 0; k < 2; k++) { ctx.save(); ctx.rotate((k ? 1 : -1) * 0.72 + Math.sin(p * 10) * 0.03);
        crescent(R * (0.9 + p * 0.5), R * 0.38, -1.05, 1.05, 0.96 * fade); ctx.restore(); }
      streakBurst(0, 0, R * 2.1, 16, 9, accPal, 0.9 * fade, 2.6);
      ctx.restore();
      shards(x, cy, R * 1.5, 16, 13, pal.light, accPal.light, 0.9 * fade);
    }
  } else if (ef.kind === 'galeHit') { // 질풍연격 타격: [1.6A] 황금 충격 섬광 시트(가산) + 질풍 스트리크 + 스파크
    const R = ef.r * depRaw, fade = 1 - p;
    if (vfxReady('fb_hit')) {
      const S = R * (ef.big ? 3.0 : 2.35);
      ctx.globalAlpha = 1;
      drawVfxSheet('fb_hit', x + ef.dir * 8, ef.y, S * (0.78 + p * 0.42), S * (0.78 + p * 0.42), clamp(p * 1.06, 0, 0.999), (ef.big ? 1 : 0.92) * fade, 0, 0.5, 'lighter');
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, ef.y); ctx.scale(ef.dir, 1);
      streakBurst(R * 0.15, 0, R * 1.15, ef.big ? 11 : 5, (ef.n || 0) * 7 + 3, accPal, 0.9 * fade, 1.8);
      ctx.restore(); ctx.globalAlpha = 1;
    } else {
      ctx.save(); ctx.translate(x, ef.y); ctx.scale(ef.dir, 1);
      orbBlast(R * 0.36, 0, R * 0.5 * (0.7 + p * 0.5), 0.85 * fade);
      streakBurst(0, 0, R, ef.big ? 11 : 5, (ef.n || 0) * 7 + 3, accPal, 0.9 * fade, 1.8);
      ctx.restore();
    }
  } else if (ef.kind === 'crushQuake') { // 파쇄격: [1.6A] 대지 파쇄 충격파 시트(가산) + 갈라진 지면 + 기절 별
    const gy = ef.y + 6, R = ef.r * depRaw * 0.78, q = Math.min(1, p * 1.5), fade = 1 - Math.max(0, p - 0.55) / 0.45;
    const pit = ctx.createRadialGradient(x, gy, 2, x, gy, R);
    pit.addColorStop(0, '#1a1020'); pit.addColorStop(0.5, '#3d2414'); pit.addColorStop(0.82, pal.deep); pit.addColorStop(1, pal.deep + '00');
    ctx.globalAlpha = 0.8 * (1 - p * 0.5); ctx.fillStyle = pit;
    ctx.beginPath(); ctx.ellipse(x, gy, R * (0.4 + q * 0.7), R * (0.4 + q * 0.7) * 0.34, 0, 0, 7); ctx.fill();
    if (vfxReady('fb_quake')) {
      const S = R * 2.5;
      ctx.globalAlpha = 1;
      drawVfxSheet('fb_quake', x, gy, S * (0.8 + q * 0.35), S * (0.8 + q * 0.35) * 0.5, clamp(p * 1.05, 0, 0.999), fade, 0, 0.5, 'lighter');
    } else {
      arcWave(x, gy, R * q, -Math.PI * 0.15, Math.PI * 1.15, 14 * dep, pal, (1 - q * 0.6) * 0.95);
      arcWave(x, gy, R * q * 0.72, -Math.PI * 0.12, Math.PI * 1.12, 9 * dep, accPal, (1 - q * 0.6) * 0.85);
    }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    streakBurst(x, gy - 16 * depRaw, R * 1.1, 12, 11, accPal, 0.9 * fade, 2);
    ctx.restore(); ctx.globalAlpha = 1;
    shards(x, gy - 20 * dep, R * 0.95, 14, 7, accPal.light, pal.light, 0.92 * (1 - p * 0.5));
    if (p < 0.8) { ctx.globalAlpha = (1 - p / 0.8) * 0.95; ctx.font = `bold ${Math.round(22 * depRaw)}px sans-serif`; ctx.textAlign = 'center';
      ctx.fillText('💫', x - R * 0.25, gy - 90 * dep - p * 26); ctx.fillText('💫', x + R * 0.22, gy - 70 * dep - p * 20); }
  } else if (ef.kind === 'lotusAura') { // 홍련폭쇄권 시전 오라: [1.6A] 투기 불꽃 소용돌이 VFX 시트(가산) + 상승 화염
    const cy = bodyCenterY(ef.y), R = ef.r * depRaw * 0.55 * (0.7 + p * 0.5);
    const aIn = Math.min(1, p * 6), aOut = p > 0.8 ? Math.max(0, (1 - p) / 0.2) : 1, aA = aIn * aOut;
    if (vfxReady('fb_aura')) {
      const S = R * 2.9;
      ctx.globalAlpha = 1;
      drawVfxSheet('fb_aura', x, cy + 6, S, S, clamp(p * 1.02, 0, 0.999), 0.95 * aA, 0, 0.5, 'lighter');
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const up = ctx.createLinearGradient(0, ef.y - 170 * depRaw, 0, ef.y + 6);
      up.addColorStop(0, 'rgba(255,110,40,0)'); up.addColorStop(0.6, 'rgba(255,120,40,.10)'); up.addColorStop(1, 'rgba(255,200,110,.22)');
      ctx.globalAlpha = aA; ctx.fillStyle = up;
      ctx.beginPath(); ctx.ellipse(x, ef.y + 4, R * 0.95, 130 * depRaw, 0, 0, 7); ctx.fill();
      ctx.restore(); ctx.globalAlpha = 1;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      streakBurst(x, cy, R * 1.15, 10, 5, accPal, 0.6 * aA);
      ctx.restore(); ctx.globalAlpha = 1;
    } else {
      runeCircle(x, ef.y + 6, R, 0.85 * Math.min(1, p * 5), G.time * 5);
      groundGlow(x, ef.y + 6, R * 1.05, Math.sin(p * Math.PI) * 0.55);
      ctx.save(); ctx.translate(x, cy);
      for (let i = 0; i < 4; i++) { const aa = G.time * 5 + i * 1.57, rr = R * 0.8;
        ctx.save(); ctx.rotate(aa); ctx.translate(rr, 0); ctx.scale(1, 0.7);
        ctx.globalAlpha = 0.8 * aA; ctx.fillStyle = i % 2 ? accPal.main : pal.main;
        ctx.beginPath(); ctx.moveTo(0, -R * 0.34); ctx.quadraticCurveTo(R * 0.16, 0, 0, R * 0.34); ctx.quadraticCurveTo(-R * 0.16, 0, 0, -R * 0.34); ctx.fill();
        ctx.restore(); }
      ctx.restore(); ctx.globalAlpha = 1;
    }
  } else if (ef.kind === 'lotusHit') { // 홍련폭쇄권 연격 타격: [1.6A] 황금 충격 섬광 시트 + 붉은 불티
    const R = ef.r * depRaw, fade = 1 - p;
    if (vfxReady('fb_hit')) {
      const S = R * 2.15;
      ctx.globalAlpha = 1;
      drawVfxSheet('fb_hit', x, ef.y - 26 * depRaw, S * (0.78 + p * 0.4), S * (0.78 + p * 0.4), clamp(p * 1.06, 0, 0.999), 0.95 * fade, 0, 0.5, 'lighter');
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      streakBurst(x, ef.y - 26 * depRaw, R * 1.1, 6, (ef.n || 0) * 5 + 1, accPal, 0.9 * fade, 1.8);
      ctx.restore(); ctx.globalAlpha = 1;
    } else {
      orbBlast(x, ef.y - 26 * depRaw, R * 0.45 * (0.7 + p * 0.5), 0.85 * fade);
      streakBurst(x, ef.y - 26 * depRaw, R, 6, (ef.n || 0) * 5 + 1, accPal, 0.9 * fade, 1.8);
    }
  } else if (ef.kind === 'lotusFinal') { // 홍련폭쇄권 마무리: [1.6A] 홍련 불꽃 폭발 VFX 시트(가산) + 충격파 + 잔광 불티
    const cy = bodyCenterY(ef.y), R = ef.r * depRaw * 0.62 * (0.55 + p * 0.55), fade = 1 - Math.max(0, p - 0.55) / 0.45;
    if (vfxReady('fb_lotus')) {
      const aIn = Math.min(1, p * 8), aOut = p > 0.75 ? Math.max(0, (1 - p) / 0.25) : 1;
      for (let i = 0; i < 2; i++) { const q = clamp(p * 1.25 - i * 0.16, 0, 1); if (q <= 0) continue; groundRing(x, ef.y + 4, 30 + ef.r * depRaw * 0.55 * q, (1 - q) * 0.8, (13 - i * 4) * dep); }
      const S = R * 3.0;
      ctx.globalAlpha = 1;
      drawVfxSheet('fb_lotus', x, cy, S, S, clamp(p * 1.04, 0, 0.999), aIn * aOut, 0, 0.5, 'lighter');
      if (p < 0.3) { ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const fl = ctx.createRadialGradient(x, cy, 1, x, cy, R * 1.5);
        fl.addColorStop(0, '#ffffff'); fl.addColorStop(0.25, pal.core); fl.addColorStop(0.6, pal.main + '77'); fl.addColorStop(1, pal.deep + '00');
        ctx.globalAlpha = (1 - p / 0.3) * 0.85; ctx.fillStyle = fl;
        ctx.beginPath(); ctx.arc(x, cy, R * 1.5, 0, 7); ctx.fill(); ctx.restore(); }
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, cy);
      streakBurst(0, 0, R * 2.1, 16, 9, accPal, 0.85 * fade, 2.6);
      ctx.restore(); ctx.globalAlpha = 1;
      shards(x, cy, R * 1.5, 14, 13, pal.light, accPal.light, 0.85 * fade);
    } else {
      runeCircle(x, ef.y + 4, ef.r * depRaw * 0.5, 0.9 * fade * Math.min(1, p * 4), G.time * 3, pal, accPal);
      for (let i = 0; i < 2; i++) { const q = clamp(p * 1.25 - i * 0.16, 0, 1); if (q <= 0) continue; groundRing(x, ef.y + 4, 30 + ef.r * depRaw * 0.55 * q, (1 - q) * 0.8, (13 - i * 4) * dep); }
      orbBlast(x, cy, R * 0.55, 0.55 * fade);
      ctx.save(); ctx.translate(x, cy);
      for (let k = 0; k < 8; k++) { const ang = k / 8 * Math.PI * 2; ctx.save(); ctx.rotate(ang);
        ctx.globalAlpha = 0.9 * fade; ctx.fillStyle = k % 2 ? pal.light : pal.main;
        ctx.beginPath(); ctx.moveTo(0, -R * 0.2); ctx.quadraticCurveTo(R * (0.28 + p * 0.4), 0, 0, R * 0.2); ctx.quadraticCurveTo(-R * 0.14, 0, 0, -R * 0.2); ctx.fill(); ctx.restore(); }
      streakBurst(0, 0, R * 2.1, 16, 9, accPal, 0.9 * fade, 2.6);
      ctx.restore(); ctx.globalAlpha = 1;
      shards(x, cy, R * 1.5, 16, 13, pal.light, accPal.light, 0.9 * fade);
    }
  } else if (ef.kind === 'spearThrust') { // 연쇄 관통: [1.6B] 수평 창 찌르기 궤적 VFX 시트(가산) + 창끝 섬광 + 스파크
    const R = ef.r * depRaw * 0.98, ext = 0.4 + 0.6 * (1 - Math.pow(1 - p, 2.2)), fade = p < 0.6 ? 1 : 1 - (p - 0.6) / 0.4;
    ctx.save(); ctx.translate(x, ef.y); ctx.scale(ef.dir, 1);
    const tipX = R * ext, th = Math.max(4, R * (ef.big ? 0.085 : 0.06)) * (1 - p * 0.4);
    if (vfxReady('sp_thrust')) {
      const W = Math.max(60, tipX) * 1.16, H = W * 252 / 448;
      ctx.globalAlpha = 1;
      drawVfxSheet('sp_thrust', tipX * 0.50, 0, W, H, clamp(p * 1.05, 0, 0.999), (ef.big ? 1 : 0.82) * fade, 0, 0.5, 'lighter');
      if (ef.big) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const sg = ctx.createRadialGradient(tipX, 0, 1, tipX, 0, 46 * depRaw); sg.addColorStop(0, accPal.core); sg.addColorStop(0.5, pal.light); sg.addColorStop(1, pal.deep + '00'); ctx.globalAlpha = fade; ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(tipX, 0, 46 * depRaw, 0, 7); ctx.fill(); ctx.restore(); }
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      streakBurst(tipX * 0.78, 0, R * 0.25, ef.big ? 8 : 4, (ef.n || 0) * 7 + 3, accPal, 0.9 * fade, 1.8);
      ctx.restore(); ctx.globalAlpha = 1;
    } else {
      const gr = ctx.createLinearGradient(0, 0, tipX, 0);
      gr.addColorStop(0, pal.deep); gr.addColorStop(0.4, pal.main); gr.addColorStop(0.75, pal.light); gr.addColorStop(1, pal.core);
      ctx.globalAlpha = 0.75 * fade; ctx.fillStyle = gr;
      ctx.beginPath(); ctx.moveTo(-R * 0.08, -th * 0.8); ctx.quadraticCurveTo(tipX * 0.55, -th * 1.5, tipX, 0);
      ctx.quadraticCurveTo(tipX * 0.55, th * 1.5, -R * 0.08, th * 0.8); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 0.95 * fade; ctx.strokeStyle = pal.core; ctx.lineWidth = Math.max(1.8, R * (ef.big ? 0.034 : 0.022)); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(tipX, 0); ctx.stroke();
      ctx.strokeStyle = accPal.light; ctx.lineWidth = Math.max(1, R * 0.012);
      ctx.beginPath(); ctx.moveTo(R * 0.05, -th * 0.55); ctx.lineTo(tipX * 0.85, -th * 0.35); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(R * 0.05, th * 0.55); ctx.lineTo(tipX * 0.85, th * 0.35); ctx.stroke();
      if (ef.big) { const sg = ctx.createRadialGradient(tipX, 0, 1, tipX, 0, 46 * depRaw); sg.addColorStop(0, accPal.core); sg.addColorStop(0.5, pal.light); sg.addColorStop(1, pal.deep + '00'); ctx.globalAlpha = fade; ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(tipX, 0, 46 * depRaw, 0, 7); ctx.fill(); }
      streakBurst(tipX * 0.75, 0, R * 0.25, 5, (ef.n || 0) * 7 + 3, accPal, 0.85 * fade, 1.6);
    }
    ctx.restore();
  } else if (ef.kind === 'spearVortex') { // 창풍 소용돌이: [1.6B] 청록 창풍 소용돌이 VFX 시트(가산) + 지면 룬 + 스파크
    const cy = bodyCenterY(ef.y), R = ef.r * depRaw * 0.62;
    if (vfxReady('sp_vortex')) {
      const aIn = Math.min(1, p * 5), aOut = p > 0.76 ? Math.max(0, (1 - p) / 0.24) : 1, aA = aIn * aOut;
      const S = R * 2.9 * (0.80 + p * 0.28);
      ctx.globalAlpha = 1;
      groundRing(x, ef.y + 4, R * (0.4 + p * 0.75), (1 - p) * 0.7, 9 * dep);
      ctx.globalAlpha = 1;
      drawVfxSheet('sp_vortex', x, cy + 2, S, S, clamp(p * 1.04, 0, 0.999), 0.98 * aA, 0, 0.5, 'lighter');
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      streakBurst(x, cy, R * 1.0, 10, 17, accPal, 0.75 * aA, 2);
      ctx.restore(); ctx.globalAlpha = 1;
    } else {
      runeCircle(x, ef.y + 4, R * 0.92, 0.8 * Math.min(1, p * 4) * (1 - p * 0.5), -G.time * 3.2, pal, accPal);
      groundGlow(x, ef.y + 6, R * 0.9, Math.sin(p * Math.PI) * 0.55);
      ctx.save(); ctx.translate(x, cy);
      for (let i = 0; i < 5; i++) { const q = clamp(p * 1.3 - i * 0.08, 0, 1), rr = R * (1.15 - q * 0.75);
        ctx.save(); ctx.rotate(G.time * 6.5 + i * 1.26);
        ctx.globalAlpha = (1 - q) * 0.85; ctx.strokeStyle = i % 2 ? pal.light : accPal.main; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(2.2, R * (0.075 - i * 0.01));
        ctx.beginPath(); ctx.ellipse(0, 0, rr, rr * 0.62, 0.4, i * 0.5, i * 0.5 + 2.1); ctx.stroke();
        ctx.restore(); }
      for (let i = 0; i < 10; i++) { const a = seeded(i * 13) * Math.PI * 2 + G.time * 4, rr = R * (1.1 - p * 0.85) * (0.5 + seeded(i * 7) * 0.5);
        ctx.globalAlpha = 0.9 * (1 - p * 0.3); ctx.fillStyle = i % 2 ? accPal.light : pal.core;
        ctx.beginPath(); ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr * 0.55, Math.max(1.6, R * 0.03), 0, 7); ctx.fill(); }
      ctx.restore();
    }
  } else if (ef.kind === 'spearRainFinal') { // 천창 폭우 마무리: [1.6B] 천창 낙하 대폭발 VFX 시트(가산) + 충격파 링 + 천창 낙하 + 잔광 불티
    const gy = ef.y + 4, R = ef.r * depRaw * 0.62, fall = clamp(ef.t / 0.2, 0, 1), fade = 1 - Math.max(0, p - 0.55) / 0.45;
    const sy = ef.y - 520 * (1 - fall);
    if (vfxReady('sp_final')) {
      const H = R * 4.9 * (0.86 + p * 0.22), W = H * 288 / 512;
      const aIn = Math.min(1, p * 12), aOut = p > 0.74 ? Math.max(0, (1 - p) / 0.26) : 1;
      ctx.globalAlpha = 1;
      drawVfxSheet('sp_final', x, gy + 8, W, H, clamp(p * 1.03, 0, 0.999), aIn * aOut, 0, 1, 'lighter');
      if (fall >= 1) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 2; i++) { const q = clamp((p - 0.12) * 1.6 - i * 0.15, 0, 1); if (q <= 0) continue;
          groundRing(x, gy, 26 + R * 1.6 * q, (1 - q) * 0.85, (14 - i * 5) * dep); }
        streakBurst(x, gy - 30, R * 1.7, 14, 31, accPal, 0.9 * fade, 2.4);
        ctx.restore(); ctx.globalAlpha = 1;
        shards(x, gy - 14, R * 1.5, 16, 21, accPal.light, pal.light, 0.92 * fade);
      }
      if (fall < 1) drawWeapon('spearman', x, sy, WEAPON_LEN.spearman * 3.1 * depRaw, Math.PI / 2, 1);
    } else {
      lightPillar(x, sy - 380, gy, 26 * depRaw, pal, 0.5 * fall * fade);
      if (fall >= 1) {
        for (let i = 0; i < 2; i++) { const q = clamp((p - 0.12) * 1.6 - i * 0.15, 0, 1); if (q <= 0) continue;
          groundRing(x, gy, 26 + R * 1.6 * q, (1 - q) * 0.85, (14 - i * 5) * dep); }
        groundGlow(x, gy, R * 1.3, Math.sin(clamp(p, 0, 1) * Math.PI) * 0.55);
        shards(x, gy - 14, R * 1.5, 16, 21, accPal.light, pal.light, 0.92 * fade);
        streakBurst(x, gy - 30, R * 1.6, 14, 31, accPal, 0.9 * fade, 2.4);
      }
      drawWeapon('spearman', x, sy, WEAPON_LEN.spearman * 3.1 * depRaw, Math.PI / 2, 1);
    }
  } else if (ef.kind === 'fireCast') { // 작열 화염구 시전: [1.6B] 화염 응집 VFX 시트(가산) + 지팡이 끝 글로우
    const R = ef.r * depRaw * (0.5 + p * 0.6), fade = 1 - p;
    if (vfxReady('mg_cast')) {
      const S = R * 3.3 * (0.7 + p * 0.3);
      ctx.globalAlpha = 1;
      drawVfxSheet('mg_cast', x, ef.y, S, S, clamp(p * 1.02, 0, 0.999), Math.min(1, p * 6) * 0.98, 0, 0.5, 'lighter');
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const gg = ctx.createRadialGradient(x, ef.y, 1, x, ef.y, R * 1.5); gg.addColorStop(0, pal.core); gg.addColorStop(0.35, pal.light); gg.addColorStop(0.7, pal.main); gg.addColorStop(1, pal.deep + '00');
      ctx.globalAlpha = 0.55 * fade; ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(x, ef.y, R * 1.5, 0, 7); ctx.fill();
      ctx.restore(); ctx.globalAlpha = 1;
    } else {
      ctx.save(); ctx.translate(x, ef.y);
      const gg = ctx.createRadialGradient(0, 0, 1, 0, 0, R * 1.5); gg.addColorStop(0, pal.core); gg.addColorStop(0.35, pal.light); gg.addColorStop(0.7, pal.main); gg.addColorStop(1, pal.deep + '00');
      ctx.globalAlpha = 0.9 * fade; ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0, 0, R * 1.5, 0, 7); ctx.fill();
      ctx.rotate(G.time * 4); ctx.globalAlpha = 0.9 * fade;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(0, 0, R * (0.5 + i * 0.22), i * 2.1, i * 2.1 + 1.2); ctx.strokeStyle = i % 2 ? accPal.light : pal.core; ctx.lineWidth = Math.max(1.6, R * 0.09); ctx.lineCap = 'round'; ctx.stroke(); }
      ctx.restore();
    }
  } else if (ef.kind === 'fireBurst') { // 작열 화염구 착탄: [1.6B] 화염 폭발 VFX 시트(가산) + 충격 테두리 + 불티
    const gy = ef.y, cy = bodyCenterY(ef.y), R = ef.r * depRaw * 0.6 * (0.5 + p * 0.65), fade = 1 - Math.max(0, p - 0.5) / 0.5;
    if (vfxReady('mg_fire')) {
      const S = R * (ef.big ? 4.4 : 3.8);
      ctx.globalAlpha = 1;
      drawVfxSheet('mg_fire', x, cy, S, S, clamp(p * 1.04, 0, 0.999), Math.min(1, p * 10) * fade, 0, 0.5, 'lighter');
      if (p < 0.5) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (1 - p * 2) * 0.75; ctx.strokeStyle = accPal.light; ctx.lineWidth = 4 * dep + 1.2; ctx.beginPath(); ctx.arc(x, cy, R * (1.1 + p * 1.6), 0, 7); ctx.stroke(); ctx.restore(); }
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      streakBurst(x, cy, R * 1.6, ef.big ? 14 : 9, 17, accPal, 0.92 * fade, 2);
      ctx.restore(); ctx.globalAlpha = 1;
      shards(x, gy - 16, R * 1.3, ef.big ? 12 : 7, 23, pal.core, accPal.light, 0.95 * fade);
    } else {
      groundGlow(x, gy + 6, R * 1.1, Math.sin(p * Math.PI) * 0.6);
      const gg = ctx.createRadialGradient(x, cy, 2, x, cy, R * 1.4);
      gg.addColorStop(0, pal.core); gg.addColorStop(0.3, pal.light); gg.addColorStop(0.62, pal.main); gg.addColorStop(1, pal.deep + '00');
      ctx.globalAlpha = 0.85 * fade; ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(x, cy, R * 1.4, 0, 7); ctx.fill();
      const fsz = (ef.big ? 240 : 170) * depRaw * (0.55 + p * 0.6);
      drawFxImg('fx-flame', x, cy, fsz, fsz, Math.sin(ef.t * 8) * 0.15, 0.92 * fade);
      if (p < 0.5) { ctx.globalAlpha = (1 - p * 2) * 0.9; ctx.strokeStyle = accPal.light; ctx.lineWidth = 4 * dep + 1.2; ctx.beginPath(); ctx.arc(x, cy, R * (0.9 + p * 1.4), 0, 7); ctx.stroke(); }
      streakBurst(x, cy, R * 1.5, ef.big ? 14 : 9, 17, accPal, 0.92 * fade, 2);
      shards(x, gy - 16, R * 1.3, ef.big ? 12 : 7, 23, pal.core, accPal.light, 0.95 * fade);
    }
  } else if (ef.kind === 'frostPrison') { // 빙결 감옥: [1.6B] 얼음 감옥 VFX 시트(가산) + 서리 마법진 + 서리 결정
    const cy = bodyCenterY(ef.y), R = ef.r * depRaw * 0.62, grow = Math.sin(Math.min(1, p * 1.6) * Math.PI / 2), fade = 1 - Math.max(0, p - 0.66) / 0.34;
    if (vfxReady('mg_frost')) {
      const S = R * 2.15 * (0.86 + grow * 0.16);
      ctx.globalAlpha = 1;
      drawVfxSheet('mg_frost', x, ef.y + 8, S, S, clamp(p * 1.04, 0, 0.999), Math.min(1, p * 8) * fade, 0, 1, 'lighter');
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 12; i++) { const a = seeded(i * 19) * Math.PI * 2 + G.time, rr = R * (0.2 + seeded(i * 11) * 0.85), px2 = x + Math.cos(a) * rr, py2 = ef.y - 20 - p * 110 * depRaw * seeded(i * 5);
        ctx.globalAlpha = 0.9 * fade; ctx.strokeStyle = i % 2 ? accPal.light : pal.core; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(px2 - 4, py2); ctx.lineTo(px2 + 4, py2); ctx.moveTo(px2, py2 - 4); ctx.lineTo(px2, py2 + 4); ctx.stroke(); }
      ctx.restore(); ctx.globalAlpha = 1;
    } else {
      runeCircle(x, ef.y + 4, R, 0.9 * Math.min(1, p * 4) * fade, G.time * 1.6, pal, accPal);
      groundGlow(x, ef.y + 6, R * 1.05, Math.sin(p * Math.PI) * 0.55);
      const N = 9;
      for (let i = 0; i < N; i++) {
        const a = i / N * Math.PI * 2 + 0.35, bx = x + Math.cos(a) * R * 0.82, by = ef.y + 4 + Math.sin(a) * R * 0.82 * 0.42;
        const hh = (150 + seeded(i * 7) * 88) * depRaw * 0.62 * grow;
        drawFxImg('fx-ice', bx, by, hh * 0.78, hh, Math.sin(a) * 0.18, 0.82 * fade, 1);
      }
      const csz = 170 * depRaw * grow * 0.62;
      drawFxImg('fx-ice', x, ef.y - 8, csz * 0.8, csz, 0, 0.9 * fade, 1);
      for (let i = 0; i < 12; i++) { const a = seeded(i * 19) * Math.PI * 2 + G.time, rr = R * (0.2 + seeded(i * 11) * 0.85), px2 = x + Math.cos(a) * rr, py2 = ef.y - 20 - p * 110 * depRaw * seeded(i * 5);
        ctx.globalAlpha = 0.9 * fade; ctx.strokeStyle = i % 2 ? accPal.light : pal.core; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(px2 - 4, py2); ctx.lineTo(px2 + 4, py2); ctx.moveTo(px2, py2 - 4); ctx.lineTo(px2, py2 + 4); ctx.stroke(); }
    }
  } else if (ef.kind === 'meteorFinal') { // 유성우 마무리: 초대형 유성 강타
    const gy = ef.y + 4, R = ef.r * depRaw * 0.7, fall = clamp(ef.t / 0.22, 0, 1), fade = 1 - Math.max(0, p - 0.5) / 0.5;
    if (fall < 1) {
      const hx = x + 240 * (1 - fall), hy = gy - 520 * (1 - fall) - 60;
      for (let i = 1; i <= 4; i++) { const bf = clamp(fall - i * 0.05, 0, 1); const bx2 = x + 240 * (1 - bf) + 70, by2 = gy - 520 * (1 - bf) - 90;
        const sr = (34 - i * 5) * depRaw * 0.5; const sg = ctx.createRadialGradient(bx2, by2, 1, bx2, by2, sr);
        sg.addColorStop(0, i % 2 ? accPal.light : pal.core); sg.addColorStop(0.5, pal.main); sg.addColorStop(1, pal.deep + '00');
        ctx.globalAlpha = 0.85 - i * 0.14; ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(bx2, by2, sr, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1;
      const ms = 420 * depRaw * 0.62;
      const ok = drawFxImg('fx-meteor', hx, hy, ms, ms * 0.96, -0.08, 1);
      if (!ok) orbBlast(hx, hy, ms * 0.34, 0.95);
    } else if (vfxReady('mt_impact') && vfxReady('mt_crater')) {
      // [1.55] 초대형 유성 착탄: 지면 용암 크레이터 데칼(스크린) + 대형 화염·용암 폭발 플룸(가산) + 충격파 링 + 불티
      const q = clamp((p - 0.2) * 1.6, 0, 1);
      // 1) 지면 크레이터 데칼 (발광 → 냉각)
      drawVfxSheet('mt_crater', x, gy + 6, R * 2.95, R * 2.95 * 0.44, clamp(0.04 + q * 0.95, 0, 0.999), 0.98, 0, 0.5, 'screen');
      // 2) 충격파 링 2겹 (가산)
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 2; i++) { const qq = clamp((p - 0.2) * 1.5 - i * 0.16, 0, 1); if (qq <= 0) continue;
        groundRing(x, gy, 26 + R * 1.7 * qq, (1 - qq) * 0.85, (15 - i * 5) * dep); }
      ctx.restore();
      // 3) 초대형 착탄 플룸 (5프레임, 가산) — 착탄 순간부터
      drawVfxSheet('mt_impact', x, gy + 12, R * 2.7, R * 2.7, clamp(q * 1.02, 0, 0.999), p > 0.72 ? Math.max(0, (1 - p) / 0.28) : 1, 0, 1, 'lighter');
      // 4) 잔광 불티 (가산)
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 16; i++) {
        const aa = seeded(i * 23 + 41) * Math.PI * 2, dist = R * (0.3 + q * 1.35) * (0.5 + seeded(i * 9) * 0.55);
        const ex = x + Math.cos(aa) * dist, ey = gy - Math.sin(Math.min(1, q * 1.2) * Math.PI) * R * (0.4 + seeded(i * 11) * 0.7) - q * 20;
        const sr = (2.6 + seeded(i * 5) * 2.6) * (1 - q * 0.45);
        const eg = ctx.createRadialGradient(ex, ey, 0.5, ex, ey, sr * 2.4);
        eg.addColorStop(0, '#fff6cc'); eg.addColorStop(0.4, i % 2 ? '#ffb84d' : pal.core); eg.addColorStop(1, 'rgba(255,90,20,0)');
        ctx.globalAlpha = (1 - q) * 0.95; ctx.fillStyle = eg;
        ctx.beginPath(); ctx.arc(ex, ey, sr * 2.4, 0, 7); ctx.fill();
      }
      ctx.restore(); ctx.globalAlpha = 1;
      shards(x, gy - 20, R * 1.5, 14, 41, pal.core, accPal.light, 0.85 * fade);
    } else {
      const q = clamp((p - 0.2) * 1.6, 0, 1);
      groundGlow(x, gy, R * 1.25 * (0.5 + q * 0.6), (1 - p * 0.5) * 0.62);
      orbBlast(x, bodyCenterY(ef.y), R * (0.5 + q * 0.55), 0.85 * fade);
      for (let i = 0; i < 2; i++) { const qq = clamp((p - 0.2) * 1.5 - i * 0.16, 0, 1); if (qq <= 0) continue;
        groundRing(x, gy, 26 + R * 1.7 * qq, (1 - qq) * 0.85, (15 - i * 5) * dep); }
      shards(x, gy - 20, R * 1.6, 18, 41, pal.core, accPal.light, 0.92 * fade);
      streakBurst(x, bodyCenterY(ef.y), R * 1.9, 16, 43, accPal, 0.9 * fade, 2.6);
    }
  } else if (ef.kind === 'holyStrike') { // 성광 강타: [1.6B] 금빛 성광 강타 VFX 시트(가산) + 잔상 + 스파크
    const cy = bodyCenterY(ef.y), R = ef.r * depRaw * 0.95, ext = 0.35 + 0.65 * (1 - Math.pow(1 - p, 2.4)), fade = p < 0.6 ? 1 : 1 - (p - 0.6) / 0.4;
    ctx.save(); ctx.translate(x, cy); ctx.scale(ef.dir, 1);
    if (vfxReady('hl_strike')) {
      const W = R * 2.05 * (0.84 + ext * 0.20), H = W * 252 / 448;
      ctx.globalAlpha = 1;
      drawVfxSheet('hl_strike', R * 0.42, -4, W * 1.08, H * 1.08, clamp(p * 0.82, 0, 0.999), 0.36 * fade, -0.10, 0.5, 'lighter');
      drawVfxSheet('hl_strike', R * 0.42, -4, W, H, clamp(p * 1.04, 0, 0.999), 0.98 * fade, 0.04, 0.5, 'lighter');
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      streakBurst(R * 0.42, -4, R * 0.75, 10, 51, accPal, 0.9 * fade, 2);
      ctx.restore(); ctx.globalAlpha = 1;
    } else {
      for (let i = 0; i < 3; i++) { const wv = (i - 1) * 0.24;
        const gr = ctx.createLinearGradient(0, 0, R * ext, 0); gr.addColorStop(0, pal.deep); gr.addColorStop(0.45, pal.main); gr.addColorStop(0.8, pal.light); gr.addColorStop(1, pal.core);
        ctx.globalAlpha = 0.9 * fade; ctx.strokeStyle = gr; ctx.lineCap = 'round';
        ctx.lineWidth = Math.max(3, (i === 1 ? 15 : 8) * dep);
        ctx.beginPath(); ctx.moveTo(0, wv * 34 * dep); ctx.quadraticCurveTo(R * ext * 0.55, wv * 66 * dep, R * ext, wv * 20 * dep); ctx.stroke(); }
      ctx.save(); ctx.translate(R * 0.42, -4); ctx.rotate(-0.35 + p * 0.5);
      crescent(R * 0.62, R * 0.3, -1.25, 0.95, 0.96 * fade);
      ctx.restore();
    }
    ctx.restore();
    streakBurst(x, cy, R * 1.15, 10, 51, accPal, 0.9 * fade, 2);
    shards(x, cy, R * 1.0, 8, 53, accPal.light, pal.light, 0.92 * fade);
  } else if (ef.kind === 'healBloom') { // 치유의 빛: [1.6B] 치유 빛꽃 VFX 시트(가산) + 상승 꽃잎 + 후광
    const cy = bodyCenterY(ef.y), R = ef.r * depRaw * 0.62, grow = Math.sin(Math.min(1, p * 1.5) * Math.PI / 2), fade = 1 - Math.max(0, p - 0.62) / 0.38;
    if (vfxReady('hl_heal')) {
      const S = R * 2.7 * (0.84 + grow * 0.18);
      ctx.globalAlpha = 1;
      drawVfxSheet('hl_heal', x, ef.y + 8, S, S, clamp(p * 1.03, 0, 0.999), Math.min(1, p * 8) * fade, 0, 1, 'lighter');
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 10; i++) { const a = seeded(i * 11) * Math.PI * 2, rr = R * (0.25 + seeded(i * 7) * 0.75);
        const px2 = x + Math.cos(a) * rr, py2 = ef.y - 20 - ((p * 150 + i * 23) % 150) * depRaw * 0.5;
        ctx.globalAlpha = 0.9 * fade; ctx.fillStyle = i % 2 ? accPal.light : pal.core;
        ctx.beginPath(); ctx.ellipse(px2, py2, 3.4 * depRaw * 0.5, 5.4 * depRaw * 0.5, i, 0, 7); ctx.fill(); }
      ctx.restore(); ctx.globalAlpha = 1;
      streakBurst(x, cy, R * 1.15, 10, 61, accPal, 0.85 * fade);
    } else {
      runeCircle(x, ef.y + 4, R * 0.86, 0.85 * Math.min(1, p * 4) * fade, G.time * 1.2, pal, accPal);
      groundGlow(x, ef.y + 6, R, Math.sin(p * Math.PI) * 0.55);
      ctx.save(); ctx.translate(x, cy); ctx.scale(1, 0.7);
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + G.time * 0.5;
        ctx.save(); ctx.rotate(a); ctx.translate(R * 0.42 * grow, 0); ctx.scale(1, 0.62); ctx.rotate(-0.5);
        crescent(R * 0.44 * grow, R * 0.2 * grow, -0.95, 0.95, 0.72 * fade); ctx.restore(); }
      ctx.restore();
      orbBlast(x, cy, R * 0.3 * grow, 0.75 * fade);
      for (let i = 0; i < 10; i++) { const a = seeded(i * 11) * Math.PI * 2, rr = R * (0.25 + seeded(i * 7) * 0.75);
        const px2 = x + Math.cos(a) * rr, py2 = ef.y - 20 - ((p * 150 + i * 23) % 150) * depRaw * 0.5;
        ctx.globalAlpha = 0.9 * fade; ctx.fillStyle = i % 2 ? accPal.light : pal.core;
        ctx.beginPath(); ctx.ellipse(px2, py2, 3.4 * depRaw * 0.5, 5.4 * depRaw * 0.5, i, 0, 7); ctx.fill(); }
      streakBurst(x, cy, R * 1.15, 10, 61, accPal, 0.9 * fade);
    }
  } else if (ef.kind === 'holyJudgment') { // 신성 심판: [1.6B] 천상 신성 심판 VFX 시트(가산) + 충격파 링 + 성광 깃털
    const gy = ef.y + 4, R = ef.r * depRaw * 0.62, fade = 1 - Math.max(0, p - 0.68) / 0.32;
    if (vfxReady('hl_judge')) {
      const H = R * 3.7 * (0.88 + p * 0.18), W = H * 336 / 448;
      const aIn = Math.min(1, p * 10), aOut = p > 0.78 ? Math.max(0, (1 - p) / 0.22) : 1;
      ctx.globalAlpha = 1;
      drawVfxSheet('hl_judge', x, gy + 8, W, H, clamp(p * 1.03, 0, 0.999), aIn * aOut, 0, 1, 'lighter');
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 2; i++) { const qq = clamp(p * 1.4 - i * 0.18, 0, 1); if (qq <= 0) continue;
        groundRing(x, gy, 24 + R * 1.6 * qq, (1 - qq) * 0.85, (14 - i * 4) * dep); }
      for (let i = 0; i < 12; i++) { const a = seeded(i * 23 + 5) * Math.PI * 2, rr = R * (0.2 + seeded(i * 13) * 0.85), px2 = x + Math.cos(a) * rr, py2 = gy - 20 - ((p * 200 + i * 31) % 200) * depRaw * 0.5;
        ctx.globalAlpha = 0.9 * fade; ctx.fillStyle = i % 2 ? accPal.core : pal.light;
        ctx.save(); ctx.translate(px2, py2); ctx.rotate(Math.sin(p * 6 + i) * 0.4); ctx.beginPath(); ctx.ellipse(0, 0, 6 * depRaw * 0.5, 2.4 * depRaw * 0.5, 0, 0, 7); ctx.fill(); ctx.restore(); }
      streakBurst(x, bodyCenterY(ef.y), R * 1.7, 14, 71, accPal, 0.9 * fade, 2.4);
      ctx.restore(); ctx.globalAlpha = 1;
    } else {
      runeCircle(x, gy, R * 1.05, 0.9 * Math.min(1, p * 4) * fade, G.time * 2.2, pal, accPal);
      groundGlow(x, gy, R * 1.2, Math.sin(p * Math.PI) * 0.6);
      [[0, 1.0, 0], [-0.55, 0.62, 0.08], [0.55, 0.62, 0.16]].forEach(([ox, k, dl], i) => {
        const q = clamp((p - dl) / 0.3, 0, 1); if (q <= 0) return;
        lightPillar(x + ox * R, gy - 560, gy, 46 * depRaw * k * (0.5 + q * 0.5), i === 0 ? pal : accPal, 0.72 * fade);
        const qq = clamp((p - dl) * 1.4, 0, 1);
        groundRing(x + ox * R, gy, 24 + R * 1.5 * k * qq, (1 - qq) * 0.85, (14 - i * 3) * dep);
      });
      for (let i = 0; i < 12; i++) { const a = seeded(i * 23 + 5) * Math.PI * 2, rr = R * (0.2 + seeded(i * 13) * 0.85), px2 = x + Math.cos(a) * rr, py2 = gy - 20 - ((p * 200 + i * 31) % 200) * depRaw * 0.5;
        ctx.globalAlpha = 0.9 * fade; ctx.fillStyle = i % 2 ? accPal.core : pal.light;
        ctx.save(); ctx.translate(px2, py2); ctx.rotate(Math.sin(p * 6 + i) * 0.4); ctx.beginPath(); ctx.ellipse(0, 0, 6 * depRaw * 0.5, 2.4 * depRaw * 0.5, 0, 0, 7); ctx.fill(); ctx.restore(); }
      streakBurst(x, bodyCenterY(ef.y), R * 1.7, 14, 71, accPal, 0.9 * fade, 2.4);
    }
  } else if (ef.kind === 'holyBolt') { // 신성 심판 연타: [1.6B] 소형 성광 기둥 VFX 시트(가산) + 충격파 링 + 스파크
    const gy = ef.y, R = ef.r * depRaw * 0.55, fade = 1 - p;
    if (vfxReady('hl_bolt')) {
      const H = R * 8.0 * (0.86 + p * 0.22), W = H * 288 / 384;
      ctx.globalAlpha = 1;
      drawVfxSheet('hl_bolt', x, gy + 8, W, H, clamp(p * 1.04, 0, 0.999), Math.min(1, p * 12) * fade, 0, 1, 'lighter');
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      groundRing(x, gy, 22 + R * 1.2 * Math.min(1, p * 1.6), (1 - Math.min(1, p * 1.4)) * 0.85, 10 * dep);
      streakBurst(x, gy - 30, R * 1.3, 8, 80 + (ef.n || 0) * 5, accPal, 0.9 * fade, 2);
      ctx.restore(); ctx.globalAlpha = 1;
    } else {
      lightPillar(x, gy - 420, gy, 30 * depRaw * (0.6 + p * 0.4), pal, 0.78 * fade);
      groundRing(x, gy, 22 + R * 1.2 * Math.min(1, p * 1.6), (1 - Math.min(1, p * 1.4)) * 0.85, 10 * dep);
      streakBurst(x, gy - 30, R * 1.3, 8, 80 + (ef.n || 0) * 5, accPal, 0.9 * fade, 2);
    }
  } else if (ef.kind === 'railBeam') { // 철갑 관통탄: [1.6B] 레일 빔 VFX 시트(가산) + 충격 링 + 블루 스파크
    const R = ef.r * depRaw * 0.7, ext = Math.min(1, p * 5.5), fade = p < 0.74 ? 1 : 1 - (p - 0.74) / 0.26;
    ctx.save(); ctx.translate(x, ef.y); ctx.scale(ef.dir, 1);
    const L = R * ext;
    if (vfxReady('gn_rail')) {
      const W = Math.max(90, L * 1.12), H = W * 252 / 448;
      ctx.globalAlpha = 1;
      drawVfxSheet('gn_rail', L * 0.5, 0, W, H, clamp(p * 1.02, 0, 0.999), fade, 0, 0.5, 'lighter');
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      streakBurst(L * 0.92, 0, 70 * depRaw, 10, 91, accPal, 0.9 * fade, 2);
      ctx.restore(); ctx.globalAlpha = 1;
    } else {
      const g1 = ctx.createLinearGradient(0, 0, L, 0); g1.addColorStop(0, pal.deep); g1.addColorStop(0.5, pal.main); g1.addColorStop(1, pal.light);
      ctx.globalAlpha = 0.9 * fade; ctx.strokeStyle = g1; ctx.lineWidth = 42 * dep; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(L, 0); ctx.stroke();
      ctx.globalAlpha = 0.98 * fade; ctx.strokeStyle = pal.main; ctx.lineWidth = 22 * dep;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(L, 0); ctx.stroke();
      ctx.globalAlpha = 0.98 * fade; ctx.strokeStyle = accPal.main; ctx.lineWidth = 12 * dep;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(L, 0); ctx.stroke();
      ctx.strokeStyle = accPal.light; ctx.lineWidth = 5 * dep;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(L, 0); ctx.stroke();
      streakBurst(L * 0.92, 0, 70 * depRaw, 10, 91, accPal, 0.9 * fade, 2);
      ctx.strokeStyle = pal.light; ctx.lineWidth = 3 * dep; ctx.globalAlpha = 0.9 * fade;
      ctx.beginPath(); ctx.ellipse(16, 0, 12 * dep, 26 * dep, 0, 0, 7); ctx.stroke();
    }
    ctx.restore();
  } else if (ef.kind === 'flameCone') { // 화염 산탄: [1.6B] 화염 산탄 부채꼴 VFX 시트(가산) + 스파크
    ctx.save(); ctx.translate(x, ef.y); ctx.scale(ef.dir, 1);
    const R = ef.r * depRaw * (0.6 + p * 0.9), fade = 1 - p;
    if (vfxReady('gn_flame')) {
      const W = R * 3.3, H = W * 252 / 448;
      ctx.globalAlpha = 1;
      drawVfxSheet('gn_flame', W * 0.30, 0, W, H, clamp(p * 1.04, 0, 0.999), Math.min(1, p * 14) * fade + 0.05, 0, 0.5, 'lighter');
      ctx.globalAlpha = 1;
    } else {
      const gg = ctx.createLinearGradient(0, 0, R, 0);
      gg.addColorStop(0, pal.core); gg.addColorStop(0.4, pal.light); gg.addColorStop(0.75, pal.main); gg.addColorStop(1, pal.deep + '00');
      ctx.globalAlpha = 0.9 * fade; ctx.fillStyle = gg;
      ctx.beginPath(); ctx.moveTo(0, -6 * dep); ctx.quadraticCurveTo(R * 0.5, -R * 0.5, R, -R * 0.42);
      ctx.quadraticCurveTo(R * 1.06, 0, R, R * 0.42); ctx.quadraticCurveTo(R * 0.5, R * 0.5, 0, 6 * dep); ctx.closePath(); ctx.fill();
      for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.2;
        ctx.globalAlpha = 0.9 * fade; ctx.strokeStyle = i % 2 ? accPal.light : pal.core; ctx.lineWidth = 3 * dep + 1; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(R * 0.12, a * R * 0.12); ctx.lineTo(R * (0.8 + i * 0.03), a * R * 0.85); ctx.stroke(); }
    }
    ctx.restore();
    streakBurst(x, ef.y, R * 1.05, 8, 97, accPal, 0.85 * fade, 1.8);
  } else if (ef.kind === 'bombFinal') { // 융단 폭격 마무리: [1.6B] 대형 폭발 VFX 시트(가산) + 충격파 링 + 잔광 불티
    const gy = ef.y + 4, cy = bodyCenterY(ef.y), R = ef.r * depRaw * 0.62 * (0.5 + p * 0.65), fade = 1 - Math.max(0, p - 0.55) / 0.45;
    if (vfxReady('gn_bomb')) {
      const W = R * 4.2 * (0.84 + p * 0.26), H = W * 252 / 448;
      const aIn = Math.min(1, p * 10), aOut = p > 0.72 ? Math.max(0, (1 - p) / 0.28) : 1;
      ctx.globalAlpha = 1;
      drawVfxSheet('gn_bomb', x, gy + 8, W, H, clamp(p * 1.03, 0, 0.999), aIn * aOut, 0, 1, 'lighter');
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 2; i++) { const qq = clamp(p * 1.4 - i * 0.14, 0, 1); if (qq <= 0) continue;
        groundRing(x, gy, 26 + ef.r * depRaw * 0.62 * 1.6 * qq, (1 - qq) * 0.82, (14 - i * 4) * dep); }
      streakBurst(x, cy, R * 1.7, 14, 79, accPal, 0.9 * fade, 2.4);
      ctx.restore(); ctx.globalAlpha = 1;
      shards(x, gy - 18, R * 1.5, 14, 77, accPal.light, pal.core, 0.92 * fade);
    } else {
      groundGlow(x, gy, R * 1.25, Math.sin(p * Math.PI) * 0.6);
      orbBlast(x, cy, R * 0.78, 0.85 * fade);
      drawFxImg('fx-bomb', x, cy - 6, R * 1.15, R * 1.15, Math.sin(ef.t * 6) * 0.2, 0.92 * fade);
      for (let i = 0; i < 2; i++) { const qq = clamp(p * 1.4 - i * 0.14, 0, 1); if (qq <= 0) continue;
        groundRing(x, gy, 26 + ef.r * depRaw * 0.62 * 1.6 * qq, (1 - qq) * 0.82, (14 - i * 4) * dep); }
      for (let i = 0; i < 7; i++) { const a = seeded(i * 21) * Math.PI * 2, rr = R * (0.4 + p * 0.7) * (0.5 + seeded(i * 9) * 0.5);
        const px2 = x + Math.cos(a) * rr, py2 = cy - p * R * 0.5 - Math.abs(Math.sin(a)) * rr * 0.4, sr = R * (0.16 + seeded(i * 5) * 0.12) * (0.6 + p * 0.8);
        const sg = ctx.createRadialGradient(px2 - sr * 0.3, py2 - sr * 0.3, 1, px2, py2, sr);
        sg.addColorStop(0, i % 2 ? '#d7c9b8' : accPal.light); sg.addColorStop(0.5, i % 2 ? '#7a6e82' : pal.main); sg.addColorStop(1, 'rgba(50,42,66,0)');
        ctx.globalAlpha = 0.88 * fade; ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(px2, py2, sr, 0, 7); ctx.fill(); }
      shards(x, gy - 18, R * 1.5, 14, 77, accPal.light, pal.core, 0.92 * fade);
      streakBurst(x, cy, R * 1.7, 14, 79, accPal, 0.9 * fade, 2.4);
    }
  } else if (ef.kind === 'weaponPose') { // 무기 오버레이 없음 (잔상 방지)
  } else if (ef.kind === 'telegraph') {
    // 공격범위/터지는 영역만 반투명 (스킬 본체는 불투명·화려하게) — 바닥이 비치는 경고 원
    ctx.globalCompositeOperation = 'source-over';
    const pulse = 0.5 + 0.5 * Math.sin(G.time * 18);
    const base = ctx.createRadialGradient(x, ef.y + 4, 2, x, ef.y + 4, ef.r);
    base.addColorStop(0, `rgba(255,80,45,${0.16 + pulse * 0.06})`);
    base.addColorStop(0.75, `rgba(255,55,30,${0.22 + pulse * 0.07})`);
    base.addColorStop(1, 'rgba(255,45,25,.08)');
    ctx.fillStyle = base;
    ctx.beginPath(); ctx.ellipse(x, ef.y + 4, ef.r, ef.r * 0.38, 0, 0, 7); ctx.fill();
    // 진행도: 터지기 직전까지 안쪽이 차오름 (반투명)
    const gr = ctx.createRadialGradient(x, ef.y + 4, 2, x, ef.y + 4, Math.max(2, ef.r * p));
    gr.addColorStop(0, `rgba(255,160,90,${0.28 + p * 0.25})`);
    gr.addColorStop(1, `rgba(255,60,35,${0.18 + p * 0.22})`);
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.ellipse(x, ef.y + 4, ef.r * p, ef.r * p * 0.38, 0, 0, 7); ctx.fill();
    // 테두리: 밝은 실선 + 회전 점선
    ctx.strokeStyle = `rgba(255,110,70,${0.8 + pulse * 0.2})`; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(x, ef.y + 4, ef.r, ef.r * 0.38, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,170,130,.6)'; ctx.lineWidth = 1.5; ctx.setLineDash([12, 9]);
    ctx.lineDashOffset = -G.time * 70;
    ctx.beginPath(); ctx.ellipse(x, ef.y + 4, ef.r * 0.92, ef.r * 0.35, 0, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
    // 디테일: 안쪽 링 + 방사 틱 + 카운트다운 아크 + 중심 다이아몬드
    ctx.strokeStyle = 'rgba(255,140,95,.4)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(x, ef.y + 4, ef.r * 0.62, ef.r * 0.62 * 0.38, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = `rgba(255,170,130,${0.55 + pulse * 0.3})`; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + G.time * 0.9;
      const c = Math.cos(a), s = Math.sin(a);
      ctx.beginPath(); ctx.moveTo(x + c * ef.r * 0.88, ef.y + 4 + s * ef.r * 0.88 * 0.38);
      ctx.lineTo(x + c * ef.r * 1.0, ef.y + 4 + s * ef.r * 1.0 * 0.38); ctx.stroke(); }
    ctx.strokeStyle = `rgba(255,205,160,${0.7 + pulse * 0.3})`; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(x, ef.y + 4, ef.r * 1.03, ef.r * 1.03 * 0.38, 0, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); ctx.stroke();
    const ds = 7 + pulse * 2.5;
    ctx.fillStyle = `rgba(255,190,145,${0.7 + pulse * 0.3})`;
    ctx.beginPath(); ctx.moveTo(x, ef.y + 4 - ds); ctx.lineTo(x + ds * 0.7, ef.y + 4);
    ctx.lineTo(x, ef.y + 4 + ds); ctx.lineTo(x - ds * 0.7, ef.y + 4); ctx.closePath(); ctx.fill();
  }
  ctx.restore(); ctx.globalAlpha = 1;
}
function drawMinimap(d) {
  const x0 = 786, y0 = 64, w = 164, h = 26;
  ctx.fillStyle = 'rgba(8,6,22,.78)'; ctx.fillRect(x0, y0, w, h);
  ctx.strokeStyle = '#6b5a2e'; ctx.lineWidth = 1.5; ctx.strokeRect(x0, y0, w, h);
  G.gates.forEach(g => { ctx.fillStyle = g.cleared ? '#8fe38f' : '#554a7a';
    ctx.fillRect(x0 + g.x / WORLD_W * w - 1, y0 + 4, 3, h - 8); });
  G.enemies.forEach(e => { if (e.hp <= 0) return; ctx.fillStyle = e.boss ? '#ff3c3c' : '#ff8a5c';
    ctx.fillRect(x0 + e.x / WORLD_W * w - 2, y0 + h / 2 - 2, 4, 4); });
  if (G.player) { ctx.fillStyle = '#7ae0ff';
    ctx.beginPath(); ctx.arc(x0 + G.player.x / WORLD_W * w, y0 + h / 2, 4, 0, 7); ctx.fill(); }
  G.remote.forEach(r => { ctx.fillStyle = '#8fe38f';
    ctx.beginPath(); ctx.arc(x0 + r.x / WORLD_W * w, y0 + h / 2, 3.5, 0, 7); ctx.fill(); });
}

/* ================= 인벤토리 ================= */
let invSel = -1, invFrom = 'game';   // 'game' | 'lobby' — 로비에서도 가방 열어 착용 가능
function curChar() { return (G.player && G.screen === 'game') || invFrom === 'game' && G.player ? G.player.ch : charSave(G.job.id); }
function openInventory(from) {
  if (!G.job) return;
  invFrom = from || (G.screen === 'lobby' ? 'lobby' : G.screen === 'hub' ? 'hub' : 'game');
  if (invFrom === 'game' && !G.player) return;
  G.paused = true; invSel = -1; bulkArm = false; invMsg = '';
  show('screen-inv');
  if (invFrom === 'game') $('hud').classList.remove('hidden');
  renderInventory();
}
function closeInventory() {
  G.paused = false;
  if (invFrom === 'lobby') { G.screen = 'lobby'; show('screen-lobby'); updateLobbyTop(); buildPartySlots(); }
  else if (invFrom === 'hub') { G.screen = 'hub'; show('screen-hub'); updateHub(); }
  else { show(null); $('hud').classList.remove('hidden'); updateHud(); }
}
function renderInventory() {
  const ch = curChar(), st = calcStats(G.job, ch);
  $('inv-cap').textContent = `(${ch.inventory.length}/${invCap()})`;
  const cv = $('inv-portrait'), g = cv.getContext('2d');
  g.clearRect(0, 0, 144, 180);
  drawSheetFrame(g, G.job.id, 72, 176, 168, charColors(G.job.id));
  // 스탯 2열 그리드: 소재/세트 줄이 늘어나도 장비 슬롯 3개가 패널 밖으로 밀리지 않게
  $('inv-stats').innerHTML =
    `<span class="wide">${displayName()} · ${G.job.name} Lv.${ch.level}</span>` +
    `<span>최대 HP <b>${fmt(st.maxHp)}</b></span><span>최대 MP <b>${fmt(st.maxMp)}</b></span>` +
    `<span>공격력 <b>${st.atk}</b></span><span>방어력 <b>${st.def}</b></span>` +
    `<span>치명타 <b>${st.crit}%</b></span><span>골드 <b>🪙 ${fmt(ch.gold)}</b></span>` +
    `<span>보석 <b>💎 ${fmt(save.gems)}</b></span><span>포션 <b>🧪 ${ch.inventory.filter(i => i.slot === 'potion').reduce((a, i) => a + (i.count || 1), 0)}</b></span>` +
    `<span class="wide">소재 <b>🪨 ${fmt(save.materials.ore)} · 🔮 ${fmt(save.materials.crystal)} · 🌟 ${fmt(save.materials.core)}</b></span>` +
    (st.activeSets && st.activeSets.length ? `<span class="wide" style="color:#ffd76a">🧩 ${st.activeSets.map(a => `${a.set.name} ${a.count}세트 발동`).join(' · ')}</span>` : '');
  const eq = $('equip-slots'); eq.innerHTML = '';
  ['weapon', 'armor', 'acc'].forEach(slot => {
    const it = ch.equip[slot];
    const div = document.createElement('div');
    div.className = 'equip-slot' + (it ? ' filled' : '');
    div.innerHTML = `<span class="slot-name">${ITEM_SLOTS[slot].name}</span>` +
      (it ? `<span class="r${it.rarity}"><b>${it.name}</b></span>` : '<span style="color:#6e639a">비어 있음</span>');
    if (it) { const tc = document.createElement('canvas'); tc.width = 34; tc.height = 34; tc.className = 'equip-thumb';
      tc.getContext('2d').drawImage(itemThumb(it), 0, 0, 34, 34); div.insertBefore(tc, div.children[1]); }
    div.title = it ? '클릭하면 해제' : '';
    div.onclick = () => { if (!it) return;
      if (ch.inventory.length >= invCap()) { invMsg = '가방이 가득 차서 해제할 수 없어요. 상점에서 확장하세요.'; renderInventory(); return; }
      ch.equip[slot] = null; ch.inventory.push(it); AudioSys.sfx('equip'); persist(); renderInventory(); };
    eq.appendChild(div);
  });
  const grid = $('inv-grid'); grid.innerHTML = '';
  for (let i = 0; i < invCap(); i++) {
    const it = ch.inventory[i], cell = document.createElement('div');
    cell.className = 'inv-cell' + (i === invSel ? ' sel' : '');
    if (it) {
      cell.style.borderColor = ['#3c3462', '#3c7a3c', '#2b6ea8', '#7a3ca8', '#c98a2b'][it.rarity];
      const c2 = document.createElement('canvas'); c2.width = 48; c2.height = 48; c2.className = 'inv-thumb';
      c2.getContext('2d').drawImage(itemThumb(it), 0, 0, 48, 48);
      cell.appendChild(c2);
      if (it.count > 1) cell.insertAdjacentHTML('beforeend', `<span class="cnt">x${it.count}</span>`);
      cell.title = `${RARITIES[it.rarity]} ${it.name}${setOf(it) ? ' · ' + setOf(it).name + ' 세트' : ''}`;
      cell.onclick = () => { invSel = i; AudioSys.sfx('click'); renderInventory(); };
      cell.ondblclick = () => equipSelected();
    }
    grid.appendChild(cell);
  }
  renderInvTools(ch);
  const detail = $('item-detail'), it = ch.inventory[invSel];
  if (!it) { detail.innerHTML = '아이템을 선택하세요. 더블클릭하면 바로 장착/사용합니다.'; return; }
  const cur = it.slot !== 'potion' ? ch.equip[it.slot] : null;
  let diff = '';
  if (cur) {
    const keys = ['atk', 'hp', 'def', 'crit'];
    diff = '<br>현재 장착 대비: ' + keys.map(k => {
      const d = effStat(it, k) - effStat(cur, k);
      return d ? `<span style="color:${d > 0 ? '#8fe38f' : '#ff8a7a'}">${{ atk: '공격', hp: 'HP', def: '방어', crit: '치명' }[k]} ${d > 0 ? '+' : ''}${d}</span>` : '';
    }).filter(Boolean).join(' · ');
  }
  detail.innerHTML = `<canvas id="detail-thumb" width="52" height="52"></canvas><b class="r${it.rarity}">[${RARITIES[it.rarity]}] ${it.name}</b> <small>(${ITEM_SLOTS[it.slot].name})</small><br>${itemStatText(it)}${setOf(it) ? `<br><span style="color:${setOf(it).color}">${setInfoText(it, ch)}</span>` : ''}${diff}` +
    `<div class="row"><button class="gold-btn" id="btn-equip">${it.slot === 'potion' ? '사용' : '장착'}</button>` +
    `<button class="gold-btn ghost" id="btn-sell">판매 (🪙${sellPrice(it)})</button>` +
    `<button class="gold-btn ghost" id="btn-discard">버리기</button></div>`;
  $('detail-thumb').getContext('2d').drawImage(itemThumb(it), 0, 0, 52, 52);
  $('btn-equip').onclick = equipSelected;
  $('btn-sell').onclick = () => { ch.gold += sellPrice(it); ch.inventory.splice(invSel, 1); invSel = -1;
    AudioSys.sfx('pickup'); persist(); renderInventory(); };
  $('btn-discard').onclick = () => { ch.inventory.splice(invSel, 1); invSel = -1; persist(); renderInventory(); };
}

/* 자동장착(스탯 좋은 거 우선) + 등급 이하 일괄 판매 */
let bulkRarity = 1, bulkArm = false, invMsg = '';
function itemScore(it, ch) {
  const s = it.stats || {};
  let score = effStat(it, 'atk') * 12 + effStat(it, 'hp') + effStat(it, 'def') * 18 + effStat(it, 'crit') * 10;
  if (it.setId !== undefined) {
    score += 120 + it.rarity * 60;                              // 세트 아이템 자체 가치
    if (ch) { const others = Object.entries(ch.equip || {})
      .filter(([slot, eq]) => eq && eq.setId === it.setId && slot !== it.slot).length;
      if (others >= 1) score += 350;                            // 2세트 발동 가치
      if (others >= 2) score += 550; }                          // 3세트 발동 가치
  }
  return Math.round(score);
}
function bulkSellTargets(ch) { return ch.inventory.filter(it => it.slot !== 'potion' && it.rarity <= bulkRarity); }
function renderInvTools(ch) {
  const sel = $('bulk-rarity'); if (!sel) return;
  if (!sel.options.length) RARITIES.forEach((r, i) => sel.add(new Option(r + ' 이하', i)));
  sel.value = bulkRarity;
  const targets = bulkSellTargets(ch), gold = targets.reduce((a, it) => a + sellPrice(it), 0);
  $('btn-bulk-sell').textContent = bulkArm && targets.length
    ? `정말 판매? ${targets.length}개 🪙${fmt(gold)}` : `일괄 판매 (${targets.length}개 🪙${fmt(gold)})`;
  $('btn-bulk-sell').disabled = !targets.length;
  $('inv-msg').textContent = invMsg;
  sel.onchange = () => { bulkRarity = +sel.value; bulkArm = false; invMsg = ''; renderInventory(); };
  $('btn-auto-equip').onclick = autoEquip;
  $('btn-bulk-sell').onclick = () => {
    if (!targets.length) return;
    if (!bulkArm) { bulkArm = true; invMsg = `${RARITIES[bulkRarity]} 이하 ${targets.length}개를 팔까요? 한 번 더 누르면 판매돼요.`; renderInventory(); return; }
    ch.inventory = ch.inventory.filter(it => !(it.slot !== 'potion' && it.rarity <= bulkRarity));
    ch.gold += gold; bulkArm = false; invSel = -1;
    invMsg = `${targets.length}개 판매 완료! 🪙 +${fmt(gold)}`;
    AudioSys.sfx('pickup'); persist(); renderInventory(); if (G.player) updateHud();
  };
}
function autoEquip() {
  const ch = curChar(); let changed = 0;
  ['weapon', 'armor', 'acc'].forEach(slot => {
    const cands = ch.inventory.filter(it => it.slot === slot);
    if (!cands.length) return;
    const best = cands.reduce((a, b) => itemScore(b, ch) > itemScore(a, ch) ? b : a);
    const cur = ch.equip[slot];
    if (cur && itemScore(cur, ch) >= itemScore(best, ch)) return;
    ch.inventory.splice(ch.inventory.indexOf(best), 1);
    ch.equip[slot] = best; if (cur) ch.inventory.push(cur);
    changed++;
  });
  bulkArm = false; invSel = -1;
  invMsg = changed ? `⚡ ${changed}개 부위 자동장착 완료!` : '이미 가장 좋은 장비예요.';
  AudioSys.sfx('equip'); persist();
  if (G.player && G.player.ch === ch) { const st = calcStats(G.job, ch);
    G.player.hp = Math.min(G.player.hp, st.maxHp); G.player.mp = Math.min(G.player.mp, st.maxMp); updateHud(); }
  renderInventory();
}
function sellPrice(it) { return Math.round((12 + it.tier * 7) * BALANCE.rarityMult[it.rarity] * (it.count || 1) * (1 + (it.plus || 0) * 0.25)); }
function equipItem(ch, it) {   // 인벤토리/뽑기 결과 공용 장착
  const idx = ch.inventory.indexOf(it); if (idx < 0 || it.slot === 'potion') return false;
  ch.inventory.splice(idx, 1);
  const old = ch.equip[it.slot];
  ch.equip[it.slot] = it;
  if (old) ch.inventory.push(old);
  AudioSys.sfx('equip'); persist();
  if (G.player && G.player.ch === ch) { const st = calcStats(G.job, ch);
    G.player.hp = Math.min(G.player.hp, st.maxHp); G.player.mp = Math.min(G.player.mp, st.maxMp); updateHud(); }
  return true;
}
function equipSelected() {
  const ch = curChar(), it = ch.inventory[invSel]; if (!it) return;
  if (it.slot === 'potion') {
    if (invFrom === 'lobby') { invMsg = '포션은 전투 중에 사용할 수 있어요.'; renderInventory(); return; }
    closeInventory(); usePotion(); return;
  }
  equipItem(ch, it); invSel = -1;
  invMsg = `✔ ${it.name} 장착 완료!`;
  renderInventory();
}


/* ================= 상점 / 뽑기 (과금 요소) =================
   UX 원칙: 가격·확률·잔액을 누르기 전에 그대로 보여주고(오해 방지),
   부족하면 왜 안 되는지 알려주며, 뽑은 장비는 그 자리에서 바로 장착해
   스탯 변화를 숫자로 보여준다(과금 효과 체감).
   P0 패치: 실제 결제·광고 SDK 미연동 — 보석 충전·초보자 패키지는 '출시 준비 중'으로 잠그고
   눌러도 안내만 표시하며 재화·아이템을 지급하지 않는다(무결제 지급 로직 제거). */
const GACHA_COST = { 1: 30, 10: 270 };
const GACHA_WEIGHTS = [20, 35, 28, 13, 4];   // 일반/고급/희귀/영웅/전설 %
const GEM_PACKS = [
  { gems: 100, price: '₩1,100', tag: '' },
  { gems: 550, price: '₩5,500', tag: '+10% 보너스' },
  { gems: 1200, price: '₩11,000', tag: '인기' },
  { gems: 3000, price: '₩27,000', tag: '최대 혜택' },
];
let shopFrom = 'lobby', shopMsg = '', lastGacha = [], gachaRevealing = false, gachaRevealTimer = null, staminaShopReturn = null;
let gachaRevealRefresh = null, gachaPopupItems = null;   // 뽑기 결과는 팝업에서만 보여주고 닫으면 비운다
function shopChar() { return G.job ? charSave(G.job.id) : null; }
function openShop(from) {
  if (!G.job) return;
  clearTimeout(gachaRevealTimer); gachaRevealing = false; lastGacha = []; gachaRevealRefresh = null;
  const reveal = $('gacha-reveal'); if (reveal) reveal.classList.add('hidden');
  shopFrom = from || (G.screen === 'lobby' ? 'lobby' : G.screen === 'hub' ? 'hub' : 'game');
  if (shopFrom === 'game') G.paused = true;
  show('screen-shop');
  if (shopFrom === 'game') $('hud').classList.remove('hidden');
  renderShop();
}
function closeShop() {
  clearTimeout(gachaRevealTimer); gachaRevealing = false; lastGacha = []; gachaRevealRefresh = null;
  const reveal = $('gacha-reveal'); if (reveal) reveal.classList.add('hidden');
  if (shopFrom === 'stamina') {   // 결과/사망 화면에서 보석 충전하러 갔다가 원래 화면으로 복귀
    const back = staminaShopReturn || 'screen-lobby'; staminaShopReturn = null;
    if (back === 'screen-lobby') { G.screen = 'lobby'; show('screen-lobby'); updateLobbyTop(); buildPartySlots(); }
    else show(back);
  }
  else if (shopFrom === 'lobby') { G.screen = 'lobby'; show('screen-lobby'); updateLobbyTop(); buildPartySlots(); }
  else if (shopFrom === 'hub') { G.screen = 'hub'; show('screen-hub'); updateHub(); }
  else if (shopFrom === 'inv') { show('screen-inv'); if (invFrom === 'game') $('hud').classList.remove('hidden'); renderInventory(); }
  else { G.paused = false; show(null); $('hud').classList.remove('hidden'); updateHud(); }
}
function gachaTier() { return clamp(save.unlocked, 0, 39); }  // 해금 진행도에 맞는 장비 티어
function rollGachaRarity() {
  let r = Math.random() * 100;
  for (let i = 0; i < 5; i++) { r -= GACHA_WEIGHTS[i]; if (r < 0) return i; }
  return 0;
}
function doGacha(n) {
  const ch = shopChar(), cost = GACHA_COST[n];
  if (save.gems < cost) { shopMsg = `💎 보석이 ${cost - save.gems}개 부족해요. 아래에서 충전하거나 스테이지 첫 클리어·보스 처치로 모을 수 있어요.`; renderShop(); return; }
  if (ch.inventory.length + n > invCap()) { shopMsg = `🎒 가방 공간이 부족해요 (${ch.inventory.length}/${invCap()}). 비우거나 아래에서 가방을 확장하세요.`; renderShop(); return; }
  save.gems -= cost;
  dailyInc('gacha');
  const items = [];
  for (let i = 0; i < n; i++) {
    save.gachaPity++;
    let rarity = rollGachaRarity();
    if (save.gachaPity >= 30) rarity = 4;                 // 천장: 30회째 전설 보장
    if (rarity === 4) save.gachaPity = 0;
    const it = makeItem(gachaTier(), { rarity });
    it.gacha = true;
    ch.inventory.push(it); items.push(it);
  }
  if (n === 10 && !items.some(it => it.rarity >= 3)) {    // 10회: 영웅 이상 1개 보장
    const low = items.reduce((a, b) => b.rarity < a.rarity ? b : a);
    const idx = ch.inventory.indexOf(low);
    const up = makeItem(gachaTier(), { rarity: 3 }); up.gacha = true;
    ch.inventory[idx] = up; items[items.indexOf(low)] = up;
  }
  lastGacha = items;
  const best = Math.max(...items.map(it => it.rarity));
  shopMsg = `✨ ${n}회 뽑기 완료! 최고 등급 [${RARITIES[best]}] — 팝업에서 바로 장착할 수 있어요.`;
  AudioSys.sfx(best >= 3 ? 'levelup' : 'pickup');
  persist(); renderShop(); updateLobbyTop(); if (G.player) updateHud();
  startGachaReveal(items, best);
}
function startGachaReveal(items, best) {
  const box = $('gacha-reveal'); if (!box) return;
  gachaRevealing = true;
  const ch = shopChar();
  const col = RARITY_COLS[best];
  box.className = 'rarity-' + best;
  box.style.setProperty('--reveal-col', col);
  $('gacha-reveal-title').textContent = best >= 4 ? '✦ 전설 등장! ✦' : best >= 3 ? '✧ 영웅 등장! ✧' : '✨ 소환 중…';
  $('gacha-reveal-summary').textContent = '';
  const orb = $('gacha-reveal-orb'); orb.classList.remove('hidden');
  // 파티클 폭발
  const pc = $('gacha-reveal-particles'); pc.innerHTML = '';
  for (let i = 0; i < 42; i++) {
    const sp = document.createElement('span');
    const ang = Math.random() * Math.PI * 2, dist = 130 + Math.random() * 300;
    sp.style.setProperty('--dx', Math.cos(ang) * dist + 'px');
    sp.style.setProperty('--dy', Math.sin(ang) * dist * .62 + 'px');
    sp.style.animationDelay = (Math.random() * .35) + 's';
    sp.style.background = i % 4 === 0 ? '#fff2b8' : col;
    pc.appendChild(sp);
  }
  // 카드 (처음엔 뒷면처럼 숨겼다가 순차 공개)
  const cards = $('gacha-reveal-cards'); cards.innerHTML = '';
  cards.className = items.length === 1 ? 'single' : 'multi';
  const cardRefs = [];
  items.forEach((it, i) => {
    const card = document.createElement('div');
    card.className = 'reveal-card r-bg' + it.rarity;
    card.style.animationDelay = (0.85 + i * 0.16) + 's';
    card.innerHTML = `<canvas width="72" height="72"></canvas>` +
      `<b class="r${it.rarity}">[${RARITIES[it.rarity]}] ${it.name}</b>` +
      `<small>${ITEM_SLOTS[it.slot].name} · ${itemStatText(it)}</small>` +
      (setOf(it) ? `<small style="color:${setOf(it).color}">🧩 ${setOf(it).name} 세트</small>` : '') +
      `<small class="gacha-diff"></small>`;
    card.querySelector('canvas').getContext('2d').drawImage(itemThumb(it), 0, 0, 72, 72);
    const b = document.createElement('button');
    b.className = 'gold-btn gacha-equip'; b.textContent = '바로 장착'; b.disabled = true;
    b.onclick = () => {
      if (equipItem(ch, it)) {
        shopMsg = `✔ ${it.name} 장착 완료! 스탯이 올랐는지 가방에서 확인하세요.`;
        if (gachaRevealRefresh) gachaRevealRefresh();
        updateLobbyTop();
      }
    };
    card.appendChild(b); cards.appendChild(card);
    cardRefs.push({ it, diff: card.querySelector('.gacha-diff'), btn: b });
  });
  // 장착 상태/점수 비교 갱신 (같은 부위를 연달아 장착해도 팝업 안에서 바로 반영)
  gachaRevealRefresh = () => {
    cardRefs.forEach(({ it, diff, btn }) => {
      const equipped = ch.equip[it.slot] === it;
      const inBag = ch.inventory.includes(it);
      const cur = ch.equip[it.slot];
      const d = cur && !equipped ? itemScore(it, ch) - itemScore(cur, ch) : 0;
      diff.textContent = equipped ? '장착 중' : cur ? `현재 대비 점수 ${d >= 0 ? '+' : ''}${d}` : '빈 슬롯';
      btn.textContent = equipped ? '✔ 장착 중' : '바로 장착';
      btn.disabled = gachaRevealing || equipped || !inBag;
    });
  };
  gachaRevealRefresh();
  const ok = $('btn-gacha-reveal-ok'); ok.textContent = '건너뛰기';
  box.classList.remove('hidden');
  AudioSys.sfx('rare');
  clearTimeout(gachaRevealTimer);
  gachaRevealTimer = setTimeout(() => finishGachaReveal(items, best), 900 + items.length * 160 + 450);
  ok.onclick = () => {
    if (gachaRevealing) { clearTimeout(gachaRevealTimer); finishGachaReveal(items, best); }
    else closeGachaReveal();
  };
  $('btn-gacha-reveal-close').onclick = () => closeGachaReveal();
  box.onclick = e => { if (e.target === box && !gachaRevealing) closeGachaReveal(); };
}
function closeGachaReveal() {
  clearTimeout(gachaRevealTimer);
  gachaRevealing = false; gachaRevealRefresh = null;
  lastGacha = [];   // 닫으면 결과는 상점에 남지 않는다 (장비는 가방에 있음)
  $('gacha-reveal').classList.add('hidden');
  renderShop(); updateLobbyTop(); if (G.player) updateHud();
}
function finishGachaReveal(items, best) {
  gachaRevealing = false;
  $('gacha-reveal-orb').classList.add('hidden');
  $('gacha-reveal-title').textContent =
    best >= 4 ? '✦ 전설 장비를 뽑았어요! ✦' : best >= 3 ? '✧ 영웅 장비를 뽑았어요! ✧' : '🎉 뽑기 결과';
  const counts = RARITIES.map((r, i) => {
    const n = items.filter(it => it.rarity === i).length;
    return n ? `${r} ${n}개` : '';
  }).filter(Boolean).join(' · ');
  const setNames = [...new Set(items.filter(it => setOf(it)).map(it => setOf(it).name + ' 세트'))];
  $('gacha-reveal-summary').textContent =
    `${items.length}개 획득 — ${counts}` + (setNames.length ? ` · 🧩 ${setNames.join(', ')}` : '') +
    ' · 카드에서 바로 장착할 수 있어요. 닫으면 상점으로 돌아갑니다.';
  $('btn-gacha-reveal-ok').textContent = '닫기';
  if (gachaRevealRefresh) gachaRevealRefresh();
  document.querySelectorAll('#gacha-reveal-cards .reveal-card')
    .forEach(card => { card.style.animationDelay = '0s'; card.classList.add('shown'); });
  AudioSys.sfx(best >= 3 ? 'levelup' : 'rare');
}
function renderShop() {
  const ch = shopChar(); if (!ch) return;
  updateStaminaUI();
  $('shop-gems').textContent = `💎 ${fmt(save.gems)}`;
  $('shop-gold').textContent = `🪙 ${fmt(ch.gold)}`;
  $('shop-msg').textContent = shopMsg;
  $('gacha-rates').textContent =
    `확률 ${RARITIES.map((r, i) => `${r} ${GACHA_WEIGHTS[i]}%`).join(' · ')} · 30회 천장 전설 보장 (현재 ${save.gachaPity}/30) · 가방 ${ch.inventory.length}/${invCap()}`;
  $('gacha-rates-note').textContent = '10연차 영웅 이상 1개 보장 · 30회째 전설 확정';
  const legal = $('gacha-legal');
  if (legal) {
    const tw = curLang() === 'zh';
    legal.classList.toggle('hidden', !tw);
    legal.textContent = tw ? RATES_TW_NOTICE : '';
  }
  $('btn-gacha-1').disabled = gachaRevealing || save.gems < GACHA_COST[1];
  $('btn-gacha-10').disabled = gachaRevealing || save.gems < GACHA_COST[10];
  // 뽑기 결과는 팝업에서만 보여준다 — 상점 본문에는 남기지 않음
  // 보석 충전 — P0 패치: 실제 결제 미연동 → '출시 준비 중' 잠금 (눌러도 보석 지급 없음)
  const gp = $('gem-packs'); gp.innerHTML = '';
  GEM_PACKS.forEach(pack => {
    const b = document.createElement('button'); b.className = 'shop-card locked'; b.dataset.locked = 'release-prep'; b.title = '출시 준비 중';
    b.innerHTML = `<span class="shop-ico">💎</span><b>보석 ${fmt(pack.gems)}개</b>` +
      (pack.tag ? `<small class="shop-tag">${pack.tag}</small>` : '<small>&nbsp;</small>') +
      `<span class="shop-price">${pack.price}</span><span class="shop-lock">출시 준비 중</span>`;
    b.onclick = () => { AudioSys.sfx('click'); shopMsg = '💎 보석 충전은 출시 준비 중이에요. 실제 결제가 연결되면 열립니다.'; renderShop(); };
    gp.appendChild(b);
  });
  // 패키지 · 편의
  const items = [
    { ico: '⚡', name: '스태미나 초기화',
      desc: `현재 ⚡ ${staminaCur()}/${STAMINA_MAX} · 1분마다 ⚡1 회복(접속 안 해도) · 던전 입장마다 ⚡ ${STAMINA_COST} 소비`,
      price: `💎 ${STAMINA_REFILL_GEMS}`,
      disabled: staminaCur() >= STAMINA_MAX,
      buy() { openStamina(0); return '⚡ 스태미나 초기화 팝업을 열었어요.'; } },
    { ico: '🎁', name: '초보자 패키지', desc: '💎300 + 포션 5개 + 영웅 장비 1개', price: '₩3,300', locked: true,
      buy() { return '🎁 패키지 구매는 출시 준비 중이에요. 실제 결제가 연결되면 열립니다.'; } },
    { ico: '🎒', name: '가방 확장 +20칸', desc: `현재 ${invCap()}칸 → ${Math.min(100, invCap() + 20)}칸 (최대 100칸)`, price: '💎 100', disabled: invCap() >= 100 || save.gems < 100,
      buy() { save.gems -= 100; save.invCap = Math.min(100, invCap() + 20); return `🎒 가방이 ${invCap()}칸으로 확장됐어요!`; } },
    { ico: '🪙', name: '골드 주머니', desc: '골드 +5,000 (판매·강화 자금)', price: '💎 50', disabled: save.gems < 50,
      buy() { save.gems -= 50; ch.gold += 5000; return '🪙 골드 5,000개를 받았어요!'; } },
    { ico: '🧪', name: '포션 5개', desc: '전투 중 HP 40% 회복', price: '🪙 300', disabled: ch.gold < 300,
      buy() { ch.gold -= 300; for (let i = 0; i < 5; i++) addToInventory(makePotion(), ch); return '🧪 포션 5개를 가방에 넣었어요!'; } },
  ];
  const si = $('shop-items'); si.innerHTML = '';
  items.forEach(it => {
    const b = document.createElement('button'); b.className = 'shop-card wide' + (it.locked ? ' locked' : '');
    b.disabled = !it.locked && (!!it.disabled || !!it.once);
    if (it.locked) { b.dataset.locked = 'release-prep'; b.title = '출시 준비 중'; }
    b.innerHTML = `<span class="shop-ico">${it.ico}</span><b>${it.name}</b><small>${it.desc}</small>` +
      `<span class="shop-price">${it.once ? '구매 완료' : it.price}</span>` + (it.locked ? `<span class="shop-lock">출시 준비 중</span>` : '');
    b.onclick = () => {
      shopMsg = it.buy();
      if (it.locked) { AudioSys.sfx('click'); renderShop(); return; }   // P0 패치: 잠긴 상품은 안내만 — 지급·저장 없음
      AudioSys.sfx('pickup'); persist(); renderShop(); updateLobbyTop(); if (G.player) updateHud();
      if (gachaPopupItems) { const pop = gachaPopupItems; gachaPopupItems = null;
        startGachaReveal(pop, Math.max(...pop.map(x => x.rarity))); }
    };
    si.appendChild(b);
  });
}
function reviveWithGems() {
  const p = G.player; if (!p || !p.dead) return;
  if (save.gems < 30) { toast(`💎 보석이 ${30 - save.gems}개 부족해요`); return; }
  save.gems -= 30; persist();
  const st = calcStats(G.job, p.ch);
  p.dead = false; p.deathT = 0; p.hp = st.maxHp; p.mp = st.maxMp; p.hurtT = 1.2;
  G.screen = 'game'; show(null); $('hud').classList.remove('hidden');
  AudioSys.sfx('levelup'); AudioSys.startBgm(DUNGEONS[G.dungeonTab].bgm, 1);
  toast('💎 부활했습니다! (보석 30개 사용)'); updateHud();
}

/* ================= 파티 네트워크 (SSE + POST) ================= */
/* 별도 파티 서버 URL(window.DB_PARTY_SERVER)이 없으면 같은 출처 /api, Capacitor 앱에서는 오프라인 */
const PARTY_SERVER_URL = (typeof window !== 'undefined' && typeof window.DB_PARTY_SERVER === 'string')
  ? window.DB_PARTY_SERVER.trim().replace(/\/+$/, '') : '';
const PARTY_OFFLINE_MSG = '현재 앱(오프라인) 버전에서는 멀티 파티 서버가 연결되어 있지 않습니다. 혼자 플레이는 바로 가능합니다.';
const Net = {
  baseUrl: PARTY_SERVER_URL,
  get isNativeApp() {
    return !!(window.Capacitor && (typeof window.Capacitor.isNativePlatform === 'function' ? window.Capacitor.isNativePlatform() : true));
  },
  get available() {
    if (this.baseUrl) return true;
    if (!location.protocol.startsWith('http')) return false;
    return !this.isNativeApp;
  },
  url(path) { return this.baseUrl ? this.baseUrl + path : path; },
  offlineError() { const e = new Error(PARTY_OFFLINE_MSG); e.code = 'PARTY_OFFLINE'; return e; },
  async post(path, body) {
    let res;
    try {
      res = await fetch(this.url(path), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    } catch (err) { throw this.offlineError(); }
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (!ct.includes('application/json')) throw this.offlineError();
    let data;
    try { data = await res.json(); } catch (err) { throw this.offlineError(); }
    if (!data || typeof data !== 'object') throw this.offlineError();
    if (!res.ok) {
      const msg = (typeof data.error === 'string' && data.error.trim()) ? data.error.trim() : '';
      throw new Error(msg || ('서버 오류 ' + res.status));
    }
    return data;
  },
};
function myInfo() { return { name: displayName(), job: G.job.id, level: charSave(G.job.id).level, colors: charSave(G.job.id).colors }; }
function showRoomInfo(msg) { $('room-info').textContent = msg; }
async function createRoom() {
  if (!Net.available) { showRoomInfo(PARTY_OFFLINE_MSG); return; }
  try {
    syncNameFromInput();
    const r = await Net.post('/api/rooms', myInfo());
    const roomId = (r && typeof r.roomId === 'string') ? r.roomId.trim().toUpperCase() : '';
    const playerId = (r && typeof r.playerId === 'string') ? r.playerId.trim() : '';
    if (!/^[A-Z0-9]{2,10}$/.test(roomId) || !playerId) throw Net.offlineError();
    joinRoomStream(roomId, playerId, true);
    $('room-info').innerHTML = `방 코드 <b>${roomId}</b> — 친구에게 알려주세요! (최대 4인)`;
  } catch (e) {
    if (e && e.code === 'PARTY_OFFLINE') showRoomInfo(PARTY_OFFLINE_MSG);
    else showRoomInfo('⚠ ' + ((e && e.message) || '파티 방을 만들지 못했습니다.'));
  }
}
async function joinRoom() {
  if (!Net.available) { showRoomInfo(PARTY_OFFLINE_MSG); return; }
  const code = $('input-room-code').value.trim().toUpperCase();
  if (!code) { toast('방 코드를 입력하세요'); return; }
  if (!/^[A-Z0-9]{2,10}$/.test(code)) { showRoomInfo('방 코드는 영문·숫자 조합이에요. 친구에게 받은 코드를 다시 확인해 주세요.'); return; }
  try {
    syncNameFromInput();
    const r = await Net.post(`/api/rooms/${code}/join`, myInfo());
    const playerId = (r && typeof r.playerId === 'string') ? r.playerId.trim() : '';
    if (!playerId) throw Net.offlineError();
    joinRoomStream(code, playerId, false);
    $('room-info').innerHTML = `방 <b>${code}</b>에 입장했어요. 방장이 시작하면 함께 출발합니다!`;
  } catch (e) {
    if (e && e.code === 'PARTY_OFFLINE') showRoomInfo(PARTY_OFFLINE_MSG);
    else showRoomInfo('⚠ ' + ((e && e.message) || '파티 방에 입장하지 못했습니다.'));
  }
}
function joinRoomStream(roomId, playerId, host) {
  if (!roomId || !playerId) return;
  if (G.party.es) G.party.es.close();
  G.party = { roomId, playerId, host, members: [], es: null };
  $('btn-start-party').classList.toggle('hidden', !host);
  $('btn-start-party').disabled = false;
  const es = new EventSource(`/api/rooms/${roomId}/events?playerId=${playerId}`);
  G.party.es = es;
  es.onmessage = ev => {
    let msg; try { msg = JSON.parse(ev.data); } catch (e) { return; }
    if (msg.type === 'members') {
      G.party.members = msg.members;
      $('member-list').innerHTML = msg.members.map(m =>
        `<li>${m.name} (${(JOBS.find(j => j.id === m.job) || {}).name || m.job} Lv.${m.level})${m.host ? ' 👑 방장' : ''}${m.id === playerId ? ' (나)' : ''}</li>`).join('');
      // 나간 멤버 정리
      const ids = new Set(msg.members.map(m => m.id));
      G.remote.forEach((r, id) => { if (!ids.has(id)) G.remote.delete(id); });
      if (G.screen === 'game') buildPartyFrames(); else buildPartySlots();
    } else if (msg.type === 'state' && msg.id !== playerId) {
      let r = G.remote.get(msg.id);
      if (!r) { r = { x: msg.x, y: msg.y, walkT: 0 }; G.remote.set(msg.id, r); if (G.screen === 'game') buildPartyFrames(); }
      Object.assign(r, msg, { tx: msg.x, ty: msg.y });
      if (r.x === undefined) { r.x = msg.x; r.y = msg.y; }
    } else if (msg.type === 'action' && msg.id !== playerId) {
      onRemoteAction(msg);
    } else if (msg.type === 'start' && !G.party.host) {
      toast('파티장이 게임을 시작합니다!');
      if (msg.special) { G.diff = clamp(msg.diff || 0, 0, 2); startSpecial(msg.special, { fromParty: true }); }
      else startGame(msg.stageIdx, msg.diff || 0);
    }
  };
  es.onerror = () => { /* EventSource 자동 재연결 */ };
}
function onRemoteAction(msg) {
  const r = G.remote.get(msg.id);
  const a = msg.action;
  if (a.type === 'start' && !G.party.host) { toast('파티장이 게임을 시작합니다!');
    if (a.special) { G.diff = clamp(a.diff || 0, 0, 2); startSpecial(a.special, { fromParty: true }); }
    else startGame(a.stageIdx, a.diff || 0); return; }
  if (a.type === 'attack' || a.type === 'skill') {
    const job = JOBS.find(j => j.id === (r && r.job)) || JOBS[0];
    if (job.id !== 'swordsman') G.effects.push({ kind: 'slash', fx: job.id, x: a.x + a.dir * 60, y: a.y - 46, dir: a.dir, t: 0, life: 0.2,
      color: job.palette.R, r: a.type === 'skill' ? 110 : 70, big: a.type === 'skill' });   // 검사 파티원은 칼 궤적 없음
    if (r) { r.atkAnim = 0.25; r.dir = a.dir; r.anim = { kind: a.type === 'skill' ? 'skill' : 'atk', t: 0.45, dur: 0.45, step: 0, skillType: job.skills[a.skill || 0] ? job.skills[a.skill || 0].type : 'melee' }; }
  } else if (a.type === 'heal' && G.player && !G.player.dead) {
    const dist = Math.hypot(G.player.x - a.x, G.player.y - a.y);
    if (dist < 340) { healPlayer(a.amount); toast('💚 파티원의 치유를 받았습니다!'); }
  }
}
function sendPartyState(force) {
  if (!G.party.roomId || !G.player || G.screen !== 'game') return;
  const p = G.player, st = calcStats(G.job, p.ch);
  fetch(`/api/rooms/${G.party.roomId}/state`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ playerId: G.party.playerId, x: Math.round(p.x), y: Math.round(p.y), dir: p.dir,
      hp: Math.round(p.hp), maxHp: st.maxHp, mp: Math.round(p.mp), maxMp: st.maxMp,
      level: p.ch.level, name: p.name, job: G.job.id, colors: p.ch.colors }) }).catch(() => {});
}
function sendPartyAction(action) {
  if (!G.party.roomId) return;
  fetch(`/api/rooms/${G.party.roomId}/action`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ playerId: G.party.playerId, action }) }).catch(() => {});
}

/* ================= 입력 ================= */
const KEYMAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down' };
G.keyOrder = [];   // 마지막에 누른 방향 우선 (반대쪽을 누른 채로 바꿔도 바로 전환)
function resolveMoveInput() {
  let kx = 0, ky = 0;
  for (let i = G.keyOrder.length - 1; i >= 0; i--) {
    const k = G.keyOrder[i];
    if (!kx && (k === 'left' || k === 'right')) kx = k === 'right' ? 1 : -1;
    if (!ky && (k === 'up' || k === 'down')) ky = k === 'down' ? 1 : -1;
  }
  return { x: kx + G.joy.x, y: ky + G.joy.y };
}
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  AudioSys.init();
  if (KEYMAP[e.code]) { const side = KEYMAP[e.code];
    if ((side === 'left' || side === 'right') && !e.repeat && !G.keys[side]) doubleTapDash(side);
    G.keys[side] = true;
    G.keyOrder = G.keyOrder.filter(k => k !== side); G.keyOrder.push(side);
    e.preventDefault(); }
  else if (e.code === 'KeyJ' || e.code === 'KeyZ') { G.atkHeld = true; basicAttack(); }
  else if (e.code === 'KeyK' || e.code === 'Digit1') useSkill(0);
  else if (e.code === 'KeyL' || e.code === 'Digit2') useSkill(1);
  else if (e.code === 'Semicolon' || e.code === 'Digit3') useSkill(2);
  else if (e.code === 'Space') { e.preventDefault(); doDash(); }
  else if (e.code === 'KeyQ') usePotion();
  else if (e.code === 'KeyI' || e.code === 'Escape') {
    if (!$('screen-special').classList.contains('hidden')) closeSpecial();
    else if (!$('screen-forge').classList.contains('hidden')) closeForge();
    else if (!$('screen-shop').classList.contains('hidden')) closeShop();
    else if (!$('screen-inv').classList.contains('hidden')) closeInventory();
    else if (G.screen === 'game') openInventory('game');
    else if (G.screen === 'lobby') openInventory('lobby');
    else if (G.screen === 'hub') { if (!$('screen-skill').classList.contains('hidden')) closeSkill();
      else if (!$('screen-attend').classList.contains('hidden')) closeAttend();
      else if (!$('screen-mission').classList.contains('hidden')) closeMission();
      else if (!$('screen-mail').classList.contains('hidden')) closeMail();
      else openInventory('hub'); } }
  else if ((e.code === 'Enter' || e.code === 'Space') && G.screen === 'title') enterFromTitle();
});
addEventListener('keyup', e => {
  if (KEYMAP[e.code]) { G.keys[KEYMAP[e.code]] = false;
    G.keyOrder = G.keyOrder.filter(k => k !== KEYMAP[e.code]); }
  if (e.code === 'KeyJ' || e.code === 'KeyZ') G.atkHeld = false;
});
function doDash(dirOverride) {
  const p = G.player;
  if (!p || p.dead || p.dashCd > 0 || G.screen !== 'game' || G.paused) return;
  p.dashCd = DASH_CD; p.dashT = 0.13; p.dashSpeed = 760; p.dashDir = dirOverride || p.dir; p.dir = p.dashDir;  // 약 99px 짧은 대시
  p.lockDir = p.dir; p.atkLockT = Math.max(p.atkLockT || 0, 0.22);
  burst(p.x, p.y - 30, G.job.palette.R, 12, 200);
  AudioSys.sfx('dash');
}
const lastTap = { left: -9999, right: -9999 };
function doubleTapDash(side) {
  const now = performance.now();
  if (now - lastTap[side] < 320) { doDash(side === 'right' ? 1 : -1); lastTap[side] = 0; }
  else lastTap[side] = now;
}
/* 가상 조이스틱 — 멀티터치/데드존/회전·스케일 좌표 변환 */
function screenToStageDelta(sx, sy) {
  let dx, dy;
  if (STAGE_ROT === 90) { dx = sy; dy = -sx; }        // 시계방향 90° 회전 역변환
  else if (STAGE_ROT === -90) { dx = -sy; dy = sx; }  // 반시계 90°
  else { dx = sx; dy = sy; }
  const sc = STAGE_SCALE || 1;
  return { x: dx / sc, y: dy / sc };
}
(function setupJoystick() {
  const joy = $('joystick'), knob = $('joy-knob');
  let pid = null, cx = 0, cy = 0, flickSide = 0;
  const MAX = 50, DEAD = 0.12;
  function setKnob(dx, dy) { knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`; }
  function move(e) {
    const d = screenToStageDelta(e.clientX - cx, e.clientY - cy);
    let dx = d.x, dy = d.y;
    const len = Math.hypot(dx, dy);
    if (len > MAX) {
      // 중심이 손가락을 따라와 반대쪽으로 꺾을 때 되돌아올 거리가 짧아진다
      const ex = dx - dx / len * MAX, ey = dy - dy / len * MAX;
      const sc = STAGE_SCALE || 1;
      let sx, sy;
      if (STAGE_ROT === 90) { sx = -ey; sy = ex; }
      else if (STAGE_ROT === -90) { sx = ey; sy = -ex; }
      else { sx = ex; sy = ey; }
      cx += sx * sc * 0.65; cy += sy * sc * 0.65;
      dx = dx / len * MAX; dy = dy / len * MAX;
    }
    setKnob(dx, dy);
    let nx = dx / MAX, ny = dy / MAX;
    const mag = Math.hypot(nx, ny);
    if (mag < DEAD) { G.joy.x = 0; G.joy.y = 0; }
    else { const k = (mag - DEAD) / (1 - DEAD) / mag; G.joy.x = nx * k; G.joy.y = ny * k; }
    G.joy.active = mag >= DEAD;
    const side = G.joy.x > 0.78 ? 1 : G.joy.x < -0.78 ? -1 : 0;   // 좌/우 강하게 두 번 플릭 = 대시
    if (side !== 0 && flickSide === 0) doubleTapDash(side > 0 ? 'right' : 'left');
    if (Math.abs(G.joy.x) < 0.35) flickSide = 0; else if (side !== 0) flickSide = side;
  }
  joy.addEventListener('pointerdown', e => {
    if (pid !== null) return;               // 이미 잡은 손가락 우선 (멀티터치)
    pid = e.pointerId;
    try { joy.setPointerCapture(pid); } catch (_) {}
    const r = joy.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2;
    move(e); e.preventDefault();
  });
  joy.addEventListener('pointermove', e => { if (e.pointerId === pid) { move(e); e.preventDefault(); } });
  function end(e) { if (e.pointerId === pid) { pid = null; G.joy.x = 0; G.joy.y = 0; G.joy.active = false; setKnob(0, 0); } }
  joy.addEventListener('pointerup', end);
  joy.addEventListener('pointercancel', end);
  joy.addEventListener('lostpointercapture', end);
  joy.addEventListener('contextmenu', e => e.preventDefault());
})();
/* 터치 버튼 */
function bindBtn(id, fn, hold) {
  const b = $(id); let pid = null;
  b.addEventListener('pointerdown', e => {
    e.preventDefault(); AudioSys.init();
    if (pid !== null) return; pid = e.pointerId;
    try { b.setPointerCapture(pid); } catch (_) {}
    fn(); if (hold) G.atkHeld = true;
  });
  const off = e => { if (e.pointerId === pid) { pid = null; if (hold) G.atkHeld = false; } };
  b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
  b.addEventListener('contextmenu', e => e.preventDefault());
}
bindBtn('btn-atk', basicAttack, true);
bindBtn('btn-skill1', () => useSkill(0));
bindBtn('btn-skill2', () => useSkill(1));
bindBtn('btn-skill3', () => useSkill(2));
bindBtn('btn-dash', doDash);
bindBtn('btn-potion', usePotion);

/* ============================================================================
   3단계: 던파 모바일 레퍼런스 메뉴 — 메인 로비 허브 · 스킬(정보/강화/장착) · 출석/미션/우편함
   ============================================================================ */
/* ---------- 타이틀 로딩 게이트: 실제 대기가 있을 때만 게이지 바를 보여주고 완료 즉시 숨긴다 ---------- */
function initTitleLoading() {
  const bar = $('title-loading'), fill = $('title-loading-fill'), start = $('title-start');
  if (!bar || !fill || !start) { G.titleReady = true; return; }
  const pending = Array.from(document.images).filter(im => !(im.complete && im.naturalWidth > 0));
  let finished = false, guard = null;
  const finish = () => {
    if (finished) return; finished = true;
    if (guard) clearTimeout(guard);
    fill.style.width = '100%';
    bar.classList.add('hidden');           // 완료 즉시 로딩 바 숨김
    start.classList.remove('hidden');      // 시작 안내 표시
    G.titleReady = true;
  };
  if (!pending.length && document.readyState === 'complete') { finish(); return; }
  bar.classList.remove('hidden'); start.classList.add('hidden');   // 진짜 기다리는 동안만 표시
  let done = pending.length ? 0 : 1; const total = pending.length || 1;
  const tick = () => { fill.style.width = Math.min(100, Math.round(done / total * 100)) + '%'; };
  const finishSoon = () => { if (finished) return; tick(); setTimeout(finish, 50); };
  const onDone = () => { done++; tick(); if (done >= total) finishSoon(); };
  tick();
  pending.forEach(im => { im.addEventListener('load', onDone, { once: true }); im.addEventListener('error', onDone, { once: true }); });
  if (document.readyState === 'complete') finishSoon(); else addEventListener('load', () => finishSoon(), { once: true });
  guard = setTimeout(finishSoon, 2500);    // 안전장치: 로딩이 지연돼도 2.5초 뒤에는 시작 허용
}

/* ---------- 전투력 ---------- */
function combatPower(st) {
  if (!st) return 0;
  return Math.round((st.atk || 0) * 10 + (st.maxHp || 0) * 0.8 + (st.def || 0) * 6 + (st.crit || 0) * 8 + (st.critDmg || 0) * 0.2);
}

/* ---------- 메인 로비 허브 ---------- */
function gotoHub() {
  closeSpecial(); closeForge(); closeStamina();
  closeSkill(); closeAttend(); closeMission(); closeMail();
  if (!G.job) { G.screen = 'job'; buildJobCards(); show('screen-job'); return; }
  G.screen = 'hub'; show('screen-hub');
  G.hitstop = 0; G.slowmo = 0; G.shake = 0; hideBossWarn();   // v3.0.5: 전투 연출 타이머 초기화
  updateHub();
  if (window.__EW_BGM_MANIFEST && window.__EW_BGM_MANIFEST.hub) AudioSys.startBgm({ id: 'hub' }, 0.55);   // 실제 음원 슬롯이 있을 때만 로비 BGM
}
function updateHub() {
  if (!G.job) return;
  const ch = charSave(G.job.id), st = calcStats(G.job, ch);
  $('hub-nick').textContent = displayName();
  $('hub-jobname').textContent = G.job.name;
  $('hub-lv').textContent = 'Lv.' + ch.level;
  $('hub-power-num').textContent = fmt(combatPower(st));
  const need = BALANCE.expNeed(ch.level);
  $('hub-expfill').style.width = (ch.level >= BALANCE.maxLevel ? 100 : Math.min(100, ch.exp / need * 100)) + '%';
  $('hub-gold').textContent = '🪙 ' + fmt(ch.gold);
  $('hub-gems').textContent = '💎 ' + fmt(save.gems);
  updateStaminaUI();
  const diffClears = Object.values(save.cleared || {}).reduce((a, v) => a + v + 1, 0);
  $('hub-progress').textContent = `⭐ ${Math.min(save.unlocked, 39) + 1}/40 · 🏆 ${diffClears}/120`;
  // 빠른 메뉴 알림 점
  $('qf-attend-dot').classList.toggle('hidden', !attendCanClaim());
  $('qf-mail-dot').classList.toggle('hidden', !MAIL_LIST.some(m => !(save.mailClaimed || {})[m.id]));
  $('qf-mission-dot').classList.toggle('hidden', !DAILY_MISSIONS.some(m => missionClaimable(m)));
}
function drawHubHero() {
  const cv = $('hub-hero-canvas'); if (!cv || !G.job) return;
  const g = cv.getContext('2d'), W = 440, H = 380, sc = 2;
  if (cv.width !== W * sc) { cv.width = W * sc; cv.height = H * sc; }
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
  g.setTransform(sc, 0, 0, sc, 0, 0);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  const cx = W / 2, feet = H - 24;
  // 바닥 마법진 글로우 + 회전 링
  g.save(); g.translate(cx, feet); g.scale(1, 0.3);
  const rg = g.createRadialGradient(0, 0, 6, 0, 0, 168);
  rg.addColorStop(0, 'rgba(255,214,120,.46)'); rg.addColorStop(0.45, 'rgba(255,150,60,.18)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rg; g.beginPath(); g.arc(0, 0, 168, 0, Math.PI * 2); g.fill();
  g.rotate(G.time * 0.35);
  g.strokeStyle = 'rgba(255,215,106,.55)'; g.lineWidth = 2.5;
  g.beginPath(); g.arc(0, 0, 118, 0, Math.PI * 2); g.stroke();
  g.setLineDash([16, 12]); g.strokeStyle = 'rgba(255,236,180,.5)';
  g.beginPath(); g.arc(0, 0, 136, 0, Math.PI * 2); g.stroke();
  g.setLineDash([]);
  g.restore();
  // 캐릭터: 13f 시트 idle 2프레임 호흡 (시트 로드 전엔 10×6 폴백)
  const fi = Math.floor(G.time * 2.2) % 2;
  const hh = 300, bob = Math.sin(G.time * 2.2 * Math.PI) * 1.5;
  let ok = false;
  // 2F 유산 보정: 거너 대기 프레임(0·1)은 원본이 저해상도 → 허브 프리뷰는 고해상도 정지 조준 프레임(8)을 쓴다
  const HUB_HERO_FRAME = { gunner: [8, 8] };
  const ov = HUB_HERO_FRAME[G.job.id];
  if (ov && mfReady(G.job.id)) {
    const def = MF_SHEETS[G.job.id], f = def.frames[ov[fi % ov.length]], im = mfImg(G.job.id);
    if (f && im) {
      const s = hh / def.refH;
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(im, f.x, f.y, f.w, f.h, cx - f.ax * s, feet + 4 + bob - f.h * s, f.w * s, f.h * s);
      ok = true;
    }
  }
  if (!ok) ok = drawSheetFrameMF(g, G.job.id, cx, feet + 4 + bob, hh, fi);
  if (!ok) ok = drawSheetFrame(g, G.job.id, cx, feet + 4, hh, charColors(G.job.id), 0, fi);
}

/* ---------- 스킬: 정보 · 강화 · 장착 ---------- */
const SKILL_LV_MAX = 10, SKILL_LV_BONUS = 0.08;   // 레벨당 위력 +8%
function skillLvOf(jobId) {
  if (!save.skillLv || typeof save.skillLv !== 'object') save.skillLv = {};
  const a = save.skillLv[jobId];
  if (!Array.isArray(a) || a.length !== 3) save.skillLv[jobId] = [0, 0, 0];
  return save.skillLv[jobId];
}
function skillSlotMapOf(jobId) {
  if (!save.skillSlots || typeof save.skillSlots !== 'object') save.skillSlots = {};
  const m = save.skillSlots[jobId];
  if (!Array.isArray(m) || m.length !== 3 || new Set(m).size !== 3 || m.some(i => !(i >= 0 && i <= 2))) save.skillSlots[jobId] = [0, 1, 2];
  return save.skillSlots[jobId];
}
function skillSlotAt(jobId, slot) { return skillSlotMapOf(jobId)[slot]; }
function skillUpCost(lv) { return 400 + lv * 350; }
let skillSel = 0, skillMsg = '';
function openSkill() {
  if (!G.job) return;
  skillSel = skillSlotMapOf(G.job.id)[0]; skillMsg = '';
  renderSkill();
  $('screen-skill').classList.remove('hidden');
}
function closeSkill() { const el = $('screen-skill'); if (el) el.classList.add('hidden'); }
function renderSkill() {
  if (!G.job) return;
  const job = G.job, lvs = skillLvOf(job.id), slots = skillSlotMapOf(job.id);
  $('skill-job-tag').textContent = `${job.name} · ${job.role}`;
  const cards = $('skill-cards');
  cards.innerHTML = job.skills.map((sk, i) => {
    const lv = lvs[i];
    return `<button class="sk-item${i === skillSel ? ' sel' : ''}" data-si="${i}">` +
      `<img src="${hqSrc(skillIcon(job, sk, i))}" alt="">` +
      `<span class="sk-nm"><b>${sk.name}</b><small>MP ${sk.mp} · 쿨 ${sk.cd}초 · ${i === 2 ? '궁극기' : '일반 스킬'}</small></span>` +
      `<span class="sk-lv">Lv.${lv}${lv >= SKILL_LV_MAX ? ' MAX' : ''}</span></button>`;
  }).join('');
  cards.querySelectorAll('.sk-item').forEach(b => b.onclick = () => { AudioSys.sfx('click'); skillSel = +b.dataset.si; skillMsg = ''; renderSkill(); });
  const sk = job.skills[skillSel], lv = lvs[skillSel], cost = skillUpCost(lv);
  const curMult = (sk.mult * (1 + lv * SKILL_LV_BONUS)).toFixed(2), baseMult = sk.mult.toFixed(2);
  const nextMult = lv < SKILL_LV_MAX ? (sk.mult * (1 + (lv + 1) * SKILL_LV_BONUS)).toFixed(2) : null;
  const slotNow = slots.indexOf(skillSel) + 1;
  $('skill-detail').innerHTML =
    `<h3>${sk.name} <small style="font-size:13px;color:#9ae6ff">Lv.${lv}${lv >= SKILL_LV_MAX ? ' · MAX' : ''}</small></h3>` +
    `<p class="sk-desc">${sk.desc || ''}</p>` +
    `<div class="sk-stats">위력 <b>×${curMult}</b> <small>(기본 ×${baseMult} · 강화 +${lv * 8}%)</small>` +
    (nextMult ? ` <small>→ 다음 레벨 <b style="color:#8fe38f">×${nextMult}</b></small>` : '') + `<br>` +
    `MP <b>${sk.mp}</b> · 쿨타임 <b>${sk.cd}초</b>${sk.hits ? ` · 타격 <b>${sk.hits}회</b>` : ''}<br>` +
    `현재 장착 슬롯: <b>${slotNow}번</b> (${['K / 1', 'L / 2', '; / 3'][slotNow - 1]})</div>` +
    `<button class="gold-btn big" id="btn-skill-up"${lv >= SKILL_LV_MAX ? ' disabled' : ''}>` +
    (lv >= SKILL_LV_MAX ? '✦ 최대 레벨' : `⚡ 스킬 강화 (Lv.${lv} → ${lv + 1}) · 🪙 ${fmt(cost)}`) + `</button>`;
  const up = $('btn-skill-up'); if (up) up.onclick = upgradeSkill;
  $('skill-slots').innerHTML = [0, 1, 2].map(slot => {
    const si = slots[slot], s2 = job.skills[si];
    return `<button class="sk-slot${si === skillSel ? ' sel' : ''}" data-slot="${slot}" title="${s2.name} — 누르면 ${slot + 1}번 슬롯에 장착">` +
      `<span class="slot-key">${['K', 'L', ';'][slot]}</span><img src="${hqSrc(skillIcon(job, s2, si))}" alt="">` +
      `<span><b>${slot + 1}번 · ${s2.name}</b><small>Lv.${lvs[si]} · MP ${s2.mp}</small></span></button>`;
  }).join('');
  $('skill-slots').querySelectorAll('.sk-slot').forEach(b => b.onclick = () => { AudioSys.init(); equipSkillToSlot(+b.dataset.slot); });
  $('skill-msg').textContent = skillMsg;
}
function upgradeSkill() {
  if (!G.job) return;
  const job = G.job, ch = charSave(job.id), lvs = skillLvOf(job.id), lv = lvs[skillSel];
  if (lv >= SKILL_LV_MAX) return;
  const cost = skillUpCost(lv);
  if (ch.gold < cost) { AudioSys.sfx('hurt'); skillMsg = `🪙 골드가 ${fmt(cost - ch.gold)} 부족해요 (보유 ${fmt(ch.gold)})`; renderSkill(); return; }
  ch.gold -= cost; lvs[skillSel] = lv + 1; dailyInc('enh'); persist(); updateHub();
  AudioSys.sfx('levelup');
  skillMsg = `✦ ${job.skills[skillSel].name} Lv.${lv + 1} 강화 완료! 위력 +${Math.round((lv + 1) * SKILL_LV_BONUS * 100)}% (🪙 ${fmt(cost)} 사용)`;
  renderSkill();
}
function equipSkillToSlot(slot) {
  if (!G.job) return;
  const job = G.job, m = skillSlotMapOf(job.id), cur = m[slot];
  if (cur === skillSel) { AudioSys.sfx('click'); skillMsg = `이미 ${slot + 1}번 슬롯에 장착되어 있어요`; renderSkill(); return; }
  const other = m.indexOf(skillSel);
  if (other >= 0) m[other] = cur;          // 자리 교체(3개 스킬이 항상 3슬롯에 모두 장착 상태 유지)
  m[slot] = skillSel;
  persist(); AudioSys.sfx('equip');
  skillMsg = `⚔ ${job.skills[skillSel].name} → ${slot + 1}번 슬롯에 장착! (${job.skills[cur].name}: ${(other >= 0 ? other + 1 : slot + 1)}번 슬롯)`;
  if (G.player && G.player.ch === charSave(job.id)) setupSkillButtons();
  renderSkill();
}

/* ---------- 일일 미션 ---------- */
function dailyState() {
  const t = staminaToday();
  if (!save.daily || save.daily.date !== t) save.daily = { date: t, run: 0, clear: 0, enh: 0, gacha: 0, claimed: {} };
  if (!save.daily.claimed) save.daily.claimed = {};
  return save.daily;
}
function dailyInc(k, n = 1) { const d = dailyState(); d[k] = (d[k] || 0) + n; persist(); }
const DAILY_MISSIONS = [
  { id: 'run',   need: 1, text: '던전 입장 1회',         reward: { kind: 'gold', amount: 500 } },
  { id: 'clear', need: 1, text: '스테이지 클리어 1회',    reward: { kind: 'gems', amount: 10 } },
  { id: 'enh',   need: 1, text: '장비 · 스킬 강화 1회',   reward: { kind: 'ore', amount: 3 } },
  { id: 'gacha', need: 1, text: '장비 뽑기 1회',          reward: { kind: 'crystal', amount: 2 } },
];
function rewardLabel(r) {
  return { gold: `🪙 ${fmt(r.amount)}`, gems: `💎 ${fmt(r.amount)}`, ore: `🪨 ${r.amount}`, crystal: `🔮 ${r.amount}`, core: `🌟 ${r.amount}`, potion: `🧪 HP 포션 ×${r.amount}` }[r.kind] || '';
}
function grantPotions(ch, n) {
  const ex = ch.inventory.find(i => i.slot === 'potion');
  if (ex) { ex.count = (ex.count || 1) + n; return; }
  for (let k = 0; k < n; k++) ch.inventory.push(makePotion());
}
function grantReward(r, ch) {
  if (!G.job) return;
  if (r.kind === 'gold') ch.gold += r.amount;
  else if (r.kind === 'gems') save.gems += r.amount;
  else if (r.kind === 'potion') grantPotions(ch, r.amount);
  else if (save.materials && r.kind in save.materials) save.materials[r.kind] += r.amount;
  persist();
}
function missionClaimable(m) { const d = dailyState(); return !d.claimed[m.id] && (d[m.id] || 0) >= m.need; }
let missionMsg = '';
function openMission() { missionMsg = ''; renderMission(); $('screen-mission').classList.remove('hidden'); }
function closeMission() { const el = $('screen-mission'); if (el) el.classList.add('hidden'); }
function renderMission() {
  const d = dailyState();
  $('mission-note').textContent = '매일 자정에 초기화되는 일일 미션입니다. 달성하면 보상을 받을 수 있어요.';
  $('mission-list').innerHTML = DAILY_MISSIONS.map(m => {
    const cur = Math.min(m.need, d[m.id] || 0), claimed = !!d.claimed[m.id], ok = cur >= m.need;
    return `<div class="mission-row${claimed ? ' done' : ''}"><b>${m.text}</b>` +
      `<span class="ms-prog">${cur}/${m.need}</span><span class="ms-reward">${rewardLabel(m.reward)}</span>` +
      `<button class="gold-btn" data-mid="${m.id}"${claimed || !ok ? ' disabled' : ''}>${claimed ? '받음' : ok ? '받기' : '진행 중'}</button></div>`;
  }).join('');
  $('mission-list').querySelectorAll('button[data-mid]').forEach(b => b.onclick = () => claimMission(b.dataset.mid));
  $('mission-msg').textContent = missionMsg;
}
function claimMission(id) {
  const m = DAILY_MISSIONS.find(x => x.id === id); if (!m || !G.job) return;
  const d = dailyState(); if (d.claimed[id] || (d[id] || 0) < m.need) return;
  d.claimed[id] = 1; grantReward(m.reward, charSave(G.job.id));
  AudioSys.sfx('pickup'); missionMsg = `🎁 ${m.text} 보상 ${rewardLabel(m.reward)} 획득!`;
  updateHub(); renderMission();
}

/* ---------- 출석 (7일 주기) ---------- */
const ATTEND_REWARDS = [
  { kind: 'gold', amount: 500 }, { kind: 'gems', amount: 10 }, { kind: 'potion', amount: 3 },
  { kind: 'gold', amount: 1500 }, { kind: 'ore', amount: 5 }, { kind: 'crystal', amount: 3 }, { kind: 'gems', amount: 50 },
];
let attendMsg = '';
function dateStr(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function attendState() {
  if (!save.attend || typeof save.attend !== 'object') save.attend = { lastDate: '', streak: 0 };
  return save.attend;
}
function attendCanClaim() { return attendState().lastDate !== dateStr(0); }
function attendTodayIdx() {
  const a = attendState();
  if (a.lastDate === dateStr(0)) return Math.max(0, (a.streak - 1) % 7);
  return (a.lastDate === dateStr(-1) ? a.streak : 0) % 7;
}
function openAttend() { attendMsg = ''; renderAttend(); $('screen-attend').classList.remove('hidden'); }
function closeAttend() { const el = $('screen-attend'); if (el) el.classList.add('hidden'); }
function renderAttend() {
  const a = attendState(), idx = attendTodayIdx(), can = attendCanClaim(), contToday = a.lastDate === dateStr(-1);
  $('attend-note').textContent = can
    ? `오늘 출석하면 ${idx + 1}일차 보상 ${rewardLabel(ATTEND_REWARDS[idx])} 을(를) 받아요. (연속 출석 ${contToday ? a.streak : 0}일)`
    : `오늘 출석 완료! 연속 출석 ${a.streak}일째 · 내일 다시 출석할 수 있어요.`;
  const doneIdx = can ? (contToday ? idx - 1 : -1) : idx;
  $('attend-days').innerHTML = ATTEND_REWARDS.map((r, i) => {
    const done = i <= doneIdx;
    return `<div class="att-day${i === idx ? ' today' : ''}${done ? ' done' : ''}"><span class="att-d">Day ${i + 1}</span>` +
      `<span class="att-r">${rewardLabel(r)}</span><span class="att-s">${done ? '✔ 받음' : i === idx ? '오늘' : ''}</span></div>`;
  }).join('');
  const btn = $('btn-attend-claim');
  btn.disabled = !can;
  btn.textContent = can ? `📅 오늘 출석 체크 · ${rewardLabel(ATTEND_REWARDS[idx])}` : '✔ 오늘 출석 완료';
  $('attend-msg').textContent = attendMsg;
}
function claimAttend() {
  if (!G.job || !attendCanClaim()) return;
  const a = attendState(), idx = attendTodayIdx();
  a.streak = (a.lastDate === dateStr(-1) ? a.streak : 0) + 1;
  a.lastDate = dateStr(0);
  grantReward(ATTEND_REWARDS[idx], charSave(G.job.id));
  AudioSys.sfx('levelup');
  attendMsg = `🎁 ${idx + 1}일차 출석 보상 ${rewardLabel(ATTEND_REWARDS[idx])} 획득! (연속 ${a.streak}일)`;
  updateHub(); renderAttend();
}

/* ---------- 우편함 ---------- */
const MAIL_LIST = [
  { id: 'welcome', icon: '🎁', title: '신규 모험가 환영 보상', from: '운영팀', body: '던전 블레이즈에 오신 것을 환영합니다! 모험을 시작하는 용사님께 드리는 첫 선물입니다.', reward: { gold: 1000, gems: 50, potion: 5 } },
  { id: 'menu3', icon: '📨', title: '3단계 메뉴 개편 기념 우편', from: '운영팀', body: '새로운 메인 로비와 스킬 강화가 열렸습니다. 보상을 받아 모험을 이어가세요!', reward: { gems: 100, ore: 5, crystal: 3 } },
];
let mailMsg = '';
function mailRewardText(r) {
  const parts = [];
  if (r.gold) parts.push(`🪙 ${fmt(r.gold)}`); if (r.gems) parts.push(`💎 ${fmt(r.gems)}`);
  if (r.potion) parts.push(`🧪 HP 포션 ×${r.potion}`); if (r.ore) parts.push(`🪨 ${r.ore}`);
  if (r.crystal) parts.push(`🔮 ${r.crystal}`); if (r.core) parts.push(`🌟 ${r.core}`);
  return parts.join(' · ');
}
function openMail() { mailMsg = ''; renderMail(); $('screen-mail').classList.remove('hidden'); }
function closeMail() { const el = $('screen-mail'); if (el) el.classList.add('hidden'); }
function renderMail() {
  if (!save.mailClaimed || typeof save.mailClaimed !== 'object') save.mailClaimed = {};
  $('mail-list').innerHTML = MAIL_LIST.map(m => {
    const claimed = !!save.mailClaimed[m.id];
    return `<div class="mail-row${claimed ? ' claimed' : ''}"><span class="mail-ico">${m.icon}</span>` +
      `<span class="mail-tx"><b>${m.title}</b><small>${m.from} · ${m.body}</small></span>` +
      `<span class="mail-rw">${mailRewardText(m.reward)}</span>` +
      `<button class="gold-btn" data-mail="${m.id}"${claimed ? ' disabled' : ''}>${claimed ? '받음' : '받기'}</button></div>`;
  }).join('');
  $('mail-list').querySelectorAll('button[data-mail]').forEach(b => b.onclick = () => claimMail(b.dataset.mail));
  $('mail-msg').textContent = mailMsg;
}
function claimMail(id) {
  const m = MAIL_LIST.find(x => x.id === id); if (!m || !G.job) return;
  if (!save.mailClaimed || typeof save.mailClaimed !== 'object') save.mailClaimed = {};
  if (save.mailClaimed[id]) return;
  save.mailClaimed[id] = 1;
  const ch = charSave(G.job.id);
  if (m.reward.gold) ch.gold += m.reward.gold;
  if (m.reward.gems) save.gems += m.reward.gems;
  if (m.reward.potion) grantPotions(ch, m.reward.potion);
  if (m.reward.ore) save.materials.ore += m.reward.ore;
  if (m.reward.crystal) save.materials.crystal += m.reward.crystal;
  if (m.reward.core) save.materials.core += m.reward.core;
  persist(); AudioSys.sfx('pickup');
  mailMsg = `✉️ ${m.title} — ${mailRewardText(m.reward)} 획득!`;
  updateHub(); renderMail();
}

/* ================= UI 버튼 연결 ================= */
function enterFromTitle() {
  if (G.titleReady === false) return;   // 타이틀 로딩이 아직 안 끝났으면 시작 동작 무시
  AudioSys.init(); AudioSys.sfx('gate');   // v3.0.5: 타이틀 시작음은 짧은 확인음(ui_confirm)으로 — stage_clear 팡파르는 스테이지 클리어 전용
  G.jobFromHub = false;
  G.screen = 'job'; buildJobCards(); show('screen-job');
  // 전체화면 + 가로 고정 시도 (지원 기기에서만)
  const el = document.documentElement;
  if (el.requestFullscreen && matchMedia('(pointer: coarse)').matches) {
    el.requestFullscreen().then(() => {
      if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
    }).catch(() => {});
  }
}
$('screen-title').addEventListener('pointerdown', e => { if (e.target.closest('#btn-settings-title')) return; enterFromTitle(); });
['btn-settings-title','btn-settings-lobby','btn-settings-hud'].forEach(id => { const el = $(id); if (el) el.onclick = e => { e.stopPropagation(); AudioSys.init(); openSettings(); }; });
$('btn-settings-close').onclick = closeSettings;
$('btn-shake-toggle').onclick = () => {
  AudioSys.init(); AudioSys.sfx('click');
  save.screenShake = save.screenShake === false;   // ON(미설정 포함) → OFF, OFF → ON
  persist(); syncShakeToggle();
};
document.querySelectorAll('#lang-options .lang-btn').forEach(b => b.onclick = () => { AudioSys.init(); AudioSys.sfx('click'); setLanguage(b.dataset.lang); });
$('btn-lobby-back').onclick = () => { AudioSys.init(); AudioSys.sfx('click'); G.lobbyView = 'world'; buildDungeonTabs(); buildStageCards(); };
$('input-name').addEventListener('input', () => { save.name = $('input-name').value.trim(); persist(); updateLobbyTop(); buildPartySlots(); });
$('btn-create-room').onclick = () => { AudioSys.init(); createRoom(); };
$('btn-join-room').onclick = () => { AudioSys.init(); joinRoom(); };
function beginSoloOrParty(party) {
  AudioSys.init();
  syncNameFromInput();
  if (!diffUnlocked(G.stageIdx, G.diff)) { toast(`🔒 ${DIFFS[G.diff].name} 난이도는 이전 난이도를 클리어해야 열립니다`); return; }
  if (!checkStamina()) return;   // 방장 스태미나 부족하면 파티원에게 시작 신호를 보내지 않음
  if (party && G.party.roomId) sendPartyAction({ type: 'start', stageIdx: G.stageIdx, diff: G.diff });
  startGame(G.stageIdx, G.diff);
}
$('btn-start-solo').onclick = () => beginSoloOrParty(false);
$('btn-start-party').onclick = () => beginSoloOrParty(true);
$('btn-inv').onclick = () => $('screen-inv').classList.contains('hidden') ? openInventory('game') : closeInventory();
$('btn-lobby-inv').onclick = () => { AudioSys.init(); openInventory('lobby'); };
$('btn-lobby-shop').onclick = () => { AudioSys.init(); openShop('lobby'); };
$('btn-lobby-special').onclick = () => { AudioSys.init(); AudioSys.sfx('click'); openSpecial(); };
$('lobby-stamina').onclick = () => { AudioSys.init(); AudioSys.sfx('click'); openStamina(0); };
$('shop-stamina').onclick = () => { AudioSys.init(); AudioSys.sfx('click'); openStamina(0); };
$('btn-stamina-close').onclick = () => { AudioSys.sfx('click'); closeStamina(); };
$('btn-stamina-ok').onclick = () => { AudioSys.sfx('click'); closeStamina(); };
$('btn-stamina-ad').onclick = () => AdSys.rewardStamina();   // v3.0.7: AdMob 보상형 광고
$('btn-stamina-paid').onclick = () => paidStaminaRefill();
$('btn-stamina-shop').onclick = () => {
  closeStamina(); closeSpecial(); closeForge();
  if (!$('screen-result').classList.contains('hidden')) { staminaShopReturn = 'screen-result'; openShop('stamina'); }
  else if (!$('screen-dead').classList.contains('hidden')) { staminaShopReturn = 'screen-dead'; openShop('stamina'); }
  else openShop(G.screen === 'hub' ? 'hub' : 'lobby');
};
$('screen-stamina').addEventListener('pointerdown', e => { if (e.target.id === 'screen-stamina') closeStamina(); });
$('btn-special-close').onclick = () => { AudioSys.sfx('click'); closeSpecial(); };
$('btn-lobby-forge').onclick = () => { AudioSys.init(); AudioSys.sfx('click'); openForge(); };
$('btn-inv-forge').onclick = () => { AudioSys.init(); closeInventory(); openForge(); };
$('btn-forge-close').onclick = () => { AudioSys.sfx('click'); closeForge(); if (G.screen === 'lobby') { updateLobbyTop(); } else if (G.screen === 'hub') { updateHub(); } };
document.querySelectorAll('#forge-mode .forge-mode-btn').forEach(b =>
  b.onclick = () => { forgeMode = b.dataset.mode; AudioSys.sfx('click'); renderForge(true); });
document.querySelectorAll('#forge-craft-btns button').forEach(b =>
  b.onclick = () => { AudioSys.init(); craftItem(b.dataset.slot); });
$('btn-enhance').onclick = () => { AudioSys.init(); enhanceSelected(); };
/* v3.0.7: 확률형 아이템 확률 공개 링크(뽑기·강화) */
$('btn-rates-gacha').onclick = () => openRates();
$('btn-rates-forge').onclick = () => openRates();
$('btn-inv-shop').onclick = () => openShop('inv');
$('btn-shop-inv').onclick = () => openInventory(shopFrom === 'inv' ? invFrom : shopFrom);
$('btn-shop-close').onclick = closeShop;
$('btn-gacha-1').onclick = () => doGacha(1);
$('btn-gacha-10').onclick = () => doGacha(10);
$('btn-revive').onclick = reviveWithGems;
$('btn-inv-close').onclick = closeInventory;
$('btn-sound').onclick = () => {
  AudioSys.init(); AudioSys.muted = !AudioSys.muted; save.sound = !AudioSys.muted; persist();
  $('btn-sound').textContent = AudioSys.muted ? '🔇' : '🔊';
  AudioSys.applyMuteToTrack();
  if (!AudioSys.muted && (G.screen === 'game' || G.screen === 'lobby' || G.screen === 'hub')) AudioSys.startBgm(DUNGEONS[G.dungeonTab].bgm, G.screen === 'game' ? 1 : 0.55);
};
$('btn-full').onclick = () => {
  const el = document.documentElement;
  if (document.fullscreenElement) document.exitFullscreen();
  else if (el.requestFullscreen) el.requestFullscreen().then(() => {
    if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
  }).catch(() => {});
};
$('btn-exit').onclick = () => { AudioSys.stopBgm(); AudioSys.stopAllSfx(); gotoHub(); };
$('btn-result-lobby').onclick = () => AdSys.interstitialThen(gotoHub);
$('btn-result-next').onclick = () => AdSys.interstitialThen(() => {
  if (G.stage && G.stage.special) {
    if (specialLeft(G.stage.special) > 0) startSpecial(G.stage.special);
    else { gotoHub(); openSpecial(); }
    return;
  }
  const n = Math.min(39, G.stageIdx + 1); startGame(n, diffUnlocked(n, G.diff) ? G.diff : maxUnlockedDiff(n));
});
$('btn-dead-lobby').onclick = gotoHub;
$('btn-dead-retry').onclick = () => {
  if (G.stage && G.stage.special) {
    if (specialLeft(G.stage.special) > 0) startSpecial(G.stage.special);
    else { toast('오늘 입장 횟수를 다 썼어요. 로비에서 충전할 수 있어요.'); gotoHub(); openSpecial(); }
    return;
  }
  startGame(G.stageIdx, G.diff);
};
document.addEventListener('pointerdown', () => AudioSys.init(), { once: true });
/* 뒤로 보내기/화면 끄기/탭 전환 시 BGM이 계속 나오지 않게 정지, 복귀 시 재개 */
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { AudioSys.suspendForBackground(); persist(); }
  else { AudioSys.resumeFromBackground(); syncStaminaRegen(); updateStaminaUI(); }
});
/* 스태미나 자연 회복 표시 갱신: 접속 중에도 1분마다 차오르는 게 보이게 1초마다 확인 */
setInterval(() => {
  const gained = syncStaminaRegen();
  if (gained > 0 || !$('screen-stamina').classList.contains('hidden')) {
    updateStaminaUI();
    if (!$('screen-stamina').classList.contains('hidden')) renderStamina();
  }
}, 1000);
window.addEventListener('pagehide', () => AudioSys.suspendForBackground());
window.addEventListener('pageshow', () => AudioSys.resumeFromBackground());
window.addEventListener('blur', () => AudioSys.suspendForBackground());
window.addEventListener('beforeunload', () => AudioSys.suspendForBackground());
document.addEventListener('freeze', () => AudioSys.suspendForBackground());   // Page Lifecycle: 탭 동결(백그라운드) 시 BGM 즉시 정지
/* Capacitor(Android APK) 훅 — 존재하면 등록: 앱 백그라운드(appStateChange) / 하드웨어 뒤로가기(backButton) */
try {
  const _Cap = window.Capacitor;
  const _CapApp = _Cap && ((_Cap.Plugins && _Cap.Plugins.App) || (_Cap.registerPlugin && _Cap.registerPlugin('App')));
  if (_CapApp && _CapApp.addListener) {
    _CapApp.addListener('appStateChange', st => {
      AdSys._appActive = !(st && st.isActive === false);
      if (st && st.isActive === false) { AudioSys.suspendForBackground(); persist(); }
      else { AudioSys.resumeFromBackground(); }
    });
    _CapApp.addListener('backButton', () => { AudioSys.stopAllAudio(); });   // v3.0.5: 하드웨어 뒤로가기 → BGM+SFX 즉시 정지
  }
  // v3.0.7: 확률 보기 Custom Tab 을 닫으면 앱이 포그라운드로 돌아온다 — appStateChange 순서와 무관하게 BGM 복귀를 한 번 더 보장.
  const _CapBrowser = _Cap && _Cap.Plugins && _Cap.Plugins.Browser;
  if (_CapBrowser && _CapBrowser.addListener) {
    _CapBrowser.addListener('browserFinished', () => { if (!document.hidden && AdSys.isShowingAd() === false) AudioSys.resumeFromBackground(); });
  }
} catch (e) {}
window.addEventListener('focus', () => AudioSys.resumeFromBackground());
document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement) AudioSys.resumeFromBackground(); });

/* ---------- 3단계: 허브 타일 · 퀵메뉴 · 스킬 · 보상 패널 버튼 연결 ---------- */
$('tile-dungeon').onclick = () => { AudioSys.init(); AudioSys.sfx('click'); gotoLobby('world'); };
$('tile-gear').onclick = () => { AudioSys.init(); AudioSys.sfx('click'); openInventory('hub'); };
$('tile-skill').onclick = () => { AudioSys.init(); AudioSys.sfx('click'); openSkill(); };
$('tile-shop').onclick = () => { AudioSys.init(); AudioSys.sfx('click'); openShop('hub'); };
$('btn-hub-jobchange').onclick = () => { AudioSys.sfx('click'); G.jobFromHub = true; G.screen = 'job'; buildJobCards(); show('screen-job'); };
$('qf-attend').onclick = () => { AudioSys.init(); AudioSys.sfx('click'); openAttend(); };
$('qf-mission').onclick = () => { AudioSys.init(); AudioSys.sfx('click'); openMission(); };
$('qf-mail').onclick = () => { AudioSys.init(); AudioSys.sfx('click'); openMail(); };
$('qf-settings').onclick = () => { AudioSys.init(); openSettings(); };
$('hub-stamina').onclick = () => { AudioSys.init(); AudioSys.sfx('click'); openStamina(0); };
$('btn-skill-close').onclick = () => { AudioSys.sfx('click'); closeSkill(); };
$('btn-attend-close').onclick = () => { AudioSys.sfx('click'); closeAttend(); };
$('btn-mission-close').onclick = () => { AudioSys.sfx('click'); closeMission(); };
$('btn-mail-close').onclick = () => { AudioSys.sfx('click'); closeMail(); };
$('btn-attend-claim').onclick = () => claimAttend();
$('btn-back-hub').onclick = () => { AudioSys.sfx('click'); gotoHub(); };
['screen-skill', 'screen-attend', 'screen-mission', 'screen-mail'].forEach(id => {
  const el = $(id); if (el) el.addEventListener('pointerdown', e => { if (e.target === el) el.classList.add('hidden'); });
});

/* ================= 메인 루프 / 부팅 ================= */
let lastT = performance.now(), loopErrShown = false;
function loop(now) {
  requestAnimationFrame(loop);   // 먼저 다음 프레임 예약: 예외가 나도 게임이 멈추지 않게
  const dt = Math.min(0.05, Math.max(0, (now - lastT) / 1000)); lastT = now;
  try {
    if (G.screen !== 'game') G.time += dt;
    update(dt); render();
  } catch (err) {
    if (!loopErrShown) { loopErrShown = true; console.error('loop error (계속 진행):', err); }
    try { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none'; } catch (e) {}
  }
}
fitStage();
if (save.sound === false) { AudioSys.muted = true; $('btn-sound').textContent = '🔇'; }
show('screen-title');
initTitleLoading();   // 3단계: 실제 로딩 대기가 있을 때만 게이지 바 표시, 완료 즉시 숨김
applyLanguage(); startI18nObserver(); syncShakeToggle();
requestAnimationFrame(loop);

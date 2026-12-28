/* 팔문 브레이커즈 — 게임 엔진 (config.js 의 데이터를 사용) */
'use strict';
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const fmt = n => Math.round(n).toLocaleString('ko-KR');
const FX_SCALE = 0.5;   // 이펙트 강도 (사용자 피드백: 너무 화려해서 절반으로) — 판정/범위는 그대로, 연출만 축소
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
  'hero-swordsman':'assets/hq/hero-swordsman.webp','hero-spearman':'assets/hq/hero-spearman.webp',
  'hero-mage':'assets/hq/hero-mage.webp','hero-healer':'assets/hq/hero-healer.webp','hero-gunner':'assets/hq/hero-gunner.webp',
  'mob-slime':'assets/hq/mob-slime.webp','mob-goblin':'assets/hq/mob-goblin.webp','mob-wolf':'assets/hq/mob-wolf.webp',
  'mob-bat':'assets/hq/mob-bat.webp','mob-skeleton':'assets/hq/mob-skeleton.webp','mob-cultist':'assets/hq/mob-cultist.webp','mob-brute':'assets/hq/mob-brute.webp',
  'bg-forest':'assets/hq/bg-forest.jpg','bg-cave':'assets/hq/bg-cave.jpg','bg-volcano':'assets/hq/bg-volcano.jpg','bg-snow':'assets/hq/bg-snow.jpg',
  'bg-desert':'assets/hq/bg-desert.jpg','bg-deepsea':'assets/hq/bg-deepsea.jpg','bg-sky':'assets/hq/bg-sky.jpg','bg-demon':'assets/hq/bg-demon.jpg',
  'icon-slash':'assets/hq/icon-slash.png','icon-dash':'assets/hq/icon-dash.png','icon-fire':'assets/hq/icon-fire.png',
  'icon-bolt':'assets/hq/icon-bolt.png','icon-void':'assets/hq/icon-void.png','icon-ult':'assets/hq/icon-ult.png',
  'icon-heal':'assets/hq/icon-heal.png','icon-meteor':'assets/hq/icon-meteor.png','icon-gun':'assets/hq/icon-gun.png','icon-potion':'assets/hq/icon-potion.png','icon-mana':'assets/hq/icon-mana.png',
  'fx-ice':'assets/hq/fx-ice.webp','fx-meteor':'assets/hq/fx-meteor.webp','fx-fireball':'assets/hq/fx-fireball.webp',
  'fx-moon':'assets/hq/fx-moon.webp','fx-holy':'assets/hq/fx-holy.webp','fx-orb':'assets/hq/fx-orb.webp',
  'weapon-swordsman':'assets/hq/weapon-swordsman.webp','weapon-spearman':'assets/hq/weapon-spearman.webp',
  'weapon-mage':'assets/hq/weapon-mage.webp','weapon-healer':'assets/hq/weapon-healer.webp','weapon-gunner':'assets/hq/weapon-gunner.webp',
  'thumb-forest':'assets/hq/thumb-forest.jpg','thumb-cave':'assets/hq/thumb-cave.jpg','thumb-volcano':'assets/hq/thumb-volcano.jpg',
  'thumb-snow':'assets/hq/thumb-snow.jpg','stage-map-bg':'assets/hq/stage-map-bg.jpg','mockup-job-bg':'assets/hq/mockup-job-bg.jpg',
};
const HQ_IMG = {};
Object.entries(HQ_SRC).forEach(([k,src])=>{ const im=new Image(); im.src=src; HQ_IMG[k]=im; });
function hqImg(key){ const im=HQ_IMG[key]; return (im && im.complete && im.naturalWidth>0) ? im : null; }
function hqSrc(key){ return HQ_SRC[key] || ''; }
/* 고퀄리티 소재 에셋(얼음/운석/화염구/창/검/폭탄/성십자/마법구) 그리기.
   anchorY: 0.5=중심, 1=바닥 기준 */
function drawFxImg(key, cx, cy, w, h, rot = 0, alpha = 1, anchorY = 0.5) {
  const im = hqImg(key); if (!im) return false;
  ctx.save(); ctx.translate(cx, cy); if (rot) ctx.rotate(rot);
  ctx.globalAlpha = alpha;   // 소재별 투명도는 호출부 규칙표대로 (얼음=반투명, 운석/화염구/창/폭탄=불투명)
  ctx.drawImage(im, -w / 2, -h * anchorY, w, h);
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
};
const WEAPON_LEN = { swordsman: 78, spearman: 108, mage: 88, healer: 84, gunner: 56 };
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
  ctx.shadowColor='rgba(0,0,0,.45)'; ctx.shadowBlur=3; ctx.shadowOffsetY=2;
  ctx.drawImage(im,-len/2,-h/2,len,h); ctx.restore(); return true;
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
  const names = [...(ITEM_SLOTS[it.slot]?.names || [])].sort((a, b) => b.length - a.length);
  return names.find(n => (it.name || '').endsWith(n)) || names[0] || '검';
}
const thumbCache = {};
function itemThumb(it) {
  const kind = itemKind(it), rarity = it ? it.rarity : 0, key = kind + '|' + rarity;
  if (thumbCache[key]) return thumbCache[key];
  const S = 56, c = document.createElement('canvas'); c.width = S; c.height = S;
  const g = c.getContext('2d'), col = RARITY_COLS[rarity];
  const dark = shade(col === '#cfcfcf' ? '#9a9a9a' : col, -55), lite = shade(col === '#cfcfcf' ? '#e8e8e8' : col, 45);
  // 배경: 등급색 방사 글로우
  const bg = g.createRadialGradient(28, 24, 4, 28, 28, 30);
  bg.addColorStop(0, col + '55'); bg.addColorStop(1, 'rgba(8,6,24,0)');
  g.fillStyle = bg; g.fillRect(0, 0, S, S);
  if (rarity >= 3) { g.shadowColor = col; g.shadowBlur = rarity === 4 ? 9 : 6; }
  g.lineJoin = 'round'; g.lineCap = 'round';
  const poly = pts => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); };
  const blade = (x1, y1, x2, y2, w) => { // 검날: 밝은 면 + 어두운 면
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), nx = -dy / L * w, ny = dx / L * w;
    const bgd = g.createLinearGradient(x1, y1, x2, y2);   // 무기날: 강철->등급색->금색 그라데이션
    bgd.addColorStop(0, '#8fa3bd'); bgd.addColorStop(0.45, '#eef3fb'); bgd.addColorStop(0.78, col); bgd.addColorStop(1, '#ffd76a');
    poly([[x1 + nx, y1 + ny], [x2, y2], [x1 - nx, y1 - ny]]); g.fillStyle = bgd; g.fill();
    poly([[x1, y1], [x2, y2], [x1 - nx, y1 - ny]]); g.fillStyle = 'rgba(70,85,115,.55)'; g.fill();
    g.strokeStyle = 'rgba(20,24,40,.55)'; g.lineWidth = 1; g.stroke();
  };
  const grip = (x1, y1, x2, y2) => { g.strokeStyle = '#6b4423'; g.lineWidth = 4.5; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  const gem = (x, y, r) => { poly([[x, y - r], [x + r * .8, y], [x, y + r], [x - r * .8, y]]); const gg2 = g.createRadialGradient(x - r*.3, y - r*.35, r*.1, x, y, r*1.2); gg2.addColorStop(0, '#ffffff'); gg2.addColorStop(0.4, lite); gg2.addColorStop(0.75, col); gg2.addColorStop(1, dark); g.fillStyle = gg2; g.fill(); g.strokeStyle = '#fff8'; g.lineWidth = .8; g.stroke(); };
  switch (kind) {
    case '검': blade(20, 36, 45, 9, 4.6); grip(20, 36, 11, 45); g.strokeStyle = '#ffd76a'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(15, 30); g.lineTo(26, 41); g.stroke(); gem(10, 46, 3.4); break;
    case '단검': blade(24, 34, 43, 15, 3.6); grip(24, 34, 15, 43); g.strokeStyle = '#ffd76a'; g.lineWidth = 3; g.beginPath(); g.moveTo(20, 29); g.lineTo(29, 38); g.stroke(); break;
    case '창': g.strokeStyle = '#7a5230'; g.lineWidth = 3.6; g.beginPath(); g.moveTo(12, 46); g.lineTo(38, 18); g.stroke(); blade(38, 18, 49, 6, 3.4); g.fillStyle = col; poly([[34, 24], [27, 30], [36, 31]]); g.fill(); break;
    case '지팡이': g.strokeStyle = '#6b4423'; g.lineWidth = 4; g.beginPath(); g.moveTo(18, 48); g.lineTo(36, 16); g.stroke(); gem(39, 12, 8); g.strokeStyle = '#ffd76a'; g.lineWidth = 2; g.beginPath(); g.arc(39, 12, 10.5, 0, 7); g.stroke(); break;
    case '둔기': grip(14, 44, 30, 27); g.fillStyle = dark; g.beginPath(); g.arc(37, 19, 10, 0, 7); g.fill(); g.fillStyle = lite; g.beginPath(); g.arc(33.5, 15.5, 4, 0, 7); g.fill(); gem(37, 19, 3.6); break;
    case '총': g.fillStyle = '#3a4152'; poly([[10, 24], [42, 20], [46, 25], [30, 29], [32, 37], [24, 38], [20, 30], [10, 30]]); g.fill(); g.fillStyle = col; g.fillRect(38, 21.5, 7, 3); g.fillStyle = '#ffd76a'; g.fillRect(14, 25, 5, 4); break;
    case '도끼': grip(16, 47, 34, 15); g.fillStyle = '#dfe6f2'; poly([[30, 8], [48, 12], [46, 28], [33, 26]]); g.fill(); g.fillStyle = '#aeb9cc'; poly([[33, 26], [46, 28], [40, 30], [32, 29]]); g.fill(); gem(35, 18, 3.2); break;
    case '활': g.strokeStyle = '#7a5230'; g.lineWidth = 3.6; g.beginPath(); g.arc(22, 28, 19, -1.15, 1.15); g.stroke(); g.strokeStyle = '#e8e4da'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(29.5, 11.5); g.lineTo(29.5, 44.5); g.stroke(); g.strokeStyle = '#c9a86a'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(16, 28); g.lineTo(44, 28); g.stroke(); poly([[44, 28], [37, 24.5], [37, 31.5]]); g.fillStyle = col; g.fill(); break;
    case '갑옷': case '판금갑옷': {
      poly([[19, 12], [37, 12], [44, 20], [40, 24], [40, 44], [16, 44], [16, 24], [12, 20]]);
      g.fillStyle = kind === '판금갑옷' ? '#9fb2cc' : dark; g.fill(); g.strokeStyle = '#ffd76a'; g.lineWidth = 1.6; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.4; [22, 30, 38].forEach(y => { g.beginPath(); g.moveTo(18, y); g.lineTo(38, y); g.stroke(); });
      gem(28, 26, 4); break; }
    case '로브': poly([[28, 8], [40, 16], [44, 46], [12, 46], [16, 16]]); g.fillStyle = dark; g.fill(); g.strokeStyle = col; g.lineWidth = 2; g.stroke(); g.strokeStyle = '#ffd76a'; g.beginPath(); g.moveTo(20, 30); g.lineTo(36, 30); g.stroke(); gem(28, 20, 3.6); break;
    case '가죽옷': poly([[19, 12], [37, 12], [43, 21], [39, 25], [39, 44], [17, 44], [17, 25], [13, 21]]); g.fillStyle = '#8a5a2b'; g.fill(); g.strokeStyle = '#5e3c1a'; g.lineWidth = 1.6; g.stroke(); g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.moveTo(17, 34); g.lineTo(39, 34); g.stroke(); break;
    case '망토': poly([[20, 10], [36, 10], [46, 46], [34, 40], [28, 47], [22, 40], [10, 46]]); g.fillStyle = dark; g.fill(); g.strokeStyle = col; g.lineWidth = 2; g.stroke(); gem(28, 14, 3.6); break;
    case '투구': g.fillStyle = '#9fb2cc'; g.beginPath(); g.arc(28, 30, 15, Math.PI, 0); g.fill(); g.fillRect(13, 30, 30, 12); g.fillStyle = '#14102c'; g.fillRect(19, 32, 18, 4); g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.moveTo(28, 8); g.lineTo(28, 16); g.stroke(); gem(28, 22, 3.4); break;
    case '반지': g.strokeStyle = '#ffd76a'; g.lineWidth = 4.5; g.beginPath(); g.arc(28, 34, 12, 0, 7); g.stroke(); gem(28, 16, 8); break;
    case '목걸이': g.strokeStyle = '#ffd76a'; g.lineWidth = 2.4; g.beginPath(); g.arc(28, 18, 15, .25, Math.PI - .25); g.stroke(); gem(28, 38, 8.5); break;
    case '귀걸이': g.strokeStyle = '#ffd76a'; g.lineWidth = 2.4; g.beginPath(); g.arc(28, 16, 6, 0, 7); g.stroke(); g.beginPath(); g.moveTo(28, 22); g.lineTo(28, 30); g.stroke(); gem(28, 39, 8); break;
    case '팔찌': g.strokeStyle = col; g.lineWidth = 6; g.beginPath(); g.arc(28, 28, 14, 0, 7); g.stroke(); g.strokeStyle = '#ffd76a'; g.lineWidth = 2; g.beginPath(); g.arc(28, 28, 14, -.6, .6); g.stroke(); gem(42, 28, 4); break;
    case '부적': poly([[20, 10], [36, 10], [38, 44], [28, 38], [18, 44]]); g.fillStyle = '#f3ead8'; g.fill(); g.strokeStyle = '#c0392b'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#c0392b'; g.font = 'bold 15px sans-serif'; g.textAlign = 'center'; g.fillText('福', 28, 30); break;
    default: { // 포션
      g.fillStyle = '#8a5a2b'; g.fillRect(24, 8, 8, 6);
      g.fillStyle = 'rgba(200,225,255,.85)'; poly([[24, 14], [32, 14], [38, 28], [38, 42], [18, 42], [18, 28]]); g.fill();
      g.fillStyle = '#e83a4d'; poly([[19.5, 31], [36.5, 31], [36.5, 41], [19.5, 41]]); g.fill();
      g.fillStyle = '#ffffffaa'; g.beginPath(); g.arc(24, 36, 2.4, 0, 7); g.fill(); break; }
  }
  g.shadowBlur = 0;
  // 등급 보석: 등급 수만큼 하단에 점
  for (let i = 0; i < rarity; i++) { g.fillStyle = col; g.beginPath(); g.arc(28 + (i - (rarity - 1) / 2) * 7, 51, 2.2, 0, 7); g.fill(); }
  thumbCache[key] = c; return c;
}
function itemIcon(slot, rarity) { // 드롭 표시용 (종류 미상 시 슬롯 대표 썸네일)
  return itemThumb({ slot, rarity, name: '' });
}

/* ================= 오디오 (WebAudio 합성) ================= */
const AudioSys = {
  ctx: null, muted: false, musicTimer: null, step: 0, nextTime: 0, bgm: null,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = 0.9; this.master.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain(); this.musicGain.gain.value = 0.32; this.musicGain.connect(this.master);
    this.sfxGain = this.ctx.createGain(); this.sfxGain.gain.value = 0.7; this.sfxGain.connect(this.master);
  },
  tone(freq, dur, type = 'square', vol = 0.2, slideTo = null, when = 0, dest = null) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + when, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(dest || this.sfxGain); o.start(t); o.stop(t + dur + 0.02);
  },
  noise(dur, vol = 0.2, freq = 1200, when = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + when, len = Math.max(1, this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t);
    if (slideTo) f.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    const g = this.ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.sfxGain); src.start(t);
  },
  sfx(name) {
    if (!this.ctx || this.muted) return;
    const T = this.tone.bind(this), N = this.noise.bind(this);
    switch (name) {
      case 'swing': N(0.12, 0.16, 2600, 0, 700); break;
      case 'hit': T(220, 0.09, 'square', 0.22, 90); N(0.08, 0.2, 900); break;
      case 'crit': T(880, 0.16, 'square', 0.25, 220); N(0.14, 0.28, 1800, 0, 400); break;
      case 'hurt': T(160, 0.16, 'sawtooth', 0.22, 70); break;
      case 'die': T(320, 0.3, 'square', 0.18, 40); N(0.25, 0.15, 600, 0, 150); break;
      case 'shoot': N(0.07, 0.22, 3200, 0, 900); T(1200, 0.06, 'square', 0.1, 300); break;
      case 'shot': N(0.1, 0.3, 2400, 0, 500); T(180, 0.1, 'square', 0.2, 60); break;
      case 'shotgun': N(0.22, 0.4, 1400, 0, 300); T(120, 0.2, 'square', 0.28, 45); break;
      case 'magic': T(660, 0.22, 'sine', 0.2, 1320); T(990, 0.22, 'sine', 0.12, 1760, 0.05); break;
      case 'fire': N(0.35, 0.3, 700, 0, 200); T(140, 0.3, 'sawtooth', 0.16, 60); break;
      case 'ice': T(1560, 0.25, 'sine', 0.18, 780); N(0.2, 0.12, 5200, 0, 2600); break;
      case 'slashBig': N(0.22, 0.3, 3400, 0, 500); T(520, 0.18, 'square', 0.14, 130); break;
      case 'thrust': N(0.1, 0.22, 3800, 0, 1200); break;
      case 'spin': N(0.3, 0.24, 900, 0, 2800); break;
      case 'dash': N(0.16, 0.2, 600, 0, 2400); break;
      case 'rain': case 'meteor': case 'bomb': N(0.5, 0.35, 500, 0, 120); T(90, 0.45, 'sine', 0.35, 35); break;
      case 'heal': [523, 659, 784].forEach((f, i) => T(f, 0.22, 'sine', 0.18, null, i * 0.09)); break;
      case 'buff': [392, 523, 659, 784].forEach((f, i) => T(f, 0.2, 'triangle', 0.2, null, i * 0.07)); break;
      case 'holy': T(784, 0.4, 'sine', 0.25, 1568); N(0.35, 0.2, 3000, 0, 800); break;
      case 'ult': T(220, 0.5, 'sawtooth', 0.2, 880); N(0.45, 0.3, 2000, 0, 300); break;
      case 'pickup': T(880, 0.1, 'square', 0.14); T(1320, 0.14, 'square', 0.14, null, 0.07); break;
      case 'rare': [659, 880, 1108, 1318].forEach((f, i) => T(f, 0.18, 'square', 0.16, null, i * 0.08)); break;
      case 'levelup': [523, 659, 784, 1046, 1318].forEach((f, i) => T(f, 0.26, 'square', 0.18, null, i * 0.1)); break;
      case 'clear': [523, 659, 784, 1046].forEach((f, i) => T(f, 0.4, 'triangle', 0.24, null, i * 0.16)); break;
      case 'roar': T(110, 0.7, 'sawtooth', 0.32, 55); N(0.6, 0.25, 400, 0, 120); break;
      case 'potion': T(440, 0.15, 'sine', 0.18, 880); break;
      case 'equip': T(740, 0.1, 'square', 0.15); T(1108, 0.14, 'square', 0.15, null, 0.06); break;
      case 'click': T(660, 0.06, 'square', 0.1); break;
      case 'gate': T(196, 0.35, 'triangle', 0.25); T(294, 0.35, 'triangle', 0.2, null, 0.12); break;
    }
  },
  /* 칩튠 BGM: 던전별 템포/음계/파형/시드로 멜로디 생성 */
  startBgm(bgm) {
    this.init(); if (!this.ctx) return;
    this.stopBgm(); this.bgm = bgm; this.step = 0; this.nextTime = this.ctx.currentTime + 0.06;
    const mode = bgm.mode, seed = bgm.seed;
    this.melody = Array.from({ length: 32 }, (_, i) => {
      const r = seeded(seed * 100 + i);
      if (r < 0.22) return 0;
      const deg = mode[Math.floor(seeded(seed * 200 + i) * mode.length)];
      const oct = seeded(seed * 300 + i) < 0.25 ? 12 : 0;
      return bgm.root + 12 + deg + oct;
    });
    this.bass = Array.from({ length: 32 }, (_, i) =>
      i % 4 === 0 ? bgm.root - 12 + mode[0] : (i % 4 === 2 ? bgm.root - 12 + mode[Math.min(3, mode.length - 1)] : 0));
    const spb = 60 / bgm.tempo / 2; // 8분음표
    this.musicTimer = setInterval(() => {
      if (!this.ctx || this.muted) { this.nextTime = this.ctx ? this.ctx.currentTime + 0.06 : 0; return; }
      while (this.nextTime < this.ctx.currentTime + 0.18) {
        const when = Math.max(0, this.nextTime - this.ctx.currentTime);
        const m = this.melody[this.step % 32], b = this.bass[this.step % 32];
        if (m) this.tone(440 * Math.pow(2, (m - 69) / 12), spb * 0.92, bgm.wave, 0.11, null, when, this.musicGain);
        if (b) this.tone(440 * Math.pow(2, (b - 69) / 12), spb * 1.8, 'triangle', 0.16, null, when, this.musicGain);
        if (this.step % 2 === 1) { // 하이햇
          const t = this.ctx.currentTime + when, len = this.ctx.sampleRate * 0.03;
          const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate), d = buf.getChannelData(0);
          for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
          const src = this.ctx.createBufferSource(); src.buffer = buf;
          const f = this.ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000;
          const g = this.ctx.createGain(); g.gain.value = 0.05;
          src.connect(f); f.connect(g); g.connect(this.musicGain); src.start(t);
        }
        this.step++; this.nextTime += spb;
      }
    }, 40);
  },
  stopBgm() { if (this.musicTimer) clearInterval(this.musicTimer); this.musicTimer = null; },
};

/* ================= 상태 / 저장 ================= */
const SAVE_KEY = 'dungeon-action-save-v1';
let save = { chars: {}, unlocked: 0, name: '', sound: true, gems: 300, invCap: 40, gachaPity: 0, starterPack: false };
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s) save = { ...save, ...s }; } catch (e) {}
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }
/* 버그 수정: 예전 버전이 이름 칸이 비면 직업명(예: 검사)을 캐릭터 이름으로 저장해,
   다른 직업(창술사)을 골라도 로비·파티 슬롯에 옛 직업명이 이름처럼 남았다.
   저장된 이름이 직업명과 같으면 자동 저장된 것으로 보고 비운다(표시는 현재 직업명). */
if (JOBS.some(j => j.name === save.name)) { save.name = ''; }
if (save.gems === undefined) save.gems = 300;            // 과금 재화(보석) — 기존 세이브에도 시작 보석 지급
if (!save.invCap) save.invCap = 40;
if (save.gachaPity === undefined) save.gachaPity = 0;
persist();
function invCap() { return save.invCap || 40; }
function displayName() { return save.name || (G.job ? G.job.name : ''); }
function syncNameFromInput() { save.name = $('input-name').value.trim(); persist(); }
function charSave(jobId) {
  if (!save.chars[jobId]) save.chars[jobId] = { level: 1, exp: 0, gold: 100, inventory: [], equip: { weapon: null, armor: null, acc: null }, colors: { equip: null, skin: null, hair: null } };
  if (!save.chars[jobId].colors) save.chars[jobId].colors = { equip: null, skin: null, hair: null };
  return save.chars[jobId];
}
const G = {
  screen: 'title', job: null, dungeonTab: 0, stageIdx: 0,
  player: null, enemies: [], projectiles: [], particles: [], texts: [], drops: [], effects: [], skillEvents: [],
  camX: 0, shake: 0, hitstop: 0, time: 0, stage: null, waveIdx: 0, gates: [], kills: 0, totalMobs: 0,
  combo: 0, comboTimer: 0, paused: false, cleared: false, bossRef: null,
  remote: new Map(), party: { roomId: null, playerId: null, host: false, members: [], es: null },
  keys: {}, joy: { x: 0, y: 0, active: false }, atkHeld: false,
};
const WORLD_W = 2700, LANE_TOP = 338, LANE_BOT = 502;
const depthAt = y => 0.78 + clamp((y - LANE_TOP) / (LANE_BOT - LANE_TOP), 0, 1) * 0.42;  // 2.5D 원근 스케일
/* 전 캐릭터·적 공통 기준 좌표계: (x,y)=발밑 중심. 높이/중심/무기 높이는 여기서만 정한다.
   스프라이트 원본 비율이 달라도 발밑·몸통 중심·무기 높이·피격 중심은 동일 기준을 쓴다. */
const ANCHOR = { heroH:124, enemyH:112, center:62, weapon:78, head:106, laneHalf:54, hitHalfX:38, hitHalfY:60 };
const bodyCenterY = y => y - ANCHOR.center * depthAt(y);
const weaponY = y => y - ANCHOR.weapon * depthAt(y);
const headY = y => y - ANCHOR.head * depthAt(y);
function scheduleSkill(delay, fn){ (G.skillEvents = G.skillEvents || []).push({ t: delay, fn }); }
/* 3D식 회전: dir(±1)이 아니라 yaw 각도를 스프링으로 돌린다.
   face=cos(yaw) (정면 폭), turnAmt=|sin(yaw)| (옆/뒤를 지나는 정도).
   뒤돌 때 종이처럼 뒤집히지 않고 몸통 두께를 유지하며 피벗 스텝을 밟는다. */
function updateFacing(ent, dt) {
  if (ent.yaw === undefined) { ent.yaw = ent.dir > 0 ? 0 : Math.PI; ent.yawVel = 0; }
  const target = ent.dir > 0 ? 0 : Math.PI;
  let diff = ((target - ent.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  // 방향 전환 디벨롭: 스프링 진동 대신 각속도 상한 + 감쇠로 정면/후면을 지나며
  // 일정하게 돌아선다. 전환 시작 방향(turnSign)을 기록해 정면(밝음)/후면(어둠) 음영을 가른다.
  if (Math.abs(diff) > 0.35) ent.turnSign = Math.sign(diff);
  const maxVel = 13.5;                                       // 약 0.4초에 반 바퀴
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
function makeItem(stageIdx, opts = {}) {
  const dungeon = DUNGEONS[Math.floor(stageIdx / 5)];
  const slot = opts.slot || pick(['weapon', 'weapon', 'armor', 'armor', 'acc']);
  const rarity = opts.rarity !== undefined ? opts.rarity : rollRarity(stageIdx, opts.bonus || 0);
  const item = { uid: ++itemSeq, slot, rarity, tier: stageIdx,
    name: `${dungeon.itemPrefix} ${pick(ITEM_SLOTS[slot].names)}`, stats: {} };
  if (slot === 'weapon') item.stats.atk = BALANCE.itemWeaponAtk(stageIdx, rarity);
  if (slot === 'armor') { item.stats.hp = BALANCE.itemArmorHp(stageIdx, rarity); item.stats.def = BALANCE.itemArmorDef(stageIdx, rarity); }
  if (slot === 'acc') { item.stats.atk = BALANCE.itemAccAtk(stageIdx, rarity); item.stats.crit = 2 + rarity * 2; }
  if (rarity >= 3) item.name = (rarity === 4 ? '✦전설의 ' : '✧영웅의 ') + item.name;
  return item;
}
function makePotion() { return { uid: ++itemSeq, slot: 'potion', rarity: 0, tier: 0, name: 'HP 포션', stats: {}, count: 1 }; }
function itemStatText(item) {
  const s = item.stats, parts = [];
  if (s.atk) parts.push(`공격력 +${s.atk}`);
  if (s.hp) parts.push(`최대 HP +${s.hp}`);
  if (s.def) parts.push(`방어력 +${s.def}`);
  if (s.crit) parts.push(`치명타 +${s.crit}%`);
  if (item.slot === 'potion') parts.push('HP 40% 회복');
  return parts.join(' · ');
}

/* ================= 플레이어 스탯 ================= */
function calcStats(job, ch) {
  const lv = ch.level, st = {
    maxHp: Math.round(job.hp + job.growth.hp * (lv - 1)),
    maxMp: Math.round(job.mp + job.growth.mp * (lv - 1)),
    atk: Math.round(job.atk + job.growth.atk * (lv - 1)),
    def: Math.round(job.def + job.growth.def * (lv - 1)),
    crit: 12, speed: job.speed,
  };
  Object.values(ch.equip).forEach(it => { if (!it) return;
    st.atk += it.stats.atk || 0; st.maxHp += it.stats.hp || 0;
    st.def += it.stats.def || 0; st.crit += it.stats.crit || 0; });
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
  ['screen-title', 'screen-job', 'screen-lobby', 'screen-inv', 'screen-shop', 'screen-result', 'screen-dead']
    .forEach(s => $(s).classList.toggle('hidden', s !== id));
  $('hud').classList.toggle('hidden', !(G.screen === 'game'));
}
let STAGE_ROT=0, STAGE_SCALE=1;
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
}
addEventListener('resize', fitStage);
addEventListener('orientationchange', () => setTimeout(fitStage, 60));
if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', () => setTimeout(fitStage, 60));

function toast(msg, ms = 2200) {
  const t = $('toast'); t.textContent = msg; t.style.opacity = 1;
  clearTimeout(t._h); t._h = setTimeout(() => t.style.opacity = 0, ms);
}

/* ================= 직업 선택 ================= */
const JOB_EN = { swordsman:'SWORDSMAN', spearman:'SPEARWOMAN', mage:'MAGE', healer:'HEALER', gunner:'GUNNER' };
const JOB_STARS = { swordsman:5, spearman:4, mage:5, healer:4, gunner:4 };
function buildJobCards() {
  const wrap = $('job-cards'); wrap.innerHTML = '';
  JOBS.forEach(job => {
    const ch = save.chars[job.id];
    const card = document.createElement('div');
    card.className = 'job-card' + (G.job && G.job.id === job.id ? ' sel' : '');
    card.style.setProperty('--accent', job.palette.R);
    const cv = document.createElement('canvas');
    cv.className = 'job-3d'; cv.width = 190; cv.height = 205;
    card.appendChild(cv);
    const SHORT = { swordsman:'거대한 대검으로 적을 강타하는 근접 전투의 달인.', spearman:'긴 창으로 찌르는 기동형 전사.',
      mage:'강력한 원소 마법으로 전장을 지배하는 광역 딜러.', healer:'신성한 빛으로 아군을 치유하고 지원하는 버팀목.',
      gunner:'연속 사격으로 적을 녹이는 원거리 딜러.' };
    card.insertAdjacentHTML('beforeend',
      `<div class="job-plate"><h3>${job.name}</h3><div class="job-en">${JOB_EN[job.id]}</div>` +
      `<div class="job-short">${SHORT[job.id]}</div>` +
      `<div class="role">${job.role}</div><div class="job-stars">${'★'.repeat(JOB_STARS[job.id])}${'☆'.repeat(5 - JOB_STARS[job.id])}</div>` +
      `<div class="lv">${ch ? 'Lv.' + ch.level : '새 캐릭터'}</div></div>`);
    card.onclick = () => { AudioSys.init(); AudioSys.sfx('click'); selectJob(job); };
    card.ondblclick = () => { selectJob(job); gotoLobby(); };
    wrap.appendChild(card);
    const g = cv.getContext('2d');
    g.fillStyle = 'rgba(8,10,34,.4)'; g.beginPath(); g.ellipse(95, 196, 62, 11, 0, 0, 7); g.fill();
    drawRig3D(g, 'hero-' + job.id, 95, 198, 168, idlePose3D(job.id.length), { colors: charColors(job.id) });
  });
  if (!G.job) selectJob(JOBS[0], true);
}
function selectJob(job, silent) {
  G.job = job;
  document.querySelectorAll('.job-card').forEach((c, i) => c.classList.toggle('sel', JOBS[i].id === job.id));
  const ch = charSave(job.id), st = calcStats(job, ch);
  const bar=(label,v,max,color)=>`<div class="stat-row"><span>${label}</span><div class="stat-track"><i style="width:${clamp(v/max*100,4,100)}%;background:${color}"></i></div><b>${v}</b></div>`;
  const SKILL_ICON2 = { melee:'icon-slash', thrust:'icon-slash', barrage:'icon-ult', dash:'icon-dash', projectile:'icon-fire', aoe:'icon-void', rain:'icon-fire', heal:'icon-heal', buff:'icon-ult' };
  $('job-detail').innerHTML =
    `<h3>${job.name} <small>${JOB_EN[job.id]}</small></h3><div class="job-role">${job.role} · Lv.${ch.level}</div>` +
    `<p class="job-desc2">${job.desc}</p>` +
    `<div class="stat-bars">${bar('공격력',st.atk,55,'linear-gradient(90deg,#d92b1f,#ff8a7a)')}${bar('방어력',st.def,16,'linear-gradient(90deg,#1f6fd9,#7ac7ff)')}${bar('체력',st.maxHp,520,'linear-gradient(90deg,#2b8f3e,#8fe38f)')}${bar('마나',st.maxMp,340,'linear-gradient(90deg,#7a3ad9,#c77aff)')}${bar('이동속도',job.speed,280,'linear-gradient(90deg,#c98a2b,#ffd76a)')}</div>` +
    `<div class="skill-title">✦ 대표 스킬</div><div class="skill-cards">` +
    job.skills.map((s,i)=>`<div class="skill-card"><img src="${hqSrc(s.fx==='meteor'?'icon-meteor':i===2?'icon-ult':SKILL_ICON2[s.type])}" alt=""><b>${s.name}</b><small>MP ${s.mp} · 쿨 ${s.cd}초</small></div>`).join('') +
    `</div><div class="color-custom"><div class="skill-title">🎨 컬러 커스터마이징</div>` +
    ['equip', 'skin', 'hair'].map(kind => {
      const cur = (ch.colors || {})[kind] || null;
      const defCol = kind === 'equip' ? job.palette.A : kind === 'skin' ? job.palette.S : job.palette.H;
      return `<div class="color-row"><span>${COLOR_LABELS[kind]}</span><div class="swatches">` +
        COLOR_OPTIONS[kind].map(col => `<button class="swatch${cur === col ? ' sel' : ''}" data-kind="${kind}" data-col="${col || ''}" title="${col ? col : '기본색'}" style="background:${col || defCol}">${col ? '' : '기본'}</button>`).join('') +
        `</div></div>`;
    }).join('') +
    `</div><button class="gold-btn big job-start" id="btn-job-ok">⚔ 이 클래스로 시작 ▶</button>`;
  $('btn-job-ok').onclick = () => { AudioSys.init(); AudioSys.sfx('click'); gotoLobby(); };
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
  const jobId = { sword: 'swordsman', spear: 'spearman', staff: 'mage', mace: 'healer', gun: 'gunner' }[weapon];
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
function gotoLobby() {
  G.screen = 'lobby'; show('screen-lobby');
  $('input-name').value = save.name || '';
  $('input-name').placeholder = `캐릭터 이름 (비우면 ${G.job.name})`;
  buildDungeonTabs(); buildStageCards();
  AudioSys.startBgm(DUNGEONS[G.dungeonTab].bgm);
}
const DUNGEON_THUMB = { forest:'thumb-forest', cave:'thumb-cave', volcano:'thumb-volcano', snow:'thumb-snow' };
function dungeonThumb(d) { return hqSrc(DUNGEON_THUMB[d.id] || ('bg-' + d.id)); }
function buildDungeonTabs() {
  const wrap = $('dungeon-tabs'); wrap.innerHTML = '';
  DUNGEONS.forEach((d, di) => {
    const locked = di * 5 > save.unlocked;
    const b = document.createElement('button');
    b.className = 'dungeon-tab' + (di === G.dungeonTab ? ' sel' : '') + (locked ? ' locked' : '');
    b.style.setProperty('--accent', d.accent);
    b.innerHTML = `<span class="node-thumb" style="background-image:url(${dungeonThumb(d)})">${locked ? '🔒' : ''}</span>` +
      `<span class="node-name">${d.icon} ${d.name}<small>Lv.${STAGES[di * 5].recLevel}~${STAGES[di * 5 + 4].recLevel}</small></span>`;
    b.onclick = () => { AudioSys.sfx('click'); G.dungeonTab = di; G.stageIdx = Math.min(di * 5, save.unlocked);
      if (Math.floor(G.stageIdx / 5) !== di) G.stageIdx = di * 5;
      buildDungeonTabs(); buildStageCards(); AudioSys.startBgm(d.bgm); };
    wrap.appendChild(b);
  });
}
function updateLobbyTop() {
  if (!G.job) return;
  const ch = charSave(G.job.id);
  $('lobby-avatar').style.backgroundImage = `url(${hqSrc('hero-' + G.job.id)})`;
  $('lobby-myname').textContent = displayName();
  $('lobby-mylv').textContent = `${G.job.name} Lv.${ch.level}`;
  $('lobby-expfill').style.width = Math.min(100, ch.exp / BALANCE.expNeed(ch.level) * 100) + '%';
  $('lobby-gold').textContent = `🪙 ${fmt(ch.gold)}`;
  $('lobby-gems').textContent = `💎 ${fmt(save.gems)}`;
  $('lobby-inv-count').textContent = `${ch.inventory.length}/${invCap()}`;
  $('lobby-progress').textContent = `⭐ ${Math.min(save.unlocked, 39) + 1}/40`;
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
    div.innerHTML = `<div class="ps-ready">✔ ${m.solo ? '혼자 출발' : m.host ? '방장' : '준비 완료'}</div>` +
      `<div class="ps-img" style="background-image:url(${hqSrc('hero-' + job.id)})"></div>` +
      `<div class="ps-txt"><b>${m.name}</b><small>${job.name} Lv.${m.level}</small></div>`;
    wrap.appendChild(div);
  }
}
function buildStageCards() {
  const wrap = $('stage-cards'); wrap.innerHTML = '';
  const d = DUNGEONS[G.dungeonTab];
  const dn = $('lobby-dungeon-name'); if (dn) dn.textContent = `${d.icon} ${d.name} · Lv.${STAGES[G.dungeonTab*5].recLevel}~${STAGES[G.dungeonTab*5+4].recLevel}`;
  $('screen-lobby').style.backgroundImage = `url(${hqSrc('stage-map-bg')})`;   // 시안 월드맵 배경 고정
  updateLobbyTop(); buildPartySlots();
  for (let k = 0; k < 5; k++) {
    const st = STAGES[G.dungeonTab * 5 + k], locked = st.index > save.unlocked;
    const card = document.createElement('div');
    card.className = 'stage-card' + (st.index === G.stageIdx ? ' sel' : '') + (locked ? ' locked' : '') + (st.bossStage ? ' boss' : '');
    card.style.setProperty('--accent', d.accent);
    const stars = '★'.repeat(k + 1) + '☆'.repeat(4 - k);
    card.innerHTML =
      `<div class="card-flag">🚩 현재 선택</div>` +
      `<div class="card-head">${st.shortName} ${SUB_NAMES[k]}</div>` +
      `<div class="card-thumb" style="background-image:url(${dungeonThumb(d)});background-position:${k * 25}% center">` +
      `<span class="card-stars">${stars}</span>${locked ? '<span class="card-lock">🔒</span>' : ''}</div>` +
      `<div class="card-foot"><div class="card-foot-txt"><b>${d.icon} ${d.name}</b><small>Lv.${st.recLevel} 권장</small></div>` +
      `<span class="card-shield">${k + 1}</span></div>` +
      `<div class="card-meta">${SUB_CONCEPTS[k]}<br>👹 ${st.mobCount}마리${st.bossStage ? ' + 보스' : st.sub === 2 ? ' + 중간보스' : ''} · 🎁 EXP ${fmt(st.clearExp)} · 🪙 ${fmt(st.clearGold)}</div>`;
    card.onclick = () => { if (locked) { toast('이전 스테이지를 먼저 클리어하세요'); return; }
      AudioSys.sfx('click'); G.stageIdx = st.index; buildStageCards(); };
    wrap.appendChild(card);
  }
  const st = STAGES[G.stageIdx], dd = DUNGEONS[Math.floor(st.index / 5)];
  const rw = BALANCE.rarityWeights(st.index);
  const concept = DUNGEON_CONCEPTS[dd.id];
  $('stage-detail').innerHTML =
    `<div class="detail-banner" style="--accent:${dd.accent}">${dd.icon} <b>${st.shortName} ${dd.name}</b> <span>${'★'.repeat(st.sub + 1)}</span>` +
    concept.chips.map(c => `<em>${c}</em>`).join('') + `</div>` +
    `<b>${st.name}</b> · ${SUB_CONCEPTS[st.sub]} · 권장 Lv.${st.recLevel}<br>${dd.desc}<br>` +
    `등장: ${dd.monsters.map(m => m[1]).join(', ')}${st.bossStage ? ` · 👹 <b>${dd.boss.name}</b> HP ${fmt(st.bossHp)}` : st.sub === 2 ? ` · ⚔ 중간보스 ${MIDBOSS_NAMES[dd.id]}` : ''}<br>` +
    `🎁 클리어 보상 EXP <b>${fmt(st.clearExp)}</b> · 🪙 <b>${fmt(st.clearGold)}</b> · 랜덤 아이템 (등급 ${RARITIES.map((r, i) => `${r} ${rw[i].toFixed(0)}%`).join('/')})`;
}
/* ================= 게임 시작 ================= */
function startGame(stageIdx) {
  G.stage = STAGES[stageIdx]; G.stageIdx = stageIdx; G.dungeonTab = Math.floor(stageIdx / 5);
  const ch = charSave(G.job.id), st = calcStats(G.job, ch);
  G.player = { ch, x: 140, y: 430, dir: 1, hp: st.maxHp, mp: st.maxMp, vx: 0, vy: 0,
    atkTimer: 0, atkAnim: 0, comboStep: 0, cd: [0, 0, 0], dashCd: 0, dashT: 0,
    buffAtk: 0, buffSpeed: 0, buffT: 0, hurtT: 0, walkT: 0, dead: false, name: displayName(),
    face: 1, moveBlend: 0, seed: 0, anim: null, deathT: 0, ghosts: [], atkLockT: 0, lockDir: 1 };
  G.enemies = []; G.projectiles = []; G.particles = []; G.texts = []; G.drops = []; G.effects = [];
  G.camX = 0; G.kills = 0; G.combo = 0; G.cleared = false; G.bossRef = null; G.paused = false;
  // 웨이브 게이트: 구간마다 막고 몬스터 처치 시 개방
  const total = G.stage.mobCount, waveCount = G.stage.bossStage ? 3 : 4;
  G.gates = []; let remain = total;
  for (let i = 0; i < waveCount; i++) {
    const n = i === waveCount - 1 ? remain : Math.round(total / waveCount);
    remain -= n;
    G.gates.push({ x: 620 + i * 520, count: n, spawned: false, cleared: false, boss: G.stage.bossStage && i === waveCount - 1 });
  }
  G.totalMobs = total + (G.stage.bossStage ? 1 : 0) + (G.stage.sub === 2 ? 1 : 0); // +중간보스
  G.screen = 'game'; show(null);
  $('stage-title').textContent = `${DUNGEONS[G.dungeonTab].icon} ${G.stage.name}`;
  $('objective').textContent = G.stage.bossStage ? `보스 ${DUNGEONS[G.dungeonTab].boss.name}을(를) 처치하세요!` : G.stage.sub === 2 ? `⚔ 중간보스 ${MIDBOSS_NAMES[DUNGEONS[G.dungeonTab].id]}이(가) 기다리고 있습니다!` : '몬스터를 처치하며 앞으로 나아가세요!';
  $('boss-bar').classList.add('hidden');
  setupSkillButtons(); updateHud(); buildPartyFrames();
  AudioSys.init(); AudioSys.startBgm(DUNGEONS[G.dungeonTab].bgm);
  toast(`${G.stage.shortName} ${G.stage.name}`, 2600);
  sendPartyState(true);
}
const SKILL_ICON = { melee:'icon-slash', thrust:'icon-slash', barrage:'icon-ult', dash:'icon-dash', projectile:'icon-fire', aoe:'icon-void', rain:'icon-fire', heal:'icon-heal', buff:'icon-ult' };
function skillIcon(job, sk, i) {  // 메테오는 실제 운석 아이콘 (공통 궁극기 아이콘 아님)
  if (sk.fx === 'meteor') return 'icon-meteor';
  if (i === 2) return 'icon-ult';
  if (job.weapon === 'gun' && sk.type === 'projectile') return 'icon-gun';
  return SKILL_ICON[sk.type];
}
function setupSkillButtons() {
  const setIcon = (b, icon) => {
    b.style.backgroundImage = `url(${hqSrc(icon)})`;
    b.style.backgroundSize = '100% 100%';
    b.style.backgroundPosition = 'center center';
    b.style.backgroundRepeat = 'no-repeat';
  };
  G.job.skills.forEach((sk, i) => {
    const b = $('btn-skill' + (i + 1));
    b.querySelector('.sk-icon').textContent = '';
    b.querySelector('.sk-name').textContent = sk.name;
    const mp = b.querySelector('.sk-mp'); if (mp) mp.textContent = 'MP ' + sk.mp;
    b.title = `${sk.name} (MP ${sk.mp}, 쿨 ${sk.cd}초)`;
    const icon = skillIcon(G.job, sk, i);
    setIcon(b, icon);
  });
  setIcon($('btn-atk'), 'icon-slash');
  setIcon($('btn-potion'), 'icon-potion');
  setIcon($('btn-dash'), 'icon-dash');
  $('btn-atk').querySelector('.sk-icon').textContent = '';
  $('btn-potion').querySelector('.sk-icon').textContent = '';
  $('btn-dash').querySelector('.sk-icon').textContent = '';
}
function spawnWave(gate) {
  gate.spawned = true;
  const d = DUNGEONS[G.dungeonTab], st = G.stage;
  for (let i = 0; i < gate.count; i++) {
    const m = pick(d.monsters), type = ENEMY_TYPES[m[0]];
    const elite = st.sub >= 2 && Math.random() < 0.12;
    G.enemies.push({
      type: m[0], name: (elite ? '★' : '') + m[1], color: m[2], sprite: getEnemySprite(type.sprite, m[2]),
      x: gate.x + rand(-60, 300), y: rand(LANE_TOP + 30, LANE_BOT - 10),
      hp: st.enemyHp * type.hp * (elite ? 2.2 : 1), maxHp: st.enemyHp * type.hp * (elite ? 2.2 : 1),
      atk: st.enemyAtk * type.atk * (elite ? 1.4 : 1), speed: type.speed * rand(0.85, 1.15),
      scale: type.scale * (elite ? 1.25 : 1), exp: st.enemyExp * type.exp * (elite ? 2.5 : 1),
      fly: !!type.fly, ranged: !!type.ranged, elite, dir: -1, state: 'chase', atkT: rand(0.3, 1),
      windup: 0, windupDur: 0.34, atkAnim: 0, flash: 0, kbx: 0, slowT: 0, walkT: rand(0, 9), boss: false, midboss: false,
      face: -1, moveBlend: 0, seed: rand(0, 9), hurtT: 0, deathT: 0, skillCd: rand(2.5, 4), skillIdx: 0, chargeTele: 0, chargeT: 0, castT: 0, jumpT: 0 });
  }
  const gateIdx = G.gates.indexOf(gate);
  if (st.sub === 2 && gateIdx === G.gates.length - 1) {  // 중간보스 (3번째 스테이지 마지막 구간)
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
    $('boss-bar').classList.remove('hidden');
    AudioSys.sfx('roar'); G.shake = 12; toast(`⚔ 중간보스 ${MIDBOSS_NAMES[d.id]} 등장!`, 3000);
  }
  if (gate.boss) {
    const d2 = DUNGEONS[G.dungeonTab];
    const boss = { type: 'boss', name: d2.boss.name, color: d2.boss.color,
      sprite: getEnemySprite('brute', d2.boss.color),
      x: gate.x + 260, y: 430, hp: st.bossHp, maxHp: st.bossHp, atk: st.bossAtk,
      speed: 74, scale: 2.1, exp: st.enemyExp * BALANCE.bossExpMult,
      fly: false, ranged: false, elite: true, dir: -1, state: 'chase', atkT: 1.2,
      windup: 0, windupDur: 0.42, atkAnim: 0, flash: 0, kbx: 0, slowT: 0, walkT: 0, boss: true, midboss: false, summoned: 0, slamT: 4,
      face: -1, moveBlend: 0, seed: rand(0, 9), hurtT: 0, deathT: 0, skillCd: 2.6, skillIdx: 0, chargeTele: 0, chargeT: 0, castT: 0, jumpT: 0 };
    G.enemies.push(boss); G.bossRef = boss;
    $('boss-name').textContent = '👹 ' + boss.name;
    $('boss-bar').classList.remove('hidden');
    AudioSys.sfx('roar'); G.shake = 14; toast(`👹 ${boss.name} 등장!`, 3000);
  }
  updateWaveHud();
}
function updateWaveHud() {
  $('wave-fill').style.width = (G.totalMobs ? G.kills / G.totalMobs * 100 : 0) + '%';
  $('wave-text').textContent = `처치 ${G.kills} / ${G.totalMobs}`;
}

/* ================= 전투 ================= */
function playerAtk() { const st = calcStats(G.job, G.player.ch); return st.atk * (1 + G.player.buffAtk); }
function addText(x, y, str, color, size = 17) { G.texts.push({ x, y, str, color, size, t: 0 }); }
const JOB_PARTICLE = { swordsman:'dot', spearman:'dot', mage:'dot', healer:'dot', gunner:'dot' };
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
  if (e.hp <= 0) return;
  const st = calcStats(G.job, G.player.ch);
  const crit = Math.random() * 100 < st.crit;
  let dmg = playerAtk() * mult * rand(0.9, 1.1) * (crit ? 1.65 : 1);
  e.hp -= dmg; e.flash = 0.12; e.hurtT = 0.22;
  if (!e.boss && !e.midboss) e.kbx += (opts.kb || 130) * (opts.dir || G.player.dir);
  G.combo++; G.comboTimer = 2.2; updateCombo();
  addText(e.x + rand(-14, 14), headY(e.y) + 8, fmt(dmg) + (crit ? ' 치명타!' : ''), crit ? '#ffb84d' : '#ffffff', crit ? 23 : 17);
  bloodBurst(e.x, bodyCenterY(e.y), opts.dir || G.player.dir, crit ? 34 : 20, crit ? 300 : 230);
  // 판정(명중) 결과 이펙트도 스킬마다 다른 형태: 베인 자국/관통 구멍/화염/서리/십자/탄흔 등
  if (opts.hitFx) G.effects.push({ kind: 'hitfx', fx: opts.hitFx, x: e.x, y: e.y, dir: opts.dir || G.player.dir,
    t: 0, life: 0.40, color: opts.color || '#ffe98a', r: crit ? 92 : 68 });
  AudioSys.sfx(crit ? 'crit' : 'hit');
  if (G.hitstop <= 0) G.hitstop = crit ? 0.045 : 0.02;   // 다단히트마다 갱신하면 멈춘 것처럼 됨
  G.shake = Math.max(G.shake, crit ? 6 : 3);
  if (opts.slow) e.slowT = Math.max(e.slowT, 2.5);
  if (e.hp <= 0) killEnemy(e);
}
function killEnemy(e) {
  G.kills++; updateWaveHud();
  bloodBurst(e.x, bodyCenterY(e.y), G.player.dir, e.boss ? 90 : e.midboss ? 64 : 38, e.boss ? 360 : 280);
  AudioSys.sfx('die');
  gainExp(Math.round(e.exp));
  addText(e.x, headY(e.y) - 12, `+${fmt(e.exp)} EXP`, '#7ae0ff', 14);
  const ch = G.player.ch;
  const gold = Math.round(BALANCE.enemyGold(G.stage.index) * rand(0.7, 1.5) * (e.boss ? 14 : e.midboss ? 8 : e.elite ? 3 : 1));
  ch.gold += gold;
  // 드롭
  const drops = [];
  if (e.boss || e.midboss) { drops.push(makeItem(G.stage.index, { bonus: 1.2 }), makeItem(G.stage.index, { bonus: 0.8 })); }
  else if (Math.random() < BALANCE.dropChance * (e.elite ? 2.2 : 1)) drops.push(makeItem(G.stage.index, { bonus: e.elite ? 0.7 : 0 }));
  if (Math.random() < BALANCE.potionChance) drops.push(makePotion());
  drops.forEach((item, i) => G.drops.push({ item, x: e.x + rand(-30, 30) + i * 26, y: e.y + rand(-8, 14), t: 0 }));
  if (e.boss || e.midboss) { $('boss-bar').classList.add('hidden'); G.shake = 16; if (e.midboss) toast('⚔ 중간보스 처치!', 2600); }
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
  const real = Math.max(1, Math.round(dmg * 100 / (100 + st.def * 2.2)));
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
  if (p.atkLockT <= 0) faceNearestEnemy(p, job.ranged ? 520 : 230);  // 연타 중엔 방향 고정
  p.lockDir = p.dir; p.atkLockT = job.atkRate + 0.30;
  p.atkTimer = job.atkRate; p.atkAnim = 0.22; p.comboStep = (p.comboStep + 1) % 3;
  p.anim = { kind: 'atk', t: job.atkRate * 0.98, dur: job.atkRate * 0.98, step: p.comboStep };
  const mult = [1, 1.1, 1.45][p.comboStep];
  sendPartyAction({ type: 'attack', x: p.x, y: p.y, dir: p.dir });
  if (job.ranged) {
    AudioSys.sfx(job.weapon === 'gun' ? 'shot' : 'magic');
    G.effects.push({ kind: 'weaponPose', fx: job.id, x: p.x + p.dir * 30, y: weaponY(p.y), dir: p.dir, t: 0, life: 0.30, color: job.palette.R, r: 120 });
    // 마법사/힐러 기본공격 = 지팡이 끝에서 날아가는 마법구 (총알과 구분되는 큰 구체)
    const orb = job.weapon === 'staff' || job.weapon === 'mace';
    G.projectiles.push({ x: p.x + p.dir * 42, y: weaponY(p.y) - (orb ? 14 : 0), gy: p.y,
      vx: p.dir * (orb ? 560 : 720), vy: 0, mult,
      color: job.weapon === 'staff' ? '#c77aff' : job.weapon === 'mace' ? '#ffe98a' : job.palette.R,
      hitFx: job.weapon === 'staff' ? 'arcane' : job.weapon === 'mace' ? 'holy' : 'bullet', shape: JOB_PARTICLE[job.id],
      friendly: true, pierce: false, r: orb ? 14 : 7, life: orb ? 1.15 : 0.85,
      kind: job.weapon, fx: orb ? 'orb' : undefined });
  } else {
    AudioSys.sfx(job.id === 'spearman' ? 'thrust' : 'swing');
    if (job.id === 'spearman')   // 창 기본공격은 검기 초승달이 아니라 창 찌르기 궤적
      G.effects.push({ kind: 'thrust', x: p.x + p.dir * 42, y: weaponY(p.y), dir: p.dir, t: 0, life: 0.20, color: job.palette.R, r: job.atkRange });
    else
      G.effects.push({ kind: 'slash', x: p.x + p.dir * job.atkRange * 0.62, y: weaponY(p.y), dir: p.dir, t: 0, life: 0.24, color: job.palette.R, r: job.atkRange * 0.85, big: true });
    let hitAny = false;
    G.enemies.forEach(e => { if (e.hp <= 0) return;
      const dx = (e.x - p.x) * p.dir, dy = Math.abs(e.y - p.y);
      if (dx > -20 && dx < job.atkRange + ANCHOR.hitHalfX && dy < ANCHOR.laneHalf) { damageEnemy(e, mult, { kb: p.comboStep === 2 ? 300 : 150, color: job.palette.R, hitFx: job.id === 'spearman' ? 'pierce' : 'cut', shape: JOB_PARTICLE[job.id] }); hitAny = true; } });
    if (hitAny && p.comboStep === 2) G.shake = Math.max(G.shake, 5);
  }
}
function useSkill(i) {
  const p = G.player, sk = G.job.skills[i];
  if (!p || p.dead || G.paused || G.screen !== 'game') return;
  if (p.cd[i] > 0) return;
  if (p.mp < sk.mp) { toast('MP가 부족합니다'); return; }
  if (p.atkLockT <= 0) faceNearestEnemy(p, 560);
  p.lockDir = p.dir; p.atkLockT = Math.max(p.atkLockT, (i === 2 ? 0.8 : 0.55) + 0.15);
  p.mp -= sk.mp; p.cd[i] = sk.cd; p.atkAnim = 0.3;
  p.anim = { kind: 'skill', t: i === 2 ? 0.8 : 0.55, dur: i === 2 ? 0.8 : 0.55, skillType: sk.type, skillIdx: i, color: sk.color };
  AudioSys.sfx(sk.sfx);
  addText(p.x, headY(p.y) - 34, (i === 2 ? '★ ' : '') + sk.name + '!', sk.color, i === 2 ? 30 : 24);
  G._fxShape = JOB_PARTICLE[G.job.id];
  // 시전 이펙트도 직업별 형태: 검사 교차 검날/창술사 창끝 삼각/마법사 룬진/힐러 후광 깃털/거너 탄피 배출
  G.effects.push({ kind: 'cast', fx: G.job.id, x: p.x, y: p.y, dir: p.dir, t: 0, life: 0.55, color: sk.color, r: i === 2 ? 150 : 110 });
  // 세 번째 스킬(궁극기)은 캐릭터 주변 기둥 이펙트 없음 — 치유의 빛만 빛기둥, 축복은 방패 패싯으로 구분
  if (sk.type === 'heal')
    G.effects.push({ kind: 'pillar', x: p.x, y: p.y, t: 0, life: 0.95, color: sk.color, r: 96 });
  burst(p.x + p.dir * 34, weaponY(p.y), sk.color, i === 2 ? 95 : 55, 470, G.job.id === 'swordsman');
  G.shake = Math.max(G.shake, i === 2 ? 14 : 8); G.hitstop = Math.max(G.hitstop, 0.05);
  sendPartyAction({ type: 'skill', skill: i, x: p.x, y: p.y, dir: p.dir });
  const st = calcStats(G.job, p.ch);
  const wy = weaponY(p.y), cy = bodyCenterY(p.y);
  const inFront = (e, range) => e.hp > 0 && (e.x - p.x) * p.dir > -24 && (e.x - p.x) * p.dir < range + ANCHOR.hitHalfX && Math.abs(e.y - p.y) < ANCHOR.laneHalf + 30;
  const inRadius = (e, radius) => e.hp > 0 && Math.hypot(e.x - p.x, (e.y - p.y) * 1.7) < radius + ANCHOR.hitHalfX;
  switch (sk.type) {
    case 'melee': // 월광검: 초승달 검기가 전방으로 날아감
      G.effects.push({ kind: 'moon', x: p.x + p.dir * 54, y: wy, dir: p.dir, vx: p.dir * 780, t: 0, life: sk.range / 780, color: sk.color, r: 132 });
      G.effects.push({ kind: 'moon', x: p.x + p.dir * 30, y: wy - 44, dir: p.dir, vx: p.dir * 780, t: -0.07, life: sk.range / 780, color: fxPal(sk.color).accent, r: 84 });
      G.effects.push({ kind: 'moon', x: p.x + p.dir * 30, y: wy + 40, dir: p.dir, vx: p.dir * 780, t: -0.13, life: sk.range / 780, color: sk.color, r: 76 });
      G.effects.push({ kind: 'slash', x: p.x + p.dir * sk.range * 0.45, y: wy, dir: p.dir, t: 0, life: 0.42, color: sk.color, r: sk.range * 0.82, big: true });
      G.effects.push({ kind: 'slash', x: p.x + p.dir * sk.range * 0.38, y: wy - 18, dir: -p.dir, t: -0.10, life: 0.40, color: fxPal(sk.color).accent, r: sk.range * 0.66, big: true });
      G.effects.push({ kind: 'scar', x: p.x + p.dir * 150, y: p.y, dir: p.dir, t: 0, life: 0.6, color: sk.color, r: 210 }); // 월광검: 바닥에 남는 초승달 검흔
      burst(p.x + p.dir * 150, wy, sk.color, 46, 520, true);
      G.enemies.forEach(e => { if (inFront(e, sk.range)) damageEnemy(e, sk.mult, { kb: 340, color: sk.color, hitFx: 'cut' }); });
      break;
    case 'thrust': { // 연속 찌르기: 6회 다단 찌르기 (한 번에 몰아치지 않음)
      const per = sk.mult / sk.hits;
      for (let n = 0; n < sk.hits; n++) scheduleSkill(n * 0.09, () => {
        if (p.dead) return;
        const off = (n % 3 - 1) * 17;
        G.effects.push({ kind: 'thrust', x: p.x + p.dir * 42, y: wy + off, dir: p.dir, t: 0, life: 0.20, color: sk.color, r: sk.range });
        AudioSys.sfx('thrust');
        G.enemies.forEach(e => { if (inFront(e, sk.range) && Math.abs(e.y - p.y) < ANCHOR.laneHalf)
          damageEnemy(e, per, { kb: n === sk.hits - 1 ? 320 : 70, color: sk.color, hitFx: 'pierce' }); });
        G.shake = Math.max(G.shake, 3);
      });
      break; }
    case 'barrage': { // 천검난무: 하늘 낙하 아님 — 검을 미친 듯이 휘두르는 난무
      const per = (sk.mult * 0.72) / sk.hits, fin = sk.mult * 0.28;
      p.anim = { kind: 'skill', t: 1.45, dur: 1.45, skillType: 'barrage', skillIdx: i, color: sk.color };
      p.atkLockT = Math.max(p.atkLockT, 1.55);
      // 무쌍류 필살기: 캐릭터 중심 360도 회전 검무 + 지면 충격파
      G.effects.push({ kind: 'swordSpin', x: p.x, y: p.y, dir: p.dir, t: 0, life: 1.38, color: sk.color, r: sk.radius });
      G.effects.push({ kind: 'shockwave', x: p.x, y: p.y, dir: p.dir, t: 0, life: 0.7, color: sk.color, r: sk.radius * 0.9 });
      G.effects.push({ kind: 'ring', x: p.x, y: p.y, dir: p.dir, t: -0.35, life: 0.8, color: sk.color, r: sk.radius * 0.75 });
      const rots = [-0.85, 0.55, -0.25, 0.95, 0, -0.65, 0.75, -0.45];
      for (let n = 0; n < sk.hits; n++) scheduleSkill(0.05 + n * 0.085, () => {
        if (p.dead) return;
        const targets = G.enemies.filter(e => inRadius(e, sk.radius));
        const t = targets.length ? targets[n % targets.length] : null;
        const ex = t ? t.x : p.x + p.dir * rand(110, 300), ey = t ? bodyCenterY(t.y) : wy + rand(-34, 34);
        // 1) 캐릭터가 직접 휘두르는 큰 검기 (내려베기/올려베기/사선 번갈아)
        G.effects.push({ kind: 'slash', x: p.x + p.dir * 86, y: wy, dir: n % 2 ? -p.dir : p.dir,
          rot: rots[n % rots.length], t: 0, life: 0.26, color: sk.color, r: 215, big: true });
        // 2) 적에게 닿는 베기 궤적 (반대 각도 교차)
        G.effects.push({ kind: 'slash', x: ex, y: ey, dir: n % 2 ? p.dir : -p.dir,
          rot: -rots[n % rots.length] * 0.8, t: 0, life: 0.24,
          color: n % 3 ? sk.color : fxPal(sk.color).accent, r: rand(140, 190), big: true });
        // 3) 세 번째 잔상 베기 (가끔 월광 초승달)
        if (n % 3 === 0) G.effects.push({ kind: 'moon', x: p.x + p.dir * 70, y: wy + (n % 2 ? -30 : 26),
          dir: p.dir, vx: p.dir * 860, t: 0, life: 0.34, color: fxPal(sk.color).accent, r: 92 });
        burst(ex, ey, sk.color, 16, 400, true); AudioSys.sfx('swing');
        targets.forEach(e => damageEnemy(e, per, { kb: 55, dir: e.x >= p.x ? 1 : -1, color: sk.color, hitFx: 'cut' }));
        G.shake = Math.max(G.shake, 5); G.hitstop = Math.max(G.hitstop, 0.018);
      });
      scheduleSkill(0.05 + sk.hits * 0.085 + 0.10, () => { // 마무리: X자 교차 대베기 (낙하 아님)
        if (p.dead) return;
        const tx = p.x + p.dir * 190;
        G.effects.push({ kind: 'slash', x: tx, y: wy, dir: p.dir, rot: -0.72, t: 0, life: 0.5, color: sk.color, r: 330, big: true });
        G.effects.push({ kind: 'slash', x: tx, y: wy, dir: -p.dir, rot: -0.72, t: -0.07, life: 0.5, color: fxPal(sk.color).accent, r: 330, big: true });
        G.effects.push({ kind: 'slash', x: tx, y: wy, dir: p.dir, rot: 0.15, t: -0.14, life: 0.46, color: sk.color, r: 300, big: true });
        G.effects.push({ kind: 'xscar', x: tx, y: p.y, dir: p.dir, t: 0, life: 0.8, color: sk.color, r: 320 }); // 난무 마무리: 바닥 X자 검흔+검 파편
        G.effects.push({ kind: 'shockwave', x: p.x, y: p.y, dir: p.dir, t: 0, life: 0.85, color: sk.color, r: 430 });
        G.hitstop = Math.max(G.hitstop, 0.09);
        burst(tx, wy, sk.color, 60, 560, true);
        AudioSys.sfx('ult'); G.shake = Math.max(G.shake, 16);
        G.enemies.forEach(e => { if (Math.hypot(e.x - tx, (e.y - p.y) * 1.7) < 330 + ANCHOR.hitHalfX)
          damageEnemy(e, fin, { kb: 460, dir: e.x >= tx ? 1 : -1, color: sk.color, hitFx: 'xcut' }); });
      });
      break; }
    case 'dash': // 돌진 베기: 몸이 지나간 궤적 전체를 베어냄
      p.dashT = 0.27; p.dashSpeed = 1080; p.dashDir = p.dir;
      for (let n = 0; n < 4; n++) G.effects.push({ kind: 'slash', x: p.x + p.dir * (60 + n * 105), y: wy + (n % 2 ? -26 : 14), dir: n % 2 ? -p.dir : p.dir, t: -n * 0.05, life: 0.40, color: n % 2 ? fxPal(sk.color).accent : sk.color, r: 185, big: true });
      burst(p.x + p.dir * 120, wy, sk.color, 40, 500, true);
      G.effects.push({ kind: 'dashTrail', x: p.x, y: p.y, dir: p.dir, t: 0, life: 0.38, color: sk.color, r: 300 }); // 돌진 베기: 몸 잔상 리본 (초승달 파도 아님)
      G.enemies.forEach(e => { if (inFront(e, 400) && Math.abs(e.y - p.y) < ANCHOR.laneHalf + 26)
        damageEnemy(e, sk.mult, { kb: 260, color: sk.color, hitFx: 'cut' }); });
      break;
    case 'aoe': {
      // 회전 창격=소용돌이 / 빙결 폭발=얼음 결정 / 신성 폭발=빛줄기 — 이름대로
      const kind = sk.fx === 'vortex' ? 'vortex' : sk.fx === 'ice' ? 'ice' : sk.fx === 'holy' ? 'holy' : 'blast';
      G.effects.push({ kind, x: p.x, y: p.y, t: 0, life: sk.fx === 'vortex' ? 0.64 : 0.75, color: sk.color, r: sk.radius, dir: p.dir });
      // 회전 창격: 창 한 자루가 캐릭터를 중심으로 정확히 360도 휘둘러진다 (반반투명, 길이 짧게)
      if (sk.fx === 'vortex')
        G.effects.push({ kind: 'spearSpin', x: p.x, y: p.y, dir: p.dir, t: 0, life: 0.62, color: sk.color, r: sk.radius * 0.78 });
      burst(p.x, cy, sk.color, 80, 460);
      const hits = sk.fx === 'vortex' ? 4 : 1;   // 회전 창격은 회전하며 4단 히트
      for (let n = 0; n < hits; n++) scheduleSkill(n * (sk.fx === 'vortex' ? 0.145 : 0.16), () => {
        G.enemies.forEach(e => { if (inRadius(e, sk.radius))
          damageEnemy(e, sk.mult / hits, { kb: n === hits - 1 ? 380 : 90, dir: e.x >= p.x ? 1 : -1, color: sk.color, slow: sk.slow, hitFx: sk.fx === 'vortex' ? 'spiral' : sk.fx === 'ice' ? 'frost' : 'holy' }); });
      });
      if (sk.healSelf) healPlayer(st.maxHp * sk.healSelf);
      G.shake = Math.max(G.shake, 8); break; }
    case 'projectile': {
      // 화염구=착탄 폭발 / 관통탄=가는 예광 궤적 / 산탄=부채꼴 펠릿+머즐 플래시
      if (sk.fx === 'shotgun') G.effects.push({ kind: 'muzzle', fx: 'shotgun', x: p.x + p.dir * 58, y: wy, dir: p.dir, t: 0, life: 0.22, color: '#ffd76a', r: 64 }); // 산탄: 넓은 부채꼴 화염
      if (sk.fx === 'pierce') G.effects.push({ kind: 'muzzle', fx: 'pierce', x: p.x + p.dir * 58, y: wy, dir: p.dir, t: 0, life: 0.16, color: sk.color, r: 58 }); // 관통탄: 길고 가는 바늘 섬광
      for (let n = 0; n < (sk.count || 1); n++) {
        const spread = sk.spread ? (n - (sk.count - 1) / 2) * 0.17 : 0;
        G.projectiles.push({ x: p.x + p.dir * 44, y: wy, gy: p.y, vx: p.dir * 980 * Math.cos(spread), vy: 980 * Math.sin(spread) * 0.55,
          mult: sk.mult, color: sk.color, friendly: true, pierce: !!sk.pierce,
          r: sk.fx === 'fireball' ? 26 : sk.fx === 'shotgun' ? 8 : 6, life: 1.6, kind: 'skill', fx: sk.fx,
          hitFx: sk.fx === 'fireball' ? 'flame' : sk.fx === 'shotgun' ? 'pellet' : 'bullet', shape: JOB_PARTICLE[G.job.id] });
      } break; }
    case 'rain': {
      // 직업별 궁극기 연출 분리: 창술사=수평 창격 일제사격 / 마법사=메테오 낙하 / 거너=곡사 융단 폭격
      const targets = G.enemies.filter(e => e.hp > 0);
      for (let n = 0; n < sk.count; n++) {
        let tx, ty, delay;
        if (sk.fx === 'spear') {          // 창술사: 뒤에서 앞으로 수평으로 날아오는 창 다발
          const t = targets.length ? pick(targets) : null;
          tx = t ? t.x + rand(-50, 90) : p.x + p.dir * rand(220, 560);
          ty = (t ? t.y : p.y) + rand(-34, 26); delay = n * 0.045;
        } else if (sk.fx === 'bomb') {    // 거너: 가까운 곳부터 먼 곳으로 차례로 깔리는 융단 폭격
          tx = p.x + p.dir * (110 + n * 30 + rand(-18, 18));
          ty = p.y + rand(-44, 44); delay = n * 0.055;
        } else {                          // 마법사 메테오: 하늘에서 대각 낙하
          const t = targets.length ? pick(targets) : null;
          tx = t ? t.x + rand(-90, 90) : p.x + p.dir * rand(80, 540);
          ty = t ? t.y + rand(-16, 16) : p.y + rand(-40, 40); delay = n * 0.065;
        }
        G.effects.push({ kind: 'rain', fx: sk.fx, x: tx, y: ty, dir: p.dir, t: -delay,
          life: sk.fx === 'meteor' ? 0.68 : sk.fx === 'spear' ? 0.42 : 0.62,
          color: sk.color, mult: sk.mult / Math.sqrt(sk.count) * 1.9, hit: false });
      }
      if (sk.fx === 'bomb') for (let n = 0; n < 6; n++)   // 거너 총구 화염 연사
        G.effects.push({ kind: 'muzzle', fx: 'bomb', x: p.x + p.dir * 58, y: wy - 26, dir: p.dir, t: -n * 0.14, life: 0.16, color: '#ffd76a', r: 46 }); // 융단 폭격: 위로 쏘는 곡사 머즐+연기 고리
      if (sk.fx === 'spear') burst(p.x - p.dir * 30, wy, sk.color, 30, 360);
      G.shake = Math.max(G.shake, 6); break; }
    case 'heal': { // 치유의 빛: 빛기둥 + 상승하는 십자/반짝이
      const amount = playerAtk() * sk.mult + st.maxHp * 0.12;
      G.effects.push({ kind: 'healfx', x: p.x, y: p.y, t: 0, life: 1.0, color: sk.color, r: 92 });
      healPlayer(amount);
      sendPartyAction({ type: 'heal', amount: Math.round(amount), x: p.x, y: p.y });
      break; }
    case 'buff': // 축복: 머리 위 후광 + 몸을 감싸는 오라 (지속시간 동안 표시)
      p.buffAtk = sk.buffAtk; p.buffSpeed = sk.buffSpeed; p.buffT = sk.dur;
      G.effects.push({ kind: 'blessfx', x: p.x, y: p.y, t: 0, life: 1.1, color: sk.color, r: 84 });
      burst(p.x, cy, sk.color, 36, 220);
      addText(p.x, headY(p.y) - 18, '공격력 UP!', '#ffe98a', 19);
      break;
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
  const loot = [makeItem(st.index, { bonus: st.bossStage ? 0.9 : 0.25 })];
  if (st.bossStage || Math.random() < 0.4) loot.push(makeItem(st.index, { bonus: 0.4 }));
  loot.forEach(it => addToInventory(it));
  ch.gold += st.clearGold;
  const firstClear = st.index >= save.unlocked;
  const gemReward = (firstClear ? 5 : 0) + (st.bossStage ? 10 : 0);
  if (gemReward) save.gems += gemReward;
  if (st.index >= save.unlocked && st.index < 39) save.unlocked = st.index + 1;
  gainExp(st.clearExp); persist();
  $('result-title').textContent = st.bossStage ? '👹 보스 처치! 던전 클리어!' : '🎉 스테이지 클리어!';
  $('result-body').innerHTML =
    `<b>${st.name}</b><br>경험치 <b style="color:#7ae0ff">+${fmt(st.clearExp)}</b> · 골드 <b style="color:#ffd76a">+${fmt(st.clearGold)}</b><br>` +
    (gemReward ? `<br>보석 <b style="color:#7ae0ff">💎 +${gemReward}</b>` : '') +
    loot.map(it => `<span class="loot r${it.rarity}">${RARITIES[it.rarity]} ${it.name}<br><small>${itemStatText(it)}</small></span>`).join('') +
    `<br><small>🎒 가방 버튼 또는 로비에서 장착할 수 있어요.</small>`;
  $('btn-result-next').style.display = st.index < 39 ? '' : 'none';
  $('btn-result-next').textContent = st.index < 39 ? `다음: ${STAGES[st.index + 1].shortName} ${STAGES[st.index + 1].name.split('—')[0]} ▶` : '';
  setTimeout(() => { G.screen = 'result'; show('screen-result'); }, 700);
}
function addToInventory(item, ch) {
  const inv = (ch || G.player.ch).inventory;
  if (item.slot === 'potion') { const ex = inv.find(i => i.slot === 'potion');
    if (ex) { ex.count = (ex.count || 1) + (item.count || 1); return true; } }
  if (inv.length >= invCap()) { toast('인벤토리가 가득 찼습니다! 상점에서 확장할 수 있어요.'); return false; }
  inv.push(item); return true;
}

/* ================= 업데이트 ================= */
function update(dt) {
  if (G.screen !== 'game' || G.paused) return;
  if (G.hitstop > 0) { G.hitstop -= dt; dt *= 0.12; }
  G.time += dt;
  const p = G.player, st = calcStats(G.job, p.ch);
  // 이동 입력
  let mx = (G.keys.right ? 1 : 0) - (G.keys.left ? 1 : 0) + G.joy.x;
  let my = (G.keys.down ? 1 : 0) - (G.keys.up ? 1 : 0) + G.joy.y;
  const len = Math.hypot(mx, my); if (len > 1) { mx /= len; my /= len; }
  const gate = G.gates.find(g => g.spawned && !g.cleared);
  const maxX = gate ? gate.x + 430 : WORLD_W - 60;
  if (!p.dead) {
    const pivot = 0.45 + 0.55 * Math.abs(p.face === undefined ? 1 : p.face);  // 뒤도는 중엔 피벗 스텝으로 감속
    const spd = st.speed * (1 + p.buffSpeed) * (p.atkAnim > 0.1 && !G.job.ranged ? 0.35 : 1) * pivot;
    p.x = clamp(p.x + mx * spd * dt, 36, maxX);
    p.y = clamp(p.y + my * spd * 0.62 * dt, LANE_TOP, LANE_BOT);
    if (p.atkLockT > 0) p.dir = p.lockDir; else if (mx !== 0) p.dir = mx > 0 ? 1 : -1;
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
  updateFacing(p, dt);
  if ((p.dashT > 0 || (p.anim && p.anim.kind === 'skill')) && !p.dead) p.ghosts.push({ x: p.x, y: p.y, dir: p.dir, t: 0 });
  p.ghosts = (p.ghosts || []).filter(g => (g.t += dt) < 0.28);
  p.hurtT = Math.max(0, p.hurtT - dt); p.dashCd = Math.max(0, p.dashCd - dt); p.atkLockT = Math.max(0, (p.atkLockT || 0) - dt);
  p.cd = p.cd.map(c => Math.max(0, c - dt));
  if (p.buffT > 0) { p.buffT -= dt; if (p.buffT <= 0) { p.buffAtk = 0; p.buffSpeed = 0; } }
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
    e.atkAnim = Math.max(0, (e.atkAnim || 0) - dt);
    e.castT = Math.max(0, (e.castT || 0) - dt);
    e.jumpT = Math.max(0, (e.jumpT || 0) - dt);
    updateFacing(e, dt);
    e.x += e.kbx * dt; e.kbx *= Math.pow(0.0018, dt);
    const dx = p.x - e.x, dy = p.y - e.y, dist = Math.hypot(dx, dy * 1.6);
    e.dir = dx >= 0 ? 1 : -1;
    const range = e.ranged ? 300 : 76;
    e.atkT -= dt;
    if (e.windup > 0) {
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
    } else if (!p.dead && dist > range) {
      const sp = e.speed * (e.slowT > 0 ? 0.45 : 1) * (e.boss && e.hp / e.maxHp < 0.3 ? 1.35 : 1) * (0.5 + 0.5 * Math.abs(e.face === undefined ? 1 : e.face));
      e.x += Math.sign(dx) * sp * dt * clamp(Math.abs(dx) / 90, 0.25, 1);
      e.y = clamp(e.y + Math.sign(dy) * sp * 0.55 * dt, LANE_TOP, LANE_BOT);
      e.walkT += dt * 10.5; e.moveBlend = Math.min(1, (e.moveBlend || 0) + dt * 6);
    } else if (!p.dead && e.atkT <= 0) {
      e.windupDur = e.boss || e.midboss ? 0.42 : 0.34;
      e.windup = e.windupDur; e.moveBlend = 0;
    } else e.moveBlend = Math.max(0, (e.moveBlend || 0) - dt * 6);
    // 중간보스/보스 스킬: 돌진 / 탄막 / 점프 슬램 순환
    if ((e.boss || e.midboss) && !p.dead && e.chargeT <= 0 && e.chargeTele <= 0) {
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
      if (G.bossRef === e) $('boss-fill').style.width = clamp(e.hp / e.maxHp * 100, 0, 100) + '%';
    }
    // 보스 패턴: 슬램 + 소환
    if (e.boss && !p.dead) {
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
      $('boss-fill').style.width = clamp(e.hp / e.maxHp * 100, 0, 100) + '%';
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
          damageEnemy(e, pr.mult, { kb: 190, dir: Math.sign(pr.vx), color: pr.color, hitFx: pr.hitFx, shape: pr.shape });
          if (pr.fx === 'fireball') { // 화염구: 지면에서 솟아오르는 불투명 불꽃 이펙트 없음 (작은 파편만)
            burst(pr.x, bodyCenterY(e.y), pr.color, 42, 380); G.shake = Math.max(G.shake, 8);
            G.enemies.forEach(o => { if (o !== e && o.hp > 0 && Math.hypot(o.x - e.x, (o.y - e.y) * 1.7) < 175)
              damageEnemy(o, pr.mult * 0.55, { kb: 240, dir: o.x >= e.x ? 1 : -1, color: pr.color, hitFx: 'flame' }); }); }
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
    if ((ef.kind === 'wave' || ef.kind === 'moon') && ef.t >= 0) { ef.x += ef.vx * dt;
      G.particles.push({ x: ef.x, y: ef.y - rand(0, 60), vx: -ef.dir * rand(40, 160), vy: rand(-90, 10), t: 0, life: rand(0.3, 0.6), color: ef.color, size: rand(1.0, 2.2), shape: 'dot', drag: 1.8, grav: 160 });
      if (Math.random() < 0.7) G.particles.push({ x: ef.x - ef.dir * rand(20, 70), y: ef.y - rand(-30, 50), vx: -ef.dir * rand(80, 220), vy: rand(-120, 30), t: 0, life: rand(0.35, 0.7), color: fxPal(ef.color).accent, size: rand(0.9, 2.0), shape: 'dot', drag: 1.8, grav: 160 }); }
    if (ef.kind === 'rain' && !ef.hit && ef.t >= ef.life - 0.06) { ef.hit = true;
      burst(ef.x, ef.y - 10, ef.color, 36, 380);
      AudioSys.sfx('hit'); G.shake = Math.max(G.shake, 6);
      // 착탄 결과도 각자: 창=땅에 박힌 창+균열 / 메테오=용암 크레이터 / 폭탄=연기 크레이터
      G.effects.push({ kind: ef.fx === 'spear' ? 'spearStick' : ef.fx === 'meteor' ? 'crater' : 'smokeCrater',
        x: ef.x, y: ef.y, dir: ef.dir, t: 0, life: 0.65, color: ef.color, r: ef.fx === 'meteor' ? 195 : 160 });
      G.enemies.forEach(e => { if (e.hp > 0 && Math.hypot(e.x - ef.x, (e.y - ef.y) * 1.6) < 150)
        damageEnemy(e, ef.mult, { kb: 220, dir: e.x >= ef.x ? 1 : -1, color: ef.color,
          hitFx: ef.fx === 'spear' ? 'pierce' : ef.fx === 'meteor' ? 'craterHit' : 'bombHit' }); }); }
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
      if (addToInventory(dr.item)) {
        AudioSys.sfx(dr.item.rarity >= 2 ? 'rare' : 'pickup');
        addText(p.x, p.y - 116, `${RARITIES[dr.item.rarity]} ${dr.item.name} 획득!`,
          ['#cfcfcf', '#7ae07a', '#5cb8ff', '#c77aff', '#ffb84d'][dr.item.rarity], dr.item.rarity >= 2 ? 19 : 15);
      }
      persist(); updateHud(); }
  });
  if (G.particles.length > 650) G.particles.splice(0, G.particles.length - 650);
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
  updateSkillCdUi(); updatePartyFrames();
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
  G.job.skills.forEach((sk, i) => {
    const b = $('btn-skill' + (i + 1)), cd = G.player.cd[i];
    const overlay = b.querySelector('.sk-cd');
    overlay.style.height = cd > 0 ? (cd / sk.cd * 100) + '%' : '0';
    overlay.textContent = cd > 0 ? Math.ceil(cd) : '';
    b.classList.toggle('no-mp', G.player.mp < sk.mp);
  });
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
ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality='high';
function render() {
  const d = DUNGEONS[G.dungeonTab] || DUNGEONS[0];
  const cam = G.screen === 'game' || G.player ? G.camX : (G.time * 24) % 600;
  ctx.save();
  if (G.shake > 0) { const sh = G.shake * FX_SCALE; ctx.translate(rand(-sh, sh), rand(-sh, sh) * 0.6); }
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
      ctx.save(); ctx.shadowColor = cols[dr.item.rarity]; ctx.shadowBlur = 10 + pulse * 8;
      ctx.drawImage(itemThumb(dr.item), dx - 17, dr.y - 36 + bob, 34, 34); ctx.restore();
      if (dr.item.rarity >= 2) { ctx.fillStyle = cols[dr.item.rarity]; ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center'; ctx.fillText(RARITIES[dr.item.rarity], dr.x - cam, dr.y - 36 + bob); }
    });
    // 엔티티 (y 정렬)
    const ents = [];
    G.enemies.forEach(e => ents.push({ y: e.y, draw: () => drawEnemy(e, cam) }));
    G.remote.forEach(r => ents.push({ y: r.y, draw: () => drawHero(r.x - cam, r.y, r.job, r.dir, r.walkT, 0, r.name, r.hp / r.maxHp, r) }));
    if (G.player) ents.push({ y: G.player.y, draw: () => drawPlayer(cam) });
    // 이펙트 3D 깊이 정렬: 지면 이펙트(링/충격파/예고)는 바닥에 먼저 깔고,
    // 공중 이펙트(검기/폭발/낙하 등)는 레인 깊이 기준으로 캐릭터와 섞어 그려
    // 앞 레인 이펙트는 캐릭터를 가리고 뒤 레인 이펙트는 캐릭터 뒤로 들어간다
    const GROUND_FX = ['scar', 'xscar', 'crater', 'smokeCrater', 'spearStick', 'telegraph', 'chargeTele'];
    G.effects.filter(ef => GROUND_FX.includes(ef.kind)).forEach(ef => drawEffect(ef, cam));
    G.effects.filter(ef => !GROUND_FX.includes(ef.kind))
      .forEach(ef => ents.push({ y: efLaneY(ef), draw: () => drawEffect(ef, cam) }));
    ents.sort((a, b) => a.y - b.y).forEach(e => e.draw());
    drawForeground(d, cam);
    // 투사체: 종류마다 형태가 다름 — 화염구=불꽃 에셋+혀 궤적 / 마법구=룬 다이아 궤도 /
    // 성광구=십자 궤도 / 거너 총알은 스킬마다 다른 실제 총알 이미지(FMJ·철갑탄·벅샷)
    G.projectiles.forEach(pr => {
      const px = pr.x - cam, dep = depthAt(pr.gy !== undefined ? pr.gy : pr.y + 54), rr = pr.r * dep * 0.5;   // 이펙트 크기 절반
      const pal = fxPal(pr.color), dir = Math.sign(pr.vx || 1);
      if (pr.gy !== undefined) { ctx.globalAlpha = 0.55; ctx.fillStyle = '#080418';
        ctx.beginPath(); ctx.ellipse(px, pr.gy + 6, rr * 1.15, rr * 0.3, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
      ctx.save(); ctx.globalCompositeOperation = 'source-over';
      const ang = Math.atan2(pr.vy, pr.vx);
      if (pr.fx === 'fireball' || pr.fx === 'orb') {
        const key = pr.fx === 'fireball' ? 'fx-fireball' : 'fx-orb';
        const sz = rr * (pr.fx === 'fireball' ? 5.2 : 4.6);
        // 궤적: 화염구는 불꽃 혀 3갈래, 마법구는 뒤로 흩어지는 룬 다이아/십자 (원통 궤적 아님)
        for (let i = 1; i <= 3; i++) {
          const bx = px - dir * rr * (1.6 + i * 1.15), by = pr.y + Math.sin(G.time * 14 + i * 2.1) * rr * 0.5;
          if (pr.fx === 'fireball') {
            ctx.globalAlpha = 0.95 - i * 0.18; ctx.fillStyle = i % 2 ? pal.main : pal.light;
            ctx.beginPath(); ctx.moveTo(bx - dir * rr * (2.6 - i * 0.5), by);
            ctx.quadraticCurveTo(bx, by - rr * 1.05, bx + dir * rr * 0.7, by);
            ctx.quadraticCurveTo(bx, by + rr * 1.05, bx - dir * rr * (2.6 - i * 0.5), by); ctx.fill();
          } else if (pr.kind === 'mace') {  // 힐러 성광구: 십자 잔상
            ctx.globalAlpha = 0.9 - i * 0.18; ctx.fillStyle = i % 2 ? pal.light : pal.core;
            const cs = rr * (0.85 - i * 0.14);
            ctx.fillRect(bx - cs * 0.22, by - cs, cs * 0.44, cs * 2);
            ctx.fillRect(bx - cs, by - cs * 0.22, cs * 2, cs * 0.44);
          } else {                          // 마법사 마법구: 룬 다이아 잔상
            ctx.globalAlpha = 0.9 - i * 0.18; ctx.fillStyle = i % 2 ? pal.light : pal.accent;
            const ds = rr * (0.95 - i * 0.16);
            ctx.beginPath(); ctx.moveTo(bx, by - ds); ctx.lineTo(bx + ds * 0.55, by);
            ctx.lineTo(bx, by + ds); ctx.lineTo(bx - ds * 0.55, by); ctx.closePath(); ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
        if (drawFxImg(key, px, pr.y, sz, sz, G.time * (pr.fx === 'fireball' ? 7 : 3.5) * dir, 1)) {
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
      const spd = Math.hypot(pt.vx, pt.vy), ang = Math.atan2(pt.vy, pt.vx);
      const stretch = 1 + clamp(spd / 520, 0, 0.85);                    // 빠를수록 살짝 길쭉한 방울
      ctx.save(); ctx.translate(px, py); ctx.rotate(ang);
      ctx.globalAlpha = (pt.shape === 'blood' ? 0.94 : 0.88) * fade * fade;
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.ellipse(0, 0, rr * stretch, rr, 0, 0, 7); ctx.fill();
      if (rr > 1.55) { ctx.globalAlpha *= 0.55; ctx.fillStyle = pt.shape === 'blood' ? '#ff8a7a' : '#ffffff';
        ctx.beginPath(); ctx.ellipse(-rr * 0.35, -rr * 0.4, rr * 0.38, rr * 0.26, 0, 0, 7); ctx.fill(); }
      ctx.restore();
    });
    ctx.restore(); ctx.globalAlpha = 1;
    // 데미지 텍스트
    ctx.textAlign = 'center';
    G.texts.forEach(t => { ctx.globalAlpha = Math.min(1, (1 - t.t / 0.95) * 1.6);
      const pop = t.t < 0.14 ? 0.6 + (t.t / 0.14) * 0.55 : 1.15 - Math.min(0.15, (t.t - 0.14) * 0.5);
      ctx.font = `900 ${Math.round(t.size * pop)}px sans-serif`;
      ctx.lineWidth = 4.5; ctx.strokeStyle = 'rgba(0,0,0,.8)';
      const y = t.y - t.t * 56 - Math.sin(Math.min(1, t.t / 0.3) * Math.PI) * 6;
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
      ctx.strokeText(t.str, t.x - cam, y); ctx.restore();
      const tg = ctx.createLinearGradient(0, y - t.size, 0, y + 4);
      tg.addColorStop(0, fxPal(t.color).core); tg.addColorStop(0.45, t.color); tg.addColorStop(1, fxPal(t.color).deep);
      ctx.fillStyle = tg; ctx.fillText(t.str, t.x - cam, y); });
    ctx.globalAlpha = 1;
    // 미니맵
    drawMinimap(d);
  }
  ctx.restore();
}
function drawBackground(d, cam) {
  const bg = hqImg('bg-'+d.id);
  if (bg) {
    // 원경(느리게, 확대) → 중경(시안 배경 그대로) 2겹 패럴랙스
    const offFar = -((cam*0.16)%1152);
    ctx.save(); ctx.globalAlpha = 0.92; ctx.filter = 'brightness(.92) saturate(1.18) contrast(1.05)';
    ctx.drawImage(bg, offFar, -70, 1152, 648); ctx.drawImage(bg, offFar+1152, -70, 1152, 648);
    ctx.restore();
    const off = -((cam*0.42)%960);
    ctx.save(); ctx.filter = 'saturate(1.16) contrast(1.05)';
    ctx.drawImage(bg, off, 0, 960, 540); ctx.drawImage(bg, off+960, 0, 960, 540); ctx.restore();
    // 중경 실루엣 + 뒷줄 프롭 (스테이지 구성)
    ctx.save(); ctx.globalAlpha = 0.30; drawSilhouette(d, cam * 0.62, 'rgba(6,4,18,.9)', 352, 0.62); ctx.restore();
    drawStageProps(d, cam, 0);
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
    // 원근 바닥 평면 (소실점 수렴 그리드)
    ctx.save();
    ctx.strokeStyle=d.accent; ctx.lineWidth=1.6;
    for(let wx=-180;wx<2900;wx+=180){ const bx=wx-cam; if(bx<-260||bx>1220) continue;
      const tx=480+(bx-480)*0.52; ctx.globalAlpha=0.16; ctx.beginPath(); ctx.moveTo(tx,338); ctx.lineTo(bx,540); ctx.stroke(); }
    [344,362,388,424,472,528].forEach((yy,i)=>{ ctx.globalAlpha=0.10+i*0.035;
      ctx.beginPath(); ctx.moveTo(0,yy); ctx.lineTo(960,yy); ctx.stroke(); });
    ctx.globalAlpha=0.5; ctx.fillStyle=d.accent; ctx.fillRect(0,336,960,2);
    ctx.restore(); ctx.globalAlpha=1;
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
  drawSilhouette(d, cam * 0.3, d.far, 330, 1);
  drawSilhouette(d, cam * 0.6, d.mid, 368, 0.72);
  // 바닥
  ctx.fillStyle = d.ground; ctx.fillRect(0, 368, 960, 172);
  const tile = 64, off = -(cam % tile);
  for (let x = off - tile; x < 960 + tile; x += tile) {
    for (let row = 0; row < 3; row++) {
      const wx = Math.floor((x + cam) / tile), alt = (wx + row) % 2 === 0;
      ctx.fillStyle = alt ? d.ground : d.groundAlt;
      ctx.fillRect(x, 368 + row * 58, tile - 3, 55);
      // 장식 점 (결정적 랜덤)
      for (let s = 0; s < 3; s++) {
        const r = seeded(wx * 31 + row * 7 + s * 13 + G.dungeonTab * 101);
        if (r > 0.45) { ctx.fillStyle = r > 0.88 ? d.accent : shade2(d.ground, -26);
          ctx.fillRect(x + 6 + r * 46, 376 + row * 58 + seeded(wx + s) * 40, r > 0.88 ? 5 : 7, 4); }
      }
    }
  }
  ctx.fillStyle = d.accent; ctx.globalAlpha = 0.55; ctx.fillRect(0, 366, 960, 3); ctx.globalAlpha = 1;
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
function drawSilhouette(d, off, color, baseY, s) {
  ctx.fillStyle = color;
  const step = 150;
  for (let i = -1; i < 9; i++) {
    const idx = Math.floor(off / step) + i, x = i * step - (off % step) + seeded(idx * 3 + G.dungeonTab) * 50;
    const h = (120 + seeded(idx * 7) * 130) * s;
    switch (d.theme) {
      case 'forest': case 'snow': // 나무
        ctx.fillRect(x + 26, baseY - h * 0.45, 13, h * 0.45);
        for (let t = 0; t < 3; t++) { const w = 92 - t * 24;
          ctx.beginPath(); ctx.moveTo(x + 32 - w / 2, baseY - h * 0.34 - t * h * 0.2);
          ctx.lineTo(x + 32 + w / 2, baseY - h * 0.34 - t * h * 0.2);
          ctx.lineTo(x + 32, baseY - h * (0.62 + t * 0.19)); ctx.fill(); }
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
  ctx.save(); ctx.shadowColor = d.accent; ctx.shadowBlur = 12 + pulse * 8;
  ctx.fillText('⛔', x + 5, 292); ctx.restore();
}
function drawGoArrow(x) {
  const bob = Math.sin(G.time * 6) * 7;
  ctx.font = '900 34px sans-serif'; ctx.textAlign = 'center';
  ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,.7)';
  ctx.strokeText('GO ▶▶', x + bob, 300); ctx.fillStyle = '#ffd76a'; ctx.fillText('GO ▶▶', x + bob, 300);
}

/* 스테이지 구성 프롭: 던전 테마별 오브젝트를 뒷줄(layer0)/앞줄(layer1)에 배치 */
function drawStageProps(d, cam, layer) {
  const step = layer ? 300 : 215, par = layer ? 1.35 : 0.78, off = cam * par;
  const baseY = layer ? 556 : 348, sc = layer ? 1.55 : 0.72;
  for (let i = -1; i < 7; i++) {
    const idx = Math.floor(off / step) + i;
    const x = i * step - (off % step) + seeded(idx * 17 + G.dungeonTab * 31 + layer * 7) * 90;
    const h = (86 + seeded(idx * 23 + layer) * 74) * sc, w = h * 0.62;
    ctx.save(); ctx.translate(x, baseY);
    if (layer) { ctx.globalAlpha = 0.82; ctx.filter = 'brightness(.58) saturate(1.05)'; }
    else ctx.globalAlpha = 0.92;
    const rock = layer ? '#17122c' : shade2(d.mid, -8), acc = d.accent;
    switch (d.theme) {
      case 'forest': case 'snow':   // 나무 + 랜턴/버섯
        ctx.fillStyle = rock; ctx.fillRect(-w * 0.09, -h * 0.55, w * 0.18, h * 0.55);
        for (let t = 0; t < 3; t++) { const tw = w * (1.15 - t * 0.3);
          ctx.beginPath(); ctx.moveTo(-tw / 2, -h * (0.42 + t * 0.2)); ctx.lineTo(tw / 2, -h * (0.42 + t * 0.2));
          ctx.lineTo(0, -h * (0.72 + t * 0.2)); ctx.fill(); }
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
    ctx.restore();
  }
}
function drawForeground(d, cam) {
  // 카메라보다 빠르게 흐르는 전경 실루엣 (깊이감)
  ctx.save(); ctx.fillStyle = 'rgba(4,2,12,.55)';
  const step = 210, off = cam * 1.45;
  for (let i = -1; i < 7; i++) {
    const idx = Math.floor(off / step) + i, x = i * step - (off % step) + seeded(idx * 13 + G.dungeonTab * 7) * 70;
    const h = 34 + seeded(idx * 29) * 58;
    ctx.beginPath(); ctx.moveTo(x, 540); ctx.lineTo(x + 34, 540 - h); ctx.lineTo(x + 62, 540 - h * 0.45);
    ctx.lineTo(x + 96, 540); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  drawStageProps(d, cam, 1);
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
  for (let y = 0; y < H; y++) {
    const yN = y / H;
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4, a = d[i + 3];
      if (a < 24) continue;
      const r = d[i], gg = d[i + 1], b = d[i + 2], xN = x / W;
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
  'mob-cultist': { face: 1, parts: [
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
  'mob-bat': { face: 1, parts: [
    ['wingL', [[0,.24],[.34,.30],[.42,.52],[.30,.86],[.08,.62]], [.40,.50], 0],
    ['legF', [[.34,.72],[.66,.72],[.64,1],[.36,1]], [.50,.76], 2],
    ['wingR', [[.56,.36],[.98,.14],[1,.20],[.78,.78],[.58,.60]], [.58,.48], 3],
    ['head', [[.30,.36],[.62,.34],[.64,.72],[.34,.74]], [.47,.66], 4],
  ]},
  'mob-slime': { face: -1, parts: [] },  // 원본 눈동자가 왼쪽을 봄
};
const rigCache = {};
function polyPath(g, poly, W, H, shrink) {
  let cx = 0, cy = 0; poly.forEach(p => { cx += p[0]; cy += p[1]; });
  cx /= poly.length; cy /= poly.length;
  g.beginPath();
  poly.forEach((p, i) => {
    const x = (cx + (p[0] - cx) * shrink) * W, y = (cy + (p[1] - cy) * shrink) * H;
    i ? g.lineTo(x, y) : g.moveTo(x, y);
  });
  g.closePath();
}
function buildRig(key, colors) {
  const rawIm = hqImg(key), rig = RIGS[key];
  if (!rawIm || !rig) return null;
  const cacheKey = key + '|' + colorsKey(colors);
  if (rigCache[cacheKey] && rigCache[cacheKey].src === rawIm) return rigCache[cacheKey];
  const jobId = key.startsWith('hero-') ? key.slice(5) : null;
  const im = colors && jobId ? recolorHero(rawIm, JOBS.find(j => j.id === jobId), colors) : rawIm;
  const W = im.width || im.naturalWidth, H = im.height || im.naturalHeight;
  // 몸통 베이스: 부위 영역을 오려내 이중 팔다리 방지 (가장자리 겹침 유지)
  const base = document.createElement('canvas'); base.width = W; base.height = H;
  const bg = base.getContext('2d');
  bg.drawImage(im, 0, 0);
  bg.globalCompositeOperation = 'destination-out';
  rig.parts.forEach(([name, poly]) => { const sh = name.startsWith('armF') ? 0.78 : name.startsWith('wing')||name==='tail' ? 0.82 : 0.55;  // 무기/관절 아래 원본을 남겨 쪼개짐 방지  // 베이스를 관절 아래에 남겨 이음새 메움
    polyPath(bg, poly, W, H, sh); bg.fill(); });
  const parts = rig.parts.map(([name, poly, piv, z]) => {
    const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]);
    const pad = name.startsWith('armF') ? 0.030 : 0.052;   // 관절 쪽 겹침 플랩 여유
    const box = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad];
    const c = document.createElement('canvas');
    c.width = Math.max(2, Math.round((box[2] - box[0]) * W));
    c.height = Math.max(2, Math.round((box[3] - box[1]) * H));
    const g = c.getContext('2d');
    g.save();
    g.translate(-box[0] * W, -box[1] * H);
    polyPath(g, poly, W, H, name.startsWith('armF') ? 1.07 : 1.16); g.clip();  // 부위를 넓혀 잡아 회전해도 틈이 안 벌어짐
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
      mg.filter = `blur(${Math.max(4, H * 0.020)}px)`;
      mg.fillStyle = '#fff';
      polyPath(mg, poly, W, H, name.startsWith('armF') ? 1.05 : 1.13); mg.fill();
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(m, 0, 0);
      g.globalCompositeOperation = 'source-over';
    } catch (e) {}
    return { name, box, piv, z, canvas: c };
  }).sort((a, b) => a.z - b.z);
  // 관절 볼 패치: 어깨/골반/목 피벗에 원형 조각을 깔아 부위가 돌아도 이음새가 벌어지지 않음
  const joints = rig.parts.filter(([name]) => !name.startsWith('wing') && !name.startsWith('armF')).map(([name, poly, piv, z]) => {
    const R = H * (name === 'head' ? 0.085 : 0.105);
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
    squashX: 1, squashY: 1, spin: 1, wing: 0, tail: 0, rot: 0, glow: 0, glowColor: '#ffe98a', legFdy: 0, legBdy: 0 };
}
/* 걷기/대기 공통: 팔다리 교차 스윙 + 호흡 */
function walkPose(p, ent, robe) {
  const blend = ent.moveBlend || 0, ph = (ent.walkT || 0) * 1.4, seed = ent.seed || 0;
  const sw = Math.sin(ph), amp = robe ? 0.38 : 0.92;
  p.legF = -sw * amp * blend;
  p.legB = sw * amp * blend;
  p.legFy = 1 - 0.20 * Math.max(0, Math.cos(ph)) * blend;   // 무릎 굽힘
  p.legBy = 1 - 0.20 * Math.max(0, -Math.cos(ph)) * blend;
  p.legFdy = -Math.max(0, Math.cos(ph)) * 11 * blend;        // 발 들어올리기
  p.legBdy = -Math.max(0, -Math.cos(ph)) * 11 * blend;
  p.armF = -sw * 0.42 * blend + Math.sin(G.time * 2.2 + seed) * 0.035;
  p.armB = sw * 0.72 * blend - Math.sin(G.time * 2.2 + seed) * 0.035;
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
const READY_POSE = { sword: 0.68, spear: -1.18, staff: -0.22, mace: -0.18, gun: -0.02 };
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
    if (step === 0) {           // 내려베기: 머리 위 → 앞 아래
      p.armF = kf(u, [[0,ready],[.38,2.50],[.62,0.10],[1,ready]]); p.armFy = 6;
      p.lean = kf(u, [[0,0],[.38,-0.13],[.62,0.30],[1,0]]);
      p.lunge = kf(u, [[0,0],[.38,-6],[.62,20],[1,0]]);
    } else if (step === 1) {    // 올려베기: 아래 뒤 → 위 앞
      p.armF = kf(u, [[0,ready],[.32,-0.55],[.58,1.75],[1,ready]]); p.armFy = 6;
      p.lean = kf(u, [[0,0],[.32,0.16],[.58,-0.18],[1,0]]);
      p.lunge = kf(u, [[0,0],[.58,16],[1,0]]);
      p.bob -= Math.sin(u * Math.PI) * 5;
    } else {                    // 3타 점프 내려찍기
      p.armF = kf(u, [[0,ready],[.34,2.70],[.60,-0.02],[1,ready]]); p.armFy = 6;
      p.armB = kf(u, [[0,0],[.34,1.6],[.6,-0.6],[1,0]]);
      p.lean = kf(u, [[0,0],[.34,-0.18],[.6,0.38],[1,0]]);
      p.jump = Math.sin(clamp(u / 0.62, 0, 1) * Math.PI) * 24;
      p.lunge = kf(u, [[0,0],[.6,32],[1,0]]);
    }
    p.legF = -0.5; p.legB = 0.45; p.head = p.lean * 0.4;
  } else if (weapon === 'spear') {
    if (step === 2) {           // 창 내려찍기: 치켜들었다 앞 아래로 찍기
      p.armF = kf(u, [[0,ready],[.34,0.55],[.60,-1.78],[1,ready]]); p.armFy = 6;
      p.armB = kf(u, [[0,0],[.34,1.4],[.6,-0.5],[1,0]]);
      p.lean = kf(u, [[0,0],[.34,-0.16],[.6,0.36],[1,0]]);
      p.jump = Math.sin(clamp(u / 0.62, 0, 1) * Math.PI) * 18;
      p.lunge = kf(u, [[0,0],[.6,26],[1,0]]);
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
/* 적 포즈: 종류별 걷기/공격/스킬/피격/사망 */
function enemyPose(e) {
  const p = basePose(e);
  const seed = e.seed || 0;
  if (e.hp <= 0) { const d = clamp((e.deathT || 0) / 0.55, 0, 1);
    p.rot = -1.4 * d; p.bob = 6 * d; p.squashY = 1 - 0.25 * d; return p; }
  if (e.type === 'slime') {           // 통통 튀는 젤리
    const hop = Math.abs(Math.sin((e.walkT || 0) * 1.5 + seed));
    const moving = e.moveBlend || 0;
    p.squashY = 1 - 0.24 * (1 - hop) * (0.4 + moving) + 0.10 * hop * moving + (e.windup > 0 ? -0.18 : 0);
    p.squashX = clamp(1 + (1 - p.squashY) * 0.9, 0.82, 1.28);
    p.bob = -hop * 20 * moving;
    p.lean = 0.16 * moving - (e.windup > 0 ? 0.14 : 0);  // 진행 방향으로 몸 기울여 전진감
    if (e.atkAnim > 0) { const s = 1 - e.atkAnim / 0.3; p.lunge = Math.sin(s * Math.PI) * 30; p.squashX *= 1.15; }
    return p;
  }
  if (e.type === 'bat') {             // 날개 펄럭임
    p.wing = Math.sin(G.time * 13 + seed * 3) * 0.75;
    p.bob = Math.sin(G.time * 6.5 + seed) * 5;
    p.lean = 0.12 * (e.moveBlend || 0);
    if (e.windup > 0) p.lean -= 0.3;
    if (e.atkAnim > 0) { const s = 1 - e.atkAnim / 0.3; p.lunge = Math.sin(s * Math.PI) * 42; p.lean += 0.45 * Math.sin(s * Math.PI); }
    return p;
  }
  const robe = e.type === 'cultist';
  walkPose(p, e, robe);
  if (e.type === 'wolf') {            // 네발 트로트 + 꼬리
    const ph = (e.walkT || 0) * 1.7, blend = e.moveBlend || 0;
    p.legF = -Math.sin(ph) * 0.62 * blend;
    p.legB = Math.sin(ph) * 0.62 * blend;
    p.tail = Math.sin(G.time * 5 + seed) * 0.35;
    p.head = Math.sin(ph * 2) * 0.06 * blend + Math.sin(G.time * 2 + seed) * 0.03;
    p.bob = -Math.abs(Math.cos(ph)) * 6 * blend;
    p.lean = 0.05 * blend;
    if (e.windup > 0) { p.lean -= 0.16; p.head -= 0.25; p.bob += 4; }
    if (e.atkAnim > 0) { const s = 1 - e.atkAnim / 0.3;
      p.lunge = Math.sin(s * Math.PI) * 46; p.head += 0.4 * Math.sin(s * Math.PI); p.lean += 0.2 * Math.sin(s * Math.PI); }
    return p;
  }
  /* 인간형 적: 무기를 가슴 높이로 들어 든 기본 자세 */
  p.armF = (e.type === 'cultist' ? -0.20 : 0.62) + p.armF * 0.3; p.armFy = 4;   // 무기 든 자세 (칼/단검/둔기 끝 전방, 지팡이는 세움)
  if (e.hurtT > 0) { const k = e.hurtT / 0.22; p.lean -= 0.26 * k; p.head -= 0.22 * k; p.armF += 0.6 * k; }
  if (e.chargeTele > 0) { p.lean -= 0.22; p.legF = -0.6; p.legB = 0.55; p.bob += Math.sin(G.time * 40) * 1.5; }
  if (e.chargeT > 0) { p.lean += 0.5; p.armF = 0.35; p.legF = -0.85; p.legB = 0.7; }
  if (e.castT > 0) { const u = 1 - e.castT / 0.55;
    p.armF = kf(u, [[0,-0.2],[.4,0.32],[.7,-0.75],[1,-0.2]]); p.armB = kf(u, [[0,0],[.4,1.4],[1,0]]);   // 술사 시전: 들어 올렸다 내밀기
    p.glow = Math.sin(u * Math.PI); p.glowColor = '#c77aff'; p.head = -0.25 * Math.sin(u * Math.PI); }
  if (e.jumpT > 0) { const u = 1 - e.jumpT / 0.7;   // 보스 점프 슬램
    p.jump = Math.sin(u * Math.PI) * 74;
    p.armF = kf(u, [[0,0.62],[.45,2.6],[.8,0.05],[1,0.62]]); p.armFy = 6;   // 점프 내려찍기
    p.armB = kf(u, [[0,0],[.45,2.0],[.8,-0.7],[1,0]]);
    p.legF = -0.5; p.legB = 0.4; p.lean = kf(u, [[0,0],[.45,-0.15],[.8,0.35],[1,0]]); }
  else if (e.windup > 0) {            // 공격 준비: 뒤로 젖히기
    const w = 1 - e.windup / (e.windupDur || 0.34);
    if (e.ranged) { p.armF = -0.2 - 0.55 * w; p.glow = w; p.glowColor = '#c77aff'; }   // 지팡이 앞으로 내밀어 조준
    else { p.armF = 0.62 + 1.85 * w; p.lean -= 0.20 * w; p.lunge = -9 * w; p.legF = -0.45 * w; p.legB = 0.4 * w; }   // 머리 위로 들어 올리는 공격 준비
    p.head -= 0.12 * w;
  } else if (e.atkAnim > 0) {         // 공격 실행: 휘두르기/찌르기
    const s = 1 - e.atkAnim / 0.3;
    if (e.ranged) { p.armF = kf(s, [[0,-0.75],[.4,-0.85],[1,-0.2]]); }   // 시전 방출
    else {
      p.armF = kf(s, [[0,2.47],[.42,0.08],[1,0.62]]); p.armFy = 6;   // 내려베기
      p.lean = kf(s, [[0,-0.2],[.42,0.34],[1,0]]);
      p.lunge = kf(s, [[0,-9],[.42,24],[1,0]]);
      p.legF = -0.55; p.legB = 0.5;
    }
  }
  return p;
}

/* 관절 각도 시간 스무딩: 프레임마다 각도가 튀어 부위가 끊겨 보이는 것을 막고
   팔로스루(잔동작)를 만든다. 공격 키프레임 자체는 이미 부드러워 약하게만 건다. */
function smoothEntPose(ent, p) {
  if (!ent || ent.dead) return p;
  const prev = ent._poseSm;
  if (!prev) { ent._poseSm = { ...p }; return p; }
  const f = 0.55;
  for (const k of ['armF', 'armB', 'legF', 'legB', 'head', 'lean', 'bob', 'lunge', 'armFx', 'armBx']) {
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
  const v = { shades, outline: oc, silhouette: sil, pad: PAD };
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
  g.setTransform(a, b, c, d, tl[0] - a * srcOx - c * srcOy, tl[1] - b * srcOx - d * srcOy);
  g.drawImage(img, 0, 0);
  g.restore();
}
/* 카툰 3D 리그 렌더링. (x,y)=발밑 중심, h=화면상 높이(px) */
function drawRig3D(g, key, x, y, h, pose, opts = {}) {
  const rig = buildRig(key, opts.colors);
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
  const ox = x + dirSign * (pose.lunge || 0) * k - (pose.turnSign || 1) * turnAmt * 4 * k;  // 런지 + 피벗 스텝 횡이동
  const oy = y + (pose.bob || 0) * k - (pose.jump || 0) * k + turnAmt * 3 * k;              // 뒤도는 중 살짝 가라앉음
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
    const layers = alphaMul < 1 || name.endsWith('Joint') || name.startsWith('armF') ? 1 : turnAmt < 0.05 ? 1 : 3;  // 무기 압출 복제 = 반 쪼개짐이라 1겹 고정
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
        items.push({ depth, img: vars.shades[lo], tl, tr, bl, pad: 0, alpha: alphaMul });
        if (frac > 0.03 && lo < 3)   // 셀 셰이딩 단계를 알파 보간해 회전 중 밝기 팝핑 제거
          items.push({ depth: depth + 0.01, img: vars.shades[lo + 1], tl, tr, bl, pad: 0, alpha: frac * alphaMul });
      } else items.push({ depth, img: vars.shades[0], tl, tr, bl, pad: 0, alpha: 0.88 * alphaMul });
      if (isFront && alphaMul >= 1 && !name.endsWith('Joint') && !name.startsWith('armF')) {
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
  if (rig.full) addPart(rig.full, [0, 0, 1, 1], [0.5, 1], 'base', 0.24 + turnAmt * 0.10);  // 관절 틈 메움 강화 (적 쪼개짐 방지)
  addPart(rig.base, [0, 0, 1, 1], [0.5, 1], 'base');        // 몸통
  (rig.joints || []).forEach(j => addPart(j.canvas, j.box, j.piv, j.name));   // 관절 볼 패치
  rig.parts.forEach(part => addPart(part.canvas, part.box, part.piv, part.name));
  items.sort((a, b) => a.depth - b.depth);                  // 먼 부위부터 (깊이 정렬)
  const prevAlpha = g.globalAlpha;
  for (const it of items) {
    g.globalAlpha = prevAlpha * it.alpha;
    drawQuad(g, it.img, it.tl, it.tr, it.bl, it.pad, it.pad);
  }
  g.globalAlpha = prevAlpha;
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
const MIDBOSS_NAMES = { forest:'고블린 투사장', cave:'수정 수호자', volcano:'용암 투사', snow:'서리 술사장',
  desert:'태양 대사제', deepsea:'심해 파수꾼', sky:'폭풍 부선장', demon:'마왕군 대장군' };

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
    ctx.save(); ctx.shadowColor='rgba(0,0,0,.55)'; ctx.shadowBlur=10; ctx.shadowOffsetY=4;
    drawPuppet('hero-'+jobId, x, y, h, face, heroPose(jobId, e2), { colors: (e2 && e2.colors) || charColors(jobId) });
    ctx.restore();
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
  const jobId = { sword: 'swordsman', spear: 'spearman', staff: 'mage', mace: 'healer', gun: 'gunner' }[weapon];
  if (jobId) drawWeapon(jobId, 0, 0, weapon === 'gun' ? 72 : 96, weapon === 'staff' || weapon === 'mace' ? -Math.PI / 2 : 0, 1, color);
}
function drawPlayer(cam) {
  const p = G.player;
  (p.ghosts || []).forEach(g => { ctx.globalAlpha = 0.30 * (1 - g.t / 0.28);
    drawPuppet('hero-' + G.job.id, g.x - cam, g.y, ANCHOR.heroH*depthAt(g.y), g.dir, heroPose(G.job.id, p), { colors: charColors(G.job.id) }); });
  ctx.globalAlpha = 1;
  if (p.hurtT > 0 && Math.floor(G.time * 18) % 2 === 0) ctx.globalAlpha = 0.45;
  drawHero(p.x - cam, p.y, G.job.id, p.dir, p.walkT, p.atkAnim, null, undefined, p);
  ctx.globalAlpha = 1;
  if (p.buffT > 0) { const bx = p.x - cam, by2 = bodyCenterY(p.y), bd = depthAt(p.y);
    ctx.globalAlpha = 1; ctx.strokeStyle = '#c98a2b'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(bx, by2 + 3, 39, 55 * bd, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#ffe98a'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(bx, by2, 38, 54 * bd, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#fff2b8'; ctx.lineWidth = 2; ctx.setLineDash([9, 13]); ctx.lineDashOffset = -G.time * 55;
    ctx.beginPath(); ctx.ellipse(bx, by2, 44, 60 * bd, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    for (let i = 0; i < 6; i++) { const a = G.time * 2.6 + i * Math.PI / 3;
      ctx.fillStyle = i % 2 ? '#ffd76a' : '#fff2b8';
      ctx.beginPath(); ctx.arc(bx + Math.cos(a) * 42, by2 + Math.sin(a) * 58 * bd, 2.8, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1; }
}
function drawEnemy(e, cam) {
  const x = e.x - cam; if (x < -140 || x > 1100) return;
  const flyBob = e.fly ? Math.sin(G.time * 7 + e.walkT) * 9 - 26 : 0;
  const bob = e.fly ? 0 : Math.abs(Math.sin(e.walkT * Math.PI)) * -2.5;
  const wind = e.windup > 0 ? Math.sin(G.time * 40) * 2.2 : 0;
  const depth = depthAt(e.y);
  const typeH = {slime:0.58,goblin:0.92,wolf:0.74,bat:0.78,skeleton:1.0,cultist:1.02,brute:1.12,boss:1.12}[e.type] || 1;
  const im = hqImg('mob-'+(e.type==='boss'?'brute':e.type));
  const h = ANCHOR.enemyH*typeH*e.scale*depth, w = h*0.82;
  drawShadow(x, e.y, Math.min(70,w*0.36));
  ctx.save();
  if (e.hp <= 0) ctx.globalAlpha = clamp(1 - (e.deathT || 0) / 0.7, 0, 1);
  if (e.boss || e.midboss || e.elite) { ctx.shadowColor = e.boss ? '#ff5c3c' : '#ffb84d'; ctx.shadowBlur = 22; }
  else { ctx.shadowColor='rgba(0,0,0,.5)'; ctx.shadowBlur=8; ctx.shadowOffsetY=3; }
  drawPuppet('mob-'+(e.type==='boss'?'brute':e.type), x + wind, e.y + flyBob, h, e.face !== undefined ? e.face : e.dir, enemyPose(e), { color: e.color });
  ctx.restore();
  if (e.flash > 0 && e.hp > 0) { ctx.globalAlpha = e.flash / 0.12 * 0.38; ctx.fillStyle = fxPal(e.color).core;
    ctx.beginPath(); ctx.ellipse(x, e.y-h/2+flyBob, w/2, h/2, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
  if (e.hp > 0) {
    const bw = Math.max(46, w * 0.85), by = e.y - h - 16 + flyBob;
    const ratio = clamp(e.hp / e.maxHp, 0, 1);
    ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(x - bw / 2 - 1.5, by - 1.5, bw + 3, 9);
    ctx.strokeStyle = 'rgba(255,215,160,.55)'; ctx.lineWidth = 1; ctx.strokeRect(x - bw / 2 - 1.5, by - 1.5, bw + 3, 9);
    const hg = ctx.createLinearGradient(0, by, 0, by + 6);
    const hc = e.boss ? ['#ff9a6a', '#ff5c3c', '#c22e12'] : e.elite ? ['#ffd98a', '#ffb84d', '#c97a1f'] : ['#ff8a7a', '#d92b1f', '#8f1408'];
    hg.addColorStop(0, hc[0]); hg.addColorStop(0.5, hc[1]); hg.addColorStop(1, hc[2]);
    ctx.fillStyle = hg; ctx.fillRect(x - bw / 2, by, bw * ratio, 6);
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x - bw / 2, by, bw * ratio, 2);
    ctx.fillStyle = 'rgba(0,0,0,.45)';
    for (let sIdx = 1; sIdx < 4; sIdx++) ctx.fillRect(x - bw / 2 + bw * sIdx / 4, by, 1.2, 6);
    if (e.elite || e.boss || e.midboss) { ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.8)';
      ctx.strokeText(e.name, x, by - 5); ctx.fillStyle = e.boss ? '#ff9a7a' : '#ffd76a'; ctx.fillText(e.name, x, by - 5); }
    if (e.slowT > 0) { ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('❄', x + bw / 2 + 10, by + 7); }
  }
}
/* 이펙트가 속한 레인 깊이(y): 무기 높이 기준 이펙트는 발밑으로 환산 */
function efLaneY(ef) {
  return ['slash', 'moon', 'thrust', 'muzzle', 'hitfx', 'cast', 'spearSpin', 'swordSpin', 'dashTrail', 'flameBurst', 'weaponPose'].includes(ef.kind) ? ef.y + 72 : ef.y;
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

  if (ef.kind === 'slash') {
    // 무기 이미지 자체만 휘두른다: 단일색상/그라데이션 검기·아크·파편 없음. 잔상도 같은 무기 이미지.
    const jobId = ef.fx || 'swordsman';
    const R = ef.r * dep * (0.5 + p * 0.62);
    // 일반공격 무기는 쥐고 있는 크기와 동일하게 고정(커지지 않음), 스킬도 실물 크기 근처로 상한
    const len = clamp(R * 1.7, WEAPON_LEN[jobId] * 0.92 * depRaw, WEAPON_LEN[jobId] * 1.35 * depRaw);
    ctx.translate(x, ef.y); ctx.scale(ef.dir, 1); if (ef.rot) ctx.rotate(ef.rot);
    const swingAng = jobId === 'spearman' || jobId === 'gunner' ? 0
      : jobId === 'mage' || jobId === 'healer' ? -0.9 + p * 0.9
      : -1.05 + p * 1.9;
    for (let ghost = 2; ghost >= 0; ghost--)
      drawWeapon(jobId, -R * 0.12, 0, len, swingAng - ghost * 0.28, ghost ? 0.28 : 0.96);
  } else if (ef.kind === 'wave') {
    // 그라데이션 검기 제거됨 — 무기 이미지 이펙트(slash/moon)로 대체
  } else if (ef.kind === 'blast') {
    const R = ef.r * dep * (0.35 + p * 0.85);
    groundGlow(x, ef.y + 8, R * 0.92, (1 - p) * 0.55);
    orbBlast(x, ef.y - 26 * dep, R, 0.28 + (1 - p) * 0.34);   // 폭발 영역은 반투명
    // 파편: 메인/액센트 교대, 두께 있는 선
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + p * 1.4;
      ctx.globalAlpha = 1; ctx.strokeStyle = i % 2 ? pal.accent : pal.light;
      ctx.lineWidth = 5 * dep;
      ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * R * 0.55, ef.y - 26 * dep + Math.sin(a) * R * 0.38);
      ctx.lineTo(x + Math.cos(a) * R * 1.14, ef.y - 26 * dep + Math.sin(a) * R * 0.78); ctx.stroke(); }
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
    groundRing(x, ef.y + 4, R, 0.55 + fall * 0.4, 4.5 * dep);
    ctx.globalAlpha = 0.42; ctx.fillStyle = pal.main;
    ctx.beginPath(); ctx.ellipse(x, ef.y + 4, R * fall, R * fall * 0.32, 0, 0, 7); ctx.fill();
    const dirR = ef.dir || 1;
    let hx, hy;
    if (ef.fx === 'spear') { hx = x - dirR * 560 * (1 - fall); hy = ef.y - 66 + Math.sin(fall * Math.PI) * -14; }
    else if (ef.fx === 'bomb') { hx = x - dirR * 300 * (1 - fall); hy = ef.y - 24 - Math.sin(fall * Math.PI) * 300; }
    else { hx = x + 150 * (1 - fall); hy = ef.y - 340 * (1 - fall) - 20; }
    ctx.globalAlpha = 1; ctx.fillStyle = '#06030f';
    ctx.beginPath(); ctx.ellipse(x, ef.y + 6, (18 + fall * 44) * dep, (6 + fall * 14) * dep, 0, 0, 7); ctx.fill();
    // 낙하 궤적: 어두운 면/메인/밝은 면 3겹 원통
    const trail = (x2, y2, wdt) => {
      [[wdt * 0.4, pal.deep, 0.7], [0, pal.main, 0.9], [-wdt * 0.36, pal.light, 0.75]].forEach(([dy, col, a]) => {
        const tg = ctx.createLinearGradient(x2, y2 + dy, hx, hy + dy);
        tg.addColorStop(0, pal.deep); tg.addColorStop(0.45, col); tg.addColorStop(0.8, pal.alt); tg.addColorStop(1, pal.core);
        ctx.globalAlpha = 1; ctx.strokeStyle = tg; ctx.lineWidth = wdt * 0.72;   // 떨어지는 것(메테오/폭탄)은 궤적까지 불투명
        ctx.beginPath(); ctx.moveTo(x2, y2 + dy); ctx.lineTo(hx, hy + dy * 0.4); ctx.stroke();
      });
    };
    if (ef.fx === 'spear') { // 창의 비: 실제 은창 이미지 자체만 수평으로 날아옴 (속도선/색상 장식 없음)
      for (let ghost = 2; ghost >= 0; ghost--)
        drawWeapon('spearman', hx - dirR * (56 + ghost * 28) * depRaw, hy + ghost * 4 * depRaw,
          WEAPON_LEN.spearman * 1.05 * depRaw, dirR > 0 ? 0 : Math.PI, ghost ? 0.30 : 0.92);
    } else if (ef.fx === 'bomb') { // 융단 폭격: 곡사로 날아오는 폭탄 + 연기 궤적
      for (let i = 1; i <= 4; i++) { const bf = clamp(fall - i * 0.07, 0, 1);
        const bx2 = x - dirR * 300 * (1 - bf), by2 = ef.y - 24 - Math.sin(bf * Math.PI) * 300;
        ctx.globalAlpha = 1; ctx.fillStyle = i % 2 ? '#4a4258' : '#6b5f7d';
        ctx.beginPath(); ctx.arc(bx2, by2, (13 - i * 2) * dep, 0, 7); ctx.fill(); }
      drawBullet('shell', hx, hy, 82 * dep, Math.atan2(-Math.cos(fall * Math.PI) * 1.18, dirR), 1); // 융단 폭격=신관·꼬리날개 박격포탄 이미지, 궤적 방향으로 회전
    } else { // 메테오: 둥근 구형 운석 (머리=좌하단, 꼬리=우상단이라 낙하 방향 그대로, 뒤집지 않음)
      trail(hx + 120, hy - 170, 24 * dep);
      const ms = 196 * dep;
      ctx.save(); ctx.globalCompositeOperation = 'source-over';
      ctx.filter = 'saturate(1.18) contrast(1.07)';      // 색 진하게, 투명도 없이
      const okM = drawFxImg('fx-meteor', hx, hy, ms, ms * 0.96, -0.08, 1);
      ctx.filter = 'none'; ctx.restore();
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
  } else if (ef.kind === 'moon') { // 월광검: 실제 초승달 사진 누끼(크레이터 질감) 반반투명 + 검 궤적에 뿌려짐
    ctx.translate(x, ef.y); ctx.scale(ef.dir, 1);
    const mh = ef.r * depRaw * 1.18, mw = mh * 0.33;   // 초승달 높이/폭 (사진 비율 유지)
    const rot = -0.28 + p * 0.55;
    // 검 궤적을 따라 뒤로 흩뿌려지는 작은 초승달들 (반투명, 점점 작고 옅게)
    for (let i = 7; i >= 1; i--) {
      const bx = -i * 30 * depRaw, by = Math.sin(i * 1.7 + p * 6) * 36 * depRaw;
      const hh = mh * (0.58 - i * 0.045);
      drawFxImg('fx-moon', bx, by, hh * 0.33, hh, rot - i * 0.20, Math.max(0.14, 0.52 - i * 0.05));
    }
    // 메인 초승달: 사진 누끼 그대로, 반반투명(0.80)
    if (!drawFxImg('fx-moon', 0, 0, mw, mh, rot, 0.80)) {
      drawWeapon('swordsman', 0, 0, WEAPON_LEN.swordsman * 1.1 * depRaw, 0.15, 0.96);
    }
    // 검 궤적: 실제 대검이 초승달 앞끝을 따라 휘둘러지며 잔상을 남김
    const slen = WEAPON_LEN.swordsman * 1.12 * depRaw;
    for (let ghost = 2; ghost >= 0; ghost--)
      drawWeapon('swordsman', -ghost * 26 * depRaw, mh * 0.16 + ghost * 6 * depRaw, slen,
        -0.55 + p * 1.15 - ghost * 0.30, ghost ? 0.30 : 0.94);
  } else if (ef.kind === 'thrust') { // 찌르기: 창술사가 실제로 쥔 은창 이미지 그대로 찌른다 (도형 금지, 불투명)
    ctx.translate(x, ef.y); ctx.scale(ef.dir, 1);
    const len = clamp(ef.r * dep * 0.92, WEAPON_LEN.spearman * 0.90 * depRaw, WEAPON_LEN.spearman * 1.12 * depRaw); // 창술사 스킬 길이 짧게
    const lunge = Math.sin(Math.min(1, p * 1.25) * Math.PI * 0.5);
    for (let ghost = 2; ghost >= 0; ghost--) {
      const gx = -len * 0.42 + lunge * len * 0.38 - ghost * len * 0.16;
      drawWeapon('spearman', gx, ghost * 3 * depRaw, len, 0, ghost ? 0.34 : 1);
    }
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
      if (!ok) { ctx.globalAlpha = 0.62 * fade; ctx.fillStyle = pal.light;
        ctx.beginPath(); ctx.moveTo(bx - 16 * dep, ef.y + 8); ctx.lineTo(bx, ef.y - hh); ctx.lineTo(bx + 16 * dep, ef.y + 8); ctx.closePath(); ctx.fill(); }
    });
    // 흩날리는 얼음 파편
    for (let i = 0; i < 10; i++) { const a = seeded(i * 31) * Math.PI * 2, rr = ef.r * dep * (0.3 + seeded(i * 17) * 0.7) * p;
      ctx.globalAlpha = 0.7; ctx.fillStyle = i % 2 ? pal.light : pal.core;
      ctx.save(); ctx.translate(x + Math.cos(a) * rr, ef.y - 30 * dep - Math.abs(Math.sin(a)) * 120 * dep * p);
      ctx.rotate(a + G.time * 6); ctx.fillRect(-2.4 * dep, -7 * dep, 4.8 * dep, 14 * dep); ctx.restore(); }
  } else if (ef.kind === 'holy') { // 신성 폭발: 테이퍼 광선 + 십자 섬광 (금색 계열)
    groundGlow(x, ef.y + 6, ef.r * dep * p * 0.8, (1 - p) * 0.55);
    for (let i = 0; i < 9; i++) {
      const a = (i / 8 - 0.5) * 1.9, len = ef.r * dep * (0.5 + p * 0.75);
      const cx2 = x, cy2 = bodyCenterY(ef.y), ex2 = x + Math.sin(a) * len, ey2 = cy2 - Math.cos(a) * len * 0.82;
      const wdt = (i === 4 ? 17 : 8) * dep, pxn = Math.cos(a), pyn = Math.sin(a);
      const gr = ctx.createLinearGradient(cx2, cy2, ex2, ey2);
      gr.addColorStop(0, pal.gold); gr.addColorStop(0.35, pal.core); gr.addColorStop(0.65, pal.main); gr.addColorStop(0.88, pal.alt); gr.addColorStop(1, pal.deep);
      ctx.globalAlpha = 1; ctx.fillStyle = gr;   // 신성 폭발 = 불투명
      ctx.beginPath();
      ctx.moveTo(cx2 + pxn * wdt, cy2 + pyn * wdt); ctx.lineTo(ex2, ey2); ctx.lineTo(cx2 - pxn * wdt, cy2 - pyn * wdt);
      ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
    const cg = ctx.createLinearGradient(x, headY(ef.y) - 92 * dep, x, headY(ef.y) + 58 * dep);
    cg.addColorStop(0, pal.gold); cg.addColorStop(0.4, pal.core); cg.addColorStop(0.72, pal.light); cg.addColorStop(1, pal.alt);
    ctx.fillStyle = cg;
    ctx.fillRect(x - 7 * dep, headY(ef.y) - 92 * dep, 14 * dep, 150 * dep);
    ctx.fillRect(x - 46 * dep, headY(ef.y) - 52 * dep, 92 * dep, 13 * dep);
    ctx.strokeStyle = pal.deep; ctx.lineWidth = 2 * dep;
    ctx.strokeRect(x - 7 * dep, headY(ef.y) - 92 * dep, 14 * dep, 150 * dep);
    drawFxImg('fx-holy', x, bodyCenterY(ef.y) - 18 * dep, 300 * dep * (0.6 + p * 0.5), 280 * dep * (0.6 + p * 0.5), 0, 1);
  } else if (ef.kind === 'healfx' || ef.kind === 'blessfx') {
    groundRing(x, ef.y + 4, ef.r * dep * (0.6 + p * 0.5), Math.sin(p * Math.PI) * 0.9, 5.5 * dep);
    if (ef.kind === 'blessfx') { // 축복: 방패 패싯 돔 + 후광 (치유 십자·빛기둥과 구분, 반투명)
      const cy3 = bodyCenterY(ef.y);
      for (let i = -2; i <= 2; i++) { const a0 = Math.PI * (0.5 + i * 0.19), a1 = Math.PI * (0.5 + (i + 1) * 0.19);
        ctx.globalAlpha = 0.34 + (2 - Math.abs(i)) * 0.10;
        ctx.fillStyle = i % 2 ? pal.light : pal.main;
        ctx.beginPath(); ctx.moveTo(x, cy3 + ef.r * dep * 0.55);
        ctx.lineTo(x + Math.cos(a0) * ef.r * dep * 1.05, cy3 - Math.sin(a0) * ef.r * dep * 1.25);
        ctx.lineTo(x + Math.cos(a1) * ef.r * dep * 1.05, cy3 - Math.sin(a1) * ef.r * dep * 1.25);
        ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 0.75; ctx.strokeStyle = pal.core; ctx.lineWidth = 2.2 * dep; ctx.stroke(); }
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
      if (ef.kind === 'healfx') {
        ctx.fillStyle = pal.deep; ctx.fillRect(px2 - 1, py2 - 7, 5, 16); ctx.fillRect(px2 - 7, py2 - 1, 16, 5);
        ctx.fillStyle = pal.light; ctx.fillRect(px2 - 2, py2 - 8, 4, 16); ctx.fillRect(px2 - 8, py2 - 2, 16, 4);
        ctx.fillStyle = pal.core; ctx.fillRect(px2 - 2, py2 - 8, 2, 16);
      } else {
        ctx.fillStyle = pal.main; ctx.beginPath(); ctx.arc(px2, py2, 4.4, 0, 7); ctx.fill();
        ctx.fillStyle = pal.core; ctx.beginPath(); ctx.arc(px2 - 1.4, py2 - 1.6, 1.9, 0, 7); ctx.fill();
      }
    }
  } else if (ef.kind === 'muzzle') { // 실제 쌍권총 이미지 자체만 (단일색상 섬광 도형 없음)
    ctx.translate(x, ef.y); ctx.scale(ef.dir, 1);
    drawWeapon('gunner', -WEAPON_LEN.gunner * 0.92 * depRaw, 2 * depRaw, WEAPON_LEN.gunner * depRaw,
      ef.fx === 'bomb' ? -0.85 : -0.05, 1);
  } else if (ef.kind === 'cast') { // 시전: 전 직업 실제 무기 이미지 자체만 (룬진/깃털/탄피/조준선/그라데이션 없음)
    const cy2 = bodyCenterY(ef.y), a = 1 - p * 0.35;
    const jobId = ef.fx || 'swordsman';
    ctx.translate(x, cy2); ctx.scale(ef.dir || 1, 1);
    const len = WEAPON_LEN[jobId] * depRaw;
    if (jobId === 'swordsman')
      drawWeapon(jobId, -18 * depRaw, 0, len, -0.4 - Math.sin(p * Math.PI) * 0.9, a);
    else if (jobId === 'spearman')
      drawWeapon(jobId, -52 * depRaw + p * 30 * depRaw, 0, len, 0, 0.92);
    else if (jobId === 'mage' || jobId === 'healer')
      drawWeapon(jobId, 24 * depRaw, 30 * depRaw, len, -Math.PI / 2 + Math.sin(p * Math.PI) * 0.3, a);
    else
      drawWeapon(jobId, -8 * depRaw, -14 * depRaw, len, -0.06 - Math.sin(p * Math.PI) * 0.10, a);
  } else if (ef.kind === 'hitfx') { // 판정 결과: 스킬마다 다른 명중 자국 (공통 파편 폭발 교체)
    const cy2 = bodyCenterY(ef.y), R = ef.r * dep * (0.6 + p * 0.55), a = 1 - p * 0.6;
    ctx.translate(x, cy2); ctx.scale(ef.dir || 1, 1);
    const poly = (pts, col, al, dx = 0, dy = 0) => { ctx.globalAlpha = al;
      const xs = pts.map(q => q[0] + dx), ys = pts.map(q => q[1] + dy);
      const pg = ctx.createLinearGradient(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys));
      pg.addColorStop(0, pal.deep); pg.addColorStop(0.38, col); pg.addColorStop(0.72, pal.alt); pg.addColorStop(1, pal.core);
      ctx.fillStyle = pg; ctx.beginPath();
      pts.forEach(([px2, py2], i) => i ? ctx.lineTo(px2 + dx, py2 + dy) : ctx.moveTo(px2 + dx, py2 + dy)); ctx.closePath(); ctx.fill(); };
    const cutBlade = (rot, al, k = 1) => {   // 명중 자국도 실제 대검 이미지로 베인 모습
      drawWeapon('swordsman', -R * 0.55 * k, 0, clamp(R * 2.0 * k, WEAPON_LEN.swordsman * 0.7 * depRaw, WEAPON_LEN.swordsman * 1.15 * depRaw), rot, al); };
    if (ef.fx === 'cut') cutBlade(-0.65 + p * 0.5, 0.85);                    // 검사 베기 (반투명 검기+실제 검)
    else if (ef.fx === 'xcut') { cutBlade(-0.72, 0.9, 1.15); cutBlade(0.72, 0.9, 1.15); } // 난무 마무리 X자
    else if (ef.fx === 'pierce') {                                          // 창 관통: 실제 은창이 뚫고 지나감 (불투명)
      drawWeapon('spearman', -R * 0.85, 0, clamp(R * 2.0, WEAPON_LEN.spearman * 0.8 * depRaw, WEAPON_LEN.spearman * 1.02 * depRaw), 0, 1);
    } else if (ef.fx === 'spiral') {                                        // 회전 창격: 실제 은창이 나선으로 회전 (반반투명)
      for (let ghost = 2; ghost >= 0; ghost--) {
        const aa = p * 5.2 - ghost * 0.55;
        drawWeapon('spearman', Math.cos(aa) * R * 0.2, Math.sin(aa) * R * 0.16, clamp(R * 1.65, WEAPON_LEN.spearman * 0.8 * depRaw, WEAPON_LEN.spearman * 1.02 * depRaw), aa, ghost ? 0.36 : 0.9);
      }
    } else if (ef.fx === 'flame' || ef.fx === 'arcane') {                   // 화염: 불꽃 혀 / 비전: 룬 다이아 파열
      for (let i = -2; i <= 2; i++) { const bx = i * R * 0.34, hh = R * (1.25 - Math.abs(i) * 0.22) * (0.6 + p * 0.6);
        if (ef.fx === 'flame') {
          poly([[bx - R * 0.20, R * 0.55], [bx - R * 0.06, -hh * 0.35], [bx + R * 0.10, -hh], [bx + R * 0.22, -hh * 0.2], [bx + R * 0.20, R * 0.55]], pal.deep, 1, R * 0.04, R * 0.06);
          poly([[bx - R * 0.20, R * 0.55], [bx - R * 0.06, -hh * 0.35], [bx + R * 0.10, -hh], [bx + R * 0.22, -hh * 0.2], [bx + R * 0.20, R * 0.55]], i % 2 ? pal.main : pal.light, 1);
          poly([[bx - R * 0.08, R * 0.5], [bx + R * 0.04, -hh * 0.55], [bx + R * 0.12, R * 0.5]], pal.core, 1);
        } else {
          const ds = R * 0.34 * (1 - Math.abs(i) * 0.14), dy2 = -Math.abs(i) * R * 0.16 - p * R * 0.3;
          poly([[bx, dy2 - ds], [bx + ds * 0.55, dy2], [bx, dy2 + ds], [bx - ds * 0.55, dy2]], pal.deep, 1, R * 0.04, R * 0.06);
          poly([[bx, dy2 - ds], [bx + ds * 0.55, dy2], [bx, dy2 + ds], [bx - ds * 0.55, dy2]], i % 2 ? pal.main : pal.light, 1);
        } }
    } else if (ef.fx === 'frost') {                                         // 빙결: 몸에 박힌 얼음 가시 (반투명)
      for (let i = -2; i <= 2; i++) { const bx = i * R * 0.36, hh = R * (1.15 - Math.abs(i) * 0.2);
        poly([[bx - R * 0.17, R * 0.6], [bx + (i * 0.06) * R, -hh], [bx + R * 0.17, R * 0.6]], pal.deep, 0.65, R * 0.05, R * 0.05);
        poly([[bx - R * 0.17, R * 0.6], [bx + (i * 0.06) * R, -hh], [bx + R * 0.17, R * 0.6]], pal.light, 0.68);
        poly([[bx - R * 0.05, R * 0.55], [bx + (i * 0.06) * R, -hh * 0.92], [bx + R * 0.06, R * 0.55]], pal.core, 0.8); }
    } else if (ef.fx === 'holy') {                                          // 신성: 십자 섬광+광선 (불투명)
      for (let i = 0; i < 8; i++) { const aa = i / 8 * Math.PI * 2 + p * 0.6;
        poly([[Math.cos(aa) * R * 0.25, Math.sin(aa) * R * 0.25],
              [Math.cos(aa + 0.16) * R * 0.45, Math.sin(aa + 0.16) * R * 0.45],
              [Math.cos(aa) * R * 1.15, Math.sin(aa) * R * 1.15],
              [Math.cos(aa - 0.16) * R * 0.45, Math.sin(aa - 0.16) * R * 0.45]], i % 2 ? pal.main : pal.light, 1); }
      ctx.globalAlpha = 1; ctx.fillStyle = pal.core;
      ctx.fillRect(-R * 0.11, -R * 0.72, R * 0.22, R * 1.44); ctx.fillRect(-R * 0.5, -R * 0.34, R, R * 0.22);
      ctx.fillStyle = pal.light; ctx.fillRect(-R * 0.05, -R * 0.72, R * 0.08, R * 1.44);
    } else if (ef.fx === 'bullet' || ef.fx === 'pellet') {                  // 탄흔: 관통탄=한 점+방사 스파크 / 산탄=펠릿 구멍 무리
      const holes = ef.fx === 'bullet' ? [[0, 0, 1]] : [[0, 0, 1], [-0.4, -0.34, 0.7], [0.36, -0.42, 0.75], [-0.3, 0.4, 0.65], [0.44, 0.3, 0.7], [0.02, -0.62, 0.55]];
      holes.forEach(([hx, hy, k]) => {
        ctx.globalAlpha = 1; ctx.fillStyle = '#14101e';
        ctx.beginPath(); ctx.ellipse(hx * R, hy * R, R * 0.17 * k, R * 0.22 * k, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = pal.light; ctx.lineWidth = 3 * dep;
        ctx.beginPath(); ctx.ellipse(hx * R, hy * R, R * 0.24 * k, R * 0.30 * k, 0, Math.PI * 0.9, Math.PI * 1.9); ctx.stroke();
        for (let i = 0; i < 4; i++) { const aa = i * 1.7 + hx * 5;
          ctx.strokeStyle = i % 2 ? pal.accent : pal.core; ctx.lineWidth = 3.2 * dep;
          ctx.beginPath(); ctx.moveTo(hx * R, hy * R);
          ctx.lineTo(hx * R + Math.cos(aa) * R * 0.62 * k * (0.5 + p), hy * R + Math.sin(aa) * R * 0.62 * k * (0.5 + p)); ctx.stroke(); } });
    } else {                                                                // 메테오/폭탄 명중: 바위 파편 vs 연기 구름
      for (let i = 0; i < 7; i++) { const aa = i / 7 * Math.PI * 2, rr = R * (0.35 + p * 0.65);
        const px2 = Math.cos(aa) * rr, py2 = Math.sin(aa) * rr * 0.7 - p * R * 0.35, sz = R * (0.30 - (i % 3) * 0.06);
        if (ef.fx === 'craterHit') {
          poly([[px2 - sz, py2 + sz * 0.6], [px2 - sz * 0.3, py2 - sz], [px2 + sz * 0.7, py2 - sz * 0.5], [px2 + sz, py2 + sz * 0.6]], '#3a2a26', 1, sz * 0.25, sz * 0.3);
          poly([[px2 - sz, py2 + sz * 0.6], [px2 - sz * 0.3, py2 - sz], [px2 + sz * 0.7, py2 - sz * 0.5], [px2 + sz, py2 + sz * 0.6]], i % 2 ? '#5a3a2c' : pal.main, 1);
        } else {
          const gr = ctx.createRadialGradient(px2 - sz * 0.3, py2 - sz * 0.35, sz * 0.1, px2, py2, sz * 1.25);
          gr.addColorStop(0, '#9a92ad'); gr.addColorStop(0.6, '#5c5470'); gr.addColorStop(1, '#332c47');
          ctx.globalAlpha = 0.96; ctx.fillStyle = gr;
          ctx.beginPath(); ctx.arc(px2, py2, sz * 1.15, 0, 7); ctx.fill();
        } }
      if (ef.fx === 'craterHit') { ctx.globalAlpha = 1; ctx.strokeStyle = pal.core; ctx.lineWidth = 4 * dep;
        ctx.beginPath(); ctx.moveTo(-R * 0.7, R * 0.55); ctx.lineTo(-R * 0.2, R * 0.25); ctx.lineTo(R * 0.25, R * 0.5); ctx.lineTo(R * 0.75, R * 0.2); ctx.stroke(); }
    }
  } else if (ef.kind === 'scar' || ef.kind === 'xscar') {
    // 그라데이션 바닥 검흔 제거됨. 난무 마무리는 작은 대검 이미지 파편만 남김
    if (ef.kind === 'xscar') {
      const R = ef.r * dep;
      ctx.translate(x, ef.y + 6); ctx.scale(ef.dir || 1, 1);
      for (let i = 0; i < 6; i++) {
        const px2 = (seeded(i * 13) - 0.5) * R * 1.5, py2 = -p * R * 0.35 - seeded(i * 7) * R * 0.2;
        drawWeapon('swordsman', px2, py2, WEAPON_LEN.swordsman * 0.62 * depRaw, seeded(i * 3) * 3 + p * 4, 0.9);
      }
    }
  } else if (ef.kind === 'swordSpin') { // 천검난무: 대검이 캐릭터 중심에서 360도 회전 (무쌍류, 3바퀴)
    const cy2 = bodyCenterY(ef.y);
    const len = WEAPON_LEN.swordsman * 1.42 * depRaw;
    ctx.translate(x, cy2);
    for (let ghost = 5; ghost >= 0; ghost--) {
      const q = clamp(p - ghost * 0.028, 0, 1);
      const ang = (ef.dir >= 0 ? 0 : Math.PI) + (ef.dir >= 0 ? 1 : -1) * q * Math.PI * 2 * 3;
      drawWeapon('swordsman', Math.cos(ang) * len * 0.14, Math.sin(ang) * len * 0.14,
        len, ang, ghost ? Math.max(0.10, 0.42 - ghost * 0.06) : 0.96);
      // 검끝 궤도에 흩뿌려지는 작은 초승달 사진 조각
      if (ghost % 2 === 0) {
        const tx2 = Math.cos(ang) * len * 1.02, ty2 = Math.sin(ang) * len * 1.02;
        drawFxImg('fx-moon', tx2, ty2, 22 * depRaw, 66 * depRaw, ang + Math.PI / 2, ghost ? 0.28 : 0.62);
      }
    }
  } else if (ef.kind === 'spearSpin') { // 회전 창격: 실제 은창이 캐릭터 중심에서 360도 휘둘러짐 (반반투명, 짧은 길이)
    const cy2 = bodyCenterY(ef.y);
    const len = WEAPON_LEN.spearman * 1.02 * depRaw;      // 기존 최대 1.25배보다 짧게, 쥔 창 크기에 가깝게
    ctx.translate(x, cy2);
    // 시작 각도는 바라보는 방향, 진행도에 따라 정확히 한 바퀴(2π) 회전. 잔상은 같은 창 이미지.
    for (let ghost = 3; ghost >= 0; ghost--) {
      const q = clamp(p - ghost * 0.055, 0, 1);
      const ang = (ef.dir >= 0 ? 0 : Math.PI) + (ef.dir >= 0 ? 1 : -1) * q * Math.PI * 2;
      // 손잡이는 캐릭터 중심 근처에 두고 창끝이 원을 그리게 한다 (궤도 공전이 아님)
      drawWeapon('spearman', Math.cos(ang) * len * 0.10, Math.sin(ang) * len * 0.10,
        len, ang, ghost ? 0.16 + (3 - ghost) * 0.08 : 0.92);
    }
  } else if (ef.kind === 'dashTrail') { // 돌진 베기: 대검 이미지 자체만 (그라데이션 리본 없음)
    const cy2 = bodyCenterY(ef.y), R = ef.r * dep;
    ctx.translate(x, cy2); ctx.scale(ef.dir || 1, 1);
    for (let ghost = 2; ghost >= 0; ghost--)
      drawWeapon('swordsman', R * (0.1 + p * 0.55) - ghost * 30 * depRaw, 0,
        WEAPON_LEN.swordsman * depRaw, 0.12 - ghost * 0.16, ghost ? 0.26 : 0.96);
  } else if (ef.kind === 'flameBurst') { // 제거됨: 화염구 지면 솟아오름 이펙트 없음
  } else if (ef.kind === 'spearStick' || ef.kind === 'crater' || ef.kind === 'smokeCrater') { // 착탄 결과 각자
    const R = ef.r * dep, a = 1 - p * 0.65;
    // 크레이터 바닥 (원근 타원, 안쪽 어둡고 테두리 밝게 = 파인 입체감)
    ctx.globalAlpha = a * 0.9; ctx.fillStyle = ef.kind === 'crater' ? '#2a140e' : '#171126';
    ctx.beginPath(); ctx.ellipse(x, ef.y + 6, R * 0.85, R * 0.30, 0, 0, 7); ctx.fill();
    ctx.globalAlpha = a; ctx.strokeStyle = ef.kind === 'crater' ? pal.main : '#6b5f7d'; ctx.lineWidth = 6 * dep;
    ctx.beginPath(); ctx.ellipse(x, ef.y + 6, R * 0.85, R * 0.30, 0, Math.PI * 0.05, Math.PI * 0.95); ctx.stroke();
    if (ef.kind === 'spearStick') {       // 땅에 박혀 흔들리는 실제 은창 이미지 + 방사 균열
      const wob = Math.sin(p * 22) * (1 - p) * 0.16, dir = ef.dir || 1;
      const stickLen = WEAPON_LEN.spearman * 0.98 * depRaw;
      const tipAng = Math.atan2(stickLen * 0.5, dir * stickLen * 0.3) + wob * dir;
      drawWeapon('spearman', x - Math.cos(tipAng) * stickLen * 0.5, ef.y + 6 - Math.sin(tipAng) * stickLen * 0.5,
        stickLen, tipAng, 0.92);
    } else if (ef.kind === 'crater') {    // 메테오: 용암 균열+바위 테두리
      ctx.globalAlpha = 1; ctx.strokeStyle = pal.core; ctx.lineWidth = 4.5 * dep; ctx.lineCap = 'round';
      for (let i = 0; i < 5; i++) { const aa = i / 5 * Math.PI * 2 + 0.5;
        ctx.beginPath(); ctx.moveTo(x, ef.y + 6);
        ctx.lineTo(x + Math.cos(aa) * R * 0.45, ef.y + 6 + Math.sin(aa) * R * 0.17);
        ctx.lineTo(x + Math.cos(aa + 0.35) * R * 0.88, ef.y + 6 + Math.sin(aa + 0.35) * R * 0.32); ctx.stroke(); }
      for (let i = 0; i < 8; i++) { const aa = i / 8 * Math.PI * 2, px2 = x + Math.cos(aa) * R * 0.88, py2 = ef.y + 6 + Math.sin(aa) * R * 0.31, sz = R * (0.16 + (i % 3) * 0.05);
        ctx.globalAlpha = 1; ctx.fillStyle = '#3a2a26';
        ctx.beginPath(); ctx.moveTo(px2 - sz, py2 + sz * 0.5); ctx.lineTo(px2 - sz * 0.3, py2 - sz); ctx.lineTo(px2 + sz * 0.7, py2 - sz * 0.5); ctx.lineTo(px2 + sz, py2 + sz * 0.5); ctx.closePath(); ctx.fill();
        ctx.fillStyle = i % 2 ? '#5a3a2c' : pal.main;
        ctx.beginPath(); ctx.moveTo(px2 - sz * 0.7, py2 + sz * 0.3); ctx.lineTo(px2 - sz * 0.2, py2 - sz * 0.75); ctx.lineTo(px2 + sz * 0.45, py2 - sz * 0.3); ctx.lineTo(px2 + sz * 0.6, py2 + sz * 0.3); ctx.closePath(); ctx.fill(); }
    } else {                              // 폭탄: 연기 구름이 피어오름+파편
      for (let i = 0; i < 7; i++) { const px2 = x + (seeded(i * 11) - 0.5) * R * 1.25;
        const py2 = ef.y - p * R * (0.55 + seeded(i * 5) * 0.6), sz = R * (0.30 + seeded(i * 3) * 0.22) * (0.6 + p * 0.7);
        const gr = ctx.createRadialGradient(px2 - sz * 0.3, py2 - sz * 0.35, sz * 0.1, px2, py2, sz * 1.3);
        gr.addColorStop(0, '#a89cbd'); gr.addColorStop(0.6, '#665c7d'); gr.addColorStop(1, '#38304d');
        ctx.globalAlpha = 0.96 - p * 0.25; ctx.fillStyle = gr;
        ctx.beginPath(); ctx.arc(px2, py2, sz, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1; ctx.fillStyle = pal.accent;
      for (let i = 0; i < 6; i++) { const aa = seeded(i * 17) * Math.PI * 2, rr = R * (0.4 + p * 0.75);
        ctx.save(); ctx.translate(x + Math.cos(aa) * rr, ef.y - Math.abs(Math.sin(aa)) * R * 0.55 * p);
        ctx.rotate(aa + p * 6); ctx.fillRect(-7 * dep, -2.5 * dep, 14 * dep, 5 * dep); ctx.restore(); }
    }
  } else if (ef.kind === 'weaponPose') { // 일반공격: 실제 무기 이미지를 쥔 크기와 동일하게 고정 (커지지 않음)
    ctx.translate(x, ef.y); ctx.scale(ef.dir || 1, 1);
    const swing = Math.sin(Math.min(1, p * 1.3) * Math.PI);
    const jobId = ef.fx || 'swordsman';
    const len = WEAPON_LEN[jobId] * depRaw;
    if (jobId === 'mage') drawWeapon(jobId, 26 * depRaw, 34 * depRaw, len, -Math.PI / 2 + swing * 0.55, 1);
    else if (jobId === 'healer') drawWeapon(jobId, 26 * depRaw, 40 * depRaw, len, -Math.PI / 2 + swing * 0.45, 1);
    else if (jobId === 'gunner') drawWeapon(jobId, -10 * depRaw, -6 * depRaw, len, -0.05 - swing * 0.13, 1);
    else if (jobId === 'spearman') drawWeapon(jobId, -52 * depRaw, 0, len, swing * 0.2, 1);
    else drawWeapon(jobId, -24 * depRaw, 0, len, -1.1 + swing * 1.9, 1);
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
  invFrom = from || (G.screen === 'lobby' ? 'lobby' : 'game');
  if (invFrom === 'game' && !G.player) return;
  G.paused = true; invSel = -1; bulkArm = false; invMsg = '';
  show('screen-inv');
  if (invFrom === 'game') $('hud').classList.remove('hidden');
  renderInventory();
}
function closeInventory() {
  G.paused = false;
  if (invFrom === 'lobby') { G.screen = 'lobby'; show('screen-lobby'); updateLobbyTop(); buildPartySlots(); }
  else { show(null); $('hud').classList.remove('hidden'); updateHud(); }
}
function renderInventory() {
  const ch = curChar(), st = calcStats(G.job, ch);
  $('inv-cap').textContent = `(${ch.inventory.length}/${invCap()})`;
  const cv = $('inv-portrait'), g = cv.getContext('2d');
  g.clearRect(0, 0, 144, 180);
  const pim = hqImg('hero-' + G.job.id);
  if (pim) { // 원본 비율 그대로 (늘어짐/관절 쪼개짐 없이 contain)
    const sc = Math.min(132 / pim.naturalWidth, 168 / pim.naturalHeight);
    const dw = pim.naturalWidth * sc, dh = pim.naturalHeight * sc;
    g.drawImage(pim, (144 - dw) / 2, 176 - dh, dw, dh);
  } else drawRig3D(g, 'hero-' + G.job.id, 72, 176, 168, idlePose3D(1), { colors: charColors(G.job.id) });
  $('inv-stats').innerHTML =
    `${displayName()} · ${G.job.name} Lv.${ch.level}<br>` +
    `최대 HP <b>${fmt(st.maxHp)}</b><br>최대 MP <b>${fmt(st.maxMp)}</b><br>` +
    `공격력 <b>${st.atk}</b><br>방어력 <b>${st.def}</b><br>치명타 <b>${st.crit}%</b><br>골드 <b>🪙 ${fmt(ch.gold)}</b><br>보석 <b>💎 ${fmt(save.gems)}</b>`;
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
      cell.title = `${RARITIES[it.rarity]} ${it.name}`;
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
      const d = (it.stats[k] || 0) - (cur.stats[k] || 0);
      return d ? `<span style="color:${d > 0 ? '#8fe38f' : '#ff8a7a'}">${{ atk: '공격', hp: 'HP', def: '방어', crit: '치명' }[k]} ${d > 0 ? '+' : ''}${d}</span>` : '';
    }).filter(Boolean).join(' · ');
  }
  detail.innerHTML = `<canvas id="detail-thumb" width="52" height="52"></canvas><b class="r${it.rarity}">[${RARITIES[it.rarity]}] ${it.name}</b> <small>(${ITEM_SLOTS[it.slot].name})</small><br>${itemStatText(it)}${diff}` +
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
function itemScore(it) { const s = it.stats || {}; return (s.atk || 0) * 12 + (s.hp || 0) + (s.def || 0) * 18 + (s.crit || 0) * 10; }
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
    const best = cands.reduce((a, b) => itemScore(b) > itemScore(a) ? b : a);
    const cur = ch.equip[slot];
    if (cur && itemScore(cur) >= itemScore(best)) return;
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
function sellPrice(it) { return Math.round((12 + it.tier * 7) * BALANCE.rarityMult[it.rarity] * (it.count || 1)); }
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
   스탯 변화를 숫자로 보여준다(과금 효과 체감). 실결제는 미연동(테스트 결제). */
const GACHA_COST = { 1: 30, 10: 270 };
const GACHA_WEIGHTS = [20, 35, 28, 13, 4];   // 일반/고급/희귀/영웅/전설 %
const GEM_PACKS = [
  { gems: 100, price: '₩1,100', tag: '' },
  { gems: 550, price: '₩5,500', tag: '+10% 보너스' },
  { gems: 1200, price: '₩11,000', tag: '인기' },
  { gems: 3000, price: '₩27,000', tag: '최대 혜택' },
];
let shopFrom = 'lobby', shopMsg = '', lastGacha = [];
function shopChar() { return G.job ? charSave(G.job.id) : null; }
function openShop(from) {
  if (!G.job) return;
  shopFrom = from || (G.screen === 'lobby' ? 'lobby' : 'game');
  if (shopFrom === 'game') G.paused = true;
  show('screen-shop');
  if (shopFrom === 'game') $('hud').classList.remove('hidden');
  renderShop();
}
function closeShop() {
  if (shopFrom === 'lobby') { G.screen = 'lobby'; show('screen-lobby'); updateLobbyTop(); buildPartySlots(); }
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
  shopMsg = `🎰 ${n}회 뽑기 완료! 최고 등급 [${RARITIES[best]}] — 아래에서 바로 장착할 수 있어요.`;
  AudioSys.sfx(best >= 3 ? 'levelup' : 'pickup');
  persist(); renderShop(); updateLobbyTop(); if (G.player) updateHud();
}
function renderShop() {
  const ch = shopChar(); if (!ch) return;
  $('shop-gems').textContent = `💎 ${fmt(save.gems)}`;
  $('shop-gold').textContent = `🪙 ${fmt(ch.gold)}`;
  $('shop-msg').textContent = shopMsg;
  $('gacha-rates').textContent =
    `확률 ${RARITIES.map((r, i) => `${r} ${GACHA_WEIGHTS[i]}%`).join(' · ')} · 30회 천장 전설 보장 (현재 ${save.gachaPity}/30) · 가방 ${ch.inventory.length}/${invCap()}`;
  $('btn-gacha-1').disabled = save.gems < GACHA_COST[1];
  $('btn-gacha-10').disabled = save.gems < GACHA_COST[10];
  // 뽑기 결과: 썸네일 + 스탯 + 현재 장착 대비 + 바로 장착
  const res = $('gacha-result');
  if (lastGacha.length) {
    res.classList.remove('hidden'); res.innerHTML = '';
    lastGacha.forEach(it => {
      const equipped = ch.equip[it.slot] === it;
      const inBag = ch.inventory.includes(it);
      const cur = ch.equip[it.slot];
      const diff = equipped ? '장착 중' : cur ? `현재 대비 점수 ${itemScore(it) - itemScore(cur) >= 0 ? '+' : ''}${itemScore(it) - itemScore(cur)}` : '빈 슬롯';
      const card = document.createElement('div');
      card.className = 'gacha-card r-bg' + it.rarity;
      card.innerHTML = `<canvas width="52" height="52"></canvas><b class="r${it.rarity}">[${RARITIES[it.rarity]}] ${it.name}</b>` +
        `<small>${ITEM_SLOTS[it.slot].name} · ${itemStatText(it)}</small><small class="gacha-diff">${diff}</small>`;
      card.querySelector('canvas').getContext('2d').drawImage(itemThumb(it), 0, 0, 52, 52);
      const b = document.createElement('button');
      b.className = 'gold-btn gacha-equip';
      b.textContent = equipped ? '✔ 장착 중' : '바로 장착';
      b.disabled = equipped || !inBag;
      b.onclick = () => { if (equipItem(ch, it)) { shopMsg = `✔ ${it.name} 장착 완료! 스탯이 올랐는지 가방에서 확인하세요.`; renderShop(); updateLobbyTop(); } };
      card.appendChild(b); res.appendChild(card);
    });
  } else res.classList.add('hidden');
  // 보석 충전 (테스트 결제)
  const gp = $('gem-packs'); gp.innerHTML = '';
  GEM_PACKS.forEach(pack => {
    const b = document.createElement('button'); b.className = 'shop-card';
    b.innerHTML = `<span class="shop-ico">💎</span><b>보석 ${fmt(pack.gems)}개</b>` +
      (pack.tag ? `<small class="shop-tag">${pack.tag}</small>` : '<small>&nbsp;</small>') +
      `<span class="shop-price">${pack.price}</span>`;
    b.onclick = () => { save.gems += pack.gems; shopMsg = `💎 보석 ${fmt(pack.gems)}개 충전 완료 (테스트 결제 · 실결제 아님). 잔액 💎 ${fmt(save.gems)}`;
      AudioSys.sfx('pickup'); persist(); renderShop(); updateLobbyTop(); if (G.player) updateHud(); };
    gp.appendChild(b);
  });
  // 패키지 · 편의
  const items = [
    { ico: '🎁', name: '초보자 패키지', desc: '💎300 + 포션 5개 + 영웅 장비 1개', price: '₩3,300', once: save.starterPack,
      buy() { save.starterPack = true; save.gems += 300;
        for (let i = 0; i < 5; i++) addToInventory(makePotion(), ch);
        const it = makeItem(gachaTier(), { rarity: 3 }); it.gacha = true;
        if (!addToInventory(it, ch)) { save.gems += 30; return '가방이 가득 차 영웅 장비 대신 보석 30개로 바꿔 드렸어요.'; }
        lastGacha = [it]; return `초보자 패키지 지급 완료! 영웅 장비 [${it.name}]는 위에서 바로 장착하세요.`; } },
    { ico: '🎒', name: '가방 확장 +20칸', desc: `현재 ${invCap()}칸 → ${Math.min(100, invCap() + 20)}칸 (최대 100칸)`, price: '💎 100', disabled: invCap() >= 100 || save.gems < 100,
      buy() { save.gems -= 100; save.invCap = Math.min(100, invCap() + 20); return `🎒 가방이 ${invCap()}칸으로 확장됐어요!`; } },
    { ico: '🪙', name: '골드 주머니', desc: '골드 +5,000 (판매·강화 자금)', price: '💎 50', disabled: save.gems < 50,
      buy() { save.gems -= 50; ch.gold += 5000; return '🪙 골드 5,000개를 받았어요!'; } },
    { ico: '🧪', name: '포션 5개', desc: '전투 중 HP 40% 회복', price: '🪙 300', disabled: ch.gold < 300,
      buy() { ch.gold -= 300; for (let i = 0; i < 5; i++) addToInventory(makePotion(), ch); return '🧪 포션 5개를 가방에 넣었어요!'; } },
  ];
  const si = $('shop-items'); si.innerHTML = '';
  items.forEach(it => {
    const b = document.createElement('button'); b.className = 'shop-card wide';
    b.disabled = !!it.disabled || !!it.once;
    b.innerHTML = `<span class="shop-ico">${it.ico}</span><b>${it.name}</b><small>${it.desc}</small>` +
      `<span class="shop-price">${it.once ? '구매 완료' : it.price}</span>`;
    b.onclick = () => { shopMsg = it.buy(); AudioSys.sfx('pickup'); persist(); renderShop(); updateLobbyTop(); if (G.player) updateHud(); };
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
  AudioSys.sfx('levelup'); AudioSys.startBgm(DUNGEONS[G.dungeonTab].bgm);
  toast('💎 부활했습니다! (보석 30개 사용)'); updateHud();
}

/* ================= 파티 네트워크 (SSE + POST) ================= */
const Net = {
  available: location.protocol.startsWith('http'),
  async post(path, body) {
    const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || ('서버 오류 ' + res.status));
    return data;
  },
};
function myInfo() { return { name: displayName(), job: G.job.id, level: charSave(G.job.id).level, colors: charSave(G.job.id).colors }; }
async function createRoom() {
  if (!Net.available) { $('room-info').innerHTML = '⚠ 정적 파일 모드에서는 파티를 쓸 수 없어요. <b>node server.js</b>로 실행하세요. 혼자 플레이는 가능합니다.'; return; }
  try {
    syncNameFromInput();
    const r = await Net.post('/api/rooms', myInfo());
    joinRoomStream(r.roomId, r.playerId, true);
    $('room-info').innerHTML = `방 코드 <b>${r.roomId}</b> — 친구에게 알려주세요! (최대 4인)`;
  } catch (e) { $('room-info').textContent = '⚠ ' + e.message; }
}
async function joinRoom() {
  if (!Net.available) { $('room-info').innerHTML = '⚠ 정적 파일 모드에서는 파티를 쓸 수 없어요. <b>node server.js</b>로 실행하세요.'; return; }
  const code = $('input-room-code').value.trim().toUpperCase();
  if (!code) { toast('방 코드를 입력하세요'); return; }
  try {
    syncNameFromInput();
    const r = await Net.post(`/api/rooms/${code}/join`, myInfo());
    joinRoomStream(code, r.playerId, false);
    $('room-info').innerHTML = `방 <b>${code}</b>에 입장했어요. 방장이 시작하면 함께 출발합니다!`;
  } catch (e) { $('room-info').textContent = '⚠ ' + e.message; }
}
function joinRoomStream(roomId, playerId, host) {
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
      startGame(msg.stageIdx);
    }
  };
  es.onerror = () => { /* EventSource 자동 재연결 */ };
}
function onRemoteAction(msg) {
  const r = G.remote.get(msg.id);
  const a = msg.action;
  if (a.type === 'start' && !G.party.host) { toast('파티장이 게임을 시작합니다!'); startGame(a.stageIdx); return; }
  if (a.type === 'attack' || a.type === 'skill') {
    const job = JOBS.find(j => j.id === (r && r.job)) || JOBS[0];
    G.effects.push({ kind: 'slash', fx: job.id, x: a.x + a.dir * 60, y: a.y - 46, dir: a.dir, t: 0, life: 0.2,
      color: job.palette.R, r: a.type === 'skill' ? 110 : 70, big: a.type === 'skill' });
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
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  AudioSys.init();
  if (KEYMAP[e.code]) { const side = KEYMAP[e.code];
    if ((side === 'left' || side === 'right') && !e.repeat && !G.keys[side]) doubleTapDash(side);
    G.keys[side] = true; e.preventDefault(); }
  else if (e.code === 'KeyJ' || e.code === 'KeyZ') { G.atkHeld = true; basicAttack(); }
  else if (e.code === 'KeyK' || e.code === 'Digit1') useSkill(0);
  else if (e.code === 'KeyL' || e.code === 'Digit2') useSkill(1);
  else if (e.code === 'Semicolon' || e.code === 'Digit3') useSkill(2);
  else if (e.code === 'Space') { e.preventDefault(); doDash(); }
  else if (e.code === 'KeyQ') usePotion();
  else if (e.code === 'KeyI' || e.code === 'Escape') {
    if (!$('screen-shop').classList.contains('hidden')) closeShop();
    else if (!$('screen-inv').classList.contains('hidden')) closeInventory();
    else if (G.screen === 'game') openInventory('game');
    else if (G.screen === 'lobby') openInventory('lobby'); }
  else if ((e.code === 'Enter' || e.code === 'Space') && G.screen === 'title') enterFromTitle();
});
addEventListener('keyup', e => {
  if (KEYMAP[e.code]) G.keys[KEYMAP[e.code]] = false;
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
    if (len > MAX) { dx = dx / len * MAX; dy = dy / len * MAX; }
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

/* ================= UI 버튼 연결 ================= */
function enterFromTitle() {
  AudioSys.init(); AudioSys.sfx('clear');
  G.screen = 'job'; buildJobCards(); show('screen-job');
  AudioSys.startBgm(DUNGEONS[0].bgm);
  // 전체화면 + 가로 고정 시도 (지원 기기에서만)
  const el = document.documentElement;
  if (el.requestFullscreen && matchMedia('(pointer: coarse)').matches) {
    el.requestFullscreen().then(() => {
      if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
    }).catch(() => {});
  }
}
$('screen-title').addEventListener('pointerdown', enterFromTitle);
$('btn-back-job').onclick = () => { G.screen = 'job'; buildJobCards(); show('screen-job'); };
$('input-name').addEventListener('input', () => { save.name = $('input-name').value.trim(); persist(); updateLobbyTop(); buildPartySlots(); });
$('btn-create-room').onclick = () => { AudioSys.init(); createRoom(); };
$('btn-join-room').onclick = () => { AudioSys.init(); joinRoom(); };
$('btn-unlock-all').onclick = () => { save.unlocked = 39; persist(); buildDungeonTabs(); buildStageCards(); toast('🔓 전체 스테이지 해금 (테스트용)'); };
function beginSoloOrParty(party) {
  AudioSys.init();
  syncNameFromInput();
  if (party && G.party.roomId) sendPartyAction({ type: 'start', stageIdx: G.stageIdx });
  startGame(G.stageIdx);
}
$('btn-start-solo').onclick = () => beginSoloOrParty(false);
$('btn-start-party').onclick = () => beginSoloOrParty(true);
$('btn-inv').onclick = () => $('screen-inv').classList.contains('hidden') ? openInventory('game') : closeInventory();
$('btn-lobby-inv').onclick = () => { AudioSys.init(); openInventory('lobby'); };
$('btn-lobby-shop').onclick = () => { AudioSys.init(); openShop('lobby'); };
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
  if (!AudioSys.muted && G.screen === 'game') AudioSys.startBgm(DUNGEONS[G.dungeonTab].bgm);
};
$('btn-full').onclick = () => {
  const el = document.documentElement;
  if (document.fullscreenElement) document.exitFullscreen();
  else if (el.requestFullscreen) el.requestFullscreen().then(() => {
    if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
  }).catch(() => {});
};
$('btn-exit').onclick = () => { AudioSys.stopBgm(); gotoLobby(); };
$('btn-result-lobby').onclick = gotoLobby;
$('btn-result-next').onclick = () => startGame(Math.min(39, G.stageIdx + 1));
$('btn-dead-lobby').onclick = gotoLobby;
$('btn-dead-retry').onclick = () => startGame(G.stageIdx);
document.addEventListener('pointerdown', () => AudioSys.init(), { once: true });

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
requestAnimationFrame(loop);

/* ============================================================
   던전 액션 — 데이터 주도 설정 (config.js)
   직업 / 던전 / 밸런스를 추가·수정하려면 이 파일만 고치면 됩니다.
   브라우저(index.html)와 Node(밸런스 검증) 양쪽에서 읽을 수 있습니다.
   ============================================================ */
'use strict';

/* ---------- 밸런스 곡선 ----------
   s = 전체 스테이지 인덱스 0..39 (던전 d=0..7, 하위 k=0..4, s=d*5+k)
   설계 목표:
   - 권장 레벨을 따라가면 일반 몬스터 1마리 처치 1~2.5초, 스테이지 2~3분
   - 보스전 25~45초, 피격 1회 = 최대 HP의 3~8%
   - 스테이지 1회 클리어(처치+보상)로 권장 레벨 기준 약 0.9레벨 상승
--------------------------------------------------------------- */
const BALANCE = {
  maxLevel: 40,
  expNeed: lv => Math.round(140 + lv * 70 + lv * lv * 7),          // 레벨업 필요 경험치
  recLevel: s => Math.min(40, 1 + Math.floor(s * 0.9)),            // 스테이지 권장 레벨
  enemyHp: s => Math.round(55 + s * 22 + s * s * 0.95),            // 일반 몬스터 기준 HP
  enemyAtk: s => Math.round(7 + s * 2.0 + s * s * 0.06),          // 일반 몬스터 기준 공격력
  enemyExp: s => Math.round(10 + s * 2.6 + s * s * 0.13),          // 몬스터 1마리 경험치
  enemyGold: s => Math.round(4 + s * 1.8),
  clearExp: s => Math.round(65 + s * 27),                           // 클리어 보상 경험치
  clearGold: s => Math.round(60 + s * 22),
  bossHpMult: 15, bossAtkMult: 1.8, bossExpMult: 12,
  subMult: [0.85, 0.95, 1.05, 1.12, 1.18],                         // 하위 스테이지 난이도 배율(5번째 보스전 잡몹 포함, 보스는 별도 배율)
  mobCount: k => [26, 32, 38, 44, 16][k],                           // 하위 스테이지별 몬스터 수(길이 2배: 구간·몬스터 2배, 보스전은 잡몹)
  dropChance: 0.14, potionChance: 0.07,
  // 등급 확률: s=0 → s=39 로 선형 보간 [일반,고급,희귀,영웅,전설]
  rarityWeights: s => {
    const a = [55, 28, 12, 4, 1], b = [24, 32, 26, 13, 5], t = s / 39;
    return a.map((v, i) => v + (b[i] - v) * t);
  },
  rarityMult: [1, 1.45, 2.05, 2.9, 4.0],  // 등급마다 주스탯이 확실히 벌어짐
  itemWeaponAtk: (s, r) => Math.round((6 + s * 3.2) * BALANCE.rarityMult[r]),
  itemArmorHp: (s, r) => Math.round((30 + s * 13) * BALANCE.rarityMult[r]),
  itemArmorDef: (s, r) => Math.round((1 + s * 0.55) * BALANCE.rarityMult[r]),
  itemAccAtk: (s, r) => Math.round((2 + s * 1.1) * BALANCE.rarityMult[r]),
};

/* ---------- 직업 (추가하려면 항목 하나 + 스프라이트 팔레트만 추가) ----------
   skill.type: melee / thrust(다단 찌르기) / barrage(다단 난무) / projectile / aoe /
               rain / heal / buff / dash — fx: 스킬 이름에 맞는 전용 연출 키
------------------------------------------------------------------------------- */
const JOBS = [
  { id:'swordsman', name:'검사', role:'근접 · 균형형', weapon:'sword', ranged:false,
    hp:360, mp:120, atk:30, def:6, speed:238, atkRange:78, atkRate:0.5,   // 검: 짧은 리치, 베기 프레임이 보이게 느린 연타(데미지 배율로 DPS 보전)
    growth:{hp:42, mp:9, atk:4.6, def:0.55},
    palette:{H:'#24365e',S:'#f2c79b',E:'#1a1a2e',A:'#33549e',G:'#ffd76a',P:'#26304d',B:'#4a3220',R:'#d92b3a'},
    desc:'대검 콤보로 전방을 쓸어버리는 근접 딜러. <b>월광검</b>으로 넓게 베고 <b>돌진 베기</b>로 파고듭니다.',
    skills:[
      {name:'월광검', icon:'🌙', type:'melee', fx:'moon', mult:2.6, range:270, mp:18, cd:5, color:'#38b6ff', sfx:'slashBig'},
      {name:'돌진 베기', icon:'💨', type:'dash', fx:'dashslash', mult:2.2, mp:14, cd:6, color:'#ffd76a', sfx:'dash'},
      {name:'천검난무', icon:'⚔', type:'barrage', fx:'swordstorm', hits:14, mult:5.2, radius:380, mp:45, cd:18, color:'#4db8ff', sfx:'ult'},
    ]},
  { id:'spearman', name:'창술사', role:'근접 · 긴 리치', weapon:'spear', ranged:false,
    hp:330, mp:130, atk:28, def:5, speed:252, atkRange:152, atkRate:0.38,  // 창: 긴 리치, 찌르기만
    growth:{hp:38, mp:10, atk:4.4, def:0.5},
    palette:{H:'#c9d4e8',S:'#f6d3ae',E:'#1a1a2e',A:'#1f7a72',G:'#ffd76a',P:'#2c3e50',B:'#3a2a1c',R:'#7ae0d9'},
    desc:'긴 창으로 안전거리에서 찌르는 창술사. <b>연속 찌르기</b>와 하늘에서 떨어지는 <b>창의 비</b>가 특기입니다.',
    skills:[
      {name:'연속 찌르기', icon:'🔱', type:'thrust', fx:'thrust', hits:6, mult:3.0, range:300, mp:18, cd:5, color:'#1fc8bc', sfx:'thrust'},
      {name:'회전 창격', icon:'🌀', type:'aoe', fx:'vortex', mult:2.4, radius:270, mp:20, cd:8, color:'#1fd8c0', sfx:'spin'},
      {name:'창의 비', icon:'☄', type:'rain', fx:'spear', mult:4.6, count:20, mp:48, cd:18, color:'#1fc8bc', sfx:'rain'},
    ]},
  { id:'mage', name:'마법사', role:'원거리 · 광역 마법', weapon:'staff', ranged:true,
    hp:270, mp:220, atk:34, def:3, speed:228, atkRange:430, atkRate:0.46,
    growth:{hp:31, mp:16, atk:5.0, def:0.35},
    palette:{H:'#7a3ad9',S:'#f6d3ae',E:'#2a1052',A:'#5b2ea6',G:'#ffb84d',P:'#3c1f6e',B:'#2c1c4d',R:'#ff7a3c'},
    desc:'화염구와 메테오로 화면을 지우는 광역 마법사. 체력은 낮지만 화력은 최강입니다.',
    skills:[
      {name:'화염구', icon:'🔥', type:'projectile', fx:'fireball', mult:2.8, count:1, pierce:true, mp:20, cd:4, color:'#ff8a3c', sfx:'fire'},
      {name:'빙결 폭발', icon:'❄', type:'aoe', fx:'ice', mult:2.6, radius:310, slow:0.45, mp:26, cd:9, color:'#4dc4ff', sfx:'ice'},
      {name:'메테오', icon:'☄', type:'rain', fx:'meteor', mult:5.6, count:18, mp:60, cd:20, color:'#ff6a3c', sfx:'meteor'},
    ]},
  { id:'healer', name:'힐러', role:'지원 · 회복', weapon:'mace', ranged:true,
    hp:300, mp:240, atk:25, def:4, speed:232, atkRange:380, atkRate:0.44,
    growth:{hp:35, mp:17, atk:3.9, def:0.45},
    palette:{H:'#f2d06b',S:'#fbe0bd',E:'#4d3510',A:'#f3ead8',G:'#ffd76a',P:'#d9c9a8',B:'#8a6a3a',R:'#ff9ab8'},
    desc:'파티의 생명줄. <b>치유의 빛</b>으로 자신과 파티원을 회복하고 <b>축복</b>으로 공격력을 올립니다.',
    skills:[
      {name:'치유의 빛', icon:'✚', type:'heal', fx:'heal', mult:3.2, mp:30, cd:8, color:'#3fd95e', sfx:'heal'},
      {name:'축복', icon:'✨', type:'buff', fx:'bless', buffAtk:0.35, buffSpeed:0.15, dur:12, mp:25, cd:16, color:'#ffd94d', sfx:'buff'},
      {name:'신성 폭발', icon:'☀', type:'aoe', fx:'holy', mult:4.4, radius:350, healSelf:0.25, mp:55, cd:18, color:'#ffc93c', sfx:'holy'},
    ]},
  { id:'gunner', name:'거너', role:'원거리 · 연사', weapon:'gun', ranged:true,
    hp:310, mp:150, atk:27, def:4, speed:258, atkRange:470, atkRate:0.24,
    growth:{hp:36, mp:11, atk:4.3, def:0.45},
    palette:{H:'#d94f2b',S:'#f2c79b',E:'#1a1a2e',A:'#3f6e46',G:'#c9a86a',P:'#4d3a26',B:'#33241a',R:'#ffd76a'},
    desc:'빠른 연사와 관통탄으로 적을 녹이는 거너. <b>집중 사격</b>과 <b>융단 폭격</b>으로 전장을 뒤집습니다.',
    skills:[
      {name:'관통탄', icon:'🎯', type:'projectile', fx:'pierce', mult:2.4, count:1, pierce:true, mp:16, cd:4, color:'#ffd76a', sfx:'shot'},
      {name:'산탄 사격', icon:'💥', type:'projectile', fx:'shotgun', mult:1.5, count:5, spread:true, mp:24, cd:7, color:'#ffb84d', sfx:'shotgun'},
      {name:'융단 폭격', icon:'🚀', type:'rain', fx:'bomb', mult:5.0, count:24, mp:55, cd:19, color:'#ff9a5c', sfx:'bomb'},
    ]},
];

/* ---------- 몬스터 원형 (던전마다 이름·색만 바꿔 재사용) ---------- */
const ENEMY_TYPES = {
  slime:   { sprite:'slime',   hp:0.8, atk:0.7, speed:62,  scale:1.0, exp:0.9 },
  goblin:  { sprite:'goblin',  hp:1.0, atk:1.0, speed:96,  scale:1.0, exp:1.0 },
  wolf:    { sprite:'wolf',    hp:0.9, atk:1.1, speed:148, scale:1.0, exp:1.05 },
  bat:     { sprite:'bat',     hp:0.65,atk:0.9, speed:132, scale:0.95,exp:0.95, fly:true },
  skeleton:{ sprite:'skeleton',hp:1.15,atk:1.1, speed:80,  scale:1.05,exp:1.15 },
  cultist: { sprite:'cultist', hp:0.85,atk:1.25,speed:74,  scale:1.0, exp:1.2, ranged:true },
  brute:   { sprite:'brute',   hp:2.3, atk:1.5, speed:58,  scale:1.35,exp:1.8 },
  boss:    { sprite:'brute',   hp:1.0, atk:1.0, speed:72,  scale:2.05,exp:1.0, boss:true },
  /* 월드 시그니처 몬스터 (월드마다 전용 스프라이트) */
  treant:      { sprite:'treant',      hp:1.9, atk:1.3, speed:52,  scale:1.3, exp:1.7 },
  crystalgolem:{ sprite:'crystalgolem',hp:2.1, atk:1.4, speed:50,  scale:1.3, exp:1.8 },
  magmaimp:    { sprite:'magmaimp',    hp:1.0, atk:1.45,speed:118, scale:1.0, exp:1.35 },
  yeti:        { sprite:'yeti',        hp:2.0, atk:1.5, speed:66,  scale:1.35,exp:1.8 },
  mummy:       { sprite:'mummy',       hp:1.5, atk:1.3, speed:62,  scale:1.1, exp:1.5, ranged:true },
  octopus:     { sprite:'octopus',     hp:1.6, atk:1.35,speed:72,  scale:1.2, exp:1.6, ranged:true },
  harpy:       { sprite:'harpy',       hp:0.95,atk:1.4, speed:150, scale:1.05,exp:1.45, fly:true },
  demonimp:    { sprite:'demonimp',    hp:1.1, atk:1.55,speed:132, scale:1.05,exp:1.55, fly:true },
  /* 물리 면역: 기본 물리공격은 통하지 않고 스킬/마법 데미지만 받는다. 처치 시 버프 아이템 확정 드롭 */
  wraith:      { sprite:'cultist',     hp:0.9, atk:1.1, speed:78,  scale:1.05,exp:1.3, ranged:true, physImmune:true },
};

/* ---------- 던전 8종 ----------
   theme: 배경 그리기 방식 / bgm: 템포·음계 루트·파형·멜로디 패턴
   monsters: [원형, 이름, 색] / boss: 이름·색 / itemPrefix: 드롭 아이템 이름 접두사
------------------------------------------------------------------ */
const DUNGEONS = [
  { id:'forest', name:'어둠의 숲', icon:'🌲', theme:'forest',
    sky:['#141033','#241a52','#3a2a72'], far:'#1d1547', mid:'#2a1f5e', ground:'#2e2a4a', groundAlt:'#38335c', accent:'#8fe38f', glow:'#ffe98a',
    bgm:{ tempo:84, root:50, wave:'triangle', mode:[0,2,3,5,7,8,10], seed:3, mood:'dark' },
    monsters:[['slime','숲 슬라임','#5cc95c'],['goblin','숲 고블린','#6aa84f'],['wolf','그림자 늑대','#4a4a6e'],['brute','고블린 투사','#55803c'],['treant','고목 트렌트','#3f9e4d']],
    boss:{ name:'고블린 대장 그루크', color:'#7ab84f' }, itemPrefix:'숲의',
    desc:'달빛조차 닿지 않는 숲. 고블린 무리가 길목을 지키고 있다.' },
  { id:'cave', name:'수정 동굴', icon:'💎', theme:'cave',
    sky:['#0a0d24','#141a3d','#1f2a5e'], far:'#101736', mid:'#1a2450', ground:'#232a4d', groundAlt:'#2c3560', accent:'#7ae0ff', glow:'#b8f2ff',
    bgm:{ tempo:72, root:46, wave:'sine', mode:[0,2,3,5,7,9,10], seed:7, mood:'mystic' },
    monsters:[['bat','동굴 박쥐','#6a5acd'],['slime','수정 슬라임','#5cb8d9'],['skeleton','광부 해골','#d9d9c9'],['cultist','수정 술사','#4a7ad9'],['crystalgolem','수정 골렘','#38b6e8']],
    boss:{ name:'수정 골렘 카르자', color:'#5cb8d9' }, itemPrefix:'수정의',
    desc:'벽마다 빛나는 수정이 박힌 동굴. 박쥐 떼와 되살아난 광부들이 배회한다.' },
  { id:'volcano', name:'용암 화산', icon:'🌋', theme:'volcano',
    sky:['#2a0d12','#4d1420','#7a2418'], far:'#3d1016', mid:'#571c1c', ground:'#3d2426', groundAlt:'#4d2e2c', accent:'#ff8a3c', glow:'#ffb84d',
    bgm:{ tempo:96, root:43, wave:'sawtooth', mode:[0,1,3,5,7,8,10], seed:11, mood:'epic' },
    monsters:[['slime','용암 슬라임','#e85c2b'],['goblin','화염 고블린','#c95c3c'],['bat','불꽃 박쥐','#e88a3c'],['brute','용암 거인','#a83c26'],['magmaimp','마그마 임프','#ff5a1f']],
    boss:{ name:'화산의 군주 이그니스', color:'#e85c2b' }, itemPrefix:'용암의',
    desc:'발밑에서 용암이 끓는 화산 지대. 열기에 미친 몬스터들이 달려든다.' },
  { id:'snow', name:'설원 요새', icon:'❄', theme:'snow',
    sky:['#1a2a4d','#2c4470','#4d6e9e'], far:'#33486e', mid:'#45608c', ground:'#c9d8ea', groundAlt:'#b8cbe2', accent:'#b8f2ff', glow:'#ffffff',
    bgm:{ tempo:76, root:52, wave:'triangle', mode:[0,2,3,5,7,8,10], seed:5, mood:'cold' },
    monsters:[['wolf','설원 늑대','#d9e4f2'],['skeleton','얼어붙은 병사','#c9d8ea'],['slime','눈 슬라임','#eef6ff'],['cultist','서리 술사','#7ab8d9'],['yeti','설원 예티','#a8d8f2']],
    boss:{ name:'서리 기사 발두르', color:'#9ad4f2' }, itemPrefix:'서리의',
    desc:'눈보라 속 버려진 요새. 얼어붙은 병사들이 아직도 성벽을 지킨다.' },
  { id:'desert', name:'사막 유적', icon:'🏜', theme:'desert',
    sky:['#3d2a4d','#7a4a5e','#c97a4d'], far:'#6e4a3c', mid:'#8c5f42', ground:'#c9a86a', groundAlt:'#b8985c', accent:'#ffd76a', glow:'#ffe9b8',
    bgm:{ tempo:82, root:48, wave:'triangle', mode:[0,1,4,5,7,8,11], seed:13, mood:'ancient' },
    monsters:[['skeleton','유적 해골','#e8dcc0'],['goblin','사막 도적','#c99a5c'],['bat','모래 박쥐','#b88a5c'],['cultist','태양 사제','#e8a83c'],['mummy','고대 미라','#d9b86a']],
    boss:{ name:'모래의 왕 아누비스', color:'#d9b86a' }, itemPrefix:'태양의',
    desc:'모래에 파묻힌 고대 유적. 태양 사제들이 침입자를 제물로 바치려 한다.' },
  { id:'deepsea', name:'심해 신전', icon:'🌊', theme:'deepsea',
    sky:['#04182e','#0a2c4d','#12456e'], far:'#082540', mid:'#0e3a5e', ground:'#14456e', groundAlt:'#1a5282', accent:'#4de0c9', glow:'#9affea',
    bgm:{ tempo:66, root:44, wave:'sine', mode:[0,2,3,5,7,9,10], seed:17, mood:'abyss' },
    monsters:[['slime','심해 해파리','#4dc9e0'],['bat','심해 가오리','#3c8ab8'],['skeleton','익사한 선원','#9ab8c9'],['brute','심해 거인','#2b6e8c'],['octopus','심해 문어','#1fbfa8']],
    boss:{ name:'심해의 여왕 네레이아', color:'#4de0c9' }, itemPrefix:'심해의',
    desc:'빛이 닿지 않는 바다 밑 신전. 물결 소리 너머로 노랫소리가 들린다.' },
  { id:'sky', name:'하늘 섬', icon:'☁', theme:'sky',
    sky:['#2c4a8c','#4d7ac9','#8cb8ea'], far:'#5c86c4', mid:'#7aa3d9', ground:'#6e9e5c', groundAlt:'#7fb06a', accent:'#ffffff', glow:'#fff2b8',
    bgm:{ tempo:92, root:53, wave:'triangle', mode:[0,2,3,5,7,9,10], seed:19, mood:'sky' },
    monsters:[['bat','하늘 박쥐','#b8c9ea'],['goblin','하늘 해적','#7a9ec9'],['wolf','구름 늑대','#eef2fa'],['cultist','폭풍 술사','#5c7ad9'],['harpy','하늘 하피','#6ab8ff']],
    boss:{ name:'폭풍의 선장 제피르', color:'#8cb8ea' }, itemPrefix:'하늘의',
    desc:'구름 위에 떠 있는 섬. 하늘 해적단이 보물을 노리고 진을 쳤다.' },
  { id:'demon', name:'마왕성', icon:'👹', theme:'demon',
    sky:['#14081f','#2a0f38','#471a52'], far:'#1f0d2e', mid:'#33164a', ground:'#2e1a3d', groundAlt:'#3a224d', accent:'#c77aff', glow:'#ff5c7a',
    bgm:{ tempo:100, root:41, wave:'sawtooth', mode:[0,2,3,5,6,8,10], seed:23, mood:'demon' },
    monsters:[['skeleton','마왕군 해골','#c9b8d9'],['cultist','어둠 술사','#8a4dd9'],['wolf','지옥 늑대','#5e2b3c'],['brute','마왕군 장교','#6e2b52'],['demonimp','악마 임프','#b04dff']],
    boss:{ name:'마왕 아스모데우스', color:'#c74dd9' }, itemPrefix:'마왕의',
    desc:'모든 어둠의 근원. 마왕이 성의 가장 깊은 곳에서 기다리고 있다.' },
];

/* 하위 스테이지 이름 (던전 공통 접미사) */
const SUB_NAMES = ['입구', '깊은 곳', '함정 지대', '최심부', '보스전'];

/* 40스테이지 생성 (데이터 주도: 던전 설정에서 자동 생성) */
function buildStages() {
  const stages = [];
  DUNGEONS.forEach((d, di) => {
    for (let k = 0; k < 5; k++) {
      const s = di * 5 + k, bossStage = k === 4;
      stages.push({
        index: s, dungeon: di, sub: k, bossStage,
        id: `${d.id}-${k + 1}`,
        name: `${d.name} ${k + 1} — ${bossStage ? d.boss.name : SUB_NAMES[k]}`,
        shortName: `${di + 1}-${k + 1}`,
        recLevel: BALANCE.recLevel(s),
        mobCount: BALANCE.mobCount(k),
        enemyHp: Math.round(BALANCE.enemyHp(s) * BALANCE.subMult[k]),
        enemyAtk: Math.round(BALANCE.enemyAtk(s) * BALANCE.subMult[k]),
        enemyExp: Math.round(BALANCE.enemyExp(s) * (0.9 + k * 0.12)),
        clearExp: BALANCE.clearExp(s), clearGold: BALANCE.clearGold(s),
        bossHp: bossStage ? Math.round(BALANCE.enemyHp(s) * BALANCE.bossHpMult) : 0,
        bossAtk: bossStage ? Math.round(BALANCE.enemyAtk(s) * BALANCE.bossAtkMult) : 0,
      });
    }
  });
  return stages;
}
const STAGES = buildStages();

/* ---------- 난이도 모드 (스테이지별 노멀/하드/헬) ----------
   해금: 노멀 클리어 -> 하드 오픈, 하드 클리어 -> 헬 오픈 (스테이지마다 따로)
   배율: 적 HP/공격, 경험치/골드 보상, 아이템 등급 보너스, 권장 레벨 가산 */
const DIFFS = [
  { id:'normal', name:'노멀', icon:'🟢', color:'#7ae07a', hpMult:1,   atkMult:1,   expMult:1,   goldMult:1,   itemBonus:0,    dropBonus:0,    eliteBonus:0,    mobMult:1,    recAdd:0,  gemFirst:5, party:1, named:0 },
  { id:'hard',   name:'하드', icon:'🟠', color:'#ffb84d', hpMult:2.2, atkMult:1.6, expMult:1.8, goldMult:1.8, itemBonus:0.35, dropBonus:0.05, eliteBonus:0.08, mobMult:1.2,  recAdd:6,  gemFirst:10, party:2, named:1 },
  { id:'hell',   name:'헬',   icon:'🔴', color:'#ff5c3c', hpMult:4.5, atkMult:2.4, expMult:3.0, goldMult:3.0, itemBonus:0.7,  dropBonus:0.10, eliteBonus:0.16, mobMult:1.4,  recAdd:12, gemFirst:20, party:4, named:2 },
];

/* ---------- 아이템 ---------- */
const RARITIES = ['일반', '고급', '희귀', '영웅', '전설'];
/* 세트 아이템: 던전별 3부위(무기·방어구·장신구). 2개/3개 착용 시 특수효과 발동.
   bonus: atkPct/hpPct/mpPct/speedPct=비율, atk/hp/def/crit=고정, critDmg=치명타 배율 추가,
          lifesteal=피해 흡혈 비율, damageReduction=받는 피해 감소, slowChance=피격 시 둔화 확률 */
const ITEM_SETS = [
  { id:'forest', name:'숲의 파수꾼', color:'#7ae07a', bonus:{ 2:{hpPct:.08,crit:4}, 3:{atkPct:.10,speedPct:.05,lifesteal:.03} },
    desc:{ 2:'최대 HP +8% · 치명타 +4%', 3:'공격력 +10% · 이동속도 +5% · 피해의 3% 흡혈' } },
  { id:'cave', name:'수정 수호자', color:'#7ae0ff', bonus:{ 2:{def:6,mpPct:.12}, 3:{hpPct:.10,crit:6,damageReduction:.08} },
    desc:{ 2:'방어력 +6 · 최대 MP +12%', 3:'최대 HP +10% · 치명타 +6% · 받는 피해 -8%' } },
  { id:'volcano', name:'용암 군주', color:'#ff8a3c', bonus:{ 2:{atkPct:.08,crit:4}, 3:{atkPct:.12,critDmg:.25} },
    desc:{ 2:'공격력 +8% · 치명타 +4%', 3:'공격력 +12% · 치명타 피해 +25%' } },
  { id:'snow', name:'서리 기사', color:'#b8f2ff', bonus:{ 2:{def:8,hpPct:.06}, 3:{atkPct:.08,slowChance:.18,speedPct:.04} },
    desc:{ 2:'방어력 +8 · 최대 HP +6%', 3:'공격력 +8% · 공격 시 18% 둔화 · 이동속도 +4%' } },
  { id:'desert', name:'태양 사제', color:'#ffd76a', bonus:{ 2:{mpPct:.15,atkPct:.05}, 3:{crit:8,lifesteal:.04} },
    desc:{ 2:'최대 MP +15% · 공격력 +5%', 3:'치명타 +8% · 피해의 4% 흡혈' } },
  { id:'deepsea', name:'심해 여왕', color:'#4de0c9', bonus:{ 2:{hpPct:.10,def:5}, 3:{atkPct:.08,damageReduction:.08} },
    desc:{ 2:'최대 HP +10% · 방어력 +5', 3:'공격력 +8% · 받는 피해 -8%' } },
  { id:'sky', name:'폭풍 선장', color:'#8cb8ea', bonus:{ 2:{speedPct:.08,crit:5}, 3:{atkPct:.10,speedPct:.05,critDmg:.15} },
    desc:{ 2:'이동속도 +8% · 치명타 +5%', 3:'공격력 +10% · 이동속도 +5% · 치명타 피해 +15%' } },
  { id:'demon', name:'마왕', color:'#c77aff', bonus:{ 2:{atkPct:.10,hpPct:.08}, 3:{atkPct:.15,crit:10,critDmg:.30} },
    desc:{ 2:'공격력 +10% · 최대 HP +8%', 3:'공격력 +15% · 치명타 +10% · 치명타 피해 +30%' } },
];
const ITEM_SLOTS = {
  weapon: { name:'무기', names:['검','창','지팡이','둔기','총','도끼','활','단검'] },
  armor:  { name:'방어구', names:['갑옷','로브','가죽옷','판금갑옷','망토','투구'] },
  acc:    { name:'장신구', names:['반지','목걸이','귀걸이','팔찌','부적'] },
  potion: { name:'포션', names:['HP 포션'] },
  material: { name:'소재', names:['소재'] },
  coin: { name:'코인', names:['황금 코인'] },
  exp: { name:'경험치', names:['경험치 구슬'] },
};

/* ---------- 특수 던전 (소재 / 코인 / 경험치) ----------
   일반 40스테이지와 별개. 하루 각 3회 입장(입장 시 차감, 자정 초기화),
   난이도는 로비에서 고른 노멀/하드/헬이 그대로 적용되고 보상도 함께 오른다.
   baseDungeon: 배경·BGM을 빌려 쓰는 일반 던전 인덱스 (몬스터 이름·색은 전용) */
const SPECIAL_DAILY_LIMIT = 3;
const SPECIAL_REFILL_GEMS = 10;   // 횟수 소진 시 보석으로 +1회 충전

/* ---------- 스태미나 ----------
   던전 입장(일반 스테이지·특수 던전 공통)마다 STAMINA_COST 소비.
   초기화(가득 채우기)는 하루 첫 1회만 광고(테스트 광고 STAMINA_AD_SECONDS초),
   그날 광고를 이미 썼으면 이후 초기화는 보석 STAMINA_REFILL_GEMS개.
   자연 회복: 1분마다 1씩, 게임에 접속하지 않아도 마지막 회복 시각 기준으로 누적된다. */
const STAMINA_MAX = 100;
const STAMINA_COST = 10;
const STAMINA_AD_SECONDS = 5;      // 테스트 광고 길이 (실광고 SDK 미연동)
const STAMINA_REFILL_GEMS = 30;
const STAMINA_REGEN_MS = 60 * 1000;   // 1분마다 ⚡1 회복 (오프라인 포함)
const MATERIALS = [
  { id:'ore',     name:'단단한 광석', icon:'🪨', color:'#9ad4f2', rarity:1 },
  { id:'crystal', name:'마력 결정',   icon:'🔮', color:'#c77aff', rarity:2 },
  { id:'core',    name:'전설의 핵',   icon:'🌟', color:'#ffb84d', rarity:4 },
];
/* 장비 제작: 가방에서 소재+골드로 원하는 부위를 만든다.
   rare=희귀 이상 보장, legend=전설 확정. 티어는 현재 해금 스테이지 기준 */
const CRAFT = {
  rare:   { label:'희귀+ 제작', ore:10, crystal:4, core:0, gold: idx => 300 + idx * 40 },
  legend: { label:'전설 제작',  ore:16, crystal:8, core:1, gold: idx => 1000 + idx * 80 },
};
const SPECIAL_DUNGEONS = [
  { id:'material', name:'소재 광산', icon:'⛏️', baseDungeon:1, color:'#7ae0ff',
    desc:'장비 제작 소재를 모으는 광산. 몬스터가 광석과 마력 결정을 떨어뜨리고, 보스는 전설의 핵을 품고 있다.',
    reward:'🪨 광석 · 🔮 마력 결정 · 🌟 전설의 핵 (보스)',
    monsters:[['slime','광석 슬라임','#5cb8d9'],['skeleton','광부 해골','#d9d9c9'],['bat','수정 박쥐','#7a5cd9'],['brute','광산 거인','#4a7a8c']],
    boss:{ name:'광산의 주인 몰드', color:'#7ae0ff' } },
  { id:'coin', name:'황금 금고', icon:'🪙', baseDungeon:4, color:'#ffd76a',
    desc:'황금 고블린들이 코인을 짊어지고 도망치는 금고. 처치할 때마다 황금 코인이 쏟아진다.',
    reward:'🪙 황금 코인 대량 · 클리어 골드 보너스',
    monsters:[['goblin','황금 고블린','#d9a83c'],['bat','금화 박쥐','#c98a3c'],['cultist','금고 술사','#e8a83c'],['brute','금고 수호자','#a87a2b']],
    boss:{ name:'금고지기 골드락', color:'#ffd76a' } },
  { id:'exp', name:'수련의 탑', icon:'📚', baseDungeon:6, color:'#8fe38f',
    desc:'경험치 구슬을 품은 수련 몬스터들의 탑. 한 번 돌면 약 반 레벨 분량의 경험치를 얻는다.',
    reward:'✨ 경험치 구슬 · 클리어 경험치 보너스',
    monsters:[['slime','경험치 슬라임','#5cc95c'],['bat','서적 박쥐','#7ab84f'],['cultist','수련 술사','#4dc9a8'],['brute','수련 교관','#3c8a5c']],
    boss:{ name:'수련 교관 아스트라', color:'#8fe38f' } },
];
/* 특수 던전 보상 계산 (idx=스케일링 스테이지 0..39, diff=0/1/2)
   경험치 던전은 권장 레벨 필요 경험치의 약 50%를 한 번에 주는 설계 */
function specialRewards(id, idx, diff) {
  const df = DIFFS[diff] || DIFFS[0];
  const recLv = BALANCE.recLevel(idx);
  const base = { clearExp: Math.round(BALANCE.clearExp(idx) * 0.5 * df.expMult),
                 clearGold: Math.round(BALANCE.clearGold(idx) * 0.5 * df.goldMult),
                 enemyExp: Math.round(BALANCE.enemyExp(idx) * df.expMult),
                 goldMult: 0.4, materials: null };
  if (id === 'material') {
    base.materials = { ore: 4 + diff * 2, crystal: 1 + diff, coreChance: 0.35 + diff * 0.15 };
  } else if (id === 'coin') {
    base.clearGold = Math.round((300 + idx * 90) * df.goldMult);
    base.goldMult = 2;
  } else if (id === 'exp') {
    const need = BALANCE.expNeed(recLv);
    base.clearExp = Math.round(need * 0.25 * df.expMult);
    base.enemyExp = Math.max(1, Math.round(need * 0.25 / 36 * df.expMult));   // 몬스터 36마리 기준 (길이 2배)
    base.clearGold = Math.round(BALANCE.clearGold(idx) * 0.3 * df.goldMult);
  }
  return base;
}

/* ---------- 대장간 강화 ----------
   +0~+10, 단계마다 장비 스탯 +8% (누적 배율 1+plus*0.08).
   실패해도 강화 단계는 떨어지지 않고 재료만 소모된다 (확률·비용은 화면에 명시) */
const ENHANCE = {
  max: 10,
  statPerPlus: 0.08,
  rate: plus => [100, 100, 100, 90, 80, 70, 60, 50, 40, 30][Math.min(plus, 9)],
  cost: (plus, item) => ({
    gold: Math.round((80 + plus * 90) * (1 + (item.tier || 0) * 0.06) * (1 + (item.rarity || 0) * 0.5)),
    ore: 2 + plus,
    crystal: plus >= 4 ? plus - 3 : 0,
    core: plus >= 8 ? 1 : 0,
  }),
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { BALANCE, JOBS, ENEMY_TYPES, DUNGEONS, SUB_NAMES, STAGES, DIFFS, RARITIES, ITEM_SETS, ITEM_SLOTS,
    SPECIAL_DUNGEONS, SPECIAL_DAILY_LIMIT, SPECIAL_REFILL_GEMS, STAMINA_MAX, STAMINA_COST, STAMINA_REGEN_MS,
    MATERIALS, CRAFT, specialRewards, ENHANCE };
}

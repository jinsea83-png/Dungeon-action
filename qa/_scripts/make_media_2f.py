#!/usr/bin/env python3
"""던전 블레이즈 2F — 여성 격투가 대표 이미지 / GIF 생성.
산출물:
  qa/screenshots/fighter_female_combat_2f.png   여성 격투가 실전 대표 스크린샷 (2F)
  qa/female_fighter_demo.gif                    여성 격투가 전투 시연 GIF (이동·연타·스킬 3종)
사용: python3 make_media_2f.py candidates|combat|gif|all
"""
import os, sys, json, time, pathlib, glob as _glob, shutil, base64 as _b64, math as _math
_W = pathlib.Path(__file__).resolve().parents[4] / 'work'
os.environ['LD_LIBRARY_PATH'] = f'{_W}/chromium_libs:{_W}/mock/libs/usr/lib/x86_64-linux-gnu'
from playwright.sync_api import sync_playwright
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
QA = ROOT / 'qa'
SHOTS = QA / 'screenshots'
SHOTS.mkdir(parents=True, exist_ok=True)
TMP = QA / '_tmp2f'
TMP.mkdir(parents=True, exist_ok=True)
STANDALONE = 'file://' + str(ROOT / 'index.html')
ARGS = ['--no-sandbox', '--disable-gpu', '--disable-accelerated-2d-canvas']
COLORS = {'slime': '#5cc95c', 'goblin': '#6aa84f', 'wolf': '#8a8aa8', 'bat': '#8a6ad9', 'skeleton': '#d9d9c9', 'cultist': '#8a7ae0',
          'brute': '#7aa84f', 'treant': '#4fae5d', 'crystalgolem': '#48b6e8', 'magmaimp': '#ff6a2f', 'yeti': '#a8d8f2',
          'mummy': '#d9b86a', 'octopus': '#2fc9b8', 'harpy': '#c8c8d8', 'demonimp': '#c86a8a'}


def start_class(page, job_i=5, w=1280, h=720):
    page.mouse.click(w // 2, int(h * 0.58)); page.wait_for_timeout(950)
    page.locator('.job-card').nth(job_i).dblclick(); page.wait_for_timeout(950)
    page.locator('.world-card').nth(0).click(); page.wait_for_timeout(650)
    page.locator('#btn-start-solo').click(); page.wait_for_timeout(1250)


STAGE_JS = """() => {
  const p = G.player; p.x = 380; G.camX = 0; G.gates.forEach(g => { g.spawned = true; g.cleared = true; }); G.gates = [];
  G.enemies = []; G.effects = []; G.particles = []; G.texts = []; G.drops = []; G.projectiles = [];
  p.hp = calcStats(G.job, p.ch).maxHp; p.mp = 999; p.cd = [0, 0, 0]; p.dir = 1;
  const toast = document.getElementById('toast'); if (toast) { toast.style.opacity = 0; toast.textContent = ''; }
}"""

LIVE_SPAWN_JS = """([types, xs, ys, hpMul, atkDelay]) => {
  const p = G.player; const cols = %s;
  types.forEach((t, i) => {
    const cfg = ENEMY_TYPES[t];
    const maxHp = Math.round(G.stage.enemyHp * cfg.hp * hpMul * (0.85 + (i %% 3) * 0.12));
    G.enemies.push({ type:t, name:t, color: cols[t] || '#dddddd', named:false, sprite:null,
      x: p.x + xs[i %% xs.length], y: ys[i %% ys.length], hp: maxHp, maxHp: maxHp, atk: Math.round(G.stage.enemyAtk * cfg.atk * 0.7),
      speed: cfg.speed, scale: cfg.scale, exp: 0, fly: !!cfg.fly, ranged: !!cfg.ranged, elite: false, physImmune: false,
      dir: -1, state: 'chase', atkT: (atkDelay || 0.4) + (i %% 4) * 0.2, windup: 0, windupDur: 0.34, atkAnim: 0, flash: 0,
      kbx: 0, slowT: 0, walkT: Math.random() * 5, boss: false, midboss: false, face: -1, moveBlend: 0, seed: Math.random() * 9,
      hurtT: 0, deathT: 0, skillCd: 99, skillIdx: 0, chargeTele: 0, chargeT: 0, castT: 0, jumpT: 0 });
  });
  return G.enemies.length;
}""" % json.dumps(COLORS)


def make_candidates(pw):
    """실전 연출 후보 컷 여러 장 캡처 → 가장 좋은 컷을 대표 샷으로 채택."""
    b = pw.chromium.launch(args=ARGS)
    ctx = b.new_context(viewport={'width': 1280, 'height': 720}, locale='ko-KR')
    page = ctx.new_page()
    errs = []
    page.on('pageerror', lambda e: errs.append(str(e)))
    page.goto(STANDALONE, wait_until='load'); page.wait_for_timeout(1200)
    start_class(page, 5)
    page.evaluate(STAGE_JS)
    near = ['slime', 'goblin', 'wolf', 'skeleton', 'brute', 'treant', 'crystalgolem', 'magmaimp', 'harpy', 'cultist']
    xs = [130, 205, 285, 360, 445, 520, 610, 470, 560, 640]
    ys = [360, 472, 422, 488, 384, 458, 348, 486, 336, 410]

    def respawn():
        page.evaluate("() => { G.effects = []; G.particles = []; G.texts = []; G.enemies = []; G.player.mp = 999; G.player.cd = [0,0,0]; G.player.hitstop = 0; G.player.atkAnim = 0; G.paused = false; const p = G.player; p.x = 380; G.camX = 0; p.hp = calcStats(G.job, p.ch).maxHp; p.dir = 1; }")
        page.evaluate(LIVE_SPAWN_JS, [near, xs, ys, 3.2, 0.3])
        page.wait_for_timeout(450)

    def topup():
        page.evaluate("() => { const m = calcStats(G.job, G.player.ch).maxHp; if (G.player.hp < m * 0.7) G.player.hp = m; G.player.mp = 999; }")

    # 후보 1~2: 질풍연격
    respawn(); page.locator('#btn-skill1').click(); page.wait_for_timeout(320); page.screenshot(path=str(TMP / 'cand_sk1_a.png'))
    page.wait_for_timeout(260); page.screenshot(path=str(TMP / 'cand_sk1_b.png')); page.wait_for_timeout(700)
    # 후보 3~4: 파쇄격
    respawn(); page.locator('#btn-skill2').click(); page.wait_for_timeout(360); page.screenshot(path=str(TMP / 'cand_sk2_a.png'))
    page.wait_for_timeout(280); page.screenshot(path=str(TMP / 'cand_sk2_b.png')); page.wait_for_timeout(700)
    # 후보 5~8: 홍련폭쇄권(궁극기)
    respawn(); page.locator('#btn-skill3').click()
    for k, dt in enumerate([420, 320, 300, 380]):
        page.wait_for_timeout(dt); page.screenshot(path=str(TMP / f'cand_sk3_{k}.png')); topup()
    page.wait_for_timeout(600)
    # 후보 9~10: 기본 공격 연타
    respawn()
    page.keyboard.down('KeyJ')
    page.wait_for_timeout(360); page.screenshot(path=str(TMP / 'cand_atk_a.png')); topup()
    page.wait_for_timeout(330); page.screenshot(path=str(TMP / 'cand_atk_b.png')); topup()
    page.keyboard.up('KeyJ')
    print('[candidates] errs', errs[:3], flush=True)
    b.close()


def make_gif(pw):
    print('[gif] capture live female fighter combat (~8.5s, CDP screencast)...', flush=True)
    frames_dir = TMP / 'gif_frames'
    if frames_dir.exists():
        shutil.rmtree(frames_dir)
    frames_dir.mkdir(parents=True)
    b = pw.chromium.launch(args=ARGS)
    ctx = b.new_context(viewport={'width': 1280, 'height': 720}, locale='ko-KR')
    page = ctx.new_page()
    errs = []
    page.on('pageerror', lambda e: errs.append(str(e)))
    page.goto(STANDALONE, wait_until='load'); page.wait_for_timeout(1200)
    start_class(page, 5)
    page.evaluate(STAGE_JS)
    near = ['goblin', 'slime', 'wolf', 'skeleton', 'brute', 'treant', 'crystalgolem', 'magmaimp', 'harpy', 'bat']
    xs = [150, 230, 320, 420, 520, 640, 750, 560, 690, 820]
    ys = [372, 470, 420, 490, 385, 455, 400, 330, 498, 352]
    page.evaluate(LIVE_SPAWN_JS, [near, xs, ys, 1.15, 0.25])

    cdp = ctx.new_cdp_session(page)
    rec = []
    t0 = time.time()
    def on_frame(ev):
        rec.append((time.time() - t0, ev['data']))
        try: cdp.send('Page.screencastFrameAck', {'sessionId': ev['sessionId']})
        except Exception: pass
    cdp.on('Page.screencastFrame', on_frame)
    cdp.send('Page.startScreencast', {'format': 'jpeg', 'quality': 76, 'maxWidth': 640, 'maxHeight': 360, 'everyNthFrame': 1})

    # 시나리오: 오른쪽으로 달려 접근 → 기본 연타 → 질풍연격 → 파쇄격 → 홍련폭쇄권 → 추가 처치
    page.keyboard.down('ArrowRight'); page.wait_for_timeout(520); page.keyboard.up('ArrowRight')
    page.keyboard.down('KeyJ')
    skill_at = [1.25, 3.10, 5.10]; used = 0; wave2 = False
    while time.time() - t0 < 8.9:
        el = time.time() - t0
        if used < len(skill_at) and el >= skill_at[used]:
            page.locator(f'#btn-skill{used + 1}').click(); used += 1
        if not wave2 and el >= 4.4:
            wave2 = True
            page.evaluate("() => { G.player.mp = 999; G.player.cd = [0,0,0]; }")
            page.evaluate(LIVE_SPAWN_JS, [['crystalgolem', 'treant', 'harpy', 'bat', 'magmaimp', 'slime'], [520, 610, 470, 690, 560, 430], [400, 455, 345, 480, 500, 380], 0.9, 0.3])
        page.evaluate("() => { const m = calcStats(G.job, G.player.ch).maxHp; if (G.player.hp < m * 0.6) G.player.hp = m; G.player.mp = 999; G.player.cd = [0,0,0]; }")
        page.wait_for_timeout(120)
    page.keyboard.up('KeyJ')
    cdp.send('Page.stopScreencast')
    page.wait_for_timeout(120)
    print('[gif] captured', len(rec), 'frames, errs', errs[:3], flush=True)
    b.close()

    out_frames = []; durs = []
    keep = []
    for i, (el, b64) in enumerate(rec):
        raw = _b64.b64decode(b64)
        path = frames_dir / f'f{len(keep):03d}.jpg'
        path.write_bytes(raw)
        keep.append((path, el))
    step = max(1, int(_math.ceil(len(keep) / 64.0)))
    sel = keep[::step]
    for i, (path, el) in enumerate(sel):
        im = Image.open(path).convert('RGB')
        if im.size != (640, 360):
            im = im.resize((640, 360), Image.LANCZOS)
        out_frames.append(im.convert('P', palette=Image.ADAPTIVE, colors=112))
        dt = (sel[i + 1][1] - el) * 1000 if i + 1 < len(sel) else 46 * step
        durs.append(int(max(40, min(220, dt))))
    gif = QA / 'female_fighter_demo.gif'
    out_frames[0].save(gif, save_all=True, append_images=out_frames[1:], duration=durs, loop=0, optimize=True, disposal=2)
    print('[gif] saved', gif, f'{gif.stat().st_size:,} B', 'frames', len(out_frames), flush=True)
    shutil.rmtree(frames_dir, ignore_errors=True)


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else 'all'
    with sync_playwright() as pw:
        if mode in ('candidates', 'all'):
            make_candidates(pw)
        if mode in ('gif', 'all'):
            make_gif(pw)
    if mode == 'all' and TMP.exists():
        shutil.rmtree(TMP, ignore_errors=True)


if __name__ == '__main__':
    main()

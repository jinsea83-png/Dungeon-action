# 던전 블레이즈 v3.0.5 — 실악기 MP3 SFX 12종 (외부 파일 참조)

`tools/build_single_3.py` 가 이 폴더의 `sfx_*.mp3` 12종을 읽어 단독 실행본에
`window.__EW_SFX_MANIFEST = { <slot>: { file: "assets/audio/sfx/sfx_<slot>.mp3", volume: <0.4~0.9> } }`
메타데이터만 기록합니다. MP3 는 index.html 에 base64 인라인하지 않으며,
`tools/prepare_www.py` 가 `www/assets/audio/sfx/` 로 12종을 그대로 복사합니다.

| 슬롯 | 파일 | 용도(기존 합성 효과음 이름) | 길이 |
|---|---|---|---:|
| `ui_click` | `sfx_ui_click.mp3` | `click` — UI/메뉴 클릭 | 0.175 s |
| `ui_confirm` | `sfx_ui_confirm.mp3` | `equip`·`gate`·`levelup` — 확인/출격/강화 | 0.450 s |
| `attack_swing` | `sfx_attack_swing.mp3` | `swing`·`thrust`·`spin` — 기본 공격/무기 휘두름 | 0.341 s |
| `hit_light` | `sfx_hit_light.mp3` | `hit`·`shot`·`shotgun` — 일반 타격 | 0.320 s |
| `hit_heavy` | `sfx_hit_heavy.mp3` | `crit`·`slashBig`·`earth`·`meteor`·`bomb`·`rain` — 강타/크리티컬/스킬 타격 | 0.465 s |
| `skill_cast` | `sfx_skill_cast.mp3` | `magic`·`fire`·`ice`·`heal`·`holy`·`ult` — 스킬 발동 | 0.870 s |
| `jump_dodge` | `sfx_jump_dodge.mp3` | `dash` — 점프/회피/대시 | 0.380 s |
| `player_hurt` | `sfx_player_hurt.mp3` | `hurt` — 플레이어 피격 | 0.445 s |
| `enemy_ko` | `sfx_enemy_ko.mp3` | `die` — 몬스터 처치 | 0.460 s |
| `coin_drop` | `sfx_coin_drop.mp3` | `pickup`·`rare`·`potion` — 코인/드랍 획득 | 0.470 s |
| `boss_roar` | `sfx_boss_roar.mp3` | `roar` — 보스 등장 경고 | 1.720 s |
| `stage_clear` | `sfx_stage_clear.mp3` | `clear` — 스테이지 클리어 | 2.880 s |

- 전곡 44.1 kHz / 2ch / 128 kbps CBR MP3(MPEG-1 Layer III), 클리핑 0건, True Peak -1.1 dBTP 이하.
- 합성 SFX 는 `AudioSys.useSynthSfx = false` 로 기본 꺼져 있습니다(합성 폴백은 명시적으로 켤 때만 동작).
- 상세 제작 노트·구간 출처·실측표: 배포 패키지의 `SFX_NOTES.md` 참조.

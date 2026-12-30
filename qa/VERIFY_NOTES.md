# P0·P1 패치 최종 검증 기록 (참고)

- 패키지: `/workspace/downloads/dungeon-blaze-p0-patch/` · `dungeon-blaze-p0-patch.zip`
- zip SHA-256: 패키지 zip 자체 해시는 `SHA256SUMS.txt` 대상에서 제외(자기 참조 방지) — 전달 보고에 별도 기재
- `index.html` SHA-256: `71810d4b687981bcd23adaed86c52da2494bde6332e97f48ba572fa8e3922c1c` (9,881,697 B)
- patch SHA-256: `464ea4b84b1ab6b33d60f44ffa575be9d555fe0bf45aee0310262a63645b9f9c` (86,928 B)
- 재현: `690fba4` 클론 → `git apply --check` 통과 → 적용 → `tools/build_single_3.py` 재빌드 → `index.html` 바이트 동일
- QA: `qa_results_p0.json` `summary_p0.all_pass = true` (static/hooks/shop/combat 4/4), 콘솔 에러 0
- `file://` 단독 실행 확인: 타이틀→허브→상점 잠금 정상, 외부 mp3 미존재 경고만 발생(v3.0.4 이후 설계와 동일)
- 작업용 git 저장소: `/workspace/work/dungeon-blaze-p0-repo` (추가 수정·재패치용, 배포물 아님)

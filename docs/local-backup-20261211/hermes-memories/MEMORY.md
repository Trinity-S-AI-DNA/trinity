Проект = TRINITY S³AI (не JavaScript Camp); T27 — стек/продукт. Все коммуникации, RFQ, инвестматериалы, подписи — от TRINITY S³AI.
§
T27C: 6+ правок .t27 спек падают с `spec.zig:47:21: expected u8, found i8` — баг codegen, не спек; бинарник ~/.local/bin/t27c не патчится.
§
RFQ 2026-12-09: Titan Crypto Ltd (UK ритейлер): MI210 $3,505.50/шт, 3 шт $9,990.68 (-5%), 38 в наличии, ждут адрес доставки; риск повышенный — без GO не отвечать. ModernTech Rodney: AMD цены вырастут после сер. дек 2026, NCNR.
§
RFQ check 2026-12-11 10:19: Taknet ОТВЕТИЛ (10:01, aumnaj@taknet.co.th, GM Aumnaj 'Oil', тел 086-905-2979) — без прайса, встречный вопрос 'What is your budget?' по ин-сток альтернативам. Нужен GO + бюджет от владельца для ответа. Остальное без изменений: DigiKey EK-VEK280-G 27 шт в наличии $7,722 — СРОЧНО-НА-РЕШЕНИЕ; VCK190 58 шт $14,566.80 >12k не годен; U55C 0 шт, 1 ждём 21-Dec, $5,546.87 NCNR; V80 0 шт, 19-Mar-2027, $10,643.90; Mouser blocked (WAF 403). ModernTech 04:13 разобран — ждём прайс.
§
VPS givel-vps = бэкап+прод: /root/backup_playra_20261209, final_snapshot.sh v2 в ~/backup_20261209 (MIN_VPS_GB=10). Прода: gitlab CI autodeploy, диск ~100%. Скрипты слать `ssh givel-vps bash -s` со stdin (login dash, bashisms падают).
§
Mac /tmp auto-cleans MID-SESSION — не хранить там файлы; scratch dir Hermes безопаснее.
§
Dust nn-sigmoid (2026-12-10): 3 бага pgl88 исправлены и запушены на fix/course-hud-spec-chat: (1) particlesGL.js:835 голый `options` в reflow → морф умирал (104044358); (2) SPEC_HOST_BG rgba(0,0,0,.58)+blur поверх Спеки + пыль не скрывалась → серый нечитаемый spec (bc3630447: opaque #000, canvas hidden); (3) K_PARTICLE_SIZE_E4=22 → точки ~0.9px (sizeAttenuation, cam z=1.15) → «не видно текст и слайды»; d9fed179c: 22→77 (~3px), themes/*.js не хардкодят particleSize, cap генератора 34→100. Диагностика: playwright /tmp/pw + headless shell 1255 --use-gl=angle --use-angle=swiftshader; позиции частиц — хук WebGL bufferData; software-GL морф ~40с — норма. РЕПО ОСТАВЛЯЮТ НА ЧУЖИХ ВЕТКАХ (Cursor) — перед коммитом проверять git branch! preview = preview-dist.mjs :8934.
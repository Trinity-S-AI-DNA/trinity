import type { Block } from '../types'

export const body: Block[] = [
  {
    kind: 'h',
    text: '1. Chat queue jam, 8 days'
  },
  {
    kind: 'p',
    text: '[measured] godmode-self-critique had not run since 28 November — runs 5–12, eight consecutive days, all failing with error "queue full". The GODMODE chat\'s session had accumulated a giant history (3.4M input tokens on one session), stopped consuming its own queue, while the idle-guard kept feeding it a message every 15 minutes. The queue overflowed, and every scheduled dispatch into that chat was rejected at the door.'
  },
  {
    kind: 'h',
    text: '2. Compaction spiral: 81 deaths in 13 hours'
  },
  {
    kind: 'p',
    text: '[measured] 81 entries of "Compaction summary reached the output token limit" from 15:06 UTC 5 December to 04:02 UTC 6 December. The mechanism: the model\'s declared output limit was 8192 tokens, and GLM-flash burns reasoning tokens inside that output budget — one measurement showed 15 reasoning tokens against 16 completion tokens. The compaction summary got cut (finish=length), compaction failed, the giant session never shrank — and the loop repeated.'
  },
  {
    kind: 'h',
    text: '3. Dead provider key: two days of silence'
  },
  {
    kind: 'p',
    text: '[measured] The provider "t27-auto-free" in the hermes config pointed straight at integrate.api.nvidia.com without api_key. Key resolution was broken since 17:08 UTC 4 December — 417 "no resolvable api_key" warnings in the error log. Every chat pinned to that provider received NO_REPLY or "custom didn\'t answer after 3 attempts".'
  },
  {
    kind: 'h',
    text: 'What remains, stated plainly'
  },
  {
    kind: 'p',
    text: '- The dispatch failures were visible in the run registry all along — there was simply no hourly watcher. There is one now; the residual risk is that the sweep must keep firing.\n- The old GODMODE chat still holds a dead session and a backlog; only the owner can delete those in the UI.\n- The NVIDIA and OpenCode Zen keys still return 401 — issuing them is the owner\'s call; the working ladder stays on Z.AI/AUTO for now.'
  },
  {
    kind: 'h',
    text: 'Fixes applied'
  },
  {
    kind: 'p',
    text: '- Root cause 1: all four chat-bound automations (idle-guard, weakness-scan, pareto-goal, self-critique) re-pointed to isolated fresh sessions ("runs-in new"). Hourly sweep widened from 2 to all 7 automation ids.\n- Root cause 2: output limit raised 8192 → 32768; context window raised 60000 → 200000. Smoke test passed. After the fix: zero deaths; the last death (11:30 UTC) occurred before the fix.\n- Root cause 3: stanza re-pointed to local key-free ladder (nginx on 127.0.0.1:3133, which carries an NVIDIA rung anyway) and gateway restarted. Verification: warning stream stopped (last warning at restart 11:40:54Z, zero after); GODMODE group answered contentfully on first "go".'
  }
]

export const ruBody: Block[] = [
  {
    kind: 'h',
    text: '1. Очередь чата, затыканная на 8 дней'
  },
  {
    kind: 'p',
    text: '[измерено] godmode-self-critique не запускался с 28 ноября — запуски 5–12, восемь дней подряд, все с ошибкой "queue full". Сессия чата GODMODE накопила гигантскую историю (3,4 млн токенов на одной сессии), перестала потреблять свою очередь, а idle-guard кормила её сообщением каждые 15 минут. Очередь переполнилась — и каждый плановый запуск в этот чат отвергался на входе.'
  },
  {
    kind: 'h',
    text: '2. Спираль компакции: 81 смерть за 13 часов'
  },
  {
    kind: 'p',
    text: '[измерено] 81 запись "Compaction summary reached the output token limit" с 15:06 UTC 5 декабря до 04:02 UTC 6 декабря. Механизм: объявленный лимит вывода модели был 8192 токена, и GLM-flash сжигает reasoning-токены внутри бюджета вывода — в одном замере на 16 токенов ответа пришлось 15 reasoning. Резюме компакции обрезалось (finish=length), компакция падала, гигантская сессия никогда не ужималась — и цикл повторялся.'
  },
  {
    kind: 'h',
    text: '3. Мёртвый ключ провайдера: два дня молчания'
  },
  {
    kind: 'p',
    text: '[измерено] Провайдер "t27-auto-free" в конфиге hermes смотрел напрямую на integrate.api.nvidia.com без api_key. Разрешение ключа было сломано с 17:08 UTC 4 декабря — 417 "no resolvable api_key"Warnings в логе ошибок. Все чаты, прибитые к этому провайдеру, получали NO_REPLY или "custom didn\'t answer after 3 attempts".'
  },
  {
    kind: 'h',
    text: 'Что осталось, заявлено/plainly'
  },
  {
    kind: 'p',
    text: '- Ошибки диспатча были видны в реестре запусков всё время — но не было hourly наблюдателя. Теперь есть; остаточный риск — что сам sweep должен продолжать стрелять.\n- Старый GODMODE-чат всё ещё держит мёртвую сессию и бэклог; удалить их может только владелец в интерфейсе.\n- Ключи NVIDIA и OpenCode Zen всё ещё возвращают 401 — выдача ключей за владельцем; рабочая лестница пока на Z.AI/AUTO для ahora.'
  },
  {
    kind: 'h',
    text: 'Применённые исправления'
  },
  {
    kind: 'p',
    text: '- Корневая причина 1: все четыре чат-привязанных автоматизации (idle-guard, weakness-scan, pareto-goal, self-critique) переключены на изолированные свежие сессии ("runs-in new"). Hourly sweep widened from 2 to all 7 automation ids.\n- Корневая причина 2: лимит вывода raised 8192 → 32768; context window raised 60000 → 200000. Smoke test passed. После исправления: ноль смертей; последняя (11:30 UTC) случилась до него.\n- Корневая причина 3: stanza перекинута на локальную бесплатную лестницу без ключей (nginx на 127.0.0.1:3133, там и так есть NVIDIA руг), gateway перезапущен. Проверка: поток предупреждений остановился (последнее — в момент рестарта, после — ноль), GODMODE-группа ответила содержательно на первое же "go".'
  }
]
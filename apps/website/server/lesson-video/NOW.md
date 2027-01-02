# NOW: замаскированные сервисы на VPS (t27-vps, 130.17.9.230)

## Замаскировано

| Сервис | Состояние | Причина |
|--------|-----------|---------|
| `t27-lesson-tts.service` | `stopped`, `masked` | Потребляет ~4 GiB RAM (float32 Qwen3-TTS 0.6B). Конкурирует с ffmpeg при рендере — вызывал OOM, load spikes, ETIMEDOUT на mux. |
| `t27-lesson-render.service` | `stopped`, `masked` | Chrome headless shell плюс TTS одновременно — удваивает давление на память. Остановлен вместе с tts. |

## Почему маска, а не просто остановка

`systemctl stop`だけ не защищает от автозапуска после перезагрузки. `systemctl mask` создаёт symlink в `/dev/null`, так что сервис не стартует даже при зависимостях (`After=network.target t27-lesson-tts.service` в `t27-lesson-worker.service` содержит `Wants=t27-lesson-tts.service` — без маски systemd попытался бы поднять tts при старте воркера).

## Как вернуть обратно

```bash
# На VPS (ssh t27-vps):
systemctl unmask t27-lesson-tts.service
systemctl unmask t27-lesson-render.service  # если был отдельный сервис render
systemctl start t27-lesson-tts.service
systemctl status t27-lesson-tts.service
```

Перед включением tts освободить память: остановить конкурирующие процессы, проверить `free -g` (нужно минимум 4–5 ГБ свободно для float32 модели). При OOM попробовать `TTS_DTYPE=bfloat16` в `/opt/t27-lesson-video/.env`.

## Зависимости

Никакие другие задачи на VPS не зависят от `t27-lesson-tts` — это dédié-сервис только для lesson-video рендера. Маскировка безопасна для остального стека (t27ai-render, t27-passport, t27-ai-editor, caddy, ollama).

## Альтернатива маскировке (рассматривалось)

Вместо маскировки можно ограничить память через systemd:

```
[Service]
MemoryMax=2G
MemoryAccounting=yes
```

Это позволило бы tts работать, но не вытеснять рендер. Отложено: при текущей нагрузке рендер приоритетнее, а TTS-кэш (`/var/lib/t27-lesson-video/tts-cache/`, 18 файлов) уже содержит все нужные озвучки для уроков, которые уже сделаны.

## Дата

2027-01-02. Причина: устранение OOM/load spikes при рендере видео урока `what-a-spec-is` (ru, 16x9, voice Aiden, джоба `4d0ddcd2dcd5`).
---
name: course-chat
description: >-
  Frozen visual law for the t27.ai course helper chat. Load before editing
  CourseChat, CourseChatComposer, course-chat.t27, or the landing chat card.
  Owner 2026-12-09.
---

# Course chat design FROZEN

CHAT DESIGN FROZEN 2026-12-09 — do not restyle composer/host card without owner; white btn + black petal logo; oval form; right:16px; no ЗАКРЫТЬ; no .side.

FACE LOCK 2026-12-10 — the course-chat portrait is the approved file `public/ghashtag-avatar.jpg` (`CHAT_AVATAR`). Do not replace, recrop, or re-download it. Lipsync animates that still. Desk float 75px, phone 62px (max-width 719px), head 40px. Composer send stays 36px.

Persona is the human **144022504** `@t27_dev`. Voice is his sample in `specs/automation/owner_voice_reel.t27` (not a generic TTS voice). Bot **8527452024** `@t27ai_bot` is the triangle mark only, never the face.

## Load before any chat chrome edit

| Piece | Path (trinity `apps/website/`) |
|---|---|
| Law | `specs/chat/course-chat.t27` (`CHAT_CSS`, `CHAT_SEND_BG` `#fff`, `CHAT_SEND_MARK` `#000`, `CHAT_HOST_INSET_PX` 16, `CHAT_HOST_RADIUS_PX` 16) |
| Composer | `src/components/CourseChatComposer.tsx` |
| Panel | `src/components/CourseChat.tsx` (imports the composer; do not restyle inline) |
| Host card | `specs/site/landing_ru.t27` `CSS_CHAT` / `CSS_FLOAT` |

Cursor rule (always on in trinity): `.cursor/rules/course-chat-frozen.mdc`.

## Composer

- One oval `.cc-form` holds the input and the send control.
- Focus is `focus-within` on the oval. The textarea has no border and no bright white rectangle.
- Send is a **white** circle. The mark is the **black** 27-petal inline SVG (`fill="#000"`).
- Matte glass. Site black and white only.

## Host card

- Glass panel, `right:16px` (not flush 0), `border-radius:16px` on every corner.
- The floating face hides while the card is open and comes back when it closes.
- No close pill. Close is the avatar, Escape, or a click outside the card.
- Chat face stays the approved `ghashtag-avatar.jpg` (`CHAT_AVATAR`). Already approved. Do not replace the file.
- Former right-rail links live in header `.hudmeta`. Do not restore `<nav class="side">`.

## Lessons

Shared lesson chrome is skill `lesson-shell`. HUD embeds that are Triptych | Lesson | Spec stay on `v=shell2`. Do not paint a second chat skin into a lesson widget. Do not force that shell onto FPGA or `vc-*` gallery tools.

## Who speaks (owner 2026-12-10)

The chat face is the current approved file `ghashtag-avatar.jpg`. It is already approved. Do not replace it, and do not point `CHAT_AVATAR` at another image.

| Role | Value |
|---|---|
| Super-admin (human) | Telegram **144022504** (@t27_dev). The only super-admin. |
| Bot @t27ai_bot | Telegram **8527452024**. The bot account. Not a human. Not super-admin. |
| Chat face | `ghashtag-avatar.jpg` — `CHAT_AVATAR` in `apps/website/specs/chat/course-chat.t27`, and `/ghashtag-avatar.jpg` in `specs/site/landing_ru.t27`. File: `apps/website/public/ghashtag-avatar.jpg`. |
| Avatar continuation | Lipsync and telegram finders: this face is the owner continuation (the human 144022504), not the bot id 8527452024. |
| Voice | `specs/automation/owner_voice_reel.t27` (t27) — Qwen3-TTS 1.7B clone of the owner's own sample. Same person as the face. |

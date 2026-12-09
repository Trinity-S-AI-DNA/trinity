---
name: course-chat
description: >-
  Frozen visual law for the t27.ai course helper chat. Load before editing
  CourseChat, CourseChatComposer, course-chat.t27, or the landing chat card.
  Owner 2026-12-09.
---

# Course chat design FROZEN

CHAT DESIGN FROZEN 2026-12-09 — do not restyle composer/host card without owner; white btn + black petal logo; oval form; right:16px; no ЗАКРЫТЬ; no .side.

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
- Former right-rail links live in header `.hudmeta`. Do not restore `<nav class="side">`.

## Lessons

Shared lesson chrome is skill `lesson-shell`. HUD embeds that are Triptych | Lesson | Spec stay on `v=shell2`. Do not paint a second chat skin into a lesson widget. Do not force that shell onto FPGA or `vc-*` gallery tools.

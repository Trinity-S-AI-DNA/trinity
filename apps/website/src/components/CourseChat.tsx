// The course chat lives in t27-chat (vendor/t27-chat, pinned submodule) — the
// single source of truth for chat logic. This file is a re-export, NOT a copy:
// fixes land in t27-chat and every host gets them by bumping the pin.
// The earlier mirror (identical chat code in this repo) is what kept the
// thinking state and markdown fixes invisible on the served site: the source
// was right, the bundle was built from here.
import CourseChat from '../../vendor/t27-chat/components/CourseChat'
export default CourseChat
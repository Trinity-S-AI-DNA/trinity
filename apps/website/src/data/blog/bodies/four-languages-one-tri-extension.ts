import type { Block } from '../types'

export const body: Block[] = [
  { kind: 'p', text: '[reported in merged PR #793] The VIBEE generator now distinguishes Markdown, TOML, and t27 inputs that share the `.tri` extension instead of silently treating them as empty VIBEE modules. Unrecognised files retain the previous fall-through.' },
  { kind: 'p', text: 'The result is a parser-boundary fix, not a claim about a new language. The repository census in the PR describes 1,065 YAML VIBEE files, 14 t27 blocks, 32 Markdown files, 13 TOML files, 10 comment-led files, and 3 nearly empty files: 1,137 files in the reported corpus.' },
  { kind: 'h', text: 'A zero-behaviour module was not an innocent result' },
  { kind: 'p', text: '[reported verification] Before the change, each non-YAML input that reached this path produced `Types: 0, Behaviors: 0`, wrote a stub, and exited with code 0. A corpus gate could therefore accept an empty interpretation as a valid spec with no behaviours.' },
  { kind: 'p', text: 'The merged change reports 62 files refused by name and 1,075 files still processed, with no corpus-gate regression in the PR report. The category census explains the recognised shapes, rather than claiming that every `.tri` file is now understood.' },
  { kind: 'h', text: 'Detection order changes the error message' },
  { kind: 'p', text: '[reported in PR #793] Markdown is checked before t27. `specs/storm_main.tri` is a Markdown document containing a Zig function named `executeStormCommand`; t27 markers could recognise the code first and produce the wrong language name. An ATX heading beginning with `## ` is used, while a bare `#` remains compatible with VIBEE comments.' },
  { kind: 'p', text: 'TOML is identified by a section header such as `[section]` together with a `key = "value"` shape. The order is deliberately explicit: the diagnostic should name the dialect that made the file invalid for this generator, not merely report an empty result.' },
  { kind: 'h', text: 'The permissive path is still intentional' },
  { kind: 'p', text: 'Ten files beginning with comments and 3 nearly empty files remain on the old path. The PR chooses a false-positive-resistant boundary: a recognised Markdown, TOML, or t27 shape is rejected with a named error, while an unrecognised file is not promoted to a new language by guesswork.' },
  { kind: 'h', text: 'What the merged checks report' },
  { kind: 'ul', items: [
    '`zig build codegen-corpus`: exit code 0, with no reported regressions.',
    '`zig build test`: exit code 0.',
    '`zig build astcheck`: exit code 0.',
    '`zig fmt --check src/ tools/`: exit code 0.',
  ] },
  { kind: 'h', text: 'What is established, and what is not' },
  { kind: 'p', text: 'The merged PR establishes a more specific software diagnostic for three recognised dialects that share `.tri`, and preserves the documented permissive behaviour for files that do not match those shapes. This is a compiler and corpus-gate result.' },
  { kind: 'ul', items: [
    'The counts and command results are reported by PR #793; they were not independently rerun in this blog run.',
    'The change does not establish FPGA or AX7203 behaviour, timing, energy, model quality, or a physical-chip result.',
    'The detector is pattern-based; it is not a complete parser or proof that every `.tri` file has been classified.',
    'The result says nothing about the 109-format numeric catalogue or about accuracy comparisons with takum.',
  ] },
]

export const ruBody: Block[] = [
  { kind: 'p', text: '[отчёт в смерженном PR #793] Генератор VIBEE теперь различает входы Markdown, TOML и t27, которые делят расширение `.tri`, вместо молчаливой обработки их как пустых VIBEE-модулей. Нераспознанные файлы сохраняют прежний путь.' },
  { kind: 'p', text: 'Это исправление границы парсера, а не заявление о новом языке. В отчёте PR корпус разбит так: 1 065 YAML-файлов VIBEE, 14 t27-блоков, 32 Markdown-файла, 13 TOML-файлов, 10 файлов с комментариями в начале и 3 практически пустых файла — всего 1 137 файлов.' },
  { kind: 'h', text: 'Пустой модуль с нулём behaviours не был безобидным результатом' },
  { kind: 'p', text: '[отчёт проверки] До изменения каждый не-YAML-вход на этом пути давал `Types: 0, Behaviors: 0`, записывал болванку и завершался с кодом 0. Корпусный гейт мог поэтому принять пустую интерпретацию за корректную спеку без behaviours.' },
  { kind: 'p', text: 'Смерженное изменение сообщает об отказе по имени для 62 файлов и о продолжении обработки 1 075 файлов; в отчёте PR регрессий корпусного гейта нет. Таблица корпуса объясняет распознанные формы, но не утверждает, что теперь классифицирован каждый `.tri`-файл.' },
  { kind: 'h', text: 'Порядок распознавания меняет сообщение об ошибке' },
  { kind: 'p', text: '[отчёт PR #793] Markdown проверяется раньше t27. `specs/storm_main.tri` — Markdown-документ с Zig-функцией `executeStormCommand`; маркеры t27 могли сработать первыми и назвать язык неправильно. Используется ATX-заголовок, начинающийся с `## `, а одиночный `#` оставлен совместимым с комментариями VIBEE.' },
  { kind: 'p', text: 'TOML распознаётся по заголовку секции вроде `[section]` вместе с формой `key = "value"`. Порядок проверок задан явно: диагностика должна назвать диалект, из-за которого файл непригоден для этого генератора, а не просто сообщить о пустом результате.' },
  { kind: 'h', text: 'Разрешающий путь оставлен намеренно' },
  { kind: 'p', text: 'Десять файлов, начинающихся с комментариев, и 3 почти пустых файла остаются на прежнем пути. PR выбирает границу с защитой от ложных отказов: распознанная форма Markdown, TOML или t27 получает именную ошибку, а нераспознанный файл не объявляется новым языком по догадке.' },
  { kind: 'h', text: 'Что сообщает проверка смерженного PR' },
  { kind: 'ul', items: [
    '`zig build codegen-corpus`: код возврата 0, регрессий в отчёте нет.',
    '`zig build test`: код возврата 0.',
    '`zig build astcheck`: код возврата 0.',
    '`zig fmt --check src/ tools/`: код возврата 0.',
  ] },
  { kind: 'h', text: 'Что установлено, а что нет' },
  { kind: 'p', text: 'Смерженный PR устанавливает более точную программную диагностику для трёх распознанных диалектов с общим `.tri` и сохраняет описанное разрешающее поведение для форм, которые не совпадают с этими признаками. Это результат компилятора и корпусного гейта.' },
  { kind: 'ul', items: [
    'Числа и результаты команд приведены по отчёту PR #793; в этом запуске блога они независимо не повторялись.',
    'Изменение не устанавливает поведение FPGA или AX7203, timing, энергию, качество модели или результат на физическом кристалле.',
    'Детектор основан на признаках; это не полный парсер и не доказательство классификации каждого `.tri`-файла.',
    'Результат ничего не говорит о каталоге числовых форматов из 109 форматов или о сравнении точности с takum.',
  ] },
]

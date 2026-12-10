import json, os, re
L = []  # lessons
def add(**k): L.append(k)

add(id="vb-what-is-a-site", n=1,
 title="Vibecoding 1: a website is a file the browser draws",
 desc="Type an address, the browser fetches a plain text file and draws it as a page. See the address, the whole file and the drawn page, then make your own.",
 hook="A website is a text file at an address; the browser draws it.",
 alt="Three views of one site: the address typed in the browser bar, the plain text file, and the drawn page with a heading and two lines",
 card=["Address","File","Page"],
 caption="One site, three views", head=["View","What you see"],
 rows=[
  ["Address","An address is like a house address. You type it into the top line of the browser (a browser is a program for sites: Chrome, Safari, Yandex Browser). The browser goes to this address and takes the file from there."],
  ["File","The whole file is plain text you can type in any editor: <!doctype html> <meta charset=\"utf-8\"> <title>My page</title> <h1>Hi! My name is Dima</h1> <p>This is my first page.</p> Words in angle brackets are hints for the browser: h1 means a big heading, p means a paragraph. They are called tags. The rest is your text."],
  ["Page","This is what the browser drew from the file. A website is one or many such pages."]],
 flow_title="Do it yourself",
 steps=[
  "Open a plain text editor: on Windows it is Notepad, on Mac it is TextEdit (in the Format menu choose Plain text).",
  "Copy the text from the File view into it and replace Dima with your own name.",
  "Save the file on the desktop as privet.html.",
  "Double-click privet.html: it opens in your browser."],
 note="Result: your first page with your own name opened in the browser. Next comes lesson 2: what is code.",
 ru=dict(caption="Сайт в трёх видах", head=["Часть","Что ты видишь"],
  rows=[
   ["Адрес","Адрес — как адрес дома. Ты пишешь его в верхней строке браузера (браузер — это программа для сайтов: Chrome, Safari, Яндекс Браузер). Браузер идёт по этому адресу и забирает оттуда файл."],
   ["Файл","Вот весь файл. Это обычный текст, его можно набрать в любом редакторе: <!doctype html> <meta charset=\"utf-8\"> <title>Моя страница</title> <h1>Привет! Меня зовут Дима</h1> <p>Это моя первая страница.</p> <p>Я люблю рисовать и слушать музыку.</p> Слова в угловых скобках — подсказки для браузера: <h1> значит «большой заголовок», <p> значит «абзац». Их называют тегами. Остальное — твой текст."],
   ["Страница","Это браузер нарисовал из файла. Сайт — это одна или много таких страниц."]],
  flow_title="Сделай сам",
  steps=[
   "Открой простой текстовый редактор: на Windows это Блокнот, на Mac это TextEdit (в меню Формат выбери «Простой текст»).",
   "Скопируй туда текст со вкладки «2. Файл» и замени «Дима» на своё имя.",
   "Сохрани файл на рабочий стол под именем privet.html.",
   "Двойным щелчком открой файл privet.html: он откроется в браузере."],
  note="Результат: в браузере открылась твоя первая страница с твоим именем."))

add(id="vb-what-is-code", n=2,
 title="Vibecoding 2: change one word in the code",
 desc="Code is exact text for the computer: change one word, the page changes. Add one hobby to the lesson 1 file, save, refresh, and the new line appears.",
 hook="One new word in the code, one new line on the page.",
 alt="Before and after one edit: the file gains the word swimming and the drawn page gains a matching list line",
 card=["Was","Change","After"],
 caption="One word changes the page", head=["Step","What happens"],
 rows=[
  ["Before","The lesson 1 file and what the browser draws from it."],
  ["Change","One line changes. Was: <p>I love drawing and listening to music.</p> Now: <p>I love drawing, listening to music and swimming.</p>"],
  ["After","One new word in the code and the page has a new line. The computer does exactly what is written, no more and no less, so code is written precisely: one extra or missing bracket breaks the page."]],
 flow_title="Do it yourself",
 steps=[
  "Open your privet.html in a text editor (right-click, Open with, Notepad or TextEdit).",
  "Add one hobby of yours to the last line and save the file.",
  "Go back to your page in the browser and refresh it: F5 on Windows or Cmd+R on Mac."],
 note="Result: your page now shows the line you added to the code. Next comes lesson 3: what is an AI assistant.",
 ru=dict(caption="Одно слово меняет страницу", head=["Шаг","Что происходит"],
  rows=[
   ["Было","Файл из урока 1 и то, что из него рисует браузер."],
   ["Меняем","Меняем одну строку. Было: <p>Я люблю рисовать и слушать музыку.</p> Стало: <p>Я люблю рисовать, слушать музыку и плавать.</p>"],
   ["Стало","Одно новое слово в коде — и на странице новая строка. Компьютер делает ровно то, что написано, — не больше и не меньше. Поэтому код пишут точно: одна лишняя или пропущенная скобка ломает страницу."]],
  flow_title="Сделай сам",
  steps=[
   "Открой свой файл privet.html в текстовом редакторе (правый щелчок, Открыть с помощью, Блокнот или TextEdit).",
   "Допиши в последнюю строку одно своё увлечение и сохрани файл.",
   "Вернись в браузер со своей страницей и обнови её: клавиша F5 на Windows или Cmd+R на Mac."],
  note="Результат: на твоей странице появилась строка, которую ты дописал(а) в код."))

add(id="vb-ai-assistant", n=3,
 title="Vibecoding 3: an AI assistant writes the code",
 desc="You describe the page in plain words, the assistant writes the HTML, the browser draws it, and you always check the result against what you asked for.",
 hook="Ask in words, get a page; the check stays with you.",
 alt="Three views: plain words about a cat page, the HTML the assistant wrote, and the drawn page with heading and two sentences",
 card=["Ask","Answer","Result"],
 caption="Ask, answer, result", head=["Step","What you do"],
 rows=[
  ["Ask","Plain words, no code. The main thing is to say exactly what you want to see: who the page is about and what is written on it. For example: a page about my cat Murka, a big heading and two sentences about her."],
  ["Answer","The assistant writes the code: <!doctype html> <meta charset=\"utf-8\"> <title>My cat Murka</title> <h1>My cat Murka</h1> <p>Murka is ginger and loves sleeping in the sun.</p> <p>She is three years old.</p>"],
  ["Result","The assistant wrote the code, the browser drew the page. The check: the heading is there, both sentences are there."]],
 flow_title="Do it yourself",
 steps=[
  "Open any AI chat you know how to use (for example GigaChat, Alice, ChatGPT or Claude).",
  "Ask for a page about your pet, city or hobby, in your own words, like in the Ask view.",
  "Copy the code from the answer into a text editor and save it as privet2.html.",
  "Double-click privet2.html and check: is everything you asked for there?"],
 note="The assistant does not see your cat and does not know what you want until you say it. It can be wrong, so the result is always checked with your own eyes. Next comes lesson 4: what is vibecoding.",
 ru=dict(caption="Просим, ответ, результат", head=["Шаг","Что ты делаешь"],
  rows=[
   ["Просим","Это обычные слова, без кода. Главное — сказать, что именно ты хочешь увидеть: о ком страница и что на ней написано. Например: страница про мою кошку Мурку, большой заголовок и два предложения про неё."],
   ["Ответ","Ассистент пишет код: <!doctype html> <meta charset=\"utf-8\"> <title>Кошка Мурка</title> <h1>Моя кошка Мурка</h1> <p>Мурка рыжая и очень любит спать на солнце.</p> <p>Ей три года.</p>"],
   ["Результат","Код написал ассистент, страницу нарисовал браузер. Проверка: заголовок есть, оба предложения есть."]],
  flow_title="Сделай сам",
  steps=[
   "Открой любой чат с ИИ, которым умеешь пользоваться (например, GigaChat, Алиса, ChatGPT или Claude).",
   "Попроси страницу про своего питомца, город или хобби — своими словами, как во вкладке «1. Просим».",
   "Скопируй код из ответа в текстовый редактор и сохрани как privet2.html.",
   "Двойным щелчком открой privet2.html и проверь: есть ли всё, что ты просил(а)?"],
  note="Ассистент не видит твою кошку и не знает, чего ты хочешь, пока ты не скажешь. Он может ошибаться — поэтому результат всегда проверяют глазами."))

add(id="vb-what-is-vibecoding", n=4,
 title="Vibecoding 4: vibecoding is a loop with a check",
 desc="You describe in words, the AI writes the code, you check the page against your request and ask for a fix. One loop later all three points are on the page.",
 hook="Describe, get code, check, ask to fix - then repeat.",
 alt="The vibecoding loop: describe, get code, check, ask to fix, and a page showing all three asked points after one fix",
 card=["1. Describe","3. Check","4. Fix"],
 caption="First try, check, second try", head=["Step","What happens"],
 rows=[
  ["First try","You asked for three points and the AI answered with code. Compare with the request: three points were asked, the page shows two. Swimming got lost."],
  ["Check","That is normal: an AI often slips on small things. You do not hunt the bug in the code. You look at the page and say what is missing."],
  ["Second try","After one fix: three points, as asked. One loop of vibecoding is done."]],
 flow_title="The vibecoding loop",
 steps=[
  "Describe in words what you want.",
  "Get the code from the AI.",
  "Check the result against your request.",
  "Ask the AI to fix what is missing, then repeat."],
 note="The page from the loop: <h1>What I love</h1> with the list Drawing, Music, Swimming. Next comes module 2, First project: lesson 5, your first page.",
 ru=dict(caption="Первая попытка, проверка, вторая попытка", head=["Шаг","Что происходит"],
  rows=[
   ["Первая попытка","Просили три пункта — ИИ ответил кодом. Сравни с просьбой: просили три пункта, на странице два. «Плавать» потерялось."],
   ["Проверка","Это нормально: ИИ часто ошибается в мелочах. Ты не ищешь ошибку в коде — ты смотришь на страницу и говоришь, чего не хватает."],
   ["Вторая попытка","После одной поправки: три пункта, как просили. Один круг вайбкодинга пройден."]],
  flow_title="Цикл вайбкодинга",
  steps=[
   "Опиши словами, что ты хочешь.",
   "Получи код от ИИ.",
   "Проверь результат против своей просьбы.",
   "Попроси ИИ поправить то, чего не хватает, и повтори."],
  note="Страница из цикла: <h1>Что я люблю</h1> со списком Рисовать, Музыку, Плавать."))

def esc(s): return s.replace('\\','\\\\').replace('"','\\"')
def spec(l):
    cells=[c for r in l["rows"] for c in r]
    cols=2; rows=len(l["rows"]); n=len(cells); fs=len(l["steps"])
    m=l["id"].replace('-','_')
    ds=f'pub const DATA_SOURCES : [2]str = [\n  "The lesson text of this page, which this spec carries",\n  "The vibecoding rail on /ru/, lesson {l["n"]:02d} of 27",\n];'
    return f'''; specs/widgets/{l["id"]}.t27 -- widget spec of vibecoding lesson {l["n"]:02d}. The page is
; generated by scripts/widget-pages-from-spec.mjs from this spec; the shared
; infographic kit renders the words. Russian words live in
; apps/website/i18n/widgets.ru.json and swap in with ?lang=ru.
module widget_{m};

pub const KIND : str = "widget-tool";
pub const ID : str = "{l['id']}";
pub const TITLE : str = "{esc(l['title'])}";
pub const DESCRIPTION : str = "{esc(l['desc'])}";
pub const IMAGE_ALT : str = "{esc(l['alt'])}";
pub const HOOK : str = "{esc(l['hook'])}";
pub const CATEGORY : str = "compiler";
{ds}
pub const READS_LOCAL_FILES : bool = false;
pub const SENDS_NOTHING : bool = true;

pub const SAY_TABLE_CAPTION : str = "{esc(l['caption'])}";
pub const SAY_TABLE_HEAD : [2]str = [{", ".join(f'"{esc(h)}"' for h in l["head"])}];
pub const SAY_TABLE_CELLS : [{n}]str = [{", ".join(f'\n  "{esc(c)}"' for c in cells)},];
pub const K_TABLE_COLS : u8 = {cols};
pub const K_TABLE_ROWS : u8 = {rows};
pub const K_TABLE_CELLS : u16 = {n};
pub const SAY_FLOW_TITLE : str = "{esc(l['flow_title'])}";
pub const SAY_FLOW_STEPS : [{fs}]str = [{", ".join(f'\n  "{esc(s)}"' for s in l["steps"])},];
pub const K_FLOW_STEPS : u8 = {fs};
pub const SAY_NOTE : str = "{esc(l['note'])}";

test the_cells_fill_whole_rows {{ assert K_TABLE_CELLS == K_TABLE_COLS * K_TABLE_ROWS; }}
test the_table_has_a_body {{ assert K_TABLE_ROWS >= 1; assert K_TABLE_COLS == 2; }}
test the_flow_has_steps {{ assert K_FLOW_STEPS >= 1; assert K_FLOW_STEPS <= 100; }}
'''
written=[]
for l in L:
    p=f'specs/widgets/{l["id"]}.t27'
    open(p,'w').write(spec(l)); written.append(p)
    os.makedirs(f'public/widgets/{l["id"]}',exist_ok=True)
    open(f'public/widgets/{l["id"]}/tool.js','w').write(
      f'// {l["id"]}: one widget, one spec. The shared infographic kit renders the words.\n'
      "import '../infographic.js';\n")
    # card source
    tl=len(l["title"]); fs=74 if tl<=44 else 56
    row=''.join(f'<b>{c}</b>' for c in l["card"])
    open(f'build/lesson-standard/card-src/{l["id"]}.html','w').write(
f'''<!doctype html><html><head><meta charset="utf-8"><style>
body{{margin:0;background:#fff;color:#000;font-family:ui-monospace,Menlo,monospace;display:flex;flex-direction:column;justify-content:center;padding:0 90px}}
.lab{{font-size:26px;letter-spacing:.2em;text-transform:uppercase;color:#555;margin:0 0 28px}}
h1{{font-size:{fs}px;line-height:1.12;margin:0 0 34px;font-weight:700}}
.hook{{font-size:34px;line-height:1.4;margin:0;color:#000}}
.row{{display:flex;gap:60px;margin-top:44px;font-size:30px}}
.row b{{border:2px solid #000;padding:8px 22px}}
</style></head><body>
<p class="lab">Trinity S&sup3;AI &middot; Vibecoding {l["n"]}</p>
<h1>{l["title"].split(": ",1)[1]}</h1>
<p class="hook">{l["hook"]}</p>
<div class="row">{row}</div>
</body></html>
''')
# RU bundle
b=json.load(open('i18n/widgets.ru.json'))
for l in L:
    r=l["ru"]; cells=[c for row in r["rows"] for c in row]
    b["widgets"][l["id"]]={
      "SAY_TABLE_CAPTION": r["caption"],
      "SAY_TABLE_HEAD": r["head"],
      "SAY_TABLE_CELLS": cells,
      "SAY_FLOW_TITLE": r["flow_title"],
      "SAY_FLOW_STEPS": r["steps"],
      "SAY_NOTE": r["note"]}
open('i18n/widgets.ru.json','w').write(json.dumps(b,indent=2,ensure_ascii=False)+'\n')
# self checks
bad=[]
for l in L:
    s=open(f'specs/widgets/{l["id"]}.t27').read()
    if not s.isascii(): bad.append((l["id"],'non-ascii in spec'))
    if len(l["title"])>70: bad.append((l["id"],"TITLE"))
    if len(l["desc"])>200: bad.append((l["id"],"DESC"))
    if len(l["hook"])>160: bad.append((l["id"],"HOOK"))
    if len(l["alt"])>420: bad.append((l["id"],"ALT"))
    rb=json.load(open('i18n/widgets.ru.json'))["widgets"][l["id"]]
    en=json.loads('{"h":%s,"c":%s,"f":%s}'%(json.dumps(l["head"]),json.dumps([c for r in l["rows"] for c in r]),json.dumps(l["steps"])))
    if len(rb["SAY_TABLE_HEAD"])!=len(en["h"]) or len(rb["SAY_TABLE_CELLS"])!=len(en["c"]) or len(rb["SAY_FLOW_STEPS"])!=len(en["f"]):
        bad.append((l["id"],'RU shape mismatch'))
print('specs written:',len(written), ' '.join(w.split('/')[2] for w in written))
print('self-check bad:',bad)
print('bundle widgets total:',len(json.load(open('i18n/widgets.ru.json'))["widgets"]))

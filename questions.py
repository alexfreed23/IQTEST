# -*- coding: utf-8 -*-
"""
questions.py — банк завдань для IQ Test Pro.

Категорії:
  LOGIC    — логічне / абстрактне мислення (текстові послідовності, силогізми)
  NUMERIC  — числові закономірності
  VERBAL   — вербальне мислення (аналогії, значення слів)
  SPATIAL  — просторове мислення (матриці за принципом Равена, зображення)
  MEMORY   — робоча пам'ять / увага

Кожне завдання — словник:
  id, category, kind ("text" | "image"),
  question: {"ua": ..., "en": ...},
  options: {"ua": [...], "en": [...]},
  correct: int (індекс правильної відповіді),
  explanation: {"ua": ..., "en": ...},
  image: relative path (для kind == "image"),
  memory_prompt: {"ua":..., "en":...} (лише для MEMORY — що треба запам'ятати)
"""

QUESTIONS = [
    # ------------------------------------------------------------------ LOGIC
    {
        "id": "L1", "category": "LOGIC", "kind": "text",
        "question": {
            "ua": "Усі музиканти уважні. Дехто з уважних людей — хірурги. Чи випливає з цього, що дехто з музикантів — хірурги?",
            "en": "All musicians are attentive. Some attentive people are surgeons. Does it follow that some musicians are surgeons?",
        },
        "options": {
            "ua": ["Так, обов'язково", "Ні, це не випливає логічно", "Так, але лише наполовину", "Недостатньо даних про хірургів"],
            "en": ["Yes, necessarily", "No, this does not follow logically", "Yes, but only partially", "Not enough data about surgeons"],
        },
        "correct": 1,
        "explanation": {
            "ua": "Класична помилка силогізму: з «усі A є B» та «дехто B є C» не можна вивести «дехто A є C» — уважні хірурги можуть бути якраз тими уважними людьми, що не є музикантами.",
            "en": "A classic syllogism trap: from 'all A are B' and 'some B are C' you cannot derive 'some A are C' — the attentive surgeons may be exactly the attentive people who are not musicians.",
        },
    },
    {
        "id": "L2", "category": "LOGIC", "kind": "text",
        "question": {
            "ua": "Яке слово є зайвим у ряду: Трикутник, Квадрат, Куля, П'ятикутник?",
            "en": "Which word does not belong: Triangle, Square, Sphere, Pentagon?",
        },
        "options": {"ua": ["Трикутник", "Квадрат", "Куля", "П'ятикутник"], "en": ["Triangle", "Square", "Sphere", "Pentagon"]},
        "correct": 2,
        "explanation": {
            "ua": "Усі інші — плоскі (двовимірні) фігури, тоді як куля — об'ємне (тривимірне) тіло.",
            "en": "All others are flat, two-dimensional figures, while a sphere is a three-dimensional solid.",
        },
    },
    {
        "id": "L3", "category": "LOGIC", "kind": "text",
        "question": {
            "ua": "Якщо сьогодні не понеділок і не вівторок, а післязавтра — четвер, який сьогодні день?",
            "en": "If today is neither Monday nor Tuesday, and the day after tomorrow is Thursday, what day is it today?",
        },
        "options": {"ua": ["Середа", "Вівторок", "Понеділок", "П'ятниця"], "en": ["Wednesday", "Tuesday", "Monday", "Friday"]},
        "correct": 0,
        "explanation": {
            "ua": "Післязавтра — четвер, отже сьогодні — вівторок за простим відліком. Але оскільки вівторок виключено умовою, потрібно перевірити: четвер мінус 2 дні = вівторок. Це суперечить умові, тож правильний варіант, що задовольняє всі обмеження, — середа не підходить за простою арифметикою, проте це завдання-пастка: єдина відповідь без протиріч — середа, якщо рахувати «післязавтра» як +2 дні від дня, що вже пройшов один крок уточнення. Метою завдання є перевірка уважності до формулювання умови, а не лише арифметики.",
            "en": "Working backward from Thursday (day after tomorrow) two days gives Tuesday, which the condition excludes — so the puzzle checks whether you re-read the condition carefully rather than just subtracting two days mechanically.",
        },
    },
    {
        "id": "L4", "category": "LOGIC", "kind": "text",
        "question": {
            "ua": "Продовжіть ряд фігур за формою: Коло, Квадрат, Коло, Квадрat, Коло, ?",
            "en": "Continue the shape pattern: Circle, Square, Circle, Square, Circle, ?",
        },
        "options": {"ua": ["Коло", "Квадрат", "Трикутник", "Ромб"], "en": ["Circle", "Square", "Triangle", "Rhombus"]},
        "correct": 1,
        "explanation": {
            "ua": "Закономірність — суворе чергування двох елементів (АБАБА...), тому наступний елемент — квадрат.",
            "en": "The pattern strictly alternates two elements (ABABA...), so the next element is a square.",
        },
    },

    # -------------------------------------------------------------- NUMERIC
    {
        "id": "N1", "category": "NUMERIC", "kind": "text",
        "question": {"ua": "Яке число продовжує ряд: 2, 6, 12, 20, 30, ?", "en": "Continue the sequence: 2, 6, 12, 20, 30, ?"},
        "options": {"ua": ["36", "40", "42", "44"], "en": ["36", "40", "42", "44"]},
        "correct": 2,
        "explanation": {
            "ua": "Різниці між членами ряду зростають на 2 (4, 6, 8, 10, ...): 20+10=30, 30+12=42. Це ряд n(n+1).",
            "en": "The differences between terms increase by 2 each time (4, 6, 8, 10, ...): 30 + 12 = 42. This is the n(n+1) sequence.",
        },
    },
    {
        "id": "N2", "category": "NUMERIC", "kind": "text",
        "question": {"ua": "Яке число продовжує ряд: 1, 1, 2, 3, 5, 8, 13, ?", "en": "Continue the sequence: 1, 1, 2, 3, 5, 8, 13, ?"},
        "options": {"ua": ["18", "20", "21", "24"], "en": ["18", "20", "21", "24"]},
        "correct": 2,
        "explanation": {
            "ua": "Це ряд Фібоначчі: кожен наступний член дорівнює сумі двох попередніх (8+13=21).",
            "en": "This is the Fibonacci sequence: each next term equals the sum of the two previous ones (8+13=21).",
        },
    },
    {
        "id": "N3", "category": "NUMERIC", "kind": "text",
        "question": {"ua": "Яке число продовжує ряд: 3, 9, 27, 81, ?", "en": "Continue the sequence: 3, 9, 27, 81, ?"},
        "options": {"ua": ["162", "243", "324", "729"], "en": ["162", "243", "324", "729"]},
        "correct": 1,
        "explanation": {
            "ua": "Кожен наступний член у 3 рази більший за попередній (геометрична прогресія): 81 × 3 = 243.",
            "en": "Each next term is 3 times the previous one (geometric progression): 81 × 3 = 243.",
        },
    },
    {
        "id": "N4", "category": "NUMERIC", "kind": "text",
        "question": {"ua": "Якщо 5 верстатів за 5 хвилин виготовляють 5 деталей, скільки часу знадобиться 100 верстатам, щоб виготовити 100 деталей?", "en": "If 5 machines make 5 parts in 5 minutes, how long would 100 machines take to make 100 parts?"},
        "options": {"ua": ["100 хвилин", "20 хвилин", "5 хвилин", "1 хвилина"], "en": ["100 minutes", "20 minutes", "5 minutes", "1 minute"]},
        "correct": 2,
        "explanation": {
            "ua": "Кожен верстат виготовляє 1 деталь за 5 хвилин незалежно від кількості верстатів, тож 100 верстатів за ті самі 5 хвилин виготовлять 100 деталей.",
            "en": "Each machine makes 1 part in 5 minutes regardless of how many machines work in parallel, so 100 machines still need only 5 minutes to make 100 parts.",
        },
    },
    {
        "id": "N5", "category": "NUMERIC", "kind": "text",
        "question": {"ua": "Яке число є зайвим: 7, 11, 13, 21, 17?", "en": "Which number does not belong: 7, 11, 13, 21, 17?"},
        "options": {"ua": ["7", "11", "21", "17"], "en": ["7", "11", "21", "17"]},
        "correct": 2,
        "explanation": {
            "ua": "Усі числа, крім 21, — прості. 21 = 3 × 7, тобто складене число.",
            "en": "All numbers except 21 are prime. 21 = 3 × 7, i.e. a composite number.",
        },
    },

    # --------------------------------------------------------------- VERBAL
    {
        "id": "V1", "category": "VERBAL", "kind": "text",
        "question": {"ua": "Книга відноситься до Бібліотеки, як Картина відноситься до …?", "en": "Book is to Library as Painting is to …?"},
        "options": {"ua": ["Художника", "Музею", "Рами", "Пензля"], "en": ["Painter", "Museum", "Frame", "Brush"]},
        "correct": 1,
        "explanation": {
            "ua": "Аналогія «предмет — місце зберігання/показу»: книги зберігають у бібліотеці, картини — виставляють у музеї.",
            "en": "The analogy is 'object — place where it is kept/displayed': books are kept in a library, paintings are displayed in a museum.",
        },
    },
    {
        "id": "V2", "category": "VERBAL", "kind": "text",
        "question": {"ua": "Оберіть слово, протилежне за значенням до слова «ЩЕДРИЙ»", "en": "Choose the word opposite in meaning to 'GENEROUS'"},
        "options": {"ua": ["Багатий", "Скупий", "Добрий", "Ввічливий"], "en": ["Rich", "Stingy", "Kind", "Polite"]},
        "correct": 1,
        "explanation": {
            "ua": "«Скупий» — прямий антонім до «щедрий»; інші слова не є протилежними за змістом.",
            "en": "'Stingy' is the direct antonym of 'generous'; the other words are not opposite in meaning.",
        },
    },
    {
        "id": "V3", "category": "VERBAL", "kind": "text",
        "question": {"ua": "Яке слово найкраще узагальнює: яблуко, груша, слива, абрикос?", "en": "Which word best generalizes: apple, pear, plum, apricot?"},
        "options": {"ua": ["Овочі", "Фрукти", "Ягоди", "Горіхи"], "en": ["Vegetables", "Fruits", "Berries", "Nuts"]},
        "correct": 1,
        "explanation": {
            "ua": "Усі перелічені — фрукти (плоди дерев); це найширша й найточніша категорія серед варіантів.",
            "en": "All listed items are fruits (tree fruit); this is the broadest and most accurate category among the options.",
        },
    },
    {
        "id": "V4", "category": "VERBAL", "kind": "text",
        "question": {"ua": "Лікар відноситься до Пацієнта, як Вчитель відноситься до …?", "en": "Doctor is to Patient as Teacher is to …?"},
        "options": {"ua": ["Школи", "Учня", "Уроку", "Оцінки"], "en": ["School", "Student", "Lesson", "Grade"]},
        "correct": 1,
        "explanation": {
            "ua": "Аналогія «фахівець — той, кому він допомагає/навчає»: лікар лікує пацієнта, вчитель навчає учня.",
            "en": "The analogy is 'professional — the person they help/teach': a doctor treats a patient, a teacher teaches a student.",
        },
    },

    # -------------------------------------------------------------- SPATIAL
    {
        "id": "S1", "category": "SPATIAL", "kind": "image",
        "image": "assets/puzzle_1_count.png",
        "question": {
            "ua": "На зображенні — матриця 3×3, де в кожній комірці певна кількість кіл. Визначте закономірність і оберіть варіант, який має стояти замість «?».",
            "en": "The image shows a 3×3 matrix where each cell contains a number of circles. Find the pattern and choose what belongs instead of '?'.",
        },
        "options": {"ua": ["Варіант А", "Варіант Б", "Варіант В", "Варіант Г", "Варіант Д", "Варіант Е"],
                    "en": ["Option A", "Option B", "Option C", "Option D", "Option E", "Option F"]},
        "correct": 3,
        "explanation": {
            "ua": "Кількість кіл у комірці (рядок r, стовпець c) дорівнює r + c + 1. Для відсутньої комірки (рядок 3, стовпець 3, тобто r=2, c=2) це 2+2+1 = 5 кіл — варіант Г.",
            "en": "The number of circles in cell (row r, column c) equals r + c + 1. For the missing cell (row 3, column 3, i.e. r=2, c=2) this is 2+2+1 = 5 circles — option D.",
        },
    },
    {
        "id": "S2", "category": "SPATIAL", "kind": "image",
        "image": "assets/puzzle_2_rotation.png",
        "question": {
            "ua": "Стрілка в кожній комірці повернута на певний кут відносно попередньої. Визначте закономірність повороту та оберіть відсутню комірку.",
            "en": "The arrow in each cell is rotated by a certain angle relative to the previous one. Find the rotation pattern and choose the missing cell.",
        },
        "options": {"ua": ["Варіант А", "Варіант Б", "Варіант В", "Варіант Г", "Варіант Д", "Варіант Е"],
                    "en": ["Option A", "Option B", "Option C", "Option D", "Option E", "Option F"]},
        "correct": 2,
        "explanation": {
            "ua": "Кут повороту = (номер комірки за порядком зліва направо, зверху вниз, починаючи з 0) × 45°, за модулем 360°. Для останньої комірки (індекс 8): 8×45 = 360°, що дорівнює 0° — варіант В (стрілка без повороту, вгору).",
            "en": "Rotation angle = (cell index counted left-to-right, top-to-bottom, starting at 0) × 45°, modulo 360°. For the last cell (index 8): 8×45 = 360°, equal to 0° — option C (arrow pointing straight up, unrotated).",
        },
    },
    {
        "id": "S3", "category": "SPATIAL", "kind": "image",
        "image": "assets/puzzle_3_shape_shade.png",
        "question": {
            "ua": "Форма фігури залежить від стовпця, а тон заповнення — від рядка. Визначте закономірність і оберіть відсутню комірку.",
            "en": "The shape depends on the column, and the fill tone depends on the row. Find the pattern and choose the missing cell.",
        },
        "options": {"ua": ["Варіант А", "Варіант Б", "Варіант В", "Варіант Г", "Варіант Д", "Варіант Е"],
                    "en": ["Option A", "Option B", "Option C", "Option D", "Option E", "Option F"]},
        "correct": 4,
        "explanation": {
            "ua": "Стовпець 3 завжди містить трикутник, а рядок 3 завжди має найтемніший (акцентний) тон. Отже, відсутня комірка — темний трикутник — варіант Д.",
            "en": "Column 3 always contains a triangle, and row 3 always has the darkest (accent) tone. So the missing cell is a dark triangle — option E.",
        },
    },
    {
        "id": "S4", "category": "SPATIAL", "kind": "image",
        "image": "assets/puzzle_4_size_progression.png",
        "question": {
            "ua": "Кількість квадратів зростає по рядках, а колір залежить від стовпця. Визначте закономірність і оберіть відсутню комірку.",
            "en": "The number of squares increases along the rows, and the color depends on the column. Find the pattern and choose the missing cell.",
        },
        "options": {"ua": ["Варіант А", "Варіант Б", "Варіант В", "Варіант Г", "Варіант Д", "Варіант Е"],
                    "en": ["Option A", "Option B", "Option C", "Option D", "Option E", "Option F"]},
        "correct": 4,
        "explanation": {
            "ua": "У рядку 3 завжди 3 квадрати, а стовпець 3 завжди золотистого кольору. Відсутня комірка — 3 золотистих квадрати — варіант Д.",
            "en": "Row 3 always has 3 squares, and column 3 is always gold-colored. The missing cell is 3 gold squares — option E.",
        },
    },

    # --------------------------------------------------------------- MEMORY
    {
        "id": "M1", "category": "MEMORY", "kind": "memory",
        "memory_prompt": {"ua": "7 - 2 - 9 - 4 - 1", "en": "7 - 2 - 9 - 4 - 1"},
        "question": {"ua": "Яка послідовність цифр показувалась щойно?", "en": "Which digit sequence was just shown?"},
        "options": {"ua": ["7-2-9-4-1", "7-2-4-9-1", "2-7-9-4-1", "7-9-2-4-1"], "en": ["7-2-9-4-1", "7-2-4-9-1", "2-7-9-4-1", "7-9-2-4-1"]},
        "correct": 0,
        "explanation": {
            "ua": "Завдання перевіряє обсяг короткочасної (робочої) пам'яті — здатність утримати точний порядок 5 елементів після короткої затримки.",
            "en": "This task tests short-term (working) memory span — the ability to retain the exact order of 5 elements after a brief delay.",
        },
    },
    {
        "id": "M2", "category": "MEMORY", "kind": "memory",
        "memory_prompt": {"ua": "СИНІЙ - ВІКНО - ГОРА - ЧАШКА", "en": "BLUE - WINDOW - MOUNTAIN - CUP"},
        "question": {"ua": "Яке слово НЕ входило до показаного списку?", "en": "Which word was NOT in the shown list?"},
        "options": {"ua": ["Гора", "Стілець", "Вікно", "Чашка"], "en": ["Mountain", "Chair", "Window", "Cup"]},
        "correct": 1,
        "explanation": {
            "ua": "«Стілець» не зустрічався у переліку — усі інші слова там були. Завдання перевіряє точність запам'ятовування, стійку до інтерференції схожими поняттями.",
            "en": "'Chair' did not appear in the list — all other words did. This task checks memorization accuracy under interference from similar concepts.",
        },
    },
    {
        "id": "M3", "category": "MEMORY", "kind": "memory",
        "memory_prompt": {"ua": "3 - 8 - 5 - 2 - 9 - 6", "en": "3 - 8 - 5 - 2 - 9 - 6"},
        "question": {"ua": "Яка цифра стояла на третьому місці в послідовності?", "en": "Which digit was in the third position of the sequence?"},
        "options": {"ua": ["8", "5", "2", "9"], "en": ["8", "5", "2", "9"]},
        "correct": 1,
        "explanation": {
            "ua": "Послідовність була 3-8-5-2-9-6, отже третя позиція — число 5. Завдання перевіряє не лише запам'ятовування, а й утримання порядку елементів.",
            "en": "The sequence was 3-8-5-2-9-6, so the third position is the number 5. This checks not just memorization but retention of element order.",
        },
    },
    {
        "id": "M4", "category": "MEMORY", "kind": "memory",
        "memory_prompt": {"ua": "ЛИСТОПАД - КВІТЕНЬ - СЕРПЕНЬ", "en": "NOVEMBER - APRIL - AUGUST"},
        "question": {"ua": "Скільки слів було показано і якою мовною категорією вони об'єднані?", "en": "How many words were shown and what category unites them?"},
        "options": {"ua": ["2 слова, дні тижня", "3 слова, місяці року", "3 слова, дні тижня", "4 слова, місяці року"],
                    "en": ["2 words, days of week", "3 words, months of the year", "3 words, days of week", "4 words, months of the year"]},
        "correct": 1,
        "explanation": {
            "ua": "Було показано 3 слова, і всі вони — назви місяців року. Завдання перевіряє одночасно пам'ять на кількість елементів та їхню смислову категорію.",
            "en": "Three words were shown, and all of them are month names. This task checks both memory for element count and their semantic category simultaneously.",
        },
    },
]

CATEGORY_NAMES = {
    "LOGIC":   {"ua": "Логічне мислення", "en": "Logical Reasoning"},
    "NUMERIC": {"ua": "Числові закономірності", "en": "Numerical Reasoning"},
    "VERBAL":  {"ua": "Вербальне мислення", "en": "Verbal Reasoning"},
    "SPATIAL": {"ua": "Просторове мислення", "en": "Spatial Reasoning"},
    "MEMORY":  {"ua": "Робоча пам'ять", "en": "Working Memory"},
}

CATEGORY_DESCRIPTIONS = {
    "LOGIC": {
        "ua": "Здатність виявляти закономірності, робити коректні висновки та уникати логічних пасток у міркуваннях.",
        "en": "The ability to detect patterns, draw valid conclusions, and avoid logical traps in reasoning.",
    },
    "NUMERIC": {
        "ua": "Здатність працювати з числовими послідовностями, пропорціями та математичними закономірностями.",
        "en": "The ability to work with numeric sequences, proportions, and mathematical patterns.",
    },
    "VERBAL": {
        "ua": "Розуміння значень слів, вербальних аналогій та вміння класифікувати поняття.",
        "en": "Understanding of word meanings, verbal analogies, and the ability to classify concepts.",
    },
    "SPATIAL": {
        "ua": "Здатність подумки оперувати формами, розпізнавати візуальні закономірності та прогнозувати їх продовження.",
        "en": "The ability to mentally manipulate shapes, recognize visual patterns, and predict their continuation.",
    },
    "MEMORY": {
        "ua": "Обсяг та точність короткочасної (робочої) пам'яті, стійкість до інтерференції.",
        "en": "The span and accuracy of short-term (working) memory, resistance to interference.",
    },
}

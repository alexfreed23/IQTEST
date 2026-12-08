# -*- coding: utf-8 -*-
"""
IQ Test Pro
===========
Настільний застосунок для проходження короткого когнітивного тесту
(5 категорій: логіка, числа, вербальне мислення, просторове мислення,
робоча пам'ять) із генерацією детального HTML-звіту наприкінці.

Автор: згенеровано за запитом користувача.
Запуск:  python main.py
Вимоги:  Python 3.9+, Pillow, matplotlib, numpy   (див. requirements.txt)

ВАЖЛИВО: це освітньо-розважальний інструмент, а НЕ клінічно валідований
психометричний тест. Використовуйте результат орієнтовно.
"""

import json
import logging
import logging.handlers
import os
import random
import sys
import time
import traceback
import webbrowser
from datetime import datetime
from pathlib import Path
from tkinter import Tk, StringVar, IntVar, filedialog, messagebox
from tkinter import ttk

from PIL import Image, ImageTk

from questions import QUESTIONS, CATEGORY_NAMES
from scoring import compute_results
from report import generate_report_html

APP_VERSION = "1.1.0"
# ресурси (assets) — поруч зі скриптом або всередині зібраної програми
BASE_DIR = getattr(sys, "_MEIPASS", os.path.dirname(os.path.abspath(__file__)))
# дані користувача — у профілі (тека програми в Program Files недоступна для запису)
DATA_DIR = os.path.join(os.environ.get("APPDATA") or os.path.expanduser("~"), "IQTestPro")
HISTORY_FILE = os.path.join(DATA_DIR, "history.json")
SETTINGS_FILE = os.path.join(DATA_DIR, "settings.json")
LOG_FILE = os.path.join(DATA_DIR, "iqtest.log")
IMAGE_MAX = (540, 400)      # зображення завдань масштабуються, щоб кнопка «Далі» завжди була видима

log = logging.getLogger("iqtest")


def setup_logging():
    try:
        os.makedirs(DATA_DIR, exist_ok=True)
        h = logging.handlers.RotatingFileHandler(LOG_FILE, maxBytes=500_000, backupCount=1, encoding="utf-8")
        h.setFormatter(logging.Formatter("%(asctime)s %(levelname)s %(message)s"))
        log.addHandler(h)
        log.setLevel(logging.INFO)
    except Exception:
        pass


def _load_json(path, default):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return default


def _save_json(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    os.replace(tmp, path)


def reports_dir() -> str:
    """Звіти — у «Документи\\IQ Test Pro», щоб їх легко було знайти."""
    docs = Path.home() / "Documents"
    try:
        if sys.platform == "win32":
            import ctypes
            from ctypes import wintypes
            buf = ctypes.create_unicode_buffer(wintypes.MAX_PATH)
            if ctypes.windll.shell32.SHGetFolderPathW(None, 5, None, 0, buf) == 0 and buf.value:
                docs = Path(buf.value)          # справжня тека «Документи» (може бути перенесена)
    except Exception:
        pass
    d = docs / "IQ Test Pro"
    try:
        d.mkdir(parents=True, exist_ok=True)
        return str(d)
    except OSError:
        os.makedirs(os.path.join(DATA_DIR, "reports"), exist_ok=True)
        return os.path.join(DATA_DIR, "reports")

# ------------------------------------------------------------------ палітра
BG = "#12141C"
PANEL = "#1B1F2B"
PANEL_ALT = "#242938"
INK = "#EDEAE2"
MUTED = "#8D93A6"
GOLD = "#C9A227"
GOLD_BRIGHT = "#E8C55B"
BLUE = "#5D89D6"
LINE = "#333A4A"

MEMORY_DISPLAY_SECONDS = 6

UI = {
    "ua": {
        "app_title": "IQ Test Pro",
        "welcome": "Тест на визначення рівня IQ",
        "welcome_sub": "5 категорій завдань · ~20 запитань · займає близько 15 хвилин",
        "name_prompt": "Як до вас звертатись у звіті? (необов'язково)",
        "name_placeholder": "Ваше ім'я",
        "start_btn": "Розпочати тестування",
        "instructions_title": "Перед початком:",
        "instructions": [
            "Оберіть спокійне місце без відволікань.",
            "На кожне запитання є лише один правильний варіант.",
            "У завданнях на пам'ять текст буде показано на кілька секунд — уважно прочитайте.",
            "Результат є орієнтовним і не є клінічним діагнозом.",
        ],
        "question_of": "Питання {i} з {n}",
        "category_label": "Категорія: {cat}",
        "next_btn": "Далі →",
        "finish_btn": "Завершити та отримати звіт",
        "memory_get_ready": "Запам'ятайте, будь ласка:",
        "memory_counting": "Питання з'явиться через {t} с...",
        "select_option": "Оберіть один варіант",
        "results_title": "Тестування завершено!",
        "results_sub": "Ваш орієнтовний показник IQ:",
        "open_report_btn": "Відкрити повний звіт у браузері",
        "save_report_btn": "Зберегти звіт як...",
        "restart_btn": "Пройти тест ще раз",
        "quit_btn": "Вийти",
        "report_saved": "Звіт збережено: {path}",
        "lang_toggle": "EN",
        "history_title": "Попередні результати",
        "history_empty": "Ще немає збережених результатів.",
        "history_open": "Відкрити звіт",
        "report_missing": "Файл звіту не знайдено (можливо, його переміщено або видалено).",
        "quit_confirm": "Тест ще не завершено. Вийти? Відповіді не буде збережено.",
        "keys_hint": "Клавіші: 1–6 — вибір варіанта, Enter — далі",
        "reports_folder": "Тека зі звітами",
        "report_error": "Не вдалося зберегти звіт:\n{err}",
    },
    "en": {
        "app_title": "IQ Test Pro",
        "welcome": "IQ Assessment Test",
        "welcome_sub": "5 categories · ~20 questions · takes about 15 minutes",
        "name_prompt": "How should the report address you? (optional)",
        "name_placeholder": "Your name",
        "start_btn": "Start the test",
        "instructions_title": "Before you start:",
        "instructions": [
            "Find a quiet place free of distractions.",
            "Each question has exactly one correct answer.",
            "Memory tasks show text for a few seconds — read it carefully.",
            "The result is an estimate, not a clinical diagnosis.",
        ],
        "question_of": "Question {i} of {n}",
        "category_label": "Category: {cat}",
        "next_btn": "Next →",
        "finish_btn": "Finish and get report",
        "memory_get_ready": "Please memorize:",
        "memory_counting": "Question appears in {t}s...",
        "select_option": "Select one option",
        "results_title": "Test complete!",
        "results_sub": "Your estimated IQ score:",
        "open_report_btn": "Open full report in browser",
        "save_report_btn": "Save report as...",
        "restart_btn": "Take the test again",
        "quit_btn": "Quit",
        "report_saved": "Report saved: {path}",
        "lang_toggle": "UA",
        "history_title": "Previous results",
        "history_empty": "No saved results yet.",
        "history_open": "Open report",
        "report_missing": "Report file not found (it may have been moved or deleted).",
        "quit_confirm": "The test is not finished. Quit? Your answers will not be saved.",
        "keys_hint": "Keys: 1–6 select an option, Enter — next",
        "reports_folder": "Reports folder",
        "report_error": "Could not save the report:\n{err}",
    },
}


class IQTestApp:
    def __init__(self, root: Tk):
        self.root = root
        self.settings = _load_json(SETTINGS_FILE, {})
        self.lang = self.settings.get("lang", "ua") if self.settings.get("lang") in UI else "ua"
        self.name = self.settings.get("name", "")
        self.in_test = False
        self._after_id = None
        self.current_q = None
        self.current_order = None       # перемішаний порядок варіантів поточного питання
        self.answers = []
        self.q_index = 0
        self.selected_option = IntVar(value=-1)
        self.questions = list(QUESTIONS)
        self.start_time = None
        self._img_ref = None  # запобігти garbage collection зображення

        self._setup_style()
        self.root.title(UI[self.lang]["app_title"])
        self.root.configure(bg=BG)
        k = max(1.0, self.root.winfo_fpixels("1i") / 96)       # масштаб екрана (125 %, 150 % …)
        self.k = k
        self.root.geometry(self.settings.get("geometry") or f"{int(980 * k)}x{int(720 * k)}")
        self.root.minsize(int(760 * k), int(640 * k))
        self.root.protocol("WM_DELETE_WINDOW", self._on_close)
        self.root.report_callback_exception = self._on_tk_error
        self.root.bind("<Return>", self._on_enter)
        self.root.bind("<KP_Enter>", self._on_enter)
        for k in range(1, 7):
            self.root.bind(str(k), lambda e, i=k - 1: self._key_select(i))
            self.root.bind(f"<KP_{k}>", lambda e, i=k - 1: self._key_select(i))
        try:
            ico = os.path.join(BASE_DIR, "iqtest.ico")
            if os.path.exists(ico):
                self.root.iconbitmap(default=ico)
        except Exception:
            pass

        self.container = ttk.Frame(self.root, style="Root.TFrame")
        self.container.pack(fill="both", expand=True)

        self.show_start_screen()

    # ---------------------------------------------------------------- style
    def _setup_style(self):
        style = ttk.Style()
        try:
            style.theme_use("clam")
        except Exception:
            pass
        style.configure("Root.TFrame", background=BG)
        style.configure("Panel.TFrame", background=PANEL)
        style.configure("TLabel", background=BG, foreground=INK, font=("Segoe UI", 11))
        style.configure("Panel.TLabel", background=PANEL, foreground=INK, font=("Segoe UI", 11))
        style.configure("Title.TLabel", background=BG, foreground=INK, font=("Georgia", 22, "bold"))
        style.configure("Subtitle.TLabel", background=BG, foreground=MUTED, font=("Segoe UI", 11))
        style.configure("Category.TLabel", background=BG, foreground=GOLD, font=("Segoe UI", 10, "bold"))
        style.configure("Score.TLabel", background=BG, foreground=GOLD_BRIGHT, font=("Georgia", 40, "bold"))
        style.configure(
            "Accent.TButton",
            background=GOLD, foreground="#1B1F2B", font=("Segoe UI", 11, "bold"),
            padding=10, borderwidth=0,
        )
        style.map("Accent.TButton", background=[("active", GOLD_BRIGHT), ("disabled", MUTED)])
        style.configure(
            "Secondary.TButton",
            background=PANEL_ALT, foreground=INK, font=("Segoe UI", 10),
            padding=8, borderwidth=1,
        )
        style.map("Secondary.TButton", background=[("active", LINE)])
        style.configure(
            "TRadiobutton",
            background=PANEL, foreground=INK, font=("Segoe UI", 11), padding=6,
        )
        style.map("TRadiobutton", background=[("active", PANEL)])
        style.configure("TEntry", fieldbackground=PANEL_ALT, foreground=INK, insertcolor=INK)
        style.configure("Horizontal.TProgressbar", background=GOLD, troughcolor=PANEL_ALT, borderwidth=0)

    def t(self, key):
        return UI[self.lang][key]

    def _clear(self):
        if self._after_id:
            self.root.after_cancel(self._after_id)     # зупинити відлік пам'яті при зміні екрана
            self._after_id = None
        self.current_q = None
        for w in self.container.winfo_children():
            w.destroy()

    # ------------------------------------------------------------ desktop
    def _save_settings(self):
        if self.root.state() == "normal":
            self.settings["geometry"] = self.root.geometry()
        self.settings["lang"] = self.lang
        self.settings["name"] = self.name
        try:
            _save_json(SETTINGS_FILE, self.settings)
        except Exception as e:
            log.warning("settings: %s", e)

    def _on_close(self):
        if self.in_test and not messagebox.askyesno(self.t("app_title"), self.t("quit_confirm")):
            return
        self._save_settings()
        self.root.destroy()

    def _on_tk_error(self, et, ev, tb):
        log.error("UI error:\n%s", "".join(traceback.format_exception(et, ev, tb)))
        messagebox.showerror(self.t("app_title"), f"{ev}\n\n{LOG_FILE}")

    def _on_enter(self, _e=None):
        if self.current_q is not None:
            self._submit_answer(self.current_q)

    def _key_select(self, i):
        if self.current_q is not None and i < len(self.current_q["options"][self.lang]):
            self.selected_option.set(i)

    # ------------------------------------------------------------ start screen
    def show_start_screen(self):
        self._clear()
        self.answers = []
        self.q_index = 0
        self.questions = list(QUESTIONS)

        wrap = ttk.Frame(self.container, style="Root.TFrame", padding=40)
        wrap.pack(fill="both", expand=True)

        top_bar = ttk.Frame(wrap, style="Root.TFrame")
        top_bar.pack(fill="x")
        lang_btn = ttk.Button(top_bar, text=self.t("lang_toggle"), style="Secondary.TButton",
                               command=self._toggle_lang, width=4)
        lang_btn.pack(side="right")

        ttk.Label(wrap, text=self.t("welcome"), style="Title.TLabel").pack(anchor="w", pady=(20, 4))
        ttk.Label(wrap, text=self.t("welcome_sub"), style="Subtitle.TLabel").pack(anchor="w", pady=(0, 24))

        panel = ttk.Frame(wrap, style="Panel.TFrame", padding=20)
        panel.pack(fill="x", pady=(0, 24))
        ttk.Label(panel, text=self.t("instructions_title"), style="Panel.TLabel",
                   font=("Segoe UI", 11, "bold")).pack(anchor="w", pady=(0, 8))
        for line in self.t("instructions"):
            ttk.Label(panel, text="•  " + line, style="Panel.TLabel").pack(anchor="w", pady=2)

        ttk.Label(wrap, text=self.t("name_prompt"), style="TLabel").pack(anchor="w", pady=(0, 6))
        self.name_var = StringVar(value=self.name)
        name_entry = ttk.Entry(wrap, textvariable=self.name_var, font=("Segoe UI", 12), width=30)
        name_entry.pack(anchor="w", pady=(0, 24), ipady=4)

        ttk.Button(wrap, text=self.t("start_btn"), style="Accent.TButton",
                   command=self._start_test).pack(anchor="w")
        name_entry.bind("<Return>", lambda e: self._start_test())
        name_entry.focus_set()
        self._build_history(wrap)

    def _build_history(self, parent):
        history = _load_json(HISTORY_FILE, [])
        box = ttk.Frame(parent, style="Panel.TFrame", padding=14)
        box.pack(fill="x", pady=(24, 0))
        head = ttk.Frame(box, style="Panel.TFrame")
        head.pack(fill="x", pady=(0, 6))
        ttk.Label(head, text=self.t("history_title"), style="Panel.TLabel",
                  font=("Segoe UI", 11, "bold")).pack(side="left")
        ttk.Button(head, text=self.t("reports_folder"), style="Secondary.TButton",
                   command=lambda: os.startfile(reports_dir()) if sys.platform == "win32"
                   else webbrowser.open(Path(reports_dir()).as_uri())).pack(side="right")
        if not history:
            ttk.Label(box, text=self.t("history_empty"), style="Panel.TLabel", foreground=MUTED).pack(anchor="w")
            return
        for h in history[-5:][::-1]:
            row = ttk.Frame(box, style="Panel.TFrame")
            row.pack(fill="x", pady=1)
            who = f" · {h['name']}" if h.get("name") else ""
            ttk.Label(row, text=f"{h['date']}{who}", style="Panel.TLabel", foreground=MUTED).pack(side="left")
            ttk.Button(row, text=self.t("history_open"), style="Secondary.TButton",
                       command=lambda p=h.get("report"): self._open_path(p)).pack(side="right", padx=(8, 0))
            ttk.Label(row, text=f"IQ {h['iq']}  ({h['correct']}/{h['total']})", style="Panel.TLabel",
                      foreground=GOLD_BRIGHT, font=("Segoe UI", 11, "bold")).pack(side="right")

    def _toggle_lang(self):
        self.name = self.name_var.get().strip()
        self.lang = "en" if self.lang == "ua" else "ua"
        self.root.title(UI[self.lang]["app_title"])
        self._save_settings()
        self.show_start_screen()

    def _start_test(self):
        self.name = self.name_var.get().strip()
        self._save_settings()
        self.in_test = True
        self.start_time = time.time()
        random.shuffle(self.questions)
        self.q_index = 0
        self.answers = []
        self._show_question()

    # ------------------------------------------------------------ question flow
    def _show_question(self):
        self._clear()
        if self.q_index >= len(self.questions):
            self._finish_test()
            return

        q = self.questions[self.q_index]
        if q["kind"] == "memory":
            self._show_memory_prompt(q)
        else:
            self._render_question_screen(q)

    def _show_memory_prompt(self, q):
        wrap = ttk.Frame(self.container, style="Root.TFrame", padding=40)
        wrap.pack(fill="both", expand=True)

        ttk.Label(wrap, text=self.t("memory_get_ready"), style="Subtitle.TLabel").pack(pady=(60, 20))
        prompt_label = ttk.Label(wrap, text=q["memory_prompt"][self.lang],
                                  style="Score.TLabel", font=("Georgia", 28, "bold"))
        prompt_label.pack(pady=20)
        countdown_label = ttk.Label(wrap, text="", style="Subtitle.TLabel")
        countdown_label.pack(pady=20)

        remaining = {"t": MEMORY_DISPLAY_SECONDS}

        def tick():
            if remaining["t"] <= 0:
                self._render_question_screen(q, hide_memory=True)
                return
            countdown_label.config(text=self.t("memory_counting").format(t=remaining["t"]))
            remaining["t"] -= 1
            self._after_id = self.root.after(1000, tick)

        tick()

    def _render_question_screen(self, q, hide_memory=False):
        self._clear()
        self.selected_option.set(-1)

        wrap = ttk.Frame(self.container, style="Root.TFrame", padding=30)
        wrap.pack(fill="both", expand=True)

        # прогрес
        top = ttk.Frame(wrap, style="Root.TFrame")
        top.pack(fill="x", pady=(0, 6))
        ttk.Label(top, text=self.t("question_of").format(i=self.q_index + 1, n=len(self.questions)),
                   style="Subtitle.TLabel").pack(side="left")
        cat_name = CATEGORY_NAMES.get(q["category"], {}).get(self.lang, q["category"])
        ttk.Label(top, text=self.t("category_label").format(cat=cat_name),
                   style="Category.TLabel").pack(side="right")

        progress = ttk.Progressbar(wrap, style="Horizontal.TProgressbar",
                                    maximum=len(self.questions), value=self.q_index + 1)
        progress.pack(fill="x", pady=(4, 18))

        qtext = q["question"][self.lang]
        ttk.Label(wrap, text=qtext, style="TLabel", font=("Segoe UI", 13),
                   wraplength=int(820 * self.k), justify="left").pack(anchor="w", pady=(0, 14))

        # кнопка «Далі» пакується першою знизу — завжди видима навіть у малому вікні
        bottom = ttk.Frame(wrap, style="Root.TFrame")
        bottom.pack(side="bottom", fill="x", pady=(10, 0))
        ttk.Label(bottom, text=self.t("keys_hint"), style="Subtitle.TLabel",
                  font=("Segoe UI", 9)).pack(side="left")
        btn_text = self.t("finish_btn") if self.q_index == len(self.questions) - 1 else self.t("next_btn")
        ttk.Button(bottom, text=btn_text, style="Accent.TButton",
                   command=lambda: self._submit_answer(q)).pack(side="right")

        body = ttk.Frame(wrap, style="Root.TFrame")
        body.pack(fill="both", expand=True)
        if q["kind"] == "image":
            img_path = os.path.join(BASE_DIR, q["image"])
            try:
                pil_img = Image.open(img_path)
                pil_img.thumbnail((int(IMAGE_MAX[0] * self.k), int(IMAGE_MAX[1] * self.k)), Image.LANCZOS)
                self._img_ref = ImageTk.PhotoImage(pil_img)
                ttk.Label(body, image=self._img_ref, style="TLabel").pack(side="left", anchor="n", padx=(0, 18))
            except Exception as e:
                log.warning("image %s: %s", img_path, e)
                ttk.Label(body, text="[зображення недоступне]", style="TLabel").pack(side="left")

        # порядок варіантів перемішується (крім завдань із зображенням, де варіанти позначені на малюнку)
        options = q["options"][self.lang]
        order = list(range(len(options)))
        if q["kind"] != "image":
            random.shuffle(order)
        self.current_order = order
        opts_panel = ttk.Frame(body, style="Panel.TFrame", padding=16)
        opts_panel.pack(side="left", fill="x", expand=True, anchor="n")
        for shown, orig in enumerate(order):
            ttk.Radiobutton(opts_panel, text=f"{shown + 1}.  {options[orig]}", value=shown,
                            variable=self.selected_option, style="TRadiobutton").pack(anchor="w", fill="x")
        self.current_q = q

    def _submit_answer(self, q):
        shown = self.selected_option.get()
        if shown == -1:
            messagebox.showinfo(self.t("app_title"), self.t("select_option"))
            return
        choice = self.current_order[shown] if self.current_order else shown

        self.answers.append({
            "id": q["id"],
            "category": q["category"],
            "correct": choice == q["correct"],
            "chosen_index": choice,
            "question": q["question"][self.lang],
            "options": q["options"][self.lang],
            "correct_index": q["correct"],
            "explanation": q["explanation"][self.lang],
        })
        self.q_index += 1
        self._show_question()

    # ------------------------------------------------------------ finish / report
    def _finish_test(self):
        elapsed = int(time.time() - self.start_time) if self.start_time else 0
        minutes, seconds = divmod(elapsed, 60)
        duration_str = f"{minutes} хв {seconds} с" if self.lang == "ua" else f"{minutes}m {seconds}s"

        results = compute_results(self.answers)
        session = {
            "lang": self.lang,
            "name": self.name,
            "date": datetime.now().strftime("%Y-%m-%d %H:%M"),
            "duration_str": duration_str,
            "answers": self.answers,
            "results": results,
        }
        self.last_session = session

        self.in_test = False
        stamp = datetime.now().strftime("%Y-%m-%d_%H-%M")
        out_path = os.path.join(reports_dir(), f"IQ_звіт_{stamp}.html" if self.lang == "ua" else f"IQ_report_{stamp}.html")
        try:
            html = generate_report_html(session)
            with open(out_path, "w", encoding="utf-8") as f:
                f.write(html)
            self.last_report_path = out_path
        except Exception as e:
            log.error("report:\n%s", traceback.format_exc())
            messagebox.showerror(self.t("app_title"), self.t("report_error").format(err=e))
            self.last_report_path = None

        try:
            history = _load_json(HISTORY_FILE, [])
            history.append({"date": session["date"], "name": self.name, "iq": results["iq_score"],
                            "correct": results["total_correct"], "total": results["total_all"],
                            "duration": duration_str, "lang": self.lang, "report": self.last_report_path})
            _save_json(HISTORY_FILE, history[-200:])
        except Exception as e:
            log.warning("history: %s", e)

        self._show_results_screen(results)

    def _show_results_screen(self, results):
        self._clear()
        wrap = ttk.Frame(self.container, style="Root.TFrame", padding=40)
        wrap.pack(fill="both", expand=True)

        ttk.Label(wrap, text=self.t("results_title"), style="Title.TLabel").pack(pady=(30, 10))
        ttk.Label(wrap, text=self.t("results_sub"), style="Subtitle.TLabel").pack()
        ttk.Label(wrap, text=str(results["iq_score"]), style="Score.TLabel").pack(pady=(6, 4))
        band_label = results["band_info"]["label"][self.lang]
        ttk.Label(wrap, text=band_label, style="Category.TLabel", font=("Segoe UI", 13, "bold")).pack(pady=(0, 30))

        btns = ttk.Frame(wrap, style="Root.TFrame")
        btns.pack(pady=10)
        ttk.Button(btns, text=self.t("open_report_btn"), style="Accent.TButton",
                   command=self._open_report).pack(fill="x", pady=6)
        ttk.Button(btns, text=self.t("save_report_btn"), style="Secondary.TButton",
                   command=self._save_report_as).pack(fill="x", pady=6)
        ttk.Button(btns, text=self.t("restart_btn"), style="Secondary.TButton",
                   command=self.show_start_screen).pack(fill="x", pady=6)
        ttk.Button(btns, text=self.t("quit_btn"), style="Secondary.TButton",
                   command=self._on_close).pack(fill="x", pady=6)

    def _open_report(self):
        self._open_path(getattr(self, "last_report_path", None))

    def _open_path(self, path):
        if not path or not os.path.exists(path):
            messagebox.showwarning(self.t("app_title"), self.t("report_missing"))
            return
        webbrowser.open(Path(path).as_uri())

    def _save_report_as(self):
        if not getattr(self, "last_session", None):
            return
        path = filedialog.asksaveasfilename(
            defaultextension=".html",
            filetypes=[("HTML file", "*.html")],
            initialdir=reports_dir(),
            initialfile=os.path.basename(getattr(self, "last_report_path", None) or "iq_test_report.html"),
        )
        if not path:
            return
        try:
            html = generate_report_html(self.last_session)
            with open(path, "w", encoding="utf-8") as f:
                f.write(html)
        except Exception as e:
            messagebox.showerror(self.t("app_title"), self.t("report_error").format(err=e))
            return
        messagebox.showinfo(self.t("app_title"), self.t("report_saved").format(path=path))


def main():
    setup_logging()
    if sys.platform == "win32":
        try:
            import ctypes
            ctypes.windll.shcore.SetProcessDpiAwareness(1)
            ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID("IQTestPro.App")
        except Exception:
            pass
    root = Tk()
    app = IQTestApp(root)
    root.mainloop()


if __name__ == "__main__":
    main()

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

import os
import random
import threading
import time
import webbrowser
from datetime import datetime
from tkinter import Tk, Canvas, StringVar, IntVar, PhotoImage, filedialog, messagebox
from tkinter import ttk

from PIL import Image, ImageTk

from questions import QUESTIONS, CATEGORY_NAMES
from scoring import compute_results
from report import generate_report_html

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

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
    },
}


class IQTestApp:
    def __init__(self, root: Tk):
        self.root = root
        self.lang = "ua"
        self.name = ""
        self.answers = []
        self.q_index = 0
        self.selected_option = IntVar(value=-1)
        self.questions = list(QUESTIONS)
        self.start_time = None
        self._img_ref = None  # запобігти garbage collection зображення

        self._setup_style()
        self.root.title(UI[self.lang]["app_title"])
        self.root.configure(bg=BG)
        self.root.geometry("760x620")
        self.root.minsize(680, 560)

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
        for w in self.container.winfo_children():
            w.destroy()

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

    def _toggle_lang(self):
        self.lang = "en" if self.lang == "ua" else "ua"
        self.root.title(UI[self.lang]["app_title"])
        self.show_start_screen()

    def _start_test(self):
        self.name = self.name_var.get().strip()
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
            self.root.after(1000, tick)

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
                   wraplength=680, justify="left").pack(anchor="w", pady=(0, 14))

        if q["kind"] == "image":
            img_path = os.path.join(BASE_DIR, q["image"])
            try:
                pil_img = Image.open(img_path)
                self._img_ref = ImageTk.PhotoImage(pil_img)
                img_label = ttk.Label(wrap, image=self._img_ref, style="TLabel")
                img_label.pack(pady=(0, 16))
            except Exception:
                ttk.Label(wrap, text="[зображення недоступне]", style="TLabel").pack()

        opts_panel = ttk.Frame(wrap, style="Panel.TFrame", padding=16)
        opts_panel.pack(fill="x", pady=(0, 18))
        options = q["options"][self.lang]
        for idx, opt_text in enumerate(options):
            ttk.Radiobutton(opts_panel, text=opt_text, value=idx, variable=self.selected_option,
                             style="TRadiobutton").pack(anchor="w", fill="x")

        btn_text = self.t("finish_btn") if self.q_index == len(self.questions) - 1 else self.t("next_btn")
        next_btn = ttk.Button(wrap, text=btn_text, style="Accent.TButton",
                               command=lambda: self._submit_answer(q))
        next_btn.pack(anchor="e")

    def _submit_answer(self, q):
        choice = self.selected_option.get()
        if choice == -1:
            messagebox.showinfo(self.t("app_title"), self.t("select_option"))
            return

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

        html = generate_report_html(session)
        out_path = os.path.join(BASE_DIR, "iq_test_report.html")
        try:
            with open(out_path, "w", encoding="utf-8") as f:
                f.write(html)
            self.last_report_path = out_path
        except Exception as e:
            messagebox.showerror(self.t("app_title"), str(e))
            self.last_report_path = None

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
                   command=self.root.destroy).pack(fill="x", pady=6)

    def _open_report(self):
        if getattr(self, "last_report_path", None):
            webbrowser.open("file://" + self.last_report_path)

    def _save_report_as(self):
        if not getattr(self, "last_session", None):
            return
        path = filedialog.asksaveasfilename(
            defaultextension=".html",
            filetypes=[("HTML file", "*.html")],
            initialfile="iq_test_report.html",
        )
        if not path:
            return
        html = generate_report_html(self.last_session)
        with open(path, "w", encoding="utf-8") as f:
            f.write(html)
        messagebox.showinfo(self.t("app_title"), self.t("report_saved").format(path=path))


def main():
    root = Tk()
    app = IQTestApp(root)
    root.mainloop()


if __name__ == "__main__":
    main()

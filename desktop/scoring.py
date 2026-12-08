# -*- coding: utf-8 -*-
"""
scoring.py — обчислення результатів тесту.

ВАЖЛИВО: це спрощена, розважально-освітня модель оцінювання, а НЕ клінічно
валідований психометричний інструмент (на кшталт WAIS чи Equivalent).
Вона повертає орієнтовний бал за шкалою із середнім 100 та стандартним
відхиленням ~15, що є звичною шкалою для науково-популярних IQ-тестів.
"""

from questions import CATEGORY_NAMES

BANDS = [
    (130, 999, "genius"),
    (120, 129, "very_high"),
    (110, 119, "high"),
    (90, 109, "average"),
    (80, 89, "below_average"),
    (70, 79, "borderline"),
    (-999, 69, "low"),
]

BAND_INFO = {
    "genius": {
        "label": {"ua": "Дуже високий рівень", "en": "Very Superior"},
        "text": {
            "ua": "Результат потрапляє до найвищого діапазону (топ ~2% популяції за нормальним розподілом). Це свідчить про виняткову здатність швидко розпізнавати закономірності та оперувати абстрактними поняттями в умовах тесту.",
            "en": "The result falls into the top range (top ~2% of the population under a normal distribution). This indicates an exceptional ability to quickly recognize patterns and manipulate abstract concepts under test conditions.",
        },
    },
    "very_high": {
        "label": {"ua": "Високий рівень", "en": "Superior"},
        "text": {
            "ua": "Результат помітно вищий за середній (приблизно топ 10% населення). Такі показники зазвичай пов'язані з добре розвиненим аналітичним та абстрактним мисленням.",
            "en": "The result is notably above average (roughly top 10% of the population). Such scores are usually associated with well-developed analytical and abstract thinking.",
        },
    },
    "high": {
        "label": {"ua": "Вище середнього", "en": "High Average"},
        "text": {
            "ua": "Результат вище середнього рівня населення. Це говорить про добре розвинені навички розв'язання завдань, що вимагають логіки, уваги та швидкого аналізу.",
            "en": "The result is above the population average. This suggests well-developed skills for solving tasks that require logic, attention, and rapid analysis.",
        },
    },
    "average": {
        "label": {"ua": "Середній рівень", "en": "Average"},
        "text": {
            "ua": "Результат відповідає середньому рівню — саме до цього діапазону потрапляє більшість людей (близько 50%). Це нормальний, типовий показник когнітивної ефективності на момент проходження тесту.",
            "en": "The result corresponds to the average level — most people (about 50%) fall into this range. This is a normal, typical measure of cognitive performance at the time of testing.",
        },
    },
    "below_average": {
        "label": {"ua": "Нижче середнього", "en": "Low Average"},
        "text": {
            "ua": "Результат дещо нижчий за середній рівень. Причинами можуть бути втома, стрес, брак часу на обдумування або незвичний формат завдань — рекомендується повторне проходження в спокійних умовах.",
            "en": "The result is somewhat below the average level. Possible causes include fatigue, stress, insufficient time to think, or an unfamiliar task format — retaking the test under calmer conditions is recommended.",
        },
    },
    "borderline": {
        "label": {"ua": "Граничний рівень", "en": "Borderline"},
        "text": {
            "ua": "Результат у граничному діапазоні. Такий показник вимагає обережної інтерпретації — короткий скринінговий тест не може врахувати всі чинники (концентрацію, знайомство з форматом завдань тощо).",
            "en": "The result is in the borderline range. Such a score requires cautious interpretation — a short screening test cannot account for all factors (concentration, familiarity with the task format, etc.).",
        },
    },
    "low": {
        "label": {"ua": "Низький рівень (потребує уваги)", "en": "Extremely Low (needs attention)"},
        "text": {
            "ua": "Результат значно нижчий за середній. Це може відображати тимчасові фактори (втому, поспіх) або труднощі з форматом тесту. Короткий онлайн-тест не є діагностичним інструментом — за наявності занепокоєння варто звернутись до фахівця.",
            "en": "The result is significantly below average. This may reflect temporary factors (fatigue, rushing) or difficulty with the test format. A short online test is not a diagnostic tool — if concerned, consult a qualified professional.",
        },
    },
}


def classify(iq_score: int) -> str:
    for low, high, key in BANDS:
        if low <= iq_score <= high:
            return key
    return "average"


def percentage_to_iq(pct: float) -> int:
    """Проста лінійна модель: 0% -> 55, 100% -> 135, середнє (60%) ~ 103."""
    iq = 55 + pct * 80
    return max(55, min(150, round(iq)))


def compute_results(answers: list) -> dict:
    """
    answers: список словників {"id", "category", "correct" (bool), "chosen_index",
                                 "question", "options", "correct_index", "explanation"}
    Повертає повний зведений результат.
    """
    categories = {}
    for a in answers:
        cat = a["category"]
        categories.setdefault(cat, {"correct": 0, "total": 0})
        categories[cat]["total"] += 1
        if a["correct"]:
            categories[cat]["correct"] += 1

    category_stats = {}
    for cat, v in categories.items():
        pct = v["correct"] / v["total"] if v["total"] else 0
        category_stats[cat] = {
            "correct": v["correct"],
            "total": v["total"],
            "pct": pct,
            "name": CATEGORY_NAMES.get(cat, {"ua": cat, "en": cat}),
        }

    total_correct = sum(v["correct"] for v in categories.values())
    total_all = sum(v["total"] for v in categories.values())
    overall_pct = total_correct / total_all if total_all else 0
    iq_score = percentage_to_iq(overall_pct)
    band_key = classify(iq_score)

    return {
        "category_stats": category_stats,
        "overall_pct": overall_pct,
        "total_correct": total_correct,
        "total_all": total_all,
        "iq_score": iq_score,
        "band_key": band_key,
        "band_info": BAND_INFO[band_key],
    }

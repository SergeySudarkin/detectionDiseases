from io import BytesIO
from pathlib import Path
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.styles import (
    ParagraphStyle,
    getSampleStyleSheet,
)
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    KeepTogether,
)

from app.schemas.questionnaire import Questionnaire
from app.schemas.screening import ScreeningAnswerItem


FONT_PATH = (
    Path(__file__).resolve().parents[1]
    / "assets"
    / "fonts"
    / "DejaVuSans.ttf"
)

FONT_NAME = "ScreeningDejaVu"


def register_pdf_font() -> None:
    if FONT_NAME in pdfmetrics.getRegisteredFontNames():
        return

    if not FONT_PATH.is_file():
        raise FileNotFoundError(
            f"PDF font not found: {FONT_PATH}"
        )

    pdfmetrics.registerFont(
        TTFont(FONT_NAME, str(FONT_PATH))
    )


def plain(value: object) -> str:
    return escape(str(value))


def resolve_answer_label(question, answer: str) -> str:
    options = getattr(question, "options", None) or []

    for option in options:
        if option.value == answer:
            return option.label

    if question.type == "boolean":
        return {
            "yes": "Да",
            "no": "Нет",
        }.get(answer, answer)

    return answer


def generate_screening_pdf(
    questionnaire: Questionnaire,
    answers: list[ScreeningAnswerItem],
    *,
    total_score: int,
    block_scores: dict[str, int],
    level: str,
    red_flag_codes: list[str],
    weights_version: str,
) -> bytes:

    register_pdf_font()

    buffer = BytesIO()

    document = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=20 * mm,
        leftMargin=20 * mm,
        topMargin=20 * mm,
        bottomMargin=20 * mm,
        title="Результат скринингового анкетирования",
        author="detectionDiseases",
    )

    styles = getSampleStyleSheet()

    styles.add(
        ParagraphStyle(
            name="ReportTitle",
            fontName=FONT_NAME,
            fontSize=17,
            leading=23,
            spaceAfter=12,
        )
    )

    styles.add(
        ParagraphStyle(
            name="ReportHeading",
            fontName=FONT_NAME,
            fontSize=12,
            leading=17,
            spaceBefore=12,
            spaceAfter=7,
        )
    )

    styles.add(
        ParagraphStyle(
            name="ReportText",
            fontName=FONT_NAME,
            fontSize=9,
            leading=14,
            spaceAfter=5,
            wordWrap="CJK",
        )
    )

    styles.add(
        ParagraphStyle(
            name="ReportDisclaimer",
            fontName=FONT_NAME,
            fontSize=8,
            leading=12,
            alignment=TA_CENTER,
            textColor=colors.HexColor("#475569"),
        )
    )

    title = styles["ReportTitle"]
    heading = styles["ReportHeading"]
    body = styles["ReportText"]
    disclaimer = styles["ReportDisclaimer"]

    story = []

    story.append(
        Paragraph("detectionDiseases", title)
    )
    story.append(
        Paragraph(
            "Учебный режим. Результат скринингового анкетирования",
            body,
        )
    )
    story.append(Spacer(1, 8 * mm))

    story.append(Paragraph("Анкета: " + plain(questionnaire.id), body))
    level_labels = {
        "low": "Низкий",
        "medium": "Средний",
        "high": "Высокий",
        "red_flag": "Обнаружен тревожный признак" if questionnaire.result_texts else "Тестовый флаг",
    }

    story.append(
        Paragraph("Общий результат", heading)
    )
    story.append(
        Paragraph(
            f"Сумма баллов: {total_score}",
            body,
        )
    )
    story.append(
        Paragraph(
            "Уровень: "
            + plain(level_labels.get(level, level)),
            body,
        )
    )

    if red_flag_codes:
        story.append(
            Paragraph(
                "Зафиксированные красные флаги: "
                + plain(", ".join(red_flag_codes)),
                body,
            )
        )

        story.append(Paragraph(
            "Флаги учитывают все ответы «Да» за время прохождения, "
            "даже если позже ответ изменён. Ниже приведены последние ответы.", body
        ))

    result_texts = questionnaire.result_texts or {}
    explanation = result_texts.get(level, "Результат учебной шкалы.")

    if explanation:
        story.append(
            Paragraph(plain(explanation), body)
        )

    story.append(
        Paragraph("Баллы по блокам", heading)
    )

    score_rows = [
        [
            Paragraph("Блок", body),
            Paragraph("Баллы", body),
        ]
    ]

    block_titles = {
        block.code: block.title or block.code
        for block in questionnaire.blocks
    }

    for block_code, score in block_scores.items():
        score_rows.append([
            Paragraph(
                plain(block_titles.get(
                    block_code, block_code
                )),
                body,
            ),
            Paragraph(str(score), body),
        ])

    score_table = Table(
        score_rows,
        colWidths=[125 * mm, 35 * mm],
        repeatRows=1,
        hAlign="LEFT",
    )

    score_table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0),
             colors.HexColor("#E2E8F0")),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
            ("LINEBELOW", (0, 0), (-1, -1),
             0.3, colors.HexColor("#CBD5E1")),
        ])
    )

    story.append(score_table)
    story.append(Spacer(1, 5 * mm))
    story.append(
        Paragraph("Ответы на вопросы", heading)
    )

    questions = {
        question.code: question
        for block in questionnaire.blocks
        for question in block.questions
    }

    order = {code: index for index, code in enumerate(questions)}
    for item in sorted(answers, key=lambda a: order.get(a.question_code, len(order))):
        question = questions.get(item.question_code)

        if question is None:
            # Несовместимость данных со схемой анкеты.
            # Не подставляем вымышленный текст вопроса.
            raise ValueError(
                "Questionnaire does not contain question "
                f"{item.question_code}"
            )

        answer_label = resolve_answer_label(
            question,
            item.answer,
        )

        story.append(
            KeepTogether([
                Paragraph(
                    plain(item.question_code)
                    + ". "
                    + plain(question.text),
                    body,
                ),
                Paragraph(
                    "Ответ: " + plain(answer_label),
                    body,
                ),
                Spacer(1, 3 * mm),
            ])
        )

    story.append(Spacer(1, 8 * mm))

    story.append(
        Paragraph(
            "Результат носит информационный характер "
            "и не заменяет консультацию врача. "
            "При острых или угрожающих симптомах "
            "не откладывайте обращение за медицинской помощью.",
            disclaimer,
        )
    )

    story.append(Spacer(1, 4 * mm))
    story.append(
        Paragraph(
            "Версия правил расчёта: "
            + plain(weights_version),
            body,
        )
    )

    document.build(story)

    pdf_bytes = buffer.getvalue()
    buffer.close()

    return pdf_bytes

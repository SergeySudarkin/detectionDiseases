from datetime import datetime
from io import BytesIO
from pathlib import Path
from xml.sax.saxutils import escape
from zoneinfo import ZoneInfo

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_RIGHT
from reportlab.lib.styles import (
    ParagraphStyle,
    getSampleStyleSheet,
)
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    Image,
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    KeepTogether,
)

from app.schemas.questionnaire import Questionnaire
from app.schemas.screening import RESULT_NOTICE, ScreeningAnswerItem


FONT_PATH = (
    Path(__file__).resolve().parents[1]
    / "assets"
    / "fonts"
    / "DejaVuSans.ttf"
)

FONT_NAME = "ScreeningDejaVu"
REPORT_ICON_PATH = Path(__file__).resolve().parents[1] / "assets" / "report-icon.png"
REPORT_TITLE = "Выявление ревматологических заболеваний"
MOSCOW_TIME = ZoneInfo("Europe/Moscow")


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


def moscow_timestamp(value: datetime) -> str:
    return value.astimezone(MOSCOW_TIME).strftime("%d.%m.%Y %H:%M МСК")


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
    completed_at: datetime | None,
    patient_name: str | None = "Гость",
    birth_year: int | None = None,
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
        title=REPORT_TITLE,
        author="detectionDiseases",
    )

    styles = getSampleStyleSheet()

    styles.add(
        ParagraphStyle(
            name="ReportTitle",
            fontName=FONT_NAME,
            fontSize=17,
            leading=23,
            textColor=colors.HexColor("#315DB5"),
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
            textColor=colors.HexColor("#243E70"),
        )
    )

    styles.add(
        ParagraphStyle(
            name="ReportText",
            fontName=FONT_NAME,
            fontSize=9,
            leading=14,
            spaceAfter=5,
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
    metadata = ParagraphStyle(
        name="ReportMetadata",
        parent=body,
        fontSize=8,
        leading=12,
        spaceAfter=2,
        textColor=colors.HexColor("#596579"),
    )
    metadata_right = ParagraphStyle(
        name="ReportMetadataRight",
        parent=metadata,
        alignment=TA_RIGHT,
    )
    table_value = ParagraphStyle(
        name="ReportTableValue",
        parent=body,
        alignment=TA_RIGHT,
    )
    score_style = ParagraphStyle(
        name="ReportScore",
        parent=body,
        fontSize=11,
        leading=15,
        textColor=colors.HexColor("#17684F"),
    )
    question_style = ParagraphStyle(
        name="ReportQuestion",
        parent=body,
        spaceAfter=2,
    )
    answer_style = ParagraphStyle(
        name="ReportAnswer",
        parent=body,
        spaceAfter=0,
        textColor=colors.HexColor("#475569"),
    )

    exported_at = moscow_timestamp(datetime.now(MOSCOW_TIME))
    completed_label = moscow_timestamp(completed_at) if completed_at is not None else "Не указана"
    header = Table(
        [
            [
                [
                    Paragraph("Анкета: " + plain(questionnaire.id), metadata),
                    Paragraph("Версия правил расчёта: " + plain(weights_version), metadata),
                    Paragraph(f"Дата выгрузки: {exported_at}", metadata),
                ],
                [
                    Paragraph("Пациент: " + plain(patient_name or "Не указано"), metadata_right),
                    Paragraph("Год рождения: " + plain(birth_year or "Не указан"), metadata_right),
                    Paragraph(f"Дата завершения анкеты: {completed_label}", metadata_right),
                ],
            ],
        ],
        colWidths=[document.width / 2] * 2,
        style=TableStyle([
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ("TOPPADDING", (0, 0), (-1, -1), 0),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
        ]),
    )
    icon_size = 26
    title_row = Table(
        [[
            Image(str(REPORT_ICON_PATH), width=icon_size, height=icon_size, mask="auto"),
            Paragraph(REPORT_TITLE, title),
        ]],
        colWidths=[icon_size + 10, "*"],
        hAlign="LEFT",
        style=TableStyle([
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ("TOPPADDING", (0, 0), (-1, -1), 0),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
        ]),
    )
    story = [header, Spacer(1, 5 * mm), title_row, Spacer(1, 12)]

    story.append(
        Paragraph("Общий результат", heading)
    )
    story.append(
        Paragraph(
            f"Сумма баллов: {total_score}",
            score_style,
        )
    )
    story.append(
        Paragraph(
            "Уровень: "
            + plain(questionnaire.get_result_level_label(level)),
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

    explanation = questionnaire.get_result_text(level)

    if explanation:
        story.append(Paragraph("Заключение", heading))
        story.append(
            Paragraph(plain(explanation), body)
        )

    story.append(
        Paragraph("Баллы по блокам", heading)
    )

    score_rows = [
        [
            Paragraph("Код", body),
            Paragraph("Блок", body),
            Paragraph("Баллы", table_value),
        ]
    ]

    for block in questionnaire.blocks:
        score = block_scores.get(block.code)
        score_label = "Не входит в сумму" if score is None else str(score)
        score_rows.append([
            Paragraph(plain(block.code), body),
            Paragraph(plain(block.title or block.code), body),
            Paragraph(plain(score_label), table_value),
        ])

    score_table = Table(
        score_rows,
        colWidths=[16 * mm, document.width - 60 * mm, 44 * mm],
        repeatRows=1,
        hAlign="LEFT",
    )

    score_table.setStyle(
        TableStyle([
            ("ROWBACKGROUNDS", (0, 1), (-1, -1),
             [colors.white, colors.HexColor("#F3F6FB")]),
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#E2EBFA")),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("LEFTPADDING", (0, 0), (-1, -1), 10),
            ("RIGHTPADDING", (0, 0), (-1, -1), 10),
            ("TOPPADDING", (0, 0), (-1, -1), 6),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ("LINEBELOW", (0, 0), (-1, 0), 0.6, colors.HexColor("#A9BEDF")),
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
                    question_style,
                ),
                Paragraph(
                    "Ответ: " + plain(answer_label),
                    answer_style,
                ),
                Spacer(1, 2 * mm),
            ])
        )

    story.append(Spacer(1, 8 * mm))

    story.append(
        Paragraph(
            RESULT_NOTICE,
            disclaimer,
        )
    )

    document.build(story)

    pdf_bytes = buffer.getvalue()
    buffer.close()

    return pdf_bytes

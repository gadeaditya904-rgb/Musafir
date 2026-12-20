"""Professional multi-page PDF travel brochure generator using ReportLab."""

import io
import logging
import os
from typing import Dict, List, Optional, Tuple
from xml.sax.saxutils import escape

import httpx
from PIL import Image as PILImage, ImageDraw, ImageFont
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
from reportlab.platypus import (
    BaseDocTemplate,
    Frame,
    Image,
    KeepTogether,
    NextPageTemplate,
    PageBreak,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)

from backend.app.ai.package_schemas import TravelPackageBrochure

logger = logging.getLogger(__name__)

PAGE_W, PAGE_H = A4
MARGIN_X = 16 * mm
MARGIN_TOP = 20 * mm
MARGIN_BOTTOM = 18 * mm
CONTENT_W = PAGE_W - 2 * MARGIN_X

# In-memory image bytes cache to avoid re-fetching identical URLs
_IMAGE_CACHE: Dict[str, bytes] = {}


def _register_fonts() -> Tuple[str, str, bool]:
    """Register Unicode TTF fonts (supports ₹, ✓, ✕, °C) with cross-platform fallback."""
    candidates = [
        ("BrochureSans", "C:/Windows/Fonts/segoeui.ttf", "BrochureSans-Bold", "C:/Windows/Fonts/segoeuib.ttf"),
        ("BrochureSans", "C:/Windows/Fonts/arial.ttf", "BrochureSans-Bold", "C:/Windows/Fonts/arialbd.ttf"),
        ("BrochureSans", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "BrochureSans-Bold", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"),
    ]
    for reg_name, reg_path, bold_name, bold_path in candidates:
        if os.path.exists(reg_path) and os.path.exists(bold_path):
            try:
                if reg_name not in pdfmetrics.getRegisteredFontNames():
                    pdfmetrics.registerFont(TTFont(reg_name, reg_path))
                if bold_name not in pdfmetrics.getRegisteredFontNames():
                    pdfmetrics.registerFont(TTFont(bold_name, bold_path))
                return reg_name, bold_name, True
            except Exception as exc:
                logger.warning("Failed to register TTF font %s: %s", reg_path, exc)
    return "Helvetica", "Helvetica-Bold", False


def _fmt_money(amount: float, currency: str, unicode_ok: bool) -> str:
    if currency.upper() == "INR":
        symbol = "₹" if unicode_ok else "Rs. "
        return f"{symbol}{amount:,.0f}"
    return f"{currency.upper()} {amount:,.0f}"


def _esc(text: object) -> str:
    return escape(str(text or ""))


def _hex(hex_str: str, fallback: str = "#1B4965") -> colors.Color:
    try:
        return colors.HexColor(hex_str)
    except Exception:
        return colors.HexColor(fallback)


def _generate_fallback_banner(
    title: str,
    primary_hex: str,
    secondary_hex: str,
    width_px: int = 1200,
    height_px: int = 620,
) -> bytes:
    """Create a crisp scenic gradient banner via Pillow when remote image fetch is unavailable."""
    c1 = colors.HexColor(primary_hex)
    c2 = colors.HexColor(secondary_hex)
    r1, g1, b1 = int(c1.red * 255), int(c1.green * 255), int(c1.blue * 255)
    r2, g2, b2 = int(c2.red * 255), int(c2.green * 255), int(c2.blue * 255)

    img = PILImage.new("RGB", (width_px, height_px))
    draw = ImageDraw.Draw(img)
    for y in range(height_px):
        t = y / max(1, height_px - 1)
        r = int(r1 * (1 - t) + r2 * t)
        g = int(g1 * (1 - t) + g2 * t)
        b = int(b1 * (1 - t) + b2 * t)
        draw.line([(0, y), (width_px, y)], fill=(r, g, b))

    # Subtle layered mountain silhouettes
    draw.polygon(
        [(0, height_px), (260, int(height_px * 0.48)), (540, height_px)],
        fill=(max(0, r1 - 18), max(0, g1 - 18), max(0, b1 - 10)),
    )
    draw.polygon(
        [(360, height_px), (760, int(height_px * 0.36)), (1200, height_px)],
        fill=(max(0, r2 - 22), max(0, g2 - 22), max(0, b2 - 12)),
    )
    try:
        font = ImageFont.load_default()
        draw.text((48, height_px - 56), title[:60], fill=(245, 248, 255), font=font)
    except Exception:
        pass

    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=88)
    return buf.getvalue()


def _fetch_image_bytes(
    url: str,
    fallback_title: str,
    primary_hex: str,
    secondary_hex: str,
    target_ratio: float = 16 / 9,
) -> bytes:
    """Fetch remote image with caching, center-crop to aspect ratio, and fallback."""
    cache_key = f"{url}|{target_ratio:.2f}"
    if cache_key in _IMAGE_CACHE:
        return _IMAGE_CACHE[cache_key]

    raw_bytes: Optional[bytes] = None
    if url and url.startswith("http"):
        try:
            resp = httpx.get(url, timeout=8.0, follow_redirects=True)
            if resp.status_code == 200 and resp.content:
                raw_bytes = resp.content
        except Exception as exc:
            logger.info("Remote image fetch failed (%s): %s", url, type(exc).__name__)

    if raw_bytes:
        try:
            pil = PILImage.open(io.BytesIO(raw_bytes)).convert("RGB")
            w, h = pil.size
            current_ratio = w / max(1, h)
            if current_ratio > target_ratio:
                new_w = int(h * target_ratio)
                left = (w - new_w) // 2
                pil = pil.crop((left, 0, left + new_w, h))
            else:
                new_h = int(w / target_ratio)
                top = (h - new_h) // 2
                pil = pil.crop((0, top, w, top + new_h))
            pil = pil.resize((1200, int(1200 / target_ratio)), PILImage.Resampling.LANCZOS)
            out = io.BytesIO()
            pil.save(out, format="JPEG", quality=85)
            _IMAGE_CACHE[cache_key] = out.getvalue()
            return _IMAGE_CACHE[cache_key]
        except Exception as exc:
            logger.warning("Image processing failed for %s: %s", url, exc)

    fb = _generate_fallback_banner(fallback_title, primary_hex, secondary_hex)
    _IMAGE_CACHE[cache_key] = fb
    return fb


def _make_rl_image(img_bytes: bytes, width: float, height: float) -> Image:
    return Image(io.BytesIO(img_bytes), width=width, height=height)


class _NumberedCanvas(canvas.Canvas):
    """Two-pass canvas that prints total page count in footers on pages 2+."""

    def __init__(self, *args, **kwargs):
        self._brochure_title = kwargs.pop("brochure_title", "MUSAFIR")
        self._primary_color = kwargs.pop("primary_color", colors.HexColor("#1B4965"))
        self._accent_color = kwargs.pop("accent_color", colors.HexColor("#5FA8D3"))
        self._font_reg = kwargs.pop("font_reg", "Helvetica")
        self._font_bold = kwargs.pop("font_bold", "Helvetica-Bold")
        super().__init__(*args, **kwargs)
        self._saved_page_states: List[dict] = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        total_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self._draw_chrome(total_pages)
            super().showPage()
        super().save()

    def _draw_chrome(self, total_pages: int):
        page_num = self._pageNumber
        # Cover page (1) and final closing page have custom full-bleed styling
        if page_num == 1:
            return

        self.saveState()
        # Top header bar
        self.setStrokeColor(self._accent_color)
        self.setLineWidth(1.0)
        self.line(MARGIN_X, PAGE_H - 13 * mm, PAGE_W - MARGIN_X, PAGE_H - 13 * mm)

        self.setFont(self._font_bold, 8.5)
        self.setFillColor(self._primary_color)
        self.drawString(MARGIN_X, PAGE_H - 11 * mm, "MUSAFIR")

        self.setFont(self._font_reg, 8.5)
        self.setFillColor(colors.HexColor("#475569"))
        self.drawRightString(PAGE_W - MARGIN_X, PAGE_H - 11 * mm, self._brochure_title[:70])

        # Bottom footer
        self.setStrokeColor(colors.HexColor("#CBD5E1"))
        self.setLineWidth(0.6)
        self.line(MARGIN_X, 13 * mm, PAGE_W - MARGIN_X, 13 * mm)

        self.setFont(self._font_reg, 8)
        self.setFillColor(colors.HexColor("#64748B"))
        self.drawString(MARGIN_X, 9 * mm, "MUSAFIR • Personalized Tour Package Brochure (Indicative Estimates)")
        self.drawRightString(PAGE_W - MARGIN_X, 9 * mm, f"Page {page_num} of {total_pages}")
        self.restoreState()


def generate_brochure_pdf(brochure: TravelPackageBrochure) -> bytes:
    """Render a multi-page, agency-style travel brochure PDF and return raw bytes."""
    font_reg, font_bold, unicode_ok = _register_fonts()
    theme = brochure.theme_and_media
    primary = _hex(theme.primary_hex, "#1B4965")
    secondary = _hex(theme.secondary_hex, "#1E5631")
    accent = _hex(theme.accent_hex, "#5FA8D3")
    surface = _hex(theme.surface_hex, "#F8FAFC")
    text_dark = _hex(theme.text_hex, "#0F172A")
    muted = colors.HexColor("#475569")
    border_light = colors.HexColor("#CBD5E1")

    currency = brochure.pricing.currency or "INR"
    check_sym = "✓" if unicode_ok else "[+]"
    cross_sym = "✕" if unicode_ok else "[x]"

    base_styles = getSampleStyleSheet()
    s_h1 = ParagraphStyle(
        "WT_H1",
        parent=base_styles["Heading1"],
        fontName=font_bold,
        fontSize=20,
        leading=25,
        textColor=primary,
        spaceAfter=6,
    )
    s_h2 = ParagraphStyle(
        "WT_H2",
        parent=base_styles["Heading2"],
        fontName=font_bold,
        fontSize=13,
        leading=17,
        textColor=primary,
        spaceBefore=8,
        spaceAfter=4,
    )
    s_h3 = ParagraphStyle(
        "WT_H3",
        parent=base_styles["Heading3"],
        fontName=font_bold,
        fontSize=10.5,
        leading=14,
        textColor=secondary,
        spaceBefore=4,
        spaceAfter=2,
    )
    s_body = ParagraphStyle(
        "WT_Body",
        parent=base_styles["Normal"],
        fontName=font_reg,
        fontSize=9.5,
        leading=13.5,
        textColor=text_dark,
        spaceAfter=4,
    )
    s_small = ParagraphStyle(
        "WT_Small",
        parent=base_styles["Normal"],
        fontName=font_reg,
        fontSize=8.5,
        leading=12,
        textColor=muted,
    )
    s_white_title = ParagraphStyle(
        "WT_WhiteTitle",
        parent=base_styles["Title"],
        fontName=font_bold,
        fontSize=26,
        leading=31,
        textColor=colors.white,
        alignment=TA_LEFT,
    )
    s_white_sub = ParagraphStyle(
        "WT_WhiteSub",
        parent=base_styles["Normal"],
        fontName=font_reg,
        fontSize=11.5,
        leading=16,
        textColor=colors.HexColor("#E2E8F0"),
        alignment=TA_LEFT,
    )

    buffer = io.BytesIO()
    doc = BaseDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=MARGIN_X,
        rightMargin=MARGIN_X,
        topMargin=MARGIN_TOP,
        bottomMargin=MARGIN_BOTTOM,
        title=brochure.overview.package_title,
        author="MUSAFIR",
    )

    cover_frame = Frame(0, 0, PAGE_W, PAGE_H, leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
    body_frame = Frame(
        MARGIN_X,
        MARGIN_BOTTOM,
        CONTENT_W,
        PAGE_H - MARGIN_TOP - MARGIN_BOTTOM,
        leftPadding=0,
        rightPadding=0,
        topPadding=0,
        bottomPadding=0,
    )

    doc.addPageTemplates([
        PageTemplate(id="Cover", frames=[cover_frame]),
        PageTemplate(id="Body", frames=[body_frame]),
    ])

    story: List = []

    # =========================================================================
    # PAGE 1: COVER PAGE
    # =========================================================================
    hero_bytes = _fetch_image_bytes(
        theme.hero_image_url,
        brochure.overview.destination,
        theme.primary_hex,
        theme.secondary_hex,
        target_ratio=16 / 10,
    )

    cover_header = Table(
        [[
            Paragraph(
                f"<font color='#FFFFFF'><b>MUSAFIR</b></font>  "
                f"<font color='#CBD5E1'>|  CURATED TRAVEL BROCHURE</font>",
                ParagraphStyle("CovBrand", fontName=font_bold, fontSize=10, leading=14),
            ),
            Paragraph(
                f"<font color='#FFFFFF'><b>{_esc(brochure.overview.duration_label)}</b></font>",
                ParagraphStyle("CovDur", fontName=font_bold, fontSize=10, leading=14, alignment=TA_RIGHT),
            ),
        ]],
        colWidths=[PAGE_W * 0.65, PAGE_W * 0.35],
    )
    cover_header.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), primary),
        ("LEFTPADDING", (0, 0), (-1, -1), 16 * mm),
        ("RIGHTPADDING", (0, 0), (-1, -1), 16 * mm),
        ("TOPPADDING", (0, 0), (-1, -1), 12 * mm),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 10 * mm),
    ]))
    story.append(cover_header)

    # Hero Photograph
    story.append(_make_rl_image(hero_bytes, width=PAGE_W, height=100 * mm))

    # Accent divider stripe
    stripe = Table([[""]], colWidths=[PAGE_W], rowHeights=[3 * mm])
    stripe.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, -1), accent)]))
    story.append(stripe)

    # Cover Title & Summary Block
    ov = brochure.overview
    cover_body = Table(
        [
            [Paragraph(_esc(ov.destination.upper()), ParagraphStyle("CovDest", fontName=font_bold, fontSize=11, leading=14, textColor=accent))],
            [Paragraph(_esc(ov.package_title), s_white_title)],
            [Paragraph(_esc(ov.tagline), s_white_sub)],
            [Spacer(1, 4 * mm)],
            [
                Table(
                    [[
                        Paragraph(f"<b>DEPARTURE</b><br/>{_esc(ov.departure_date)}", ParagraphStyle("M1", fontName=font_reg, fontSize=9, leading=13, textColor=colors.white)),
                        Paragraph(f"<b>RETURN</b><br/>{_esc(ov.return_date)}", ParagraphStyle("M2", fontName=font_reg, fontSize=9, leading=13, textColor=colors.white)),
                        Paragraph(f"<b>ORIGIN</b><br/>{_esc(ov.starting_city)}", ParagraphStyle("M3", fontName=font_reg, fontSize=9, leading=13, textColor=colors.white)),
                        Paragraph(f"<b>TRAVELLERS</b><br/>{ov.total_travellers} ({ov.travel_type})", ParagraphStyle("M4", fontName=font_reg, fontSize=9, leading=13, textColor=colors.white)),
                    ]],
                    colWidths=[(PAGE_W - 32 * mm) / 4] * 4,
                    style=TableStyle([
                        ("BACKGROUND", (0, 0), (-1, -1), secondary),
                        ("BOX", (0, 0), (-1, -1), 0.75, accent),
                        ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#94A3B8")),
                        ("TOPPADDING", (0, 0), (-1, -1), 8),
                        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
                        ("LEFTPADDING", (0, 0), (-1, -1), 8),
                        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
                    ]),
                )
            ],
            [Spacer(1, 6 * mm)],
            [
                Paragraph(
                    f"<b>Starting From (Est.):</b> {_fmt_money(brochure.pricing.cost_per_person, currency, unicode_ok)} per person  •  "
                    f"Category: {_esc(ov.budget_category)}  •  Subject to Supplier Confirmation",
                    ParagraphStyle("CovFoot", fontName=font_reg, fontSize=9, leading=12, textColor=colors.HexColor("#CBD5E1")),
                )
            ],
        ],
        colWidths=[PAGE_W],
    )
    cover_body.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), primary),
        ("LEFTPADDING", (0, 0), (-1, -1), 16 * mm),
        ("RIGHTPADDING", (0, 0), (-1, -1), 16 * mm),
        ("TOPPADDING", (0, 0), (0, 0), 8 * mm),
        ("BOTTOMPADDING", (-1, -1), (-1, -1), 14 * mm),
    ]))
    story.append(cover_body)

    story.append(NextPageTemplate("Body"))
    story.append(PageBreak())

    # =========================================================================
    # PAGE 2: DESTINATION INTRODUCTION & HIGHLIGHTS
    # =========================================================================
    di = brochure.destination_info
    story.append(Paragraph(f"Discover {_esc(ov.destination)}", s_h1))
    story.append(Paragraph(_esc(ov.destination_introduction), s_body))
    story.append(Spacer(1, 3 * mm))

    # Highlights + Best Experiences side-by-side
    hl_html = "<br/>".join(f"• {_esc(x)}" for x in ov.package_highlights[:7]) or "• Curated winter sightseeing"
    exp_html = "<br/>".join(f"• {_esc(x)}" for x in ov.best_experiences[:7]) or "• Local cultural & scenic immersion"
    hl_table = Table(
        [[
            Paragraph(f"<b>PACKAGE HIGHLIGHTS</b><br/><br/>{hl_html}", s_body),
            Paragraph(f"<b>SIGNATURE EXPERIENCES</b><br/><br/>{exp_html}", s_body),
        ]],
        colWidths=[CONTENT_W * 0.5, CONTENT_W * 0.5],
        style=TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), surface),
            ("BOX", (0, 0), (-1, -1), 0.75, border_light),
            ("LINEBEFORE", (1, 0), (1, 0), 0.75, border_light),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("PADDING", (0, 0), (-1, -1), 10),
        ]),
    )
    story.append(hl_table)
    story.append(Spacer(1, 4 * mm))

    story.append(Paragraph("About the Destination", s_h2))
    story.append(Paragraph(_esc(di.about), s_body))

    if di.famous_attractions:
        story.append(Paragraph("Must-Visit Places & Attractions", s_h2))
        attr_rows = []
        for att in di.famous_attractions[:6]:
            attr_rows.append([
                Paragraph(f"<b>{_esc(att.name)}</b><br/><font color='#475569'>{_esc(att.highlight)}</font>", s_small),
                Paragraph(_esc(att.description), s_small),
            ])
        attr_table = Table(attr_rows, colWidths=[CONTENT_W * 0.34, CONTENT_W * 0.66])
        attr_table.setStyle(TableStyle([
            ("ROWBACKGROUNDS", (0, 0), (-1, -1), [colors.white, surface]),
            ("BOX", (0, 0), (-1, -1), 0.6, border_light),
            ("INNERGRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#E2E8F0")),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("PADDING", (0, 0), (-1, -1), 7),
        ]))
        story.append(attr_table)
        story.append(Spacer(1, 4 * mm))

    culture_food = Table(
        [[
            Paragraph(f"<b>LOCAL CULTURE</b><br/>{_esc(di.local_culture)}", s_small),
            Paragraph(
                f"<b>FAMOUS FOOD</b><br/>{', '.join(_esc(f) for f in di.famous_food[:8])}<br/><br/>"
                f"<b>BEST TIME TO VISIT</b><br/>{_esc(ov.best_time_to_visit)}",
                s_small,
            ),
        ]],
        colWidths=[CONTENT_W * 0.5, CONTENT_W * 0.5],
        style=TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), surface),
            ("BOX", (0, 0), (-1, -1), 0.6, border_light),
            ("LINEBEFORE", (1, 0), (1, 0), 0.6, border_light),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("PADDING", (0, 0), (-1, -1), 9),
        ]),
    )
    story.append(culture_food)
    story.append(PageBreak())

    # =========================================================================
    # PAGE 3+: DAY-WISE ITINERARY
    # =========================================================================
    gallery = theme.gallery_image_urls or [theme.hero_image_url]
    for idx, day in enumerate(brochure.itinerary):
        day_banner = Table(
            [[
                Paragraph(
                    f"<font color='#FFFFFF'><b>DAY {day.day_number}</b></font>  "
                    f"<font color='#CBD5E1'>|  {_esc(day.date)}</font>",
                    ParagraphStyle("DayNum", fontName=font_bold, fontSize=11, leading=14),
                ),
                Paragraph(
                    f"<font color='#FFFFFF'><b>{_esc(day.title)}</b></font>",
                    ParagraphStyle("DayTitle", fontName=font_bold, fontSize=11.5, leading=15, alignment=TA_RIGHT),
                ),
            ]],
            colWidths=[CONTENT_W * 0.34, CONTENT_W * 0.66],
            style=TableStyle([
                ("BACKGROUND", (0, 0), (-1, -1), primary),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("PADDING", (0, 0), (-1, -1), 9),
            ]),
        )
        story.append(day_banner)
        story.append(Spacer(1, 3 * mm))

        # Place a destination gallery image on key days (or every day with cycling)
        img_url = gallery[idx % len(gallery)]
        day_img_bytes = _fetch_image_bytes(
            img_url,
            day.image_query or day.title,
            theme.primary_hex,
            theme.secondary_hex,
            target_ratio=16 / 6,
        )
        story.append(_make_rl_image(day_img_bytes, width=CONTENT_W, height=48 * mm))
        story.append(Spacer(1, 3 * mm))

        story.append(Paragraph(_esc(day.description), s_body))

        # Morning / Afternoon / Evening timeline
        def _fmt_list(items: List[str]) -> str:
            return "<br/>".join(f"• {_esc(i)}" for i in items) if items else "• Leisure / Flexible"

        timeline = Table(
            [
                [
                    Paragraph("<b>MORNING</b>", ParagraphStyle("TLH", fontName=font_bold, fontSize=8.5, textColor=primary)),
                    Paragraph(_fmt_list(day.morning_activities), s_small),
                ],
                [
                    Paragraph("<b>AFTERNOON</b>", ParagraphStyle("TLH", fontName=font_bold, fontSize=8.5, textColor=primary)),
                    Paragraph(_fmt_list(day.afternoon_activities), s_small),
                ],
                [
                    Paragraph("<b>EVENING</b>", ParagraphStyle("TLH", fontName=font_bold, fontSize=8.5, textColor=primary)),
                    Paragraph(_fmt_list(day.evening_activities), s_small),
                ],
            ],
            colWidths=[CONTENT_W * 0.2, CONTENT_W * 0.8],
            style=TableStyle([
                ("ROWBACKGROUNDS", (0, 0), (-1, -1), [surface, colors.white]),
                ("BOX", (0, 0), (-1, -1), 0.6, border_light),
                ("INNERGRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#E2E8F0")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("PADDING", (0, 0), (-1, -1), 7),
            ]),
        )
        story.append(timeline)
        story.append(Spacer(1, 3 * mm))

        # Logistics & Stay Grid
        places_str = ", ".join(_esc(p) for p in day.places_to_visit) or "Local sightseeing"
        extra_costs_str = "; ".join(_esc(c) for c in day.additional_activity_costs) or "None specified"
        logistics = Table(
            [
                [
                    Paragraph(f"<b>Places to Visit:</b> {places_str}", s_small),
                    Paragraph(f"<b>Transportation:</b> {_esc(day.transportation or 'As per package')}", s_small),
                ],
                [
                    Paragraph(f"<b>Meals:</b> {_esc(day.meals or 'As per meal plan')}", s_small),
                    Paragraph(f"<b>Overnight Stay:</b> {_esc(day.accommodation or 'Hotel (subject to availability)')}", s_small),
                ],
                [
                    Paragraph(f"<b>Optional / Extra Costs (Est.):</b> {extra_costs_str}", s_small),
                    Paragraph(f"<b>Weather Precaution:</b> {_esc(day.weather_precautions or 'Carry warm layers')}", s_small),
                ],
            ],
            colWidths=[CONTENT_W * 0.5, CONTENT_W * 0.5],
            style=TableStyle([
                ("BACKGROUND", (0, 0), (-1, -1), surface),
                ("BOX", (0, 0), (-1, -1), 0.6, border_light),
                ("INNERGRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#E2E8F0")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("PADDING", (0, 0), (-1, -1), 7),
            ]),
        )
        story.append(logistics)
        story.append(PageBreak())

    # =========================================================================
    # PAGE: TOUR COST & PAYMENT SCHEDULE
    # =========================================================================
    pr = brochure.pricing
    story.append(Paragraph("Tour Cost & Package Pricing", s_h1))
    story.append(Paragraph(
        f"<i>{_esc(pr.pricing_disclaimer)}</i>",
        ParagraphStyle("Disc", fontName=font_reg, fontSize=8.5, leading=12, textColor=secondary, spaceAfter=6),
    ))

    # Highlight KPI Row
    kpi_table = Table(
        [[
            Paragraph(f"<b>TOTAL PACKAGE (EST.)</b><br/><font size='13'>{_fmt_money(pr.total_package_cost, currency, unicode_ok)}</font>", ParagraphStyle("K1", fontName=font_bold, fontSize=8.5, leading=16, textColor=colors.white, alignment=TA_CENTER)),
            Paragraph(f"<b>COST PER PERSON</b><br/><font size='13'>{_fmt_money(pr.cost_per_person, currency, unicode_ok)}</font>", ParagraphStyle("K2", fontName=font_bold, fontSize=8.5, leading=16, textColor=colors.white, alignment=TA_CENTER)),
            Paragraph(f"<b>DOUBLE SHARING</b><br/><font size='13'>{_fmt_money(pr.double_sharing_price, currency, unicode_ok)}</font>", ParagraphStyle("K3", fontName=font_bold, fontSize=8.5, leading=16, textColor=colors.white, alignment=TA_CENTER)),
            Paragraph(f"<b>TRIPLE SHARING</b><br/><font size='13'>{_fmt_money(pr.triple_sharing_price, currency, unicode_ok)}</font>", ParagraphStyle("K4", fontName=font_bold, fontSize=8.5, leading=16, textColor=colors.white, alignment=TA_CENTER)),
        ]],
        colWidths=[CONTENT_W / 4] * 4,
        style=TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), primary),
            ("INNERGRID", (0, 0), (-1, -1), 0.75, accent),
            ("PADDING", (0, 0), (-1, -1), 10),
        ]),
    )
    story.append(kpi_table)
    story.append(Spacer(1, 3 * mm))

    story.append(Paragraph(
        f"<b>Budget Fit ({_esc(pr.budget_fit_status)}):</b> {_esc(pr.budget_fit_note)}",
        s_body,
    ))
    story.append(Spacer(1, 2 * mm))

    # Cost Breakdown Table
    cost_rows = [[
        Paragraph("<b>Component</b>", ParagraphStyle("TH", fontName=font_bold, fontSize=9, textColor=colors.white)),
        Paragraph("<b>Estimated Cost</b>", ParagraphStyle("TH", fontName=font_bold, fontSize=9, textColor=colors.white, alignment=TA_RIGHT)),
        Paragraph("<b>Notes</b>", ParagraphStyle("TH", fontName=font_bold, fontSize=9, textColor=colors.white)),
    ]]
    for row in pr.cost_breakdown_rows:
        cost_rows.append([
            Paragraph(_esc(row.item), s_small),
            Paragraph(_fmt_money(row.estimated_cost, currency, unicode_ok), ParagraphStyle("TD_R", fontName=font_bold, fontSize=8.5, alignment=TA_RIGHT, textColor=text_dark)),
            Paragraph(_esc(row.notes), s_small),
        ])
    cost_rows.append([
        Paragraph("<b>Total Estimated Package Cost</b>", s_small),
        Paragraph(f"<b>{_fmt_money(pr.total_package_cost, currency, unicode_ok)}</b>", ParagraphStyle("TD_RB", fontName=font_bold, fontSize=9, alignment=TA_RIGHT, textColor=primary)),
        Paragraph(f"For {ov.total_travellers} traveller(s)", s_small),
    ])
    cost_table = Table(cost_rows, colWidths=[CONTENT_W * 0.34, CONTENT_W * 0.22, CONTENT_W * 0.44])
    cost_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), secondary),
        ("ROWBACKGROUNDS", (0, 1), (-1, -2), [colors.white, surface]),
        ("BACKGROUND", (0, -1), (-1, -1), colors.HexColor("#E2E8F0")),
        ("BOX", (0, 0), (-1, -1), 0.75, border_light),
        ("INNERGRID", (0, 0), (-1, -1), 0.4, border_light),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("PADDING", (0, 0), (-1, -1), 7),
    ]))
    story.append(cost_table)
    story.append(Spacer(1, 5 * mm))

    # Suggested Payment Schedule
    ps = brochure.payment_schedule
    story.append(Paragraph("Suggested Payment Installment Schedule", s_h2))
    story.append(Paragraph(f"<i>{_esc(ps.disclaimer)}</i>", s_small))
    if ps.custom_notes:
        story.append(Paragraph(f"<b>Custom Terms Note:</b> {_esc(ps.custom_notes)}", s_small))
    story.append(Spacer(1, 2 * mm))

    pay_rows = [[
        Paragraph("<b>Installment Stage</b>", ParagraphStyle("PTH", fontName=font_bold, fontSize=8.5, textColor=colors.white)),
        Paragraph("<b>Share</b>", ParagraphStyle("PTH", fontName=font_bold, fontSize=8.5, textColor=colors.white, alignment=TA_CENTER)),
        Paragraph("<b>Est. Amount</b>", ParagraphStyle("PTH", fontName=font_bold, fontSize=8.5, textColor=colors.white, alignment=TA_RIGHT)),
        Paragraph("<b>Suggested Timing</b>", ParagraphStyle("PTH", fontName=font_bold, fontSize=8.5, textColor=colors.white)),
    ]]
    for inst in ps.installments:
        pay_rows.append([
            Paragraph(_esc(inst.stage), s_small),
            Paragraph(f"{inst.percentage:.0f}%", ParagraphStyle("PC", fontName=font_reg, fontSize=8.5, alignment=TA_CENTER)),
            Paragraph(_fmt_money(inst.amount, currency, unicode_ok), ParagraphStyle("PR", fontName=font_bold, fontSize=8.5, alignment=TA_RIGHT)),
            Paragraph(_esc(inst.due_timing), s_small),
        ])
    pay_table = Table(pay_rows, colWidths=[CONTENT_W * 0.34, CONTENT_W * 0.12, CONTENT_W * 0.20, CONTENT_W * 0.34])
    pay_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), primary),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, surface]),
        ("BOX", (0, 0), (-1, -1), 0.75, border_light),
        ("INNERGRID", (0, 0), (-1, -1), 0.4, border_light),
        ("PADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(pay_table)
    story.append(PageBreak())

    # =========================================================================
    # PAGE: INCLUSIONS & EXCLUSIONS
    # =========================================================================
    story.append(Paragraph("Package Inclusions & Exclusions", s_h1))
    story.append(Spacer(1, 2 * mm))

    inc_rows = [[Paragraph("<font color='#FFFFFF'><b>PACKAGE INCLUSIONS</b></font>", ParagraphStyle("IH", fontName=font_bold, fontSize=10))]]
    for item in brochure.inclusions:
        inc_rows.append([
            Paragraph(f"<font color='#15803D'><b>{check_sym}</b></font>  {_esc(item)}", s_body)
        ])
    inc_table = Table(inc_rows, colWidths=[CONTENT_W])
    inc_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#15803D")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.HexColor("#F0FDF4"), colors.white]),
        ("BOX", (0, 0), (-1, -1), 0.75, colors.HexColor("#86EFAC")),
        ("INNERGRID", (0, 1), (-1, -1), 0.3, colors.HexColor("#DCFCE7")),
        ("PADDING", (0, 0), (-1, -1), 7),
    ]))
    story.append(inc_table)
    story.append(Spacer(1, 6 * mm))

    exc_rows = [[Paragraph("<font color='#FFFFFF'><b>PACKAGE EXCLUSIONS</b></font>", ParagraphStyle("EH", fontName=font_bold, fontSize=10))]]
    for item in brochure.exclusions:
        exc_rows.append([
            Paragraph(f"<font color='#B91C1C'><b>{cross_sym}</b></font>  {_esc(item)}", s_body)
        ])
    exc_table = Table(exc_rows, colWidths=[CONTENT_W])
    exc_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#B91C1C")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.HexColor("#FEF2F2"), colors.white]),
        ("BOX", (0, 0), (-1, -1), 0.75, colors.HexColor("#FCA5A5")),
        ("INNERGRID", (0, 1), (-1, -1), 0.3, colors.HexColor("#FEE2E2")),
        ("PADDING", (0, 0), (-1, -1), 7),
    ]))
    story.append(exc_table)
    story.append(PageBreak())

    # =========================================================================
    # PAGE: WEATHER & SMART TRAVEL INFORMATION
    # =========================================================================
    wx = brochure.weather_and_travel_info
    story.append(Paragraph("Weather & Smart Travel Information", s_h1))

    live_badge = "LIVE OPEN-METEO FORECAST" if wx.live_forecast_available else "SEASONAL EXPECTATIONS (OUTSIDE LIVE WINDOW)"
    wx_box = Table(
        [[
            Paragraph(
                f"<b>{live_badge}</b><br/>{_esc(wx.live_forecast_summary or 'Live forecast not available for the selected dates.')}<br/><br/>"
                f"<b>SEASONAL EXPECTATIONS</b><br/>{_esc(wx.seasonal_expectations)}",
                s_body,
            )
        ]],
        colWidths=[CONTENT_W],
        style=TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), surface),
            ("BOX", (0, 0), (-1, -1), 0.75, accent),
            ("PADDING", (0, 0), (-1, -1), 10),
        ]),
    )
    story.append(wx_box)
    story.append(Spacer(1, 4 * mm))

    cloth_html = "<br/>".join(f"• {_esc(c)}" for c in wx.recommended_clothing)
    pack_html = "<br/>".join(f"• {_esc(p)}" for p in wx.packing_checklist)
    story.append(Table(
        [[
            Paragraph(f"<b>RECOMMENDED CLOTHING</b><br/><br/>{cloth_html}", s_small),
            Paragraph(f"<b>SMART PACKING CHECKLIST</b><br/><br/>{pack_html}", s_small),
        ]],
        colWidths=[CONTENT_W * 0.5, CONTENT_W * 0.5],
        style=TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), colors.white),
            ("BOX", (0, 0), (-1, -1), 0.6, border_light),
            ("LINEBEFORE", (1, 0), (1, 0), 0.6, border_light),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("PADDING", (0, 0), (-1, -1), 9),
        ]),
    ))
    story.append(Spacer(1, 4 * mm))

    prec_html = "<br/>".join(f"• {_esc(t)}" for t in wx.travel_precautions)
    alt_html = "<br/>".join(f"• {_esc(a)}" for a in wx.bad_weather_alternatives)
    story.append(Table(
        [[
            Paragraph(f"<b>TRAVEL SAFETY PRECAUTIONS</b><br/><br/>{prec_html}", s_small),
            Paragraph(f"<b>BAD-WEATHER ALTERNATIVES</b><br/><br/>{alt_html}", s_small),
        ]],
        colWidths=[CONTENT_W * 0.5, CONTENT_W * 0.5],
        style=TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), surface),
            ("BOX", (0, 0), (-1, -1), 0.6, border_light),
            ("LINEBEFORE", (1, 0), (1, 0), 0.6, border_light),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("PADDING", (0, 0), (-1, -1), 9),
        ]),
    ))
    story.append(PageBreak())

    # =========================================================================
    # PAGE: TERMS & CONDITIONS
    # =========================================================================
    tc = brochure.terms_and_conditions
    story.append(Paragraph("Terms & Conditions", s_h1))
    story.append(Table(
        [[Paragraph(f"<b>NOTICE:</b> {_esc(tc.provider_confirmation_note)}", ParagraphStyle("TCN", fontName=font_bold, fontSize=9.5, textColor=primary))]],
        colWidths=[CONTENT_W],
        style=TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), surface),
            ("BOX", (0, 0), (-1, -1), 1.0, primary),
            ("PADDING", (0, 0), (-1, -1), 9),
        ]),
    ))
    story.append(Spacer(1, 3 * mm))

    sections_tc = [
        ("Booking Conditions", tc.booking_conditions),
        ("Availability Conditions", tc.availability_conditions),
        ("Check-in & Check-out Information", tc.checkin_checkout_info),
        ("Weather-Related Changes", tc.weather_related_changes),
        ("Transportation Conditions", tc.transportation_conditions),
        ("Hotel Policies", tc.hotel_policies),
        ("Safety Precautions", tc.safety_precautions),
        ("Cancellation Policy", tc.cancellation_policy),
        ("Refund Policy", tc.refund_policy),
    ]
    for title_tc, items_tc in sections_tc:
        if items_tc:
            block = [Paragraph(title_tc, s_h3)]
            for line in items_tc:
                block.append(Paragraph(f"• {_esc(line)}", s_small))
            story.append(KeepTogether(block))

    story.append(PageBreak())

    # =========================================================================
    # FINAL PAGE: BRANDED CLOSING
    # =========================================================================
    closing_table = Table(
        [
            [Spacer(1, 32 * mm)],
            [Paragraph("<b>MUSAFIR</b>", ParagraphStyle("EndB", fontName=font_bold, fontSize=14, textColor=accent, alignment=TA_CENTER))],
            [Spacer(1, 4 * mm)],
            [Paragraph(f"<b>Thank You for Planning with MUSAFIR</b>", ParagraphStyle("EndT", fontName=font_bold, fontSize=22, leading=28, textColor=colors.white, alignment=TA_CENTER))],
            [Spacer(1, 4 * mm)],
            [Paragraph(
                f"May your journey to {_esc(ov.destination)} bring unforgettable mountain mornings, "
                "warm hospitality, and cherished memories with your loved ones.",
                ParagraphStyle("EndM", fontName=font_reg, fontSize=11, leading=16, textColor=colors.HexColor("#E2E8F0"), alignment=TA_CENTER),
            )],
            [Spacer(1, 14 * mm)],
            [Paragraph(
                f"Package: {_esc(ov.package_title)}  •  Duration: {_esc(ov.duration_label)}<br/>"
                "Generated by MUSAFIR • All rates, availability, and terms are subject to travel provider confirmation.",
                ParagraphStyle("EndF", fontName=font_reg, fontSize=8.5, leading=13, textColor=colors.HexColor("#CBD5E1"), alignment=TA_CENTER),
            )],
            [Spacer(1, 32 * mm)],
        ],
        colWidths=[CONTENT_W],
        style=TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), primary),
            ("BOX", (0, 0), (-1, -1), 1.5, accent),
            ("LEFTPADDING", (0, 0), (-1, -1), 16),
            ("RIGHTPADDING", (0, 0), (-1, -1), 16),
        ]),
    )
    story.append(closing_table)

    doc.build(
        story,
        canvasmaker=lambda *args, **kwargs: _NumberedCanvas(
            *args,
            brochure_title=brochure.overview.package_title,
            primary_color=primary,
            accent_color=accent,
            font_reg=font_reg,
            font_bold=font_bold,
            **kwargs,
        ),
    )
    return buffer.getvalue()

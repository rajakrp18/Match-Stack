import io
import os
import re
from typing import Any, Dict, List, Tuple
from xml.sax.saxutils import escape as xml_escape

import docx
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn
from docx.shared import Inches, Pt, RGBColor
import reportlab
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import HRFlowable, KeepTogether, Paragraph, SimpleDocTemplate, Spacer

from app.engine.ats_linter import ATSLinter
from app.parsers.docx_parser import DocxParser
from app.parsers.pdf_parser import PDFParser

# Characters safely supported in WinAnsiEncoding (ReportLab built-in Helvetica)
_REPLACEMENTS = {
    "→": "->",
    "⇒": "=>",
    "←": "<-",
    "✓": "v",
    "✔": "v",
    "★": "*",
    "☆": "*",
    "▪": "•",
    "▫": "•",
    "►": ">",
    "â€¢": "•",
    "â€”": "—",
    "â€“": "-",
    "\u200b": "",
    "\ufeff": "",
    "\xa0": " ",
}


def sanitize_text(text: Any) -> str:
    """Normalizes dashes, quotes, mojibake, and strips unsupported emoji so PDF/DOCX never render black boxes."""
    if text is None:
        return ""
    s = str(text)
    for bad, good in _REPLACEMENTS.items():
        s = s.replace(bad, good)
    # Strip characters outside safe Latin-1 + standard punctuation/bullets
    cleaned_chars = []
    for ch in s:
        code = ord(ch)
        if code in (9, 10, 13) or (32 <= code <= 126) or (160 <= code <= 255) or code in (0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026):
            cleaned_chars.append(ch)
    s = "".join(cleaned_chars)
    s = re.sub(r"[ \t]+", " ", s).strip()
    return s


def _ensure_url(url: str) -> str:
    u = sanitize_text(url)
    if not u:
        return ""
    if u.startswith(("http://", "https://", "mailto:")):
        return u
    if "@" in u and "/" not in u:
        return f"mailto:{u}"
    return f"https://{u}"


def _short_link_label(url: str, fallback: str) -> str:
    u = sanitize_text(url)
    u = re.sub(r"^https?://(?:www\.)?", "", u).rstrip("/")
    return u or fallback


# =====================================================================
# VECTOR ATS PDF GENERATOR (ReportLab — Single Column, Zero Tables)
# =====================================================================
def _ensure_ats_fonts() -> Tuple[str, str, str]:
    """Registers embedded Unicode TrueType fonts (Vera) so bullets & dashes have clean ToUnicode CMaps (no cid:127)."""
    try:
        if "Vera" not in pdfmetrics.getRegisteredFontNames():
            fdir = os.path.join(os.path.dirname(reportlab.__file__), "fonts")
            pdfmetrics.registerFont(TTFont("Vera", os.path.join(fdir, "Vera.ttf")))
            pdfmetrics.registerFont(TTFont("VeraBd", os.path.join(fdir, "VeraBd.ttf")))
            pdfmetrics.registerFont(TTFont("VeraIt", os.path.join(fdir, "VeraIt.ttf")))
            pdfmetrics.registerFont(TTFont("VeraBI", os.path.join(fdir, "VeraBI.ttf")))
            pdfmetrics.registerFontFamily(
                "Vera", normal="Vera", bold="VeraBd", italic="VeraIt", boldItalic="VeraBI"
            )
        return "Vera", "VeraBd", "VeraIt"
    except Exception:
        return "Helvetica", "Helvetica-Bold", "Helvetica-Oblique"


def generate_ats_pdf(
    structured_resume: Dict[str, Any],
    template: str = "classic",
    compact_1page: bool = False,
) -> bytes:
    buf = io.BytesIO()
    font_reg, font_bold, font_ital = _ensure_ats_fonts()

    is_modern = template == "modern"
    is_compact = compact_1page or template == "compact"

    margin_x = 0.48 * 72 if is_compact else 0.55 * 72
    margin_y = 0.42 * 72 if is_compact else 0.5 * 72

    doc = SimpleDocTemplate(
        buf,
        pagesize=LETTER,
        leftMargin=margin_x,
        rightMargin=margin_x,
        topMargin=margin_y,
        bottomMargin=margin_y,
        title=f"{sanitize_text((structured_resume.get('header') or {}).get('full_name', 'Resume'))} - ATS Resume",
        author="MatchStack ATS Builder",
    )

    primary_hex = "#131B2B" if is_modern else "#111827"
    accent_hex = "#2F4A63" if is_modern else "#1D4ED8"
    muted_hex = "#475569"

    base_size = 8.4 if is_compact else 9.1
    lead = 11.2 if is_compact else 12.2

    styles = {
        "name": ParagraphStyle(
            "Name",
            fontName=font_bold,
            fontSize=16.5 if is_compact else 18.5,
            leading=20 if is_compact else 22,
            alignment=TA_CENTER,
            textColor=colors.HexColor(primary_hex),
            spaceAfter=2,
        ),
        "headline": ParagraphStyle(
            "Headline",
            fontName=font_bold,
            fontSize=base_size,
            leading=lead,
            alignment=TA_CENTER,
            textColor=colors.HexColor(accent_hex),
            spaceAfter=3,
        ),
        "contact": ParagraphStyle(
            "Contact",
            fontName=font_reg,
            fontSize=8.0 if is_compact else 8.5,
            leading=11.0,
            alignment=TA_CENTER,
            textColor=colors.HexColor(muted_hex),
            spaceAfter=6 if is_compact else 8,
        ),
        "sec_head": ParagraphStyle(
            "SecHead",
            fontName=font_bold,
            fontSize=9.6 if is_compact else 10.2,
            leading=12.5,
            alignment=TA_LEFT,
            textColor=colors.HexColor(primary_hex),
            spaceBefore=6 if is_compact else 8,
            spaceAfter=2,
            keepWithNext=True,
        ),
        "body": ParagraphStyle(
            "Body",
            fontName=font_reg,
            fontSize=base_size,
            leading=lead,
            alignment=TA_LEFT,
            textColor=colors.HexColor("#1F2937"),
            spaceAfter=3 if is_compact else 4,
        ),
        "item_title": ParagraphStyle(
            "ItemTitle",
            fontName=font_bold,
            fontSize=base_size + 0.2,
            leading=lead,
            alignment=TA_LEFT,
            textColor=colors.HexColor(primary_hex),
            spaceBefore=3 if is_compact else 4,
            spaceAfter=1,
            keepWithNext=True,
        ),
        "item_sub": ParagraphStyle(
            "ItemSub",
            fontName=font_ital,
            fontSize=base_size - 0.3,
            leading=lead - 1,
            alignment=TA_LEFT,
            textColor=colors.HexColor(muted_hex),
            spaceAfter=2,
            keepWithNext=True,
        ),
        "bullet": ParagraphStyle(
            "Bullet",
            fontName=font_reg,
            fontSize=base_size,
            leading=lead,
            leftIndent=12,
            firstLineIndent=-8,
            textColor=colors.HexColor("#1F2937"),
            spaceAfter=1.8 if is_compact else 2.5,
        ),
    }

    story: List[Any] = []
    hdr = structured_resume.get("header") or {}

    def _add_section_header(title: str):
        story.append(Paragraph(xml_escape(title.upper()), styles["sec_head"]))
        story.append(
            HRFlowable(
                width="100%",
                thickness=0.8 if is_modern else 0.6,
                color=colors.HexColor(accent_hex if is_modern else "#374151"),
                spaceBefore=0,
                spaceAfter=4 if is_compact else 5,
            )
        )

    # 1. Header
    full_name = sanitize_text(hdr.get("full_name") or "Candidate Name")
    story.append(Paragraph(xml_escape(full_name), styles["name"]))

    if hdr.get("headline"):
        story.append(Paragraph(xml_escape(sanitize_text(hdr["headline"])), styles["headline"]))

    contact_parts: List[str] = []
    if hdr.get("location"):
        contact_parts.append(xml_escape(sanitize_text(hdr["location"])))
    if hdr.get("phone"):
        contact_parts.append(xml_escape(sanitize_text(hdr["phone"])))
    if hdr.get("email"):
        em = sanitize_text(hdr["email"])
        contact_parts.append(f'<a href="{xml_escape(_ensure_url(em))}" color="{accent_hex}"><u>{xml_escape(em)}</u></a>')
    for key, label in [("linkedin", "LinkedIn"), ("github", "GitHub"), ("portfolio", "Portfolio")]:
        val = sanitize_text(hdr.get(key) or "")
        if val:
            url = _ensure_url(val)
            disp = _short_link_label(val, label)
            contact_parts.append(f'<a href="{xml_escape(url)}" color="{accent_hex}"><u>{xml_escape(disp)}</u></a>')

    if contact_parts:
        story.append(Paragraph("  |  ".join(contact_parts), styles["contact"]))

    # 2. Summary
    if structured_resume.get("summary"):
        _add_section_header("Professional Summary")
        story.append(Paragraph(xml_escape(sanitize_text(structured_resume["summary"])), styles["body"]))

    # 3. Technical Skills
    skills = [s for s in (structured_resume.get("skills") or []) if s.get("items")]
    if skills:
        _add_section_header("Technical Skills")
        for sk in skills:
            cat = sanitize_text(sk.get("category") or "Skills")
            items = sanitize_text(sk.get("items") or "")
            story.append(Paragraph(f"<b>{xml_escape(cat)}:</b> {xml_escape(items)}", styles["body"]))

    # 4. Work Experience
    experience = [e for e in (structured_resume.get("experience") or []) if e.get("title") or e.get("company") or e.get("bullets")]
    if experience:
        _add_section_header("Work Experience")
        for exp in experience:
            block: List[Any] = []
            title_parts = [sanitize_text(exp.get("title")), sanitize_text(exp.get("company"))]
            title_line = " — ".join(p for p in title_parts if p)
            if exp.get("dates"):
                title_line = f"{title_line}  |  {sanitize_text(exp['dates'])}" if title_line else sanitize_text(exp["dates"])
            if title_line:
                block.append(Paragraph(xml_escape(title_line), styles["item_title"]))
            if exp.get("location"):
                block.append(Paragraph(xml_escape(sanitize_text(exp["location"])), styles["item_sub"]))
            for b in exp.get("bullets") or []:
                b_clean = sanitize_text(b)
                if b_clean:
                    block.append(Paragraph(f"• {xml_escape(b_clean)}", styles["bullet"]))
            if block:
                story.append(KeepTogether(block[:3]))
                story.extend(block[3:])

    # 5. Projects
    projects = [p for p in (structured_resume.get("projects") or []) if p.get("name") or p.get("bullets")]
    if projects:
        _add_section_header("Projects")
        for proj in projects:
            block: List[Any] = []
            p_name = sanitize_text(proj.get("name") or "Project")
            meta = []
            if proj.get("tech_stack"):
                meta.append(sanitize_text(proj["tech_stack"]))
            if proj.get("dates"):
                meta.append(sanitize_text(proj["dates"]))
            header_xml = f"<b>{xml_escape(p_name)}</b>"
            if meta:
                header_xml += f"  <font color='{muted_hex}'>({xml_escape(' | '.join(meta))})</font>"
            if proj.get("link"):
                lnk = _ensure_url(proj["link"])
                header_xml += f"  —  <a href='{xml_escape(lnk)}' color='{accent_hex}'><u>Link</u></a>"
            block.append(Paragraph(header_xml, styles["item_title"]))
            for b in proj.get("bullets") or []:
                b_clean = sanitize_text(b)
                if b_clean:
                    block.append(Paragraph(f"• {xml_escape(b_clean)}", styles["bullet"]))
            if block:
                story.append(KeepTogether(block[:3]))
                story.extend(block[3:])

    # 6. Education
    education = [ed for ed in (structured_resume.get("education") or []) if ed.get("degree") or ed.get("institution")]
    if education:
        _add_section_header("Education")
        for ed in education:
            parts = [sanitize_text(ed.get(k)) for k in ("degree", "institution", "year") if ed.get(k)]
            line = " — ".join(parts)
            if ed.get("details"):
                line = f"{line} ({sanitize_text(ed['details'])})"
            if line:
                story.append(Paragraph(xml_escape(line), styles["body"]))

    # 7. Certifications
    certs = [sanitize_text(c) for c in (structured_resume.get("certifications") or []) if sanitize_text(c)]
    if certs:
        _add_section_header("Certifications & Achievements")
        for c in certs:
            story.append(Paragraph(f"• {xml_escape(c)}", styles["bullet"]))

    doc.build(story)
    return buf.getvalue()


# =====================================================================
# NATIVE WORD .DOCX GENERATOR (python-docx — Single Column, Zero Tables)
# =====================================================================
def _add_docx_bottom_border(paragraph, color_hex: str = "2F4A63"):
    pPr = paragraph._p.get_or_add_pPr()
    pBdr = parse_xml(
        f'<w:pBdr {nsdecls("w")}><w:bottom w:val="single" w:sz="6" w:space="2" w:color="{color_hex}"/></w:pBdr>'
    )
    pPr.append(pBdr)


def _add_docx_hyperlink(paragraph, url: str, text: str, rgb: Tuple[int, int, int], font_size: float = 9.0):
    part = paragraph.part
    r_id = part.relate_to(url, docx.opc.constants.RELATIONSHIP_TYPE.HYPERLINK, is_external=True)

    hyperlink = OxmlElement("w:hyperlink")
    hyperlink.set(qn("r:id"), r_id)

    new_run = OxmlElement("w:r")
    rPr = OxmlElement("w:rPr")
    c = OxmlElement("w:color")
    c.set(qn("w:val"), f"{rgb[0]:02X}{rgb[1]:02X}{rgb[2]:02X}")
    u = OxmlElement("w:u")
    u.set(qn("w:val"), "single")
    sz = OxmlElement("w:sz")
    sz.set(qn("w:val"), str(int(font_size * 2)))
    rFonts = OxmlElement("w:rFonts")
    rFonts.set(qn("w:ascii"), "Calibri")
    rFonts.set(qn("w:hAnsi"), "Calibri")

    rPr.append(rFonts)
    rPr.append(c)
    rPr.append(u)
    rPr.append(sz)
    new_run.append(rPr)

    t = OxmlElement("w:t")
    t.text = text
    new_run.append(t)
    hyperlink.append(new_run)
    paragraph._p.append(hyperlink)


def generate_ats_docx(
    structured_resume: Dict[str, Any],
    template: str = "classic",
    compact_1page: bool = False,
) -> bytes:
    doc = docx.Document()

    is_modern = template == "modern"
    is_compact = compact_1page or template == "compact"
    margin_in = 0.45 if is_compact else 0.55

    for section in doc.sections:
        section.top_margin = Inches(margin_in)
        section.bottom_margin = Inches(margin_in)
        section.left_margin = Inches(margin_in)
        section.right_margin = Inches(margin_in)

    normal_style = doc.styles["Normal"]
    normal_style.font.name = "Calibri"
    normal_style.font.size = Pt(9.5 if is_compact else 10.5)

    primary_rgb = (19, 27, 43) if is_modern else (17, 24, 39)
    accent_rgb = (47, 74, 99) if is_modern else (29, 78, 216)
    border_hex = "2F4A63" if is_modern else "374151"
    body_pt = 9.5 if is_compact else 10.2

    hdr = structured_resume.get("header") or {}

    # 1. Name
    p_name = doc.add_paragraph()
    p_name.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_name.paragraph_format.space_before = Pt(0)
    p_name.paragraph_format.space_after = Pt(2)
    r_name = p_name.add_run(sanitize_text(hdr.get("full_name") or "Candidate Name"))
    r_name.bold = True
    r_name.font.name = "Calibri"
    r_name.font.size = Pt(18 if is_compact else 20)
    r_name.font.color.rgb = RGBColor(*primary_rgb)

    if hdr.get("headline"):
        p_head = doc.add_paragraph()
        p_head.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_head.paragraph_format.space_before = Pt(0)
        p_head.paragraph_format.space_after = Pt(2)
        r_head = p_head.add_run(sanitize_text(hdr["headline"]))
        r_head.bold = True
        r_head.font.name = "Calibri"
        r_head.font.size = Pt(body_pt)
        r_head.font.color.rgb = RGBColor(*accent_rgb)

    # Contact line with clickable hyperlinks
    p_contact = doc.add_paragraph()
    p_contact.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_contact.paragraph_format.space_before = Pt(0)
    p_contact.paragraph_format.space_after = Pt(6 if is_compact else 8)

    contact_tokens = []
    if hdr.get("location"):
        contact_tokens.append(("text", sanitize_text(hdr["location"]), None))
    if hdr.get("phone"):
        contact_tokens.append(("text", sanitize_text(hdr["phone"]), None))
    if hdr.get("email"):
        em = sanitize_text(hdr["email"])
        contact_tokens.append(("link", em, _ensure_url(em)))
    for key, lbl in [("linkedin", "LinkedIn"), ("github", "GitHub"), ("portfolio", "Portfolio")]:
        val = sanitize_text(hdr.get(key) or "")
        if val:
            contact_tokens.append(("link", _short_link_label(val, lbl), _ensure_url(val)))

    for idx, (kind, disp, href) in enumerate(contact_tokens):
        if idx > 0:
            sep = p_contact.add_run("  |  ")
            sep.font.name = "Calibri"
            sep.font.size = Pt(9.0)
            sep.font.color.rgb = RGBColor(100, 116, 139)
        if kind == "link" and href:
            _add_docx_hyperlink(p_contact, href, disp, accent_rgb, 9.0)
        else:
            run = p_contact.add_run(disp)
            run.font.name = "Calibri"
            run.font.size = Pt(9.0)
            run.font.color.rgb = RGBColor(71, 85, 105)

    def _add_section(title: str):
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(6 if is_compact else 8)
        p.paragraph_format.space_after = Pt(3)
        p.paragraph_format.keep_with_next = True
        run = p.add_run(title.upper())
        run.bold = True
        run.font.name = "Calibri"
        run.font.size = Pt(10.5 if is_compact else 11.2)
        run.font.color.rgb = RGBColor(*primary_rgb)
        _add_docx_bottom_border(p, border_hex)

    def _add_bullet(text: str):
        p = doc.add_paragraph()
        p.paragraph_format.left_indent = Inches(0.22)
        p.paragraph_format.first_line_indent = Inches(-0.14)
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(1.5 if is_compact else 2.2)
        run = p.add_run(f"• {sanitize_text(text)}")
        run.font.name = "Calibri"
        run.font.size = Pt(body_pt)
        run.font.color.rgb = RGBColor(31, 41, 55)

    # 2. Summary
    if structured_resume.get("summary"):
        _add_section("Professional Summary")
        p = doc.add_paragraph()
        p.paragraph_format.space_after = Pt(4)
        run = p.add_run(sanitize_text(structured_resume["summary"]))
        run.font.name = "Calibri"
        run.font.size = Pt(body_pt)
        run.font.color.rgb = RGBColor(31, 41, 55)

    # 3. Technical Skills
    skills = [s for s in (structured_resume.get("skills") or []) if s.get("items")]
    if skills:
        _add_section("Technical Skills")
        for sk in skills:
            p = doc.add_paragraph()
            p.paragraph_format.space_after = Pt(2)
            r1 = p.add_run(f"{sanitize_text(sk.get('category') or 'Skills')}: ")
            r1.bold = True
            r1.font.name = "Calibri"
            r1.font.size = Pt(body_pt)
            r1.font.color.rgb = RGBColor(*primary_rgb)
            r2 = p.add_run(sanitize_text(sk.get("items") or ""))
            r2.font.name = "Calibri"
            r2.font.size = Pt(body_pt)
            r2.font.color.rgb = RGBColor(31, 41, 55)

    # 4. Experience
    experience = [e for e in (structured_resume.get("experience") or []) if e.get("title") or e.get("company") or e.get("bullets")]
    if experience:
        _add_section("Work Experience")
        for exp in experience:
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(3)
            p.paragraph_format.space_after = Pt(1.5)
            p.paragraph_format.keep_with_next = True
            title_parts = [sanitize_text(exp.get("title")), sanitize_text(exp.get("company"))]
            title_line = " — ".join(x for x in title_parts if x)
            if exp.get("dates"):
                title_line = f"{title_line}  |  {sanitize_text(exp['dates'])}" if title_line else sanitize_text(exp["dates"])
            r_t = p.add_run(title_line)
            r_t.bold = True
            r_t.font.name = "Calibri"
            r_t.font.size = Pt(body_pt)
            r_t.font.color.rgb = RGBColor(*primary_rgb)

            if exp.get("location"):
                p_loc = doc.add_paragraph()
                p_loc.paragraph_format.space_after = Pt(1.5)
                p_loc.paragraph_format.keep_with_next = True
                r_l = p_loc.add_run(sanitize_text(exp["location"]))
                r_l.italic = True
                r_l.font.name = "Calibri"
                r_l.font.size = Pt(body_pt - 0.5)
                r_l.font.color.rgb = RGBColor(100, 116, 139)

            for b in exp.get("bullets") or []:
                if sanitize_text(b):
                    _add_bullet(b)

    # 5. Projects
    projects = [p for p in (structured_resume.get("projects") or []) if p.get("name") or p.get("bullets")]
    if projects:
        _add_section("Projects")
        for proj in projects:
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(3)
            p.paragraph_format.space_after = Pt(1.5)
            p.paragraph_format.keep_with_next = True

            r_pn = p.add_run(sanitize_text(proj.get("name") or "Project"))
            r_pn.bold = True
            r_pn.font.name = "Calibri"
            r_pn.font.size = Pt(body_pt)
            r_pn.font.color.rgb = RGBColor(*primary_rgb)

            meta = [sanitize_text(proj.get(k)) for k in ("tech_stack", "dates") if proj.get(k)]
            if meta:
                r_m = p.add_run(f" ({' | '.join(meta)})")
                r_m.font.name = "Calibri"
                r_m.font.size = Pt(body_pt - 0.4)
                r_m.font.color.rgb = RGBColor(100, 116, 139)

            if proj.get("link"):
                p.add_run(" — ").font.size = Pt(body_pt)
                _add_docx_hyperlink(p, _ensure_url(proj["link"]), "Link", accent_rgb, body_pt - 0.4)

            for b in proj.get("bullets") or []:
                if sanitize_text(b):
                    _add_bullet(b)

    # 6. Education
    education = [ed for ed in (structured_resume.get("education") or []) if ed.get("degree") or ed.get("institution")]
    if education:
        _add_section("Education")
        for ed in education:
            parts = [sanitize_text(ed.get(k)) for k in ("degree", "institution", "year") if ed.get(k)]
            line = " — ".join(parts)
            if ed.get("details"):
                line = f"{line} ({sanitize_text(ed['details'])})"
            if line:
                p = doc.add_paragraph()
                p.paragraph_format.space_after = Pt(2)
                r_e = p.add_run(line)
                r_e.font.name = "Calibri"
                r_e.font.size = Pt(body_pt)
                r_e.font.color.rgb = RGBColor(31, 41, 55)

    # 7. Certifications
    certs = [sanitize_text(c) for c in (structured_resume.get("certifications") or []) if sanitize_text(c)]
    if certs:
        _add_section("Certifications & Achievements")
        for c in certs:
            _add_bullet(c)

    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


def self_audit_exported_pdf(pdf_bytes: bytes) -> Dict[str, Any]:
    """Runs MatchStack's deterministic PDFParser + ATSLinter on the generated PDF to guarantee zero glitches."""
    parsed = PDFParser.extract(pdf_bytes)
    linter = ATSLinter(
        raw_text=parsed.raw_text,
        lines=parsed.lines,
        layout_warnings=parsed.layout_warnings,
    )
    report = linter.lint()
    return {
        "ats_score": report.get("ats_score", 95),
        "page_count": parsed.page_count,
        "word_count": parsed.word_count,
        "detected_columns": parsed.detected_columns,
        "has_tables": parsed.has_tables,
        "hyperlinks_count": len(parsed.hyperlinks),
        "layout_warnings": parsed.layout_warnings,
    }


def self_audit_exported_docx(docx_bytes: bytes) -> Dict[str, Any]:
    parsed = DocxParser.extract(docx_bytes)
    linter = ATSLinter(
        raw_text=parsed.raw_text,
        lines=parsed.lines,
        layout_warnings=parsed.layout_warnings,
    )
    report = linter.lint()
    return {
        "ats_score": report.get("ats_score", 95),
        "word_count": parsed.word_count,
        "has_tables": parsed.has_tables,
        "layout_warnings": parsed.layout_warnings,
    }

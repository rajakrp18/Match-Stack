import io
import re
from typing import Dict, Any, List, Optional
import pypdf
import pdfplumber

class PDFParseResult:
    def __init__(
        self,
        raw_text: str,
        lines: List[str],
        page_count: int,
        layout_warnings: List[Dict[str, Any]],
        detected_columns: int,
        has_tables: bool,
        char_count: int,
        word_count: int
    ):
        self.raw_text = raw_text
        self.lines = lines
        self.page_count = page_count
        self.layout_warnings = layout_warnings
        self.detected_columns = detected_columns
        self.has_tables = has_tables
        self.char_count = char_count
        self.word_count = word_count

    def to_dict(self) -> Dict[str, Any]:
        return {
            "raw_text": self.raw_text,
            "lines_preview": self.lines[:100],  # first 100 lines for ATS stream preview
            "page_count": self.page_count,
            "layout_warnings": self.layout_warnings,
            "detected_columns": self.detected_columns,
            "has_tables": self.has_tables,
            "char_count": self.char_count,
            "word_count": self.word_count
        }

class PDFParser:
    @staticmethod
    def extract(file_bytes: bytes) -> PDFParseResult:
        layout_warnings: List[Dict[str, Any]] = []
        raw_text_parts: List[str] = []
        has_tables = False
        detected_columns = 1
        page_count = 0

        # 1. Inspect using pdfplumber for layout geometry and multi-column check
        try:
            with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
                page_count = len(pdf.pages)
                
                # Check page count recommendations
                if page_count > 2:
                    layout_warnings.append({
                        "type": "page_count",
                        "severity": "medium",
                        "message": f"Resume is {page_count} pages long. For < 8-10 years of experience, standard enterprise ATS and recruiters heavily prefer 1 to 2 pages."
                    })
                
                # Analyze layout page by page
                multi_column_detected_pages = []
                for idx, page in enumerate(pdf.pages):
                    page_num = idx + 1
                    
                    # Check for tables
                    tables = page.find_tables()
                    if tables:
                        has_tables = True
                        layout_warnings.append({
                            "type": "table_detected",
                            "severity": "high",
                            "message": f"Page {page_num} contains table structures. Many legacy ATS extractors (Workday, Taleo) strip table borders or read across rows incorrectly, corrupting date-job alignments."
                        })
                    
                    # Multi-column heuristic: extract words with coordinates
                    words = page.extract_words()
                    if words and len(words) > 30:
                        page_width = float(page.width)
                        midpoint = page_width / 2.0
                        
                        # Cluster words into left half and right half
                        left_words = [w for w in words if float(w['x1']) < midpoint]
                        right_words = [w for w in words if float(w['x0']) > midpoint]
                        
                        # If both left and right contain a significant portion (> 25% of total words each)
                        total_words = len(words)
                        if (len(left_words) / total_words > 0.25) and (len(right_words) / total_words > 0.25):
                            # Check if lines overlap vertically (indicating multi-column flow)
                            overlapping_y = 0
                            for lw in left_words[:50]:
                                for rw in right_words[:50]:
                                    if abs(float(lw['top']) - float(rw['top'])) < 4.0:
                                        overlapping_y += 1
                            
                            if overlapping_y > 10:
                                multi_column_detected_pages.append(page_num)

                    # Extract page text with layout
                    page_text = page.extract_text(layout=False) or ""
                    raw_text_parts.append(page_text)

                if multi_column_detected_pages:
                    detected_columns = 2
                    layout_warnings.append({
                        "type": "multi_column",
                        "severity": "high",
                        "message": f"Multi-column layout detected on Page(s) {', '.join(map(str, multi_column_detected_pages))}. Enterprise ATS text streams read left-to-right horizontally, which causes two columns to scramble into nonsense sentences."
                    })

        except Exception as e:
            # Fallback to pypdf if pdfplumber encounters unusual encoding
            layout_warnings.append({
                "type": "extractor_notice",
                "severity": "low",
                "message": f"Used fallback PDF extractor due to: {str(e)}"
            })

        # If pdfplumber didn't extract enough text or failed, verify with pypdf
        full_text = "\n".join(raw_text_parts).strip()
        if not full_text:
            try:
                reader = pypdf.PdfReader(io.BytesIO(file_bytes))
                page_count = len(reader.pages)
                fallback_parts = []
                for p in reader.pages:
                    fallback_parts.append(p.extract_text() or "")
                full_text = "\n".join(fallback_parts).strip()
            except Exception as e:
                layout_warnings.append({
                    "type": "unparseable_pdf",
                    "severity": "critical",
                    "message": f"Failed to extract readable text stream from PDF: {str(e)}. PDF might be a scanned image or protected."
                })

        # Check for scanned image / empty text
        if len(full_text.strip()) < 100:
            layout_warnings.append({
                "type": "scanned_or_empty",
                "severity": "critical",
                "message": "Extracted text is under 100 characters! Your PDF might be an image-only scan or created with non-selectable vector fonts. ATS bots will parse this as a completely blank resume."
            })

        # Clean lines and extract statistics
        lines = [line.strip() for line in full_text.splitlines() if line.strip()]
        word_count = len(re.findall(r"\b\w+\b", full_text))
        char_count = len(full_text)

        return PDFParseResult(
            raw_text=full_text,
            lines=lines,
            page_count=page_count,
            layout_warnings=layout_warnings,
            detected_columns=detected_columns,
            has_tables=has_tables,
            char_count=char_count,
            word_count=word_count
        )

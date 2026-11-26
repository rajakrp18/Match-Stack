import io
import re
from typing import Dict, Any, List
import docx

class DocxParseResult:
    def __init__(
        self,
        raw_text: str,
        lines: List[str],
        layout_warnings: List[Dict[str, Any]],
        has_tables: bool,
        char_count: int,
        word_count: int
    ):
        self.raw_text = raw_text
        self.lines = lines
        self.layout_warnings = layout_warnings
        self.has_tables = has_tables
        self.char_count = char_count
        self.word_count = word_count

    def to_dict(self) -> Dict[str, Any]:
        return {
            "raw_text": self.raw_text,
            "lines_preview": self.lines[:100],
            "page_count": 1,
            "layout_warnings": self.layout_warnings,
            "detected_columns": 1,
            "has_tables": self.has_tables,
            "char_count": self.char_count,
            "word_count": self.word_count
        }

class DocxParser:
    @staticmethod
    def extract(file_bytes: bytes) -> DocxParseResult:
        layout_warnings: List[Dict[str, Any]] = []
        lines: List[str] = []
        has_tables = False

        try:
            doc = docx.Document(io.BytesIO(file_bytes))
            
            # Paragraphs
            for p in doc.paragraphs:
                txt = p.text.strip()
                if txt:
                    lines.append(txt)

            # Tables check
            if doc.tables:
                has_tables = True
                layout_warnings.append({
                    "type": "table_detected",
                    "severity": "medium",
                    "message": f"Resume contains {len(doc.tables)} table structure(s). Many ATS systems fail to preserve cell relationship order."
                })
                for table in doc.tables:
                    for row in table.rows:
                        row_text = " | ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
                        if row_text:
                            lines.append(row_text)

        except Exception as e:
            layout_warnings.append({
                "type": "unparseable_docx",
                "severity": "critical",
                "message": f"Failed to parse Word Document: {str(e)}"
            })

        full_text = "\n".join(lines).strip()
        word_count = len(re.findall(r"\b\w+\b", full_text))
        char_count = len(full_text)

        return DocxParseResult(
            raw_text=full_text,
            lines=lines,
            layout_warnings=layout_warnings,
            has_tables=has_tables,
            char_count=char_count,
            word_count=word_count
        )

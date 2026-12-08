from io import BytesIO

import pymupdf
from docx import Document
from openpyxl import Workbook
from pptx import Presentation
from pptx.util import Inches

from app.processors import extract_document


def write_file(tmp_path, name: str, data: bytes):
    path = tmp_path / name
    path.write_bytes(data)
    return path


def make_pdf(text: str = "Integral parsial", pages: int = 1) -> bytes:
    document = pymupdf.open()
    for index in range(pages):
        page = document.new_page()
        if text:
            page.insert_text((72, 72), f"{text} halaman {index + 1}")
    data = document.tobytes()
    document.close()
    return data


def make_docx(text: str | None = "Sistem digital dan gerbang logika") -> bytes:
    document = Document()
    if text:
        document.add_paragraph(text)
    buffer = BytesIO()
    document.save(buffer)
    return buffer.getvalue()


def make_pptx(text: str | None = "Struktur atom dan elektron") -> bytes:
    presentation = Presentation()
    if text:
        slide = presentation.slides.add_slide(presentation.slide_layouts[6])
        textbox = slide.shapes.add_textbox(
            Inches(1), Inches(1), Inches(6), Inches(2)
        )
        textbox.text_frame.text = text
    buffer = BytesIO()
    presentation.save(buffer)
    return buffer.getvalue()


def make_xlsx(text: str | None = "Atom dan molekul") -> bytes:
    workbook = Workbook()
    sheet = workbook.active
    if text:
        sheet["A1"] = text
        sheet["A2"] = "Ikatan kimia"
    buffer = BytesIO()
    workbook.save(buffer)
    return buffer.getvalue()


def test_txt_is_normalized_and_extracted(tmp_path):
    path = write_file(tmp_path, "catatan.txt", b"  Integral   parsial \r\n\r\n\r\nlengkap  ")

    result = extract_document(path, "txt")

    assert result.status == "success"
    assert result.text == "Integral parsial\n\nlengkap"
    assert result.page_count is None


def test_txt_uses_encoding_fallback(tmp_path):
    path = write_file(tmp_path, "catatan.txt", "catatan khusus é".encode("cp1252"))

    result = extract_document(path, "txt")

    assert result.status == "success"
    assert "khusus" in result.text


def test_empty_txt_is_reported_as_empty(tmp_path):
    path = write_file(tmp_path, "kosong.txt", b"   \n\t  ")

    result = extract_document(path, "txt")

    assert result.status == "empty"
    assert result.text == ""


def test_markdown_is_extracted(tmp_path):
    path = write_file(tmp_path, "materi.md", "# Integral\n\nRumus integral parsial.".encode())

    result = extract_document(path, "md")

    assert result.status == "success"
    assert "Integral" in result.text


def test_pdf_extracts_text_and_page_count(tmp_path):
    path = write_file(tmp_path, "materi.pdf", make_pdf("Integral parsial", pages=2))

    result = extract_document(path, "pdf")

    assert result.status == "success"
    assert result.page_count == 2
    assert "Integral parsial" in result.text


def test_blank_pdf_is_empty(tmp_path):
    path = write_file(tmp_path, "kosong.pdf", make_pdf("", pages=1))

    result = extract_document(path, "pdf")

    assert result.status == "empty"
    assert result.page_count == 1


def test_corrupted_pdf_fails_without_raising(tmp_path):
    path = write_file(tmp_path, "rusak.pdf", b"%PDF-1.4 bukan dokumen utuh")

    result = extract_document(path, "pdf")

    assert result.status == "failed"
    assert result.error


def test_docx_extracts_paragraphs(tmp_path):
    path = write_file(tmp_path, "materi.docx", make_docx())

    result = extract_document(path, "docx")

    assert result.status == "success"
    assert "gerbang logika" in result.text


def test_empty_docx_is_empty(tmp_path):
    path = write_file(tmp_path, "kosong.docx", make_docx(text=None))

    result = extract_document(path, "docx")

    assert result.status == "empty"


def test_malformed_docx_fails(tmp_path):
    path = write_file(tmp_path, "rusak.docx", b"bukan zip docx")

    result = extract_document(path, "docx")

    assert result.status == "failed"


def test_pptx_extracts_slide_text(tmp_path):
    path = write_file(tmp_path, "materi.pptx", make_pptx())

    result = extract_document(path, "pptx")

    assert result.status == "success"
    assert result.page_count == 1
    assert "elektron" in result.text


def test_xlsx_extracts_cell_values(tmp_path):
    path = write_file(tmp_path, "materi.xlsx", make_xlsx())

    result = extract_document(path, "xlsx")

    assert result.status == "success"
    assert result.page_count == 1
    assert "molekul" in result.text
    assert "Ikatan kimia" in result.text


def test_unsupported_extension_is_reported(tmp_path):
    path = write_file(tmp_path, "gambar.png", b"\x89PNG\r\n\x1a\n")

    result = extract_document(path, "png")

    assert result.status == "unsupported"
    assert result.error

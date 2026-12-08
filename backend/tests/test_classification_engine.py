from app.ml import load_dictionary
from app.ml.doc_type import classify_document_type
from app.ml.filename_suggester import suggest_filename
from app.ml.keyword_engine import CourseLike, classify_course
from app.ml.text_utils import bigrams, normalize, remove_stopwords, tokenize
from app.ml.topic_extractor import extract_topics


def test_normalize_handles_unicode_and_whitespace():
    assert normalize("  ＫＡＬＫＵＬＵＳ\n\tIntegral   Parsial ") == (
        "kalkulus integral parsial"
    )


def test_tokenize_keeps_words_and_numbers():
    assert tokenize("Integral parsial 2x, substitusi!") == [
        "integral",
        "parsial",
        "2x",
        "substitusi",
    ]


def test_stopwords_are_removed():
    tokens = tokenize("integral parsial dan turunan untuk mahasiswa")
    cleaned = remove_stopwords(tokens)
    assert "dan" not in cleaned
    assert "untuk" not in cleaned
    assert "integral" in cleaned
    assert "turunan" in cleaned


def test_bigrams_build_adjacent_pairs():
    assert bigrams(["integral", "parsial", "dan", "turunan"]) == [
        "integral parsial",
        "parsial dan",
        "dan turunan",
    ]


def test_dictionary_exposes_course_profiles():
    dictionary = load_dictionary()
    names = {profile["name"] for profile in dictionary["courses"]}
    assert {"Kalkulus", "Kimia Dasar", "Sistem Digital"} <= names
    for profile in dictionary["courses"]:
        assert profile["keywords"]
        assert all(weight > 0 for weight in profile["keywords"].values())


KALKULUS = CourseLike(id=1, course_name="Kalkulus I", course_code="KAL-101")
KIMIA = CourseLike(id=2, course_name="Kimia Dasar", course_code="KIM-101")


def test_clear_course_classification():
    text = (
        "Integral parsial dan integral substitusi memakai turunan, limit, "
        "serta diferensial fungsi kontinuitas."
    )

    result = classify_course(text, [KALKULUS, KIMIA])

    assert result.label == "clear"
    assert result.course_id == KALKULUS.id
    assert result.score > 0
    assert result.explanation["matched_keywords"]
    assert "Kalkulus" in result.explanation["reason"]


def test_similar_scores_are_ambiguous():
    text = "Integral parsial dan atom elektron."

    result = classify_course(text, [KALKULUS, KIMIA])

    assert result.label == "ambiguous"
    assert result.course_id in {KALKULUS.id, KIMIA.id}
    assert result.explanation["runner_up"]


def test_no_signal_is_uncertain():
    result = classify_course("Catatan rapat organisasi kampus minggu ini.", [KALKULUS])

    assert result.label == "uncertain"
    assert result.course_id is None
    assert result.score == 0
    assert "tidak cukup" in result.explanation["reason"].lower()


def test_dictionary_is_extendable():
    dictionary = {
        "courses": [
            {
                "name": "Astronomi",
                "aliases": ["astronomi"],
                "keywords": {"galaksi": 2.0, "orbit": 2.0, "teleskop": 1.0},
            }
        ]
    }
    course = CourseLike(id=7, course_name="Astronomi Dasar", course_code="AST-101")

    result = classify_course(
        "Galaksi dan orbit dipelajari memakai teleskop.",
        [course],
        dictionary=dictionary,
    )

    assert result.label == "clear"
    assert result.course_id == 7


def test_topics_are_ranked_and_stopword_free():
    text = (
        "Integral parsial dipakai untuk menghitung integral perkalian fungsi. "
        "Integral parsial memerlukan turunan fungsi dan antiturunan. "
        "Contoh integral parsial diberikan pada bagian akhir."
    )

    topics = extract_topics(text, limit=3)

    assert 0 < len(topics) <= 3
    lowered = [topic.lower() for topic in topics]
    assert any("integral" in topic for topic in lowered)
    for topic in lowered:
        assert "untuk" not in topic.split()
        assert "dan" not in topic.split()


def test_document_types_from_filename_and_extension():
    cases = {
        ("Tugas 2 - Integral.pdf", "pdf", ""): "assignment",
        ("Slide Pertemuan 3.pdf", "pdf", ""): "presentation",
        ("UTS Kalkulus.pdf", "pdf", ""): "exam",
        ("Catatan Kuliah.docx", "docx", ""): "personal_notes",
        ("Jurnal Referensi.pdf", "pdf", ""): "reference",
        ("Kuis 1.docx", "docx", ""): "quiz",
        ("Materi 4 Integral.pdf", "pdf", ""): "lecture_material",
        ("Materi_14.pdf", "pdf", ""): "lecture_material",
        ("materi14.txt", "txt", ""): "lecture_material",
        ("Tugas_2_Integral.docx", "docx", ""): "assignment",
        ("lampiran.pdf", "pdf", ""): "other",
    }

    for (filename, extension, text), expected in cases.items():
        prediction = classify_document_type(filename, extension, text)
        assert prediction.value == expected, (filename, prediction)


def test_pptx_defaults_to_presentation():
    prediction = classify_document_type("materi4.pptx", "pptx", "")
    assert prediction.value == "presentation"
    assert prediction.signals


def test_document_type_falls_back_to_other():
    prediction = classify_document_type("arsip.pdf", "pdf", "isi biasa")
    assert prediction.value == "other"
    assert prediction.score == 0


def test_filename_pattern_and_sanitization():
    name = suggest_filename(
        "Kalkulus I", "Integral Parsial", "lecture_material", "pdf"
    )
    assert name == "Kalkulus_I_Integral_Parsial_Materi.pdf"

    dirty = suggest_filename(
        'Kalku<lus>', 'Integral/Parsial: "Dasar"?', "assignment", "pdf"
    )
    for character in '<>:"/\\|?*':
        assert character not in dirty
    assert dirty.endswith(".pdf")


def test_filename_is_capped_at_120_characters():
    name = suggest_filename("Kalkulus", "x" * 300, "reference", "pdf")
    assert len(name) <= 120
    assert name.endswith(".pdf")


def test_filename_collision_gets_suffix():
    base = suggest_filename("Kalkulus", "Integral", "lecture_material", "pdf")
    collided = suggest_filename(
        "Kalkulus", "Integral", "lecture_material", "pdf", existing={base.lower()}
    )
    assert collided == base.replace(".pdf", "_2.pdf")

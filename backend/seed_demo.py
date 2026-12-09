"""Seed CampusVault with demo data for local development and demonstrations.

Usage (from the ``backend`` directory, with the virtualenv active):

    .venv\\Scripts\\python seed_demo.py

The script is idempotent: if the demo user already exists it does nothing.
It creates a semester, three courses, nested folders, five documents with
real extracted text, classification recommendations, and a set of
assignments (overdue, upcoming, in-progress, completed) with one attachment.

Demo credentials:

    email:    demo@campusvault.local
    password: demo12345
"""

from __future__ import annotations

import hashlib
import uuid
from datetime import datetime, timedelta, timezone

from sqlalchemy import select

from app.core.database import SessionLocal, init_db
from app.core.security import hash_password
from app.models import (
    Assignment,
    AssignmentFile,
    Course,
    DocumentExtraction,
    File,
    Folder,
    Semester,
    User,
    utcnow,
)
from app.services import classification_service, storage_service

DEMO_EMAIL = "demo@campusvault.local"
DEMO_PASSWORD = "demo12345"
DEMO_NAME = "Mahasiswa Demo"


def _sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def _write_document(user_id: int, text: str) -> tuple[str, int, str]:
    """Write real bytes to local storage and return storage metadata."""
    directory = storage_service.user_directory(user_id)
    storage_filename = f"{uuid.uuid4().hex}.txt"
    path = directory / storage_filename
    data = text.encode("utf-8")
    path.write_bytes(data)
    return storage_filename, len(data), _sha256(data)


def _add_file(
    db,
    user,
    *,
    original_filename: str,
    display_filename: str,
    text: str,
    course_id: int | None,
    folder_id: int | None,
) -> File:
    storage_filename, size, digest = _write_document(user.id, text)
    record = File(
        user_id=user.id,
        course_id=course_id,
        folder_id=folder_id,
        original_filename=original_filename,
        display_filename=display_filename,
        storage_filename=storage_filename,
        storage_path=f"{user.id}/{storage_filename}",
        extension="txt",
        mime_type="text/plain",
        file_size=size,
        sha256_hash=digest,
        status="uploaded",
    )
    db.add(record)
    db.flush()
    db.add(
        DocumentExtraction(
            file_id=record.id,
            extracted_text=text,
            extraction_status="success",
            page_count=1,
            processed_at=utcnow(),
        )
    )
    db.commit()
    db.refresh(record)
    return record


def _ensure_demo_user(db) -> User:
    existing = db.scalar(select(User).where(User.email == DEMO_EMAIL))
    if existing is not None:
        return existing

    user = User(
        name=DEMO_NAME,
        email=DEMO_EMAIL,
        password_hash=hash_password(DEMO_PASSWORD),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def seed() -> None:
    init_db()
    db = SessionLocal()
    try:
        existing = db.scalar(select(User).where(User.email == DEMO_EMAIL))
        if existing is not None:
            print(
                "Demo user already exists. Nothing to do.\n"
                f"  email:    {DEMO_EMAIL}\n"
                f"  password: {DEMO_PASSWORD}"
            )
            return

        user = _ensure_demo_user(db)

        semester = Semester(
            user_id=user.id,
            name="Ganjil 2026/2027",
            academic_year="2026/2027",
            term="ganjil",
            is_active=True,
        )
        db.add(semester)
        db.commit()
        db.refresh(semester)

        kalkulus = Course(
            user_id=user.id,
            semester_id=semester.id,
            course_name="Kalkulus I",
            course_code="KAL-101",
            description="Limit, turunan, integral, dan penerapannya.",
            color="#6366f1",
        )
        kimia = Course(
            user_id=user.id,
            semester_id=semester.id,
            course_name="Kimia Dasar",
            course_code="KIM-101",
            description="Struktur atom, ikatan kimia, dan stoikiometri.",
            color="#0ea5e9",
        )
        sistem = Course(
            user_id=user.id,
            semester_id=semester.id,
            course_name="Sistem Digital",
            course_code="SIS-201",
            description="Logika boolean, gerbang logika, dan rangkaian digital.",
            color="#10b981",
        )
        db.add_all([kalkulus, kimia, sistem])
        db.commit()
        for obj in (kalkulus, kimia, sistem):
            db.refresh(obj)

        # Folders (one nested subfolder to show hierarchy)
        kalkulus_materi = Folder(
            user_id=user.id, course_id=kalkulus.id, folder_name="Materi"
        )
        kalkulus_tugas = Folder(
            user_id=user.id, course_id=kalkulus.id, folder_name="Tugas"
        )
        kimia_materi = Folder(
            user_id=user.id, course_id=kimia.id, folder_name="Materi"
        )
        sistem_materi = Folder(
            user_id=user.id, course_id=sistem.id, folder_name="Materi"
        )
        db.add_all([kalkulus_materi, kalkulus_tugas, kimia_materi, sistem_materi])
        db.commit()
        for obj in (kalkulus_materi, kalkulus_tugas, kimia_materi, sistem_materi):
            db.refresh(obj)

        kalkulus_latihan = Folder(
            user_id=user.id,
            course_id=kalkulus.id,
            parent_folder_id=kalkulus_tugas.id,
            folder_name="Latihan",
        )
        db.add(kalkulus_latihan)
        db.commit()
        db.refresh(kalkulus_latihan)

        # Documents with real academic content
        limit_text = (
            "Limit dan Turunan\n\n"
            "Limit fungsi menggambarkan nilai yang didekati suatu fungsi. "
            "Konsep limit menjadi dasar turunan dan integral. Turunan mengukur "
            "laju perubahan, sedangkan diferensial menjelaskan perubahan kecil. "
            "Kontinuitas fungsi mensyaratkan limit kiri dan limit kanan bernilai sama."
        )
        integral_text = (
            "Latihan Integral Parsial\n\n"
            "Selesaikan soal integral parsial berikut. Gunakan rumus integral "
            "parsial untuk menghitung integral fungsi perkalian. "
            "Contoh: integral x cos x dx. Tentukan antiturunan dengan memilih u dan dv. "
            "Halaman 45 sampai 50 buku kalkulus."
        )
        kimia_text = (
            "Pengantar Ikatan Kimia\n\n"
            "Atom tersusun dari proton, neutron, dan elektron. "
            "Konfigurasi elektron menentukan sifat atom. "
            "Ikatan kimia terbentuk ketika molekul berbagi atau memindahkan elektron. "
            "Ikatan kovalen dan ikatan ion merupakan jenis ikatan yang umum."
        )
        sistem_text = (
            "Gerbang Logika Dasar\n\n"
            "Sistem digital memakai aljabar boolean untuk mengolah sistem biner. "
            "Gerbang logika AND, OR, dan NOT membentuk rangkaian kombinasional. "
            "Flip-flop dan register menyimpan satu bit keadaan. "
            "Counter dibangun dari rangkaian flip-flop."
        )
        catatan_text = (
            "Catatan Pribadi\n\n"
            "Rangkuman belajar minggu ini mencakup integral, turunan, dan limit. "
            "Ingat kembali rumus integral parsial sebelum kuis kalkulus."
        )

        doc1 = _add_file(
            db,
            user,
            original_filename="Materi_01.pdf.txt",
            display_filename="Materi 1 - Limit dan Turunan.txt",
            text=limit_text,
            course_id=kalkulus.id,
            folder_id=kalkulus_materi.id,
        )
        doc2 = _add_file(
            db,
            user,
            original_filename="Latihan_Integral.txt",
            display_filename="Latihan Integral Parsial.txt",
            text=integral_text,
            course_id=kalkulus.id,
            folder_id=kalkulus_latihan.id,
        )
        _add_file(
            db,
            user,
            original_filename="Ikatan_Kimia.txt",
            display_filename="Pengantar Ikatan Kimia.txt",
            text=kimia_text,
            course_id=kimia.id,
            folder_id=kimia_materi.id,
        )
        _add_file(
            db,
            user,
            original_filename="Gerbang_Logika.txt",
            display_filename="Gerbang Logika Dasar.txt",
            text=sistem_text,
            course_id=sistem.id,
            folder_id=sistem_materi.id,
        )
        unorganized = _add_file(
            db,
            user,
            original_filename="Catatan_Pribadi.txt",
            display_filename="Catatan Pribadi.txt",
            text=catatan_text,
            course_id=None,
            folder_id=None,
        )

        # Classification recommendations (pending review)
        for file_id in (doc1.id, doc2.id, unorganized.id):
            classification_service.run_classification(db, user.id, file_id)

        # Assignments: overdue, in-progress, upcoming, completed
        now = datetime.now(timezone.utc)
        overdue = Assignment(
            user_id=user.id,
            course_id=kalkulus.id,
            title="Tugas Integral Parsial",
            description="Kerjakan soal integral parsial halaman 45-50.",
            due_date=now - timedelta(days=2),
            priority="high",
            status="not_started",
        )
        in_progress = Assignment(
            user_id=user.id,
            course_id=kimia.id,
            title="Laporan Praktikum Ikatan Kimia",
            description="Susun laporan praktikum tentang ikatan kovalen.",
            due_date=now + timedelta(days=5),
            priority="medium",
            status="in_progress",
        )
        upcoming = Assignment(
            user_id=user.id,
            course_id=sistem.id,
            title="Kuis Gerbang Logika",
            description="Pelajari flip-flop, register, dan counter.",
            due_date=now + timedelta(days=10),
            priority="low",
            status="not_started",
        )
        completed = Assignment(
            user_id=user.id,
            course_id=kalkulus.id,
            title="Latihan Limit",
            description="Sudah dikumpulkan.",
            due_date=now - timedelta(days=10),
            priority="medium",
            status="completed",
        )
        db.add_all([overdue, in_progress, upcoming, completed])
        db.commit()
        for obj in (overdue, in_progress, upcoming, completed):
            db.refresh(obj)

        db.add(AssignmentFile(assignment_id=overdue.id, file_id=doc2.id))
        db.commit()

        print("Demo data created successfully.")
        print(f"  email:    {DEMO_EMAIL}")
        print(f"  password: {DEMO_PASSWORD}")
        print(
            "  content:  1 semester, 3 courses, 5 folders, 5 documents, "
            "4 assignments (1 overdue, 1 in-progress, 1 upcoming, 1 completed)."
        )
    finally:
        db.close()


if __name__ == "__main__":
    seed()

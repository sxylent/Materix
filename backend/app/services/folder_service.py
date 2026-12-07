from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.models import Course, File, Folder
from app.schemas.folder import FolderCreate, FolderResponse, FolderUpdate


def _file_count(db: Session, folder_id: int) -> int:
    return (
        db.scalar(
            select(func.count()).select_from(File).where(File.folder_id == folder_id)
        )
        or 0
    )


def _to_response(db: Session, folder: Folder) -> FolderResponse:
    return FolderResponse.model_validate(folder).model_copy(
        update={"file_count": _file_count(db, folder.id)}
    )


def get_folder(db: Session, user_id: int, folder_id: int) -> Folder:
    folder = db.scalar(
        select(Folder).where(Folder.id == folder_id, Folder.user_id == user_id)
    )
    if folder is None:
        raise AppError(404, "folder_not_found", "Folder tidak ditemukan.")
    return folder


def _owned_course(db: Session, user_id: int, course_id: int) -> Course:
    course = db.scalar(
        select(Course).where(Course.id == course_id, Course.user_id == user_id)
    )
    if course is None:
        raise AppError(404, "course_not_found", "Mata kuliah tidak ditemukan.")
    return course


def _ensure_unique_name(
    db: Session,
    user_id: int,
    course_id: int,
    name: str,
    exclude_id: int | None = None,
) -> None:
    filters = [
        Folder.user_id == user_id,
        Folder.course_id == course_id,
        func.lower(Folder.folder_name) == name.lower(),
    ]
    if exclude_id is not None:
        filters.append(Folder.id != exclude_id)

    if db.scalar(select(Folder).where(*filters)) is not None:
        raise AppError(
            409,
            "folder_name_taken",
            "Nama folder sudah dipakai pada mata kuliah ini.",
        )


def _validate_parent(
    db: Session, user_id: int, course_id: int, parent_id: int
) -> Folder:
    parent = get_folder(db, user_id, parent_id)
    if parent.course_id != course_id:
        raise AppError(
            400,
            "folder_parent_mismatch",
            "Folder induk harus berada pada mata kuliah yang sama.",
        )
    return parent


def list_folders(
    db: Session, user_id: int, course_id: int | None = None
) -> list[FolderResponse]:
    filters = [Folder.user_id == user_id]
    if course_id is not None:
        filters.append(Folder.course_id == course_id)

    folders = db.scalars(
        select(Folder).where(*filters).order_by(Folder.folder_name.asc())
    ).all()
    return [_to_response(db, folder) for folder in folders]


def create_folder(
    db: Session, user_id: int, payload: FolderCreate
) -> FolderResponse:
    _owned_course(db, user_id, payload.course_id)
    if payload.parent_folder_id is not None:
        _validate_parent(db, user_id, payload.course_id, payload.parent_folder_id)
    _ensure_unique_name(
        db,
        user_id,
        payload.course_id,
        payload.folder_name,
    )

    folder = Folder(user_id=user_id, **payload.model_dump())
    db.add(folder)
    db.commit()
    db.refresh(folder)
    return _to_response(db, folder)


def _assert_no_cycle(db: Session, folder: Folder, parent_id: int) -> None:
    cursor: Folder | None = get_folder(db, folder.user_id, parent_id)
    visited: set[int] = set()
    while cursor is not None:
        if cursor.id == folder.id:
            raise AppError(
                400,
                "folder_cycle",
                "Folder tidak dapat dipindahkan ke dalam turunannya sendiri.",
            )
        if cursor.id in visited:
            raise AppError(
                400, "folder_cycle", "Struktur folder tidak valid."
            )
        visited.add(cursor.id)
        cursor = (
            get_folder(db, folder.user_id, cursor.parent_folder_id)
            if cursor.parent_folder_id is not None
            else None
        )


def update_folder(
    db: Session, user_id: int, folder_id: int, payload: FolderUpdate
) -> FolderResponse:
    folder = get_folder(db, user_id, folder_id)
    changes = payload.model_dump(exclude_unset=True)

    if "parent_folder_id" in changes and changes["parent_folder_id"] is not None:
        parent = _validate_parent(
            db, user_id, folder.course_id, changes["parent_folder_id"]
        )
        _assert_no_cycle(db, folder, parent.id)

    name = changes.get("folder_name", folder.folder_name)
    _ensure_unique_name(
        db,
        user_id,
        folder.course_id,
        name,
        exclude_id=folder.id,
    )

    if "folder_name" in changes:
        folder.folder_name = changes["folder_name"]
    if "parent_folder_id" in changes:
        folder.parent_folder_id = changes["parent_folder_id"]

    db.commit()
    db.refresh(folder)
    return _to_response(db, folder)


def _subtree(db: Session, folder: Folder) -> list[Folder]:
    collected: list[Folder] = [folder]
    index = 0
    while index < len(collected):
        current = collected[index]
        children = db.scalars(
            select(Folder).where(Folder.parent_folder_id == current.id)
        ).all()
        collected.extend(children)
        index += 1
    return collected


def delete_folder(
    db: Session, user_id: int, folder_id: int, recursive: bool = False
) -> None:
    from app.services import storage_service

    folder = get_folder(db, user_id, folder_id)
    subtree = _subtree(db, folder)
    folder_ids = [item.id for item in subtree]
    files = db.scalars(select(File).where(File.folder_id.in_(folder_ids))).all()

    has_children = len(subtree) > 1
    if (has_children or files) and not recursive:
        raise AppError(
            409,
            "folder_not_empty",
            "Folder masih berisi subfolder atau berkas. Pindahkan isinya atau gunakan hapus rekursif.",
            {"folder_count": len(subtree), "file_count": len(files)},
        )

    for item in files:
        storage_service.move_to_trash(user_id, item.storage_filename)
        db.delete(item)

    db.delete(folder)
    db.commit()

from __future__ import annotations

import os
import re
from pathlib import Path

from fastapi import HTTPException, status


_INVALID_CONFIG_NAME = re.compile(r'[<>:"/\\|?*\x00-\x1f]')
_VALID_LANGUAGE = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*$")


def normalize_config_name(name: str) -> str:
    """Return a safe config file name with a single .json suffix."""
    raw_name = (name or "").strip()
    if not raw_name:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": "invalid_config_name", "message": "Config name is empty", "details": {}},
        )

    normalized = raw_name[:-5] if raw_name.lower().endswith(".json") else raw_name
    normalized = f"{normalized}.json"
    if (
        _INVALID_CONFIG_NAME.search(normalized)
        or normalized in {".json", "..json"}
        or ".." in Path(normalized).parts
        or Path(normalized).is_absolute()
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "code": "invalid_config_name",
                "message": "Config file names cannot include path separators or traversal segments",
                "details": {"name": name},
            },
        )
    return normalized

def safe_config_path(folder: str, name: str) -> Path:
    root = Path(folder).resolve()
    target = (root / normalize_config_name(name)).resolve()
    if os.path.commonpath([str(root), str(target)]) != str(root):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": "path_traversal", "message": "Config path is outside the config folder", "details": {}},
        )
    return target


def normalize_language(language: str) -> str:
    normalized = (language or "").strip()
    if not _VALID_LANGUAGE.fullmatch(normalized):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": "invalid_language", "message": "Invalid language id", "details": {"language": language}},
        )
    return normalized

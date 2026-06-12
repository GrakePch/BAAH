from __future__ import annotations

import asyncio
import sys
from pathlib import Path
from typing import Any

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from update import whether_has_new_version

from .config_service import (
    copy_config,
    create_config,
    get_config,
    get_i18n,
    get_software_config,
    health_payload,
    list_configs,
    rename_config,
    resolve_user_storage_image,
    save_config,
    save_software_config,
    screencut_config_image,
)
from .task_service import task_log_hub


def _frontend_dist_path() -> Path:
    candidates: list[Path] = []
    if getattr(sys, "frozen", False):
        executable_dir = Path(sys.executable).resolve().parent
        bundle_dir = Path(getattr(sys, "_MEIPASS", executable_dir)).resolve()
        candidates.extend(
            [
                bundle_dir / "frontend" / "dist",
                executable_dir / "frontend" / "dist",
            ]
        )
    candidates.extend(
        [
            Path.cwd() / "frontend" / "dist",
            Path(__file__).resolve().parents[1] / "frontend" / "dist",
        ]
    )
    for candidate in candidates:
        if (candidate / "index.html").exists():
            return candidate
    return candidates[0]


def create_app() -> FastAPI:
    app = FastAPI(title="BAAH React API", version=health_payload()["version"])
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/health")
    def health() -> dict[str, Any]:
        return health_payload()

    @app.get("/api/configs")
    def api_list_configs() -> dict[str, Any]:
        return {"configs": list_configs()}

    @app.post("/api/configs")
    def api_create_config(payload: dict[str, Any]) -> dict[str, Any]:
        return create_config(payload.get("name", ""))

    @app.post("/api/configs/copy")
    def api_copy_config(payload: dict[str, Any]) -> dict[str, Any]:
        return copy_config(payload.get("sourceName", ""), payload.get("targetName", ""))

    @app.put("/api/configs/{name}/rename")
    def api_rename_config(name: str, payload: dict[str, Any]) -> dict[str, Any]:
        return rename_config(name, payload.get("targetName", ""))

    @app.get("/api/configs/{name}")
    def api_get_config(name: str) -> dict[str, Any]:
        return get_config(name)

    @app.put("/api/configs/{name}")
    def api_save_config(name: str, payload: dict[str, Any]) -> dict[str, Any]:
        return save_config(name, payload)

    @app.post("/api/configs/{name}/screencut")
    def api_screencut_config_image(name: str) -> dict[str, Any]:
        return screencut_config_image(name)

    @app.get("/api/user-storage/image")
    def api_user_storage_image(path: str):
        return FileResponse(resolve_user_storage_image(path))

    @app.get("/api/software-config")
    def api_get_software_config() -> dict[str, Any]:
        return get_software_config()

    @app.put("/api/software-config")
    def api_save_software_config(payload: dict[str, Any]) -> dict[str, Any]:
        return save_software_config(payload)

    @app.get("/api/i18n/{language}")
    def api_get_i18n(language: str) -> dict[str, Any]:
        return get_i18n(language)

    @app.get("/api/version/check")
    async def api_check_version() -> dict[str, Any]:
        result = await asyncio.to_thread(whether_has_new_version)
        return {
            "hasNewVersion": result.has_new_version,
            "message": result.msg,
            "version": result.version_str,
            "updateZipUrl": result.update_zip_url,
            "updateBodyText": result.update_body_text,
            "fromSource": result.from_source,
        }

    @app.post("/api/tasks/run")
    def api_run_task(payload: dict[str, Any]) -> dict[str, Any]:
        return task_log_hub.run(payload.get("configName", ""), payload.get("taskName"))

    @app.post("/api/tasks/stop")
    def api_stop_task(payload: dict[str, Any]) -> dict[str, Any]:
        return task_log_hub.stop(payload.get("configName", ""))

    @app.get("/api/tasks/status")
    def api_task_status(configName: str | None = None) -> dict[str, Any]:
        return task_log_hub.status(configName)

    @app.get("/api/tasks/logs/{name}")
    def api_task_logs(name: str) -> dict[str, Any]:
        return task_log_hub.logs(name)

    @app.get("/api/tasks/logs/{name}/stream")
    def api_task_log_stream(name: str):
        return task_log_hub.stream(name)

    frontend_dist = _frontend_dist_path()
    assets_dir = frontend_dist / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="react-assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def react_app(full_path: str):
        if full_path == "health" or full_path.startswith("api/"):
            return JSONResponse(
                status_code=404,
                content={"detail": {"code": "not_found", "message": "API route not found", "details": {"path": full_path}}},
            )
        index_path = frontend_dist / "index.html"
        requested_path = frontend_dist / full_path
        if full_path and requested_path.is_file():
            return FileResponse(requested_path)
        if index_path.exists():
            return FileResponse(index_path)
        return health_payload()

    return app


app = create_app()

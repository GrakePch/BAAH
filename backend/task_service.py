from __future__ import annotations

import asyncio
import json
import queue
import threading
import time
from collections import defaultdict, deque
from typing import Any

from fastapi.responses import StreamingResponse

from gui.components.running_task_pool import RunningBAAHProcess_instance as taskpool

from .security import normalize_config_name


class TaskLogHub:
    def __init__(self) -> None:
        self._buffers: dict[str, deque[str]] = defaultdict(lambda: deque(maxlen=1000))
        self._subscribers: dict[str, set[queue.Queue[str]]] = defaultdict(set)
        self._drainers: dict[str, threading.Thread] = {}
        self._lock = threading.Lock()

    def append(self, config_name: str, message: str) -> None:
        line = str(message)
        with self._lock:
            self._buffers[config_name].append(line)
            subscribers = list(self._subscribers[config_name])
        for subscriber in subscribers:
            subscriber.put(line)

    def run(self, config_name: str, task_name: str | None = None) -> dict[str, Any]:
        normalized = normalize_config_name(config_name)
        if taskpool.check_is_running(normalized):
            self.append(normalized, f"{normalized} is already running")
            return self.status(normalized)
        queue_obj = taskpool.run_specific_task(normalized, task_name) if task_name else taskpool.run_task(normalized)
        self.append(normalized, f"Start: {normalized}" + (f" / {task_name}" if task_name else ""))
        self._ensure_drainer(normalized, queue_obj)
        return self.status(normalized)

    def stop(self, config_name: str) -> dict[str, Any]:
        normalized = normalize_config_name(config_name)
        taskpool.stop_task(normalized)
        self.append(normalized, f"Stop: {normalized}")
        return self.status(normalized)

    def status(self, config_name: str | None = None) -> dict[str, Any]:
        if config_name:
            names = [normalize_config_name(config_name)]
        else:
            names = sorted(set(taskpool._RunningBAAHProcess__name2status.keys()) | set(self._buffers.keys()))  # noqa: SLF001
        tasks = []
        for name in names:
            status_obj = taskpool.get_status_obj(name)
            running = taskpool.check_is_running(name)
            signal = status_obj.get("runing_signal", 0)
            state = "running" if running else "idle"
            if signal == 0.25:
                state = "starting"
            tasks.append(
                {
                    "configName": name,
                    "state": state,
                    "running": running,
                    "runingSignal": signal,
                    "logLines": len(self._buffers[name]),
                }
            )
        return {"tasks": tasks}

    def logs(self, config_name: str) -> dict[str, Any]:
        normalized = normalize_config_name(config_name)
        return {"configName": normalized, "logs": list(self._buffers[normalized])}

    def stream(self, config_name: str) -> StreamingResponse:
        normalized = normalize_config_name(config_name)
        subscriber: queue.Queue[str] = queue.Queue()
        with self._lock:
            self._subscribers[normalized].add(subscriber)
            history = list(self._buffers[normalized])

        async def events():
            try:
                for line in history:
                    yield self._sse_line(line)
                while True:
                    try:
                        line = await asyncio.to_thread(subscriber.get, True, 15)
                        yield self._sse_line(line)
                    except queue.Empty:
                        yield 'event: ping\ndata: {"ok": true}\n\n'
            finally:
                with self._lock:
                    self._subscribers[normalized].discard(subscriber)

        return StreamingResponse(events(), media_type="text/event-stream")

    def _ensure_drainer(self, config_name: str, queue_obj) -> None:
        with self._lock:
            thread = self._drainers.get(config_name)
            if thread and thread.is_alive():
                return
            thread = threading.Thread(target=self._drain, args=(config_name, queue_obj), daemon=True)
            self._drainers[config_name] = thread
            thread.start()

    def _drain(self, config_name: str, queue_obj) -> None:
        while taskpool.check_is_running(config_name):
            try:
                output = queue_obj.get_nowait()
            except Exception:
                output = None
            if output:
                self.append(config_name, output)
            time.sleep(0.05)

        try:
            while not queue_obj.empty():
                self.append(config_name, queue_obj.get_nowait())
        except Exception as exc:
            self.append(config_name, f"Log drain stopped: {exc}")
        finally:
            taskpool.stop_task(config_name)
            self.append(config_name, f"Finished: {config_name}")

    @staticmethod
    def _sse_line(line: str) -> str:
        return f"event: log\ndata: {json.dumps({'line': line}, ensure_ascii=False)}\n\n"


task_log_hub = TaskLogHub()

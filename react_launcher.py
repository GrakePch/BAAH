from __future__ import annotations

import argparse
import multiprocessing
import os
import socket
import sys
import threading
import time
import urllib.request
import webbrowser

import uvicorn


def _app_root() -> str:
    if getattr(sys, "frozen", False):
        return os.path.dirname(sys.executable)
    return os.path.dirname(os.path.realpath(__file__))


def _resolve_port(port: int) -> int:
    if port != 0:
        return port
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind(("", 0))
        return int(sock.getsockname()[1])


def _browser_host(host: str) -> str:
    return "127.0.0.1" if host in {"0.0.0.0", "::", ""} else host


def _open_when_ready(url: str) -> None:
    health_url = f"{url.rstrip('/')}/health"
    for _ in range(80):
        try:
            with urllib.request.urlopen(health_url, timeout=0.5) as response:
                if response.status == 200:
                    webbrowser.open(url)
                    return
        except Exception:
            time.sleep(0.25)


def _parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Run BAAH with the React UI")
    parser.add_argument("config", nargs="?", default=None, help="config file name for command-line task mode")
    parser.add_argument("--host", default=os.environ.get("HOST", "127.0.0.1"))
    parser.add_argument("--port", type=int, default=int(os.environ.get("PORT", "0")))
    parser.add_argument("--no-show", action="store_false", dest="show", help="disable opening the browser")
    return parser.parse_args()


def main() -> None:
    multiprocessing.freeze_support()
    os.chdir(_app_root())
    args = _parse_args()

    if args.config is not None and args.config.endswith(".json"):
        from main import run_baah_script

        run_baah_script(args.config)
        return

    port = _resolve_port(args.port)
    url = f"http://{_browser_host(args.host)}:{port}"
    print(f"BAAH React UI listening on {url}", flush=True)
    if args.show:
        threading.Thread(target=_open_when_ready, args=(url,), daemon=True).start()

    from backend.app import app

    uvicorn.run(app, host=args.host, port=port, reload=False)


if __name__ in {"__main__", "__mp_main__"}:
    main()

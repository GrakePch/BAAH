from __future__ import annotations

import argparse
import os
import socket

import uvicorn

from .app import app


def _resolve_port(port: int) -> int:
    if port != 0:
        return port
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind(("", 0))
        return int(sock.getsockname()[1])


def main() -> None:
    parser = argparse.ArgumentParser(description="Run the BAAH React API backend")
    parser.add_argument("--host", default=os.environ.get("HOST", "127.0.0.1"))
    parser.add_argument("--port", type=int, default=int(os.environ.get("PORT", "8000")))
    args = parser.parse_args()
    port = _resolve_port(args.port)
    print(f"BAAH backend listening on http://{args.host}:{port}", flush=True)
    uvicorn.run(app, host=args.host, port=port, reload=False)


if __name__ == "__main__":
    main()

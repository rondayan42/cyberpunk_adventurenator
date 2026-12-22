"""
Launch Cyberpunk RED Adventurenator Studio locally.
Usage: python run.py [--port 8045] [--no-browser]
"""

import argparse
import threading
import time
import webbrowser

import uvicorn


def main() -> None:
    parser = argparse.ArgumentParser(description="Cyberpunk RED Adventurenator Studio")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8045)
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()

    url = f"http://{args.host}:{args.port}"
    print("=" * 64)
    print("  CYBERPUNK RED // ADVENTURENATOR STUDIO")
    print(f"  Running on: {url}")
    print("  Press CTRL+C to stop.")
    print("=" * 64)

    if not args.no_browser:
        def _open():
            time.sleep(1.1)
            webbrowser.open(url)
        threading.Thread(target=_open, daemon=True).start()

    uvicorn.run("backend.main:app", host=args.host, port=args.port, reload=False)


if __name__ == "__main__":
    main()

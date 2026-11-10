#!/usr/bin/env python3
"""Launch the RoadWatch static website from its actual project folder.

Port 8080 is preferred, but older web servers may still own it. In that case,
select the next free port and open the matching address automatically.
"""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser
import os

ROOT = Path(__file__).resolve().parents[1]


def prevent_console_selection_pause():
    """On classic Windows cmd.exe, mouse selection can pause Python's server.

    This only changes the current console's QuickEdit setting; it is not
    a system-wide or persistent modification.
    """
    if os.name != 'nt':
        return
    try:
        import ctypes
        kernel = ctypes.windll.kernel32
        handle = kernel.GetStdHandle(-10)  # STD_INPUT_HANDLE
        mode = ctypes.c_uint32()
        if kernel.GetConsoleMode(handle, ctypes.byref(mode)):
            EXTENDED_FLAGS = 0x0080
            QUICK_EDIT_MODE = 0x0040
            kernel.SetConsoleMode(handle, (mode.value | EXTENDED_FLAGS) & ~QUICK_EDIT_MODE)
    except Exception:
        pass


class RoadWatchHTTPServer(ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--no-browser', action='store_true', help='For automated server testing')
    args = parser.parse_args()

    prevent_console_selection_pause()

    index = ROOT / 'index.html'
    if not index.is_file():
        print('[ERROR] index.html is missing from '+str(ROOT), flush=True)
        raise SystemExit(1)

    handler = partial(SimpleHTTPRequestHandler, directory=str(ROOT))
    server = None
    for port in (8080, 8081, 8082, 8083, 0):
        try:
            server = RoadWatchHTTPServer(('127.0.0.1', port), handler)
            break
        except OSError:
            if port:
                print(f'[INFO] Port {port} is occupied, trying another port...', flush=True)
            continue
    if server is None:
        print('[ERROR] Cannot start a RoadWatch local web server.', flush=True)
        raise SystemExit(1)

    url = f'http://127.0.0.1:{server.server_port}/index.html'
    print('='*58, flush=True)
    print('ROADWATCH v26 GSAP - REPAIRED LAUNCHER', flush=True)
    print('Serving folder: '+str(ROOT), flush=True)
    print('OPEN THIS EXACT ADDRESS: '+url, flush=True)
    print('Leave this window open while using the dashboard.', flush=True)
    print('This server tries to prevent mouse-click console freezing on Windows.', flush=True)
    print('GSAP: optional local file installed by the Windows launcher.', flush=True)
    print('FastAPI: start separately if your live data requires it.', flush=True)
    print('='*58, flush=True)
    if not args.no_browser:
        try:
            webbrowser.open(url)
        except Exception as exc:
            print(f'[INFO] Browser did not open automatically: {exc}', flush=True)
            print('Copy the displayed URL into Chrome.', flush=True)
    try:
        server.serve_forever(poll_interval=0.2)
    except KeyboardInterrupt:
        print('\nStopping RoadWatch local server...', flush=True)
    finally:
        server.server_close()

if __name__=='__main__':
    main()

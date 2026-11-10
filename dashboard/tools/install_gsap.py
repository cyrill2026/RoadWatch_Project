#!/usr/bin/env python3
"""Install the official GSAP 3.15.0 browser build for RoadWatch using Python stdlib.
This runs automatically when the existing Windows launcher is double-clicked.
The dashboard remains operational using the native animations fallback if offline.
"""
from pathlib import Path
import ssl
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
TARGET = ROOT / 'vendor' / 'gsap' / 'gsap.min.js'
URLS = [
    'https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js',
    'https://unpkg.com/gsap@3.15.0/dist/gsap.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.15.0/gsap.min.js',
]

def valid(raw):
    return (len(raw) > 20000 and b'gsap' in raw.lower()
            and not raw.lstrip().startswith((b'<!', b'<html', b'<?xml')))

def main():
    if TARGET.exists() and valid(TARGET.read_bytes()):
        print('[GSAP] Official local GSAP is ready (offline-capable).')
        return 0
    TARGET.parent.mkdir(parents=True, exist_ok=True)
    print('[GSAP] First-run setup: attempting to download the official animation engine...')
    for url in URLS:
        try:
            request = urllib.request.Request(url,headers={'User-Agent':'RoadWatch-v26-GSAP-setup/1.0'})
            with urllib.request.urlopen(request, timeout=5) as response:
                data = response.read(400000)
            if not valid(data):
                continue
            tmp = TARGET.with_suffix('.js.download')
            tmp.write_bytes(data)
            tmp.replace(TARGET)
            print('[GSAP] Installed successfully. RoadWatch now uses local GSAP.')
            return 0
        except Exception:
            continue
    print('[GSAP] Download unavailable. RoadWatch still runs using built-in browser animations.')
    print('[GSAP] It will automatically retry the next time you launch while online.')
    return 0

if __name__ == '__main__':
    raise SystemExit(main())

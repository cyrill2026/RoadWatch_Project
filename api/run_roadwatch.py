
# ============================================================
# RoadWatch — Automatic Local Backend Discovery Launcher
# File: api/run_roadwatch.py
# ============================================================

import socket

import uvicorn

from zeroconf import (
    Zeroconf,
    ServiceInfo,
    IPVersion,
)


# ============================================================
# CONFIGURATION
# ============================================================

BACKEND_PORT = 8000

SERVICE_TYPE = "_roadwatch._tcp.local."

SERVICE_NAME = (
    "RoadWatch API._roadwatch._tcp.local."
)


# ============================================================
# DETECT CURRENT LAPTOP IP ADDRESS
# ============================================================

def get_local_ip():

    with socket.socket(
        socket.AF_INET,
        socket.SOCK_DGRAM,
    ) as sock:

        # This is only a routing probe.
        # No internet connection or data transfer is required.
        # It does not set a fixed RoadWatch backend address.

        sock.connect(("1.1.1.1", 80))

        return sock.getsockname()[0]


# ============================================================
# START ROADWATCH
# ============================================================

def main():

    local_ip = get_local_ip()

    print()
    print("===================================")
    print(" ROADWATCH BACKEND")
    print("===================================")

    print(f"Current laptop IP: {local_ip}")

    print(
        f"Backend URL: "
        f"http://{local_ip}:{BACKEND_PORT}"
    )

    print()

    zeroconf = Zeroconf(
    ip_version=IPVersion.V4Only
)

    service = ServiceInfo(
        type_=SERVICE_TYPE,
        name=SERVICE_NAME,
        addresses=[
            socket.inet_aton(local_ip)
        ],
        port=BACKEND_PORT,
        properties={
            "service": "RoadWatch",
            "path": "/",
        },
        server="roadwatch.local.",
    )

    registered = False

    try:

        # Advertise the backend on the local network.

        zeroconf.register_service(service)

        registered = True

        print(
            "RoadWatch automatic discovery: ENABLED"
        )

        print(
            f"Service name: {SERVICE_NAME}"
        )

        print()

        # Start the EXISTING FastAPI application.
        # The original main.py is not modified.

        uvicorn.run(
            "main:app",
            host="0.0.0.0",
            port=BACKEND_PORT,
        )

    finally:

        if registered:
            zeroconf.unregister_service(service)

        zeroconf.close()


# ============================================================
# ENTRY POINT
# ============================================================

if __name__ == "__main__":
    main()
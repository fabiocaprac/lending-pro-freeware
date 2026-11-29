# One isolated instance

## What this program is

Prazo Certo is a desktop app.
The UI calls Python through `pywebview.api`.
The desktop process serves files on `127.0.0.1`.
One shop is one process, one volume, and one SQLite file set.

## What this program is not

This program is not a multi-user HTTPS site.
This repository does not give a public product URL.
Do not put two customers on the same volume.
Do not add a 3-role login system in this mold.

## Thin HTTP bind

The instance server keeps the same `pywebview.api` calls in the UI.
It adds a small HTTP POST to `/__api__`.
The optional profile password in the app still works.
Webcam capture, native file windows, and Google Drive need the desktop window.

## Start one instance from source

Install the instance packages.

    python3 -m pip install -r requirements-instance.txt

Set a unique volume.
Set a unique port.
Start the process.

    mkdir -p /var/lib/prazocerto/loja-a
    export PH_LENDING_DATA_DIR=/var/lib/prazocerto/loja-a
    python3 instance_server.py --bind 127.0.0.1 --port 34001

Open `http://127.0.0.1:34001/index.html` on this machine.
That address is local.
It is not a public site.

## Start with the helper script

    PH_LENDING_DATA_DIR=/var/lib/prazocerto/loja-a \
      PH_LENDING_PORT=34001 \
      ./scripts/run-instance.sh --bind 127.0.0.1

## Start with Compose

One Compose project name is one customer.
One published port is one customer.
The named volume stays with that project.

    COMPOSE_PROJECT_NAME=prazocerto-loja-a PRAZO_CERTO_PORT=34001 \
      docker compose up -d --build

    COMPOSE_PROJECT_NAME=prazocerto-loja-b PRAZO_CERTO_PORT=34002 \
      docker compose up -d --build

Stop one customer with the same project name.

    COMPOSE_PROJECT_NAME=prazocerto-loja-a docker compose down

`docker compose down` keeps the volume.
The SQLite files stay in that volume.

## LAN or reverse-proxy

The default bind is `127.0.0.1`.
For a reverse-proxy on the same host, keep that bind.
Point the proxy at `127.0.0.1:<port>`.
Send `/`, `/index.html`, `/__api__`, `/healthz`, and `/vendor/` to this process.

For a LAN test, bind to `0.0.0.0`.

    python3 instance_server.py --bind 0.0.0.0 --port 34001 \
      --data-dir /var/lib/prazocerto/loja-a

Add TLS on the reverse-proxy if you need HTTPS.
This process does not make a certificate.
This process does not pick a public host name.

## Isolation checks

Write one client in shop A.
Open shop B.
The client from A must not show in B.
The SQLite files must stay in the volume of each shop.

## Health

`GET /healthz` returns JSON `{"ok": true}`.
Use it for a local check.
Do not treat it as a public product URL.

## Data on the volume

The volume holds SQLite files, media, logs, PDF files, and local backups.
The desktop app uses `~/.local/share/PrazoCerto` when `PH_LENDING_DATA_DIR` is empty.
The instance server must set `PH_LENDING_DATA_DIR` for each customer.

# One isolated instance

## What this program is

Prazo Certo is a desktop app.
The UI calls Python through `pywebview.api`.
The desktop process serves files on `127.0.0.1`.
One shop is one process, one volume, and one SQLite file set.

## What this program is not

This program is not a multi-user site.
This repository does not give a hosted product URL.
Do not put two customers on the same volume.
Do not share a database.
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
The named volume stays with that project.
The instance port binds to loopback on the host.

    COMPOSE_PROJECT_NAME=prazocerto-loja-a PRAZO_CERTO_PORT=34001 \
      docker compose up -d --build

    COMPOSE_PROJECT_NAME=prazocerto-loja-b PRAZO_CERTO_PORT=34002 \
      docker compose up -d --build

Stop one customer with the same project name.

    COMPOSE_PROJECT_NAME=prazocerto-loja-a docker compose down

`docker compose down` keeps the volume.
The SQLite files stay in that volume.

For a LAN test without TLS, bind the published port on all interfaces.

    COMPOSE_PROJECT_NAME=prazocerto-loja-a \
      PRAZO_CERTO_BIND=0.0.0.0 PRAZO_CERTO_PORT=34001 \
      docker compose up -d --build

## Put one shop on a subdomain

One shop uses one host name.
Caddy terminates TLS.
Caddy sends HTTP to the instance on the Compose network.
The instance keeps one volume and one SQLite file set.
The instance process does not make a certificate.

1. Create a DNS A record. Create an AAAA record if you use IPv6.
   Name: `loja-a.example.com`.
   Value: the public IP of this host.

2. Open TCP port 80 and TCP port 443 to this host.
   Port 80 is for the certificate.
   Port 443 is for HTTPS.
   Do not open the instance port on the firewall.

3. Start one Compose project with the TLS profile.

        COMPOSE_PROJECT_NAME=prazocerto-loja-a \
          PRAZO_CERTO_HOST=loja-a.example.com \
          docker compose --profile tls up -d --build

4. Open `https://loja-a.example.com/index.html`.

Caddy stores certificates in the `caddy_data` volume.
Shop data stays in the `data` volume.
Those volumes are not a shared customer database.

Do not add a second host name in `Caddyfile`.
A second shop uses a second host and a second Compose project.
Do not run two TLS profiles on port 80 and port 443 of the same host.

This mold does not add owner, manager, or agent logins.

## Local HTTPS test

Set the host name to `localhost`.
Map the ports if 80 and 443 are busy.

    PRAZO_CERTO_HOST=localhost \
      PRAZO_CERTO_HTTP_PORT=8080 \
      PRAZO_CERTO_HTTPS_PORT=8443 \
      docker compose --profile tls up -d --build

Open `https://localhost:8443/index.html`.
The browser may warn.
The certificate is local.
The instance is still on `http://127.0.0.1:34001` on this machine.

## LAN without Compose

    python3 instance_server.py --bind 0.0.0.0 --port 34001 \
      --data-dir /var/lib/prazocerto/loja-a

Send `/`, `/index.html`, `/__api__`, `/healthz`, and `/vendor/` to this process.
Add TLS on Caddy. Do not add TLS in this process.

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

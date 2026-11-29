"""
Serve one isolated Prazo Certo instance over HTTP.

The UI still calls pywebview.api.
This process adds a thin POST to /__api__.
One process uses one volume and one SQLite file set.
This program is not a multi-user HTTPS site.
"""

from __future__ import annotations

import argparse
import http.server
import json
import os
import socketserver
import sys
import traceback
from pathlib import Path


ROOT = Path(__file__).resolve().parent
WEB_DIR = ROOT / "web"
DEFAULT_BIND = "127.0.0.1"
DEFAULT_PORT = 34001

POLYFILL = """
<script>
(function() {
  window.pywebview = {
    api: new Proxy({}, {
      get: function(_target, method) {
        return function() {
          var args = Array.prototype.slice.call(arguments);
          return fetch('/__api__', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ method: method, args: args })
          }).then(function(r) { return r.json(); });
        };
      }
    })
  };
  window.addEventListener('load', function() {
    setTimeout(function() {
      window.dispatchEvent(new Event('pywebviewready'));
    }, 60);
  });
})();
</script>
"""


def call_api(api, method_name, args):
    """Call one public Api method. Private names stay closed."""
    if not method_name or str(method_name).startswith("_"):
        raise ValueError("Private methods are not exposed.")
    fn = getattr(api, method_name, None)
    if fn is None or not callable(fn):
        raise ValueError("Unknown API method: " + str(method_name))
    if not isinstance(args, list):
        raise ValueError("args must be a JSON list.")
    return fn(*args)


def make_handler(api, web_dir):
    """Build a static-file handler that also serves /__api__ and /healthz."""

    class InstanceHandler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(web_dir), **kwargs)

        def log_message(self, format, *args):
            sys.stderr.write("%s - %s\n" % (self.address_string(), format % args))

        def end_headers(self):
            self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
            self.send_header("Pragma", "no-cache")
            self.send_header("Expires", "0")
            super().end_headers()

        def _path_only(self):
            return self.path.split("?", 1)[0]

        def do_GET(self):
            path = self._path_only()
            if path == "/healthz":
                self._send_json({"ok": True})
                return
            if path in ("/", "/index.html"):
                html = (Path(web_dir) / "index.html").read_text(encoding="utf-8")
                html = html.replace("<head>", "<head>" + POLYFILL, 1)
                payload = html.encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(payload)))
                self.end_headers()
                self.wfile.write(payload)
                return
            super().do_GET()

        def do_POST(self):
            if self._path_only() != "/__api__":
                self.send_error(404)
                return
            try:
                length = int(self.headers.get("Content-Length", 0))
                body = self.rfile.read(length)
                data = json.loads(body.decode("utf-8") or "{}")
                result = call_api(api, data.get("method", ""), data.get("args", []))
                payload = json.dumps(result, default=str, ensure_ascii=False)
            except Exception as exc:
                traceback.print_exc()
                payload = json.dumps(
                    {"success": False, "error": str(exc)},
                    ensure_ascii=False,
                )
            raw = payload.encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(raw)))
            self.end_headers()
            self.wfile.write(raw)

        def _send_json(self, obj):
            raw = json.dumps(obj, ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(raw)))
            self.end_headers()
            self.wfile.write(raw)

    return InstanceHandler


def parse_args(argv=None):
    parser = argparse.ArgumentParser(
        description="Start one isolated Prazo Certo instance (one volume, one SQLite, one process)."
    )
    parser.add_argument(
        "--bind",
        default=os.environ.get("PH_LENDING_BIND", DEFAULT_BIND),
        help="Listen address. Default is 127.0.0.1. Use 0.0.0.0 for LAN or a reverse-proxy.",
    )
    parser.add_argument(
        "--port",
        type=int,
        default=int(os.environ.get("PH_LENDING_PORT", str(DEFAULT_PORT))),
        help="Listen port. Default is 34001.",
    )
    parser.add_argument(
        "--data-dir",
        default=os.environ.get("PH_LENDING_DATA_DIR", ""),
        help="Volume path for SQLite, media, logs and backups.",
    )
    return parser.parse_args(argv)


def load_api(data_dir):
    """Set the volume, then load Api. Import after the path is set."""
    if data_dir:
        os.environ["PH_LENDING_DATA_DIR"] = os.path.abspath(os.path.expanduser(data_dir))
    if str(ROOT) not in sys.path:
        sys.path.insert(0, str(ROOT))
    from api import Api  # noqa: WPS433

    return Api()


def serve(bind, port, data_dir=""):
    api = load_api(data_dir)
    from app_config import APP_NAME, get_app_support_dir  # noqa: WPS433

    handler = make_handler(api, WEB_DIR)
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer((bind, port), handler)
    actual_port = int(httpd.server_address[1])
    volume = get_app_support_dir()
    local_url = "http://127.0.0.1:%s/index.html" % actual_port
    print("%s instance" % APP_NAME, flush=True)
    print("  bind: %s:%s" % (bind, actual_port), flush=True)
    print("  data: %s" % volume, flush=True)
    print("  open: %s" % local_url, flush=True)
    print("One process, one volume, one SQLite file set.", flush=True)
    print("This is not a multi-user HTTPS site.", flush=True)
    if bind not in ("127.0.0.1", "localhost", "::1"):
        print("LAN or reverse-proxy bind is on.", flush=True)
        print("Add TLS on the reverse-proxy if you need HTTPS.", flush=True)
        print("This program does not publish a public product URL.", flush=True)
    httpd.serve_forever()
    return httpd


def main(argv=None):
    args = parse_args(argv)
    if not WEB_DIR.joinpath("index.html").is_file():
        print("Missing web/index.html next to this program.", file=sys.stderr)
        return 1
    try:
        serve(args.bind, args.port, args.data_dir)
    except KeyboardInterrupt:
        print("Stopped.", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

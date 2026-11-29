"""Reverse-proxy mold: one Caddy, one instance volume, no shared database."""

from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def test_caddyfile_proxies_one_instance():
    text = (ROOT / "Caddyfile").read_text(encoding="utf-8")
    assert "reverse_proxy prazo-certo:34001" in text
    assert "PRAZO_CERTO_HOST" in text
    assert text.count("reverse_proxy") == 1
    assert "basicauth" not in text.lower()
    assert "basic_auth" not in text.lower()


def test_compose_tls_profile_keeps_one_sqlite_volume():
    text = (ROOT / "compose.yaml").read_text(encoding="utf-8")
    assert "caddy:" in text
    assert "image: caddy:2-alpine" in text
    assert 'profiles: ["tls"]' in text
    assert "${PRAZO_CERTO_BIND:-127.0.0.1}:${PRAZO_CERTO_PORT:-34001}:34001" in text
    assert "./Caddyfile:/etc/caddy/Caddyfile:ro" in text
    assert "data:/data" in text
    assert "caddy_data:/data" in text
    lowered = text.lower()
    assert "postgres" not in lowered
    assert "mysql" not in lowered
    assert "mariadb" not in lowered
    assert "cliente_id" not in lowered


def test_instance_doc_shows_one_shop_subdomain():
    text = (ROOT / "docs" / "INSTANCE.md").read_text(encoding="utf-8")
    assert "PRAZO_CERTO_HOST=loja-a.example.com" in text
    assert "docker compose --profile tls" in text
    assert "Do not share a database." in text
    assert "Do not add a 3-role login system in this mold." in text
    assert "Do not add a second host name in `Caddyfile`." in text

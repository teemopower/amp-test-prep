#!/usr/bin/env python3
"""Local caching Maven proxy for the A&P Test Prep Android build.

Why this exists: the VM's egress proxy resets Java TLS connections to
Maven hosts (repo.maven.apache.org, dl.google.com, plugins.gradle.org) —
Gradle's HttpClient gets "Connection reset" while curl and Python (OpenSSL)
work fine. Gradle talks plain HTTP to this proxy on localhost (no TLS, no
egress proxy involved — Java loopback TCP works); this proxy fetches from
the real Maven hosts with Python's urllib through the egress proxy and
caches artifacts on disk, so repeat builds are fast and offline-safe.

Usage:
  python3 scripts/maven-proxy.py [--port 18080] [--cache DIR]
  # then point Gradle at:
  #   http://127.0.0.1:18080/central/  -> Maven Central
  #   http://127.0.0.1:18080/google/   -> Google Maven (dl.google.com)
  #   http://127.0.0.1:18080/plugins/  -> Gradle Plugin Portal
"""
import argparse
import os
import sys
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

UPSTREAMS = {
    "central": "https://repo.maven.apache.org/maven2/",
    "google": "https://dl.google.com/dl/android/maven2/",
    "plugins": "https://plugins.gradle.org/m2/",
}

CACHE = os.path.expanduser("~/workspace/.maven-proxy-cache")


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt, *args):
        sys.stderr.write("[proxy] " + fmt % args + "\n")

    def _serve(self, head_only):
        parts = self.path.lstrip("/").split("/", 1)
        if len(parts) != 2 or parts[0] not in UPSTREAMS:
            self._reply(404, b"unknown repo\n")
            return
        repo, rel = parts
        if ".." in rel or not rel or rel.endswith("/"):
            # Directory listings / repo roots are not artifacts.
            self._reply(404, b"not an artifact\n")
            return
        cache_path = os.path.join(CACHE, repo, rel)
        if os.path.isfile(cache_path):
            with open(cache_path, "rb") as f:
                body = f.read()
            self._reply(200, b"" if head_only else body, len(body))
            return
        url = UPSTREAMS[repo] + rel
        req = urllib.request.Request(url, method="HEAD" if head_only else "GET")
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                body = r.read()
                status = r.status
        except urllib.error.HTTPError as e:
            self._reply(e.code, e.read()[:4096])
            return
        except Exception as e:
            self.log_message("upstream error %s: %s", url, e)
            self._reply(502, b"upstream error\n")
            return
        if status == 200 and not head_only:
            os.makedirs(os.path.dirname(cache_path), exist_ok=True)
            tmp = cache_path + ".tmp"
            with open(tmp, "wb") as f:
                f.write(body)
            os.replace(tmp, cache_path)
        self._reply(status, b"" if head_only else body, len(body))

    def _reply(self, status, body, length=None):
        try:
            self.send_response(status)
            self.send_header("Content-Type", "application/octet-stream")
            self.send_header("Content-Length", str(len(body) if length is None else length))
            self.end_headers()
            if body:
                self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def do_GET(self):
        self._serve(head_only=False)

    def do_HEAD(self):
        self._serve(head_only=True)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=18080)
    ap.add_argument("--cache", default=CACHE)
    args = ap.parse_args()
    CACHE = args.cache
    os.makedirs(CACHE, exist_ok=True)
    # Gradle opens many parallel connections; the default accept backlog (5)
    # overflows and the kernel RSTs the extras ("Connection reset" in Gradle).
    ThreadingHTTPServer.request_queue_size = 128
    ThreadingHTTPServer.daemon_threads = True
    srv = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    sys.stderr.write(f"[proxy] listening on 127.0.0.1:{args.port}, cache {CACHE}\n")
    srv.serve_forever()

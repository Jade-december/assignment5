"""带 gzip / brotli 与静态资源长缓存的本地预览服务（可替代 python -m http.server）。"""
import gzip, os, sys, mimetypes
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlsplit, unquote
import brotli

ROOT = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.abspath(__file__))
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8788
COMPRESSIBLE = ('.html', '.css', '.js', '.json', '.txt', '.svg', '.xml', '.md')
BROTLI_QUALITY = 5
GZIP_LEVEL = 6

mimetypes.add_type('image/webp', '.webp')
mimetypes.add_type('application/octet-stream', '.bin')


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def cache_control(self, rel):
        if rel.endswith('/index.html') or rel == '':
            return 'no-cache, must-revalidate'
        if rel.startswith('assets/') or rel.startswith('vendor/'):
            return 'public, max-age=31536000, immutable'
        if rel.endswith(('.css', '.js')):
            return 'public, max-age=31536000, immutable'
        if rel.startswith('works/') and rel.endswith('.mp4'):
            return 'public, max-age=3600'
        return 'public, max-age=86400'

    def send_head(self):
        path = self.translate_path(self.path)
        if os.path.isdir(path):
            for idx in ('index.html', 'index.htm'):
                candidate = os.path.join(path, idx)
                if os.path.isfile(candidate):
                    path = candidate
                    break
            else:
                return super().send_head()
        if not os.path.isfile(path):
            return super().send_head()
        with open(path, 'rb') as f:
            body = f.read()
        rel = unquote(urlsplit(self.path).path).lstrip('/')
        ctype = mimetypes.guess_type(path)[0] or 'application/octet-stream'
        accept = self.headers.get('Accept-Encoding', '')
        enc = None
        if path.lower().endswith(COMPRESSIBLE) and len(body) >= 256:
            if 'br' in accept:
                body = brotli.compress(body, quality=BROTLI_QUALITY)
                enc = 'br'
            elif 'gzip' in accept:
                body = gzip.compress(body, compresslevel=GZIP_LEVEL)
                enc = 'gzip'
        self.send_response(200)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', self.cache_control(rel))
        self.send_header('Vary', 'Accept-Encoding')
        if enc:
            self.send_header('Content-Encoding', enc)
        self.send_header('Accept-Ranges', 'bytes')
        self.end_headers()
        self._body = body
        return self

    def do_GET(self):
        result = self.send_head()
        if result is None:
            return
        if hasattr(self, '_body'):
            self.wfile.write(self._body)
            del self._body

    def do_HEAD(self):
        result = self.send_head()
        if result is None:
            return
        if hasattr(self, '_body'):
            del self._body


if __name__ == '__main__':
    print(f'Serving {ROOT} on http://127.0.0.1:{PORT}/ (gzip + brotli + cache)', flush=True)
    ThreadingHTTPServer(('127.0.0.1', PORT), Handler).serve_forever()

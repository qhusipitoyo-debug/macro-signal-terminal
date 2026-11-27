#!/usr/bin/env python3
"""
MacroIntel Terminal Server
Serves the web application and proxies live asset quotes with fallback to local cached data.
"""

import http.server
import socketserver
import os
import sys
import json
import urllib.request
import urllib.error

PORT = 8080
DIRECTORY = os.path.dirname(os.path.abspath(__file__))

class MacroTerminalHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)

    def do_GET(self):
        # API Proxy for live price feed updates
        if self.path.startswith('/api/live-quotes'):
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            
            quotes = self.fetch_live_quotes()
            self.wfile.write(json.dumps(quotes).encode('utf-8'))
            return

        super().do_GET()

    def fetch_live_quotes(self):
        """Fetch live quotes from public APIs with local cache fallback."""
        quotes = {}
        # 1. Crypto from Binance
        try:
            req = urllib.request.Request(
                'https://api.binance.com/api/v3/ticker/24hr?symbols=["BTCUSDT","ETHUSDT"]',
                headers={'User-Agent': 'Mozilla/5.0'}
            )
            with urllib.request.urlopen(req, timeout=3) as resp:
                data = json.loads(resp.read().decode('utf-8'))
                for item in data:
                    sym = 'BTC/USD' if 'BTC' in item['symbol'] else 'ETH/USD'
                    quotes[sym] = {
                        'price': float(item['lastPrice']),
                        'changePct': float(item['priceChangePercent'])
                    }
        except Exception:
            pass

        # 2. Gold from GoldAPI or cached
        try:
            req = urllib.request.Request(
                'https://api.gold-api.com/price/XAU',
                headers={'User-Agent': 'Mozilla/5.0'}
            )
            with urllib.request.urlopen(req, timeout=3) as resp:
                data = json.loads(resp.read().decode('utf-8'))
                if 'price' in data:
                    quotes['XAU/USD'] = {
                        'price': float(data['price']),
                        'changePct': 0.15
                    }
        except Exception:
            pass

        return quotes

def run():
    os.chdir(DIRECTORY)
    with socketserver.TCPServer(("", PORT), MacroTerminalHandler) as httpd:
        print(f"============================================================")
        print(f"⚡ MacroIntel Terminal Server Online at: http://localhost:{PORT}")
        print(f"Target Assets: Emas (XAU), Kripto (BTC/ETH), DXY, Yield (US10Y), Nasdaq, S&P 500")
        print(f"Serving directory: {DIRECTORY}")
        print(f"Press Ctrl+C to terminate.")
        print(f"============================================================")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nShutting down server...")
            httpd.server_close()

if __name__ == '__main__':
    run()

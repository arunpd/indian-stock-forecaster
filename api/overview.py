"""Vercel serverless function: GET /api/overview (market overview)"""
from http.server import BaseHTTPRequestHandler
import json
from datetime import datetime
import yfinance as yf

INDICES = {
    "^NSEI": "Nifty 50",
    "^BSESN": "Sensex",
    "^NSEBANK": "Nifty Bank",
    "^CNXIT": "Nifty IT",
}


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        overview = {"indices": [], "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S")}

        for symbol, name in INDICES.items():
            try:
                ticker = yf.Ticker(symbol)
                df = ticker.history(period="1mo", interval="1d")
                if df.empty:
                    continue

                df = df.reset_index()
                closes = [round(x, 2) for x in df["Close"].tolist()]
                latest = closes[-1]
                prev = closes[-2] if len(closes) > 1 else latest
                change = round(latest - prev, 2)
                change_pct = round((change / prev) * 100, 2) if prev else 0

                overview["indices"].append({
                    "symbol": symbol,
                    "name": name,
                    "latest_price": latest,
                    "change": change,
                    "change_pct": change_pct,
                    "sparkline": closes[-30:],
                })
            except Exception:
                pass

        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(json.dumps(overview).encode())

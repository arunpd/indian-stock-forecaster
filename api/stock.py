"""Vercel serverless function: GET /api/stock?symbol=...&period=...&interval=..."""
from http.server import BaseHTTPRequestHandler
import json
from urllib.parse import urlparse, parse_qs
import yfinance as yf

INDIAN_STOCKS = {
    "^NSEI": {"name": "Nifty 50", "category": "Index", "sector": "Benchmark"},
    "^BSESN": {"name": "Sensex", "category": "Index", "sector": "Benchmark"},
    "^NSEBANK": {"name": "Nifty Bank", "category": "Index", "sector": "Banking"},
    "^CNXIT": {"name": "Nifty IT", "category": "Index", "sector": "Technology"},
    "TCS.NS": {"name": "Tata Consultancy Services", "category": "Stock", "sector": "Technology"},
    "INFY.NS": {"name": "Infosys", "category": "Stock", "sector": "Technology"},
    "WIPRO.NS": {"name": "Wipro", "category": "Stock", "sector": "Technology"},
    "HCLTECH.NS": {"name": "HCL Technologies", "category": "Stock", "sector": "Technology"},
    "TECHM.NS": {"name": "Tech Mahindra", "category": "Stock", "sector": "Technology"},
    "RELIANCE.NS": {"name": "Reliance Industries", "category": "Stock", "sector": "Conglomerate"},
    "HDFCBANK.NS": {"name": "HDFC Bank", "category": "Stock", "sector": "Banking"},
    "ICICIBANK.NS": {"name": "ICICI Bank", "category": "Stock", "sector": "Banking"},
    "SBIN.NS": {"name": "State Bank of India", "category": "Stock", "sector": "Banking"},
    "KOTAKBANK.NS": {"name": "Kotak Mahindra Bank", "category": "Stock", "sector": "Banking"},
    "AXISBANK.NS": {"name": "Axis Bank", "category": "Stock", "sector": "Banking"},
    "BAJFINANCE.NS": {"name": "Bajaj Finance", "category": "Stock", "sector": "Finance"},
    "HINDUNILVR.NS": {"name": "Hindustan Unilever", "category": "Stock", "sector": "FMCG"},
    "ITC.NS": {"name": "ITC Limited", "category": "Stock", "sector": "FMCG"},
    "BHARTIARTL.NS": {"name": "Bharti Airtel", "category": "Stock", "sector": "Telecom"},
    "ASIANPAINT.NS": {"name": "Asian Paints", "category": "Stock", "sector": "Consumer"},
    "MARUTI.NS": {"name": "Maruti Suzuki", "category": "Stock", "sector": "Automobile"},
    "TATAMOTORS.NS": {"name": "Tata Motors", "category": "Stock", "sector": "Automobile"},
    "TATASTEEL.NS": {"name": "Tata Steel", "category": "Stock", "sector": "Metals"},
    "SUNPHARMA.NS": {"name": "Sun Pharma", "category": "Stock", "sector": "Pharma"},
    "DRREDDY.NS": {"name": "Dr. Reddy's Labs", "category": "Stock", "sector": "Pharma"},
    "TITAN.NS": {"name": "Titan Company", "category": "Stock", "sector": "Consumer"},
    "LT.NS": {"name": "Larsen & Toubro", "category": "Stock", "sector": "Infrastructure"},
    "ADANIENT.NS": {"name": "Adani Enterprises", "category": "Stock", "sector": "Conglomerate"},
    "POWERGRID.NS": {"name": "Power Grid Corp", "category": "Stock", "sector": "Energy"},
    "NTPC.NS": {"name": "NTPC Limited", "category": "Stock", "sector": "Energy"},
    "ONGC.NS": {"name": "ONGC", "category": "Stock", "sector": "Energy"},
}


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        parsed = urlparse(self.path)
        params = parse_qs(parsed.query)
        symbol = params.get("symbol", [None])[0]
        period = params.get("period", ["5y"])[0]
        interval = params.get("interval", ["1d"])[0]

        if not symbol:
            self.send_response(400)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(json.dumps({"detail": "symbol parameter required"}).encode())
            return

        try:
            ticker = yf.Ticker(symbol)
            df = ticker.history(period=period, interval=interval)

            if df.empty:
                self.send_response(404)
                self.send_header("Content-Type", "application/json")
                self.send_header("Access-Control-Allow-Origin", "*")
                self.end_headers()
                self.wfile.write(json.dumps({"detail": f"No data for {symbol}"}).encode())
                return

            df = df.reset_index()
            df["Date"] = df["Date"].dt.strftime("%Y-%m-%d")

            info = INDIAN_STOCKS.get(symbol, {"name": symbol, "category": "Stock", "sector": "Unknown"})
            latest_close = float(df["Close"].iloc[-1])
            prev_close = float(df["Close"].iloc[-2]) if len(df) > 1 else latest_close
            change = latest_close - prev_close
            change_pct = (change / prev_close) * 100 if prev_close != 0 else 0

            high_52w = float(df["Close"].tail(252).max()) if len(df) >= 252 else float(df["Close"].max())
            low_52w = float(df["Close"].tail(252).min()) if len(df) >= 252 else float(df["Close"].min())
            avg_volume = int(df["Volume"].tail(30).mean()) if len(df) >= 30 else int(df["Volume"].mean())

            result = {
                "symbol": symbol,
                "name": info["name"],
                "category": info["category"],
                "sector": info["sector"],
                "latest_price": round(latest_close, 2),
                "change": round(change, 2),
                "change_pct": round(change_pct, 2),
                "high_52w": round(high_52w, 2),
                "low_52w": round(low_52w, 2),
                "avg_volume": avg_volume,
                "history": {
                    "dates": df["Date"].tolist(),
                    "open": [round(x, 2) for x in df["Open"].tolist()],
                    "high": [round(x, 2) for x in df["High"].tolist()],
                    "low": [round(x, 2) for x in df["Low"].tolist()],
                    "close": [round(x, 2) for x in df["Close"].tolist()],
                    "volume": [int(x) for x in df["Volume"].tolist()],
                },
            }

            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(json.dumps(result).encode())

        except Exception as e:
            self.send_response(500)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(json.dumps({"detail": str(e)}).encode())

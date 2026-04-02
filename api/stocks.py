"""Vercel serverless function: GET /api/stocks"""
from http.server import BaseHTTPRequestHandler
import json
from urllib.parse import urlparse, parse_qs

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
        search = params.get("search", [None])[0]

        stocks = []
        for symbol, info in INDIAN_STOCKS.items():
            stocks.append({
                "symbol": symbol,
                "name": info["name"],
                "category": info["category"],
                "sector": info["sector"],
            })

        stocks = sorted(stocks, key=lambda x: (x["category"], x["sector"], x["name"]))

        if search:
            search_lower = search.lower()
            stocks = [
                s for s in stocks
                if search_lower in s["name"].lower()
                or search_lower in s["symbol"].lower()
                or search_lower in s["sector"].lower()
            ]

        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(json.dumps({"stocks": stocks}).encode())

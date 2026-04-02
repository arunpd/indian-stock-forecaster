"""Vercel serverless function: POST /api/forecast"""
from http.server import BaseHTTPRequestHandler
import json
import numpy as np
import yfinance as yf
from datetime import datetime, timedelta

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


def statistical_forecast(prices, volumes, horizon):
    """Monte Carlo forecast with exponential smoothing."""
    prices_arr = np.array(prices, dtype=np.float64)
    volumes_arr = np.array(volumes, dtype=np.float64)

    returns = np.diff(np.log(prices_arr))
    mu = np.mean(returns[-60:]) if len(returns) >= 60 else np.mean(returns)
    sigma = np.std(returns[-60:]) if len(returns) >= 60 else np.std(returns)

    alpha = 0.05
    trend = mu
    for r in returns[-30:]:
        trend = alpha * r + (1 - alpha) * trend

    last_price = prices_arr[-1]
    np.random.seed(42)
    n_simulations = 500
    simulated_paths = np.zeros((n_simulations, horizon))

    for i in range(n_simulations):
        path = [last_price]
        for t in range(horizon):
            drift = trend * (1 - 0.02 * t)
            shock = np.random.normal(drift, sigma)
            next_price = path[-1] * np.exp(shock)
            path.append(next_price)
        simulated_paths[i] = path[1:]

    price_forecast = np.median(simulated_paths, axis=0).tolist()
    quantile_bands = {
        f"q{q}": np.percentile(simulated_paths, q, axis=0).tolist()
        for q in [10, 20, 30, 40, 50, 60, 70, 80, 90]
    }

    vol_mean = np.mean(volumes_arr[-30:])
    vol_std = np.std(volumes_arr[-30:])
    vol_forecast = []
    for t in range(horizon):
        day_of_week = t % 5
        seasonal_factor = 1.0 + 0.1 * (2 - abs(day_of_week - 2))
        vol = max(0, vol_mean * seasonal_factor + np.random.normal(0, vol_std * 0.3))
        vol_forecast.append(int(vol))

    return {
        "model": "Statistical Forecast (Exponential Smoothing + Monte Carlo)",
        "price_forecast": [round(p, 2) for p in price_forecast],
        "volume_forecast": vol_forecast,
        "quantile_bands": {k: [round(v, 2) for v in vals] for k, vals in quantile_bands.items()},
        "horizon": horizon,
        "context_used": len(prices),
    }


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        content_length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(content_length)
        try:
            data = json.loads(body)
        except Exception:
            data = {}

        symbol = data.get("symbol")
        horizon = data.get("horizon", 30)
        context_length = data.get("context_length", 2048)

        if not symbol:
            self.send_response(400)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(json.dumps({"detail": "symbol required"}).encode())
            return

        try:
            ticker = yf.Ticker(symbol)
            df = ticker.history(period="5y", interval="1d")

            if df.empty:
                self.send_response(404)
                self.send_header("Content-Type", "application/json")
                self.send_header("Access-Control-Allow-Origin", "*")
                self.end_headers()
                self.wfile.write(json.dumps({"detail": f"No data for {symbol}"}).encode())
                return

            df = df.reset_index()
            prices = [round(x, 2) for x in df["Close"].tolist()][-context_length:]
            volumes = [int(x) for x in df["Volume"].tolist()][-context_length:]

            result = statistical_forecast(prices, volumes, horizon)

            # Generate forecast dates (skip weekends)
            last_date = df["Date"].iloc[-1]
            if hasattr(last_date, 'strftime'):
                last_date = last_date.to_pydatetime() if hasattr(last_date, 'to_pydatetime') else last_date
            else:
                last_date = datetime.strptime(str(last_date)[:10], "%Y-%m-%d")

            forecast_dates = []
            current = last_date
            while len(forecast_dates) < horizon:
                current += timedelta(days=1)
                if current.weekday() < 5:
                    forecast_dates.append(current.strftime("%Y-%m-%d"))

            info = INDIAN_STOCKS.get(symbol, {"name": symbol, "category": "Stock", "sector": "Unknown"})
            latest_price = prices[-1]
            prev_price = prices[-2] if len(prices) > 1 else latest_price
            change = round(latest_price - prev_price, 2)
            change_pct = round((change / prev_price) * 100, 2) if prev_price else 0

            result["forecast_dates"] = forecast_dates
            result["stock"] = {
                "symbol": symbol,
                "name": info["name"],
                "latest_price": latest_price,
                "change": change,
                "change_pct": change_pct,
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

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

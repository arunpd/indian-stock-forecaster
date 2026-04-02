"""Data fetching module for Indian stock market data using yfinance."""

import yfinance as yf
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
from typing import Optional

INDIAN_STOCKS = {
    # Major Indices
    "^NSEI": {"name": "Nifty 50", "category": "Index", "sector": "Benchmark"},
    "^BSESN": {"name": "Sensex", "category": "Index", "sector": "Benchmark"},
    "^NSEBANK": {"name": "Nifty Bank", "category": "Index", "sector": "Banking"},
    "^CNXIT": {"name": "Nifty IT", "category": "Index", "sector": "Technology"},
    # Large Cap - IT
    "TCS.NS": {"name": "Tata Consultancy Services", "category": "Stock", "sector": "Technology"},
    "INFY.NS": {"name": "Infosys", "category": "Stock", "sector": "Technology"},
    "WIPRO.NS": {"name": "Wipro", "category": "Stock", "sector": "Technology"},
    "HCLTECH.NS": {"name": "HCL Technologies", "category": "Stock", "sector": "Technology"},
    "TECHM.NS": {"name": "Tech Mahindra", "category": "Stock", "sector": "Technology"},
    # Large Cap - Banking & Finance
    "RELIANCE.NS": {"name": "Reliance Industries", "category": "Stock", "sector": "Conglomerate"},
    "HDFCBANK.NS": {"name": "HDFC Bank", "category": "Stock", "sector": "Banking"},
    "ICICIBANK.NS": {"name": "ICICI Bank", "category": "Stock", "sector": "Banking"},
    "SBIN.NS": {"name": "State Bank of India", "category": "Stock", "sector": "Banking"},
    "KOTAKBANK.NS": {"name": "Kotak Mahindra Bank", "category": "Stock", "sector": "Banking"},
    "AXISBANK.NS": {"name": "Axis Bank", "category": "Stock", "sector": "Banking"},
    "BAJFINANCE.NS": {"name": "Bajaj Finance", "category": "Stock", "sector": "Finance"},
    # Large Cap - Others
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

# Macro indicators
MACRO_TICKERS = {
    "USDINR=X": "USD/INR Exchange Rate",
    "^TNX": "US 10Y Treasury Yield",
    "CL=F": "Crude Oil (WTI)",
    "GC=F": "Gold Futures",
}


def get_stock_list():
    """Return list of available stocks with metadata."""
    stocks = []
    for symbol, info in INDIAN_STOCKS.items():
        stocks.append({
            "symbol": symbol,
            "name": info["name"],
            "category": info["category"],
            "sector": info["sector"],
        })
    return sorted(stocks, key=lambda x: (x["category"], x["sector"], x["name"]))


def fetch_stock_history(
    symbol: str,
    period: str = "5y",
    interval: str = "1d",
) -> Optional[dict]:
    """Fetch historical stock data from Yahoo Finance."""
    try:
        ticker = yf.Ticker(symbol)
        df = ticker.history(period=period, interval=interval)

        if df.empty:
            return None

        df = df.reset_index()
        df["Date"] = df["Date"].dt.strftime("%Y-%m-%d")

        info = INDIAN_STOCKS.get(symbol, {"name": symbol, "category": "Stock", "sector": "Unknown"})

        # Calculate basic stats
        latest_close = float(df["Close"].iloc[-1])
        prev_close = float(df["Close"].iloc[-2]) if len(df) > 1 else latest_close
        change = latest_close - prev_close
        change_pct = (change / prev_close) * 100 if prev_close != 0 else 0

        high_52w = float(df["Close"].tail(252).max()) if len(df) >= 252 else float(df["Close"].max())
        low_52w = float(df["Close"].tail(252).min()) if len(df) >= 252 else float(df["Close"].min())
        avg_volume = int(df["Volume"].tail(30).mean()) if len(df) >= 30 else int(df["Volume"].mean())

        return {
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
                "open": df["Open"].round(2).tolist(),
                "high": df["High"].round(2).tolist(),
                "low": df["Low"].round(2).tolist(),
                "close": df["Close"].round(2).tolist(),
                "volume": df["Volume"].astype(int).tolist(),
            },
        }
    except Exception as e:
        print(f"Error fetching {symbol}: {e}")
        return None


def fetch_covariates(symbol: str, period: str = "5y") -> Optional[dict]:
    """Fetch covariate data (macro indicators + sector index) for a stock."""
    stock_info = INDIAN_STOCKS.get(symbol)
    if not stock_info:
        return None

    covariates = {}

    # Fetch macro indicators
    for ticker, name in MACRO_TICKERS.items():
        try:
            df = yf.Ticker(ticker).history(period=period, interval="1d")
            if not df.empty:
                df = df.reset_index()
                df["Date"] = df["Date"].dt.strftime("%Y-%m-%d")
                covariates[name] = {
                    "dates": df["Date"].tolist(),
                    "values": df["Close"].round(4).tolist(),
                }
        except Exception as e:
            print(f"Error fetching covariate {ticker}: {e}")

    # Fetch sector index if applicable
    sector = stock_info.get("sector")
    sector_indices = {
        "Banking": "^NSEBANK",
        "Technology": "^CNXIT",
    }
    if sector in sector_indices and symbol != sector_indices[sector]:
        idx_symbol = sector_indices[sector]
        try:
            df = yf.Ticker(idx_symbol).history(period=period, interval="1d")
            if not df.empty:
                df = df.reset_index()
                df["Date"] = df["Date"].dt.strftime("%Y-%m-%d")
                covariates[f"Sector Index ({sector})"] = {
                    "dates": df["Date"].tolist(),
                    "values": df["Close"].round(2).tolist(),
                }
        except Exception as e:
            print(f"Error fetching sector index: {e}")

    return covariates


def fetch_market_overview() -> dict:
    """Fetch overview data for major indices and top movers."""
    indices = ["^NSEI", "^BSESN", "^NSEBANK", "^CNXIT"]
    overview = {"indices": [], "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S")}

    for symbol in indices:
        data = fetch_stock_history(symbol, period="1mo", interval="1d")
        if data:
            # Add sparkline data (last 30 days closing prices)
            overview["indices"].append({
                "symbol": symbol,
                "name": data["name"],
                "latest_price": data["latest_price"],
                "change": data["change"],
                "change_pct": data["change_pct"],
                "sparkline": data["history"]["close"][-30:],
            })

    return overview

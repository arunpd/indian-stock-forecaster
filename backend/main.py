"""FastAPI backend for Indian Stock Market Forecaster."""

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from typing import Optional
import os

from data_fetcher import get_stock_list, fetch_stock_history, fetch_covariates, fetch_market_overview
from forecaster import get_forecaster

app = FastAPI(title="Indian Stock Market Forecaster", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ForecastRequest(BaseModel):
    symbol: str
    horizon: int = 30
    context_length: int = 2048
    use_covariates: bool = False


@app.get("/api/stocks")
def list_stocks(search: Optional[str] = Query(None)):
    """List available Indian stocks and indices."""
    stocks = get_stock_list()
    if search:
        search_lower = search.lower()
        stocks = [
            s for s in stocks
            if search_lower in s["name"].lower()
            or search_lower in s["symbol"].lower()
            or search_lower in s["sector"].lower()
        ]
    return {"stocks": stocks}


@app.get("/api/stock/{symbol:path}/history")
def stock_history(symbol: str, period: str = "5y", interval: str = "1d"):
    """Fetch historical data for a stock."""
    data = fetch_stock_history(symbol, period=period, interval=interval)
    if data is None:
        raise HTTPException(status_code=404, detail=f"Stock {symbol} not found")
    return data


@app.get("/api/stock/{symbol:path}/covariates")
def stock_covariates(symbol: str, period: str = "5y"):
    """Fetch covariates for a stock."""
    data = fetch_covariates(symbol, period=period)
    if data is None:
        raise HTTPException(status_code=404, detail=f"Covariates for {symbol} not found")
    return {"covariates": data}


@app.post("/api/forecast")
def run_forecast(request: ForecastRequest):
    """Run TimesFM forecast for a stock."""
    # Fetch historical data
    data = fetch_stock_history(request.symbol, period="5y", interval="1d")
    if data is None:
        raise HTTPException(status_code=404, detail=f"Stock {request.symbol} not found")

    prices = data["history"]["close"]
    volumes = data["history"]["volume"]

    # Fetch covariates if requested
    covariates = None
    if request.use_covariates:
        cov_data = fetch_covariates(request.symbol)
        if cov_data:
            covariates = {name: d["values"] for name, d in cov_data.items()}

    # Run forecast
    forecaster = get_forecaster()
    result = forecaster.forecast(
        prices=prices,
        volumes=volumes,
        horizon=request.horizon,
        context_length=request.context_length,
        covariates=covariates,
    )

    # Generate forecast dates (skip weekends)
    from datetime import datetime, timedelta
    last_date = datetime.strptime(data["history"]["dates"][-1], "%Y-%m-%d")
    forecast_dates = []
    current = last_date
    while len(forecast_dates) < request.horizon:
        current += timedelta(days=1)
        if current.weekday() < 5:  # Skip weekends
            forecast_dates.append(current.strftime("%Y-%m-%d"))

    result["forecast_dates"] = forecast_dates
    result["stock"] = {
        "symbol": data["symbol"],
        "name": data["name"],
        "latest_price": data["latest_price"],
        "change": data["change"],
        "change_pct": data["change_pct"],
    }

    return result


@app.get("/api/market/overview")
def market_overview():
    """Get market overview with major indices."""
    return fetch_market_overview()


@app.get("/api/model/status")
def model_status():
    """Check if TimesFM model is loaded."""
    forecaster = get_forecaster()
    return {
        "timesfm_available": forecaster.model_loaded,
        "model_name": "TimesFM 2.5 (200M)" if forecaster.model_loaded else "Statistical Fallback",
    }


# Serve frontend static files in production
frontend_path = os.path.join(os.path.dirname(__file__), "..", "frontend", "dist")
if os.path.exists(frontend_path):
    app.mount("/", StaticFiles(directory=frontend_path, html=True), name="frontend")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

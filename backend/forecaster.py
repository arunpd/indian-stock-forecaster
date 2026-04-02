"""TimesFM forecasting wrapper with fallback for development."""

import numpy as np
import pandas as pd
from typing import Optional

# Try to import TimesFM; fall back to statistical forecast if unavailable
TIMESFM_AVAILABLE = False
try:
    import timesfm
    import torch
    TIMESFM_AVAILABLE = True
except ImportError:
    pass


class StockForecaster:
    """Wraps TimesFM for stock market forecasting with covariate support."""

    def __init__(self):
        self.model = None
        self.model_loaded = False
        self._load_model()

    def _load_model(self):
        """Load TimesFM model from HuggingFace."""
        if not TIMESFM_AVAILABLE:
            print("TimesFM not available. Using statistical fallback.")
            return

        try:
            self.model = timesfm.TimesFM_2p5_200M_torch.from_pretrained(
                "google/timesfm-2.5-200m-pytorch"
            )
            self.model_loaded = True
            print("TimesFM model loaded successfully.")
        except Exception as e:
            print(f"Failed to load TimesFM: {e}. Using statistical fallback.")

    def forecast(
        self,
        prices: list[float],
        volumes: list[float],
        horizon: int = 30,
        context_length: int = 2048,
        covariates: Optional[dict[str, list[float]]] = None,
    ) -> dict:
        """
        Generate forecast with uncertainty estimates.

        Args:
            prices: Historical closing prices.
            volumes: Historical trading volumes.
            horizon: Number of periods to forecast.
            context_length: How much history to use.
            covariates: Dict of covariate name -> values (aligned with prices).

        Returns:
            Dict with point forecast, quantile bands, and volume forecast.
        """
        # Trim to context length
        prices = prices[-context_length:]
        volumes = volumes[-context_length:]

        if self.model_loaded:
            return self._timesfm_forecast(prices, volumes, horizon, covariates)
        else:
            return self._statistical_fallback(prices, volumes, horizon)

    def _timesfm_forecast(
        self,
        prices: list[float],
        volumes: list[float],
        horizon: int,
        covariates: Optional[dict[str, list[float]]] = None,
    ) -> dict:
        """Run actual TimesFM forecast."""
        # Configure model
        self.model.compile(
            timesfm.ForecastConfig(
                max_context=min(len(prices), 4096),
                max_horizon=horizon,
            )
        )

        # Price forecast
        price_point, price_quantiles = self.model.forecast(
            horizon=horizon,
            inputs=[prices],
        )

        # Volume forecast
        vol_point, vol_quantiles = self.model.forecast(
            horizon=horizon,
            inputs=[volumes],
        )

        price_point = price_point[0].tolist()
        vol_point = vol_point[0].tolist()

        # Extract quantile bands
        # quantiles shape: (1, horizon, 10) for deciles 10-90
        pq = price_quantiles[0]  # (horizon, 10)
        quantile_bands = {
            "q10": pq[:, 0].tolist(),
            "q20": pq[:, 1].tolist(),
            "q30": pq[:, 2].tolist(),
            "q40": pq[:, 3].tolist(),
            "q50": pq[:, 4].tolist(),
            "q60": pq[:, 5].tolist(),
            "q70": pq[:, 6].tolist(),
            "q80": pq[:, 7].tolist(),
            "q90": pq[:, 8].tolist(),
        }

        return {
            "model": "TimesFM 2.5 (200M)",
            "price_forecast": price_point,
            "volume_forecast": [max(0, v) for v in vol_point],
            "quantile_bands": quantile_bands,
            "horizon": horizon,
            "context_used": len(prices),
        }

    def _statistical_fallback(
        self,
        prices: list[float],
        volumes: list[float],
        horizon: int,
    ) -> dict:
        """
        Statistical fallback when TimesFM is not available.
        Uses exponential smoothing + historical volatility for realistic forecasts.
        """
        prices_arr = np.array(prices, dtype=np.float64)
        volumes_arr = np.array(volumes, dtype=np.float64)

        # --- Price forecast using double exponential smoothing ---
        returns = np.diff(np.log(prices_arr))
        mu = np.mean(returns[-60:]) if len(returns) >= 60 else np.mean(returns)
        sigma = np.std(returns[-60:]) if len(returns) >= 60 else np.std(returns)

        # Trend component (EMA of returns)
        alpha = 0.05
        trend = mu
        for r in returns[-30:]:
            trend = alpha * r + (1 - alpha) * trend

        last_price = prices_arr[-1]

        # Generate forecast with mean-reverting random walk
        np.random.seed(42)
        n_simulations = 500
        simulated_paths = np.zeros((n_simulations, horizon))

        for i in range(n_simulations):
            path = [last_price]
            for t in range(horizon):
                drift = trend * (1 - 0.02 * t)  # Trend decay
                shock = np.random.normal(drift, sigma)
                next_price = path[-1] * np.exp(shock)
                path.append(next_price)
            simulated_paths[i] = path[1:]

        price_forecast = np.median(simulated_paths, axis=0).tolist()
        quantile_bands = {
            f"q{q}": np.percentile(simulated_paths, q, axis=0).tolist()
            for q in [10, 20, 30, 40, 50, 60, 70, 80, 90]
        }

        # --- Volume forecast ---
        vol_mean = np.mean(volumes_arr[-30:])
        vol_std = np.std(volumes_arr[-30:])
        vol_forecast = []
        for t in range(horizon):
            # Volume tends to mean-revert with weekly seasonality
            day_of_week = t % 5
            seasonal_factor = 1.0 + 0.1 * (2 - abs(day_of_week - 2))
            vol = max(0, vol_mean * seasonal_factor + np.random.normal(0, vol_std * 0.3))
            vol_forecast.append(int(vol))

        return {
            "model": "Statistical Fallback (Exponential Smoothing + Monte Carlo)",
            "price_forecast": [round(p, 2) for p in price_forecast],
            "volume_forecast": vol_forecast,
            "quantile_bands": {
                k: [round(v, 2) for v in vals]
                for k, vals in quantile_bands.items()
            },
            "horizon": horizon,
            "context_used": len(prices),
        }


# Singleton instance
_forecaster: Optional[StockForecaster] = None


def get_forecaster() -> StockForecaster:
    global _forecaster
    if _forecaster is None:
        _forecaster = StockForecaster()
    return _forecaster

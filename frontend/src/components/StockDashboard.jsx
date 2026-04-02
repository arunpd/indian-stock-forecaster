import React, { useState, useEffect, useCallback } from 'react'
import { TrendingUp, TrendingDown, Calendar, Target, Layers, Play, Loader2, BarChart3, Info } from 'lucide-react'
import { getStockHistory, runForecast } from '../api/client'
import PriceChart from './PriceChart'
import ForecastChart from './ForecastChart'
import VolumeChart from './VolumeChart'
import MetricsPanel from './MetricsPanel'

const HORIZONS = [
  { value: 5, label: '1W' },
  { value: 10, label: '2W' },
  { value: 21, label: '1M' },
  { value: 42, label: '2M' },
  { value: 63, label: '3M' },
]

const PERIODS = [
  { value: '1y', label: '1Y' },
  { value: '2y', label: '2Y' },
  { value: '5y', label: '5Y' },
  { value: 'max', label: 'Max' },
]

export default function StockDashboard({ stock }) {
  const [stockData, setStockData] = useState(null)
  const [forecast, setForecast] = useState(null)
  const [loading, setLoading] = useState(true)
  const [forecasting, setForecasting] = useState(false)
  const [error, setError] = useState(null)
  const [horizon, setHorizon] = useState(21)
  const [period, setPeriod] = useState('2y')
  const [useCovariates, setUseCovariates] = useState(false)
  const [contextLength, setContextLength] = useState(2048)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    setForecast(null)
    try {
      const data = await getStockHistory(stock.symbol, period)
      setStockData(data)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [stock.symbol, period])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleForecast = async () => {
    setForecasting(true)
    try {
      const result = await runForecast({
        symbol: stock.symbol,
        horizon,
        contextLength,
        useCovariates,
      })
      setForecast(result)
    } catch (e) {
      setError(e.message)
    } finally {
      setForecasting(false)
    }
  }

  if (loading) return <DashboardSkeleton />
  if (error && !stockData) return <ErrorState message={error} />

  const isUp = stockData?.change >= 0

  return (
    <div className="space-y-5 fade-in">
      {/* Price header + quick stats */}
      <div className="flex flex-col lg:flex-row gap-5">
        {/* Price card */}
        <div className="glass-card p-6 flex-1">
          <div className="flex items-start justify-between mb-4">
            <div>
              <div className="flex items-baseline gap-3">
                <span className="text-3xl font-bold text-white font-mono">
                  {stockData?.latest_price?.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
                </span>
                <div className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-sm font-semibold ${
                  isUp ? 'bg-accent-emerald/10 text-accent-emerald' : 'bg-accent-rose/10 text-accent-rose'
                }`}>
                  {isUp ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                  {isUp ? '+' : ''}{stockData?.change?.toFixed(2)} ({isUp ? '+' : ''}{stockData?.change_pct?.toFixed(2)}%)
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <StatItem label="52W High" value={`₹${stockData?.high_52w?.toLocaleString('en-IN')}`} />
            <StatItem label="52W Low" value={`₹${stockData?.low_52w?.toLocaleString('en-IN')}`} />
            <StatItem label="Avg Volume" value={formatVolume(stockData?.avg_volume)} />
          </div>
        </div>

        {/* Forecast controls */}
        <div className="glass-card p-6 lg:w-96">
          <h3 className="text-sm font-semibold text-gray-300 mb-4 flex items-center gap-2">
            <Target className="w-4 h-4 text-accent-cyan" />
            Forecast Settings
          </h3>

          <div className="space-y-4">
            {/* Horizon */}
            <div>
              <label className="text-xs text-gray-500 mb-1.5 block">Forecast Horizon</label>
              <div className="flex gap-1.5">
                {HORIZONS.map(({ value, label }) => (
                  <button
                    key={value}
                    onClick={() => setHorizon(value)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-all ${
                      horizon === value
                        ? 'bg-accent-blue/15 text-accent-blue border border-accent-blue/25'
                        : 'bg-surface-700/50 text-gray-400 border border-transparent hover:bg-surface-700'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Covariates toggle */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="w-3.5 h-3.5 text-gray-500" />
                <span className="text-xs text-gray-400">Use Covariates</span>
              </div>
              <button
                onClick={() => setUseCovariates(!useCovariates)}
                className={`w-10 h-5 rounded-full transition-all ${useCovariates ? 'bg-accent-blue' : 'bg-surface-600'}`}
              >
                <div className={`w-4 h-4 rounded-full bg-white transform transition-transform mx-0.5 ${useCovariates ? 'translate-x-5' : 'translate-x-0'}`} />
              </button>
            </div>

            {/* Run button */}
            <button
              onClick={handleForecast}
              disabled={forecasting}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-accent-blue to-accent-cyan text-white text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {forecasting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Running Forecast...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  Generate Forecast
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Period selector */}
      <div className="flex items-center gap-2">
        <Calendar className="w-4 h-4 text-gray-500" />
        <span className="text-xs text-gray-500 mr-2">Historical Period:</span>
        {PERIODS.map(({ value, label }) => (
          <button
            key={value}
            onClick={() => setPeriod(value)}
            className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
              period === value
                ? 'bg-surface-700 text-white border border-white/10'
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Main price chart */}
      {stockData && (
        <div className="glass-card p-5">
          <PriceChart data={stockData.history} name={stockData.name} />
        </div>
      )}

      {/* Forecast results */}
      {forecast && (
        <div className="space-y-5 slide-up">
          <div className="flex items-center gap-2">
            <div className="w-1 h-5 rounded-full bg-accent-cyan" />
            <h3 className="text-lg font-semibold text-white">Forecast Results</h3>
            <span className="text-xs text-gray-500 bg-surface-800 px-2 py-0.5 rounded-md">
              {forecast.model}
            </span>
          </div>

          {/* Metrics */}
          <MetricsPanel forecast={forecast} currentPrice={stockData?.latest_price} />

          {/* Forecast chart with quantile bands */}
          <div className="glass-card p-5">
            <ForecastChart
              historicalDates={stockData.history.dates}
              historicalPrices={stockData.history.close}
              forecastDates={forecast.forecast_dates}
              forecastPrices={forecast.price_forecast}
              quantileBands={forecast.quantile_bands}
              name={stockData.name}
            />
          </div>

          {/* Volume forecast */}
          <div className="glass-card p-5">
            <VolumeChart
              historicalDates={stockData.history.dates}
              historicalVolumes={stockData.history.volume}
              forecastDates={forecast.forecast_dates}
              forecastVolumes={forecast.volume_forecast}
            />
          </div>

          {/* Disclaimer */}
          <div className="glass-card p-4 border-accent-amber/20">
            <div className="flex items-start gap-3">
              <Info className="w-4 h-4 text-accent-amber mt-0.5 shrink-0" />
              <p className="text-xs text-gray-400 leading-relaxed">
                <span className="text-accent-amber font-medium">Disclaimer:</span> Forecasts are generated by an AI model and should not be used as sole basis for investment decisions.
                Stock markets are inherently unpredictable and influenced by factors beyond historical patterns.
                Always consult a qualified financial advisor before making investment decisions.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function StatItem({ label, value }) {
  return (
    <div>
      <span className="text-[10px] text-gray-500 uppercase tracking-wider">{label}</span>
      <p className="text-sm font-semibold text-gray-200 font-mono mt-0.5">{value}</p>
    </div>
  )
}

function formatVolume(vol) {
  if (!vol) return '-'
  if (vol >= 1e7) return `${(vol / 1e7).toFixed(1)}Cr`
  if (vol >= 1e5) return `${(vol / 1e5).toFixed(1)}L`
  if (vol >= 1e3) return `${(vol / 1e3).toFixed(1)}K`
  return vol.toString()
}

function DashboardSkeleton() {
  return (
    <div className="space-y-5">
      <div className="flex gap-5">
        <div className="glass-card p-6 flex-1 shimmer h-36" />
        <div className="glass-card p-6 w-96 shimmer h-36" />
      </div>
      <div className="glass-card p-5 shimmer h-96" />
    </div>
  )
}

function ErrorState({ message }) {
  return (
    <div className="glass-card p-8 text-center">
      <p className="text-accent-rose text-sm mb-2">Failed to load stock data</p>
      <p className="text-gray-500 text-xs">{message}</p>
    </div>
  )
}

import React, { useState, useEffect } from 'react'
import { TrendingUp, TrendingDown, ArrowRight, BarChart3, Zap } from 'lucide-react'
import { getMarketOverview } from '../api/client'
import SparklineChart from './SparklineChart'

export default function MarketOverview({ onSelectStock }) {
  const [overview, setOverview] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    setLoading(true)
    getMarketOverview()
      .then(setOverview)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <LoadingSkeleton />
  if (error) return <ErrorState message={error} />

  const indices = overview?.indices || []

  return (
    <div className="space-y-8 fade-in">
      {/* Hero section */}
      <div className="glass-card p-8 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-accent-blue/5 via-transparent to-accent-violet/5" />
        <div className="relative">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-accent-blue/10 flex items-center justify-center">
              <Zap className="w-5 h-5 text-accent-blue" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Indian Market Forecaster</h1>
              <p className="text-sm text-gray-400">Powered by Google TimesFM Foundation Model</p>
            </div>
          </div>
          <p className="text-gray-400 text-sm max-w-2xl mt-4 leading-relaxed">
            Select a stock or index from the sidebar to generate AI-powered forecasts with uncertainty estimates.
            The model analyzes historical patterns using a 200M parameter transformer trained on 100B+ time-points.
          </p>
        </div>
      </div>

      {/* Index cards */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">Major Indices</h2>
          {overview?.timestamp && (
            <span className="text-xs text-gray-500">Updated: {overview.timestamp}</span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {indices.map((index) => {
            const isUp = index.change >= 0
            return (
              <button
                key={index.symbol}
                onClick={() => onSelectStock({ symbol: index.symbol, name: index.name, sector: 'Benchmark' })}
                className="glass-card-hover p-5 text-left group"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium text-gray-300">{index.name}</span>
                  <ArrowRight className="w-4 h-4 text-gray-600 group-hover:text-accent-blue transition-colors" />
                </div>

                <div className="flex items-baseline gap-2 mb-3">
                  <span className="text-2xl font-bold text-white font-mono">
                    {index.latest_price?.toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div className={`flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-semibold ${
                    isUp ? 'bg-accent-emerald/10 text-accent-emerald' : 'bg-accent-rose/10 text-accent-rose'
                  }`}>
                    {isUp ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                    {isUp ? '+' : ''}{index.change_pct?.toFixed(2)}%
                  </div>

                  {index.sparkline && (
                    <div className="w-24 h-8">
                      <SparklineChart data={index.sparkline} color={isUp ? '#10b981' : '#f43f5e'} />
                    </div>
                  )}
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Quick start guide */}
      <div className="glass-card p-6">
        <h3 className="text-sm font-semibold text-gray-300 mb-4 flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-accent-cyan" />
          How It Works
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { step: '01', title: 'Select a Stock', desc: 'Choose from 25+ Indian stocks and indices in the sidebar' },
            { step: '02', title: 'Configure Forecast', desc: 'Set horizon (1-90 days), context length, and covariates' },
            { step: '03', title: 'Analyze Results', desc: 'View point forecasts, quantile bands, and volume predictions' },
          ].map(({ step, title, desc }) => (
            <div key={step} className="flex gap-3">
              <span className="text-2xl font-bold text-surface-600 font-mono">{step}</span>
              <div>
                <h4 className="text-sm font-semibold text-white mb-1">{title}</h4>
                <p className="text-xs text-gray-500 leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function LoadingSkeleton() {
  return (
    <div className="space-y-6">
      <div className="glass-card p-8 shimmer h-40" />
      <div className="grid grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="glass-card p-5 shimmer h-32" />
        ))}
      </div>
    </div>
  )
}

function ErrorState({ message }) {
  return (
    <div className="glass-card p-8 text-center">
      <p className="text-accent-rose text-sm mb-2">Failed to load market data</p>
      <p className="text-gray-500 text-xs">{message}</p>
      <p className="text-gray-500 text-xs mt-4">Make sure the backend server is running on port 8000</p>
    </div>
  )
}

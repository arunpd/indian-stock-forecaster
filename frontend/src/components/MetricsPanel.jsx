import React from 'react'
import { TrendingUp, TrendingDown, Target, BarChart3, Gauge, ArrowUpRight, ArrowDownRight } from 'lucide-react'

export default function MetricsPanel({ forecast, currentPrice }) {
  if (!forecast) return null

  const { price_forecast, quantile_bands, horizon, context_used, model } = forecast
  const lastForecast = price_forecast[price_forecast.length - 1]
  const expectedReturn = ((lastForecast - currentPrice) / currentPrice) * 100
  const isUp = expectedReturn >= 0

  // Calculate max upside/downside from quantiles
  const maxUpside = quantile_bands?.q90
    ? ((quantile_bands.q90[quantile_bands.q90.length - 1] - currentPrice) / currentPrice) * 100
    : null
  const maxDownside = quantile_bands?.q10
    ? ((quantile_bands.q10[quantile_bands.q10.length - 1] - currentPrice) / currentPrice) * 100
    : null

  // Confidence spread (q90 - q10 at end of forecast)
  const spreadEnd = quantile_bands?.q90 && quantile_bands?.q10
    ? quantile_bands.q90[quantile_bands.q90.length - 1] - quantile_bands.q10[quantile_bands.q10.length - 1]
    : null

  // Forecast range
  const forecastMin = Math.min(...price_forecast)
  const forecastMax = Math.max(...price_forecast)

  const metrics = [
    {
      label: 'Expected Return',
      value: `${isUp ? '+' : ''}${expectedReturn.toFixed(2)}%`,
      sub: `₹${lastForecast.toLocaleString('en-IN', { maximumFractionDigits: 2 })} target`,
      icon: isUp ? TrendingUp : TrendingDown,
      color: isUp ? 'emerald' : 'rose',
    },
    {
      label: 'Forecast Range',
      value: `₹${forecastMin.toLocaleString('en-IN', { maximumFractionDigits: 0 })} - ₹${forecastMax.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`,
      sub: `${horizon} trading days`,
      icon: Target,
      color: 'blue',
    },
    {
      label: 'Bull Case (Q90)',
      value: maxUpside !== null ? `${maxUpside >= 0 ? '+' : ''}${maxUpside.toFixed(2)}%` : '-',
      sub: maxUpside !== null
        ? `₹${quantile_bands.q90[quantile_bands.q90.length - 1].toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
        : '',
      icon: ArrowUpRight,
      color: 'cyan',
    },
    {
      label: 'Bear Case (Q10)',
      value: maxDownside !== null ? `${maxDownside >= 0 ? '+' : ''}${maxDownside.toFixed(2)}%` : '-',
      sub: maxDownside !== null
        ? `₹${quantile_bands.q10[quantile_bands.q10.length - 1].toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
        : '',
      icon: ArrowDownRight,
      color: 'amber',
    },
    {
      label: 'Uncertainty Spread',
      value: spreadEnd !== null ? `₹${spreadEnd.toLocaleString('en-IN', { maximumFractionDigits: 2 })}` : '-',
      sub: 'Q90 - Q10 at horizon',
      icon: Gauge,
      color: 'violet',
    },
    {
      label: 'Context Used',
      value: `${context_used.toLocaleString()} pts`,
      sub: 'Historical data points',
      icon: BarChart3,
      color: 'blue',
    },
  ]

  const colorMap = {
    emerald: { bg: 'bg-accent-emerald/10', text: 'text-accent-emerald', border: 'border-accent-emerald/20' },
    rose: { bg: 'bg-accent-rose/10', text: 'text-accent-rose', border: 'border-accent-rose/20' },
    blue: { bg: 'bg-accent-blue/10', text: 'text-accent-blue', border: 'border-accent-blue/20' },
    cyan: { bg: 'bg-accent-cyan/10', text: 'text-accent-cyan', border: 'border-accent-cyan/20' },
    amber: { bg: 'bg-accent-amber/10', text: 'text-accent-amber', border: 'border-accent-amber/20' },
    violet: { bg: 'bg-accent-violet/10', text: 'text-accent-violet', border: 'border-accent-violet/20' },
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
      {metrics.map(({ label, value, sub, icon: Icon, color }) => {
        const colors = colorMap[color]
        return (
          <div key={label} className={`glass-card p-4 border ${colors.border}`}>
            <div className="flex items-center gap-2 mb-2">
              <div className={`w-7 h-7 rounded-lg ${colors.bg} flex items-center justify-center`}>
                <Icon className={`w-3.5 h-3.5 ${colors.text}`} />
              </div>
            </div>
            <p className="text-lg font-bold text-white font-mono leading-tight">{value}</p>
            <p className="text-[10px] text-gray-500 mt-1 uppercase tracking-wider">{label}</p>
            {sub && <p className="text-[10px] text-gray-600 mt-0.5">{sub}</p>}
          </div>
        )
      })}
    </div>
  )
}

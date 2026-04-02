import React from 'react'
import Plot from 'react-plotly.js'

const CHART_LAYOUT = {
  paper_bgcolor: 'transparent',
  plot_bgcolor: 'transparent',
  margin: { l: 60, r: 20, t: 40, b: 40 },
  xaxis: {
    gridcolor: 'rgba(255,255,255,0.03)',
    linecolor: 'rgba(255,255,255,0.05)',
    tickfont: { color: '#6b7280', size: 10, family: 'JetBrains Mono' },
    rangeslider: { visible: false },
    type: 'date',
  },
  yaxis: {
    gridcolor: 'rgba(255,255,255,0.03)',
    linecolor: 'rgba(255,255,255,0.05)',
    tickfont: { color: '#6b7280', size: 10, family: 'JetBrains Mono' },
    tickprefix: '\u20B9',
    side: 'right',
  },
  hovermode: 'x unified',
  hoverlabel: {
    bgcolor: '#151d2e',
    bordercolor: 'rgba(255,255,255,0.1)',
    font: { color: '#e5e7eb', size: 12, family: 'Inter' },
  },
  legend: {
    orientation: 'h',
    y: 1.12,
    x: 0,
    font: { color: '#9ca3af', size: 11 },
  },
  dragmode: 'zoom',
}

export default function PriceChart({ data, name }) {
  const { dates, open, high, low, close } = data

  // Show last 252 trading days by default (1 year)
  const visibleStart = dates.length > 252 ? dates[dates.length - 252] : dates[0]

  // Determine if overall trend is up
  const isUp = close[close.length - 1] >= close[Math.max(0, close.length - 30)]

  const traces = [
    // Candlestick chart
    {
      type: 'candlestick',
      x: dates,
      open,
      high,
      low,
      close,
      name: 'OHLC',
      increasing: { line: { color: '#10b981', width: 1 }, fillcolor: '#10b98180' },
      decreasing: { line: { color: '#f43f5e', width: 1 }, fillcolor: '#f43f5e80' },
      whiskerwidth: 0.5,
    },
    // 20-day SMA
    {
      type: 'scatter',
      mode: 'lines',
      x: dates,
      y: sma(close, 20),
      name: 'SMA 20',
      line: { color: '#f59e0b', width: 1.5, dash: 'dot' },
      hovertemplate: 'SMA 20: ₹%{y:.2f}<extra></extra>',
    },
    // 50-day SMA
    {
      type: 'scatter',
      mode: 'lines',
      x: dates,
      y: sma(close, 50),
      name: 'SMA 50',
      line: { color: '#8b5cf6', width: 1.5, dash: 'dot' },
      hovertemplate: 'SMA 50: ₹%{y:.2f}<extra></extra>',
    },
  ]

  const layout = {
    ...CHART_LAYOUT,
    title: {
      text: `${name} — Historical Price`,
      font: { color: '#e5e7eb', size: 14, family: 'Inter' },
      x: 0,
      xanchor: 'left',
    },
    xaxis: {
      ...CHART_LAYOUT.xaxis,
      range: [visibleStart, dates[dates.length - 1]],
      rangeselector: {
        buttons: [
          { count: 1, label: '1M', step: 'month', stepmode: 'backward' },
          { count: 3, label: '3M', step: 'month', stepmode: 'backward' },
          { count: 6, label: '6M', step: 'month', stepmode: 'backward' },
          { count: 1, label: '1Y', step: 'year', stepmode: 'backward' },
          { step: 'all', label: 'All' },
        ],
        bgcolor: '#151d2e',
        activecolor: '#3b82f620',
        bordercolor: 'rgba(255,255,255,0.05)',
        font: { color: '#9ca3af', size: 10 },
        x: 0,
        y: 1.15,
      },
    },
    height: 450,
  }

  return (
    <Plot
      data={traces}
      layout={layout}
      config={{
        displayModeBar: true,
        modeBarButtonsToRemove: ['autoScale2d', 'lasso2d', 'select2d'],
        displaylogo: false,
        responsive: true,
      }}
      useResizeHandler
      style={{ width: '100%', height: '450px' }}
    />
  )
}

function sma(data, period) {
  const result = new Array(data.length).fill(null)
  for (let i = period - 1; i < data.length; i++) {
    let sum = 0
    for (let j = i - period + 1; j <= i; j++) sum += data[j]
    result[i] = sum / period
  }
  return result
}

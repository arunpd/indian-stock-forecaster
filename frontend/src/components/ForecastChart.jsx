import React from 'react'
import Plot from 'react-plotly.js'

export default function ForecastChart({
  historicalDates,
  historicalPrices,
  forecastDates,
  forecastPrices,
  quantileBands,
  name,
}) {
  // Show last 60 historical days + forecast
  const tailSize = 60
  const histDates = historicalDates.slice(-tailSize)
  const histPrices = historicalPrices.slice(-tailSize)

  // Combine for seamless transition
  const transitionDate = histDates[histDates.length - 1]
  const transitionPrice = histPrices[histPrices.length - 1]
  const fDates = [transitionDate, ...forecastDates]

  const traces = []

  // Quantile bands (outer to inner for layered effect)
  const bandPairs = [
    { lower: 'q10', upper: 'q90', color: '59, 130, 246', opacity: 0.06, label: '10-90%' },
    { lower: 'q20', upper: 'q80', color: '59, 130, 246', opacity: 0.1, label: '20-80%' },
    { lower: 'q30', upper: 'q70', color: '59, 130, 246', opacity: 0.14, label: '30-70%' },
    { lower: 'q40', upper: 'q60', color: '6, 182, 212', opacity: 0.18, label: '40-60%' },
  ]

  if (quantileBands) {
    bandPairs.forEach(({ lower, upper, color, opacity, label }, idx) => {
      const lowerVals = quantileBands[lower]
      const upperVals = quantileBands[upper]
      if (!lowerVals || !upperVals) return

      // Upper bound
      traces.push({
        type: 'scatter',
        mode: 'lines',
        x: fDates,
        y: [transitionPrice, ...upperVals],
        line: { width: 0 },
        showlegend: false,
        hoverinfo: 'skip',
      })

      // Lower bound with fill
      traces.push({
        type: 'scatter',
        mode: 'lines',
        x: fDates,
        y: [transitionPrice, ...lowerVals],
        fill: 'tonexty',
        fillcolor: `rgba(${color}, ${opacity})`,
        line: { width: 0 },
        name: label,
        showlegend: idx === 0 || idx === 3,
        hoverinfo: 'skip',
      })
    })
  }

  // Historical prices
  traces.push({
    type: 'scatter',
    mode: 'lines',
    x: histDates,
    y: histPrices,
    name: 'Historical',
    line: { color: '#9ca3af', width: 2 },
    hovertemplate: '₹%{y:.2f}<extra>Historical</extra>',
  })

  // Median forecast line (q50)
  if (quantileBands?.q50) {
    traces.push({
      type: 'scatter',
      mode: 'lines',
      x: fDates,
      y: [transitionPrice, ...quantileBands.q50],
      name: 'Median (Q50)',
      line: { color: '#06b6d4', width: 2, dash: 'dash' },
      hovertemplate: '₹%{y:.2f}<extra>Median</extra>',
    })
  }

  // Point forecast
  traces.push({
    type: 'scatter',
    mode: 'lines',
    x: fDates,
    y: [transitionPrice, ...forecastPrices],
    name: 'Point Forecast',
    line: { color: '#3b82f6', width: 2.5 },
    hovertemplate: '₹%{y:.2f}<extra>Forecast</extra>',
  })

  // Vertical line at forecast start
  const allPrices = [...histPrices, ...forecastPrices]
  const yMin = Math.min(...allPrices) * 0.98
  const yMax = Math.max(...allPrices) * 1.02

  const layout = {
    paper_bgcolor: 'transparent',
    plot_bgcolor: 'transparent',
    margin: { l: 20, r: 60, t: 40, b: 40 },
    title: {
      text: 'Price Forecast with Uncertainty Bands',
      font: { color: '#e5e7eb', size: 14, family: 'Inter' },
      x: 0,
      xanchor: 'left',
    },
    xaxis: {
      gridcolor: 'rgba(255,255,255,0.03)',
      linecolor: 'rgba(255,255,255,0.05)',
      tickfont: { color: '#6b7280', size: 10, family: 'JetBrains Mono' },
      type: 'date',
    },
    yaxis: {
      gridcolor: 'rgba(255,255,255,0.03)',
      linecolor: 'rgba(255,255,255,0.05)',
      tickfont: { color: '#6b7280', size: 10, family: 'JetBrains Mono' },
      tickprefix: '\u20B9',
      side: 'right',
      range: [yMin, yMax],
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
    shapes: [
      {
        type: 'line',
        x0: transitionDate,
        x1: transitionDate,
        y0: yMin,
        y1: yMax,
        line: { color: 'rgba(255,255,255,0.1)', width: 1, dash: 'dot' },
      },
    ],
    annotations: [
      {
        x: transitionDate,
        y: yMax,
        text: 'Forecast Start',
        showarrow: false,
        font: { color: '#6b7280', size: 10 },
        xanchor: 'left',
        xshift: 8,
      },
    ],
    height: 420,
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
      style={{ width: '100%', height: '420px' }}
    />
  )
}

import React from 'react'
import Plot from 'react-plotly.js'

export default function VolumeChart({
  historicalDates,
  historicalVolumes,
  forecastDates,
  forecastVolumes,
}) {
  const tailSize = 60
  const histDates = historicalDates.slice(-tailSize)
  const histVols = historicalVolumes.slice(-tailSize)

  // Color historical bars by up/down
  const histColors = histVols.map((v, i) => {
    if (i === 0) return 'rgba(107, 114, 128, 0.4)'
    return v >= histVols[i - 1] ? 'rgba(16, 185, 129, 0.4)' : 'rgba(244, 63, 94, 0.4)'
  })

  const traces = [
    // Historical volume
    {
      type: 'bar',
      x: histDates,
      y: histVols,
      name: 'Historical Volume',
      marker: { color: histColors, line: { width: 0 } },
      hovertemplate: '%{y:,.0f}<extra>Volume</extra>',
    },
    // Forecast volume
    {
      type: 'bar',
      x: forecastDates,
      y: forecastVolumes,
      name: 'Forecast Volume',
      marker: {
        color: 'rgba(139, 92, 246, 0.4)',
        line: { color: 'rgba(139, 92, 246, 0.6)', width: 1 },
        pattern: { shape: '/', size: 6, solidity: 0.3 },
      },
      hovertemplate: '%{y:,.0f}<extra>Forecast</extra>',
    },
  ]

  const layout = {
    paper_bgcolor: 'transparent',
    plot_bgcolor: 'transparent',
    margin: { l: 20, r: 60, t: 40, b: 40 },
    title: {
      text: 'Volume Forecast',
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
      side: 'right',
    },
    bargap: 0.3,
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
        x0: historicalDates[historicalDates.length - 1],
        x1: historicalDates[historicalDates.length - 1],
        y0: 0,
        y1: Math.max(...histVols, ...forecastVolumes) * 1.1,
        line: { color: 'rgba(255,255,255,0.1)', width: 1, dash: 'dot' },
      },
    ],
    height: 250,
  }

  return (
    <Plot
      data={traces}
      layout={layout}
      config={{
        displayModeBar: false,
        responsive: true,
      }}
      useResizeHandler
      style={{ width: '100%', height: '250px' }}
    />
  )
}

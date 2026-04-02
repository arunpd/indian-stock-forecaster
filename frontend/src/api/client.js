const API_BASE = '/api'

async function fetchJSON(url, options = {}) {
  const res = await fetch(`${API_BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail || 'Request failed')
  }
  return res.json()
}

export async function getStocks(search = '') {
  const params = search ? `?search=${encodeURIComponent(search)}` : ''
  return fetchJSON(`/stocks${params}`)
}

export async function getStockHistory(symbol, period = '5y', interval = '1d') {
  return fetchJSON(`/stock?symbol=${encodeURIComponent(symbol)}&period=${period}&interval=${interval}`)
}

export async function getCovariates(symbol) {
  return fetchJSON(`/stock?symbol=${encodeURIComponent(symbol)}&covariates=true`)
}

export async function runForecast({ symbol, horizon, contextLength, useCovariates }) {
  return fetchJSON('/forecast', {
    method: 'POST',
    body: JSON.stringify({
      symbol,
      horizon,
      context_length: contextLength,
      use_covariates: useCovariates,
    }),
  })
}

export async function getMarketOverview() {
  return fetchJSON('/overview')
}

export async function getModelStatus() {
  return fetchJSON('/status')
}

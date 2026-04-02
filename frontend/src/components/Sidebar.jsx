import React, { useState, useEffect } from 'react'
import { Search, TrendingUp, BarChart3, ChevronLeft, ChevronRight, Layers, Building2, Cpu, Landmark, Fuel, Pill, Car, ShoppingBag, Radio } from 'lucide-react'
import { getStocks } from '../api/client'

const SECTOR_ICONS = {
  Benchmark: Layers,
  Banking: Landmark,
  Finance: Landmark,
  Technology: Cpu,
  Conglomerate: Building2,
  FMCG: ShoppingBag,
  Energy: Fuel,
  Pharma: Pill,
  Automobile: Car,
  Consumer: ShoppingBag,
  Telecom: Radio,
  Infrastructure: Building2,
  Metals: BarChart3,
}

export default function Sidebar({ open, onToggle, onSelectStock, selectedSymbol }) {
  const [stocks, setStocks] = useState([])
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState('all')

  useEffect(() => {
    getStocks().then((data) => setStocks(data.stocks)).catch(() => {})
  }, [])

  const filtered = stocks.filter((s) => {
    const matchSearch = !search ||
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.symbol.toLowerCase().includes(search.toLowerCase())
    const matchCategory = activeCategory === 'all' ||
      (activeCategory === 'index' && s.category === 'Index') ||
      (activeCategory === 'stock' && s.category === 'Stock')
    return matchSearch && matchCategory
  })

  // Group by sector
  const grouped = filtered.reduce((acc, stock) => {
    const sector = stock.sector
    if (!acc[sector]) acc[sector] = []
    acc[sector].push(stock)
    return acc
  }, {})

  if (!open) {
    return (
      <div className="fixed left-0 top-0 h-full w-16 bg-surface-900 border-r border-white/5 flex flex-col items-center py-4 z-50">
        <button
          onClick={onToggle}
          className="w-10 h-10 rounded-xl bg-accent-blue/10 flex items-center justify-center mb-6 hover:bg-accent-blue/20 transition-colors"
        >
          <TrendingUp className="w-5 h-5 text-accent-blue" />
        </button>
        <button
          onClick={onToggle}
          className="w-8 h-8 rounded-lg bg-surface-800 flex items-center justify-center hover:bg-surface-700 transition-colors"
        >
          <ChevronRight className="w-4 h-4 text-gray-400" />
        </button>
      </div>
    )
  }

  return (
    <div className="fixed left-0 top-0 h-full w-72 bg-surface-900 border-r border-white/5 flex flex-col z-50">
      {/* Logo */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-accent-blue to-accent-cyan flex items-center justify-center">
            <TrendingUp className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-base font-bold text-white tracking-tight">StockSeer</h1>
            <p className="text-[10px] text-gray-500 uppercase tracking-widest">TimesFM Forecaster</p>
          </div>
        </div>
        <button
          onClick={onToggle}
          className="w-7 h-7 rounded-lg bg-surface-800 flex items-center justify-center hover:bg-surface-700 transition-colors"
        >
          <ChevronLeft className="w-4 h-4 text-gray-400" />
        </button>
      </div>

      {/* Search */}
      <div className="px-4 py-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            type="text"
            placeholder="Search stocks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-surface-800 border border-white/5 rounded-xl text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-accent-blue/30 focus:ring-1 focus:ring-accent-blue/20 transition-all"
          />
        </div>
      </div>

      {/* Category filter */}
      <div className="px-4 pb-2 flex gap-1.5">
        {[
          { key: 'all', label: 'All' },
          { key: 'index', label: 'Indices' },
          { key: 'stock', label: 'Stocks' },
        ].map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setActiveCategory(key)}
            className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
              activeCategory === key
                ? 'bg-accent-blue/15 text-accent-blue border border-accent-blue/20'
                : 'text-gray-400 hover:text-gray-300 hover:bg-surface-800 border border-transparent'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Stock list */}
      <div className="flex-1 overflow-y-auto px-3 pb-4">
        {Object.entries(grouped).map(([sector, sectorStocks]) => {
          const Icon = SECTOR_ICONS[sector] || BarChart3
          return (
            <div key={sector} className="mb-3">
              <div className="flex items-center gap-2 px-2 py-1.5">
                <Icon className="w-3 h-3 text-gray-500" />
                <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">{sector}</span>
              </div>
              {sectorStocks.map((stock) => (
                <button
                  key={stock.symbol}
                  onClick={() => onSelectStock(stock)}
                  className={`w-full text-left px-3 py-2 rounded-xl mb-0.5 transition-all ${
                    selectedSymbol === stock.symbol
                      ? 'bg-accent-blue/10 border border-accent-blue/20'
                      : 'hover:bg-surface-800 border border-transparent'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-sm font-medium ${selectedSymbol === stock.symbol ? 'text-accent-blue' : 'text-gray-200'}`}>
                      {stock.name}
                    </span>
                  </div>
                  <span className="text-[10px] text-gray-500 font-mono">{stock.symbol.replace('.NS', '')}</span>
                </button>
              ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}

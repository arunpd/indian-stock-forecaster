import React from 'react'
import { Activity, Brain, Menu, ArrowUpRight, ArrowDownRight } from 'lucide-react'

export default function Header({ modelStatus, selectedStock, onToggleSidebar, sidebarOpen }) {
  return (
    <header className="h-16 border-b border-white/5 bg-surface-900/80 backdrop-blur-xl flex items-center justify-between px-6 shrink-0">
      <div className="flex items-center gap-4">
        {!sidebarOpen && (
          <button
            onClick={onToggleSidebar}
            className="w-8 h-8 rounded-lg bg-surface-800 flex items-center justify-center hover:bg-surface-700 transition-colors"
          >
            <Menu className="w-4 h-4 text-gray-400" />
          </button>
        )}

        {selectedStock ? (
          <div className="flex items-center gap-3 fade-in">
            <h2 className="text-lg font-semibold text-white">{selectedStock.name}</h2>
            <span className="text-xs font-mono text-gray-500 bg-surface-800 px-2 py-0.5 rounded-md">
              {selectedStock.symbol.replace('.NS', '')}
            </span>
            <span className="text-[10px] text-gray-500 bg-surface-800 px-2 py-0.5 rounded-md uppercase">
              {selectedStock.sector}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-accent-blue" />
            <h2 className="text-lg font-semibold text-white">Market Overview</h2>
          </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        {modelStatus && (
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium ${
            modelStatus.timesfm_available
              ? 'bg-accent-emerald/10 text-accent-emerald border border-accent-emerald/20'
              : 'bg-accent-amber/10 text-accent-amber border border-accent-amber/20'
          }`}>
            <Brain className="w-3.5 h-3.5" />
            {modelStatus.model_name}
          </div>
        )}
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-800 border border-white/5">
          <div className="w-1.5 h-1.5 rounded-full bg-accent-emerald animate-pulse" />
          <span className="text-[10px] text-gray-400 font-medium uppercase tracking-wider">Live</span>
        </div>
      </div>
    </header>
  )
}

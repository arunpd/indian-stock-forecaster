import React, { useState, useEffect, useCallback } from 'react'
import Sidebar from './components/Sidebar'
import Header from './components/Header'
import MarketOverview from './components/MarketOverview'
import StockDashboard from './components/StockDashboard'
import { getModelStatus } from './api/client'

export default function App() {
  const [selectedStock, setSelectedStock] = useState(null)
  const [modelStatus, setModelStatus] = useState(null)
  const [sidebarOpen, setSidebarOpen] = useState(true)

  useEffect(() => {
    getModelStatus().then(setModelStatus).catch(() => {})
  }, [])

  const handleSelectStock = useCallback((stock) => {
    setSelectedStock(stock)
  }, [])

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar
        open={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        onSelectStock={handleSelectStock}
        selectedSymbol={selectedStock?.symbol}
      />

      <main className={`flex-1 flex flex-col overflow-hidden transition-all duration-300 ${sidebarOpen ? 'ml-72' : 'ml-16'}`}>
        <Header
          modelStatus={modelStatus}
          selectedStock={selectedStock}
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
          sidebarOpen={sidebarOpen}
        />

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {selectedStock ? (
            <StockDashboard stock={selectedStock} />
          ) : (
            <MarketOverview onSelectStock={handleSelectStock} />
          )}
        </div>
      </main>
    </div>
  )
}

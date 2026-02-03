import { useState } from 'react'
import { TrendingUp, Search, ArrowUpDown, RefreshCw } from 'lucide-react'
import { useStockData } from '@/hooks/useStockData'
import { formatCurrency, formatCompactNumber, getChangeColorClass } from '@/lib/utils'

export default function StockScreener() {
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<'secid' | 'pr_close' | 'val_b' | 'val_s'>('val_b')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')

  const { data, isLoading, error, refetch } = useStockData()

  // Filter and sort stocks
  const filteredAndSortedStocks = data
    ?.filter((stock) => {
      const query = searchQuery.toLowerCase()
      return (
        stock.secid.toLowerCase().includes(query) ||
        stock.shortname?.toLowerCase().includes(query)
      )
    })
    .sort((a, b) => {
      const aVal = a[sortBy] || 0
      const bVal = b[sortBy] || 0
      return sortOrder === 'asc' ? Number(aVal) - Number(bVal) : Number(bVal) - Number(aVal)
    })

  const handleSort = (field: typeof sortBy) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(field)
      setSortOrder('desc')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold gradient-text flex items-center gap-3">
            <TrendingUp className="w-8 h-8 text-primary" />
            Скринер Акций
          </h1>
          <p className="text-foreground-muted mt-2">
            MOEX AlgoPack • Режим торгов TQBR
          </p>
        </div>

        <button
          onClick={() => refetch()}
          disabled={isLoading}
          className="flex items-center gap-2 px-4 py-2 glass rounded-lg border border-primary/30 hover:bg-primary/10 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          Обновить
        </button>
      </div>

      {/* Search & Filters */}
      <div className="glass rounded-xl p-4 border border-border/50">
        <div className="flex items-center gap-3">
          <Search className="w-5 h-5 text-foreground-muted" />
          <input
            type="text"
            placeholder="Поиск по тикеру или названию..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 bg-transparent border-none outline-none text-foreground placeholder:text-foreground-muted"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="text-xs text-foreground-muted hover:text-foreground"
            >
              Очистить
            </button>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      {data && data.length > 0 && (
        <div className="grid md:grid-cols-3 gap-6">
          <div className="glass rounded-xl p-6 border border-border/50">
            <h4 className="text-sm text-foreground-muted mb-2">Всего акций</h4>
            <p className="text-2xl font-bold text-primary">{data.length}</p>
          </div>

          <div className="glass rounded-xl p-6 border border-border/50">
            <h4 className="text-sm text-foreground-muted mb-2">Общий объем покупок</h4>
            <p className="text-2xl font-bold text-success">
              {formatCompactNumber(data.reduce((sum, s) => sum + (s.val_b || 0), 0))} ₽
            </p>
          </div>

          <div className="glass rounded-xl p-6 border border-border/50">
            <h4 className="text-sm text-foreground-muted mb-2">Общий объем продаж</h4>
            <p className="text-2xl font-bold text-destructive">
              {formatCompactNumber(data.reduce((sum, s) => sum + (s.val_s || 0), 0))} ₽
            </p>
          </div>
        </div>
      )}

      {/* Data Grid */}
      <div className="glass rounded-xl border border-border/50 overflow-hidden">
        {isLoading && (
          <div className="p-12 text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            <p className="mt-4 text-foreground-muted">Загрузка данных AlgoPack...</p>
          </div>
        )}

        {error && (
          <div className="p-12 text-center">
            <p className="text-destructive font-semibold">Ошибка загрузки данных</p>
            <p className="text-sm text-foreground-muted mt-2">
              {error instanceof Error ? error.message : 'Неизвестная ошибка'}
            </p>
            <button
              onClick={() => refetch()}
              className="mt-4 px-4 py-2 bg-primary/20 hover:bg-primary/30 rounded-lg transition-colors"
            >
              Попробовать снова
            </button>
          </div>
        )}

        {filteredAndSortedStocks && filteredAndSortedStocks.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/50">
                  <th className="data-cell text-left font-semibold">
                    <button
                      onClick={() => handleSort('secid')}
                      className="flex items-center gap-1 hover:text-primary transition-colors"
                    >
                      Тикер
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="data-cell text-left font-semibold">Название</th>
                  <th className="data-cell text-right font-semibold">
                    <button
                      onClick={() => handleSort('pr_close')}
                      className="flex items-center gap-1 hover:text-primary transition-colors ml-auto"
                    >
                      Цена
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="data-cell text-right font-semibold">
                    <button
                      onClick={() => handleSort('val_b')}
                      className="flex items-center gap-1 hover:text-success transition-colors ml-auto"
                    >
                      Покупки
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="data-cell text-right font-semibold">
                    <button
                      onClick={() => handleSort('val_s')}
                      className="flex items-center gap-1 hover:text-destructive transition-colors ml-auto"
                    >
                      Продажи
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="data-cell text-right font-semibold">Баланс</th>
                </tr>
              </thead>
              <tbody>
                {filteredAndSortedStocks.slice(0, 50).map((stock) => {
                  const balance = (stock.val_b || 0) - (stock.val_s || 0)
                  return (
                    <tr
                      key={stock.secid}
                      className="border-b border-border/20 hover:bg-muted/50 transition-colors"
                    >
                      <td className="data-cell text-primary font-semibold">
                        {stock.secid}
                      </td>
                      <td className="data-cell text-foreground-muted text-sm">
                        {stock.shortname || '-'}
                      </td>
                      <td className="data-cell text-right">
                        {stock.pr_close > 0 ? formatCurrency(stock.pr_close) : '-'}
                      </td>
                      <td className="data-cell text-right text-success">
                        {formatCompactNumber(stock.val_b || 0)}
                      </td>
                      <td className="data-cell text-right text-destructive">
                        {formatCompactNumber(stock.val_s || 0)}
                      </td>
                      <td className={`data-cell text-right font-semibold ${getChangeColorClass(balance)}`}>
                        {balance > 0 ? '+' : ''}{formatCompactNumber(balance)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {filteredAndSortedStocks && filteredAndSortedStocks.length === 0 && !isLoading && (
          <div className="p-12 text-center">
            <p className="text-foreground-muted">
              {searchQuery ? 'Ничего не найдено' : 'Нет данных'}
            </p>
          </div>
        )}
      </div>

      {/* Info Card */}
      <div className="glass rounded-xl p-6 border border-primary/20">
        <h3 className="text-lg font-semibold mb-2">📊 О данных</h3>
        <p className="text-sm text-foreground-muted mb-3">
          Данные предоставляются через MOEX AlgoPack API. Показывает статистику торгов
          за последний торговый день.
        </p>
        <ul className="space-y-2 text-sm text-foreground-muted">
          <li className="flex items-start gap-2">
            <span className="text-success font-bold">•</span>
            <span><strong className="text-success">Покупки</strong> — объем покупок в рублях</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-destructive font-bold">•</span>
            <span><strong className="text-destructive">Продажи</strong> — объем продаж в рублях</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-accent font-bold">•</span>
            <span><strong className="text-accent">Баланс</strong> — разница между покупками и продажами</span>
          </li>
        </ul>
      </div>
    </div>
  )
}

// --- Interfaces ---

export interface FutoiRecord {
  sess_id: number
  seqnum: number
  tradedate: string
  tradetime: string
  ticker: string
  clgroup: string
  pos: number
  pos_long: number
  pos_short: number
  pos_long_num: number
  pos_short_num: number
  systime: string
}

export interface SmartMoneyFlow {
  timestamp: string
  yur_long: number
  yur_short: number
  fiz_long: number
  fiz_short: number
  divergence: boolean
  price?: number
}

export interface StockAlgoStat {
  secid: string
  tradedate: string
  tradetime: string
  val_b: number // Buy Volume
  val_s: number // Sell Volume
  pr_open: number
  pr_high: number
  pr_low: number
  pr_close: number
  vol: number
}

// --- API Configuration ---

// CRITICAL: All requests go through Vite proxy to avoid CORS issues
const AUTH_TOKEN = import.meta.env.VITE_MOEX_AUTH_TOKEN
const IS_AUTHORIZED = !!AUTH_TOKEN

// Base URLs - Both proxied through Vite dev server to avoid CORS
const AUTHORIZED_BASE_URL = '/moex-api'  // Proxied to https://apim.moex.com (AlgoPack)
const PUBLIC_BASE_URL = '/api/moex'     // Proxied to https://iss.moex.com (Free API)

// Select correct proxy path based on auth status
const BASE_URL = IS_AUTHORIZED ? AUTHORIZED_BASE_URL : PUBLIC_BASE_URL

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
console.log('[MOEX Client] Initialization')
console.log(`[MOEX Client] Auth Token: ${IS_AUTHORIZED ? 'YES ✓' : 'NO ✗'}`)
console.log(`[MOEX Client] Base URL: ${BASE_URL} (proxied)`)
console.log(`[MOEX Client] Target API: ${IS_AUTHORIZED ? 'apim.moex.com (AlgoPack)' : 'iss.moex.com (Free)'}`)
if (IS_AUTHORIZED) {
  console.log(`[MOEX Client] Token Preview: ${AUTH_TOKEN.substring(0, 20)}...`)
}
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')

/**
 * Core Fetch Utility for MOEX API
 * 
 * Handles:
 * - Automatic proxy selection (/moex-api vs /api/moex)
 * - Authorization header injection (forwarded by proxy)
 * - Detailed debug logging
 * - Response validation
 * 
 * Note: All requests go through Vite proxy to avoid CORS issues
 */
async function fetchMoex(endpoint: string, params?: Record<string, any>): Promise<any> {
  // Build query string
  const queryParams = new URLSearchParams()
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        queryParams.append(key, String(value))
      }
    })
  }
  
  const queryString = queryParams.toString()
  const fullUrl = `${BASE_URL}${endpoint}${queryString ? `?${queryString}` : ''}`
  
  // Build headers
  const headers: HeadersInit = {
    'Accept': 'application/json',
    'Content-Type': 'application/json',
  }
  
  // Add Authorization header for authenticated requests
  if (IS_AUTHORIZED && AUTH_TOKEN) {
    headers['Authorization'] = `Bearer ${AUTH_TOKEN}`
  }
  
  // Log request
  console.log('┌─────────────────────────────────────────────')
  console.log('│ [MOEX API] REQUEST')
  console.log('├─────────────────────────────────────────────')
  console.log(`│ URL: ${fullUrl}`)
  console.log(`│ Auth: ${IS_AUTHORIZED ? '✓ Bearer Token' : '✗ None'}`)
  console.log(`│ Params:`, params || 'none')
  console.log('└─────────────────────────────────────────────')
  
  try {
    const response = await fetch(fullUrl, {
      method: 'GET',
      headers,
      mode: 'cors',
    })
    
    // Get raw response text for debugging
    const rawText = await response.text()
    
    // Log raw response
    console.log('┌─────────────────────────────────────────────')
    console.log('│ [MOEX API] RAW RESPONSE')
    console.log('├─────────────────────────────────────────────')
    console.log(`│ Status: ${response.status} ${response.statusText}`)
    console.log(`│ Size: ${rawText.length} bytes`)
    console.log(`│ Preview: ${rawText.substring(0, 200)}${rawText.length > 200 ? '...' : ''}`)
    console.log('└─────────────────────────────────────────────')
    
    // Update global debug state
    if (typeof window !== 'undefined') {
      ;(window as any).__MOEX_LAST_STATUS = response.status
      ;(window as any).__MOEX_LAST_URL = fullUrl
      ;(window as any).__MOEX_LAST_RESPONSE = rawText.substring(0, 1000)
    }
    
    // Check response status
    if (!response.ok) {
      const error = new Error(`HTTP ${response.status}: ${response.statusText}`)
      
      // Store error globally
      if (typeof window !== 'undefined') {
        ;(window as any).__MOEX_LAST_ERROR = rawText
      }
      
      // Special handling for auth errors
      if (response.status === 401 || response.status === 403) {
        console.error('┌─────────────────────────────────────────────')
        console.error('│ ⚠️  AUTHORIZATION FAILED')
        console.error('├─────────────────────────────────────────────')
        console.error('│ Your API token may be:')
        console.error('│ • Expired')
        console.error('│ • Invalid')
        console.error('│ • Missing required permissions')
        console.error('│')
        console.error('│ Check: .env.local → VITE_MOEX_AUTH_TOKEN')
        console.error('└─────────────────────────────────────────────')
      }
      
      throw error
    }
    
    // Parse JSON
    let data: any
    try {
      data = JSON.parse(rawText)
    } catch (parseError) {
      console.error('[MOEX API] Failed to parse JSON:', parseError)
      console.error('[MOEX API] Raw text:', rawText)
      throw new Error('Invalid JSON response from MOEX API')
    }
    
    // Clear error state
    if (typeof window !== 'undefined') {
      ;(window as any).__MOEX_LAST_ERROR = null
    }
    
    return data
  } catch (error) {
    console.error('┌─────────────────────────────────────────────')
    console.error('│ [MOEX API] ERROR')
    console.error('├─────────────────────────────────────────────')
    console.error('│', error)
    console.error('└─────────────────────────────────────────────')
    
    // Store error globally
    if (typeof window !== 'undefined') {
      ;(window as any).__MOEX_LAST_ERROR = error instanceof Error ? error.message : String(error)
    }
    
    throw error
  }
}

// --- Helper: Parse MOEX "columns/data" format ---
function transformIssResponse<T>(data: any, blockName: string): T[] {
  if (!data || !data[blockName]) {
    console.warn(`[MOEX Parser] Block "${blockName}" not found in response`)
    console.warn('[MOEX Parser] Available blocks:', Object.keys(data || {}))
    return []
  }
  
  const block = data[blockName]
  
  if (!block.columns || !block.data) {
    console.warn(`[MOEX Parser] Invalid block structure for "${blockName}"`)
    return []
  }
  
  const columns = block.columns as string[]
  const rows = block.data as any[][]
  
  console.log(`[MOEX Parser] Block "${blockName}": ${rows.length} rows, ${columns.length} columns`)

  return rows.map((row) => {
    const obj: any = {}
    columns.forEach((col, index) => {
      obj[col] = row[index]
    })
    return obj as T
  })
}

// --- Main Client ---

export const moexClient = {
  /**
   * Get Real-time Stock Data (Board TQBR)
   * 
   * Endpoint: /iss/engines/stock/markets/shares/boards/tqbr/securities.json
   * Board 'tqbr' is the main trading board for stocks
   */
  async getRealtimeStocks(limit: number = 100): Promise<any[]> {
    console.log('[MOEX] Fetching real-time stocks from TQBR board')
    
    try {
      const data = await fetchMoex('/iss/engines/stock/markets/shares/boards/tqbr/securities.json', {
        'iss.meta': 'off',
        limit,
      })
      
      // Parse securities block
      const securities = transformIssResponse<any>(data, 'securities')
      
      console.log(`[MOEX] ✅ Received ${securities.length} securities`)
      
      return securities
    } catch (error) {
      console.error('[MOEX] Failed to fetch real-time stocks:', error)
      throw error
    }
  },

  /**
   * Get AlgoPack Order Book Statistics
   * 
   * Endpoint: /iss/datashop/algopack/eq/obstats.json
   * This is the correct AlgoPack endpoint per documentation
   */
  async getOrderBookStats(date?: string, limit: number = 100): Promise<StockAlgoStat[]> {
    // Default to yesterday (most recent trading day)
    if (!date) {
      const d = new Date()
      d.setDate(d.getDate() - 1)
      date = d.toISOString().split('T')[0]
    }
    
    console.log(`[MOEX] Fetching AlgoPack Order Book Stats for ${date}`)
    
    try {
      const data = await fetchMoex('/iss/datashop/algopack/eq/obstats.json', {
        date,
        limit,
        'iss.meta': 'off',
      })
      
      // Try multiple possible block names
      let records = transformIssResponse<StockAlgoStat>(data, 'obstats')
      
      if (records.length === 0) {
        records = transformIssResponse<StockAlgoStat>(data, 'data')
      }
      
      if (records.length === 0) {
        console.warn('[MOEX] ⚠️ No order book stats returned')
        console.warn('[MOEX] This may indicate:')
        console.warn('  • Date has no trading data')
        console.warn('  • Endpoint requires different parameters')
        console.warn('  • AlgoPack subscription not active')
      }
      
      return records
    } catch (error) {
      console.error('[MOEX] Failed to fetch order book stats:', error)
      return [] // Don't crash UI
    }
  },

  /**
   * Get Stock Trading Stats (Alternative endpoint)
   * @param date - Trading date (YYYY-MM-DD), defaults to yesterday
   * @param limit - Number of records (default: 100)
   */
  async getStockAlgoStats(date?: string, limit: number = 100): Promise<StockAlgoStat[]> {
    // Default to yesterday (most recent trading day) if not provided
    if (!date) {
      const d = new Date()
      d.setDate(d.getDate() - 1)
      date = d.toISOString().split('T')[0]
    }

    console.log(`[MOEX] Fetching Stock Trading Stats for ${date}`)

    try {
      const data = await fetchMoex('/iss/datashop/algopack/eq/tradestats.json', {
        date,
        limit,
        'iss.meta': 'off',
      })

      // Try different block names
      let records = transformIssResponse<StockAlgoStat>(data, 'tradestats')
      
      if (records.length === 0) {
        records = transformIssResponse<StockAlgoStat>(data, 'data')
      }
      
      if (records.length === 0) {
        console.warn('[MOEX] ⚠️ No trading stats returned')
      }

      return records
    } catch (error) {
      console.error('[MOEX] Failed to fetch trading stats:', error)
      return [] // Don't crash UI
    }
  },

  /**
   * Get Futures Open Interest (AlgoPack)
   * @param ticker - Full contract ticker (e.g., 'SiH6', 'BRG6') or underlying asset code (e.g., 'Si', 'BR')
   * @param from - Start date (YYYY-MM-DD)
   * @param till - End date (YYYY-MM-DD)
   */
  async getFuturesOpenInterest(ticker: string, from?: string, till?: string): Promise<FutoiRecord[]> {
    // Default to last 14 days if not specified
    if (!from) {
      const d = new Date()
      d.setDate(d.getDate() - 14)
      from = d.toISOString().split('T')[0]
    }
    if (!till) {
      till = new Date().toISOString().split('T')[0]
    }
    
    // Normalize ticker: MOEX FUTOI endpoint requires underlying asset code, not full contract ticker
    // Examples: SiH6 -> Si, RIH6 -> RI, BRG6 -> BR, MXH6 -> MX
    const underlyingAsset = this.normalizeTickerForFutoi(ticker)
    
    console.log(`[MOEX] Fetching FUTOI for ${ticker} from ${from} to ${till}`)
    if (underlyingAsset !== ticker) {
      console.log(`[MOEX API] FUTOI: Normalized ticker ${ticker} -> ${underlyingAsset}`)
    }

    try {
      const data = await fetchMoex(`/iss/analyticalproducts/futoi/securities/${underlyingAsset}.json`, {
        from,
        till,
        'iss.meta': 'off',
      })

      const records = transformIssResponse<FutoiRecord>(data, 'futoi')
      
      if (records.length === 0) {
        console.warn(`[MOEX] ⚠️ No FUTOI records for ${underlyingAsset} (original: ${ticker})`)
        console.warn('[MOEX] Check:')
        console.warn('  • Underlying asset is valid (try: Si, RI, BR, GD, EU, MX)')
        console.warn('  • Date range includes trading days')
        console.warn('  • Contract is actively traded')
      }

      return records
    } catch (error) {
      console.error('[MOEX] Failed to fetch FUTOI:', error)
      throw error
    }
  },

  /**
   * Normalize futures ticker to underlying asset code
   * 
   * MOEX FUTOI endpoint requires the underlying asset code (e.g., "Si", "RI", "BR"),
   * not the full contract ticker (e.g., "SiH6", "RIH6", "BRG6")
   * 
   * @param ticker - Full contract ticker or underlying asset code
   * @returns Underlying asset code (2-3 characters)
   * 
   * @example
   * normalizeTickerForFutoi('SiH6') // 'Si'
   * normalizeTickerForFutoi('RIH6') // 'RI'
   * normalizeTickerForFutoi('BRG6') // 'BR'
   * normalizeTickerForFutoi('MXH6') // 'MX'
   * normalizeTickerForFutoi('Si')   // 'Si' (already normalized)
   */
  normalizeTickerForFutoi(ticker: string): string {
    // If already short (2-3 chars), assume it's already normalized
    if (ticker.length <= 3) {
      return ticker
    }
    
    // Known 3-letter underlying assets
    const threeLetter = ['MIX', 'RTS', 'GLD', 'EUR']
    for (const known of threeLetter) {
      if (ticker.toUpperCase().startsWith(known)) {
        return known
      }
    }
    
    // For 4-5 character tickers (e.g., SiH6, BRG6), extract first 2 characters
    // This handles: Si, RI, BR, GD, EU, etc.
    if (ticker.length >= 4) {
      return ticker.substring(0, 2).toUpperCase()
    }
    
    // Fallback: return as-is
    return ticker
  },

  /**
   * Process raw FUTOI data into Smart Money Flow (YUR vs FIZ)
   */
  getSmartMoneyFlow(records: FutoiRecord[]): SmartMoneyFlow[] {
    console.log(`[MOEX] Processing ${records.length} FUTOI records...`)

    // Group by timestamp
    const grouped = new Map<string, Partial<SmartMoneyFlow>>()

    records.forEach((r) => {
      const key = `${r.tradedate} ${r.tradetime}`
      
      if (!grouped.has(key)) {
        grouped.set(key, { timestamp: key, divergence: false })
      }
      
      const entry = grouped.get(key)!

      if (r.clgroup === 'YUR') {
        entry.yur_long = r.pos_long
        entry.yur_short = r.pos_short
      } else if (r.clgroup === 'FIZ') {
        entry.fiz_long = r.pos_long
        entry.fiz_short = r.pos_short
      }
    })

    // Convert to array and sort
    const result = Array.from(grouped.values())
      .map((item) => item as SmartMoneyFlow)
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
      .filter(item => item.yur_long !== undefined && item.fiz_long !== undefined)

    // Calculate Divergence
    result.forEach((item, index) => {
      if (index === 0) return
      const prev = result[index - 1]
      
      // Logic: Smart Money Buys (Long UP) AND Crowd Sells (Long DOWN)
      const smartMoneyBuying = item.yur_long > prev.yur_long
      const crowdSelling = item.fiz_long < prev.fiz_long
      
      if (smartMoneyBuying && crowdSelling) {
        item.divergence = true
      }
    })

    console.log(`[MOEX] ✅ Processed into ${result.length} Smart Money Flow entries`)
    return result
  },
}

// Helper Functions
export function formatMoexDate(date: Date): string {
  return date.toISOString().split('T')[0]
}

export function getDateRange(days: number): { from: string; till: string } {
  const till = new Date()
  const from = new Date()
  from.setDate(from.getDate() - days)

  return {
    from: formatMoexDate(from),
    till: formatMoexDate(till),
  }
}

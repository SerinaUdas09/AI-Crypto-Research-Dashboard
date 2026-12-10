import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';

export interface Asset {
  symbol: string;
  name: string;
  price: number;
  change_24h: number;
  change_24h_pct: number;
  volume_24h: number;
  market_cap: number;
  high_24h: number;
  low_24h: number;
  last_updated: string;
}

export interface OHLCVData {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface IndicatorData {
  rsi?: number[];
  macd?: { macd: number[]; signal: number[]; histogram: number[] };
  ema?: number[];
  sma?: number[];
  bollinger?: { upper: number[]; middle: number[]; lower: number[] };
  atr?: number[];
}

export interface BacktestResult {
  id: number;
  strategy: string;
  symbol: string;
  timeframe: string;
  start_date: string;
  end_date: string;
  initial_capital: number;
  final_equity: number;
  total_return: number;
  total_return_pct: number;
  sharpe_ratio: number;
  max_drawdown: number;
  max_drawdown_pct: number;
  win_rate: number;
  profit_factor: number;
  total_trades: number;
  winning_trades: number;
  losing_trades: number;
  avg_win: number;
  avg_loss: number;
  created_at: string;
}

export interface PaperAccount {
  id: number;
  name: string;
  initial_balance: number;
  current_balance: number;
  available_balance: number;
  total_equity: number;
  realized_pnl: number;
  unrealized_pnl: number;
  total_return_pct: number;
  created_at: string;
}

export interface PaperPosition {
  id: number;
  account_id: number;
  symbol: string;
  side: 'long' | 'short';
  quantity: number;
  entry_price: number;
  current_price: number;
  unrealized_pnl: number;
  realized_pnl: number;
  opened_at: string;
}

export interface PaperOrder {
  id: number;
  account_id: number;
  symbol: string;
  side: 'buy' | 'sell';
  type: 'market' | 'limit' | 'stop';
  quantity: number;
  price?: number;
  stop_price?: number;
  status: 'pending' | 'filled' | 'cancelled' | 'rejected';
  filled_price?: number;
  filled_quantity: number;
  fees: number;
  created_at: string;
  filled_at?: string;
}

export interface AIAnalysis {
  symbol: string;
  timeframe: string;
  signal: 'bullish' | 'bearish' | 'sideways';
  confidence: number;
  summary: string;
  indicators: {
    rsi: { value: number; signal: string };
    macd: { value: number; signal: string };
    ema: { value: number; signal: string };
    bollinger: { value: number; signal: string };
  };
  support_resistance: {
    support: number[];
    resistance: number[];
  };
  risk_assessment: {
    volatility: number;
    trend_strength: number;
    risk_level: 'low' | 'medium' | 'high';
  };
  generated_at: string;
}

export interface RiskMetrics {
  symbol: string;
  volatility_24h: number;
  volatility_7d: number;
  volatility_30d: number;
  var_95: number;
  var_99: number;
  max_drawdown: number;
  current_drawdown: number;
  sharpe_ratio: number;
  sortino_ratio: number;
  beta: number;
  correlation_btc: number;
  concentration_risk: number;
  liquidity_score: number;
}

interface DataContextType {
  // Market data
  assets: Asset[];
  selectedAsset: string;
  timeframe: string;
  ohlcvData: OHLCVData[];
  indicators: IndicatorData;
  loading: boolean;
  error: string | null;
  fetchAssets: () => Promise<void>;
  fetchOHLCV: (symbol: string, timeframe: string, limit?: number) => Promise<void>;
  fetchIndicators: (symbol: string, timeframe: string) => Promise<void>;
  setSelectedAsset: (symbol: string) => void;
  setTimeframe: (timeframe: string) => void;

  // Backtesting
  backtestResults: BacktestResult[];
  backtestLoading: boolean;
  runBacktest: (params: {
    strategy: string;
    symbol: string;
    timeframe: string;
    start_date: string;
    end_date: string;
    initial_capital: number;
    params: Record<string, any>;
  }) => Promise<void>;
  fetchBacktestResults: () => Promise<void>;

  // Paper trading
  paperAccounts: PaperAccount[];
  paperPositions: PaperPosition[];
  paperOrders: PaperOrder[];
  selectedAccount: number | null;
  paperLoading: boolean;
  createAccount: (name: string, initialBalance: number) => Promise<void>;
  fetchAccounts: () => Promise<void>;
  fetchPositions: (accountId: number) => Promise<void>;
  fetchOrders: (accountId: number) => Promise<void>;
  placeOrder: (order: {
    account_id: number;
    symbol: string;
    side: 'buy' | 'sell';
    type: 'market' | 'limit' | 'stop';
    quantity: number;
    price?: number;
    stop_price?: number;
  }) => Promise<void>;
  cancelOrder: (orderId: number) => Promise<void>;
  setSelectedAccount: (accountId: number | null) => void;

  // AI Assistant
  aiAnalysis: AIAnalysis | null;
  aiLoading: boolean;
  fetchAIAnalysis: (symbol: string, timeframe: string) => Promise<void>;

  // Risk Analysis
  riskMetrics: RiskMetrics | null;
  riskLoading: boolean;
  fetchRiskMetrics: (symbol: string) => Promise<void>;
}

const API_BASE = '/api';

const DataContext = createContext<DataContextType | undefined>(undefined);

export function DataProvider({ children }: { children: ReactNode }) {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [selectedAsset, setSelectedAsset] = useState('BTC');
  const [timeframe, setTimeframe] = useState('1h');
  const [ohlcvData, setOhlcvData] = useState<OHLCVData[]>([]);
  const [indicators, setIndicators] = useState<IndicatorData>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Backtesting
  const [backtestResults, setBacktestResults] = useState<BacktestResult[]>([]);
  const [backtestLoading, setBacktestLoading] = useState(false);

  // Paper trading
  const [paperAccounts, setPaperAccounts] = useState<PaperAccount[]>([]);
  const [paperPositions, setPaperPositions] = useState<PaperPosition[]>([]);
  const [paperOrders, setPaperOrders] = useState<PaperOrder[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<number | null>(null);
  const [paperLoading, setPaperLoading] = useState(false);

  // AI Assistant
  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysis | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Risk Analysis
  const [riskMetrics, setRiskMetrics] = useState<RiskMetrics | null>(null);
  const [riskLoading, setRiskLoading] = useState(false);

  const fetchAssets = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      // Fetch asset list
      const assetsResponse = await fetch(`${API_BASE}/market-data/assets`);
      if (!assetsResponse.ok) throw new Error('Failed to fetch assets');
      const assetsData = await assetsResponse.json();

      // Fetch prices for all assets
      const symbols = assetsData.map((a: any) => a.symbol).join(',');
      const pricesResponse = await fetch(`${API_BASE}/market-data/prices?symbols=${symbols}`);
      let pricesData: Record<string, any> = {};
      if (pricesResponse.ok) {
        const pricesResult = await pricesResponse.json();
        pricesData = pricesResult.data || {};
      }

      // Merge asset data with price data
      const mergedAssets = assetsData.map((asset: any) => {
        const priceData = pricesData[asset.symbol];
        if (priceData) {
          return {
            ...asset,
            price: priceData.price,
            change_24h: priceData.change_24h || 0,
            change_24h_pct: priceData.change_24h_pct || 0,
            volume_24h: priceData.volume_24h || 0,
            market_cap: priceData.price * 1000000, // approximate
            high_24h: priceData.high_24h || priceData.price * 1.02,
            low_24h: priceData.low_24h || priceData.price * 0.98,
            last_updated: priceData.last_updated || new Date().toISOString(),
          };
        }
        return asset;
      });

      setAssets(mergedAssets);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch assets');
      // Fallback to demo data
      setAssets([
        { symbol: 'BTC', name: 'Bitcoin', price: 67432.10, change_24h: 1234.56, change_24h_pct: 1.86, volume_24h: 28500000000, market_cap: 1320000000000, high_24h: 68200, low_24h: 65800, last_updated: new Date().toISOString() },
        { symbol: 'ETH', name: 'Ethereum', price: 3421.50, change_24h: -45.20, change_24h_pct: -1.30, volume_24h: 15200000000, market_cap: 412000000000, high_24h: 3500, low_24h: 3350, last_updated: new Date().toISOString() },
        { symbol: 'SOL', name: 'Solana', price: 142.30, change_24h: 3.45, change_24h_pct: 2.48, volume_24h: 2100000000, market_cap: 65000000000, high_24h: 145, low_24h: 138, last_updated: new Date().toISOString() },
        { symbol: 'BNB', name: 'BNB', price: 587.20, change_24h: 8.90, change_24h_pct: 1.54, volume_24h: 1200000000, market_cap: 89000000000, high_24h: 595, low_24h: 570, last_updated: new Date().toISOString() },
        { symbol: 'XRP', name: 'XRP', price: 0.5234, change_24h: 0.0123, change_24h_pct: 2.40, volume_24h: 850000000, market_cap: 28000000000, high_24h: 0.53, low_24h: 0.50, last_updated: new Date().toISOString() },
        { symbol: 'ADA', name: 'Cardano', price: 0.4567, change_24h: -0.0089, change_24h_pct: -1.91, volume_24h: 450000000, market_cap: 16000000000, high_24h: 0.47, low_24h: 0.44, last_updated: new Date().toISOString() },
        { symbol: 'DOGE', name: 'Dogecoin', price: 0.1234, change_24h: 0.0021, change_24h_pct: 1.73, volume_24h: 650000000, market_cap: 18000000000, high_24h: 0.125, low_24h: 0.12, last_updated: new Date().toISOString() },
        { symbol: 'AVAX', name: 'Avalanche', price: 28.45, change_24h: -0.32, change_24h_pct: -1.11, volume_24h: 320000000, market_cap: 11000000000, high_24h: 29.20, low_24h: 27.80, last_updated: new Date().toISOString() },
      ]);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchOHLCV = useCallback(async (symbol: string, tf: string, limit = 500) => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE}/market-data/ohlcv/${symbol}?timeframe=${tf}&limit=${limit}`);
      if (!response.ok) throw new Error('Failed to fetch OHLCV data');
      const data = await response.json();
      const parsedData = data.map((item: any) => ({
        ...item,
        timestamp: typeof item.timestamp === 'string' ? new Date(item.timestamp).getTime() : item.timestamp,
      }));
      setOhlcvData(parsedData);
      // Also fetch indicators
      await fetchIndicators(symbol, tf);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch OHLCV data');
      // Generate demo data
      const now = Date.now();
      const demoData: OHLCVData[] = [];
      let price = symbol === 'BTC' ? 67000 : symbol === 'ETH' ? 3400 : 100;
      for (let i = limit - 1; i >= 0; i--) {
        const change = (Math.random() - 0.5) * 0.02;
        price = price * (1 + change);
        const open = price;
        const high = price * (1 + Math.random() * 0.01);
        const low = price * (1 - Math.random() * 0.01);
        const close = low + Math.random() * (high - low);
        demoData.push({
          timestamp: now - i * 3600000,
          open,
          high,
          low,
          close,
          volume: Math.random() * 1000000000,
        });
      }
      setOhlcvData(demoData);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchIndicators = useCallback(async (symbol: string, tf: string) => {
    try {
      const response = await fetch(`${API_BASE}/technical/indicators/${symbol}?timeframe=${tf}`);
      if (!response.ok) throw new Error('Failed to fetch indicators');
      const data = await response.json();
      setIndicators(data);
    } catch (err) {
      console.error('Failed to fetch indicators:', err);
      setIndicators({});
    }
  }, []);

  const runBacktest = useCallback(async (params: {
    strategy: string;
    symbol: string;
    timeframe: string;
    start_date: string;
    end_date: string;
    initial_capital: number;
    params: Record<string, any>;
  }) => {
    try {
      setBacktestLoading(true);
      const response = await fetch(`${API_BASE}/backtesting/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      if (!response.ok) throw new Error('Failed to run backtest');
      const data = await response.json();
      setBacktestResults(prev => [data, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to run backtest');
    } finally {
      setBacktestLoading(false);
    }
  }, []);

  const fetchBacktestResults = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE}/backtesting/results`);
      if (!response.ok) throw new Error('Failed to fetch backtest results');
      const data = await response.json();
      setBacktestResults(data);
    } catch (err) {
      console.error('Failed to fetch backtest results:', err);
    }
  }, []);

  const fetchAccounts = useCallback(async () => {
    try {
      setPaperLoading(true);
      const response = await fetch(`${API_BASE}/paper-trading/accounts`);
      if (!response.ok) throw new Error('Failed to fetch accounts');
      const data = await response.json();
      setPaperAccounts(data);
      if (data.length > 0 && !selectedAccount) {
        setSelectedAccount(data[0].id);
      }
    } catch (err) {
      console.error('Failed to fetch accounts:', err);
    } finally {
      setPaperLoading(false);
    }
  }, [selectedAccount]);

  const createAccount = useCallback(async (name: string, initialBalance: number) => {
    try {
      const response = await fetch(`${API_BASE}/paper-trading/accounts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, initial_balance: initialBalance }),
      });
      if (!response.ok) throw new Error('Failed to create account');
      await fetchAccounts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create account');
    }
  }, [fetchAccounts]);

  const fetchPositions = useCallback(async (accountId: number) => {
    try {
      const response = await fetch(`${API_BASE}/paper-trading/accounts/${accountId}/positions`);
      if (!response.ok) throw new Error('Failed to fetch positions');
      const data = await response.json();
      setPaperPositions(data);
    } catch (err) {
      console.error('Failed to fetch positions:', err);
    }
  }, []);

  const fetchOrders = useCallback(async (accountId: number) => {
    try {
      const response = await fetch(`${API_BASE}/paper-trading/accounts/${accountId}/orders`);
      if (!response.ok) throw new Error('Failed to fetch orders');
      const data = await response.json();
      setPaperOrders(data);
    } catch (err) {
      console.error('Failed to fetch orders:', err);
    }
  }, []);

  const placeOrder = useCallback(async (order: {
    account_id: number;
    symbol: string;
    side: 'buy' | 'sell';
    type: 'market' | 'limit' | 'stop';
    quantity: number;
    price?: number;
    stop_price?: number;
  }) => {
    try {
      const response = await fetch(`${API_BASE}/paper-trading/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(order),
      });
      if (!response.ok) throw new Error('Failed to place order');
      await fetchOrders(order.account_id);
      await fetchPositions(order.account_id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to place order');
    }
  }, [fetchOrders, fetchPositions]);

  const cancelOrder = useCallback(async (orderId: number) => {
    try {
      const response = await fetch(`${API_BASE}/paper-trading/orders/${orderId}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to cancel order');
      if (selectedAccount) {
        await fetchOrders(selectedAccount);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to cancel order');
    }
  }, [selectedAccount, fetchOrders]);

  const fetchAIAnalysis = useCallback(async (symbol: string, tf: string) => {
    try {
      setAiLoading(true);
      const response = await fetch(`${API_BASE}/ai-assistant/analysis/${symbol}?timeframe=${tf}`);
      if (!response.ok) throw new Error('Failed to fetch AI analysis');
      const data = await response.json();

      // Transform backend response to frontend expected format
      const analysis = data.analysis;
      if (analysis) {
        // Determine overall signal from trend and signals
        const bullishCount = analysis.signals?.bullish?.length || 0;
        const bearishCount = analysis.signals?.bearish?.length || 0;
        let signal: 'bullish' | 'bearish' | 'sideways' = 'sideways';
        if (bullishCount > bearishCount) signal = 'bullish';
        else if (bearishCount > bullishCount) signal = 'bearish';

        // Calculate confidence based on signal strength
        const totalSignals = bullishCount + bearishCount + (analysis.signals?.neutral?.length || 0);
        const confidence = totalSignals > 0 ? Math.round(Math.max(bullishCount, bearishCount) / totalSignals * 100) : 50;

        // Build summary
        const summary = analysis.trend?.summary || analysis.methodology || 'Technical analysis based on SMA, EMA, RSI, MACD, Bollinger Bands';

        // Transform indicators
        const indicatorsSnapshot = analysis.indicators_snapshot || {};
        const indicators = {
          rsi: {
            value: indicatorsSnapshot.rsi_14 || 0,
            signal: rsiSignal(indicatorsSnapshot.rsi_14)
          },
          macd: {
            value: indicatorsSnapshot.macd || 0,
            signal: macdSignal(indicatorsSnapshot.macd, indicatorsSnapshot.macd_signal)
          },
          ema: {
            value: indicatorsSnapshot.ema_20 || 0,
            signal: emaSignal(indicatorsSnapshot.ema_20, data.current_price)
          },
          bollinger: {
            value: indicatorsSnapshot.bb_pct_b || 0,
            signal: bbSignal(indicatorsSnapshot.bb_pct_b)
          },
        };

        // Transform support/resistance
        const levels = analysis.key_levels || {};
        const support_resistance = {
          support: (levels.support || []).map((s: any) => s.level).filter((v: number) => v != null),
          resistance: (levels.resistance || []).map((r: any) => r.level).filter((v: number) => v != null),
        };

        // Transform risk assessment
        const riskFactors = analysis.risk_factors || [];
        const hasHighRisk = riskFactors.some((r: any) => r.severity === 'High');
        const hasMediumRisk = riskFactors.some((r: any) => r.severity === 'Medium');
        const risk_level = hasHighRisk ? 'high' : hasMediumRisk ? 'medium' : 'low';

        const volatility = indicatorsSnapshot.atr && data.current_price
          ? (indicatorsSnapshot.atr / data.current_price) * 100
          : 0;

        const risk_assessment = {
          volatility,
          trend_strength: Math.abs(analysis.trend?.score || 0) / 10,
          risk_level,
        };

        setAiAnalysis({
          symbol: data.symbol,
          timeframe: data.timeframe,
          signal,
          confidence,
          summary,
          indicators,
          support_resistance,
          risk_assessment,
          generated_at: data.timestamp || new Date().toISOString(),
        });
      } else {
        setAiAnalysis(null);
      }
    } catch (err) {
      console.error('Failed to fetch AI analysis:', err);
      setAiAnalysis(null);
    } finally {
      setAiLoading(false);
    }
  }, []);

function rsiSignal(rsi: number | undefined): string {
  if (rsi === undefined) return 'N/A';
  if (rsi > 70) return 'Overbought';
  if (rsi < 30) return 'Oversold';
  if (rsi > 50) return 'Bullish';
  return 'Bearish';
}

function macdSignal(macd: number | undefined, signal: number | undefined): string {
  if (macd === undefined || signal === undefined) return 'N/A';
  return macd > signal ? 'Bullish' : 'Bearish';
}

function emaSignal(ema: number | undefined, price: number | undefined): string {
  if (ema === undefined || price === undefined) return 'N/A';
  return price > ema ? 'Bullish' : 'Bearish';
}

function bbSignal(pctB: number | undefined): string {
  if (pctB === undefined) return 'N/A';
  if (pctB > 0.8) return 'Upper Band';
  if (pctB < 0.2) return 'Lower Band';
  return 'Neutral';
}

  const fetchRiskMetrics = useCallback(async (symbol: string) => {
    try {
      setRiskLoading(true);
      const response = await fetch(`${API_BASE}/risk/metrics/${symbol}`);
      if (!response.ok) throw new Error('Failed to fetch risk metrics');
      const data = await response.json();
      setRiskMetrics(data);
    } catch (err) {
      console.error('Failed to fetch risk metrics:', err);
      setRiskMetrics(null);
    } finally {
      setRiskLoading(false);
    }
  }, []);

  // Load initial data
  useEffect(() => {
    fetchAssets();
  }, [fetchAssets]);

  useEffect(() => {
    if (selectedAsset) {
      fetchOHLCV(selectedAsset, timeframe);
    }
  }, [selectedAsset, timeframe, fetchOHLCV]);

  useEffect(() => {
    fetchBacktestResults();
  }, [fetchBacktestResults]);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  useEffect(() => {
    if (selectedAccount) {
      fetchPositions(selectedAccount);
      fetchOrders(selectedAccount);
    }
  }, [selectedAccount, fetchPositions, fetchOrders]);

  useEffect(() => {
    if (selectedAsset) {
      fetchAIAnalysis(selectedAsset, timeframe);
      fetchRiskMetrics(selectedAsset);
    }
  }, [selectedAsset, timeframe, fetchAIAnalysis, fetchRiskMetrics]);

  return (
    <DataContext.Provider value={{
      assets,
      selectedAsset,
      timeframe,
      ohlcvData,
      indicators,
      loading,
      error,
      fetchAssets,
      fetchOHLCV,
      fetchIndicators,
      setSelectedAsset,
      setTimeframe,
      backtestResults,
      backtestLoading,
      runBacktest,
      fetchBacktestResults,
      paperAccounts,
      paperPositions,
      paperOrders,
      selectedAccount,
      paperLoading,
      createAccount,
      fetchAccounts,
      fetchPositions,
      fetchOrders,
      placeOrder,
      cancelOrder,
      setSelectedAccount,
      aiAnalysis,
      aiLoading,
      fetchAIAnalysis,
      riskMetrics,
      riskLoading,
      fetchRiskMetrics,
    }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
}



export interface StockQuote {
  symbol: string
  name: string
  price: number
  change: number
  changePercent: number
  high: number
  low: number
  volume: string
  history: number[]
}

export const POPULAR_SYMBOLS = [
  { symbol: 'NIFTY 50', tvSymbol: 'NSE:NIFTY', name: 'Nifty 50 Index' },
  { symbol: 'SENSEX', tvSymbol: 'BSE:SENSEX', name: 'BSE Sensex Index' },
  { symbol: 'RELIANCE', tvSymbol: 'NSE:RELIANCE', name: 'Reliance Industries' },
  { symbol: 'TCS', tvSymbol: 'NSE:TCS', name: 'Tata Consultancy Services' },
  { symbol: 'NVDA', tvSymbol: 'NASDAQ:NVDA', name: 'NVIDIA Corporation' },
  { symbol: 'AAPL', tvSymbol: 'NASDAQ:AAPL', name: 'Apple Inc.' },
  { symbol: 'SPY', tvSymbol: 'AMEX:SPY', name: 'S&P 500 ETF' },
  { symbol: 'QQQ', tvSymbol: 'NASDAQ:QQQ', name: 'Invesco QQQ (Nasdaq 100)' },
  { symbol: 'BTC', tvSymbol: 'BINANCE:BTCUSDT', name: 'Bitcoin / USDT' },
  { symbol: 'GOLD', tvSymbol: 'TVC:GOLD', name: 'Spot Gold' },
]

export const POPULAR_WATCHLIST_PRESETS = [
  {
    group: 'Indian Markets (NSE / BSE)',
    items: [
      { label: 'Kotak Bank', symbol: 'NSE:KOTAKBANK' },
      { label: 'Nifty 50', symbol: 'NSE:NIFTY' },
      { label: 'Sensex', symbol: 'BSE:SENSEX' },
      { label: 'Reliance', symbol: 'NSE:RELIANCE' },
      { label: 'TCS', symbol: 'NSE:TCS' },
      { label: 'HDFC Bank', symbol: 'NSE:HDFCBANK' },
      { label: 'Infosys', symbol: 'NSE:INFY' },
      { label: 'Tata Motors', symbol: 'NSE:TATAMOTORS' },
      { label: 'ICICI Bank', symbol: 'NSE:ICICIBANK' },
    ],
  },
  {
    group: 'US Markets & Tech',
    items: [
      { label: 'S&P 500 Index', symbol: 'INDEXSP:.INX' },
      { label: 'S&P 500 (SPY ETF)', symbol: 'AMEX:SPY' },
      { label: 'Nasdaq 100 (QQQ)', symbol: 'NASDAQ:QQQ' },
      { label: 'Nvidia (NVDA)', symbol: 'NASDAQ:NVDA' },
      { label: 'Apple (AAPL)', symbol: 'NASDAQ:AAPL' },
      { label: 'Microsoft (MSFT)', symbol: 'NASDAQ:MSFT' },
      { label: 'Tesla (TSLA)', symbol: 'NASDAQ:TSLA' },
      { label: 'Amazon (AMZN)', symbol: 'NASDAQ:AMZN' },
      { label: 'Alphabet (GOOGL)', symbol: 'NASDAQ:GOOGL' },
    ],
  },
  {
    group: 'Japan & Global (TSE / Tokyo)',
    items: [
      { label: 'Toyota Motor', symbol: 'TSE:7203.T' },
      { label: 'Sony Group', symbol: 'TSE:6758.T' },
      { label: 'Nintendo', symbol: 'TSE:7974.T' },
      { label: 'SoftBank Group', symbol: 'TSE:9984.T' },
      { label: 'Nikkei 225', symbol: 'INDEXNIKKEI:NI225' },
    ],
  },
  {
    group: 'Crypto & Commodities',
    items: [
      { label: 'Bitcoin (BTC)', symbol: 'BINANCE:BTCUSDT' },
      { label: 'Ethereum (ETH)', symbol: 'BINANCE:ETHUSDT' },
      { label: 'Solana (SOL)', symbol: 'BINANCE:SOLUSDT' },
      { label: 'Spot Gold', symbol: 'TVC:GOLD' },
      { label: 'USD / INR', symbol: 'FX_IDC:USDINR' },
      { label: 'Silver Futures', symbol: 'COMEX:SI1!' },
    ],
  },
]

export const DEFAULT_WATCHLIST_SYMBOLS = [
  'NSE:KOTAKBANK',
  'NSE:RELIANCE',
  'NSE:NIFTY',
  'BSE:SENSEX',
  'NASDAQ:NVDA',
  'BINANCE:BTCUSDT',
]

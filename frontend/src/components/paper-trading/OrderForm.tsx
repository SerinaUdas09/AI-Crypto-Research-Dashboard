import { useState } from 'react';
import { useData } from '../../contexts/DataContext';

interface OrderFormProps {
  accountId: number;
  onClose: () => void;
  onSubmit: (order: {
    account_id: number;
    symbol: string;
    side: 'buy' | 'sell';
    type: 'market' | 'limit' | 'stop';
    quantity: number;
    price?: number;
    stop_price?: number;
  }) => Promise<void>;
  editingOrder?: { symbol: string; side: 'buy' | 'sell' } | null;
}

export function OrderForm({ accountId, onClose, onSubmit, editingOrder }: OrderFormProps) {
  const { assets: marketAssets } = useData();
  const [symbol, setSymbol] = useState(editingOrder?.symbol || 'BTC');
  const [side, setSide] = useState<'buy' | 'sell'>(editingOrder?.side || 'buy');
  const [type, setType] = useState<'market' | 'limit' | 'stop'>('market');
  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState('');
  const [stopPrice, setStopPrice] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedAsset = marketAssets.find(a => a.symbol === symbol);
  const availableBalance = 10000; // Would come from account data

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const qty = parseFloat(quantity);
    if (isNaN(qty) || qty <= 0) {
      setError('Please enter a valid quantity');
      return;
    }

    if (type === 'limit' && (!price || parseFloat(price) <= 0)) {
      setError('Please enter a valid limit price');
      return;
    }

    if (type === 'stop' && (!stopPrice || parseFloat(stopPrice) <= 0)) {
      setError('Please enter a valid stop price');
      return;
    }

    setLoading(true);
    try {
      await onSubmit({
        account_id: accountId,
        symbol,
        side,
        type,
        quantity: qty,
        price: type === 'limit' ? parseFloat(price) : undefined,
        stop_price: type === 'stop' ? parseFloat(stopPrice) : undefined,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to place order');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickQty = (pct: number) => {
    if (selectedAsset && availableBalance > 0) {
      const qty = (availableBalance * pct) / selectedAsset.price;
      setQuantity(qty.toFixed(6));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="order-form-title">
      <div className="bg-terminal-panel border border-terminal-border rounded-xl w-full max-w-md max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="panel-header">
          <h2 id="order-form-title" className="panel-title">{editingOrder ? 'Edit' : 'Place'} Order</h2>
          <button onClick={onClose} className="p-1 rounded hover:bg-terminal-border" aria-label="Close">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {error && (
            <div className="panel border-terminal-red/50 bg-terminal-red/10 p-3 text-terminal-red text-sm rounded">
              {error}
            </div>
          )}

          {/* Symbol */}
          <div>
            <label htmlFor="order-symbol" className="label">Symbol</label>
            <select
              id="order-symbol"
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
              className="select"
            >
              {marketAssets.map(a => (
                <option key={a.symbol} value={a.symbol}>{a.symbol} - {a.name}</option>
              ))}
            </select>
          </div>

          {/* Side */}
          <div>
            <label className="label">Side</label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSide('buy')}
                className={`flex-1 py-2 rounded-lg font-medium transition-colors ${
                  side === 'buy' ? 'bg-terminal-green text-white' : 'bg-terminal-border text-terminal-textMuted hover:bg-terminal-green/20 hover:text-terminal-green'
                }`}
              >
                Buy
              </button>
              <button
                type="button"
                onClick={() => setSide('sell')}
                className={`flex-1 py-2 rounded-lg font-medium transition-colors ${
                  side === 'sell' ? 'bg-terminal-red text-white' : 'bg-terminal-border text-terminal-textMuted hover:bg-terminal-red/20 hover:text-terminal-red'
                }`}
              >
                Sell
              </button>
            </div>
          </div>

          {/* Order Type */}
          <div>
            <label htmlFor="order-type" className="label">Order Type</label>
            <select
              id="order-type"
              value={type}
              onChange={(e) => setType(e.target.value as 'market' | 'limit' | 'stop')}
              className="select"
            >
              <option value="market">Market</option>
              <option value="limit">Limit</option>
              <option value="stop">Stop</option>
            </select>
            <p className="text-xs text-terminal-textMuted mt-1">
              {type === 'market' && 'Executed immediately at best available price'}
              {type === 'limit' && 'Executed at specified price or better'}
              {type === 'stop' && 'Triggered when price reaches stop level'}
            </p>
          </div>

          {/* Price Inputs */}
          {(type === 'limit' || type === 'stop') && (
            <div>
              <label htmlFor={type === 'limit' ? 'limit-price' : 'stop-price'} className="label">
                {type === 'limit' ? 'Limit Price' : 'Stop Price'} (USDT)
              </label>
              <input
                id={type === 'limit' ? 'limit-price' : 'stop-price'}
                type="number"
                value={type === 'limit' ? price : stopPrice}
                onChange={(e) => { if (type === 'limit') setPrice(e.target.value); else setStopPrice(e.target.value); }}
                className="input"
                step="0.01"
                min="0"
                placeholder={selectedAsset ? selectedAsset.price.toFixed(2) : 'Enter price'}
              />
              {selectedAsset && (
                <p className="text-xs text-terminal-textMuted mt-1">
                  Current: ${selectedAsset.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </p>
              )}
            </div>
          )}

          {/* Quantity */}
          <div>
            <label htmlFor="order-qty" className="label flex items-center justify-between">
              Quantity ({symbol})
              {selectedAsset && (
                <span className="text-xs text-terminal-textMuted font-normal">
                  ≈ ${(parseFloat(quantity) * selectedAsset.price).toFixed(2)}
                </span>
              )}
            </label>
            <input
              id="order-qty"
              type="number"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="input"
              step="0.000001"
              min="0"
              placeholder="Enter quantity"
            />
            <div className="flex gap-2 mt-2">
              {[25, 50, 75, 100].map(pct => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => handleQuickQty(pct / 100)}
                  className="btn-secondary text-xs flex-1 py-1"
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>

          {/* Estimated Cost */}
          {selectedAsset && quantity && (
            <div className="panel bg-terminal-bg/50 p-3 text-sm">
              <div className="flex justify-between">
                <span className="text-terminal-textMuted">Estimated Cost</span>
                <span className="font-mono text-terminal-text">
                  ${(parseFloat(quantity) * selectedAsset.price).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-terminal-textMuted">Est. Fee (0.1%)</span>
                <span className="font-mono text-terminal-textMuted">
                  ${(parseFloat(quantity) * selectedAsset.price * 0.001).toFixed(4)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-terminal-textMuted">Est. Slippage (0.05%)</span>
                <span className="font-mono text-terminal-textMuted">
                  ${(parseFloat(quantity) * selectedAsset.price * 0.0005).toFixed(4)}
                </span>
              </div>
              <div className="flex justify-between border-t border-terminal-border/50 pt-2 mt-2">
                <span className="text-terminal-textMuted">Total Est.</span>
                <span className="font-mono font-semibold text-terminal-text">
                  ${(parseFloat(quantity) * selectedAsset.price * 1.0015).toFixed(2)}
                </span>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2 pt-4 border-t border-terminal-border">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary flex-1"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`btn-primary flex-1 ${side === 'sell' ? 'bg-terminal-red hover:bg-red-600' : ''}`}
              disabled={loading}
            >
              {loading ? 'Placing...' : `${side.charAt(0).toUpperCase() + side.slice(1)} ${type.charAt(0).toUpperCase() + type.slice(1)}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}




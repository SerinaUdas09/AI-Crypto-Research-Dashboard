import { useState, useEffect } from 'react';
import { useData } from '../contexts/DataContext';
import { PositionsTable } from '../components/paper-trading/PositionsTable';
import { OrdersTable } from '../components/paper-trading/OrdersTable';
import { OrderForm } from '../components/paper-trading/OrderForm';

export function PaperTrading() {
  const {
    paperAccounts,
    paperPositions,
    paperOrders,
    selectedAccount,
    createAccount,
    fetchAccounts,
    fetchPositions,
    fetchOrders,
    placeOrder,
    cancelOrder,
    setSelectedAccount,
  } = useData();

  const [showCreateAccount, setShowCreateAccount] = useState(false);
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [editingOrder, setEditingOrder] = useState<{ symbol: string; side: 'buy' | 'sell' } | null>(null);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  useEffect(() => {
    if (selectedAccount) {
      fetchPositions(selectedAccount);
      fetchOrders(selectedAccount);
    }
  }, [selectedAccount, fetchPositions, fetchOrders]);

  const selectedAccountData = paperAccounts.find(a => a.id === selectedAccount);

  const handleCreateAccount = async (name: string, balance: number) => {
    await createAccount(name, balance);
    setShowCreateAccount(false);
  };

  const handlePlaceOrder = async (order: {
    account_id: number;
    symbol: string;
    side: 'buy' | 'sell';
    type: 'market' | 'limit' | 'stop';
    quantity: number;
    price?: number;
    stop_price?: number;
  }) => {
    await placeOrder(order);
    setShowOrderForm(false);
    setEditingOrder(null);
  };

  const handleCancelOrder = async (orderId: number) => {
    await cancelOrder(orderId);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-terminal-text">Paper Trading</h1>
          <p className="text-terminal-textMuted text-sm mt-1">Simulate trading with virtual $10K balance, realistic fees & slippage</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowOrderForm(true)}
            className="btn-primary"
            disabled={!selectedAccount}
          >
            + New Order
          </button>
          <button
            onClick={() => setShowCreateAccount(true)}
            className="btn-secondary"
          >
            + New Account
          </button>
        </div>
      </div>

      {/* Create Account Modal */}
      {showCreateAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setShowCreateAccount(false)} role="dialog" aria-modal="true">
          <div className="bg-terminal-panel border border-terminal-border rounded-xl w-full max-w-md" onClick={e => e.stopPropagation()}>
            <div className="panel-header">
              <h2 className="panel-title">Create Paper Account</h2>
              <button onClick={() => setShowCreateAccount(false)} className="p-1 rounded hover:bg-terminal-border" aria-label="Close">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <form onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); handleCreateAccount(fd.get('name') as string, Number(fd.get('balance'))); }} className="p-4 space-y-4">
              <div>
                <label htmlFor="account-name" className="label">Account Name</label>
                <input id="account-name" name="name" type="text" className="input" placeholder="My Trading Account" defaultValue="Paper Trading Account" required />
              </div>
              <div>
                <label htmlFor="account-balance" className="label">Initial Balance (USDT)</label>
                <input id="account-balance" name="balance" type="number" className="input" defaultValue="10000" min="100" step="100" required />
              </div>
              <div className="flex gap-2 pt-4 border-t border-terminal-border">
                <button type="button" onClick={() => setShowCreateAccount(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" className="btn-primary flex-1">Create Account</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Order Form Modal */}
      {showOrderForm && (
        <OrderForm
          accountId={selectedAccount!}
          onClose={() => { setShowOrderForm(false); setEditingOrder(null); }}
          onSubmit={handlePlaceOrder}
          editingOrder={editingOrder}
        />
      )}

      {/* Account Selector & Summary */}
      <div className="panel overflow-hidden">
        <div className="panel-header">
          <h2 className="panel-title">Accounts</h2>
        </div>
        <div className="p-4">
          {paperAccounts.length === 0 ? (
            <div className="text-center py-8 text-terminal-textMuted">
              <p className="text-lg">No paper trading accounts yet</p>
              <p className="text-sm mt-2">Click "New Account" to create one with a virtual balance</p>
            </div>
          ) : (
            <>
              <div className="mb-6">
                <label htmlFor="account-select" className="label mb-2 block">Select Account</label>
                <select
                  id="account-select"
                  value={selectedAccount || ''}
                  onChange={(e) => setSelectedAccount(e.target.value ? Number(e.target.value) : null)}
                  className="select w-auto"
                >
                  {paperAccounts.map(acc => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} (${acc.equity.toLocaleString(undefined, { minimumFractionDigits: 2 })})
                    </option>
                  ))}
                </select>
              </div>
              {selectedAccountData && (
                <div className="panel p-4">
                  <h3 className="text-sm font-medium text-terminal-text mb-2">Account Summary</h3>
                  <p className="text-terminal-textMuted">Account: {selectedAccountData.name}</p>
                  <p className="font-mono text-terminal-text">Balance: ${selectedAccountData.equity.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Positions & Orders */}
      {selectedAccount && (
        <div className="grid lg:grid-cols-2 gap-6">
          <PositionsTable
            positions={paperPositions}
            onPlaceOrder={(symbol, side) => {
              setEditingOrder({ symbol, side });
              setShowOrderForm(true);
            }}
          />
          <OrdersTable
            orders={paperOrders}
            onCancel={handleCancelOrder}
          />
        </div>
      )}
    </div>
  );
}




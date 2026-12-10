import { PaperOrder } from '../../contexts/DataContext';

interface OrdersTableProps {
  orders: PaperOrder[];
  onCancel: (orderId: number) => void;
}

export function OrdersTable({ orders, onCancel }: OrdersTableProps) {
  const pendingOrders = orders.filter(o => o.status === 'pending');
  const filledOrders = orders.filter(o => o.status === 'filled').slice(0, 20);

  const getStatusBadge = (status: PaperOrder['status']) => {
    switch (status) {
      case 'filled': return 'badge-green';
      case 'pending': return 'badge-yellow';
      case 'cancelled': return 'badge-blue';
      case 'rejected': return 'badge-red';
    }
  };

  const getSideBadge = (side: PaperOrder['side']) => {
    return side === 'buy' ? 'badge-green' : 'badge-red';
  };

  return (
    <div className="panel h-full flex flex-col">
      <div className="panel-header">
        <h2 className="panel-title">Orders ({orders.length})</h2>
      </div>
      <div className="table-container flex-1 overflow-y-auto">
        {pendingOrders.length > 0 && (
          <>
            <thead>
              <tr>
                <th scope="col" className="bg-terminal-bg/50">Symbol</th>
                <th scope="col" className="bg-terminal-bg/50">Side</th>
                <th scope="col" className="bg-terminal-bg/50">Type</th>
                <th scope="col" className="text-right bg-terminal-bg/50">Qty</th>
                <th scope="col" className="text-right bg-terminal-bg/50">Price</th>
                <th scope="col" className="bg-terminal-bg/50">Status</th>
                <th scope="col" className="text-right bg-terminal-bg/50">Actions</th>
              </tr>
            </thead>
            <tbody>
              {pendingOrders.map(order => (
                <tr key={order.id} className="bg-terminal-yellow/5">
                  <td className="font-mono font-medium text-terminal-text">{order.symbol}</td>
                  <td><span className={`badge ${getSideBadge(order.side)}`}>{order.side.toUpperCase()}</span></td>
                  <td className="text-terminal-textMuted text-sm">{order.type.toUpperCase()}</td>
                  <td className="text-right font-mono tabular-nums">{order.quantity.toFixed(6)}</td>
                  <td className="text-right font-mono tabular-nums">
                    {order.type === 'market' ? 'Market' : order.price ? `$${order.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}` : order.stop_price ? `Stop: $${order.stop_price.toLocaleString(undefined, { minimumFractionDigits: 2 })}` : '—'}
                  </td>
                  <td><span className={`badge ${getStatusBadge(order.status)}`}>{order.status.toUpperCase()}</span></td>
                  <td className="text-right">
                    <button
                      onClick={() => onCancel(order.id)}
                      className="btn-danger text-xs px-2 py-1"
                      title="Cancel order"
                    >
                      Cancel
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </>
        )}

        {filledOrders.length > 0 && (
          <>
            <thead>
              <tr>
                <th scope="col" className="bg-terminal-bg/50">Symbol</th>
                <th scope="col" className="bg-terminal-bg/50">Side</th>
                <th scope="col" className="bg-terminal-bg/50">Type</th>
                <th scope="col" className="text-right bg-terminal-bg/50">Qty</th>
                <th scope="col" className="text-right bg-terminal-bg/50">Filled Price</th>
                <th scope="col" className="text-right bg-terminal-bg/50">Fees</th>
                <th scope="col" className="bg-terminal-bg/50">Status</th>
                <th scope="col" className="bg-terminal-bg/50">Time</th>
              </tr>
            </thead>
            <tbody>
              {filledOrders.map(order => (
                <tr key={order.id}>
                  <td className="font-mono font-medium text-terminal-text">{order.symbol}</td>
                  <td><span className={`badge ${getSideBadge(order.side)}`}>{order.side.toUpperCase()}</span></td>
                  <td className="text-terminal-textMuted text-sm">{order.type.toUpperCase()}</td>
                  <td className="text-right font-mono tabular-nums">{order.filled_quantity.toFixed(6)}</td>
                  <td className="text-right font-mono tabular-nums">
                    ${order.filled_price?.toLocaleString(undefined, { minimumFractionDigits: 2 }) || '—'}
                  </td>
                  <td className="text-right font-mono tabular-nums text-terminal-textMuted">
                    ${order.fees.toFixed(4)}
                  </td>
                  <td><span className={`badge ${getStatusBadge(order.status)}`}>{order.status.toUpperCase()}</span></td>
                  <td className="text-terminal-textMuted text-sm">
                    {order.filled_at ? new Date(order.filled_at).toLocaleTimeString() : new Date(order.created_at).toLocaleTimeString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </>
        )}

        {orders.length === 0 && (
          <div className="h-64 flex items-center justify-center text-terminal-textMuted">
            <p>No orders yet. Place your first order using the "New Order" button.</p>
          </div>
        )}
      </div>
    </div>
  );
}



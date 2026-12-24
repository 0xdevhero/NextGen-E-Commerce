export interface StockUpdateEvent {
  productId: number;
  stockQuantity: number;
  updatedAt: string;
}

type StockListener = (event: StockUpdateEvent) => void;

const globalForSSE = globalThis as unknown as {
  stockListeners: Set<StockListener> | undefined;
};

const listeners = globalForSSE.stockListeners ?? new Set<StockListener>();
if (!globalForSSE.stockListeners) {
  globalForSSE.stockListeners = listeners;
}

export function subscribeToStockUpdates(listener: StockListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function broadcastStockUpdate(productId: number, stockQuantity: number): void {
  const event: StockUpdateEvent = {
    productId,
    stockQuantity,
    updatedAt: new Date().toISOString(),
  };
  for (const listener of listeners) {
    try {
      listener(event);
    } catch {
      listeners.delete(listener);
    }
  }
}

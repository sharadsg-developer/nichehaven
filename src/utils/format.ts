export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getOutboundBagUrl(productId: string): string {
  return `/api/flipkart/outbound?productId=${encodeURIComponent(productId)}`;
}

export function getOutboundDealUrl(dealId: string): string {
  return `/api/flipkart/outbound-deal?dealId=${encodeURIComponent(dealId)}`;
}


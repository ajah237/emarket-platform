export const FALLBACK_IMAGE = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450"><rect width="600" height="450" fill="%23f8fafc"/><rect x="24" y="24" width="552" height="402" rx="16" fill="%23ffffff" stroke="%23e2e8f0" stroke-width="2"/><circle cx="300" cy="180" r="60" fill="%23e0e7ff"/><path d="M275 145h50v65h-50z" fill="%234338ca" opacity="0.15"/><path d="M255 170l45-35 45 35v55h-90z" fill="%234f46e5"/><path d="M285 225h30v-30h-30z" fill="%23ffffff"/><circle cx="300" cy="195" r="5" fill="%234f46e5"/><text x="300" y="295" font-family="system-ui, -apple-system, sans-serif" font-size="20" font-weight="700" fill="%231e293b" text-anchor="middle">E-Market Cameroon</text><text x="300" y="325" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="500" fill="%2364748b" text-anchor="middle">African Marketplace Catalog • FCFA</text></svg>';

export function formatCurrency(amount) {
  if (amount === undefined || amount === null || isNaN(amount)) return '0 FCFA';
  return `${Math.round(Number(amount)).toLocaleString('en-US')} FCFA`;
}

// Feature switches come from environment variables, read once at startup.
export const flags = {
  newCheckout: process.env.FLAG_NEW_CHECKOUT === '1',
  bulkInvoices: process.env.FLAG_BULK_INVOICES === '1',
  smartSearch: process.env.FLAG_SMART_SEARCH === '1',
}

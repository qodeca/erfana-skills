import { listOrders } from './orders.js'
import { requireRole } from '../auth.js'

export const routes = [
  { method: 'GET', path: '/admin/orders', guard: requireRole('admin'), handler: listOrders },
  { method: 'GET', path: '/admin/customers', guard: requireRole('admin'), handler: () => [] }
]

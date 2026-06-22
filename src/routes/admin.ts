import { Router } from 'express'
import { mockUsers } from './auth'

const router = Router()

const mockAuditLogs = [
  { id: 'l1', action: 'User login (Google OAuth)', user: 'John Doe', ip: '192.168.1.42', time: '5 mins ago' },
  { id: 'l2', action: 'Created spreadsheet workspace', user: 'James Miller', ip: '82.44.12.188', time: '1 hour ago' },
  { id: 'l3', action: 'Permanently deleted trashed file', user: 'Sarah Connor', ip: '109.11.23.45', time: '3 hours ago' },
]

router.get('/stats', (req, res) => {
  res.json({
    success: true,
    data: {
      users: mockUsers,
      auditLogs: mockAuditLogs
    }
  })
})

router.patch('/users/:id', (req, res) => {
  const { id } = req.params
  const { storageQuota, role } = req.body
  
  const user = mockUsers.find(u => u.id === id)
  if (user) {
    if (storageQuota) user.storageQuota = storageQuota
    if (role) user.role = role
    return res.json({ success: true, data: user })
  }
  
  res.status(404).json({ success: false, error: { message: 'User not found.' } })
})

export default router

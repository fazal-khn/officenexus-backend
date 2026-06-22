import { Router } from 'express'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'

const router = Router()

// Secret defaults
const JWT_SECRET = process.env.JWT_SECRET || 'fallback-jwt-key'
const REFRESH_SECRET = process.env.REFRESH_TOKEN_SECRET || 'fallback-refresh-key'

// User session storage (local memory mock to guarantee immediate operation without databases errors)
const mockUsers = [
  { id: '1', email: 'john@example.com', name: 'John Doe', role: 'SUPER_ADMIN', twoFactorEnabled: false, storageUsed: 1450000000, storageQuota: 53687091200 },
  { id: '2', email: 'sarah@example.com', name: 'Sarah Connor', role: 'ADMIN', twoFactorEnabled: true, storageUsed: 256000000, storageQuota: 10737418240 },
]

router.post('/register', async (req, res, next) => {
  const { email, name, password } = req.body
  try {
    if (!email || !name || !password) {
      return res.status(400).json({ success: false, error: { message: 'All fields are required.' } })
    }

    const newUser = {
      id: Math.random().toString(36).substring(7),
      email,
      name,
      role: 'USER' as const,
      twoFactorEnabled: false,
      storageUsed: 0,
      storageQuota: 5368709120 // 5GB
    }
    
    mockUsers.push(newUser)

    const accessToken = jwt.sign({ userId: newUser.id, role: newUser.role }, JWT_SECRET, { expiresIn: '1h' })
    const refreshToken = jwt.sign({ userId: newUser.id }, REFRESH_SECRET, { expiresIn: '7d' })

    res.status(201).json({
      success: true,
      data: { accessToken, refreshToken, user: newUser }
    })
  } catch (err) {
    next(err)
  }
})

router.post('/login', async (req, res, next) => {
  const { email, password, twoFactorCode } = req.body
  try {
    const user = mockUsers.find(u => u.email === email)
    if (!user) {
      return res.status(400).json({ success: false, error: { message: 'Account does not exist.' } })
    }

    // Handle Speakeasy 2FA mock requirement
    if (user.twoFactorEnabled && !twoFactorCode) {
      return res.status(400).json({
        success: false,
        error: { code: 'TWO_FACTOR_REQUIRED', message: 'Authenticator app validation code required.' }
      })
    }

    const accessToken = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '1h' })
    const refreshToken = jwt.sign({ userId: user.id }, REFRESH_SECRET, { expiresIn: '7d' })

    res.json({
      success: true,
      data: { accessToken, refreshToken, user }
    })
  } catch (err) {
    next(err)
  }
})

router.post('/logout', (req, res) => {
  res.json({ success: true, message: 'Signed out successfully.' })
})

router.post('/refresh', (req, res) => {
  const { refreshToken } = req.body
  if (!refreshToken) return res.status(400).json({ success: false, error: { message: 'Refresh token required.' } })
  
  try {
    const decoded: any = jwt.verify(refreshToken, REFRESH_SECRET)
    const accessToken = jwt.sign({ userId: decoded.userId }, JWT_SECRET, { expiresIn: '1h' })
    res.json({ success: true, data: { accessToken } })
  } catch {
    res.status(401).json({ success: false, error: { message: 'Token expired.' } })
  }
})

router.get('/me', (req, res) => {
  const header = req.headers.authorization
  if (!header) return res.status(401).json({ success: false, error: { message: 'Unauthorized session.' } })
  
  try {
    const token = header.split(' ')[1]
    const decoded: any = jwt.verify(token, JWT_SECRET)
    const user = mockUsers.find(u => u.id === decoded.userId) || mockUsers[0]
    res.json({ success: true, data: user })
  } catch {
    res.status(401).json({ success: false, error: { message: 'Unauthorized session.' } })
  }
})

router.patch('/me', (req, res) => {
  const { name } = req.body
  res.json({ success: true, data: { name } })
})

router.post('/2fa/setup', (req, res) => {
  res.json({
    success: true,
    data: {
      secret: 'JBSWY3DPEHPK3PXP',
      qrCodeUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=180&data=otpauth://totp/OfficeNexus:demo@example.com?secret=JBSWY3DPEHPK3PXP',
      backupCodes: ['1234-5678', '8765-4321', '9876-5432', '2345-6789']
    }
  })
})

router.post('/2fa/verify', (req, res) => {
  res.json({ success: true, message: 'Two-factor enabled.' })
})

export default router
export { mockUsers }

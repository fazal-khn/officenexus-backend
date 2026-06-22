import express from 'express'
import http from 'http'
import { Server } from 'socket.io'
import cors from 'cors'
import helmet from 'helmet'
import compression from 'compression'
import cookieParser from 'cookie-parser'
import path from 'path'
import dotenv from 'dotenv'

// Routes imports
import authRouter from './routes/auth'
import filesRouter from './routes/files'
import foldersRouter from './routes/folders'
import documentsRouter from './routes/documents'
import spreadsheetsRouter from './routes/spreadsheets'
import presentationsRouter from './routes/presentations'
import adminRouter from './routes/admin'

dotenv.config()

const app = express()
const server = http.createServer(app)
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    credentials: true
  }
})

// Middleware pipeline
app.use(helmet({
  contentSecurityPolicy: false // Allow loading external fonts and rich editors styles
}))
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}))
app.use(compression())
app.use(cookieParser())
app.use(express.json({ limit: '15mb' }))
app.use(express.urlencoded({ extended: true, limit: '15mb' }))

// Serving public uploads folder
app.use('/uploads', express.static(path.join(__dirname, '../uploads')))

// Mount core REST APIs
app.use('/api/auth', authRouter)
app.use('/api/files', filesRouter)
app.use('/api/folders', foldersRouter)
app.use('/api/documents', documentsRouter)
app.use('/api/spreadsheets', spreadsheetsRouter)
app.use('/api/presentations', presentationsRouter)
app.use('/api/admin', adminRouter)

// Basic healthy check
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'OfficeNexus API is active and healthy.' })
})

// Map Room Presence & Active Sessions
const rooms = new Map<string, any[]>()

// WebSocket Collaboration Engine
io.on('connection', (socket) => {
  socket.on('room:join', ({ roomId, type, user }) => {
    socket.join(roomId)
    
    // Track presence
    if (!rooms.has(roomId)) {
      rooms.set(roomId, [])
    }
    const currentUsers = rooms.get(roomId) || []
    if (!currentUsers.some(u => u.id === user.id)) {
      currentUsers.push({ id: user.id, name: user.name, avatar: user.avatar, socketId: socket.id })
      rooms.set(roomId, currentUsers)
    }

    io.to(roomId).emit('presence:update', rooms.get(roomId))
  })

  // Broadcast delta changes (Operational Transforms)
  socket.on('doc:change', ({ roomId, change }) => {
    socket.to(roomId).emit('doc:change', change)
  })

  // Broadcast cursor movements
  socket.on('cursor:move', ({ roomId, position, user }) => {
    socket.to(roomId).emit('cursor:move', { userId: user.id, name: user.name, position })
  })

  socket.on('disconnect', () => {
    rooms.forEach((users, roomId) => {
      const remaining = users.filter(u => u.socketId !== socket.id)
      rooms.set(roomId, remaining)
      io.to(roomId).emit('presence:update', remaining)
    })
  })
})

// Global Error Handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled system exception:', err)
  res.status(err.status || 500).json({
    success: false,
    error: {
      code: err.code || 'INTERNAL_SERVER_ERROR',
      message: err.message || 'An unexpected server issue occurred'
    }
  })
})

const PORT = process.env.PORT || 4000
server.listen(PORT, () => {
  console.log(`[OfficeNexus API] Running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode.`)
})

import { Router } from 'express'

const router = Router()

// In-memory mock documents table
const mockDocs = new Map<string, { id: string; title: string; content: any; comments: any[] }>()

// Seed with default document
mockDocs.set('1', {
  id: '1',
  title: 'Q2 Marketing Growth Strategy',
  content: null, // default content loaded on frontend
  comments: [
    { id: '1', user: 'Sarah Connor', text: 'Please review this sentence layout', time: '1 hour ago' }
  ]
})

router.post('/', (req, res) => {
  const { title } = req.body
  const newDoc = {
    id: Math.random().toString(36).substring(7),
    title: title || 'Untitled Document',
    content: {},
    comments: []
  }
  mockDocs.set(newDoc.id, newDoc)
  res.status(201).json({ success: true, data: newDoc })
})

router.get('/:id', (req, res) => {
  const { id } = req.params
  const doc = mockDocs.get(id) || {
    id,
    title: 'Untitled Document Workspace',
    content: null,
    comments: []
  }
  res.json({ success: true, data: doc })
})

router.patch('/:id', (req, res) => {
  const { id } = req.params
  const { title, content } = req.body
  const doc = mockDocs.get(id) || { id, title: 'Untitled Document', content: {}, comments: [] }
  
  if (title) doc.title = title
  if (content) doc.content = content
  
  mockDocs.set(id, doc)
  res.json({ success: true, data: doc })
})

router.get('/:id/comments', (req, res) => {
  const { id } = req.params
  const doc = mockDocs.get(id)
  res.json({ success: true, data: doc?.comments || [] })
})

router.post('/:id/comments', (req, res) => {
  const { id } = req.params
  const { text, user } = req.body
  const doc = mockDocs.get(id)
  if (doc) {
    const newComment = {
      id: Math.random().toString(),
      user: user || 'Team Member',
      text,
      time: 'Just now'
    }
    doc.comments.push(newComment)
    mockDocs.set(id, doc)
    return res.status(201).json({ success: true, data: newComment })
  }
  res.status(404).json({ success: false, error: { message: 'Workspace not found.' } })
})

export default router

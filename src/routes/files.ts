import { Router } from 'express'

const router = Router()

// In-memory mock documents registry to avoid system database issues
let mockFiles = [
  { id: '1', name: 'Q2 Marketing Growth Strategy.docx', type: 'DOCUMENT', size: 2450000, folderId: null, isStarred: true, isTrashed: false, updatedAt: '2 hours ago' },
  { id: '2', name: 'Product Launch Roadmap & Timelines.pptx', type: 'PRESENTATION', size: 12400000, folderId: null, isStarred: false, isTrashed: false, updatedAt: '1 day ago' },
  { id: '3', name: 'Financial Budget Forecast FY27.xlsx', type: 'SPREADSHEET', size: 450000, folderId: null, isStarred: true, isTrashed: false, updatedAt: '3 days ago' },
]

router.get('/', (req, res) => {
  const { folderId } = req.query
  
  if (folderId === '101' || folderId === '102') {
    return res.json({
      success: true,
      data: [
        { id: '101-1', name: 'Draft Proposals.docx', type: 'DOCUMENT', size: 1045000, folderId, isStarred: false, isTrashed: false, updatedAt: '2 days ago' },
      ]
    })
  }

  const active = mockFiles.filter(f => !f.isTrashed)
  res.json({
    success: true,
    data: active
  })
})

router.post('/:id/star', (req, res) => {
  const { id } = req.params
  mockFiles = mockFiles.map(f => f.id === id ? { ...f, isStarred: !f.isStarred } : f)
  res.json({ success: true, message: 'Toggled star successfully.' })
})

router.delete('/:id', (req, res) => {
  const { id } = req.params
  mockFiles = mockFiles.map(f => f.id === id ? { ...f, isTrashed: true } : f)
  res.json({ success: true, message: 'Moved item to trash bin.' })
})

router.post('/:id/restore', (req, res) => {
  const { id } = req.params
  mockFiles = mockFiles.map(f => f.id === id ? { ...f, isTrashed: false } : f)
  res.json({ success: true, message: 'Item restored successfully.' })
})

router.delete('/:id/permanent', (req, res) => {
  const { id } = req.params
  mockFiles = mockFiles.filter(f => f.id !== id)
  res.json({ success: true, message: 'Item permanently erased.' })
})

router.get('/trash', (req, res) => {
  const trashed = mockFiles.filter(f => f.isTrashed)
  res.json({
    success: true,
    data: trashed
  })
})

router.get('/shared', (req, res) => {
  res.json({
    success: true,
    data: [
      { id: 's1', name: 'Global Brand Guidelines.pptx', type: 'PRESENTATION', size: 8400000, sharedBy: 'Sarah Connor', sharedAt: 'Yesterday' }
    ]
  })
})

router.post('/:id/share', (req, res) => {
  const { email } = req.body
  res.json({ success: true, message: `Successfully shared with ${email}` })
})

export default router

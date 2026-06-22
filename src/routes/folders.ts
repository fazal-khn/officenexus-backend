import { Router } from 'express'

const router = Router()

const mockFolders = [
  { id: 'f1', name: 'Q2 Strategy Hub', isStarred: true, isTrashed: false, updatedAt: '1 day ago' },
  { id: 'f2', name: 'Marketing Templates', isStarred: false, isTrashed: false, updatedAt: '5 days ago' },
]

router.get('/', (req, res) => {
  res.json({ success: true, data: mockFolders })
})

router.post('/', (req, res) => {
  const { name, parentId } = req.body
  const newFolder = {
    id: `f-${Math.random().toString(36).substring(7)}`,
    name,
    isStarred: false,
    isTrashed: false,
    updatedAt: 'Just now'
  }
  mockFolders.push(newFolder)
  res.status(201).json({ success: true, data: newFolder })
})

export default router

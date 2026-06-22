import { Router } from 'express'

const router = Router()

// In-memory mock presentations table
const mockPresentations = new Map<string, { id: string; title: string; theme: string; slides: any[] }>()

mockPresentations.set('2', {
  id: '2',
  title: 'Product Launch Roadmap & Timelines',
  theme: 'indigo',
  slides: [
    {
      id: 'sl1',
      elements: [
        { id: 'e1', type: 'text', x: 80, y: 120, w: 600, h: 80, content: 'OfficeNexus Slides Studio' },
        { id: 'e2', type: 'text', x: 80, y: 220, w: 400, h: 48, content: 'Real-time collaborative slideshow editor' },
      ],
      notes: 'Introduce slides workspace interface'
    }
  ]
})

router.post('/', (req, res) => {
  const { title } = req.body
  const newPresentation = {
    id: Math.random().toString(36).substring(7),
    title: title || 'Untitled Presentation',
    theme: 'indigo',
    slides: [
      {
        id: 'sl1',
        elements: [
          { id: 'e1', type: 'text', x: 80, y: 120, w: 400, h: 80, content: 'New Slide Title' }
        ]
      }
    ]
  }
  mockPresentations.set(newPresentation.id, newPresentation)
  res.status(201).json({ success: true, data: newPresentation })
})

router.get('/:id', (req, res) => {
  const { id } = req.params
  const presentation = mockPresentations.get(id) || {
    id,
    title: 'Untitled Presentation Workspace',
    theme: 'indigo',
    slides: [
      { id: 'sl1', elements: [{ id: 'e1', type: 'text', x: 80, y: 120, w: 400, h: 80, content: 'New Slide Title' }] }
    ]
  }
  res.json({ success: true, data: presentation })
})

router.patch('/:id', (req, res) => {
  const { id } = req.params
  const { title, theme, slides } = req.body
  const presentation = mockPresentations.get(id) || { id, title: 'Untitled Presentation', theme: 'indigo', slides: [] }
  
  if (title) presentation.title = title
  if (theme) presentation.theme = theme
  if (slides) presentation.slides = slides
  
  mockPresentations.set(id, presentation)
  res.json({ success: true, data: presentation })
})

export default router

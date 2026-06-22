import { Router } from 'express'

const router = Router()

// In-memory mock spreadsheets table
const mockSpreadsheets = new Map<string, { id: string; title: string; sheets: any[]; sheetData: any }>()

mockSpreadsheets.set('3', {
  id: '3',
  title: 'Financial Budget Forecast FY27',
  sheets: [{ id: 's1', name: 'Sheet1' }],
  sheetData: {
    s1: {
      'A1': { value: 'Product Sales Report', style: { bold: true } },
      'A2': { value: 'Item', style: { bold: true, bgColor: '#f3f4f6' } },
      'B2': { value: 'Sales Q1', style: { bold: true, bgColor: '#f3f4f6' } },
      'C2': { value: 'Sales Q2', style: { bold: true, bgColor: '#f3f4f6' } },
      'D2': { value: 'Total Growth', style: { bold: true, bgColor: '#f3f4f6' } },
      'A3': { value: 'Nexus Notebooks' },
      'B3': { value: '14500' },
      'C3': { value: '19200' },
      'D3': { value: '=SUM(B3:C3)' },
      'A4': { value: 'Nexus Tablets' },
      'B4': { value: '8200' },
      'C4': { value: '9500' },
      'D4': { value: '=SUM(B4:C4)' },
    }
  }
})

router.post('/', (req, res) => {
  const { title } = req.body
  const newSheet = {
    id: Math.random().toString(36).substring(7),
    title: title || 'Untitled Spreadsheet',
    sheets: [{ id: 's1', name: 'Sheet1' }],
    sheetData: { s1: {} }
  }
  mockSpreadsheets.set(newSheet.id, newSheet)
  res.status(201).json({ success: true, data: newSheet })
})

router.get('/:id', (req, res) => {
  const { id } = req.params
  const sheet = mockSpreadsheets.get(id) || {
    id,
    title: 'Untitled Spreadsheet Workspace',
    sheets: [{ id: 's1', name: 'Sheet1' }],
    sheetData: { s1: {} }
  }
  res.json({ success: true, data: sheet })
})

router.patch('/:id', (req, res) => {
  const { id } = req.params
  const { title, sheets, sheetData } = req.body
  const sheet = mockSpreadsheets.get(id) || { id, title: 'Untitled Spreadsheet', sheets: [], sheetData: {} }
  
  if (title) sheet.title = title
  if (sheets) sheet.sheets = sheets
  if (sheetData) sheet.sheetData = sheetData
  
  mockSpreadsheets.set(id, sheet)
  res.json({ success: true, data: sheet })
})

export default router

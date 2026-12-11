import * as pdfjsLib from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

export async function extractTextFromFile(file: File): Promise<string> {
  const lower = file.name.toLowerCase()

  if (lower.endsWith('.pdf')) {
    const buffer = await file.arrayBuffer()
    const pdf = await pdfjsLib.getDocument({ data: buffer }).promise
    const pages: string[] = []
    const maxPages = Math.min(pdf.numPages, 40)

    for (let pageNum = 1; pageNum <= maxPages; pageNum++) {
      const page = await pdf.getPage(pageNum)
      const content = await page.getTextContent()
      const text = content.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim()
      if (text) {
        pages.push(`[Page ${pageNum}]\n${text}`)
      }
    }

    const combined = pages.join('\n\n')
    if (!combined.trim()) {
      throw new Error(
        'Could not extract selectable text from this PDF (it may be scanned images). Paste the text directly instead.',
      )
    }
    return combined.slice(0, 58000)
  }

  const text = await file.text()
  if (!text.trim()) {
    throw new Error('The uploaded file is empty.')
  }
  return text.slice(0, 58000)
}

import { PDFDocument } from 'pdf-lib'
import { join } from 'path'
import { randomUUID } from 'crypto'
import { writeFile } from 'fs/promises'

export default defineEventHandler(async (event) => {
  const formData = await readMultipartFormData(event)
  if (!formData) {
    throw createError({ statusCode: 400, statusMessage: 'No files' })
  }

  const files = formData.filter(f => f.name === 'files')

  if (!files.length) {
    throw createError({ statusCode: 400, statusMessage: 'No PDF files provided' })
  }

  const mergedPdf = await PDFDocument.create()

  for (const file of files) {
    if (!file.data) continue

    const pdf = await PDFDocument.load(file.data)
    const pages = await mergedPdf.copyPages(pdf, pdf.getPageIndices())
    pages.forEach(page => mergedPdf.addPage(page))
  }

  const pdfBytes = await mergedPdf.save()

  const id = randomUUID()
  const outputPath = join(process.cwd(), 'public', `${id}.pdf`)

  await writeFile(outputPath, pdfBytes)

  return {
    url: `/${id}.pdf`
  }
})

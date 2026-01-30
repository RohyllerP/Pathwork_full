import { readMultipartFormData, createError } from 'h3'
import { randomUUID } from 'crypto'
import { join } from 'path'
import fs from 'fs/promises'
import { compressPdf, type PdfQuality } from '../utils/ghostscript'

const ALLOWED_QUALITIES = ['screen', 'ebook', 'printer', 'prepress'] as const

function normalizeQuality(input?: string): PdfQuality {

  if (ALLOWED_QUALITIES.includes(input as PdfQuality)) {
    return input as PdfQuality
  }
  return 'ebook'
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()

  if (config.public.APP_MODE !== 'full') {
    throw createError({
      statusCode: 403,
      statusMessage: 'Función disponible solo en modo FULL'
    })
  }
  const formData = await readMultipartFormData(event)
  const file = formData?.find(f => f.name === 'file')

  const qualityParam = formData?.find(f => f.name === 'quality')?.data.toString()
  const quality = normalizeQuality(qualityParam)

  if (!file || !file.data) {
    throw createError({ statusCode: 400, statusMessage: 'Archivo no válido' })
  }

  const id = randomUUID()
  const tmpDir = join(process.cwd(), 'tmp')
  const inputPath = join(tmpDir, `${id}.pdf`)
  const outputPath = join(tmpDir, `${id}_compressed.pdf`)

  await fs.mkdir(tmpDir, { recursive: true })
  await fs.writeFile(inputPath, file.data)

  try {
    await compressPdf(inputPath, outputPath, quality)

    const result = await fs.readFile(outputPath)

    return {
      quality,
      sizeBefore: file.data.length,
      sizeAfter: result.length,
      file: result.toString('base64')
    }
  } catch (err) {
    console.error(err)
    throw createError({
      statusCode: 500,
      statusMessage: 'Error comprimiendo PDF (Ghostscript)'
    })
  } finally {
    await fs.unlink(inputPath).catch(() => { })
    await fs.unlink(outputPath).catch(() => { })
  }
})

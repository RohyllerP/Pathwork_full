import { readMultipartFormData, sendError, getQuery } from 'h3'
import sharp from 'sharp'
import { join } from 'path'
import { randomUUID } from 'crypto'
import pngToIco from 'png-to-ico'
import fs from 'fs'
type SupportedFormat = 'png' | 'jpg' | 'webp' | 'tiff' | 'ico'

export default defineEventHandler(async (event) => {
    const query = getQuery(event)

    // ---------- Validación de parámetros ----------
    const format: SupportedFormat = typeof query.format === 'string'
        ? (query.format.toLowerCase() as SupportedFormat)
        : 'png'

    const quality: number = typeof query.quality === 'string'
        ? Math.min(Math.max(parseInt(query.quality), 1), 100) // entre 1 y 100
        : 90

    const supportedFormats: SupportedFormat[] = ['png', 'jpg', 'webp', 'tiff', 'ico']
    if (!supportedFormats.includes(format)) {
        return sendError(event, createError({ statusCode: 400, statusMessage: 'Unsupported format' }))
    }

    // ---------- Leer archivo ----------
    const formData = await readMultipartFormData(event)
    if (!formData) {
        return sendError(event, createError({ statusCode: 400, statusMessage: 'No file uploaded' }))
    }

    const file = formData.find(f => f.name === 'file')
    if (!file || !file.data) {
        return sendError(event, createError({ statusCode: 400, statusMessage: 'Invalid file' }))
    }

    // ---------- Generar salida ----------
    const id = randomUUID()
    const ext = format
    const outputPath = join(process.cwd(), 'public', `${id}.${ext}`)

    let transformer = sharp(file.data)

    switch (format) {
        case 'jpg':
            transformer = transformer.jpeg({ quality })
            break
        case 'png':
            transformer = transformer.png()
            break
        case 'webp':
            transformer = transformer.webp({ quality })
            break
        case 'tiff':
            transformer = transformer.tiff()
            break
        case 'ico':
            const pngBuffer = await transformer
                .resize(256, 256, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
                .png()
                .toBuffer() 

            const icoBuffer = await pngToIco(pngBuffer)

            await fs.promises.writeFile(outputPath, icoBuffer)
            break
    }

    // ---------- Guardar archivo ----------
    try {
        await transformer.toFile(outputPath)
    } catch (err) {
        return sendError(event, createError({ statusCode: 500, statusMessage: 'Error processing image' }))
    }

    return { url: `/${id}.${ext}` }
})

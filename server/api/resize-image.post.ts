import { readMultipartFormData, sendError, getQuery } from 'h3'
import sharp from 'sharp'
import { join } from 'path'
import { randomUUID } from 'crypto'
import fs from 'fs'

export default defineEventHandler(async (event) => {
    const query = getQuery(event)
    const format = (query.format?.toString() || 'png')
    const width = query.width ? parseInt(query.width.toString()) : null
    const height = query.height ? parseInt(query.height.toString()) : null
    // Capturamos el modo de ajuste
    const fitMode = (query.fit?.toString() || 'inside') as keyof sharp.FitEnum

    const formData = await readMultipartFormData(event)
    const file = formData?.find(f => f.name === 'file')

    if (!file || !file.data) {
        throw createError({ statusCode: 400, statusMessage: 'No file uploaded' })
    }

    const id = randomUUID()
    const safeExt = format === 'jpg' ? 'jpeg' : format
    const outputPath = join(process.cwd(), 'public', `${id}.${safeExt}`)

    try {
        let transformer = sharp(file.data)

        // Aplicar Redimensionado con el modo elegido
        if (width || height) {
            transformer = transformer.resize(width, height, {
                fit: fitMode,
                withoutEnlargement: true,
                background: { r: 0, g: 0, b: 0, alpha: 0 } // Para modo 'contain'
            })
        }

        // Configurar formato de salida
        if (safeExt === 'jpeg' || safeExt === 'jpg') transformer = transformer.jpeg({ quality: 95 })
        else if (safeExt === 'png') transformer = transformer.png()
        else if (safeExt === 'webp') transformer = transformer.webp()

        await transformer.toFile(outputPath)

        return { url: `/${id}.${safeExt}` }
    } catch (err) {
        throw createError({ statusCode: 500, statusMessage: 'Error processing image' })
    }
})
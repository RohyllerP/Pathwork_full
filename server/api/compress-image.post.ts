import { readMultipartFormData, sendError, getQuery } from 'h3'
import sharp from 'sharp'
import { join } from 'path'
import { randomUUID } from 'crypto'
import pngToIco from 'png-to-ico'
import fs from 'fs'

type SupportedFormat = 'png' | 'jpg' | 'webp' | 'tiff' | 'ico' | 'jpeg'

export default defineEventHandler(async (event) => {
    const query = getQuery(event)
    const format = (query.format?.toString().toLowerCase() || 'png') as SupportedFormat
    const quality = Math.min(Math.max(parseInt(query.quality?.toString() || '80'), 1), 100)

    const formData = await readMultipartFormData(event)
    const file = formData?.find(f => f.name === 'file')

    if (!file || !file.data) {
        throw createError({ statusCode: 400, statusMessage: 'Archivo no válido' })
    }

    const id = randomUUID()
    // Normalizamos 'jpg' a 'jpeg' para Sharp y la extensión
    const safeExt = format === 'jpg' ? 'jpeg' : format
    const outputPath = join(process.cwd(), 'public', `${id}.${safeExt}`)

    let transformer = sharp(file.data)

    try {
        if (format === 'ico') {
            // Lógica especial para ICO
            const pngBuffer = await transformer
                .resize(256, 256, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
                .png()
                .toBuffer()
            
            const icoBuffer = await pngToIco(pngBuffer)
            await fs.promises.writeFile(outputPath, icoBuffer)
        } else {
            // Lógica para el resto de formatos (Conversión y Compresión)
            switch (format) {
                case 'webp': transformer = transformer.webp({ quality }); break
                case 'jpeg':
                case 'jpg': transformer = transformer.jpeg({ quality }); break
                case 'png': transformer = transformer.png({ quality: Math.min(quality, 90) }); break
                case 'tiff': transformer = transformer.tiff({ quality }); break
            }
            await transformer.toFile(outputPath)
        }

        return { url: `/${id}.${safeExt}` }
    } catch (err) {
        console.error(err)
        throw createError({ statusCode: 500, statusMessage: 'Error procesando imagen' })
    }
})
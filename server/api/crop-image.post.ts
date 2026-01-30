import { readMultipartFormData, getQuery } from 'h3'
import sharp from 'sharp'
import { join } from 'path'
import { randomUUID } from 'crypto'

export default defineEventHandler(async (event) => {
    const query = getQuery(event)
    
    // Coordenadas de extracción
    const left = parseInt(query.left?.toString() || '0')
    const top = parseInt(query.top?.toString() || '0')
    const width = parseInt(query.width?.toString() || '0')
    const height = parseInt(query.height?.toString() || '0')

    const formData = await readMultipartFormData(event)
    const file = formData?.find(f => f.name === 'file')

    if (!file || !file.data || !width || !height) {
        throw createError({ statusCode: 400, statusMessage: 'Faltan parámetros o archivo' })
    }

    const id = randomUUID()
    const outputPath = join(process.cwd(), 'public', `${id}.png`)

    try {
        await sharp(file.data)
            .extract({ left, top, width, height }) // Realiza el recorte
            .toFile(outputPath)

        return { url: `/${id}.png` }
    } catch (err) {
        throw createError({ statusCode: 500, statusMessage: 'Error al recortar: asegúrate que el área esté dentro de la imagen' })
    }
})
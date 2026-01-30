// /server/api/compress-video.ts
import { defineEventHandler, readMultipartFormData } from 'h3'
import { exec } from 'child_process'
import { promisify } from 'util'
import { writeFile, unlink, readFile, stat } from 'fs/promises'
import path from 'path'
import os from 'os'

const execPromise = promisify(exec)
const FFMPEG_BIN = 'C:\\ffmpeg\\bin\\ffmpeg.exe'

export default defineEventHandler(async (event) => {
    const formData = await readMultipartFormData(event)

    if (!formData) {
        throw createError({ statusCode: 400, message: 'No file uploaded' })
    }

    const fileField = formData.find(field => field.name === 'file')
    const qualityField = formData.find(field => field.name === 'quality')

    if (!fileField || !qualityField) {
        throw createError({ statusCode: 400, message: 'Missing file or quality parameter' })
    }

    const quality = qualityField.data.toString() // 'high', 'medium', 'low'
    const inputBuffer = fileField.data
    const originalName = fileField.filename || 'video.mp4'
    const originalSize = inputBuffer.length

    // Obtener extensión original
    const fileExtension = path.extname(originalName).slice(1) || 'mp4'

    const tmpDir = os.tmpdir()
    const inputPath = path.join(tmpDir, `input-${Date.now()}.${fileExtension}`)
    const outputPath = path.join(tmpDir, `output-${Date.now()}.mp4`)

    try {
        // Escribir archivo de entrada
        await writeFile(inputPath, inputBuffer)

        // Configurar parámetros de compresión según calidad
        let crf = '23' // Valor por defecto (medium)
        let preset = 'medium'
        let maxrate = ''
        let bufsize = ''

        switch (quality) {
            case 'high':
                // Alta calidad, menos compresión
                crf = '18'
                preset = 'slow'
                break
            case 'medium':
                // Calidad media, compresión balanceada
                crf = '23'
                preset = 'medium'
                break
            case 'low':
                // Baja calidad, máxima compresión
                crf = '28'
                preset = 'fast'
                maxrate = '-maxrate 1M'
                bufsize = '-bufsize 2M'
                break
        }

        // Comando FFmpeg para comprimir video
        // -crf: Constant Rate Factor (0-51, menor = mejor calidad)
        // -preset: velocidad de encoding (ultrafast, fast, medium, slow, veryslow)
        // -c:v libx264: codec de video H.264
        // -c:a aac: codec de audio AAC
        // -b:a 128k: bitrate de audio
        const command = `"${FFMPEG_BIN}" -i "${inputPath}" -c:v libx264 -crf ${crf} -preset ${preset} ${maxrate} ${bufsize} -c:a aac -b:a 128k -movflags +faststart -y "${outputPath}"`

        console.log('Ejecutando comando de compresión:', command)

        // Ejecutar compresión
        const { stdout, stderr } = await execPromise(command)
        console.log('FFmpeg stdout:', stdout)
        console.log('FFmpeg stderr:', stderr)

        // Leer resultado y obtener tamaño
        const resultBuffer = await readFile(outputPath)
        const compressedSize = resultBuffer.length
        const base64 = resultBuffer.toString('base64')

        // Limpiar archivos temporales
        await unlink(inputPath)
        await unlink(outputPath)

        const outputName = originalName.replace(/\.[^.]+$/, '_compressed.mp4')

        console.log(`Compresión completada:
            - Tamaño original: ${(originalSize / 1024 / 1024).toFixed(2)} MB
            - Tamaño comprimido: ${(compressedSize / 1024 / 1024).toFixed(2)} MB
            - Ahorro: ${(((originalSize - compressedSize) / originalSize) * 100).toFixed(2)}%
        `)

        return {
            file: base64,
            name: outputName,
            originalSize,
            compressedSize
        }
    } catch (error: any) {
        // Limpiar en caso de error
        try {
            await unlink(inputPath)
            await unlink(outputPath)
        } catch { }

        console.error('Error completo:', error)

        throw createError({
            statusCode: 500,
            message: 'Error comprimiendo video: ' + (error.message || error)
        })
    }
})
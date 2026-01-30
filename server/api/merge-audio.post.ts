// server/api/merge-audio.ts
import { writeFile, unlink, readFile } from 'fs/promises'
import { spawn } from 'child_process'
import { tmpdir } from 'os'
import { join } from 'path'
import { IncomingForm } from 'formidable'
const FFMPEG_BIN = 'C:\\ffmpeg\\bin\\ffmpeg.exe'

export default defineEventHandler(async (event) => {
    const formidable = (await import('formidable')).default

    const form = new IncomingForm({
        keepExtensions: true,
        multiples: true
    })

    // Parsear el formulario
    const data: any = await new Promise((resolve, reject) => {
        form.parse(event.req as any, (err, fields, files) => {
            if (err) reject(err)
            else resolve({ fields, files })
        })
    })

    const count = parseInt(data.fields.count)

    // Validación
    if (!count || count < 2) {
        throw createError({
            statusCode: 400,
            message: 'Se requieren al menos 2 archivos de audio'
        })
    }

    // Obtener archivos en orden
    const audioFiles: any[] = []
    for (let i = 0; i < count; i++) {
        let file = data.files[`file${i}`]

        if (!file) {
            throw createError({
                statusCode: 400,
                message: `Falta el archivo ${i}`
            })
        }

        // 🔧 Formidable puede devolver array
        if (Array.isArray(file)) {
            file = file[0]
        }

        if (!file.filepath) {
            throw createError({
                statusCode: 400,
                message: `Archivo ${i} inválido`
            })
        }

        audioFiles.push(file)
    }

    const timestamp = Date.now()
    const tempDir = tmpdir()
    const fileListPath = join(tempDir, `filelist_${timestamp}.txt`)
    const outputPath = join(tempDir, `merged_${timestamp}.mp3`)

    try {
        // Crear lista de archivos para FFmpeg
        // Formato: file 'path/to/file.mp3'
        const fileListContent = audioFiles
            .map(file => `file '${file.filepath.replace(/\\/g, '/')}'`)
            .join('\n')

        await writeFile(fileListPath, fileListContent, 'utf-8')

        console.log('📝 Lista de archivos creada:', fileListPath)
        console.log('📋 Contenido:', fileListContent)

        // Ejecutar FFmpeg para concatenar audios
        await new Promise<void>((resolve, reject) => {
            const ffmpeg = spawn(FFMPEG_BIN, [
                '-f', 'concat',              // Formato concat
                '-safe', '0',                // Permitir rutas absolutas
                '-i', fileListPath,
                '-acodec', 'libmp3lame',    
                '-ab', '192k',
                '-ar', '44100',
                '-ac', '2',                 // Archivo de lista
                '-y',                        // Sobrescribir archivo si existe
                outputPath
            ])

            let errorOutput = ''

            ffmpeg.stderr.on('data', (data) => {
                errorOutput += data.toString()
                console.log('FFmpeg:', data.toString())
            })

            ffmpeg.on('close', (code) => {
                if (code === 0) {
                    console.log('✅ Audios fusionados exitosamente')
                    resolve()
                } else {
                    console.error('❌ Error en FFmpeg:', errorOutput)
                    reject(new Error(`FFmpeg exited with code ${code}`))
                }
            })

            ffmpeg.on('error', (err) => {
                console.error('❌ Error al ejecutar FFmpeg:', err)
                reject(err)
            })
        })

        // Leer el archivo generado
        const buffer = await readFile(outputPath)

        // Limpiar archivos temporales
        const cleanupPromises = [
            unlink(fileListPath).catch(() => { }),
            unlink(outputPath).catch(() => { })
        ]

        // Limpiar archivos de entrada
        audioFiles.forEach(file => {
            cleanupPromises.push(unlink(file.filepath).catch(() => { }))
        })

        await Promise.all(cleanupPromises)

        // Devolver el archivo en base64
        return {
            file: buffer.toString('base64'),
            name: `audio_fusionado_${timestamp}.mp3`
        }

    } catch (error) {
        // Limpiar archivos en caso de error
        const cleanupPromises = [
            unlink(fileListPath).catch(() => { }),
            unlink(outputPath).catch(() => { })
        ]

        audioFiles.forEach(file => {
            cleanupPromises.push(unlink(file.filepath).catch(() => { }))
        })

        await Promise.all(cleanupPromises)

        console.error('Error fusionando audios:', error)

        throw createError({
            statusCode: 500,
            message: 'Error al fusionar los audios'
        })
    }
})
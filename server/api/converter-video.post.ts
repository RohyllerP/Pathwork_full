// /server/api/converter-video.ts
import { defineEventHandler, readMultipartFormData } from 'h3'
import { exec } from 'child_process'
import { promisify } from 'util'
import { writeFile, unlink, readFile } from 'fs/promises'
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
    const typeField = formData.find(field => field.name === 'type')

    if (!fileField || !typeField) {
        throw createError({ statusCode: 400, message: 'Missing file or type' })
    }

    const conversionType = typeField.data.toString()
    const inputBuffer = fileField.data
    const originalName = fileField.filename || 'video'

    // Determinar extensiones
    const [inputExt, outputExt] = conversionType.split('-to-')

    const tmpDir = os.tmpdir()
    const inputPath = path.join(tmpDir, `input-${Date.now()}.${inputExt}`)
    const outputPath = path.join(tmpDir, `output-${Date.now()}.${outputExt}`)

    try {
        // Escribir archivo de entrada
        await writeFile(inputPath, inputBuffer)

        // Opciones específicas según el formato de salida
        let extraOptions = ''

        switch (outputExt) {
            case 'mp4':
                // Para GIF a MP4, usamos -an (sin audio)
                if (inputExt === 'gif') {
                    // Añadimos el filtro -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2"
                    extraOptions = '-c:v libx264 -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2" -pix_fmt yuv420p -an -movflags +faststart'
                } else {
                    extraOptions = '-c:v libx264 -c:a aac -pix_fmt yuv420p'
                }
                break
            case 'avi':
                if (inputExt === 'gif') {
                    extraOptions = '-c:v mpeg4 -an'
                } else {
                    extraOptions = '-c:v mpeg4 -c:a libmp3lame'
                }
                break
            case 'webm':
                if (inputExt === 'gif') {
                    extraOptions = '-c:v libvpx -an'
                } else {
                    extraOptions = '-c:v libvpx -c:a libvorbis'
                }
                break
            case 'mov':
                if (inputExt === 'gif') {
                    extraOptions = '-c:v libx264 -pix_fmt yuv420p -an'
                } else {
                    extraOptions = '-c:v libx264 -c:a aac'
                }
                break
            case 'mkv':
                if (inputExt === 'gif') {
                    extraOptions = '-c:v libx264 -an'
                } else {
                    extraOptions = '-c:v libx264 -c:a aac'
                }
                break
            case 'gif':
                extraOptions = '-vf "fps=15,scale=480:-1:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse" -loop 0'
                break
            default:
                extraOptions = '-c copy'
        }

        // Comando FFmpeg para convertir video
        const command = `"${FFMPEG_BIN}" -i "${inputPath}" ${extraOptions} -y "${outputPath}"`

        console.log('Ejecutando comando:', command) // Para debug

        // Ejecutar conversión
        const { stdout, stderr } = await execPromise(command)
        console.log('FFmpeg stdout:', stdout)
        console.log('FFmpeg stderr:', stderr)

        // Leer resultado
        const resultBuffer = await readFile(outputPath)
        const base64 = resultBuffer.toString('base64')

        // Limpiar archivos temporales
        await unlink(inputPath)
        await unlink(outputPath)

        const outputName = originalName.replace(/\.[^.]+$/, `.${outputExt}`)

        return {
            file: base64,
            name: outputName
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
            message: 'Error converting video: ' + (error.message || error)
        })
    }
})
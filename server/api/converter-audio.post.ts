import { readMultipartFormData, createError } from 'h3'
import { randomUUID } from 'crypto'
import { join } from 'path'
import fs from 'fs/promises'
import { execFile } from 'child_process'
import { promisify } from 'util'

const execFileAsync = promisify(execFile)
const TMP_DIR = join(process.cwd(), 'tmp')

// Ruta absoluta de FFmpeg en Windows
const FFMPEG_BIN = 'C:\\ffmpeg\\bin\\ffmpeg.exe'  // Ajusta según tu instalación

export type AudioConversionType = 'mp3-to-wav' | 'wav-to-mp3' | 'mp3-to-ogg' | 'ogg-to-mp3' | 'wav-to-flac'

export default defineEventHandler(async (event) => {
  const formData = await readMultipartFormData(event)
  const file = formData?.find(f => f.name === 'file')
  const type = formData?.find(f => f.name === 'type')?.data.toString() as AudioConversionType

  if (!file || !file.data || !type) {
    throw createError({ statusCode: 400, statusMessage: 'Archivo o tipo inválido' })
  }

  const id = randomUUID()
  const extMap: Record<AudioConversionType, string> = {
    'mp3-to-wav': 'wav',
    'wav-to-mp3': 'mp3',
    'mp3-to-ogg': 'ogg',
    'ogg-to-mp3': 'mp3',
    'wav-to-flac': 'flac'
  }

  const inputPath = join(TMP_DIR, `${id}.${file.filename?.split('.').pop()}`)
  const outputPath = join(TMP_DIR, `${id}_converted.${extMap[type]}`)

  await fs.mkdir(TMP_DIR, { recursive: true })
  await fs.writeFile(inputPath, file.data)

  try {
    const ffmpegArgs: string[] = ['-y', '-i', inputPath]

    // Ajustes según tipo de conversión
    switch (type) {
      case 'mp3-to-wav':
      case 'mp3-to-ogg':
        ffmpegArgs.push('-codec:a', type === 'mp3-to-ogg' ? 'libvorbis' : 'pcm_s16le')
        break
      case 'wav-to-mp3':
        ffmpegArgs.push('-codec:a', 'libmp3lame', '-b:a', '192k')
        break
      case 'wav-to-flac':
        ffmpegArgs.push('-codec:a', 'flac')
        break
    }

    ffmpegArgs.push(outputPath)

    await execFileAsync(FFMPEG_BIN, ffmpegArgs)

    const data = await fs.readFile(outputPath)
    return {
      file: Buffer.from(data).toString('base64'),
      name: `${file.filename?.replace(/\.[^/.]+$/, '')}.${extMap[type]}`
    }
  } catch (err) {
    console.error(err)
    throw createError({ statusCode: 500, statusMessage: 'Error convirtiendo el audio' })
  } finally {
    await fs.unlink(inputPath).catch(() => {})
    await fs.unlink(outputPath).catch(() => {})
  }
})

import { writeFile, unlink, readFile } from 'fs/promises'
import { spawn } from 'child_process'
import { tmpdir } from 'os'
import { join } from 'path'

const FFMPEG_BIN = 'C:\\ffmpeg\\bin\\ffmpeg.exe'

export default defineEventHandler(async (event) => {
  const formidable = (await import('formidable')).default
  const form = new formidable.IncomingForm({ keepExtensions: true, multiples: false })

  const data: any = await new Promise((resolve, reject) => {
    form.parse(event.req as any, (err, fields, files) => {
      if (err) reject(err)
      else resolve({ fields, files })
    })
  })

  const file = data.files.file as any
  const start = parseFloat(data.fields.start)
  const end = parseFloat(data.fields.end)

  const inputPath = file.filepath
  const outputPath = join(tmpdir(), `trimmed_${Date.now()}.mp3`)

  await new Promise<void>((resolve, reject) => {
    const ffmpeg = spawn(FFMPEG_BIN, [
      '-i', inputPath,
      '-ss', start.toString(),
      '-to', end.toString(),
      '-c', 'copy',
      outputPath
    ])

    ffmpeg.stderr.on('data', (data) => console.log(data.toString()))
    ffmpeg.on('close', (code) => {
      if (code === 0) resolve()
      else reject(new Error(`FFmpeg exited with code ${code}`))
    })
  })

  // Leer el archivo generado y devolverlo en base64
  const buffer = await readFile(outputPath)

  // Limpiar archivos temporales
  await unlink(inputPath).catch(() => {})
  await unlink(outputPath).catch(() => {})

  return {
    file: buffer.toString('base64'),
    name: 'audio_trimmed.mp3'
  }
})

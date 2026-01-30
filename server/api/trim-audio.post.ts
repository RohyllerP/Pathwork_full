import { writeFile, unlink, readFile } from 'fs/promises'
import { spawn } from 'child_process'
import { tmpdir } from 'os'
import { join } from 'path'
import { formidable } from 'formidable'

const FFMPEG_BIN = 'C:\\ffmpeg\\bin\\ffmpeg.exe'

export default defineEventHandler(async (event) => {
  const form = formidable({ keepExtensions: true, multiples: false })

  // parse devuelve [fields, files]
  const [fields, files] = await form.parse(event.req as any)

  const file = Array.isArray(files.file) ? files.file[0] : files.file
  if (!file) throw new Error('No se recibió archivo')

  const inputPath = (file as any).filepath
  if (!inputPath) throw new Error('Archivo temporal no encontrado')

  let start = Array.isArray(fields.start) ? fields.start[0] : fields.start
  let end = Array.isArray(fields.end) ? fields.end[0] : fields.end
  if (!start || !end) throw new Error('Start y End son requeridos')

  const outputPath = join(tmpdir(), `trimmed_${Date.now()}.mp3`)

  await new Promise<void>((resolve, reject) => {
    const ffmpeg = spawn(FFMPEG_BIN, [
      '-i', inputPath,
      '-ss', start.replace(/-/g, ':'),
      '-to', end.replace(/-/g, ':'),
      '-c', 'copy',
      outputPath
    ])

    ffmpeg.stderr.on('data', (data) => console.log(data.toString()))
    ffmpeg.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`FFmpeg exited with code ${code}`))))
  })

  const buffer = await readFile(outputPath)
  await unlink(inputPath).catch(() => {})
  await unlink(outputPath).catch(() => {})

  return {
    file: buffer.toString('base64'),
    name: 'audio_trimmed.mp3'
  }
})

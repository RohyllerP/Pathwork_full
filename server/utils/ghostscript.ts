import { execFile } from 'child_process'
import { promisify } from 'util'
import path from 'path'
import fs from 'fs/promises'

const execFileAsync = promisify(execFile)

const GS_BIN =
  process.platform === 'win32'
    ? 'gswin64c'
    : 'gs'

export type PdfQuality = 'screen' | 'ebook' | 'printer' | 'prepress'


export async function compressPdf(
  inputPath: string,
  outputPath: string,
  quality: PdfQuality = 'ebook'
) {
  await execFileAsync(GS_BIN, [
    '-sDEVICE=pdfwrite',
    '-dCompatibilityLevel=1.4',
    `-dPDFSETTINGS=/${quality}`,
    '-dNOPAUSE',
    '-dQUIET',
    '-dBATCH',
    `-sOutputFile=${outputPath}`,
    inputPath
  ])
}

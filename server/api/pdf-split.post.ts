
import { PDFDocument } from 'pdf-lib'
import fs from 'fs/promises'
import path from 'path'

export default defineEventHandler(async (event) => {
  try {
    // Leer el formulario con el archivo y las páginas seleccionadas
    const formData = await readMultipartFormData(event)
    
    if (!formData || formData.length < 2) {
      throw createError({
        statusCode: 400,
        message: 'Archivo y páginas requeridos'
      })
    }

    // Extraer el archivo PDF
    const fileEntry = formData.find(entry => entry.name === 'file')
    if (!fileEntry || !fileEntry.data) {
      throw createError({
        statusCode: 400,
        message: 'Archivo PDF no encontrado'
      })
    }

    // Extraer las páginas seleccionadas
    const pagesEntry = formData.find(entry => entry.name === 'pages')
    if (!pagesEntry) {
      throw createError({
        statusCode: 400,
        message: 'Páginas no especificadas'
      })
    }

    const selectedPages = JSON.parse(pagesEntry.data.toString())
    
    if (!Array.isArray(selectedPages) || selectedPages.length === 0) {
      throw createError({
        statusCode: 400,
        message: 'Debe seleccionar al menos una página'
      })
    }

    // Cargar el PDF original
    const pdfDoc = await PDFDocument.load(fileEntry.data)
    
    // Crear un nuevo documento PDF
    const newPdfDoc = await PDFDocument.create()

    // Copiar las páginas seleccionadas al nuevo documento
    // Nota: PDFDocument usa índices base-0, pero el usuario ve base-1
    for (const pageNum of selectedPages) {
      const pageIndex = pageNum - 1 // Convertir a índice base-0
      
      if (pageIndex < 0 || pageIndex >= pdfDoc.getPageCount()) {
        continue // Saltar páginas fuera de rango
      }

      const [copiedPage] = await newPdfDoc.copyPages(pdfDoc, [pageIndex])
      newPdfDoc.addPage(copiedPage)
    }

    // Serializar el nuevo PDF
    const pdfBytes = await newPdfDoc.save()

    // Guardar el archivo temporalmente
    const outputDir = path.join(process.cwd(), 'public', 'temp')
    await fs.mkdir(outputDir, { recursive: true })

    const timestamp = Date.now()
    const fileName = `split-${timestamp}.pdf`
    const outputPath = path.join(outputDir, fileName)

    await fs.writeFile(outputPath, pdfBytes)

    // Opcional: Limpiar archivos antiguos (más de 1 hora)
    cleanOldFiles(outputDir, 3600000)

    return {
      success: true,
      url: `/temp/${fileName}`,
      pages: selectedPages.length,
      message: `PDF creado con ${selectedPages.length} página${selectedPages.length > 1 ? 's' : ''}`
    }

  } catch (error) {
    console.error('Error al dividir PDF:', error)
    throw createError({
      statusCode: 500,
      message: error instanceof Error ? error.message : 'Error al procesar el PDF'
    })
  }
})

// Función para limpiar archivos antiguos
async function cleanOldFiles(directory: string, maxAge: number) {
  try {
    const files = await fs.readdir(directory)
    const now = Date.now()

    for (const file of files) {
      const filePath = path.join(directory, file)
      const stats = await fs.stat(filePath)
      const age = now - stats.mtimeMs

      if (age > maxAge) {
        await fs.unlink(filePath)
        console.log(`Archivo antiguo eliminado: ${file}`)
      }
    }
  } catch (error) {
    console.error('Error al limpiar archivos:', error)
  }
}
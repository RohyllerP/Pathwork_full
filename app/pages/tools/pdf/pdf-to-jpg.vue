<script setup>
import { ref } from 'vue'
import * as pdfjsLib from 'pdfjs-dist'
import pdfWorker from 'pdfjs-dist/build/pdf.worker?url'
import JSZip from 'jszip'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker

const file = ref(null)
const loading = ref(false)
const progress = ref(0)
const totalPages = ref(0)
const images = ref([])

const onFileChange = (e) => {
  file.value = e.target.files[0]
  images.value = []
  progress.value = 0
}

const convertPdfToJpg = async () => {
  if (!file.value) return
  loading.value = true
  images.value = []
  progress.value = 0
  
  try {
    const arrayBuffer = await file.value.arrayBuffer()
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
    totalPages.value = pdf.numPages

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i)
      const viewport = page.getViewport({ scale: 2.0 })
      const canvas = document.createElement('canvas')
      const context = canvas.getContext('2d')
      if (!context) throw new Error('No se pudo obtener el contexto del canvas')

      canvas.width = viewport.width
      canvas.height = viewport.height

      await page.render({ canvasContext: context, viewport }).promise

      const imgData = canvas.toDataURL('image/jpeg', 0.9)
      images.value.push({ name: `pagina-${i}.jpg`, url: imgData })

      // Actualizar progreso en porcentaje
      progress.value = Math.round((i / pdf.numPages) * 100)
    }
  } catch (err) {
    console.error(err)
    alert('Error al convertir el PDF')
  } finally {
    loading.value = false
  }
}

const downloadAll = async () => {
  const zip = new JSZip()
  images.value.forEach((img) => {
    const imageData = img.url.split(',')[1]
    zip.file(img.name, imageData, { base64: true })
  })

  const content = await zip.generateAsync({ type: 'blob' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(content)
  link.download = 'pdf_convertido.zip'
  link.click()
}
</script>

<template>
<section class="pdf-to-jpg">
  <h1>PDF a JPG</h1>
  <p>Convierte cada página de tu PDF en una imagen de alta resolución.</p>

  <div class="card">
    <div class="input-group">
      <label>Selecciona tu PDF</label>
      <input type="file" accept="application/pdf" @change="onFileChange" />
    </div>

    <div v-if="file && images.length === 0" class="actions">
      <button :disabled="loading" @click="convertPdfToJpg" class="btn-primary">
        {{ loading ? `Procesando... ${progress}%` : 'Convertir a JPG' }}
      </button>
    </div>

    <!-- Barra de progreso -->
    <div v-if="loading" class="progress-bar">
      <div class="progress-fill" :style="{ width: progress + '%' }"></div>
      <span class="progress-text">{{ progress }}%</span>
    </div>

    <!-- Resultados -->
    <div v-if="images.length > 0" class="results fade-in">
      <div class="success-header">
        <span>✅ {{ totalPages }} páginas convertidas</span>
        <button @click="downloadAll" class="btn-zip">Descargar todo (.ZIP)</button>
      </div>

      <div class="preview-grid">
        <div v-for="(img, idx) in images" :key="idx" class="preview-item">
          <img :src="img.url" />
          <a :href="img.url" :download="img.name" class="btn-individual">
            Pág {{ idx + 1 }} ↓
          </a>
        </div>
      </div>
    </div>
  </div>
</section>
</template>

<style scoped>
.progress-bar {
  position: relative;
  width: 100%;
  height: 10px;
  background: #eee;
  border-radius: 5px;
  margin: 20px 0;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: #004A8F;
  transition: width 0.2s ease;
}

.progress-text {
  position: absolute;
  right: 10px;
  top: -24px;
  font-size: 14px;
  font-weight: bold;
  color: #004A8F;
}
</style>

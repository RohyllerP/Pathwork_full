<script setup lang="ts">
import { ref, computed } from 'vue'
useHead({
  title: 'Fusionador de Audio | PatchWork'
})
interface AudioFile {
  id: string
  file: File
  name: string
  duration: number
  order: number
}

interface AudioMergeResponse {
  file: string
  name: string
}

// Referencias
const files = ref<AudioFile[]>([])
const processing = ref<boolean>(false)
const resultUrl = ref<string | null>(null)
const resultName = ref<string>('')
const fileInputRef = ref<HTMLInputElement | null>(null)
const draggedIndex = ref<number | null>(null)
const progress = ref(0)
let progressInterval: any = null


// Formatear duración
const formatDuration = (seconds: number): string => {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${String(secs).padStart(2, '0')}`
}

// Calcular duración total
const totalDuration = computed(() => {
  return files.value.reduce((sum, file) => sum + file.duration, 0)
})

// Manejar selección de archivos
const handleFileChange = (e: Event) => {
  const input = e.target as HTMLInputElement
  if (!input.files || input.files.length === 0) return

  const selectedFiles = Array.from(input.files)

  selectedFiles.forEach((file) => {
    const url = URL.createObjectURL(file)
    const audio = new Audio(url)

    audio.addEventListener('loadedmetadata', () => {
      const newFile: AudioFile = {
        id: `${Date.now()}-${Math.random()}`,
        file: file,
        name: file.name,
        duration: audio.duration,
        order: files.value.length
      }

      files.value.push(newFile)
      URL.revokeObjectURL(url)
    })
  })

  // Limpiar input
  input.value = ''
}

// Eliminar archivo
const removeFile = (id: string) => {
  files.value = files.value.filter(f => f.id !== id)
  // Reordenar
  files.value.forEach((file, index) => {
    file.order = index
  })
}

// Mover archivo arriba
const moveUp = (index: number) => {
  if (index === 0) return

  const temp = files.value[index]
  files.value[index] = files.value[index - 1]!
  files.value[index - 1] = temp!

  // Actualizar orden
  files.value.forEach((file, idx) => {
    file.order = idx
  })
}

// Mover archivo abajo
const moveDown = (index: number) => {
  if (index === files.value.length - 1) return

  const temp = files.value[index]
  files.value[index] = files.value[index + 1]!
  files.value[index + 1] = temp!

  // Actualizar orden
  files.value.forEach((file, idx) => {
    file.order = idx
  })
}

// Drag and Drop
const onDragStart = (index: number) => {
  draggedIndex.value = index
}

const onDragOver = (e: DragEvent, index: number) => {
  e.preventDefault()

  if (draggedIndex.value === null || draggedIndex.value === index) return

  const draggedItem = files.value[draggedIndex.value]
  const newFiles = [...files.value]
  newFiles.splice(draggedIndex.value, 1)
  newFiles.splice(index, 0, draggedItem!)

  files.value = newFiles
  draggedIndex.value = index

  // Actualizar orden
  files.value.forEach((file, idx) => {
    file.order = idx
  })
}

const onDragEnd = () => {
  draggedIndex.value = null
}

// Fusionar audios
const mergeAudios = async () => {
  if (files.value.length < 2) {
    alert('Necesitas al menos 2 archivos de audio para fusionar')
    return
  }

  processing.value = true
  progress.value = 0

  // ⏳ progreso simulado
  progressInterval = setInterval(() => {
    if (progress.value < 90) {
      progress.value += Math.random() * 6
    }
  }, 300)
  try {
    const formData = new FormData()

    // Agregar archivos en orden
    files.value.forEach((audioFile, index) => {
      formData.append(`file${index}`, audioFile.file)
    })

    formData.append('count', files.value.length.toString())

    const res = await $fetch<AudioMergeResponse>('/api/merge-audio', {
      method: 'POST',
      body: formData
    })
     // ✅ terminado
    progress.value = 100
    clearInterval(progressInterval)

    // Convertir base64 a blob
    const binary = atob(res.file)
    const len = binary.length
    const bytes = new Uint8Array(len)
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i)
    }
    const blob = new Blob([bytes], { type: 'audio/mpeg' })

    resultUrl.value = URL.createObjectURL(blob)
    resultName.value = res.name

  } catch (err) {
    clearInterval(progressInterval)
    console.error(err)
    alert('Error fusionando los audios')
  } finally {
    setTimeout(() => {
      processing.value = false
      progress.value = 0
    }, 500)
  }
}

// Limpiar todo
const clearAll = () => {
  files.value = []
  resultUrl.value = null
}
</script>

<template>
  <section class="audio-merger">
    <h1>Fusionador de Audios</h1>

    <!-- Upload Section -->
    <div class="upload-section">
      <input ref="fileInputRef" type="file" accept="audio/*" multiple @change="handleFileChange" class="file-input" />
      <button @click="fileInputRef?.click()" class="btn-upload">
        📁 Seleccionar Audios (Múltiples)
      </button>
      <p class="upload-hint">Puedes seleccionar varios archivos a la vez</p>
    </div>

    <!-- Lista de Archivos -->
    <div v-if="files.length > 0" class="files-container">
      <div class="files-header">
        <h2>Archivos seleccionados ({{ files.length }})</h2>
        <button @click="clearAll" class="btn-clear">🗑️ Limpiar todo</button>
      </div>

      <div class="files-list">
        <div v-for="(audioFile, index) in files" :key="audioFile.id" class="file-item"
          :class="{ 'dragging': draggedIndex === index }" draggable="true" @dragstart="onDragStart(index)"
          @dragover="(e) => onDragOver(e, index)" @dragend="onDragEnd">
          <div class="file-order">
            <span class="order-number">{{ index + 1 }}</span>
          </div>

          <div class="file-info">
            <div class="file-name">{{ audioFile.name }}</div>
            <div class="file-duration">{{ formatDuration(audioFile.duration) }}</div>
          </div>

          <div class="file-actions">
            <button @click="moveUp(index)" :disabled="index === 0" class="btn-action" title="Mover arriba">
              ⬆️
            </button>
            <button @click="moveDown(index)" :disabled="index === files.length - 1" class="btn-action"
              title="Mover abajo">
              ⬇️
            </button>
            <button @click="removeFile(audioFile.id)" class="btn-action btn-remove" title="Eliminar">
              ❌
            </button>
          </div>
        </div>
      </div>

      <!-- Información Total -->
      <div class="total-info">
        <div class="total-item">
          <span class="total-label">Total de archivos:</span>
          <span class="total-value">{{ files.length }}</span>
        </div>
        <div class="total-item">
          <span class="total-label">Duración total:</span>
          <span class="total-value">{{ formatDuration(totalDuration) }}</span>
        </div>
      </div>

      <!-- Botón de Fusionar -->
      <button @click="mergeAudios" :disabled="processing || files.length < 2" class="btn-merge">
        {{ processing ? '🔄 Fusionando...' : '🔗 Fusionar Audios' }}
      </button>
      <!-- Barra de progreso -->
<div
  v-if="processing && progress > 0 && !resultUrl"
  class="progress-container"
>
  <div class="progress-bar">
    <div
      class="progress-fill"
      :style="{ width: progress + '%' }"
    ></div>
  </div>
  <p class="progress-text">{{ Math.round(progress) }}%</p>
</div>

      <!-- Botón de Descarga -->
      <a v-if="resultUrl" :href="resultUrl" :download="resultName" class="btn-download">
        💾 Descargar Audio Fusionado
      </a>
    </div>

    <!-- Estado Vacío -->
    <div v-else class="empty-state">
      <div class="empty-icon">🎵</div>
      <p class="empty-text">No hay archivos seleccionados</p>
      <p class="empty-hint">Selecciona 2 o más archivos para fusionar</p>
    </div>
  </section>
</template>

<style scoped>
  .progress-container {
  margin: 20px 0;
}

.progress-bar {
  width: 100%;
  height: 30px;
  background: #e0e0e0;
  border-radius: 15px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #004A8F, #0066CC);
  transition: width 0.3s ease;
  border-radius: 15px;
}

.progress-text {
  margin-top: 10px;
  font-weight: bold;
  color: #004A8F;
  font-size: 18px;
  text-align: center;
}

.audio-merger {
  max-width: 700px;
  margin: 50px auto;
  padding: 30px;
  background: #ffffff;
  border-radius: 16px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
}

h1 {
  text-align: center;
  color: #1a1a1a;
  font-size: 28px;
  font-weight: 700;
  margin-bottom: 30px;
}

h2 {
  font-size: 18px;
  font-weight: 600;
  color: #1a1a1a;
  margin: 0;
}

/* Upload Section */
.upload-section {
  margin-bottom: 30px;
}

.file-input {
  display: none;
}

.btn-upload {
  width: 100%;
  padding: 14px 20px;
  background: linear-gradient(135deg, #004A8F 0%, #0066CC 100%);
  color: white;
  border: none;
  border-radius: 10px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 4px 12px rgba(0, 74, 143, 0.3);
}

.btn-upload:hover {
  background: linear-gradient(135deg, #003A7F 0%, #0055BB 100%);
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(0, 74, 143, 0.4);
}

.btn-upload:active {
  transform: translateY(0);
}

.upload-hint {
  text-align: center;
  margin-top: 10px;
  font-size: 13px;
  color: #6c757d;
}

/* Files Container */
.files-container {
  margin-top: 25px;
}

.files-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.btn-clear {
  padding: 8px 16px;
  background: #dc3545;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
}

.btn-clear:hover {
  background: #c82333;
  transform: translateY(-1px);
}

/* Files List */
.files-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 20px;
}

.file-item {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 15px;
  background: #f8f9fa;
  border: 2px solid #dee2e6;
  border-radius: 10px;
  transition: all 0.3s ease;
  cursor: move;
}

.file-item:hover {
  background: #e9ecef;
  border-color: #004A8F;
  box-shadow: 0 2px 8px rgba(0, 74, 143, 0.2);
}

.file-item.dragging {
  opacity: 0.5;
  transform: scale(0.98);
}

.file-order {
  flex-shrink: 0;
  width: 35px;
  height: 35px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #004A8F 0%, #0066CC 100%);
  color: white;
  border-radius: 8px;
  font-weight: 700;
  font-size: 16px;
}

.file-info {
  flex: 1;
  min-width: 0;
}

.file-name {
  font-weight: 600;
  color: #1a1a1a;
  font-size: 15px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.file-duration {
  font-size: 13px;
  color: #6c757d;
  margin-top: 4px;
}

.file-actions {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
}

.btn-action {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: white;
  border: 2px solid #dee2e6;
  border-radius: 8px;
  font-size: 16px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.btn-action:hover:not(:disabled) {
  background: #004A8F;
  border-color: #004A8F;
  transform: translateY(-2px);
  box-shadow: 0 2px 8px rgba(0, 74, 143, 0.3);
}

.btn-action:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.btn-remove:hover:not(:disabled) {
  background: #dc3545;
  border-color: #dc3545;
}

/* Total Info */
.total-info {
  display: flex;
  justify-content: space-around;
  padding: 15px;
  background: linear-gradient(135deg, rgba(0, 74, 143, 0.1) 0%, rgba(0, 102, 204, 0.1) 100%);
  border-radius: 10px;
  margin-bottom: 20px;
  border: 1px solid rgba(0, 74, 143, 0.2);
}

.total-item {
  text-align: center;
}

.total-label {
  display: block;
  font-size: 13px;
  color: #6c757d;
  margin-bottom: 5px;
}

.total-value {
  display: block;
  font-size: 20px;
  font-weight: 700;
  color: #004A8F;
}

/* Action Buttons */
.btn-merge {
  width: 100%;
  padding: 14px 20px;
  background: linear-gradient(135deg, #28a745 0%, #20c997 100%);
  color: white;
  border: none;
  border-radius: 10px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  margin-bottom: 15px;
  box-shadow: 0 4px 12px rgba(40, 167, 69, 0.3);
}

.btn-merge:hover:not(:disabled) {
  background: linear-gradient(135deg, #218838 0%, #1aa179 100%);
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(40, 167, 69, 0.4);
}

.btn-merge:active:not(:disabled) {
  transform: translateY(0);
}

.btn-merge:disabled {
  background: linear-gradient(135deg, #6c757d 0%, #5a6268 100%);
  cursor: not-allowed;
  opacity: 0.6;
}

.btn-download {
  display: block;
  width: 100%;
  padding: 14px 20px;
  background: linear-gradient(135deg, #004A8F 0%, #0066CC 100%);
  color: white;
  border: none;
  border-radius: 10px;
  font-size: 16px;
  font-weight: 600;
  text-align: center;
  text-decoration: none;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 4px 12px rgba(0, 74, 143, 0.3);
}

.btn-download:hover {
  background: linear-gradient(135deg, #003A7F 0%, #0055BB 100%);
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(0, 74, 143, 0.4);
}

.btn-download:active {
  transform: translateY(0);
}

/* Empty State */
.empty-state {
  text-align: center;
  padding: 60px 20px;
  background: #f8f9fa;
  border-radius: 12px;
  border: 2px dashed #dee2e6;
}

.empty-icon {
  font-size: 64px;
  margin-bottom: 15px;
}

.empty-text {
  font-size: 18px;
  font-weight: 600;
  color: #1a1a1a;
  margin: 0 0 10px 0;
}

.empty-hint {
  font-size: 14px;
  color: #6c757d;
  margin: 0;
}

/* Responsive */
@media (max-width: 640px) {
  .audio-merger {
    margin: 20px;
    padding: 20px;
  }

  h1 {
    font-size: 24px;
  }

  .files-header {
    flex-direction: column;
    gap: 10px;
    align-items: stretch;
  }

  .file-item {
    flex-wrap: wrap;
  }

  .file-actions {
    width: 100%;
    justify-content: center;
  }

  .total-info {
    flex-direction: column;
    gap: 15px;
  }
}
</style>
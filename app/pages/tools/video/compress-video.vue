<script setup lang="ts">
import { ref } from 'vue'
useHead({
  title: 'Comprimir Video | PatchWork'
})
interface CompressionOption {
  value: string
  label: string
}

interface Props {
  title?: string
  compressions?: CompressionOption[]
  defaultCompression?: string
  apiEndpoint?: string
}

const props = withDefaults(defineProps<Props>(), {
  title: 'Compresor de Video',
  compressions: () => [
    { value: 'high', label: 'Alta Calidad (menos compresión)' },
    { value: 'medium', label: 'Calidad Media (compresión balanceada)' },
    { value: 'low', label: 'Baja Calidad (máxima compresión)' }
  ],
  apiEndpoint: '/api/compress-video',
  defaultCompression: 'medium'
})

const file = ref<File | null>(null)
const processing = ref(false)
const resultUrl = ref<string | null>(null)
const resultName = ref<string>('compressed')
const progress = ref<number>(0)
const compressionType = ref<string>(props.defaultCompression)
const originalSize = ref<number>(0)
const compressedSize = ref<number>(0)

interface CompressResponse {
  file: string
  name: string
  originalSize: number
  compressedSize: number
}

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
}

const getSavingsPercentage = (): number => {
  if (originalSize.value === 0) return 0
  return Math.round(((originalSize.value - compressedSize.value) / originalSize.value) * 100)
}

const onChange = (e: Event) => {
  const input = e.target as HTMLInputElement
  if (!input.files || input.files.length === 0) return
  file.value = input.files[0]!
  originalSize.value = input.files[0]!.size
  resultUrl.value = null
  progress.value = 0
  compressedSize.value = 0
}

const compress = async () => {
  if (!file.value) return
  processing.value = true
  progress.value = 0

  try {
    const formData = new FormData()
    formData.append('file', file.value)
    formData.append('quality', compressionType.value)

    // Simular progreso mientras se procesa
    const progressInterval = setInterval(() => {
      if (progress.value < 90) {
        progress.value += Math.random() * 10
      }
    }, 500)

    const res = await $fetch<CompressResponse>(props.apiEndpoint, {
      method: 'POST',
      body: formData
    })

    clearInterval(progressInterval)
    progress.value = 100

    const binary = atob(res.file)
    const len = binary.length
    const bytes = new Uint8Array(len)
    for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i)

    const blob = new Blob([bytes], { type: 'video/*' })
    resultUrl.value = URL.createObjectURL(blob)
    resultName.value = res.name
    compressedSize.value = res.compressedSize

    // Ocultar barra de progreso después de un momento
    setTimeout(() => {
      progress.value = 0
    }, 1000)
  } catch (err) {
    console.error(err)
    alert('Error durante la compresión')
    progress.value = 0
  } finally {
    processing.value = false
  }
}
</script>

<template>
  <section class="video-compressor">
    <h1>{{ title }}</h1>

    <input type="file" accept="video/*" @change="onChange" />

    <div v-if="file" class="file-info">
      <p><strong>Archivo:</strong> {{ file.name }}</p>
      <p><strong>Tamaño original:</strong> {{ formatFileSize(originalSize) }}</p>
    </div>

    <select v-model="compressionType">
      <option 
        v-for="option in compressions" 
        :key="option.value" 
        :value="option.value"
      >
        {{ option.label }}
      </option>
    </select>

    <button :disabled="processing || !file" @click="compress">
      {{ processing ? 'Comprimiendo...' : 'Comprimir Video' }}
    </button>

    <!-- Barra de progreso -->
    <div v-if="processing && progress > 0 && !resultUrl" class="progress-container">
      <div class="progress-bar">
        <div class="progress-fill" :style="{ width: progress + '%' }"></div>
      </div>
      <p class="progress-text">{{ Math.round(progress) }}%</p>
    </div>

    <!-- Resultado -->
    <div v-if="resultUrl" class="result-container">
      <div class="size-comparison">
        <div class="size-item">
          <span class="size-label">Original:</span>
          <span class="size-value">{{ formatFileSize(originalSize) }}</span>
        </div>
        <div class="size-item">
          <span class="size-label">Comprimido:</span>
          <span class="size-value compressed">{{ formatFileSize(compressedSize) }}</span>
        </div>
        <div class="savings">
          <span class="savings-badge">Ahorraste {{ getSavingsPercentage() }}%</span>
        </div>
      </div>

      <a :href="resultUrl" :download="resultName" class="btn-download">
        Descargar Video Comprimido
      </a>
    </div>
  </section>
</template>

<style scoped>
.video-compressor { 
  max-width: 500px; 
  margin: 50px auto; 
  text-align: center; 
  padding: 20px;
}

h1 {
  color: #004A8F;
  margin-bottom: 25px;
}

input, select { 
  margin: 10px 0; 
  width: 100%; 
  padding: 10px; 
  border-radius: 4px;
  border: 1px solid #ccc;
  font-size: 14px;
}

.file-info {
  background: #f5f5f5;
  padding: 12px;
  border-radius: 8px;
  margin: 15px 0;
  text-align: left;
}

.file-info p {
  margin: 5px 0;
  font-size: 14px;
  color: #333;
}

button { 
  padding: 12px 20px; 
  background: #004A8F; 
  color: white; 
  border: none; 
  border-radius: 8px; 
  cursor: pointer; 
  font-weight: bold; 
  width: 100%; 
  margin: 15px 0;
  font-size: 16px;
  transition: all 0.2s;
}

button:hover:not(:disabled) {
  background: #003870;
  transform: translateY(-1px);
}

button:disabled { 
  opacity: 0.5; 
  cursor: not-allowed; 
  transform: none;
}

.progress-container {
  margin: 25px 0;
}

.progress-bar {
  width: 100%;
  height: 35px;
  background: #e0e0e0;
  border-radius: 17px;
  overflow: hidden;
  position: relative;
  box-shadow: inset 0 2px 4px rgba(0,0,0,0.1);
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #004A8F, #0066CC);
  transition: width 0.3s ease;
  border-radius: 17px;
}

.progress-text {
  margin-top: 10px;
  font-weight: bold;
  color: #004A8F;
  font-size: 20px;
}

.result-container {
  margin-top: 25px;
}

.size-comparison {
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  padding: 20px;
  border-radius: 12px;
  margin-bottom: 15px;
}

.size-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: 8px 0;
  padding: 8px 0;
}

.size-label {
  font-weight: 600;
  color: #555;
}

.size-value {
  font-weight: bold;
  color: #004A8F;
  font-size: 16px;
}

.size-value.compressed {
  color: #28a745;
}

.savings {
  margin-top: 15px;
  padding-top: 15px;
  border-top: 2px solid rgba(255,255,255,0.5);
}

.savings-badge {
  display: inline-block;
  background: #28a745;
  color: white;
  padding: 8px 20px;
  border-radius: 20px;
  font-weight: bold;
  font-size: 16px;
}

.btn-download { 
  display: inline-block; 
  background: #28a745; 
  color: white; 
  padding: 12px 20px; 
  border-radius: 8px; 
  font-weight: bold; 
  text-decoration: none; 
  width: 100%; 
  text-align: center; 
  font-size: 16px;
  transition: all 0.2s;
}

.btn-download:hover {
  background: #218838;
  transform: translateY(-1px);
}
</style>
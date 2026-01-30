<script setup lang="ts">
import { ref } from 'vue'
useHead({
  title: 'Convertidor de Video | PatchWork'
})
interface ConversionOption {
  value: string
  label: string
}

interface Props {
  title?: string
  conversions: ConversionOption[]
  defaultConversion?: string
  apiEndpoint?: string
  acceptType?: string
}

const props = withDefaults(defineProps<Props>(), {
  title: 'Convertidor de Video',
  apiEndpoint: '/api/converter-video',
  acceptType: 'video/*'
})

const file = ref<File | null>(null)
const processing = ref(false)
const resultUrl = ref<string | null>(null)
const resultName = ref<string>('converted')
const progress = ref<number>(0)
const conversionType = ref<string>(props.defaultConversion || props.conversions[0]?.value || '')

interface ConvertResponse {
  file: string
  name: string
}

const onChange = (e: Event) => {
  const input = e.target as HTMLInputElement
  if (!input.files || input.files.length === 0) return
  file.value = input.files[0]!
  resultUrl.value = null
  progress.value = 0
}

const convert = async () => {
  if (!file.value) return
  processing.value = true
  progress.value = 0

  try {
    const formData = new FormData()
    formData.append('file', file.value)
    formData.append('type', conversionType.value)

    // Simular progreso mientras se procesa
    const progressInterval = setInterval(() => {
      if (progress.value < 90) {
        progress.value += Math.random() * 10
      }
    }, 500)

    const res = await $fetch<ConvertResponse>(props.apiEndpoint, {
      method: 'POST',
      body: formData
    })

    clearInterval(progressInterval)
    progress.value = 100

    const binary = atob(res.file)
    const len = binary.length
    const bytes = new Uint8Array(len)
    for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i)

    const mimeType = props.acceptType === 'video/*' ? 'video/*' : 'audio/*'
    const blob = new Blob([bytes], { type: mimeType })
    resultUrl.value = URL.createObjectURL(blob)
    resultName.value = res.name

    // Ocultar barra de progreso después de un momento
    setTimeout(() => {
      progress.value = 0
    }, 1000)
  } catch (err) {
    console.error(err)
    alert('Error durante la conversión')
    progress.value = 0
  } finally {
    processing.value = false
  }
}
</script>

<template>
  <section class="media-convert">
    <h1>{{ title }}</h1>

    <input type="file" :accept="acceptType" @change="onChange" />

    <select v-model="conversionType">
      <option 
        v-for="option in conversions" 
        :key="option.value" 
        :value="option.value"
      >
        {{ option.label }}
      </option>
    </select>

    <button :disabled="processing || !file" @click="convert">
      {{ processing ? 'Convirtiendo...' : 'Convertir' }}
    </button>

    <!-- Barra de progreso -->
    <div v-if="processing && progress > 0 && !resultUrl" class="progress-container">
      <div class="progress-bar">
        <div class="progress-fill" :style="{ width: progress + '%' }"></div>
      </div>
      <p class="progress-text">{{ Math.round(progress) }}%</p>
    </div>

    <a v-if="resultUrl" :href="resultUrl" :download="resultName" class="btn-download">
      Descargar Archivo
    </a>
  </section>
</template>

<style scoped>
.media-convert { 
  max-width: 400px; 
  margin: 50px auto; 
  text-align: center; 
}

input, select { 
  margin: 10px 0; 
  width: 100%; 
  padding: 8px; 
  border-radius: 4px;
  border: 1px solid #ccc;
}

button { 
  padding: 10px 16px; 
  background: #004A8F; 
  color: white; 
  border: none; 
  border-radius: 8px; 
  cursor: pointer; 
  font-weight: bold; 
  width: 100%; 
  margin-bottom: 15px;
  transition: opacity 0.2s;
}

button:hover:not(:disabled) {
  opacity: 0.9;
}

button:disabled { 
  opacity: 0.5; 
  cursor: not-allowed; 
}

.progress-container {
  margin: 20px 0;
}

.progress-bar {
  width: 100%;
  height: 30px;
  background: #e0e0e0;
  border-radius: 15px;
  overflow: hidden;
  position: relative;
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
}

.btn-download { 
  display: inline-block; 
  margin-top: 15px; 
  background: #28a745; 
  color: white; 
  padding: 10px 16px; 
  border-radius: 8px; 
  font-weight: bold; 
  text-decoration: none; 
  width: 100%; 
  text-align: center; 
  transition: opacity 0.2s;
}

.btn-download:hover {
  opacity: 0.9;
}
</style>
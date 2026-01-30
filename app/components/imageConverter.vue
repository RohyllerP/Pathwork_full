<script setup>
import { ref } from 'vue'

const props = defineProps({
  title: String,
  description: String,
  fromFormat: String,
  toFormat: String,
  accept: String
})

useHead({
  title: `${props.title} | PatchWork`
})

const file = ref(null)
const loading = ref(false)
const resultUrl = ref(null)
const progress = ref(0) // <-- barra de progreso

const onFileChange = (e) => {
  file.value = e.target.files[0]
  progress.value = 0
}

const upload = () => {
  if (!file.value) return
  loading.value = true
  resultUrl.value = null
  progress.value = 0

  const formData = new FormData()
  formData.append('file', file.value)

  // Usando XMLHttpRequest para capturar progreso
  const xhr = new XMLHttpRequest()
  xhr.open('POST', `/api/convert-image?format=${props.toFormat}`)

  // Evento de progreso
  xhr.upload.onprogress = (event) => {
    if (event.lengthComputable) {
      progress.value = Math.round((event.loaded / event.total) * 100)
    }
  }

  xhr.onload = () => {
    if (xhr.status >= 200 && xhr.status < 300) {
      const response = JSON.parse(xhr.responseText)
      resultUrl.value = response.url
    } else {
      alert('Error al convertir el archivo')
    }
    loading.value = false
  }

  xhr.onerror = () => {
    alert('Error al convertir el archivo')
    loading.value = false
  }

  xhr.send(formData)
}
</script>

<template>
  <section class="tool">
    <h1>{{ title }}</h1>
    <p>{{ description }}</p>

    <input type="file" :accept="accept" @change="onFileChange" />

    <button :disabled="loading || !file" @click="upload">
      {{ loading ? `Convirtiendo... ${progress}%` : 'Convertir' }}
    </button>

    <!-- Barra de progreso -->
    <div v-if="loading" class="progress-bar">
      <div class="progress-fill" :style="{ width: progress + '%' }"></div>
    </div>

    <a v-if="resultUrl" :href="resultUrl" :download="`resultado.${toFormat}`">
      Descargar {{ toFormat.toUpperCase() }}
    </a>
  </section>
</template>

<style scoped>
  .tool { max-width: 420px; margin: 60px auto; padding: 24px; text-align: center; } h1 { color: #004A8F; margin-bottom: 8px; } input { margin: 20px 0; }
  button { background: #004A8F; color: white; border: none; padding: 10px 18px; border-radius: 6px; cursor: pointer; } button:disabled { opacity: 0.6; cursor: not-allowed; } a { display: block; margin-top: 20px; color: #004A8F; font-weight: 500; }
.progress-bar {
  width: 100%;
  height: 8px;
  background: #eee;
  border-radius: 4px;
  margin: 12px 0;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: #004A8F;
  transition: width 0.2s ease;
}
</style>

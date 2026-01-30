<script setup lang="ts">
import { ref } from 'vue'

useHead({
  title: 'Convertidor de Audio | PatchWork'
})

const file = ref<File | null>(null)
const processing = ref(false)
const progress = ref(0)
const resultUrl = ref<string | null>(null)
const resultName = ref<string>('converted.mp3')

const conversionType = ref<
  'mp3-to-wav' | 'wav-to-mp3' | 'mp3-to-ogg' | 'wav-to-flac'
>('wav-to-mp3')

interface AudioConvertResponse {
  file: string
  name: string
}

const onChange = (e: Event) => {
  const input = e.target as HTMLInputElement
  if (!input.files?.length) return
  file.value = input.files[0]!
  resultUrl.value = null
  progress.value = 0
}

const convert = () => {
  if (!file.value) return

  processing.value = true
  progress.value = 0
  resultUrl.value = null

  const formData = new FormData()
  formData.append('file', file.value)
  formData.append('type', conversionType.value)

  const xhr = new XMLHttpRequest()
  xhr.open('POST', '/api/converter-audio')

  // 📊 PROGRESO REAL (subida)
  xhr.upload.onprogress = (event) => {
    if (event.lengthComputable) {
      progress.value = Math.round((event.loaded / event.total) * 100)
    }
  }

  xhr.onload = () => {
    processing.value = false

    if (xhr.status < 200 || xhr.status >= 300) {
      alert('Error convirtiendo el audio')
      return
    }

    const res = JSON.parse(xhr.responseText) as AudioConvertResponse

    // ⛔ IMPORTANTE: base64 correcto
    const binary = atob(res.file)
    const bytes = new Uint8Array(binary.length)

    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i)
    }

    const blob = new Blob([bytes], { type: 'audio/*' })
    resultUrl.value = URL.createObjectURL(blob)
    resultName.value = res.name
    progress.value = 100
  }

  xhr.onerror = () => {
    processing.value = false
    alert('Error de red al convertir el audio')
  }

  xhr.send(formData)
}
</script>
<template>
  <section class="audio-convert">
    <h1>Convertidor de Audio</h1>

    <input type="file" accept="audio/*" @change="onChange" />

    <select v-model="conversionType">
      <option value="mp3-to-wav">MP3 → WAV</option>
      <option value="wav-to-mp3">WAV → MP3</option>
      <option value="mp3-to-ogg">MP3 → OGG</option>
      <option value="wav-to-flac">WAV → FLAC</option>
    </select>

    <button :disabled="processing || !file" @click="convert">
      {{ processing ? `Convirtiendo... ${progress}%` : 'Convertir' }}
    </button>

    <!-- PROGRESS BAR -->
    <div v-if="processing" class="progress-bar">
      <div class="progress-fill" :style="{ width: progress + '%' }"></div>
    </div>

    <a
      v-if="resultUrl"
      :href="resultUrl"
      :download="resultName"
      class="btn-download"
    >
      Descargar Archivo
    </a>
  </section>
</template>
<style scoped>
  .audio-convert { max-width: 400px; margin: 50px auto; text-align: center; } input, select { margin: 10px 0; width: 100%; padding: 8px; } button { padding: 10px 16px; background: #004A8F; color: white; border: none; border-radius: 8px; cursor: pointer; font-weight: bold; width: 100%; } button:disabled { opacity: 0.5; cursor: not-allowed; } .btn-download { display: inline-block; margin-top: 15px; background: #28a745; color: white; padding: 10px 16px; border-radius: 8px; font-weight: bold; text-decoration: none; width: 100%; text-align: center; }
  .progress-bar {
  width: 100%;
  height: 8px;
  background: #eee;
  border-radius: 4px;
  margin-top: 12px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: #004A8F;
  transition: width 0.2s ease;
}

</style>
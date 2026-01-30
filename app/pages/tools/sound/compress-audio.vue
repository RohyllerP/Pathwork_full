<script setup lang="ts">
import { ref } from 'vue'

const file = ref<File | null>(null)
const result = ref<string | null>(null)
const loading = ref(false)
const progress = ref(0)
const bitrate = ref(128) // kbps

const onFileChange = (e: Event) => {
  const target = e.target as HTMLInputElement
  file.value = target.files?.[0] || null
  result.value = null
  progress.value = 0
}

const compressAudio = () => {
  if (!file.value) return

  loading.value = true
  progress.value = 0
  result.value = null

  const formData = new FormData()
  formData.append('file', file.value)
  formData.append('bitrate', bitrate.value.toString())

  const xhr = new XMLHttpRequest()
  xhr.open('POST', '/api/compress-audio')

  // 📊 PROGRESO REAL (subida)
  xhr.upload.onprogress = (event) => {
    if (event.lengthComputable) {
      progress.value = Math.round((event.loaded / event.total) * 100)
    }
  }

  xhr.onload = () => {
    loading.value = false

    if (xhr.status < 200 || xhr.status >= 300) {
      alert('Error al comprimir el audio')
      return
    }

    const res = JSON.parse(xhr.responseText) as {
      file: string
      name: string
    }

    const binary = atob(res.file)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i)
    }

    const blob = new Blob([bytes], { type: 'audio/mpeg' })
    result.value = URL.createObjectURL(blob)
    progress.value = 100
  }

  xhr.onerror = () => {
    loading.value = false
    alert('Error de red durante la compresión')
  }

  xhr.send(formData)
}
</script>


<template>
  <section class="audio-tool">
    <h1>Comprimir Audio</h1>
    <p>Reduce el tamaño de tu audio manteniendo la calidad.</p>

    <div class="card">
      <div class="input-group">
        <label>Selecciona un archivo</label>
        <input type="file" accept="audio/*" @change="onFileChange" />
      </div>

      <div v-if="file" class="controls">
        <label>Bitrate deseado: {{ bitrate }} kbps</label>
        <input
          type="range"
          min="32"
          max="320"
          step="16"
          v-model="bitrate"
        />

        <button
          @click="compressAudio"
          :disabled="loading"
          class="btn-primary"
        >
          {{ loading ? `Procesando... ${progress}%` : 'Comprimir Audio' }}
        </button>

        <!-- PROGRESS BAR -->
        <div v-if="loading" class="progress-bar">
          <div
            class="progress-fill"
            :style="{ width: progress + '%' }"
          ></div>
        </div>
      </div>

      <div v-if="result" class="result">
        <audio :src="result" controls></audio>
        <a
          :href="result"
          download="audio_compressed.mp3"
          class="btn-download"
        >
          Descargar Audio
        </a>
      </div>
    </div>
  </section>
</template>


<style scoped>
.audio-tool {
  max-width: 550px;
  margin: 50px auto;
  text-align: center;
  font-family: Arial, sans-serif;
}

h1 {
  margin-bottom: 8px;
  font-size: 1.8rem;
  color: #004a8f;
}

p {
  margin-bottom: 25px;
  color: #555;
}

.card {
  background: white;
  padding: 25px 30px;
  border-radius: 16px;
  box-shadow: 0 8px 25px rgba(0,0,0,0.1);
}

.input-group {
  margin-bottom: 20px;
  text-align: left;
}

.input-group label {
  display: block;
  margin-bottom: 6px;
  font-weight: bold;
  font-size: 14px;
}

.input-group input[type="file"] {
  width: 100%;
}

.controls {
  margin-top: 15px;
}

.controls label {
  display: block;
  margin-bottom: 8px;
  font-size: 14px;
  color: #333;
}

input[type="range"] {
  width: 100%;
  margin-bottom: 15px;
  cursor: pointer;
}

.btn-primary {
  width: 100%;
  padding: 12px;
  background: #004a8f;
  color: white;
  border: none;
  border-radius: 8px;
  font-weight: bold;
  cursor: pointer;
  transition: background 0.3s ease;
}

.btn-primary:disabled {
  background: #999;
  cursor: not-allowed;
}

.btn-primary:hover:not(:disabled) {
  background: #0066d6;
}

.result {
  margin-top: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  align-items: center;
}

audio {
  width: 100%;
  border-radius: 8px;
}

.btn-download {
  display: inline-block;
  background: #28a745;
  color: white;
  padding: 10px 18px;
  border-radius: 8px;
  text-decoration: none;
  font-weight: bold;
  transition: background 0.3s ease;
}

.btn-download:hover {
  background: #218838;
}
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
  background: #004a8f;
  transition: width 0.2s ease;
}
</style>

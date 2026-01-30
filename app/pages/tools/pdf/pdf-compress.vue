<script setup>
const file = ref(null)
const quality = ref(50) 
const loading = ref(false)
const result = ref(null)
const progress = ref(0)

const onFileChange = (e) => {
  file.value = e.target.files[0]
  result.value = null
  progress.value = 0
}

const formatSize = (bytes) => {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

const compressPdf = async () => {
  if (!file.value) return
  loading.value = true
  progress.value = 0

  const formData = new FormData()
  formData.append('file', file.value)
  formData.append('quality', (quality.value / 100).toString())

  try {
    // Simular progreso mientras se procesa
    const progressInterval = setInterval(() => {
      if (progress.value < 90) {
        progress.value += Math.random() * 15
      }
    }, 300)

    const res = await $fetch('/api/pdf-compress', {
      method: 'POST',
      body: formData
    })

    clearInterval(progressInterval)
    progress.value = 100
    result.value = res

    // Ocultar barra de progreso después de un momento
    setTimeout(() => {
      progress.value = 0
    }, 1000)
  } catch (e) {
    alert('Error al comprimir el PDF')
    progress.value = 0
  } finally {
    loading.value = false
  }
}

const downloadPdf = () => {
  if (!result.value?.file) return

  const byteCharacters = atob(result.value.file)
  const byteNumbers = new Array(byteCharacters.length)

  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i)
  }

  const blob = new Blob([new Uint8Array(byteNumbers)], {
    type: 'application/pdf'
  })

  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'compressed.pdf'
  a.click()

  URL.revokeObjectURL(url)
}
</script>

<template>
  <section class="compress-tool">
    <h1>Comprimir PDF</h1>
    <p>Reduce el tamaño de tu archivo manteniendo la legibilidad.</p>

    <div class="card">
      <div class="input-group">
        <label>Selecciona tu PDF</label>
        <br />
        <input type="file" accept="application/pdf" @change="onFileChange" />
      </div>

      <div v-if="file" class="settings fade-in">
        <div class="file-info">
          <p><strong>Archivo:</strong> {{ file.name }}</p>
          <p><strong>Tamaño:</strong> {{ formatSize(file.size) }}</p>
        </div>

        <div class="quality-control">
          <div class="labels">
            <span>Menor peso</span>
            <span>Nivel de compresión: {{ quality }}%</span>
            <span>Mejor calidad</span>
          </div>
          <input type="range" v-model="quality" min="10" max="90" step="10" />
        </div>

        <button :disabled="loading" @click="compressPdf" class="btn-compress">
          {{ loading ? 'Comprimiendo...' : 'Optimizar PDF' }}
        </button>

        <!-- Barra de progreso -->
        <div v-if="loading && progress > 0 && !result" class="progress-container fade-in">
          <div class="progress-bar">
            <div class="progress-fill" :style="{ width: progress + '%' }"></div>
          </div>
          <p class="progress-text">{{ Math.round(progress) }}%</p>
        </div>
      </div>

      <div v-if="result" class="result-card fade-in">
        <div class="stats">
          <div class="stat-item">
            <span>Original:</span>
            <strong>{{ formatSize(result.sizeBefore) }}</strong>
          </div>
          <div class="arrow">→</div>
          <div class="stat-item">
            <span>Comprimido:</span>
            <strong>{{ formatSize(result.sizeAfter) }}</strong>
          </div>
        </div>
        
        <div class="reduction-badge">
          Ahorro del {{ Math.round((1 - result.sizeAfter/result.sizeBefore) * 100) }}%
        </div>

        <button @click="downloadPdf" class="btn-download">
          Descargar PDF Comprimido
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.input-group input {
  margin-top: 20px;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 6px;
  width: 100%;
  cursor: pointer;
}

.compress-tool { 
  max-width: 550px; 
  margin: 60px auto; 
  text-align: center; 
}

.card { 
  background: white; 
  padding: 30px; 
  border-radius: 16px; 
  box-shadow: 0 10px 30px rgba(0,0,0,0.1); 
}

.file-info {
  background: #f8fafc;
  padding: 15px;
  border-radius: 8px;
  margin: 20px 0;
  text-align: left;
}

.file-info p {
  margin: 5px 0;
  font-size: 14px;
  color: #333;
}

.quality-control { 
  margin: 30px 0; 
}

.labels { 
  display: flex; 
  justify-content: space-between; 
  font-size: 12px; 
  color: #666; 
  margin-bottom: 10px; 
}

input[type="range"] { 
  width: 100%; 
  cursor: pointer;
  height: 6px;
  border-radius: 3px;
  background: linear-gradient(to right, #004A8F 0%, #0066CC 100%);
  outline: none;
  -webkit-appearance: none;
}

input[type="range"]::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #004A8F;
  cursor: pointer;
  box-shadow: 0 2px 4px rgba(0,0,0,0.2);
}

input[type="range"]::-moz-range-thumb {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #004A8F;
  cursor: pointer;
  border: none;
  box-shadow: 0 2px 4px rgba(0,0,0,0.2);
}

.btn-compress {
  width: 100%; 
  background: #004A8F; 
  color: white; 
  border: none; 
  padding: 15px;
  border-radius: 8px; 
  font-weight: bold; 
  cursor: pointer;
  font-size: 16px;
  transition: all 0.2s;
}

.btn-compress:hover:not(:disabled) {
  background: #003870;
  transform: translateY(-1px);
}

.btn-compress:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none;
}

/* Barra de progreso */
.progress-container {
  margin: 20px 0;
  padding: 15px;
  background: #f8fafc;
  border-radius: 8px;
}

.progress-bar {
  width: 100%;
  height: 30px;
  background: #e0e0e0;
  border-radius: 15px;
  overflow: hidden;
  position: relative;
  box-shadow: inset 0 2px 4px rgba(0,0,0,0.1);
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

.result-card {
  margin-top: 30px; 
  padding: 20px; 
  background: #f0f7ff; 
  border-radius: 12px; 
  border: 1px solid #d0e3ff;
}

.stats { 
  display: flex; 
  justify-content: center; 
  align-items: center; 
  gap: 20px; 
  margin-bottom: 15px; 
}

.stat-item { 
  display: flex; 
  flex-direction: column; 
  font-size: 14px; 
}

.stat-item span {
  color: #666;
  margin-bottom: 5px;
}

.stat-item strong {
  color: #004A8F;
  font-size: 16px;
}

.arrow { 
  font-size: 24px; 
  color: #004A8F; 
}

.reduction-badge {
  display: inline-block; 
  background: #28a745; 
  color: white; 
  padding: 8px 16px;
  border-radius: 20px; 
  font-weight: bold; 
  font-size: 14px; 
  margin-bottom: 20px;
}

.btn-download {
  width: 100%;
  background: #28a745; 
  color: white; 
  padding: 15px;
  text-decoration: none; 
  border-radius: 8px; 
  font-weight: bold;
  border: none;
  cursor: pointer;
  font-size: 16px;
  transition: all 0.2s;
}

.btn-download:hover {
  background: #218838;
  transform: translateY(-1px);
}

.fade-in { 
  animation: fadeIn 0.4s ease-out; 
}

@keyframes fadeIn { 
  from { 
    opacity: 0; 
    transform: translateY(10px); 
  } 
  to { 
    opacity: 1; 
    transform: translateY(0); 
  } 
}
</style>
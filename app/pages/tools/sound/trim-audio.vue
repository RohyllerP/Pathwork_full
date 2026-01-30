<script setup lang="ts">
import { ref, computed } from 'vue'
useHead({
  title: 'Recortador de Audio | PatchWork'
})
// Referencias
const file = ref<File | null>(null)
const fileName = ref<string>('')
const duration = ref<number>(0)
const isPlaying = ref<boolean>(false)
const currentTime = ref<number>(0)
const processing = ref<boolean>(false)
const resultUrl = ref<string | null>(null)
const resultName = ref<string>('')
const progress = ref(0)
let progressInterval: any = null

// Tiempo en segundos
const startTime = ref<number>(0)
const endTime = ref<number>(0)

// Inputs de tiempo en formato HH-MM-SS
const startInput = ref<string>('00-00-00')
const endInput = ref<string>('00-00-00')

// Referencias DOM
const audioRef = ref<HTMLAudioElement | null>(null)
const fileInputRef = ref<HTMLInputElement | null>(null)

interface AudioTrimResponse {
  file: string
  name: string
}

// Convertir segundos a formato HH-MM-SS
const secondsToTimeString = (seconds: number): string => {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = Math.floor(seconds % 60)
  return `${String(h).padStart(2, '0')}-${String(m).padStart(2, '0')}-${String(s).padStart(2, '0')}`
}

// Convertir formato HH-MM-SS a segundos
const timeStringToSeconds = (timeStr: string): number => {
  const parts = timeStr.split('-').map(Number)
  return parts[0]! * 3600 + parts[1]! * 60 + parts[2]!
}

// Validar y formatear input de tiempo
const handleTimeInput = (e: Event, isStart: boolean) => {
  const input = e.target as HTMLInputElement
  let value = input.value

  // Remover todo excepto números
  let numbers = value.replace(/[^0-9]/g, '')

  // Limitar a 6 dígitos
  if (numbers.length > 6) numbers = numbers.slice(0, 6)

  // Rellenar con ceros a la izquierda
  numbers = numbers.padStart(6, '0')

  // Separar en HH, MM, SS
  let hh = numbers.slice(0, 2)
  let mm = numbers.slice(2, 4)
  let ss = numbers.slice(4, 6)

  // Validar límites
  if (parseInt(mm) > 59) mm = '59'
  if (parseInt(ss) > 59) ss = '59'

  const formatted = `${hh}-${mm}-${ss}`
  const seconds = timeStringToSeconds(formatted)

  // Validar contra la duración y el otro input
  if (isStart) {
    const validSeconds = Math.min(seconds, duration.value, endTime.value || duration.value)
    startInput.value = secondsToTimeString(validSeconds)
    startTime.value = validSeconds
  } else {
    const validSeconds = Math.max(Math.min(seconds, duration.value), startTime.value)
    endInput.value = secondsToTimeString(validSeconds)
    endTime.value = validSeconds
  }
}

// Manejar cambio en el slider
const handleSliderChange = (e: Event, isStart: boolean) => {
  const input = e.target as HTMLInputElement
  const value = parseFloat(input.value)

  if (isStart) {
    const newStart = Math.min(value, endTime.value || duration.value)
    startTime.value = newStart
    startInput.value = secondsToTimeString(newStart)
  } else {
    const newEnd = Math.max(value, startTime.value)
    endTime.value = newEnd
    endInput.value = secondsToTimeString(newEnd)
  }
}

// Manejar selección de archivo
const handleFileChange = (e: Event) => {
  const input = e.target as HTMLInputElement
  if (!input.files || input.files.length === 0) return

  const selectedFile = input.files[0]
  if (!selectedFile) return

  file.value = selectedFile
  fileName.value = selectedFile.name
  resultUrl.value = null

  const url = URL.createObjectURL(selectedFile)
  const audio = new Audio(url)

  audio.addEventListener('loadedmetadata', () => {
    const dur = audio.duration
    duration.value = dur
    endTime.value = dur
    endInput.value = secondsToTimeString(dur)
    startTime.value = 0
    startInput.value = '00-00-00'
  })
}

// Reproducir/Pausar
const togglePlay = () => {
  if (!audioRef.value) return

  if (isPlaying.value) {
    audioRef.value.pause()
    isPlaying.value = false
  } else {
    audioRef.value.currentTime = startTime.value
    audioRef.value.play()
    isPlaying.value = true
  }
}

// Actualizar tiempo actual y controlar el loop
const onTimeUpdate = () => {
  if (!audioRef.value) return
  currentTime.value = audioRef.value.currentTime

  // Pausar al llegar al final del rango
  if (audioRef.value.currentTime >= endTime.value) {
    audioRef.value.pause()
    isPlaying.value = false
    audioRef.value.currentTime = startTime.value
  }
}

const onAudioEnded = () => {
  isPlaying.value = false
}

// Recortar audio
const trimAudio = async () => {
  if (!file.value) return
  progress.value = 0

  // ⏳ progreso simulado
  progressInterval = setInterval(() => {
    if (progress.value < 90) {
      progress.value += Math.random() * 5
    }
  }, 300)
  processing.value = true

  try {
    const formData = new FormData()
    formData.append('file', file.value)
    formData.append('start', startTime.value.toString())
    formData.append('end', endTime.value.toString())

    const res = await $fetch<AudioTrimResponse>('/api/trim-audio', {
      method: 'POST',
      body: formData
    })
    // ✅ al terminar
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
    alert('Error recortando el audio')
  } finally {
    setTimeout(() => {
      processing.value = false
      progress.value = 0
    }, 500)
  }
}

// URL del archivo de audio
const audioUrl = computed(() =>
  file.value ? URL.createObjectURL(file.value) : ''
)

// Porcentajes para visualización
const startPercent = computed(() =>
  duration.value > 0 ? (startTime.value / duration.value) * 100 : 0
)
const endPercent = computed(() =>
  duration.value > 0 ? (endTime.value / duration.value) * 100 : 100
)
const currentPercent = computed(() =>
  duration.value > 0 ? (currentTime.value / duration.value) * 100 : 0
)
const trimDuration = computed(() =>
  Math.round(endTime.value - startTime.value)
)
</script>

<template>
  <section class="audio-trimmer">
    <h1>Recortador de Audio</h1>

    <!-- Upload -->
    <div class="upload-section">
      <input ref="fileInputRef" type="file" accept="audio/*" @change="handleFileChange" class="file-input" />
      <button @click="fileInputRef?.click()" class="btn-upload">
        📁 {{ fileName || 'Seleccionar Audio' }}
      </button>
    </div>

    <template v-if="file">
      <!-- Audio Player -->
      <audio ref="audioRef" :src="audioUrl" @timeupdate="onTimeUpdate" @ended="onAudioEnded" class="hidden" />

      <!-- Visualización del Timeline -->
      <div class="timeline-container">
        <div class="timeline-header">
          <span class="time-label">00:00:00</span>
          <span class="duration-label">
            Duración: {{ secondsToTimeString(duration) }}
          </span>
          <span class="time-label">{{ secondsToTimeString(duration) }}</span>
        </div>

        <!-- Timeline Visual -->
        <div class="timeline-track">
          <!-- Área no seleccionada -->
          <div class="timeline-background" />

          <!-- Área seleccionada -->
          <div class="timeline-selection" :style="{
            left: `${startPercent}%`,
            width: `${endPercent - startPercent}%`
          }">
            <div class="selection-gradient" />
          </div>

          <!-- Marcador de posición actual -->
          <div v-if="isPlaying" class="timeline-playhead" :style="{ left: `${currentPercent}%` }" />

          <!-- Etiquetas -->
          <div class="timeline-labels">
            <span class="label-start">INICIO</span>
            <span class="label-end">FIN</span>
          </div>
        </div>

        <!-- Controles de Reproducción -->
        <div class="player-controls">
          <button @click="togglePlay" class="btn-play">
            <span class="play-icon">{{ isPlaying ? '⏸' : '▶' }}</span>
          </button>
        </div>

        <!-- Controles de Tiempo -->
        <div class="time-controls">
          <!-- INICIO -->
          <div class="time-input-group">
            <label class="time-label-input">⏱️ Tiempo de Inicio</label>
            <input type="text" :value="startInput" @input="(e) => handleTimeInput(e, true)" placeholder="HH-MM-SS"
              class="time-input time-input-start" maxlength="8" />
            <input type="range" :min="0" :max="duration" step="0.1" :value="startTime"
              @input="(e) => handleSliderChange(e, true)" class="time-slider slider-start" />
          </div>

          <!-- FIN -->
          <div class="time-input-group">
            <label class="time-label-input">⏱️ Tiempo de Fin</label>
            <input type="text" :value="endInput" @input="(e) => handleTimeInput(e, false)" placeholder="HH-MM-SS"
              class="time-input time-input-end" maxlength="8" />
            <input type="range" :min="0" :max="duration" step="0.1" :value="endTime"
              @input="(e) => handleSliderChange(e, false)" class="time-slider slider-end" />
          </div>
        </div>

        <!-- Info de Duración -->
        <div class="duration-info">
          <span class="duration-text">Duración del corte: </span>
          <span class="duration-value">{{ trimDuration }}s</span>
        </div>
      </div>

      <!-- Botón de Recortar -->
      <button @click="trimAudio" :disabled="processing || startTime >= endTime" class="btn-trim">
        {{ processing ? '✂️ Recortando...' : '✂️ Recortar Audio' }}
      </button>
      <!-- Barra de progreso -->
      <div v-if="processing && progress > 0 && !resultUrl" class="progress-container">
        <div class="progress-bar">
          <div class="progress-fill" :style="{ width: progress + '%' }"></div>
        </div>
        <p class="progress-text">{{ Math.round(progress) }}%</p>
      </div>
      <!-- Botón de Descarga -->
      <a v-if="resultUrl" :href="resultUrl" :download="resultName" class="btn-download">
        💾 Descargar Audio Recortado
      </a>
    </template>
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
  text-align: center;
}

.audio-trimmer {
  max-width: 600px;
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

/* Upload Section */
.upload-section {
  margin-bottom: 25px;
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

/* Timeline Container */
.timeline-container {
  background: #f8f9fa;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 20px;
}

.timeline-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  font-size: 13px;
}

.time-label {
  color: #6c757d;
  font-weight: 500;
}

.duration-label {
  color: #1a1a1a;
  font-weight: 700;
}

/* Timeline Track */
.timeline-track {
  position: relative;
  height: 80px;
  background: #e9ecef;
  border-radius: 10px;
  overflow: hidden;
  margin-bottom: 20px;
  box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.1);
}

.timeline-background {
  position: absolute;
  inset: 0;
  background: #dee2e6;
}

.timeline-selection {
  position: absolute;
  top: 0;
  bottom: 0;
  background: linear-gradient(135deg, #004A8F 0%, #0066CC 100%);
  border-left: 3px solid #003A7F;
  border-right: 3px solid #003A7F;
  opacity: 0.85;
}

.selection-gradient {
  position: absolute;
  inset: 0;
  background: linear-gradient(to bottom, rgba(255, 255, 255, 0.2) 0%, transparent 100%);
}

.timeline-playhead {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 3px;
  background: #dc3545;
  box-shadow: 0 0 10px rgba(220, 53, 69, 0.6);
  transition: left 0.1s linear;
  z-index: 10;
}

.timeline-labels {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 8px;
  font-size: 11px;
  font-weight: 700;
  color: white;
  pointer-events: none;
}

.label-start {
  background: #004A8F;
  padding: 4px 10px;
  border-radius: 6px;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
}

.label-end {
  background: #0066CC;
  padding: 4px 10px;
  border-radius: 6px;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
}

/* Player Controls */
.player-controls {
  display: flex;
  justify-content: center;
  margin-bottom: 25px;
}

.btn-play {
  width: 60px;
  height: 60px;
  background: linear-gradient(135deg, #004A8F 0%, #0066CC 100%);
  color: white;
  border: none;
  border-radius: 50%;
  font-size: 24px;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 4px 12px rgba(0, 74, 143, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-play:hover {
  background: linear-gradient(135deg, #003A7F 0%, #0055BB 100%);
  transform: scale(1.1);
  box-shadow: 0 6px 16px rgba(0, 74, 143, 0.4);
}

.btn-play:active {
  transform: scale(1.05);
}

.play-icon {
  display: flex;
  align-items: center;
  justify-content: center;
}

/* Time Controls */
.time-controls {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  margin-bottom: 20px;
}

.time-input-group {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.time-label-input {
  font-size: 14px;
  font-weight: 600;
  color: #1a1a1a;
}

.time-input {
  width: 100%;
  padding: 12px;
  font-size: 20px;
  font-family: 'Courier New', monospace;
  font-weight: 600;
  text-align: center;
  border: 2px solid #dee2e6;
  border-radius: 8px;
  background: white;
  color: #1a1a1a;
  transition: all 0.3s ease;
}

.time-input:focus {
  outline: none;
  border-color: #004A8F;
  background: #f8f9fa;
  box-shadow: 0 0 0 3px rgba(0, 74, 143, 0.1);
}

.time-input-start:focus {
  border-color: #004A8F;
}

.time-input-end:focus {
  border-color: #0066CC;
}

/* Range Sliders */
.time-slider {
  width: 100%;
  height: 6px;
  background: #dee2e6;
  border-radius: 3px;
  appearance: none;
  cursor: pointer;
  outline: none;
  transition: background 0.3s ease;
}

.time-slider::-webkit-slider-thumb {
  appearance: none;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #004A8F;
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
  transition: all 0.3s ease;
}

.time-slider::-webkit-slider-thumb:hover {
  transform: scale(1.2);
  box-shadow: 0 3px 10px rgba(0, 74, 143, 0.4);
}

.time-slider::-moz-range-thumb {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #004A8F;
  cursor: pointer;
  border: none;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
  transition: all 0.3s ease;
}

.time-slider::-moz-range-thumb:hover {
  transform: scale(1.2);
  box-shadow: 0 3px 10px rgba(0, 74, 143, 0.4);
}

.slider-start::-webkit-slider-thumb {
  background: linear-gradient(135deg, #004A8F 0%, #0066CC 100%);
}

.slider-start::-moz-range-thumb {
  background: linear-gradient(135deg, #004A8F 0%, #0066CC 100%);
}

.slider-end::-webkit-slider-thumb {
  background: linear-gradient(135deg, #0055BB 0%, #0088FF 100%);
}

.slider-end::-moz-range-thumb {
  background: linear-gradient(135deg, #0055BB 0%, #0088FF 100%);
}

/* Duration Info */
.duration-info {
  text-align: center;
  padding: 12px 20px;
  background: linear-gradient(135deg, rgba(0, 74, 143, 0.1) 0%, rgba(0, 102, 204, 0.1) 100%);
  border-radius: 8px;
  border: 1px solid rgba(0, 74, 143, 0.2);
}

.duration-text {
  font-size: 14px;
  color: #6c757d;
}

.duration-value {
  font-size: 18px;
  font-weight: 700;
  color: #004A8F;
}

/* Action Buttons */
.btn-trim {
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

.btn-trim:hover:not(:disabled) {
  background: linear-gradient(135deg, #218838 0%, #1aa179 100%);
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(40, 167, 69, 0.4);
}

.btn-trim:active:not(:disabled) {
  transform: translateY(0);
}

.btn-trim:disabled {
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

.hidden {
  display: none;
}

/* Responsive */
@media (max-width: 640px) {
  .audio-trimmer {
    margin: 20px;
    padding: 20px;
  }

  .time-controls {
    grid-template-columns: 1fr;
  }

  h1 {
    font-size: 24px;
  }
}
</style>
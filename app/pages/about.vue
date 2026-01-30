<script setup>
useHead({
  title: 'Acerca de | PatchWork'
})
</script>

<template>
  <section class="about-page">
    <div class="container">
      <h1>Acerca de PatchWork</h1>

      <p class="intro">
        PatchWork es un proyecto web desarrollado con Nuxt y Vue 3 que permite trabajar con
        <strong>audios, PDFs, imágenes y videos</strong>.  
        Está pensado como una base flexible y extensible que puede ejecutarse localmente con
        funcionalidades avanzadas o adaptarse a otros tipos de archivos según sea necesario.
      </p>

      <!-- Paso a Paso -->
      <div class="steps">
        <h2>Instalación y uso paso a paso</h2>
        <ol>
          <li>
            <strong>Clona el repositorio:</strong>
            Descarga el proyecto desde GitHub y accede a la carpeta del proyecto.
          </li>
          <li>
            <strong>Instala las dependencias:</strong>
            Ejecuta <code>npm install</code>.  
            Puedes revisar todas las librerías utilizadas en el archivo
            <code>package.json</code>.
          </li>
          <li>
            <strong>Instala dependencias del sistema (requeridas):</strong>
            Para el correcto funcionamiento de audio, video y PDF avanzado, es necesario instalar:
            <ul>
              <li><strong>FFmpeg</strong> (procesamiento de audio y video)</li>
              <li><strong>Ghostscript</strong> (procesamiento avanzado de PDFs)</li>
            </ul>
            Ambos deben estar correctamente configurados en las variables de entorno (<em>PATH</em>).
          </li>
          <li>
            <strong>Ejecuta el proyecto:</strong>
            Inicia el servidor con <code>npm run dev</code> y accede desde el navegador.
          </li>
          <li>
            <strong>Utiliza las herramientas:</strong>
            Accede a las distintas secciones para gestionar archivos, combinarlos,
            convertirlos o procesarlos según el tipo.
          </li>
        </ol>
      </div>

      <!-- Librerías -->
      <div class="examples">
        <h2>Librerías principales utilizadas</h2>
        <ul>
          <li><strong>pdf-lib / jspdf:</strong> Creación y manipulación de archivos PDF.</li>
          <li><strong>pdfjs-dist:</strong> Visualización de PDFs.</li>
          <li><strong>sharp:</strong> Procesamiento y optimización de imágenes.</li>
          <li><strong>wavesurfer.js:</strong> Visualización y edición de audio.</li>
          <li><strong>formidable:</strong> Manejo de subida de archivos en el backend.</li>
          <li><strong>jszip:</strong> Compresión y descarga de múltiples archivos.</li>
          <li><strong>sortablejs / vuedraggable:</strong> Organización dinámica de archivos.</li>
        </ul>

        <p>
          La lista completa de dependencias y versiones puede consultarse directamente
          en el archivo <code>package.json</code>.
        </p>
      </div>

      <!-- Arquitectura -->
      <div class="examples">
        <h2>Arquitectura y extensibilidad</h2>
        <p>
          El proyecto está estructurado utilizando <strong>componentes reutilizables</strong>,
          lo que permite:
        </p>
        <ul>
          <li>Adaptar fácilmente la lógica a nuevos tipos de archivos.</li>
          <li>Reutilizar componentes de carga, ordenamiento y previsualización.</li>
          <li>Agregar nuevas funcionalidades sin reescribir la base del proyecto.</li>
          <li>Separar claramente frontend y backend.</li>
        </ul>
        <p>
          Esta arquitectura facilita escalar el proyecto o personalizarlo según las
          necesidades del desarrollador.
        </p>
      </div>

      <!-- Nota -->
      <div class="examples">
        <p class="note">
          ⚠️ Nota: Este proyecto está pensado para ejecutarse en entornos locales o servidores
          que permitan el uso de binarios del sistema.  
          Algunas funcionalidades pueden no estar disponibles en hosting compartido o
          entornos restringidos.
        </p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.about-page {
  padding: 50px 20px;
  background-color: var(--bg);
  color: var(--text-main);
  min-height: 100vh;
}

.container {
  max-width: 800px;
  margin: 0 auto;
  background-color: var(--card);
  padding: 40px;
  border-radius: 16px;
  box-shadow: 0 6px 24px rgba(0,0,0,0.1);
}

h1 {
  font-size: 32px;
  font-weight: 700;
  text-align: center;
  margin-bottom: 20px;
  color: var(--primary);
}

.intro {
  font-size: 16px;
  color: var(--text-muted);
  text-align: center;
  margin-bottom: 40px;
}

.steps h2, .examples h2 {
  font-size: 22px;
  font-weight: 600;
  color: var(--primary);
  margin-bottom: 15px;
}

.steps ol {
  padding-left: 20px;
  margin-bottom: 40px;
}

.steps li {
  margin-bottom: 15px;
  font-size: 16px;
  line-height: 1.6;
}

.examples ul {
  list-style: disc;
  padding-left: 20px;
  margin-bottom: 20px;
}

.examples li {
  margin-bottom: 10px;
  font-size: 16px;
}

.note {
  font-size: 15.5px;
  color: #dc3545;
  font-weight: 500;
}

/* Responsive */
@media (max-width: 640px) {
  .container {
    padding: 20px;
  }

  h1 {
    font-size: 26px;
  }

  .steps h2, .examples h2 {
    font-size: 20px;
  }
}
</style>

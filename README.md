🧩 PatchWork

PatchWork es una aplicación web desarrollada con Nuxt 4 y Vue 3 que permite gestionar y procesar audios, PDFs, imágenes y videos desde una interfaz moderna, flexible y extensible.

El proyecto está diseñado como una base reutilizable, pensada para ejecutarse localmente o en servidores con acceso a binarios del sistema, y puede adaptarse fácilmente para soportar nuevos tipos de archivos y funcionalidades.

✨ Características principales

📄 Creación, edición y visualización de PDFs

🎵 Procesamiento y fusión de archivos de audio

🖼️ Optimización y manipulación de imágenes

🎬 Procesamiento de video

📦 Organización dinámica de archivos (drag & drop)

🧱 Arquitectura basada en componentes reutilizables

🔌 Fácil de extender con nuevas herramientas

🛠️ Tecnologías utilizadas

Nuxt 4

Vue 3

TypeScript

Nitro (Backend de Nuxt)

📦 Librerías principales

Las dependencias se gestionan desde package.json. Algunas de las más relevantes son:

pdf-lib, jspdf – Manipulación de PDFs

pdfjs-dist – Visualización de PDFs

sharp – Procesamiento de imágenes

wavesurfer.js – Visualización y edición de audio

formidable – Subida de archivos en el backend

jszip – Compresión y descarga múltiple

sortablejs, vuedraggable – Organización de archivos

📌 Para la lista completa y versiones exactas, revisa el archivo package.json.

⚙️ Requisitos del sistema

Además de Node.js, algunas funcionalidades requieren herramientas externas:

Requerido

Node.js 18+

FFmpeg
👉 https://ffmpeg.org/download.html

Ghostscript
👉 https://www.ghostscript.com/releases/gsdnld.html

⚠️ Asegúrate de que FFmpeg y Ghostscript estén correctamente configurados en las variables de entorno (PATH).

🚀 Instalación
# Clonar el repositorio
git clone https://github.com/tu-usuario/patchwork.git

# Entrar al proyecto
cd patchwork

# Instalar dependencias
npm install

# Ejecutar en modo desarrollo
npm run dev


Luego abre tu navegador en:

http://localhost:3000

🧭 Estructura y arquitectura

PatchWork está organizado de forma modular:

Componentes reutilizables para carga, ordenamiento y previsualización

Separación clara entre frontend y backend

APIs en server/api para procesamiento de archivos

Fácil adaptación a nuevos tipos de archivos o flujos de trabajo

Esto permite:

Escalar funcionalidades

Cambiar tipos de archivos soportados

Reutilizar lógica sin reescribir el proyecto

⚠️ Notas importantes

Este proyecto está pensado para entornos locales o servidores dedicados

Algunas funcionalidades no funcionan en hosting compartido

Requiere acceso a binarios del sistema (FFmpeg, Ghostscript)

📌 Versiones del proyecto

Este repositorio corresponde a la versión FULL del proyecto.

Si buscas una versión:

solo demostrativa

sin dependencias del sistema

compatible con hosting limitado

Consulta el repositorio PatchWork Demo.

🤝 Contribuciones

Las contribuciones son bienvenidas.
Puedes:

Proponer nuevas funcionalidades

Mejorar la arquitectura

Optimizar componentes existentes

📄 Licencia

Este proyecto se distribuye bajo la licencia MIT.

⭐ Cierre

Si este proyecto te resulta útil, considera dejar una ⭐ en el repositorio.

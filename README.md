# Gym Tracker

App personal para registrar tu rutina de gimnasio. React + Vite, PWA instalable, sin backend — todo se guarda en tu celular (localStorage).

## Estructura del proyecto

```
gym-tracker/
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── public/
│   ├── manifest.json       ← configuración de la PWA
│   ├── sw.js                ← service worker (funcionamiento offline)
│   └── icons/                ← íconos de la app
└── src/
    ├── main.jsx              ← punto de entrada, registra el service worker
    ├── App.jsx               ← toda la app (rutina, pantallas, lógica)
    └── index.css
```

## 1. Instalar dependencias

Necesitas [Node.js](https://nodejs.org) 18 o superior instalado.

```bash
cd gym-tracker
npm install
```

## 2. Ejecutar localmente

```bash
npm run dev
```

Abre la URL que muestra la terminal (normalmente `http://localhost:5173`).

## 3. Compilar para producción

```bash
npm run build
```

Esto genera la carpeta `dist/` lista para publicar.

## 4. Publicar gratis (Vercel o Netlify)

**Opción A — Vercel:**
```bash
npm install -g vercel
vercel
```
Sigue las instrucciones en pantalla (crea una cuenta gratuita si no tienes). Al terminar te da una URL pública tipo `https://tu-app.vercel.app`.

**Opción B — Netlify:**
```bash
npm install -g netlify-cli
npm run build
netlify deploy --prod --dir=dist
```

**Opción C — sin terminal:** compila con `npm run build` y arrastra la carpeta `dist/` a [app.netlify.com/drop](https://app.netlify.com/drop).

## 5. Instalar en tu celular Android

1. Abre la URL publicada en **Chrome** en tu Android.
2. Toca el menú (⋮) arriba a la derecha.
3. Elige **"Instalar app"** (o "Agregar a pantalla de inicio").
4. Confirma. El ícono de Gym Tracker aparecerá en tu pantalla de inicio y abrirá a pantalla completa, sin la barra del navegador.
5. Una vez cargada la primera vez, la app sigue funcionando aunque no tengas conexión (el service worker guarda los archivos localmente).

## Notas

- Todos tus datos (sesiones, pesos, notas) se guardan en el almacenamiento local del navegador **en ese celular**. Usa "Exportar datos" en Configuración antes de cambiar de celular o borrar datos del navegador, y "Importar datos" en el nuevo dispositivo para no perder tu historial.
- Si cambias la rutina (ejercicios, sets, reps), edita el objeto `ROUTINES` al principio de `src/App.jsx`.
- El color de acento (verde neón) y el fondo se controlan con las constantes `ACCENT`, `BG` y `CARD` al principio de `src/App.jsx`.

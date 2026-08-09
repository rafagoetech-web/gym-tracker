import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./index.css";

/*
 * Gym Tracker fue construido originalmente sobre window.storage
 * (el almacenamiento persistente propio del entorno de Claude).
 * Para que funcione como app independiente, replicamos exactamente
 * la misma interfaz (get/set/delete/list) pero respaldada en
 * localStorage del navegador — así los datos quedan guardados en
 * el celular sin depender de ningún servidor.
 */
if (!window.storage) {
  window.storage = {
    async get(key) {
      const raw = localStorage.getItem(key);
      if (raw == null) return null;
      return { key, value: raw, shared: false };
    },
    async set(key, value) {
      localStorage.setItem(key, value);
      return { key, value, shared: false };
    },
    async delete(key) {
      const existed = localStorage.getItem(key) != null;
      localStorage.removeItem(key);
      return { key, deleted: existed, shared: false };
    },
    async list(prefix = "") {
      const keys = Object.keys(localStorage).filter((k) => k.startsWith(prefix));
      return { keys, prefix, shared: false };
    },
  };
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Registrar el service worker para funcionamiento offline (PWA)
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // si falla el registro, la app sigue funcionando online normalmente
    });
  });
}

// ==== CONFIGURACIÓN DE LA APP "PROGRAMA TU MUSICA" ====
// 1) Pega aquí los datos de tu proyecto de Firebase
//    (Consola de Firebase → Configuración del proyecto → Tus apps → SDK setup → Config).
//    Estos datos NO son contraseñas: identifican tu proyecto. La seguridad la dan las reglas.
export const firebaseConfig = {
  apiKey: "AIzaSyAS52UBVVVLQKY9bTu-j-4tEthXw9V1Od0",
  authDomain: "programa-tu-cancion.firebaseapp.com",
  projectId: "programa-tu-cancion",
  storageBucket: "programa-tu-cancion.firebasestorage.app",
  messagingSenderId: "181363061725",
  appId: "1:181363061725:web:ba7c2c3b6fc7fcc4937c34"
};

// 2) Textos que ven los invitados
export const DJ_NAME = "Dj Jazz";                    // Tu nombre artístico
export const EVENT_NAME = "FIESTA DIVISION FISCALIZACION EXTENSIVA - Bienvenidos";  // Nombre del evento

// Instagram del DJ (sin @). Antes de su primer pedido, el invitado pasa por tu perfil.
// Déjalo vacío ("") para desactivar este paso.
export const INSTAGRAM_USER = "dj_gemin_is";

// 3) Límite de pedidos por celular (anti-spam)
export const LIMIT = { max: 3, minutes: 10 };      // 3 pedidos cada 10 minutos

// 4) País del catálogo de búsqueda (CO = Colombia)
export const COUNTRY = "CO";

// Reels de fotos: cuántas fotos aprobadas forman un reel, y texto bajo el título
export const REEL_SIZE = 5;
export const REEL_SUBTITLE = "Cali · Diciembre 2026";
export const PHOTO_LIMIT = { max: 8, minutes: 10 };   // fotos por celular cada 10 minutos

// 5) Spotify (opcional): Client ID de tu app en developer.spotify.com.
//    Sirve para el botón "Enviar al Jam" del panel del DJ. Déjalo vacío ("") para ocultarlo.
//    El Client ID no es una contraseña; NUNCA pegues aquí el "Client secret".
export const SPOTIFY_CLIENT_ID = "704f2f53af504b3e99e337a3b83695c0";

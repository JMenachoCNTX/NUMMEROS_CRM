// ============================================================
//  NUMMEROS by CONTAX — Panel de Administración (web)
//  VERSIÓN 1  ·  2026-09-07
//  Presencia · Reportes · Clientes · Base de Datos (Google Sheets) · IA
// ============================================================
const APP_VERSION = "196";
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getFirestore, collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, serverTimestamp, increment, FieldPath, query, where, orderBy, limit, startAfter, documentId, onSnapshot, runTransaction } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

if (!window.APP_CONFIG || !window.APP_CONFIG.firebase) {
  document.body.innerHTML = '<div style="color:#fff;font-family:sans-serif;padding:40px">Falta config.js con los datos de Firebase.</div>';
  throw new Error("config.js");
}
const app = initializeApp(window.APP_CONFIG.firebase);
const auth = getAuth(app);
const db = getFirestore(app);
// App secundaria para crear usuarios sin cerrar la sesión del admin
const app2 = initializeApp(window.APP_CONFIG.firebase, "secondary");
const auth2 = getAuth(app2);

const el = (id) =>document.getElementById(id);
// Muestra la versión en pantalla (todos los <span class="ver">)
try { document.querySelectorAll(".ver").forEach(e => { e.textContent = "v" + APP_VERSION; e.title = "NUMMEROS · Panel de Administración v" + APP_VERSION; }); document.title = "NUMMEROS · Panel v" + APP_VERSION; } catch (e) {}
const LOGO_BYC = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" zoomAndPan="magnify" viewBox="11 100 132 40" preserveAspectRatio="xMidYMid meet" version="1.0"><defs><g/><clipPath id="c73c86b7c9"><path d="M 42 24 L 88 24 L 88 37.578125 L 42 37.578125 Z M 42 24 " clip-rule="nonzero"/></clipPath><clipPath id="8b639d37ef"><path d="M 0.542969 4 L 8 4 L 8 13 L 0.542969 13 Z M 0.542969 4 " clip-rule="nonzero"/></clipPath><clipPath id="3c14d60791"><path d="M 4 3 L 7.496094 3 L 7.496094 8 L 4 8 Z M 4 3 " clip-rule="nonzero"/></clipPath><clipPath id="b0db276849"><rect x="0" width="8" y="0" height="9"/></clipPath><clipPath id="ec4969832e"><path d="M 39 4 L 45.378906 4 L 45.378906 11 L 39 11 Z M 39 4 " clip-rule="nonzero"/></clipPath><clipPath id="cd5bf04f37"><rect x="0" width="46" y="0" height="14"/></clipPath><clipPath id="f202c15746"><rect x="0" width="132" y="0" height="38"/></clipPath></defs><g transform="matrix(1, 0, 0, 1, 11, 101)"><g clip-path="url(#f202c15746)"><g fill="currentColor" fill-opacity="1"><g transform="translate(0.701317, 19.527358)"><g><path d="M 10.59375 0 L 4.0625 -11.5625 C 4.1875 -10.4375 4.25 -9.53125 4.25 -8.84375 L 4.25 0 L 1.453125 0 L 1.453125 -15 L 5.046875 -15 L 11.6875 -3.359375 C 11.550781 -4.429688 11.484375 -5.40625 11.484375 -6.28125 L 11.484375 -15 L 14.28125 -15 L 14.28125 0 Z M 10.59375 0 "/></g></g></g><g fill="currentColor" fill-opacity="1"><g transform="translate(16.44427, 19.527358)"><g><path d="M 7.703125 0.21875 C 5.628906 0.21875 4.046875 -0.285156 2.953125 -1.296875 C 1.859375 -2.304688 1.3125 -3.75 1.3125 -5.625 L 1.3125 -15 L 4.453125 -15 L 4.453125 -5.875 C 4.453125 -4.6875 4.734375 -3.785156 5.296875 -3.171875 C 5.859375 -2.554688 6.6875 -2.25 7.78125 -2.25 C 8.90625 -2.25 9.769531 -2.566406 10.375 -3.203125 C 10.976562 -3.847656 11.28125 -4.769531 11.28125 -5.96875 L 11.28125 -15 L 14.421875 -15 L 14.421875 -5.78125 C 14.421875 -3.875 13.832031 -2.394531 12.65625 -1.34375 C 11.476562 -0.300781 9.828125 0.21875 7.703125 0.21875 Z M 7.703125 0.21875 "/></g></g></g><g fill="currentColor" fill-opacity="1"><g transform="translate(32.187223, 19.527358)"><g><path d="M 13.921875 0 L 13.921875 -9.09375 C 13.921875 -9.300781 13.921875 -9.503906 13.921875 -9.703125 C 13.929688 -9.910156 13.96875 -10.796875 14.03125 -12.359375 C 13.519531 -10.453125 13.144531 -9.125 12.90625 -8.375 L 10.203125 0 L 7.96875 0 L 5.265625 -8.375 L 4.125 -12.359375 C 4.207031 -10.710938 4.25 -9.625 4.25 -9.09375 L 4.25 0 L 1.453125 0 L 1.453125 -15 L 5.671875 -15 L 8.34375 -6.609375 L 8.578125 -5.796875 L 9.09375 -3.796875 L 9.765625 -6.203125 L 12.53125 -15 L 16.703125 -15 L 16.703125 0 Z M 13.921875 0 "/></g></g></g><g fill="currentColor" fill-opacity="1"><g transform="translate(50.346431, 19.527358)"><g><path d="M 13.921875 0 L 13.921875 -9.09375 C 13.921875 -9.300781 13.921875 -9.503906 13.921875 -9.703125 C 13.929688 -9.910156 13.96875 -10.796875 14.03125 -12.359375 C 13.519531 -10.453125 13.144531 -9.125 12.90625 -8.375 L 10.203125 0 L 7.96875 0 L 5.265625 -8.375 L 4.125 -12.359375 C 4.207031 -10.710938 4.25 -9.625 4.25 -9.09375 L 4.25 0 L 1.453125 0 L 1.453125 -15 L 5.671875 -15 L 8.34375 -6.609375 L 8.578125 -5.796875 L 9.09375 -3.796875 L 9.765625 -6.203125 L 12.53125 -15 L 16.703125 -15 L 16.703125 0 Z M 13.921875 0 "/></g></g></g><g fill="currentColor" fill-opacity="1"><g transform="translate(68.505639, 19.527358)"><g><path d="M 1.453125 0 L 1.453125 -15 L 13.265625 -15 L 13.265625 -12.578125 L 4.59375 -12.578125 L 4.59375 -8.8125 L 12.609375 -8.8125 L 12.609375 -6.375 L 4.59375 -6.375 L 4.59375 -2.421875 L 13.703125 -2.421875 L 13.703125 0 Z M 1.453125 0 "/></g></g></g><g fill="currentColor" fill-opacity="1"><g transform="translate(83.045778, 19.527358)"><g><path d="M 11.765625 0 L 8.28125 -5.703125 L 4.59375 -5.703125 L 4.59375 0 L 1.453125 0 L 1.453125 -15 L 8.953125 -15 C 10.742188 -15 12.125 -14.613281 13.09375 -13.84375 C 14.070312 -13.082031 14.5625 -11.976562 14.5625 -10.53125 C 14.5625 -9.476562 14.257812 -8.570312 13.65625 -7.8125 C 13.0625 -7.050781 12.257812 -6.550781 11.25 -6.3125 L 15.3125 0 Z M 11.390625 -10.40625 C 11.390625 -11.84375 10.46875 -12.5625 8.625 -12.5625 L 4.59375 -12.5625 L 4.59375 -8.140625 L 8.71875 -8.140625 C 9.59375 -8.140625 10.253906 -8.335938 10.703125 -8.734375 C 11.160156 -9.128906 11.390625 -9.6875 11.390625 -10.40625 Z M 11.390625 -10.40625 "/></g></g></g><g fill="currentColor" fill-opacity="1"><g transform="translate(98.788732, 19.527358)"><g><path d="M 16.046875 -7.578125 C 16.046875 -6.015625 15.738281 -4.640625 15.125 -3.453125 C 14.507812 -2.265625 13.625 -1.351562 12.46875 -0.71875 C 11.320312 -0.09375 9.984375 0.21875 8.453125 0.21875 C 6.085938 0.21875 4.234375 -0.472656 2.890625 -1.859375 C 1.554688 -3.253906 0.890625 -5.160156 0.890625 -7.578125 C 0.890625 -9.984375 1.554688 -11.859375 2.890625 -13.203125 C 4.234375 -14.554688 6.09375 -15.234375 8.46875 -15.234375 C 10.84375 -15.234375 12.695312 -14.550781 14.03125 -13.1875 C 15.375 -11.820312 16.046875 -9.953125 16.046875 -7.578125 Z M 12.84375 -7.578125 C 12.84375 -9.191406 12.457031 -10.457031 11.6875 -11.375 C 10.925781 -12.300781 9.851562 -12.765625 8.46875 -12.765625 C 7.0625 -12.765625 5.972656 -12.304688 5.203125 -11.390625 C 4.441406 -10.472656 4.0625 -9.203125 4.0625 -7.578125 C 4.0625 -5.929688 4.453125 -4.632812 5.234375 -3.6875 C 6.015625 -2.738281 7.085938 -2.265625 8.453125 -2.265625 C 9.859375 -2.265625 10.941406 -2.722656 11.703125 -3.640625 C 12.460938 -4.566406 12.84375 -5.878906 12.84375 -7.578125 Z M 12.84375 -7.578125 "/></g></g></g><g fill="currentColor" fill-opacity="1"><g transform="translate(115.745137, 19.527358)"><g><path d="M 13.703125 -4.328125 C 13.703125 -2.859375 13.15625 -1.734375 12.0625 -0.953125 C 10.96875 -0.171875 9.367188 0.21875 7.265625 0.21875 C 5.335938 0.21875 3.828125 -0.117188 2.734375 -0.796875 C 1.640625 -1.484375 0.9375 -2.519531 0.625 -3.90625 L 3.65625 -4.40625 C 3.863281 -3.613281 4.265625 -3.035156 4.859375 -2.671875 C 5.460938 -2.316406 6.289062 -2.140625 7.34375 -2.140625 C 9.539062 -2.140625 10.640625 -2.804688 10.640625 -4.140625 C 10.640625 -4.566406 10.515625 -4.914062 10.265625 -5.1875 C 10.015625 -5.46875 9.660156 -5.703125 9.203125 -5.890625 C 8.742188 -6.078125 7.863281 -6.300781 6.5625 -6.5625 C 5.4375 -6.820312 4.65625 -7.03125 4.21875 -7.1875 C 3.78125 -7.351562 3.382812 -7.539062 3.03125 -7.75 C 2.675781 -7.96875 2.375 -8.226562 2.125 -8.53125 C 1.875 -8.84375 1.675781 -9.203125 1.53125 -9.609375 C 1.394531 -10.023438 1.328125 -10.5 1.328125 -11.03125 C 1.328125 -12.382812 1.835938 -13.421875 2.859375 -14.140625 C 3.878906 -14.867188 5.363281 -15.234375 7.3125 -15.234375 C 9.164062 -15.234375 10.554688 -14.941406 11.484375 -14.359375 C 12.421875 -13.773438 13.023438 -12.8125 13.296875 -11.46875 L 10.25 -11.0625 C 10.09375 -11.707031 9.773438 -12.191406 9.296875 -12.515625 C 8.816406 -12.835938 8.132812 -13 7.25 -13 C 5.34375 -13 4.390625 -12.40625 4.390625 -11.21875 C 4.390625 -10.820312 4.488281 -10.5 4.6875 -10.25 C 4.894531 -10.007812 5.195312 -9.800781 5.59375 -9.625 C 5.988281 -9.445312 6.796875 -9.226562 8.015625 -8.96875 C 9.453125 -8.664062 10.476562 -8.382812 11.09375 -8.125 C 11.71875 -7.863281 12.210938 -7.5625 12.578125 -7.21875 C 12.941406 -6.875 13.21875 -6.460938 13.40625 -5.984375 C 13.601562 -5.503906 13.703125 -4.953125 13.703125 -4.328125 Z M 13.703125 -4.328125 "/></g></g></g><g clip-path="url(#c73c86b7c9)"><g transform="matrix(1, 0, 0, 1, 42, 24)"><g clip-path="url(#cd5bf04f37)"><g clip-path="url(#8b639d37ef)"><g transform="matrix(1, 0, 0, 1, -0.000000000000021316, 4)"><g clip-path="url(#b0db276849)"><g fill="currentColor" fill-opacity="1"><g transform="translate(0.725152, 6.153239)"><g><path d="M 0.359375 -3.046875 L 0.359375 -4.234375 L 1.328125 -4.234375 L 1.328125 -3.046875 Z M 1.328125 0 L 0.359375 0 L 0.359375 -3.0625 L 1.328125 -3.0625 Z M 3.0625 -1.140625 L 2.078125 -1.140625 L 2.078125 -1.921875 L 3.0625 -1.921875 Z M 2.078125 -1.921875 C 2.078125 -2.078125 2.046875 -2.195312 1.984375 -2.28125 C 1.929688 -2.375 1.847656 -2.421875 1.734375 -2.421875 L 2.03125 -3.15625 C 2.226562 -3.15625 2.40625 -3.097656 2.5625 -2.984375 C 2.71875 -2.878906 2.835938 -2.734375 2.921875 -2.546875 C 3.015625 -2.367188 3.0625 -2.160156 3.0625 -1.921875 Z M 1.0625 -1.859375 C 1.0625 -2.109375 1.101562 -2.332031 1.1875 -2.53125 C 1.269531 -2.726562 1.382812 -2.878906 1.53125 -2.984375 C 1.675781 -3.097656 1.84375 -3.15625 2.03125 -3.15625 L 1.734375 -2.421875 C 1.609375 -2.421875 1.507812 -2.367188 1.4375 -2.265625 C 1.363281 -2.171875 1.328125 -2.035156 1.328125 -1.859375 Z M 2.078125 -1.140625 L 3.0625 -1.140625 C 3.0625 -0.910156 3.015625 -0.703125 2.921875 -0.515625 C 2.835938 -0.328125 2.71875 -0.175781 2.5625 -0.0625 C 2.40625 0.0390625 2.226562 0.09375 2.03125 0.09375 L 1.734375 -0.640625 C 1.847656 -0.640625 1.929688 -0.679688 1.984375 -0.765625 C 2.046875 -0.859375 2.078125 -0.984375 2.078125 -1.140625 Z M 1.0625 -1.203125 L 1.328125 -1.203125 C 1.328125 -1.023438 1.363281 -0.882812 1.4375 -0.78125 C 1.507812 -0.6875 1.609375 -0.640625 1.734375 -0.640625 L 2.03125 0.09375 C 1.84375 0.09375 1.675781 0.0351562 1.53125 -0.078125 C 1.382812 -0.191406 1.269531 -0.34375 1.1875 -0.53125 C 1.101562 -0.726562 1.0625 -0.953125 1.0625 -1.203125 Z M 1.0625 -1.203125 "/></g></g></g><g clip-path="url(#3c14d60791)"><g fill="currentColor" fill-opacity="1"><g transform="translate(4.049206, 6.153239)"><g><path d="M 0.453125 1.0625 L 0.671875 0.3125 C 0.835938 0.351562 0.96875 0.359375 1.0625 0.328125 C 1.15625 0.304688 1.21875 0.242188 1.25 0.140625 L 2.0625 0.140625 C 1.9375 0.566406 1.738281 0.851562 1.46875 1 C 1.207031 1.15625 0.867188 1.175781 0.453125 1.0625 Z M 1.25 0.140625 L 2.03125 -3.0625 L 3.015625 -3.0625 L 2.0625 0.140625 Z M 1.25 0.53125 L 0.171875 -3.0625 L 1.15625 -3.0625 L 1.703125 -0.84375 Z M 1.25 0.53125 "/></g></g></g></g></g></g></g><g fill="currentColor" fill-opacity="1"><g transform="translate(8.028157, 10.61739)"><g><path d="M 3.875 0.15625 C 3.195312 0.15625 2.597656 0.0078125 2.078125 -0.28125 C 1.554688 -0.570312 1.148438 -0.976562 0.859375 -1.5 C 0.566406 -2.019531 0.421875 -2.609375 0.421875 -3.265625 C 0.421875 -3.929688 0.578125 -4.519531 0.890625 -5.03125 C 1.210938 -5.550781 1.632812 -5.953125 2.15625 -6.234375 C 2.6875 -6.523438 3.265625 -6.671875 3.890625 -6.671875 C 4.421875 -6.671875 4.929688 -6.554688 5.421875 -6.328125 C 5.910156 -6.097656 6.332031 -5.773438 6.6875 -5.359375 L 5.8125 -4.53125 C 5.519531 -4.84375 5.210938 -5.078125 4.890625 -5.234375 C 4.566406 -5.398438 4.222656 -5.484375 3.859375 -5.484375 C 3.453125 -5.484375 3.078125 -5.382812 2.734375 -5.1875 C 2.398438 -5 2.132812 -4.734375 1.9375 -4.390625 C 1.738281 -4.054688 1.640625 -3.679688 1.640625 -3.265625 C 1.640625 -2.816406 1.734375 -2.425781 1.921875 -2.09375 C 2.117188 -1.757812 2.390625 -1.5 2.734375 -1.3125 C 3.078125 -1.125 3.460938 -1.03125 3.890625 -1.03125 C 4.273438 -1.03125 4.613281 -1.101562 4.90625 -1.25 C 5.207031 -1.40625 5.523438 -1.644531 5.859375 -1.96875 L 6.703125 -1.09375 C 6.398438 -0.789062 6.109375 -0.550781 5.828125 -0.375 C 5.554688 -0.195312 5.257812 -0.0664062 4.9375 0.015625 C 4.625 0.109375 4.269531 0.15625 3.875 0.15625 Z M 3.875 0.15625 "/></g></g></g><g fill="currentColor" fill-opacity="1"><g transform="translate(14.911591, 10.61739)"><g><path d="M 3.828125 0.15625 C 3.191406 0.15625 2.613281 0.00390625 2.09375 -0.296875 C 1.582031 -0.609375 1.175781 -1.023438 0.875 -1.546875 C 0.570312 -2.066406 0.421875 -2.640625 0.421875 -3.265625 C 0.421875 -3.890625 0.570312 -4.460938 0.875 -4.984375 C 1.1875 -5.503906 1.601562 -5.914062 2.125 -6.21875 C 2.644531 -6.519531 3.207031 -6.671875 3.8125 -6.671875 C 4.414062 -6.671875 4.972656 -6.519531 5.484375 -6.21875 C 6.003906 -5.914062 6.421875 -5.503906 6.734375 -4.984375 C 7.046875 -4.460938 7.203125 -3.878906 7.203125 -3.234375 C 7.203125 -2.609375 7.050781 -2.035156 6.75 -1.515625 C 6.445312 -1.003906 6.039062 -0.597656 5.53125 -0.296875 C 5.019531 0.00390625 4.453125 0.15625 3.828125 0.15625 Z M 3.828125 -1.03125 C 4.210938 -1.03125 4.566406 -1.128906 4.890625 -1.328125 C 5.210938 -1.523438 5.46875 -1.789062 5.65625 -2.125 C 5.84375 -2.46875 5.9375 -2.84375 5.9375 -3.25 C 5.9375 -3.644531 5.84375 -4.007812 5.65625 -4.34375 C 5.476562 -4.6875 5.222656 -4.960938 4.890625 -5.171875 C 4.566406 -5.378906 4.207031 -5.484375 3.8125 -5.484375 C 3.414062 -5.484375 3.054688 -5.382812 2.734375 -5.1875 C 2.410156 -5 2.148438 -4.734375 1.953125 -4.390625 C 1.765625 -4.054688 1.671875 -3.671875 1.671875 -3.234375 C 1.671875 -2.804688 1.769531 -2.425781 1.96875 -2.09375 C 2.164062 -1.757812 2.425781 -1.5 2.75 -1.3125 C 3.082031 -1.125 3.441406 -1.03125 3.828125 -1.03125 Z M 3.828125 -1.03125 "/></g></g></g><g fill="currentColor" fill-opacity="1"><g transform="translate(22.519645, 10.61739)"><g><path d="M 4.71875 -6.5 L 5.96875 -6.5 L 5.96875 0 L 4.765625 0 L 1.984375 -4.265625 L 1.984375 0 L 0.75 0 L 0.75 -6.5 L 1.9375 -6.5 L 4.71875 -2.234375 Z M 4.71875 -6.5 "/></g></g></g><g fill="currentColor" fill-opacity="1"><g transform="translate(29.221978, 10.61739)"><g><path d="M 1.265625 -5.296875 L 0.09375 -5.296875 L 0.09375 -6.5 L 3.703125 -6.5 L 3.703125 -5.296875 L 2.5 -5.296875 L 2.5 0 L 1.265625 0 Z M 1.265625 -5.296875 "/></g></g></g><g fill="currentColor" fill-opacity="1"><g transform="translate(32.935411, 10.61739)"><g><path d="M 4.984375 0 L 4.484375 -1.34375 L 1.78125 -1.34375 L 1.28125 0 L 0 0 L 2.515625 -6.5 L 3.765625 -6.5 L 6.265625 0 Z M 2.25 -2.5625 L 4.03125 -2.5625 L 3.140625 -4.953125 Z M 2.25 -2.5625 "/></g></g></g><g clip-path="url(#ec4969832e)"><g fill="currentColor" fill-opacity="1"><g transform="translate(39.202998, 10.61739)"><g><path d="M 2.390625 -3.359375 L 0.3125 -6.5 L 1.71875 -6.5 L 3.078125 -4.421875 L 4.453125 -6.5 L 5.84375 -6.5 L 3.78125 -3.359375 L 5.96875 0 L 4.578125 0 L 3.078125 -2.296875 L 1.59375 0 L 0.1875 0 Z M 2.390625 -3.359375 "/></g></g></g></g></g></g></g></g></g></svg>`;
let ME = null, USERS = [], CHATS = [];

// ---------- Tema ----------
if (localStorage.getItem("cx-theme") === "dark") { document.documentElement.classList.add("dark"); }
const CX_SUN = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.5 1.5M17.9 17.9l1.5 1.5M2.5 12h2M19.5 12h2M4.6 19.4l1.5-1.5M17.9 6.1l1.5-1.5"/></svg>';
const CX_MOON = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4 7 7 0 1 0 20 14.5Z"/></svg>';
function initTheme() { const b = el("themeBtn"); if (!b) return; const dark = () => document.documentElement.classList.contains("dark");
  const pinta = () => { const d = dark(); b.setAttribute("aria-checked", d ? "true" : "false"); b.title = d ? "Modo oscuro: encendido (toca para apagarlo)" : "Modo oscuro: apagado (toca para encenderlo)"; b.innerHTML = `<span class="knob">${d ? CX_MOON : CX_SUN}</span>`; };
  pinta(); b.onclick = () => { const d = !dark(); document.documentElement.classList.toggle("dark", d); localStorage.setItem("cx-theme", d ? "dark" : "light"); pinta(); }; }
function initSidebar() {
  const b = el("sbToggle"); const lay = document.querySelector(".layout"); if (!b || !lay) return;
  try { if (localStorage.getItem("cx-sb") === "hide") lay.classList.add("sbhide"); } catch (e) {}
  const guardar = h => { try { localStorage.setItem("cx-sb", h ? "hide" : "show"); } catch (e) {} };
  b.onclick = (ev) => { ev.stopPropagation(); const h = lay.classList.toggle("sbhide"); guardar(h); };
  // v185 · interruptor «Menú compacto» dentro del menú (refleja el estado, también cuando se contrae solo)
  const sw = el("sbCompact");
  if (sw) {
    const pinta = () => sw.setAttribute("aria-checked", lay.classList.contains("sbhide") ? "true" : "false");
    sw.onclick = ev => { ev.stopPropagation(); const h = lay.classList.toggle("sbhide"); guardar(h); pinta(); };
    new MutationObserver(pinta).observe(lay, { attributes: true, attributeFilter: ["class"] }); pinta();
  }
  // Tooltip con el nombre de cada pestaña (útil cuando el menú está contraído)
  document.querySelectorAll("nav.tabs button").forEach(x => { const t = x.querySelector("span"); if (t && !x.title) x.title = t.textContent.trim(); });
  // Clic en cualquier parte fuera del menú → se contrae (solo en pantallas grandes)
  if (!window.__cxSbClick) {
    window.__cxSbClick = true;
    document.addEventListener("click", ev => {
      if (window.innerWidth <= 900 || lay.classList.contains("sbhide")) return;
      if (ev.target.closest && (ev.target.closest(".sb") || ev.target.closest("#sbToggle"))) return;
      lay.classList.add("sbhide"); guardar(true);
    });
  }
}
// v187 · Ventanas emergentes con un mismo diseño: fondo verde con desenfoque, caja redondeada y,
// en las ventanas largas, el título y los botones (Guardar, Cancelar, Cerrar…) fijos arriba, como en Declaraciones.
// Funciona solo: vigila las ventanas que se agregan a la página y las arregla sin cambiar cómo funcionan.
const CXM_ACC = /^(guardar|cancelar|cerrar|confirmar|crear|enviar|aplicar|listo|aceptar|registrar|actualizar|eliminar|borrar|descargar|imprimir|agregar|sí|si|no)\b/i;
function cxmEsVentana(bg) {
  if (!(bg instanceof HTMLElement) || bg.parentNode !== document.body || bg.dataset.cxm) return false;
  const st = bg.style;
  if (st.position !== "fixed" || /zoom-out/.test(st.cursor || "") || st.justifyContent === "flex-end") return false;
  return bg.children.length === 1 && bg.firstElementChild.tagName === "DIV";
}
function cxmArreglar(bg) {
  const box = bg.firstElementChild; if (!box || box.querySelector(":scope > .cx-mhead")) return;
  if (!/background/.test(box.getAttribute("style") || "") && !box.classList.contains("formcard")) return; // visores sin caja (video, fotos)
  bg.classList.add("cx-ov"); box.classList.add("cx-box");
  if (box.id === "dj_modal" || box.querySelector(':scope > [style*="sticky"]')) return; // ya trae su cabecera fija
  const tit = box.querySelector(":scope > h2, :scope > h3"); if (!tit) return;
  if (box.scrollHeight < 420) return; // las ventanas cortas (confirmaciones) dejan los botones abajo
  const filas = [...box.querySelectorAll("div")].filter(d => !d.closest("table,.field,.cx-mhead") && !d.querySelector(":scope input:not([type=hidden]), :scope textarea, :scope select, :scope table, :scope div button") &&
    [...d.children].some(b => b.tagName === "BUTTON" && CXM_ACC.test(b.textContent.replace(/^[^\wÁÉÍÓÚáéíóúÑñ]+/, "").trim())));
  const acc = filas[filas.length - 1]; if (!acc || acc.contains(tit)) return;
  const cs = getComputedStyle(box), pl = parseFloat(cs.paddingLeft) || 0, pr = parseFloat(cs.paddingRight) || 0, pt = parseFloat(cs.paddingTop) || 0;
  const head = document.createElement("div"); head.className = "cx-mhead";
  head.style.margin = `-${pt}px -${pr}px 14px -${pl}px`; head.style.top = `-${pt}px`; head.style.padding = `14px ${pr || 18}px 12px ${pl || 18}px`;
  const izq = document.createElement("div"); izq.className = "cx-mtit"; izq.appendChild(tit);
  acc.classList.add("cx-macc"); acc.style.margin = "0";
  head.appendChild(izq); head.appendChild(acc); box.insertBefore(head, box.firstChild);
}
function initModales() {
  if (window.__cxModales) return; window.__cxModales = true;
  const vigilar = bg => {
    bg.dataset.cxm = "1"; cxmArreglar(bg);
    new MutationObserver(() => { if (bg.firstElementChild) cxmArreglar(bg); }).observe(bg, { childList: true });
    if (bg.firstElementChild) new MutationObserver(() => cxmArreglar(bg)).observe(bg.firstElementChild, { childList: true });
  };
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (cxmEsVentana(n)) vigilar(n); }))).observe(document.body, { childList: true });
}
// v188 · Avisos en la esquina («toasts») que se van solos: reemplazan los mensajes sueltos de «guardado» y las ventanitas alert().
//  - Cada vez que un mensaje .msg cambia a verde (ok) o rojo (err), sale también un aviso abajo a la derecha.
//    El mensaje verde suelto se oculta; el rojo se queda junto al formulario para ubicar el error.
//  - alert("…") muestra un aviso en vez de la ventanita del navegador.
function cxAviso(texto, tipo) {
  texto = String(texto == null ? "" : texto).trim(); if (!texto) return;
  tipo = tipo || (/^(no se|error|⚠|✕|falta|solo el|elige|debe|revisa)/i.test(texto) ? "err" : "ok");
  let caja = document.getElementById("cxAvisos");
  if (!caja) { caja = document.createElement("div"); caja.id = "cxAvisos"; caja.setAttribute("aria-live", "polite"); document.body.appendChild(caja); }
  const ult = caja.lastElementChild; if (ult && ult.dataset.t === texto) { ult.remove(); }
  const a = document.createElement("div"); a.className = "cx-aviso " + tipo; a.dataset.t = texto; a.setAttribute("role", tipo === "err" ? "alert" : "status");
  const ms = Math.min(12000, (tipo === "err" ? 6000 : 3500) + texto.length * 35);
  a.innerHTML = `<span class="ico">${tipo === "err" ? "!" : tipo === "info" ? "i" : "✓"}</span><span class="tx"></span><button type="button" class="x" aria-label="Cerrar aviso">✕</button><span class="bar" style="animation-duration:${ms}ms"></span>`;
  a.querySelector(".tx").textContent = texto.replace(/^[✓✅✔✕❌⚠️]+\s*/u, "");
  caja.appendChild(a); while (caja.children.length > 4) caja.firstElementChild.remove();
  let t = null; const fuera = () => { clearTimeout(t); a.classList.add("sale"); setTimeout(() => a.remove(), 220); };
  const arm = () => { clearTimeout(t); t = setTimeout(fuera, ms); };
  a.querySelector(".x").onclick = fuera; a.onmouseenter = () => { clearTimeout(t); a.classList.add("pausa"); }; a.onmouseleave = () => { a.classList.remove("pausa"); arm(); };
  arm();
}
function initAvisos() {
  if (window.__cxAvisos) return; window.__cxAvisos = true;
  window.alert = m => cxAviso(m);
  const pend = new Set(); let prog = false;
  const revisar = () => {
    prog = false;
    pend.forEach(m => {
      if (!m.isConnected) return;
      const tipo = m.classList.contains("err") ? "err" : m.classList.contains("ok") ? "ok" : "";
      const tx = (m.textContent || "").trim();
      m.classList.toggle("cx-msg-oculto", tipo === "ok" && !!tx && !m.querySelector("a,button"));
      if (!tipo || !tx || m.__cxUlt === tipo + tx) return;
      m.__cxUlt = tipo + tx; cxAviso(tx, tipo);
    });
    pend.clear();
  };
  new MutationObserver(ms => {
    for (const x of ms) {
      const t = x.target.nodeType === 1 ? x.target : x.target.parentElement; if (!t) continue;
      const m = t.classList && t.classList.contains("msg") ? t : (t.closest && t.closest(".msg"));
      if (m) pend.add(m);
    }
    if (pend.size && !prog) { prog = true; requestAnimationFrame(revisar); }
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["class"] });
}
// v189 · Pantallas vacías: cuando una tabla no tiene filas (una sola celda que ocupa todo el ancho), se muestra
// un clásico de NUMMEROS en un círculo con un título amable, en vez de una línea gris suelta.
function cxVaciosPintar() {
  document.querySelectorAll(".main tbody > tr:only-child > td[colspan]:only-child:not(.cx-vacio):not(.fs)").forEach(td => {
    const tx = (td.textContent || "").trim();
    if (!tx || tx.length > 260 || /cargando|leyendo|buscando…/i.test(tx) || td.querySelector(".cx-spin,input,select,textarea,table")) return;
    const filtro = /filtro|búsqueda|buscar|coincid/i.test(tx);
    const cont = document.createElement("div"); cont.className = "cx-vacio-tx";
    while (td.firstChild) cont.appendChild(td.firstChild);
    td.classList.add("cx-vacio");
    td.innerHTML = `<div class="cx-vacio-in"><img src="marca/clasicos/${filtro ? "arquimedes-pensando" : "euclides-lentes"}.jpg" alt="" loading="lazy"><div><b>${filtro ? "No encontramos coincidencias" : "Aquí todavía no hay nada"}</b></div></div>`;
    td.querySelector(".cx-vacio-in > div").appendChild(cont);
    if (filtro) { const p = document.createElement("div"); p.className = "cx-vacio-pista"; p.textContent = "Prueba con otro filtro o con otra búsqueda."; td.querySelector(".cx-vacio-in > div").appendChild(p); }
  });
}
// v190 · Mientras una sección carga («Cargando…» como único contenido), se muestra la forma gris de la página
function cxEsqueletoPintar() {
  document.querySelectorAll(".main .view > p.lead:last-child").forEach(p => {
    if (p.dataset.skel || !p.querySelector(".cx-spin") || !/cargando|leyendo/i.test(p.textContent)) return;
    p.dataset.skel = "1";
    const k = '<div class="sk-kpi"><i class="sk" style="width:46%;height:22px"></i><i class="sk" style="width:70%;height:10px;margin-top:10px"></i></div>';
    const f = w => `<div class="sk-fila"><i class="sk" style="width:${w[0]}%"></i><i class="sk" style="width:${w[1]}%"></i><i class="sk" style="width:${w[2]}%"></i><i class="sk" style="width:${w[3]}%"></i></div>`;
    const d = document.createElement("div"); d.className = "cx-skel"; d.setAttribute("aria-hidden", "true");
    d.innerHTML = `<div class="sk-kpis">${k.repeat(4)}</div><div class="sk-tabla"><div class="sk-cab"></div>${[[70, 50, 35, 55], [60, 40, 45, 30], [80, 55, 30, 50], [55, 45, 40, 60], [65, 35, 50, 40], [75, 50, 35, 45]].map(f).join("")}</div>`;
    p.after(d);
  });
}
function initVacios() {
  if (window.__cxVacios) return; window.__cxVacios = true;
  let prog = false;
  new MutationObserver(() => { if (!prog) { prog = true; requestAnimationFrame(() => { prog = false; cxVaciosPintar(); cxEsqueletoPintar(); }); } })
    .observe(document.body, { childList: true, subtree: true });
}
function initFab() {
  const f = el("cxFab"); if (!f) return;
  f.onclick = () => { const btn = document.querySelector('nav.tabs button[data-v="asistente"]'); if (btn) btn.click(); };
}
let cxClockTimer = null;
function initClock() {
  const upd = () => {
    const d = new Date();
    const t = el("cxClockTime"), f = el("cxClockDate");
    if (t) t.textContent = d.toLocaleTimeString("es-BO", { hour: "2-digit", minute: "2-digit" });
    if (f) f.textContent = d.toLocaleDateString("es-BO", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  };
  upd(); if (cxClockTimer) clearInterval(cxClockTimer); cxClockTimer = setInterval(upd, 15000);
}


// ============================================================
//  ÍCONOS VECTORIALES (sin emojis). ICO("nombre") devuelve un <svg> lineal.
//  Además, cualquier emoji que aparezca en pantalla se cambia solo por su vector.
// ============================================================
const ICO_PATHS = {
  check: '<path d="M5 12l5 5 9-10"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M3 3l18 18M10.6 5.1A10.7 10.7 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.1M6.6 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7c1.9 0 3.5-.5 4.9-1.3"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
  pin: '<path d="M12 17v5M8 3h8l-1 7 3 3H6l3-3z"/>',
  zap: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  ban: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
  phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  bulb: '<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2V17h6v-.3c0-.8.4-1.5 1-2A7 7 0 0 0 12 2z"/>',
  alert: '<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
  bot: '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M12 4v4M8 14h.01M16 14h.01"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M22 6l-10 7L2 6"/>',
  key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="M10.7 12.3L21 2M16 7l3 3M19 4l2 2"/>',
  calc: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 19h.01M12 19h4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
  clip: '<path d="M21.4 11.1l-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/>',
  receipt: '<path d="M4 2v20l3-2 3 2 2-2 2 2 3-2 3 2V2l-3 2-3-2-2 2-2-2-3 2z"/><path d="M8 8h8M8 12h8M8 16h5"/>'
};
function ICO(n, size) {
  const p = ICO_PATHS[n]; if (!p) return "";
  const z = size || 14;
  return `<svg class="ico" width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-2px;flex-shrink:0">${p}</svg>`;
}
window.ICO = ICO;
const EMOJI_A_ICO = { "✓": "check", "✔": "check", "✕": "x", "✖": "x", "👁": "eye", "🙈": "eyeOff", "📋": "copy", "📌": "pin", "⚡": "zap", "⛔": "ban", "📲": "phone", "⚙": "settings", "💡": "bulb", "⚠": "alert", "📷": "camera", "🤖": "bot", "📧": "mail", "✉": "mail", "🔑": "key", "🧮": "calc", "🔎": "search", "🔍": "search", "🎉": "check", "📄": "doc", "📎": "clip", "🧾": "receipt" };
const EMOJI_RE = /([\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{2705}\u{274C}\u{23F0}-\u{23FF}])\u{FE0F}?\s?/gu;
function emojisAVectores(root) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => (EMOJI_RE.lastIndex = 0, EMOJI_RE.test(n.nodeValue) && !(n.parentNode && /^(SCRIPT|STYLE|TEXTAREA|OPTION|TITLE)$/.test(n.parentNode.nodeName))) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
  const nodos = []; while (w.nextNode()) nodos.push(w.currentNode);
  nodos.forEach(t => {
    const span = document.createElement("span");
    span.innerHTML = escape(t.nodeValue).replace(EMOJI_RE, (m, e) => { const n = EMOJI_A_ICO[e]; return n ? ICO(n) + (/\s$/.test(m) ? " " : "") : ""; });
    t.replaceWith(...span.childNodes);
  });
}
try {
  const obs = new MutationObserver(ms => { for (const m of ms) { if (m.type === "characterData") { if (m.target.parentNode) emojisAVectores(m.target.parentNode); } else m.addedNodes.forEach(n => { if (n.nodeType === 1) emojisAVectores(n); else if (n.nodeType === 3 && n.parentNode) emojisAVectores(n.parentNode); }); } });
  obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  emojisAVectores(document.body);
} catch (e) {}

// ---------- Login ----------
el("loginBtn").onclick = async () => {
  const email = el("email").value.trim(), pass = el("password").value, msg = el("loginMsg");
  msg.className = "msg"; msg.textContent = "";
  if (!email || !pass) { msg.className = "msg err"; msg.textContent = "Completa correo y contraseña."; return; }
  el("loginBtn").disabled = true;
  try { await signInWithEmailAndPassword(auth, email, pass); }
  catch (e) { msg.className = "msg err"; msg.textContent = traducir(e.code); }
  finally { el("loginBtn").disabled = false; }
};
function traducir(c) { return ({ "auth/too-many-requests": "Demasiados intentos fallidos. Espera unos minutos o pide al administrador que te restablezca la contraseña.", "auth/network-request-failed": "Sin conexión. Revisa tu internet.", "auth/user-disabled": "Esta cuenta está deshabilitada en Firebase.", "auth/quota-exceeded": "Se alcanzó el límite diario de Firebase. Intenta después de las 3:00 a.m.", "auth/invalid-credential": "Correo o contraseña incorrectos.", "auth/user-not-found": "No existe esa cuenta.", "auth/wrong-password": "Contraseña incorrecta.", "auth/invalid-email": "Correo no válido." })[c] || ("Error: " + c); }
el("logoutBtn").onclick = () =>signOut(auth);
el("agentLogout").onclick = () =>signOut(auth);

// ---------- Roles, secciones y permisos del portal ----------
// Secciones del menú (apartados) y las pestañas (views) que contienen
const NAV_SECTIONS = [
  { key: "portal",   label: "PORTAL",          views: ["inicio", "dashboard", "basedatos", "comunicados", "ficha", "tarifas", "calendario", "sistemas"] },
  { key: "finanzas", label: "FINANZAS",        views: ["recepcion", "pasarela", "arqueo", "egresos", "repfinanzas"] },
  { key: "listas",   label: "LISTAS",          views: ["control", "declaraciones", "tramites", "riders", "eeff", "facturacion"] },
  { key: "crm",      label: "CRM",             views: ["bandeja", "respuestas"] },
  { key: "reportes", label: "REPORTES",        views: ["presence", "historial", "reports"] },
  { key: "admin",    label: "ADMINISTRACIÓN",  views: ["asistente", "config", "users", "importar"] }
];
const VIEW_LABELS = {
  inicio: "Inicio", dashboard: "Dashboard", basedatos: "Clientes", comunicados: "Comunicados", ficha: "Ficha del cliente", tarifas: "Tarifas y Suscripciones", calendario: "Calendario", sistemas: "Sistemas",
  recepcion: "Recepción", pasarela: "Pasarela de pagos", arqueo: "Arqueo", egresos: "Egresos", repfinanzas: "Reportes financieros",
  control: "Control del mes", declaraciones: "Declaraciones", tramites: "Trámites", riders: "Riders nuevos", eeff: "Estados Fin. (EEFF)", facturacion: "Facturación",
  bandeja: "Bandeja", respuestas: "Respuestas",
  presence: "Presencia", historial: "Historial", reports: "Reportes",
  asistente: "Asistente IA", config: "Configuración", users: "Usuarios", importar: "Importar"
};
const ALL_VIEWS = NAV_SECTIONS.reduce((a, s) => a.concat(s.views), []);
const PORTAL_ROLES = ["admin", "supervisor", "editor", "cajero", "lector"];
const ROLE_LABELS = { admin: "Admin", supervisor: "Supervisor", editor: "Editor", cajero: "Cajero", lector: "Lector", agent: "Agente (extensión)" };
// Visibilidad por defecto por rol (editable en Panel → Usuarios → Permisos)
const DEFAULT_ROLE_VIEWS = {
  admin: ALL_VIEWS.slice(),
  supervisor: ALL_VIEWS.slice(),
  editor: ["inicio", "dashboard", "basedatos", "ficha", "tarifas", "calendario", "control", "declaraciones", "tramites", "eeff", "facturacion", "asistente"],
  cajero: ["inicio", "dashboard", "basedatos", "recepcion", "pasarela", "arqueo", "egresos", "calendario", "asistente"],
  lector: ["inicio", "dashboard", "basedatos", "ficha", "tarifas", "calendario", "control", "declaraciones", "tramites", "eeff", "facturacion", "presence", "historial", "reports"]
};
let ROLE_VIEWS = null; // se carga de config/app.rolePerms; si no, usa los defaults
function roleViewsFor(role) {
  const custom = ROLE_VIEWS && ROLE_VIEWS[role];
  if (custom && Array.isArray(custom)) return custom;
  return DEFAULT_ROLE_VIEWS[role] || [];
}
function canSeeView(v) { if (!ME) return false; if (v === "comunicados") return isAdmin(); if (v === "riders" && !(ROLE_VIEWS && ROLE_VIEWS[ME.role] && ROLE_VIEWS[ME.role].indexOf("riders") >= 0)) return canSeeView("tramites"); if (ME.role === "admin" || v === "sistemas") return true; return roleViewsFor(ME.role).indexOf(v) >= 0; }
function isAdmin() { return !!(ME && (ME.role === "admin" || ME.role === "supervisor")); }
// Corregir el período o eliminar recepciones: admin/supervisor, o quien el admin habilitó en Usuarios (v119)
let RECEP_PERM = {};
let AVISOS_CFG = { revision: {}, retiro: {} };   // v166 · quién recibe los avisos emergentes (Usuarios → 🔔)
function puedeCorregirRec() { return isAdmin() || !!(ME && RECEP_PERM[ME.uid]); }
function isAdminStrict() { return !!(ME && ME.role === "admin"); }
function canEditClientes() { return !!(ME && ["admin", "supervisor", "editor", "cajero"].indexOf(ME.role) >= 0); }
function roleOptionsHTML(cur) {
  const order = ["admin", "supervisor", "editor", "cajero", "lector", "agent"];
  return order.map(r => `<option value="${r}" ${cur === r ? "selected" : ""}>${ROLE_LABELS[r]}</option>`).join("");
}

// ---------- Accesos a otros sistemas (el Panel es la fuente de usuarios) ----------
// CONTROL (panel del Portal de repartidores) usa estos mismos usuarios. El rol en CONTROL
// sale de users/{uid}.sistemas.control; si está vacío, se deduce del rol del panel.
const CTRL_URL = "https://nummeroscontrol.contaxbolivia.com/";
const CTRL_OPC = [["", "Automático"], ["admin", "Administrador"], ["operador", "Operador"], ["lectura", "Solo lectura"], ["ninguno", "Sin acceso"]];
const CTRL_DEF = { admin: "admin", supervisor: "admin", editor: "operador", cajero: "lectura", lector: "lectura" };
const CTRL_TXT = { admin: "Administrador", operador: "Operador", lectura: "Solo lectura" };
function ctrlRolDe(u) {
  if (!u || u.active !== true) return "";
  const s = u.sistemas && u.sistemas.control;
  if (s === "ninguno") return "";
  if (s === "admin" || s === "operador" || s === "lectura") return s;
  return CTRL_DEF[u.role] || "";
}
// RRHH NUMMEROS (v180): permiso propio en users/{uid}.sistemas.rrhh. Automático = solo el rol Admin del panel.
// «Solo lectura» es para auditoría: ve y descarga todo sin cambiar nada.
const RRHH_URL = "https://jmenachocntx.github.io/RRHH-NUMMEROS/";
const RRHH_OPC = [["", "Automático"], ["admin", "Administrador"], ["lectura", "Solo lectura (auditoría)"], ["ninguno", "Sin acceso"]];
const RRHH_TXT = { admin: "Administrador", lectura: "Solo lectura" };
function rrhhRolDe(u) {
  if (!u || u.active !== true) return "";
  const s = u.sistemas && u.sistemas.rrhh;
  if (s === "ninguno") return "";
  if (s === "admin" || s === "lectura") return s;
  return u.role === "admin" ? "admin" : "";
}
// Avisa al puente para que CONTROL refleje al instante el cambio (rol, estado o acceso)
async function ctrlSync(uid) {
  try {
    const url = await recibosUrlGet(); if (!url) return;
    const idToken = await auth.currentUser.getIdToken();
    await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "admin_ctrl_sync", idToken, uid }) });
  } catch (e) { console.warn("CONTROL: no se pudo sincronizar el acceso", e); }
}

// ---------- SISTEMAS ----------
// Portadas que salen al compartir cada enlace por WhatsApp, Telegram o Facebook (etiquetas og: de cada sistema).
// Las imágenes se diseñan en EdiThor (pestaña Claude, «Portada para enlaces») y viven en la carpeta og/ de cada repo.
const PORTADAS = [
  ["Pasarela de pagos", "https://nummerospanel.contaxbolivia.com/pagos.html", "https://nummerospanel.contaxbolivia.com/og/pasarela.jpg", "Pasarela de pagos · CONTAX", "Paga tu declaración, balance o facturación con QR desde tu celular."],
  ["Portal del Cliente", "https://nummerospanel.contaxbolivia.com/cliente.html", "https://nummerospanel.contaxbolivia.com/og/cliente.jpg", "Portal del Cliente · CONTAX", "Revisa tus declaraciones, documentos y pagos con CONTAX."],
  ["Web de CONTAX", "https://contaxbolivia.com/", "https://contaxbolivia.com/og/portada.jpg", "CONTAX — Contabilidad e Impuestos", "Tus impuestos al día, desde tu celular. Consultora contable virtual desde 2023."],
  ["Panel", "https://nummerospanel.contaxbolivia.com/", "https://nummerospanel.contaxbolivia.com/og/panel.jpg", "Panel de administración · NUMMEROS by CONTAX", "Panel de CONTAX: clientes, declaraciones, trámites, recepción y facturación en un solo lugar."],
  ["Escanear facturas", "https://nummerospanel.contaxbolivia.com/escanear.html", "https://nummerospanel.contaxbolivia.com/og/escanear.jpg", "Escanear facturas · NUMMEROS", "Toma fotos de tus facturas con el celular y llegan directo a CONTAX."],
  ["Subir documentos", "https://nummerospanel.contaxbolivia.com/docs-celular.html", "https://nummerospanel.contaxbolivia.com/og/docs-celular.jpg", "Subir documentos · NUMMEROS", "Sube tus documentos personales desde el celular, de forma segura."],
  ["CONTROL", "https://nummeroscontrol.contaxbolivia.com/", "https://nummeroscontrol.contaxbolivia.com/og/portada.jpg", "Control Números · NUMMEROS", "Panel de control de pagos y facturas de repartidores: verificación, habilitados y pagados."],
  ["Portal de repartidores", "https://portalnummeros.contaxbolivia.com/", "https://portalnummeros.contaxbolivia.com/og/portada.jpg", "Portal de Repartidores · NUMMEROS", "Revisa tus pagos, sube tus facturas y pide ayuda sin escribir por WhatsApp."],
  ["Conciliaciones", "https://jmenachocntx.github.io/CONCILIACIONES-NUMMEROS/", "https://jmenachocntx.github.io/CONCILIACIONES-NUMMEROS/og/portada.jpg", "Conciliaciones · NUMMEROS", "Rendiciones de MTG ante Yango: conciliación del CPO semanal, pagos a repartidores y costos fijos."],
  ["Sistema contable", "https://sistema.contaxbolivia.com/", "https://sistema.contaxbolivia.com/og/portada.jpg", "Sistema Contable · NUMMEROS", "Contabilidad completa para pequeñas empresas, hecha a tu medida por NUMMEROS."],
  ["RRHH", "https://jmenachocntx.github.io/RRHH-NUMMEROS/", "https://jmenachocntx.github.io/RRHH-NUMMEROS/og/portada.jpg", "Recursos Humanos · NUMMEROS", "Datos del personal, boletas de pago, certificados de trabajo y planillas."],
  ["EdiThor", "https://edithornummeros.contaxbolivia.com/", "https://edithornummeros.contaxbolivia.com/og/portada.jpg", "EdiThor · NUMMEROS by CONTAX", "El editor de diseños de NUMMEROS y CONTAX: estados, publicaciones, impresos y mockups con las marcas ya cargadas."],
  ["Web de NUMMEROS", "https://nummeros.contaxbolivia.com/", "https://nummeros.contaxbolivia.com/img/og-nummeros.jpg", "NUMMEROS — Sistemas a la medida de tu empresa", "Punto de venta, sistema contable y facturación, hechos según cómo trabaja tu negocio. Deja atrás el Excel."],
  ["Grupo Velasco", "https://nummeros-grupovelasco.contaxbolivia.com/", "https://nummeros-grupovelasco.contaxbolivia.com/og/portada.jpg", "Grupo Velasco · NUMMEROS", "Pagos al personal y arqueos de caja de las sucursales."],
  ["Cotizaciones (LVG)", "https://jmenachocntx.github.io/Nummeros_LVG/", "https://jmenachocntx.github.io/Nummeros_LVG/og/portada.jpg", "Sistema de Cotizaciones · NUMMEROS", "Precios de venta, proformas y cotizaciones de vehículos importados."],
  ["PE$O Finanzas", "https://nummeros.peso.contaxbolivia.com/", "https://nummeros.peso.contaxbolivia.com/og/portada.jpg", "PE$O Finanzas · NUMMEROS", "Ingresos, gastos, planillas, proveedores e inversiones en un solo lugar."],
  ["Junkers Car Wash", "https://jmenachocntx.github.io/Sistema-NUMMEROS-Junkers-CARWASH/", "https://jmenachocntx.github.io/Sistema-NUMMEROS-Junkers-CARWASH/og/portada.jpg", "Junkers Car Wash · NUMMEROS", "Sistema del lavadero: órdenes de lavado, caja, tienda y personal."],
  ["Party Hub", "https://shotparty.nummeros.contaxbolivia.com/", "https://shotparty.nummeros.contaxbolivia.com/og/portada.jpg", "Party Hub · NUMMEROS", "Juegos para compartir con amigos: ruleta, verdad o reto y más."]
];
// v183: la vista previa también abre el sistema. Se agrupa como antes (CONTAX, Yango / MTG…). Los que no tienen
// portada (manuales de marca) salen con una tarjeta verde. SIS_ABRIR = dirección para abrir cuando no es la misma que se comparte.
const SIS_GRUPOS = [
  ["CONTAX", ["Panel", "Sistema contable", "Portal del Cliente", "Pasarela de pagos", "Escanear facturas", "Subir documentos", "Web de CONTAX"]],
  ["Yango / MTG", ["CONTROL", "Portal de repartidores", "Conciliaciones"]],
  ["Sistemas para clientes", ["Grupo Velasco", "PE$O Finanzas", "Cotizaciones (LVG)", "Junkers Car Wash"]],
  ["Contenido y webs", ["EdiThor", "Web de NUMMEROS", "Party Hub"]],
  ["Marca", ["Marca NUMMEROS", "Marca CONTAX"]],
  ["Recursos humanos", ["RRHH"]]
];
const SIS_ABRIR = { "Pasarela de pagos": "pagos.html?vista=previa", "Portal del Cliente": "cliente.html" };
const SIS_SIN_PORTADA = {
  "Marca NUMMEROS": ["https://edithornummeros.contaxbolivia.com/manuales/nummeros/", "Manual de marca NUMMEROS", "Logos, colores, letras y plantillas de NUMMEROS."],
  "Marca CONTAX": ["https://edithornummeros.contaxbolivia.com/manuales/contax/", "Manual de marca CONTAX", "Logos, colores, letras y plantillas de CONTAX."]
};
function portadasHTML() {
  const host = u => u.replace(/^https?:\/\//, "").split("/")[0];
  const v = "?v=" + APP_VERSION;
  const P = {}; PORTADAS.forEach(x => { P[x[0]] = x; });
  const tarjeta = n => {
    const x = P[n], sp = SIS_SIN_PORTADA[n]; if (!x && !sp) return "";
    const u = x ? x[1] : sp[0], abrir = SIS_ABRIR[n] || u, t = x ? x[3] : sp[1], d = x ? x[4] : sp[2];
    const img = x ? `<img src="${escape(x[2] + v)}" alt="${escape(t)}" loading="lazy">` : `<div class="og-sin"><span>${escape(n)}</span></div>`;
    return `<div class="og-card"><a class="og-in" href="${escape(abrir)}" target="_blank" rel="noopener" title="Abrir ${escape(n)}">${img}<div class="og-t"><b>${escape(t)}</b><span>${escape(d)}</span><small>${escape(host(u))}</small></div></a>
      <div class="og-b">${x ? `<button type="button" class="og-zoom" data-img="${escape(x[2] + v)}" title="Ver la imagen grande">🔍</button>` : ""}<button type="button" data-copy="${escape(u)}">Copiar enlace</button><a class="og-abrir" href="${escape(abrir)}" target="_blank" rel="noopener">Abrir ↗</a></div></div>`;
  };
  return `<style>.og-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:14px;margin:0 0 24px}
      .og-card{background:#D9FDD3;border-radius:12px;padding:5px;box-shadow:0 1px 2px rgba(0,0,0,.15);color:#111B21;transition:transform .12s,box-shadow .12s}
      .og-card:hover{transform:translateY(-2px);box-shadow:0 6px 16px rgba(5,31,32,.18)}
      .og-card .og-in{display:block;background:#F0F2F5;border-radius:8px;overflow:hidden;color:inherit;text-decoration:none}
      .og-card img,.og-card .og-sin{display:block;width:100%;aspect-ratio:1200/630;object-fit:cover;background:#DDE3E0}
      .og-card .og-sin{display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#235347,#051F20);color:#DAF1DE;font:700 26px Arimo,Arial,sans-serif}
      .og-card .og-t{padding:7px 10px 9px;font-size:13px;line-height:1.3}.og-card .og-t b{display:block;margin-bottom:2px}
      .og-card .og-t span{display:block;color:#54656F;font-size:12.5px}.og-card .og-t small{display:block;color:#8696A0;font-size:12px;margin-top:3px}
      .og-card .og-b{display:flex;gap:6px;padding:6px 6px 2px;align-items:center;justify-content:flex-end;white-space:nowrap}.og-card .og-b .og-abrir{margin-left:auto}.og-card .og-b .lbl{font-weight:700;font-size:12.5px;color:#111B21;margin-right:auto}
      .og-card .og-b button,.og-card .og-b .og-abrir{font:inherit;font-size:12px;border:0;border-radius:999px;padding:5px 10px;background:#fff;color:#235347;cursor:pointer;text-decoration:none;font-weight:600}
      .og-card .og-b .og-abrir{background:#235347;color:#fff}
      .og-big{position:fixed;inset:0;background:rgba(0,0,0,.82);display:flex;align-items:center;justify-content:center;z-index:9999;padding:20px;cursor:zoom-out}
      .og-big img{max-width:min(1200px,100%);max-height:100%;border-radius:10px}</style>
    ${SIS_GRUPOS.map(([g, l]) => `<h3 style="margin:6px 0 10px">${escape(g)}</h3><div class="og-grid">${l.map(tarjeta).join("")}</div>`).join("")}`;
}
function wirePortadas(root) {
  root.querySelectorAll(".og-card [data-copy]").forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = "✓ Copiado"; setTimeout(() => { b.textContent = "Copiar enlace"; }, 1800); } catch (e) {} });
  root.querySelectorAll(".og-card .og-zoom").forEach(i => {
    i.onclick = () => { const o = document.createElement("div"); o.className = "og-big"; const big = document.createElement("img"); big.src = i.dataset.img; o.appendChild(big); o.onclick = () => o.remove(); document.body.appendChild(o); };
  });
}
function renderSistemas() {
  el("v-sistemas").innerHTML = `<h1>Sistemas</h1><p class="lead">Todos los sistemas de CONTAX y NUMMEROS. Toca una tarjeta para <b>abrirlo</b> en otra pestaña; así también se ve el enlace cuando lo mandas por WhatsApp, Telegram o Facebook.</p>${portadasHTML()}`;
  wirePortadas(el("v-sistemas"));
}
function buildNav() {
  let first = null;
  document.querySelectorAll('nav.tabs button').forEach(b => {
    const ok = canSeeView(b.dataset.v);
    b.classList.toggle("hidden", !ok);
    b.classList.remove("active");
    b.onclick = () => switchView(b.dataset.v, b);
    if (b.dataset.v === "sistemas" && el("tbSistemas")) el("tbSistemas").onclick = ev => { ev.preventDefault(); switchView("sistemas", b); };
    if (ok && !first) first = b;
  });
  // Ocultar el encabezado de una sección si no tiene ninguna pestaña visible
  document.querySelectorAll('nav.tabs .navgroup[data-sec]').forEach(h => {
    const sec = h.dataset.sec;
    const any = [...document.querySelectorAll(`nav.tabs button[data-sec="${sec}"]`)].some(b => !b.classList.contains("hidden"));
    h.classList.toggle("hidden", !any);
  });
  return first;
}

onAuthStateChanged(auth, async (user) => {
  if (!user) { el("login").classList.remove("hidden"); el("app").classList.add("hidden"); el("agentOnly").classList.add("hidden"); return; }
  let snap, errPerfil = null;
  try { snap = await getDoc(doc(db, "users", user.uid)); } catch (e) { snap = null; errPerfil = e; }
  el("login").classList.add("hidden");
  // 0) No se pudo LEER el perfil (no es que no exista): mostramos la causa real
  if (errPerfil) {
    el("app").classList.add("hidden"); el("agentOnly").classList.remove("hidden");
    const r = el("agentReason"), code = String(errPerfil.code || errPerfil.message || errPerfil);
    if (r) r.innerHTML = /resource-exhausted|quota/i.test(code)
      ? `<b>El sistema alcanzó el límite diario gratuito de Firebase</b> (cuota de lecturas/escrituras). No es problema de tu cuenta ni de tu contraseña.<br><br>Se restablece solo a las <b>3:00 a.m.</b> (hora de Bolivia), o el administrador puede activar el plan de pago por uso en Firebase.<br><br><span style="color:var(--muted);font-size:12px">Código: ${escape(code)}</span>`
      : /unavailable|network|offline/i.test(code)
      ? `No hay conexión con el servidor. Revisa tu internet y vuelve a intentar.<br><br><span style="color:var(--muted);font-size:12px">Código: ${escape(code)}</span>`
      : `No se pudo leer tu perfil en el sistema.<br><br><span style="color:var(--muted);font-size:12px">Código: ${escape(code)}</span><br>Envía esta pantalla al administrador.`;
    return;
  }
  // 1) La cuenta existe en Firebase pero NO tiene perfil en el sistema
  if (!snap || !snap.exists()) {
    el("app").classList.add("hidden"); el("agentOnly").classList.remove("hidden");
    const r = el("agentReason");
    if (r) r.innerHTML = `Tu cuenta <b>${escape(user.email || "")}</b> entró correctamente, pero <b>no tiene perfil en el sistema</b>. Esto NO es problema de contraseña.<br><br>Pídele al administrador que te dé de alta desde <b>Usuarios</b> con tu mismo correo (o, si el administrador eres tú, créalo ahí).`;
    return;
  }
  ME = { uid: user.uid, ...snap.data() };
  // Cargar permisos por rol configurados (si existen)
  try { const c = await loadConfigDoc(); ROLE_VIEWS = c.rolePerms || null; RECEP_PERM = c.recepCorregir || {}; AVISOS_CFG = { revision: c.avisoRevision || {}, retiro: c.avisoRetiro || {} }; } catch (e) { ROLE_VIEWS = null; }
  // 2) Perfil sin acceso al portal: rol de agente / rol desconocido / inactivo
  if (ME.active !== true || PORTAL_ROLES.indexOf(ME.role) < 0) {
    el("app").classList.add("hidden"); el("agentOnly").classList.remove("hidden");
    const r = el("agentReason");
    if (r) {
      if (ME.active !== true) r.innerHTML = `Tu cuenta <b>${escape(ME.email || "")}</b> está <b>inactiva</b>. Esto NO es problema de contraseña.<br><br>Pídele al administrador que te <b>active</b> desde <b>Usuarios</b>.`;
      else r.innerHTML = `Tu cuenta <b>${escape(ME.email || "")}</b> tiene el rol <b>${escape(ROLE_LABELS[ME.role] || ME.role || "—")}</b>, que trabaja desde la <b>extensión</b> de WhatsApp, no desde este panel.<br><br>Si necesitas entrar al panel, pídele al administrador que te asigne un rol del portal (Admin, Supervisor, Editor, Cajero o Lector) desde <b>Usuarios</b>.`;
    }
    return;
  }
  // 3) Acceso OK
  el("agentOnly").classList.add("hidden"); el("app").classList.remove("hidden");
  try { fjPintar(); } catch (e) { console.warn(e); }
  el("who").textContent = `${ME.name || ME.email} · ${ROLE_LABELS[ME.role] || ME.role}`;
  initTheme();
  initSidebar();
  initFab();
  initModales();
  initAvisos();
  initVacios();
  initClock();
  const first = buildNav();
  if (first) switchView(first.dataset.v, first);
});

async function loadAll() {
  USERS = []; CHATS = [];
  try { (await getDocs(collection(db, "users"))).forEach(d =>USERS.push({ ...d.data(), uid: d.id })); } catch (e) {}
  try { (await getDocs(collection(db, "waChats"))).forEach(d =>CHATS.push(d.data())); } catch (e) {}
}

// Títulos fijos en todas las listas: las tablas dentro de un contenedor con desplazamiento
// reciben un alto máximo, así el encabezado se queda arriba al bajar.
function tablasTitulosFijos(raiz) {
  (raiz || document).querySelectorAll(".main table").forEach(t => {
    if (!t.tHead || t.closest(".bd-scroll") || t.dataset.tf) return;
    t.dataset.tf = "1";
    const p = t.parentElement; if (!p) return;
    const st = getComputedStyle(p);
    if (/(auto|scroll)/.test(st.overflowX + st.overflowY) && !p.classList.contains("tfix")) p.classList.add("tfix");
  });
}
(() => { let tm = null; const mo = new MutationObserver(() => { clearTimeout(tm); tm = setTimeout(() => tablasTitulosFijos(), 120); }); document.addEventListener("DOMContentLoaded", () => { const m = document.querySelector(".main") || document.body; mo.observe(m, { childList: true, subtree: true }); }); if (document.readyState !== "loading") { const m = document.querySelector(".main") || document.body; mo.observe(m, { childList: true, subtree: true }); } })();
// ---------- Cliente fijado (buscador de arriba, v156) ----------
// Se busca un cliente (nombre, NIT, ID, celular, correo, usuario…) y queda «fijado»: las pestañas
// que tienen clientes muestran solo a ese cliente (por NIT) hasta que se quita con la ✕.
// Tecla «/» = ir al buscador. Se recuerda al recargar (sessionStorage) y guarda los últimos 5 (localStorage).
const FJ_K = "panel_fijo", FJ_KR = "panel_fijo_rec";
const fjLeer = (st, k) => { try { return JSON.parse(st.getItem(k) || "null"); } catch (e) { return null; } };
const fjGuardar = (st, k, v) => { try { if (v == null) st.removeItem(k); else st.setItem(k, JSON.stringify(v)); } catch (e) {} };
const FJ = { fijo: fjLeer(sessionStorage, FJ_K), editando: false, q: "", res: [], marca: 0, t: null };
const FJ_FILTRAN = { basedatos: 1, ficha: 1, recepcion: 1, pasarela: 1, control: 1, declaraciones: 1, tramites: 1, riders: 1, eeff: 1, facturacion: 1 };
const FJ_LUPA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
function fijoOk(nit) { return !FJ.fijo || fiNit(nit) === FJ.fijo.nit; }
function fjRecientes() { const l = fjLeer(localStorage, FJ_KR); return Array.isArray(l) ? l : []; }
function fjNorm(v) { return String(v == null ? "" : v).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
function fjBuscar(q) {
  const t = fjNorm(q).trim(), dig = t.replace(/\D/g, ""), pal = t.split(/\s+/).filter(Boolean);
  if (t.length < 2 || !BD || !BD.length) return [];
  const res = [];
  BD.forEach(c => {
    const nit = fiNit(bdV(c, "nit")); if (!nit) return;
    const nombre = bdV(c, "nombre") || bdV(c, "razon") || "";
    const txt = fjNorm([nombre, bdV(c, "razon"), nit, bdV(c, "codigoId"), bdV(c, "celular"), bdV(c, "correo"), bdV(c, "usuario"), bdV(c, "ci")].join(" "));
    if (!pal.every(w => txt.includes(w))) return;
    let p = 3; if (dig && (nit === dig || fiNit(bdV(c, "codigoId")) === dig)) p = 0; else if (fjNorm(nombre).startsWith(t)) p = 1; else if (dig.length >= 4 && fiNit(bdV(c, "celular")).endsWith(dig)) p = 2;
    res.push({ p, nit, nombre: nombre || "NIT " + nit, id: bdV(c, "codigoId"), activo: bdIsActivo(c) });
  });
  const vistos = {};
  return res.sort((a, b) => a.p - b.p || a.nombre.localeCompare(b.nombre)).filter(x => !vistos[x.nit] && (vistos[x.nit] = 1)).slice(0, 8);
}
function fjVistaActual() { const v = document.querySelector(".view.active"); return v ? v.id.slice(2) : "inicio"; }
function fjRefrescar() { const v = fjVistaActual(); switchView(v, document.querySelector(`nav.tabs button[data-v="${v}"]`)); }
function fjFijar(nit, nombre) {
  nit = fiNit(nit); if (!nit) return;
  FJ.fijo = { nit, nombre: nombre || "NIT " + nit };
  fjGuardar(sessionStorage, FJ_K, FJ.fijo);
  fjGuardar(localStorage, FJ_KR, [FJ.fijo].concat(fjRecientes().filter(x => x.nit !== nit)).slice(0, 5));
  FJ.editando = false; FJ.q = ""; FJ.res = [];
  fjPintar(); fjRefrescar();
}
function fjSoltar() {
  FJ.fijo = null; fjGuardar(sessionStorage, FJ_K, null);
  FJ.editando = false; FJ.q = ""; FJ.res = [];
  fjPintar(); fjRefrescar();
}
function fjLista() {
  const busca = FJ.q.trim().length >= 2, l = busca ? FJ.res : fjRecientes();
  if (busca && !bdLoaded) return `<div class="fj-lista"><p class="fj-nada"><span class="cx-spin"></span> Cargando clientes…</p></div>`;
  if (busca && !l.length) return `<div class="fj-lista"><p class="fj-nada">No encontramos a nadie con «${escape(FJ.q)}»</p></div>`;
  if (!l.length) return "";
  return `<div class="fj-lista" role="listbox">${busca ? "" : '<p class="fj-sub">Últimos consultados</p>'}${l.map((x, i) =>
    `<button type="button" role="option" class="fj-op${i === FJ.marca ? " marca" : ""}" data-fijar="${escape(x.nit)}" data-nom="${escape(x.nombre)}"><b>${escape(x.nombre)}</b><span>NIT ${escape(x.nit)}${x.id ? " · ID " + escape(x.id) : ""}${x.activo === false ? " · no activo" : ""}</span></button>`).join("")}</div>`;
}
function fjPintarLista() {
  const c = el("fijo"); if (!c) return;
  const v = c.querySelector(".fj-lista"); if (v) v.remove();
  if (document.activeElement && document.activeElement.id === "fj_q") c.insertAdjacentHTML("beforeend", fjLista());
}
function fjPintar() {
  const c = el("fijo"); if (!c) return;
  if (FJ.fijo && !FJ.editando) {
    c.className = "fijo con";
    c.innerHTML = `<button type="button" class="fj-chip" id="fj_cambiar" title="Cambiar de cliente (tecla /)"><b>${escape(FJ.fijo.nombre)}</b><span>NIT ${escape(FJ.fijo.nit)}</span></button><button type="button" id="fj_ficha" title="Abrir la ficha del cliente">Ver ficha</button><button type="button" class="fj-x" id="fj_quitar" title="Quitar: volver a ver a todos" aria-label="Quitar el cliente fijado">✕</button>`;
  } else {
    c.className = "fijo";
    c.innerHTML = `<div class="fj-buscar">${FJ_LUPA}<input type="search" id="fj_q" autocomplete="off" placeholder="Fijar cliente: nombre, NIT, ID, celular…  ( / )" aria-label="Buscar y fijar un cliente en todas las pestañas" value="${escape(FJ.q)}"></div>`;
  }
  fjAviso(fjVistaActual());
}
// Aviso arriba de cada pestaña mientras hay un cliente fijado
function fjAviso(v) {
  const a = el("fijoAviso"); if (!a) return;
  if (!FJ.fijo || v === "ficha") { a.classList.add("hidden"); a.innerHTML = ""; return; }
  a.innerHTML = (FJ_FILTRAN[v] ? `📌 Mostrando solo a <b>${escape(FJ.fijo.nombre)}</b> (NIT ${escape(FJ.fijo.nit)}).` : `📌 Tienes fijado a <b>${escape(FJ.fijo.nombre)}</b>, pero esta pestaña muestra a todos.`) + ` <button type="button" class="btn sec" data-fj-quitar>Ver a todos</button>`;
  a.classList.remove("hidden");
}
function fjAbrirBuscador() {
  FJ.editando = true; fjPintar();
  const q = el("fj_q"); if (q) { q.focus(); q.select(); }
}
document.addEventListener("input", e => {
  if (e.target.id !== "fj_q") return;
  FJ.q = e.target.value; FJ.marca = 0;
  clearTimeout(FJ.t); FJ.t = setTimeout(() => { FJ.res = FJ.q.trim().length >= 2 ? fjBuscar(FJ.q) : []; fjPintarLista(); }, 150);
});
document.addEventListener("focusin", e => {
  if (e.target.id !== "fj_q") return;
  FJ.marca = 0; fjPintarLista();
  if (!bdLoaded) bdEnsureLoaded(() => { if (FJ.q.trim().length >= 2) FJ.res = fjBuscar(FJ.q); fjPintarLista(); });
});
document.addEventListener("focusout", e => {
  if (e.target.id !== "fj_q") return;
  setTimeout(() => {
    const c = el("fijo"); if (!c || c.contains(document.activeElement)) return;
    const v = c.querySelector(".fj-lista"); if (v) v.remove();
    if (FJ.editando && FJ.fijo) { FJ.editando = false; FJ.q = ""; fjPintar(); }
  }, 150);
});
document.addEventListener("keydown", e => {
  if (e.target.id === "fj_q") {
    const ops = document.querySelectorAll("#fijo .fj-op");
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault(); if (!ops.length) return;
      FJ.marca = (FJ.marca + (e.key === "ArrowDown" ? 1 : ops.length - 1)) % ops.length;
      ops.forEach((o, i) => o.classList.toggle("marca", i === FJ.marca));
    } else if (e.key === "Enter") {
      e.preventDefault(); const o = ops[FJ.marca] || ops[0];
      if (o) fjFijar(o.dataset.fijar, o.dataset.nom);
    } else if (e.key === "Escape") e.target.blur();
    return;
  }
  // «/» lleva al buscador de arriba (si no estás escribiendo en otro campo)
  if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) {
    const t = e.target, tag = (t.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select" || t.isContentEditable || !el("fijo") || el("app").classList.contains("hidden")) return;
    e.preventDefault(); fjAbrirBuscador();
  }
});
// mousedown (no click) para que el campo no pierda el foco antes de elegir
document.addEventListener("mousedown", e => {
  const o = e.target.closest && e.target.closest("#fijo .fj-op");
  if (o) { e.preventDefault(); fjFijar(o.dataset.fijar, o.dataset.nom); }
});
document.addEventListener("click", e => {
  if (!e.target.closest) return;
  if (e.target.closest("#fj_quitar") || e.target.closest("[data-fj-quitar]")) { fjSoltar(); return; }
  if (e.target.closest("#fj_cambiar")) { fjAbrirBuscador(); return; }
  if (e.target.closest("#fj_ficha") && FJ.fijo) { switchView("ficha", document.querySelector('nav.tabs button[data-v="ficha"]')); }
});
// v169 · Cambios sin guardar: cada vista registra una función que dice si tiene algo pendiente
// ({ que, guardar }) o null. Al cambiar de sección pregunta «Guardar y salir / Salir sin guardar / Quedarme»;
// al cerrar o recargar la pestaña del navegador, el navegador muestra su propio aviso.
const SIN_GUARDAR = {};
let VISTA_ACTUAL = "inicio";
function sinGuardarRegistrar(vista, fn) { SIN_GUARDAR[vista] = fn; }
function sinGuardarPendiente(vista) { try { const f = SIN_GUARDAR[vista]; return f ? f() : null; } catch (e) { return null; } }
window.addEventListener("beforeunload", e => { if (sinGuardarPendiente(VISTA_ACTUAL)) { e.preventDefault(); e.returnValue = ""; } });
function sinGuardarPreguntar(p, seguir) {
  const bg = document.createElement("div");
  bg.style = "position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:300;display:flex;align-items:center;justify-content:center;padding:20px";
  bg.innerHTML = `<div class="formcard" style="margin:0;max-width:440px;width:100%"><h3 style="margin:0 0 8px">Tienes cambios sin guardar</h3>
    <p class="note" style="margin:0 0 16px">Cambiaste ${escape(p.que)} y todavía no lo guardaste. ¿Qué hacemos?</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end">
      <button class="btn sec" data-r="quedar" style="border:1px solid var(--line)">Quedarme</button>
      <button class="btn sec" data-r="salir" style="border:1px solid var(--danger);color:var(--danger)">Salir sin guardar</button>
      <button class="btn" data-r="guardar">Guardar y salir</button></div><div class="msg" id="sg_msg"></div></div>`;
  document.body.appendChild(bg);
  bg.onclick = async e => {
    const r = e.target && e.target.dataset && e.target.dataset.r; if (!r && e.target !== bg) return;
    if (!r || r === "quedar") { bg.remove(); return; }
    if (r === "salir") { bg.remove(); seguir(); return; }
    bg.querySelectorAll("button").forEach(b => b.disabled = true); el("sg_msg").textContent = "Guardando…";
    try { await p.guardar(); } catch (err) {}
    if (sinGuardarPendiente(VISTA_ACTUAL)) { el("sg_msg").className = "msg err"; el("sg_msg").textContent = "No se pudo guardar. Revisa el mensaje en la pantalla."; bg.querySelectorAll("button").forEach(b => b.disabled = false); return; }
    bg.remove(); seguir();
  };
}
function switchView(v, btn) {
  const pend = v !== VISTA_ACTUAL ? sinGuardarPendiente(VISTA_ACTUAL) : null;
  if (pend) { sinGuardarPreguntar(pend, () => { delete SIN_GUARDAR[VISTA_ACTUAL]; switchView(v, btn); }); return; }
  VISTA_ACTUAL = v;
  document.querySelectorAll('nav.tabs button').forEach(b =>b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  try { const _t = document.getElementById("pgTitle"); if (_t) { const _s = btn && btn.querySelector("span"); _t.textContent = _s ? _s.textContent : (v.charAt(0).toUpperCase() + v.slice(1)); } } catch (e) {}
  document.querySelectorAll('.view').forEach(s =>s.classList.remove('active'));
  el("v-" + v).classList.add("active");
  try { przPagina(v); } catch (e) { console.warn(e); }
  try { fjAviso(v); } catch (e) { console.warn(e); }
  try { avRevQuizas(60000); } catch (e) {}
  if (v === "inicio") renderInicio();
  if (v === "clientes") renderClientes();
  if (v === "basedatos") renderBaseDatos();
  if (v === "ficha") renderFicha();
  if (v === "tarifas") renderTarifas();
  if (v === "asistente") renderAsistente();
  if (v === "recepcion") renderRecepcion();
  if (v === "pasarela") renderPasarela();
  if (v === "dashboard") renderDashboard();
  if (v === "control") renderControl();
  if (v === "declaraciones") renderDDJJ();
  if (v === "tramites") renderLista("tramite", "v-tramites", "Trámites");
  if (v === "riders") renderRiders();
  if (v === "eeff") renderListaEEFF();
  if (v === "facturacion") renderFacturacion();
  if (v === "comunicados") renderComunicados();
  if (v === "calendario") renderCalendario();
  if (v === "sistemas") renderSistemas();
  if (v === "arqueo") renderArqueo();
  if (v === "egresos") renderEgresos();
  if (v === "repfinanzas") renderRepFinanzas();
  if (v === "presence") renderPresence();
  if (v === "historial") renderHistorial();
  if (v === "bandeja") renderBandeja();
  if (v === "respuestas") renderRespuestas();
  if (v === "reports") renderReports();
  if (v === "users") renderUsers();
  if (v === "importar") renderImportar();
  if (v === "config") renderConfig();
}

// ---------- Inicio (portal home) ----------
const INICIO_IMGS = {
  claro: ["arquimedes-saludo-claro", "reunion-sala"],
  oscuro: ["los-cuatro-oscuro", "pitagoras-muestra-sistema", "contrato-euclides-oscuro", "pitagoras-saludo-oscuro", "apreton-arquimedes"]
};
async function renderInicio() {
  const hora = new Date().getHours();
  const saludo = hora < 12 ? "Buenos días" : (hora < 19 ? "Buenas tardes" : "Buenas noches");
  const nombre = escape((ME.name || ME.email || "").split(" ")[0] || "");
  const oscuro = document.documentElement.classList.contains("dark");
  const lista = oscuro ? INICIO_IMGS.oscuro : INICIO_IMGS.claro.concat(INICIO_IMGS.oscuro.slice(0, 2));
  const img = lista[Math.floor(Math.random() * lista.length)];
  el("v-inicio").innerHTML = `
    <div class="inicio-hero" style="position:relative;overflow:hidden;border-radius:18px;min-height:min(74vh,640px);display:flex;align-items:flex-end;background:#051F20">
      <img src="marca/colaboracion/${img}.jpg" alt="Los clásicos de NUMMEROS junto al Contador Virtual de CONTAX" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">
      <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(5,31,32,0) 35%,rgba(5,31,32,.88) 100%)"></div>
      <div style="position:relative;padding:40px 44px;color:#fff;width:100%">
        <img src="marca/logos/nummeros-logotipo-firma-blanco.svg" alt="NUMMEROS by CONTAX" style="height:56px;width:auto;display:block;margin-bottom:14px">
        <h1 style="font-size:34px;margin:0 0 6px;font-weight:600;color:#fff">${saludo}, ${nombre}.</h1>
        <p style="margin:0;color:#DAF1DE;font-size:15px">Sistemas a la medida de tu empresa.</p>
      </div>
    </div>
    <div id="ini_tareas"></div>`;
  evLoad().then(inicioTareasPintar).catch(() => {});
}
// v196 · Pendientes del calendario en Inicio: atrasados, en plazo y los que empiezan en los próximos 3 días
function evPorAtender(dias) {
  const hoy = todayISO(), hasta = evMasDias(hoy, dias || 0);
  return evEntre(evMasDias(hoy, -60), hasta).filter(e => !e.done && (e.tipo === "tarea" || e.tipo === "vencimiento") && e.fechaISO <= hasta)
    .sort((a, b) => String(a.venceISO || a.fechaISO).localeCompare(String(b.venceISO || b.fechaISO)));
}
function evEstado(e) {
  const hoy = todayISO(), v = e.venceISO || e.fechaISO;
  if (v < hoy) return ["Atrasada", "#B4453C"];
  if (v === hoy) return ["Vence hoy", "#B4453C"];
  if (e.fechaISO <= hoy) return ["En plazo hasta el " + evFechaTxt(v), "#C77C2E"];
  return ["Empieza el " + evFechaTxt(e.fechaISO), "#235347"];
}
function inicioTareasPintar() {
  const w = el("ini_tareas"); if (!w) return;
  const L = evPorAtender(3);
  if (!L.length) { w.innerHTML = ""; return; }
  w.innerHTML = `<div style="margin-top:18px;background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:16px 18px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px">
      <h2 style="margin:0;font-size:17px">Pendientes del calendario (${L.length})</h2>
      <button class="mini" id="ini_cal">Ver calendario</button></div>
    ${L.map(e => { const [t, c] = evEstado(e); return `<div class="ev-row" style="display:flex;gap:10px;align-items:center;border:1px solid var(--line);border-left:3px solid ${c};border-radius:9px;padding:9px 11px;margin-bottom:7px">
      <div style="flex:1;min-width:0"><div style="font-weight:600">${escape(e.titulo || "")}</div>
        <div style="font-size:12px;color:var(--muted)"><b style="color:${c}">${escape(t)}</b> · ${escape(evPlazoTxt(e))}${e.asignadoNombre ? " · Asignada a " + escape(e.asignadoNombre) : ""}</div></div>
      <button class="btn ini-term" data-id="${e.id}" data-occ="${e._occ || ""}" style="display:inline-flex;align-items:center;gap:6px;padding:6px 12px;background:#2E7D5B;border-color:#2E7D5B;color:#fff;flex-shrink:0">${EV_ICO_OK}${escape(e.textoHecho || "Hecho")}</button></div>`; }).join("")}
  </div>`;
  w.querySelectorAll(".ini-term").forEach(b => b.onclick = () => { b.disabled = true; evTerminar(b.dataset.id, true, b.dataset.occ || undefined); });
  el("ini_cal").onclick = () => { const b = document.querySelector('nav.tabs button[data-v="calendario"]'); if (b) switchView("calendario", b); };
}

// ---------- Respuestas rápidas (CRUD + Google Sheets) ----------
let QR = [], qrEditId = null, qrFilter = "", qrCatFilter = "";
function catHue(s) { s = String(s || "General"); let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360; return h; }
function catChip(cat) { const l = 82 - (catHue(cat) % 26); return `<span style="background:hsl(0,0%,${l}%);color:#1a1a1a;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:600">${escape(cat || "General")}</span>`; }
async function loadConfigDoc() { try { const s = await getDoc(doc(db, "config", "app")); return s.exists() ? s.data() : {}; } catch (e) { return {}; } }
async function sheetPush(action, item) {
  const cfg = await loadConfigDoc(); const url = (cfg.sheetUrl || "").trim(); if (!url) return;
  const payload = { action, item: { categoria: item.category || "", nombre: item.title || "", nro: item.nro || "", titulo: item.description || "", respuesta: item.text || "" } };
  try { await fetch(url, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload) }); } catch (e) {}
}
async function renderRespuestas() {
  const snap = await getDocs(collection(db, "quickReplies"));
  QR = []; snap.forEach(d =>QR.push({ id: d.id, ...d.data() }));
  QR.sort((a, b) => (a.category || "General").localeCompare(b.category || "General") || (Number(a.nro) || 9999) - (Number(b.nro) || 9999) || (a.title || "").localeCompare(b.title || ""));
  const cats = [...new Set(QR.map(q =>q.category || "General"))];
  const term = qrFilter.toLowerCase();
  const list = QR.filter(q => {
    if (qrCatFilter && (q.category || "General") !== qrCatFilter) return false;
    if (term && !`${q.title} ${q.text} ${q.category || ""} ${q.description || ""}`.toLowerCase().includes(term)) return false;
    return true;
  });
  const chips = `<span class="chip ${qrCatFilter === "" ? "on" : ""}" data-c="" style="cursor:pointer;padding:5px 12px;border-radius:20px;font-size:12px;border:1px solid var(--line);${qrCatFilter === "" ? "background:var(--accent);color:var(--accent-ink);font-weight:600" : "color:var(--muted)"}">Todas</span>` +
    cats.map(c => { const on = qrCatFilter === c; return `<span class="chip" data-c="${escape(c)}" style="cursor:pointer;padding:5px 12px;border-radius:20px;font-size:12px;border:1px solid var(--line);background:${on ? "var(--accent)" : "var(--panel2)"};color:${on ? "var(--accent-ink)" : "var(--muted)"};font-weight:600">${escape(c)}</span>`; }).join("");
  const rows = list.map(q => {
    return `<tr style="border-left:4px solid var(--line)">
    <td>${escape(q.nro || "")}</td>
    <td>${catChip(q.category)}</td>
    <td><b>${escape(q.title || "")}</b>${q.image ? '' : ""}${q.description ? `<div style="color:var(--muted);font-size:12px">${escape(q.description)}</div>` : ""}</td>
    <td style="color:var(--muted)">${q.text ? escape(q.text.slice(0, 60)) + (q.text.length > 60 ? "…" : "") : (q.image ? "(solo imagen)" : "")}</td>
    <td style="white-space:nowrap"><button class="mini" data-edit="${q.id}">Editar</button> <button class="mini" data-del="${q.id}">Borrar</button></td></tr>`;
  }).join("");
  el("v-respuestas").innerHTML = `<h1>Respuestas rápidas</h1><p class="lead">Créalas y edítalas aquí; se guardan en la nube (Firebase) y se comparten con todo el equipo al instante.</p>
    <div style="display:flex;gap:10px;margin-bottom:12px;flex-wrap:wrap">
      <input id="qr_search" class="mini" style="padding:8px;min-width:220px" placeholder="Buscar por nombre o texto…" value="${escape(qrFilter)}">
      <button class="btn" id="qr_new">＋ Nueva respuesta</button>
      <span class="msg" id="qr_msg" style="align-self:center"></span>
    </div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:16px">${chips}</div>
    <table><thead><tr><th>Nro</th><th>Categoría</th><th>Nombre</th><th>Respuesta</th><th></th></tr></thead>
    <tbody>${rows || '<tr><td colspan="5" style="color:var(--muted)">Sin respuestas con estos filtros.</td></tr>'}</tbody></table>`;
  el("qr_search").oninput = () => { qrFilter = el("qr_search").value; renderRespuestas(); };
  el("v-respuestas").querySelectorAll(".chip").forEach(c =>c.onclick = () => { qrCatFilter = c.dataset.c; renderRespuestas(); });
  el("qr_new").onclick = () =>openQrModal(null);
  el("v-respuestas").querySelectorAll("[data-edit]").forEach(b =>b.onclick = () =>openQrModal(QR.find(x =>x.id === b.dataset.edit)));
  el("v-respuestas").querySelectorAll("[data-del]").forEach(b =>b.onclick = async () => {
    const q = QR.find(x =>x.id === b.dataset.del); if (!q) return;
    await deleteDoc(doc(db, "quickReplies", q.id)); renderRespuestas();
  });
}
function qrWrapSel(ta, a, b) {
  b = b || a;
  const s = ta.selectionStart, e = ta.selectionEnd, v = ta.value;
  const sel = v.slice(s, e) || "texto";
  ta.value = v.slice(0, s) + a + sel + b + v.slice(e);
  ta.focus();
  ta.selectionStart = s + a.length; ta.selectionEnd = s + a.length + sel.length;
}
function openQrModal(q) {
  qrEditId = q ? q.id : null;
  let curImage = q && q.image ? q.image : "";
  const cats = [...new Set(QR.map(x =>x.category || "General"))];
  const bg = document.createElement("div");
  bg.style = "position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:100;display:flex;align-items:center;justify-content:center;padding:20px";
  bg.innerHTML = `<div style="background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:24px;width:640px;max-width:96vw;max-height:92vh;overflow-y:auto">
    <h3 style="margin:0 0 16px">${q ? "Editar" : "Nueva"} respuesta</h3>
    <div class="grid2">
      <div class="field"><label>Nro</label><input id="f_nro" value="${escape(q ? q.nro || "" : "")}"></div>
      <div class="field"><label>Categoría</label><input id="f_cat" value="${escape(q ? q.category || "" : "")}" placeholder="Ventas" list="f_catlist"><datalist id="f_catlist">${cats.map(c => `<option value="${escape(c)}">`).join("")}</datalist></div>
    </div>
    <div class="grid2">
      <div class="field"><label>Nombre de la respuesta</label><input id="f_title" value="${escape(q ? q.title || "" : "")}" placeholder="Saludo"></div>
      <div class="field"><label>Descripción breve</label><input id="f_desc" value="${escape(q ? q.description || "" : "")}" placeholder="De qué trata"></div>
    </div>
    <div class="field">
      <label>Respuesta</label>
      <div style="display:flex;gap:6px;margin-bottom:6px;flex-wrap:wrap">
        <button type="button" class="mini" id="f_b" title="Negrita (WhatsApp)"><b>N</b></button>
        <button type="button" class="mini" id="f_i" title="Cursiva"><i>C</i></button>
        <button type="button" class="mini" id="f_s" title="Tachado"><s>T</s></button>
        <span class="note" style="align-self:center">Selecciona texto y aplica formato. En WhatsApp se ve *negrita*, _cursiva_, ~tachado~.</span>
      </div>
      <textarea id="f_text" style="min-height:200px;font-size:14px;line-height:1.6;white-space:pre-wrap">${escape(q ? q.text || "" : "")}</textarea>
    </div>
    <div class="field">
      <label>Imagen (opcional) — p. ej. tu QR de pago</label>
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
        <button type="button" class="btn sec" id="f_imgbtn" style="border:1px solid var(--line)">Elegir imagen</button>
        <button type="button" class="mini" id="f_imgclear" style="${curImage ? "" : "display:none"}">Quitar</button>
        <span class="note" id="f_imgnote">Se guarda junto a la respuesta. En el CRM podrás copiarla y pegarla en el chat.</span>
      </div>
      <img id="f_imgprev" src="${curImage || ""}" style="${curImage ? "" : "display:none;"}max-width:160px;max-height:160px;margin-top:10px;border:1px solid var(--line);border-radius:8px">
      <input type="file" id="f_imgfile" accept="image/*" style="display:none">
    </div>
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:6px"><button class="btn sec" id="f_cancel" style="border:1px solid var(--line)">Cancelar</button><button class="btn" id="f_save">Guardar</button></div>
    <div class="msg" id="f_msg"></div>
  </div>`;
  document.body.appendChild(bg);
  const close = () =>bg.remove();
  const $ = s =>bg.querySelector(s);
  bg.onclick = (e) => { if (e.target === bg) close(); };
  $("#f_cancel").onclick = close;
  const ta = $("#f_text");
  $("#f_b").onclick = () =>qrWrapSel(ta, "*");
  $("#f_i").onclick = () =>qrWrapSel(ta, "_");
  $("#f_s").onclick = () =>qrWrapSel(ta, "~");
  // Imagen: elegir, comprimir a PNG y previsualizar
  $("#f_imgbtn").onclick = () => $("#f_imgfile").click();
  $("#f_imgclear").onclick = () => { curImage = ""; $("#f_imgprev").style.display = "none"; $("#f_imgprev").src = ""; $("#f_imgclear").style.display = "none"; $("#f_imgnote").textContent = "Imagen quitada."; };
  $("#f_imgfile").onchange = () => {
    const file = $("#f_imgfile").files[0]; if (!file) return;
    const rd = new FileReader();
    rd.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 900, sc = Math.min(1, max / Math.max(img.width, img.height));
        const cv = document.createElement("canvas");
        cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
        curImage = cv.toDataURL("image/png");
        $("#f_imgprev").src = curImage; $("#f_imgprev").style.display = "";
        $("#f_imgclear").style.display = "";
        const kb = Math.round(curImage.length * 0.75 / 1024);
        $("#f_imgnote").textContent = kb > 700 ? `Imagen pesada (~${kb} KB). Usa uno más liviano si falla al guardar.` : `Imagen lista (~${kb} KB).`;
      };
      img.src = rd.result;
    };
    rd.readAsDataURL(file);
  };
  $("#f_save").onclick = async () => {
    const item = { nro: $("#f_nro").value.trim(), category: $("#f_cat").value.trim() || "General", title: $("#f_title").value.trim(), description: $("#f_desc").value.trim(), text: $("#f_text").value.replace(/\s+$/, "") };
    item.image = curImage || "";
    if (!item.title) { $("#f_msg").className = "msg err"; $("#f_msg").textContent = "Ponle un nombre a la respuesta."; return; }
    if (!item.text && !item.image) { $("#f_msg").className = "msg err"; $("#f_msg").textContent = "Agrega texto o una imagen."; return; }
    $("#f_save").disabled = true; $("#f_msg").className = "msg"; $("#f_msg").textContent = "Guardando…";
    try {
      if (qrEditId) await updateDoc(doc(db, "quickReplies", qrEditId), item);
      else await setDoc(doc(collection(db, "quickReplies")), item);
      close(); renderRespuestas();
    } catch (e) { $("#f_save").disabled = false; $("#f_msg").className = "msg err"; $("#f_msg").textContent = "Error al guardar" + (String(e).includes("longer than") || String(e).includes("bytes") ? ": la imagen es muy grande. Usa una más liviana." : ": " + (e.code || e.message)); }
  };
}
function importFromSheet() {
  const msg = el("qr_msg"); msg.className = "msg";
  loadConfigDoc().then(cfg => {
    const url = (cfg.sheetUrl || "").trim();
    if (!url) { msg.className = "msg err"; msg.textContent = "Primero pon la URL del puente en Configuración."; return; }
    msg.textContent = "Importando…";
    const cb = "cxcb_" + Math.abs(url.length);
    const sep = url.indexOf("?") >= 0 ? "&" : "?";
    const s = document.createElement("script");
    window[cb] = async (data) => {
      try {
        const rows = (data && data.rows) || [];
        let n = 0;
        for (const r of rows) {
          const title = (r.nombre || "").toString().trim(); const text = (r.respuesta || "").toString().trim();
          if (!title && !text) continue;
          const item = { nro: (r.nro || "").toString(), category: (r.categoria || "General").toString().trim() || "General", title, description: (r.titulo || "").toString().trim(), text };
          const existing = QR.find(x => (x.title || "").trim() === title && (x.category || "") === item.category);
          if (existing) await updateDoc(doc(db, "quickReplies", existing.id), item);
          else await setDoc(doc(collection(db, "quickReplies")), item);
          n++;
        }
        msg.className = "msg ok"; msg.textContent = `✓ ${n} respuestas importadas.`;
        renderRespuestas();
      } catch (e) { msg.className = "msg err"; msg.textContent = "Error al importar: " + (e.message || e); }
      finally { delete window[cb]; s.remove(); }
    };
    s.src = url + sep + "callback=" + cb;
    s.onerror = () => { msg.className = "msg err"; msg.textContent = "No se pudo leer el Sheet. Revisa la URL del puente."; s.remove(); };
    document.body.appendChild(s);
  });
}

// ---------- Bandeja de pendientes ----------
let bandejaFilter = { status: "", agent: "", label: "" };
function statusLabel(s) { return ({ nuevo: "Nuevo", proceso: "En proceso", cerrado: "Cerrado" })[s] || "— sin estado —"; }
async function renderBandeja() {
  await loadAll();
  const agents = USERS.filter(u =>u.active);
  const allLabels = [...new Set(CHATS.flatMap(c =>c.labels || []))].sort();
  const chats = CHATS.map(c =>c).filter(c => {
    if (bandejaFilter.status === "pendiente") { if (c.status !== "nuevo" && c.status !== "proceso") return false; }
    else if (bandejaFilter.status && c.status !== bandejaFilter.status) return false;
    if (bandejaFilter.agent === "__none" && c.assignedTo) return false;
    else if (bandejaFilter.agent && bandejaFilter.agent !== "__none" && c.assignedTo !== bandejaFilter.agent) return false;
    if (bandejaFilter.label && !(c.labels || []).includes(bandejaFilter.label)) return false;
    return true;
  }).sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
  const rows = chats.map(c => `<tr>
    <td>${escape(c.title || "—")}</td>
    <td>${statusLabel(c.status)}</td>
    <td>${c.assignedToName ? escape(c.assignedToName) : '<span style="color:var(--muted)">sin asignar</span>'}</td>
    <td>${(c.labels || []).map(t => `<span class="pill" style="background:var(--panel2);color:var(--txt);border:1px solid var(--line)">${escape(t)}</span>`).join(" ")}</td>
    <td>${c.updatedAt ? new Date(Date.parse(c.updatedAt)).toLocaleString("es") : "—"}</td></tr>`).join("");
  const agentOpts = agents.map(u => `<option value="${u.uid}">${escape(u.name || u.email)}</option>`).join("");
  el("v-bandeja").innerHTML = `<h1>Bandeja de chats</h1><p class="lead">Todos los chats que el equipo ha marcado, para que nada quede sin responder.</p>
    <div style="display:flex;gap:10px;margin-bottom:16px;flex-wrap:wrap">
      <select id="b_status" class="mini" style="padding:8px">
        <option value="">Todos los estados</option>
        <option value="pendiente">Solo pendientes</option>
        <option value="nuevo">Nuevo</option><option value="proceso">En proceso</option><option value="cerrado">Cerrado</option>
      </select>
      <select id="b_agent" class="mini" style="padding:8px">
        <option value="">Todos los agentes</option><option value="__none">Sin asignar</option>${agentOpts}
      </select>
      <select id="b_label" class="mini" style="padding:8px">
        <option value="">Todas las etiquetas</option>${allLabels.map(l => `<option value="${escape(l)}">${escape(l)}</option>`).join("")}
      </select>
    </div>
    <table><thead><tr><th>Chat</th><th>Estado</th><th>Atiende</th><th>Etiquetas</th><th>Última actualización</th></tr></thead>
    <tbody>${rows || '<tr><td colspan="5" style="color:var(--muted)">Sin chats con estos filtros.</td></tr>'}</tbody></table>`;
  el("b_status").value = bandejaFilter.status; el("b_agent").value = bandejaFilter.agent; el("b_label").value = bandejaFilter.label;
  el("b_status").onchange = () => { bandejaFilter.status = el("b_status").value; renderBandeja(); };
  el("b_agent").onchange = () => { bandejaFilter.agent = el("b_agent").value; renderBandeja(); };
  el("b_label").onchange = () => { bandejaFilter.label = el("b_label").value; renderBandeja(); };
}

// ---------- Presencia ----------
function online(u) { if (u.online !== true || !u.lastSeen) return false; const t = Date.parse(u.lastSeen); return !isNaN(t) && (Date.now() - t) < 180000; }
function timeAgo(iso) { if (!iso) return "nunca"; const t = Date.parse(iso); if (isNaN(t)) return "—"; const s = Math.floor((Date.now() - t) / 1000); if (s < 60) return "hace " + s + "s"; if (s < 3600) return "hace " + Math.floor(s / 60) + " min"; if (s < 86400) return "hace " + Math.floor(s / 3600) + " h"; return new Date(t).toLocaleString("es"); }
function fmtMin(m) { m = Number(m) || 0; const h = Math.floor(m / 60), mm = m % 60; return h ? (h + "h " + mm + "m") : (mm + "m"); }
async function renderPresence() {
  await loadAll();
  const today = new Date().toISOString().slice(0, 10);
  const conn = USERS.filter(online).length;
  const totalToday = USERS.reduce((s, u) =>s + (Number((u.dailyMinutes || {})[today]) || 0), 0);
  const rows = USERS.map(u => {
    const mins = Number((u.dailyMinutes || {})[today]) || 0;
    return `<tr><td><span class="dot ${online(u) ? "on" : ""}"></span>${escape(u.name || "—")}<div style="color:var(--muted);font-size:12px">${escape(u.email || "")}</div></td>
    <td><span class="pill ${u.role}">${u.role}</span></td>
    <td>${online(u) ? '<span style="color:var(--green)">En línea</span>' : 'Desconectado'}</td>
    <td><b>${fmtMin(mins)}</b></td>
    <td>${timeAgo(u.lastSeen)}</td></tr>`;
  }).join("");
  el("v-presence").innerHTML = `<h1>Presencia del equipo</h1><p class="lead">Quién está conectado, cuánto tiempo lleva conectado hoy y su última conexión. Recarga para actualizar.</p>
    <div class="kpis"><div class="kpi"><div class="n" style="color:var(--green)">${conn}</div><div class="l">En línea ahora</div></div>
    <div class="kpi"><div class="n">${USERS.length}</div><div class="l">Usuarios totales</div></div>
    <div class="kpi"><div class="n">${fmtMin(totalToday)}</div><div class="l">Tiempo total hoy</div></div></div>
    <table><thead><tr><th>Usuario</th><th>Rol</th><th>Estado</th><th>Conectado hoy</th><th>Última conexión</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="note" style="margin-top:12px">El "conectado hoy" se cuenta mientras tienen WhatsApp Web abierto con sesión iniciada en la extensión (aprox., en minutos).</p>`;
}

// ---------- Historial de presencia (día/semana/mes) ----------
let histPeriod = 7;
async function renderHistorial() {
  await loadAll();
  const days = [];
  for (let i = 0; i < histPeriod; i++) { const d = new Date(); d.setDate(d.getDate() - i); days.push(d.toISOString().slice(0, 10)); }
  const monthKey = new Date().toISOString().slice(0, 7);
  const rows = USERS.map(u => {
    const dm = u.dailyMinutes || {};
    const week7 = Object.keys(dm).filter(k =>days.includes(k)).reduce((s, k) =>s + (Number(dm[k]) || 0), 0);
    const month = Object.keys(dm).filter(k =>k.startsWith(monthKey)).reduce((s, k) =>s + (Number(dm[k]) || 0), 0);
    const cells = days.map(d => `<td style="text-align:center">${dm[d] ? fmtMin(dm[d]) : "·"}</td>`).join("");
    return `<tr><td>${escape(u.name || u.email)}</td>${cells}<td><b>${fmtMin(week7)}</b></td><td><b>${fmtMin(month)}</b></td></tr>`;
  }).join("");
  const dayHeaders = days.map(d => { const dt = new Date(d + "T00:00:00"); return `<th style="text-align:center">${dt.getDate()}/${dt.getMonth() + 1}</th>`; }).join("");
  el("v-historial").innerHTML = `<h1>Historial de conexión</h1><p class="lead">Tiempo conectado por día para analizar el trabajo del equipo (remoto). Recarga para actualizar.</p>
    <div style="margin-bottom:14px"><label style="color:var(--muted);font-size:13px;margin-right:8px">Periodo:</label>
      <select id="h_period" class="mini" style="padding:8px"><option value="7">Últimos 7 días</option><option value="14">Últimos 14 días</option><option value="30">Últimos 30 días</option></select></div>
    <div style="overflow-x:auto"><table><thead><tr><th>Agente</th>${dayHeaders}<th>Periodo</th><th>Este mes</th></tr></thead>
    <tbody>${rows || '<tr><td colspan="3" style="color:var(--muted)">Sin datos aún.</td></tr>'}</tbody></table></div>
    <p class="note" style="margin-top:12px">Los días se muestran del más reciente al más antiguo. El historial guarda hasta ~2 meses.</p>`;
  el("h_period").value = String(histPeriod);
  el("h_period").onchange = () => { histPeriod = Number(el("h_period").value); renderHistorial(); };
}

// ---------- Reportes ----------
async function renderReports() {
  await loadAll();
  const total = CHATS.length;
  const cerrados = CHATS.filter(c =>c.status === "cerrado").length;
  const pendientes = CHATS.filter(c =>c.status === "nuevo" || c.status === "proceso").length;
  const sinAsignar = CHATS.filter(c => !c.assignedTo).length;
  const by = {};
  USERS.forEach(u =>by[u.uid] = { name: u.name || u.email, role: u.role, asignados: 0, cerrados: 0, pendientes: 0 });
  CHATS.forEach(c => { if (c.assignedTo && by[c.assignedTo]) { by[c.assignedTo].asignados++; if (c.status === "cerrado") by[c.assignedTo].cerrados++; else if (c.status === "nuevo" || c.status === "proceso") by[c.assignedTo].pendientes++; } });
  const rows = Object.values(by).map(a => `<tr><td>${escape(a.name)}</td><td><span class="pill ${a.role}">${a.role}</span></td><td>${a.asignados}</td><td>${a.pendientes}</td><td>${a.cerrados}</td></tr>`).join("");
  el("v-reports").innerHTML = `<h1>Reportes</h1><p class="lead">Chats atendidos por el equipo (según lo marcado en la extensión).</p>
    <div class="kpis">
      <div class="kpi"><div class="n">${total}</div><div class="l">Chats registrados</div></div>
      <div class="kpi"><div class="n" style="color:var(--warn)">${pendientes}</div><div class="l">Pendientes</div></div>
      <div class="kpi"><div class="n" style="color:var(--green)">${cerrados}</div><div class="l">Cerrados</div></div>
      <div class="kpi"><div class="n" style="color:var(--muted)">${sinAsignar}</div><div class="l">Sin asignar</div></div>
    </div>
    <table><thead><tr><th>Agente</th><th>Rol</th><th>Asignados</th><th>Pendientes</th><th>Cerrados</th></tr></thead><tbody>${rows || '<tr><td colspan="5" style="color:var(--muted)">Sin datos aún.</td></tr>'}</tbody></table>`;
}

// ---------- Usuarios ----------
// v169 · Usuarios en subpestañas (lista, crear, permisos); la pestaña elegida se recuerda mientras la página está abierta
let USR_TAB = "lista";
async function renderUsers() {
  await loadAll();
  // PINs guardados (caja privada, solo admin). Si no es admin, no se cargan.
  const PINS = {};
  if (ME.role === "admin") {
    try { (await getDocs(collection(db, "userPins"))).forEach(d => { PINS[d.id] = (d.data() || {}).pin || ""; }); } catch (e) {}
  }
  const isAdmin = ME.role === "admin";
  const rows = USERS.map(u => {
    const pin = PINS[u.uid] || "";
    const pinCell = isAdmin
      ? `<div style="display:flex;flex-direction:column;gap:6px;min-width:250px">
           <div style="display:flex;gap:6px;align-items:center">
             <span style="font-size:11px;color:var(--muted);width:52px">Actual</span>
             <input class="mini pin-in" data-uid="${u.uid}" type="password" value="${escape(pin)}" placeholder="sin anotar" readonly style="width:120px;background:transparent">
             <button class="mini pin-eye" data-uid="${u.uid}" title="Mostrar u ocultar la contraseña">${ICO("eye")} Ver</button>
           </div>
           <div style="display:flex;gap:6px;align-items:center">
             <span style="font-size:11px;color:var(--muted);width:52px">Nueva</span>
             <input class="mini pin-new" data-uid="${u.uid}" type="text" placeholder="mín. 6 caracteres" style="width:120px" autocomplete="off">
             <button class="mini pin-set" data-uid="${u.uid}" title="Cambia la contraseña al instante (sin correo)">Restablecer</button>
           </div>
         </div>`
      : `<span style="color:var(--muted)">—</span>`;
    return `<tr>
    <td>${escape(u.name || "—")}${isAdmin ? ` <button class="mini u-nom" data-uid="${u.uid}" data-nombre="${escape(u.name || "")}" title="Cambiar el nombre">✎</button>` : ""}<div style="color:var(--muted);font-size:12px">${escape(u.email || "")}</div></td>
    <td><select class="mini role-sel" data-uid="${u.uid}" ${u.uid === ME.uid ? "disabled" : ""}>${roleOptionsHTML(u.role)}</select>
      ${u.role === "admin" || u.role === "supervisor" ? `<div style="font-size:11px;color:var(--muted);margin-top:4px">Corrige y elimina recepciones (por su rol)</div>`
        : isAdmin ? `<label style="display:flex;gap:5px;align-items:center;font-size:11px;margin-top:4px;cursor:pointer"><input type="checkbox" class="u-recp" data-uid="${u.uid}" ${RECEP_PERM[u.uid] ? "checked" : ""}> Corregir y eliminar recepciones</label>` : ""}
      ${isAdmin ? [["revision", "Aviso: pagos en revisión"], ["retiro", "Aviso: retiros de billetera"]].map(t => `<label style="display:flex;gap:5px;align-items:center;font-size:11px;margin-top:4px;cursor:pointer" title="Le sale una ventana emergente en el Panel"><input type="checkbox" class="u-aviso" data-tipo="${t[0]}" data-uid="${u.uid}" ${AVISOS_CFG[t[0]][u.uid] ? "checked" : ""}> 🔔 ${t[1]}</label>`).join("") : ""}</td>
    <td>${pinCell}</td>
    <td>${isAdmin ? `<select class="mini ctrl-sel" data-uid="${u.uid}" title="Acceso al panel CONTROL (Portal de repartidores)">${CTRL_OPC.map(o => `<option value="${o[0]}" ${((u.sistemas && u.sistemas.control) || "") === o[0] ? "selected" : ""}>${o[1]}</option>`).join("")}</select>` : ""}
      <div style="font-size:11px;color:var(--muted);margin-top:4px">${ctrlRolDe(u) ? "Entra como " + CTRL_TXT[ctrlRolDe(u)] : "Sin acceso"}</div></td>
    <td>${isAdmin ? `<select class="mini rrhh-sel" data-uid="${u.uid}" title="Acceso a RRHH (planillas de sueldos)">${RRHH_OPC.map(o => `<option value="${o[0]}" ${((u.sistemas && u.sistemas.rrhh) || "") === o[0] ? "selected" : ""}>${o[1]}</option>`).join("")}</select>` : ""}
      <div style="font-size:11px;color:var(--muted);margin-top:4px">${rrhhRolDe(u) ? "Entra como " + RRHH_TXT[rrhhRolDe(u)] : "Sin acceso"}</div></td>
    <td>${u.active ? '<span class="pill agent">Activo</span>' : '<span class="pill" style="background:var(--panel2);color:var(--muted);border:1px solid var(--line)">Inactivo</span>'}</td>
    <td style="white-space:nowrap">${isAdmin ? `<button class="mini" data-acceso="${u.uid}" data-nombre="${escape(u.name || "")}" data-correo="${escape(u.email || "")}" data-rol="${escape(ROLE_LABELS[u.role] || u.role || "")}" data-ctrl="${ctrlRolDe(u) ? "1" : ""}" data-rrhh="${rrhhRolDe(u) ? "1" : ""}" title="Copia un mensaje con los accesos para enviar por WhatsApp">${ICO("copy")} Copiar accesos</button> ` : ""}${u.uid === ME.uid ? "" : `<button class="mini" data-toggle="${u.uid}" data-s="${u.active}">${u.active ? "Desactivar" : "Activar"}</button>`}</td></tr>`;
  }).join("");
  el("v-users").innerHTML = `<h1>Usuarios</h1><p class="lead">Crea las cuentas de tu equipo y define qué ve cada rol. <b>Estos mismos usuarios sirven para todos los sistemas internos</b>: el Panel, el CRM (extensión de WhatsApp) CONTROL (Portal de repartidores) y RRHH (planillas de sueldos). En las columnas <b>CONTROL</b> y <b>RRHH</b> eliges con qué permiso entra cada uno; «Automático» lo decide según su rol del panel (en RRHH, solo los Admin). Para auditores: RRHH → «Solo lectura».</p>
    <div class="subtabs" id="u_tabs">
      <button class="subtab ${USR_TAB === "lista" ? "on" : ""}" data-t="lista">👥 Usuarios (${USERS.length})</button>
      <button class="subtab ${USR_TAB === "crear" ? "on" : ""}" data-t="crear">➕ Crear usuario</button>
      ${isAdminStrict() ? `<button class="subtab ${USR_TAB === "permisos" ? "on" : ""}" data-t="permisos">🔐 Permisos por rol</button>` : ""}
    </div>
    <div class="u-pane" data-t="crear" style="display:${USR_TAB === "crear" ? "block" : "none"}">
    <div class="formcard">
      <h3 style="margin:0 0 14px">Crear usuario</h3>
      <label>Nombre</label><input id="u_name" placeholder="Ej. María López">
      <label>Correo</label><input id="u_email" type="email" placeholder="maria@empresa.com">
      <label>PIN / contraseña (mínimo 6)</label><input id="u_pin" placeholder="Ej. 123456">
      <label>Rol</label><select id="u_role">${roleOptionsHTML("agent")}</select>
      <p class="note" style="margin:6px 0 0">Roles del <b>panel</b>: Admin, Supervisor, Editor, Cajero, Lector. El rol <b>Agente</b> es solo para la extensión de WhatsApp (no entra al panel).</p>
      <button class="btn" id="u_create">Crear usuario</button>
      <div class="msg" id="u_msg"></div>
      <p class="note" style="margin-top:8px">El usuario queda activo al instante. Comparte con esa persona su correo y PIN para que entre a la extensión.</p>
    </div>
    </div>
    <div class="u-pane" data-t="lista" style="display:${USR_TAB === "lista" ? "block" : "none"}">
    <table><thead><tr><th>Usuario</th><th>Rol</th><th>PIN / Contraseña</th><th title="Panel del Portal de repartidores">CONTROL</th><th title="Recursos Humanos y planillas de sueldos">RRHH</th><th>Estado</th><th></th></tr></thead><tbody>${rows}</tbody></table>
    ${isAdmin ? `<div class="note" style="margin-top:12px;line-height:1.6">
      <b>PIN / Contraseña</b> = tu <b>cuaderno privado</b> (solo lo ve el admin). Firebase cifra la contraseña real y nadie la puede leer, así que aquí solo la <b>anotas</b>para recordarla. <b>Anotar NO cambia la contraseña.</b><br>
      <b>¿Alguien olvidó su contraseña?</b>Toca <b>Restablecer</b>: le llega un correo a esa cuenta con un enlace para poner una nueva. Cuando la ponga, anótala aquí con el para tenerla a mano.<br>
      <span style="color:var(--muted)">Nota: para crear usuarios nuevos, el PIN que escribes sí es el de acceso desde el inicio. El problema es solo con los usuarios viejos cuya contraseña ya nadie recuerda.</span>
    </div>` : ""}
    </div>
    ${isAdminStrict() ? `<div class="u-pane" data-t="permisos" id="u_permisos" style="display:${USR_TAB === "permisos" ? "block" : "none"}"></div>` : ""}`;
  el("v-users").querySelectorAll("#u_tabs .subtab").forEach(b => b.onclick = () => {
    USR_TAB = b.dataset.t;
    el("v-users").querySelectorAll("#u_tabs .subtab").forEach(x => x.classList.toggle("on", x === b));
    el("v-users").querySelectorAll(".u-pane").forEach(p => p.style.display = p.dataset.t === USR_TAB ? "block" : "none");
  });
  if (isAdminStrict()) renderPermisosMatrix();

  el("u_create").onclick = async () => {
    const name = el("u_name").value.trim(), email = el("u_email").value.trim(), pin = el("u_pin").value, role = el("u_role").value;
    const msg = el("u_msg"); msg.className = "msg";
    if (!name || !email || pin.length < 6) { msg.className = "msg err"; msg.textContent = "Completa nombre, correo y un PIN de 6+ caracteres."; return; }
    el("u_create").disabled = true; msg.textContent = "Creando…";
    try {
      const cred = await createUserWithEmailAndPassword(auth2, email, pin);
      await setDoc(doc(db, "users", cred.user.uid), { name, email, role, active: true, signature: "", createdAt: serverTimestamp() });
      try { await setDoc(doc(db, "userPins", cred.user.uid), { pin, email, updatedAt: serverTimestamp() }); } catch (e) {}
      await signOut(auth2);
      msg.className = "msg ok"; msg.textContent = "✓ Usuario creado. Dale su correo y PIN.";
      el("u_name").value = ""; el("u_email").value = ""; el("u_pin").value = "";
      USR_TAB = "lista"; renderUsers();
    } catch (e) {
      msg.className = "msg err";
      msg.textContent = e.code === "auth/email-already-in-use" ? "Ese correo ya está registrado." : ("Error: " + (e.code || e.message));
    } finally { el("u_create").disabled = false; }
  };
  document.querySelectorAll(".u-nom").forEach(b => b.onclick = async () => {
    const n = prompt("Nuevo nombre del usuario:", b.dataset.nombre || ""); if (n == null) return;
    const nombre = n.replace(/\s+/g, " ").trim(); if (!nombre || nombre === b.dataset.nombre) return;
    try {
      await updateDoc(doc(db, "users", b.dataset.uid), { name: nombre });
      if (b.dataset.uid === ME.uid) { ME.name = nombre; el("who").textContent = `${ME.name} · ${ROLE_LABELS[ME.role] || ME.role}`; }
      try { await ctrlSync(b.dataset.uid); } catch (e) {}
      renderUsers();
    } catch (e) { alert("No se pudo cambiar el nombre: " + (e.code || e.message)); }
  });
  document.querySelectorAll(".u-aviso").forEach(c => c.onchange = async () => {
    const t = c.dataset.tipo, campo = t === "revision" ? "avisoRevision" : "avisoRetiro";
    c.disabled = true;
    try { await setDoc(doc(db, "config", "app"), { [campo]: { [c.dataset.uid]: c.checked } }, { merge: true }); AVISOS_CFG[t][c.dataset.uid] = c.checked; if (c.dataset.uid === ME.uid) avIniciar(); }
    catch (e) { c.checked = !c.checked; alert("No se pudo guardar el aviso: " + (e.code || e.message)); }
    c.disabled = false;
  });
  document.querySelectorAll(".u-recp").forEach(c => c.onchange = async () => {
    c.disabled = true;
    try { await setDoc(doc(db, "config", "app"), { recepCorregir: { [c.dataset.uid]: c.checked } }, { merge: true }); RECEP_PERM[c.dataset.uid] = c.checked; }
    catch (e) { c.checked = !c.checked; alert("No se pudo guardar el permiso: " + (e.code || e.message)); }
    c.disabled = false;
  });
  document.querySelectorAll(".role-sel").forEach(s =>s.onchange = async () => { await updateDoc(doc(db, "users", s.dataset.uid), { role: s.value }); await ctrlSync(s.dataset.uid); renderUsers(); });
  document.querySelectorAll("[data-toggle]").forEach(b =>b.onclick = async () => { await updateDoc(doc(db, "users", b.dataset.toggle), { active: b.dataset.s !== "true" }); await ctrlSync(b.dataset.toggle); renderUsers(); });
  document.querySelectorAll(".rrhh-sel").forEach(s => s.onchange = async () => { s.disabled = true; await updateDoc(doc(db, "users", s.dataset.uid), { "sistemas.rrhh": s.value }); await ctrlSync(s.dataset.uid); renderUsers(); });
  document.querySelectorAll(".ctrl-sel").forEach(s => s.onchange = async () => { s.disabled = true; await updateDoc(doc(db, "users", s.dataset.uid), { "sistemas.control": s.value }); await ctrlSync(s.dataset.uid); renderUsers(); });
  // Mensaje de accesos listo para WhatsApp (usa la contraseña anotada en la columna PIN)
  document.querySelectorAll("[data-acceso]").forEach(b => b.onclick = async () => {
    const uid = b.dataset.acceso, u = { name: b.dataset.nombre, email: b.dataset.correo, rolTxt: b.dataset.rol };
    const fila = b.closest("tr"), i = fila && fila.querySelector(".pin-in");
    const pin = (i && i.value) || "";
    if (!pin && !confirm("Este usuario no tiene contraseña anotada en la columna PIN.\n\n¿Copiar el mensaje igual (con la contraseña en blanco)?")) return;
    const msg = [
      "*Accesos Panel, CRM" + (b.dataset.ctrl ? ", CONTROL" : "") + (b.dataset.rrhh ? ", RRHH" : "") + "*:",
      "*Link CRM*: https://microsoftedge.microsoft.com/addons/detail/nummeros-by-contax-%E2%80%94-crm-/hhhomdbjhagdapmfkgajimjcnbpamlpj",
      "*Link Panel*: https://nummerospanel.contaxbolivia.com/",
      ...(b.dataset.ctrl ? ["*Link CONTROL (repartidores)*: " + CTRL_URL] : []),
      ...(b.dataset.rrhh ? ["*Link RRHH (planillas)*: " + RRHH_URL] : []),
      "*Usuario*: " + (u.name || "—"),
      "*Correo*: " + (u.email || "—"),
      "*Contraseña*: " + (pin || "_______"),
      "*Rol*: " + (u.rolTxt || "—")
    ].join("\n");
    try { await navigator.clipboard.writeText(msg); const o = b.innerHTML; b.innerHTML = ICO("check") + " Copiado"; setTimeout(() => { b.innerHTML = o; }, 2000); }
    catch (e) { prompt("Copia este mensaje:", msg); }
  });
  document.querySelectorAll(".pin-eye").forEach(e => e.onclick = () => {
    const fe = e.closest("tr"), i = fe && fe.querySelector(".pin-in");
    if (!i) return; const ver = i.type === "password"; i.type = ver ? "text" : "password"; e.innerHTML = ver ? ICO("eyeOff") + " Ocultar" : ICO("eye") + " Ver";
  });
  // Cambia la contraseña al instante (vía el script de Apps Script, que verifica que seas Admin)
  document.querySelectorAll(".pin-set").forEach(b => b.onclick = async () => {
    const uid = b.dataset.uid, u = USERS.find(x => x.uid === uid) || {};
    const filaN = b.closest("tr"), inp = filaN && filaN.querySelector(".pin-new"), nueva = (inp && inp.value || "").trim();
    if (nueva.length < 6) { alert("La nueva contraseña debe tener al menos 6 caracteres."); if (inp) inp.focus(); return; }
    if (!confirm(`¿Cambiar la contraseña de ${u.name || u.email} a:\n\n${nueva}\n\nSe cerrará su sesión en el panel y en el CRM, y tendrá que entrar con la nueva.`)) return;
    const url = await recibosUrlGet();
    if (!url) { alert("Falta la URL del script en Configuración → Conexiones (Recibos por correo)."); return; }
    b.disabled = true; const o = b.innerHTML; b.textContent = "Cambiando…";
    try {
      const idToken = await auth.currentUser.getIdToken(true);
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "admin_set_password", idToken, uid, password: nueva }) }).then(x => x.json());
      if (!r.ok) throw new Error(r.error || "No se pudo cambiar.");
      const actual = filaN && filaN.querySelector(".pin-in"); if (actual) { actual.value = nueva; actual.type = "text"; }
      if (inp) inp.value = "";
      b.innerHTML = ICO("check") + " Listo"; setTimeout(() => { b.innerHTML = o; b.disabled = false; }, 2500);
    } catch (e) { b.innerHTML = o; b.disabled = false; alert("No se pudo cambiar la contraseña:\n" + (e.message || e)); }
  });

}

// ---------- Permisos por rol (qué pestañas ve cada rol) ----------
const PERM_ROLES = ["supervisor", "editor", "cajero", "lector"]; // admin siempre ve todo
let permWork = null; // copia de trabajo { rol: [views] }
let PERM_SUCIO = false;
async function renderPermisosMatrix() {
  const box = el("u_permisos"); if (!box) return;
  // Copia de trabajo desde lo configurado (o defaults). Si hay cambios sin guardar, se conservan.
  if (!PERM_SUCIO || !permWork) { permWork = {}; PERM_ROLES.forEach(r => { permWork[r] = (roleViewsFor(r) || []).slice(); }); }
  sinGuardarRegistrar("users", () => PERM_SUCIO ? { que: "los Permisos por rol", guardar: () => el("perm_save") && el("perm_save").onclick() } : null);
  paintPermisosMatrix();
}
function paintPermisosMatrix() {
  const box = el("u_permisos"); if (!box) return;
  const head = `<tr><th style="text-align:left">Pestaña</th>${PERM_ROLES.map(r => `<th style="text-align:center">${ROLE_LABELS[r]}</th>`).join("")}</tr>`;
  let body = "";
  NAV_SECTIONS.forEach(sec => {
    body += `<tr><td colspan="${PERM_ROLES.length + 1}" style="background:var(--panel2);font-weight:700;font-size:12px;letter-spacing:.04em;color:var(--muted);padding:8px 10px">${sec.label}</td></tr>`;
    sec.views.forEach(v => {
      body += `<tr><td>${VIEW_LABELS[v] || v}</td>${PERM_ROLES.map(r => {
        const on = permWork[r].indexOf(v) >= 0;
        return `<td style="text-align:center"><input type="checkbox" class="perm-chk" data-role="${r}" data-view="${v}" ${on ? "checked" : ""} style="width:auto"></td>`;
      }).join("")}</tr>`;
    });
  });
  box.innerHTML = `<div class="formcard" style="max-width:none">
    <h3 style="margin:0 0 6px">Permisos por rol — qué pestañas ve cada quién</h3>
    <p class="note" style="margin:0 0 12px">Marca las pestañas que cada rol puede <b>ver</b>. <b>Admin</b> siempre ve todo. Cuando un usuario entre, solo verá lo marcado para su rol. (La edición/borrado sigue protegida por rol y por las reglas de seguridad de Firestore.)</p>
    <div style="overflow-x:auto"><table style="min-width:520px"><thead>${head}</thead><tbody>${body}</tbody></table></div>
    <div style="display:flex;gap:8px;align-items:center;margin-top:14px;flex-wrap:wrap;position:sticky;bottom:0;z-index:5;background:var(--panel);padding:12px 0;border-top:1px solid var(--line)">
      <button class="btn" id="perm_save" style="margin:0">Guardar permisos</button>
      <button class="btn sec" id="perm_reset" style="border:1px solid var(--line)">Restaurar valores por defecto</button>
      <span class="msg" id="perm_msg"></span>
    </div>
  </div>`;
  box.querySelectorAll(".perm-chk").forEach(c => c.onchange = () => {
    const r = c.dataset.role, v = c.dataset.view;
    const arr = permWork[r]; const i = arr.indexOf(v);
    if (c.checked && i < 0) arr.push(v); else if (!c.checked && i >= 0) arr.splice(i, 1);
    PERM_SUCIO = true; const m = el("perm_msg"); m.className = "msg err"; m.textContent = "Hay cambios sin guardar.";
  });
  el("perm_reset").onclick = () => { PERM_ROLES.forEach(r => { permWork[r] = (DEFAULT_ROLE_VIEWS[r] || []).slice(); }); PERM_SUCIO = true; paintPermisosMatrix(); const m = el("perm_msg"); m.className = "msg err"; m.textContent = "Valores por defecto puestos: falta guardar."; };
  el("perm_save").onclick = async () => {
    const msg = el("perm_msg"); msg.className = "msg"; msg.textContent = "Guardando…";
    const perms = { admin: ALL_VIEWS.slice() };
    PERM_ROLES.forEach(r => { perms[r] = permWork[r].slice(); });
    try {
      await setDoc(doc(db, "config", "app"), { rolePerms: perms, updatedAt: serverTimestamp() }, { merge: true });
      ROLE_VIEWS = perms; PERM_SUCIO = false;
      buildNav(); // refleja los cambios en el menú de inmediato
      msg.className = "msg ok"; msg.textContent = "✓ Permisos guardados. Cada rol verá solo lo marcado la próxima vez que entre.";
    } catch (e) { msg.className = "msg err"; msg.textContent = "Error: " + (e.code || e.message) + " (solo el administrador puede cambiar permisos)."; }
  };
}

// ---------- Configuración IA ----------
const AI_MODELS = {
  deepseek: [["deepseek-chat", "deepseek-chat (recomendado)"], ["deepseek-reasoner", "deepseek-reasoner (razonamiento)"]],
  gemini: [["gemini-2.5-flash", "gemini-2.5-flash (recomendado)"], ["gemini-2.5-pro", "gemini-2.5-pro (más potente)"], ["gemini-flash-latest", "gemini-flash-latest (siempre el más nuevo)"]]
};
const AI_HELP = {
  deepseek: 'Consigue tu clave en <a href="https://platform.deepseek.com/api_keys" target="_blank" style="color:var(--green)">platform.deepseek.com</a> (crea cuenta, agrega saldo — es muy barato — y crea una API key). Empieza con <code>sk-</code>.',
  gemini: 'Consigue tu clave gratis en <a href="https://aistudio.google.com/app/apikey" target="_blank" style="color:var(--green)">aistudio.google.com/app/apikey</a>. Empieza con <code>AIza</code>.'
};
async function renderConfig() {
  let cfg = {};
  try { const s = await getDoc(doc(db, "config", "app")); if (s.exists()) cfg = s.data(); } catch (e) {}
  const provider = cfg.provider || (cfg.geminiKey ? "gemini" : "deepseek");
  const curKey = cfg.aiKey || cfg.geminiKey || "";
  const curModel = cfg.aiModel || cfg.geminiModel || "";
  el("v-config").innerHTML = `<h1>Configuración</h1><p class="lead">Todo lo del sistema en un solo lugar, ordenado por secciones. Pones las claves y conexiones UNA vez y funciona para TODO el equipo.</p>
    <div class="subtabs" id="cfgtabs">
      <button class="subtab on" data-pane="ia">IA</button>
      <button class="subtab" data-pane="empresa">Empresa</button>
      <button class="subtab" data-pane="conexiones">Conexiones</button>
      <button class="subtab" data-pane="recepcion">Recepción</button>
      <button class="subtab" data-pane="conocimiento">Conocimiento IA</button>
      ${isAdminStrict() ? `<button class="subtab" data-pane="telegram">🤖 Bot de Telegram</button>` : ""}
    </div>
    <div class="cfgpane" data-pane="ia">
    <div class="formcard">
      <label>Proveedor de IA</label>
      <select id="c_provider">
        <option value="deepseek">DeepSeek (barato)</option>
        <option value="gemini">Google Gemini (gratis)</option>
      </select>
      <label>Clave (API key)</label>
      <input id="c_key" type="password" placeholder="Pega aquí tu clave" value="${escape(curKey)}">
      <label>Modelo</label>
      <select id="c_model"></select>
      <button class="btn" id="c_save">Guardar</button>
      <div class="msg" id="c_msg"></div>
      <p class="note" id="c_help" style="margin-top:10px"></p>
    </div>
    <div class="formcard">
      <h3 style="margin:0 0 6px">Clave de Gemini para leer comprobantes (opcional)</h3>
      <p class="note" style="margin:0 0 12px">Si tu IA principal (arriba) es DeepSeek, DeepSeek no puede leer imágenes. Pega aquí una clave de <b>Gemini</b>(empieza con <code>AIza</code>) que se usará <b>solo</b>para el lector de comprobantes del CRM. Todo lo demás sigue con la IA principal.</p>
      <label>Clave de Gemini (solo lector de comprobantes)</label>
      <input id="c_vision" type="password" placeholder="AIza… (déjalo vacío si tu IA principal ya es Gemini)" value="${escape(cfg.visionKey || "")}">
      <label style="margin-top:10px">Modelo para leer comprobantes (pasarela y Recepción)</label>
      <select id="c_vmodel">${[["auto", "Automático: el más rápido disponible (recomendado)"], ["gemini-flash-lite-latest", "Gemini Flash-Lite (última versión) · el más rápido"], ["gemini-flash-latest", "Gemini Flash (última versión) · más preciso"]].map(([v, l]) => `<option value="${v}" ${(/latest|auto/.test(cfg.visionModel || "") ? cfg.visionModel : "auto") === v ? "selected" : ""}>${l}</option>`).join("")}</select>
      <p class="note" style="margin:8px 0 10px">Para que lea en 2 a 4 segundos sin esperas, activa la <b>facturación</b> en Google AI Studio para el proyecto de esta clave (la misma clave pasa a ser de pago; no hay que cambiarla aquí). Si creas una clave nueva en un proyecto con facturación, pégala arriba.</p>
      <button class="btn" id="c_visionsave">Guardar clave de comprobantes</button>
      <button class="btn sec" id="c_visiontest" style="border:1px solid var(--line)">Probar velocidad</button>
      <div class="msg" id="c_visionmsg"></div>
    </div>
    </div>
    <div class="cfgpane" data-pane="empresa" style="display:none">
    <div class="formcard">
      <h3 style="margin:0 0 6px">Datos de la empresa</h3>
      <p class="note" style="margin:0 0 12px">El nombre se usa en la variable <code>{empresa}</code>de las respuestas rápidas.</p>
      <label>Nombre de la empresa</label>
      <input id="c_company" placeholder="Ej. CONTAX" value="${escape(cfg.company || "")}">
      <button class="btn" id="c_csave">Guardar empresa</button>
      <div class="msg" id="c_cmsg"></div>
    </div>
    </div>
    <div class="cfgpane" data-pane="conexiones" style="display:none">
    <div class="formcard">
      <h3 style="margin:0 0 6px">Sistema Contable (sistema.contaxbolivia.com)</h3>
      <p class="note" style="margin:0 0 12px">El Sistema Contable lee automáticamente la lista de <b>Estados Financieros</b> del panel y puede cambiar su estado (Pendiente / En proceso / Entregado). En el Sistema Contable, pestaña <b>Lista EEFF → Panel NUMMEROS</b>, pega esta clave una sola vez.</p>
      ${isAdmin() ? `<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><input id="c_siskey" readonly value="${escape(cfg.sistemaKey || "")}" placeholder="Aún no hay clave" style="flex:1;min-width:240px;font-family:monospace">
        <button class="btn sec" id="c_siscopy" style="border:1px solid var(--line)">Copiar</button><button class="btn" id="c_sisgen">${cfg.sistemaKey ? "Generar otra clave" : "Generar clave"}</button></div>
        <div class="msg" id="c_sismsg"></div>` : `<p class="note">Solo el administrador puede ver la clave.</p>`}
    </div>
    <div class="formcard">
      <p class="note" style="margin:0">La Base de Datos y las Respuestas rápidas ahora viven 100% en la nube (Firebase); ya no necesitas puentes de Google Sheets para ellas. Aquí solo queda el puente de Recibos por correo.</p>
    </div>
    <div class="formcard">
      <h3 style="margin:0 0 6px">Recibos por correo (Gmail CONTAX)</h3>
      <p class="note" style="margin:0 0 12px">Pega la URL del "puente" de recibos (Apps Script <b>PUENTE-RECIBOS.gs</b>) publicado desde la cuenta de Gmail de CONTAX.
      Con esto la pestaña <b>Recepción</b>envía automáticamente el recibo en PDF al correo del cliente cuando registras un pago.
      Si lo dejas vacío, igual se registra el pago pero no se envía el correo.</p>
      <label>URL del puente de Recibos (…/exec)</label>
      <input id="c_recibos" placeholder="https://script.google.com/macros/s/…/exec" value="${escape(cfg.recibosUrl || "")}">
      <button class="btn" id="c_recibossave">Guardar URL</button>
      <div class="msg" id="c_recibosmsg"></div>
    </div>
    </div>
    <div class="cfgpane" data-pane="recepcion" style="display:none">
    <div class="formcard" style="max-width:none">
      <h3 style="margin:0 0 6px">Recepción — Numeración automática</h3>
      <p class="note" style="margin:0 0 12px">Define desde qué número siguen el <b>N° de Recepción</b>y el <b>N° de Comprobante/Recibo</b>, y el <b>N° de Gasto</b>(Egresos). El sistema usa el número y sube +1 solo en cada registro.</p>
      <div class="grid3">
        <div class="field"><label>Próximo N° Recepción</label><input id="c_nrec" type="number" value="${escape(String(cfg.nextRecep != null ? cfg.nextRecep : 7048))}"></div>
        <div class="field"><label>Próximo N° Comprobante</label><input id="c_ncom" type="number" value="${escape(String(cfg.nextRecibo != null ? cfg.nextRecibo : 7784))}"></div>
        <div class="field"><label>Próximo N° Gasto (Egresos)</label><input id="c_ngas" type="number" value="${escape(String(cfg.nextGasto != null ? cfg.nextGasto : 1002))}"></div>
      </div>
      <button class="btn" id="c_numsave">Guardar numeración</button>
      <div class="msg" id="c_nummsg"></div>
    </div>
    <div class="formcard" style="max-width:none">
      <h3 style="margin:0 0 6px">Recepción — Listas desplegables</h3>
      <p class="note" style="margin:0 0 12px">Un valor por línea. Estas listas aparecen en Recepción y Egresos. Si dejas una vacía, se usan los valores por defecto. El <b>Detalle de servicio</b> ahora está separado por categoría: en Recepción se muestra solo el detalle que corresponde al servicio elegido.</p>
      <div class="field"><label>Servicios (SERVICIOS CONTAX)</label><textarea id="c_l_servicios" style="min-height:170px">${escape((recListas(cfg).servicios).join("\n"))}</textarea></div>
      <div class="grid2">
        <div class="field"><label>Detalle — Declaraciones</label><textarea id="c_l_detdecl" style="min-height:220px">${escape((recListas(cfg).detallesDeclaracion).join("\n"))}</textarea></div>
        <div class="field"><label>Detalle — Trámites</label><textarea id="c_l_dettram" style="min-height:220px">${escape((recListas(cfg).detallesTramite).join("\n"))}</textarea></div>
        <div class="field"><label>Detalle — Balances (EEFF)</label><textarea id="c_l_detbal" style="min-height:220px">${escape((recListas(cfg).detallesBalance).join("\n"))}</textarea></div>
        <div class="field"><label>Detalle — Facturación</label><textarea id="c_l_detfact" style="min-height:220px">${escape((recListas(cfg).detallesFacturacion).join("\n"))}</textarea></div>
      </div>
      <div class="grid3">
        <div class="field"><label>Formas de pago</label><textarea id="c_l_pagos" style="min-height:200px">${escape((recListas(cfg).pagos).join("\n"))}</textarea></div>
        <div class="field"><label>Atención (personas)</label><textarea id="c_l_atencion" style="min-height:200px">${escape((recListas(cfg).atencion).join("\n"))}</textarea></div>
        <div class="field"><label>Cuentas contables (Egresos)</label><textarea id="c_l_cuentas" style="min-height:200px">${escape((recListas(cfg).cuentas).join("\n"))}</textarea></div>
      </div>
      <button class="btn" id="c_listsave">Guardar listas</button>
      <div class="msg" id="c_listmsg"></div>
    </div>
    </div>
    <div class="cfgpane" data-pane="conocimiento" style="display:none">
    <div class="formcard" style="max-width:none">
      <h3 style="margin:0 0 6px">Conocimiento de la empresa (para la IA)</h3>
      <p class="note" style="margin:0 0 12px">Escribe aquí todo lo que la IA debe saber de tu empresa: qué es CONTAX, servicios y precios,
      formas de pago, horarios, procedimientos, tono de respuesta, datos de contacto, preguntas frecuentes, etc.
      La IA usará esto como base en <b>Consultar</b>, <b>Sugerir</b>, <b>Mejorar</b>y <b>Resumir</b>, para todo el equipo.</p>
      <textarea id="c_context" style="width:100%;height:calc(100vh - 340px);min-height:420px;resize:vertical;padding:12px;background:var(--panel2);border:1px solid var(--line);border-radius:8px;color:var(--txt);font-size:13px;line-height:1.5;font-family:inherit" placeholder="Ej:
CONTAX es una empresa de contabilidad e impuestos en Santa Cruz, Bolivia.
Servicios: declaraciones mensuales, RCV, balances, trámites SEPREC/SIAT, emisión y verificación de facturas, asesoramiento.
Precios: declaración mensual desde Bs 50; balance desde Bs …
Formas de pago: QR / transferencia. Enviar comprobante por WhatsApp.
Horario: Lun-Vie 8:30-18:00.
Tono: cordial, claro y profesional. Tratar de 'usted'.
Contacto: …">${escape(cfg.aiContext || "")}</textarea>
      <div style="display:flex;gap:10px;align-items:center;margin-top:10px;flex-wrap:wrap"><button class="btn" id="c_ctxsave" style="margin:0">Guardar conocimiento</button>
        <span class="note" id="c_ctxcnt" style="margin:0"></span><span class="msg" id="c_ctxmsg" style="margin:0"></span></div>
    </div>
    </div>
    ${isAdminStrict() ? `<div class="cfgpane" data-pane="telegram" style="display:none"><div class="formcard" style="max-width:none" id="tg_box"></div></div>` : ""}`;
  // Subpestañas de Configuración
  el("v-config").querySelectorAll("#cfgtabs .subtab").forEach(b => b.onclick = () => {
    el("v-config").querySelectorAll("#cfgtabs .subtab").forEach(x => x.classList.toggle("on", x === b));
    el("v-config").querySelectorAll(".cfgpane").forEach(p => p.style.display = (p.dataset.pane === b.dataset.pane ? "" : "none"));
    if (b.dataset.pane === "telegram") { el("tg_box").innerHTML = `<h3 style="margin:0 0 6px">🤖 Bot de Telegram para egresos</h3><p class="note" style="margin:0"><span class="cx-spin"></span> Cargando…</p>`; tgPintar(); }
  });
  const provSel = el("c_provider"); provSel.value = provider;
  function fillModels() {
    const p = provSel.value;
    el("c_model").innerHTML = AI_MODELS[p].map(([v, t]) => `<option value="${v}">${t}</option>`).join("");
    if (curModel && AI_MODELS[p].some(m =>m[0] === curModel)) el("c_model").value = curModel;
    el("c_help").innerHTML = AI_HELP[p];
  }
  fillModels();
  provSel.onchange = fillModels;
  el("c_save").onclick = async () => {
    const msg = el("c_msg"); msg.className = "msg"; msg.textContent = "Guardando…";
    try {
      await setDoc(doc(db, "config", "app"), { provider: provSel.value, aiKey: el("c_key").value.trim(), aiModel: el("c_model").value, updatedAt: serverTimestamp() }, { merge: true });
      msg.className = "msg ok"; msg.textContent = "✓ Guardado. La IA ya funciona para todo el equipo.";
    } catch (e) { msg.className = "msg err"; msg.textContent = "Error: " + (e.code || e.message); }
  };
  if (el("c_siscopy")) el("c_siscopy").onclick = () => { try { navigator.clipboard.writeText(el("c_siskey").value); el("c_sismsg").className = "msg ok"; el("c_sismsg").textContent = "Clave copiada."; } catch (e) {} };
  if (el("c_sisgen")) el("c_sisgen").onclick = async () => {
    if (el("c_siskey").value && !confirm("Si generas otra clave, el Sistema Contable dejará de conectarse hasta que pegues la nueva. ¿Continuar?")) return;
    const a = new Uint8Array(18); crypto.getRandomValues(a);
    const k = "sis_" + Array.from(a, b => b.toString(16).padStart(2, "0")).join("");
    try { await setDoc(doc(db, "config", "app"), { sistemaKey: k, updatedAt: serverTimestamp() }, { merge: true }); el("c_siskey").value = k; el("c_sismsg").className = "msg ok"; el("c_sismsg").textContent = "Clave lista. Cópiala y pégala en el Sistema Contable (la conexión toma hasta 2 minutos en activarse)."; }
    catch (e) { el("c_sismsg").className = "msg err"; el("c_sismsg").textContent = "Error: " + (e.code || e.message); }
  };
  el("c_visionsave").onclick = async () => {
    const msg = el("c_visionmsg"); msg.className = "msg"; msg.textContent = "Guardando…";
    try { await setDoc(doc(db, "config", "app"), { visionKey: el("c_vision").value.trim(), visionModel: el("c_vmodel").value, updatedAt: serverTimestamp() }, { merge: true }); msg.className = "msg ok"; msg.textContent = "Guardado. La pasarela lo usa en máximo 2 minutos."; }
    catch (e) { msg.className = "msg err"; msg.textContent = "Error: " + (e.code || e.message); }
  };
  el("c_visiontest").onclick = async () => {
    const msg = el("c_visionmsg"), key = el("c_vision").value.trim(), model = el("c_vmodel").value === "auto" ? "gemini-3.5-flash-lite" : el("c_vmodel").value;
    if (!key) { msg.className = "msg err"; msg.textContent = "Pega primero la clave."; return; }
    msg.className = "msg"; msg.textContent = "Probando " + model + "…";
    // Imagen de prueba pequeña con un texto de comprobante (se dibuja aquí mismo)
    const cv = document.createElement("canvas"); cv.width = 600; cv.height = 300; const g = cv.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, 600, 300); g.fillStyle = "#000"; g.font = "22px sans-serif";
    ["Banco Nacional de Bolivia", "Transferencia QR exitosa", "Importe: Bs 50.00", "Destino: CONTAX SRL", "Fecha: 26/10/2026 20:15", "Nro. operacion: 00123456"].forEach((t, i) => g.fillText(t, 30, 45 + i * 42));
    const b64 = cv.toDataURL("image/jpeg", 0.8).split(",")[1];
    const gen = cxGenConfig(model, { temperature: 0.1, maxOutputTokens: 1024, responseMimeType: "application/json" });
    const t0 = performance.now();
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: 'Lee el comprobante. Responde solo JSON {"importe":"","destino":"","nroOperacion":""}' }, { inline_data: { mime_type: "image/jpeg", data: b64 } }] }], generationConfig: gen }) });
      const ms = Math.round(performance.now() - t0), txt = await r.text();
      if (r.ok) { msg.className = "msg ok"; msg.textContent = `Respondió en ${(ms / 1000).toFixed(1)} segundos. ` + (ms > 6000 ? "Es lento: activa la facturación de la clave en Google AI Studio." : "Velocidad buena."); }
      else { msg.className = "msg err"; msg.textContent = `Error ${r.status} en ${(ms / 1000).toFixed(1)} s` + (r.status === 429 ? ": se acabó el límite gratuito. Activa la facturación en Google AI Studio." : r.status === 503 ? ": Google está saturado (pasa más en el plan gratuito)." : ": " + txt.slice(0, 160)); }
    } catch (e) { msg.className = "msg err"; msg.textContent = "No se pudo conectar: " + e.message; }
  };
  el("c_csave").onclick = async () => {
    const msg = el("c_cmsg"); msg.className = "msg"; msg.textContent = "Guardando…";
    try { await setDoc(doc(db, "config", "app"), { company: el("c_company").value.trim(), updatedAt: serverTimestamp() }, { merge: true }); msg.className = "msg ok"; msg.textContent = "✓ Empresa guardada."; }
    catch (e) { msg.className = "msg err"; msg.textContent = "Error: " + (e.code || e.message); }
  };
  el("c_recibossave").onclick = async () => {
    const msg = el("c_recibosmsg"); msg.className = "msg"; msg.textContent = "Guardando…";
    try { await setDoc(doc(db, "config", "app"), { recibosUrl: el("c_recibos").value.trim(), updatedAt: serverTimestamp() }, { merge: true }); msg.className = "msg ok"; msg.textContent = "✓ URL guardada. La pestaña Recepción ya puede enviar recibos."; }
    catch (e) { msg.className = "msg err"; msg.textContent = "Error: " + (e.code || e.message); }
  };
  el("c_numsave").onclick = async () => {
    const msg = el("c_nummsg"); msg.className = "msg"; msg.textContent = "Guardando…";
    try { await setDoc(doc(db, "config", "app"), { nextRecep: parseInt(el("c_nrec").value, 10) || 1, nextRecibo: parseInt(el("c_ncom").value, 10) || 1, nextGasto: parseInt(el("c_ngas").value, 10) || 1, updatedAt: serverTimestamp() }, { merge: true }); msg.className = "msg ok"; msg.textContent = "✓ Numeración guardada."; }
    catch (e) { msg.className = "msg err"; msg.textContent = "Error: " + (e.code || e.message); }
  };
  el("c_listsave").onclick = async () => {
    const msg = el("c_listmsg"); msg.className = "msg"; msg.textContent = "Guardando…";
    const toArr = id => (el(id) ? el(id).value : "").split("\n").map(s => s.trim()).filter(Boolean);
    const recListasVal = {
      servicios: toArr("c_l_servicios"),
      detallesDeclaracion: toArr("c_l_detdecl"), detallesTramite: toArr("c_l_dettram"),
      detallesBalance: toArr("c_l_detbal"), detallesFacturacion: toArr("c_l_detfact"),
      pagos: toArr("c_l_pagos"), atencion: toArr("c_l_atencion"), cuentas: toArr("c_l_cuentas")
    };
    try { await setDoc(doc(db, "config", "app"), { recListas: recListasVal, updatedAt: serverTimestamp() }, { merge: true }); msg.className = "msg ok"; msg.textContent = "✓ Listas guardadas. Ya aparecen en Recepción y Egresos."; }
    catch (e) { msg.className = "msg err"; msg.textContent = "Error: " + (e.code || e.message); }
  };
  // v169 · contador de caracteres (la IA lee hasta 40.000) y aviso si se sale sin guardar
  const ctxCnt = () => { const n = el("c_context").value.length; el("c_ctxcnt").innerHTML = `${n.toLocaleString("es-BO")} de 40.000 caracteres${n > 40000 ? ' · <b style="color:var(--danger)">lo que pase de 40.000 la IA no lo lee</b>' : ""}`; };
  ctxCnt();
  let ctxGuardado = el("c_context").value;
  el("c_context").oninput = ctxCnt;
  sinGuardarRegistrar("config", () => el("c_context") && el("c_context").value !== ctxGuardado ? { que: "el Conocimiento de la IA", guardar: () => el("c_ctxsave").onclick() } : null);
  el("c_ctxsave").onclick = async () => {
    const msg = el("c_ctxmsg"); msg.className = "msg"; msg.textContent = "Guardando…";
    try { await setDoc(doc(db, "config", "app"), { aiContext: el("c_context").value, updatedAt: serverTimestamp() }, { merge: true }); ctxGuardado = el("c_context").value; msg.className = "msg ok"; msg.textContent = "✓ Conocimiento guardado. La IA ya lo usa para todo el equipo."; }
    catch (e) { msg.className = "msg err"; msg.textContent = "Error: " + (e.code || e.message); }
  };
}

// ============================================================
//  MÓDULO CLIENTES (Portal) — base de datos BDCONTAX en Firebase
// ============================================================
let CLIENTES = [], cliFilter = "", cliEstado = "", cliTipo = "";

// Campos del cliente (clave interna, etiqueta, grupo, tipo)
const CLI_FIELDS = [
  ["codigoId", "Código ID", "Cliente", "text"],
  ["nit", "NIT", "Cliente", "text"],
  ["nombre", "Nombre o Razón Social", "Cliente", "text"],
  ["telefono", "Teléfono", "Cliente", "text"],
  ["correo", "Correo electrónico", "Cliente", "text"],
  ["tipoContribuyente", "Tipo de contribuyente", "Actividad", "text"],
  ["actividadPrincipal", "Actividad principal", "Actividad", "text"],
  ["actividadSecundaria", "Actividad secundaria", "Actividad", "text"],
  ["brindaServiciosA", "Brinda servicios a", "Actividad", "text"],
  ["fechaAperturaNit", "Fecha apertura NIT", "Actividad", "text"],
  ["usuario", "Usuario (impuestos)", "Actividad", "text"],
  ["password", "Contraseña (impuestos)", "Actividad", "secret"],
  ["passwordSiat", "Contraseña SIAT", "Actividad", "secret"],
  ["inicioCapital", "Inicio de capital", "SEPREC", "text"],
  ["estadoMatricula", "Estado de la matrícula SEPREC", "SEPREC", "text"],
  ["correoSeprec", "Correo SEPREC", "SEPREC", "text"],
  ["usuarioSeprec", "Usuario SEPREC", "SEPREC", "text"],
  ["passwordSeprec", "Contraseña SEPREC", "SEPREC", "secret"],
  ["contratosServicio", "Contratos de servicio", "Adicionales", "text"],
  ["estadoUsuario", "Estado del cliente", "Adicionales", "estado"],
  ["costoMensual", "Costo servicio mensual (Bs)", "Adicionales", "text"],
  ["fileUrl", "Carpeta / archivos (Drive URL)", "Adicionales", "text"],
  ["comentarios", "Comentarios", "Adicionales", "textarea"]
];
const CLI_GROUPS = ["Cliente", "Actividad", "SEPREC", "Adicionales"];

function cliIsActivo(c) { return /^activo/i.test(String(c.estadoUsuario || "").trim()); }
function cliMoney(v) {
  let s = String(v == null ? "" : v).replace(/\s/g, "");
  s = s.replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".").replace(/[^\d.]/g, "");
  const n = parseFloat(s); return isNaN(n) ? 0 : n;
}
function fmtBs(n) { return "Bs " + (Number(n) || 0).toLocaleString("es-BO", { minimumFractionDigits: 0, maximumFractionDigits: 2 }); }

async function loadClientes() {
  CLIENTES = [];
  try { (await getDocs(collection(db, "clientes"))).forEach(d =>CLIENTES.push({ id: d.id, ...d.data() })); } catch (e) {}
  CLIENTES.sort((a, b) => (Number(a.codigoId) || 9e9) - (Number(b.codigoId) || 9e9) || String(a.nombre || "").localeCompare(String(b.nombre || "")));
}

async function renderClientes() {
  await loadClientes();
  const canEdit = canEditClientes();
  const isAdmin = ME.role === "admin";
  const term = cliFilter.toLowerCase().trim();
  const tipos = [...new Set(CLIENTES.map(c => (c.tipoContribuyente || "").trim()).filter(Boolean))].sort();
  const estados = [...new Set(CLIENTES.map(c => (c.estadoUsuario || "").trim()).filter(Boolean))].sort();
  const list = CLIENTES.filter(c => {
    if (cliEstado === "__activo" && !cliIsActivo(c)) return false;
    if (cliEstado === "__inactivo" && cliIsActivo(c)) return false;
    if (cliEstado && cliEstado.indexOf("__") !== 0 && (c.estadoUsuario || "").trim() !== cliEstado) return false;
    if (cliTipo && (c.tipoContribuyente || "").trim() !== cliTipo) return false;
    if (term && !`${c.codigoId} ${c.nit} ${c.nombre} ${c.telefono} ${c.correo} ${c.actividadPrincipal}`.toLowerCase().includes(term)) return false;
    return true;
  });
  const total = CLIENTES.length;
  const activos = CLIENTES.filter(cliIsActivo).length;
  const ingreso = CLIENTES.filter(cliIsActivo).reduce((s, c) =>s + cliMoney(c.costoMensual), 0);

  const rows = list.map(c => `<tr class="clienterow" data-open="${c.id}" style="cursor:pointer">
    <td>${escape(c.codigoId || "—")}</td>
    <td><b>${escape(c.nombre || "—")}</b>${c.nit ? `<div style="color:var(--muted);font-size:12px">NIT ${escape(c.nit)}</div>` : ""}</td>
    <td>${escape(c.telefono || "—")}</td>
    <td>${escape((c.tipoContribuyente || "—"))}</td>
    <td><span class="badge ${cliIsActivo(c) ? "ok" : "off"}">${escape(c.estadoUsuario || "—")}</span></td>
    <td style="text-align:right">${c.costoMensual ? escape(String(c.costoMensual)) : "—"}</td>
    <td style="white-space:nowrap" data-stop="1">
      <button class="mini" data-edit="${c.id}">${canEdit ? "Editar" : "Ver"}</button>
      ${isAdmin ? `<button class="mini" data-del="${c.id}">Borrar</button>` : ""}
    </td></tr>`).join("");

  el("v-clientes").innerHTML = `<h1>Clientes</h1>
    <p class="lead">Tu base de datos de clientes (BDCONTAX), guardada en Firebase y compartida con tu equipo según su rol.</p>
    <div class="kpis">
      <div class="kpi"><div class="n">${total}</div><div class="l">Clientes registrados</div></div>
      <div class="kpi"><div class="n" style="color:var(--green)">${activos}</div><div class="l">Activos</div></div>
      <div class="kpi"><div class="n" style="color:var(--warn)">${total - activos}</div><div class="l">Inactivos</div></div>
      <div class="kpi"><div class="n">${fmtBs(ingreso)}</div><div class="l">Ingreso mensual (activos)</div></div>
    </div>
    <div class="toolbar">
      <input id="cli_search" class="mini" style="padding:9px;min-width:240px" placeholder="Buscar por nombre, NIT, código, teléfono…" value="${escape(cliFilter)}">
      <select id="cli_estado" class="mini" style="padding:9px">
        <option value="">Todos los estados</option>
        <option value="__activo">Solo activos</option>
        <option value="__inactivo">Solo inactivos</option>
        ${estados.map(e => `<option value="${escape(e)}">${escape(e)}</option>`).join("")}
      </select>
      <select id="cli_tipo" class="mini" style="padding:9px">
        <option value="">Todos los tipos</option>
        ${tipos.map(t => `<option value="${escape(t)}">${escape(t)}</option>`).join("")}
      </select>
      ${canEdit ? '<button class="btn" id="cli_new">＋ Nuevo cliente</button>' : ""}
      ${canEdit ? '<button class="btn sec" id="cli_import" style="border:1px solid var(--line)">Importar CSV</button>' : ""}
      <button class="btn sec" id="cli_export" style="border:1px solid var(--line)">Exportar CSV</button>
      <span class="msg" id="cli_msg" style="align-self:center"></span>
    </div>
    <div style="overflow-x:auto"><table>
      <thead><tr><th>Código</th><th>Cliente</th><th>Teléfono</th><th>Tipo</th><th>Estado</th><th style="text-align:right">Costo/mes</th><th></th></tr></thead>
      <tbody>${rows || `<tr><td colspan="7" style="color:var(--muted)">${total ? "Sin clientes con estos filtros." : "Aún no hay clientes. Usa “Importar CSV” para cargar tu base, o “＋ Nuevo cliente”."}</td></tr>`}</tbody>
    </table></div>
    <p class="note" style="margin-top:10px">Mostrando ${list.length} de ${total}. Toca una fila para ver la ficha completa.</p>`;

  el("cli_search").oninput = () => { cliFilter = el("cli_search").value; renderClientes(); };
  el("cli_estado").value = cliEstado; el("cli_estado").onchange = () => { cliEstado = el("cli_estado").value; renderClientes(); };
  el("cli_tipo").value = cliTipo; el("cli_tipo").onchange = () => { cliTipo = el("cli_tipo").value; renderClientes(); };
  if (el("cli_new")) el("cli_new").onclick = () =>openClienteModal(null);
  if (el("cli_import")) el("cli_import").onclick = importClientesCSV;
  el("cli_export").onclick = exportClientesCSV;
  el("v-clientes").querySelectorAll("[data-edit]").forEach(b =>b.onclick = (e) => { e.stopPropagation(); openClienteModal(CLIENTES.find(x =>x.id === b.dataset.edit)); });
  el("v-clientes").querySelectorAll("[data-del]").forEach(b =>b.onclick = (e) => { e.stopPropagation(); delCliente(CLIENTES.find(x =>x.id === b.dataset.del)); });
  el("v-clientes").querySelectorAll("[data-open]").forEach(r =>r.onclick = () =>openClienteModal(CLIENTES.find(x =>x.id === r.dataset.open)));
}

function openClienteModal(c) {
  const canEdit = canEditClientes();
  const bg = document.createElement("div");
  bg.style = "position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:100;display:flex;align-items:center;justify-content:center;padding:20px";
  const groupsHtml = CLI_GROUPS.map(g => {
    const fields = CLI_FIELDS.filter(f =>f[2] === g);
    const inputs = fields.map(([key, label, , type]) => {
      const val = escape(c ? (c[key] != null ? c[key] : "") : "");
      const dis = canEdit ? "" : "disabled";
      if (type === "textarea") return `<div class="field" style="grid-column:1/-1"><label>${label}</label><textarea id="cf_${key}" style="min-height:70px" ${dis}>${val}</textarea></div>`;
      if (type === "secret") return `<div class="field"><label>${label}</label><input id="cf_${key}" type="password" value="${val}" ${dis}><span class="reveal note" data-rev="cf_${key}" style="font-size:11px">mostrar</span></div>`;
      if (type === "estado") { const u = String(c && c[key] || "").trim().toUpperCase(), act = BD_ESTADOS.find(o => o === u) || ""; return `<div class="field"><label>${label}</label><select id="cf_${key}" ${dis}><option value="">— elegir —</option>${BD_ESTADOS.map(o => `<option${o === act ? " selected" : ""}>${o}</option>`).join("")}</select></div>`; }
      return `<div class="field"><label>${label}</label><input id="cf_${key}" value="${val}" ${dis}></div>`;
    }).join("");
    return `<div class="fs">${g}</div><div class="grid2">${inputs}</div>`;
  }).join("");
  const estOpts = [...new Set(CLIENTES.map(x => (x.estadoUsuario || "").trim()).filter(Boolean))];
  bg.innerHTML = `<div style="background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:24px;width:760px;max-width:96vw;max-height:92vh;overflow-y:auto">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
      <h3 style="margin:0">${c ? (canEdit ? "Editar cliente" : "Ficha del cliente") : "Nuevo cliente"}</h3>
      <button class="mini" id="cf_x">✕</button>
    </div>
    <datalist id="cf_estlist">${estOpts.map(e => `<option value="${escape(e)}">`).join("")}</datalist>
    ${groupsHtml}
    ${c && c.fileUrl ? `<div class="note" style="margin-top:10px"><a href="${escape(c.fileUrl)}" target="_blank" style="color:var(--green)">Abrir carpeta de archivos</a></div>` : ""}
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:18px">
      <button class="btn sec" id="cf_cancel" style="border:1px solid var(--line)">Cerrar</button>
      ${canEdit ? '<button class="btn" id="cf_save">Guardar</button>' : ""}
    </div>
    <div class="msg" id="cf_msg"></div>`;
  document.body.appendChild(bg);
  const close = () =>bg.remove();
  bg.onclick = (e) => { if (e.target === bg) close(); };
  bg.querySelector("#cf_x").onclick = close;
  bg.querySelector("#cf_cancel").onclick = close;
  bg.querySelectorAll("[data-rev]").forEach(s =>s.onclick = () => { const i = bg.querySelector("#" + s.dataset.rev); if (i) { i.type = i.type === "password" ? "text" : "password"; s.textContent = i.type === "password" ? "mostrar" : "ocultar"; } });
  const saveBtn = bg.querySelector("#cf_save");
  if (saveBtn) saveBtn.onclick = async () => {
    const data = {};
    CLI_FIELDS.forEach(([key]) => { const i = bg.querySelector("#cf_" + key); data[key] = i ? i.value.trim() : ""; });
    const msg = bg.querySelector("#cf_msg"); msg.className = "msg";
    if (!data.nombre) { msg.className = "msg err"; msg.textContent = "El nombre o razón social es obligatorio."; return; }
    saveBtn.disabled = true; msg.textContent = "Guardando…";
    data.updatedAt = serverTimestamp();
    try {
      if (c) { await updateDoc(doc(db, "clientes", c.id), data); }
      else {
        data.createdAt = serverTimestamp(); data.createdBy = ME.uid;
        const id = data.codigoId ? ("id" + String(data.codigoId).replace(/[^\w-]/g, "")) : null;
        if (id) await setDoc(doc(db, "clientes", id), data, { merge: true });
        else await setDoc(doc(collection(db, "clientes")), data);
      }
      close(); renderClientes();
    } catch (e) { msg.className = "msg err"; saveBtn.disabled = false; msg.textContent = "Error: " + (e.code || e.message); }
  };
}

async function delCliente(c) {
  if (!c) return;
  if (!confirm(`¿Eliminar al cliente "${c.nombre || c.codigoId}"?\nEsta acción no se puede deshacer.`)) return;
  try { await deleteDoc(doc(db, "clientes", c.id)); renderClientes(); }
  catch (e) { const m = el("cli_msg"); if (m) { m.className = "msg err"; m.textContent = "Error al borrar: " + (e.code || e.message); } }
}

// ---------- CSV: parser robusto (comillas, comas y saltos de línea) ----------
function parseCSV(text) {
  const rows = []; let row = [], field = "", i = 0, q = false;
  text = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  while (i < text.length) {
    const ch = text[i];
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; }
      else field += ch;
    } else {
      if (ch === '"') q = true;
      else if (ch === ",") { row.push(field); field = ""; }
      else if (ch === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
      else field += ch;
    }
    i++;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  return rows;
}
// mapea encabezado → clave interna
function headerToKey(h) {
  const raw = String(h || "").trim();
  const m = raw.match(/^\s*(\d+)\s*[.\-)]/);
  const byNum = { 1: "codigoId", 2: "nit", 3: "nombre", 4: "telefono", 5: "correo", 6: "tipoContribuyente", 7: "actividadPrincipal", 8: "actividadSecundaria", 9: "brindaServiciosA", 10: "fechaAperturaNit", 11: "usuario", 12: "password", 13: "inicioCapital", 14: "estadoMatricula", 15: "correoSeprec", 16: "passwordSeprec", 17: "usuarioSeprec", 18: "contratosServicio", 19: "comentarios", 20: "estadoUsuario", 21: "costoMensual", 22: "fileUrl" };
  if (m && byNum[m[1]]) return byNum[m[1]];
  const n = raw.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (n.includes("siat")) return "passwordSiat";
  if (n === "nombre" || n.includes("razon social")) return "nombre";
  if (n.includes("codigo")) return "codigoId";
  if (n === "nit") return "nit";
  if (n.includes("telefono")) return "telefono";
  if (n.includes("correo") && n.includes("seprec")) return "correoSeprec";
  if (n.includes("correo")) return "correo";
  if (n.includes("estado") && n.includes("usuario")) return "estadoUsuario";
  if (n.includes("costo")) return "costoMensual";
  return null;
}
function importClientesCSV() {
  const inp = document.createElement("input");
  inp.type = "file"; inp.accept = ".csv,text/csv,text/plain";
  inp.onchange = () => {
    const file = inp.files[0]; if (!file) return;
    const rd = new FileReader();
    rd.onload = async () => {
      const msg = el("cli_msg"); msg.className = "msg";
      try {
        const rows = parseCSV(String(rd.result)).filter(r =>r.some(x => (x || "").trim() !== ""));
        if (rows.length < 2) { msg.className = "msg err"; msg.textContent = "El archivo no tiene datos."; return; }
        const header = rows[0].map(headerToKey);
        if (!header.includes("nombre")) { msg.className = "msg err"; msg.textContent = "No encontré la columna de Nombre/Razón Social. ¿Exportaste la hoja BDCONTAX con sus encabezados?"; return; }
        const existingByCode = {}; CLIENTES.forEach(c => { if (c.codigoId) existingByCode[String(c.codigoId)] = c; });
        let ok = 0, skip = 0;
        for (let r = 1; r < rows.length; r++) {
          const rowArr = rows[r]; const data = {};
          header.forEach((k, idx) => { if (k) data[k] = (rowArr[idx] || "").trim(); });
          if (!data.nombre) { skip++; continue; }
          data.updatedAt = serverTimestamp();
          msg.className = "msg"; msg.textContent = `Importando ${ok + 1}… (no cierres la pestaña)`;
          const code = (data.codigoId || "").replace(/[^\w-]/g, "");
          const id = code ? ("id" + code) : null;
          if (id) await setDoc(doc(db, "clientes", id), data, { merge: true });
          else await setDoc(doc(collection(db, "clientes")), data);
          ok++;
        }
        msg.className = "msg ok"; msg.textContent = `✓ ${ok} clientes importados${skip ? ` · ${skip} filas sin nombre omitidas` : ""}.`;
        renderClientes();
      } catch (e) { msg.className = "msg err"; msg.textContent = "Error al importar: " + (e.message || e); }
    };
    rd.readAsText(file, "UTF-8");
  };
  inp.click();
}
function exportClientesCSV() {
  const cols = CLI_FIELDS.map(f =>f[0]);
  const labels = CLI_FIELDS.map(f =>f[1]);
  const esc = v => { const s = String(v == null ? "" : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const lines = [labels.map(esc).join(",")];
  CLIENTES.forEach(c =>lines.push(cols.map(k =>esc(c[k])).join(",")));
  const blob = new Blob(["" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
  a.download = "clientes-contax.csv"; a.click(); URL.revokeObjectURL(a.href);
}

// ============================================================
//  MÓDULO BASE DE DATOS (Google Sheets · hoja BDCONTAX vía Apps Script)
//  El Google Sheets sigue siendo la fuente; el portal lo lee y escribe.
// ============================================================
// [clave interna, ETIQUETA EXACTA en el Sheet (fila A1), grupo, tipo]
const BD_FIELDS = [
  ["nombre", "NOMBRE", "Cliente", "text"],
  ["codigoId", "Codigo de ID", "Cliente", "text"],
  ["nit", "NIT", "Cliente", "text"],
  ["ci", "C.I.", "Cliente", "text"],
  ["nacimiento", "Fecha de Nacimiento", "Cliente", "text"],
  ["razon", "Nombre o Razón Social", "Cliente", "text"],
  ["celular", "Celular", "Cliente", "text"],
  ["correo", "Correo Electrónico", "Cliente", "text"],
  ["tipo", "Tipo de Contribuyente", "Actividad", "text"],
  ["actP", "Actividad Principal", "Actividad", "text"],
  ["actS", "Actividad Secundaria", "Actividad", "text"],
  ["brinda", "Brinda Servicios A", "Actividad", "text"],
  ["fechaNit", "Fecha Apertura NIT", "Actividad", "text"],
  ["usuario", "Usuario", "Accesos", "text"],
  ["password", "Contraseña", "Accesos", "secret"],
  ["passSiat", "Contraseña SIAT", "Accesos", "secret"],
  ["capital", "Inicio De Capital", "SEPREC", "text"],
  ["estMat", "Estado de La Matricula SEPREC", "SEPREC", "text"],
  ["correoSeprec", "Correo SEPREC", "SEPREC", "text"],
  ["userSeprec", "Usuario SEPREC", "SEPREC", "text"],
  ["passSeprec", "Contraseña SEPREC", "SEPREC", "secret"],
  ["estado", "Estado Usuario", "Adicionales", "estado"],
  ["costo", "Costo Servicio Mensual", "Adicionales", "text"],
  ["fechaInact", "Fecha Inactivación", "Adicionales", "text"],
  ["comentarios", "Comentarios", "Adicionales", "textarea"],
  ["suscriptor", "Tipo de Suscriptor", "Adicionales", "text"]
];
const BD_GROUPS = ["Cliente", "Actividad", "Accesos", "SEPREC", "Adicionales"];
const BD_LBL2KEY = {}; BD_FIELDS.forEach(f =>BD_LBL2KEY[f[1]] = f[0]);
const BD_KEY2LBL = {}; BD_FIELDS.forEach(f =>BD_KEY2LBL[f[0]] = f[1]);
const BD_SECRET_LBL = BD_FIELDS.filter(f =>f[3] === "secret").map(f =>f[1]);
// Las filas se guardan TAL CUAL vienen del Sheet: claves = etiquetas (títulos).
let BD = [], bdHeader = [], bdFilter = "", bdEstado = "", bdTipo = "", bdLoaded = false, bdUrlCache = "";
let bdSubtab = "resumen", bdSort = "", bdEnFirebaseFlag = false, bdSusc = "";
let bdKey2Header = {};
// Mapea un encabezado del Sheet (aunque tenga "20." adelante) a la clave interna de BD_FIELDS
function bdHeaderToKey(h) {
  const raw = String(h || "").trim().replace(/^\s*\d+\s*[.\-)]\s*/, "");
  const n = raw.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
  if (n.includes("estado") && n.includes("usuario")) return "estado";
  if (n.includes("costo")) return "costo";
  if (n.includes("suscriptor")) return "suscriptor";
  if (n.includes("nacimiento")) return "nacimiento";
  if (n.includes("matricula")) return "estMat";
  if (n.includes("apertura") && n.includes("nit")) return "fechaNit";
  if (n.replace(/[^a-z]/g, "") === "ci" || n.includes("carnet") || n.includes("cedula")) return "ci";
  if (n.includes("correo") && n.includes("seprec")) return "correoSeprec";
  if (n.includes("correo")) return "correo";
  if (n.includes("tipo") && n.includes("contribuy")) return "tipo";
  if (n.includes("brinda")) return "brinda";
  if (n.includes("actividad principal")) return "actP";
  if (n.includes("actividad secundaria")) return "actS";
  if (n.includes("celular") || n.includes("telefono")) return "celular";
  if (n.includes("codigo")) return "codigoId";
  if (n.includes("razon")) return "razon";
  if (n === "nombre") return "nombre";
  if (n === "nit") return "nit";
  if (n.includes("comentario")) return "comentarios";
  if (n.includes("fecha inactiv")) return "fechaInact";
  return BD_LBL2KEY[raw] || null;
}
function bdBuildKeyMap() {
  bdKey2Header = {};
  bdHeader.forEach(h => { const k = bdHeaderToKey(h); if (k && !bdKey2Header[k]) bdKey2Header[k] = h; });
}
const BD_COLL = "bdclientes";
// Carga la Base de Datos desde Firebase (cuando ya se migró)
// Caché local de la Base de Datos (igual que Recepciones): la 1ª vez descarga todo y lo guarda
// en el navegador; después solo pide lo que cambió (_upd). Descarga completa 1 vez al día.
const BDC = { docs: null, lastSync: 0, fullAt: 0, netAt: 0, loading: null };
let bdcGuardarT = null;
function bdcGuardar() { clearTimeout(bdcGuardarT); bdcGuardarT = setTimeout(() => rcIdbSet("bdclientes", { docs: BDC.docs, lastSync: BDC.lastSync, fullAt: BDC.fullAt, uid: ME && ME.uid }), 400); }
function bdcPoner(id, datos) { if (!BDC.docs || !id) return; const i = BDC.docs.findIndex(x => x._docid === id); const n = Object.assign({ _docid: id }, datos); if (i >= 0) BDC.docs[i] = Object.assign(BDC.docs[i], n); else BDC.docs.push(n); bdcGuardar(); }
async function bdSync(forzarTodo) {
  if (BDC.loading) return BDC.loading;
  BDC.loading = (async () => {
    if (!BDC.docs) {
      const c = await rcIdbGet("bdclientes");
      if (c && Array.isArray(c.docs) && (!c.uid || !ME || c.uid === ME.uid)) { BDC.docs = c.docs; BDC.lastSync = c.lastSync || 0; BDC.fullAt = c.fullAt || 0; }
    }
    const ahora = Date.now();
    if (forzarTodo || !BDC.docs || (ahora - BDC.fullAt) > 86400000) {
      const snap = await getDocs(collection(db, BD_COLL));
      BDC.docs = snap.docs.filter(d => d.id !== "_meta").map(d => rcLimpio(d.id, d.data())).map(o => { o._docid = o.id; delete o.id; return o; });
      BDC.fullAt = ahora; BDC.lastSync = ahora; BDC.netAt = ahora; bdcGuardar();
    } else if (ahora - BDC.netAt > 45000) {
      const snap = await getDocs(query(collection(db, BD_COLL), where("_upd", ">", BDC.lastSync - 600000)));
      snap.docs.forEach(d => { if (d.id === "_meta") return; const n = rcLimpio(d.id, d.data()); n._docid = d.id; delete n.id; const i = BDC.docs.findIndex(x => x._docid === d.id); if (i >= 0) BDC.docs[i] = n; else BDC.docs.push(n); });
      BDC.lastSync = ahora; BDC.netAt = ahora; bdcGuardar();
    }
    return BDC.docs;
  })();
  try { return await BDC.loading; } finally { BDC.loading = null; }
}
async function bdLoadFirebase(cb, forzarTodo) {
  try {
    const cfg = await loadConfigDoc();
    bdHeader = (cfg.bdHeader && cfg.bdHeader.length) ? cfg.bdHeader.slice() : [];
    bdBuildKeyMap();
    const rows = (await bdSync(forzarTodo)).map(r => Object.assign({}, r));
    if (!bdHeader.length && rows.length) { bdHeader = Object.keys(rows[0]).filter(k => k.charAt(0) !== "_"); bdBuildKeyMap(); }
    BD = rows.filter(r => (bdV(r, "nombre") || bdV(r, "razon") || bdV(r, "codigoId") || bdV(r, "nit")));
    // Tipo de suscriptor: columna nueva; si el cliente aún no lo tiene guardado, se calcula con el costo mensual
    if (!bdKey2Header.suscriptor) { bdHeader.push(SUSC_LBL); bdBuildKeyMap(); }
    // Fecha de nacimiento (la llena la pasarela al leer el C.I. o la licencia del beneficio de cumpleaños)
    if (!bdKey2Header.nacimiento) { bdHeader.push("23. Fecha de Nacimiento"); bdBuildKeyMap(); }
    BD.forEach(r => { const h = bdKey2Header.suscriptor; r._suscGuardado = !!String(r[h] || "").trim(); if (!r._suscGuardado) r[h] = bdSuscDe(r); });
    bdEnFirebaseFlag = true; bdLoaded = true; cb(true);
  } catch (e) { cb(false, e.message || e); }
}
// Carga la Base de Datos (Sheet) si aún no está, y luego ejecuta cb
function bdEnsureLoaded(cb) {
  if (bdLoaded && BD.length) { cb(true); return; }
  loadConfigDoc().then(cfg => {
    if (cfg.bdEnFirebase) { bdLoadFirebase(cb); return; }
    bdEnsureLoadedBridge(cb);
  });
}
function bdEnsureLoadedBridge(cb) {
  bdFetch((data) => {
    if (data && !data.error) {
      const rows = (data.rows || []);
      bdHeader = (data.header && data.header.length) ? data.header : (rows.length ? Object.keys(rows[0]) : BD_FIELDS.map(f => f[1]));
      bdBuildKeyMap();
      BD = rows.filter(r => (bdV(r, "nombre") || bdV(r, "razon") || bdV(r, "codigoId") || bdV(r, "nit")));
      bdEnFirebaseFlag = false; bdLoaded = true; cb(true);
    } else { cb(false, data && data.error); }
  });
}
let bdHidden = [], bdPinned = [];
try { bdHidden = JSON.parse(localStorage.getItem("bd-hidden") || "[]"); if (!Array.isArray(bdHidden)) bdHidden = []; } catch (e) { bdHidden = []; }
try { bdPinned = JSON.parse(localStorage.getItem("bd-pinned") || "[]"); if (!Array.isArray(bdPinned)) bdPinned = []; } catch (e) { bdPinned = []; }
function bdSaveHidden() { try { localStorage.setItem("bd-hidden", JSON.stringify(bdHidden)); } catch (e) {} }
function bdSavePinned() { try { localStorage.setItem("bd-pinned", JSON.stringify(bdPinned)); } catch (e) {} }
function bdVisibleHeader() { return bdHeader.filter(h => bdHidden.indexOf(h) < 0); }
// Devuelve las columnas visibles con las FIJADAS primero, y el ancho/posición de fijado
const BD_PINW = 170, BD_NUMW = 52;   // v166: la columna N° va fija a la izquierda, antes de las columnas fijadas
function bdOrderedHeader() {
  const vis = bdVisibleHeader();
  const pin = bdPinned.filter(h => vis.indexOf(h) >= 0);
  const rest = vis.filter(h => pin.indexOf(h) < 0);
  return { ordered: pin.concat(rest), pin: pin };
}
function bdPinStyle(h, pin, head) {
  const i = pin.indexOf(h); if (i < 0) return "";
  const bg = head ? "var(--panel2)" : "var(--panel)";
  return `position:sticky;left:${BD_NUMW + i * BD_PINW}px;z-index:${head ? 6 : 5};min-width:${BD_PINW}px;max-width:${BD_PINW}px;background:${bg};box-shadow:${i === pin.length - 1 ? "2px 0 5px rgba(0,0,0,.12)" : "none"}`;
}

// Lee un campo por su clave interna (busca la etiqueta del Sheet)
function bdV(r, key) { const lbl = (bdKey2Header && bdKey2Header[key]) || BD_KEY2LBL[key]; const v = r && lbl != null ? r[lbl] : ""; return String(v == null ? "" : v).trim(); }

// v166 · Los 4 estados del cliente (BD_ESTADOS, v165) + «viejo» (un texto antiguo que hay que corregir) y «otro» (vacío).
// Solo "ACTIVO" son clientes reales. «SUSCRIPCIÓN FACTURACIÓN» ya no es un estado (es el tipo de suscriptor).
const BD_ESTADO_DEFS = [
  ["activo",       "Activo",                "ok"],
  ["inactivo",     "Cliente inactivo",      "off"],
  ["solicitado",   "Inactivo solicitado",   "off"],
  ["lista_negra",  "Lista negra",           "danger"],
  ["viejo",        "Estado viejo (corregir)", "danger"]
];
const BD_ESTADO_LBL = {}; BD_ESTADO_DEFS.forEach(function (d) { BD_ESTADO_LBL[d[0]] = d[1]; });
function bdEstadoNorm(raw) { return String(raw || "").toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim(); }
// Clasifica el "Estado Usuario" en uno de los grupos, con su color
function bdEstadoInfo(r) {
  const raw = bdV(r, "estado"), u = bdEstadoNorm(raw);
  const g = u === "ACTIVO" ? "activo" : u === "CLIENTE INACTIVO" ? "inactivo" : u === "INACTIVO SOLICITADO" ? "solicitado" : u === "LISTA NEGRA" ? "lista_negra" : u ? "viejo" : "otro";
  const cls = g === "activo" ? "ok" : g === "lista_negra" || g === "viejo" ? "danger" : "off";
  return { raw: raw, grupo: g, cls: cls, activo: g === "activo" };
}
function bdIsActivo(r) { return bdEstadoInfo(r).activo; }
// Tipo de suscriptor (20 Bs = facturación; 30, 50, 60, 95… = declaración). Cambia solo cuando el cliente paga el otro servicio.
const SUSC_DECL = "SUSCRIPTOR DE DECLARACIÓN", SUSC_FACT = "SUSCRIPTOR DE FACTURACIÓN", SUSC_LBL = "22. Tipo de Suscriptor";
function bdSuscDe(r) {
  const g = (bdV(r, "suscriptor") || "").toUpperCase();
  if (/FACTURAC/.test(g)) return SUSC_FACT;
  if (/DECLARAC/.test(g)) return SUSC_DECL;
  const c = bdMoney(bdV(r, "costo"));
  return c === 20 ? SUSC_FACT : c >= 30 ? SUSC_DECL : "";
}
// Al registrar o aprobar un pago de declaración o facturación, el cliente pasa a ese tipo de suscriptor
async function bdSuscActualizar(rec) {
  try {
    const cat = recCatDe(rec), nuevo = cat === "declaracion" ? SUSC_DECL : (cat === "facturacion" && Number(rec.importe) <= 20) ? SUSC_FACT : "";
    const nit = String(rec.nit || "").replace(/\D/g, ""); if (!nuevo || !nit) return;
    const c = BD.find(x => String(bdV(x, "nit")).replace(/\D/g, "") === nit && x._docid); if (!c) return;
    const h = bdKey2Header.suscriptor || SUSC_LBL, antes = String(c[h] || "");
    if (antes === nuevo && c._suscGuardado) return;
    const d = { [h]: nuevo, _upd: Date.now() };
    await setDoc(doc(db, BD_COLL, c._docid), d, { merge: true }); c[h] = nuevo; c._suscGuardado = true; bdcPoner(c._docid, d);
    if (antes && antes !== nuevo) await setDoc(doc(collection(db, "bdlog")), { fechaISO: new Date().toISOString(), accion: "cambio_suscriptor", nombre: bdV(c, "nombre") || bdV(c, "razon"), estadoAnterior: antes, estadoNuevo: nuevo, detalle: "Pagó " + (rec.servicio || "") + " " + (rec.detalleServicio || "") + " (Bs " + (rec.importe || "") + ")", porUid: (ME && ME.uid) || "", porNombre: (ME && (ME.name || ME.email)) || "" });
  } catch (e) { console.warn("Tipo de suscriptor:", e); }
}
function bdMoney(v) { let s = String(v == null ? "" : v).replace(/\s/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".").replace(/[^\d.]/g, ""); const n = parseFloat(s); return isNaN(n) ? 0 : n; }
function fmtBs2(n) { return "Bs " + (Number(n) || 0).toLocaleString("es-BO", { maximumFractionDigits: 2 }); }
// Descarga una copia de respaldo en CSV (se abre en Excel / Google Sheets)
function downloadCSV(filename, headers, rows) {
  const cell = v => { let s = String(v == null ? "" : v); if (/[",\n;]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"'; return s; };
  const lines = [headers.map(cell).join(",")].concat(rows.map(r => r.map(cell).join(",")));
  const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
  a.download = filename; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
function hoyISO() { const d = new Date(); return d.getFullYear() + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0"); }

async function bdBridgeUrl() { const cfg = await loadConfigDoc(); return (cfg.bdUrl || "").trim(); }

function bdFetch(cb) {
  bdBridgeUrl().then(url => {
    if (!url) { cb({ error: "nourl" }); return; }
    bdUrlCache = url;
    const cbn = "bdcb_" + Date.now() + Math.floor(Math.random() * 999);
    const s = document.createElement("script");
    const to = setTimeout(() => { try { delete window[cbn]; } catch (e) {} s.remove(); cb({ error: "timeout" }); }, 20000);
    window[cbn] = (data) => { clearTimeout(to); try { delete window[cbn]; } catch (e) {} s.remove(); cb(data || {}); };
    const sep = url.indexOf("?") >= 0 ? "&" : "?";
    s.src = url + sep + "action=list&callback=" + cbn;
    s.onerror = () => { clearTimeout(to); try { delete window[cbn]; } catch (e) {} s.remove(); cb({ error: "net" }); };
    document.body.appendChild(s);
  });
}

async function renderBaseDatos(force) {
  // Caché: si ya está cargada, no volvemos a leer (navegar entre pestañas es instantáneo y no gasta Firebase)
  if (!force && bdLoaded && BD.length) { BD.forEach((r, i) => r._i = i); paintBaseDatos(); return; }
  const cfg0 = await loadConfigDoc();
  if (cfg0.bdEnFirebase) {
    el("v-basedatos").innerHTML = `<h1>Base de Datos</h1><p class="lead"><span class="cx-spin"></span> Cargando desde Firebase…</p>`;
    bdLoadFirebase((ok, err) => {
      if (!ok) { el("v-basedatos").innerHTML = `<h1>Base de Datos</h1><p class="msg err">No se pudo cargar desde Firebase: ${escape(String(err || ""))}</p>`; return; }
      BD.forEach((r, i) => r._i = i); paintBaseDatos();
    });
    return;
  }
  const url = await bdBridgeUrl();
  if (!url) {
    el("v-basedatos").innerHTML = `<h1>Base de Datos</h1>
      <p class="lead">Tu hoja <b>BDCONTAX</b>de Google Sheets, dentro del portal. El Sheet sigue siendo la fuente y puedes seguir usándolo normal.</p>
      <div class="formcard"><h3 style="margin:0 0 8px">Falta conectar tu Google Sheets</h3>
      <p class="note">Ve a <b>Configuración → Base de Datos (Google Sheets)</b>y pega la URL del puente (Apps Script). Te pasé el código para instalarlo en tu hoja.</p>
      <button class="btn" onclick="document.querySelector('nav.tabs [data-v=config]').click()">Ir a Configuración</button></div>`;
    return;
  }
  el("v-basedatos").innerHTML = `<h1>Base de Datos</h1><p class="lead"><span class="cx-spin"></span>Cargando desde Google Sheets…</p>`;
  bdFetch((data) => {
    if (data.error) {
      el("v-basedatos").innerHTML = `<h1>Base de Datos</h1><p class="msg err">No se pudo leer el Sheet (${escape(data.error)}). Revisa la URL del puente en Configuración y que el Apps Script esté publicado como "Cualquiera".</p>
        <button class="btn sec" style="border:1px solid var(--line)">Reintentar</button>`;
      const b = el("v-basedatos").querySelector("button"); if (b) b.onclick = () =>renderBaseDatos();
      return;
    }
    const rows = (data.rows || []);
    // Orden de columnas TAL CUAL el Sheet (fila 1). Si el puente no lo manda, lo deducimos.
    bdHeader = (data.header && data.header.length) ? data.header
             : (rows.length ? Object.keys(rows[0]) : BD_FIELDS.map(f =>f[1]));
    bdBuildKeyMap();
    BD = rows.filter(r => (bdV(r, "nombre") || bdV(r, "razon") || bdV(r, "codigoId") || bdV(r, "nit")));
    bdEnFirebaseFlag = false; bdLoaded = true;
    paintBaseDatos();
  });
}

// v166 · Fecha de registro del cliente: la de su ficha (_altaISO); si es un cliente antiguo sin esa fecha,
// la de su primera recepción (por NIT o código de cliente), marcada con *.
let BD_PRIMERAS = null, BD_PRIMERAS_CARGANDO = false;
function bdPrimerasRecep() {
  if (BD_PRIMERAS) return BD_PRIMERAS;
  if (RC.docs && RC.docs.length) {
    const m = {};
    RC.docs.forEach(r => { if (r.eliminado || !r.fechaISO) return; [fiNit(r.nit), r.clienteId ? "id:" + String(r.clienteId).trim() : ""].filter(Boolean).forEach(k => { if (!m[k] || r.fechaISO < m[k]) m[k] = r.fechaISO; }); });
    return (BD_PRIMERAS = m);
  }
  if (!BD_PRIMERAS_CARGANDO) { BD_PRIMERAS_CARGANDO = true; recSync().then(() => { BD_PRIMERAS_CARGANDO = false; if (RC.docs && RC.docs.length && el("v-basedatos") && el("v-basedatos").classList.contains("active")) paintBaseDatos(); }).catch(() => { BD_PRIMERAS_CARGANDO = false; }); }
  return {};
}
function bdFechaRegistro(r, primera) {
  const dmy = iso => { const d = new Date(iso); return isNaN(d) ? "" : String(d.getDate()).padStart(2, "0") + "/" + String(d.getMonth() + 1).padStart(2, "0") + "/" + d.getFullYear(); };
  if (r._altaISO) return { txt: dmy(r._altaISO), aprox: false, ayuda: "Fecha en que se creó la ficha" + (r._altaDesde ? " (desde " + r._altaDesde + ")" : "") };
  const p = (primera || {})[fiNit(bdV(r, "nit"))] || (bdV(r, "codigoId") ? (primera || {})["id:" + bdV(r, "codigoId")] : "") || "";
  return p ? { txt: dmy(p), aprox: true, ayuda: "Cliente anterior al registro automático: fecha de su primera recepción" } : { txt: "", aprox: false, ayuda: "Sin fecha: cliente antiguo sin recepciones guardadas" };
}
// v167 · Si algún cliente tiene un «Estado Usuario» que no es uno de los 4 (texto viejo o mal escrito), se avisa en rojo con sus nombres.
// No hay corrección masiva: cada uno se corrige a mano en su ficha (la lista de estados es cerrada y obliga a elegir uno válido).
// «SUSCRIPCIÓN FACTURACIÓN» es el TIPO de suscriptor (columna 22), no un estado: nunca se toca desde aquí.
function bdViejosGrupos() {
  const g = {}; BD.forEach(r => { if (bdEstadoInfo(r).grupo !== "viejo") return; const k = bdEstadoNorm(bdV(r, "estado")); (g[k] = g[k] || { txt: bdV(r, "estado"), l: [] }).l.push(r); });
  return Object.keys(g).sort((a, b) => g[b].l.length - g[a].l.length).map(k => ({ k, txt: g[k].txt, l: g[k].l }));
}
function bdViejosHTML() {
  const G = bdViejosGrupos(); if (!G.length) return "";
  const n = G.reduce((t, x) => t + x.l.length, 0);
  return `<div class="formcard" style="max-width:none;border:2px solid var(--danger)" id="bd_viejos"><h3 style="margin:0 0 6px">⚠ ${n} cliente${n === 1 ? "" : "s"} con un estado que no es uno de los 4</h3>
    <p class="note" style="margin:0 0 8px">Los únicos estados son <b>ACTIVO</b>, <b>CLIENTE INACTIVO</b>, <b>INACTIVO SOLICITADO</b> y <b>LISTA NEGRA</b>. Abre la ficha de cada uno en Base de Datos y elige su estado correcto.</p>
    <table data-tbl-no><thead><tr><th>Estado escrito</th><th style="text-align:right">Clientes</th><th>Quiénes</th></tr></thead><tbody>
      ${G.map(x => `<tr><td><span class="badge danger">${escape(x.txt)}</span></td><td class="mono" style="text-align:right"><b>${x.l.length}</b></td>
        <td style="font-size:12px">${x.l.map(r => escape(bdV(r, "nombre") || bdV(r, "razon") || "—")).join(", ")}</td></tr>`).join("")}</tbody></table></div>`;
}
function paintBaseDatos() {
  const canEdit = canEditClientes();
  // _i estable por índice en BD (antes de construir filas)
  BD.forEach((r, i) =>r._i = i);
  const term = bdFilter.toLowerCase().trim();
  const ESTADO_LBL = BD_KEY2LBL["estado"];   // "Estado Usuario"
  const TIPO_LBL = BD_KEY2LBL["tipo"];       // "Tipo de Contribuyente"
  const tipos = [...new Set(BD.map(r =>bdV(r, "tipo")).filter(Boolean))].sort();
  const estados = [...new Set(BD.map(r =>bdV(r, "estado")).filter(Boolean))].sort();
  const list = BD.filter(r => {
    if (!fijoOk(bdV(r, "nit"))) return false;
    // Filtro por subpestaña: Activos / Otros estados
    if (bdSubtab === "activos" && !bdEstadoInfo(r).activo) return false;
    if (bdSubtab === "otros" && bdEstadoInfo(r).activo) return false;
    if (bdEstado) {
      if (bdEstado.indexOf("g:") === 0) { if (bdEstadoInfo(r).grupo !== bdEstado.slice(2)) return false; }
      else if (bdV(r, "estado") !== bdEstado) return false;
    }
    if (bdTipo && bdV(r, "tipo") !== bdTipo) return false;
    if (bdSusc && bdSuscDe(r) !== bdSusc) return false;
    if (term) {
      let hay = false;
      for (const lbl of bdHeader) { if (String(r[lbl] == null ? "" : r[lbl]).toLowerCase().includes(term)) { hay = true; break; } }
      if (!hay) return false;
    }
    return true;
  });
  const codeNum = r => { const n = parseInt(String(bdV(r, "codigoId")).replace(/\D/g, ""), 10); return isNaN(n) ? -1 : n; };
  if (bdSort === "nombre") list.sort((a, b) => String(bdV(a, "nombre") || bdV(a, "razon")).localeCompare(String(bdV(b, "nombre") || bdV(b, "razon"))));
  else if (bdSort === "estado") list.sort((a, b) => String(bdV(a, "estado")).localeCompare(String(bdV(b, "estado"))));
  else if (bdSort === "costo") list.sort((a, b) => bdMoney(bdV(b, "costo")) - bdMoney(bdV(a, "costo")));
  else if (bdSort === "antiguo") list.sort((a, b) => codeNum(a) - codeNum(b));
  else list.sort((a, b) => codeNum(b) - codeNum(a)); // "reciente" por defecto (código más alto primero)
  const counts = { activo: 0, inactivo: 0, solicitado: 0, lista_negra: 0, viejo: 0, otro: 0 };
  BD.forEach(r => { counts[bdEstadoInfo(r).grupo] = (counts[bdEstadoInfo(r).grupo] || 0) + 1; });
  const total = BD.length, activos = counts.activo;
  const ingreso = BD.filter(bdIsActivo).reduce((s, r) =>s + bdMoney(bdV(r, "costo")), 0);
  const nSusc = t => BD.filter(r => bdIsActivo(r) && bdSuscDe(r) === t).length;
  // Cabecera: solo las columnas visibles del Sheet + una fija al final para "Editar/Ver"
  const { ordered: visHeader, pin: pinCols } = bdOrderedHeader();
  const numSt = head => `position:sticky;left:0;z-index:${head ? 7 : 5};min-width:${BD_NUMW}px;max-width:${BD_NUMW}px;text-align:right;background:${head ? "var(--panel2)" : "var(--panel)"}`;
  const nFijas = pinCols.filter(h => visHeader.indexOf(h) >= 0).length;
  // v166 · N° (1, 2, 3… en el orden que se ve) y Fecha de registro (después de las columnas fijadas)
  const thFecha = `<th title="Cuándo se creó la ficha. Con * = fecha de su primera recepción (clientes anteriores al registro automático).">Fecha de registro</th>`;
  const thead = `<tr><th style="${numSt(true)}">N°</th>${visHeader.map((h, j) => (j === nFijas ? thFecha : "") + `<th style="${bdPinStyle(h, pinCols, true)}">${pinCols.indexOf(h) >= 0 ? "📌 " : ""}${escape(bdTit(h))}</th>`).join("")}${nFijas >= visHeader.length ? thFecha : ""}<th class="bd-actioncol"></th></tr>`;
  const rowCls = { inactivo: "bd-inact", solicitado: "bd-inact", viejo: "bd-negra", lista_negra: "bd-negra" };
  const primera = bdPrimerasRecep();
  const rows = list.map((r, idx) => {
    const info = bdEstadoInfo(r), fr = bdFechaRegistro(r, primera);
    const tdFecha = `<td class="mono" title="${escape(fr.ayuda)}">${fr.txt ? escape(fr.txt) + (fr.aprox ? "*" : "") : "<span style='color:var(--muted)'>—</span>"}</td>`;
    const tds = `<td class="mono tbl-num" style="${numSt(false)}">${idx + 1}</td>` + visHeader.map((lbl, j) => (j === nFijas ? tdFecha : "") + (() => {
      const val = String(r[lbl] == null ? "" : r[lbl]);
      const ps = bdPinStyle(lbl, pinCols, false);
      if (lbl === ESTADO_LBL) {
        return `<td style="${ps}"><span class="badge ${info.cls}">${escape(info.raw || "—")}</span></td>`;
      }
      return `<td style="${ps}" title="${escape(val)}">${escape(val) || "<span style='color:var(--muted)'>—</span>"}</td>`;
    })()).join("") + (nFijas >= visHeader.length ? tdFecha : "");
    const cls = rowCls[info.grupo] || "";
    return `<tr data-open="${r._i}" class="${cls}">${tds}<td class="bd-actioncol"><button class="mini" data-edit="${r._i}">${canEdit ? "Editar" : "Ver"}</button></td></tr>`;
  }).join("");
  const colspan = visHeader.length + 3;
  const resumenHTML = `
    <div class="kpis">
      <div class="kpi"><div class="n">${total}</div><div class="l">Registros</div></div>
      <div class="kpi bd-kpi" data-gfilter="activo" title="Ver en la lista"><div class="n" style="color:var(--green)">${counts.activo}</div><div class="l">Clientes activos <span class="badge ok" style="padding:1px 6px">reales</span></div></div>
      <div class="kpi bd-kpi" data-gfilter="inactivo" title="Ver en la lista"><div class="n">${counts.inactivo}</div><div class="l">Cliente inactivo</div></div>
      <div class="kpi bd-kpi" data-gfilter="solicitado" title="Ver en la lista"><div class="n">${counts.solicitado}</div><div class="l">Inactivo solicitado</div></div>
      <div class="kpi bd-kpi" data-gfilter="lista_negra" title="Ver en la lista"><div class="n" style="color:var(--danger)">${counts.lista_negra}</div><div class="l">Lista negra</div></div>
      ${counts.viejo ? `<div class="kpi bd-kpi" data-gfilter="viejo" title="Ver en la lista"><div class="n" style="color:var(--danger)">${counts.viejo}</div><div class="l">Estado viejo por corregir</div></div>` : ""}
      <div class="kpi"><div class="n">${fmtBs2(ingreso)}</div><div class="l">Ingreso mensual (activos)</div></div>
      <div class="kpi bd-skpi" data-susc="${SUSC_DECL}" title="Ver en la lista"><div class="n">${nSusc(SUSC_DECL)}</div><div class="l">Activos · suscriptores de declaración</div></div>
      <div class="kpi bd-skpi" data-susc="${SUSC_FACT}" title="Ver en la lista"><div class="n">${nSusc(SUSC_FACT)}</div><div class="l">Activos · suscriptores de facturación</div></div>
    </div>${bdViejosHTML()}`;
  const listaHTML = `
    <div class="toolbar">
      <input id="bd_search" class="mini" style="padding:9px;min-width:240px" placeholder="Buscar en toda la base…" value="${escape(bdFilter)}">
      <select id="bd_estado" class="mini" style="padding:9px"><option value="">Todos los estados</option><optgroup label="Por categoría">${BD_ESTADO_DEFS.map(d => `<option value="g:${d[0]}">${escape(d[1])} (${counts[d[0]] || 0})</option>`).join("")}</optgroup><optgroup label="Texto exacto del Sheet">${estados.map(e => `<option value="${escape(e)}">${escape(e)}</option>`).join("")}</optgroup></select>
      <select id="bd_tipo" class="mini" style="padding:9px"><option value="">Todos los tipos</option>${tipos.map(t => `<option value="${escape(t)}">${escape(t)}</option>`).join("")}</select>
      <select id="bd_susc" class="mini" style="padding:9px"><option value="">Todos los suscriptores</option><option value="${SUSC_DECL}">Suscriptor de declaración (${nSusc(SUSC_DECL)})</option><option value="${SUSC_FACT}">Suscriptor de facturación (${nSusc(SUSC_FACT)})</option></select>
      <select id="bd_sort" class="mini" style="padding:9px"><option value="">Más recientes</option><option value="antiguo">Más antiguos</option><option value="nombre">Nombre (A-Z)</option><option value="estado">Estado</option><option value="costo">Costo (mayor)</option></select>
      ${canEdit ? '<button class="btn" id="bd_new">＋ Nuevo</button>' : ""}
      <button class="btn sec" id="bd_cols" style="border:1px solid var(--line)">Columnas${bdHidden.length ? ` (${visHeader.length}/${bdHeader.length})` : ""}</button>
      <button class="btn sec" id="bd_download" style="border:1px solid var(--line)">⬇ Descargar</button>
      
      <button class="btn sec" id="bd_reload" style="border:1px solid var(--line)">Actualizar</button>
      ${(isAdmin() && !bdEnFirebaseFlag) ? '<button class="btn" id="bd_migrar" style="background:var(--green);border-color:var(--green)" title="Copiar todo a Firebase y dejar de usar Google Sheets">⬆ Migrar a Firebase</button>' : ''}
      ${bdEnFirebaseFlag ? '<span class="badge ok" style="align-self:center;padding:4px 10px">⚡ En Firebase</span>' : ''}
      <span class="msg" id="bd_msg" style="align-self:center"></span>
    </div>
    <div class="bd-scroll"><table class="bd-table">
      <thead>${thead}</thead>
      <tbody>${rows || `<tr><td colspan="${colspan}" style="color:var(--muted)">Sin registros con estos filtros.</td></tr>`}</tbody></table></div>
    <p class="note" style="margin-top:10px">Mostrando ${list.length} de ${total}. Toca una fila para ver la ficha completa. Desliza a los lados para ver todas las columnas.</p>`;
  const isList = bdSubtab !== "resumen" && bdSubtab !== "movimientos";
  el("v-basedatos").innerHTML = `<h1>Clientes</h1>
    <p class="lead">${bdEnFirebaseFlag ? `Base de datos de clientes en Firebase (rápida), con las ${bdHeader.length} columnas.` : `Tu hoja <b>BDCONTAX</b>de Google Sheets, con las ${bdHeader.length} columnas tal cual.`}</p>
    <div class="subtabs">
      <button class="subtab ${bdSubtab === 'resumen' ? 'on' : ''}" data-st="resumen">Resumen</button>
      <button class="subtab ${bdSubtab === 'general' ? 'on' : ''}" data-st="general">Base de Datos (${total})</button>
      <button class="subtab ${bdSubtab === 'activos' ? 'on' : ''}" data-st="activos">Activos (${counts.activo})</button>
      <button class="subtab ${bdSubtab === 'otros' ? 'on' : ''}" data-st="otros">Otros estados (${total - counts.activo})</button>
      <button class="subtab ${bdSubtab === 'movimientos' ? 'on' : ''}" data-st="movimientos">Movimientos</button>
    </div>
    <div ${bdSubtab === 'resumen' ? '' : 'style="display:none"'}>${resumenHTML}</div>
    <div ${isList ? '' : 'style="display:none"'}>${listaHTML}</div>
    <div ${bdSubtab === 'movimientos' ? '' : 'style="display:none"'} id="bd-mov"></div>`;
  el("v-basedatos").querySelectorAll(".subtab").forEach(b => b.onclick = () => { bdSubtab = b.dataset.st; if (bdSubtab !== "resumen" && bdSubtab !== "general" && bdSubtab !== "activos" && bdSubtab !== "otros" && bdSubtab !== "movimientos") bdSubtab = "general"; paintBaseDatos(); });
  if (bdSubtab === "movimientos") renderBDMovimientos();
  if (el("bd_sort")) { el("bd_sort").value = bdSort; el("bd_sort").onchange = () => { bdSort = el("bd_sort").value; paintBaseDatos(); }; }
  if (el("bd_search")) el("bd_search").oninput = () => { bdFilter = el("bd_search").value; paintBaseDatos(); const nb = el("bd_search"); if (nb) { nb.focus(); nb.setSelectionRange(nb.value.length, nb.value.length); } };
  if (el("bd_estado")) { el("bd_estado").value = bdEstado; el("bd_estado").onchange = () => { bdEstado = el("bd_estado").value; paintBaseDatos(); }; }
  if (el("bd_susc")) { el("bd_susc").value = bdSusc; el("bd_susc").onchange = () => { bdSusc = el("bd_susc").value; paintBaseDatos(); }; }
  el("v-basedatos").querySelectorAll(".bd-skpi").forEach(k => { k.style.cursor = "pointer"; k.onclick = () => { bdSusc = bdSusc === k.dataset.susc ? "" : k.dataset.susc; bdEstado = "g:activo"; bdSubtab = "general"; paintBaseDatos(); }; });
  if (el("bd_tipo")) { el("bd_tipo").value = bdTipo; el("bd_tipo").onchange = () => { bdTipo = el("bd_tipo").value; paintBaseDatos(); }; }
  if (el("bd_new")) el("bd_new").onclick = () =>openBDModal(null);
  if (el("bd_cols")) el("bd_cols").onclick = () => openBDColsModal();
  if (el("bd_reload")) el("bd_reload").onclick = () =>renderBaseDatos(true);
  if (el("bd_migrar")) el("bd_migrar").onclick = () => migrarBDaFirebase();
  if (el("bd_sync")) el("bd_sync").onclick = () => bdSincronizarSheet();
  if (el("bd_xls_in")) el("bd_xls_in").onchange = e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (f) bdImportarExcel(f); };
  el("v-basedatos").querySelectorAll(".bd-kpi").forEach(k => { k.style.cursor = "pointer"; k.onclick = () => { const g = "g:" + k.dataset.gfilter; bdEstado = (bdEstado === g) ? "" : g; bdSubtab = "general"; paintBaseDatos(); }; });
  if (el("bd_download")) el("bd_download").onclick = () => openBDDownloadModal(list);
  el("v-basedatos").querySelectorAll("[data-edit]").forEach(b =>b.onclick = (e) => { e.stopPropagation(); openBDModal(BD[+b.dataset.edit]); });
  el("v-basedatos").querySelectorAll("tr[data-open]").forEach(r =>r.onclick = () =>openBDModal(BD[+r.dataset.open]));
  // Resaltado de columna: al pasar el cursor, ilumina toda la columna
  const tabla = el("v-basedatos").querySelector(".bd-table");
  if (tabla) {
    let colActual = -1;
    const limpiar = () => { tabla.querySelectorAll(".bd-colhi").forEach(c =>c.classList.remove("bd-colhi")); colActual = -1; };
    tabla.addEventListener("mouseover", (e) => {
      const cel = e.target.closest("td,th"); if (!cel || cel.cellIndex === colActual) return;
      limpiar(); colActual = cel.cellIndex;
      tabla.querySelectorAll("tr").forEach(tr => { const c = tr.children[colActual]; if (c) c.classList.add("bd-colhi"); });
    });
    tabla.addEventListener("mouseleave", limpiar);
  }
}

function openBDColsModal() {
  const bg = document.createElement("div");
  bg.style = "position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:100;display:flex;align-items:center;justify-content:center;padding:20px";
  const items = bdHeader.map((h, i) => {
    const on = bdHidden.indexOf(h) < 0;
    const pinned = bdPinned.indexOf(h) >= 0;
    return `<label style="display:flex;align-items:center;gap:8px;padding:7px 9px;border:1px solid var(--line);border-radius:8px;background:var(--panel2);font-size:13px;cursor:pointer">
      <input type="checkbox" data-col="${escape(h)}" ${on ? "checked" : ""} style="width:auto"> <span style="flex:1">${escape(bdTit(h))}</span>
      <span class="bc-pin" data-pin="${escape(h)}" title="Fijar/soltar columna" style="cursor:pointer;opacity:${pinned ? "1" : ".3"};font-size:15px">📌</span></label>`;
  }).join("");
  bg.innerHTML = `<div style="background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:22px;width:500px;max-width:96vw;max-height:90vh;display:flex;flex-direction:column">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
      <h3 style="margin:0">Columnas</h3><button class="mini" id="bc_x">✕</button></div>
    <p class="note" style="margin:0 0 12px">Marca las que quieres ver. Toca el 📌 para <b>fijar</b>una columna: las fijadas quedan siempre visibles a la izquierda aunque te muevas de lado. (Se recuerda en este navegador.)</p>
    <div style="display:flex;gap:8px;margin-bottom:12px">
      <button class="btn sec" id="bc_all" style="flex:1;border:1px solid var(--line)">Mostrar todas</button>
      <button class="btn sec" id="bc_none" style="flex:1;border:1px solid var(--line)">Ocultar todas</button>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;overflow-y:auto;flex:1">${items}</div>
    <div style="display:flex;justify-content:flex-end;margin-top:16px"><button class="btn" id="bc_apply">Aplicar</button></div>
  </div>`;
  document.body.appendChild(bg);
  const close = () => bg.remove();
  bg.onclick = e => { if (e.target === bg) close(); };
  bg.querySelector("#bc_x").onclick = close;
  bg.querySelector("#bc_all").onclick = () => bg.querySelectorAll("input[data-col]").forEach(c => c.checked = true);
  bg.querySelector("#bc_none").onclick = () => bg.querySelectorAll("input[data-col]").forEach(c => c.checked = false);
  bg.querySelectorAll(".bc-pin").forEach(p => p.onclick = (e) => {
    e.preventDefault(); e.stopPropagation();
    const h = p.dataset.pin; const idx = bdPinned.indexOf(h);
    if (idx >= 0) bdPinned.splice(idx, 1); else bdPinned.push(h);
    p.style.opacity = bdPinned.indexOf(h) >= 0 ? "1" : ".3";
  });
  bg.querySelector("#bc_apply").onclick = () => {
    bdHidden = [...bg.querySelectorAll("input[data-col]")].filter(c => !c.checked).map(c => c.dataset.col);
    bdSaveHidden(); bdSavePinned(); close(); paintBaseDatos();
  };
}

// Registro de movimientos (alta / baja / cambio de estado)
async function bdLog(e) {
  try {
    const entry = { fechaISO: new Date().toISOString(), accion: e.accion || "", nombre: e.nombre || "", estadoAnterior: e.estadoAnterior || "", estadoNuevo: e.estadoNuevo || "", detalle: e.detalle || "", porUid: (ME && ME.uid) || "", porNombre: (ME && (ME.name || ME.email)) || "", createdAt: serverTimestamp() };
    await setDoc(doc(collection(db, "bdlog")), entry);
  } catch (err) {}
}
function esBaja(estado) { return /inactiv|negra|suspend|baja/i.test(String(estado || "").normalize("NFD").replace(/[̀-ͯ]/g, "")); }
async function renderBDMovimientos() {
  const box = el("bd-mov"); if (!box) return;
  box.innerHTML = `<p class="lead"><span class="cx-spin"></span> Cargando movimientos…</p>`;
  let logs = [];
  try { const snap = await getDocs(query(collection(db, "bdlog"), orderBy("fechaISO", "desc"), limit(500))); logs = snap.docs.map(d => d.data()); }
  catch (e) { box.innerHTML = `<p class="note">Aún no hay registro de movimientos (se empieza a llenar cuando des de alta/baja o cambies estados). Si ves un error, revisa que agregaste la regla de Firestore para <b>bdlog</b>.</p>`; return; }
  if (!logs.length) { box.innerHTML = `<p class="note">Todavía no hay movimientos registrados. A partir de ahora, cada alta, baja o cambio de estado quedará aquí con su fecha.</p>`; return; }
  const byMonth = {};
  logs.forEach(l => { const m = (l.fechaISO || "").slice(0, 7); if (!m) return; byMonth[m] = byMonth[m] || { alta: 0, baja: 0, cambio: 0 }; if (l.accion === "alta") byMonth[m].alta++; else if (esBaja(l.estadoNuevo)) byMonth[m].baja++; else byMonth[m].cambio++; });
  const months = Object.keys(byMonth).sort().reverse().slice(0, 12);
  const MES = ["", "Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
  const mLbl = m => { const p = m.split("-"); return (MES[parseInt(p[1], 10)] || p[1]) + " " + p[0]; };
  const resumen = `<table style="max-width:520px"><thead><tr><th>Mes</th><th style="text-align:center">Nuevos</th><th style="text-align:center">Bajas</th><th style="text-align:center">Otros cambios</th></tr></thead>
    <tbody>${months.map(m => `<tr><td>${mLbl(m)}</td><td style="text-align:center;color:var(--green);font-weight:700">${byMonth[m].alta}</td><td style="text-align:center;color:var(--danger);font-weight:700">${byMonth[m].baja}</td><td style="text-align:center">${byMonth[m].cambio}</td></tr>`).join("")}</tbody></table>`;
  const rows = logs.slice(0, 200).map(l => `<tr>
    <td class="mono">${escape(fmtFecha(l.fechaISO))}</td>
    <td>${l.accion === "alta" ? '<span class="badge ok">Alta</span>' : (esBaja(l.estadoNuevo) ? '<span class="badge danger">Baja</span>' : '<span class="badge off">Cambio</span>')}</td>
    <td><b>${escape(l.nombre || "—")}</b></td>
    <td>${escape(l.estadoAnterior || "")}${l.estadoAnterior && l.estadoNuevo ? " → " : ""}${escape(l.estadoNuevo || "")}</td>
    <td>${escape(l.porNombre || "")}</td></tr>`).join("");
  box.innerHTML = `<h3 style="margin:6px 0 8px">Resumen por mes</h3>${resumen}
    <h3 style="margin:18px 0 8px">Movimientos recientes</h3>
    <div class="bd-scroll"><table class="bd-table"><thead><tr><th>Fecha</th><th>Acción</th><th>Cliente</th><th>Estado</th><th>Por</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
// Descargar seleccionando columnas (abre en Excel)
function openBDDownloadModal(list) {
  const bg = document.createElement("div");
  bg.style = "position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:100;display:flex;align-items:center;justify-content:center;padding:20px";
  const defaults = bdHeader.filter(h => { const k = bdHeaderToKey(h); return k === "nombre" || k === "nit" || k === "celular" || k === "codigoId" || k === "estado"; });
  const items = bdHeader.map(h => {
    const on = defaults.indexOf(h) >= 0;
    return `<label style="display:flex;align-items:center;gap:8px;padding:6px 9px;border:1px solid var(--line);border-radius:8px;background:var(--panel2);font-size:13px;cursor:pointer"><input type="checkbox" data-dc="${escape(h)}" ${on ? "checked" : ""} style="width:auto"><span style="flex:1">${escape(bdTit(h))}</span></label>`;
  }).join("");
  bg.innerHTML = `<div style="background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:22px;width:520px;max-width:96vw;max-height:90vh;display:flex;flex-direction:column">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><h3 style="margin:0">Descargar (Excel/CSV)</h3><button class="mini" id="dc_x">✕</button></div>
    <p class="note" style="margin:0 0 10px">Elige qué columnas descargar. Se bajan los <b>${list.length}</b>registros que estás viendo ahora (según el filtro/subpestaña actual).</p>
    <div style="display:flex;gap:8px;margin-bottom:10px"><button class="btn sec" id="dc_all" style="flex:1;border:1px solid var(--line)">Todas</button><button class="btn sec" id="dc_none" style="flex:1;border:1px solid var(--line)">Ninguna</button></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;overflow-y:auto;flex:1">${items}</div>
    <div style="display:flex;justify-content:flex-end;margin-top:16px"><button class="btn" id="dc_go">⬇ Descargar</button></div>
  </div>`;
  document.body.appendChild(bg);
  const close = () => bg.remove();
  bg.onclick = e => { if (e.target === bg) close(); };
  bg.querySelector("#dc_x").onclick = close;
  bg.querySelector("#dc_all").onclick = () => bg.querySelectorAll("input[data-dc]").forEach(c => c.checked = true);
  bg.querySelector("#dc_none").onclick = () => bg.querySelectorAll("input[data-dc]").forEach(c => c.checked = false);
  bg.querySelector("#dc_go").onclick = () => {
    const cols = [...bg.querySelectorAll("input[data-dc]")].filter(c => c.checked).map(c => c.dataset.dc);
    if (!cols.length) { alert("Elige al menos una columna."); return; }
    const rws = list.map(r => cols.map(h => String(r[h] == null ? "" : r[h])));
    downloadCSV("CONTAX-Clientes-" + hoyISO() + ".csv", cols, rws);
    close();
  };
}

// Siguiente Código de ID correlativo (el mayor número usado + 1)
function bdNextCodigo() {
  let max = 0;
  const ver = r => { const n = parseInt(String(bdV(r, "codigoId")).replace(/\D/g, ""), 10); if (!isNaN(n) && n > max && n < 1000000) max = n; };
  BD.forEach(ver); ((typeof BDC !== "undefined" && BDC.docs) || []).forEach(ver);
  return String(max + 1);
}
// Campos que se ELIGEN de una lista (evita errores de escritura). Las opciones salen de los valores que ya
// existen en la Base de Datos (sin repetir mayúsculas/espacios, el más usado primero) + las fijas; "Otro" permite escribir uno nuevo.
const BD_LISTA = {
  tipo: [], actP: [], actS: [], brinda: [], estMat: [], costo: [],
  estado: ["ACTIVO", "CLIENTE INACTIVO", "INACTIVO SOLICITADO", "LISTA NEGRA"],
  suscriptor: [SUSC_DECL, SUSC_FACT]
};
const BD_FECHA = { nacimiento: 1, fechaNit: 1, fechaInact: 1 };
// v165 · «Estado Usuario» solo de estos 4 valores (sin «Otro»). «SUSCRIPCIÓN FACTURACIÓN» no es un estado: es el tipo de suscriptor.
const BD_ESTADOS = ["ACTIVO", "CLIENTE INACTIVO", "INACTIVO SOLICITADO", "LISTA NEGRA"], BD_CERRADA = { estado: BD_ESTADOS, suscriptor: [SUSC_DECL, SUSC_FACT] };
// v168 · Títulos de la BD sin el número del Sheet adelante («22. Tipo de Suscriptor» → «Tipo de Suscriptor»); «Codigo de ID» → «ID».
// Solo cambia lo que se ve: las columnas guardadas no se renombran (otros sistemas las leen así).
function bdTit(h) { const t = String(h || "").replace(/^\s*\d+\s*[.)\-:]\s*/, "").trim(); return /^c[oó]digo\s+de\s+id$/i.test(t) ? "ID" : t; }
function bdNormOp(v) { return String(v || "").trim().replace(/\s+/g, " ").toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
function bdOpciones(key) {
  const cnt = {}, forma = {};
  BD.forEach(r => { const v = String(bdV(r, key) || "").trim().replace(/\s+/g, " "); if (!v) return; const n = bdNormOp(v); cnt[n] = (cnt[n] || 0) + 1; forma[n] = forma[n] || {}; forma[n][v] = (forma[n][v] || 0) + 1; });
  const out = [], vistos = new Set();
  (BD_LISTA[key] || []).forEach(v => { const n = bdNormOp(v); if (!vistos.has(n)) { vistos.add(n); out.push(v); } });
  Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a] || a.localeCompare(b)).forEach(n => {
    if (vistos.has(n)) return; vistos.add(n);
    const f = forma[n]; out.push(Object.keys(f).sort((a, b) => f[b] - f[a])[0]);
  });
  return out;
}
// dd/mm/aaaa (o aaaa-mm-dd) → aaaa-mm-dd para el calendario; "" si no se entiende
function bdFechaISO(v) {
  const t = String(v || "").trim(); let m;
  if ((m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return m[1] + "-" + m[2].padStart(2, "0") + "-" + m[3].padStart(2, "0");
  if ((m = t.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/))) return m[3] + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0");
  return "";
}
function bdCampoHTML(key, label, valRaw, dis) {
  const val = String(valRaw || "");
  if (BD_FECHA[key] && (!val || bdFechaISO(val))) return `<div class="field"><label>${escape(label)}</label><input id="bf_${key}" type="date" data-orig="${escape(val)}" value="${bdFechaISO(val)}" ${dis}></div>`;
  if (!BD_LISTA[key]) return "";
  if (BD_CERRADA[key]) {
    const ops = BD_CERRADA[key], actual = ops.find(o => bdNormOp(o) === bdNormOp(val)) || "";
    const viejo = val && !actual ? `<div class="note" style="font-size:11px;margin-top:4px;color:var(--danger)">Valor actual «${escape(val)}» no es válido: elige uno de la lista.</div>` : "";
    return `<div class="field"><label>${escape(label)}</label><select id="bf_${key}" data-orig="${escape(val)}" ${dis}><option value="">— elegir —</option>${ops.map(o => `<option${o === actual ? " selected" : ""}>${escape(o)}</option>`).join("")}</select>${viejo}</div>`;
  }
  const ops = bdOpciones(key), actual = ops.find(o => bdNormOp(o) === bdNormOp(val)) || val;
  if (val && !ops.includes(actual)) ops.push(actual);
  return `<div class="field"><label>${escape(label)}</label><select id="bf_${key}" class="bf-lista" data-orig="${escape(val)}" ${dis}><option value="">— elegir —</option>${ops.map(o => `<option${o === actual ? " selected" : ""}>${escape(o)}</option>`).join("")}<option value="__otro">✎ Otro (escribir)…</option></select><input id="bf_${key}_otro" placeholder="Escribe el nuevo valor" style="display:none;margin-top:6px" ${dis}></div>`;
}
// Lee el valor de un campo del formulario (lista, "Otro", calendario o texto)
function bdCampoValor(bg, key) {
  const i = bg.querySelector("#bf_" + key); if (!i) return "";
  if (i.tagName === "SELECT" && i.value === "__otro") { const o = bg.querySelector("#bf_" + key + "_otro"); return o ? o.value.trim().replace(/\s+/g, " ") : ""; }
  if (i.type === "date") { const orig = i.dataset.orig || ""; if (!i.value) return ""; if (bdFechaISO(orig) === i.value) return orig; const [y, m, d] = i.value.split("-"); return d + "/" + m + "/" + y; }
  return i.value.trim();
}
function openBDModal(row) {
  const canEdit = canEditClientes();
  const bg = document.createElement("div");
  bg.style = "position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:100;display:flex;align-items:center;justify-content:center;padding:20px";
  const groupsHtml = BD_GROUPS.map(g => {
    const fields = BD_FIELDS.filter(f =>f[2] === g);
    const inputs = fields.map(([key, label0, , type]) => {
      const label = key === "codigoId" ? "ID" : key === "suscriptor" ? "Tipo de Suscriptor *" : key === "estado" ? "Estado Usuario *" : label0;
      const val = escape(row ? bdV(row, key) : "");
      const dis = canEdit ? "" : "disabled";
      if (type === "textarea") return `<div class="field" style="grid-column:1/-1"><label>${escape(label)}</label><textarea id="bf_${key}" style="min-height:70px" ${dis}>${val}</textarea></div>`;
      if (type === "secret") return `<div class="field"><label>${escape(label)}</label><input id="bf_${key}" type="password" value="${val}" ${dis}><span class="reveal note" data-rev="bf_${key}" style="font-size:11px">mostrar</span></div>`;
      // v168 · Tipo de suscriptor vacío: se propone según el costo mensual (20 = facturación; 30 o más = declaración)
      const lista = bdCampoHTML(key, label, row ? (key === "suscriptor" ? (bdV(row, key) || bdSuscDe(row)) : bdV(row, key)) : "", dis); if (lista) return lista;
      if (key === "codigoId" && !row) return `<div class="field"><label>${escape(label)} <span class="note" style="font-size:11px">(automático, correlativo)</span></label><input id="bf_${key}" value="${escape(bdNextCodigo())}" ${dis}></div>`;
      return `<div class="field"><label>${escape(label)}</label><input id="bf_${key}" value="${val}" ${dis}></div>`;
    }).join("");
    return `<div class="fs">${g}</div><div class="grid2">${inputs}</div>`;
  }).join("");
  const estOpts = BD_ESTADOS;
  bg.innerHTML = `<div style="background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:24px;width:760px;max-width:96vw;max-height:92vh;overflow-y:auto">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
      <h3 style="margin:0">${row ? (canEdit ? "Editar registro" : "Ficha") : "Nuevo registro"}</h3>
      <button class="mini" id="bf_x">✕</button></div>
    <datalist id="bf_estlist">${estOpts.map(e => `<option value="${escape(e)}">`).join("")}</datalist>
    ${groupsHtml}
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:18px">
      <button class="btn sec" id="bf_cancel" style="border:1px solid var(--line)">Cerrar</button>
      ${canEdit ? '<button class="btn" id="bf_save">Guardar</button>' : ""}</div>
    <div class="msg" id="bf_msg"></div></div>`;
  document.body.appendChild(bg);
  const close = () =>bg.remove();
  bg.onclick = (e) => { if (e.target === bg) close(); };
  bg.querySelector("#bf_x").onclick = close;
  bg.querySelector("#bf_cancel").onclick = close;
  bg.querySelectorAll("[data-rev]").forEach(s =>s.onclick = () => { const i = bg.querySelector("#" + s.dataset.rev); if (i) { i.type = i.type === "password" ? "text" : "password"; s.textContent = i.type === "password" ? "mostrar" : "ocultar"; } });
  bg.querySelectorAll(".bf-lista").forEach(sel => sel.onchange = () => { const o = bg.querySelector("#" + sel.id + "_otro"); if (o) { o.style.display = sel.value === "__otro" ? "" : "none"; if (sel.value === "__otro") o.focus(); } });
  const saveBtn = bg.querySelector("#bf_save");
  if (saveBtn) saveBtn.onclick = async () => {
    const item = {}, itemByHeader = {};
    BD_FIELDS.forEach(([key, label]) => {
      const val = bdCampoValor(bg, key);
      item[label] = val;
      const hdr = (bdKey2Header && bdKey2Header[key]) || label; // clave real de la fila (ej. "20. ESTADO USUARIO")
      itemByHeader[hdr] = val;
    });
    if (!item[BD_KEY2LBL["razon"]] && !item[BD_KEY2LBL["nombre"]]) { bg.querySelector("#bf_msg").className = "msg err"; bg.querySelector("#bf_msg").textContent = "Pon al menos el nombre o razón social."; return; }
    if (BD_ESTADOS.indexOf(item[BD_KEY2LBL["estado"]]) < 0) { bg.querySelector("#bf_msg").className = "msg err"; bg.querySelector("#bf_msg").textContent = "Elige el Estado Usuario: " + BD_ESTADOS.join(", ") + "."; return; }
    if ([SUSC_DECL, SUSC_FACT].indexOf(item[BD_KEY2LBL["suscriptor"]]) < 0) { bg.querySelector("#bf_msg").className = "msg err"; bg.querySelector("#bf_msg").textContent = "Elige el Tipo de Suscriptor: de declaración o de facturación."; return; }
    saveBtn.disabled = true; bg.querySelector("#bf_msg").className = "msg"; bg.querySelector("#bf_msg").textContent = "Guardando…";
    const estAnt = row ? bdV(row, "estado") : "";
    const estNue = item[BD_KEY2LBL["estado"]] || "";
    const nombreCli = item[BD_KEY2LBL["nombre"]] || item[BD_KEY2LBL["razon"]] || "";
    const nowISO = new Date().toISOString();
    // Cliente nuevo: el código se asigna al guardar (por si otra persona creó uno mientras tanto)
    if (!row) {
      const hdrC = (bdKey2Header && bdKey2Header["codigoId"]) || BD_KEY2LBL["codigoId"];
      const escrito = String(itemByHeader[hdrC] || "").trim(), sig = bdNextCodigo();
      if (!escrito || (Number(escrito) && Number(escrito) < Number(sig) && BD.some(x => bdV(x, "codigoId") === escrito))) { itemByHeader[hdrC] = sig; item[BD_KEY2LBL["codigoId"]] = sig; }
    }
    // Marcas de fecha automáticas (alta/baja) en la propia ficha
    if (!row) itemByHeader["_altaISO"] = nowISO;
    if (row && estNue !== estAnt && /inactiv|negra|suspend|baja/i.test(estNue.normalize("NFD").replace(/[̀-ͯ]/g, ""))) itemByHeader["_bajaISO"] = nowISO;
    const ok = await bdSave(item, row ? bdV(row, "codigoId") : "", itemByHeader, row ? row._docid : "");
    if (ok) {
      // Registro de movimiento
      if (!row) bdLog({ accion: "alta", nombre: nombreCli, estadoNuevo: estNue });
      else if (estNue !== estAnt) bdLog({ accion: "cambio_estado", nombre: nombreCli, estadoAnterior: estAnt, estadoNuevo: estNue });
      close(); renderBaseDatos(true); setTimeout(() => { const mm = el("bd_msg"); if (mm) { mm.className = "msg ok"; mm.textContent = "✓ Guardado."; } }, 400);
    }
    else { saveBtn.disabled = false; bg.querySelector("#bf_msg").className = "msg err"; bg.querySelector("#bf_msg").textContent = "No se pudo guardar."; }
  };
}

async function bdSave(item, keyValue, itemByHeader, docid) {
  const cfg = await loadConfigDoc();
  if (cfg.bdEnFirebase) {
    try {
      let id = docid || String(keyValue || "").trim().replace(/[\/#.\$\[\]]/g, "_");
      if (!id) id = "row" + Date.now();
      const datos = Object.assign({}, itemByHeader || item, { _upd: Date.now() });
      await setDoc(doc(db, BD_COLL, id), datos, { merge: true });
      bdcPoner(id, datos);
      return true;
    } catch (e) { return false; }
  }
  const url = await bdBridgeUrl(); if (!url) return false;
  const payload = { action: "save", key: "Codigo de ID", keyValue: keyValue || item["Codigo de ID"] || "", item: item };
  try { await fetch(url, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload) }); return true; }
  catch (e) { return false; }
}
// Sincroniza la Base de Datos de Firebase con el Google Sheet: SOLO escribe lo nuevo o lo que cambió.
// No lee Firebase de nuevo (usa la copia local) y muestra una vista previa antes de guardar.
async function bdSincronizarSheet() {
  if (!isAdmin()) { alert("Solo el administrador puede sincronizar."); return; }
  const btn = el("bd_sync"); const txt0 = btn ? btn.innerHTML : "";
  if (btn) { btn.disabled = true; btn.textContent = "Leyendo el Sheet…"; }
  const fin = () => { if (btn) { btn.disabled = false; btn.innerHTML = txt0; } };
  const data = await new Promise(res => bdFetch(res));
  if (!data || data.error) { fin(); alert("No se pudo leer el Google Sheet (" + ((data && data.error) || "") + "). Revisa en Configuración la URL del puente de la Base de Datos."); return; }
  const header = (data.header && data.header.length) ? data.header : ((data.rows && data.rows.length) ? Object.keys(data.rows[0]) : []);
  fin();
  await bdSincronizarFilas(header, data.rows || [], "Google Sheets");
}
// Importa un Excel (.xlsx) de la Base de Datos: misma vista previa, solo escribe lo que cambió
async function bdImportarExcel(file) {
  if (!isAdmin()) { alert("Solo el administrador puede importar."); return; }
  const btn = el("bd_xls"); const txt0 = btn ? btn.innerHTML : "";
  if (btn) { btn.disabled = true; btn.textContent = "Leyendo el Excel…"; }
  try {
    const X = await arqLoadXLSX();
    const wb = X.read(await file.arrayBuffer(), { type: "array", cellDates: true });
    const ws = wb.Sheets[wb.SheetNames[0]];
    const matriz = X.utils.sheet_to_json(ws, { header: 1, defval: "", raw: true });
    const header = (matriz[0] || []).map(h => String(h).trim()).filter(Boolean);
    const filas = matriz.slice(1).map(r => { const o = {}; header.forEach((h, i) => { o[h] = r[i] instanceof Date ? r[i] : (r[i] == null ? "" : r[i]); }); return o; });
    if (btn) { btn.disabled = false; btn.innerHTML = txt0; }
    await bdSincronizarFilas(header, filas, "Excel (" + file.name + ")", true);
  } catch (e) { if (btn) { btn.disabled = false; btn.innerHTML = txt0; } alert("No se pudo leer el Excel: " + (e.message || e)); }
}
async function bdSincronizarFilas(header, filasIn, origenTxt, permitirBorrar) {
  const filas = filasIn.filter(r => Object.values(r).some(v => String(v == null ? "" : v).trim() !== ""));
  // Fechas: se comparan como día (aaaa-mm-dd) y se guardan con el mismo formato que ya usa la Base de Datos
  const pad = n => String(n).padStart(2, "0");
  const diaDe = v => {
    if (v instanceof Date && !isNaN(v)) return v.getFullYear() + "-" + pad(v.getMonth() + 1) + "-" + pad(v.getDate());
    const t = String(v == null ? "" : v).trim(); let m;
    if ((m = t.match(/^(\d{4})-(\d{2})-(\d{2})(T(\d{2}):\d{2})?/))) { if (m[4]) { const d = new Date(t); if (!isNaN(d)) return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); } return m[1] + "-" + m[2] + "-" + m[3]; }
    if ((m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) return m[3] + "-" + pad(m[2]) + "-" + pad(m[1]);
    return null;
  };
  const formatoFecha = {};
  header.forEach(h => { const ej = BD.map(r => r[h]).find(v => v && diaDe(v)); formatoFecha[h] = !ej ? "dmy" : /^\d{4}-\d{2}-\d{2}T/.test(String(ej)) ? "iso" : /^\d{4}-\d{2}-\d{2}$/.test(String(ej)) ? "ymd" : "dmy"; });
  const aTexto = (h, v) => {
    if (v instanceof Date && !isNaN(v)) { const d = diaDe(v), [y, mo, da] = d.split("-"); return formatoFecha[h] === "iso" ? new Date(Date.UTC(+y, +mo - 1, +da, 4)).toISOString() : formatoFecha[h] === "ymd" ? d : da + "/" + mo + "/" + y; }
    return String(v == null ? "" : v).trim();
  };
  filas.forEach(f => header.forEach(h => { f[h] = aTexto(h, f[h]); }));
  const norm = v => String(v == null ? "" : v).trim();
  const igual = (a, b) => { const x = norm(a), y = norm(b); if (x === y) return true; const da = diaDe(x), db = diaDe(y); if (da && db) return da === db; const na = Number(x), nb = Number(y); return x !== "" && y !== "" && !isNaN(na) && !isNaN(nb) && na === nb; };
  const soloDig = v => norm(v).replace(/\D/g, "");
  const porCod = {}, porNit = {};
  BD.forEach(r => { const c = norm(bdV(r, "codigoId")); if (c) porCod[c] = r; const n = soloDig(bdV(r, "nit")); if (n && !porNit[n]) porNit[n] = r; });
  const usados = new Set(BD.map(r => r._docid));
  const nuevos = [], cambios = [];
  filas.forEach((f, idx) => {
    const cod = norm(bdV(f, "codigoId")), nit = soloDig(bdV(f, "nit"));
    const ex = (cod && porCod[cod]) || (nit && porNit[nit]) || null;
    if (!ex) {
      let id = cod.replace(/[\/#.\$\[\]]/g, "_");
      if (!id || usados.has(id)) id = "row" + Date.now() + "_" + idx;
      usados.add(id); nuevos.push({ id: id, datos: f, nombre: bdV(f, "nombre") || bdV(f, "razon") || cod }); return;
    }
    const dif = {};
    header.forEach(h => { if (!igual(f[h], ex[h])) dif[h] = f[h] == null ? "" : f[h]; });
    if (Object.keys(dif).length) cambios.push({ id: ex._docid, ex: ex, dif: dif, nombre: bdV(ex, "nombre") || bdV(ex, "razon") || cod });
  });
  const enArchivo = new Set();
  filas.forEach(f => { const cod = norm(bdV(f, "codigoId")), nit = soloDig(bdV(f, "nit")); const ex = (cod && porCod[cod]) || (nit && porNit[nit]); if (ex) enArchivo.add(ex._docid); });
  const sobran = permitirBorrar ? BD.filter(r => !enArchivo.has(r._docid)) : [];
  if (typeof fin === "function") fin();
  const hEst = (bdKey2Header && bdKey2Header["estado"]) || BD_KEY2LBL["estado"];
  const total = nuevos.length + cambios.length;
  const totalConBorrar = total + sobran.length;
  const lineas = cambios.slice(0, 150).map(c => `<tr><td>${escape(c.nombre)}</td><td>${Object.keys(c.dif).map(h => `<div><b>${escape(h)}:</b> <span style="color:var(--muted);text-decoration:line-through">${escape(norm(c.ex[h]) || "(vacío)")}</span> → ${escape(norm(c.dif[h]) || "(vacío)")}</div>`).join("")}</td></tr>`).join("");
  const bg = document.createElement("div");
  bg.style = "position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:100;display:flex;align-items:center;justify-content:center;padding:20px";
  bg.innerHTML = `<div style="background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:22px;width:820px;max-width:96vw;max-height:90vh;display:flex;flex-direction:column">
    <h3 style="margin:0 0 6px">Actualizar Base de Datos desde ${escape(origenTxt)}</h3>
    <p class="note" style="margin:0 0 12px">Archivo: <b>${filas.length}</b> registros · Panel: <b>${BD.length}</b> registros.<br>
      Se guardarán solo <b>${nuevos.length}</b> cliente(s) nuevo(s) y <b>${cambios.length}</b> con cambios = <b>${total}</b> escrituras en Firebase (el límite gratis es 20.000 por día).${sobran.length ? "" : " No se borra nada."}</p>
    ${sobran.length ? `<label style="display:flex;gap:8px;align-items:flex-start;margin:0 0 10px;font-size:13px;border:1px solid var(--line);border-radius:8px;padding:8px 10px"><input type="checkbox" id="sy_borrar" style="width:auto;margin-top:2px"> <span><b>Eliminar ${sobran.length} cliente(s) que están en el panel pero no en el archivo</b> (para que quede exactamente igual al Excel). Revisa la lista antes de marcar: ${sobran.slice(0, 60).map(r => escape(bdV(r, "nombre") || bdV(r, "razon") || bdV(r, "codigoId") || r._docid)).join(", ")}${sobran.length > 60 ? "…" : ""}</span></label>` : ""}
    <div style="overflow:auto;flex:1;border:1px solid var(--line);border-radius:8px;padding:8px;font-size:12.5px">
      ${nuevos.length ? `<p style="margin:4px 0 8px"><b>Nuevos:</b> ${nuevos.map(n => escape(n.nombre)).join(", ")}</p>` : ""}
      ${cambios.length ? `<table class="bd-table" style="width:100%"><thead><tr><th>Cliente</th><th>Cambios (antes → Sheet)</th></tr></thead><tbody>${lineas}</tbody></table>${cambios.length > 150 ? `<p class="note">…y ${cambios.length - 150} más.</p>` : ""}` : ""}
      ${!total ? '<p>No hay datos nuevos ni cambios.</p>' : ""}
    </div>
    <p class="msg" id="sy_msg" style="margin:10px 0 0"></p>
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px">
      <button class="btn sec" id="sy_x" style="border:1px solid var(--line)">Cancelar</button>
      ${totalConBorrar ? `<button class="btn" id="sy_ok">Aplicar cambios</button>` : ""}
    </div></div>`;
  document.body.appendChild(bg);
  bg.querySelector("#sy_x").onclick = () => bg.remove();
  const ok = bg.querySelector("#sy_ok"); if (!ok) return;
  ok.onclick = async () => {
    ok.disabled = true; bg.querySelector("#sy_x").disabled = true;
    const msg = bg.querySelector("#sy_msg");
    const tareas = nuevos.map(n => ({ id: n.id, datos: Object.assign({}, n.datos, { _altaISO: new Date().toISOString() }), log: { accion: "alta", nombre: n.nombre, estadoNuevo: norm(n.datos[hEst]) } }))
      .concat(cambios.map(c => ({ id: c.id, datos: Object.assign({}, c.dif), log: (hEst in c.dif) ? { accion: "cambio_estado", nombre: c.nombre, estadoAnterior: norm(c.ex[hEst]), estadoNuevo: norm(c.dif[hEst]) } : null })));
    let hechos = 0, errores = 0; const CH = 20;
    for (let i = 0; i < tareas.length; i += CH) {
      await Promise.all(tareas.slice(i, i + CH).map(async t => {
        try {
          const d = Object.assign({}, t.datos, { _upd: Date.now() });
          await setDoc(doc(db, BD_COLL, t.id), d, { merge: true }); bdcPoner(t.id, d); hechos++;
          if (t.log) await bdLog(Object.assign(t.log, { detalle: "Actualizado desde " + origenTxt }));
        } catch (e) { errores++; }
      }));
      msg.className = "msg"; msg.textContent = `Guardando… ${hechos}/${tareas.length}`;
    }
    if (sobran.length && bg.querySelector("#sy_borrar") && bg.querySelector("#sy_borrar").checked) {
      for (const r of sobran) {
        try { await deleteDoc(doc(db, BD_COLL, r._docid)); if (BDC.docs) BDC.docs = BDC.docs.filter(x => x._docid !== r._docid); hechos++; await bdLog({ accion: "baja_registro", nombre: bdV(r, "nombre") || bdV(r, "razon") || r._docid, estadoAnterior: norm(r[hEst]), detalle: "Eliminado al actualizar desde " + origenTxt }); }
        catch (e) { errores++; }
      }
      bdcGuardar();
    }
    if (header.length) { try { await setDoc(doc(db, "config", "app"), { bdHeader: header }, { merge: true }); } catch (e) {} }
    bg.remove(); bdLoaded = false;
    alert(`Listo: ${hechos} cliente(s) actualizado(s)${errores ? ", " + errores + " con error" : ""}.`);
    renderBaseDatos(true);
  };
}
// Migra todos los registros del Google Sheet a Firebase (una sola vez)
async function migrarBDaFirebase() {
  if (!isAdmin()) { alert("Solo el administrador puede migrar."); return; }
  if (!confirm("Se copiarán TODOS los registros del Google Sheet a Firebase. Después la Base de Datos funcionará desde Firebase (más rápido) y el Sheet quedará como respaldo. ¿Continuar?")) return;
  const btn = el("bd_migrar"); if (btn) { btn.disabled = true; btn.textContent = "Leyendo el Sheet…"; }
  bdFetch(async (data) => {
    if (!data || data.error) { alert("No se pudo leer el Sheet: " + ((data && data.error) || "")); if (btn) { btn.disabled = false; btn.textContent = "⬆ Migrar a Firebase"; } return; }
    try {
      const header = (data.header && data.header.length) ? data.header : ((data.rows && data.rows.length) ? Object.keys(data.rows[0]) : []);
      const rows = (data.rows || []).filter(r => Object.values(r).some(v => String(v == null ? "" : v).trim() !== ""));
      bdHeader = header; bdBuildKeyMap();
      await setDoc(doc(db, "config", "app"), { bdHeader: header, bdEnFirebase: true, updatedAt: serverTimestamp() }, { merge: true });
      const used = {};
      const docs = rows.map((r, idx) => {
        let id = String(bdV(r, "codigoId") || "").trim().replace(/[\/#.\$\[\]]/g, "_");
        if (!id || used[id]) id = "row" + idx + (id ? ("_" + id) : "");
        used[id] = 1; return { id: id, data: r };
      });
      let done = 0; const CH = 20;
      for (let i = 0; i < docs.length; i += CH) {
        await Promise.all(docs.slice(i, i + CH).map(d => setDoc(doc(db, BD_COLL, d.id), d.data)));
        done += Math.min(CH, docs.length - i);
        if (btn) btn.textContent = `Migrando… ${done}/${docs.length}`;
      }
      bdLoaded = false;
      alert(`Migrados ${done} registros a Firebase. La Base de Datos ahora funciona desde Firebase (más rápido). El Google Sheet queda como respaldo.`);
      renderBaseDatos();
    } catch (e) { alert("Error al migrar: " + (e.code || e.message)); if (btn) { btn.disabled = false; btn.textContent = "⬆ Migrar a Firebase"; } }
  });
}

// ============================================================
//  MÓDULO TARIFAS — catálogo de servicios (alimenta a la IA)
// ============================================================
let TARIFAS = [], tarFilter = "";
async function tarLoad() {
  try { const snap = await getDocs(collection(db, "tarifas")); TARIFAS = snap.docs.map(d => Object.assign({ id: d.id }, d.data())); }
  catch (e) { TARIFAS = []; }
  TARIFAS.sort((a, b) => (a.categoria || "").localeCompare(b.categoria || "") || (a.orden || 0) - (b.orden || 0) || (a.nombre || "").localeCompare(b.nombre || ""));
}
function tarMoney(v) { const n = Number(v); return isNaN(n) ? "" : ("Bs " + n.toLocaleString("es-BO", { maximumFractionDigits: 2 })); }
let tarSubtab = "servicios";
async function renderTarifas() {
  el("v-tarifas").innerHTML = `<h1>Tarifas y Suscripciones</h1><p class="lead"><span class="cx-spin"></span> Cargando…</p>`;
  await tarLoad();
  paintTarifasView();
}
function paintTarifasView() {
  el("v-tarifas").innerHTML = `<h1>Tarifas y Suscripciones</h1>
    <div class="subtabs">
      <button class="subtab ${tarSubtab === 'servicios' ? 'on' : ''}" data-st="servicios">Catálogo de servicios</button>
      <button class="subtab ${tarSubtab === 'suscripciones' ? 'on' : ''}" data-st="suscripciones">Suscripciones</button>
    </div>
    <div id="tar-body"></div>`;
  el("v-tarifas").querySelectorAll(".subtab").forEach(b => b.onclick = () => { tarSubtab = b.dataset.st; paintTarifasView(); });
  if (tarSubtab === "suscripciones") paintSuscripciones();
  else paintTarifas();
}
function paintTarifas() {
  const box = el("tar-body") || el("v-tarifas");
  const admin = isAdmin();
  const term = tarFilter.toLowerCase().trim();
  const list = TARIFAS.filter(t => !term || `${t.nombre || ""} ${t.categoria || ""} ${t.descripcion || ""}`.toLowerCase().includes(term));
  const cats = [...new Set(list.map(t => t.categoria || "General"))];
  let rows = "";
  cats.forEach(cat => {
    rows += `<tr><td colspan="5" class="fs" style="border:0;padding:16px 0 6px">${escape(cat)}</td></tr>`;
    list.filter(t => (t.categoria || "General") === cat).forEach(t => {
      const precio = (t.precio != null && t.precio !== "") ? tarMoney(t.precio) : (t.precioTexto ? escape(t.precioTexto) : "—");
      rows += `<tr>
        <td><b>${escape(t.nombre || "")}</b>${t.activo === false ? ' <span class="badge off">inactivo</span>' : ''}</td>
        <td style="white-space:nowrap"><b>${precio}</b></td>
        <td>${escape(t.plazo || "—")}</td>
        <td style="color:var(--muted);max-width:380px">${escape(t.descripcion || "")}</td>
        <td style="text-align:right;white-space:nowrap">${admin ? `<button class="mini" data-edit="${t.id}">Editar</button> <button class="mini" data-del="${t.id}">✕</button>` : ''}</td></tr>`;
    });
  });
  box.innerHTML = `
    <p class="lead">Catálogo de servicios con precios, plazos y detalle. El Asistente IA del Panel lo usa para responder. ${admin ? 'Edita aquí y se actualiza para todo el equipo.' : ''}</p>
    <div class="toolbar">
      <input id="tar_search" class="mini" style="padding:9px;min-width:240px" placeholder="Buscar servicio…" value="${escape(tarFilter)}">
      ${admin ? '<button class="btn" id="tar_new">＋ Nuevo servicio</button>' : ''}
      ${admin ? '<button class="btn sec" id="tar_seed" style="border:1px solid var(--line)" title="Copia aquí los planes, servicios y precios que tiene hoy la pasarela">⬆ Cargar tarifas de la pasarela</button>' : ''}
      <button class="btn sec" id="tar_export" style="border:1px solid var(--line)" title="Descargar respaldo en CSV">⬇ Exportar</button>
      <span class="msg" id="tar_msg" style="align-self:center"></span>
    </div>
    <table><thead><tr><th>Servicio</th><th>Precio</th><th>Plazo</th><th>En qué consiste</th><th></th></tr></thead>
    <tbody>${rows || `<tr><td colspan="5" style="color:var(--muted)">Aún no hay servicios. ${admin ? 'Crea el primero con “＋ Nuevo servicio”.' : ''}</td></tr>`}</tbody></table>`;
  el("tar_search").oninput = () => { tarFilter = el("tar_search").value; paintTarifas(); };
  el("tar_export").onclick = () => {
    const H = ["Nombre", "Categoría", "Precio (Bs)", "Precio texto", "Plazo", "Tipo", "Activo", "Descripción"];
    const rws = TARIFAS.map(t => [t.nombre || "", t.categoria || "", (t.precio != null ? t.precio : ""), t.precioTexto || "", t.plazo || "", t.tipo || "", (t.activo === false ? "No" : "Sí"), t.descripcion || ""]);
    downloadCSV("CONTAX-Tarifas-" + hoyISO() + ".csv", H, rws);
  };
  if (el("tar_new")) el("tar_new").onclick = () => openTarifaModal(null);
  if (el("tar_seed")) el("tar_seed").onclick = seedTarifasContax;
  el("v-tarifas").querySelectorAll("[data-edit]").forEach(b => b.onclick = () => openTarifaModal(TARIFAS.find(x => x.id === b.dataset.edit)));
  el("v-tarifas").querySelectorAll("[data-del]").forEach(b => b.onclick = () => delTarifa(TARIFAS.find(x => x.id === b.dataset.del)));
}
// Tarifas de la pasarela (Panel → Pasarela): planes, servicios y balances con el detalle que usa Recepción.
// «detalle» une la tarifa con el «Detalle de servicio» de Recepción para poner el precio solo.
function tarifasDePasarela(cfg) {
  const p = (cfg && cfg.pasarela) || {}, P = Object.assign({}, PAS_DEF.precios, p.precios || {}), b = p.beneficios || {};
  const sc = Object.assign({}, PAS_SC_DEF, p.sinContador || {}), ben = k => (b[k] || []).join(" · ");
  const L = [
    { id: "contax-decl-basico", nombre: "Declaración Mensual — Plan Básico (sin movimiento)", categoria: "Declaración Mensual", tipo: "declaracion", detalle: "DDJJ - Sin Movimiento", precio: Number(P.sinMov), descripcion: ben("basico") || "Declaración sin movimiento (IVA e IT)." },
    { id: "contax-decl-standard", nombre: "Declaración Mensual — Plan Estándar", categoria: "Declaración Mensual", tipo: "declaracion", precio: Number(P.enFecha), precioTexto: `Bs ${P.enFecha} pagando hasta el último día del mes que se declara · Bs ${P.fueraFecha} después (recepción tardía)`, descripcion: (ben("estandar") || "Hasta 100 facturas al mes.") + " · Para repartidores (Yango, PedidosYa, etc.)." },
    { id: "contax-decl-premium", nombre: "Declaración Mensual — Plan Premium", categoria: "Declaración Mensual", tipo: "declaracion", precio: Number(P.premium), descripcion: (ben("premium") || "De 101 a 200 facturas al mes.") + " · También para unipersonales que no son repartidores." },
    { id: "contax-decl-personalizado", nombre: "Declaración Mensual — Plan Personalizado", categoria: "Declaración Mensual", tipo: "declaracion", precio: null, precioTexto: "Desde Bs 250 (más de 200 facturas al mes)", descripcion: "Se cotiza por WhatsApp." },
    { id: "contax-facturacion", nombre: "Facturación (suscripción mensual)", categoria: "Facturación", tipo: "facturacion", detalle: "EMISIÓN DE FACTURAS (mes completo)", precio: Number(P.fact), descripcion: ben("fact") || "Emisión de facturas durante todo el mes." },
    { id: "contax-balance-independiente", nombre: "Balance Independiente (no clientes, sin contador)", categoria: "Balances", tipo: "eeff", precio: Number(sc.precio), descripcion: `Estados financieros para quien declara por su cuenta. Hasta ${String(sc.hasta || "").slice(0, 10).split("-").reverse().join("/")}.`, activo: sc.activo !== false },
    { id: "contax-balance-otros", nombre: "Balance — otros rubros", categoria: "Balances", tipo: "eeff", precio: Number(P.eeffOtros), precioTexto: `Desde Bs ${P.eeffOtros}`, descripcion: "Estados financieros de empresas que no son repartidores." }
  ];
  (p.cupos || PAS_DEF.cupos).forEach((c, i) => L.push({ id: "contax-balance-fase" + (i + 1), nombre: (c.nombre || "Balance fase " + (i + 1)) + " (cupos)", categoria: "Balances", tipo: "eeff", precio: Number(c.precio), descripcion: `Balance por cupos de la gestión ${p.eeffGestion || ""}: ${c.capacidad || ""} cupos.`.replace(/ +:/, ":") }));
  return L.map(t => Object.assign({ plazo: "", precioTexto: "", activo: true, origen: "pasarela" }, t));
}
async function seedTarifasContax() {
  if (!isAdmin()) return;
  const msg = el("tar_msg");
  const lista = tarifasDePasarela(await loadConfigDoc());
  if (!confirm("Se cargarán las " + lista.length + " tarifas que tiene hoy la pasarela (planes de declaración, facturación y balances). Si ya existían, se actualizan con el precio de la pasarela; tus otros servicios (trámites, etc.) no se tocan. ¿Continuar?")) return;
  const btn = el("tar_seed"); if (btn) { btn.disabled = true; btn.textContent = "Cargando…"; }
  try {
    // Quita las tarifas viejas que ya no existen en la pasarela
    try { await deleteDoc(doc(db, "tarifas", "contax-balance")); } catch (e) {}
    for (const t of lista) {
      const { id, ...data } = t;
      data.updatedAt = serverTimestamp();
      await setDoc(doc(db, "tarifas", id), data, { merge: true });
    }
    await tarLoad(); await saveTarifasText(); paintTarifas();
    const m = el("tar_msg"); if (m) { m.className = "msg ok"; m.textContent = "✓ Tarifas de la pasarela cargadas. Recepción usa estos precios."; }
  } catch (e) {
    if (btn) { btn.disabled = false; btn.textContent = "⬆ Cargar tarifas de la pasarela"; }
    const m = el("tar_msg"); if (m) { m.className = "msg err"; m.textContent = "Error: " + (e.code || e.message) + " (solo el administrador puede cargarlos)."; }
  }
}
function openTarifaModal(t) {
  const bg = document.createElement("div");
  bg.style = "position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:100;display:flex;align-items:center;justify-content:center;padding:20px";
  bg.innerHTML = `<div style="background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:24px;width:520px;max-width:96vw;max-height:92vh;overflow:auto">
    <h3 style="margin:0 0 14px">${t ? 'Editar' : 'Nuevo'} servicio</h3>
    <div class="field"><label>Nombre del servicio</label><input id="t_nombre" value="${t ? escape(t.nombre || '') : ''}" placeholder="Ej. Declaración jurada mensual"></div>
    <div class="grid2">
      <div class="field"><label>Categoría</label><input id="t_cat" list="t_catlist" value="${t ? escape(t.categoria || '') : ''}" placeholder="Ej. Trámites"></div>
      <div class="field"><label>Plazo de entrega</label><input id="t_plazo" value="${t ? escape(t.plazo || '') : ''}" placeholder="Ej. 48 a 72 hrs hábiles"></div>
    </div>
    <datalist id="t_catlist">${[...new Set(TARIFAS.map(x => x.categoria).filter(Boolean))].map(c => `<option value="${escape(c)}">`).join("")}</datalist>
    <div class="field"><label>Detalle de servicio en Recepción (para poner el precio solo al recepcionar)</label><input id="t_detalle" list="t_detlist" value="${t ? escape(t.detalle || '') : ''}" placeholder="Ej. TRÁMITE ROE"></div>
    <datalist id="t_detlist">${(() => { const L = recListas({}); return ["detallesDeclaracion", "detallesTramite", "detallesBalance", "detallesFacturacion"].flatMap(k => L[k] || []); })().map(c => `<option value="${escape(c)}">`).join("")}</datalist>
    <div class="field"><label>Tipo (para las listas de trabajo)</label><select id="t_tipo"><option value="">Ninguno</option><option value="declaracion">Declaración</option><option value="tramite">Trámite</option><option value="eeff">Balance / EEFF</option><option value="otro">Otro</option></select></div>
    <div class="grid2">
      <div class="field"><label>Precio (Bs) — número</label><input id="t_precio" type="number" step="0.01" value="${t && t.precio != null ? escape(String(t.precio)) : ''}" placeholder="Ej. 150"></div>
      <div class="field"><label>…o precio en texto (si varía)</label><input id="t_preciotxt" value="${t ? escape(t.precioTexto || '') : ''}" placeholder="Ej. Desde Bs 250 / estacional"></div>
    </div>
    <div class="field"><label>En qué consiste (lo lee la IA y sirve para el cliente)</label><textarea id="t_desc" style="min-height:90px">${t ? escape(t.descripcion || '') : ''}</textarea></div>
    <div class="field"><label><input type="checkbox" id="t_activo" ${t && t.activo === false ? '' : 'checked'} style="width:auto;margin-right:6px">Activo (visible para la IA)</label></div>
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px">
      <button class="btn sec" id="t_cancel">Cancelar</button>
      <button class="btn" id="t_save">Guardar</button>
    </div><div class="msg" id="t_modmsg"></div></div>`;
  document.body.appendChild(bg);
  bg.querySelector("#t_tipo").value = t ? (t.tipo || "") : "";
  const close = () => bg.remove();
  bg.onclick = e => { if (e.target === bg) close(); };
  bg.querySelector("#t_cancel").onclick = close;
  bg.querySelector("#t_save").onclick = async () => {
    const nombre = bg.querySelector("#t_nombre").value.trim();
    const m = bg.querySelector("#t_modmsg");
    if (!nombre) { m.className = "msg err"; m.textContent = "Ponle un nombre al servicio."; return; }
    const pv = bg.querySelector("#t_precio").value.trim();
    const item = {
      nombre, categoria: bg.querySelector("#t_cat").value.trim() || "General", plazo: bg.querySelector("#t_plazo").value.trim(),
      precio: pv === "" ? null : Number(pv), precioTexto: bg.querySelector("#t_preciotxt").value.trim(),
      descripcion: bg.querySelector("#t_desc").value.trim(), detalle: bg.querySelector("#t_detalle").value.trim(), tipo: bg.querySelector("#t_tipo").value, activo: bg.querySelector("#t_activo").checked, updatedAt: serverTimestamp()
    };
    const btn = bg.querySelector("#t_save"); btn.disabled = true; btn.textContent = "Guardando…";
    try {
      if (t && t.id) await setDoc(doc(db, "tarifas", t.id), item, { merge: true });
      else await setDoc(doc(collection(db, "tarifas")), item);
      await tarLoad(); await saveTarifasText(); close(); paintTarifas();
    } catch (e) { btn.disabled = false; btn.textContent = "Guardar"; m.className = "msg err"; m.textContent = "Error: " + (e.code || e.message); }
  };
}
function delTarifa(t) {
  if (!t) return;
  if (!confirm(`¿Eliminar el servicio "${t.nombre}"? Esta acción no se puede deshacer.`)) return;
  deleteDoc(doc(db, "tarifas", t.id)).then(async () => { await tarLoad(); await saveTarifasText(); paintTarifas(); });
}
function buildTarifasText() {
  const act = TARIFAS.filter(t => t.activo !== false);
  if (!act.length) return "";
  let txt = "TARIFAS Y SERVICIOS DE CONTAX (precios y plazos vigentes; usa estos datos para cotizar):\n";
  act.forEach(t => {
    const precio = (t.precio != null && t.precio !== "") ? ("Bs " + t.precio) : (t.precioTexto || "consultar");
    txt += `- ${t.nombre}${t.categoria ? ` [${t.categoria}]` : ''}: ${precio}${t.plazo ? `, plazo ${t.plazo}` : ''}.${t.descripcion ? ` ${t.descripcion}` : ''}\n`;
  });
  return txt.slice(0, 6000);
}
async function saveTarifasText() { try { await setDoc(doc(db, "config", "app"), { tarifasText: buildTarifasText(), updatedAt: serverTimestamp() }, { merge: true }); } catch (e) {} }

// ============================================================
//  MÓDULO SUSCRIPCIONES — control de planes, al día / morosos
//  Se calcula CRUZANDO las recepciones (pagos) con el mes calendario.
//  Regla CONTAX: el mes de la suscripción = mes calendario (no 30 días).
//  Pago del 25 al 30 = anticipado, cubre el mes siguiente (así lo registra
//  la recepcionista en "Mes a recepcionar"). El 1ro, quien no pagó el mes
//  en curso queda, de forma automática y visual, como SUSPENDIDO.
// ============================================================
let suscMesIdx = new Date().getMonth();   // 0-11
let suscAnio = new Date().getFullYear();
let suscFiltro = "";
let suscVista = "morosos";                 // morosos | aldia | todos
const SUSC_PLANES = {
  basico:      { lbl: "Básico",      precio: "30 Bs",      color: "#1f8a4c" },
  standard:    { lbl: "Standard",    precio: "50 / 60 Bs", color: "#0d6efd" },
  premium:     { lbl: "Premium",     precio: "95 Bs",      color: "#7a3ff2" },
  facturacion: { lbl: "Facturación", precio: "20 Bs",      color: "#b8860b" },
  otro:        { lbl: "Otro",        precio: "—",          color: "#55617a" }
};
const SUSC_FLOTAS = ["YANGO", "PEDIDOSYA", "PEDIDOS YA", "TADA", "TOGO", "TO GO", "TURBO", "UBER", "DIDI"];
function suscNorm(s) { return String(s || "").toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim(); }
function suscEsServicioSusc(servicio, imp) {
  const s = suscNorm(servicio);
  if (/TRAMITE|BALANCE|EEFF|ESTADO FINANCIERO/.test(s)) return false;
  if (/DECLARAC|FACTURAC|SUSCRIP|MENSUAL/.test(s)) return true;
  return [20, 30, 50, 60, 95].indexOf(Math.round(Number(imp) || 0)) >= 0;
}
function suscEsDeclaracion(servicio, imp) {
  const s = suscNorm(servicio);
  if (/DECLARAC|MENSUAL/.test(s)) return true;
  if (/FACTURAC/.test(s)) return false;
  return [30, 50, 60, 95].indexOf(Math.round(Number(imp) || 0)) >= 0;
}
function suscPlanFromImporte(imp, servicio) {
  const r = Math.round(Number(imp) || 0);
  if (/FACTURAC/.test(suscNorm(servicio)) && r <= 25) return "facturacion";
  if (r === 20) return "facturacion";
  if (r === 30) return "basico";
  if (r === 50 || r === 60) return "standard";
  if (r === 95) return "premium";
  return "otro";
}
function suscEsRepartidor(txt) { const s = suscNorm(txt); return SUSC_FLOTAS.some(f => s.indexOf(f) >= 0); }
// Etiqueta de mes como la usa la recepción: "OCTUBRE./26"
function suscMesLabel(idx, anio) { return REC_MESES[idx] + "./" + String(anio).slice(2); }
// Ciclo de suscripción que cubre un pago: por fecha de pago (día 25-30 → mes siguiente).
// Si no hay fecha de pago, usa la fecha de registro (fechaISO).
function suscCicloDe(rec) {
  const f = (rec.fechaPago && /^\d{4}-\d{2}-\d{2}/.test(rec.fechaPago)) ? rec.fechaPago : (rec.fechaISO || "");
  const d = new Date(f.length > 10 ? f : (f + "T00:00:00"));
  if (isNaN(d)) return null;
  let mes = d.getMonth(), anio = d.getFullYear();
  if (d.getDate() >= 25) { mes += 1; if (mes > 11) { mes = 0; anio += 1; } }
  return { mes, anio };
}
function suscKeyDe(r) { return (r.clienteId || r.codigoId || r.nit || r.clienteNombre || "").toString().trim().toUpperCase(); }
function suscTelLimpio(t) { let d = String(t || "").replace(/\D/g, ""); if (d.length >= 8 && d.indexOf("591") !== 0 && d.length <= 9) d = "591" + d; return d; }

// Arma la estructura de suscriptores a partir de las recepciones cargadas (RECEP)
function suscBuild(overrides) {
  overrides = overrides || {};
  const bdByCode = {}, bdByNit = {};
  BD.forEach(r => { const c = suscNorm(bdV(r, "codigoId")); const n = suscNorm(bdV(r, "nit")); if (c) bdByCode[c] = r; if (n) bdByNit[n] = r; });
  const map = {};
  RECEP.forEach(r => {
    const imp = Number(r.importe) || 0;
    if (!suscEsServicioSusc(r.servicio || r.servicioNombre, imp)) return;
    const key = suscKeyDe(r);
    if (!key) return;
    if (!map[key]) {
      const bd = bdByCode[suscNorm(r.clienteId || r.codigoId)] || bdByNit[suscNorm(r.nit)] || null;
      map[key] = {
        key, bd,
        codigoId: r.clienteId || r.codigoId || (bd ? bdV(bd, "codigoId") : ""),
        nit: r.nit || (bd ? bdV(bd, "nit") : ""),
        nombre: r.clienteNombre || (bd ? (bdV(bd, "nombre") || bdV(bd, "razon")) : "") || "—",
        celular: (bd ? bdV(bd, "celular") : "") || r.clienteCelular || "",
        correo: (bd ? bdV(bd, "correo") : "") || r.clienteCorreo || "",
        pagos: [], declPlan: null, declUlt: "", repartidor: false
      };
    }
    const m = map[key];
    m.pagos.push(r);
    if (suscEsRepartidor([r.clienteNombre, r.detalleServicio, r.servicio].join(" "))) m.repartidor = true;
    if (suscEsDeclaracion(r.servicio || r.servicioNombre, imp)) {
      const f = r.fechaPago || r.fechaISO || "";
      if (f >= (m.declUlt || "")) { m.declUlt = f; m.declPlan = suscPlanFromImporte(imp, r.servicio); }
    }
  });
  // Determina plan, estado del mes objetivo y aplica overrides
  const list = [];
  Object.keys(map).forEach(key => {
    const m = map[key];
    const ov = overrides[key] || {};
    if (ov.excluir) return;
    // Estado en la BD; ocultamos a los dados de baja (CLIENTE INACTIVO / lista negra / suspendidos)
    m.estadoBD = m.bd ? bdV(m.bd, "estado") : "";
    if (m.bd && esBaja(m.estadoBD)) return;
    m.plan = ov.plan || m.declPlan || (m.pagos.some(p => /FACTURAC/.test(suscNorm(p.servicio))) ? "facturacion" : "otro");
    // ¿pagó el ciclo del mes objetivo? (ciclo por fecha de pago: 25-30 = mes siguiente)
    const pagoMes = m.pagos.find(p => { const c = suscCicloDe(p); return c && c.mes === suscMesIdx && c.anio === suscAnio; });
    m.alDia = !!pagoMes;
    m.pagoMes = pagoMes || null;
    m.importeMes = pagoMes ? (Number(pagoMes.importe) || 0) : 0;
    // estado BD actual (si está en la base)
    m.estadoBD = m.bd ? bdV(m.bd, "estado") : "";
    list.push(m);
  });
  list.sort((a, b) => (a.nombre || "").localeCompare(b.nombre || ""));
  return list;
}

async function paintSuscripciones() {
  const box = el("tar-body"); if (!box) return;
  box.innerHTML = `<p class="lead"><span class="cx-spin"></span> Cargando suscripciones (cruzando pagos del mes)…</p>`;
  const yr = String(suscAnio);
  try {
    await Promise.all([
      (recLoadedGestion !== yr && recLoadedGestion !== "todas") ? recepLoad(yr) : Promise.resolve(),
      new Promise(res => bdEnsureLoaded(() => res()))
    ]);
  } catch (e) {}
  const cfg = await loadConfigDoc();
  const overrides = cfg.suscOverrides || {};
  suscRenderBody(box, overrides);
}

function suscRenderBody(box, overrides) {
  const admin = isAdmin();
  const puedeEditar = !!(ME && ["admin", "supervisor", "editor", "cajero"].includes(ME.role));
  const target = suscMesLabel(suscMesIdx, suscAnio);
  const hoy = new Date();
  const esMesActual = (suscMesIdx === hoy.getMonth() && suscAnio === hoy.getFullYear());
  const esFuturo = (suscAnio > hoy.getFullYear()) || (suscAnio === hoy.getFullYear() && suscMesIdx > hoy.getMonth());
  const dia = hoy.getDate();
  let LIST = suscBuild(overrides);
  const total = LIST.length;
  const alDia = LIST.filter(m => m.alDia);
  const morosos = LIST.filter(m => !m.alDia);
  const ingresos = alDia.reduce((s, m) => s + m.importeMes, 0);
  const porPlan = {}; LIST.forEach(m => { porPlan[m.plan] = (porPlan[m.plan] || 0) + 1; });
  // término de suspensión según el mes elegido
  const etiquetaMoroso = esFuturo ? "Por renovar" : "Suspendido (sin pago)";

  const mesSel = REC_MESES.map((m, i) => `<option value="${i}" ${i === suscMesIdx ? "selected" : ""}>${m.charAt(0) + m.slice(1).toLowerCase()}</option>`).join("");
  const y2 = hoy.getFullYear();
  const anioSel = [];
  for (let y = y2 + 1; y >= 2023; y--) anioSel.push(`<option value="${y}" ${y === suscAnio ? "selected" : ""}>${y}</option>`);

  // Nota de precio Standard según ventana de pago (hoy)
  let notaStd = "";
  if (esMesActual || esFuturo) {
    if (dia >= 25 && dia <= 31) notaStd = `Hoy es día ${dia}: pago <b>anticipado (25–30)</b> → Standard <b>50 Bs</b> para el mes siguiente.`;
    else if (dia >= 1 && dia <= 5) notaStd = `Hoy es día ${dia}: pago <b>regular (1–5)</b> → Standard <b>60 Bs</b>.`;
    else notaStd = `Standard: <b>50 Bs</b> si paga del 25 al 30 (anticipado), <b>60 Bs</b> si paga del 1 al 5.`;
  }

  const planChips = Object.keys(SUSC_PLANES).filter(p => porPlan[p]).map(p =>
    `<span style="display:inline-block;background:${SUSC_PLANES[p].color}22;color:${SUSC_PLANES[p].color};border:1px solid ${SUSC_PLANES[p].color}55;border-radius:20px;padding:3px 10px;font-size:12px;font-weight:600;margin:2px">${SUSC_PLANES[p].lbl}: ${porPlan[p]} · ${SUSC_PLANES[p].precio}</span>`).join("");

  const term = suscFiltro.toLowerCase().trim();
  const vistaList = (suscVista === "aldia" ? alDia : suscVista === "todos" ? LIST : morosos)
    .filter(m => !term || `${m.nombre} ${m.nit} ${m.celular}`.toLowerCase().includes(term));

  const planBadge = m => `<span style="background:${SUSC_PLANES[m.plan].color}22;color:${SUSC_PLANES[m.plan].color};border-radius:6px;padding:2px 7px;font-size:11px;font-weight:600">${SUSC_PLANES[m.plan].lbl}</span>${m.repartidor ? ' <span style="background:#ff8c0022;color:#c76a00;border-radius:6px;padding:2px 6px;font-size:10px">repartidor</span>' : ''}`;

  const filas = vistaList.map(m => {
    const estadoTxt = m.alDia
      ? `<span style="color:var(--ok,#1f8a4c);font-weight:600">✓ Al día</span>`
      : `<span style="color:${esFuturo ? '#b8860b' : 'var(--danger)'};font-weight:600">${esFuturo ? '◷ ' : '⛔ '}${etiquetaMoroso}</span>`;
    const tel = suscTelLimpio(m.celular);
    const acc = !m.alDia && tel
      ? `<button class="mini" data-wa="${escape(tel)}" data-nom="${escape(m.nombre)}" title="Abrir WhatsApp para avisarle">📲 Avisar</button>`
      : (m.alDia && m.pagoMes ? `<span style="color:var(--muted);font-size:11px">${escape(m.pagoMes.fechaPago || "")} · Bs ${m.importeMes}</span>` : "");
    return `<tr>
      <td><b>${escape(m.nombre)}</b>${m.nit ? `<div style="color:var(--muted);font-size:11px">NIT ${escape(m.nit)}</div>` : ""}</td>
      <td>${planBadge(m)}</td>
      <td>${escape(m.celular || "—")}</td>
      <td>${estadoTxt}${m.estadoBD ? `<div style="color:var(--muted);font-size:10px">BD: ${escape(m.estadoBD)}</div>` : ""}</td>
      <td style="text-align:right;white-space:nowrap">${acc}${admin ? ` <button class="mini" data-ov="${escape(m.key)}" title="Cambiar plan / excluir">⚙</button>` : ""}</td>
    </tr>`;
  }).join("");

  box.innerHTML = `
    <p class="lead">Control de suscripciones mensuales. El estado <b>al día / suspendido</b> se calcula automáticamente cruzando los pagos registrados en <b>Recepción</b> con el mes que eliges. Modalidad por <b>mes calendario</b>: el pago del 25 al 30 es anticipado y cubre el mes siguiente.</p>

    <div class="toolbar" style="gap:10px;align-items:center;flex-wrap:wrap">
      <label style="font-size:13px;color:var(--muted)">Mes a controlar:</label>
      <select id="su_mes" class="mini">${mesSel}</select>
      <select id="su_anio" class="mini">${anioSel.join("")}</select>
      <button class="mini" id="su_reload" title="Volver a leer los pagos">↻ Actualizar</button>
      <span style="flex:1"></span>
      <input id="su_search" class="mini" style="padding:9px;min-width:200px" placeholder="Buscar cliente…" value="${escape(suscFiltro)}">
      <button class="btn sec" id="su_export" style="border:1px solid var(--line)" title="Descargar lista en Excel/CSV">⬇ Exportar</button>
    </div>

    <div class="kpis" style="margin:12px 0">
      <div class="kpi"><div class="n">${total}</div><div class="l">Suscriptores</div></div>
      <div class="kpi"><div class="n" style="color:var(--ok,#1f8a4c)">${alDia.length}</div><div class="l">Al día (${REC_MESES[suscMesIdx].toLowerCase()})</div></div>
      <div class="kpi"><div class="n" style="color:${esFuturo ? '#b8860b' : 'var(--danger)'}">${morosos.length}</div><div class="l">${esFuturo ? 'Por renovar' : 'Suspendidos / sin pago'}</div></div>
      <div class="kpi"><div class="n">Bs ${ingresos.toLocaleString("es-BO")}</div><div class="l">Cobrado del mes</div></div>
    </div>
    <div style="margin:4px 0 12px">${planChips || '<span style="color:var(--muted)">Aún no hay planes detectados.</span>'}</div>
    ${notaStd ? `<p class="note" style="margin:0 0 12px">💡 ${notaStd}</p>` : ""}
    ${esMesActual && morosos.length && puedeEditar ? `<p class="note" style="margin:0 0 12px;border-left:3px solid var(--danger);padding-left:10px">Hay <b>${morosos.length}</b> suscriptores sin pago de ${REC_MESES[suscMesIdx].toLowerCase()}. Puedes marcarlos a todos como “Servicio Suspendido” en la Base de Datos con un clic: <button class="mini" id="su_aplicar" style="margin-left:6px">⛔ Aplicar suspensión en la BD</button></p>` : ""}

    <div class="subtabs" style="margin-bottom:8px">
      <button class="subtab ${suscVista === 'morosos' ? 'on' : ''}" data-sv="morosos">${esFuturo ? 'Por renovar' : 'Suspendidos'} (${morosos.length})</button>
      <button class="subtab ${suscVista === 'aldia' ? 'on' : ''}" data-sv="aldia">Al día (${alDia.length})</button>
      <button class="subtab ${suscVista === 'todos' ? 'on' : ''}" data-sv="todos">Todos (${total})</button>
    </div>

    <table><thead><tr><th>Cliente</th><th>Plan</th><th>Celular</th><th>Estado del mes</th><th></th></tr></thead>
    <tbody>${filas || `<tr><td colspan="5" style="color:var(--muted)">${total ? "Nadie en esta vista." : "No se encontraron pagos de suscripción en la gestión " + suscAnio + ". Registra pagos en Recepción o cambia el año."}</td></tr>`}</tbody></table>`;

  // Eventos
  el("su_mes").onchange = () => { suscMesIdx = parseInt(el("su_mes").value, 10); suscRenderBody(box, overrides); };
  el("su_anio").onchange = () => { suscAnio = parseInt(el("su_anio").value, 10); paintSuscripciones(); };
  el("su_reload").onclick = () => { recLoadedGestion = null; paintSuscripciones(); };
  el("su_search").oninput = () => { suscFiltro = el("su_search").value; suscRenderBody(box, overrides); };
  box.querySelectorAll(".subtab[data-sv]").forEach(b => b.onclick = () => { suscVista = b.dataset.sv; suscRenderBody(box, overrides); });
  box.querySelectorAll("[data-wa]").forEach(b => b.onclick = () => suscAvisar(b.dataset.wa, b.dataset.nom));
  box.querySelectorAll("[data-ov]").forEach(b => b.onclick = () => suscOverrideModal(b.dataset.ov, LIST.find(x => x.key === b.dataset.ov), overrides));
  if (el("su_export")) el("su_export").onclick = () => {
    const H = ["Cliente", "NIT", "Celular", "Correo", "Plan", "Precio", "Repartidor", "Estado del mes", "Pagó (fecha)", "Importe", "Estado BD"];
    const rws = vistaList.map(m => [m.nombre, m.nit, m.celular, m.correo, SUSC_PLANES[m.plan].lbl, SUSC_PLANES[m.plan].precio, m.repartidor ? "Sí" : "No", m.alDia ? "Al día" : etiquetaMoroso, m.pagoMes ? (m.pagoMes.fechaPago || "") : "", m.importeMes || "", m.estadoBD]);
    downloadCSV("CONTAX-Suscripciones-" + REC_MESES[suscMesIdx] + suscAnio + ".csv", H, rws);
  };
  if (el("su_aplicar")) el("su_aplicar").onclick = () => suscAplicarSuspension(morosos.filter(m => m.bd));
}

// Abre WhatsApp con un mensaje de aviso de renovación
function suscAvisar(tel, nombre) {
  const mes = REC_MESES[suscMesIdx].charAt(0) + REC_MESES[suscMesIdx].slice(1).toLowerCase();
  const txt = `Hola ${nombre || ""}, le saluda CONTAX 👋. Le recordamos que su suscripción del mes de ${mes} está pendiente de pago. Para reactivar su servicio puede cancelar del 25 al 30 (tarifa anticipada) o del 1 al 5. ¡Gracias!`;
  window.open("https://wa.me/" + tel + "?text=" + encodeURIComponent(txt), "_blank");
}

// Modal admin: cambiar plan o excluir a un cliente de las suscripciones
function suscOverrideModal(key, m, overrides) {
  if (!m) return;
  const ov = overrides[key] || {};
  const bg = document.createElement("div");
  bg.style = "position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:100;display:flex;align-items:center;justify-content:center;padding:20px";
  const opts = Object.keys(SUSC_PLANES).map(p => `<option value="${p}" ${((ov.plan || m.plan) === p) ? "selected" : ""}>${SUSC_PLANES[p].lbl} (${SUSC_PLANES[p].precio})</option>`).join("");
  bg.innerHTML = `<div style="background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:24px;width:440px;max-width:96vw">
    <h3 style="margin:0 0 6px">Ajustar suscripción</h3>
    <p style="color:var(--muted);margin:0 0 14px">${escape(m.nombre)}${m.nit ? " · NIT " + escape(m.nit) : ""}</p>
    <div class="field"><label>Plan (forzar manualmente)</label><select id="ov_plan">${opts}</select>
      <div style="color:var(--muted);font-size:12px;margin-top:4px">Normalmente el plan se detecta solo por el monto pagado. Úsalo solo si quieres corregirlo.</div></div>
    <div class="field"><label><input type="checkbox" id="ov_excl" ${ov.excluir ? "checked" : ""} style="width:auto;margin-right:6px">No es suscriptor (excluir de esta lista)</label></div>
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px">
      <button class="btn sec" id="ov_cancel">Cancelar</button>
      <button class="btn" id="ov_save">Guardar</button>
    </div><div class="msg" id="ov_msg"></div></div>`;
  document.body.appendChild(bg);
  const close = () => bg.remove();
  bg.onclick = e => { if (e.target === bg) close(); };
  bg.querySelector("#ov_cancel").onclick = close;
  bg.querySelector("#ov_save").onclick = async () => {
    const nuevo = Object.assign({}, overrides);
    nuevo[key] = { plan: bg.querySelector("#ov_plan").value, excluir: bg.querySelector("#ov_excl").checked };
    if (!nuevo[key].excluir && nuevo[key].plan === (m.declPlan || "")) delete nuevo[key].plan;
    const btn = bg.querySelector("#ov_save"); btn.disabled = true; btn.textContent = "Guardando…";
    try {
      await setDoc(doc(db, "config", "app"), { suscOverrides: nuevo, updatedAt: serverTimestamp() }, { merge: true });
      close(); paintSuscripciones();
    } catch (e) { btn.disabled = false; btn.textContent = "Guardar"; bg.querySelector("#ov_msg").className = "msg err"; bg.querySelector("#ov_msg").textContent = "Error: " + (e.code || e.message) + " (solo el administrador puede ajustar planes)."; }
  };
}

// Marca en la Base de Datos (bdclientes) a los morosos del mes como suspendidos, de una vez
async function suscAplicarSuspension(morosos) {
  if (!morosos.length) { alert("No hay morosos con ficha en la Base de Datos para suspender."); return; }
  const ESTADO = "CLIENTE INACTIVO";   // v165: solo hay 4 estados
  if (!confirm(`Se marcará a ${morosos.length} cliente(s) como "${ESTADO}" en la Base de Datos (los que no pagaron ${REC_MESES[suscMesIdx].toLowerCase()}).\n\nEsto cambia su estado y queda en el registro de Movimientos. ¿Continuar?`)) return;
  const btn = el("su_aplicar"); if (btn) { btn.disabled = true; btn.textContent = "Aplicando…"; }
  let ok = 0, err = 0;
  for (const m of morosos) {
    try {
      const estAnt = bdV(m.bd, "estado");
      if (suscNorm(estAnt) === suscNorm(ESTADO)) { ok++; continue; }
      const hdr = (bdKey2Header && bdKey2Header["estado"]) || BD_KEY2LBL["estado"];
      const itemByHeader = {}; itemByHeader[hdr] = ESTADO; itemByHeader["_bajaISO"] = new Date().toISOString();
      const done = await bdSave({}, bdV(m.bd, "codigoId"), itemByHeader, m.bd._docid);
      if (done) { ok++; bdLog({ accion: "cambio_estado", nombre: m.nombre, estadoAnterior: estAnt, estadoNuevo: ESTADO }); }
      else err++;
    } catch (e) { err++; }
  }
  bdLoaded = false;
  if (btn) { btn.disabled = false; btn.textContent = "⛔ Aplicar suspensión en la BD"; }
  alert(`Listo: ${ok} suspendido(s)${err ? ", " + err + " con error" : ""}. Se actualizó la Base de Datos y el registro de Movimientos.`);
  paintSuscripciones();
}

// ============================================================
//  MÓDULO ASISTENTE IA (Panel) — chat para todo el equipo
// ============================================================
let asisMsgs = [];
async function renderAsistente() {
  const cfg = await loadConfigDoc();
  const hasKey = !!(cfg.aiKey || cfg.geminiKey);
  el("v-asistente").innerHTML = `<h1>Asistente IA</h1>
    <p class="lead">Pregúntale lo que necesites. Conoce el conocimiento de la empresa y las tarifas. También agenda en el Calendario: <i>“agenda una reunión con Ana el viernes a las 10”</i> o <i>“recuérdame cada mes el día 5 revisar las planillas”</i>. Puedes hablarle con 🎤. ${hasKey ? '' : '<b style="color:var(--danger)">Falta configurar la clave de IA</b> en ⚙️ Configuración.'}</p>
    <div id="as_chat" style="border:1px solid var(--line);border-radius:14px;background:var(--panel);min-height:320px;max-height:58vh;overflow:auto;padding:16px;margin-bottom:12px"></div>
    <textarea id="as_in" style="width:100%;min-height:58px;padding:11px;background:var(--panel2);border:1px solid var(--line);border-radius:10px;color:var(--txt);font-size:14px;font-family:inherit" placeholder="Escribe tu pregunta…  (Ctrl/Cmd + Enter para enviar)"></textarea>
    <div class="toolbar" style="margin-top:10px">
      <button class="btn" id="as_send">Enviar</button>
      <button class="btn sec" id="as_mic" title="Dictar por voz">🎤 Dictar</button>
      <button class="btn sec" id="as_clear">Limpiar conversación</button>
    </div>`;
  paintAsis();
  el("as_send").onclick = asisSend;
  el("as_clear").onclick = () => { asisMsgs = []; paintAsis(); };
  el("as_in").addEventListener("keydown", e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); asisSend(); } });
  asisMic();
}
// Dictado por voz (Chrome y Edge): lo dicho se escribe en el cuadro; se envía con «Enviar»
let asisRec = null;
function asisMic() {
  const b = el("as_mic"), SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { b.disabled = true; b.title = "Este navegador no permite dictar. Usa Chrome o Edge."; return; }
  b.onclick = () => {
    if (asisRec) { asisRec.stop(); return; }
    const inp = el("as_in"), base = inp.value ? inp.value.replace(/\s*$/, " ") : "";
    const r = new SR(); r.lang = "es-BO"; r.interimResults = true; r.continuous = true;
    r.onresult = ev => { let t = ""; for (let i = 0; i < ev.results.length; i++) t += ev.results[i][0].transcript; inp.value = base + t; };
    r.onerror = ev => { if (ev.error === "not-allowed") alert("Permite el micrófono para este sitio (ícono del candado junto a la dirección)."); };
    r.onend = () => { asisRec = null; b.textContent = "🎤 Dictar"; b.classList.remove("danger"); };
    asisRec = r; r.start(); b.textContent = "⏹ Detener"; b.classList.add("danger");
  };
}
function paintAsis() {
  const c = el("as_chat"); if (!c) return;
  if (!asisMsgs.length) { c.innerHTML = `<div style="color:var(--muted);text-align:center;padding:40px 10px">Escribe tu primera pregunta. Por ejemplo:<br>“¿Cuánto cuesta la actualización de matrícula y qué incluye?”</div>`; return; }
  c.innerHTML = asisMsgs.map((m, i) => {
    const me = m.role === "user";
    return `<div style="display:flex;justify-content:${me ? 'flex-end' : 'flex-start'};margin-bottom:10px">
      <div style="max-width:82%;padding:10px 13px;border-radius:12px;white-space:pre-wrap;font-size:13.5px;line-height:1.5;${me ? 'background:var(--accent);color:var(--accent-ink)' : 'background:var(--panel2);border:1px solid var(--line);color:var(--txt)'}">${escape(m.text)}${m.eventos ? asisEventosHTML(m, i) : ""}</div></div>`;
  }).join("");
  c.querySelectorAll("[data-asag]").forEach(b => b.onclick = () => asisAgendar(Number(b.dataset.asag), b.dataset.ok === "1"));
  c.scrollTop = c.scrollHeight;
}
async function asisSend() {
  const inp = el("as_in"); const q = (inp.value || "").trim(); if (!q) return;
  asisMsgs.push({ role: "user", text: q }); inp.value = ""; paintAsis();
  asisMsgs.push({ role: "assistant", text: "…" }); paintAsis();
  const cfg = await loadConfigDoc();
  let sys = "Eres el asistente interno de CONTAX (consultora de contabilidad e impuestos en Santa Cruz, Bolivia). Responde de forma clara, útil y bien organizada, con tono cordial y profesional. Si la pregunta es sobre precios o servicios, usa EXACTAMENTE las tarifas provistas. No inventes datos; si no lo sabes, dilo con honestidad.";
  { const ahora = new Date(), hBo = Number(new Intl.DateTimeFormat("es-BO", { timeZone: "America/La_Paz", hour: "numeric", hourCycle: "h23" }).format(ahora));
    sys += "\n\nFECHA Y HORA ACTUAL EN BOLIVIA: " + new Intl.DateTimeFormat("es-BO", { timeZone: "America/La_Paz", dateStyle: "full", timeStyle: "short" }).format(ahora) +
      ". Saludo que corresponde ahora: " + (hBo >= 5 && hBo < 12 ? "Buen día" : hBo >= 12 && hBo < 19 ? "Buenas tardes" : "Buenas noches") + "."; }
  if (cfg.aiContext) sys += "\n\nCONOCIMIENTO DE LA EMPRESA:\n" + String(cfg.aiContext).slice(0, 40000);
  if (cfg.tarifasText) sys += "\n\n" + String(cfg.tarifasText).slice(0, 6000);
  if (!USERS.length) { try { (await getDocs(collection(db, "users"))).forEach(d => USERS.push({ ...d.data(), uid: d.id })); } catch (e) {} }
  sys += "\n\n" + asisAgendaInstr();
  try {
    const r = await panelAI(cfg, sys, asisHistorial(q));
    const ag = asisLeerAgenda(r);
    asisMsgs[asisMsgs.length - 1] = ag ? { role: "assistant", text: ag.mensaje || "¿Agendo esto en el Calendario?", eventos: ag.eventos } : { role: "assistant", text: r || "(sin respuesta)" };
  } catch (e) {
    asisMsgs[asisMsgs.length - 1] = { role: "assistant", text: "⚠️ " + (e.message || "No se pudo contactar a la IA.") };
  }
  paintAsis();
}
// ---- El asistente agenda en el Calendario: la IA responde un JSON y el equipo confirma antes de guardar ----
function asisAgendaInstr() {
  const d = new Date(), dias = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  const equipo = evAsignables().map(u => u.name || u.email).join(", ");
  return "AGENDA: Hoy es " + dias[d.getDay()] + " " + todayISO() + " (Bolivia). Quien te escribe es " + ((ME && (ME.name || ME.email)) || "") + ". Equipo: " + equipo + ".\n" +
    "Si te piden agendar, recordar o crear una tarea, reunión, vencimiento, turno o clase, responde SOLO con este JSON (sin texto antes ni después):\n" +
    '{"accion":"agendar","mensaje":"frase corta confirmando qué vas a agendar","eventos":[{"titulo":"","fechaISO":"aaaa-mm-dd","hora":"hh:mm o vacío","tipo":"tarea|reunion|vencimiento|turno|clase|otro","nota":"","repite":"|diario|laboral|semanal|mensual|anual","repiteHasta":"aaaa-mm-dd o vacío","asignadoA":"nombre de alguien del equipo o vacío"}]}\n' +
    "Calcula las fechas desde hoy (\"mañana\", \"el viernes\", \"cada mes el 5\"). Si falta la fecha, pregunta en texto normal. Para todo lo demás responde normal.";
}
function asisHistorial(q) {
  const prev = asisMsgs.slice(0, -2).slice(-6).map(m => (m.role === "user" ? "Usuario: " : "Asistente: ") + m.text).join("\n");
  return prev ? "Conversación anterior:\n" + prev + "\n\nNuevo mensaje del usuario: " + q : q;
}
function asisLeerAgenda(t) {
  const m = String(t || "").match(/\{[\s\S]*\}/); if (!m || !/"accion"\s*:\s*"agendar"/.test(m[0])) return null;
  try {
    const o = JSON.parse(m[0]);
    const ev = (o.eventos || []).filter(x => x && x.titulo && /^\d{4}-\d{2}-\d{2}$/.test(String(x.fechaISO || ""))).map(x => ({
      titulo: String(x.titulo).slice(0, 140), fechaISO: x.fechaISO, hora: /^\d{1,2}:\d{2}$/.test(String(x.hora || "")) ? String(x.hora).padStart(5, "0") : "",
      tipo: EV_TIPOS.some(t => t[0] === x.tipo) ? x.tipo : "tarea", nota: String(x.nota || "").slice(0, 500),
      repite: EV_REPITE.some(r => r[0] === x.repite) ? x.repite : "", repiteHasta: /^\d{4}-\d{2}-\d{2}$/.test(String(x.repiteHasta || "")) ? x.repiteHasta : "",
      asignadoA: String(x.asignadoA || "") }));
    return ev.length ? { mensaje: o.mensaje, eventos: ev } : null;
  } catch (e) { return null; }
}
function asisUsuario(nombre) { const n = String(nombre || "").trim().toLowerCase(); if (!n) return null; return evAsignables().find(u => String(u.name || u.email).toLowerCase().includes(n) || n.includes(String(u.name || "").toLowerCase().split(" ")[0] || "@@")) || null; }
function asisEventosHTML(m, i) {
  const fila = e => { const u = asisUsuario(e.asignadoA);
    return `<div style="border-left:3px solid ${evColor(e.tipo)};background:var(--panel);border-radius:8px;padding:7px 10px;margin-top:8px;white-space:normal">
      <b>${escape(e.titulo)}</b><div style="font-size:12px;color:var(--muted)">${escape(evTipoLbl(e.tipo))} · ${escape(e.fechaISO.split("-").reverse().join("/"))}${e.hora ? " · " + escape(e.hora) : ""}${e.repite ? " · " + escape(evRepiteTxt(e)) : ""}${u ? " · Asignada a " + escape(u.name || u.email) : e.asignadoA ? " · ⚠ No encontré a «" + escape(e.asignadoA) + "» en el equipo" : ""}</div>${e.nota ? `<div style="font-size:12px">${escape(e.nota)}</div>` : ""}</div>`; };
  const pie = m.agendado ? `<div style="margin-top:8px;color:var(--ok);font-weight:600">✓ ${escape(m.agendado)}</div>`
    : `<div style="display:flex;gap:6px;margin-top:10px"><button class="btn" data-asag="${i}" data-ok="1" style="padding:6px 12px">📅 Agendar</button><button class="btn sec" data-asag="${i}" data-ok="0" style="padding:6px 12px">Cancelar</button></div>`;
  return m.eventos.map(fila).join("") + pie;
}
async function asisAgendar(i, ok) {
  const m = asisMsgs[i]; if (!m || !m.eventos || m.agendado) return;
  if (!ok) { m.agendado = "No se agendó."; paintAsis(); return; }
  try {
    for (const e of m.eventos) {
      const u = asisUsuario(e.asignadoA);
      await setDoc(doc(collection(db, "eventos")), {
        titulo: e.titulo, fechaISO: e.fechaISO, hora: e.hora, tipo: e.tipo, nota: e.nota, repite: e.repite, repiteHasta: e.repiteHasta,
        cliente: "", clienteNit: "", clienteBdId: "", asignadoUid: u ? u.uid : "", asignadoNombre: u ? (u.name || u.email || "") : "", asignadoEmail: u ? (u.email || "") : "",
        ...(u ? { asignadoPor: (ME && (ME.name || ME.email)) || "", asignadoPorUid: (ME && ME.uid) || "", asignadoAt: Date.now() } : {}),
        done: false, origen: "asistente", createdByUid: ME.uid, createdByNombre: ME.name || ME.email, createdAt: serverTimestamp(), updatedAt: serverTimestamp()
      });
    }
    m.agendado = (m.eventos.length > 1 ? m.eventos.length + " eventos agendados" : "Agendado") + " en el Calendario.";
    evLoaded = false;
  } catch (e) { m.agendado = ""; alert("No se pudo agendar: " + (e.code || e.message)); }
  paintAsis();
}
async function panelAI(cfg, system, user) {
  const key = (cfg.aiKey || cfg.geminiKey || "").trim();
  if (!key) throw new Error("Falta la clave de IA. Configúrala en ⚙️ Configuración.");
  const prov = cfg.provider || (/^sk-/.test(key) ? "deepseek" : "gemini");
  if (prov === "deepseek") {
    const res = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + key },
      body: JSON.stringify({ model: cfg.aiModel || "deepseek-chat", messages: [{ role: "system", content: system }, { role: "user", content: user }], temperature: 0.6 })
    });
    if (!res.ok) { let t = ""; try { t = ((await res.json()).error || {}).message || ""; } catch (e) {} throw new Error("DeepSeek: " + (t || res.status)); }
    const d = await res.json(); return ((((d.choices || [])[0] || {}).message || {}).content || "").trim();
  }
  const models = [/2\.0|2\.5-flash-lite/.test(cfg.aiModel || "") ? "" : cfg.aiModel, "gemini-flash-latest", "gemini-3.5-flash-lite", "gemini-2.5-flash"].filter((m, i, a) => m && a.indexOf(m) === i);
  const body = JSON.stringify({ system_instruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: user }] }], generationConfig: { temperature: 0.6, maxOutputTokens: 4096 } });
  let lastErr = "";
  for (const model of models) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`, { method: "POST", headers: { "Content-Type": "application/json" }, body });
      if (!res.ok) { let t = ""; try { t = ((await res.json()).error || {}).message || ""; } catch (e) {} lastErr = t || ("HTTP " + res.status); if (res.status === 404 || res.status === 429 || res.status === 503) continue; throw new Error("Gemini: " + lastErr); }
      const d = await res.json();
      const txt = ((((d.candidates || [])[0] || {}).content || {}).parts || []).map(p => p.text || "").join("").trim();
      if (txt) return txt;
      lastErr = "respuesta vacía";
    } catch (e) { lastErr = e.message; }
  }
  throw new Error("IA: " + (lastErr || "sin respuesta"));
}


// ============================================================
//  MÓDULO OPERACIONES — Recepción · Dashboard · Listas
// ============================================================
// ============================================================
//  CACHÉ LOCAL DE RECEPCIONES (para no gastar la cuota diaria de Firebase)
//  - La 1ª vez en cada computadora descarga todo y lo guarda en el navegador (IndexedDB).
//  - Después solo pide a Firebase lo que cambió (campo "_upd" = fecha de la última modificación).
//  - Cada 3 días hace una descarga completa para limpiar lo que se haya borrado en otra computadora.
// ============================================================
const RC = { docs: null, lastSync: 0, fullAt: 0, netAt: 0, loading: null };
function rcIdb() {
  return new Promise((res, rej) => {
    try { const r = indexedDB.open("nummeros-cache", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }
    catch (e) { rej(e); }
  });
}
async function rcIdbGet(k) { try { const db_ = await rcIdb(); return await new Promise(res => { const t = db_.transaction("kv").objectStore("kv").get(k); t.onsuccess = () => res(t.result); t.onerror = () => res(null); }); } catch (e) { return null; } }
async function rcIdbSet(k, v) { try { const db_ = await rcIdb(); await new Promise(res => { const t = db_.transaction("kv", "readwrite"); t.objectStore("kv").put(v, k); t.oncomplete = res; t.onerror = res; }); } catch (e) {} }
function rcLimpio(id, d) { const o = { id: id }; for (const k in d) { const v = d[k]; o[k] = (v && typeof v.toMillis === "function") ? v.toMillis() : v; } return o; }
let rcGuardarT = null;
function rcGuardar() { clearTimeout(rcGuardarT); rcGuardarT = setTimeout(() => rcIdbSet("recepciones", { docs: RC.docs, lastSync: RC.lastSync, fullAt: RC.fullAt, uid: ME && ME.uid }), 400); }
// Actualiza/borra en la copia local (para que lo propio se vea al instante)
function rcPoner(id, datos) { if (!RC.docs) return; const i = RC.docs.findIndex(x => x.id === id); const n = rcLimpio(id, datos); if (i >= 0) RC.docs[i] = Object.assign(RC.docs[i], n); else RC.docs.push(n); rcGuardar(); }
function rcQuitar(ids) { if (!RC.docs) return; const s_ = new Set(ids); RC.docs = RC.docs.filter(x => !s_.has(x.id)); rcGuardar(); }
async function recSync(forzarTodo) {
  if (RC.loading) return RC.loading;
  RC.loading = (async () => {
    if (!RC.docs) {
      const c = await rcIdbGet("recepciones");
      if (c && Array.isArray(c.docs) && (!c.uid || !ME || c.uid === ME.uid)) { RC.docs = c.docs; RC.lastSync = c.lastSync || 0; RC.fullAt = c.fullAt || 0; }
    }
    const ahora = Date.now();
    const completo = forzarTodo || !RC.docs || (ahora - RC.fullAt) > 3 * 86400000;
    if (completo) {
      const PAG = 1000; let todos = [], ultimo = null;
      while (true) {
        const partes = [collection(db, "recepciones"), orderBy(documentId())];
        if (ultimo) partes.push(startAfter(ultimo));
        partes.push(limit(PAG));
        const snap = await getDocs(query(...partes));
        todos = todos.concat(snap.docs);
        if (snap.docs.length < PAG) break;
        ultimo = snap.docs[snap.docs.length - 1];
      }
      RC.docs = todos.map(d => rcLimpio(d.id, d.data()));
      RC.fullAt = ahora; RC.lastSync = ahora; RC.netAt = ahora; rcGuardar();
    } else if (ahora - RC.netAt > 45000) {
      // Solo lo modificado desde la última vez (margen de 10 min por diferencias de reloj)
      const snap = await getDocs(query(collection(db, "recepciones"), where("_upd", ">", RC.lastSync - 600000)));
      snap.docs.forEach(d => { const n = rcLimpio(d.id, d.data()); const i = RC.docs.findIndex(x => x.id === d.id); if (i >= 0) RC.docs[i] = n; else RC.docs.push(n); });
      RC.lastSync = ahora; RC.netAt = ahora; rcGuardar();
    }
    if (RC.docs.some(x => x.eliminado)) { RC.docs = RC.docs.filter(x => !x.eliminado); rcGuardar(); }
    return RC.docs;
  })();
  try { return await RC.loading; } finally { RC.loading = null; }
}
// Pagos de la pasarela que aún no se aprobaron (o se rechazaron) no cuentan como recepción
function recValida(r) { if (r && r.eliminado) return false; const e = r && r.pasarela && r.pasarela.estado; return e !== "revision" && e !== "rechazado"; }
let RECEP = [], recepLoaded = false, recFilterMes = "", recFlash = "", recGestion = String(new Date().getFullYear()), recLoadedGestion = null, recepError = "";
async function recepLoad(gestion) {
  gestion = gestion || recGestion || String(new Date().getFullYear());
  try {
    const todos = (await recSync()).filter(recValida);
    RECEP = gestion === "todas" ? todos.slice() : todos.filter(r => String(r.fechaISO || "").slice(0, 4) === String(gestion));
    RECEP.sort((a, b) => (b.fechaISO || "").localeCompare(a.fechaISO || ""));
    recLoadedGestion = gestion; recepLoaded = true; recepError = "";
  } catch (e) { recepError = e.code || e.message; recepLoaded = true; /* conserva lo que ya había */ }
}
function money(n) { return "Bs " + (Number(n) || 0).toLocaleString("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function fmtFecha(iso) { if (!iso) return ""; try { return new Date(iso).toLocaleString("es-BO", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }); } catch (e) { return iso; } }
function mesKey(iso) { return (iso || "").slice(0, 7); }
async function recibosUrlGet() { const cfg = await loadConfigDoc(); return (cfg.recibosUrl || "").trim(); }
// ===== Listas configurables de Recepción (con valores semilla) =====
const REC_SEED = {
  servicios: ["DECLARACIÓN MENSUAL", "TRÁMITES", "BALANCE", "FACTURACIÓN", "FACTURACIÓN YANGO", "SERVICIOS MTG - YANGO", "Servicios de Emisión de Facturas, Verificaciones de Documentos"],
  // Detalle de servicio AGRUPADO por categoría (se muestra según el servicio elegido)
  detallesDeclaracion: ["Activación en Yango (Trámites + Declaración 50 Bs.)", "DDJJ - Sin Movimiento", "DDJJ - Con Su Crédito Fiscal Anterior", "DDJJ - Facturas ELECTRÓNICAS", "DDJJ - Facturas MANUALES", "DDJJ - Facturas MIXTAS (Electrónicas y Manuales)", "FORM 110 - RC IVA (Dependientes)"],
  detallesTramite: ["TRÁMITES RIDERS (Matrícula - ROE)", "TRÁMITE MATRÍCULA (APERTURA)", "TRÁMITE MATRÍCULA (CIERRE)", "TRÁMITE ROE", "TRÁMITE ACTUALIZACION DE ACTIVIDADES ECONOMICAS", "TRÁMITE ACTUALIZACIÓN SEPREC"],
  detallesBalance: ["BALANCE DE APERTURA", "BALANCE GENERAL", "BALANCE DE CIERRE", "INICIO DE SERVICIOS CONTABLES"],
  detallesFacturacion: ["EMISIÓN DE FACTURAS (mes completo)", "EMISIÓN PUNTUAL DE FACTURA", "VERIFICACIÓN DE FACTURAS"],
  detalles: [], // general / otros (fallback)
  pagos: ["EFECTIVO", "TRANSFERENCIA", "DEUDOR"],
  atencion: ["AILYN", "SOLEDAD", "JHONNY", "KEVIN"],
  cuentas: ["ALQUILER", "AGUA", "LUZ", "INTERNET", "SUELDOS", "LINEA CORPORATIVA", "IMPUESTOS", "INTERESES"]
};
// Categoría de un servicio (para filtrar el detalle y clasificar la lista de trabajo)
function recCategoria(servicio, detalle) {
  const s = ((servicio || "") + " " + (detalle || "")).toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  if (/ACTIVACION EN YANGO/.test(s)) return "declaracion"; // v148: riders nuevos (trámites + 1.ª declaración) van a la lista de declaraciones
  if (/FACTURAC/.test(s)) return "facturacion";
  if (/BALANCE|EEFF|ESTADO FINANC|SERVICIOS CONTABLES/.test(s)) return "eeff";
  if (/TRAMITE|MATRICULA|ROE|SEPREC|ACTUALIZ/.test(s)) return "tramite";
  if (/DECLARAC|MENSUAL|DDJJ|FORM 110|RC IVA/.test(s)) return "declaracion";
  return "otro";
}
// Detalles disponibles para una categoría (de la config o de las semillas)
function recDetallesPorCat(cat, L) {
  const map = { declaracion: "detallesDeclaracion", tramite: "detallesTramite", eeff: "detallesBalance", facturacion: "detallesFacturacion" };
  const key = map[cat];
  const arr = (key && L[key] && L[key].length) ? L[key] : (key ? REC_SEED[key] : []);
  const vistos = new Set();
  // Los detalles generales de la configuración solo se muestran en su servicio, para no mezclar trámites con declaraciones
  const gen = (L.detalles || []).filter(x => recCategoria("", x) === cat);
  const out = (arr || []).concat(gen).filter(x => {
    const k = recNormTxt(x).replace(/\s+/g, " ").trim(); if (!k || vistos.has(k)) return false; vistos.add(k); return true;
  });
  return out.length ? out : (cat === "otro" ? ["OTROS"] : out);
}
const REC_MESES = ["ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO", "JULIO", "AGOSTO", "SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE"];
function recMesesOpts() {
  const out = []; const y2 = new Date().getFullYear() + 1;
  for (let y = y2; y >= 2023; y--) { const yy = String(y).slice(2); REC_MESES.forEach(m => out.push(m + "./" + yy)); }
  return out;
}
function recListas(cfg) {
  const L = (cfg && cfg.recListas) || {};
  const pick = (k) => (Array.isArray(L[k]) && L[k].length) ? L[k] : REC_SEED[k];
  const pickRaw = (k) => Array.isArray(L[k]) ? L[k] : (REC_SEED[k] || []);
  return {
    servicios: pick("servicios"), detalles: pickRaw("detalles"),
    detallesDeclaracion: pick("detallesDeclaracion"), detallesTramite: pick("detallesTramite"),
    detallesBalance: pick("detallesBalance"), detallesFacturacion: pick("detallesFacturacion"),
    pagos: pick("pagos"), atencion: pick("atencion"), cuentas: pick("cuentas")
  };
}
// Numeración automática continua (lee config, usa el número y guarda el siguiente)
// v155 · El número se toma y se avanza en una sola operación (transacción): dos personas a la vez nunca reciben el mismo.
// Si no se puede avanzar el contador, NO se registra (antes se seguía con el mismo número y se repetía: 16/11 – 03/12/2026).
async function recNextNum(field, fallback) {
  const ref = doc(db, "config", "app");
  try {
    return await runTransaction(db, async tx => {
      const s = await tx.get(ref);
      let n = parseInt(s.exists() ? s.data()[field] : NaN, 10); if (!Number.isFinite(n)) n = fallback;
      tx.update(ref, { [field]: n + 1, updatedAt: serverTimestamp() });
      return n;
    });
  } catch (e) {
    const que = { nextRecep: "recepción", nextRecibo: "comprobante", nextGasto: "gasto" }[field] || field;
    throw new Error("No se pudo tomar el N° de " + que + " (" + (e.code || e.message || e) + "). No se registró para no repetir el número: avisa al administrador.");
  }
}
// Clasifica el servicio/detalle en la lista de trabajo (declaración / trámite / EEFF / facturación)
function recTipoDe(servicio, detalle) {
  const cat = recCategoria(servicio, detalle);
  return cat === "otro" ? "" : cat;
}
// Meses y opciones para el período
const REC_MESES_CAP = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
function recMesOptions(selIdx) {
  return REC_MESES_CAP.map((m, i) => `<option value="${i}" ${i === selIdx ? "selected" : ""}>${m}</option>`).join("");
}
function recAnioOptions(sel) {
  const y = new Date().getFullYear(); let o = "";
  for (let a = y + 1; a >= 2022; a--) o += `<option value="${a}" ${a === sel ? "selected" : ""}>${a}</option>`;
  return o;
}
// Widget de "período a recepcionar" según la categoría del servicio
function recPeriodoWidget(cat) {
  const now = new Date();
  const m = now.getMonth(), y = now.getFullYear();
  if (cat === "tramite" || cat === "otro" || !cat) {
    return `<div class="field" data-percat="${cat || ''}"><label>Período</label><input value="— no aplica para este servicio —" disabled style="color:var(--muted)"><input type="hidden" id="r_pertipo" value="none"></div>`;
  }
  if (cat === "eeff") {
    // Balance = gestión (año), por defecto el año anterior
    return `<div class="field"><label>Gestión del balance (año)</label>
      <select id="r_peranio">${recAnioOptions(y - 1)}</select>
      <input type="hidden" id="r_pertipo" value="gestion"><input type="hidden" id="r_permes" value="">
      <div class="note" style="margin-top:3px">Ej.: en 2026 se recepciona el balance de la gestión 2025.</div></div>`;
  }
  // declaracion → mes anterior ; facturacion → mes actual
  const defMes = (cat === "declaracion") ? (m === 0 ? 11 : m - 1) : m;
  const defAnio = (cat === "declaracion" && m === 0) ? (y - 1) : y;
  const ayuda = (cat === "declaracion")
    ? "El mes que se va a declarar (ej.: en octubre se declara septiembre)."
    : "El mes al que corresponde la emisión de facturas (normalmente el mes actual).";
  return `<div class="field"><label>${cat === "declaracion" ? "Mes a declarar" : "Mes a facturar"}</label>
    <div style="display:flex;gap:6px"><select id="r_permes" style="flex:1">${recMesOptions(defMes)}</select><select id="r_peranio" style="width:90px">${recAnioOptions(defAnio)}</select></div>
    <input type="hidden" id="r_pertipo" value="mes">
    <div class="note" style="margin-top:3px">${ayuda}</div><div id="r_persug" style="margin-top:4px;font-size:12px"></div></div>`;
}
// Lee el período elegido → { texto, tipo, mes, anio }
function recLeerPeriodo() {
  const tipo = (el("r_pertipo") && el("r_pertipo").value) || "none";
  if (tipo === "none") return { texto: "", tipo: "none", mes: "", anio: "" };
  if (tipo === "gestion") {
    const a = (el("r_peranio") && el("r_peranio").value) || "";
    return { texto: a ? ("Gestión " + a) : "", tipo: "gestion", mes: "", anio: a };
  }
  const mi = parseInt((el("r_permes") && el("r_permes").value), 10);
  const a = (el("r_peranio") && el("r_peranio").value) || "";
  const texto = (isNaN(mi) ? "" : REC_MESES_CAP[mi]) + (a ? " " + a : "");
  return { texto: texto.trim(), tipo: "mes", mes: isNaN(mi) ? "" : (mi + 1), anio: a };
}
function nitUltimo(nit) { const d = String(nit || "").replace(/\D/g, ""); return d ? d.slice(-3) : ""; }
function recDiaSemana(d) { try { return d.toLocaleDateString("es-BO", { weekday: "long" }); } catch (e) { return ""; } }

// ---- Tarifas automáticas en Recepción: los precios salen de la pasarela (Panel → Pasarela) y del catálogo de Tarifas ----
let REC_PRECIOS = null;
async function recPreciosCargar() {
  if (REC_PRECIOS) return REC_PRECIOS;
  const p = (await loadConfigDoc()).pasarela || {};
  REC_PRECIOS = Object.assign({}, PAS_DEF.precios, p.precios || {});
  if (!TARIFAS.length) await tarLoad();
  return REC_PRECIOS;
}
// Precio de un servicio y detalle (o null si no hay una tarifa fija)
function recTarifaDe(servicio, detalle, per, cli) {
  const P = REC_PRECIOS || PAS_DEF.precios, cat = recCategoria(servicio, detalle), d = recNormTxt(detalle);
  if (!detalle) return null;
  const doc1 = TARIFAS.find(t => t.activo !== false && t.detalle && recNormTxt(t.detalle) === d && t.precio != null && t.precio !== "");
  if (doc1) return Number(doc1.precio);
  if (cat === "declaracion" && !/FORM 110|RC IVA/.test(d)) {
    if (/SIN MOVIMIENTO/.test(d)) return Number(P.sinMov);
    if (cli && !esRepartidorCli(cli)) return Number(P.premium);
    // Estándar: precio normal pagando hasta el último día del mes que se declara; después, recepción tardía
    const h = new Date(), mes = Number(per && per.mes), anio = Number(per && per.anio);
    if (!mes || !anio) return Number(P.enFecha);
    return (h.getFullYear() * 12 + h.getMonth() + 1) <= (anio * 12 + mes) ? Number(P.enFecha) : Number(P.fueraFecha);
  }
  if (cat === "facturacion" && /MES COMPLETO|SUSCRIP/.test(d)) return Number(P.fact);
  return null;
}
// Pone el total solo si está vacío o lo había puesto el sistema (no pisa lo que escribió la persona)
function recAutoTotal() {
  const t = el("r_total"), sv = el("r_serv"), dt = el("r_det"); if (!t || !sv || !dt || REC_FASE) return;
  if (t.value && t.dataset.auto !== "1") return;
  const pr0 = recTarifaDe(sv.value, dt.value, recLeerPeriodo(), recCli);
  // Cliente nuevo con código de referido: paga el % de descuento de su primera declaración (como en la pasarela)
  const conRef = REC_REF && pr0 != null && recCategoria(sv.value, dt.value) === "declaracion";
  if (REC_REF) REC_REF.normal = conRef ? Number(pr0) : 0;
  const pr = conRef ? Math.round(Number(pr0) * (100 - (REC_REF.pct || 50)) / 100) : pr0;
  if (REC_REF) recRefPintar();
  if (pr != null && !isNaN(pr)) { t.value = pr; t.dataset.auto = "1"; t.classList.remove("r-falta"); }
  else if (t.dataset.auto === "1") { t.value = ""; t.dataset.auto = ""; }
}
// ===== Código de referido en la recepción manual (solo declaraciones del cliente nuevo) =====
// REC_REF = { codigo, nitRef, nombreRef, pct, normal } cuando el puente confirmó que el código vale para este NIT.
let REC_REF = null, recRefClave = "", recRefNota = "";
function recRefPintar() {
  const b = el("r_refbox"); if (!b) return;
  if (REC_REF) {
    const n = REC_REF.normal, pagar = n ? Math.round(n * (100 - (REC_REF.pct || 50)) / 100) : 0;
    b.innerHTML = `<div class="note" style="margin:0;color:var(--ok)">✓ Referido de <b>${escape(REC_REF.nombreRef || "")}</b> (${escape(REC_REF.codigo)}). Paga el ${REC_REF.pct || 50}% de su primera declaración${n ? `: <b>${money(pagar)}</b> (precio normal ${money(n)})` : ""}. Cuando tenga 2 meses pagados, ${escape(REC_REF.nombreRef || "quien lo refirió")} recibe ${n ? money(n) : "el precio normal"} en su billetera.</div>`;
  } else b.innerHTML = recRefNota ? `<div class="note" style="margin:0;color:var(--danger)">${escape(recRefNota)}</div>` : "";
}
// Los avisos del puente le hablan al cliente (son los de la pasarela): en el Panel se dicen para el equipo, con el motivo
function recRefMotivo(err, nit) {
  const e = String(err || "");
  if (/Ya usaste/i.test(e)) {
    const d = ((PA_UI.ref && PA_UI.ref.referidos) || []).find(x => String(x.nitNuevo || x._id) === String(nit));
    return "Este cliente ya usó un código de referido en su primer pago" + (d ? ` (${d.codigo || ""}${d.nombreRef ? ", de " + d.nombreRef : ""}${d.fechaPrimerPago ? ", el " + String(d.fechaPrimerPago).slice(0, 10).split("-").reverse().join("/") : ""})` : "") + ". El descuento es solo una vez. Míralo en Recepción → Referidos.";
  }
  if (/solo para tu primer pago/i.test(e)) return "Este cliente ya tiene pagos registrados con nosotros: el código de referido es solo para el primer pago de un cliente nuevo.";
  if (/propio código/i.test(e)) return "Ese código es del mismo cliente: no puede usar su propio código.";
  if (/No encontramos ese código/i.test(e)) return "No existe ningún cliente con ese código (o está de baja). Pídele que lo revise con quien se lo pasó.";
  if (/no es válido/i.test(e)) return "Ese código no es válido. Debe ser como CONTAX-245.";
  return e || "Ese código no vale para este cliente.";
}
// Pregunta al puente si el código (o el que quedó registrado para ese NIT) vale. forzar = la persona tocó «Revisar».
async function recRefRevisar(forzar) {
  const nit = (el("r_nit") ? el("r_nit").value : "").replace(/\D/g, ""), cod = el("r_refcod") ? el("r_refcod").value.trim() : "";
  const decl = recCategoria(el("r_serv") ? el("r_serv").value : "", el("r_det") ? el("r_det").value : "") === "declaracion";
  const clave = nit + "|" + cod.toUpperCase();
  if (!forzar && clave === recRefClave) return;
  recRefClave = clave;
  const antes = !!REC_REF;
  if (!nit || (!cod && !decl)) { REC_REF = null; recRefNota = cod && !nit ? "Primero elige el cliente (falta el NIT)." : ""; recRefPintar(); if (antes) { const t = el("r_total"); if (t) t.dataset.auto = "1"; recAutoTotal(); } return; }
  const b = el("r_refbox"); if (b && cod) b.innerHTML = `<div class="note" style="margin:0"><span class="cx-spin"></span> Revisando el código…</div>`;
  try {
    const r = await paRefApi({ action: "admin_ref_validar", nit, codigo: cod });
    if (clave !== recRefClave) return;   // cambiaron el cliente o el código mientras se revisaba
    REC_REF = r.ref ? Object.assign({ pct: r.pct || 50, normal: 0 }, r.ref) : null;
    recRefNota = r.ref ? "" : (cod ? recRefMotivo(r.error, nit) : "");
    if (REC_REF && el("r_refcod") && !cod) el("r_refcod").value = REC_REF.codigo;
  } catch (e) { REC_REF = null; recRefNota = cod ? "No se pudo revisar el código: " + e.message : ""; }
  recRefPintar();
  if (REC_REF || antes) { const t = el("r_total"); if (t) t.dataset.auto = "1"; recAutoTotal(); }
}
// Después de guardar una declaración a mano: registra al referido (1er pago) o, si ya tiene 2 meses pagados, carga el premio
async function recRefDespues(rec) {
  if (rec.tipo !== "declaracion" && recCategoria(rec.servicio, rec.detalleServicio) !== "declaracion") return "";
  if (rec.tipoPago === "DEUDOR") return "";
  const nit = String(rec.nit || "").replace(/\D/g, ""); if (!nit) return "";
  try {
    const r = await paRefApi({ action: "admin_ref_recep", nit, codigo: rec.referidoCodigo || "", premio: rec.referidoPrecioNormal || 0, importe: rec.importe, nroRec: rec.nroRecepcion, plan: rec.detalleServicio || "", nombre: rec.clienteNombre });
    PA_UI.ref = null;
    if (r.registrado) return ` Quedó como referido de ${r.nombreRef}: recibirá ${money(r.premio)} cuando pague su 2.º mes.`;
    if (r.liberado) return ` 🎁 Era su 2.º mes: se cargaron ${money(r.premio)} a la billetera de ${r.nombreRef}.`;
    return "";
  } catch (e) { return rec.referidoCodigo ? ` ⚠️ No se pudo registrar el referido (${e.message}); asígnalo en Recepción → Referidos.` : ""; }
}
// Del monto del comprobante al servicio: 30 = sin movimiento; 50/60 = Estándar; 95 = Premium; 20 = facturación
function recServicioPorMonto(monto) {
  const P = REC_PRECIOS || PAS_DEF.precios, n = Number(monto);
  if (!n) return null;
  const decl = "DECLARACIÓN MENSUAL";
  if (n === Number(P.sinMov)) return [decl, "DDJJ - Sin Movimiento"];
  if (n === Number(P.enFecha) || n === Number(P.fueraFecha) || n === Number(P.premium)) return [decl, "DDJJ - Facturas ELECTRÓNICAS"];
  if (n === Number(P.fact)) return ["FACTURACIÓN", "EMISIÓN DE FACTURAS (mes completo)"];
  return null;
}
function recElegir(sel, valor) {
  if (!sel || !valor) return false;
  const v = recNormTxt(valor).replace(/\s+/g, " ").trim();
  // Si no está con ese nombre exacto, se toma el primero del mismo tipo (ej. «FACTURACIÓN YANGO» para facturación)
  const op = [...sel.options].find(o => recNormTxt(o.value).replace(/\s+/g, " ").trim() === v)
    || (sel.id === "r_serv" ? [...sel.options].find(o => o.value && recCategoria(o.value, "") === recCategoria(valor, "")) : null);
  if (!op) return false;
  sel.value = op.value; return true;
}

async function postRecibo(rec) {
  const url = await recibosUrlGet(); if (!url) return false;
  const cfg = await loadConfigDoc();
  const payload = {
    action: "recibo", to: rec.clienteCorreo, nombre: rec.clienteNombre, nit: rec.nit || "", idCliente: rec.clienteId || "",
    celular: rec.clienteCelular || "", correo: rec.clienteCorreo || "", tipoContribuyente: rec.tipoContribuyente || "",
    rubro: rec.rubro || "", actividad: rec.actividad || "", aperturaNit: rec.aperturaNit || "", matricula: rec.matriculaComercio || "",
    nroRecepcion: rec.nroRecepcion || "", nroRecibo: rec.nroComprobante || "", dia: rec.dia || "", fecha: rec.fecha || "", hora: rec.hora || "",
    mes: rec.mesRecepcion || "", tipoServicio: rec.servicio || "", detalleServicio: rec.detalleServicio || "",
    importe: rec.importe, formaPago: rec.tipoPago || "", atencion: rec.atencion || "", comentarios: rec.comentarios || "",
    fechaPago: rec.fechaPago || "", compBanco: rec.compBanco || "", compNroOperacion: rec.compNroOperacion || "", compDepositante: rec.compDepositante || "",
    empresa: (cfg.company || "CONTAX"),
    // Declaraciones: el puente adjunta también el PDF «Términos y condiciones» vigente de la pasarela
    terminosPdf: recCategoria(rec.servicio || rec.servicioNombre, rec.detalleServicio) === "declaracion" ? "declaracion" : ""
  };
  try { await fetch(url, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload) }); return true; }
  catch (e) { return false; }
}

// ---------- RECEPCIÓN (completa) ----------
let recCli = null; // cliente seleccionado para autollenado
let recFocoBuscar = false, recBuscarT = null;
let recSubtab = "form", recListFilter = "", recListSort = "fecha", recLastRec = null, recListDir = -1, recFull = false;
let recFijar = (() => { try { return Number(localStorage.getItem("rec-fijar") || 0); } catch (e) { return 0; } })();
// Columnas de la lista: [clave de orden, título, valor para ordenar]
// v166 · Fecha de pago siempre como DD/MM/AAAA (viene como 2026-12-05, 5/12/26, 05-12-2026…)
function fechaDMY(v) {
  const t = String(v == null ? "" : v).trim(); if (!t) return "";
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return m[3].padStart(2, "0") + "/" + m[2].padStart(2, "0") + "/" + m[1];
  m = t.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})\b/);
  if (m) return m[1].padStart(2, "0") + "/" + m[2].padStart(2, "0") + "/" + (m[3].length === 2 ? "20" + m[3] : m[3]);
  return t;
}
function fechaDMYaISO(v) { const m = fechaDMY(v).match(/^(\d{2})\/(\d{2})\/(\d{4})$/); return m ? m[3] + "-" + m[2] + "-" + m[1] : String(v || ""); }
const REC_COLS = [
  ["fecha", "Fecha", r => String(r.fechaISO || "")], ["nrorec", "N° Rec", r => Number(r.nroRecepcion) || 0], ["nrocom", "N° Comp", r => Number(r.nroComprobante) || 0],
  ["cliente", "Cliente", r => String(r.clienteNombre || "").toUpperCase()], ["servicio", "Servicio", r => String(r.servicio || r.servicioNombre || "").toUpperCase()],
  ["mes", "Mes", r => recPeriodoKey(r) || ""], ["fpago", "F. pago", r => fechaDMYaISO(r.fechaPago)], ["importe", "Total", r => Number(r.importe) || 0],
  ["pago", "Pago", r => String(r.tipoPago || "")], ["atencion", "Atención", r => String(r.atencion || "")], ["deuda", "Deuda", r => (r.tipoPago === "DEUDOR" || r.estadoDeuda === "con_deuda") ? 1 : 0]
];
// Fija las primeras n columnas de una tabla (quedan quietas al deslizar a los lados)
function tablaFijarCols(tabla, n) {
  if (!tabla) return;
  tabla.querySelectorAll("th,td").forEach(c => { c.style.position = ""; c.style.left = ""; c.classList.remove("col-fija", "col-fija-ult"); });
  if (!n) return;
  const cab = tabla.tHead && tabla.tHead.rows[0]; if (!cab) return;
  let izq = 0; const lefts = [];
  for (let i = 0; i < n && i < cab.cells.length; i++) { lefts.push(izq); izq += cab.cells[i].getBoundingClientRect().width; }
  tabla.querySelectorAll("tr").forEach(tr => { for (let i = 0; i < lefts.length && i < tr.cells.length; i++) { const c = tr.cells[i]; c.style.position = "sticky"; c.style.left = lefts[i] + "px"; c.classList.add("col-fija"); if (i === lefts.length - 1) c.classList.add("col-fija-ult"); } });
}
const ORD_UP = '<svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-label="ascendente"><path d="M12 6l8 10H4z"/></svg>';
const ORD_DN = '<svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-label="descendente"><path d="M12 18L4 8h16z"/></svg>';
const ORD_NO = '<svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" opacity=".35" aria-hidden="true"><path d="M12 3l6 7H6zM12 21l-6-7h12z"/></svg>';
const ICO_FULL = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
const ICO_FULLX = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>';
function recSetFull(on) {
  recFull = on;
  try { if (on && !document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (e) {}
  paintRecepcion();
}
document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && recFull) { recFull = false; if (el("v-recepcion")) paintRecepcion(); } });
document.addEventListener("keydown", ev => { if (ev.key === "Escape" && recFull) recSetFull(false); });
let recComprobante = null, recCompData = null, recPasteHandler = null;
// Genera la Orden de Recepción en HTML (misma que el correo) para ver/descargar/imprimir como PDF
function comprobanteHTML(r) {
  const nv = "#16233f";
  const row = (l, v) => v ? `<tr><td style="color:#55617a;white-space:nowrap;padding:2px 10px 2px 0;font-size:12px">${l}</td><td style="font-size:12px;padding:2px 0">${escape(v)}</td></tr>` : "";
  const money2 = v => { const n = Number(v); return "Bs" + (isNaN(n) ? v : n.toLocaleString("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 })); };
  const comp = (r.compBanco || r.compNroOperacion || r.compDepositante) ? `<div style="margin-top:12px;font-size:11px;color:#55617a;border-top:1px solid #eef0f4;padding-top:8px">Datos de la transacción: ${[r.compBanco ? "Banco " + r.compBanco : "", r.compNroOperacion ? "N° oper. " + r.compNroOperacion : "", r.compDepositante ? "Depositante " + r.compDepositante : ""].filter(Boolean).map(escape).join(" · ")}</div>` : "";
  return `<!doctype html><html><head><meta charset="utf-8"><title>Orden de Recepción ${escape(String(r.nroRecepcion || ""))}</title>
  <style>@page{size:A4 landscape;margin:0}*{box-sizing:border-box;font-family:Helvetica,Arial,sans-serif;color:#1f2a3a}body{margin:0}
  .band{background:${nv};color:#fff;text-align:center;padding:24px 0 20px}.band .t{font-size:38px;letter-spacing:.22em}
  .sub{text-align:center;font-size:22px;color:#2b3952;margin:16px 0 6px}.wrap{padding:0 46px}
  .cols{display:flex;gap:30px;border-top:1px solid #dfe3ea;padding-top:14px;margin-top:8px}.col{flex:1}.ch{text-align:center;font-size:15px;color:#2b3952;margin:0 0 8px}
  table.serv{width:100%;border-collapse:collapse;margin-top:8px}table.serv th{border-top:1px solid #cfd4de;border-bottom:1px solid #cfd4de;padding:9px 6px;font-size:12px;color:#2b3952;text-align:left}
  table.serv td{padding:14px 6px;font-size:12px;border-bottom:1px solid #eef0f4}.r{text-align:right}
  .tot{margin-top:14px;text-align:right;font-size:13px;line-height:1.9}.disc{margin:34px 46px 0;font-size:10.5px;color:#55617a;font-style:italic;text-align:center}
  .foot{margin-top:30px;background:${nv};color:#cdd4e2;font-size:10px;padding:9px 46px;display:flex;justify-content:space-between}
  .noprint{text-align:center;margin:16px}@media print{.noprint{display:none}}</style></head><body>
  <div class="noprint"><button onclick="window.print()" style="padding:10px 18px;font-size:14px;cursor:pointer;background:#16233f;color:#fff;border:none;border-radius:8px">Imprimir / Guardar como PDF</button></div>
  <div class="band"><div class="t">CONTAX</div></div><div class="sub">Orden de Recepción</div>
  <div class="wrap"><div class="cols">
    <div class="col"><div class="ch">Datos del Cliente</div><table>${row("Nombre del Cliente:", r.clienteNombre)}${row("NIT:", r.nit)}${row("ID Cliente:", r.clienteId)}${row("Celular:", r.clienteCelular)}${row("Correo:", r.clienteCorreo)}${row("Tipo de Contribuyente:", r.tipoContribuyente)}${row("Rubro:", r.rubro)}${row("Apertura de NIT:", r.aperturaNit)}</table></div>
    <div class="col"><div class="ch">Datos de Recepción</div><table>${row("Nro Recepción:", String(r.nroRecepcion || ""))}${row("Nro Recibo:", String(r.nroComprobante || ""))}${row("Día:", r.dia)}${row("Fecha:", r.fecha)}${row("Hora:", r.hora)}${row("Fecha de pago:", r.fechaPago)}</table></div>
  </div>
  <div class="sub" style="margin-top:22px">Datos del Servicio</div>
  <table class="serv"><tr><th>Mes</th><th>Tipo de Servicio</th><th>Nro Recepción</th><th class="r">Importe</th></tr>
  <tr><td>${escape(r.mesRecepcion || "")}</td><td>${escape(r.servicio || r.servicioNombre || "")}${r.detalleServicio ? `<br><span style="color:#55617a">${escape(r.detalleServicio)}</span>` : ""}</td><td>${escape(String(r.nroRecepcion || ""))}</td><td class="r">${money2(r.importe)}</td></tr></table>
  <div class="tot">Total: <b>${money2(r.importe)}</b><br>Forma de Pago: <b>${escape(r.tipoPago || "")}</b><br>Atención: <b>${escape(r.atencion || "")}</b>${r.comentarios ? `<br><span style="color:#55617a;font-size:11px">${escape(r.comentarios)}</span>` : ""}</div>${comp}
  </div>
  <div class="disc">"CONTAX no asume responsabilidad alguna por declaraciones presentadas fuera de plazo o multas derivadas de la falta de entrega oportuna de documentación por parte del cliente. Es responsabilidad del cliente garantizar la entrega correcta y a tiempo de toda la documentación necesaria."</div>
  <div class="foot"><span>Santa Cruz - Bolivia</span><span>Contacto: 690-21969</span><span>Correo: info@contaxbolivia.com</span></div>
  </body></html>`;
}
function verComprobante(r) {
  if (!r) return;
  const w = window.open("", "_blank");
  if (!w) { alert("Permite las ventanas emergentes para ver el comprobante."); return; }
  w.document.write(comprobanteHTML(r)); w.document.close();
}
async function renderRecepcion() {
  el("v-recepcion").innerHTML = `<h1>Recepción</h1><p class="lead"><span class="cx-spin"></span> Cargando…</p>`;
  // Solo cargamos los clientes para el formulario; el historial se carga al abrir "Lista".
  bdEnsureLoaded(() => { BD.forEach((r, i) => r._i = i); paintRecepcion(); });
}
function recFill(id, v) { const e = el(id); if (e) e.value = v == null ? "" : v; }
function recSortList(list) {
  const l = list.slice();
  const col = REC_COLS.find(c => c[0] === recListSort);
  if (col) { const f = col[2], d = recListDir; l.sort((a, b) => { const x = f(a), y = f(b); return (typeof x === "number" ? x - y : String(x).localeCompare(String(y))) * d || String(b.fechaISO || "").localeCompare(String(a.fechaISO || "")); }); return l; }
  if (recListSort === "cliente") l.sort((a, b) => String(a.clienteNombre || "").localeCompare(String(b.clienteNombre || "")));
  else if (recListSort === "nrorec") l.sort((a, b) => (Number(b.nroRecepcion) || 0) - (Number(a.nroRecepcion) || 0));
  else if (recListSort === "importe") l.sort((a, b) => (Number(b.importe) || 0) - (Number(a.importe) || 0));
  else l.sort((a, b) => String(b.fechaISO || "").localeCompare(String(a.fechaISO || "")));
  return l;
}
function paintRecepcion() {
  const canEdit = canEditClientes();
  if (recPasteHandler) { document.removeEventListener("paste", recPasteHandler); recPasteHandler = null; }
  // La "Lista" carga el historial de la gestión elegida SOLO cuando se abre (ahorra lecturas)
  if (recSubtab === "list" && recLoadedGestion !== recGestion) {
    el("v-recepcion").innerHTML = `<h1>Recepción</h1>
      <div class="subtabs"><button class="subtab" data-st="form">Registrar</button><button class="subtab on" data-st="list">Lista</button></div>
      <p class="lead"><span class="cx-spin"></span> Cargando recepciones de la gestión ${escape(recGestion)}…</p>`;
    el("v-recepcion").querySelectorAll(".subtab").forEach(b => b.onclick = () => { recSubtab = b.dataset.st; paintRecepcion(); });
    recepLoad(recGestion).then(() => paintRecepcion());
    return;
  }
  loadConfigDoc().then(cfg => {
    const L = recListas(cfg);
    const nextRec = parseInt(cfg.nextRecep, 10) || 7048;
    const nextCom = parseInt(cfg.nextRecibo, 10) || 7784;
    // Buscador de cliente (datalist con todos los de la Base de Datos)
    const cliDL = BD.map(c => `<option value="${escape((bdV(c, "codigoId") ? bdV(c, "codigoId") + " · " : "") + (bdV(c, "nombre") || bdV(c, "razon") || ""))}">`).join("");
    const now = new Date();
    const hoyIso = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
    // Lista filtrada + ordenada
    const term = recListFilter.toLowerCase();
    let list = RECEP.filter(r => fijoOk(r.nit));
    if (term) list = list.filter(r => [r.clienteNombre, r.nit, r.servicio, r.detalleServicio, r.mesRecepcion, r.atencion, r.tipoPago, String(r.nroRecepcion), String(r.nroComprobante)].join(" ").toLowerCase().includes(term));
    list = recSortList(list);
    const totalAll = RECEP.reduce((s, r) => s + (Number(r.importe) || 0), 0);
    const rows = list.map(r => `<tr data-rec="${r.id}">
       <td class="mono">${escape(r.fecha || fmtFecha(r.fechaISO))}${r.hora ? `<div style="color:var(--muted);font-size:11px">${escape(r.hora)}</div>` : ''}</td>
       <td class="mono">${escape(String(r.nroRecepcion || "—"))}</td>
       <td class="mono">${escape(String(r.nroComprobante || "—"))}</td>
       <td><b>${escape(r.clienteNombre || "—")}</b>${fichaOjo(r.nit)}${recCatDe(r) === "declaracion" ? iueBadge(r.nit) : ""}${r.nit ? `<div style="color:var(--muted);font-size:11px">NIT ${escape(r.nit)}</div>` : ''}</td>
       <td>${escape(r.servicio || r.servicioNombre || "—")}${r.detalleServicio ? `<div style="color:var(--muted);font-size:11px">${escape(r.detalleServicio)}</div>` : ''}</td>
       <td>${escape(r.mesRecepcion || "—")}</td>
       <td class="mono">${escape(fechaDMY(r.fechaPago) || "—")}</td>
       <td class="mono" style="text-align:right">${money(r.importe)}</td>
       <td>${escape(r.tipoPago || "—")}</td>
       <td>${escape(r.atencion || "—")}</td>
       <td style="text-align:center">${(r.tipoPago === "DEUDOR" || r.estadoDeuda === "con_deuda") ? '<span class="badge danger">Con deuda</span>' : '<span class="badge ok">Sin deuda</span>'}</td>
       <td style="text-align:right;white-space:nowrap"><button class="mini" data-ver="${r.id}" title="Ver detalle" aria-label="Ver detalle"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:-2px"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg></button>${puedeCorregirRec() && r.periodoTipo !== "none" ? ` <button class="mini" data-editr="${r.id}" title="Corregir el mes o la gestión" aria-label="Corregir"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:-2px"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg></button>` : ''}${canEdit ? ` <button class="mini" data-recibo="${r.id}">Enviar Recibo</button>` : ''}${puedeCorregirRec() ? ` <button class="mini" data-delr="${r.id}" title="Eliminar este registro" aria-label="Eliminar" style="color:#B42318;border-color:#F3B8B2"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:-2px"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button>` : ''}</td></tr>`).join("");

    const g2 = "display:grid;grid-template-columns:1fr 1fr;gap:10px";
    const formHTML = !canEdit ? '<div class="note">Tu rol puede ver la recepción pero no registrar.</div>' : `
      <div class="formcard" style="max-width:none">
        <div style="border:1.5px dashed var(--accent);border-radius:12px;padding:12px 14px;margin:0 0 14px;background:var(--panel2)">
          <div id="r_tgcob"></div>
          <div class="fs" style="margin-top:0">1) 📷 Empieza por el comprobante — la IA llena los datos</div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px;align-items:start">
            <div>
              <p class="note" style="margin:0 0 8px">Sube la foto, la captura (JPG/PNG) o el <b>PDF</b> del comprobante, o <b>pégala</b> (Ctrl+V). La IA lo lee sola y llena Total, forma de pago (QR o transferencia), fecha, Banco, N° de operación y Depositante. Lo que quede en <b style="color:var(--danger)">rojo</b> lo llenas tú. Si fue en efectivo, sáltate este paso.</p>
              <input id="r_compfile" type="file" accept="image/*,application/pdf">
              <div style="display:flex;gap:8px;align-items:center;margin-top:8px;flex-wrap:wrap">
                <button type="button" class="btn sec" id="r_compread" style="border:1px solid var(--line)" disabled>🔍 Verificar</button>
                <span class="msg" id="r_compmsg"></span>
              </div>
              <div id="r_compprev" style="margin-top:8px"></div>
            </div>
            <div>
              <div style="${g2}">
                <div class="field"><label>Banco</label><input id="r_banco" placeholder="Ej. BNB, BCP…"></div>
                <div class="field"><label>N° de operación</label><input id="r_oper" placeholder="—"></div>
              </div>
              <div class="field"><label>Depositante</label><input id="r_depo" placeholder="Quién hizo el pago"></div>
            </div>
          </div>
        </div>
        <div class="fs" style="margin-top:0">2) Cliente, servicio y pago</div>
        <div class="field"><label>Cliente (escribe para buscar)</label><div style="display:flex;gap:8px"><input id="r_clibusca" list="r_cli_dl" placeholder="Escribe el nombre o código y elige de la lista" autocomplete="off" style="flex:1;min-width:0"><button type="button" class="btn sec" id="r_newcli" style="border:1px solid var(--line);white-space:nowrap;display:inline-flex;align-items:center;gap:6px" title="El cliente no está en la Base de Datos"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/></svg>Nuevo cliente</button></div><datalist id="r_cli_dl">${cliDL}</datalist></div>
        <div id="r_estado_box" style="margin:-4px 0 6px"></div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(330px,1fr));gap:22px;align-items:start;margin-top:6px">

          <div>
            <div class="fs">Cliente</div>
            <div class="field"><label>Nombre / Razón Social</label><input id="r_nombre" placeholder="Nombre completo"></div>
            <div style="${g2}">
              <div class="field"><label>NIT</label><input id="r_nit" placeholder="—"></div>
              <div class="field"><label>Último dígito</label><input id="r_ult" placeholder="—"></div>
              <div class="field"><label>ID Cliente</label><input id="r_idcli" placeholder="—"></div>
              <div class="field"><label>Presta servicios a</label><input id="r_rubro" placeholder="—"></div>
              <div class="field"><label>Correo (recibo)</label><input id="r_correo" type="email" placeholder="cliente@correo.com"></div>
              <div class="field"><label>Celular</label><input id="r_cel" placeholder="7xxxxxxx"></div>
            </div>
          </div>

          <div>
            <div class="fs">Servicio</div>
            <div class="field"><label>Servicio (SERVICIOS CONTAX)</label><select id="r_serv"><option value="">— elegir —</option>${L.servicios.map(s => `<option>${escape(s)}</option>`).join("")}</select></div>
            <div class="field"><label>Detalle de servicio</label><select id="r_det"><option value="">— elige primero el servicio —</option></select></div>
            <div id="r_periodo_wrap">${recPeriodoWidget("")}</div>
            <div class="field"><label>Comentarios</label><input id="r_com" placeholder="Observaciones"></div>
            <div class="field"><label>Código de referido (cliente nuevo · solo declaración)</label><div style="display:flex;gap:8px"><input id="r_refcod" placeholder="Ej. CONTAX-245" style="flex:1;min-width:0" autocomplete="off"><button type="button" class="btn sec" id="r_refok" style="border:1px solid var(--line);white-space:nowrap">Revisar</button></div></div>
            <div id="r_refbox" style="margin:-4px 0 6px"></div>
          </div>

          <div>
            <div class="fs">Pago</div>
            <div style="${g2}">
              <div class="field"><label>Total (Bs)</label><input id="r_total" type="number" step="0.01" placeholder="0.00"></div>
              <div class="field"><label>Forma de pago</label><select id="r_pago">${L.pagos.filter(s => !/^\s*QR\s*$/i.test(s)).concat(L.pagos.some(s => /CUMPLEA/i.test(s)) ? [] : [REC_PAGO_CUMPLE]).map(s => `<option>${escape(s)}</option>`).join("")}</select></div>
              <div class="field"><label>Fecha de pago real</label><input id="r_fpago" type="date" value="${hoyIso}"></div>
              <div class="field"><label>Atención</label><select id="r_at"><option value="">—</option>${L.atencion.map(s => `<option>${escape(s)}</option>`).join("")}</select><div class="note" id="r_atnota" style="margin-top:3px;font-size:11px"></div></div>
            </div>
            <div class="fs" style="margin-top:10px">Automático</div>
            <div style="${g2}">
              <div class="field"><label>N° Recepción</label><input id="r_nrorec" value="${nextRec}"></div>
              <div class="field"><label>N° Comprobante</label><input id="r_nrocom" value="${nextCom}"></div>
              <div class="field"><label>Fecha</label><input id="r_fecha" value="${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")}/${now.getFullYear()}"></div>
              <div class="field"><label>Hora</label><input id="r_hora" value="${now.toLocaleTimeString("es-BO", { hour12: false })}"></div>
            </div>
          </div>

        </div>
        <p class="note" style="margin:10px 0 4px">📧 Al registrar se enviará automáticamente la Orden de Recepción al correo del cliente (si tiene correo).</p>
        <button class="btn" id="r_save">Registrar recepción</button>
        <div class="msg" id="r_msg"></div>
      </div>`;

    const yNow = new Date().getFullYear();
    const yearOpts = [];
    for (let y = yNow; y >= 2022; y--) yearOpts.push(`<option value="${y}" ${String(y) === recGestion ? "selected" : ""}>Gestión ${y}</option>`);
    yearOpts.push(`<option value="todas" ${recGestion === "todas" ? "selected" : ""}>Todas (últimas 1500)</option>`);
    const listHTML = `
      <div class="kpis" style="margin-top:4px">
        <div class="kpi"><div class="n">${RECEP.length}</div><div class="l">Recepciones (${escape(recGestion === "todas" ? "todas" : "gestión " + recGestion)})</div></div>
        <div class="kpi"><div class="n">${money(totalAll)}</div><div class="l">Total de la gestión</div></div>
        <div class="kpi"><div class="n" style="color:var(--danger)">${RECEP.filter(r => r.tipoPago === "DEUDOR" || r.estadoDeuda === "con_deuda").length}</div><div class="l">Con deuda</div></div>
      </div>
      ${recepError ? `<p class="msg err">No se pudo leer: ${escape(recepError)}. Toca "Actualizar".</p>` : ""}
      <div class="toolbar">
        <select id="r_gestion" class="mini" style="padding:9px" title="Mostrar solo esta gestión (año)">${yearOpts.join("")}</select>
        <input id="r_buscar" class="mini" style="padding:9px;min-width:220px" placeholder="Buscar en esta gestión…" value="${escape(recListFilter)}">
        <select id="r_fijar" class="mini" style="padding:9px" title="Columnas que se quedan quietas al deslizar a los lados">
          <option value="0">Fijar columnas: ninguna</option>${REC_COLS.slice(0, 5).map((c, i) => `<option value="${i + 1}" ${recFijar === i + 1 ? "selected" : ""}>Fijar hasta: ${escape(c[1])}</option>`).join("")}
        </select>
        <button class="btn sec" id="r_full" style="border:1px solid var(--line);display:inline-flex;align-items:center;gap:6px">${recFull ? ICO_FULLX + "Salir de pantalla completa" : ICO_FULL + "Pantalla completa"}</button>
        <button class="btn sec" id="r_reload" style="border:1px solid var(--line)">↻ Actualizar</button>
        <button class="btn sec" id="r_export" style="border:1px solid var(--line)">⬇ Exportar</button>
      </div>
      <p class="note" style="margin:0 0 6px">Toca un título para ordenar (otra vez para invertir).</p>
      <div class="bd-scroll"><table class="bd-table" id="r_tabla"><thead><tr>${REC_COLS.map(c => `<th class="th-ord${recListSort === c[0] ? " on" : ""}" data-ord="${c[0]}"${c[0] === "importe" ? ' style="text-align:right"' : ""}>${escape(c[1])}<span class="ord">${recListSort === c[0] ? (recListDir > 0 ? ORD_UP : ORD_DN) : ORD_NO}</span></th>`).join("")}<th></th></tr></thead>
      <tbody>${rows || `<tr><td colspan="12" style="color:var(--muted)">Sin recepciones${term ? " con ese filtro" : " todavía"}.</td></tr>`}</tbody></table></div>`;

    el("v-recepcion").innerHTML = `<h1>Recepción</h1>
      <div class="subtabs">
        <button class="subtab ${recSubtab === 'form' ? 'on' : ''}" data-st="form">Registrar</button>
        <button class="subtab ${recSubtab === 'list' ? 'on' : ''}" data-st="list">Lista (${RECEP.length})</button>
        <button class="subtab ${recSubtab === 'ref' ? 'on' : ''}" data-st="ref">Referidos</button>
      </div>
      <div ${recSubtab === 'form' ? '' : 'style="display:none"'} id="r_pane_form">${formHTML}</div>
      <div ${recSubtab === 'list' ? '' : 'style="display:none"'} id="r_pane_list" class="${recFull ? "rec-full" : ""}">${recFull ? '<h2 style="margin:0 0 8px;font-size:18px">Recepción · Lista</h2>' : ""}${listHTML}</div>
      ${recSubtab === 'ref' ? `<div id="r_pane_ref">${paRefHTML(isAdmin())}</div>` : ""}`;

    el("v-recepcion").querySelectorAll(".subtab").forEach(b => b.onclick = () => { recSubtab = b.dataset.st; paintRecepcion(); });

    if (canEdit && recSubtab === "form") {
      const busca = el("r_clibusca");
      if (busca) busca.oninput = () => {
        const val = busca.value.trim();
        const code = val.split(" · ")[0].trim();
        let c = BD.find(x => bdV(x, "codigoId") === code && code);
        if (!c) { const nm = val.split(" · ").slice(1).join(" · ").trim() || val; c = BD.find(x => (bdV(x, "nombre") || bdV(x, "razon")) === nm); }
        if (c) {
          recCli = c;
          recFill("r_nombre", bdV(c, "nombre") || bdV(c, "razon")); recFill("r_nit", bdV(c, "nit")); recFill("r_ult", nitUltimo(bdV(c, "nit")));
          recFill("r_rubro", bdV(c, "brinda")); recFill("r_idcli", bdV(c, "codigoId"));
          recFill("r_correo", bdV(c, "correo")); recFill("r_cel", bdV(c, "celular"));
          recPintarEstado();
          if (REC_FASE) recFasePintar(true);
          recAutoTotal();
          recRefRevisar(false);
          recPerManual = false; recSugerirPeriodo();
        }
      };
      // Servicio → detalle dependiente + período según categoría
      const serv = el("r_serv");
      const refreshServicio = () => {
        const cat = recCategoria(serv ? serv.value : "", "");
        const dets = recDetallesPorCat(cat, L);
        const det = el("r_det");
        if (det) det.innerHTML = `<option value="">— elegir —</option>` + dets.map(s => `<option>${escape(s)}</option>`).join("");
        const pw = el("r_periodo_wrap"); if (pw) pw.innerHTML = recPeriodoWidget(cat) + (cat === "eeff" ? '<div id="r_fase"></div>' : "");
        if (cat === "eeff") {
          recFaseCargar();
          const pa = el("r_peranio"); if (pa) pa.addEventListener("change", () => recFasePintar(true));
        } else { REC_FASE = null; const t = el("r_total"); if (t && t.dataset.auto === "1") { t.value = ""; t.dataset.auto = ""; } }
        if (pw) pw.querySelectorAll("select").forEach(x => x.addEventListener("change", recAutoTotal));
        if (pw) pw.querySelectorAll("select").forEach(x => x.addEventListener("change", recPerAMano));
        recSugerirPeriodo();
      };
      recAtencionYo();
      if (el("r_at")) el("r_at").addEventListener("change", () => { const n = el("r_atnota"); if (n) n.textContent = ""; });
      if (el("r_pago")) el("r_pago").addEventListener("change", recPagoCumple);
      recPreciosCargar().catch(() => {});
      if (el("r_det")) el("r_det").addEventListener("change", recAutoTotal);
      if (el("r_det")) el("r_det").addEventListener("change", () => recRefRevisar(false));
      if (el("r_refcod")) el("r_refcod").addEventListener("change", () => recRefRevisar(true));
      if (el("r_refok")) el("r_refok").onclick = () => recRefRevisar(true);
      REC_REF = null; recRefClave = ""; recRefNota = "";
      if (el("r_total")) el("r_total").addEventListener("input", () => { el("r_total").dataset.auto = ""; if (REC_FASE) recFasePintar(false); });
      if (serv) serv.onchange = refreshServicio;
      // Comprobante con IA (igual que en el CRM)
      // Al cargar el comprobante (foto o PDF) se lee solo con IA
      const setCompPrev = (dataUrl, nombre) => {
        recComprobante = dataUrl; recCompData = null; const p = el("r_compprev");
        if (p) p.innerHTML = dataUrl.indexOf("data:application/pdf") === 0 ? `<span class="badge ok" style="padding:6px 10px">📄 PDF: ${escape(nombre || "comprobante.pdf")}</span>` : `<img src="${dataUrl}" style="max-height:130px;border-radius:8px;border:1px solid var(--line)">`;
        if (el("r_compread")) { el("r_compread").disabled = false; el("r_compread").click(); }
      };
      tgCobrosPintar(setCompPrev);
      if (el("r_compfile")) el("r_compfile").onchange = async () => {
        const f = el("r_compfile").files && el("r_compfile").files[0]; if (!f) return;
        TG_COBRO_USO = null;
        const m = el("r_compmsg"); if (m) { m.className = "msg"; m.textContent = "Preparando imagen…"; }
        try {
          if (f.type === "application/pdf" || /\.pdf$/i.test(f.name)) {
            if (f.size > 4000000) throw new Error("El PDF es muy pesado (máximo 4 MB).");
            const du = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).replace(/^data:[^;]*;/, "data:application/pdf;")); fr.onerror = () => rej(new Error("No se pudo abrir el PDF.")); fr.readAsDataURL(f); });
            setCompPrev(du, f.name);
          } else setCompPrev(await cxCompressImage(f));
        } catch (e) { if (m) { m.className = "msg err"; m.textContent = e.message || "No se pudo preparar el archivo."; } }
      };
      if (el("r_compread")) el("r_compread").onclick = async () => {
        if (!recComprobante) return;
        const m = el("r_compmsg"), btn = el("r_compread");
        btn.disabled = true; const o = btn.textContent; btn.textContent = "Leyendo…"; if (m) { m.className = "msg"; m.textContent = ""; }
        const r = await ocrComprobanteGemini(recComprobante);
        btn.disabled = false; btn.textContent = o;
        if (r.error) { if (m) { m.className = "msg err"; m.textContent = r.error; } return; }
        recCompData = r.data || {}; const d = recCompData;
        if (d.importe && el("r_total") && !el("r_total").value) { const n = parseFloat(String(d.importe).replace(/[^\d.]/g, "")); if (!isNaN(n)) el("r_total").value = n; }
        if (d.banco && el("r_banco") && !el("r_banco").value) el("r_banco").value = d.banco;
        if (d.nroOperacion && el("r_oper") && !el("r_oper").value) el("r_oper").value = d.nroOperacion;
        if (d.depositante && el("r_depo") && !el("r_depo").value) el("r_depo").value = d.depositante;
        // Servicio y detalle según el monto pagado (solo si todavía no los eligieron)
        const sm = recServicioPorMonto(el("r_total") && el("r_total").value);
        if (sm && serv && !serv.value && recElegir(serv, sm[0])) {
          refreshServicio(); recMarcar("r_serv");
          if (recElegir(el("r_det"), sm[1])) recMarcar("r_det");
        }
        // Cliente: se busca al depositante en la Base de Datos; si no está, queda su nombre escrito para buscarlo a mano
        const busca = el("r_clibusca");
        if (d.depositante && busca && !busca.value.trim() && !recCli) {
          const pal = recNormTxt(d.depositante).replace(/[^A-Z0-9 ]/g, " ").split(/\s+/).filter(x => x.length > 1);
          const cands = pal.length ? BD.filter(c => { const n = recNormTxt(bdV(c, "nombre") || bdV(c, "razon")); return n && pal.every(w => n.includes(w)); }) : [];
          const c = cands.length === 1 ? cands[0] : null;
          busca.value = c ? (bdV(c, "codigoId") ? bdV(c, "codigoId") + " · " : "") + (bdV(c, "nombre") || bdV(c, "razon") || "") : d.depositante;
          if (c) { if (busca.oninput) busca.oninput(); recMarcar("r_clibusca"); }
        }
        // Forma de pago: los pagos por QR o transferencia se registran como TRANSFERENCIA
        const fp = /qr|transf|deposit/i.test(String(d.metodo || "")) || d.nroOperacion || d.banco ? "TRANSFERENCIA" : "";
        const selP = el("r_pago");
        if (fp && selP) { let op = [...selP.options].find(o => o.value.toUpperCase().includes(fp)); if (!op) { op = new Option(fp, fp); selP.add(op); } selP.value = op.value; recMarcar("r_pago"); }
        const fISO = String(d.fecha || "").match(/(\d{4})-(\d{2})-(\d{2})/) ? String(d.fecha).slice(0, 10) : (m2 => m2 ? m2[3] + "-" + m2[2].padStart(2, "0") + "-" + m2[1].padStart(2, "0") : "")(String(d.fecha || "").match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/));
        if (fISO && el("r_fpago")) { el("r_fpago").value = fISO; recMarcar("r_fpago"); }
        // Duplicado: el mismo N° de operación ya está registrado
        const dup = d.nroOperacion ? RECEP.find(x => String(x.compNroOperacion || "").replace(/\D/g, "") && String(x.compNroOperacion).replace(/\D/g, "") === String(d.nroOperacion).replace(/\D/g, "")) : null;
        const faltan = recFaltantes();
        if (m) { m.className = dup ? "msg err" : "msg ok"; m.innerHTML = (dup ? `⚠ <b>Este comprobante ya se registró</b> en la recepción N° ${escape(String(dup.nroRecepcion || ""))} (${escape(dup.clienteNombre || "")}). ` : "✓ Datos extraídos. ") + (faltan.length ? `Falta llenar (en rojo): <b>${faltan.map(escape).join(", ")}</b>.` : "Revísalos antes de registrar.") + (d.destino && !/contax/i.test(d.destino) ? " ⚠ El destino no parece CONTAX." : ""); }
      };
      // Pegar imagen con Ctrl+V
      recPasteHandler = (ev) => {
        if (recSubtab !== "form") return;
        const items = (ev.clipboardData && ev.clipboardData.items) || [];
        for (const it of items) { if (it.type && it.type.indexOf("image") === 0) { const f = it.getAsFile(); if (f) { cxCompressImage(f).then(setCompPrev).catch(() => {}); ev.preventDefault(); break; } } }
      };
      document.addEventListener("paste", recPasteHandler);
      if (el("r_save")) el("r_save").onclick = registrarRecepcion;
      // Al escribir en un campo marcado en rojo, se quita la marca
      ["r_nombre", "r_nit", "r_serv", "r_det", "r_total", "r_pago", "r_at", "r_correo"].forEach(id => { const x = el(id); if (x) x.addEventListener(x.tagName === "SELECT" ? "change" : "input", () => { if (x.value.trim()) x.classList.remove("r-falta"); }); });
      if (el("r_newcli")) el("r_newcli").onclick = recNuevoCliente;
      if (recFlash && el("r_msg")) {
        el("r_msg").className = "msg ok"; el("r_msg").innerHTML = escape(recFlash) + (recLastRec ? ` <button class="btn sec" id="r_vercomp" style="border:1px solid var(--line);margin-left:8px;padding:3px 10px">👁 Ver comprobante</button>` : "");
        recFlash = "";
        if (el("r_vercomp")) el("r_vercomp").onclick = () => verComprobante(recLastRec);
      }
    }
    if (recSubtab === "ref" && el("r_pane_ref")) paRefEnlazar(el("r_pane_ref"));
    if (recSubtab === "list") {
      // El repintado es asíncrono (espera la config): el foco se devuelve DESPUÉS de dibujar, y se espera a que deje de teclear
      const bq = el("r_buscar");
      if (bq && recFocoBuscar) { recFocoBuscar = false; bq.focus(); const n = bq.value.length; bq.setSelectionRange(n, n); }
      if (bq) bq.oninput = () => { recListFilter = bq.value; clearTimeout(recBuscarT); recBuscarT = setTimeout(() => { recFocoBuscar = true; paintRecepcion(); }, 300); };
      el("v-recepcion").querySelectorAll("th[data-ord]").forEach(th => th.onclick = () => {
        const k = th.dataset.ord;
        if (recListSort === k) recListDir = -recListDir; else { recListSort = k; recListDir = (k === "cliente" || k === "servicio" || k === "atencion" || k === "pago") ? 1 : -1; }
        paintRecepcion();
      });
      const fj = el("r_fijar"); if (fj) fj.onchange = () => { recFijar = Number(fj.value) || 0; try { localStorage.setItem("rec-fijar", String(recFijar)); } catch (e) {} tablaFijarCols(el("r_tabla"), recFijar); };
      if (el("r_full")) el("r_full").onclick = () => recSetFull(!recFull);
      requestAnimationFrame(() => tablaFijarCols(el("r_tabla"), recFijar));
      const gs = el("r_gestion"); if (gs) gs.onchange = () => { recGestion = gs.value; recLoadedGestion = null; paintRecepcion(); };
      if (el("r_reload")) el("r_reload").onclick = () => { recLoadedGestion = null; paintRecepcion(); };
      if (el("r_export")) el("r_export").onclick = recExport;
      el("v-recepcion").querySelectorAll("[data-ver]").forEach(b => b.onclick = () => openRecepDetalle(RECEP.find(x => x.id === b.dataset.ver)));
      el("v-recepcion").querySelectorAll("[data-recibo]").forEach(b => b.onclick = () => enviarReciboDe(RECEP.find(x => x.id === b.dataset.recibo)));
      el("v-recepcion").querySelectorAll("[data-editr]").forEach(b => b.onclick = () => corregirPeriodoRec(RECEP.find(x => x.id === b.dataset.editr)));
      el("v-recepcion").querySelectorAll("[data-delr]").forEach(b => b.onclick = () => delRecepcion(RECEP.find(x => x.id === b.dataset.delr)));
    }
  });
}
// Nuevo cliente desde Recepción: lo crea en la Base de Datos con lo mínimo (nombre) y deja una Tarea
// pendiente en Calendario para completar sus datos. Así se puede recepcionar al momento.
function recNuevoCliente() {
  const bg = document.createElement("div");
  bg.style = "position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:120;display:flex;align-items:center;justify-content:center;padding:20px";
  const pre = (el("r_clibusca") && el("r_clibusca").value.trim()) || "";
  bg.innerHTML = `<div style="background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:24px;width:480px;max-width:96vw;max-height:92vh;overflow:auto">
    <h3 style="margin:0 0 4px">Nuevo cliente</h3>
    <p class="note" style="margin:0 0 14px">Basta con el nombre completo para recepcionarlo ahora. Se agrega a la Base de Datos y se crea una <b>Tarea pendiente</b> en Calendario para completar el resto de sus datos.</p>
    <div class="field"><label>Nombre completo / Razón social *</label><input id="nc_nombre" value="${escape(pre.indexOf(" · ") >= 0 ? "" : pre)}" placeholder="Ej. JUAN PEREZ LOPEZ"></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
      <div class="field"><label>NIT (opcional)</label><input id="nc_nit" inputmode="numeric"></div>
      <div class="field"><label>Celular (opcional)</label><input id="nc_cel" inputmode="tel"></div>
    </div>
    <div class="field"><label>C.I. (opcional)</label><input id="nc_ci"></div>
    <div class="field"><label>Correo (opcional · es su usuario del Portal del Cliente)</label><input id="nc_correo" type="email"></div>
    <div class="field"><label>Nota para la tarea (opcional)</label><textarea id="nc_nota" style="min-height:60px" placeholder="Ej. Trae su carnet el lunes"></textarea></div>
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px">
      <button class="btn sec" id="nc_cancel" style="border:1px solid var(--line)">Cancelar</button>
      <button class="btn" id="nc_save">Crear y usar en la recepción</button>
    </div><div class="msg" id="nc_msg"></div></div>`;
  document.body.appendChild(bg);
  const close = () => bg.remove();
  bg.onclick = ev => { if (ev.target === bg) close(); };
  bg.querySelector("#nc_cancel").onclick = close;
  setTimeout(() => { const i = bg.querySelector("#nc_nombre"); if (i) i.focus(); }, 50);
  bg.querySelector("#nc_save").onclick = async () => {
    const v = id => bg.querySelector(id).value.trim();
    const nombre = v("#nc_nombre").toUpperCase(), ciN = v("#nc_ci"), nit = v("#nc_nit"), cel = v("#nc_cel"), correo = v("#nc_correo"), nota = v("#nc_nota");
    const m = bg.querySelector("#nc_msg");
    if (nombre.length < 3) { m.className = "msg err"; m.textContent = "Escribe el nombre completo del cliente."; return; }
    const repe = BD.find(x => (nit && bdV(x, "nit") === nit) || (bdV(x, "nombre") || bdV(x, "razon")).toUpperCase() === nombre);
    if (repe && !confirm("Ya existe en la Base de Datos un cliente con ese " + (nit && bdV(repe, "nit") === nit ? "NIT" : "nombre") + ": " + (bdV(repe, "nombre") || bdV(repe, "razon")) + ".\n\n¿Crear otro de todas formas?")) return;
    const btn = bg.querySelector("#nc_save"); btn.disabled = true; btn.textContent = "Creando…";
    const H = k => (bdKey2Header && bdKey2Header[k]) || BD_KEY2LBL[k];
    const fila = {};
    fila[H("nombre")] = nombre; if (nit) fila[H("nit")] = nit; if (ciN) fila[H("ci")] = ciN; if (cel) fila[H("celular")] = cel; if (correo) fila[H("correo")] = correo;
    fila[H("estado")] = "ACTIVO";
    const codigo = bdNextCodigo(); fila[H("codigoId")] = codigo;
    fila["_altaISO"] = new Date().toISOString(); fila["_altaDesde"] = "recepcion"; fila["_datosIncompletos"] = true;
    fila["_creadoPor"] = (ME && (ME.name || ME.email)) || "";
    const docid = "nuevo_" + Date.now();
    const ok = await bdSave({}, "", fila, docid);
    if (!ok) { btn.disabled = false; btn.textContent = "Crear y usar en la recepción"; m.className = "msg err"; m.textContent = "No se pudo guardar en la Base de Datos."; return; }
    const cli = Object.assign({ _docid: docid }, fila);
    if (!BD.find(x => x._docid === docid)) BD.unshift(cli);
    bdLog({ accion: "alta", nombre, estadoNuevo: "ACTIVO", detalle: "Creado desde Recepción (datos por completar)" });
    // Tarea pendiente para completar los datos
    const falta = [nit ? "" : "NIT", "Tipo de contribuyente", "Actividad / rubro", "Fecha de apertura del NIT", cel ? "" : "Celular", correo ? "" : "Correo"].filter(Boolean);
    try {
      await setDoc(doc(collection(db, "eventos")), {
        titulo: "Completar datos del nuevo cliente: " + nombre, fechaISO: todayISO(), hora: "", tipo: "tarea", cliente: nombre, clienteNit: nit, clienteBdId: docid,
        nota: "Cliente creado desde Recepción. Falta: " + falta.join(", ") + "." + (nota ? " Nota: " + nota : ""),
        origen: "recepcion", bdDocid: docid, done: false,
        createdByUid: (ME && ME.uid) || "", createdByNombre: (ME && (ME.name || ME.email)) || "", createdAt: serverTimestamp(), updatedAt: serverTimestamp()
      });
      evLoaded = false;
    } catch (e) {}
    close();
    recCli = cli;
    recFill("r_clibusca", nombre); recFill("r_nombre", nombre); recFill("r_nit", nit); recFill("r_ult", nit ? nitUltimo(nit) : "");
    recFill("r_cel", cel); recFill("r_correo", correo); recFill("r_idcli", codigo); recFill("r_rubro", "");
    recPintarEstado();
    const rm = el("r_msg"); if (rm) { rm.className = "msg ok"; rm.textContent = "Cliente nuevo creado con el Código de ID " + codigo + " y listo para recepcionar. Se creó una tarea en Calendario > Tareas pendientes para completar sus datos."; }
  };
}
// v154 · Al registrar una recepción con el cliente escrito a mano: si ya está en la Base de Datos (mismo NIT o mismo nombre)
// se une a esa ficha y se completan los datos vacíos; si no, se crea la ficha ACTIVO con los datos de la recepción
// (nombre, NIT, celular, correo y rubro) y una Tarea pendiente para completar el resto. Después se edita en Base de Datos.
async function recAsegurarFicha() {
  const H = k => (bdKey2Header && bdKey2Header[k]) || BD_KEY2LBL[k];
  const v = id => (el(id) ? el(id).value.trim() : "");
  const nombre = v("r_nombre").toUpperCase(), nit = v("r_nit"), cel = v("r_cel"), correo = v("r_correo"), rubro = v("r_rubro");
  if (nombre.length < 3) return null;
  if (!bdLoaded || !BD.length) await new Promise(res => bdEnsureLoaded(() => res()));
  const nitD = fiNit(nit), nomN = recNormTxt(nombre).replace(/\s+/g, " ");
  const c = (nitD.length >= 5 && BD.find(x => fiNit(bdV(x, "nit")) === nitD)) ||
    BD.find(x => [bdV(x, "nombre"), bdV(x, "razon")].some(n => n && recNormTxt(n).replace(/\s+/g, " ").trim() === nomN));
  // v168 · Tipo de suscriptor según lo que paga: facturación de Bs 20 → de facturación; lo demás → de declaración
  const susc = recCategoria(v("r_serv"), v("r_det")) === "facturacion" && bdMoney(v("r_total")) <= 20 ? SUSC_FACT : SUSC_DECL;
  const aporte = { nombre, razon: nombre, nit, celular: cel, correo, brinda: rubro, suscriptor: susc };
  if (c) {
    const vacios = Object.keys(aporte).filter(k => aporte[k] && !bdV(c, k) && k !== "nombre" && k !== "razon");
    if (vacios.length) { const fila = {}; vacios.forEach(k => fila[H(k)] = aporte[k]); if (await bdSave({}, "", fila, c._docid)) vacios.forEach(k => c[H(k)] = aporte[k]); }
    recCli = c; recFill("r_idcli", bdV(c, "codigoId"));
    return { tipo: "unido", codigo: bdV(c, "codigoId") };
  }
  const fila = {};
  Object.keys(aporte).forEach(k => { if (aporte[k]) fila[H(k)] = aporte[k]; });
  fila[H("estado")] = "ACTIVO";
  const codigo = bdNextCodigo(); fila[H("codigoId")] = codigo;
  fila._altaISO = new Date().toISOString(); fila._altaDesde = "recepcion"; fila._datosIncompletos = true;
  fila._creadoPor = (ME && (ME.name || ME.email)) || "";
  const docid = "nuevo_" + Date.now();
  if (!(await bdSave({}, "", fila, docid))) throw new Error("no se pudo guardar");
  const cli = Object.assign({ _docid: docid }, fila);
  if (!BD.find(x => x._docid === docid)) BD.unshift(cli);
  bdLog({ accion: "alta", nombre, estadoNuevo: "ACTIVO", detalle: "Creado al registrar una recepción (datos por completar)" });
  const falta = [nit ? "" : "NIT", "C.I.", "Tipo de contribuyente", "Actividad / rubro", "Fecha de apertura del NIT", cel ? "" : "Celular", correo ? "" : "Correo"].filter(Boolean);
  try {
    await setDoc(doc(collection(db, "eventos")), {
      titulo: "Completar datos del nuevo cliente: " + nombre, fechaISO: todayISO(), hora: "", tipo: "tarea", cliente: nombre, clienteNit: nit, clienteBdId: docid,
      nota: "Cliente creado al registrar una recepción. Falta: " + falta.join(", ") + ".", origen: "recepcion", bdDocid: docid, done: false,
      createdByUid: (ME && ME.uid) || "", createdByNombre: (ME && (ME.name || ME.email)) || "", createdAt: serverTimestamp(), updatedAt: serverTimestamp()
    });
    evLoaded = false;
  } catch (e) {}
  recCli = cli; recFill("r_idcli", codigo);
  return { tipo: "creado", codigo };
}
// Si el cliente de la BD está dado de baja, lo pone ACTIVO (y lo registra en Movimientos)
async function recReactivarSiInactivo(cli) {
  if (!cli || !cli._docid) return false;
  const est = bdV(cli, "estado");
  if (!est || !esBaja(est)) return false;
  const hdr = (bdKey2Header && bdKey2Header["estado"]) || BD_KEY2LBL["estado"];
  const itemByHeader = {}; itemByHeader[hdr] = "ACTIVO";
  const ok = await bdSave({}, bdV(cli, "codigoId"), itemByHeader, cli._docid);
  if (ok) {
    try { cli[hdr] = "ACTIVO"; } catch (e) {}
    bdLoaded = false;
    bdLog({ accion: "cambio_estado", nombre: bdV(cli, "nombre") || bdV(cli, "razon"), estadoAnterior: est, estadoNuevo: "ACTIVO" });
    return true;
  }
  return false;
}
// Ventana: el cliente está inactivo → ¿activar y registrar, registrar sin activar o volver?
function recPreguntarActivar(cli) {
  return new Promise(res => {
    const bg = document.createElement("div");
    bg.style = "position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:120;display:flex;align-items:center;justify-content:center;padding:20px";
    bg.innerHTML = `<div style="background:var(--panel);border:2px solid var(--danger);border-radius:14px;padding:24px;width:470px;max-width:96vw">
      <h3 style="margin:0 0 8px;color:var(--danger)">⚠ El cliente no está ACTIVO</h3>
      <p style="margin:0 0 6px"><b>${escape(bdV(cli, "nombre") || bdV(cli, "razon"))}</b> figura como <b style="color:var(--danger)">${escape(bdV(cli, "estado"))}</b> en la Base de Datos.</p>
      <p class="note" style="margin:0 0 16px">Si no lo activas, <b>no aparecerá en Facturación</b> ni en los controles de clientes activos. ¿Estás seguro de registrar sin activarlo?</p>
      <div style="display:flex;flex-direction:column;gap:8px">
        <button class="btn" data-r="activar" style="background:#2E7D5B;border-color:#2E7D5B;color:#fff">✓ Activar y registrar</button>
        <button class="btn sec" data-r="sin" style="border:1px solid var(--line)">Registrar sin activar</button>
        <button class="mini" data-r="cancelar">Volver al formulario</button>
      </div></div>`;
    document.body.appendChild(bg);
    bg.querySelectorAll("[data-r]").forEach(b => b.onclick = () => { bg.remove(); res(b.dataset.r); });
  });
}
// Pinta el estado del cliente seleccionado en el formulario, con botón para reactivar
// ---- v133: Atención con el usuario del panel, mes sugerido según la última recepción y pago CUMPLEAÑOS ----
const REC_PAGO_CUMPLE = "CUMPLEAÑOS";
let recPerManual = false;
// Atención: se elige sola la opción del usuario que está en el panel (se puede cambiar)
function recAtencionYo() {
  const sel = el("r_at"), nota = el("r_atnota"); if (!sel || sel.value) return;
  const yo = recNormTxt(String((ME && (ME.name || ME.email)) || "").split(/[\s@]/)[0]).replace(/[^A-Z]/g, "");
  if (!yo) return;
  const op = [...sel.options].find(o => { const v = recNormTxt(o.value).replace(/[^A-Z]/g, ""); return v && (v === yo || v.startsWith(yo) || yo.startsWith(v)); });
  if (op) { sel.value = op.value; if (nota) nota.textContent = "Se puso tu usuario. Cámbialo si atendió otra persona."; }
}
// Mes a declarar / facturar sugerido como en la pasarela: el siguiente a su última recepción de ese servicio
function recPerAMano() { recPerManual = true; const b = el("r_persug"); if (b && b.dataset.sug) b.innerHTML = `<span style="color:var(--muted)">✎ Cambiaste el mes a mano (el sistema sugería ${escape(b.dataset.sug)}).</span>`; }
async function recSugerirPeriodo() {
  const box = el("r_persug"), ms = el("r_permes"), an = el("r_peranio"), tp = el("r_pertipo");
  if (!box || !ms || !an || !tp || tp.value !== "mes") return;
  box.innerHTML = ""; box.dataset.sug = "";
  const cat = recCategoria(el("r_serv") ? el("r_serv").value : "", "");
  if ((cat !== "declaracion" && cat !== "facturacion") || !recCli) return;
  const cli = recCli, nit = fiNit(bdV(recCli, "nit")), nomCat = cat === "declaracion" ? "declaración" : "facturación";
  const caja = (html, color) => `<div style="border:1px dashed ${color};border-radius:8px;padding:6px 9px;background:var(--panel2)">${html}</div>`;
  if (!nit) { box.innerHTML = caja("💡 El cliente no tiene NIT en la BD: no se puede buscar su última " + nomCat + ". Revisa el mes antes de guardar.", "var(--line)"); return; }
  box.innerHTML = `<span style="color:var(--muted)">Buscando su última ${nomCat}…</span>`;
  let todos = [];
  try { todos = await recSync(); } catch (e) { box.innerHTML = ""; return; }
  if (recCli !== cli || recCategoria(el("r_serv").value, "") !== cat || !el("r_permes")) return;
  const ks = (todos || []).filter(r => fiNit(r.nit) === nit && recCatDe(r) === cat && !r.eliminado && !(r.pasarela && r.pasarela.estado === "rechazado"))
    .map(recPeriodoKey).filter(k => /^\d{4}-\d{2}$/.test(k)).sort();
  if (!ks.length) { box.innerHTML = caja("💡 <b>Cliente nuevo</b>: no tiene " + nomCat + " registrada. Se dejó el mes por defecto; revísalo antes de guardar.", "var(--line)"); return; }
  const hoy = new Date(), hoyIdx = hoy.getFullYear() * 12 + hoy.getMonth();
  const ult = ks[ks.length - 1], ultIdx = Number(ult.slice(0, 4)) * 12 + Number(ult.slice(5)) - 1;
  const txt = i => REC_MESES_CAP[i % 12] + " " + Math.floor(i / 12);
  let sug = ultIdx + 1, extra = "";
  if (cat === "facturacion" && sug < hoyIdx) { sug = hoyIdx; extra = " Estaba atrasado: como en la pasarela, se cobra solo el mes en curso."; }
  const toca = cat === "declaracion" ? hoyIdx - 1 : hoyIdx;
  if (sug > toca) extra = " ⚠ Ya está al día: este mes sería <b>por adelantado</b>.";
  else if (sug < toca) extra = " ⚠ Tiene <b>" + (toca - sug + 1) + " meses</b> pendientes (de " + txt(sug) + " a " + txt(toca) + "). Si paga varios, registra una recepción por mes.";
  if (!recPerManual) {
    ms.value = String(sug % 12);
    if (![...an.options].some(o => o.value === String(Math.floor(sug / 12)))) an.add(new Option(String(Math.floor(sug / 12)), String(Math.floor(sug / 12))));
    an.value = String(Math.floor(sug / 12));
    recAutoTotal();
  }
  box.dataset.sug = txt(sug);
  box.innerHTML = caja("💡 <b>Sugerencia del sistema:</b> " + txt(sug) + ", según la última " + nomCat + " registrada (" + txt(ultIdx) + ")." + extra + " Revísalo antes de guardar.", "var(--accent)") +
    (recPerManual ? `<div style="color:var(--muted);margin-top:3px">✎ Dejé el mes que elegiste a mano.</div>` : "");
}
// Forma de pago CUMPLEAÑOS (mes de cumpleaños sin cobro, como en la pasarela): total 0
function recPagoCumple() {
  const sel = el("r_pago"), t = el("r_total"); if (!sel || !t) return;
  if (sel.value === REC_PAGO_CUMPLE) { t.value = 0; t.dataset.auto = ""; t.dataset.cumple = "1"; }
  else if (t.dataset.cumple === "1") { t.dataset.cumple = ""; t.value = ""; t.dataset.auto = ""; recAutoTotal(); }
}
function recPintarEstado() {
  const box = el("r_estado_box"); if (!box) return;
  if (!recCli) { box.innerHTML = ""; return; }
  const info = bdEstadoInfo(recCli);
  const est = info.raw || "—";
  const cls = info.cls === "ok" ? "ok" : (info.cls === "danger" ? "danger" : "off");
  const baja = esBaja(est);
  box.innerHTML = baja
    ? `<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:13px;background:rgba(180,69,60,.10);border:1.5px solid var(--danger);border-radius:10px;padding:9px 12px">
        <span style="color:var(--danger);font-weight:700">⚠ Cliente: ${escape(est)}</span>
        <span style="color:var(--danger);font-size:12px;flex:1;min-width:180px">Si vuelve a trabajar con nosotros, actívalo para que aparezca en Facturación y en los controles.</span>
        <button type="button" class="btn" id="r_setactivo" style="background:#2E7D5B;border-color:#2E7D5B;color:#fff;padding:7px 14px;font-size:13px" title="Cambiar a ACTIVO en la Base de Datos">✓ Marcar ACTIVO</button></div>`
    : `<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:13px">
    <span style="color:var(--muted)">Estado:</span> <span class="badge ${cls}">${escape(est)}</span></div>`;
  box.innerHTML += `<div id="r_antig" style="margin-top:6px"></div>`;
  const cliAnt = recCli, nitAnt = fiNit(bdV(recCli, "nit"));
  if (nitAnt) recSync().then(todos => { const a = el("r_antig"); if (a && recCli === cliAnt) a.innerHTML = antigHTML(antigCalc((todos || []).filter(r => fiNit(r.nit) === nitAnt))); }).catch(() => {});
  if (el("r_setactivo")) el("r_setactivo").onclick = async () => {
    const b = el("r_setactivo"); b.disabled = true; b.textContent = "…";
    const ok = await recReactivarSiInactivo(recCli);
    if (ok) recPintarEstado(); else { b.disabled = false; b.textContent = "✓ Marcar ACTIVO"; }
  };
}
// Campos que el equipo debe llenar a mano: los vacíos se marcan en rojo
const REC_OBLIG = [["r_nombre", "cliente"], ["r_nit", "NIT"], ["r_serv", "servicio"], ["r_det", "detalle"], ["r_total", "total"], ["r_pago", "forma de pago"], ["r_at", "atención"]];
function recFaltantes() {
  if (!document.getElementById("r_falta_css")) { const st = document.createElement("style"); st.id = "r_falta_css"; st.textContent = ".r-falta{border-color:var(--danger)!important;box-shadow:0 0 0 2px rgba(180,69,60,.25)!important}.r-ia{border-color:var(--ok)!important}"; document.head.appendChild(st); }
  const f = [];
  REC_OBLIG.forEach(([id, n]) => { const x = el(id); if (!x) return; const vacio = !String(x.value || "").trim(); x.classList.toggle("r-falta", vacio); if (vacio) f.push(n); });
  return f;
}
function recMarcar(id) { const x = el(id); if (x) { x.classList.remove("r-falta"); x.classList.add("r-ia"); } }
let recGuardando = false;
async function registrarRecepcion() {
  // Candado: si tocan «Registrar» dos veces, la segunda no hace nada mientras se guarda la primera
  if (recGuardando) return;
  recGuardando = true;
  try { await registrarRecepcion1(); } finally { recGuardando = false; }
}
async function registrarRecepcion1() {
  const msg = el("r_msg");
  const nombre = el("r_nombre").value.trim();
  const total = parseFloat(el("r_total").value);
  const servicio = el("r_serv").value;
  if (!nombre) { msg.className = "msg err"; msg.textContent = "Elige o escribe el cliente."; return; }
  if (isNaN(total) || total < 0) { msg.className = "msg err"; msg.textContent = "Pon un total válido."; return; }
  // Misma recepción registrada hace poco (mismo NIT, servicio, detalle e importe en los últimos 10 minutos) o mismo N° de operación
  const nitN = el("r_nit").value.replace(/\D/g, ""), opN = el("r_oper").value.replace(/\D/g, ""), hace = Date.now() - 600000;
  const dup = RECEP.find(x => (opN && String(x.compNroOperacion || "").replace(/\D/g, "") === opN) ||
    (nitN && String(x.nit || "").replace(/\D/g, "") === nitN && x.servicio === servicio && x.detalleServicio === el("r_det").value && Number(x.importe) === total && Date.parse(x.fechaISO || "") > hace));
  if (dup && !confirm(`Parece repetida: ya existe la recepción N° ${dup.nroRecepcion} de ${dup.clienteNombre} por Bs ${dup.importe}${opN && String(dup.compNroOperacion || "").replace(/\D/g, "") === opN ? " con el mismo N° de operación" : ""}.\n\n¿Registrar otra igual de todas formas?`)) return;
  // v154 · Cliente escrito a mano (sin elegirlo de la Base de Datos): se busca por NIT o nombre; si no está, se le crea la ficha
  let fichaNueva = null;
  if (!recCli || !recCli._docid) {
    try { fichaNueva = await recAsegurarFicha(); }
    catch (e) { if (!confirm("No se pudo crear la ficha del cliente en la Base de Datos (" + (e.message || e) + ").\n\n¿Registrar la recepción igual? Luego créala a mano en Base de Datos.")) return; }
  }
  // Cliente dado de baja: preguntar antes de registrar
  let activarAlRegistrar = false;
  if (recCli && esBaja(bdV(recCli, "estado"))) {
    const resp = await recPreguntarActivar(recCli);
    if (resp === "cancelar") return;
    activarAlRegistrar = resp === "activar";
  }
  // Mes de cumpleaños sin cobro: una vez al año por NIT (igual que en la pasarela)
  const esCumple = el("r_pago").value === REC_PAGO_CUMPLE;
  const cumpleAnio = esCumple ? (Number(recLeerPeriodo().anio) || new Date().getFullYear()) : 0;
  if (esCumple) {
    if (total > 0 && !confirm("La forma de pago es CUMPLEAÑOS (sin cobro) pero el total es Bs " + total + ".\n\n¿Registrarlo así?")) return;
    const ya = (await recSync().catch(() => [])).find(x => !x.eliminado && Number(x.cumpleAnio) === cumpleAnio && nitN && fiNit(x.nit) === nitN);
    if (ya && !confirm(`Este cliente ya usó el mes de cumpleaños sin cobro en ${cumpleAnio} (recepción N° ${ya.nroRecepcion || ""}, ${ya.mesRecepcion || ""}).\n\n¿Registrarlo igual?`)) return;
  }
  const btn = el("r_save"); btn.disabled = true; btn.textContent = "Registrando…";
  try {
    const nroRec = await recNextNum("nextRecep", 7048);
    const nroCom = await recNextNum("nextRecibo", 7784);
    const now = new Date();
    const detalle = el("r_det").value;
    const per = recLeerPeriodo();
    const fpago = el("r_fpago").value || "";
    // Mes de pago legible, derivado de la fecha de pago real
    let mesPagoTxt = "";
    if (fpago) { const dp = new Date(fpago + "T00:00:00"); if (!isNaN(dp)) mesPagoTxt = REC_MESES_CAP[dp.getMonth()] + " " + dp.getFullYear(); }
    const tipoPago = el("r_pago").value;
    const rec = {
      nroRecepcion: nroRec, nroComprobante: nroCom,
      fechaISO: now.toISOString(), fecha: el("r_fecha").value.trim(), hora: el("r_hora").value.trim(), dia: recDiaSemana(now),
      clienteId: el("r_idcli").value.trim(), clienteNombre: nombre, nit: el("r_nit").value.trim(), ultimoDigitoNit: el("r_ult").value.trim(),
      clienteCelular: el("r_cel").value.trim(), clienteCorreo: el("r_correo").value.trim(),
      tipoContribuyente: recCli ? bdV(recCli, "tipo") : "", rubro: el("r_rubro").value.trim(),
      actividad: recCli ? bdV(recCli, "actP") : "", aperturaNit: recCli ? bdV(recCli, "fechaNit") : "", matriculaComercio: recCli ? bdV(recCli, "estMat") : "",
      servicio: servicio, servicioNombre: servicio, detalleServicio: detalle,
      mesRecepcion: per.texto, periodoTipo: per.tipo, periodoMes: per.mes, periodoAnio: per.anio,
      anio: per.anio || "", mesPago: mesPagoTxt,
      fechaPago: fpago,
      importe: total, tipoPago: tipoPago, atencion: el("r_at").value, comentarios: el("r_com").value.trim(),
      compBanco: el("r_banco").value.trim(), compNroOperacion: el("r_oper").value.trim(), compDepositante: el("r_depo").value.trim(),
      tipo: recTipoDe(servicio, detalle), estado: "pendiente", estadoDeuda: (tipoPago === "DEUDOR" ? "con_deuda" : "sin_deuda"),
      reciboNro: String(nroCom), reciboEnviado: false,
      registradoPorUid: (ME && ME.uid) || "", registradoPorNombre: (ME && (ME.name || ME.email)) || "", createdAt: serverTimestamp()
    };
    if (REC_REF && REC_REF.normal && recCategoria(servicio, detalle) === "declaracion" && tipoPago !== "DEUDOR") {
      rec.referidoCodigo = REC_REF.codigo; rec.referidoPor = REC_REF.nombreRef || ""; rec.referidoPrecioNormal = REC_REF.normal;
      rec.comentarios = (rec.comentarios ? rec.comentarios + " · " : "") + (REC_REF.pct || 50) + " % de descuento con el código " + REC_REF.codigo + " (" + (REC_REF.nombreRef || "") + ")";
    }
    if (esCumple) { rec.cumple = true; rec.cumpleAnio = cumpleAnio; rec.cumpleManual = true; rec.estadoDeuda = "sin_deuda"; }
    rec._upd = Date.now();
    const ref = doc(collection(db, "recepciones")); await setDoc(ref, rec); rec.id = ref.id; rcPoner(ref.id, rec); LT_DATA = null;
    eeffContar(rec, 1);
    bdSuscActualizar(rec);
    let enviado = false;
    if (rec.clienteCorreo) {
      enviado = await postRecibo(rec);
      if (enviado) { try { await setDoc(doc(db, "recepciones", ref.id), { reciboEnviado: true, _upd: Date.now() }, { merge: true }); } catch (e) {} rec.reciboEnviado = true; }
    }
    // Solo se reactiva si el usuario lo eligió en la pregunta
    // Con código: se espera (sale en el mensaje). Sin código: se revisa en segundo plano si era el 2.º mes de un referido.
    let notaRef = "";
    if (rec.referidoCodigo) notaRef = await recRefDespues(rec);
    else recRefDespues(rec).then(n => { if (n) setTimeout(() => cxPopupOk("Premio por referido", rec.clienteNombre || "", n.trim(), false), 4500); });
    REC_REF = null; recRefClave = ""; recRefNota = "";
    let reactivado = false;
    if (activarAlRegistrar) { try { reactivado = await recReactivarSiInactivo(recCli); } catch (e) {} }
    // Inserción inmediata en la lista (no dependemos de releer todo)
    RECEP.unshift(Object.assign({}, rec));
    recFlash = (reactivado ? `✓ Cliente reactivado a ACTIVO. ` : "") + (fichaNueva && fichaNueva.tipo === "creado" ? `✓ Cliente nuevo creado en la Base de Datos (Código de ID ${fichaNueva.codigo}; se creó una tarea para completar sus datos). ` : fichaNueva && fichaNueva.tipo === "unido" ? `✓ Unido a su ficha de la Base de Datos (Código de ID ${fichaNueva.codigo}). ` : "") + `✓ Recepción N° ${nroRec} registrada` + (rec.clienteCorreo ? (enviado ? " y Orden enviada al correo." : " (no se pudo enviar el PDF; revisa la URL de recibos en Configuración).") : " (el cliente no tiene correo: no se envió PDF).") + ` — míralo en la pestaña "Lista".` + notaRef;
    recLastRec = rec;
    if (TG_COBRO_USO) { const idc = TG_COBRO_USO; TG_COBRO_USO = null; tgCobroLlamar({ op: "registrado", id: idc, nroRecepcion: String(nroRec) }).catch(() => {}); }
    recCli = null; recComprobante = null; recCompData = null;
    paintRecepcion();
    cxPopupOk("¡Registrado!", `Recepción N° ${nroRec}` + (rec.clienteNombre ? ` · ${rec.clienteNombre}` : ""),
      rec.clienteCorreo ? (enviado ? "Orden enviada al correo del cliente." : "⚠️ No se pudo enviar la Orden al correo.") : "El cliente no tiene correo: no se envió la Orden.", !rec.clienteCorreo || !enviado);
  } catch (e) { btn.disabled = false; btn.textContent = "Registrar recepción"; msg.className = "msg err"; msg.textContent = "Error: " + (e.code || e.message); }
}
// Aviso grande al centro de la pantalla (se cierra solo a los 4 s, con clic o con Esc)
function cxPopupOk(titulo, linea, nota, alerta) {
  const bg = document.createElement("div");
  bg.style = "position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:200;display:flex;align-items:center;justify-content:center;padding:20px";
  bg.innerHTML = `<div style="background:var(--panel);border:1px solid var(--line);border-radius:18px;padding:28px 34px;min-width:280px;max-width:92vw;text-align:center;box-shadow:0 18px 50px rgba(0,0,0,.35)">
    <div style="width:68px;height:68px;border-radius:50%;background:#2E7D5B;color:#fff;font-size:40px;line-height:68px;margin:0 auto 12px">✓</div>
    <div style="font-size:24px;font-weight:700;margin-bottom:6px">${escape(titulo)}</div>
    <div style="font-size:15px">${escape(linea || "")}</div>
    ${nota ? `<div style="font-size:13px;margin-top:8px;color:${alerta ? "#C77C2E" : "var(--muted)"}">${escape(nota)}</div>` : ""}
    <button class="btn" style="margin-top:16px">Aceptar</button></div>`;
  const cerrar = () => { bg.remove(); document.removeEventListener("keydown", tecla); };
  const tecla = e => { if (e.key === "Escape" || e.key === "Enter") cerrar(); };
  bg.onclick = cerrar; document.addEventListener("keydown", tecla);
  document.body.appendChild(bg); setTimeout(cerrar, alerta ? 7000 : 4000);
}
function openRecepDetalle(r) {
  if (!r) return;
  const bg = document.createElement("div");
  bg.style = "position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:100;display:flex;align-items:center;justify-content:center;padding:20px";
  const row = (l, v) => `<div style="display:flex;gap:10px;padding:3px 0;font-size:13px"><span style="color:var(--muted);flex:0 0 160px">${l}</span><span style="flex:1">${escape(v || "—")}</span></div>`;
  const tieneComp = r.compBanco || r.compNroOperacion || r.compDepositante;
  bg.innerHTML = `<div style="background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:24px;width:640px;max-width:96vw;max-height:92vh;overflow:auto">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><h3 style="margin:0">Recepción N° ${escape(String(r.nroRecepcion || "—"))}</h3><button class="mini" id="rd_x">✕</button></div>
    <div class="fs">Datos de recepción</div>
    ${row("N° Recepción", String(r.nroRecepcion || ""))}${row("N° Comprobante", String(r.nroComprobante || ""))}${row("Día / Fecha / Hora", [r.dia, r.fecha, r.hora].filter(Boolean).join(" · "))}${row("Fecha de pago real", r.fechaPago)}
    <div class="fs" style="margin-top:8px">Cliente</div>
    ${row("Nombre / Razón Social", r.clienteNombre)}${row("NIT", r.nit)}${row("ID Cliente", r.clienteId)}${row("Celular", r.clienteCelular)}${row("Correo", r.clienteCorreo)}${row("Tipo contribuyente", r.tipoContribuyente)}${row("Rubro", r.rubro)}
    <div class="fs" style="margin-top:8px">Servicio</div>
    ${row("Servicio", r.servicio || r.servicioNombre)}${row("Detalle", r.detalleServicio)}${row("Mes a recepcionar", r.mesRecepcion)}${row("Mes de pago", r.mesPago)}${row("Total", money(r.importe))}${row("Forma de pago", r.tipoPago)}${row("Atención", r.atencion)}${row("Comentarios", r.comentarios)}${row("Estado deuda", (r.tipoPago === "DEUDOR" || r.estadoDeuda === "con_deuda") ? "Con deuda" : "Sin deuda")}
    ${tieneComp ? `<div class="fs" style="margin-top:8px">Datos del comprobante</div>${row("Banco", r.compBanco)}${row("N° operación", r.compNroOperacion)}${row("Depositante", r.compDepositante)}` : ''}
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px">
      <button class="btn sec" id="rd_close" style="border:1px solid var(--line)">Cerrar</button>
      <button class="btn sec" id="rd_ver" style="border:1px solid var(--line)">👁 Ver comprobante</button>
      ${puedeCorregirRec() && r.periodoTipo !== "none" ? '<button class="btn sec" id="rd_per" style="border:1px solid var(--line)">✎ Corregir período</button>' : ''}
      ${canEditClientes() ? '<button class="btn" id="rd_recibo">Reenviar recibo</button>' : ''}
    </div>
    ${r.periodoAntes ? `<div class="note" style="margin-top:8px">Período corregido por ${escape(r.periodoPor || "—")} el ${escape(r.periodoAt ? new Date(r.periodoAt).toLocaleString("es-BO") : "—")} (antes: ${escape(r.periodoAntes)}).</div>` : ""}
    </div>`;
  document.body.appendChild(bg);
  const close = () => bg.remove();
  bg.onclick = e => { if (e.target === bg) close(); };
  bg.querySelector("#rd_x").onclick = close; bg.querySelector("#rd_close").onclick = close;
  bg.querySelector("#rd_ver").onclick = () => verComprobante(r);
  const rb = bg.querySelector("#rd_recibo"); if (rb) rb.onclick = () => { enviarReciboDe(r); close(); };
  const rp = bg.querySelector("#rd_per"); if (rp) rp.onclick = () => { close(); corregirPeriodoRec(r); };
}
// Corrige el mes (o la gestión) de una recepción mal elegida en la pasarela: la recepción pasa a la lista correcta
// (declaraciones, trámites, balances o facturación) sin eliminarla ni volver a recepcionar. Queda anotado quién y cuándo.
function corregirPeriodoRec(r) {
  if (!r || !puedeCorregirRec()) return;
  const gestion = r.periodoTipo === "gestion" || (!r.periodoMes && /GESTION/i.test(recNormTxt(r.mesRecepcion)));
  const k = gestion ? "" : recPeriodoKey(r), [ky, km] = k ? k.split("-").map(Number) : [0, 0];
  const anio = gestion ? (recGestionEEFF(r) || new Date().getFullYear()) : (ky || new Date().getFullYear());
  const bg = document.createElement("div");
  bg.style = "position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:101;display:flex;align-items:center;justify-content:center;padding:20px";
  bg.innerHTML = `<div style="background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:24px;width:460px;max-width:96vw">
    <h3 style="margin:0 0 6px">Corregir período · Recepción N° ${escape(String(r.nroRecepcion || "—"))}</h3>
    <p class="note" style="margin:0 0 12px">${escape(r.clienteNombre || "")} · ${escape(r.servicio || r.servicioNombre || "")}${r.detalleServicio ? " · " + escape(r.detalleServicio) : ""}<br>Ahora dice: <b>${escape(r.mesRecepcion || "—")}</b></p>
    <label>${gestion ? "Gestión" : "Mes y año correctos"}</label>
    <div style="display:flex;gap:6px">${gestion ? "" : `<select id="cp_mes" style="flex:1">${recMesOptions(km ? km - 1 : new Date().getMonth())}</select>`}<select id="cp_anio" style="width:${gestion ? "100%" : "90px"}">${recAnioOptions(Number(anio))}</select></div>
    <label style="margin-top:10px">Motivo (opcional)</label><input id="cp_mot" placeholder="Ej. eligió un mes que no le toca declarar">
    <div class="msg" id="cp_msg"></div>
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px"><button class="btn sec" id="cp_x" style="border:1px solid var(--line)">Cancelar</button><button class="btn" id="cp_ok">Guardar corrección</button></div></div>`;
  document.body.appendChild(bg);
  const close = () => bg.remove();
  bg.onclick = e => { if (e.target === bg) close(); };
  bg.querySelector("#cp_x").onclick = close;
  bg.querySelector("#cp_ok").onclick = async () => {
    const a = bg.querySelector("#cp_anio").value, mi = gestion ? NaN : parseInt(bg.querySelector("#cp_mes").value, 10);
    const texto = gestion ? "Gestión " + a : (REC_MESES_CAP[mi] + " " + a);
    if (texto === r.mesRecepcion) { close(); return; }
    const quien = (ME && (ME.name || ME.email)) || "";
    const datos = { mesRecepcion: texto, periodoTipo: gestion ? "gestion" : "mes", periodoMes: gestion ? "" : mi + 1, periodoAnio: a, anio: a,
      periodoAntes: r.mesRecepcion || "—", periodoPor: quien, periodoAt: Date.now(), periodoMotivo: bg.querySelector("#cp_mot").value.trim().slice(0, 200), _upd: Date.now() };
    const b = bg.querySelector("#cp_ok"); b.disabled = true; b.textContent = "Guardando…";
    try {
      const eeff = recValida(r) && recCatDe(r) === "eeff";
      if (eeff) eeffContar(r, -1);   // la fase de balances de la gestión anterior libera su cupo
      await setDoc(doc(db, "recepciones", r.id), datos, { merge: true });
      rcPoner(r.id, datos); Object.assign(r, datos);
      if (eeff) eeffContar(r, 1);
      bdLog({ accion: "corrigio_periodo", nombre: r.clienteNombre || "", estadoAnterior: datos.periodoAntes, estadoNuevo: texto, detalle: "Recepción N° " + (r.nroRecepcion || "") + (datos.periodoMotivo ? " · " + datos.periodoMotivo : "") });
      LT_DATA = null; close(); await recepLoad(); paintRecepcion();
    } catch (e) { b.disabled = false; b.textContent = "Guardar corrección"; const m = bg.querySelector("#cp_msg"); m.className = "msg err"; m.textContent = "No se pudo guardar: " + (e.code || e.message); }
  };
}
function recExport() {
  const H = ["Fecha", "Hora", "N Recepcion", "N Comprobante", "Cliente", "NIT", "ID", "Rubro", "Servicio", "Detalle", "Mes recepcion", "Año", "Mes pago", "Fecha pago", "Total", "Forma pago", "Atencion", "Comentarios", "Banco", "N operacion", "Depositante", "Estado deuda", "Correo", "Celular", "Registrado por"];
  const rws = RECEP.map(r => [r.fecha || fmtFecha(r.fechaISO), r.hora || "", r.nroRecepcion || "", r.nroComprobante || "", r.clienteNombre || "", r.nit || "", r.clienteId || "", r.rubro || "", r.servicio || r.servicioNombre || "", r.detalleServicio || "", r.mesRecepcion || "", r.anio || "", r.mesPago || "", r.fechaPago || "", (Number(r.importe) || 0), r.tipoPago || "", r.atencion || "", r.comentarios || "", r.compBanco || "", r.compNroOperacion || "", r.compDepositante || "", ((r.tipoPago === "DEUDOR" || r.estadoDeuda === "con_deuda") ? "Con deuda" : "Sin deuda"), r.clienteCorreo || "", r.clienteCelular || "", r.registradoPorNombre || ""]);
  downloadCSV("CONTAX-Recepcion-" + hoyISO() + ".csv", H, rws);
}

async function enviarReciboDe(rec) {
  if (!rec) return;
  if (!rec.clienteCorreo) { alert("Esta recepción no tiene correo del cliente."); return; }
  const ok = await postRecibo(rec);
  if (ok) { try { await setDoc(doc(db, "recepciones", rec.id), { reciboEnviado: true, _upd: Date.now() }, { merge: true }); rcPoner(rec.id, { reciboEnviado: true }); } catch (e) {} await recepLoad(); paintRecepcion(); alert("Orden de Recepción enviada (si la URL de recibos está configurada)."); }
  else alert("No se pudo enviar. Configura la URL de recibos en Configuración.");
}
async function delRecepcion(rec) {
  if (!rec) return;
  if (!puedeCorregirRec()) { alert("No tienes permiso para eliminar recepciones. Pídeselo al administrador (Usuarios)."); return; }
  const det = [rec.servicio || rec.servicioNombre, rec.detalleServicio, rec.mesRecepcion].filter(Boolean).join(" · ");
  if (!confirm(`¿Estás seguro de eliminar este registro?\n\nRecepción N° ${rec.nroRecepcion || "—"}\nCliente: ${rec.clienteNombre || "—"}\n${det}\nImporte: ${money(rec.importe)}\n\nDesaparecerá de todas las listas (declaraciones, balances, facturación, trámites, reportes y dashboard) en todas las computadoras. No se puede deshacer.`)) return;
  const quien = (ME && (ME.name || ME.email)) || "";
  try {
    // Se marca como eliminado (así las demás computadoras también lo quitan al sincronizar) y se libera el N° de operación del comprobante
    const datos = { eliminado: true, eliminadoPor: quien, eliminadoAt: Date.now(), compNroOperacion: "", compNroOperacionAntes: rec.compNroOperacion || "", _upd: Date.now() };
    await setDoc(doc(db, "recepciones", rec.id), datos, { merge: true });
    if (recValida(rec) && recCatDe(rec) === "eeff") eeffContar(rec, -1);   // libera su cupo en las fases de balances
    rcQuitar([rec.id]); LT_DATA = null; await recepLoad(); paintRecepcion();
  } catch (e) { alert("No se pudo eliminar: " + (e.code || e.message)); }
}

// ============================================================
//  MÓDULO EGRESOS (gastos de la empresa) — colección "egresos"
// ============================================================
let EGRESOS = [], egLoaded = false;
async function egLoad() {
  try { const snap = await getDocs(collection(db, "egresos")); EGRESOS = snap.docs.map(d => Object.assign({ id: d.id }, d.data())); }
  catch (e) { EGRESOS = []; }
  EGRESOS.sort((a, b) => (b.fechaISO || "").localeCompare(a.fechaISO || ""));
  egLoaded = true;
}
// Comprime una imagen (File) a un dataURL JPEG más liviano (para leerla con IA)
function cxCompressImage(file, maxPx, quality) {
  maxPx = maxPx || 1100; quality = quality || 0.72;
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => {
      const img = new Image();
      img.onload = () => {
        let w = img.width, h = img.height;
        if (w > h && w > maxPx) { h = Math.round(h * maxPx / w); w = maxPx; }
        else if (h >= w && h > maxPx) { w = Math.round(w * maxPx / h); h = maxPx; }
        const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
        cv.getContext("2d").drawImage(img, 0, 0, w, h);
        resolve(cv.toDataURL("image/jpeg", quality));
      };
      img.onerror = () => reject(new Error("No se pudo abrir la imagen."));
      img.src = fr.result;
    };
    fr.onerror = () => reject(new Error("No se pudo leer el archivo."));
    fr.readAsDataURL(file);
  });
}
// Lee un comprobante con Gemini (usa la clave visionKey, o la principal si es Gemini)
// (Google dio de baja gemini-2.0-flash y 2.5-flash-lite: ahora se usa la familia 3.x)
const CX_GEMINI_FALLBACKS = ["gemini-3.5-flash-lite", "gemini-flash-lite-latest", "gemini-flash-latest"];
// Gemini 3 «piensa» antes de responder: se le pide lo mínimo para que lea en pocos segundos.
// Si un modelo no acepta esa opción (400), se repite sin ella.
function cxGenConfig(model, base, sinPensar) {
  const g = Object.assign({}, base);
  if (!sinPensar) g.thinkingConfig = /gemini-3|latest/.test(model) ? { thinkingLevel: "minimal" } : { thinkingBudget: 0 };
  return g;
}
async function ocrComprobanteGemini(dataUrl) {
  const cfg = await loadConfigDoc();
  let key = (cfg.visionKey || "").trim();
  const mainKey = (cfg.aiKey || cfg.geminiKey || "").trim();
  // Usa la clave de visión; si no hay, usa la principal (sea cual sea su formato).
  if (!key) key = mainKey;
  if (!key) return { error: "Falta una clave de Gemini para leer comprobantes. Ponla en Configuración → IA → 'Clave de Gemini para leer comprobantes'." };
  const mime = (dataUrl.match(/^data:([^;]+);base64,/) || [])[1] || "image/jpeg";
  const b64 = dataUrl.replace(/^data:[^;]+;base64,/, "");
  if (!b64) return { error: "No hay imagen." };
  const prompt = "Eres un asistente contable en Bolivia. El archivo (imagen o PDF) es un comprobante de pago/transferencia bancaria o un gasto. " +
    "Extrae los datos y responde ÚNICAMENTE con un JSON válido (sin texto extra, sin ```), con estas claves exactas: " +
    '{"banco":"","importe":"","moneda":"","depositante":"","destino":"","fecha":"","hora":"","nroOperacion":"","concepto":"","observacion":"","metodo":""}. ' +
    "importe solo el número (ej. 150.00). fecha en formato aaaa-mm-dd. metodo: \"QR\" si fue un pago con código QR (dice QR, Simple, pago QR) o \"TRANSFERENCIA\" si fue transferencia o depósito. Si un dato no aparece, déjalo como cadena vacía.";
  const parts = [{ text: prompt }, { inline_data: { mime_type: mime, data: b64 } }], gen = { temperature: 0.1, maxOutputTokens: 1024, responseMimeType: "application/json" };
  const baseModel = /latest|gemini-3/.test(cfg.visionModel || "") ? cfg.visionModel : "gemini-3.5-flash-lite";
  const models = [baseModel, ...CX_GEMINI_FALLBACKS].filter((m, i, a) => m && a.indexOf(m) === i && /gemini/i.test(m));
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  let lastErr = "";
  for (const model of models) {
    // Hasta 3 intentos por modelo ante sobrecarga (503) o límite momentáneo (429/500)
    let sinPensar = false;
    for (let intento = 0; intento < 3; intento++) {
      try {
        const body = JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: cxGenConfig(model, gen, sinPensar) });
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`, { method: "POST", headers: { "Content-Type": "application/json" }, body });
        if (res.ok) {
          const data = await res.json();
          let txt = ((data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts || []).map(p => p.text).join("") || "").trim();
          txt = txt.replace(/^```json\s*/i, "").replace(/^```\s*/, "").replace(/```\s*$/, "").trim();
          let obj = {}; try { obj = JSON.parse(txt); } catch (e) { const m = txt.match(/\{[\s\S]*\}/); if (m) { try { obj = JSON.parse(m[0]); } catch (_) {} } }
          if (!obj || typeof obj !== "object") return { error: "No se pudo interpretar el comprobante." };
          return { data: obj };
        }
        let d = ""; try { d = (await res.json()).error.message || ""; } catch (e) {}
        lastErr = `(${res.status}) ${d}`;
        if (res.status === 400 && !sinPensar) { sinPensar = true; continue; } // no acepta la opción de «pensar»: se repite sin ella
        if (res.status === 400) break; // prueba otro modelo
        if (res.status === 503 || res.status === 429 || res.status === 500) break; // saturado: pasa al siguiente modelo
        if (res.status === 404 || /not found|not supported/i.test(d)) break; // prueba otro modelo
        return { error: "No se pudo leer el comprobante. " + lastErr }; // error definitivo
      } catch (e) { lastErr = String(e.message || e); await sleep(800); }
    }
  }
  return { error: "La IA está con mucha demanda en este momento. Vuelve a tocar “Verificar” en unos segundos (o escribe los datos a mano). Detalle: " + lastErr };
}

let egComprobante = null, egCompData = null;
async function renderEgresos() {
  el("v-egresos").innerHTML = `<h1>Egresos</h1><p class="lead"><span class="cx-spin"></span> Cargando…</p>`;
  egComprobante = null; egCompData = null;
  await egLoad();
  paintEgresos();
}
function paintEgresos() {
  const canEdit = canEditClientes();
  loadConfigDoc().then(cfg => {
    const L = recListas(cfg);
    const nextG = parseInt(cfg.nextGasto, 10) || 1002;
    const now = new Date();
    const total = EGRESOS.reduce((s, r) => s + (Number(r.importe) || 0), 0);
    const rows = EGRESOS.map(r => `<tr>
       <td class="mono">${escape(r.fecha || fmtFecha(r.fechaISO))}</td>
       <td class="mono">${escape(String(r.nroGasto || "—"))}</td>
       <td><b>${escape(r.cuentaContable || "—")}</b></td>
       <td>${escape(r.detalle || "—")}${r.origen === "telegram" ? ` <span class="badge" title="Registrado desde el bot de Telegram">🤖 Telegram</span>` : ""}${r.compUrl ? ` <a class="mini" href="${escape(r.compUrl)}" target="_blank" rel="noopener">📎 Ver</a>` : ""}${r.porRevisar ? ` <span class="badge warn" title="Lo leyó la IA: revisa importe y cuenta">Por revisar</span>${canEdit ? ` <button class="mini" data-egrev="${r.id}">✓ Revisado</button>` : ""}` : ""}</td>
       <td>${escape(r.tipoPago || "—")}</td>
       <td>${r.cuentaOrigen ? escape(r.cuentaOrigen) : (r.origenPendiente ? `<span class="badge warn">Falta elegir</span>` : "—")}</td>
       <td>${escape(r.atencion || "—")}</td>
       <td class="mono" style="text-align:right">${money(r.importe)}</td>
       <td style="text-align:right">${isAdmin() ? `<button class="mini" data-dele="${r.id}">✕</button>` : ''}</td></tr>`).join("");
    el("v-egresos").innerHTML = `<h1>Egresos</h1>
      <p class="lead">Registro de gastos de la empresa por cuenta contable (alquiler, luz, sueldos, etc.).</p>
      ${canEdit ? `<div class="formcard" style="max-width:820px">
        <h3 style="margin:0 0 10px">Nuevo egreso</h3>
        <div class="grid3">
          <div class="field"><label>N° Gasto</label><input id="e_nro" value="${nextG}"></div>
          <div class="field"><label>Fecha</label><input id="e_fecha" value="${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")}/${now.getFullYear()}"></div>
          <div class="field"><label>Importe (Bs)</label><input id="e_imp" type="number" step="0.01" placeholder="0.00"></div>
        </div>
        <div class="grid2">
          <div class="field"><label>Cuenta contable</label><select id="e_cuenta">${L.cuentas.map(s => `<option>${escape(s)}</option>`).join("")}</select></div>
          <div class="field"><label>Forma de pago</label><select id="e_pago">${L.pagos.map(s => `<option>${escape(s)}</option>`).join("")}</select></div>
        </div>
        <div class="grid2">
          <div class="field"><label>Detalle</label><input id="e_det" placeholder="Ej. alquiler oficina octubre"></div>
          <div class="field"><label>Atención / responsable</label><select id="e_at"><option value="">—</option>${L.atencion.map(s => `<option>${escape(s)}</option>`).join("")}</select></div>
        </div>
        <div class="field"><label>Cuenta de origen (de dónde salió el pago)</label><select id="e_origen">${egOrigenes(cfg).map(s => `<option>${escape(s)}</option>`).join("")}</select></div>
        <div class="field" style="margin-top:4px;border:1px dashed var(--line);border-radius:10px;padding:12px">
          <label style="font-weight:600">📷 Comprobante (opcional) — la IA extrae los datos</label>
          <p class="note" style="margin:2px 0 8px">Toma o sube la foto del comprobante. Desde el celular abre la cámara. La IA llena el <b>importe</b> y el <b>detalle</b> (banco, depositante, N° de operación); tú solo eliges la <b>cuenta contable</b>.</p>
          <input id="e_compfile" type="file" accept="image/*" capture="environment">
          <div style="display:flex;gap:8px;align-items:center;margin-top:8px;flex-wrap:wrap">
            <button type="button" class="btn sec" id="e_compread" style="border:1px solid var(--line)" disabled>🤖 Leer comprobante con IA</button>
            <span class="msg" id="e_compmsg"></span>
          </div>
          <div id="e_compprev" style="margin-top:8px"></div>
        </div>
        <button class="btn" id="e_save">Registrar egreso</button>
        <div class="msg" id="e_msg"></div>
      </div>` : ''}
      <div class="kpis" style="margin-top:10px">
        <div class="kpi"><div class="n">${EGRESOS.length}</div><div class="l">Egresos</div></div>
        <div class="kpi"><div class="n" style="color:var(--danger)">${money(total)}</div><div class="l">Total egresos</div></div>
      </div>
      <div class="toolbar"><button class="btn sec" id="e_export" style="border:1px solid var(--line)">⬇ Exportar</button></div>
      <table><thead><tr><th>Fecha</th><th>N° Gasto</th><th>Cuenta</th><th>Detalle</th><th>Pago</th><th>Sale de</th><th>Resp.</th><th style="text-align:right">Importe</th><th></th></tr></thead>
      <tbody>${rows || `<tr><td colspan="9" style="color:var(--muted)">Sin egresos todavía.</td></tr>`}</tbody></table>`;
    if (el("e_save")) el("e_save").onclick = registrarEgreso;
    if (el("e_compfile")) el("e_compfile").onchange = async () => {
      const f = el("e_compfile").files && el("e_compfile").files[0]; if (!f) return;
      const msg = el("e_compmsg"); msg.className = "msg"; msg.textContent = "Preparando imagen…";
      try {
        egComprobante = await cxCompressImage(f);
        egCompData = null;
        el("e_compprev").innerHTML = `<img src="${egComprobante}" style="max-height:140px;border-radius:8px;border:1px solid var(--line)">`;
        el("e_compread").disabled = false;
        msg.textContent = "Listo. Toca “Leer comprobante con IA”.";
      } catch (e) { msg.className = "msg err"; msg.textContent = e.message || "No se pudo preparar la imagen."; }
    };
    if (el("e_compread")) el("e_compread").onclick = async () => {
      if (!egComprobante) return;
      const msg = el("e_compmsg"); const btn = el("e_compread");
      btn.disabled = true; const o = btn.textContent; btn.textContent = "Leyendo…"; msg.className = "msg"; msg.textContent = "";
      const r = await ocrComprobanteGemini(egComprobante);
      btn.disabled = false; btn.textContent = o;
      if (r.error) { msg.className = "msg err"; msg.textContent = r.error; return; }
      egCompData = r.data || {};
      const d = egCompData;
      if (d.importe && el("e_imp") && !el("e_imp").value) { const n = parseFloat(String(d.importe).replace(/[^\d.]/g, "")); if (!isNaN(n)) el("e_imp").value = n; }
      const partes = [];
      if (d.concepto) partes.push(d.concepto);
      if (d.banco) partes.push("Banco " + d.banco);
      if (d.depositante) partes.push("de " + d.depositante);
      if (d.nroOperacion) partes.push("Op. " + d.nroOperacion);
      const detalleAuto = partes.join(" · ");
      if (detalleAuto && el("e_det") && !el("e_det").value) el("e_det").value = detalleAuto;
      msg.className = "msg ok"; msg.textContent = "✓ Datos extraídos. Revisa y elige la cuenta contable.";
    };
    if (el("e_export")) el("e_export").onclick = () => {
      const H = ["Fecha", "N Gasto", "Cuenta contable", "Detalle", "Forma pago", "Cuenta de origen", "Responsable", "Importe"];
      const rws = EGRESOS.map(r => [r.fecha || fmtFecha(r.fechaISO), r.nroGasto || "", r.cuentaContable || "", r.detalle || "", r.tipoPago || "", r.cuentaOrigen || "", r.atencion || "", (Number(r.importe) || 0)]);
      downloadCSV("CONTAX-Egresos-" + hoyISO() + ".csv", H, rws);
    };
    el("v-egresos").querySelectorAll("[data-egrev]").forEach(b => b.onclick = async () => {
      b.disabled = true;
      try { await updateDoc(doc(db, "egresos", b.dataset.egrev), { porRevisar: false, revisadoPor: (ME && (ME.name || ME.email)) || "", revisadoISO: new Date().toISOString() }); await egLoad(); paintEgresos(); }
      catch (e) { b.disabled = false; alert("No se pudo marcar: " + (e.code || e.message)); }
    });
    el("v-egresos").querySelectorAll("[data-dele]").forEach(b => b.onclick = async () => {
      const r = EGRESOS.find(x => x.id === b.dataset.dele); if (!r) return;
      if (!confirm(`¿Eliminar el egreso N° ${r.nroGasto} (${money(r.importe)})?`)) return;
      try { await deleteDoc(doc(db, "egresos", r.id)); await egLoad(); paintEgresos(); } catch (e) { alert("No se pudo eliminar."); }
    });
  });
}
// v173 · Cuentas de donde salen los pagos (la 1.ª es la principal). Se editan en Configuración → Bot de Telegram.
const EG_ORIGENES_DEF = ["BANCO GANADERO ·1332 · MARIA SOLEDAD MASAPAIJA", "YOLO · SOLEDAD MASAPAIJA", "YOLO · JHONNY MENACHO",
  "PE$O · SOLEDAD MASAPAIJA", "PE$O · JHONNY MENACHO", "MERCANTIL · SOLEDAD MASAPAIJA", "MERCANTIL · JHONNY MENACHO", "EFECTIVO (CAJA)"];
function egOrigenes(cfg) { const l = ((cfg && cfg.egOrigenes) || []).map(x => String(x || "").trim()).filter(Boolean); return l.length ? l : EG_ORIGENES_DEF; }
// v170 · Bot de Telegram para egresos (puente 72): el admin pega el token de @BotFather (se guarda en el script,
// nunca vuelve al Panel), autoriza a las personas que le escriben al bot y las puede quitar.
async function tgLlamar(datos) {
  const url = await recibosUrlGet(); if (!url) throw new Error("Falta la URL del puente en Configuración → Conexiones.");
  const idToken = await auth.currentUser.getIdToken();
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(Object.assign({ action: "admin_telegram", idToken }, datos)) }).then(x => x.json());
  if (!r || !r.ok) throw new Error((r && r.error) || "El puente no respondió.");
  return r;
}
async function tgPintar(r) {
  const box = el("tg_box"); if (!box) return;
  if (!r) { try { r = await tgLlamar({ op: "estado" }); } catch (e) { box.innerHTML = `<h3 style="margin:0 0 6px">🤖 Bot de Telegram para egresos</h3><p class="msg err">${escape(e.message)}${/acción|action|desconocid/i.test(e.message) ? " (falta publicar el puente 72)" : ""}</p>`; return; } }
  const P = Object.entries(r.permitidos || {}), S = Object.entries(r.solicitudes || {});
  box.innerHTML = `<h3 style="margin:0 0 6px">🤖 Bot de Telegram para egresos</h3>
    <p class="note" style="margin:0 0 10px">Tu equipo le manda al bot la foto o el PDF del comprobante (o un texto como «35 taxi») y se anota solo en <b>Egresos</b>, marcado «Por revisar». Solo pueden usarlo las personas que autorices.</p>
    ${r.configurado ? `<p style="margin:0 0 10px">Estado: <span class="badge ok">Conectado</span> ${r.bot ? `<a href="https://t.me/${escape(r.bot)}" target="_blank" rel="noopener"><b>@${escape(r.bot)}</b></a>` : ""}</p>`
      : `<p style="margin:0 0 10px">Estado: <span class="badge warn">Falta conectar el bot</span></p>`}
    <details ${r.configurado ? "" : "open"} style="margin-bottom:12px"><summary class="note" style="cursor:pointer">${r.configurado ? "Cambiar el token del bot" : "Pegar el token del bot"}</summary>
      <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap"><input id="tg_token" type="password" autocomplete="off" placeholder="Token que te dio @BotFather (123456789:ABC…)" style="flex:1;min-width:260px">
      <button class="btn" id="tg_tsave" style="margin:0">Guardar token</button></div>
      <p class="note" style="margin:6px 0 0">El token se guarda escondido en el puente (Apps Script) y no se vuelve a mostrar.</p></details>
    ${S.length ? `<h4 style="margin:10px 0 6px">Piden acceso (${S.length})</h4><table data-tbl-no><tbody>${S.map(([id, x]) => `<tr><td><input class="mini tg-nom" data-id="${escape(id)}" value="${escape(x.nombre || "")}" style="width:200px"></td><td class="note">${x.usuario ? "@" + escape(x.usuario) : ""} · ${escape(fmtFecha(x.fechaISO))}</td>
      <td style="text-align:right"><button class="mini" data-tgok="${escape(id)}">✓ Autorizar</button> <button class="mini" data-tgno="${escape(id)}">Rechazar</button></td></tr>`).join("")}</tbody></table>` : ""}
    <h4 style="margin:10px 0 6px">Autorizados (${P.length}) · avisos al celular</h4>
    ${P.length ? `<table data-tbl-no><thead><tr><th>Persona</th><th></th><th title="Cada pago que entra por la pasarela">💳 Pagos pasarela</th><th title="Cuando un cliente pide retirar su saldo">💸 Retiros</th><th title="Cada mañana a las 8:00">☀️ Resumen 8:00</th><th></th></tr></thead><tbody>${P.map(([id, x]) => { const a = x.avisos || {}; return `<tr><td><b>${escape(x.nombre || "")}</b></td><td class="note">${x.usuario ? "@" + escape(x.usuario) : ""}</td>
      ${["pasarela", "retiros", "diario"].map(k => `<td style="text-align:center"><input type="checkbox" class="tg-av" data-id="${escape(id)}" data-k="${k}" ${a[k] ? "checked" : ""}></td>`).join("")}
      <td style="text-align:right"><button class="mini" data-tgdel="${escape(id)}">Quitar</button></td></tr>`; }).join("")}</tbody></table>
      <p class="note" style="margin:6px 0 0">Los avisos llegan al chat privado con el bot: esa persona debe haberle escrito /start al bot en privado (no solo en el grupo).</p>`
      : `<p class="note" style="margin:0">Nadie todavía. Pídele a la persona que le escriba al bot: su pedido aparece aquí para autorizarlo.</p>`}
    <h4 style="margin:16px 0 6px">🏦 Cuentas de donde salen los pagos</h4>
    <p class="note" style="margin:0 0 6px">Una por línea; la <b>primera es la principal</b>. Pon los últimos 4 dígitos de la cuenta (ej. ·1332) para que la IA la reconozca. Si en el comprobante no se ve la cuenta, el bot pregunta con botones.</p>
    <textarea id="tg_orig" style="width:100%;min-height:170px;padding:10px;background:var(--panel2);border:1px solid var(--line);border-radius:8px;color:var(--text)">${escape(egOrigenes(await loadConfigDoc()).join("\n"))}</textarea>
    <button class="btn" id="tg_origsave">Guardar cuentas</button>
    <hr style="border:0;border-top:1px solid var(--line);margin:20px 0">
    <h3 style="margin:0 0 6px">📲 Bot para clientes (Portal dentro de Telegram)</h3>
    <p class="note" style="margin:0 0 10px"><b>Avisos automáticos al cliente</b> (si vinculó su Telegram): pago recibido / aprobado / rechazado, declaración presentada, «esperamos tu respuesta» (al poner un problema en la declaración), premio por referido y recordatorio 3 días y 1 día antes del vencimiento. En los <b>grupos de repartidores</b> responde las preguntas (con «?», mencionándolo o con /consulta); para eso en @BotFather: /setprivacy → Disable. Lo que no puede resolver lo manda a WhatsApp.</p>
    <p class="note" style="margin:0 0 10px">Es <b>otro bot</b>, para tus clientes. Tiene el botón «Mi portal» (el Portal del Cliente se abre dentro de Telegram; la 1.ª vez entran con correo y NIT y luego entran directo), «Pagar» (la pasarela) y responde consultas con el asistente del portal.</p>
    ${r.cliConfigurado ? `<p style="margin:0 0 10px">Estado: <span class="badge ok">Conectado</span> ${r.cliBot ? `<a href="https://t.me/${escape(r.cliBot)}" target="_blank" rel="noopener"><b>@${escape(r.cliBot)}</b></a> · enlace para compartir: <code>t.me/${escape(r.cliBot)}</code>` : ""} · <b>${r.cliVinculados || 0}</b> cliente(s) vinculado(s)</p>`
      : `<p style="margin:0 0 10px">Estado: <span class="badge warn">Falta conectar el bot de clientes</span></p>`}
    <details ${r.cliConfigurado ? "" : "open"}><summary class="note" style="cursor:pointer">${r.cliConfigurado ? "Cambiar el token del bot de clientes" : "Pegar el token del bot de clientes"}</summary>
      <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap"><input id="tgc_token" type="password" autocomplete="off" placeholder="Token del bot de CLIENTES (otro bot de @BotFather)" style="flex:1;min-width:260px">
      <button class="btn" id="tgc_tsave" style="margin:0">Guardar token</button></div></details>
    <div class="msg" id="tg_msg"></div>`;
  const run = async (datos, btn) => {
    const m = el("tg_msg"); if (btn) btn.disabled = true; m.className = "msg"; m.textContent = "Guardando…";
    try { await tgPintar(await tgLlamar(datos)); } catch (e) { m.className = "msg err"; m.textContent = e.message; if (btn) btn.disabled = false; }
  };
  el("tgc_tsave").onclick = () => { const t = el("tgc_token").value.trim(); if (!t) return; run({ op: "cli_token", token: t }, el("tgc_tsave")); };
  el("tg_tsave").onclick = () => { const t = el("tg_token").value.trim(); if (!t) return; run({ op: "token", token: t }, el("tg_tsave")); };
  box.querySelectorAll("[data-tgok]").forEach(b => b.onclick = () => { const n = box.querySelector(`.tg-nom[data-id="${b.dataset.tgok}"]`); run({ op: "autorizar", tgId: b.dataset.tgok, nombre: n ? n.value : "" }, b); });
  box.querySelectorAll("[data-tgno]").forEach(b => b.onclick = () => run({ op: "rechazar", tgId: b.dataset.tgno }, b));
  box.querySelectorAll("[data-tgdel]").forEach(b => b.onclick = () => { if (confirm("¿Quitarle el acceso al bot?")) run({ op: "quitar", tgId: b.dataset.tgdel }, b); });
  box.querySelectorAll(".tg-av").forEach(c => c.onchange = () => {
    const id = c.dataset.id, av = {}; box.querySelectorAll(`.tg-av[data-id="${id}"]`).forEach(x => av[x.dataset.k] = x.checked);
    run({ op: "avisos", tgId: id, avisos: av });
  });
  el("tg_origsave").onclick = async () => {
    const m = el("tg_msg"), l = el("tg_orig").value.split("\n").map(x => x.trim()).filter(Boolean);
    if (!l.length) { m.className = "msg err"; m.textContent = "Escribe al menos una cuenta."; return; }
    try { await setDoc(doc(db, "config", "app"), { egOrigenes: l, updatedAt: serverTimestamp() }, { merge: true }); m.className = "msg ok"; m.textContent = "✓ Cuentas guardadas (el bot las usa en 2 minutos)."; }
    catch (e) { m.className = "msg err"; m.textContent = "No se pudo guardar: " + (e.code || e.message); }
  };
}
// v175 · Avisos al cliente por el bot de clientes de Telegram (en segundo plano; si no vinculó su Telegram no pasa nada)
async function tgcAviso(datos) {
  try {
    const url = await recibosUrlGet(); if (!url || !auth.currentUser) return;
    const idToken = await auth.currentUser.getIdToken();
    fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(Object.assign({ action: "admin_tgc_aviso", idToken }, datos)) }).catch(() => {});
  } catch (e) {}
}
// v173 · Cobros enviados por el bot de Telegram (/cobro): el puente los guarda en «tgCobros»; aquí se elige uno, su
// comprobante entra al formulario de Recepción (lo lee la IA como siempre) y al registrar se marca «registrado».
let TG_COBRO_USO = null;
async function tgCobroLlamar(datos) {
  const url = await recibosUrlGet(); if (!url) throw new Error("Falta la URL del puente.");
  const idToken = await auth.currentUser.getIdToken();
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(Object.assign({ action: "admin_tgcobros", idToken }, datos)) }).then(x => x.json());
  if (!r || !r.ok) throw new Error((r && r.error) || "El puente no respondió.");
  return r;
}
async function tgCobrosPintar(setCompPrev) {
  const box = el("r_tgcob"); if (!box) return;
  let r; try { r = await tgCobroLlamar({ op: "listar" }); } catch (e) { return; }
  const L = r.cobros || []; if (!el("r_tgcob")) return;
  if (!L.length) { box.innerHTML = ""; return; }
  box.innerHTML = `<details open style="margin:0 0 12px;border:1px solid var(--line);border-radius:10px;padding:8px 12px;background:var(--panel)">
    <summary style="cursor:pointer;font-weight:600">📥 Cobros de Telegram por registrar (${L.length})</summary>
    <table data-tbl-no style="margin-top:8px"><tbody>${L.map(c => `<tr${TG_COBRO_USO === c.id ? ` style="background:rgba(35,83,71,.12)"` : ""}>
      <td class="mono">${escape(c.fecha || fmtFecha(c.fechaISO))}</td><td class="mono" style="text-align:right"><b>${money(c.importe)}</b></td>
      <td>${escape(c.depositante || "—")}${c.clienteNombre ? `<div class="note">Cliente: ${escape(c.clienteNombre)}${c.clienteNit ? " · " + escape(c.clienteNit) : ""}</div>` : ""}${c.nota ? `<div class="note">«${escape(c.nota)}»</div>` : ""}</td>
      <td class="note">${escape(c.banco || "")}${c.nroOperacion ? " · Op. " + escape(c.nroOperacion) : ""}<div>Envió: ${escape(c.enviadoPor || "")}</div></td>
      <td style="text-align:right;white-space:nowrap">${c.compUrl ? `<a class="mini" href="${escape(c.compUrl)}" target="_blank" rel="noopener">📎 Ver</a> ` : ""}<button class="mini" data-tgusar="${escape(c.id)}">Usar este</button> <button class="mini" data-tgdesc="${escape(c.id)}">Descartar</button></td></tr>`).join("")}</tbody></table>
    <div class="msg" id="r_tgcobmsg"></div></details>`;
  box.querySelectorAll("[data-tgusar]").forEach(b => b.onclick = async () => {
    const c = L.find(x => x.id === b.dataset.tgusar), m = el("r_tgcobmsg");
    b.disabled = true; m.className = "msg"; m.textContent = "Trayendo el comprobante…";
    try {
      const a = await tgCobroLlamar({ op: "archivo", id: c.id });
      TG_COBRO_USO = c.id;
      const busca = el("r_clibusca");
      if (busca && !recCli && c.clienteNombre) { busca.value = (c.clienteCodigo ? c.clienteCodigo + " · " : "") + c.clienteNombre; if (busca.oninput) busca.oninput(); }
      setCompPrev(a.dataUrl, a.nombre);
      m.className = "msg ok"; m.textContent = "✓ Comprobante cargado. Revisa los datos y toca «Registrar recepción»: el cobro se marcará como registrado y se avisa en Telegram.";
    } catch (e) { b.disabled = false; m.className = "msg err"; m.textContent = e.message; }
  });
  box.querySelectorAll("[data-tgdesc]").forEach(b => b.onclick = async () => {
    const mot = prompt("¿Por qué se descarta este cobro? (ej. ya registrado, no es de un cliente)"); if (mot === null) return;
    b.disabled = true;
    try { await tgCobroLlamar({ op: "descartar", id: b.dataset.tgdesc, motivo: mot }); if (TG_COBRO_USO === b.dataset.tgdesc) TG_COBRO_USO = null; tgCobrosPintar(setCompPrev); }
    catch (e) { b.disabled = false; alert(e.message); }
  });
}
async function registrarEgreso() {
  const msg = el("e_msg");
  const imp = parseFloat(el("e_imp").value);
  if (isNaN(imp) || imp < 0) { msg.className = "msg err"; msg.textContent = "Pon un importe válido."; return; }
  const btn = el("e_save"); btn.disabled = true; btn.textContent = "Registrando…";
  try {
    const nro = await recNextNum("nextGasto", 1002);
    const now = new Date();
    const eg = {
      nroGasto: nro, fechaISO: now.toISOString(), fecha: el("e_fecha").value.trim(),
      cuentaContable: el("e_cuenta").value, detalle: el("e_det").value.trim(), importe: imp,
      tipoPago: el("e_pago").value, atencion: el("e_at").value, cuentaOrigen: el("e_origen") ? el("e_origen").value : "",
      compBanco: (egCompData && egCompData.banco) || "", compDepositante: (egCompData && egCompData.depositante) || "",
      compNroOperacion: (egCompData && egCompData.nroOperacion) || "", compFecha: (egCompData && egCompData.fecha) || "",
      registradoPorUid: (ME && ME.uid) || "", registradoPorNombre: (ME && (ME.name || ME.email)) || "", createdAt: serverTimestamp()
    };
    await setDoc(doc(collection(db, "egresos")), eg);
    egComprobante = null; egCompData = null;
    await egLoad(); paintEgresos();
  } catch (e) { btn.disabled = false; btn.textContent = "Registrar egreso"; msg.className = "msg err"; msg.textContent = "Error: " + (e.code || e.message); }
}

// ---------- DASHBOARD ----------
async function renderDashboard() {
  el("v-dashboard").innerHTML = `<h1>Dashboard</h1><p class="lead"><span class="cx-spin"></span> Cargando…</p>`;
  try { DASH_ALL = (await recSync()).filter(recValida); } catch (e) { await recepLoad(); DASH_ALL = RECEP.slice(); }
  try { await ltLoad(); } catch (e) {}
  paintDashboard();
}
// v162 · Filtro del dashboard: un mes ("AAAA-MM") o una gestión completa ("gAAAA"). Por defecto, el mes en curso.
let DASH_ALL = [];
const DASH_UI = { sel: "", cmpA: "", cmpB: "" };
// Quien no tiene acceso a Reportes financieros ve el mismo dashboard pero solo con cantidades (sin importes)
function paintDashboard() {
  const verBs = canSeeView("repfinanzas");
  const hoy = new Date(), mesAct = hoy.getFullYear() + "-" + String(hoy.getMonth() + 1).padStart(2, "0");
  const fLocal = iso => { const d = new Date(iso); return isNaN(d) ? "" : d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); };
  const ALL = DASH_ALL.length ? DASH_ALL : RECEP;
  const mesesTodos = [...new Set(ALL.map(r => fLocal(r.fechaISO)).filter(Boolean).concat([mesAct]))].sort().reverse();
  const anios = [...new Set(mesesTodos.map(k => k.slice(0, 4)))];
  if (!DASH_UI.sel || (DASH_UI.sel[0] === "g" ? anios.indexOf(DASH_UI.sel.slice(1)) < 0 : mesesTodos.indexOf(DASH_UI.sel) < 0)) DASH_UI.sel = mesAct;
  const esGest = DASH_UI.sel[0] === "g", anio = esGest ? DASH_UI.sel.slice(1) : DASH_UI.sel.slice(0, 4);
  const selTxt = esGest ? "la gestión " + anio : recPeriodoTxt(DASH_UI.sel);
  const enSel = r => { const k = fLocal(r.fechaISO); return esGest ? k.slice(0, 4) === anio : k === DASH_UI.sel; };
  const BASE = ALL.filter(enSel), total = BASE.length;
  const delMes = BASE;
  const suma = l => l.reduce((a, r) => a + (Number(r.importe) || 0), 0);
  const cat = r => { const c = recCatDe(r); return c === "declaracion" ? "Declaraciones" : c === "eeff" ? "Estados financieros" : c === "facturacion" ? "Facturación" : c === "tramite" ? "Trámites" : "Otros"; };
  const porCat = {}; BASE.forEach(r => { const k = cat(r); porCat[k] = porCat[k] || { n: 0, m: 0 }; porCat[k].n++; porCat[k].m += Number(r.importe) || 0; });
  // Ingresos por mes: todos los meses de la gestión elegida (el mes elegido resaltado)
  const meses = {}; ALL.forEach(r => { const k = fLocal(r.fechaISO); if (k && k.slice(0, 4) === anio) { meses[k] = meses[k] || { n: 0, m: 0 }; meses[k].n++; meses[k].m += Number(r.importe) || 0; } });
  const mesesK = Object.keys(meses).sort();
  const gestN = ALL.filter(r => fLocal(r.fechaISO).slice(0, 4) === anio);
  const val = k => verBs ? meses[k].m : meses[k].n;
  const maxMes = Math.max(1, ...mesesK.map(val));
  const porAt = {}; delMes.forEach(r => { const k = String(r.atencion || "—").toUpperCase(); porAt[k] = (porAt[k] || 0) + 1; });
  // Avance de las listas de trabajo
  const LT = LT_DATA || [];
  const decl = LT.filter(r => enListaTrabajo(r, "declaracion") && enSel(r));
  const dEst = k => decl.filter(r => djGrupo(djEstado(r)) === k).length;
  const eeff = LT.filter(r => enListaTrabajo(r, "eeff") && enSel(r));
  const fact = LT.filter(r => recCatDe(r) === "facturacion" && (esGest ? String(recPeriodoKey(r)).slice(0, 4) === anio : recPeriodoKey(r) === DASH_UI.sel));
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  const barra = (lbl, a, b, color) => `<div style="margin-bottom:12px"><div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:4px"><span>${lbl}</span><b class="mono">${a} / ${b}</b></div><div style="height:10px;background:var(--panel2);border-radius:20px;overflow:hidden"><i style="display:block;height:100%;width:${pct(a, b)}%;background:${color || "linear-gradient(90deg,#235347,#8EB69B)"};border-radius:20px;transition:width .5s"></i></div></div>`;
  const kpi = (n, l, c) => `<div class="kpi"><div class="n"${c ? ` style="color:${c}"` : ""}>${n}</div><div class="l">${l}</div></div>`;
  el("v-dashboard").innerHTML = `<h1>Dashboard</h1><p class="lead">Cómo vamos: recepciones y avance del trabajo del equipo${verBs ? "" : " (sin importes)"}.</p>
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 12px"><label style="margin:0;font-weight:600">Ver:</label>
      <select id="dash_sel">${anios.map(a => `<optgroup label="Gestión ${a}"><option value="g${a}" ${DASH_UI.sel === "g" + a ? "selected" : ""}>Toda la gestión ${a}</option>${mesesTodos.filter(k => k.slice(0, 4) === a).map(k => `<option value="${k}" ${DASH_UI.sel === k ? "selected" : ""}>${recPeriodoTxt(k)}${k === mesAct ? " (este mes)" : ""}</option>`).join("")}</optgroup>`).join("")}</select>
      <span class="note" style="margin:0">Las recepciones se cuentan por la fecha en que se registraron.</span></div>
    <div class="kpis dash-kpis">
      ${kpi(total, "Recepciones en " + selTxt)}
      ${esGest ? "" : kpi(gestN.length, "Recepciones en la gestión " + anio)}
      ${verBs ? kpi(money(suma(BASE)), "Ingresos en " + selTxt, "var(--green)") : ""}
      ${verBs && !esGest ? kpi(money(suma(gestN)), "Ingresos de la gestión " + anio) : ""}
      ${kpi(dEst("pendiente"), "Declaraciones pendientes", "var(--warn)")}
      ${kpi(dEst("en_proceso"), "Declaraciones en proceso")}
      ${kpi(dEst("entregado"), "Declaraciones terminadas", "var(--ok)")}
    </div>
    <div class="grid2" style="gap:16px;align-items:start">
      <div class="formcard" style="max-width:none"><h3 style="margin:0 0 12px">Avance del trabajo</h3>
        ${barra("Declaraciones terminadas", dEst("entregado"), decl.length)}
        ${barra("Estados financieros entregados", eeff.filter(r => r.estadoTrabajo === "entregado").length, eeff.length)}
        ${barra(esGest ? "Facturación de la gestión · facturados" : "Facturación de " + recPeriodoTxt(DASH_UI.sel) + " · facturados", fact.filter(r => r.estadoFactura === "facturado").length, fact.length)}
      </div>
      <div class="formcard" style="max-width:none"><h3 style="margin:0 0 12px">${verBs ? "Ingresos por mes" : "Recepciones por mes"} · gestión ${anio}</h3>
        ${dashColumnas(anio, meses, verBs, esGest)}
        
      </div>
    </div>
    <div class="grid2" style="gap:16px;align-items:start">
      <div class="formcard" style="max-width:none"><h3 style="margin:0 0 12px">Por servicio · ${escape(selTxt)}</h3>${dashDona(porCat, verBs)}
        <table><thead><tr><th>Servicio</th><th style="text-align:right">Cantidad</th>${verBs ? '<th style="text-align:right">Ingresos</th>' : ""}</tr></thead><tbody>${Object.keys(porCat).sort((a, b) => porCat[b].n - porCat[a].n).map(k => `<tr><td>${escape(k)}</td><td class="mono" style="text-align:right">${porCat[k].n}</td>${verBs ? `<td class="mono" style="text-align:right">${money(porCat[k].m)}</td>` : ""}</tr>`).join("") || '<tr><td class="note" colspan="3">Sin datos</td></tr>'}</tbody></table>
      </div>
      <div class="formcard" style="max-width:none"><h3 style="margin:0 0 12px">Recepciones por persona · ${escape(selTxt)}</h3>
        <table><tbody>${Object.entries(porAt).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<tr><td>${escape(k)}</td><td class="mono" style="text-align:right">${n}</td></tr>`).join("") || '<tr><td class="note">Sin recepciones en ${escape(selTxt)}</td></tr>'}</tbody></table>
      </div>
    </div>
    <div class="grid2" style="gap:16px;align-items:start">${dashComparaHTML(ALL, mesesTodos, mesAct, fLocal, verBs)}${dashTarifasHTML(BASE, selTxt, verBs)}</div>
    <div class="formcard" style="max-width:none;margin-top:16px" id="dash-fases"><p class="note"><span class="cx-spin"></span> Cargando balances por fase…</p></div>`;
  eeffFasesBloque("dash-fases", verBs);
  if (el("dash_sel")) el("dash_sel").onchange = e => { DASH_UI.sel = e.target.value; paintDashboard(); };
  document.querySelectorAll("#v-dashboard .dash-mes").forEach(d => d.onclick = () => { DASH_UI.sel = d.dataset.k; paintDashboard(); });
  ["cmpA", "cmpB"].forEach(k => { const x = el("dash_" + k); if (x) x.onchange = () => { DASH_UI[k] = x.value; paintDashboard(); }; });
}
// v190 · Gráficos del Dashboard con la paleta NUMMEROS
const DASH_MESES_C = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
function dashCorto(v, verBs) { if (!verBs) return String(v); return v >= 1e6 ? (v / 1e6).toFixed(1).replace(".", ",") + " M" : v >= 1000 ? (v / 1000).toFixed(1).replace(".", ",") + "k" : String(Math.round(v)); }
function dashColumnas(anio, meses, verBs, esGest) {
  const ks = DASH_MESES_C.map((_, i) => anio + "-" + String(i + 1).padStart(2, "0"));
  const val = k => meses[k] ? (verBs ? meses[k].m : meses[k].n) : 0;
  const max = Math.max(1, ...ks.map(val)), tot = ks.reduce((a, k) => a + val(k), 0);
  if (!tot) return '<div class="note">Aún no hay datos en esta gestión.</div>';
  return `<div class="dash-cols">${ks.map((k, i) => { const v = val(k), on = k === DASH_UI.sel;
    return `<div class="dash-mes dash-col${on ? " on" : ""}${v ? "" : " cero"}" data-k="${k}" title="${recPeriodoTxt(k)}: ${verBs ? money(v) : v + " recepciones"}${meses[k] && verBs ? " · " + meses[k].n + " recepciones" : ""}">
      <span class="v">${v ? dashCorto(v, verBs) : ""}</span><span class="b"><i style="height:${Math.max(v ? 4 : 0, Math.round(v / max * 100))}%"></i></span><span class="m">${DASH_MESES_C[i]}</span></div>`; }).join("")}</div>
    <div class="note" style="margin:8px 0 0">Total de la gestión ${anio}: <b class="mono">${verBs ? money(tot) : tot}</b>${esGest ? "" : " · toca una columna para ver ese mes"}.</div>`;
}
const DASH_DONA_COL = { "Declaraciones": "#235347", "Facturación": "#8EB69B", "Estados financieros": "#051F20", "Trámites": "#B9DCC3", "Otros": "#5E7A70" };
function dashDona(porCat, verBs) {
  const ks = Object.keys(porCat).sort((a, b) => (verBs ? porCat[b].m - porCat[a].m : porCat[b].n - porCat[a].n));
  const v = k => verBs ? porCat[k].m : porCat[k].n, tot = ks.reduce((a, k) => a + v(k), 0);
  if (!tot) return "";
  const R = 52, C = 2 * Math.PI * R; let ac = 0;
  const arcos = ks.map(k => { const l = v(k) / tot * C, s = `<circle r="${R}" cx="70" cy="70" fill="none" stroke="${DASH_DONA_COL[k] || "#8EB69B"}" stroke-width="22" stroke-dasharray="${l.toFixed(2)} ${(C - l).toFixed(2)}" stroke-dashoffset="${(-ac).toFixed(2)}"><title>${escape(k)}: ${verBs ? money(v(k)) : v(k)} (${Math.round(v(k) / tot * 100)} %)</title></circle>`; ac += l; return s; }).join("");
  return `<div class="dash-dona"><div class="dash-dona-g"><svg viewBox="0 0 140 140" width="150" height="150" style="transform:rotate(-90deg)"><circle r="${R}" cx="70" cy="70" fill="none" stroke="var(--panel2)" stroke-width="22"/>${arcos}</svg>
    <div class="dash-dona-c"><b>${dashCorto(tot, verBs)}</b><span>${verBs ? "Bs en total" : "recepciones"}</span></div></div>
    <div class="dash-ley">${ks.map(k => `<div><i style="background:${DASH_DONA_COL[k] || "#8EB69B"}"></i>${escape(k)}<b>${Math.round(v(k) / tot * 100)} %</b></div>`).join("")}</div></div>`;
}
// v166 · Comparar los ingresos de un mes con otro (por servicio), y el mismo mes del año anterior
function dashComparaHTML(ALL, mesesTodos, mesAct, fLocal, verBs) {
  const mesAnt = k => { const [y, m] = k.split("-").map(Number); return m === 1 ? (y - 1) + "-12" : y + "-" + String(m - 1).padStart(2, "0"); };
  const selMes = DASH_UI.sel[0] === "g" ? mesAct : DASH_UI.sel;
  if (!DASH_UI.cmpA || mesesTodos.indexOf(DASH_UI.cmpA) < 0) DASH_UI.cmpA = selMes;
  if (!DASH_UI.cmpB || mesesTodos.indexOf(DASH_UI.cmpB) < 0) DASH_UI.cmpB = mesesTodos.indexOf(mesAnt(DASH_UI.cmpA)) >= 0 ? mesAnt(DASH_UI.cmpA) : (mesesTodos[1] || DASH_UI.cmpA);
  const A = DASH_UI.cmpA, B = DASH_UI.cmpB, anioAnt = (Number(A.slice(0, 4)) - 1) + A.slice(4);
  const cat = r => { const c = recCatDe(r); return c === "declaracion" ? "Declaraciones" : c === "eeff" ? "Estados financieros" : c === "facturacion" ? "Facturación" : c === "tramite" ? "Trámites" : "Otros"; };
  const resumen = k => { const o = { n: 0, m: 0, cat: {} }; ALL.forEach(r => { if (fLocal(r.fechaISO) !== k) return; const v = Number(r.importe) || 0, c = cat(r); o.n++; o.m += v; o.cat[c] = o.cat[c] || { n: 0, m: 0 }; o.cat[c].n++; o.cat[c].m += v; }); return o; };
  const rA = resumen(A), rB = resumen(B), rY = resumen(anioAnt);
  const v = (o) => verBs ? o.m : o.n, fmt = x => verBs ? money(x) : String(x);
  const dif = (a, b) => { const d = a - b, p = b ? Math.round(d / b * 1000) / 10 : null; const col = d > 0 ? "var(--green)" : d < 0 ? "var(--danger)" : "var(--muted)"; return `<span style="color:${col};font-weight:700">${d > 0 ? "▲ +" : d < 0 ? "▼ −" : ""}${verBs ? money(Math.abs(d)) : Math.abs(d)}${p == null ? "" : ` (${p > 0 ? "+" : p < 0 ? "−" : ""}${String(Math.abs(p)).replace(".", ",")} %)`}</span>`; };
  const opc = sel => mesesTodos.map(k => `<option value="${k}" ${k === sel ? "selected" : ""}>${recPeriodoTxt(k)}</option>`).join("");
  const cats = [...new Set(Object.keys(rA.cat).concat(Object.keys(rB.cat)))].sort();
  const vc = (o, c) => o.cat[c] ? (verBs ? o.cat[c].m : o.cat[c].n) : 0;
  return `<div class="formcard" style="max-width:none" id="dash_cmp"><h3 style="margin:0 0 10px">Comparar ${verBs ? "ingresos" : "recepciones"} entre meses</h3>
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px"><select id="dash_cmpA" style="width:auto;flex:1;min-width:140px">${opc(A)}</select><b>vs.</b><select id="dash_cmpB" style="width:auto;flex:1;min-width:140px">${opc(B)}</select></div>
    <table><thead><tr><th>Servicio</th><th style="text-align:right">${escape(recPeriodoTxt(A))}</th><th style="text-align:right">${escape(recPeriodoTxt(B))}</th><th style="text-align:right">Diferencia</th></tr></thead>
      <tbody>${cats.map(c => `<tr><td>${escape(c)}</td><td class="mono" style="text-align:right">${fmt(vc(rA, c))}</td><td class="mono" style="text-align:right">${fmt(vc(rB, c))}</td><td class="mono" style="text-align:right">${dif(vc(rA, c), vc(rB, c))}</td></tr>`).join("") || '<tr><td class="note" colspan="4">Sin datos</td></tr>'}</tbody>
      <tfoot><tr><td><b>Total</b>${verBs ? `<div class="note" style="margin:0">${rA.n} y ${rB.n} recepciones</div>` : ""}</td><td class="mono" style="text-align:right"><b>${fmt(v(rA))}</b></td><td class="mono" style="text-align:right"><b>${fmt(v(rB))}</b></td><td class="mono" style="text-align:right">${dif(v(rA), v(rB))}</td></tr></tfoot></table>
    <p class="note" style="margin:10px 0 0">Mismo mes del año anterior (${escape(recPeriodoTxt(anioAnt))}): <b class="mono">${fmt(v(rY))}</b>${v(rY) ? " · " + dif(v(rA), v(rY)) : ""}.</p></div>`;
}
// v166 · Servicios por tarifa: cuántos pagaron Bs 20, 30, 50, 60 y 95 en el período elegido, y cuánto suman
const DASH_TARIFAS = [20, 30, 50, 60, 95];
function dashTarifasHTML(BASE, selTxt, verBs) {
  const g = {}; DASH_TARIFAS.forEach(t => g[t] = { n: 0, m: 0 }); const otros = { n: 0, m: 0 };
  BASE.forEach(r => { const v = Number(r.importe) || 0, k = Math.round(v * 100) / 100; const o = g[k] || otros; o.n++; o.m += v; });
  const tn = DASH_TARIFAS.reduce((t, k) => t + g[k].n, 0), tm = DASH_TARIFAS.reduce((t, k) => t + g[k].m, 0);
  const fila = (lbl, o, b) => `<tr><td>${b ? "<b>" + lbl + "</b>" : lbl}</td><td class="mono" style="text-align:right">${b ? "<b>" + o.n + "</b>" : o.n}</td>${verBs ? `<td class="mono" style="text-align:right">${b ? "<b>" + money(o.m) + "</b>" : money(o.m)}</td>` : ""}</tr>`;
  return `<div class="formcard" style="max-width:none" id="dash_tarifas"><h3 style="margin:0 0 10px">Servicios por tarifa · ${escape(selTxt)}</h3>
    <table><thead><tr><th>Tarifa</th><th style="text-align:right">Cantidad</th>${verBs ? '<th style="text-align:right">Monto total</th>' : ""}</tr></thead>
      <tbody>${DASH_TARIFAS.map(t => fila("Bs " + t, g[t])).join("")}</tbody>
      <tfoot>${fila("Total Bs 20 a 95", { n: tn, m: tm }, true)}${otros.n ? fila('<span style="color:var(--muted)">Otros importes</span>', otros) : ""}</tfoot></table>
    <p class="note" style="margin:10px 0 0">Cuenta cada recepción por el importe que pagó (sin las rechazadas, en revisión ni eliminadas).</p></div>`;
}

// ---------- LISTAS (Declaraciones / Trámites / EEFF) ----------
const ESTADOS_LISTA = [["pendiente", "Pendiente"], ["en_proceso", "En proceso"], ["entregado", "Entregado"]];
async function renderLista(tipo, viewId, titulo) {
  el(viewId).innerHTML = `<h1>${escape(titulo)}</h1><p class="lead"><span class="cx-spin"></span> Cargando…</p>`;
  await recepLoad();
  paintLista(tipo, viewId, titulo);
}
function paintLista(tipo, viewId, titulo) {
  const canEdit = canEditClientes();
  const list = RECEP.filter(r => r.tipo === tipo && fijoOk(r.nit));
  const pend = list.filter(r => (r.estado || "pendiente") !== "entregado").length;
  const rows = list.map(r => {
    const est = r.estado || "pendiente";
    const ctrl = canEdit ? `<select class="mini" data-estado="${r.id}">${ESTADOS_LISTA.map(([v, l]) => `<option value="${v}" ${v === est ? 'selected' : ''}>${l}</option>`).join('')}</select>` : `<span class="badge ${est === 'entregado' ? 'ok' : 'off'}">${est}</span>`;
    return `<tr>
      <td class="mono">${escape(fmtFecha(r.fechaISO))}</td>
      <td><b>${escape(r.clienteNombre || "—")}</b>${fichaOjo(r.nit)}${r.clienteCelular ? `<div style="color:var(--muted);font-size:12px">${escape(r.clienteCelular)}</div>` : ''}</td>
      <td>${escape(r.servicioNombre || "—")}</td>
      <td class="mono" style="text-align:right">${money(r.importe)}</td>
      <td>${ctrl}</td></tr>`;
  }).join("");
  el(viewId).innerHTML = `<h1>${escape(titulo)}</h1>
    <p class="lead">Trabajo generado desde la Recepción. ${canEdit ? 'Cambia el estado conforme avances con el equipo.' : ''}</p>
    <div class="kpis"><div class="kpi"><div class="n">${list.length}</div><div class="l">Total</div></div><div class="kpi"><div class="n" style="color:var(--warn)">${pend}</div><div class="l">Por entregar</div></div></div>
    <table><thead><tr><th>Fecha</th><th>Cliente</th><th>Servicio</th><th style="text-align:right">Importe</th><th>Estado</th></tr></thead>
    <tbody>${rows || `<tr><td colspan="5" style="color:var(--muted)">Nada por aquí todavía. Se llena cuando registres pagos de este tipo en Recepción (el tipo se define en Tarifas).</td></tr>`}</tbody></table>`;
  el(viewId).querySelectorAll("[data-estado]").forEach(sel => sel.onchange = async () => {
    try { await setDoc(doc(db, "recepciones", sel.dataset.estado), { estado: sel.value, _upd: Date.now() }, { merge: true }); rcPoner(sel.dataset.estado, { estado: sel.value }); const r = RECEP.find(x => x.id === sel.dataset.estado); if (r) r.estado = sel.value; paintLista(tipo, viewId, titulo); }
    catch (e) { alert("No se pudo guardar el estado."); }
  });
}


// ============================================================
//  LISTAS DE TRABAJO (Declaraciones · EEFF · Facturación)
//  Reglas de corte acordadas (oct-2026):
//   - Declaraciones: DECLARACIÓN MENSUAL del período OCTUBRE 2026 en adelante
//     (lo anterior ya se culminó) + todo lo que se recepcione desde el corte.
//   - EEFF: todos los BALANCE recepcionados en 2026 en adelante.
//   - Facturación: FACTURACIÓN del período OCTUBRE 2026 en adelante (suscripción activa).
//  Estados propios de cada lista (no se mezclan con el "estado" del importador):
//   estadoTrabajo (declaraciones/EEFF) y estadoFactura (facturación).
// ============================================================
const LISTA_CORTE = {
  declaracionDesdePeriodo: "2026-10",
  eeffDesdeFecha: "2026-01-01", // desde cuándo se cargan datos para las listas
  eeffDesdeGestion: "2026",     // EEFF: gestión (año del balance) desde la cual se lista
  facturacionDesdePeriodo: "2026-10",
  nuevosDesdeFecha: "2026-10-23"
};
function recNormTxt(t) { return String(t == null ? "" : t).toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
// Período (AAAA-MM) al que corresponde la recepción: el mes declarado / facturado
function recPeriodoKey(r) {
  if (r.periodoTipo === "mes" && r.periodoMes && r.periodoAnio) return r.periodoAnio + "-" + String(r.periodoMes).padStart(2, "0");
  const t = recNormTxt(r.mesRecepcion).replace("SETIEMBRE", "SEPTIEMBRE");
  const mi = REC_MESES.findIndex(m => t.indexOf(m) >= 0);
  if (mi < 0) return "";
  let y = (t.match(/20\d{2}/) || [])[0];
  if (!y) { const yy = t.match(/[./>\-\s](\d{2})\b/); if (yy) y = "20" + yy[1]; }
  if (!y) {
    const f = String(r.fechaISO || ""); const fy = Number(f.slice(0, 4)), fm = Number(f.slice(5, 7));
    if (!fy) return "";
    // El año que deja el período más cerca de la fecha de recepción:
    // "DICIEMBRE" recepcionado en enero = diciembre anterior; "OCTUBRE" pagado el 30/09 = octubre del mismo año (adelantado)
    const ref = fy * 12 + (fm - 1);
    // Se toma el más reciente que no pase de 1 mes adelante de la recepción
    y = [fy + 1, fy, fy - 1].find(c => c * 12 + mi <= ref + 1);
  }
  return y + "-" + String(mi + 1).padStart(2, "0");
}
// Gestión (año) del balance: la que se pone en "Mes" al recepcionar (ej.: "2026" o "Gestión 2026")
function recGestionEEFF(r) {
  if (r.periodoTipo === "gestion" && r.periodoAnio) return String(r.periodoAnio);
  const m = String(r.mesRecepcion || "").match(/(20\d{2})/);
  return m ? m[1] : "";
}
function recPeriodoTxt(k) { if (!k) return "—"; const [y, m] = k.split("-"); return REC_MESES_CAP[Number(m) - 1] + " " + y; }
function recCatDe(r) { return r.tipo || recCategoria(r.servicio || r.servicioNombre, r.detalleServicio); }
// Antigüedad (igual que la pasarela): meses DISTINTOS con declaración o facturación pagada, no hace falta que sean
// seguidos. Con 12 o más puede pedir el mes de cumpleaños sin cobro. "desde" = período de su primera declaración.
const ANTIG_MIN = 12;
function antigCalc(recs) {
  const meses = new Set(); let primera = "";
  (recs || []).forEach(r => {
    const cat = recCatDe(r); if (cat !== "declaracion" && cat !== "facturacion") return;
    if (r.eliminado || (r.pasarela && (r.pasarela.estado === "revision" || r.pasarela.estado === "rechazado")) || r.tipoPago === "DEUDOR" || r.estadoDeuda === "con_deuda") return;
    const k = recPeriodoKey(r) || String(r.fechaISO || "").slice(0, 7); if (!/^\d{4}-\d{2}$/.test(k)) return;
    meses.add(k); if (cat === "declaracion" && (!primera || k < primera)) primera = k;
  });
  if (!primera) primera = [...meses].sort()[0] || "";
  return { pagos: meses.size, desde: primera, desdeTxt: primera ? REC_MESES_CAP[Number(primera.slice(5)) - 1] + " " + primera.slice(0, 4) : "", cumple: meses.size >= ANTIG_MIN };
}
function antigHTML(a) {
  if (!a || !a.pagos) return `<span class="note" style="margin:0">🗓 Sin pagos de declaración o facturación registrados</span>`;
  return `<span style="font-size:13px">🗓 Cliente desde <b>${escape(a.desdeTxt)}</b> · <b>${a.pagos}</b> ${a.pagos === 1 ? "mes pagado" : "meses pagados"}</span> ` +
    (a.cumple ? `<span class="badge ok" title="Tiene ${ANTIG_MIN} o más meses pagados">🎂 Puede usar el beneficio de cumpleaños</span>` : `<span class="badge off" title="El beneficio de cumpleaños pide ${ANTIG_MIN} meses pagados">🎂 Le faltan ${ANTIG_MIN - a.pagos} para el beneficio</span>`);
}
function enListaTrabajo(r, tipo) {
  const cat = recCatDe(r), f = String(r.fechaISO || "").slice(0, 10), per = recPeriodoKey(r);
  // "Nuevo" = registrado en el panel (no viene de la importación) o recepcionado desde el corte:
  // entra a la lista SEA DEL PERÍODO QUE SEA (ej.: alguien que recién paga enero 2025).
  const nuevo = r.origen !== "importado" || f >= LISTA_CORTE.nuevosDesdeFecha;
  if (tipo === "declaracion") return cat === "declaracion" && (nuevo || per >= LISTA_CORTE.declaracionDesdePeriodo);
  if (tipo === "eeff") { const g = recGestionEEFF(r); return cat === "eeff" && (nuevo || (g && g >= LISTA_CORTE.eeffDesdeGestion)); }
  if (tipo === "facturacion") return cat === "facturacion" && (nuevo || per >= LISTA_CORTE.facturacionDesdePeriodo);
  return false;
}
const ESTADOS_TRABAJO = [["pendiente", "Pendiente"], ["en_proceso", "En proceso"], ["entregado", "Entregado"]];
const ESTADOS_FACTURA = [["pendiente", "Pendiente"], ["facturado", "Facturado"]];
const LT_UI = {}; // filtros por lista
// Datos propios de las listas (desde 2026), se cargan una vez por sesión para no gastar lecturas
let LT_DATA = null, LT_AT = 0;
// ---------- CORREO MASIVO (Clientes): aviso a todos los activos o recordatorio a quienes no recepcionaron ----------
// Lo envía el puente con el Gmail de CONTAX (máx. 40 por llamada; Gmail tiene un límite diario).
const CM_PLANTILLAS = {
  activos: { asunto: "Aviso importante de CONTAX", texto: "Estimado/a {nombre}:\n\nEscribe aquí tu aviso.\n\nSaludos cordiales,\nEquipo CONTAX" },
  norec: { asunto: "Recordatorio: declaración de {periodo}", texto: "Estimado/a {nombre}:\n\nTe recordamos que aún no recibimos tu declaración del período {periodo}. Tu fecha de vencimiento es el {vence}, según el último dígito de tu NIT.\n\nPuedes pagar y enviarnos tus facturas desde nuestra pasarela de pagos: https://nummerospanel.contaxbolivia.com/pagos.html?nit={nit}\n\nSi ya lo hiciste, por favor ignora este mensaje.\n\nSaludos cordiales,\nEquipo CONTAX" }
};
// ---------- COMUNICADOS: correos masivos segmentados (pestaña propia, solo admin y supervisor) ----------
// Grupos: todos los activos, los que no recepcionaron la declaración de un período y los que no pagaron el balance
// de la gestión que está a la venta. En «balance» cada cliente recibe SU precio ({precio}): repartidores = la fase
// habilitada para él (como en Recepción y la pasarela); otros rubros = precio de otros rubros.
const CO = { plantillas: [], plSel: {}, borrador: {}, grupo: "balance", per: "", rubro: "", susc: "", precio: "", ADJ: [], imgModo: "adjunto", ver: false, fases: null, pagados: null, cargando: false, msg: "" };
// Subpestañas (v122): cada tema por separado para no mezclar opciones
const CO_TABS = [
  ["aviso", "🖼 Aviso del Portal", "Imagen que aparece en una ventana cuando el cliente entra a su Portal."],
  ["balance", "💰 Cobro del balance", "Correo a los clientes activos que todavía no pagaron el balance de la gestión a la venta. Cada uno recibe su propio precio."],
  ["norec", "📅 Recordatorio de declaración", "Correo a los clientes activos que no recepcionaron su declaración del período que elijas."],
  ["activos", "📢 Comunicado a todos", "Correo a todos los clientes activos (avisos generales, feriados, cambios, novedades)."],
  ["plantillas", "🗂 Plantillas guardadas", "Todos los textos guardados, separados por tipo de correo."],
  ["historial", "🕘 Envíos realizados", "Los correos masivos que ya se enviaron: cuándo, quién, qué asunto y a cuántos clientes."]
];
const CO_ES_CORREO = t => t === "balance" || t === "norec" || t === "activos";
async function renderComunicados() {
  if (!CO.tab) CO.tab = "aviso";
  const v = coCont(); coTabsPintar();
  const t = CO.tab;
  el("co_aviso").style.display = t === "aviso" ? "" : "none";
  v.style.display = t === "aviso" ? "none" : "";
  if (t === "aviso") { avPintar(); return; }
  if (!isAdmin()) { v.innerHTML = `<p class="lead">Solo un administrador o supervisor puede enviar correos masivos y ver sus plantillas.</p>`; return; }
  if (t === "historial") return coHistorial();
  if (t === "plantillas") return coPlantillasTab();
  CO.grupo = t;
  v.innerHTML = `<p class="lead"><span class="cx-spin"></span> Preparando las listas…</p>`;
  if (!CO.per) { const d = new Date(); d.setMonth(d.getMonth() - 1); CO.per = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); }
  try {
    await Promise.all([new Promise(res => bdEnsureLoaded(() => res())), ltLoad()]);
    const [f, res, todos] = await Promise.all([eeffFasesCfg(), eeffReservasScript().catch(() => ({})), recSync()]);
    CO.fases = Object.assign(f, { recs: eeffRecsPorPrecio(f.gestion), res: res || {} });
    await coCargarPlantillas();
    CO.pagados = new Set(todos.filter(r => recValida(r) && recCatDe(r) === "eeff" && eeffGestionDe(r) === String(f.gestion)).map(r => fiNit(r.nit)).filter(Boolean));
  } catch (e) { v.innerHTML = `<p class="msg err">No se pudo preparar la lista: ${escape(e.message || String(e))}</p>`; return; }
  if (CO.tab === t) paintComunicados();
}
async function coCargarPlantillas() {
  try { const d = await getDoc(doc(db, "config", "comunicados")); CO.plantillas = (d.exists() && d.data().plantillas) || []; } catch (e) { CO.plantillas = []; }
}
function coTabsPintar() {
  const box = el("co_tabs"); if (!box) return;
  const info = CO_TABS.find(x => x[0] === CO.tab) || CO_TABS[0];
  box.innerHTML = `<div class="subtabs" style="margin-bottom:6px">${CO_TABS.map(([k, l]) => `<button class="subtab ${CO.tab === k ? "on" : ""}" data-cotab="${k}" type="button">${l}</button>`).join("")}</div>
    ${CO.tab === "aviso" ? "" : `<p class="note" style="margin:0 0 12px">${escape(info[2])}${CO_ES_CORREO(CO.tab) ? " Se envía con el Gmail de CONTAX: ajusta los filtros, revisa la lista y mándate una prueba antes de enviar." : ""}</p>`}`;
  box.querySelectorAll("[data-cotab]").forEach(b => b.onclick = () => {
    if (CO.tab === b.dataset.cotab) return;
    if (CO_ES_CORREO(CO.tab) && el("co_asunto")) { const pl = coBorrador(CO.tab); pl.asunto = el("co_asunto").value; pl.texto = el("co_texto").value; }   // no se pierde lo escrito
    avGuardarCampos();
    CO.tab = b.dataset.cotab; renderComunicados();
  });
}
const CO_GRUPO_TXT = { balance: "💰 Cobro del balance", norec: "📅 Recordatorio de declaración", activos: "📢 Comunicado a todos" };
async function coPlantillasTab() {
  const v = el("co_main");
  v.innerHTML = `<p class="lead"><span class="cx-spin"></span> Cargando plantillas…</p>`;
  await coCargarPlantillas();
  if (CO.tab !== "plantillas") return;
  const puede = isAdminStrict();
  v.innerHTML = Object.keys(CO_GRUPO_TXT).map(g => {
    const l = CO.plantillas.filter(x => x.grupo === g);
    return `<div class="co-card" style="padding:14px;margin-bottom:12px"><b style="font-size:15px">${CO_GRUPO_TXT[g]}</b> <span class="note">· ${l.length} plantilla(s) guardada(s) + la original del sistema</span>
      ${l.length ? `<table style="font-size:13px;margin-top:8px"><thead><tr><th>Nombre</th><th>Asunto</th><th>Mensaje</th><th></th></tr></thead><tbody>${l.map(x => `<tr>
        <td><b>${escape(x.nombre)}</b></td><td>${escape(x.asunto)}</td><td style="color:var(--muted);max-width:420px">${escape(String(x.texto || "").slice(0, 140))}${String(x.texto || "").length > 140 ? "…" : ""}</td>
        <td style="white-space:nowrap"><button class="mini" type="button" data-plusar="${escape(x.id)}">✉️ Usar</button>${puede ? ` <button class="mini" type="button" data-plborrar="${escape(x.id)}">🗑 Borrar</button>` : ""}</td></tr>`).join("")}</tbody></table>`
      : `<p class="note" style="margin:8px 0 0">Todavía no hay plantillas guardadas de este tipo. Se crean desde su pestaña con «💾 Guardar como plantilla».</p>`}</div>`;
  }).join("") + (puede ? "" : `<p class="note">Solo el administrador puede crear, cambiar o borrar plantillas.</p>`) + `<div class="msg" id="copl_msg"></div>`;
  v.querySelectorAll("[data-plusar]").forEach(b => b.onclick = () => {
    const p = CO.plantillas.find(x => x.id === b.dataset.plusar); if (!p) return;
    CO.plSel[p.grupo] = p.id; CO.borrador[p.grupo] = coBase(p.grupo); CO.tab = p.grupo; renderComunicados();
  });
  v.querySelectorAll("[data-plborrar]").forEach(b => b.onclick = async () => {
    const i = CO.plantillas.findIndex(x => x.id === b.dataset.plborrar); if (i < 0 || !confirm("¿Borrar la plantilla «" + CO.plantillas[i].nombre + "»?")) return;
    const quitada = CO.plantillas.splice(i, 1)[0];
    try { await coGuardarPlantillas(); if (CO.plSel[quitada.grupo] === quitada.id) { CO.plSel[quitada.grupo] = ""; CO.borrador[quitada.grupo] = null; } coPlantillasTab(); }
    catch (e) { CO.plantillas.splice(i, 0, quitada); el("copl_msg").className = "msg err"; el("copl_msg").textContent = "No se pudo borrar: " + (e.message || ""); }
  });
}
// Envíos realizados: el puente deja un registro en bdlog («correo_masivo») por cada tanda de hasta 40 correos.
async function coHistorial() {
  const v = el("co_main");
  v.innerHTML = `<p class="lead"><span class="cx-spin"></span> Cargando envíos…</p>`;
  let l = [];
  try { l = (await getDocs(query(collection(db, "bdlog"), where("accion", "==", "correo_masivo"), limit(300)))).docs.map(d => d.data()); }
  catch (e) { v.innerHTML = `<p class="msg err">No se pudo leer el historial: ${escape(e.message || String(e))}</p>`; return; }
  if (CO.tab !== "historial") return;
  l.sort((a, b) => String(b.fechaISO || "").localeCompare(String(a.fechaISO || "")));
  const tipo = g => { g = String(g || ""); return /^balance/.test(g) ? "💰 Balance" : /^norec/.test(g) ? "📅 Declaración " + g.replace(/^norec_?/, "") : /^activos/.test(g) ? "📢 Todos" : /^baja/.test(g) ? "⛔ Baja" : g || "—"; };
  v.innerHTML = l.length ? `<div style="overflow:auto"><table style="font-size:13px"><thead><tr><th>Fecha</th><th>Tipo</th><th>Detalle</th><th>Por</th></tr></thead><tbody>${l.map(x => `<tr>
      <td style="white-space:nowrap">${escape(x.fechaISO ? new Date(x.fechaISO).toLocaleString("es-BO", { dateStyle: "short", timeStyle: "short" }) : "")}</td>
      <td style="white-space:nowrap">${escape(tipo(x.nombre))}</td><td>${escape(x.detalle || "")}</td><td>${escape(x.porNombre || "")}</td></tr>`).join("")}</tbody></table></div>
    <p class="note">Cada fila es una tanda (el Gmail manda de a 40). Las pruebas no se guardan aquí.</p>` : `<p class="note">Todavía no hay envíos registrados.</p>`;
}
// ---------- AVISO EMERGENTE DEL PORTAL DEL CLIENTE (v121) ----------
// Documento público avisos/portal (lo lee cliente.html con aviso-portal.js; reglas: leer todos, escribir solo admin).
// Campos: activo, img (JPEG en data URL, < 900 KB), boton, link, desde, hasta (AAAA-MM-DD), version (cambia al subir otra imagen).
// Si el cliente lo cierra no vuelve a salir en su navegador hasta que haya otra versión.
function coCont() {
  const v = el("v-comunicados");
  if (!el("co_main")) v.innerHTML = `<h1>Comunicados</h1><div id="co_tabs"></div><div id="co_aviso"></div><div id="co_main"></div>`;
  return el("co_main");
}
const AV = { d: null, img: "", cargado: false, msg: "", err: false, guardando: false };
async function avPintar() {
  const box = el("co_aviso"); if (!box) return;
  if (!AV.cargado) {
    box.innerHTML = `<div class="co-card" style="padding:14px;margin-bottom:12px"><span class="cx-spin"></span> Cargando el aviso del Portal…</div>`;
    try { const d = await getDoc(doc(db, "avisos", "portal")); AV.d = d.exists() ? d.data() : {}; AV.cargado = true; }
    catch (e) { box.innerHTML = `<div class="co-card" style="padding:14px;margin-bottom:12px"><b>🖼 Aviso del Portal del Cliente</b><p class="msg err">No se pudo leer el aviso: ${escape(e.message || String(e))}</p></div>`; return; }
  }
  const a = AV.d || {}, puede = isAdminStrict(), img = AV.img || a.img || "", hoy = new Date(Date.now() - 4 * 3600000).toISOString().slice(0, 10);
  const vigente = a.activo && a.img && (!a.desde || hoy >= a.desde) && (!a.hasta || hoy <= a.hasta);
  const estado = !a.img ? "Todavía no hay aviso." : vigente ? "🟢 Se está mostrando a los clientes." : a.activo ? "🟡 Encendido, pero hoy está fuera de las fechas elegidas." : "⚪ Apagado: los clientes no lo ven.";
  const dis = puede ? "" : "disabled";
  box.innerHTML = `<div class="co-card" style="padding:14px;margin-bottom:12px">
    <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><b style="font-size:16px">🖼 Aviso emergente del Portal del Cliente</b><span style="font-size:13px">${estado}</span></div>
    <p class="note" style="margin:6px 0 12px">Imagen que aparece en una ventana cuando el cliente entra a su Portal. Si la cierra, no vuelve a salirle hasta que subas otra imagen.${puede ? "" : " <b>Solo el administrador puede cambiarlo.</b>"}</p>
    <div style="display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start">
      <div style="flex:0 0 auto;text-align:center">
        ${img ? `<img src="${img}" alt="Imagen del aviso" style="display:block;max-height:280px;max-width:180px;border-radius:10px;border:1px solid var(--line)">` : `<div style="width:160px;height:260px;border:2px dashed var(--line);border-radius:10px;display:flex;align-items:center;justify-content:center;color:var(--muted);font-size:13px;padding:10px">Sin imagen</div>`}
        ${AV.img ? `<div style="font-size:12px;color:#C77C2E;margin-top:4px">Imagen nueva sin guardar</div>` : ""}
      </div>
      <div style="flex:1 1 280px;display:flex;flex-direction:column;gap:10px">
        <div class="field" style="margin:0"><label>${img ? "Cambiar la imagen" : "Subir la imagen"} (JPG o PNG; vertical se ve mejor en el celular)</label><input id="av_file" type="file" accept="image/*" ${dis}></div>
        <label style="display:flex;gap:8px;align-items:center;font-weight:600"><input id="av_activo" type="checkbox" ${a.activo ? "checked" : ""} ${dis}> Mostrar el aviso a los clientes</label>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <div class="field" style="margin:0;flex:1 1 160px"><label>Texto del botón (opcional)</label><input id="av_boton" type="text" maxlength="40" placeholder="Asegura tu cupo hoy" value="${escape(a.boton || "")}" ${dis}></div>
          <div class="field" style="margin:0;flex:2 1 240px"><label>Enlace del botón (opcional; sin enlace no hay botón)</label><input id="av_link" type="url" placeholder="https://nummerospanel.contaxbolivia.com/pagos.html" value="${escape(a.link || "")}" ${dis}></div>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <div class="field" style="margin:0"><label>Desde (opcional)</label><input id="av_desde" type="date" value="${escape(a.desde || "")}" ${dis}></div>
          <div class="field" style="margin:0"><label>Hasta (opcional)</label><input id="av_hasta" type="date" value="${escape(a.hasta || "")}" ${dis}></div>
        </div>
        ${puede ? `<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button class="btn" id="av_guardar" ${AV.guardando ? "disabled" : ""}>${AV.guardando ? "Guardando…" : "Guardar aviso"}</button>${img ? `<button class="btn ghost" id="av_ver" type="button">👁 Ver cómo se ve</button>` : ""}</div>` : ""}
        ${a.actualizado ? `<div style="font-size:12px;color:var(--muted)">Última vez: ${escape(new Date(a.actualizado).toLocaleString("es-BO"))}${a.por ? " · " + escape(a.por) : ""}</div>` : ""}
        ${AV.msg ? `<div class="msg ${AV.err ? "err" : "ok"}">${escape(AV.msg)}</div>` : ""}
      </div>
    </div></div>`;
  if (!puede) return;
  el("av_file").onchange = async (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    AV.msg = ""; AV.err = false;
    try { AV.img = await avAchicar(f); } catch (er) { AV.msg = er.message || String(er); AV.err = true; }
    avGuardarCampos(); avPintar();
  };
  el("av_guardar").onclick = avGuardar;
  if (el("av_ver")) el("av_ver").onclick = () => avVistaPrevia();
}
// Guarda en AV.d lo que se escribió en el formulario (para no perderlo al repintar)
function avGuardarCampos() {
  if (!el("av_activo")) return;
  AV.d = Object.assign({}, AV.d, { activo: el("av_activo").checked, boton: el("av_boton").value.trim(), link: el("av_link").value.trim(), desde: el("av_desde").value, hasta: el("av_hasta").value });
}
// Achica la imagen a 1080 px de ancho como máximo y la pasa a JPEG de menos de ~900 KB (cabe en un documento de Firestore)
function avAchicar(file) {
  return new Promise((res, rej) => {
    if (!/^image\//.test(file.type)) return rej(new Error("El archivo no es una imagen."));
    const fr = new FileReader();
    fr.onerror = () => rej(new Error("No se pudo leer la imagen."));
    fr.onload = () => {
      const im = new Image();
      im.onerror = () => rej(new Error("No se pudo abrir la imagen."));
      im.onload = () => {
        const k = Math.min(1, 1080 / im.width), c = document.createElement("canvas");
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
        let q = 0.85, url = c.toDataURL("image/jpeg", q);
        while (url.length > 900000 && q > 0.4) { q -= 0.08; url = c.toDataURL("image/jpeg", q); }
        if (url.length > 900000) return rej(new Error("La imagen es muy pesada aun achicada. Prueba con otra más liviana."));
        res(url);
      };
      im.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}
async function avGuardar() {
  avGuardarCampos();
  const a = AV.d || {}, img = AV.img || a.img || "";
  AV.err = true;
  if (!img) { AV.msg = "Primero sube la imagen."; return avPintar(); }
  if (a.link && !/^https:\/\//i.test(a.link)) { AV.msg = "El enlace debe empezar con https://"; return avPintar(); }
  if (a.desde && a.hasta && a.hasta < a.desde) { AV.msg = "La fecha «Hasta» es anterior a «Desde»."; return avPintar(); }
  const nuevo = {
    activo: !!a.activo, img, boton: a.boton || "", link: a.link || "", desde: a.desde || "", hasta: a.hasta || "",
    version: AV.img || !a.version ? String(Date.now()) : String(a.version),
    actualizado: new Date().toISOString(), por: (ME && ME.email) || ""
  };
  AV.guardando = true; AV.msg = ""; avPintar();
  try {
    await setDoc(doc(db, "avisos", "portal"), nuevo);
    AV.d = nuevo; AV.img = ""; AV.err = false;
    AV.msg = nuevo.activo ? "Guardado. Los clientes lo verán al entrar a su Portal." : "Guardado. El aviso está apagado.";
  } catch (e) { AV.err = true; AV.msg = "No se pudo guardar: " + (e.message || String(e)); }
  AV.guardando = false; avPintar();
}
// Muestra el aviso como lo verá el cliente (con lo que está en pantalla, aunque no esté guardado)
function avVistaPrevia() {
  avGuardarCampos();
  const a = AV.d || {}, img = AV.img || a.img; if (!img) return;
  const bg = document.createElement("div");
  bg.style = "position:fixed;inset:0;z-index:300;background:rgba(3,10,25,.72);display:flex;align-items:center;justify-content:center;padding:14px";
  bg.innerHTML = `<div style="position:relative;display:flex;flex-direction:column;align-items:center;gap:10px;max-width:min(460px,100%);max-height:100%">
    <img src="${img}" alt="" style="display:block;max-width:100%;max-height:calc(100vh - 110px);border-radius:14px;box-shadow:0 18px 50px rgba(0,0,0,.45);background:#fff">
    <button type="button" data-x style="position:absolute;top:-8px;right:-8px;width:40px;height:40px;border-radius:50%;border:2px solid #fff;background:#0A1A3A;color:#fff;font-size:20px;cursor:pointer">✕</button>
    ${/^https:\/\//i.test(a.link || "") ? `<span style="display:block;width:100%;text-align:center;background:#0A1A3A;color:#fff;border:2px solid #fff;border-radius:12px;padding:13px 16px;font-weight:700;font-size:17px">${escape(a.boton || "Ver más")}</span>` : ""}
  </div>`;
  const cerrar = () => { bg.remove(); document.removeEventListener("keydown", tecla); };
  const tecla = e => { if (e.key === "Escape") cerrar(); };
  bg.onclick = e => { if (e.target === bg || e.target.hasAttribute("data-x")) cerrar(); };
  document.addEventListener("keydown", tecla); document.body.appendChild(bg);
}
// Precio del balance para este cliente (0 = todas las fases agotadas)
function coPrecio(c) {
  const F = CO.fases; if (!F) return { precio: 0, fase: "" };
  if (!esRepartidorCli(c)) return { precio: Number(F.otros) || 0, fase: "Otros rubros" };
  const a = eeffEstadoFases(F.cupos, F.recs, F.res, c).activa;
  return a ? { precio: Number(a.precio) || 0, fase: a.nombre } : { precio: 0, fase: "Fases agotadas" };
}
// v176 · Comunicados por Telegram: los de la lista (con o sin correo) cuyo NIT vinculó su Telegram al bot de clientes
function coTgDest(L) {
  if (!CO.tgNits) return [];
  const v = new Set(), out = [];
  L.con.concat(L.sinCorreo).forEach(x => { if (x.nit && CO.tgNits.has(String(x.nit)) && !v.has(x.nit)) { v.add(x.nit); out.push(x); } });
  return out;
}
async function coTgCargar() {
  if (CO.tgNits !== undefined) return; CO.tgNits = null;
  try {
    const url = await recibosUrlGet(); if (!url) throw new Error("sin puente");
    const idToken = await auth.currentUser.getIdToken();
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "admin_tg_masivo", op: "vinculados", idToken }) }).then(x => x.json());
    CO.tgNits = r.ok ? new Set((r.nits || []).map(String)) : false;
  } catch (e) { CO.tgNits = false; }
  if (el("co_tg")) paintComunicados();
}
function coLista() {
  let L = BD.filter(bdIsActivo);
  if (CO.rubro) L = L.filter(c => CO.rubro === "rep" ? esRepartidorCli(c) : !esRepartidorCli(c));
  if (CO.susc) L = L.filter(c => bdSuscDe(c) === CO.susc);
  if (CO.grupo === "norec") {
    const nits = new Set(LT_DATA.filter(r => recCatDe(r) === "declaracion" && recPeriodoKey(r) === CO.per).map(r => fiNit(r.nit)).filter(Boolean));
    L = L.filter(c => !nits.has(fiNit(bdV(c, "nit"))));
  }
  if (CO.grupo === "balance") L = L.filter(c => !CO.pagados.has(fiNit(bdV(c, "nit"))));
  const vistos = new Set(), con = [], sinCorreo = [], sinPrecio = [], porPrecio = {};
  L.forEach(c => {
    const p = CO.grupo === "balance" ? coPrecio(c) : { precio: 0, fase: "" };
    const x = { correo: String(bdV(c, "correo") || "").trim().toLowerCase(), nombre: bdV(c, "nombre") || bdV(c, "razon") || "", nit: fiNit(bdV(c, "nit")), rep: esRepartidorCli(c), precio: p.precio, fase: p.fase };
    if (CO.grupo === "balance") { if (!p.precio) { sinPrecio.push(x); return; } porPrecio[p.precio] = (porPrecio[p.precio] || 0) + 1; if (CO.precio && String(p.precio) !== CO.precio) return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x.correo)) { sinCorreo.push(x); return; }
    if (vistos.has(x.correo)) return; vistos.add(x.correo); con.push(x);
  });
  return { con, sinCorreo, sinPrecio, porPrecio };
}
const CO_ORIGINAL = Object.assign({}, CM_PLANTILLAS, {
  balance: { asunto: "Tus Estados Financieros {gestion}: Bs {precio}", texto: "Estimado/a {nombre}:\n\nTe recordamos que aún no registramos el pago de tus Estados Financieros (balance) de la gestión {gestion}.\n\nTu precio hoy es de Bs {precio}, vigente hasta agotar cupos.\n\nPuedes pagar con QR desde nuestra pasarela, donde siempre verás el precio vigente: https://nummerospanel.contaxbolivia.com/pagos.html?nit={nit}\n\nSi ya lo pagaste, por favor ignora este mensaje.\n\nSaludos cordiales,\nEquipo CONTAX" }
});
// Plantilla elegida para el grupo ("" = la original del sistema) y el borrador que se está escribiendo
function coBase(g) { const id = CO.plSel[g] || "", p = id && CO.plantillas.find(x => x.id === id); return p ? { asunto: p.asunto, texto: p.texto } : Object.assign({}, CO_ORIGINAL[g]); }
function coBorrador(g) { if (!CO.borrador[g]) CO.borrador[g] = coBase(g); return CO.borrador[g]; }
async function coGuardarPlantillas() { await setDoc(doc(db, "config", "comunicados"), { plantillas: CO.plantillas, actualizado: new Date().toISOString(), por: (ME && ME.email) || "" }); }
function coLlenar(t, c) {
  const v = CO.grupo === "norec" && CO.per ? cmVencimiento(c.nit, CO.per) : null;
  return String(t).replace(/\{nombre\}/g, primerNombreCM(c.nombre)).replace(/\{cliente\}/g, c.nombre || "").replace(/\{periodo\}/g, CO.per ? recPeriodoTxt(CO.per) : "")
    .replace(/\{vence\}/g, v ? djFechaTxt(v.iso) : "día de tu vencimiento").replace(/\{nit\}/g, c.nit || "")
    .replace(/\{precio\}/g, c.precio ? String(c.precio) : "").replace(/\{gestion\}/g, CO.fases ? CO.fases.gestion : "");
}
function paintComunicados() {
  const v = coCont(), L = coLista(), pl = coBorrador(CO.grupo), F = CO.fases;
  const plGrupo = CO.plantillas.filter(x => x.grupo === CO.grupo), ej = L.con[0] || { nombre: "Juan Pérez", nit: "1234567", precio: 250 };
  const sel = (id, opts, val) => `<select id="${id}">${opts.map(([k, t]) => `<option value="${k}" ${String(val) === k ? "selected" : ""}>${escape(t)}</option>`).join("")}</select>`;
  const vars = ["{nombre}", "{cliente}", "{nit}"].concat(CO.grupo === "norec" ? ["{periodo}", "{vence}"] : CO.grupo === "balance" ? ["{precio}", "{gestion}"] : []).concat(CO.imgModo === "dentro" ? ["{imagen}"] : []);
  v.innerHTML = `<div class="co-card" style="padding:14px;margin-bottom:12px">
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
        ${CO.grupo === "norec" ? `<div class="field" style="margin:0"><label>Período a declarar</label><input id="co_per" type="month" value="${CO.per}"></div>` : ""}
        <div class="field" style="margin:0"><label>Rubro</label>${sel("co_rubro", [["", "Todos"], ["rep", "Repartidores"], ["otros", "Otros rubros"]], CO.rubro)}</div>
        <div class="field" style="margin:0"><label>Tipo de suscriptor</label>${sel("co_susc", [["", "Todos"], [SUSC_DECL, "De declaración"], [SUSC_FACT, "De facturación"]], CO.susc)}</div>
        ${CO.grupo === "balance" ? `<div class="field" style="margin:0"><label>Precio del balance</label>${sel("co_precio", [["", "Todos los precios"]].concat(Object.keys(L.porPrecio).sort((a, b) => a - b).map(k => [k, "Bs " + k + " (" + L.porPrecio[k] + ")"])), CO.precio)}</div>` : ""}
      </div>
      ${CO.grupo === "balance" ? `<p class="note" style="margin:10px 0 0">Gestión <b>${escape(F.gestion)}</b> (la que está a la venta en la pasarela). Ya pagaron: <b>${CO.pagados.size}</b>. Cada cliente recibe su propio precio: repartidores = la fase habilitada para él${F.cupos.length ? "" : ""}; otros rubros = Bs ${escape(String(F.otros))}.${L.sinPrecio.length ? ` <b style="color:#B4453C">${L.sinPrecio.length} sin precio (fases agotadas): no se les envía.</b>` : ""}</p>` : ""}
    </div>
    <div class="note" style="margin:0 0 12px;padding:8px 10px;border:1px solid var(--line);border-radius:8px">Se enviará a <b>${L.con.length}</b> clientes con correo${L.sinCorreo.length ? ` (<b>${L.sinCorreo.length}</b> sin correo válido)` : ""}. <a href="#" id="co_verl">${CO.ver ? "Ocultar" : "Ver"} la lista</a>
      ${CO.ver ? `<div style="max-height:320px;overflow:auto;margin-top:8px"><table style="font-size:12px"><thead><tr><th>Cliente</th><th>NIT</th><th>Correo</th><th>Rubro</th>${CO.grupo === "balance" ? '<th style="text-align:right">Precio</th>' : ""}</tr></thead><tbody>
        ${L.con.map(x => `<tr><td>${escape(x.nombre)}${fichaOjo(x.nit)}</td><td class="mono">${escape(x.nit)}</td><td>${escape(x.correo)}</td><td>${x.rep ? "Repartidor" : "Otro rubro"}</td>${CO.grupo === "balance" ? `<td class="mono" style="text-align:right"><b>Bs ${x.precio}</b><div style="color:var(--muted)">${escape(x.fase)}</div></td>` : ""}</tr>`).join("")}</tbody></table></div>` : ""}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end;margin:0 0 10px">
      <div class="field" style="margin:0;flex:1;min-width:220px"><label>Plantilla</label><select id="co_pl"><option value="">Original del sistema</option>${plGrupo.map(x => `<option value="${escape(x.id)}" ${CO.plSel[CO.grupo] === x.id ? "selected" : ""}>${escape(x.nombre)}</option>`).join("")}</select></div>
      <button class="btn sec" id="co_reset" style="border:1px solid var(--line)" title="Volver al texto de la plantilla elegida">↺ Restablecer</button>
      ${isAdminStrict() ? `<button class="btn sec" id="co_guardar" style="border:1px solid var(--line)">💾 Guardar como plantilla</button>${CO.plSel[CO.grupo] ? `<button class="btn sec" id="co_actualizar" style="border:1px solid var(--line)">Actualizar plantilla</button><button class="btn sec" id="co_borrar" style="border:1px solid var(--line)" title="Borrar esta plantilla">🗑</button>` : ""}` : ""}
    </div>
    <div class="field"><label>Asunto</label><input id="co_asunto" value="${escape(pl.asunto)}"></div>
    <div class="field"><label>Mensaje</label><textarea id="co_texto" style="min-height:220px;font-family:inherit">${escape(pl.texto)}</textarea>
      <div class="note" style="margin:4px 0 0">Variables (toca una para ponerla donde está el cursor; cada cliente recibe sus propios datos): ${vars.map(x => `<button class="mini co-var" type="button" data-var="${x}">${x}</button>`).join(" ")}<br><b>{nombre}</b> = primer nombre · <b>{cliente}</b> = nombre completo. El enlace con <b>{nit}</b> también se arma solo para cada cliente.</div></div>
    <div class="field"><label>Vista previa · así le llega a <b>${escape(ej.nombre || "un cliente")}</b></label>
      <div id="co_prev" style="border:1px dashed var(--line);border-radius:8px;padding:10px 12px;white-space:pre-wrap;font-size:13px;line-height:19px"></div></div>
    <div class="field"><label>Adjuntos (PDF o imágenes · opcional)</label><input type="file" id="co_adj" multiple accept="application/pdf,image/*">
      <div style="display:flex;gap:14px;flex-wrap:wrap;margin:6px 0 2px;font-size:13px"><label style="display:flex;gap:6px;align-items:center"><input type="radio" name="co_imod" value="adjunto" ${CO.imgModo === "dentro" ? "" : "checked"}> Imágenes como archivo adjunto</label><label style="display:flex;gap:6px;align-items:center"><input type="radio" name="co_imod" value="dentro" ${CO.imgModo === "dentro" ? "checked" : ""}> Imágenes dentro del mensaje</label></div>
      ${CO.imgModo === "dentro" ? `<div class="note" style="margin:0 0 4px">La imagen sale donde escribas <b>{imagen}</b> en el mensaje (en medio del texto). Si no lo escribes, sale debajo del título. Los PDF siempre van como adjunto.</div>` : ""}
      <div class="note" style="margin:4px 0 0">${CO.ADJ.length ? CO.ADJ.map((a, i) => `📎 ${escape(a.nombre)} (${Math.round(a.kb)} KB) <a href="#" data-qadj="${i}">quitar</a>`).join("<br>") : "Hasta 5 archivos y 7 MB en total."}</div></div>
    <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;align-items:center;margin-top:10px">
      <span class="msg" id="co_msg" style="margin:0 auto 0 0">${CO.msg}</span>
      <button class="btn sec" id="co_prueba" style="border:1px solid var(--line)">Enviarme una prueba</button>
      <button class="btn" id="co_env" ${L.con.length ? "" : "disabled"}>Enviar a ${L.con.length}</button>
    </div>
    <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;align-items:center;margin:8px 0 80px;padding-top:8px;border-top:1px dashed var(--line)">
      <span class="note" style="margin:0 auto 0 0">📲 <b>Telegram</b> (bot de clientes, gratis e instantáneo): ${CO.tgNits == null ? '<span class="cx-spin"></span> revisando quién lo vinculó…' : CO.tgNits === false ? "no se pudo revisar (¿falta conectar el bot de clientes en Configuración?)" : `<b>${coTgDest(L).length}</b> de esta lista vincularon su Telegram (tienen o no correo). Llega el mismo asunto y mensaje, con los adjuntos.`}</span>
      <button class="btn sec" id="co_tg" style="border:1px solid var(--line)" ${CO.tgNits && coTgDest(L).length ? "" : "disabled"}>📲 Enviar por Telegram a ${CO.tgNits ? coTgDest(L).length : 0}</button>
    </div>`;
  CO.msg = "";
  const $ = id => v.querySelector("#" + id), msg = $("co_msg");
  const prev = () => { $("co_prev").innerHTML = `<b>${escape(coLlenar($("co_asunto").value, ej))}</b>\n\n` + escape(coLlenar($("co_texto").value, ej)).replace(/\{imagen\}/g, CO.imgModo === "dentro" && CO.ADJ.some(x => /^image\//.test(x.mime)) ? '<span style="display:block;margin:6px 0;padding:18px;border:1px dashed var(--line);border-radius:8px;text-align:center;color:var(--muted)">🖼 aquí va la imagen</span>' : ""); };
  const guardarTxt = () => { pl.asunto = $("co_asunto").value; pl.texto = $("co_texto").value; prev(); };
  prev();
  v.querySelectorAll(".co-var").forEach(b => b.onclick = () => { const t = $("co_texto"), a = t.selectionStart, z = t.selectionEnd; t.value = t.value.slice(0, a) + b.dataset.var + t.value.slice(z); t.focus(); t.selectionStart = t.selectionEnd = a + b.dataset.var.length; guardarTxt(); });
  $("co_pl").onchange = () => { CO.plSel[CO.grupo] = $("co_pl").value; CO.borrador[CO.grupo] = coBase(CO.grupo); paintComunicados(); };
  $("co_reset").onclick = () => { CO.borrador[CO.grupo] = coBase(CO.grupo); paintComunicados(); };
  if ($("co_guardar")) $("co_guardar").onclick = async () => {
    const nombre = (prompt("Nombre de la plantilla (ej.: Balance repartidores fase 1):") || "").trim(); if (!nombre) return;
    const id = "pl" + Date.now();
    CO.plantillas.push({ id, nombre: nombre.slice(0, 80), grupo: CO.grupo, asunto: $("co_asunto").value, texto: $("co_texto").value });
    try { await coGuardarPlantillas(); CO.plSel[CO.grupo] = id; CO.msg = "✓ Plantilla guardada."; } catch (e) { CO.plantillas.pop(); CO.msg = "No se pudo guardar: " + escape(e.message || ""); }
    paintComunicados();
  };
  if ($("co_actualizar")) $("co_actualizar").onclick = async () => {
    const p = CO.plantillas.find(x => x.id === CO.plSel[CO.grupo]); if (!p || !confirm("¿Reemplazar la plantilla «" + p.nombre + "» con este texto?")) return;
    const viejo = { asunto: p.asunto, texto: p.texto }; p.asunto = $("co_asunto").value; p.texto = $("co_texto").value;
    try { await coGuardarPlantillas(); CO.msg = "✓ Plantilla actualizada."; } catch (e) { Object.assign(p, viejo); CO.msg = "No se pudo guardar: " + escape(e.message || ""); }
    paintComunicados();
  };
  if ($("co_borrar")) $("co_borrar").onclick = async () => {
    const i = CO.plantillas.findIndex(x => x.id === CO.plSel[CO.grupo]); if (i < 0 || !confirm("¿Borrar la plantilla «" + CO.plantillas[i].nombre + "»?")) return;
    const quitada = CO.plantillas.splice(i, 1)[0];
    try { await coGuardarPlantillas(); CO.plSel[CO.grupo] = ""; CO.borrador[CO.grupo] = coBase(CO.grupo); CO.msg = "Plantilla borrada."; } catch (e) { CO.plantillas.splice(i, 0, quitada); CO.msg = "No se pudo borrar: " + escape(e.message || ""); }
    paintComunicados();
  };
  const cambia = (id, k) => { if ($(id)) $(id).onchange = () => { guardarTxt(); CO[k] = $(id).value; if (k === "grupo" || k === "rubro" || k === "susc") CO.precio = ""; paintComunicados(); }; };
  cambia("co_grupo", "grupo"); cambia("co_per", "per"); cambia("co_rubro", "rubro"); cambia("co_susc", "susc"); cambia("co_precio", "precio");
  $("co_verl").onclick = e => { e.preventDefault(); guardarTxt(); CO.ver = !CO.ver; paintComunicados(); };
  $("co_asunto").oninput = guardarTxt; $("co_texto").oninput = guardarTxt;
  v.querySelectorAll('[name="co_imod"]').forEach(r => r.onchange = () => { guardarTxt(); CO.imgModo = r.value; paintComunicados(); });
  $("co_adj").onchange = async () => {
    for (const f of [...($("co_adj").files || [])]) {
      if (!/^image\/|application\/pdf/.test(f.type)) { CO.msg = escape(f.name) + ": solo PDF o imágenes."; continue; }
      if (CO.ADJ.length >= 5) { CO.msg = "Máximo 5 archivos."; break; }
      if (CO.ADJ.reduce((t, a) => t + a.kb, 0) + f.size / 1024 > 7 * 1024) { CO.msg = "Los adjuntos pasan de 7 MB en total."; break; }
      const b64 = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] || ""); r.onerror = no; r.readAsDataURL(f); });
      CO.ADJ.push({ nombre: f.name, mime: f.type, b64, kb: f.size / 1024 });
    }
    guardarTxt(); paintComunicados();
  };
  v.querySelectorAll("[data-qadj]").forEach(a => a.onclick = e => { e.preventDefault(); CO.ADJ.splice(Number(a.dataset.qadj), 1); guardarTxt(); paintComunicados(); });
  const etiqueta = CO.grupo + (CO.grupo === "balance" ? "_" + F.gestion + (CO.precio ? "_" + CO.precio : "") : CO.grupo === "norec" ? "_" + CO.per : "");
  const mandar = async (dest, prueba) => {
    const url = await recibosUrlGet(); if (!url) throw new Error("Falta la URL del puente en Configuración.");
    const asunto = $("co_asunto").value.trim(), texto = $("co_texto").value.trim();
    if (!asunto || !texto) throw new Error("Escribe el asunto y el mensaje.");
    if (CO.grupo === "balance" && !/\{precio\}/.test(asunto + texto) && !CO.precio) throw new Error("El mensaje no tiene {precio} y la lista mezcla precios: agrega {precio} o elige un solo precio.");
    let env = 0, fall = [];
    for (let i = 0; i < dest.length; i += 40) {
      const grupoL = dest.slice(i, i + 40).map(c => ({ correo: c.correo, asunto: coLlenar(asunto, prueba || c), texto: coLlenar(texto, prueba || c) }));
      msg.className = "msg"; msg.innerHTML = `<span class="cx-spin"></span> Enviando… ${env} de ${dest.length}`;
      const idToken = await auth.currentUser.getIdToken();
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "admin_correo_masivo", idToken, grupo: etiqueta, prueba: !!prueba, lista: grupoL, imgModo: CO.imgModo, adjuntos: CO.ADJ.map(a => ({ nombre: a.nombre, mime: a.mime, b64: a.b64 })) }) }).then(x => x.json());
      if (!r.ok) throw new Error(r.error || "No se pudo enviar.");
      env += r.enviados; fall = fall.concat(r.fallidos || []);
      if (r.limite) { fall.push({ correo: "", error: "Gmail llegó a su límite de hoy: faltaron " + (dest.length - env) + " correos. Vuelve a intentar mañana." }); break; }
    }
    return { env, fall };
  };
  $("co_prueba").onclick = async () => {
    const b = $("co_prueba"); b.disabled = true;
    try { const ej = L.con[0] || { nombre: ME.name || "", nit: "", precio: 0 }; const o = await mandar([{ correo: ME.email }], ej); msg.className = o.env ? "msg ok" : "msg err"; msg.textContent = o.env ? "✓ Prueba enviada a " + ME.email + " (con los datos de " + (ej.nombre || "un cliente") + ")." : "No se envió: " + ((o.fall[0] || {}).error || ""); }
    catch (e) { msg.className = "msg err"; msg.textContent = e.message; }
    b.disabled = false;
  };
  if (CO.tgNits === undefined) coTgCargar();
  let confirmarTg = false;
  $("co_tg").onclick = async () => {
    const b = $("co_tg"), dest = coTgDest(L);
    if (!dest.length) return;
    if (!confirmarTg) { confirmarTg = true; b.textContent = "¿Seguro? Toca otra vez para enviar por Telegram a " + dest.length; b.style.background = "var(--danger)"; b.style.color = "#fff"; return; }
    const asunto = $("co_asunto").value.trim(), texto = $("co_texto").value.trim();
    if (!asunto || !texto) { msg.className = "msg err"; msg.textContent = "Escribe el asunto y el mensaje."; return; }
    if (CO.grupo === "balance" && !/\{precio\}/.test(asunto + texto) && !CO.precio) { msg.className = "msg err"; msg.textContent = "El mensaje no tiene {precio} y la lista mezcla precios: agrega {precio} o elige un solo precio."; return; }
    b.disabled = true;
    try {
      const url = await recibosUrlGet(); if (!url) throw new Error("Falta la URL del puente en Configuración.");
      let env = 0, fall = [];
      for (let i = 0; i < dest.length; i += 40) {
        msg.className = "msg"; msg.innerHTML = `<span class="cx-spin"></span> Enviando por Telegram… ${i} de ${dest.length}`;
        const lista = dest.slice(i, i + 40).map(c => ({ nit: c.nit, asunto: coLlenar(asunto, c), texto: coLlenar(texto, c) }));
        const idToken = await auth.currentUser.getIdToken();
        const r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "admin_tg_masivo", op: "enviar", idToken, grupo: etiqueta, lista, adjuntos: CO.ADJ.map(a => ({ nombre: a.nombre, mime: a.mime, b64: a.b64 })) }) }).then(x => x.json());
        if (!r.ok) throw new Error(r.error || "No se pudo enviar.");
        env += r.enviados; fall = fall.concat(r.fallidos || []);
      }
      msg.className = fall.length ? "msg err" : "msg ok";
      msg.innerHTML = `✓ Telegram: enviados <b>${env}</b> mensajes a ${dest.length} clientes.` + (fall.length ? ` Fallaron ${fall.length} (ej.: ${escape(fall.slice(0, 3).map(f => f.nit + " — " + f.error).join("; "))}; puede que hayan bloqueado al bot).` : "");
      b.textContent = "Enviado por Telegram";
    } catch (e) { msg.className = "msg err"; msg.textContent = e.message; b.disabled = false; }
  };
  let confirmar = false;
  $("co_env").onclick = async () => {
    const b = $("co_env");
    if (!confirmar) { confirmar = true; b.textContent = "¿Seguro? Toca otra vez para enviar a " + L.con.length; b.style.background = "var(--danger)"; b.style.borderColor = "var(--danger)"; return; }
    b.disabled = true; $("co_prueba").disabled = true;
    try {
      const o = await mandar(L.con, null);
      msg.className = o.fall.length ? "msg err" : "msg ok";
      msg.innerHTML = `✓ Enviados: <b>${o.env}</b> de ${L.con.length}.` + (o.fall.length ? ` No se enviaron ${o.fall.length}: ` + o.fall.slice(0, 5).map(f => escape((f.correo ? f.correo + " — " : "") + f.error)).join("; ") : "");
      b.textContent = "Enviado";
      CO.borrador[CO.grupo] = coBase(CO.grupo); CO.ADJ = [];   // el próximo comunicado empieza desde la plantilla
      const nb = coBorrador(CO.grupo); $("co_asunto").value = nb.asunto; $("co_texto").value = nb.texto; prev();
    } catch (e) { msg.className = "msg err"; msg.textContent = e.message; b.disabled = false; $("co_prueba").disabled = false; }
  };
}
function primerNombreCM(n) { const t = String(n || "").trim(); if (!t) return "cliente"; return t.split(/\s+/).slice(0, 2).map(p => p.charAt(0) + p.slice(1).toLowerCase()).join(" "); }
let LT_TODOS = [];   // v160 · todas las recepciones válidas (sin corte de fecha), para «Último pago»
async function ltLoad(force) {
  try {
    const todos = (await recSync()).filter(recValida);
    LT_TODOS = todos;
    LT_DATA = todos.filter(r => String(r.fechaISO || "") >= LISTA_CORTE.eeffDesdeFecha); LT_AT = Date.now();
  } catch (e) { if (!LT_DATA) LT_DATA = []; alert("No se pudo cargar la lista: " + (e.code || e.message)); }
}
async function renderListaTrabajo(tipo, viewId, titulo) {
  el(viewId).innerHTML = `<h1>${escape(titulo)}</h1><p class="lead"><span class="cx-spin"></span> Cargando…</p>`;
  await ltLoad();
  paintListaTrabajo(tipo, viewId, titulo);
}
function ltFila(r, campo, estados, canEdit) {
  const est = r[campo] || "pendiente";
  const ctrl = canEdit
    ? `<select class="mini" data-lt="${r.id}" data-campo="${campo}">${estados.map(([v, l]) => `<option value="${v}" ${v === est ? "selected" : ""}>${l}</option>`).join("")}</select>`
    : `<span class="badge ${est === "entregado" || est === "facturado" ? "ok" : "off"}">${escape((estados.find(e => e[0] === est) || [0, est])[1])}</span>`;
  return ctrl;
}
function ltBindEstados(root, repaint) {
  root.querySelectorAll("[data-lt]").forEach(sel => sel.onchange = async () => {
    const id = sel.dataset.lt, campo = sel.dataset.campo, val = sel.value;
    try {
      await setDoc(doc(db, "recepciones", id), { [campo]: val, [campo + "At"]: serverTimestamp(), [campo + "Por"]: (ME && ME.uid) || "", _upd: Date.now() }, { merge: true });
      rcPoner(id, { [campo]: val });
      [LT_DATA || [], RECEP].forEach(arr => { const r = arr.find(x => x.id === id); if (r) r[campo] = val; });
      repaint();
    } catch (e) { alert("No se pudo guardar el estado."); }
  });
}
function paintListaTrabajo(tipo, viewId, titulo) {
  const canEdit = canEditClientes();
  const ui = LT_UI[tipo] || (LT_UI[tipo] = { q: "", est: "", per: "" });
  const base = LT_DATA.filter(r => enListaTrabajo(r, tipo) && fijoOk(r.nit));
  const perDe = r => tipo === "eeff" ? recGestionEEFF(r) : recPeriodoKey(r);
  const perTxt = k => tipo === "eeff" ? (k ? "Gestión " + k : "—") : recPeriodoTxt(k);
  const periodos = [...new Set(base.map(perDe).filter(Boolean))].sort().reverse();
  let list = base;
  if (ui.per) list = list.filter(r => perDe(r) === ui.per);
  if (ui.est) list = list.filter(r => (r.estadoTrabajo || "pendiente") === ui.est);
  if (ui.q) { const q = ui.q.toLowerCase(); list = list.filter(r => [r.clienteNombre, r.nit, r.detalleServicio, r.mesRecepcion, r.nroRecepcion, r.atencion].join(" ").toLowerCase().includes(q)); }
  list = list.slice().sort((a, b) => (b.fechaISO || "").localeCompare(a.fechaISO || ""));
  const cnt = k => base.filter(r => (r.estadoTrabajo || "pendiente") === k).length;
  const rows = list.map(r => `<tr>
      <td class="mono">${escape(r.fecha || fmtFecha(r.fechaISO))}</td>
      <td class="mono">${escape(String(r.nroRecepcion || "—"))}</td>
      <td><b>${escape(r.clienteNombre || "—")}</b>${fichaOjo(r.nit)}<div style="color:var(--muted);font-size:12px">NIT ${escape(String(r.nit || "—"))}${r.rubro ? " · " + escape(r.rubro) : ""}</div></td>
      <td>${escape(r.detalleServicio || r.servicio || "—")}</td>
      <td>${escape(perTxt(perDe(r)))}</td>
      <td>${ltFila(r, "estadoTrabajo", ESTADOS_TRABAJO, canEdit)}</td></tr>`).join("");
  const nota = tipo === "declaracion"
    ? "Declaraciones mensuales del período <b>Octubre 2026</b> en adelante, más todo lo que se recepcione desde ahora. Lo anterior ya está culminado."
    : "Estados financieros de la <b>gestión 2026</b> en adelante, más todo balance que se recepcione desde ahora aunque sea de una gestión anterior (ej.: alguien que recién hace su gestión 2024).";
  el(viewId).innerHTML = `<h1>${escape(titulo)}</h1>
    <p class="lead">${nota}</p>
    <div class="kpis">
      <div class="kpi"><div class="n">${base.length}</div><div class="l">Total</div></div>
      <div class="kpi"><div class="n" style="color:var(--warn)">${cnt("pendiente")}</div><div class="l">Pendientes</div></div>
      <div class="kpi"><div class="n">${cnt("en_proceso")}</div><div class="l">En proceso</div></div>
      <div class="kpi"><div class="n" style="color:var(--ok)">${cnt("entregado")}</div><div class="l">Entregados</div></div>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 12px">
      ${periodos.length ? `<select id="lt_per"><option value="">Todos los períodos</option>${periodos.map(k => `<option value="${k}" ${k === ui.per ? "selected" : ""}>${perTxt(k)}</option>`).join("")}</select>` : ""}
      <select id="lt_est"><option value="">Todos los estados</option>${ESTADOS_TRABAJO.map(([v, l]) => `<option value="${v}" ${v === ui.est ? "selected" : ""}>${l}</option>`).join("")}</select>
      <input id="lt_q" placeholder="Buscar cliente, NIT, detalle…" value="${escape(ui.q)}" style="flex:1;min-width:200px">
    </div>
    <div style="overflow:auto"><table><thead><tr><th>Fecha rec.</th><th>N° Rec</th><th>Cliente</th><th>Detalle</th><th>${tipo === "eeff" ? "Gestión" : "Período"}</th><th>Estado</th></tr></thead>
    <tbody>${rows || `<tr><td colspan="6" style="color:var(--muted)">No hay registros con este filtro.</td></tr>`}</tbody></table></div>`;
  const root = el(viewId), repaint = () => paintListaTrabajo(tipo, viewId, titulo);
  if (el("lt_per")) el("lt_per").onchange = e => { ui.per = e.target.value; repaint(); };
  el("lt_est").onchange = e => { ui.est = e.target.value; repaint(); };
  el("lt_q").oninput = e => { ui.q = e.target.value; clearTimeout(LT_UI._t); LT_UI._t = setTimeout(() => { repaint(); const q = el("lt_q"); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }, 250); };
  ltBindEstados(root, repaint);
}

// ---------- ESTADOS FINANCIEROS (formato de la hoja "Balance2025") ----------
// Cada fila = una recepción de BALANCE. El avance se guarda en la misma recepción con campos "ee_…".
const EE_SEG_REC = ["", "MENSAJE ENV", "ENV AL GRUPO", "NO RESPONDIÓ NADA AL RESPECTO", "FINALIZADO"];
const EE_COLS = [
  ["resp", "Responsable", "resp"], ["iniciado", "Iniciado", "si"], ["rcv", "RCV / Ventas", "si"], ["comp", "Compensaciones", "si"], ["ajustes", "Ajustes", "si"],
  ["pdf", "PDF", "si"], ["arch605", "Archivos 605", "si"], ["firma", "Firma contador", "si"], ["pagadoCont", "Pagado contador", "si"], ["f500emerg", "F500 emergencia", "si"],
  ["f500", "Form-500", "sel", ["", "SI", "RECTIFICADO"]], ["f605", "Form-605", "si"], ["resultado", "Resultado", "sel", ["", "UTILIDAD", "PERDIDA"]],
  ["importe", "Importe utilidad / pérdida", "num"], ["iue", "IUE", "num"], ["iueComp", "IUE a compensar", "si"], ["finalizado", "Finalizado", "si"],
  ["coment", "Comentarios", "txt"], ["respCli", "Respuesta cliente", "si"], ["segCli", "Seguimiento cliente", "sel", EE_SEG_REC], ["wa", "Enviado WhatsApp", "si"]
];
// Etapas que se cuentan en el seguimiento (avance / restante)
const EE_ETAPAS = [["iniciado", "Iniciado"], ["rcv", "RCV / Ventas"], ["comp", "Compensaciones"], ["ajustes", "Ajustes"], ["pdf", "PDF"], ["arch605", "Archivos 605"], ["f500", "Form-500"], ["f605", "Form-605"], ["finalizado", "Finalizado"]];
const EE_UI = { q: "", g: "", resp: "", av: "", res: "", sort: "nro", dir: 1, full: false, fijar: (() => { try { return Number(localStorage.getItem("ee-fijar") || 2); } catch (e) { return 2; } })() };
const eeSi = v => !!v && v !== "NO";
function eeNum(v) { if (v === "" || v == null) return null; const n = typeof v === "number" ? v : arqNum(v); return isNaN(n) ? null : n; }
function eeMoney(v) { const n = eeNum(v); return n == null ? "" : n.toLocaleString("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
// Meses de actividad dentro de la gestión ("Tiene Gestión Anterior" si abrió el NIT antes)
function eeTiempo(fechaNit, gestion) {
  const f = recFechaISO(fechaNit), g = Number(gestion); if (!f || !g) return f ? "" : "Revisar";
  const y = Number(f.slice(0, 4)), m = Number(f.slice(5, 7));
  if (y < g) return "Tiene Gestión Anterior"; if (y > g) return "Revisar";
  return String(12 - m + 1);
}
function eeAvance(r) { return EE_ETAPAS.filter(([k]) => eeSi(r["ee_" + k])).length; }
async function renderListaEEFF() {
  el("v-eeff").innerHTML = `<h1>Estados Financieros (EEFF)</h1><p class="lead"><span class="cx-spin"></span> Cargando…</p>`;
  await Promise.all([ltLoad(), new Promise(res => bdEnsureLoaded(() => res())), USERS.length ? 0 : getDocs(collection(db, "users")).then(sn => { if (!USERS.length) sn.forEach(d => USERS.push({ ...d.data(), uid: d.id })); }).catch(() => {})]);
  paintListaEEFF();
}
function eeDatos() {
  const base = LT_DATA.filter(r => enListaTrabajo(r, "eeff"));
  // N° correlativo por gestión, en orden de recepción (BALANCE GENERAL2026/1, /2…)
  const porG = {};
  base.slice().sort((a, b) => String(a.fechaISO || "").localeCompare(String(b.fechaISO || ""))).forEach(r => { const g = recGestionEEFF(r) || "—"; porG[g] = (porG[g] || 0) + 1; r._eeN = porG[g]; r._eeG = g; });
  const bdPorNit = {}; BD.forEach(c => { const n = String(bdV(c, "nit")).replace(/\D/g, ""); if (n) bdPorNit[n] = c; });
  base.forEach(r => { r._bd = bdPorNit[String(r.nit || "").replace(/\D/g, "")] || null; });
  return base;
}
function paintListaEEFF() {
  const canEdit = canEditClientes(), verClave = canEdit, ui = EE_UI;
  const base = eeDatos();
  const gestiones = [...new Set(base.map(r => r._eeG))].sort().reverse();
  const resps = [...new Set(base.map(r => r.ee_resp).filter(Boolean).concat(USERS.filter(u => u.active !== false).map(u => String(u.name || "").split(" ")[0].toUpperCase()).filter(Boolean)))].sort();
  let list = base;
  list = list.filter(r => fijoOk(r.nit));
  if (ui.g) list = list.filter(r => r._eeG === ui.g);
  if (ui.resp) list = list.filter(r => (r.ee_resp || "") === (ui.resp === "-" ? "" : ui.resp));
  if (ui.av === "sin") list = list.filter(r => !eeSi(r.ee_iniciado) && !eeSi(r.ee_finalizado));
  else if (ui.av === "curso") list = list.filter(r => eeSi(r.ee_iniciado) && !eeSi(r.ee_finalizado));
  else if (ui.av === "fin") list = list.filter(r => eeSi(r.ee_finalizado));
  if (ui.res) list = list.filter(r => (r.ee_resultado || "") === (ui.res === "-" ? "" : ui.res));
  if (ui.q) { const q = ui.q.toLowerCase(); list = list.filter(r => [r.clienteNombre, r.nit, r.ee_coment, r.ee_resp, r.clienteCorreo, "bg" + r._eeG + "/" + r._eeN].join(" ").toLowerCase().includes(q)); }
  const val = { nro: r => r._eeG + String(r._eeN).padStart(5, "0"), cliente: r => String(r.clienteNombre || "").toUpperCase(), avance: r => eeAvance(r), importe: r => eeNum(r.ee_importe) || 0, fecha: r => String(r.fechaISO || "") };
  const fv = val[ui.sort] || val.nro;
  list = list.slice().sort((a, b) => { const x = fv(a), y = fv(b); return (typeof x === "number" ? x - y : String(x).localeCompare(String(y))) * ui.dir; });
  // ---- Seguimiento (como la hoja "Seguimiento") ----
  const tot = list.length;
  const etapa = k => list.filter(r => k === "f500" ? !!r.ee_f500 : eeSi(r["ee_" + k])).length;
  const util = list.filter(r => r.ee_resultado === "UTILIDAD"), perd = list.filter(r => r.ee_resultado === "PERDIDA");
  const iueTot = list.reduce((a, r) => a + (eeNum(r.ee_iue) || 0), 0);
  const seg = `<div class="formcard" style="max-width:none;margin:0 0 14px">
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px">
      <div class="kpi" style="flex:1;min-width:140px"><div class="n">${tot}</div><div class="l">Balances en la lista</div></div>
      <div class="kpi" style="flex:1;min-width:140px"><div class="n" style="color:var(--ok)">${etapa("finalizado")}</div><div class="l">Finalizados</div></div>
      <div class="kpi" style="flex:1;min-width:140px"><div class="n" style="color:#B4453C">${util.length}</div><div class="l">Con utilidad (informar al cliente)</div></div>
      <div class="kpi" style="flex:1;min-width:140px"><div class="n">${perd.length}</div><div class="l">Con pérdida</div></div>
      <div class="kpi" style="flex:1;min-width:140px"><div class="n">${money(iueTot)}</div><div class="l">IUE total</div></div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px">${EE_ETAPAS.map(([k, l]) => { const a = etapa(k), pct = tot ? Math.round(a / tot * 100) : 0; return `<div style="background:var(--panel2);border:1px solid var(--line);border-radius:10px;padding:8px 10px"><div style="display:flex;justify-content:space-between;font-size:12px"><b>${escape(l)}</b><span class="mono">${a}/${tot}</span></div><div style="height:6px;border-radius:6px;background:var(--line);margin:6px 0 4px;overflow:hidden"><i style="display:block;height:100%;width:${pct}%;background:${pct === 100 ? "var(--ok)" : "var(--sage)"}"></i></div><div style="font-size:11px;color:var(--muted)">Avance ${a} · Restante ${tot - a}</div></div>`; }).join("")}</div></div>`;
  // ---- Tabla ----
  const ord = (k, l, st) => `<th class="th-ord${ui.sort === k ? " on" : ""}" data-eeo="${k}" ${st || ""}>${escape(l)}<span class="ord">${ui.sort === k ? (ui.dir > 0 ? ORD_UP : ORD_DN) : ORD_NO}</span></th>`;
  const celda = (r, [k, l, t, o]) => {
    const v = r["ee_" + k] == null ? "" : r["ee_" + k], id = r.id;
    if (t === "si") return `<td style="text-align:center"><button class="ee-si${eeSi(v) ? " on" : ""}" data-ee="${id}" data-k="${k}" ${canEdit ? "" : "disabled"} title="${escape(l)}">${eeSi(v) ? "SI" : ""}</button></td>`;
    if (!canEdit) return `<td${t === "num" ? ' class="mono" style="text-align:right"' : ""}>${escape(t === "num" ? eeMoney(v) : v)}</td>`;
    if (t === "sel") return `<td><select class="ee-in" data-ee="${id}" data-k="${k}" style="min-width:${k === "segCli" ? 170 : 100}px;${k === "resultado" ? (v === "UTILIDAD" ? "color:#B4453C;font-weight:700" : v === "PERDIDA" ? "font-weight:700" : "") : ""}">${o.map(x => `<option value="${escape(x)}" ${x === v ? "selected" : ""}>${escape(x || "—")}</option>`).join("")}</select></td>`;
    if (t === "resp") return `<td><input class="ee-in" data-ee="${id}" data-k="${k}" list="ee_resps" value="${escape(v)}" style="width:110px;text-transform:uppercase"></td>`;
    if (t === "num") return `<td><input class="ee-in mono" data-ee="${id}" data-k="${k}" inputmode="decimal" value="${escape(eeMoney(v))}" style="width:110px;text-align:right${k === "importe" && eeNum(v) < 0 ? ";color:#B4453C" : ""}"></td>`;
    return `<td><input class="ee-in" data-ee="${id}" data-k="${k}" value="${escape(v)}" style="width:220px"></td>`;
  };
  const rows = list.map(r => {
    const c = r._bd, pass = c ? bdV(c, "password") : "", fNit = c ? bdV(c, "fechaNit") : (r.aperturaNit || "");
    return `<tr${eeSi(r.ee_finalizado) ? ' style="background:rgba(46,125,91,.07)"' : ""}>
      <td class="mono" style="white-space:nowrap">BG${escape(r._eeG)}/${r._eeN}</td>
      <td><b>${escape(r.clienteNombre || "—")}</b>${fichaOjo(r.nit)}<div style="font-size:11px;color:var(--muted)">${escape(r.detalleServicio || "")}${r.pasarela && r.pasarela.balance ? " · " + escape(r.pasarela.balance) : ""}</div></td>
      <td class="mono">${escape(String(r.nit || ""))}</td>
      <td style="font-size:12px">${escape(r.clienteCorreo || (c ? bdV(c, "correo") : ""))}</td>
      <td class="mono" style="font-size:12px">${pass ? (verClave ? `<span class="ee-pass" data-p="${escape(pass)}" title="Toca para ver">••••••</span>` : "••••••") : ""}</td>
      <td class="mono" style="text-align:right">${escape(c ? bdV(c, "capital") : "")}</td>
      <td class="mono">${escape(fNit)}</td>
      <td style="font-size:12px">${escape(eeTiempo(fNit, r._eeG))}</td>
      ${EE_COLS.map(col => celda(r, col)).join("")}
      <td class="mono" style="text-align:center">${eeAvance(r)}/${EE_ETAPAS.length}</td></tr>`;
  }).join("");
  el("v-eeff").innerHTML = `<div id="ee_wrap" class="${ui.full ? "rec-full" : ""}"><h1 style="margin-bottom:4px">Estados Financieros (EEFF)</h1>
    <p class="lead">Lista y seguimiento de balances, con las mismas columnas de la hoja <b>Balance2025</b>. Los cambios se guardan solos y se ven en el Sistema Contable.</p>
    ${seg}
    <div class="toolbar" style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px;align-items:center">
      <select id="ee_g"><option value="">Todas las gestiones</option>${gestiones.map(g => `<option ${g === ui.g ? "selected" : ""}>${escape(g)}</option>`).join("")}</select>
      <select id="ee_resp"><option value="">Todos los responsables</option><option value="-" ${ui.resp === "-" ? "selected" : ""}>Sin responsable</option>${resps.map(x => `<option ${x === ui.resp ? "selected" : ""}>${escape(x)}</option>`).join("")}</select>
      <select id="ee_av"><option value="">Todo el avance</option><option value="sin" ${ui.av === "sin" ? "selected" : ""}>Sin iniciar</option><option value="curso" ${ui.av === "curso" ? "selected" : ""}>En curso</option><option value="fin" ${ui.av === "fin" ? "selected" : ""}>Finalizados</option></select>
      <select id="ee_res"><option value="">Utilidad y pérdida</option><option ${ui.res === "UTILIDAD" ? "selected" : ""}>UTILIDAD</option><option ${ui.res === "PERDIDA" ? "selected" : ""}>PERDIDA</option><option value="-" ${ui.res === "-" ? "selected" : ""}>Sin resultado</option></select>
      <input id="ee_q" placeholder="Buscar cliente, NIT, comentario…" value="${escape(ui.q)}" style="flex:1;min-width:200px">
      <select id="ee_fijar" title="Columnas que se quedan quietas al deslizar"><option value="0">Fijar: ninguna</option>${["N°", "Cliente", "NIT"].map((l, i) => `<option value="${i + 1}" ${ui.fijar === i + 1 ? "selected" : ""}>Fijar hasta: ${l}</option>`).join("")}</select>
      <button class="btn sec" id="ee_xls" style="border:1px solid var(--line)">Exportar Excel</button>
      <button class="btn sec" id="ee_full" style="border:1px solid var(--line);display:inline-flex;gap:6px;align-items:center">${ui.full ? ICO_FULLX + "Salir" : ICO_FULL + "Pantalla completa"}</button>
      <button class="btn sec" id="ee_rel" style="border:1px solid var(--line)">Actualizar</button>
    </div>
    <datalist id="ee_resps">${resps.map(x => `<option value="${escape(x)}">`).join("")}</datalist>
    <div class="bd-scroll" style="max-height:${ui.full ? "calc(100vh - 330px)" : "70vh"}"><table class="bd-table" id="ee_tabla"><thead><tr>
      ${ord("nro", "N°")}${ord("cliente", "Cliente")}<th>NIT</th><th>Correo</th><th>Contraseña</th><th>Capital</th><th>Apertura NIT</th><th>Tiempo</th>
      ${EE_COLS.map(([k, l, t]) => k === "importe" ? ord("importe", l, 'style="text-align:right"') : `<th${t === "si" ? ' style="text-align:center"' : ""}>${escape(l)}</th>`).join("")}${ord("avance", "Avance", 'style="text-align:center"')}
    </tr></thead><tbody>${rows || `<tr><td colspan="${EE_COLS.length + 9}" style="color:var(--muted)">No hay balances con estos filtros.</td></tr>`}</tbody></table></div>
    <p class="note">Toca una casilla para marcar <b>SI</b>. Al marcar <b>Iniciado</b> el balance pasa a "En proceso" y al marcar <b>Finalizado</b> pasa a "Entregado" (también en el Sistema Contable). Al escribir el importe, el resultado y el IUE (25% de la utilidad) se llenan solos.</p></div>
    <style>.ee-si{width:34px;height:26px;border-radius:6px;border:1.5px solid var(--line);background:var(--panel);color:#fff;font-size:11px;font-weight:800;cursor:pointer}.ee-si.on{background:var(--ok);border-color:var(--ok)}.ee-si:disabled{cursor:default}
    .ee-in{height:30px;padding:2px 6px;font-size:12.5px;border:1px solid var(--line);border-radius:6px;background:var(--panel);color:var(--txt)}.ee-pass{cursor:pointer;color:var(--muted)}</style>`;
  const repaint = () => { const sc = document.querySelector("#ee_wrap .bd-scroll"), x = sc ? sc.scrollLeft : 0, y = sc ? sc.scrollTop : 0; paintListaEEFF(); const s2 = document.querySelector("#ee_wrap .bd-scroll"); if (s2) { s2.scrollLeft = x; s2.scrollTop = y; } };
  [["ee_g", "g"], ["ee_resp", "resp"], ["ee_av", "av"], ["ee_res", "res"]].forEach(([id, k]) => el(id).onchange = e => { ui[k] = e.target.value; paintListaEEFF(); });
  el("ee_q").oninput = e => { ui.q = e.target.value; clearTimeout(EE_UI._t); EE_UI._t = setTimeout(() => { paintListaEEFF(); const q = el("ee_q"); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }, 300); };
  el("ee_fijar").onchange = e => { ui.fijar = Number(e.target.value) || 0; try { localStorage.setItem("ee-fijar", String(ui.fijar)); } catch (er) {} tablaFijarCols(el("ee_tabla"), ui.fijar); };
  el("ee_full").onclick = () => { ui.full = !ui.full; try { if (ui.full && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); if (!ui.full && document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (e) {} paintListaEEFF(); };
  el("ee_rel").onclick = async () => { LT_DATA = null; await renderListaEEFF(); };
  el("ee_xls").onclick = () => eeExportar(list);
  el("v-eeff").querySelectorAll("th[data-eeo]").forEach(th => th.onclick = () => { const k = th.dataset.eeo; if (ui.sort === k) ui.dir = -ui.dir; else { ui.sort = k; ui.dir = k === "cliente" || k === "nro" ? 1 : -1; } repaint(); });
  el("v-eeff").querySelectorAll(".ee-pass").forEach(sp => sp.onclick = () => { sp.textContent = sp.textContent === "••••••" ? sp.dataset.p : "••••••"; });
  el("v-eeff").querySelectorAll(".ee-si").forEach(b => b.onclick = () => { const r = LT_DATA.find(x => x.id === b.dataset.ee); if (!r) return; eeGuardar(r, b.dataset.k, eeSi(r["ee_" + b.dataset.k]) ? "" : "SI", repaint); });
  el("v-eeff").querySelectorAll(".ee-in").forEach(inp => inp.onchange = () => {
    const r = LT_DATA.find(x => x.id === inp.dataset.ee); if (!r) return;
    let v = inp.value.trim(); if (inp.dataset.k === "resp") v = v.toUpperCase();
    if (inp.dataset.k === "importe" || inp.dataset.k === "iue") { const n = eeNum(v); v = n == null ? "" : n; }
    eeGuardar(r, inp.dataset.k, v, repaint);
  });
  requestAnimationFrame(() => tablaFijarCols(el("ee_tabla"), ui.fijar));
}
async function eeGuardar(r, k, v, repaint) {
  const datos = { ["ee_" + k]: v, ee_editadoPor: (ME && (ME.name || ME.email)) || "", ee_editadoAt: Date.now(), _upd: Date.now() };
  // Automáticos: resultado e IUE según el importe; estado de trabajo según Iniciado / Finalizado
  if (k === "importe" && v !== "") { datos.ee_resultado = v < 0 ? "PERDIDA" : "UTILIDAD"; datos.ee_iue = v > 0 ? Math.round(v * 25) / 100 : 0; }
  if (k === "finalizado") datos.estadoTrabajo = v ? "entregado" : (eeSi(r.ee_iniciado) ? "en_proceso" : "pendiente");
  if (k === "iniciado" && !eeSi(r.ee_finalizado)) datos.estadoTrabajo = v ? "en_proceso" : "pendiente";
  const antes = {}; Object.keys(datos).forEach(x => antes[x] = r[x]);
  Object.assign(r, datos); repaint();
  try { await setDoc(doc(db, "recepciones", r.id), datos, { merge: true }); rcPoner(r.id, datos); }
  catch (e) { Object.assign(r, antes); repaint(); alert("No se pudo guardar: " + (e.code || e.message)); }
}
async function eeExportar(list) {
  try {
    const X = await arqLoadXLSX();
    const filas = [["Nro", "CLIENTE", "NIT", "CORREO", "CAPITAL", "FECHA DE APERTURA NIT", "TIEMPO", ...EE_COLS.map(c => c[1].toUpperCase()), "AVANCE"]];
    list.forEach(r => { const c = r._bd, fNit = c ? bdV(c, "fechaNit") : ""; filas.push(["BALANCE GENERAL" + r._eeG + "/" + r._eeN, r.clienteNombre || "", String(r.nit || ""), r.clienteCorreo || (c ? bdV(c, "correo") : ""), c ? bdV(c, "capital") : "", fNit, eeTiempo(fNit, r._eeG), ...EE_COLS.map(([k, , t]) => t === "num" ? (eeNum(r["ee_" + k]) == null ? "" : eeNum(r["ee_" + k])) : (r["ee_" + k] || "")), eeAvance(r) + "/" + EE_ETAPAS.length]); });
    const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(filas), "Balances");
    X.writeFile(wb, "Lista-EEFF-" + new Date().toISOString().slice(0, 10) + ".xlsx");
  } catch (e) { alert("No se pudo exportar: " + (e.message || e)); }
}

// ---------- DECLARACIONES (formato BD_DDJJ) ----------
// Cada fila = una recepción de DECLARACIÓN MENSUAL. El equipo llena RCV → Declaración → Seguimiento.
// Los datos se guardan en la misma recepción con campos "dj_…".
const DJ_EQUIPO_DEF = ["LUIS", "ALEJANDRA", "CARELIS", "ENRIQUE", "AILYN", "SOLEDAD", "KEVIN", "OTRO"];
const DJ_ESTADO_RCV = ["", "Falta Factura", "Se rechazaron facturas", "Esperando Facturas Manuales", "Usuario y Contraseña Incorrecta", "Otro"];
const DJ_RESP_CLIENTE = ["", "Esperando respuesta", "Declarar", "Facturas en el Buzón", "Enviará Facturas", "No respondió, Declarar"];
const DJ_PAGO_IMP = ["", "SI", "NO", "No Corresponde Pagar"];
const DJ_ESTADOS = [
  ["pendiente", "Pendiente", "off"],
  ["rcv", "RCV en curso", "mut"],
  ["falta_declarar", "Falta declarar", "danger"],
  ["terminado", "Terminado", "ok"],
  ["externo", "Lo declaró el cliente", "mut"]
];
// v183: «externo» = el cliente (u otro contador) ya presentó la declaración; para nosotros cuenta como hecha.
function djHecho(k) { return k === "terminado" || k === "externo"; }
const DJ_EXT_MOTIVOS = ["Lo declaró su otro contador", "Lo declaró el cliente por su cuenta", "No esperó y lo presentó antes", "Ya no requiere la declaración de este mes"];
// Estado: si alguien lo fijó a mano se respeta; si no, se calcula solo con lo llenado
function djEstado(r) {
  if (r.dj_estado && DJ_ESTADOS.some(e => e[0] === r.dj_estado)) return r.dj_estado;
  if (r.dj_fechaDeclaracion || r.dj_declaradoPor) return "terminado";
  if (r.dj_rcvFinalizado) return "falta_declarar";
  if (r.dj_rcvIniciado || r.dj_rcvConsolidado || r.dj_rcvPor) return "rcv";
  return "pendiente";
}
// Calculadora tributaria (régimen general): IVA 13% (F200) e IT 3% (F400) compensable con IUE
function djCalcular(d) {
  const n = x => { const v = arqNum(x); return isNaN(v) ? 0 : v; };
  const r2 = x => Math.round(x * 100) / 100;
  const ventas = n(d.ventas), compras = n(d.compras), cfAnterior = n(d.cfAnterior), iue = n(d.iue);
  const debito = r2(ventas * 0.13), credito = r2(compras * 0.13);
  const difIva = r2(debito - credito - cfAnterior);           // > 0 a pagar ; < 0 saldo a favor
  const ivaPagar = difIva > 0 ? difIva : 0, cfSiguiente = difIva < 0 ? r2(-difIva) : 0;
  const itBruto = r2(ventas * 0.03);
  const itPagar = r2(Math.max(0, itBruto - iue)), iueSobrante = r2(Math.max(0, iue - itBruto));
  return { hayDatos: String(d.ventas || "").trim() !== "" || String(d.compras || "").trim() !== "", ventas, compras, cfAnterior, iue, debito, credito, difIva, ivaPagar, cfSiguiente, itBruto, itPagar, iueSobrante, total: r2(ivaPagar + itPagar) };
}
function djEstadoBadge(k) { const e = DJ_ESTADOS.find(x => x[0] === k) || DJ_ESTADOS[0]; return `<span class="badge ${e[2]}">${e[1]}</span>`; }
function djYo() { const n = (ME && (ME.name || ME.email || "")) || ""; return n.split(/[\s@]/)[0].toUpperCase(); }
function djEquipo() { const yo = djYo(); return yo && DJ_EQUIPO_DEF.indexOf(yo) < 0 ? [yo].concat(DJ_EQUIPO_DEF) : DJ_EQUIPO_DEF.slice(); }
function djHoy() { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function djFechaTxt(iso) { if (!iso) return ""; const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso); }
// Tipo de declaración según el detalle: Sin Mov., Manuales, Electrónicas, Mixtas, F110 u Otros (v183)
const DJ_TIPOS_DECL = [["sinmov", "Sin Mov."], ["manual", "Manuales"], ["electr", "Electrónicas"], ["mixta", "Mixtas"], ["f110", "F110"], ["otros", "Otros"]];
function djTipoDecl(r) {
  const d = recNormTxt(r.detalleServicio || "");
  if (/SIN MOVIMIENTO/.test(d)) return "sinmov";
  if (/\b110\b|DEPENDIENTE/.test(d)) return "f110";
  if (/MIXTA/.test(d)) return "mixta";
  if (/MANUAL/.test(d)) return "manual";
  if (/ELECTR/.test(d)) return "electr";
  return "otros";
}
const DJ_UI = { q: "", est: "faltan", tipo: "", per: "", resp: "", tab: "lista", agr: "periodo", orden: "", urg: false };
// Período vigente = el mes anterior al actual (en diciembre se declara noviembre). Sus plazos son los que corren este mes;
// los períodos más antiguos ya están fuera de plazo (multa RCV 100 UFV, F200 50 UFV y F400 50 UFV).
function djPerVigente() { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); }
// Agrupa estados para el resumen: En proceso = RCV en curso + Falta declarar; Entregado = Terminado
function djGrupo(k) { return djHecho(k) ? "entregado" : (k === "rcv" || k === "falta_declarar") ? "en_proceso" : "pendiente"; }
function djResumenHTML(base, conDinero) {
  const tot = l => {
    const o = { n: l.length, bs: 0, pendiente: 0, en_proceso: 0, entregado: 0 };
    l.forEach(r => { o.bs += Number(r.importe) || 0; o[djGrupo(djEstado(r))]++; });
    return o;
  };
  const T = tot(base);
  const pct = (a, b) => b ? Math.round(a / b * 100) + "%" : "—";
  const keyDe = r => DJ_UI.agr === "periodo" ? recPeriodoKey(r) : String(r.fechaISO || "").slice(0, 7);
  const grupos = {};
  base.forEach(r => { const k = keyDe(r) || "sin"; (grupos[k] = grupos[k] || []).push(r); });
  const keys = Object.keys(grupos).sort().reverse();
  const fila = (lbl, o) => `<tr><td><b>${lbl}</b></td><td class="mono" style="text-align:right">${o.n}</td>${conDinero ? `<td class="mono" style="text-align:right">${money(o.bs)}</td>` : ""}
    <td class="mono" style="text-align:right;color:var(--warn)">${o.pendiente}</td><td class="mono" style="text-align:right">${o.en_proceso}</td>
    <td class="mono" style="text-align:right;color:var(--ok)">${o.entregado}</td>
    <td style="min-width:120px"><div style="height:8px;background:var(--panel2);border-radius:20px;overflow:hidden"><i style="display:block;height:100%;width:${o.n ? Math.round(o.entregado / o.n * 100) : 0}%;background:var(--ok)"></i></div><div class="note" style="margin:2px 0 0">${pct(o.entregado, o.n)} entregado</div></td></tr>`;
  return `
    ${conDinero ? "" : `<p class="lead">Declaraciones recepcionadas desde la migración a Firebase (período Octubre 2026 en adelante y todo lo nuevo).</p>`}
    <div class="kpis">
      <div class="kpi"><div class="n">${T.n}</div><div class="l">Recepcionadas para declarar</div></div>
      ${conDinero ? `<div class="kpi"><div class="n" style="font-size:22px">${money(T.bs)}</div><div class="l">Total recepcionado</div></div>` : ""}
      <div class="kpi"><div class="n" style="color:var(--warn)">${T.pendiente}</div><div class="l">Pendientes</div></div>
      <div class="kpi"><div class="n">${T.en_proceso}</div><div class="l">En proceso</div></div>
      <div class="kpi"><div class="n" style="color:var(--ok)">${T.entregado}</div><div class="l">Entregados</div></div>
    </div>
    <div style="display:flex;gap:8px;align-items:center;margin:0 0 10px;flex-wrap:wrap"><h3 style="margin:0 auto 0 0">Por mes</h3>
      <select id="dj_agr"><option value="periodo" ${DJ_UI.agr === "periodo" ? "selected" : ""}>Por período a declarar</option><option value="recepcion" ${DJ_UI.agr === "recepcion" ? "selected" : ""}>Por mes en que se recepcionó</option></select></div>
    <div style="overflow:auto"><table><thead><tr><th>Mes</th><th style="text-align:right">Recepcionadas</th>${conDinero ? `<th style="text-align:right">Total Bs</th>` : ""}<th style="text-align:right">Pendientes</th><th style="text-align:right">En proceso</th><th style="text-align:right">Entregados</th><th>Avance</th></tr></thead>
    <tbody>${keys.map(k => fila(k === "sin" ? "Sin mes" : recPeriodoTxt(k), tot(grupos[k]))).join("") || `<tr><td colspan="7" class="note">Sin datos todavía.</td></tr>`}</tbody>
    ${keys.length > 1 ? `<tfoot>${fila("TOTAL", T)}</tfoot>` : ""}</table></div>
    <p class="note">En proceso = RCV en curso + Falta declarar · Entregado = Terminado.</p>`;
}
// Video tutorial de la pestaña (vive en EdiThor → Claude → Videos tutoriales → carpeta TUTORIALES)
const DJ_TUTORIAL = "https://edithornummeros.contaxbolivia.com/tutoriales/panel-declaraciones.mp4";
// El botón del tutorial va en la misma fila que las subpestañas (v182)
function djCabecera() { return ""; }
// Abre un video tutorial en una ventana; se cierra con ✕, Escape o tocando afuera
function verTutorial(url, titulo) {
  const bg = document.createElement("div");
  bg.style = "position:fixed;inset:0;background:rgba(0,0,0,.7);z-index:120;display:flex;align-items:center;justify-content:center;padding:20px";
  bg.innerHTML = `<div style="background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:14px;width:1100px;max-width:96vw">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin:0 0 10px"><h3 style="margin:0">${escape(titulo)}</h3><button class="mini" type="button" data-x>✕</button></div>
    <video src="${escape(url)}" controls autoplay playsinline style="width:100%;max-height:78vh;border-radius:8px;background:#000;display:block"></video>
    <div class="note" style="margin:8px 0 0">Si no carga, ábrelo aquí: <a href="${escape(url)}" target="_blank" rel="noopener">${escape(url)}</a></div></div>`;
  const cerrar = () => { const v = bg.querySelector("video"); if (v) v.pause(); bg.remove(); document.removeEventListener("keydown", tecla); };
  const tecla = e => { if (e.key === "Escape") cerrar(); };
  bg.onclick = e => { if (e.target === bg || e.target.closest("[data-x]")) cerrar(); };
  document.addEventListener("keydown", tecla);
  document.body.appendChild(bg);
}
async function renderDDJJ() {
  el("v-declaraciones").innerHTML = `<h1>Declaraciones</h1><p class="lead"><span class="cx-spin"></span> Cargando…</p>`;
  await Promise.all([ltLoad(), new Promise(res => bdEnsureLoaded(() => res()))]);
  paintDDJJ();
}
function paintDDJJ() {
  const base = LT_DATA.filter(r => enListaTrabajo(r, "declaracion") && fijoOk(r.nit));
  const periodos = [...new Set(base.map(recPeriodoKey).filter(Boolean))].sort().reverse();
  let list = base;
  if (DJ_UI.per) list = list.filter(r => recPeriodoKey(r) === DJ_UI.per);
  if (DJ_UI.est === "faltan") list = list.filter(r => !djHecho(djEstado(r)));
  else if (DJ_UI.est) list = list.filter(r => djEstado(r) === DJ_UI.est);
  if (DJ_UI.resp) list = list.filter(r => r.dj_rcvPor === DJ_UI.resp || r.dj_declaradoPor === DJ_UI.resp);
  // v183 · filtro por tipo de declaración (según el detalle del servicio)
  const tiposCnt = {}; list.forEach(r => { const t = djTipoDecl(r); tiposCnt[t] = (tiposCnt[t] || 0) + 1; });
  const tiposTot = list.length;
  if (DJ_UI.tipo) list = list.filter(r => djTipoDecl(r) === DJ_UI.tipo);
  if (DJ_UI.q) { const q = DJ_UI.q.toLowerCase(); list = list.filter(r => [r.clienteNombre, r.nit, r.clienteId, r.detalleServicio, r.mesRecepcion, r.nroRecepcion, r.rubro].join(" ").toLowerCase().includes(q)); }
  // Vencimientos (v181): RCV hasta el 9 y declaración día 13 + último dígito del NIT, corridos a día hábil
  // Solo el período vigente tiene cuenta regresiva; los anteriores ya están fuera de plazo (con multa).
  const vig = djPerVigente();
  const vto = r => { const est = djEstado(r), per = recPeriodoKey(r), term = djHecho(est);
    if (term || !per || per > vig) return { min: 9999 };
    if (per < vig) return { tarde: true, rcvTarde: !r.dj_rcvFinalizado, min: 9998 };
    const rcv = !r.dj_rcvFinalizado ? vtoRcv(per) : null, dec = cmVencimiento(r.nit, per);
    const f = [rcv, dec].filter(Boolean).map(v => vtoFaltan(v.iso)); return { rcv, dec, min: f.length ? Math.min(...f) : 9999 }; };
  const vtoCelda = v => v.tarde ? `<span style="font-size:11px;color:var(--danger);font-weight:700" title="Período anterior: ya está fuera de plazo">⛔ Fuera de plazo</span><div style="font-size:10.5px;color:var(--muted)">multa ${v.rcvTarde ? "RCV 100 + " : ""}F200 50 + F400 50 UFV</div>`
    : (vtoBadge("RCV", v.rcv, "El RCV se hace hasta el 9 de cada mes, para todos") + vtoBadge("Decl.", v.dec, "Vencimiento según el último dígito del NIT (13 + dígito)")) || `<span style="color:var(--muted)">—</span>`;
  const urgentes = base.filter(r => vto(r).min <= 2);
  if (DJ_UI.urg) list = list.filter(r => vto(r).min <= 2);
  list = list.slice().sort((a, b) => (DJ_UI.orden === "vence" ? vto(a).min - vto(b).min : 0) || (a.fechaISO || "").localeCompare(b.fechaISO || "") || String(a.hora || "").localeCompare(String(b.hora || "")));
  const cnt = k => base.filter(r => djEstado(r) === k).length;
  const ck = v => v ? `<span style="color:var(--ok);font-weight:700">✓</span>` : `<span style="color:var(--muted)">·</span>`;
  const rows = list.map((r, i) => `<tr class="dj-row" data-id="${r.id}" style="cursor:pointer">
      <td class="mono dj-fijo1">${i + 1}</td>
      <td class="dj-cli dj-fijo2"><b title="${escape(r.clienteNombre || "")}">${escape(r.clienteNombre || "—")}</b>${fichaOjo(r.nit)}${iueBadge(r.nit)}<div style="color:var(--muted);font-size:11.5px">NIT ${escape(String(r.nit || "—"))}${r.clienteId ? " · ID " + escape(String(r.clienteId)) : ""} · ${escape(r.rubro || "")}</div></td>
      <td class="dj-cut" style="font-size:12px" title="${escape(r.detalleServicio || "")}">${escape(r.detalleServicio || "—")}<div style="color:var(--muted);font-size:11px">${escape(r.fecha || djFechaTxt(r.fechaISO))}</div></td>
      <td>${escape(recPeriodoTxt(recPeriodoKey(r)))}</td>
      <td>${vtoCelda(vto(r))}</td>
      <td>${escape(r.dj_rcvPor || "—")}</td>
      <td style="text-align:center">${ck(r.dj_rcvIniciado)} ${ck(r.dj_rcvFinalizado)}${r.dj_rcvConsolidado ? `<div style="font-size:10.5px;color:var(--ok);font-weight:700" title="Consolidado sin multa">CONSOL.</div>` : ""}</td>
      <td class="dj-cut" style="font-size:12px" title="${escape([r.dj_estadoRcv, r.dj_respuestaCliente].filter(Boolean).join(" · "))}">${escape(r.dj_estadoRcv || "")}${r.dj_respuestaCliente ? `<div style="color:var(--muted);font-size:11px">${escape(r.dj_respuestaCliente)}</div>` : ""}</td>
      <td>${escape(r.dj_declaradoPor || "—")}<div style="color:var(--muted);font-size:11px">${escape(djFechaTxt(r.dj_fechaDeclaracion))}</div></td>
      <td class="mono" style="text-align:right">${escape(r.dj_ivaPagar || "")}</td>
      <td class="mono" style="text-align:right">${escape(r.dj_itPagar || "")}</td>
      <td>${djEstadoBadge(djEstado(r))}</td>
      <td style="font-size:12px">${escape(r.dj_pagoImpuestos || "")} ${r.dj_correoEnviado ? "✉️" : ""}</td></tr>`).join("");
  const tabs = `<div class="dj-tabsfila"><div class="subtabs" id="djtabs"><button class="subtab ${DJ_UI.tab === "lista" ? "on" : ""}" data-tab="lista">Lista de trabajo</button><button class="subtab ${DJ_UI.tab === "resumen" ? "on" : ""}" data-tab="resumen">Resumen</button><button class="subtab ${DJ_UI.tab === "iue" ? "on" : ""}" data-tab="iue">IUE a compensar</button></div><button class="btn sec" id="dj_tuto" type="button" style="padding:6px 14px;font-size:13.5px">▶ Ver tutorial</button></div>`;
  const bindTabs = () => { el("v-declaraciones").querySelectorAll("#djtabs .subtab").forEach(b => b.onclick = () => { DJ_UI.tab = b.dataset.tab; paintDDJJ(); }); el("dj_tuto").onclick = () => verTutorial(DJ_TUTORIAL, "Tutorial · pestaña Declaraciones"); };
  if (DJ_UI.tab === "iue") {
    el("v-declaraciones").innerHTML = `${djCabecera()}${tabs}${iueHTML()}`;
    bindTabs(); iueEnlazar();
    return;
  }
  if (DJ_UI.tab === "resumen") {
    el("v-declaraciones").innerHTML = `${djCabecera()}${tabs}${djResumenHTML(base)}`;
    bindTabs();
    el("dj_agr").onchange = e => { DJ_UI.agr = e.target.value; paintDDJJ(); };
    return;
  }
  el("v-declaraciones").innerHTML = `${djCabecera()}${tabs}
    <div class="kpis dash-kpis dj-kpis">
      <div class="kpi dj-kpi" data-k="" style="cursor:pointer;${DJ_UI.est === "" ? "outline:2px solid var(--accent)" : ""}"><div class="n">${base.length}</div><div class="l">Total</div></div>
      <div class="kpi dj-kpi" data-k="faltan" style="cursor:pointer;${DJ_UI.est === "faltan" ? "outline:2px solid var(--accent)" : ""}"><div class="n" style="color:var(--warn)">${base.length - cnt("terminado") - cnt("externo")}</div><div class="l">Faltan</div></div>
      ${DJ_ESTADOS.map(([k, l]) => `<div class="kpi dj-kpi" data-k="${k}" style="cursor:pointer;${DJ_UI.est === k ? "outline:2px solid var(--accent)" : ""}"><div class="n" ${k === "terminado" ? 'style="color:var(--ok)"' : k === "falta_declarar" ? 'style="color:var(--danger)"' : ""}>${cnt(k)}</div><div class="l">${l}</div></div>`).join("")}
    </div>
    ${urgentes.length || DJ_UI.urg ? `<div id="dj_urg" style="cursor:pointer;margin:8px 0;padding:10px 12px;border:1px solid var(--danger);border-radius:10px;color:var(--danger);font-size:13px">⚠️ <b>${urgentes.length}</b> ${urgentes.length === 1 ? "declaración" : "declaraciones"} de <b>${escape(recPeriodoTxt(vig))}</b> (el período que se declara este mes) ${urgentes.length === 1 ? "vence" : "vencen"} <b>hoy o en los próximos 2 días</b>, o ya vencieron sin terminar. <u>${DJ_UI.urg ? "Ver todas" : "Ver solo esas"}</u></div>` : ""}
    <p class="note" style="margin:4px 0">📅 Plazos de <b>${escape(recPeriodoTxt(vig))}</b>: RCV hasta el <b>${escape(djFechaTxt(vtoRcv(vig).iso))}</b> (multa 100 UFV) · declaración el día <b>13 + último dígito del NIT</b> (F200 y F400, 50 UFV cada uno). Si cae sábado, domingo o feriado, pasa al siguiente día hábil (*). Los períodos anteriores ya están fuera de plazo.</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 12px">
      <select id="dj_orden"><option value="">Orden: por recepción</option><option value="vence" ${DJ_UI.orden === "vence" ? "selected" : ""}>Orden: lo que vence primero</option></select>
      <select id="dj_per"><option value="">Todos los períodos</option>${periodos.map(k => `<option value="${k}" ${k === DJ_UI.per ? "selected" : ""}>${recPeriodoTxt(k)}</option>`).join("")}</select>
      <select id="dj_est"><option value="faltan" ${DJ_UI.est === "faltan" ? "selected" : ""}>Los que faltan (sin terminar)</option>${DJ_ESTADOS.map(([v, l]) => `<option value="${v}" ${v === DJ_UI.est ? "selected" : ""}>${l}</option>`).join("")}<option value="" ${DJ_UI.est === "" ? "selected" : ""}>Todos los estados</option></select>
      <select id="dj_resp"><option value="">Todo el equipo</option>${djEquipo().map(n => `<option ${n === DJ_UI.resp ? "selected" : ""}>${escape(n)}</option>`).join("")}</select>
      <input id="dj_q" placeholder="Buscar cliente, NIT, ID…" value="${escape(DJ_UI.q)}" style="flex:1;min-width:200px">
      <button class="mini" id="dj_reload">↻ Actualizar</button>
    </div>
    <style>.dj-tbl td,.dj-tbl th{white-space:nowrap;vertical-align:middle}.dj-tbl td.dj-cli{min-width:260px;max-width:340px;overflow:hidden;text-overflow:ellipsis}.dj-tbl td.dj-cli b{display:inline-block;max-width:300px;overflow:hidden;text-overflow:ellipsis;vertical-align:bottom}.dj-tbl td.dj-cli div{overflow:hidden;text-overflow:ellipsis}.dj-tbl td.dj-cut{max-width:200px;overflow:hidden;text-overflow:ellipsis}.dj-tbl td.dj-cut div{overflow:hidden;text-overflow:ellipsis}.dj-tbl .dj-fijo1{position:sticky;left:0;z-index:2;background:var(--panel);width:38px;min-width:38px}.dj-tbl .dj-fijo2{position:sticky;left:38px;z-index:2;background:var(--panel);box-shadow:2px 0 0 var(--line)}.dj-tbl thead .dj-fijo1,.dj-tbl thead .dj-fijo2{z-index:3;background:inherit}.dj-tbl tbody tr:hover .dj-fijo1,.dj-tbl tbody tr:hover .dj-fijo2{background:var(--panel2)}.dj-tipos{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px}.dj-tipos button{font-family:Akshar,'Plus Jakarta Sans',sans-serif;font-weight:600;font-size:13.5px;border:1px solid var(--line);background:var(--panel);color:var(--txt);border-radius:999px;padding:5px 12px}.dj-tipos button:hover{border-color:var(--accent)}.dj-tipos button.on{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}.dj-tipos button span{opacity:.7;margin-left:4px;font-weight:500}.dj-kpis .kpi{padding:8px 12px}.dj-kpis .kpi .n{font-size:19px}.dj-kpis{margin-bottom:10px}</style>
    <div class="dj-tipos" id="dj_tipos"><button type="button" data-t="" class="${DJ_UI.tipo ? "" : "on"}">Todos<span>${tiposTot}</span></button>${DJ_TIPOS_DECL.map(([k, l]) => `<button type="button" data-t="${k}" class="${DJ_UI.tipo === k ? "on" : ""}">${l}<span>${tiposCnt[k] || 0}</span></button>`).join("")}</div>
    <div style="overflow:auto"><table class="dj-tbl" style="font-size:13px"><thead>
      <tr style="font-size:11px;letter-spacing:.04em"><th colspan="2" class="dj-fijo1" style="text-align:center;background:var(--panel2)"></th><th colspan="3" style="text-align:center;background:var(--panel2)">RECEPCIÓN</th><th colspan="3" style="text-align:center;background:var(--tint)">RCV</th><th colspan="4" style="text-align:center;background:var(--panel2)">DECLARACIÓN</th><th style="text-align:center;background:var(--tint)">SEGUIM.</th></tr>
      <tr><th class="dj-fijo1">#</th><th class="dj-fijo2">Cliente</th><th>Detalle / F. rec.</th><th>Período</th><th>Vence</th><th>Realizado por</th><th>Inic. / Fin.</th><th>Estado RCV</th><th>Declarado por</th><th style="text-align:right">IVA</th><th style="text-align:right">IT</th><th>ESTADO</th><th>Pagó / ✉</th></tr></thead>
    <tbody>${rows || `<tr><td colspan="13" style="color:var(--muted)">No hay declaraciones con este filtro.</td></tr>`}</tbody></table></div>`;
  const re = () => paintDDJJ();
  bindTabs();
  el("dj_per").onchange = e => { DJ_UI.per = e.target.value; re(); };
  el("dj_est").onchange = e => { DJ_UI.est = e.target.value; re(); };
  el("dj_resp").onchange = e => { DJ_UI.resp = e.target.value; re(); };
  el("dj_reload").onclick = async () => { await ltLoad(true); re(); };
  el("dj_orden").onchange = e => { DJ_UI.orden = e.target.value; re(); };
  el("v-declaraciones").querySelectorAll("#dj_tipos button").forEach(b => b.onclick = () => { DJ_UI.tipo = b.dataset.t; re(); });
  if (el("dj_urg")) el("dj_urg").onclick = () => { DJ_UI.urg = !DJ_UI.urg; if (DJ_UI.urg) DJ_UI.orden = "vence"; re(); };
  el("dj_q").oninput = e => { DJ_UI.q = e.target.value; clearTimeout(DJ_UI._t); DJ_UI._t = setTimeout(() => { re(); const q = el("dj_q"); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }, 250); };
  el("v-declaraciones").querySelectorAll(".dj-kpi").forEach(k => k.onclick = () => { DJ_UI.est = DJ_UI.est === k.dataset.k && k.dataset.k !== "faltan" ? "faltan" : k.dataset.k; re(); });
  el("v-declaraciones").querySelectorAll(".dj-row").forEach(tr => tr.onclick = () => openDDJJ(LT_DATA.find(x => x.id === tr.dataset.id)));
}
// ---------- IUE A COMPENSAR (Ley 843, art. 77) ----------
// El IUE pagado (F500) es pago a cuenta del IT de los meses siguientes, hasta agotarlo o hasta el vencimiento del IUE
// de la gestión siguiente; lo que sobra se pierde (queda a favor del fisco). Para cierre al 31 de diciembre: el IUE de
// la gestión G se paga hasta abril de G+1, se usa desde el IT del mes siguiente al pago y vence el 30/04 de G+2.
// Se guarda en la ficha del cliente (bdclientes → _iue: { gestión: { pagado, fechaPago, desde, hasta, vence, usos: { recId: { monto, periodo } } } }).
function iuePer(iso) { return String(iso || "").slice(0, 7); }
function iueMasMes(per, n) { const [a, m] = per.split("-").map(Number); const d = new Date(a, m - 1 + n, 1); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); }
function iueDefaults(gestion, fechaPago) {
  const g = Number(gestion) || (new Date().getFullYear() - 1);
  const vence = (g + 2) + "-04-30";
  return { desde: fechaPago ? iueMasMes(iuePer(fechaPago), 1) : (g + 1) + "-05", hasta: iueMasMes(iuePer(vence), -1), vence };
}
function iueFmt(x) { const n = Number(x); return isNaN(n) ? "" : n.toLocaleString("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function iueNum(x) { const n = arqNum(x); return isNaN(n) ? 0 : Math.round(n * 100) / 100; }
// Todas las entradas de IUE de los clientes, con lo usado y el saldo
let IUE_CACHE = null;
function iueEntradas() {
  if (IUE_CACHE && IUE_CACHE.bd === BD && Date.now() - IUE_CACHE.t < 1500) return IUE_CACHE.l.map(e => Object.assign({}, e));
  const hoy = djHoy(), out = [];
  BD.forEach(c => {
    const m = c._iue; if (!m || typeof m !== "object") return;
    Object.keys(m).forEach(g => {
      const e = m[g] || {}; if (!e.pagado) return;
      const usos = Object.entries(e.usos || {}).map(([id, u]) => Object.assign({ recId: id }, u)).filter(u => Number(u.monto) > 0).sort((a, b) => String(a.periodo || "").localeCompare(String(b.periodo || "")));
      const usado = Math.round(usos.reduce((t, u) => t + Number(u.monto || 0), 0) * 100) / 100;
      const saldo = Math.max(0, Math.round((Number(e.pagado) - usado) * 100) / 100);
      out.push(Object.assign({}, e, { gestion: g, usos, usado, saldo, vencido: !!e.vence && e.vence < hoy, docid: c._docid, nit: String(bdV(c, "nit")).replace(/\D/g, ""), nombre: bdV(c, "nombre") || bdV(c, "razon"), cli: c }));
    });
  });
  out.sort((a, b) => String(a.vence || "").localeCompare(String(b.vence || "")) || a.nombre.localeCompare(b.nombre));
  IUE_CACHE = { bd: BD, t: Date.now(), l: out };
  return out.map(e => Object.assign({}, e));
}
// Saldo que el cliente puede usar en el IT de un período (sin contar lo ya usado en esa misma declaración)
function iueDisponible(nit, periodo, recId) {
  nit = String(nit || "").replace(/\D/g, "");
  return iueEntradas().filter(e => e.nit === nit && !e.vencido && (!periodo || ((!e.desde || periodo >= e.desde) && (!e.hasta || periodo <= e.hasta))))
    .map(e => { const mio = (e.usos.find(u => u.recId === recId) || {}).monto || 0; return Object.assign(e, { libre: Math.round((e.saldo + Number(mio)) * 100) / 100 }); })
    .filter(e => e.libre > 0);
}
function iueBadge(nit) {
  const l = iueDisponible(nit); if (!l.length) return "";
  const s = l.reduce((t, e) => t + e.saldo, 0);
  return ` <span class="badge ok" title="Saldo de IUE a compensar con el IT (vence ${escape(djFechaTxt(l[0].vence))})" style="font-size:10.5px">IUE Bs ${escape(iueFmt(s))}</span>`;
}
// Guarda cuánto IUE se usó en una declaración (lo toma de la entrada más antigua con saldo)
async function iueRegistrarUso(r, monto) {
  const nit = String(r.nit || "").replace(/\D/g, ""), per = recPeriodoKey(r);
  monto = iueNum(monto);
  const todas = iueEntradas().filter(e => e.nit === nit), ya = todas.filter(e => e.usos.some(u => u.recId === r.id));
  // Si cambió el monto, primero se libera lo usado antes en esta declaración
  for (const e of ya) await setDoc(doc(db, BD_COLL, e.docid), { _iue: { [e.gestion]: { usos: { [r.id]: { monto: 0, periodo: per, at: Date.now() } } } }, _upd: Date.now() }, { merge: true });
  ya.forEach(e => { const u = (e.cli._iue[e.gestion].usos || {})[r.id]; if (u) u.monto = 0; }); IUE_CACHE = null;
  if (!monto) return 0;
  let falta = monto;
  for (const e of iueDisponible(nit, per, r.id)) {
    if (falta <= 0) break;
    const usa = Math.min(falta, e.libre);
    const d = { _iue: { [e.gestion]: { usos: { [r.id]: { monto: usa, periodo: per, at: Date.now(), por: djYo() } } } }, _upd: Date.now() };
    await setDoc(doc(db, BD_COLL, e.docid), d, { merge: true }); IUE_CACHE = null;
    const m = e.cli._iue[e.gestion]; m.usos = m.usos || {}; m.usos[r.id] = d._iue[e.gestion].usos[r.id];
    falta = Math.round((falta - usa) * 100) / 100;
  }
  return falta; // > 0: se puso más de lo que había de saldo
}
function iueHTML() {
  const L = iueEntradas(), q = (DJ_UI.iq || "").toLowerCase();
  const vis = L.filter(e => (DJ_UI.iver === "todos" || (e.saldo > 0 && !e.vencido)) && (!q || (e.nombre + " " + e.nit).toLowerCase().includes(q)));
  const hoy = djHoy(), pronto = iueMasMes(iuePer(hoy), 2) + "-31";
  const tot = vis.reduce((t, e) => t + e.saldo, 0);
  const rows = vis.map(e => `<tr>
      <td><b>${escape(e.nombre || "—")}</b><div style="color:var(--muted);font-size:11.5px">NIT ${escape(e.nit)}</div></td>
      <td>${escape(e.gestion)}</td>
      <td class="mono" style="text-align:right">${iueFmt(e.pagado)}<div style="color:var(--muted);font-size:11px">${escape(djFechaTxt(e.fechaPago))}${e.nroOrden ? " · N° " + escape(e.nroOrden) : ""}</div></td>
      <td class="mono" style="text-align:right">${iueFmt(e.usado)}${e.usos.length ? `<div style="color:var(--muted);font-size:11px">${e.usos.map(u => escape(recPeriodoTxt(u.periodo)) + ": " + iueFmt(u.monto)).join("<br>")}</div>` : ""}</td>
      <td class="mono" style="text-align:right;font-weight:700;${e.saldo > 0 ? "color:var(--ok)" : ""}">${iueFmt(e.saldo)}</td>
      <td style="font-size:12px">IT de ${escape(recPeriodoTxt(e.desde))} a ${escape(recPeriodoTxt(e.hasta))}<div style="font-size:11px;${e.vencido ? "color:var(--danger);font-weight:700" : e.vence <= pronto && e.saldo > 0 ? "color:var(--danger)" : "color:var(--muted)"}">${e.vencido ? "Venció el " : "Vence el "}${escape(djFechaTxt(e.vence))}${e.vencido && e.saldo > 0 ? " · saldo perdido" : ""}</div></td>
      <td style="text-align:right;white-space:nowrap">${e.archivo ? `<button class="mini" data-iver="${e.docid}|${e.gestion}">Comprobante</button> ` : ""}<button class="mini" data-ied="${e.docid}|${e.gestion}">Editar</button></td></tr>`).join("");
  return `<p class="lead">Clientes que pagaron el <b>IUE (Formulario 500)</b> y nos pasaron su comprobante. Ese pago se usa para <b>no pagar el IT</b> de los meses siguientes hasta agotarlo: en cada declaración ponlo a mano en el <b>Formulario 400</b> (casilla de compensación del IUE) y en el Panel, en «Compensación del IUE». El saldo que no se use hasta el <b>vencimiento del IUE de la gestión siguiente</b> (30 de abril para cierre a diciembre) <b>se pierde</b>.</p>
    <div class="kpis"><div class="kpi"><div class="n">${vis.length}</div><div class="l">Clientes con IUE</div></div><div class="kpi"><div class="n" style="color:var(--ok)">${iueFmt(tot)}</div><div class="l">Saldo total por usar (Bs)</div></div>
      <div class="kpi"><div class="n" style="color:var(--danger)">${L.filter(e => !e.vencido && e.saldo > 0 && e.vence <= pronto).length}</div><div class="l">Vencen en 2 meses</div></div></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 12px">
      <button class="btn" id="iue_new">＋ Registrar IUE pagado</button>
      <select id="iue_ver"><option value="">Con saldo por usar</option><option value="todos" ${DJ_UI.iver === "todos" ? "selected" : ""}>Todos (también agotados y vencidos)</option></select>
      <input id="iue_q" placeholder="Buscar cliente o NIT…" value="${escape(DJ_UI.iq || "")}" style="flex:1;min-width:200px">
    </div>
    <div style="overflow:auto"><table style="font-size:13px"><thead><tr><th>Cliente</th><th>Gestión</th><th style="text-align:right">IUE pagado</th><th style="text-align:right">Usado en el IT</th><th style="text-align:right">Saldo</th><th>Se puede usar</th><th></th></tr></thead>
    <tbody>${rows || `<tr><td colspan="7" style="color:var(--muted)">Todavía no hay clientes con IUE a compensar. Regístralo con «＋ Registrar IUE pagado».</td></tr>`}</tbody></table></div>`;
}
function iueEnlazar() {
  const v = el("v-declaraciones");
  el("iue_new").onclick = () => openIUE(null);
  el("iue_ver").onchange = e => { DJ_UI.iver = e.target.value; paintDDJJ(); };
  el("iue_q").oninput = e => { DJ_UI.iq = e.target.value; clearTimeout(DJ_UI._t); DJ_UI._t = setTimeout(() => { paintDDJJ(); const q = el("iue_q"); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }, 250); };
  const buscar = s => { const [id, g] = s.split("|"); return iueEntradas().find(e => e.docid === id && e.gestion === g); };
  v.querySelectorAll("[data-ied]").forEach(b => b.onclick = () => openIUE(buscar(b.dataset.ied)));
  v.querySelectorAll("[data-iver]").forEach(b => b.onclick = async () => {
    const e = buscar(b.dataset.iver); if (!e || !e.archivo) return;
    b.disabled = true; try { const du = await djArchBajar(e.archivo); const w = window.open(); if (w) w.document.write(`<title>${escape(e.archivo.nombre || "Comprobante IUE")}</title><iframe src="${du}" style="border:0;width:100%;height:100vh"></iframe>`); } catch (x) { alert("No se pudo abrir: " + (x.code || x.message)); } b.disabled = false;
  });
}
// op (v182): { nit, alGuardar } para abrirlo desde la ventana de una declaración con el cliente ya elegido
function openIUE(e, op) {
  op = op || {};
  const bg = document.createElement("div");
  bg.style = "position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:110;display:flex;align-items:center;justify-content:center;padding:20px";
  const act = BD.filter(c => c._docid && bdV(c, "nit"));
  const g0 = e ? e.gestion : String(new Date().getFullYear() - 1);
  bg.innerHTML = `<div style="background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:22px;width:560px;max-width:96vw;max-height:94vh;overflow:auto">
    <div style="display:flex;justify-content:space-between;gap:10px"><h3 style="margin:0 0 12px">${e ? "Editar" : "Registrar"} IUE pagado</h3><button class="mini" id="iu_x">✕</button></div>
    <div class="field"><label>Comprobante de pago del F500 (foto o PDF · la IA lo lee)</label><input type="file" id="iu_file" accept="image/*,application/pdf"><div class="msg" id="iu_fmsg"></div></div>
    <div class="field"><label>Cliente (escribe para buscar)</label><input id="iu_cli" list="iu_dl" ${e ? "disabled" : ""} value="${e ? escape(e.nombre + " · NIT " + e.nit) : ""}" placeholder="Nombre o NIT"><datalist id="iu_dl">${act.map(c => `<option value="${escape((bdV(c, "nombre") || bdV(c, "razon")) + " · NIT " + bdV(c, "nit"))}">`).join("")}</datalist></div>
    <div class="grid2">
      <div class="field"><label>Gestión del IUE</label><input id="iu_g" inputmode="numeric" value="${escape(g0)}" ${e ? "disabled" : ""}></div>
      <div class="field"><label>Importe pagado (Bs)</label><input id="iu_monto" inputmode="decimal" value="${e ? escape(String(e.pagado)) : ""}"></div>
      <div class="field"><label>Fecha de pago</label><input id="iu_fecha" type="date" value="${e ? escape(e.fechaPago || "") : ""}"></div>
      <div class="field"><label>N° de orden / transacción</label><input id="iu_orden" value="${e ? escape(e.nroOrden || "") : ""}"></div>
      <div class="field"><label>Se usa desde el IT de (mes siguiente al pago)</label><input id="iu_desde" type="month" value="${e ? escape(e.desde || "") : ""}"></div>
      <div class="field"><label>Vence (se pierde el saldo)</label><input id="iu_vence" type="date" value="${e ? escape(e.vence || "") : ""}"></div>
    </div>
    <div class="field"><label>Nota</label><input id="iu_nota" value="${e ? escape(e.nota || "") : ""}" placeholder="Opcional"></div>
    ${e && e.usos.length ? `<div class="note">Ya se usó en: ${e.usos.map(u => escape(recPeriodoTxt(u.periodo)) + " Bs " + iueFmt(u.monto)).join(", ")}. Para cambiarlo, corrige «Compensación del IUE» en esa declaración.</div>` : ""}
    <div class="note" id="iu_info" style="margin-top:6px"></div>
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px;align-items:center"><span class="msg" id="iu_msg" style="margin-right:auto"></span>${e && !e.usos.length ? '<button class="btn sec" id="iu_del" style="border:1px solid var(--line);color:var(--danger)">Quitar</button>' : ""}<button class="btn" id="iu_save">Guardar</button></div></div>`;
  document.body.appendChild(bg);
  const $ = id => bg.querySelector("#" + id), msg = $("iu_msg");
  let archivo = null;
  const info = () => {
    const d = iueDefaults($("iu_g").value, $("iu_fecha").value);
    if (!$("iu_desde").dataset.mano) $("iu_desde").value = d.desde;
    if (!$("iu_vence").dataset.mano) $("iu_vence").value = d.vence;
    $("iu_info").innerHTML = `Se podrá usar en el IT de <b>${escape(recPeriodoTxt($("iu_desde").value))}</b> hasta <b>${escape(recPeriodoTxt(iueMasMes(iuePer($("iu_vence").value || d.vence), -1)))}</b>. Si la empresa no cierra a diciembre, corrige la fecha de vencimiento.`;
  };
  ["iu_g", "iu_fecha"].forEach(id => $(id).addEventListener("input", info));
  ["iu_desde", "iu_vence"].forEach(id => $(id).addEventListener("input", () => { $(id).dataset.mano = "1"; info(); }));
  if (e) { $("iu_desde").dataset.mano = "1"; $("iu_vence").dataset.mano = "1"; }
  info();
  if (!e && op.nit) { const c = act.find(x => String(bdV(x, "nit")).replace(/\D/g, "") === String(op.nit).replace(/\D/g, "")); if (c) $("iu_cli").value = (bdV(c, "nombre") || bdV(c, "razon")) + " · NIT " + bdV(c, "nit"); }
  $("iu_x").onclick = () => bg.remove();
  $("iu_file").onchange = async () => {
    const f = $("iu_file").files[0]; if (!f) return; archivo = f;
    const fm = $("iu_fmsg"); fm.className = "msg"; fm.innerHTML = '<span class="cx-spin"></span> Leyendo con IA…';
    try {
      const r = await djLeerIA("iue", await djLeerArchivo(f));
      if (r.error || !r.data) { fm.className = "msg err"; fm.textContent = r.error || "No pude leerlo: llena los datos a mano."; return; }
      const d = r.data, nit = String(d.nit || "").replace(/\D/g, "");
      if (!e && nit && !$("iu_cli").value) { const c = act.find(x => String(bdV(x, "nit")).replace(/\D/g, "") === nit); if (c) $("iu_cli").value = (bdV(c, "nombre") || bdV(c, "razon")) + " · NIT " + bdV(c, "nit"); }
      if (!e && /^\d{4}$/.test(String(d.gestion || ""))) $("iu_g").value = d.gestion;
      if (d.importePagado && !$("iu_monto").value) $("iu_monto").value = iueNum(d.importePagado);
      if (/^\d{4}-\d{2}-\d{2}$/.test(String(d.fechaPago || ""))) $("iu_fecha").value = d.fechaPago;
      if (d.nroOrden && !$("iu_orden").value) $("iu_orden").value = d.nroOrden;
      info(); fm.className = "msg ok"; fm.textContent = "✓ Datos leídos. Revísalos antes de guardar." + (nit && !act.some(x => String(bdV(x, "nit")).replace(/\D/g, "") === nit) ? " ⚠ El NIT " + nit + " no está en la Base de Datos." : "");
    } catch (x) { fm.className = "msg err"; fm.textContent = x.message || "No se pudo leer."; }
  };
  if ($("iu_del")) $("iu_del").onclick = async () => {
    if (!confirm("¿Quitar este IUE de " + e.nombre + " (gestión " + e.gestion + ")?")) return;
    try { await setDoc(doc(db, BD_COLL, e.docid), { _iue: { [e.gestion]: { pagado: 0 } }, _upd: Date.now() }, { merge: true }); e.cli._iue[e.gestion].pagado = 0; IUE_CACHE = null; bg.remove(); paintDDJJ(); }
    catch (x) { msg.className = "msg err"; msg.textContent = "No se pudo: " + (x.code || x.message); }
  };
  $("iu_save").onclick = async () => {
    const c = e ? e.cli : act.find(x => $("iu_cli").value.trim() === (bdV(x, "nombre") || bdV(x, "razon")) + " · NIT " + bdV(x, "nit"));
    const g = $("iu_g").value.trim(), pagado = iueNum($("iu_monto").value);
    if (!c) { msg.className = "msg err"; msg.textContent = "Elige el cliente de la lista."; return; }
    if (!/^\d{4}$/.test(g)) { msg.className = "msg err"; msg.textContent = "Escribe la gestión (ej. 2025)."; return; }
    if (!(pagado > 0)) { msg.className = "msg err"; msg.textContent = "Escribe el importe pagado."; return; }
    const b = $("iu_save"); b.disabled = true; msg.className = "msg"; msg.textContent = "Guardando…";
    try {
      const ent = { pagado, fechaPago: $("iu_fecha").value, nroOrden: $("iu_orden").value.trim(), desde: $("iu_desde").value, vence: $("iu_vence").value,
        hasta: iueMasMes(iuePer($("iu_vence").value), -1), nota: $("iu_nota").value.trim(), por: djYo(), at: Date.now() };
      if (archivo) { const a = await djArchSubir({ id: "iue_" + c._docid + "_" + g, nit: bdV(c, "nit") }, "iue", archivo); ent.archivo = { _id: a._id, mime: a.mime, partes: a.partes, nombre: a.nombre }; }
      await setDoc(doc(db, BD_COLL, c._docid), { _iue: { [g]: ent }, _upd: Date.now() }, { merge: true });
      c._iue = c._iue || {}; c._iue[g] = Object.assign(c._iue[g] || {}, ent); bdcPoner(c._docid, { _iue: c._iue }); IUE_CACHE = null;
      bg.remove(); paintDDJJ(); if (op.alGuardar) op.alGuardar();
    } catch (x) { b.disabled = false; msg.className = "msg err"; msg.textContent = "No se pudo guardar: " + (x.code || x.message); }
  };
}
function openDDJJ(r, alGuardar) {
  if (!r) return;
  const canEdit = canEditClientes();
  const dis = canEdit ? "" : "disabled";
  const eq = djEquipo();
  const sel = (id, opts, v) => `<select id="${id}" ${dis}>${opts.map(o => `<option value="${escape(o)}" ${String(o) === String(v || "") ? "selected" : ""}>${escape(o || "—")}</option>`).join("")}</select>`;
  const inp = (id, v, ph, t) => `<input id="${id}" type="${t || "text"}" value="${escape(v == null ? "" : String(v))}" placeholder="${ph || ""}" ${dis}>`;
  const chk = (id, v, lbl) => `<label style="display:flex;gap:8px;align-items:center;font-weight:500;margin:0 0 8px"><input type="checkbox" id="${id}" ${v ? "checked" : ""} ${dis} style="width:auto"> ${lbl}</label>`;
  const f = (lbl, html) => `<div class="field"><label>${lbl}</label>${html}</div>`;
  const ts = v => v ? `<span class="note" style="margin-left:4px">(${escape(v)})</span>` : "";
  const bg = document.createElement("div");
  bg.style = "position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:100;display:flex;align-items:center;justify-content:center;padding:20px";
  bg.innerHTML = `<div id="dj_modal" style="background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:0 0 22px;width:1200px;max-width:97vw;max-height:96vh;overflow:auto">
    <div style="position:sticky;top:0;z-index:6;background:var(--panel);border-bottom:1px solid var(--line);padding:14px 22px 10px;margin:0 0 12px;display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
      <div style="min-width:0"><h3 style="margin:0">${escape(r.clienteNombre || "—")}${fichaOjo(r.nit)} <span class="badge ok" style="font-size:13px;vertical-align:middle">📅 ${escape(recPeriodoTxt(recPeriodoKey(r)))}</span></h3>
        <div class="note" style="margin:2px 0 0">NIT <b class="mono">${escape(String(r.nit || "—"))}</b>${r.nit ? ` <button class="mini" id="dj_nitcopy" title="Copiar NIT" type="button">📋</button>` : ""}${r.clienteId ? " · ID " + escape(String(r.clienteId)) : ""} · ${escape(r.rubro || "")} · ${escape(r.detalleServicio || "")} · Período <b>${escape(recPeriodoTxt(recPeriodoKey(r)))}</b> · Rec. ${escape(r.fecha || djFechaTxt(r.fechaISO))} N° ${escape(String(r.nroRecepcion || "—"))}</div></div>
      <div style="display:flex;gap:8px;align-items:center;flex:none"><span class="msg" id="dj_msg" style="margin:0"></span>
        ${canEdit && djEstado(r) !== "externo" ? '<button class="btn sec" id="dj_ext" type="button" title="El cliente u otro contador ya la presentó: deja de salir como pendiente">✋ El cliente ya declaró</button>' : ""}
        ${canEdit ? '<button class="btn" id="dj_save">Guardar</button>' : ""}<button class="btn sec" id="dj_close" style="border:1px solid var(--line)">Cerrar</button></div></div>
    ${djEstado(r) === "externo" ? `<div style="margin:0 22px 10px;padding:8px 12px;border-radius:10px;background:var(--panel2);border:1px solid var(--line);font-size:13px">✋ <b>Lo declaró el cliente</b>${r.dj_externo ? ` · ${escape(r.dj_externo.motivo || "")}${r.dj_externo.comentario ? " — " + escape(r.dj_externo.comentario) : ""} <span class="note">(${escape(r.dj_externo.por || "")}${r.dj_externo.fecha ? ", " + escape(r.dj_externo.fecha) : ""})</span>` : ""}. Para volver a trabajarla, cambia el <b>ESTADO</b> a «Automático» y guarda.</div>` : ""}
    <div style="padding:0 22px">
    <div id="dj_cred" class="note" style="margin:6px 0 10px;padding:8px 10px;border:1px dashed var(--line);border-radius:8px">${canEdit ? "🔑 Cargando accesos del cliente…" : "🔑 Accesos visibles solo para quienes pueden editar."}</div>
    <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:0 0 10px;padding:8px 10px;border-radius:8px;background:var(--tint)"><button class="btn" type="button" id="dj_escanear" style="padding:8px 14px">📱 Escanear facturas con el celular</button><span class="note" style="margin:0">Muestra un QR: sacas fotos a las facturas físicas, la IA las lee y bajas el Excel para el Registro de Compras.</span></div>
    <style>.dj-dos{display:grid;grid-template-columns:3fr 2fr;gap:12px;align-items:start;margin-bottom:10px}.dj-eq,.dj-ia{border-radius:10px;padding:10px 12px}.dj-eq{border:1px solid var(--line)}
      .dj-ia{border:1.5px dashed var(--accent);background:var(--panel2)}.dj-tit{font-size:12px;font-weight:700;letter-spacing:.03em;margin:0 0 8px;color:var(--muted)}.dj-ia .dj-tit{color:var(--accent)}
      .dj-dos .grid2{gap:0 12px}@media(max-width:760px){.dj-dos{grid-template-columns:1fr}}</style>
    <div class="fs" style="margin-top:0;display:flex;align-items:center;gap:10px;flex-wrap:wrap">1) Entrega al cliente
      ${canEdit ? `<label class="btn" style="cursor:pointer;padding:6px 14px;font-size:14px" title="${djEsF110(r) ? "Sube el Formulario 110" : "Elige todos juntos: se reconocen por el nombre (RCV, 200, 400, Excel = compras, imagen = QR) y la IA llena el formulario"}">⬆ Subir Documentos<input type="file" id="dj_amulti" multiple accept="application/pdf,image/*,.xlsx,.xls,.csv,.zip,application/zip" style="display:none"></label>` : ""}
      <span class="note" style="font-weight:400">${djEsF110(r) ? "Dependiente: solo el <b>Formulario 110</b>." : "— lo verá en su Portal del Cliente; la IA lee los documentos y llena el formulario"}</span></div>
    <div id="dj_arch"><p class="note"><span class="cx-spin"></span> Cargando archivos…</p></div>
    <div class="fs" style="margin-top:6px">2) Lo llena el equipo</div>
    <div class="dj-eq" style="margin-bottom:10px">
      <input type="hidden" id="dj_rcvPor" value="${escape(r.dj_rcvPor || "")}"><input type="hidden" id="dj_declaradoPor" value="${escape(r.dj_declaradoPor || "")}">
      <div class="grid2" style="gap:0 18px">
        <div class="field"><label>RCV <span class="note" id="dj_rcvPorTxt" style="font-weight:400">${r.dj_rcvPor ? "· por " + escape(r.dj_rcvPor) : ""}</span></label>${chk("dj_rcvIniciado", r.dj_rcvIniciado, "RCV iniciado" + ts(r.dj_rcvIniciadoAt))}${chk("dj_rcvConsolidado", r.dj_rcvConsolidado, "🛡 Consolidado sin multa (falta terminar)" + ts(r.dj_rcvConsolidadoAt))}${chk("dj_rcvFinalizado", r.dj_rcvFinalizado, "RCV finalizado" + ts(r.dj_rcvFinalizadoAt))}${chk("dj_rcvMulta", r.dj_rcvMulta, "Multa fuera de plazo RCV")}</div>
        <div class="field"><label>Declaración <span class="note" id="dj_declPorTxt" style="font-weight:400">${r.dj_declaradoPor ? "· por " + escape(r.dj_declaradoPor) : ""}</span></label>${chk("dj_declarado", !!(r.dj_declaradoPor || r.dj_fechaDeclaracion), "Declarado")}${chk("dj_multaIVA", r.dj_multaIVA, "Multa fuera de plazo IVA")}${chk("dj_multaIT", r.dj_multaIT, "Multa fuera de plazo IT")}</div>
        ${f("¿Cuánto le falta? <span class=\"note\" style=\"font-weight:400\">(opcional)</span>", inp("dj_cuantoFalta", r.dj_cuantoFalta, "Ej. Falta 948,59bs"))}
        ${f("Crédito fiscal (mes anterior) <span class=\"note\" id=\"dj_cfOrigen\" style=\"font-weight:400\"></span>", inp("dj_creditoFiscal", r.dj_creditoFiscal, "0,00"))}
        ${f("ESTADO", `<select id="dj_estado" ${dis}><option value="">Automático (${escape((DJ_ESTADOS.find(e => e[0] === djEstado(Object.assign({}, r, { dj_estado: "" }))) || [])[1] || "")})</option>${DJ_ESTADOS.map(([k, l]) => `<option value="${k}" ${r.dj_estado === k ? "selected" : ""}>${l}</option>`).join("")}</select>`)}
        ${f("Comentario adicional", inp("dj_comentario", r.dj_comentario, "Ej. Facturas con nombre mal escrito"))}
      </div>
      <details id="dj_espera" ${r.dj_estadoRcv || r.dj_respuestaCliente ? "open" : ""} style="margin-top:6px;border:1px solid var(--warn, #C77C2E);border-radius:8px;padding:8px 10px">
        <summary style="cursor:pointer;font-weight:600">⏳ Hay un inconveniente y esperamos al cliente${r.dj_estadoRcv || r.dj_respuestaCliente ? " · " + escape([r.dj_estadoRcv, r.dj_respuestaCliente].filter(Boolean).join(" · ")) : ""}</summary>
        <div class="grid2" style="gap:0 12px;margin-top:8px">
          ${f("Problema (estado RCV)", sel("dj_estadoRcv", DJ_ESTADO_RCV, r.dj_estadoRcv))}
          ${f("Respuesta del cliente", sel("dj_respuestaCliente", DJ_RESP_CLIENTE, r.dj_respuestaCliente))}
        </div></details>
    </div>
    <div class="fs">3) Lo llena la IA <span class="note" style="font-weight:400">— al subir el RCV, el F200 y el F400 en «1) Entrega al cliente» (puedes corregir)</span></div>
    <div class="dj-ia" style="margin-bottom:10px"><div class="grid3" style="gap:0 12px">
        ${f("Cant. facturas", inp("dj_cantFacturas", r.dj_cantFacturas, "Ej. 12"))}
        ${f("Total compras netas", inp("dj_totalCompras", r.dj_totalCompras, "0,00"))}
        ${f("Total ventas", inp("dj_totalVentas", r.dj_totalVentas, "0,00"))}
        ${f("Fecha de declaración", inp("dj_fechaDeclaracion", r.dj_fechaDeclaracion, "", "date"))}
        ${f("IVA a pagar", inp("dj_ivaPagar", r.dj_ivaPagar, "0,00"))}
        ${f("IT a pagar", inp("dj_itPagar", r.dj_itPagar, "0,00"))}
        ${f("Crédito fiscal siguiente mes", inp("dj_creditoSigMes", r.dj_creditoSigMes, "0,00"))}
        ${f("Compensación del IUE", inp("dj_compIUE", r.dj_compIUE, "0,00"))}
      </div><div id="dj_iue"></div>
      <div id="dj_calc" style="background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:10px 12px;margin:8px 0 0;font-size:13px"></div></div>
    <details id="dj_seg" style="margin-top:10px;border:1px solid var(--line);border-radius:10px;padding:8px 12px"${r.dj_pagoImpuestos || r.dj_fechaPagoImp || r.dj_correoEnviado ? " open" : ""}><summary style="cursor:pointer;font-weight:700">4) Seguimiento (opcional · solo PedidosYa)</summary>
    <div class="grid3">
      ${f("¿El cliente pagó impuestos?", sel("dj_pagoImpuestos", DJ_PAGO_IMP, r.dj_pagoImpuestos))}
      ${f("Fecha que pagó impuestos", inp("dj_fechaPagoImp", r.dj_fechaPagoImp, "", "date"))}
      <div class="field"><label>&nbsp;</label>${chk("dj_correoEnviado", r.dj_correoEnviado, "Correo enviado al cliente" + ts([r.dj_correoFecha, r.dj_correoPor].filter(Boolean).join(" · ")))}</div>
    </div>
    </details>
    </div></div>`;
  document.body.appendChild(bg);
  const $ = id => bg.querySelector("#" + id);
  // Si hay cambios sin guardar, al salir se pregunta (Guardar / Salir sin guardar / Seguir editando)
  const estadoForm = () => [...bg.querySelectorAll("input:not([type=file]),select,textarea")].filter(x => !x.closest("#dj_preg")).map(x => x.id + "=" + (x.type === "checkbox" ? x.checked : x.value)).join("|");
  let fotoForm = null;
  const sucio = () => canEdit && fotoForm !== null && estadoForm() !== fotoForm;
  const quitar = () => { bg.remove(); document.removeEventListener("keydown", tecla); window.removeEventListener("beforeunload", antesDeSalir); };
  const close = () => {
    if (!sucio()) { quitar(); return; }
    if (bg.querySelector("#dj_preg")) return;
    const pr = document.createElement("div"); pr.id = "dj_preg";
    pr.style = "position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:101;display:flex;align-items:center;justify-content:center;padding:20px";
    pr.innerHTML = `<div style="background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:20px;width:420px;max-width:94vw">
      <h3 style="margin:0 0 6px">¿Guardar los cambios?</h3><p class="note" style="margin:0 0 14px">Hiciste cambios en esta declaración que todavía no se guardaron.</p>
      <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap"><button class="btn sec" data-p="seguir" style="border:1px solid var(--line)">Seguir editando</button><button class="btn sec" data-p="salir" style="border:1px solid var(--line)">Salir sin guardar</button><button class="btn" data-p="guardar">Guardar</button></div></div>`;
    bg.appendChild(pr);
    pr.onclick = e => { const b = e.target.closest("[data-p]"); if (e.target === pr) { pr.remove(); return; } if (!b) return; pr.remove();
      if (b.dataset.p === "salir") quitar(); else if (b.dataset.p === "guardar" && $("dj_save")) $("dj_save").click(); };
  };
  const tecla = e => { if (e.key === "Escape") { const pr = bg.querySelector("#dj_preg"); if (pr) pr.remove(); else close(); } };
  const antesDeSalir = e => { if (sucio()) { e.preventDefault(); e.returnValue = ""; } };
  document.addEventListener("keydown", tecla); window.addEventListener("beforeunload", antesDeSalir);
  bg.onclick = e => { if (e.target === bg) close(); };
  $("dj_close").onclick = close;
  // v183 · «El cliente ya declaró»: pide un motivo (o un comentario) antes de guardar, para no marcarlo por error
  if ($("dj_ext")) $("dj_ext").onclick = () => {
    const pr = document.createElement("div"); pr.id = "dj_preg";
    pr.style = "position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:101;display:flex;align-items:center;justify-content:center;padding:20px";
    pr.innerHTML = `<div style="background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:20px;width:460px;max-width:94vw">
      <h3 style="margin:0 0 4px">✋ El cliente ya declaró</h3>
      <p class="note" style="margin:0 0 12px">${escape(r.clienteNombre || "")} · ${escape(recPeriodoTxt(recPeriodoKey(r)))}. Dejará de salir como pendiente. ¿Por qué?</p>
      ${DJ_EXT_MOTIVOS.concat(["Otro motivo"]).map((m, i) => `<label style="display:flex;gap:8px;align-items:center;margin:0 0 8px;font-weight:500;cursor:pointer"><input type="radio" name="dj_extm" value="${escape(m)}" style="width:auto"> ${escape(m)}</label>`).join("")}
      <div class="field" style="margin-top:6px"><label>Comentario <span class="note" id="dj_extobl" style="font-weight:400">(opcional)</span></label><textarea id="dj_extc" rows="2" placeholder="Ej. Lo presentó el 14/12, nos avisó por WhatsApp"></textarea></div>
      <div style="display:flex;gap:8px;justify-content:flex-end;align-items:center;margin-top:12px"><span class="msg" id="dj_extmsg" style="margin-right:auto"></span>
        <button class="btn sec" type="button" data-x="no">Cancelar</button><button class="btn" type="button" data-x="si" disabled>Confirmar</button></div></div>`;
    bg.appendChild(pr);
    const q = sel => pr.querySelector(sel), ok = q("[data-x=si]");
    const valida = () => { const m = q("input[name=dj_extm]:checked"), otro = m && m.value === "Otro motivo"; q("#dj_extobl").textContent = otro ? "(obligatorio)" : "(opcional)"; ok.disabled = !m || (otro && !q("#dj_extc").value.trim()); };
    pr.querySelectorAll("input[name=dj_extm]").forEach(x => x.onchange = valida); q("#dj_extc").oninput = valida;
    q("[data-x=no]").onclick = () => pr.remove(); pr.onclick = e => { if (e.target === pr) pr.remove(); };
    ok.onclick = async () => {
      if (sucio() && !confirm("Hay cambios en esta declaración que no se guardaron y se perderán. ¿Seguir?")) return;
      const m = q("input[name=dj_extm]:checked").value, ext = { motivo: m, comentario: q("#dj_extc").value.trim(), por: djYo(), fecha: djFechaTxt(djHoy()), at: Date.now() };
      const d = { dj_estado: "externo", dj_externo: ext, dj_editadoPor: (ME && (ME.name || ME.email)) || "", dj_editadoAt: serverTimestamp(), _upd: Date.now() };
      ok.disabled = true; q("#dj_extmsg").className = "msg"; q("#dj_extmsg").textContent = "Guardando…";
      try {
        await setDoc(doc(db, "recepciones", r.id), d, { merge: true });
        Object.assign(r, d, { dj_editadoAt: Date.now() }); rcPoner(r.id, Object.assign({}, d, { dj_editadoAt: Date.now() }));
        pr.remove(); quitar(); (alGuardar || paintDDJJ)();
      } catch (e) { ok.disabled = false; q("#dj_extmsg").className = "msg err"; q("#dj_extmsg").textContent = "No se pudo guardar: " + (e.code || e.message); }
    };
  };
  // Atajos: al marcar RCV o poner fecha, se completa el responsable con quien está usando el panel
  if (canEdit) {
    const yo = djYo();
    // RCV y Declarado: solo se marcan las casillas; el nombre lo pone el sistema (quien está usando el panel)
    const rcvIds = ["dj_rcvIniciado", "dj_rcvConsolidado", "dj_rcvFinalizado"];
    const ponRcv = () => { const alguno = rcvIds.some(id => $(id).checked); if (alguno && !$("dj_rcvPor").value && yo) $("dj_rcvPor").value = yo; if (!alguno) $("dj_rcvPor").value = "";
      $("dj_rcvPorTxt").textContent = $("dj_rcvPor").value ? "· por " + $("dj_rcvPor").value : ""; };
    rcvIds.forEach(id => $(id).onchange = ponRcv);
    const ponDecl = () => { if ($("dj_declarado").checked) { if (!$("dj_declaradoPor").value && yo) $("dj_declaradoPor").value = yo; if (!$("dj_fechaDeclaracion").value) $("dj_fechaDeclaracion").value = djHoy(); } else $("dj_declaradoPor").value = "";
      $("dj_declPorTxt").textContent = $("dj_declaradoPor").value ? "· por " + $("dj_declaradoPor").value : ""; };
    $("dj_declarado").onchange = ponDecl;
    $("dj_fechaDeclaracion").onchange = () => { if ($("dj_fechaDeclaracion").value && !$("dj_declarado").checked) { $("dj_declarado").checked = true; ponDecl(); } };
  }
  if ($("dj_escanear")) $("dj_escanear").onclick = () => escAbrir(r);
  if ($("dj_nitcopy")) $("dj_nitcopy").onclick = () => { try { navigator.clipboard.writeText(String(r.nit || "").trim()); $("dj_nitcopy").textContent = "✓"; } catch (e) {} };
  if (canEdit) (() => {
    const box = $("dj_cred");
    bdEnsureLoaded(ok => {
      if (!ok) { box.textContent = "No se pudo abrir la Base de Datos."; return; }
      const nit = String(r.nit || "").replace(/\D/g, "");
      const c = BD.find(x => String(bdV(x, "nit")).replace(/\D/g, "") === nit && nit);
      if (!c) { box.textContent = "Este NIT no está en la Base de Datos de clientes."; return; }
      const pintarCred = () => {
        const items = [["NIT", bdV(c, "nit")], ["Usuario", bdV(c, "usuario")], ["Contraseña", bdV(c, "password")], ["Contraseña SIAT", bdV(c, "passSiat")], ["Correo", bdV(c, "correo")], ["Celular", bdV(c, "celular")]].filter(x => x[1]);
        box.innerHTML = `<b style="color:var(--accent);margin-right:8px">🔑 Accesos SIN</b>` + items.map(([l, v], i) => `<span style="display:inline-flex;gap:6px;align-items:center;margin:2px 14px 2px 0"><span style="color:var(--muted)">${l}:</span> <b class="mono">${escape(v)}</b> <button class="mini dj-copy" data-i="${i}" title="Copiar" type="button">📋</button></span>`).join("") +
          (c._docid ? ` <button class="mini" id="dj_passEd" type="button" title="Cambiar la contraseña en la Base de Datos">✏️ Actualizar contraseña</button>` : "") +
          `<div id="dj_passBox" style="display:none;margin-top:8px;gap:8px;flex-wrap:wrap;align-items:flex-end">
            <div class="field" style="margin:0"><label>Contraseña</label><input id="dj_passN" value="${escape(bdV(c, "password"))}"></div>
            <div class="field" style="margin:0"><label>Contraseña SIAT</label><input id="dj_passS" value="${escape(bdV(c, "passSiat"))}"></div>
            <button class="btn" id="dj_passOk" type="button">Guardar en la BD</button><button class="btn ghost" id="dj_passNo" type="button">Cancelar</button><span class="msg" id="dj_passMsg"></span></div>`;
        box.querySelectorAll(".dj-copy").forEach(b => b.onclick = () => { try { navigator.clipboard.writeText(items[Number(b.dataset.i)][1]); b.textContent = "✓"; } catch (e) {} });
        if (!$("dj_passEd")) return;
        $("dj_passEd").onclick = () => { $("dj_passBox").style.display = "flex"; $("dj_passN").focus(); };
        $("dj_passNo").onclick = () => { $("dj_passBox").style.display = "none"; };
        $("dj_passOk").onclick = async () => {
          const hP = bdKey2Header.password || BD_KEY2LBL.password, hS = bdKey2Header.passSiat || BD_KEY2LBL.passSiat;
          const nP = $("dj_passN").value.trim(), nS = $("dj_passS").value.trim(), m = $("dj_passMsg");
          const d = { _upd: Date.now() }, cambio = [];
          if (nP !== bdV(c, "password")) { d[hP] = nP; cambio.push("contraseña"); }
          if (nS !== bdV(c, "passSiat")) { d[hS] = nS; cambio.push("contraseña SIAT"); }
          if (!cambio.length) { $("dj_passBox").style.display = "none"; return; }
          m.className = "msg"; m.textContent = "Guardando…"; $("dj_passOk").disabled = true;
          try {
            await setDoc(doc(db, BD_COLL, c._docid), d, { merge: true }); Object.assign(c, d); bdcPoner(c._docid, d);
            try { await setDoc(doc(collection(db, "bdlog")), { fechaISO: new Date().toISOString(), accion: "cambio_contrasena", nombre: bdV(c, "nombre") || bdV(c, "razon"), detalle: "Actualizó " + cambio.join(" y ") + " desde Declaraciones", porUid: ME && ME.uid, porNombre: (ME && (ME.name || ME.email)) || "" }); } catch (e) {}
            pintarCred();
          } catch (e) { $("dj_passOk").disabled = false; m.className = "msg err"; m.textContent = "No se pudo guardar: " + (e.code || e.message); }
        };
      };
      pintarCred();
    });
  })();
  // ---- Calculadora tributaria (IVA 13% / IT 3%) ----
  // Si no hay crédito fiscal anterior, se toma el "crédito fiscal siguiente mes" de la declaración anterior del mismo NIT
  if (!r.dj_creditoFiscal && canEdit) {
    const pk = recPeriodoKey(r), nit = String(r.nit || "").replace(/\D/g, "");
    const prev = (LT_DATA || []).filter(x => x.id !== r.id && String(x.nit || "").replace(/\D/g, "") === nit && nit && recPeriodoKey(x) && recPeriodoKey(x) < pk && x.dj_creditoSigMes)
      .sort((a, b) => recPeriodoKey(b).localeCompare(recPeriodoKey(a)))[0];
    if (prev) { $("dj_creditoFiscal").value = prev.dj_creditoSigMes; $("dj_creditoFiscal").title = "Tomado de " + recPeriodoTxt(recPeriodoKey(prev)); $("dj_cfOrigen").textContent = "· automático, de " + recPeriodoTxt(recPeriodoKey(prev)); }
    else $("dj_cfOrigen").textContent = "· automático si el mes pasado se declaró aquí";
  }
  const pintarCalc = (aplicar) => {
    const c = djCalcular({ ventas: $("dj_totalVentas").value, compras: $("dj_totalCompras").value, cfAnterior: $("dj_creditoFiscal").value, iue: $("dj_compIUE").value });
    const fx = n => (Number(n) || 0).toLocaleString("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const lin = (l, v, b) => `<div style="display:flex;justify-content:space-between;gap:10px"><span style="color:var(--muted)">${l}</span><span class="mono" ${b ? 'style="font-weight:700"' : ""}>${v}</span></div>`;
    $("dj_calc").innerHTML = !c.hayDatos ? `🧮 <b>Calculadora:</b> <span class="note">llena <b>Total ventas</b> y <b>Total compras</b> en el RCV y aquí se calculan el IVA y el IT.</span>` : `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><b>🧮 Calculadora tributaria</b>${canEdit ? '<button class="mini" id="dj_aplicar" type="button">Pasar resultados ↓</button>' : ""}</div>
      <div class="grid3" style="gap:4px 18px">
        <div>${lin("Débito fiscal (13% ventas)", fx(c.debito))}${lin("Crédito fiscal (13% compras)", fx(c.credito))}${lin("Crédito fiscal anterior", fx(c.cfAnterior))}${lin("IVA: " + (c.ivaPagar > 0 ? "saldo en contra" : "saldo a favor"), fx(Math.abs(c.difIva)), 1)}</div>
        <div>${lin("IT (3% ventas)", fx(c.itBruto))}${lin("IUE a compensar", fx(c.iue))}${lin("IT: " + (c.itPagar > 0 ? "saldo en contra" : "compensado"), fx(c.itPagar), 1)}${c.iueSobrante > 0 ? lin("IUE que sobra (próximo mes)", fx(c.iueSobrante)) : ""}</div>
        <div>${lin("Formulario 200 (IVA)", fx(c.ivaPagar))}${lin("Formulario 400 (IT)", fx(c.itPagar))}${lin("Crédito fiscal siguiente mes", fx(c.cfSiguiente))}${lin("TOTAL A PAGAR", "Bs " + fx(c.total), 1)}</div>
      </div>`;
    const aplicar1 = () => { $("dj_ivaPagar").value = fx(c.ivaPagar); $("dj_itPagar").value = fx(c.itPagar); $("dj_creditoSigMes").value = fx(c.cfSiguiente); };
    if ($("dj_aplicar")) $("dj_aplicar").onclick = () => { aplicar1(); $("dj_aplicar").textContent = "✓ Pasado"; };
    if (aplicar && c.hayDatos && canEdit) aplicar1();
    // IUE a compensar del cliente (lista «IUE a compensar»): saldo disponible para el IT de este período
    const box = $("dj_iue"), disp = iueDisponible(r.nit, recPeriodoKey(r), r.id);
    if (box) {
      const libre = Math.round(disp.reduce((t, e) => t + e.libre, 0) * 100) / 100, sug = Math.min(libre, c.itBruto || 0);
      const btnReg = canEdit ? ` <button class="mini" type="button" id="dj_iuereg" title="Registrar el comprobante del Formulario 500 de este cliente (también aparece en «IUE a compensar»)">➕ Registrar IUE pagado (F500)</button>` : "";
      box.innerHTML = !disp.length ? (btnReg ? `<div class="note" style="margin-top:8px">💰 ¿El cliente pagó IUE? ${btnReg}</div>` : "") : `<div class="note" style="margin-top:8px;padding:8px 10px;border:1px solid var(--ok);border-radius:8px">💰 <b>IUE a compensar:</b> saldo Bs ${iueFmt(libre)} (gestión ${disp.map(e => escape(e.gestion) + ", vence " + escape(djFechaTxt(e.vence))).join("; ")}). Ponlo a mano en el <b>Formulario 400</b> (compensación del IUE).${canEdit && sug > 0 ? ` <button class="mini" type="button" id="dj_iueusar">Usar Bs ${iueFmt(sug)}</button>` : ""}${btnReg}</div>`;
      if ($("dj_iuereg")) $("dj_iuereg").onclick = () => openIUE(null, { nit: r.nit, alGuardar: () => pintarCalc(false) });
      if ($("dj_iueusar")) $("dj_iueusar").onclick = () => { $("dj_compIUE").value = fx(sug); pintarCalc(true); };
    }
  };
  ["dj_totalVentas", "dj_totalCompras", "dj_creditoFiscal", "dj_compIUE"].forEach(id => $(id).oninput = () => pintarCalc(true));
  pintarCalc(false);
  fotoForm = estadoForm();
  // ---- 4) Entrega al cliente: archivos que verá en su portal; la IA los lee y llena el formulario ----
  let ARCH = {};
  const cajaArch = $("dj_arch"), msgArch = () => $("dj_archmsg");
  const fmt2 = x => { const n = arqNum(x); return isNaN(n) ? "" : n.toLocaleString("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  const aISO = t => { const m = String(t || "").match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? m[3] + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0") : (/^\d{4}-\d{2}-\d{2}/.test(String(t)) ? String(t).slice(0, 10) : ""); };
  const pintarArch = () => {
    const TIPOS = djTiposDe(r);
    const resumen = `<div style="display:flex;gap:6px;flex-wrap:wrap;margin:2px 0 6px">${TIPOS.map(([t, lbl]) => { const a = ARCH[t], op = djArchOpcional(r, t);
      return `<span class="badge ${a ? "ok" : op ? "mut" : "danger"}" style="font-size:12px;${a ? "cursor:pointer" : ""}" ${a ? `data-aver="${t}" title="Ver ${escape(a.nombre)}"` : ""}>${a ? "✓" : op ? "○" : "✕"} ${escape(lbl.replace(/ \(.*$/, ""))}${op && !a ? " (opcional)" : ""}</span>`; }).join("")}</div>`;
    cajaArch.innerHTML = resumen + `<details id="dj_unoxuno" ${DJ_UI.unoxuno ? "open" : ""} style="margin:4px 0"><summary class="mini" style="display:inline-block;cursor:pointer;list-style:none">☰ Subir uno por uno</summary>` + TIPOS.map(([t, lbl, acc]) => {
      const a = ARCH[t];
      const info = a ? `<b>${escape(a.nombre)}</b> <span class="note">· ${escape(String(a.kb))} KB · ${escape(new Date(a.subidoISO).toLocaleDateString("es-BO"))}${a.por ? " · " + escape(a.por) : ""}</span>` +
        (/^qr/.test(t) && (a.qrMonto || a.qrVence) ? `<div class="note">💳 ${a.qrMonto ? "Bs " + escape(fmt2(a.qrMonto)) : ""}${a.qrFormulario ? " · F" + escape(a.qrFormulario) : ""}${a.qrVence ? " · vence " + escape(a.qrVence) : ""}</div>` : "") : `<span class="note">Sin archivo</span>`;
      return `<div style="display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:8px 0;border-bottom:1px solid var(--line)">
        <div style="min-width:220px;flex:1"><div style="font-weight:600">${lbl} ${djArchOpcional(r, t) ? '<span class="badge mut">Opcional</span>' : a ? '<span class="badge ok">Listo</span>' : '<span class="badge danger">Falta</span>'}</div><div>${info}</div></div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          ${a ? `<button class="mini" type="button" data-aver="${t}">👁 Ver</button>` : ""}
          ${a && canEdit && DJ_PROMPTS[t] && /^image\/|pdf/.test(a.mime) ? `<button class="mini" type="button" data-aleer="${t}">🤖 Leer con IA</button>` : ""}
          ${canEdit ? `<label class="mini" style="cursor:pointer">${a ? "↻ Reemplazar" : "⬆ Subir"}<input type="file" data-asub="${t}" accept="${acc}" style="display:none"></label>` : ""}
          ${a && canEdit ? `<button class="mini" type="button" data-aquitar="${t}">✕</button>` : ""}
        </div></div>`;
    }).join("") + `</details>` +
      `<div class="note" style="margin-top:8px">${djArchFaltan(r, ARCH).length ? "📌 Falta subir para el cliente: <b>" + djArchFaltan(r, ARCH).map(escape).join(", ") + "</b>" : "✅ El cliente ya tiene todos los documentos obligatorios."}${djEsF110(r) ? " · Dependiente: solo se entrega el <b>Formulario 110</b>." : djSinMov(r) ? " · Declaración <b>sin movimiento</b>: no paga impuestos, el Excel de compras y los QR son opcionales." : " · El QR del <b>IT</b> es obligatorio si hubo ventas; el del <b>IVA</b> es opcional (se puede compensar con compras)."}</div>` +
      `<div class="msg" id="dj_archmsg" style="margin-top:6px"></div>`;
    enlazarArch();
  };
  const aviso = (t, cls) => { const m = msgArch(); if (m) { m.className = "msg " + (cls || ""); m.innerHTML = t; } };
  const poner = (id, v, llenos, nom) => { if (v === "" || v == null || !$(id)) return; const e = $(id); if (e.type === "checkbox") e.checked = !!v; else e.value = v; e.style.outline = "2px solid var(--accent)"; setTimeout(() => { e.style.outline = ""; }, 4000); llenos.push(nom); };
  const aplicarIA = async (t, d) => {
    const llenos = [], alertas = [], yo = djYo();
    const nitDoc = String(d.nit || "").replace(/\D/g, ""), nitRec = String(r.nit || "").replace(/\D/g, "");
    if (nitDoc && nitRec && nitDoc !== nitRec) alertas.push("el NIT del documento (" + escape(nitDoc) + ") no es el de este cliente");
    const pk = recPeriodoKey(r), mes = Number(d.mes), anio = String(d.anio || "");
    if (mes && anio && pk && pk !== anio + "-" + String(mes).padStart(2, "0")) alertas.push("el período del documento (" + mes + "/" + escape(anio) + ") no es el de esta recepción");
    if (t === "rcv") {
      poner("dj_cantFacturas", d.comprasCantidad, llenos, "cant. facturas");
      poner("dj_totalCompras", fmt2(d.comprasConDerechoCF || d.comprasImporteTotal), llenos, "total compras");
      poner("dj_totalVentas", fmt2(d.ventasImporteTotal), llenos, "total ventas");
      poner("dj_rcvIniciado", true, [], ""); poner("dj_rcvFinalizado", true, llenos, "RCV finalizado");
      if (!$("dj_rcvPor").value && yo) $("dj_rcvPor").value = yo;
      if ($("dj_rcvPorTxt")) $("dj_rcvPorTxt").textContent = $("dj_rcvPor").value ? "· por " + $("dj_rcvPor").value : "";
      pintarCalc(false);
    } else if (t === "f200") {
      if (!$("dj_totalVentas").value) poner("dj_totalVentas", fmt2(d.ventas), llenos, "total ventas");
      if (!$("dj_totalCompras").value) poner("dj_totalCompras", fmt2(d.compras), llenos, "total compras");
      poner("dj_ivaPagar", fmt2(d.saldoFisco), llenos, "IVA a pagar");
      poner("dj_creditoSigMes", fmt2(d.creditoSiguienteMes), llenos, "crédito fiscal siguiente mes");
      poner("dj_fechaDeclaracion", aISO(d.fechaPresentacion), llenos, "fecha de declaración");
      if (!$("dj_declaradoPor").value && yo) $("dj_declaradoPor").value = yo;
      if ($("dj_declarado") && $("dj_fechaDeclaracion").value) $("dj_declarado").checked = true;
      if ($("dj_declPorTxt")) $("dj_declPorTxt").textContent = $("dj_declaradoPor").value ? "· por " + $("dj_declaradoPor").value : "";
      pintarCalc(false);
    } else if (t === "f400") {
      poner("dj_itPagar", fmt2(d.saldoFisco), llenos, "IT a pagar");
      poner("dj_compIUE", fmt2(d.iueCompensado), llenos, "compensación del IUE");
      if (!$("dj_fechaDeclaracion").value) poner("dj_fechaDeclaracion", aISO(d.fechaPresentacion), llenos, "fecha de declaración");
      pintarCalc(false);
    } else if (/^qr/.test(t) && ARCH[t]) {
      const q = { qrMonto: String(d.monto || ""), qrVence: aISO(d.vence) || String(d.vence || ""), qrFormulario: String(d.formulario || "").replace(/\D/g, "") };
      try { await updateDoc(doc(db, DJ_ARCH, ARCH[t]._id), q); Object.assign(ARCH[t], q); } catch (e) {}
      llenos.push("datos del QR");
      // Aviso si el QR está en la fila equivocada (el IT es el Formulario 400 y el IVA el 200)
      if ((t === "qr" && q.qrFormulario === "200") || (t === "qr2" && q.qrFormulario === "400")) alertas.push(`Este QR es del Formulario ${q.qrFormulario} (${q.qrFormulario === "200" ? "IVA" : "IT"}): súbelo en la fila «${q.qrFormulario === "200" ? "QR de pago del IVA" : "QR de pago del IT"}».`);
    }
    return { llenos, alertas };
  };
  const leer = async (t, dataUrl) => {
    const lbl = (DJ_TIPOS.concat([DJ_TIPO_F110]).find(x => x[0] === t) || [])[1] || t;
    const res = await djLeerIA(t, dataUrl);
    if (res.error) return `⚠ ${escape(lbl)}: ${escape(res.error)}`;
    if (!res.data) return "";
    const o = await aplicarIA(t, res.data);
    return (o.llenos.length ? `✓ ${escape(lbl)}: se llenó ${o.llenos.map(escape).join(", ")}.` : `${escape(lbl)}: no encontró datos para llenar.`) + (o.alertas.length ? ` <b style="color:var(--danger)">⚠ Revisa: ${o.alertas.join("; ")}.</b>` : "");
  };
  const subir = async (lista) => {
    const msgs = [];
    for (let [t, f] of lista) {
      if (djEsZip(f)) {
        aviso(`<span class="cx-spin"></span> Descomprimiendo ${escape(f.name)}…`);
        try { const zf = f.name; f = await djDescomprimir(f); msgs.push("📦 " + escape(zf) + " → se sacó " + escape(f.name) + "."); }
        catch (e) { msgs.push(`⚠ ${escape(f.name)}: ${escape(e.message || "no se pudo descomprimir")}`); continue; }
      }
      aviso(`<span class="cx-spin"></span> Subiendo ${escape(f.name)}…`);
      try {
        const a = await djArchSubir(r, t, f); const du = a.dataUrl; delete a.dataUrl; ARCH[t] = a;
        if (DJ_PROMPTS[t]) { aviso(`<span class="cx-spin"></span> La IA está leyendo ${escape(f.name)}…`); const m = await leer(t, du); if (m) msgs.push(m); }
        else msgs.push("✓ " + escape(f.name) + " guardado.");
      } catch (e) { msgs.push(`⚠ ${escape(f.name)}: ${escape(e.code === "permission-denied" ? "sin permiso para guardar archivos (faltan las reglas nuevas)" : (e.message || e.code))}`); }
    }
    pintarArch(); aviso(msgs.join("<br>") + (msgs.length ? "<br><span class=\"note\">Revisa los datos marcados y toca <b>Guardar</b>.</span>" : ""));
  };
  const enlazarArch = () => {
    cajaArch.querySelectorAll("[data-asub]").forEach(i => i.onchange = () => { const f = i.files && i.files[0]; if (f) subir([[i.dataset.asub, f]]); });
    const mu = $("dj_amulti"), uxu = $("dj_unoxuno");
    if (uxu) uxu.ontoggle = () => { DJ_UI.unoxuno = uxu.open; };
    if (mu) mu.onchange = () => {
      const fs = [...(mu.files || [])], lista = [], sin = []; mu.value = "";
      // Dos imágenes de QR: la primera va a «QR 1» y la segunda a «QR 2». Dependientes: el archivo es el Formulario 110.
      fs.forEach(f => { let t = djEsF110(r) ? "f110" : djTipoDe(f); if (t === "qr" && lista.some(x => x[0] === "qr")) t = "qr2"; if (t && !lista.some(x => x[0] === t)) lista.push([t, f]); else sin.push(f.name); });
      subir(lista).then(() => { if (sin.length) aviso((msgArch().innerHTML ? msgArch().innerHTML + "<br>" : "") + "⚠ No reconocí: " + sin.map(escape).join(", ") + ". Súbelos en su fila."); });
    };
    cajaArch.querySelectorAll("[data-aver]").forEach(b => b.onclick = async () => {
      const a = ARCH[b.dataset.aver]; const w = window.open("", "_blank"); b.disabled = true;
      try { const blob = await (await fetch(await djArchBajar(a))).blob(); const u = URL.createObjectURL(blob); if (w) w.location.href = u; else location.href = u; }
      catch (e) { if (w) w.close(); aviso("No se pudo abrir el archivo.", "err"); }
      b.disabled = false;
    });
    cajaArch.querySelectorAll("[data-aleer]").forEach(b => b.onclick = async () => {
      const t = b.dataset.aleer; b.disabled = true; aviso(`<span class="cx-spin"></span> La IA está leyendo…`);
      try { aviso((await leer(t, await djArchBajar(ARCH[t]))) + "<br><span class=\"note\">Revisa los datos marcados y toca <b>Guardar</b>.</span>"); } catch (e) { aviso("No se pudo leer: " + escape(e.message || e.code), "err"); }
      pintarArch();
    });
    cajaArch.querySelectorAll("[data-aquitar]").forEach(b => b.onclick = async () => {
      const t = b.dataset.aquitar; if (!confirm("¿Quitar " + ARCH[t].nombre + "? El cliente ya no lo verá en su portal.")) return;
      try { await djArchBorrar(ARCH[t]._id); delete ARCH[t]; pintarArch(); } catch (e) { aviso("No se pudo quitar: " + escape(e.code || e.message), "err"); }
    });
  };
  djArchListar(r.id).then(o => { ARCH = o; pintarArch(); }, e => { cajaArch.innerHTML = `<p class="note">${e.code === "permission-denied" ? "Falta publicar las reglas nuevas de Firebase para guardar archivos." : "No se pudieron traer los archivos."}</p>`; });
  if ($("dj_save")) $("dj_save").onclick = async () => {
    const v = id => $(id).value.trim(), c = id => !!$(id).checked;
    const ahora = new Date().toLocaleString("es-BO");
    const d = {
      dj_rcvPor: v("dj_rcvPor"), dj_rcvIniciado: c("dj_rcvIniciado"), dj_rcvConsolidado: c("dj_rcvConsolidado"), dj_rcvFinalizado: c("dj_rcvFinalizado"), dj_rcvMulta: c("dj_rcvMulta"),
      dj_cantFacturas: v("dj_cantFacturas"), dj_totalCompras: v("dj_totalCompras"), dj_totalVentas: v("dj_totalVentas"), dj_cuantoFalta: v("dj_cuantoFalta"),
      dj_creditoFiscal: v("dj_creditoFiscal"), dj_estadoRcv: v("dj_estadoRcv"), dj_respuestaCliente: v("dj_respuestaCliente"), dj_comentario: v("dj_comentario"),
      dj_declaradoPor: v("dj_declaradoPor"), dj_fechaDeclaracion: v("dj_fechaDeclaracion"), dj_compIUE: v("dj_compIUE"), dj_creditoSigMes: v("dj_creditoSigMes"),
      dj_ivaPagar: v("dj_ivaPagar"), dj_itPagar: v("dj_itPagar"), dj_multaIVA: c("dj_multaIVA"), dj_multaIT: c("dj_multaIT"), dj_estado: v("dj_estado"),
      dj_pagoImpuestos: v("dj_pagoImpuestos"), dj_fechaPagoImp: v("dj_fechaPagoImp"), dj_correoEnviado: c("dj_correoEnviado"),
      dj_editadoPor: (ME && (ME.name || ME.email)) || "", dj_editadoAt: serverTimestamp()
    };
    // Responsables: si nadie eligió, queda quien está usando el panel (se puede cambiar a mano en la lista)
    const yo = djYo(), hoyISO = djHoy();
    if (!d.dj_rcvPor && yo && (d.dj_rcvIniciado || d.dj_rcvConsolidado || d.dj_rcvFinalizado)) d.dj_rcvPor = yo;
    if (!d.dj_declaradoPor && yo && (d.dj_fechaDeclaracion || c("dj_declarado"))) d.dj_declaradoPor = yo;
    // Fechas automáticas (como las columnas "Fecha de Inicio" de la hoja); las ISO sirven para las métricas por día
    if (d.dj_rcvIniciado && !r.dj_rcvIniciadoAt) d.dj_rcvIniciadoAt = ahora;
    if (d.dj_rcvConsolidado && !r.dj_rcvConsolidado) { d.dj_rcvConsolidadoAt = ahora; d.dj_rcvConsolidadoISO = hoyISO; }
    if (d.dj_rcvConsolidado) d.dj_rcvConsolidadoPor = d.dj_rcvPor || yo;
    if (d.dj_rcvFinalizado && !r.dj_rcvFinalizadoAt) { d.dj_rcvFinalizadoAt = ahora; d.dj_rcvFinalizadoISO = hoyISO; }
    // Documentos para el cliente: avisa si falta alguno obligatorio al dar la declaración por terminada
    const faltan = djArchFaltan(Object.assign({}, r, d), ARCH);
    if (d.dj_fechaDeclaracion && faltan.length && !confirm("Todavía falta subir para el cliente: " + faltan.join(", ") + ".\n\n¿Guardar igual?")) return;
    if (d.dj_correoEnviado && !r.dj_correoEnviado) { d.dj_correoFecha = ahora; d.dj_correoPor = djYo(); }
    const m = $("dj_msg"); m.className = "msg"; m.textContent = "Guardando…";
    try {
      d._upd = Date.now();
      await setDoc(doc(db, "recepciones", r.id), d, { merge: true });
      // IUE a compensar: lo puesto en «Compensación del IUE» se descuenta del saldo del cliente
      if (bdLoaded && BD.length) if (iueNum(d.dj_compIUE) !== iueNum(r.dj_compIUE) || (iueNum(d.dj_compIUE) && !iueEntradas().some(e => e.usos.some(u => u.recId === r.id)))) {
        try { const falta = await iueRegistrarUso(r, d.dj_compIUE); if (falta > 0) alert("Ojo: pusiste Bs " + iueFmt(iueNum(d.dj_compIUE)) + " de IUE, pero el cliente solo tenía saldo para Bs " + iueFmt(iueNum(d.dj_compIUE) - falta) + " en la lista «IUE a compensar»."); } catch (e) { console.warn("IUE:", e); }
      }
      // v175 · Aviso al cliente por Telegram (si vinculó su Telegram al portal)
      if (djEstado(Object.assign({}, r, d)) === "terminado" && djEstado(r) !== "terminado") tgcAviso({ tipo: "decl_lista", recId: r.id });
      else if (d.dj_estadoRcv && d.dj_estadoRcv !== (r.dj_estadoRcv || "")) tgcAviso({ tipo: "decl_espera", recId: r.id, problema: d.dj_estadoRcv });
      Object.assign(r, d, { dj_editadoAt: Date.now() }); rcPoner(r.id, Object.assign({}, d, { dj_editadoAt: Date.now() }));
      quitar(); (alGuardar || paintDDJJ)();
    } catch (e) { m.className = "msg err"; m.textContent = "No se pudo guardar: " + (e.code || e.message); }
  };
}

// ---------- ARCHIVOS DE LA DECLARACIÓN (entrega al cliente) ----------
// Se guardan en Firestore (colección djArchivos, el contenido en trozos en djArchivos/{id}/p/{n}) y el cliente
// los ve en su Portal. Para no llenar la base (1 GB gratis), solo se guardan los archivos de los últimos 3 meses.
const DJ_ARCH = "djArchivos", DJ_MAX = 2500000, DJ_TROZO = 900000, DJ_MESES_GUARDA = 3;
const DJ_TIPOS = [
  ["rcv", "RCV (Constancia de Registro de Compras y Ventas)", "application/pdf,image/*"],
  ["compras", "Excel de compras registradas", ".xlsx,.xls,.csv,.zip,application/zip,application/pdf"],
  ["f200", "Formulario 200 (IVA)", "application/pdf,image/*"],
  ["f400", "Formulario 400 (IT)", "application/pdf,image/*"],
  ["qr", "QR de pago del IT (F400)", "image/*,application/pdf"],
  ["qr2", "QR de pago del IVA (F200)", "image/*,application/pdf"]
];
// Documentos obligatorios para entregar al cliente. Sin movimiento: el Excel de compras y el QR son opcionales; el 2.º QR siempre lo es.
function djSinMov(r) { return /sin movimiento/i.test(String(r.detalleServicio || "")); }
// Dependientes (FORM 110 - RC IVA): solo se entrega el Formulario 110 (v183)
function djEsF110(r) { return /\b110\b|dependiente/i.test(String(r.detalleServicio || "")); }
const DJ_TIPO_F110 = ["f110", "Formulario 110 (RC-IVA dependientes)", "application/pdf,image/*"];
function djTiposDe(r) { return djEsF110(r) ? [DJ_TIPO_F110] : DJ_TIPOS; }
// QR del IT: obligatorio si hubo ventas (el 3% se paga siempre); no hace falta si es sin movimiento o el IT a pagar es 0.
// QR del IVA: siempre opcional, porque el IVA se puede compensar con las facturas de compras.
function djItCero(r) { const x = String(r.dj_itPagar == null ? "" : r.dj_itPagar).trim(); return x !== "" && !(parseFloat(x.replace(/\./g, "").replace(",", ".")) > 0); }
function djArchOpcional(r, t) { return t === "qr2" || (djSinMov(r) && t === "compras") || (t === "qr" && (djSinMov(r) || djItCero(r))); }
function djArchFaltan(r, arch) { return djTiposDe(r).filter(([t]) => !djArchOpcional(r, t) && !(arch && arch[t])).map(([t, l]) => l.replace(/ \(.*$/, "").replace(/ —.*$/, "")); }
async function djArchListar(recId) {
  const q = await getDocs(query(collection(db, DJ_ARCH), where("recId", "==", recId)));
  const o = {}; q.docs.forEach(d => { const x = d.data(); x._id = d.id; o[x.tipo] = x; }); return o;
}
function djLeerArchivo(f) {
  return new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result)); fr.onerror = () => rej(new Error("No se pudo abrir " + f.name)); fr.readAsDataURL(f); });
}
function djMime(f) {
  if (f.type) return f.type;
  const n = f.name.toLowerCase();
  return /\.pdf$/.test(n) ? "application/pdf" : /\.xlsx$/.test(n) ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" : /\.xls$/.test(n) ? "application/vnd.ms-excel" : /\.csv$/.test(n) ? "text/csv" : /\.png$/.test(n) ? "image/png" : "image/jpeg";
}
// Excel comprimido (.zip, como lo baja Impuestos): se saca el Excel de adentro y se guarda solo ese,
// así el cliente lo abre directo en su Portal (JSZip desde cdnjs, se carga solo cuando hace falta)
let JSZIP_P = null;
function djCargarZip() {
  if (window.JSZip) return Promise.resolve(window.JSZip);
  if (!JSZIP_P) JSZIP_P = new Promise((res, rej) => { const sc = document.createElement("script"); sc.src = "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"; sc.onload = () => res(window.JSZip); sc.onerror = () => { JSZIP_P = null; rej(new Error("No se pudo cargar el descompresor.")); }; document.head.appendChild(sc); });
  return JSZIP_P;
}
function djEsZip(f) { return /zip/.test(f.type || "") || /\.zip$/i.test(f.name || ""); }
async function djDescomprimir(f) {
  const Z = await djCargarZip(), z = await Z.loadAsync(f);
  const ent = Object.values(z.files).filter(e => !e.dir && !/(^|\/)(__MACOSX|\.)/.test(e.name));
  const e = ent.find(x => /\.xlsx$/i.test(x.name)) || ent.find(x => /\.(xls|csv)$/i.test(x.name)) || ent.find(x => /\.pdf$/i.test(x.name));
  if (!e) throw new Error("El .zip no tiene un Excel adentro.");
  const nom = e.name.split("/").pop(), blob = await e.async("blob");
  return new File([blob], nom, { type: djMime({ name: nom, type: "" }) });
}
// Adivina qué documento es por el nombre o el tipo de archivo
function djTipoDe(f) {
  const n = f.name.toLowerCase(), m = djMime(f);
  if (/sheet|excel|csv|zip/.test(m) || /\.(xlsx|xls|csv|zip)$/.test(n)) return "compras";
  if (/^image\//.test(m) || /\bqr\b/.test(n)) return "qr";
  if (/rcv|registro de compras|constancia/.test(n)) return "rcv";
  if (/\b(f|form|formulario)?\s*-?110\b/.test(n)) return "f110";
  if (/\b(f|form|formulario)?\s*-?200\b/.test(n) || /iva/.test(n)) return "f200";
  if (/\b(f|form|formulario)?\s*-?400\b/.test(n) || /\bit\b/.test(n)) return "f400";
  if (/compra/.test(n)) return "compras";
  return "";
}
async function djArchBorrar(id) {
  const s = await getDoc(doc(db, DJ_ARCH, id)); if (!s.exists()) return;
  const n = Number(s.data().partes) || 1;
  for (let i = 0; i < n; i++) await deleteDoc(doc(db, DJ_ARCH, id, "p", String(i)));
  await deleteDoc(doc(db, DJ_ARCH, id));
}
async function djArchSubir(r, tipo, f) {
  if (f.size > DJ_MAX) throw new Error(f.name + " pesa más de 2,5 MB.");
  const mime = djMime(f), du = await djLeerArchivo(f), b64 = du.replace(/^data:[^;]*;base64,/, "");
  const id = r.id + "_" + tipo, partes = Math.max(1, Math.ceil(b64.length / DJ_TROZO));
  await djArchBorrar(id); // reemplaza el anterior (por ejemplo, un QR vencido)
  for (let i = 0; i < partes; i++) await setDoc(doc(db, DJ_ARCH, id, "p", String(i)), { d: b64.slice(i * DJ_TROZO, (i + 1) * DJ_TROZO) });
  const meta = { recId: r.id, nit: String(r.nit || "").replace(/\D/g, ""), periodo: recPeriodoKey(r) || "", tipo, nombre: f.name.slice(-120), mime, kb: Math.round(f.size / 1024), partes,
    subidoISO: new Date().toISOString(), por: djYo() || (ME && ME.email) || "", _upd: Date.now() };
  await setDoc(doc(db, DJ_ARCH, id), meta);
  djArchLimpiar();
  return Object.assign({ _id: id, dataUrl: "data:" + mime + ";base64," + b64 }, meta);
}
async function djArchBajar(a) {
  let b64 = "";
  for (let i = 0; i < (Number(a.partes) || 1); i++) { const s = await getDoc(doc(db, DJ_ARCH, a._id, "p", String(i))); b64 += s.exists() ? s.data().d : ""; }
  return "data:" + a.mime + ";base64," + b64;
}
// Borra los archivos de declaraciones de más de 3 meses (una vez por sesión)
let djLimpiado = false;
async function djArchLimpiar() {
  if (djLimpiado) return; djLimpiado = true;
  try {
    const h = new Date(); h.setMonth(h.getMonth() - DJ_MESES_GUARDA);
    const corte = h.getFullYear() + "-" + String(h.getMonth() + 1).padStart(2, "0");
    const q = await getDocs(query(collection(db, DJ_ARCH), where("periodo", "<", corte), limit(40)));
    for (const d of q.docs) { if (d.data().periodo) await djArchBorrar(d.id); }
  } catch (e) { console.warn("Limpieza de archivos de declaraciones:", e); }
}
// La IA lee un documento (RCV, F200, F400 o QR) y devuelve sus datos
const DJ_PROMPTS = {
  rcv: 'Es la "Constancia de Registro de Compras y Ventas" (RCV) de Impuestos Nacionales de Bolivia. Responde SOLO un JSON: {"nit":"","mes":"","anio":"","ventasCantidad":"","ventasImporteTotal":"","comprasCantidad":"","comprasImporteTotal":"","comprasConDerechoCF":""}',
  f200: 'Es el Formulario 200 (IVA) de Impuestos Nacionales de Bolivia. Responde SOLO un JSON: {"nit":"","mes":"","anio":"","fechaPresentacion":"dd/mm/aaaa","ventas":"casilla 13","compras":"casilla 11","creditoSiguienteMes":"casilla 592: saldo de crédito fiscal a favor del contribuyente para el período siguiente","saldoFisco":"casilla 996: saldo a favor del fisco (impuesto a pagar)"}',
  f400: 'Es el Formulario 400 (IT) de Impuestos Nacionales de Bolivia. Responde SOLO un JSON: {"nit":"","mes":"","anio":"","fechaPresentacion":"dd/mm/aaaa","ingresos":"casilla 13","iueCompensado":"casilla 664","saldoFisco":"casilla 996: saldo a favor del fisco (impuesto a pagar)"}',
  iue: 'Es el comprobante de pago del Formulario 500 (IUE) de Impuestos Nacionales de Bolivia (puede ser el formulario 500, la boleta o constancia de pago, o el comprobante del banco o del QR). Responde SOLO un JSON: {"nit":"","gestion":"aaaa (gestión fiscal que se declara, no la fecha de pago)","importePagado":"importe efectivamente pagado","fechaPago":"aaaa-mm-dd","nroOrden":"número de orden o transacción"}',
  qr: 'Es un código QR para pagar impuestos en Bolivia (puede decir el monto, la fecha de vencimiento y el formulario). Responde SOLO un JSON: {"monto":"","vence":"aaaa-mm-dd","formulario":"200 o 400","periodo":"mm/aaaa"}',
  qr2: 'Es un código QR para pagar impuestos en Bolivia (puede decir el monto, la fecha de vencimiento y el formulario). Responde SOLO un JSON: {"monto":"","vence":"aaaa-mm-dd","formulario":"200 o 400","periodo":"mm/aaaa"}'
};
async function djLeerIA(tipo, dataUrl) {
  if (!DJ_PROMPTS[tipo]) return { error: "" };
  const mime = (dataUrl.match(/^data:([^;]+);base64,/) || [])[1] || "";
  if (!/^image\/|application\/pdf/.test(mime)) return { error: "" };
  const cfg = await loadConfigDoc();
  const key = (cfg.visionKey || cfg.aiKey || cfg.geminiKey || "").trim();
  if (!key) return { error: "Falta la clave de Gemini (Configuración → IA)." };
  const mk = (model, sp) => JSON.stringify({ contents: [{ role: "user", parts: [{ text: DJ_PROMPTS[tipo] + ". Los importes solo con números y punto decimal (ej. 118582.28). Si un dato no aparece, cadena vacía. Sin texto extra." }, { inline_data: { mime_type: mime, data: dataUrl.replace(/^data:[^;]+;base64,/, "") } }] }],
    generationConfig: cxGenConfig(model, { temperature: 0.1, maxOutputTokens: 1024, responseMimeType: "application/json" }, sp) });
  const base = /latest|gemini-3/.test(cfg.visionModel || "") ? cfg.visionModel : "gemini-3.5-flash-lite";
  let err = "";
  for (const model of [base, ...CX_GEMINI_FALLBACKS].filter((m, i, a) => m && a.indexOf(m) === i)) {
    let sp = false;
    for (let k = 0; k < 3; k++) {
      try {
        const body = mk(model, sp);
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`, { method: "POST", headers: { "Content-Type": "application/json" }, body });
        if (res.ok) {
          const j = await res.json();
          const t = ((j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || []).map(p => p.text || "").join("").replace(/```json|```/g, "").trim();
          try { return { data: JSON.parse(t) }; } catch (e) { const m = t.match(/\{[\s\S]*\}/); if (m) try { return { data: JSON.parse(m[0]) }; } catch (_) {} }
          return { error: "La IA no pudo leer el documento." };
        }
        err = "(" + res.status + ")"; if (res.status === 400 && !sp) { sp = true; continue; } if (res.status !== 503 && res.status !== 429 && res.status !== 500) break;
      } catch (e) { err = String(e.message || e); }
      await new Promise(z => setTimeout(z, 700));
    }
  }
  return { error: "La IA está ocupada " + err + ". Toca «Leer con IA» de nuevo en unos segundos." };
}

// ---------- ESCANEAR FACTURAS CON EL CELULAR (v112) ----------
// Declaraciones → formulario → «📱 Escanear facturas con el celular»: muestra un QR que abre escanear.html?s=<sesión>
// en el celular. El celular saca fotos y las guarda en escaneos/{sid}/img/{id} (foto) y escaneos/{sid}/fotos/{id}
// (ficha: estado, miniatura, datos). Esta ventana las ve en tiempo real, las lee con Gemini (la clave queda en la
// compu, nunca va al celular), deja corregir cada dato y descarga el Excel con la plantilla oficial del Registro
// de Compras (compras-excel.js). Las fotos se borran a los 3 meses; los datos quedan.
const ESC_DIAS = 7;               // la sesión del QR vale 7 días (se renueva sola al volver a abrirla)
const ESC_CAMPOS = [
  ["nitProveedor", "NIT proveedor", 105], ["razonSocial", "Razón social", 170], ["codigoAutorizacion", "Cód. autorización", 170],
  ["numeroFactura", "N.º factura", 78], ["fecha", "Fecha", 92], ["importeTotal", "Importe total", 90], ["descuentos", "Descuentos", 78],
  ["ice", "ICE", 70, 1], ["iehd", "IEHD", 70, 1], ["ipj", "IPJ", 70, 1], ["tasas", "Tasas", 70, 1], ["otroNoSujeto", "No sujeto a CF", 80, 1],
  ["exentos", "Exentos", 70, 1], ["tasaCero", "Tasa cero", 70, 1], ["giftCard", "Gift card", 70, 1], ["codigoControl", "Cód. control", 100]
];
const ESC_PROMPT = `Eres un lector de facturas de COMPRA de Bolivia (Impuestos Nacionales: facturas electrónicas o computarizadas del SIAT y facturas antiguas con código de control). Recibes la foto (o PDF) de UNA factura. Extrae los datos exactamente como aparecen; no inventes nada.
- esFactura: false si no es una factura (recibo, nota de venta, ticket, proforma, comprobante de pago o foto de otra cosa).
- nitProveedor: NIT de quien EMITE la factura (arriba, junto al nombre de la empresa). Solo dígitos.
- razonSocial: nombre o razón social de quien emite.
- codigoAutorizacion: «CÓD. AUTORIZACIÓN», «CUF» o «N.º AUTORIZACIÓN». Si viene partido en varias líneas, únelo sin espacios.
- numeroFactura: «FACTURA N.º». Solo dígitos.
- fecha: fecha de emisión en formato dd/mm/aaaa.
- nitComprador: NIT/CI/CEX del cliente (comprador). Solo dígitos.
- subtotal: SUBTOTAL antes del descuento (si la factura no tiene subtotal, el TOTAL).
- descuento: DESCUENTO, bonificación o rebaja. 0 si no hay.
- giftCard: MONTO GIFT CARD. 0 si no hay.
- total: TOTAL o MONTO A PAGAR.
- baseCF: IMPORTE BASE CRÉDITO FISCAL si aparece; 0 si no.
- ice, iehd, ipj, tasas, otroNoSujeto, exentos, tasaCero: importes de ICE, IEHD, IPJ, tasas, otros no sujetos a crédito fiscal, exentos y gravados a tasa cero, solo si la factura los muestra; 0 si no.
- codigoControl: «CÓDIGO DE CONTROL» (formato XX-XX-XX-XX), solo en facturas antiguas; vacío si no tiene.
- legible: false si algún dato importante está borroso, cortado o tapado. ilegibles: los nombres de esos datos.
Importes como número con punto decimal.`;
const ESC_ESQUEMA = {
  type: "OBJECT",
  properties: Object.assign({ esFactura: { type: "BOOLEAN" }, legible: { type: "BOOLEAN" }, ilegibles: { type: "ARRAY", items: { type: "STRING" } } },
    ...["nitProveedor", "razonSocial", "codigoAutorizacion", "numeroFactura", "fecha", "nitComprador", "codigoControl"].map(k => ({ [k]: { type: "STRING" } })),
    ...["subtotal", "descuento", "giftCard", "total", "baseCF", "ice", "iehd", "ipj", "tasas", "otroNoSujeto", "exentos", "tasaCero"].map(k => ({ [k]: { type: "NUMBER" } }))),
  required: ["esFactura", "nitProveedor", "razonSocial", "codigoAutorizacion", "numeroFactura", "fecha", "total", "legible"]
};
async function escLeerIA(dataUrl) {
  const cfg = await loadConfigDoc();
  const key = (cfg.visionKey || cfg.aiKey || cfg.geminiKey || "").trim();
  if (!key) return { error: "Falta la clave de Gemini (Configuración → IA)." };
  const mime = (dataUrl.match(/^data:([^;]+);base64,/) || [])[1] || "image/jpeg";
  const parts = [{ text: ESC_PROMPT }, { inline_data: { mime_type: mime, data: dataUrl.replace(/^data:[^;]+;base64,/, "") } }];
  const base = /latest|gemini-3/.test(cfg.visionModel || "") ? cfg.visionModel : "gemini-3.5-flash-lite";
  let err = "";
  for (const model of [base, ...CX_GEMINI_FALLBACKS].filter((m, i, a) => m && a.indexOf(m) === i)) {
    let sp = false;
    for (let k = 0; k < 3; k++) {
      try {
        const body = JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: cxGenConfig(model, { temperature: 0.1, maxOutputTokens: 1500, responseMimeType: "application/json", responseSchema: ESC_ESQUEMA }, sp) });
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`, { method: "POST", headers: { "Content-Type": "application/json" }, body });
        if (res.ok) {
          const j = await res.json();
          const t = ((j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || []).map(p => p.text || "").join("").replace(/```json|```/g, "").trim();
          try { return { data: JSON.parse(t) }; } catch (e) { const m = t.match(/\{[\s\S]*\}/); if (m) try { return { data: JSON.parse(m[0]) }; } catch (_) {} }
          return { error: "La IA no pudo leer la factura." };
        }
        err = "(" + res.status + ")"; if (res.status === 400 && !sp) { sp = true; continue; } if (res.status !== 503 && res.status !== 429 && res.status !== 500) break;
      } catch (e) { err = String(e.message || e); }
      await new Promise(z => setTimeout(z, 700));
    }
  }
  return { error: "La IA está ocupada " + err + ". Toca «↻ Leer de nuevo» en un rato." };
}
// Lo que devuelve la IA → datos de la fila del Registro de Compras
function escDeIA(a) {
  const n = v => { const x = ComprasExcel.num(v); return x ? x.toFixed(2) : ""; }, dg = v => String(v || "").replace(/\D/g, "");
  const sub = ComprasExcel.num(a.subtotal), desc = ComprasExcel.num(a.descuento), tot = ComprasExcel.num(a.total);
  const f = ComprasExcel.fecha(a.fecha);
  return {
    nitProveedor: dg(a.nitProveedor), razonSocial: String(a.razonSocial || "").trim().toUpperCase(),
    codigoAutorizacion: String(a.codigoAutorizacion || "").replace(/\s+/g, "").toUpperCase(), numeroFactura: dg(a.numeroFactura),
    fecha: f ? ComprasExcel.fechaTxt(f) : String(a.fecha || ""), nitComprador: dg(a.nitComprador),
    importeTotal: (sub > 0 ? sub : tot + desc).toFixed(2), descuentos: n(desc), giftCard: n(a.giftCard),
    ice: n(a.ice), iehd: n(a.iehd), ipj: n(a.ipj), tasas: n(a.tasas), otroNoSujeto: n(a.otroNoSujeto), exentos: n(a.exentos), tasaCero: n(a.tasaCero),
    codigoControl: String(a.codigoControl || "").replace(/\s+/g, "").toUpperCase(), baseFactura: n(a.baseCF)
  };
}
let QR_P = null, CE_P = null;
function escCargarQR() {
  if (window.QRCode) return Promise.resolve(window.QRCode);
  if (!QR_P) QR_P = new Promise((res, rej) => { const sc = document.createElement("script"); sc.src = "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"; sc.onload = () => res(window.QRCode); sc.onerror = () => { QR_P = null; rej(new Error("No se pudo cargar el generador de QR.")); }; document.head.appendChild(sc); });
  return QR_P;
}
function escCargarExcel() {
  if (window.ComprasExcel) return Promise.resolve(window.ComprasExcel);
  if (!CE_P) CE_P = new Promise((res, rej) => { const sc = document.createElement("script"); sc.src = "compras-excel.js?v=" + APP_VERSION; sc.onload = () => res(window.ComprasExcel); sc.onerror = () => { CE_P = null; rej(new Error("No se pudo cargar el armador del Excel.")); }; document.head.appendChild(sc); });
  return CE_P;
}
function escIdNuevo(n) { return Array.from(crypto.getRandomValues(new Uint8Array(n || 24)), b => "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"[b & 63]).join(""); }
// Busca la sesión de esta declaración (o la crea) y la deja vigente 7 días más
async function escSesion(r) {
  const vence = new Date(Date.now() + ESC_DIAS * 86400000);
  const q = await getDocs(query(collection(db, "escaneos"), where("recId", "==", r.id), limit(1)));
  if (!q.empty) {
    const d = q.docs[0];
    await updateDoc(d.ref, { vence, cliente: r.clienteNombre || "", nit: String(r.nit || "") });
    return { id: d.id, ...d.data(), vence };
  }
  const id = escIdNuevo(), periodo = recPeriodoKey(r);
  const s = { recId: r.id, nit: String(r.nit || ""), cliente: r.clienteNombre || "", periodo, periodoTxt: periodo ? recPeriodoTxt(periodo) : "", creadoPor: djYo(), creadoUid: (ME && ME.uid) || "", creado: serverTimestamp(), vence };
  await setDoc(doc(db, "escaneos", id), s);
  return { id, ...s };
}
// Borra las fotos (no los datos) de sesiones de hace más de 3 meses, para no llenar el 1 GB gratis. Una vez por visita.
let ESC_LIMPIO = false;
async function escLimpiarViejas() {
  if (ESC_LIMPIO) return; ESC_LIMPIO = true;
  try {
    const q = await getDocs(query(collection(db, "escaneos"), where("vence", "<", new Date(Date.now() - (90 - ESC_DIAS) * 86400000)), limit(20)));
    for (const s of q.docs) {
      if (s.data().fotosBorradas) continue;
      const imgs = await getDocs(collection(db, "escaneos", s.id, "img"));
      for (const d of imgs.docs) await deleteDoc(d.ref);
      await updateDoc(s.ref, { fotosBorradas: true });
    }
  } catch (e) { console.warn("Limpieza de fotos de facturas:", e); }
}
function escAchicar(fuente, w, h, lado, max) {
  const k = Math.min(1, lado / Math.max(w, h));
  const c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k);
  c.getContext("2d").drawImage(fuente, 0, 0, c.width, c.height);
  let q = 0.82, url = c.toDataURL("image/jpeg", q);
  while (url.length > max && q > 0.35) { q -= 0.1; url = c.toDataURL("image/jpeg", q); }
  return url;
}

async function escAbrir(r) {
  if (!r) return;
  const canEdit = canEditClientes();
  const bg = document.createElement("div");
  bg.style = "position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:130;display:flex;align-items:center;justify-content:center;padding:14px";
  bg.innerHTML = `<div style="background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:18px;width:1400px;max-width:98vw;max-height:96vh;overflow:auto">
    <div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start"><div><h3 style="margin:0">📱 Escanear facturas con el celular</h3>
      <div class="note" style="margin:2px 0 0"><b>${escape(r.clienteNombre || "—")}</b> · NIT <span class="mono">${escape(String(r.nit || "—"))}</span> · Período <b>${escape(recPeriodoTxt(recPeriodoKey(r)))}</b></div></div>
      <button class="mini" type="button" data-x>✕</button></div>
    <div id="esc_cuerpo"><p class="lead"><span class="cx-spin"></span> Preparando la sesión…</p></div></div>`;
  document.body.appendChild(bg);
  const $b = id => bg.querySelector("#" + id);
  const E = { sid: "", docs: [], cola: [], trabajando: false, extra: false, unsub: null, pend: false, cerrado: false };
  const cerrar = () => { E.cerrado = true; if (E.unsub) E.unsub(); bg.remove(); document.removeEventListener("keydown", tecla); };
  const tecla = e => { if (e.key === "Escape" && !bg.querySelector("#esc_ver")) cerrar(); };
  document.addEventListener("keydown", tecla);
  bg.addEventListener("click", e => { if (e.target === bg || e.target.closest("[data-x]")) cerrar(); });
  let S;
  try { [S] = await Promise.all([escSesion(r), escCargarExcel()]); }
  catch (e) {
    $b("esc_cuerpo").innerHTML = `<p class="msg err">No se pudo abrir la sesión de escaneo: ${escape(e.code || e.message)}.${/permission/i.test(String(e.code || e.message)) ? " Faltan las reglas de Firestore para «escaneos» (ver firestore-rules-COMPLETO.txt)." : ""}</p>`;
    return;
  }
  E.sid = S.id;
  escLimpiarViejas();
  const url = new URL("escanear.html?s=" + S.id, location.href).href;
  const ctx = { periodo: S.periodo || recPeriodoKey(r), nitCliente: String(r.nit || "") };
  $b("esc_cuerpo").innerHTML = `
    <div style="display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start;margin:12px 0">
      <div style="text-align:center"><div id="esc_qr" style="background:#fff;padding:10px;border-radius:10px;border:1px solid var(--line);width:220px;height:220px"></div>
        <div class="note" style="margin-top:4px">Vale hasta el ${escape(S.vence.toLocaleDateString("es-BO"))}</div>
        <button class="mini" type="button" id="esc_copiar">🔗 Copiar enlace</button></div>
      <div style="flex:1;min-width:280px">
        <ol style="margin:0 0 10px;padding-left:20px;line-height:1.6">
          <li>Abre la <b>cámara del celular</b> y apunta a este código QR. Toca el enlace que aparece.</li>
          <li>Saca <b>una foto por factura</b>, sobre una mesa y con buena luz.</li>
          <li>Cada foto aparece abajo y <b>la IA la lee sola</b> (deja esta ventana abierta mientras escaneas).</li>
          <li>Revisa y corrige los datos (las casillas se guardan solas) y toca <b>«⬇ Descargar Excel»</b>. Ese Excel se sube tal cual al Registro de Compras del SIAT.</li>
        </ol>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          ${canEdit ? `<label class="btn sec" style="border:1px solid var(--line);cursor:pointer">⬆ Subir fotos o PDF desde la compu<input type="file" id="esc_subir" multiple accept="image/*,application/pdf" style="display:none"></label>
          <button class="btn sec" type="button" id="esc_mano" style="border:1px solid var(--line)">＋ Agregar a mano</button>` : ""}
          <button class="btn" type="button" id="esc_excel">⬇ Descargar Excel</button>
          <label style="display:flex;gap:6px;align-items:center;font-size:13px"><input type="checkbox" id="esc_extra" style="width:auto"> Ver ICE, IEHD, IPJ, tasas, exentos…</label>
        </div>
        <div class="msg" id="esc_msg"></div>
        <div id="esc_res" style="margin-top:6px"></div>
      </div></div>
    <div id="esc_tabla" style="overflow:auto"></div>`;
  try { const QR = await escCargarQR(); new QR($b("esc_qr"), { text: url, width: 200, height: 200, correctLevel: QR.CorrectLevel.M }); }
  catch (e) { $b("esc_qr").innerHTML = `<p class="note">No se pudo dibujar el QR. Usa «Copiar enlace» y ábrelo en el celular.</p>`; }
  $b("esc_copiar").onclick = () => { try { navigator.clipboard.writeText(url); $b("esc_copiar").textContent = "✓ Copiado"; } catch (e) { prompt("Copia este enlace:", url); } };
  $b("esc_extra").onchange = e => { E.extra = e.target.checked; pintar(); };
  const msg = (t, cls) => { const m = $b("esc_msg"); if (m) { m.className = "msg " + (cls || ""); m.innerHTML = t; } };
  const fRef = id => doc(db, "escaneos", E.sid, "fotos", id);

  // ---- La lista en tiempo real ----
  const clave = d => [String(d.nitProveedor || "").replace(/\D/g, ""), String(d.numeroFactura || "").replace(/\D/g, ""), String(d.codigoAutorizacion || "").toUpperCase()].join("|");
  function pintar() {
    const caja = $b("esc_tabla"); if (!caja) return;
    if (caja.contains(document.activeElement) && document.activeElement.tagName === "INPUT") { E.pend = true; return; } // no se repinta mientras se escribe
    E.pend = false;
    const cols = ESC_CAMPOS.filter(c => E.extra || !c[3]);
    const vistas = {}; E.docs.forEach(x => { if (x.datos) { const k = clave(x.datos); vistas[k] = (vistas[k] || 0) + 1; } });
    let tot = 0, cf = 0, nListas = 0, nAvisos = 0, nFaltan = 0;
    const filas = E.docs.map((x, i) => {
      const d = x.datos || {};
      const est = x.estado === "lista" ? "" : x.estado === "leyendo" ? `<span class="badge warn">🤖 Leyendo…</span>` : x.estado === "nueva" ? `<span class="badge mut">⏳ En espera</span>` :
        x.estado === "no_factura" ? `<span class="badge danger">No parece factura</span>` : `<span class="badge danger" title="${escape(x.error || "")}">✕ ${escape(String(x.error || "Error").slice(0, 60))}</span>`;
      let av = "";
      if (x.estado === "lista") {
        const rv = ComprasExcel.revisar(d, ctx), c = ComprasExcel.calcular(d);
        nListas++; tot += c.total; cf += c.cf;
        const avisos = rv.avisos.slice();
        if (vistas[clave(d)] > 1 && d.numeroFactura) avisos.push("factura repetida en esta lista");
        if (x.ilegible) avisos.push("la IA no leyó bien: " + x.ilegible);
        if (rv.faltan.length) nFaltan++; else if (avisos.length) nAvisos++;
        av = (rv.faltan.length ? `<div style="color:var(--danger)">Falta: ${escape(rv.faltan.join(", "))}</div>` : "") + avisos.map(a => `<div style="color:var(--warn)">⚠ ${escape(a)}</div>`).join("") || `<span style="color:var(--ok)">✓</span>`;
      }
      const celdas = cols.map(([k, , w]) => `<td style="padding:3px"><input data-f="${k}" data-id="${x.id}" value="${escape(d[k] == null ? "" : d[k])}" ${canEdit && x.estado === "lista" ? "" : "disabled"} style="width:${w}px;padding:5px 6px;font-size:12.5px${/^(importe|descuentos|ice|iehd|ipj|tasas|otro|exentos|tasaCero|giftCard)/.test(k) ? ";text-align:right" : ""}"></td>`).join("");
      const c = x.estado === "lista" ? ComprasExcel.calcular(d) : null;
      return `<tr data-row="${x.id}"><td class="mono">${i + 1}</td>
        <td style="padding:3px">${x.mini ? `<img src="${x.mini}" data-ver="${x.id}" title="Ver la foto" style="width:38px;height:48px;object-fit:cover;border-radius:5px;cursor:zoom-in;display:block">` : x.origen === "manual" ? `<span class="note">a mano</span>` : `<button class="mini" type="button" data-ver="${x.id}">📄 Ver</button>`}</td>
        ${est ? `<td colspan="${cols.length}">${est}</td>` : celdas}
        <td class="mono" style="text-align:right">${c ? c.base.toFixed(2) : ""}</td><td class="mono" style="text-align:right">${c ? c.cf.toFixed(2) : ""}</td>
        <td style="font-size:11.5px;min-width:160px">${av}</td>
        <td style="white-space:nowrap">${canEdit && x.estado !== "leyendo" && x.origen !== "manual" ? `<button class="mini" type="button" data-releer="${x.id}" title="Leer de nuevo con la IA">↻</button>` : ""}${canEdit ? `<button class="mini" type="button" data-borrar="${x.id}" title="Quitar de la lista">✕</button>` : ""}</td></tr>`;
    }).join("");
    caja.innerHTML = `<table style="font-size:12.5px"><thead><tr><th>#</th><th>Foto</th>${cols.map(c => `<th>${c[1]}</th>`).join("")}<th style="text-align:right">Base CF</th><th style="text-align:right">Crédito fiscal 13%</th><th>Revisión</th><th></th></tr></thead>
      <tbody>${filas || `<tr><td colspan="${cols.length + 6}" style="color:var(--muted);padding:16px">Todavía no hay facturas. Escanea el QR con el celular y saca la primera foto.</td></tr>`}</tbody></table>`;
    const fmt = n => n.toLocaleString("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    $b("esc_res").innerHTML = `<div class="kpis" style="margin:0"><div class="kpi"><div class="n">${E.docs.length}</div><div class="l">Fotos</div></div><div class="kpi"><div class="n">${nListas}</div><div class="l">Leídas</div></div>
      <div class="kpi"><div class="n" style="color:var(--danger)">${nFaltan}</div><div class="l">Les falta un dato</div></div><div class="kpi"><div class="n" style="color:var(--warn)">${nAvisos}</div><div class="l">Con aviso</div></div>
      <div class="kpi"><div class="n">Bs ${fmt(tot)}</div><div class="l">Importe total</div></div><div class="kpi"><div class="n">Bs ${fmt(cf)}</div><div class="l">Crédito fiscal</div></div></div>`;
  }
  $b("esc_tabla").addEventListener("focusout", () => setTimeout(() => { if (E.pend) pintar(); }, 50));
  $b("esc_tabla").addEventListener("change", async e => {
    const i = e.target.closest("input[data-f]"); if (!i) return;
    let v = i.value.trim();
    if (i.dataset.f === "fecha") { const f = ComprasExcel.fecha(v); if (f) v = ComprasExcel.fechaTxt(f); }
    if (/^(razonSocial|codigoAutorizacion|codigoControl)$/.test(i.dataset.f)) v = v.toUpperCase();
    i.value = v;
    try { await updateDoc(fRef(i.dataset.id), { ["datos." + i.dataset.f]: v, editadoPor: djYo(), editadoEn: serverTimestamp() }); i.style.outline = "2px solid var(--ok)"; setTimeout(() => { i.style.outline = ""; }, 1200); }
    catch (err) { i.style.outline = "2px solid var(--danger)"; msg("No se guardó: " + escape(err.code || err.message), "err"); }
  });
  $b("esc_tabla").addEventListener("click", async e => {
    const ver = e.target.closest("[data-ver]"), rel = e.target.closest("[data-releer]"), bor = e.target.closest("[data-borrar]");
    if (ver) {
      const s = await getDoc(doc(db, "escaneos", E.sid, "img", ver.dataset.ver)).catch(() => null);
      const img = s && s.exists() ? s.data().img : "";
      if (!img) { msg("La foto ya no está (las fotos se borran a los 3 meses).", "err"); return; }
      const v = document.createElement("div"); v.id = "esc_ver";
      v.style = "position:fixed;inset:0;background:rgba(0,0,0,.85);z-index:140;display:flex;align-items:center;justify-content:center;padding:14px;cursor:zoom-out";
      v.innerHTML = /^data:application\/pdf/.test(img) ? `<iframe src="${img}" style="width:90vw;height:92vh;border:0;background:#fff"></iframe>` : `<img src="${img}" style="max-width:96vw;max-height:94vh;border-radius:8px">`;
      const fuera = ev => { if (ev.key === "Escape") { v.remove(); document.removeEventListener("keydown", fuera); } };
      v.onclick = () => { v.remove(); document.removeEventListener("keydown", fuera); };
      document.addEventListener("keydown", fuera);
      document.body.appendChild(v);
    } else if (rel) {
      await updateDoc(fRef(rel.dataset.releer), { estado: "nueva", error: "" }).catch(err => msg("No se pudo: " + escape(err.code || err.message), "err"));
    } else if (bor) {
      if (!confirm("¿Quitar esta factura de la lista? (también se borra su foto)")) return;
      try { await deleteDoc(fRef(bor.dataset.borrar)); await deleteDoc(doc(db, "escaneos", E.sid, "img", bor.dataset.borrar)); }
      catch (err) { msg("No se pudo quitar: " + escape(err.code || err.message), "err"); }
    }
  });

  // ---- Lectura con la IA: una foto a la vez; si dos compus tienen la ventana abierta, solo una la lee ----
  async function trabajar() {
    if (E.trabajando || !canEdit) return;
    E.trabajando = true;
    try {
      while (E.cola.length && !E.cerrado) {
        const id = E.cola.shift(), ref = fRef(id);
        const tomada = await runTransaction(db, async tx => {
          const s = await tx.get(ref); if (!s.exists()) return false;
          const x = s.data(), atascada = x.estado === "leyendo" && Date.now() - (x.leyendoDesde || 0) > 180000;
          if (x.estado !== "nueva" && !atascada) return false;
          tx.update(ref, { estado: "leyendo", leyendoDesde: Date.now(), leyendoPor: djYo() }); return true;
        }).catch(() => false);
        if (!tomada) continue;
        const im = await getDoc(doc(db, "escaneos", E.sid, "img", id)).catch(() => null);
        const img = im && im.exists() ? im.data().img : "";
        if (!img) { await updateDoc(ref, { estado: "error", error: "No llegó la foto; sácala de nuevo" }).catch(() => {}); continue; }
        const res = await escLeerIA(img);
        if (res.error) { await updateDoc(ref, { estado: "error", error: res.error }).catch(() => {}); continue; }
        const a = res.data || {};
        if (a.esFactura === false) { await updateDoc(ref, { estado: "no_factura", ia: a }).catch(() => {}); continue; }
        const datos = escDeIA(a);
        const ileg = a.legible === false ? ((a.ilegibles || []).join(", ") || "revisa la foto") : "";
        await updateDoc(ref, { estado: "lista", datos, ia: a, ilegible: ileg, error: "", leidoEn: serverTimestamp() }).catch(() => {});
      }
    } finally { E.trabajando = false; }
  }
  E.unsub = onSnapshot(query(collection(db, "escaneos", E.sid, "fotos"), orderBy("creado", "asc")), snap => {
    E.docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    E.docs.forEach(x => { if ((x.estado === "nueva" || (x.estado === "leyendo" && Date.now() - (x.leyendoDesde || 0) > 180000)) && E.cola.indexOf(x.id) < 0) E.cola.push(x.id); });
    pintar(); trabajar();
  }, err => msg("No se puede ver la lista: " + escape(err.code || err.message), "err"));

  // ---- Subir desde la compu y agregar a mano ----
  if ($b("esc_subir")) $b("esc_subir").onchange = async e => {
    const files = [...e.target.files]; e.target.value = "";
    for (const f of files) {
      msg(`<span class="cx-spin"></span> Subiendo ${escape(f.name)}…`);
      try {
        let img = "", mini = "";
        if (/pdf/.test(f.type)) {
          img = await djLeerArchivo(f);
          if (img.length > 950000) { msg(`«${escape(f.name)}» es muy pesado (máx. ~700 KB para PDF). Sácale una foto o captura.`, "err"); continue; }
        } else {
          const u = URL.createObjectURL(f), im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("no se pudo abrir la imagen")); i.src = u; });
          img = escAchicar(im, im.naturalWidth, im.naturalHeight, 1600, 900000); mini = escAchicar(im, im.naturalWidth, im.naturalHeight, 240, 60000); URL.revokeObjectURL(u);
        }
        const id = Date.now().toString(36) + "-" + escIdNuevo(8);
        await setDoc(doc(db, "escaneos", E.sid, "img", id), { img, creado: serverTimestamp() });
        await setDoc(fRef(id), { estado: "nueva", mini, origen: "compu", creado: serverTimestamp() });
        msg("");
      } catch (err) { msg("No se pudo subir «" + escape(f.name) + "»: " + escape(err.code || err.message), "err"); }
    }
  };
  if ($b("esc_mano")) $b("esc_mano").onclick = async () => {
    const id = Date.now().toString(36) + "-" + escIdNuevo(8);
    try { await setDoc(fRef(id), { estado: "lista", origen: "manual", datos: { fecha: "", descuentos: "" }, creado: serverTimestamp(), editadoPor: djYo() }); }
    catch (err) { msg("No se pudo agregar: " + escape(err.code || err.message), "err"); }
  };

  // ---- Excel con la plantilla oficial del Registro de Compras ----
  $b("esc_excel").onclick = async () => {
    const listas = E.docs.filter(x => x.estado === "lista");
    const buenas = listas.filter(x => !ComprasExcel.revisar(x.datos, ctx).faltan.length);
    const malas = listas.length - buenas.length, sinLeer = E.docs.length - listas.length;
    if (!buenas.length) { msg("Todavía no hay facturas completas para el Excel.", "err"); return; }
    if ((malas || sinLeer) && !confirm(`Van ${buenas.length} factura(s) al Excel.\n` + (malas ? `• ${malas} no van porque les falta un dato (en rojo).\n` : "") + (sinLeer ? `• ${sinLeer} no van porque no se leyeron (en espera, con error o no son factura).\n` : "") + "\n¿Descargar igual?")) return;
    const ord = buenas.map(x => x.datos).sort((a, b) => { const fa = ComprasExcel.fecha(a.fecha), fb = ComprasExcel.fecha(b.fecha); return (fa ? fa.a * 10000 + fa.m * 100 + fa.d : 0) - (fb ? fb.a * 10000 + fb.m * 100 + fb.d : 0); });
    try {
      msg(`<span class="cx-spin"></span> Armando el Excel…`);
      const [Z, pl] = await Promise.all([djCargarZip(), fetch(ComprasExcel.PLANTILLA).then(x => { if (!x.ok) throw new Error("no se encontró la plantilla"); return x.arrayBuffer(); })]);
      const blob = await ComprasExcel.armar(Z, pl, ord, "blob");
      const per = (ctx.periodo || "").split("-");
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
      a.download = `Compras_${String(r.nit || "").replace(/\D/g, "")}_${per[1] || ""}${per[0] || ""}.xlsx`;
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
      updateDoc(doc(db, "escaneos", E.sid), { excelEn: serverTimestamp(), excelPor: djYo(), excelFilas: ord.length }).catch(() => {});
      msg(`✓ Excel descargado con ${ord.length} factura(s). Súbelo en el SIAT → Registro de Compras → Importar.`, "ok");
    } catch (err) { msg("No se pudo armar el Excel: " + escape(err.message || err), "err"); }
  };
}

// ---------- FICHA DEL CLIENTE (antes "HistorialClientes" en Sheets) ----------
const FI_UI = { nit: "", anio: String(new Date().getFullYear()), recs: [], cargando: false };
function fiNit(v) { return String(v == null ? "" : v).replace(/\D/g, ""); }
// 👁 Ficha rápida: datos del cliente en un panel lateral, sin cambiar de pestaña. Va en cada lista donde sale un cliente.
const fichaOjo = nit => fiNit(nit) ? `<button type="button" class="mini fi-ojo" data-fnit="${fiNit(nit)}" title="Ver ficha del cliente" style="padding:1px 6px;margin-left:4px;vertical-align:middle">👁</button>` : "";
function fichaRapida(nit) {
  nit = fiNit(nit); if (!nit) return;
  document.querySelectorAll(".fr-bg").forEach(x => x.remove());
  const bg = document.createElement("div"); bg.className = "fr-bg";
  bg.style = "position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:120;display:flex;justify-content:flex-end";
  bg.innerHTML = `<div class="fr-box" style="background:var(--panel);width:440px;max-width:100vw;height:100%;overflow:auto;padding:18px 18px 30px;border-left:1px solid var(--line);box-shadow:-8px 0 24px rgba(0,0,0,.2)"><p class="lead"><span class="cx-spin"></span> Cargando…</p></div>`;
  document.body.appendChild(bg);
  const cerrar = () => { bg.remove(); document.removeEventListener("keydown", esc); };
  const esc = e => { if (e.key === "Escape") cerrar(); };
  document.addEventListener("keydown", esc);
  bg.onclick = e => { if (e.target === bg) cerrar(); };
  bdEnsureLoaded(() => {
    const box = bg.querySelector(".fr-box"); if (!box) return;
    const c = BD.find(x => fiNit(bdV(x, "nit")) === nit);
    const canEd = canEditClientes();
    const fila = (lbl, v, secreto) => v ? `<div style="display:flex;gap:6px;align-items:flex-start;padding:4px 0;border-bottom:1px solid var(--line)"><span style="color:var(--muted);flex:0 0 130px;font-size:12px">${escape(lbl)}</span><b style="flex:1;font-size:13px;overflow-wrap:anywhere">${escape(v)}</b><button type="button" class="mini fr-cp" data-v="${escape(v)}" title="Copiar" style="padding:1px 6px">📋</button></div>` : "";
    let h = `<div style="display:flex;gap:8px;align-items:flex-start;margin-bottom:10px"><div style="flex:1"><h3 style="margin:0">${escape(c ? (bdV(c, "nombre") || bdV(c, "razon")) : "NIT " + nit)}</h3>${c ? `<div style="margin-top:4px"><span class="badge ${bdIsActivo(c) ? "ok" : "off"}">${escape(bdV(c, "estado") || "—")}</span></div>` : ""}</div><button class="mini" id="fr_x">✕</button></div>`;
    h += `<div id="fr_ant" style="margin:0 0 8px"><span class="note" style="margin:0"><span class="cx-spin"></span> Calculando antigüedad…</span></div>`;
    if (!c) h += `<p class="note">Este NIT no está en la Base de Datos.</p>`;
    else BD_GROUPS.forEach(g => {
      const campos = BD_FIELDS.filter(f => f[2] === g && (f[3] !== "secret" || canEd)).map(f => fila(f[1], bdV(c, f[0]))).join("");
      if (campos) h += `<h4 style="margin:14px 0 4px;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:var(--muted)">${escape(g)}</h4>${campos}`;
    });
    // Últimas recepciones (si ya están cargadas)
    const recs = (LT_DATA || []).filter(r => fiNit(r.nit) === nit).sort((a, b) => String(b.fechaISO || "").localeCompare(String(a.fechaISO || ""))).slice(0, 8);
    if (recs.length) h += `<h4 style="margin:14px 0 4px;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:var(--muted)">Últimas recepciones</h4>` + recs.map(r => `<div style="padding:4px 0;border-bottom:1px solid var(--line);font-size:12.5px"><b>${escape(r.servicio || "")}</b> · ${escape(r.mesRecepcion || "")} · ${money(r.importe)}<div class="note" style="margin:0">N° ${escape(String(r.nroRecepcion || ""))} · ${escape(r.fecha || "")}</div></div>`).join("");
    h += `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px"><button class="btn" id="fr_full">Abrir ficha completa</button>${docpPuede() ? `<button class="mini" id="fr_docp">📎 Documentos personales</button>` : ""}<button class="mini" id="fr_pas">🔗 Copiar enlace de la pasarela</button></div>`;
    box.innerHTML = h;
    box.querySelector("#fr_x").onclick = cerrar;
    box.querySelectorAll(".fr-cp").forEach(b => b.onclick = () => { try { navigator.clipboard.writeText(b.dataset.v); b.textContent = "✓"; setTimeout(() => { b.textContent = "📋"; }, 1200); } catch (e) {} });
    box.querySelector("#fr_pas").onclick = e => { try { navigator.clipboard.writeText(pasarelaUrl(nit)); e.target.textContent = "✓ Copiado"; } catch (er) {} };
    if (box.querySelector("#fr_docp")) box.querySelector("#fr_docp").onclick = () => docpAbrir({ nit, ci: c ? bdV(c, "ci") : "", nombre: c ? (bdV(c, "nombre") || bdV(c, "razon")) : "" });
    box.querySelector("#fr_full").onclick = () => { cerrar(); const b = document.querySelector('nav.tabs button[data-v="ficha"]'); switchView("ficha", b); fiCargar(nit); };
    recSync().then(todos => { const a = box.querySelector("#fr_ant"); if (a) a.innerHTML = antigHTML(antigCalc((todos || []).filter(r => fiNit(r.nit) === nit))); })
      .catch(() => { const a = box.querySelector("#fr_ant"); if (a) a.innerHTML = ""; });
  });
}
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest(".fi-ojo"); if (b) { e.preventDefault(); e.stopPropagation(); fichaRapida(b.dataset.fnit); } }, true);
async function renderFicha() {
  el("v-ficha").innerHTML = `<h1>Ficha del cliente</h1><p class="lead"><span class="cx-spin"></span> Cargando clientes…</p>`;
  bdEnsureLoaded(ok => {
    if (!ok) { el("v-ficha").innerHTML = `<h1>Ficha del cliente</h1><p class="lead">No se pudo abrir la Base de Datos de clientes.</p>`; return; }
    if (FJ.fijo && FI_UI.nit !== FJ.fijo.nit) { fiCargar(FJ.fijo.nit); return; }   // cliente fijado arriba
    paintFicha();
  });
}
async function fiCargar(nit) {
  FI_UI.nit = nit; FI_UI.recs = []; FI_UI.cargando = true; paintFicha();
  try {
    if (!evLoaded) await evLoad();
    FI_UI.recs = (await recSync()).filter(r => fiNit(r.nit) === nit);
    const anios = [...new Set(FI_UI.recs.map(r => (recPeriodoKey(r) || String(r.fechaISO || "")).slice(0, 4)).filter(Boolean))].sort();
    if (anios.length && anios.indexOf(FI_UI.anio) < 0) FI_UI.anio = anios[anios.length - 1];
  } catch (e) { alert("No se pudo cargar el historial: " + (e.code || e.message)); }
  FI_UI.cargando = false; paintFicha();
}
function paintFicha() {
  const canEdit = canEditClientes();
  const opts = BD.map(c => `${bdV(c, "nombre") || bdV(c, "razon")} — NIT ${bdV(c, "nit")}${bdV(c, "codigoId") ? " — ID " + bdV(c, "codigoId") : ""}`);
  const c = FI_UI.nit ? BD.find(x => fiNit(bdV(x, "nit")) === FI_UI.nit) : null;
  const buscador = `<div style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 14px">
      <input id="fi_q" list="fi_list" placeholder="Escribe nombre, NIT o ID del cliente…" style="flex:1;min-width:260px" value="${c ? escape(opts[BD.indexOf(c)]) : ""}">
      <datalist id="fi_list">${opts.map(o => `<option value="${escape(o)}">`).join("")}</datalist>
      ${FI_UI.nit ? `<button class="mini" id="fi_reload">↻ Actualizar</button>` : ""}
    </div>`;
  if (!FI_UI.nit) {
    el("v-ficha").innerHTML = `<h1>Ficha del cliente</h1><p class="lead">Busca un cliente para ver sus datos, sus declaraciones mes a mes y todo lo que ha recepcionado.</p>${buscador}`;
    fiBind(); return;
  }
  if (FI_UI.cargando) { el("v-ficha").innerHTML = `<h1>Ficha del cliente</h1>${buscador}<p class="lead"><span class="cx-spin"></span> Cargando historial…</p>`; fiBind(); return; }
  const recs = FI_UI.recs;
  const uno = recs[0] || {};
  const dato = (l, v) => `<div style="display:flex;gap:8px;padding:2px 0"><span style="color:var(--muted);flex:0 0 150px">${l}</span><b style="flex:1">${escape(v || "—")}</b></div>`;
  const secretos = canEdit && c ? [["Usuario", bdV(c, "usuario")], ["Contraseña", bdV(c, "password")], ["Contraseña SIAT", bdV(c, "passSiat")]].filter(x => x[1]) : [];
  // ---- Declaraciones del año: 12 meses ----
  const decl = recs.filter(r => recCatDe(r) === "declaracion");
  const anios = [...new Set(recs.map(r => (recPeriodoKey(r) || String(r.fechaISO || "")).slice(0, 4)).filter(Boolean)).add(String(new Date().getFullYear()))].sort().reverse();
  const hoyKey = new Date().getFullYear() + "-" + String(new Date().getMonth() + 1).padStart(2, "0");
  const activo = c ? bdIsActivo(c) : false;
  let sv = 0, sc = 0;
  const filasMes = REC_MESES_CAP.map((mes, i) => {
    const key = FI_UI.anio + "-" + String(i + 1).padStart(2, "0");
    const rs = decl.filter(r => recPeriodoKey(r) === key);
    if (!rs.length) {
      const atrasado = key < hoyKey;
      return `<tr><td class="mono">${i + 1}</td><td><b>${mes}</b></td><td colspan="8">${atrasado ? `<span class="badge ${activo ? "danger" : "off"}">No recepcionado</span>` : `<span class="note">—</span>`}</td></tr>`;
    }
    return rs.map(r => {
      const n = x => { const v = arqNum(x); return isNaN(v) ? 0 : v; };
      sv += n(r.dj_totalVentas); sc += n(r.dj_totalCompras);
      return `<tr class="fi-dj" data-id="${r.id}" style="cursor:pointer"><td class="mono">${i + 1}</td><td><b>${mes}</b><div class="note" style="margin:0">Rec. ${escape(r.fecha || djFechaTxt(r.fechaISO))}</div></td>
        <td style="font-size:12px">${escape(r.detalleServicio || "—")}</td>
        <td>${escape(r.dj_rcvPor || "—")}</td><td>${escape(r.dj_declaradoPor || "—")}<div class="note" style="margin:0">${escape(djFechaTxt(r.dj_fechaDeclaracion))}</div></td>
        <td class="mono" style="text-align:right">${escape(r.dj_totalVentas || "")}</td><td class="mono" style="text-align:right">${escape(r.dj_totalCompras || "")}</td>
        <td class="mono" style="text-align:right">${escape(r.dj_ivaPagar || "")}</td><td class="mono" style="text-align:right">${escape(r.dj_itPagar || "")}</td>
        <td>${(r.origen === "importado" && !Object.keys(r).some(k => k.indexOf("dj_") === 0) && !enListaTrabajo(r, "declaracion")) ? `<span class="badge ok">Recepcionado</span>` : djEstadoBadge(djEstado(r))}</td></tr>`;
    }).join("");
  }).join("");
  const util = Math.round((sv - sc) * 100) / 100, prov = util > 0 ? Math.round(util * 25) / 100 : 0;
  const fx = n => (Number(n) || 0).toLocaleString("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  // ---- Otros servicios ----
  const otros = recs.filter(r => recCatDe(r) !== "declaracion").sort((a, b) => (b.fechaISO || "").localeCompare(a.fechaISO || ""));
  el("v-ficha").innerHTML = `<h1>Ficha del cliente</h1>${buscador}
    <div class="grid2" style="gap:16px;align-items:start">
      <div class="formcard" style="max-width:none;margin:0">
        <h3 style="margin:0 0 8px">${escape(c ? (bdV(c, "nombre") || bdV(c, "razon")) : (uno.clienteNombre || "—"))} ${c ? `<span class="badge ${bdEstadoInfo(c).cls}" style="vertical-align:middle">${escape(bdEstadoInfo(c).raw || "—")}</span>` : ""}</h3>
        ${dato("Código de ID", c ? bdV(c, "codigoId") : uno.clienteId)}${dato("NIT", FI_UI.nit)}${dato("Celular", c ? bdV(c, "celular") : uno.clienteCelular)}${dato("Correo", c ? bdV(c, "correo") : uno.clienteCorreo)}
        ${dato("Tipo de contribuyente", c && bdV(c, "tipo"))}${dato("Brinda servicios a", (c && bdV(c, "brinda")) || uno.rubro)}${dato("Fecha apertura NIT", c && bdV(c, "fechaNit"))}
        <div style="padding:6px 0 2px">${antigHTML(antigCalc(recs))}</div>
        ${!c ? `<p class="note">Este NIT no está en la Base de Datos de clientes; se muestran los datos de sus recepciones.</p>` : ""}
      </div>
      <div>
        ${secretos.length ? `<div class="formcard" style="max-width:none;margin:0 0 14px"><h3 style="margin:0 0 8px">🔑 Accesos SIN</h3>${secretos.map(([l, v], i) => `<div style="display:flex;gap:8px;align-items:center;padding:2px 0"><span style="color:var(--muted);flex:0 0 130px">${l}</span><b class="mono" style="flex:1">${escape(v)}</b><button class="mini fi-copy" data-i="${i}">📋</button></div>`).join("")}</div>` : ""}
        <div class="kpis" style="margin:0;grid-template-columns:repeat(2,1fr)">
          <div class="kpi"><div class="n" style="font-size:22px">${fx(util)}</div><div class="l">Utilidad / Pérdida ${escape(FI_UI.anio)}</div></div>
          <div class="kpi"><div class="n" style="font-size:22px">${fx(prov)}</div><div class="l">Prov. IUE (25%)</div></div>
        </div>
        <p class="note" style="margin:6px 0 0">Estimado con las ventas y compras registradas en el RCV del año.</p>
      </div>
    </div>
    <div style="display:flex;gap:8px;align-items:center;margin:20px 0 8px"><h3 style="margin:0 auto 0 0">Detalle de Declaraciones Juradas Mensuales</h3>
      <select id="fi_anio">${anios.map(a => `<option ${a === FI_UI.anio ? "selected" : ""}>${a}</option>`).join("")}</select></div>
    <div style="overflow:auto"><table style="font-size:13px"><thead><tr><th>Nro.</th><th>Mes</th><th>Detalle</th><th>RCV por</th><th>Declarado por</th><th style="text-align:right">Ventas</th><th style="text-align:right">Compras</th><th style="text-align:right">IVA</th><th style="text-align:right">IT</th><th>Estado</th></tr></thead>
    <tbody>${filasMes}</tbody>
    <tfoot><tr><td></td><td><b>TOTAL</b></td><td colspan="3"></td><td class="mono" style="text-align:right"><b>${fx(sv)}</b></td><td class="mono" style="text-align:right"><b>${fx(sc)}</b></td><td colspan="3"></td></tr></tfoot></table></div>
    <p class="note">Toca un mes para abrir su declaración. Los meses anteriores a octubre 2026 vienen de la importación y solo muestran que se recepcionaron.</p>
    ${fiTareasHTML(c)}
    <div id="fi_docs" style="margin-top:20px"></div>
    <h3 style="margin:20px 0 8px">Otros servicios recepcionados</h3>
    <div style="overflow:auto"><table style="font-size:13px"><thead><tr><th>Fecha</th><th>Servicio</th><th>Detalle</th><th>Período / Gestión</th><th>Atención</th></tr></thead><tbody>
    ${otros.map(r => `<tr><td class="mono">${escape(r.fecha || djFechaTxt(r.fechaISO))}</td><td>${escape(r.servicio || r.servicioNombre || "—")}</td><td style="font-size:12px">${escape(r.detalleServicio || "—")}</td><td>${escape(r.mesRecepcion || "—")}</td><td>${escape(r.atencion || "—")}</td></tr>`).join("") || `<tr><td colspan="5" class="note">Sin otros servicios.</td></tr>`}
    </tbody></table></div>`;
  fiBind();
  if (el("fi_anio")) el("fi_anio").onchange = e => { FI_UI.anio = e.target.value; paintFicha(); };
  el("v-ficha").querySelectorAll(".fi-copy").forEach(b => b.onclick = () => { try { navigator.clipboard.writeText(secretos[Number(b.dataset.i)][1]); b.textContent = "✓"; } catch (e) {} });
  fiDocsPintar(c);
  el("v-ficha").querySelectorAll(".ev-term").forEach(b => b.onclick = () => evTerminar(b.dataset.id, true));
  el("v-ficha").querySelectorAll(".ev-reab").forEach(b => b.onclick = () => evTerminar(b.dataset.id, false));
  el("v-ficha").querySelectorAll(".ev-edit").forEach(b => b.onclick = () => { const e = EVENTOS.find(x => x.id === b.dataset.id); if (e) openEventoModal(e); });
  if (el("fi_newt")) el("fi_newt").onclick = () => openEventoModal({ tipo: "tarea", fechaISO: todayISO(), cliente: c ? (bdV(c, "nombre") || bdV(c, "razon")) : "", clienteNit: FI_UI.nit, _nueva: true });
  el("v-ficha").querySelectorAll(".fi-dj").forEach(tr => tr.onclick = () => openDDJJ(FI_UI.recs.find(x => x.id === tr.dataset.id), () => { LT_DATA = null; paintFicha(); }));
}
// Tareas relacionadas al cliente (por NIT, código de la BD o nombre)
function fiTareasHTML(c) {
  const nom = c ? (bdV(c, "nombre") || bdV(c, "razon")).toUpperCase() : "";
  const T = EVENTOS.filter(e => e.tipo === "tarea" && ((e.clienteNit && fiNit(e.clienteNit) === FI_UI.nit) || (c && c._docid && e.clienteBdId === c._docid) || (nom && String(e.cliente || "").toUpperCase() === nom)));
  const pend = T.filter(e => !e.done).sort((a, b) => String(a.fechaISO).localeCompare(String(b.fechaISO)));
  const hechas = T.filter(e => e.done).sort((a, b) => (b.terminadoAt || 0) - (a.terminadoAt || 0));
  const hoy = todayISO();
  return `<div style="display:flex;gap:8px;align-items:center;margin:20px 0 8px"><h3 style="margin:0 auto 0 0">Tareas del cliente (${pend.length} pendiente${pend.length === 1 ? "" : "s"})</h3>${canEditClientes() ? '<button class="btn sec" id="fi_newt" style="border:1px solid var(--line)">+ Nueva tarea</button>' : ""}</div>
    ${pend.map(e => calTareaFila(e, false, hoy)).join("") || '<p class="note">No tiene tareas pendientes.</p>'}
    ${hechas.length ? `<details style="margin-top:6px"><summary style="cursor:pointer;font-size:13px;color:var(--muted)">Ver ${hechas.length} tarea${hechas.length === 1 ? "" : "s"} terminada${hechas.length === 1 ? "" : "s"}</summary><div style="margin-top:8px">${hechas.map(e => calTareaFila(e, true, hoy)).join("")}</div></details>` : ""}`;
}
// Portal del Cliente: enlace y documentos (carpeta de Drive del cliente)
const PORTAL_URL = location.origin + "/cliente.html";
// Pasarela con el NIT en el enlace: el cliente entra directo a sus datos, sin escribir el NIT
const pasarelaUrl = nit => "https://nummerospanel.contaxbolivia.com/pagos.html?nit=" + fiNit(nit);
const FI_DOCS = {};
function fiDocsPintar(c) {
  const box = el("fi_docs"); if (!box) return;
  const nit = FI_UI.nit, info = FI_DOCS[nit];
  const nombre = c ? (bdV(c, "nombre") || bdV(c, "razon")) : "";
  // Portal del Cliente: usuario = correo de la BD, contraseña = NIT
  const correoP = c ? String(bdV(c, "correo") || "").trim() : "";
  const msgWa = `Hola ${nombre.split(" ")[0] || ""}, ya puedes revisar tus declaraciones, balances, trámites y documentos en el Portal del Cliente de CONTAX:\n${PORTAL_URL}\nUsuario: tu correo${/@/.test(correoP) ? " (" + correoP + ")" : ""}\nContraseña: tu NIT (${nit})`;
  const lista = info && info.documentos ? info.documentos : null;
  box.innerHTML = `<div class="formcard" style="max-width:none;margin:0">
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px"><h3 style="margin:0 auto 0 0">Portal del Cliente y documentos</h3>
      ${docpPuede() ? `<button class="mini" id="fi_docp">📎 Documentos personales</button>` : ""}<button class="mini" id="fi_pver" style="background:var(--green);color:#fff;border-color:var(--green)">Ver su portal</button><button class="mini" id="fi_pcopy">Copiar enlace del portal</button><button class="mini" id="fi_pwa">Copiar mensaje para WhatsApp</button></div>
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 8px"><b style="margin-right:auto">Pasarela de pagos con su NIT</b><button class="mini" id="fi_pas">🔗 Copiar enlace de la pasarela</button><button class="mini" id="fi_paswa">Copiar mensaje para WhatsApp</button></div>
    <p class="note" style="margin:0 0 10px">Con este enlace entra directo con su NIT (sin escribirlo): <span class="mono">${escape(pasarelaUrl(nit))}</span></p>
    <p class="note" style="margin:0 0 10px">El cliente entra en <b>${escape(PORTAL_URL)}</b> con su <b>correo</b> como usuario y su <b>NIT</b> como contraseña.${/@/.test(correoP) ? "" : ` <b style="color:var(--red,#B42318)">No tiene correo en la Base de Datos: cárgalo en su ficha para que pueda entrar.</b>`}</p>
    ${lista === null ? `<button class="btn sec" id="fi_dver" style="border:1px solid var(--line)">Ver documentos del cliente</button>` : lista === "cargando" ? `<p class="note"><span class="cx-spin"></span> Cargando documentos…</p>` : info.error ? `<p class="msg err">${escape(info.error)}</p>` : `
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px"><a class="mini" href="${escape(info.carpetaContax)}" target="_blank" rel="noopener">Subir documentos para el cliente (Drive)</a><a class="mini" href="${escape(info.carpeta)}" target="_blank" rel="noopener">Abrir carpeta del cliente</a><button class="mini" id="fi_drel">Actualizar</button></div>
      <p class="note" style="margin:0 0 8px">Lo que pongas en la carpeta <b>"Entregados por CONTAX"</b> le aparece al cliente en su portal para descargar.</p>
      ${lista.length ? `<div style="overflow:auto"><table style="font-size:13px"><thead><tr><th>Archivo</th><th>Origen</th><th>Fecha</th><th>Tamaño</th></tr></thead><tbody>${lista.map(x => `<tr><td><a href="${escape(x.url)}" target="_blank" rel="noopener">${escape(x.nombre)}</a></td><td>${x.origen === "contax" ? "Entregado por CONTAX" : "Subido por el cliente"}</td><td class="mono">${escape(new Date(x.fecha).toLocaleDateString("es-BO"))}</td><td class="mono">${escape(String(x.kb))} KB</td></tr>`).join("")}</tbody></table></div>` : `<p class="note">Todavía no hay documentos.</p>`}`}
  </div>`;
  const cp = (t, b) => { try { navigator.clipboard.writeText(t); b.textContent = "Copiado"; setTimeout(() => fiDocsPintar(c), 1500); } catch (e) {} };
  if (el("fi_pcopy")) el("fi_pcopy").onclick = e => cp(PORTAL_URL, e.target);
  if (el("fi_docp")) el("fi_docp").onclick = () => docpAbrir({ nit, ci: c ? bdV(c, "ci") : "", nombre });
  // Entrar al portal de este cliente sin su clave (sesión de 2 horas, queda registrado quién la abrió)
  if (el("fi_pver")) el("fi_pver").onclick = async e => {
    const b = e.target, w = window.open("", "_blank"); b.disabled = true; b.textContent = "Abriendo…";
    try {
      const url = await recibosUrlGet(); if (!url) throw new Error("Falta la URL del puente en Configuración.");
      const idToken = await auth.currentUser.getIdToken();
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "admin_portal_token", idToken, nit }) }).then(x => x.json());
      if (!r.ok) throw new Error(r.error || "No se pudo abrir.");
      if (w) w.location = PORTAL_URL + "#tk=" + r.token; else location.href = PORTAL_URL + "#tk=" + r.token;
    } catch (err) { if (w) w.close(); alert(err.message); }
    b.disabled = false; b.textContent = "Ver su portal";
  };
  if (el("fi_pwa")) el("fi_pwa").onclick = e => cp(msgWa, e.target);
  if (el("fi_pas")) el("fi_pas").onclick = e => cp(pasarelaUrl(nit), e.target);
  if (el("fi_paswa")) el("fi_paswa").onclick = e => cp(`Hola ${nombre.split(" ")[0] || ""}, puedes pagar tu servicio de CONTAX con QR desde nuestra pasarela. Con este enlace entras directo con tu NIT:\n${pasarelaUrl(nit)}`, e.target);
  const cargar = async () => {
    FI_DOCS[nit] = { documentos: "cargando" }; fiDocsPintar(c);
    try {
      const url = await recibosUrlGet(); if (!url) throw new Error("Falta la URL del puente en Configuración.");
      const idToken = await auth.currentUser.getIdToken();
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "admin_docs_cliente", idToken, nit }) }).then(x => x.json());
      FI_DOCS[nit] = r.ok ? r : { documentos: [], error: r.error || "No se pudo leer." };
    } catch (e) { FI_DOCS[nit] = { documentos: [], error: e.message }; }
    if (FI_UI.nit === nit) fiDocsPintar(c);
  };
  if (el("fi_dver")) el("fi_dver").onclick = cargar;
  if (el("fi_drel")) el("fi_drel").onclick = cargar;
}
function fiBind() {
  const q = el("fi_q"); if (!q) return;
  const pick = () => { const m = q.value.match(/NIT\s+(\d+)/); const soloNum = fiNit(q.value); const nit = m ? m[1] : (soloNum.length >= 6 && soloNum === q.value.trim() ? soloNum : ""); if (nit && nit !== FI_UI.nit) fiCargar(nit); };
  q.onchange = pick; q.onkeydown = e => { if (e.key === "Enter") pick(); };
  if (el("fi_reload")) el("fi_reload").onclick = () => fiCargar(FI_UI.nit);
}

// ---------- CONTROL DEL MES (antes hoja "Consultas") ----------
// Cruza los clientes ACTIVOS de la Base de Datos con las declaraciones recepcionadas del período elegido.
const CM_UI = { per: "", tab: "resumen", q: "", grp: "decl" };
// Facturación se recepciona por el mes en curso (el siguiente al período de declaración): Oct-2026 de declaración ↔ Nov-2026 de facturación
function cmPerFact(per) { const [y, m] = String(per).split("-").map(Number); return m === 12 ? (y + 1) + "-01" : y + "-" + String(m + 1).padStart(2, "0"); }
// ---------- DÍAS HÁBILES (v181) ----------
// Inhábiles: sábado, domingo y feriados nacionales de Bolivia. Si un feriado fijo cae domingo, se descansa el lunes (DS 1210).
// Móviles (según la Pascua): Carnaval (lunes y martes), Viernes Santo y Corpus Christi.
const VTO_FER = {};
function vtoIso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function vtoFeriados(y) {
  if (VTO_FER[y]) return VTO_FER[y];
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
    mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
  const pascua = new Date(y, mes - 1, dia), mas = n => { const x = new Date(pascua); x.setDate(x.getDate() + n); return vtoIso(x); };
  const s = new Set([mas(-48), mas(-47), mas(-2), mas(60)]);
  [[1, 1], [1, 22], [5, 1], [6, 21], [8, 6], [11, 2], [12, 25]].forEach(([mm, dd]) => {
    const x = new Date(y, mm - 1, dd); s.add(vtoIso(x));
    if (x.getDay() === 0) { x.setDate(x.getDate() + 1); s.add(vtoIso(x)); }
  });
  return (VTO_FER[y] = s);
}
function vtoInhabil(d) { return d.getDay() === 0 || d.getDay() === 6 || vtoFeriados(d.getFullYear()).has(vtoIso(d)); }
// Corre la fecha al siguiente día hábil (si ya es hábil, queda igual)
function vtoHabil(y, m, dia) { const d = new Date(y, m - 1, dia); while (vtoInhabil(d)) d.setDate(d.getDate() + 1); return d; }
function vtoMesSig(perKey) { let [y, m] = String(perKey).split("-").map(Number); m += 1; if (m > 12) { m = 1; y += 1; } return [y, m]; }
// Vencimiento SIN según último dígito del NIT: 0→13, 1→14 … 9→22 del mes siguiente al período,
// corrido al siguiente día hábil si cae sábado, domingo o feriado.
function cmVencimiento(nit, perKey) {
  const d = fiNit(nit).slice(-1); if (d === "" || !perKey) return null;
  const [y, m] = vtoMesSig(perKey), base = 13 + Number(d), f = vtoHabil(y, m, base);
  return { dia: f.getDate(), iso: vtoIso(f), diaNormal: base, movido: f.getDate() !== base || f.getMonth() !== m - 1 };
}
// RCV: hasta el 9 del mes siguiente al período, para todos (sin importar el NIT), corrido al siguiente día hábil.
function vtoRcv(perKey) {
  if (!perKey) return null;
  const [y, m] = vtoMesSig(perKey), f = vtoHabil(y, m, 9);
  return { dia: f.getDate(), iso: vtoIso(f), movido: f.getDate() !== 9 };
}
// Días que faltan desde hoy (negativo = ya pasó)
function vtoFaltan(iso) { const [y, m, d] = String(iso).split("-").map(Number); const h = new Date(); h.setHours(0, 0, 0, 0); return Math.round((new Date(y, m - 1, d) - h) / 86400000); }
// Etiqueta de color: rojo si venció o faltan 0–2 días, ámbar 3–5, gris si falta más
function vtoBadge(lbl, v, motivo) {
  if (!v) return "";
  const dd = vtoFaltan(v.iso), col = dd <= 2 ? "var(--danger)" : dd <= 5 ? "var(--warn)" : "var(--muted)";
  const t = dd < 0 ? "venció hace " + (-dd) + " d" : dd === 0 ? "¡vence HOY!" : dd === 1 ? "vence mañana" : "faltan " + dd + " d";
  return `<div style="font-size:11px;color:${col};${dd <= 5 ? "font-weight:700" : ""}" title="${escape(motivo + (v.movido ? " · se corrió al siguiente día hábil (fin de semana o feriado)" : ""))}">${dd <= 2 ? "⚠️ " : ""}${lbl} ${djFechaTxt(v.iso).slice(0, 5)}${v.movido ? "*" : ""} · ${t}</div>`;
}
function cmPlataforma(t) {
  const u = recNormTxt(t); const o = [];
  if (/YANGO/.test(u)) o.push("YANGO"); if (/PEDIDOS/.test(u)) o.push("PEDIDOSYA"); if (/TADA/.test(u)) o.push("TADA");
  return o.length ? o : ["OTROS"];
}
async function renderControl() {
  el("v-control").innerHTML = `<h1>Control del mes</h1><p class="lead"><span class="cx-spin"></span> Cargando clientes y recepciones…</p>`;
  await ltLoad();
  bdEnsureLoaded(ok => { if (!ok) { el("v-control").innerHTML = `<h1>Control del mes</h1><p class="lead">No se pudo abrir la Base de Datos de clientes.</p>`; return; } paintControl(); });
}
// Métricas por día (de todos los períodos): consolidaciones de RCV, RCV terminados y declaraciones, con quién las hizo
function djAtISO(t) { const m = String(t || "").match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? m[3] + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0") : ""; }
function cmActividadDias(decl) {
  const N = 14, dias = [], act = {};
  for (let i = 0; i < N; i++) { const d = new Date(); d.setDate(d.getDate() - i); dias.push(d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0")); }
  const sumar = (iso, tipo, quien) => { if (!iso || dias.indexOf(iso) < 0) return; const q = String(quien || "SIN NOMBRE").trim().toUpperCase(); const x = (act[iso] = act[iso] || { cons: {}, fin: {}, decl: {} }); x[tipo][q] = (x[tipo][q] || 0) + 1; };
  decl.forEach(r => {
    if (r.dj_rcvConsolidado) sumar(r.dj_rcvConsolidadoISO || djAtISO(r.dj_rcvConsolidadoAt), "cons", r.dj_rcvConsolidadoPor || r.dj_rcvPor);
    if (r.dj_rcvFinalizado) sumar(r.dj_rcvFinalizadoISO || djAtISO(r.dj_rcvFinalizadoAt), "fin", r.dj_rcvPor);
    if (r.dj_fechaDeclaracion) sumar(String(r.dj_fechaDeclaracion).slice(0, 10), "decl", r.dj_declaradoPor);
  });
  const tot = { cons: {}, fin: {}, decl: {} };
  const celda = o => { const e = Object.entries(o).sort((a, b) => b[1] - a[1]), n = e.reduce((t, x) => t + x[1], 0);
    return n ? `<b class="mono">${n}</b><div style="font-size:11px;color:var(--muted)">${e.map(([k, v]) => escape(k) + " " + v).join(" · ")}</div>` : `<span style="color:var(--muted)">·</span>`; };
  const filas = dias.map(iso => { const x = act[iso] || { cons: {}, fin: {}, decl: {} };
    ["cons", "fin", "decl"].forEach(t => Object.entries(x[t]).forEach(([k, v]) => { tot[t][k] = (tot[t][k] || 0) + v; }));
    return `<tr><td class="mono">${djFechaTxt(iso)}</td><td>${celda(x.cons)}</td><td>${celda(x.fin)}</td><td>${celda(x.decl)}</td></tr>`; }).join("");
  return `<h3 style="margin:18px 0 8px">Actividad por día (últimos ${N} días)</h3>
    <div style="overflow:auto"><table style="font-size:13px"><thead><tr><th>Día</th><th>Consolidaciones RCV (sin multa)</th><th>RCV terminados</th><th>Declaraciones presentadas</th></tr></thead>
    <tbody>${filas}</tbody><tfoot><tr><td><b>Total</b></td><td>${celda(tot.cons)}</td><td>${celda(tot.fin)}</td><td>${celda(tot.decl)}</td></tr></tfoot></table></div>
    <p class="note">Cuenta todos los períodos. La persona sale de «RCV realizado por» y «Declarado por» de cada declaración (si nadie la elige, se pone sola quien usa el panel).</p>`;
}
// ---------- Baja masiva: activos que no recepcionaron la declaración del período → CLIENTE INACTIVO + correo ----------
// Solo admin y supervisor. Se puede quitar a alguien de la lista antes de confirmar. No da de baja a quien tiene un pago
// del período en revisión en la pasarela. Cada baja queda en bdlog y el lote completo en bdlog (accion 'baja_masiva')
// para poder deshacerlo («↶ Deshacer última baja»: vuelve al estado anterior solo a quien sigue CLIENTE INACTIVO).
const CM_BAJA_EST = "CLIENTE INACTIVO";
const CM_BAJA_TXT_FACT = { asunto: "Suspensión de tu servicio de facturación en CONTAX", texto: "Estimado/a {nombre}:\n\nTe informamos que, al no haber renovado tu suscripción de facturación del mes de {mes}, procedimos con la suspensión del servicio de emisión de facturas y tu cuenta quedó como cliente inactivo.\n\nSi deseas reactivarlo, puedes pagar desde nuestra pasarela: https://nummerospanel.contaxbolivia.com/pagos.html?nit={nit}\nApenas registremos tu pago, reactivamos tu servicio.\n\nSi crees que se trata de un error, responde a este correo o escríbenos por WhatsApp.\n\nSaludos cordiales,\nEquipo CONTAX" };
const CM_BAJA_TXT = { asunto: "Suspensión de tu servicio en CONTAX", texto: "Estimado/a {nombre}:\n\nTe informamos que, al no haber renovado tu suscripción del mes de {mes} (declaración del período {periodo}), procedimos con la suspensión del servicio y tu cuenta quedó como cliente inactivo.\n\nSi deseas reactivarlo, puedes pagar desde nuestra pasarela: https://nummerospanel.contaxbolivia.com/pagos.html?nit={nit}\nApenas registremos tu pago, reactivamos tu servicio.\n\nSi crees que se trata de un error, responde a este correo o escríbenos por WhatsApp.\n\nSaludos cordiales,\nEquipo CONTAX" };
async function cmBajaMasiva(noRec, grp, perArg) {
  const per = perArg || CM_UI.per, [y, m] = per.split("-").map(Number), perF = cmPerFact(per), esF = grp === "fact";
  const mesPago = REC_MESES_CAP[m % 12].toLowerCase() + (m === 12 ? " " + (y + 1) : "");
  const base = esF ? CM_BAJA_TXT_FACT : CM_BAJA_TXT, perTxt = esF ? "facturación de " + recPeriodoTxt(perF) : "declaración de " + recPeriodoTxt(per);
  // Pagos del período que aún están en revisión en la pasarela (no cuentan como recepcionados, pero ya pagaron)
  let enRev = new Set();
  try { enRev = new Set((await recSync()).filter(r => !r.eliminado && ((recCatDe(r) === "declaracion" && recPeriodoKey(r) === per) || (recCatDe(r) === "facturacion" && recPeriodoKey(r) === perF))).map(r => fiNit(r.nit)).filter(Boolean)); } catch (e) {}
  const L = noRec.filter(c => c._docid).map(c => ({ c, nombre: bdV(c, "nombre") || bdV(c, "razon") || "", nit: fiNit(bdV(c, "nit")), correo: String(bdV(c, "correo") || "").trim().toLowerCase(), rev: enRev.has(fiNit(bdV(c, "nit"))) }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre));
  const quitar = new Set(L.filter(x => x.rev).map(x => x.c._docid));
  const txt = Object.assign({}, base), ADJ = [];
  const llenar = (t, x) => String(t).replace(/\{nombre\}/g, primerNombreCM(x.nombre)).replace(/\{cliente\}/g, x.nombre).replace(/\{nit\}/g, x.nit).replace(/\{mes\}/g, mesPago).replace(/\{periodo\}/g, recPeriodoTxt(per));
  const bg = document.createElement("div");
  bg.style = "position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:110;display:flex;align-items:center;justify-content:center;padding:20px";
  document.body.appendChild(bg);
  let confirmar = false;
  const pintar = () => {
    const sel = L.filter(x => !quitar.has(x.c._docid)), conMail = sel.filter(x => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x.correo));
    bg.innerHTML = `<div style="background:var(--panel);border:2px solid var(--danger);border-radius:14px;padding:22px;width:720px;max-width:96vw;max-height:94vh;overflow:auto">
      <div style="display:flex;justify-content:space-between;gap:10px"><h3 style="margin:0;color:var(--danger)">⛔ Dar de baja · no recepcionaron ${escape(perTxt)}</h3><button class="mini" id="cb_x">✕</button></div>
      <p class="note" style="margin:8px 0">Pasarán a <b>${CM_BAJA_EST}</b> en la Base de Datos. Desmarca a quien no quieras dar de baja.${L.some(x => x.rev) ? " Los que tienen un pago del período <b>en revisión en la pasarela</b> ya vienen desmarcados." : ""}</p>
      <div style="max-height:260px;overflow:auto;border:1px solid var(--line);border-radius:8px"><table style="font-size:12px"><thead><tr><th><input type="checkbox" id="cb_all" ${quitar.size ? "" : "checked"}></th><th>Cliente</th><th>NIT</th><th>Correo</th><th>Estado actual</th></tr></thead><tbody>
        ${L.map((x, i) => `<tr><td><input type="checkbox" data-i="${i}" ${quitar.has(x.c._docid) ? "" : "checked"}></td><td>${escape(x.nombre)}${x.rev ? ' <span class="badge warn">pago en revisión</span>' : ""}</td><td class="mono">${escape(x.nit)}</td><td>${escape(x.correo || "—")}</td><td>${escape(bdV(x.c, "estado"))}</td></tr>`).join("")}
      </tbody></table></div>
      <label style="display:flex;gap:8px;align-items:center;margin:12px 0 6px;font-weight:600"><input type="checkbox" id="cb_mail" ${txt.enviar === false ? "" : "checked"}> Enviar el correo de suspensión (${conMail.length} con correo)</label>
      <div id="cb_mailbox" style="${txt.enviar === false ? "display:none" : ""}">
        <div class="field"><label>Asunto</label><input id="cb_asunto" value="${escape(txt.asunto)}"></div>
        <div class="field"><label>Mensaje</label><textarea id="cb_texto" style="min-height:170px;font-family:inherit">${escape(txt.texto)}</textarea>
          <div class="note" style="margin:4px 0 0">Variables: <b>{nombre}</b>, <b>{cliente}</b>, <b>{nit}</b>, <b>{mes}</b> (= ${escape(mesPago)}), <b>{periodo}</b> (= ${escape(recPeriodoTxt(per))})${txt.imgModo === "dentro" ? ", <b>{imagen}</b> (lugar de la imagen)" : ""}. <a href="#" id="cb_reset">↺ Restablecer</a></div></div>
        <div class="field"><label>Adjuntos (PDF o imágenes · opcional)</label><input type="file" id="cb_adj" multiple accept="application/pdf,image/*">
          <div style="display:flex;gap:14px;flex-wrap:wrap;margin:6px 0 2px;font-size:13px"><label style="display:flex;gap:6px;align-items:center"><input type="radio" name="cb_imod" value="adjunto" ${txt.imgModo === "dentro" ? "" : "checked"}> Imágenes como archivo adjunto</label><label style="display:flex;gap:6px;align-items:center"><input type="radio" name="cb_imod" value="dentro" ${txt.imgModo === "dentro" ? "checked" : ""}> Imágenes dentro del mensaje</label></div>
      ${txt.imgModo === "dentro" ? `<div class="note" style="margin:0 0 4px">La imagen sale donde escribas <b>{imagen}</b> en el mensaje (en medio del texto). Si no lo escribes, sale debajo del título. Los PDF siempre van como adjunto.</div>` : ""}
          <div class="note" style="margin:4px 0 0">${ADJ.length ? ADJ.map((a, i) => `📎 ${escape(a.nombre)} (${Math.round(a.kb)} KB) <a href="#" data-qadj="${i}">quitar</a>`).join("<br>") : "Hasta 5 archivos y 7 MB en total."}</div></div>
      </div>
      <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;align-items:center;margin-top:10px">
        <span class="msg" id="cb_msg" style="margin:0 auto 0 0"></span>
        <button class="btn sec" id="cb_prueba" style="border:1px solid var(--line)">Enviarme el correo de prueba</button>
        <button class="btn" id="cb_ok" style="background:var(--danger);border-color:var(--danger)" ${sel.length ? "" : "disabled"}>Dar de baja a ${sel.length}</button>
      </div></div>`;
    const $ = id => bg.querySelector("#" + id), msg = $("cb_msg");
    const leer = () => { txt.asunto = $("cb_asunto").value; txt.texto = $("cb_texto").value; txt.enviar = $("cb_mail").checked; };
    $("cb_x").onclick = () => bg.remove();
    bg.querySelectorAll("[data-i]").forEach(c => c.onchange = () => { leer(); const id = L[Number(c.dataset.i)].c._docid; c.checked ? quitar.delete(id) : quitar.add(id); confirmar = false; pintar(); });
    $("cb_all").onchange = () => { leer(); quitar.clear(); if (!$("cb_all").checked) L.forEach(x => quitar.add(x.c._docid)); confirmar = false; pintar(); };
    $("cb_mail").onchange = () => { leer(); pintar(); };
    bg.querySelectorAll('[name="cb_imod"]').forEach(r => r.onchange = () => { leer(); txt.imgModo = r.value; pintar(); });
    $("cb_adj").onchange = async () => {
      leer(); let aviso = "";
      for (const f of [...($("cb_adj").files || [])]) {
        if (!/^image\/|application\/pdf/.test(f.type)) { aviso = f.name + ": solo PDF o imágenes."; continue; }
        if (ADJ.length >= 5) { aviso = "Máximo 5 archivos."; break; }
        if (ADJ.reduce((t, a) => t + a.kb, 0) + f.size / 1024 > 7 * 1024) { aviso = "Los adjuntos pasan de 7 MB en total."; break; }
        const b64 = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] || ""); r.onerror = no; r.readAsDataURL(f); });
        ADJ.push({ nombre: f.name, mime: f.type, b64, kb: f.size / 1024 });
      }
      pintar(); if (aviso) { const m = bg.querySelector("#cb_msg"); m.className = "msg err"; m.textContent = aviso; }
    };
    bg.querySelectorAll("[data-qadj]").forEach(a => a.onclick = e => { e.preventDefault(); leer(); ADJ.splice(Number(a.dataset.qadj), 1); pintar(); });
    $("cb_reset").onclick = e => { e.preventDefault(); txt.asunto = base.asunto; txt.texto = base.texto; pintar(); };
    const mandar = async (dest, ej) => {
      const url = await recibosUrlGet(); if (!url) throw new Error("Falta la URL del puente en Configuración.");
      let env = 0, fall = [];
      for (let i = 0; i < dest.length; i += 40) {
        const lista = dest.slice(i, i + 40).map(x => ({ correo: x.correo, asunto: llenar(txt.asunto, ej || x), texto: llenar(txt.texto, ej || x) }));
        const idToken = await auth.currentUser.getIdToken();
        const r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "admin_correo_masivo", idToken, grupo: "baja_" + grp + "_" + (esF ? perF : per), prueba: !!ej, lista, imgModo: txt.imgModo || "adjunto", adjuntos: ADJ.map(a => ({ nombre: a.nombre, mime: a.mime, b64: a.b64 })) }) }).then(x => x.json());
        if (!r.ok) throw new Error(r.error || "No se pudo enviar.");
        env += r.enviados; fall = fall.concat(r.fallidos || []);
        if (r.limite) { fall.push({ correo: "", error: "Gmail llegó a su límite de hoy: faltaron " + (dest.length - env) + " correos." }); break; }
      }
      return { env, fall };
    };
    $("cb_prueba").onclick = async () => {
      leer(); const b = $("cb_prueba"); b.disabled = true;
      try { const o = await mandar([{ correo: ME.email }], sel[0] || { nombre: ME.name || "", nit: "" }); msg.className = o.env ? "msg ok" : "msg err"; msg.textContent = o.env ? "✓ Prueba enviada a " + ME.email : "No se envió."; }
      catch (e) { msg.className = "msg err"; msg.textContent = e.message; }
      b.disabled = false;
    };
    $("cb_ok").onclick = async () => {
      leer(); const b = $("cb_ok");
      if (!confirmar) { confirmar = true; b.textContent = "¿Seguro? Toca otra vez: " + sel.length + " pasan a inactivo" + (txt.enviar ? " y reciben el correo" : ""); return; }
      b.disabled = true; $("cb_prueba").disabled = true; bg.querySelectorAll("input,textarea").forEach(x => x.disabled = true);
      const hdr = (bdKey2Header && bdKey2Header["estado"]) || BD_KEY2LBL["estado"];
      const hechos = [], fallaron = [];
      for (const x of sel) {
        msg.className = "msg"; msg.innerHTML = `<span class="cx-spin"></span> Dando de baja… ${hechos.length + fallaron.length} de ${sel.length}`;
        const antes = bdV(x.c, "estado"), item = {}; item[hdr] = CM_BAJA_EST;
        const ok = await bdSave({}, bdV(x.c, "codigoId"), item, x.c._docid);
        if (ok) { try { x.c[hdr] = CM_BAJA_EST; } catch (e) {} hechos.push({ docid: x.c._docid, nombre: x.nombre, antes }); bdLog({ accion: "cambio_estado", nombre: x.nombre, estadoAnterior: antes, estadoNuevo: CM_BAJA_EST, detalle: "Baja por no recepcionar " + perTxt }); }
        else fallaron.push(x.nombre);
      }
      try { await setDoc(doc(collection(db, "bdlog")), { fechaISO: new Date().toISOString(), accion: "baja_masiva", nombre: "No recepcionaron " + perTxt, grupo: grp, estadoAnterior: "", estadoNuevo: CM_BAJA_EST, detalle: hechos.length + " clientes", lote: hechos, periodo: esF ? perF : per, porUid: auth.currentUser.uid, porNombre: (ME && ME.name) || ME.email || "" }); } catch (e) {}
      let res = `✓ <b>${hechos.length}</b> dados de baja.` + (fallaron.length ? ` No se pudo con ${fallaron.length}: ${escape(fallaron.slice(0, 5).join(", "))}.` : "");
      if (txt.enviar) {
        const dest = sel.filter(x => hechos.some(h => h.docid === x.c._docid) && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x.correo));
        const vistos = new Set(), unicos = dest.filter(x => !vistos.has(x.correo) && vistos.add(x.correo));
        try { msg.innerHTML = `<span class="cx-spin"></span> Enviando correos…`; const o = await mandar(unicos, null); res += ` Correos enviados: <b>${o.env}</b> de ${unicos.length}.` + (o.fall.length ? " Fallaron: " + o.fall.slice(0, 3).map(f => escape((f.correo ? f.correo + " — " : "") + f.error)).join("; ") : ""); }
        catch (e) { res += " Los correos no se enviaron: " + escape(e.message); }
      }
      bdLoaded = false;
      msg.className = fallaron.length ? "msg err" : "msg ok"; msg.innerHTML = res;
      b.textContent = "Listo"; const x = $("cb_x"); x.onclick = () => { bg.remove(); paintControl(); };
    };
  };
  pintar();
}
async function cmDeshacerBaja() {
  let lotes = [];
  try { (await getDocs(query(collection(db, "bdlog"), where("accion", "in", ["baja_masiva", "baja_masiva_deshecha"])))).forEach(d => lotes.push({ id: d.id, ...d.data() })); }
  catch (e) { alert("No se pudo leer el historial: " + e.message); return; }
  const deshechos = new Set(lotes.filter(x => x.accion === "baja_masiva_deshecha").map(x => x.loteId));
  const l = lotes.filter(x => x.accion === "baja_masiva" && !deshechos.has(x.id)).sort((a, b) => String(b.fechaISO).localeCompare(String(a.fechaISO)))[0];
  if (!l) { alert("No hay ninguna baja masiva para deshacer."); return; }
  const hdr = (bdKey2Header && bdKey2Header["estado"]) || BD_KEY2LBL["estado"];
  const vuelven = (l.lote || []).filter(h => { const c = BD.find(x => x._docid === h.docid); return c && esBaja(bdV(c, "estado")); });
  if (!confirm(`Última baja masiva: ${l.nombre} (${djFechaTxt(String(l.fechaISO).slice(0, 10))}, por ${l.porNombre || "—"}).\n\n${vuelven.length} de ${(l.lote || []).length} clientes vuelven a su estado anterior (los que ya se reactivaron no se tocan). Los correos enviados no se pueden borrar.\n\n¿Deshacer?`)) return;
  let ok = 0;
  for (const h of vuelven) {
    const c = BD.find(x => x._docid === h.docid), item = {}; item[hdr] = h.antes || "ACTIVO";
    if (await bdSave({}, bdV(c, "codigoId"), item, h.docid)) { ok++; try { c[hdr] = item[hdr]; } catch (e) {} bdLog({ accion: "cambio_estado", nombre: h.nombre, estadoAnterior: bdV(c, "estado"), estadoNuevo: item[hdr], detalle: "Se deshizo la baja masiva" }); }
  }
  try { await setDoc(doc(collection(db, "bdlog")), { fechaISO: new Date().toISOString(), accion: "baja_masiva_deshecha", loteId: l.id, nombre: l.nombre, estadoAnterior: CM_BAJA_EST, estadoNuevo: "", detalle: ok + " clientes", porUid: auth.currentUser.uid, porNombre: (ME && ME.name) || ME.email || "" }); } catch (e) {}
  bdLoaded = false; alert(`✓ ${ok} clientes volvieron a su estado anterior.`); paintControl();
}
function cmPerAnt(per) { const [y, m] = String(per).split("-").map(Number); return m === 1 ? (y - 1) + "-12" : y + "-" + String(m - 1).padStart(2, "0"); }
function cmMesLocal(iso) { const d = new Date(new Date(iso).getTime() - 4 * 3600000); return isNaN(d) ? "" : d.toISOString().slice(0, 7); }   // mes en hora de Bolivia
// v160 · Último pago de cada cliente (cualquier servicio; sin DEUDOR), por NIT o código de cliente
function cmUltimosPagos() {
  const o = {};
  (LT_TODOS || []).forEach(r => {
    if (r.tipoPago === "DEUDOR" || r.estadoDeuda === "con_deuda") return;
    const f = recFechaISO(r.fechaPago) || String(r.fechaISO || "").slice(0, 10); if (!f) return;
    const n = fiNit(r.nit), id = String(r.clienteId || "").trim();
    [n, id && "id:" + id].forEach(k => { if (k && (!o[k] || f > o[k].f)) o[k] = { f, r }; });
  });
  return c => { const n = fiNit(bdV(c, "nit")), id = String(bdV(c, "codigoId") || "").trim(); const a = n && o[n], b = id && o["id:" + id]; return a && b ? (a.f >= b.f ? a : b) : (a || b || null); };
}
function cmUltPagoHTML(u) {
  if (!u) return `<span class="note">Sin pagos registrados</span>`;
  const dias = Math.round((new Date(djHoy()) - new Date(u.f)) / 86400000), r = u.r, k = recPeriodoKey(r);
  const cat = { declaracion: "Declaración", facturacion: "Facturación", eeff: "Balance" }[recCatDe(r)] || (r.servicio || "Otro");
  return `<b class="mono">${escape(djFechaTxt(u.f))}</b> <span class="note" style="margin:0">(hace ${dias} día${dias === 1 ? "" : "s"})</span><div class="note" style="margin:0">${escape(cat)}${k ? " · " + escape(recPeriodoTxt(k)) : ""}${r.importe != null && r.importe !== "" ? " · Bs " + escape(String(r.importe)) : ""}</div>`;
}
// v161 · Quién no recepcionó en el período de declaración «per» (regla v159). La facturación que cuenta es la de cmPerFact(per).
function cmCalc(per, activos, decl) {
  const nitsRec = new Set(decl.filter(r => recPeriodoKey(r) === per).map(r => fiNit(r.nit)).filter(Boolean));
  // Facturación: se recepciona por el mes siguiente al de declaración (el mes en curso)
  const perF = cmPerFact(per);
  const nitsFact = new Set(LT_DATA.filter(r => recCatDe(r) === "facturacion" && recPeriodoKey(r) === perF).map(r => fiNit(r.nit)).filter(Boolean));
  // Cuenta como recepcionado si pagó cualquiera de los dos (así nadie se da de baja por error)
  // v152 · También cuenta como al día quien ya tiene recepcionado un mes POSTERIOR (riders nuevos con «Activación en Yango» del mes siguiente,
  // o pagos por adelantado). Se reconoce por NIT o por código de cliente (los riders pueden recepcionarse antes de tener NIT).
  const idsRec = new Set(), posterior = new Set();
  LT_DATA.forEach(r => {
    const cat = recCatDe(r), k = recPeriodoKey(r); if (!k || (cat !== "declaracion" && cat !== "facturacion")) return;
    const n = fiNit(r.nit), id = String(r.clienteId || "").trim();
    if ((cat === "declaracion" && k === per) || (cat === "facturacion" && k === perF)) { if (id) idsRec.add(id); }
    else if ((cat === "declaracion" && k > per) || (cat === "facturacion" && k > perF)) { if (n) posterior.add(n); if (id) posterior.add("id:" + id); }
    // v159 · Del 25 al 30 del mes del período se paga por adelantado (declaración de ese mes + facturación del siguiente).
    // También cuenta quien pagó en ese mes una declaración o facturación ATRASADA (ej. en diciembre pagó la de marzo),
    // pero no el pago tardío del ciclo anterior (declaración del mes anterior / facturación de este mes).
    else if (r.fechaISO && cmMesLocal(r.fechaISO) === per && !((cat === "declaracion" && k === cmPerAnt(per)) || (cat === "facturacion" && k === per))) { if (n) posterior.add(n); if (id) posterior.add("id:" + id); }
  });
  const alDia = c => { const n = fiNit(bdV(c, "nit")), id = String(bdV(c, "codigoId") || "").trim(); return (n && (nitsRec.has(n) || nitsFact.has(n))) || (id && idsRec.has(id)); };
  const yaPosterior = c => { const n = fiNit(bdV(c, "nit")), id = String(bdV(c, "codigoId") || "").trim(); return (n && posterior.has(n)) || (id && posterior.has("id:" + id)); };
  const adelantados = activos.filter(c => !alDia(c) && yaPosterior(c));
  const noRec = activos.filter(c => !alDia(c) && !yaPosterior(c));
  return { perF, adelantados, noRec };
}
function paintControl() {
  const decl = LT_DATA.filter(r => recCatDe(r) === "declaracion");
  const periodos = [...new Set(decl.map(recPeriodoKey).filter(Boolean))].sort().reverse();
  const hoy = djHoy(), hoyKey = hoy.slice(0, 7);
  if (!CM_UI.per || periodos.indexOf(CM_UI.per) < 0) {
    // Por defecto: el mes que toca declarar (el anterior al actual), desde la migración (oct-2026) en adelante
    const desde = periodos.filter(k => k >= LISTA_CORTE.declaracionDesdePeriodo);
    CM_UI.per = desde.find(k => k < hoyKey) || desde[desde.length - 1] || periodos[0] || "";
  }
  const delPer = decl.filter(r => recPeriodoKey(r) === CM_UI.per);
  const activos = BD.filter(bdIsActivo);   // v165: solo «ACTIVO» (el tipo de suscriptor no es un estado)
  const C = cmCalc(CM_UI.per, activos, decl), perF = C.perF, adelantados = C.adelantados, noRec = C.noRec;
  const noRecDecl = noRec.filter(c => bdSuscDe(c) !== SUSC_FACT);
  // v161 · Facturación con su propio mes (F). Regla v159: facturación de F ↔ período de declaración F-1.
  const factOpc = [...new Set(LT_DATA.filter(r => recCatDe(r) === "facturacion").map(recPeriodoKey).concat(periodos.map(cmPerFact), [hoyKey]))]
    .filter(k => k && k >= cmPerFact(LISTA_CORTE.declaracionDesdePeriodo) && k <= cmPerFact(hoyKey)).sort().reverse();
  if (!CM_UI.fac || factOpc.indexOf(CM_UI.fac) < 0) CM_UI.fac = factOpc.indexOf(hoyKey) >= 0 ? hoyKey : (factOpc[0] || hoyKey);
  const CF = cmCalc(cmPerAnt(CM_UI.fac), activos, decl), noRecFact = CF.noRec.filter(c => bdSuscDe(c) === SUSC_FACT);
  const recActivos = activos.length - noRecDecl.length - noRecFact.length;
  const enCorte = CM_UI.per >= LISTA_CORTE.declaracionDesdePeriodo || delPer.some(r => r.origen !== "importado");
  const pend = delPer.filter(r => !djHecho(djEstado(r)));
  // Por plataforma
  const plat = {};
  activos.forEach(c => cmPlataforma(bdV(c, "brinda")).forEach(p => { plat[p] = plat[p] || { act: 0, no: 0 }; plat[p].act++; }));
  noRecDecl.concat(noRecFact).forEach(c => cmPlataforma(bdV(c, "brinda")).forEach(p => { plat[p].no++; }));
  // Por persona
  const cuenta = campo => { const o = {}; delPer.forEach(r => { const k = String(r[campo] || "").trim().toUpperCase(); if (k) o[k] = (o[k] || 0) + 1; }); return Object.entries(o).sort((a, b) => b[1] - a[1]); };
  const q = CM_UI.q.toLowerCase();
  const tabs = [["resumen", "Resumen"], ["norec", `No recepcionados · Declaración (${noRecDecl.length})`], ["norecf", `No recepcionados · Facturación (${noRecFact.length})`], ["pend", `Pendientes y vencimientos (${enCorte ? pend.length : "—"})`], ["persona", "Por persona"], ["lista", `Lista de recepción (${delPer.length})`]];
  let body = "";
  if (CM_UI.tab === "resumen") {
    body = `<div class="kpis">
      <div class="kpi"><div class="n">${activos.length}</div><div class="l">Clientes activos</div></div>
      <div class="kpi"><div class="n" style="color:var(--ok)">${recActivos}</div><div class="l">Activos que recepcionaron</div></div>
      <div class="kpi cm-go" data-tab="norec" style="cursor:pointer"><div class="n" style="color:var(--danger)">${noRecDecl.length}</div><div class="l">Sin recepcionar · declaración ${escape(recPeriodoTxt(CM_UI.per))}</div></div>
      <div class="kpi cm-go" data-tab="norecf" style="cursor:pointer"><div class="n" style="color:var(--danger)">${noRecFact.length}</div><div class="l">Sin recepcionar · facturación ${escape(recPeriodoTxt(CM_UI.fac))}</div></div>
      <div class="kpi"><div class="n">${delPer.length}</div><div class="l">Total recepción del período</div></div>
      <div class="kpi cm-go" data-tab="pend" style="cursor:pointer"><div class="n" style="color:var(--warn)">${enCorte ? pend.length : "—"}</div><div class="l">Faltantes a declarar</div></div>
    </div>
    <h3 style="margin:0 0 8px">Por plataforma</h3>
    <table style="max-width:560px"><thead><tr><th>Plataforma</th><th style="text-align:right">Activos</th><th style="text-align:right">Sin recepcionar</th></tr></thead><tbody>
      ${Object.keys(plat).sort((a, b) => plat[b].act - plat[a].act).map(k => `<tr><td><b>${k}</b></td><td class="mono" style="text-align:right">${plat[k].act}</td><td class="mono" style="text-align:right;color:var(--danger)">${plat[k].no}</td></tr>`).join("")}
    </tbody></table>
    <p class="note">"Activos" = clientes con estado ACTIVO en la Base de Datos. Un cliente que trabaja para varias plataformas cuenta en cada una.</p>`;
  } else if (CM_UI.tab === "norec" || CM_UI.tab === "norecf") {
    const esF = CM_UI.tab === "norecf", grpL = esF ? noRecFact : noRecDecl, perAt = esF ? cmPerAnt(CM_UI.fac) : CM_UI.per;
    const adel = (esF ? CF.adelantados : adelantados).filter(c => (bdSuscDe(c) === SUSC_FACT) === esF);
    const list = grpL.filter(c => fijoOk(bdV(c, "nit"))).filter(c => !q || [bdV(c, "nombre"), bdV(c, "razon"), bdV(c, "nit"), bdV(c, "celular"), bdV(c, "codigoId")].join(" ").toLowerCase().includes(q))
      .sort((a, b) => (bdV(a, "nombre") || bdV(a, "razon")).localeCompare(bdV(b, "nombre") || bdV(b, "razon")));
    const ultPago = cmUltimosPagos();
    const wa = cel => { const d = fiNit(cel); return d ? `https://wa.me/${d.length === 8 ? "591" + d : d}` : ""; };
    body = `<p class="note" style="margin:0 0 10px">${esF ? `Suscriptores de <b>facturación</b> ACTIVOS que no recepcionaron la facturación de <b>${escape(recPeriodoTxt(CM_UI.fac))}</b> (ni la declaración de ${escape(recPeriodoTxt(perAt))}).` : `Suscriptores de <b>declaración</b> ACTIVOS que no recepcionaron la declaración de <b>${escape(recPeriodoTxt(CM_UI.per))}</b> (ni la facturación de ${escape(recPeriodoTxt(perF))}).`} Toca el celular para escribirles por WhatsApp.${adel.length ? `<br>No se incluyen <b>${adel.length}</b> que ya tienen recepcionado un mes posterior (riders nuevos con su «Activación en Yango» o pagos por adelantado) o que pagaron en ${escape(recPeriodoTxt(perAt).toLowerCase())} un mes atrasado: <span title="${escape(adel.map(c => bdV(c, "nombre") || bdV(c, "razon")).join(", "))}" style="cursor:help;text-decoration:underline dotted">ver nombres</span>.` : ""}</p>
      <div style="display:flex;gap:8px;margin:0 0 10px;flex-wrap:wrap"><input id="cm_q" placeholder="Buscar…" value="${escape(CM_UI.q)}" style="flex:1;min-width:200px"><button class="mini" id="cm_copycel">📋 Copiar celulares</button>${isAdmin() ? `<button class="btn" id="cm_baja" style="background:var(--danger);border-color:var(--danger);padding:6px 12px" ${grpL.length ? "" : "disabled"}>⛔ Dar de baja a estos ${grpL.length} (${esF ? "facturación" : "declaración"})</button><button class="mini" id="cm_deshacer" title="Vuelve al estado anterior a los de la última baja masiva">↶ Deshacer última baja</button>` : ""}</div>
      <div style="overflow:auto"><table style="font-size:13px"><thead><tr><th>#</th><th>Cliente</th><th>NIT</th><th>Celular</th><th>Brinda servicios a</th><th>Último pago</th><th>Vence</th></tr></thead><tbody>
      ${list.map((c, i) => { const v = cmVencimiento(bdV(c, "nit"), CM_UI.per); const cel = bdV(c, "celular"); return `<tr><td class="mono">${i + 1}</td><td><b>${escape(bdV(c, "nombre") || bdV(c, "razon"))}</b>${fichaOjo(bdV(c, "nit"))}${bdV(c, "codigoId") ? `<div class="note" style="margin:0">ID ${escape(bdV(c, "codigoId"))}</div>` : ""}</td><td class="mono">${escape(bdV(c, "nit"))} <button class="mini cm-pas" type="button" data-v="${escape(pasarelaUrl(bdV(c, "nit")))}" title="Copiar enlace de la pasarela con su NIT">🔗</button></td><td>${cel ? `<a href="${wa(cel)}" target="_blank" rel="noopener">${escape(cel)}</a>` : "—"}</td><td>${escape(bdV(c, "brinda") || "—")}</td><td>${cmUltPagoHTML(ultPago(c))}</td><td class="mono">${v ? "día " + v.dia : "—"}</td></tr>`; }).join("") || `<tr><td colspan="7" class="note">¡Todos los activos recepcionaron! 🎉</td></tr>`}
      </tbody></table></div>`;
    body += `<script type="text/plain" id="cm_cels">${escape(list.map(c => bdV(c, "celular")).filter(Boolean).join("\n"))}</script>`;
  } else if (CM_UI.tab === "pend") {
    if (!enCorte) body = `<p class="lead">Este período es anterior a la migración (octubre 2026); su seguimiento quedó en la hoja antigua.</p>`;
    else {
      const list = pend.map(r => Object.assign({ _v: cmVencimiento(r.nit, CM_UI.per) }, r)).filter(r => fijoOk(r.nit) && (!q || [r.clienteNombre, r.nit].join(" ").toLowerCase().includes(q)))
        .sort((a, b) => ((a._v && a._v.iso) || "9").localeCompare((b._v && b._v.iso) || "9"));
      const dias = iso => Math.round((new Date(iso + "T00:00:00") - new Date(hoy + "T00:00:00")) / 86400000);
      body = `<p class="note" style="margin:0 0 10px">Declaraciones de <b>${escape(recPeriodoTxt(CM_UI.per))}</b> recepcionadas que aún no están <b>Terminadas</b>, ordenadas por fecha de vencimiento (último dígito del NIT). Toca una fila para abrirla.</p>
        <div style="display:flex;gap:8px;margin:0 0 10px"><input id="cm_q" placeholder="Buscar…" value="${escape(CM_UI.q)}" style="flex:1;min-width:200px"></div>
        <div style="overflow:auto"><table style="font-size:13px"><thead><tr><th>Vence</th><th>Cliente</th><th>NIT</th><th>Estado</th><th>RCV por</th><th>Estado RCV</th></tr></thead><tbody>
        ${list.map(r => { const v = r._v, dd = v ? dias(v.iso) : null; const col = dd == null ? "" : dd < 0 ? "var(--danger)" : dd <= 3 ? "var(--warn)" : "var(--txt)";
          return `<tr class="cm-dj" data-id="${r.id}" style="cursor:pointer"><td class="mono" style="color:${col};font-weight:700">${v ? djFechaTxt(v.iso) : "—"}<div class="note" style="margin:0;color:${col}">${dd == null ? "" : dd < 0 ? "Vencido hace " + (-dd) + " d" : dd === 0 ? "Vence hoy" : "Faltan " + dd + " d"}</div></td>
          <td><b>${escape(r.clienteNombre || "—")}</b>${fichaOjo(r.nit)}</td><td class="mono">${escape(String(r.nit || ""))}</td><td>${djEstadoBadge(djEstado(r))}</td><td>${escape(r.dj_rcvPor || "—")}</td><td style="font-size:12px">${escape(r.dj_estadoRcv || "")}</td></tr>`; }).join("") || `<tr><td colspan="6" class="note">Sin pendientes. 🎉</td></tr>`}
        </tbody></table></div>`;
    }
  } else if (CM_UI.tab === "persona") {
    const tabla = (tit, arr) => `<div class="formcard" style="max-width:none;margin:0"><h3 style="margin:0 0 8px">${tit}</h3><table><tbody>${arr.map(([k, n]) => `<tr><td><b>${escape(k)}</b></td><td class="mono" style="text-align:right">${n}</td></tr>`).join("") || `<tr><td class="note">Sin datos</td></tr>`}</tbody></table></div>`;
    body = `<div class="grid3" style="gap:14px;align-items:start">${tabla("Recepción (atención)", cuenta("atencion"))}${tabla("RCV realizado por", cuenta("dj_rcvPor"))}${tabla("Declarado por", cuenta("dj_declaradoPor"))}</div>` + cmActividadDias(decl);
  } else {
    const list = delPer.filter(r => fijoOk(r.nit)).filter(r => !q || [r.clienteNombre, r.nit, r.atencion, r.detalleServicio].join(" ").toLowerCase().includes(q)).sort((a, b) => (a.fechaISO || "").localeCompare(b.fechaISO || ""));
    body = `<div style="display:flex;gap:8px;margin:0 0 10px"><input id="cm_q" placeholder="Buscar por cliente, NIT o persona…" value="${escape(CM_UI.q)}" style="flex:1;min-width:200px"></div>
      <div style="overflow:auto"><table style="font-size:13px"><thead><tr><th>#</th><th>Fecha rec.</th><th>Cliente</th><th>Presta servicios a</th><th>Tipo de servicio</th><th>NIT</th><th>Atención</th></tr></thead><tbody>
      ${list.map((r, i) => `<tr><td class="mono">${i + 1}</td><td class="mono">${escape(r.fecha || djFechaTxt(r.fechaISO))}</td><td><b>${escape(r.clienteNombre || "—")}</b>${fichaOjo(r.nit)}</td><td>${escape(r.rubro || "—")}</td><td style="font-size:12px">${escape(r.detalleServicio || "—")}</td><td class="mono">${escape(String(r.nit || ""))}</td><td>${escape(r.atencion || "—")}</td></tr>`).join("") || `<tr><td colspan="7" class="note">Sin recepciones.</td></tr>`}
      </tbody></table></div>`;
  }
  el("v-control").innerHTML = `<h1>Control del mes</h1>
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 8px">${CM_UI.tab === "norecf"
      ? `<label style="margin:0">Mes de facturación:</label><select id="cm_fac">${factOpc.map(k => `<option value="${k}" ${k === CM_UI.fac ? "selected" : ""}>${recPeriodoTxt(k)}</option>`).join("")}</select>`
      : `<label style="margin:0">Período a declarar:</label><select id="cm_per">${periodos.map(k => `<option value="${k}" ${k === CM_UI.per ? "selected" : ""}>${recPeriodoTxt(k)}</option>`).join("") || `<option>Sin datos</option>`}</select>`}
      <button class="mini" id="cm_reload">↻ Actualizar</button></div>
    <div class="subtabs" id="cmtabs">${tabs.map(([k, l]) => `<button class="subtab ${CM_UI.tab === k ? "on" : ""}" data-tab="${k}">${l}</button>`).join("")}</div>${body}`;
  const V = el("v-control");
  V.querySelectorAll("#cmtabs .subtab, .cm-go").forEach(b => b.onclick = () => { CM_UI.tab = b.dataset.tab; CM_UI.q = ""; paintControl(); });
  if (el("cm_per")) el("cm_per").onchange = e => { CM_UI.per = e.target.value; paintControl(); };
  if (el("cm_fac")) el("cm_fac").onchange = e => { CM_UI.fac = e.target.value; paintControl(); };
  el("cm_reload").onclick = async () => { await ltLoad(true); paintControl(); };
  if (el("cm_q")) el("cm_q").oninput = e => { CM_UI.q = e.target.value; clearTimeout(CM_UI._t); CM_UI._t = setTimeout(() => { paintControl(); const x = el("cm_q"); if (x) { x.focus(); x.setSelectionRange(x.value.length, x.value.length); } }, 250); };
  if (el("cm_baja")) el("cm_baja").onclick = () => (CM_UI.tab === "norecf" ? cmBajaMasiva(noRecFact, "fact", cmPerAnt(CM_UI.fac)) : cmBajaMasiva(noRecDecl, "decl", CM_UI.per));
  document.querySelectorAll(".cm-pas").forEach(b => b.onclick = () => { try { navigator.clipboard.writeText(b.dataset.v); b.textContent = "✓"; setTimeout(() => { b.textContent = "🔗"; }, 1200); } catch (e) {} });
  if (el("cm_deshacer")) el("cm_deshacer").onclick = () => cmDeshacerBaja();
  if (el("cm_copycel")) el("cm_copycel").onclick = () => { try { navigator.clipboard.writeText(el("cm_cels").textContent); el("cm_copycel").textContent = "✓ Copiados"; } catch (e) {} };
  V.querySelectorAll(".cm-dj").forEach(tr => tr.onclick = () => openDDJJ(LT_DATA.find(x => x.id === tr.dataset.id), paintControl));
}

// ============================================================
//  PASARELA DE PAGOS (configuración + pagos en revisión)
//  La página pública es pagos.html; el intermediario seguro es el script
//  de Apps Script (PASARELA.gs, en el mismo proyecto que los recibos).
//  Config: config/app.pasarela  ·  QR por importe: config/pasarelaQR (campos m30, m50…)
// ============================================================
const BAL_INCLUYE = ["Balance General", "Estado de Resultados", "Balance de Comprobación de Sumas y Saldos", "Estado de Evolución y Cambios en el Patrimonio", "Estado de Flujo de Efectivo", "Cuadro de Activos Fijos", "Notas a los Estados Financieros", "Declaración Formulario 500 (IUE)", "Declaración Formulario 605 (Envío de EEFF al SIN)", "Envío de Estados Financieros en digital (PDF)", "Firma digital de los Estados Financieros (certificada por DigiCert)", "Descarga y visualización desde nuestro Portal de Clientes cuando lo necesites, sin costo, una vez culminados", "Notificación al momento en que culminemos tus estados financieros (si agregas nuestro Portal de Clientes como app de inicio, cuando lo lancemos)"];
const BAL_EXTRAS = [[], [], ["Libro Mayor"], ["Libro Mayor", "Libro Diario"], ["Libro Mayor", "Libro Diario", "Atención prioritaria", "Reunión virtual para explicarte tus resultados"]];
function balIncluyeDef(i) { return (i === 0 ? ["Solo para NIT abiertos en octubre, noviembre o diciembre de 2026"] : []).concat(BAL_INCLUYE, BAL_EXTRAS[i] || []); }
const PAS_BAL_DEF = [
  { nombre: "Balance ¡Nuevos!", nitDesde: "2026-10-01", incluye: balIncluyeDef(0) },
  { nombre: "Balance Esencial", incluye: balIncluyeDef(1) },
  { nombre: "Balance Plus", incluye: balIncluyeDef(2) },
  { nombre: "Balance Pro", incluye: balIncluyeDef(3) },
  { nombre: "Balance Integral", incluye: balIncluyeDef(4) }
];
// Si lo guardado es un texto antiguo (con "beneficios CONTAX", etc.) o la lista básica sin extras, se usa la lista vigente
function balIncluyeViejo(l) {
  if (!l || !l.length) return true;
  if (l.some(function (x) { return /beneficios CONTAX|^Libro Diario y Libro Mayor$|Reunión para explicarte tu resultado|Atención prioritaria en la entrega|Los 7 estados financieros con firma/i.test(x); })) return true;
  var j = JSON.stringify(l); return j === JSON.stringify(BAL_INCLUYE) || j === JSON.stringify(["Solo para NIT abiertos en octubre, noviembre o diciembre de 2026"].concat(BAL_INCLUYE));
}
const PAS_BEN_DEF = {
  basico: ["Declaración sin movimiento (IVA e IT) presentada a tiempo", "Consolidación de tu RCV antes del día 9", "Tus formularios en tu Portal de Clientes NUMMEROS"],
  estandar: ["Hasta 100 facturas de compras y ventas al mes", "Control de tu RCV y alertas de vencimiento", "Acceso a tu Portal de Clientes NUMMEROS con tus reportes", "Resumen mensual de tus compras y ventas", "Mes de tu cumpleaños sin cobro"],
  premium: ["De 101 a 200 facturas al mes", "Todo lo del Plan Estándar", "Atención prioritaria", "Revisión de tu NIT, matrícula de comercio y ROE"],
  fact: ["Facturación automática semanal (repartidores Yango)", "Tu factura lista antes del jueves", "Historial de tus facturas en tu Portal de Clientes NUMMEROS"]
};
const PAS_PREM_DEF = [
    { id: "p7", nombre: "10% de devolución", descripcion: "Te devolvemos el 10% de tu pago por QR.", servicio: "eeff", fase: 4, tipo: "azar", ganadores: 1, entre: 30 },
    { id: "p8", nombre: "Una declaración mensual gratis", descripcion: "Una de tus declaraciones mensuales sin costo.", servicio: "eeff", fase: 4, tipo: "azar", ganadores: 1, entre: 30 },
    { id: "p9", nombre: "20% de devolución", descripcion: "Te devolvemos el 20% de tu pago por QR.", servicio: "eeff", fase: 5, tipo: "azar", ganadores: 1, entre: 30 },
    { id: "p10", nombre: "Un año de declaraciones gratis", descripcion: "12 declaraciones mensuales sin costo.", servicio: "eeff", fase: 5, tipo: "azar", ganadores: 1, entre: 30 }
];
function balInfo(cupos, i) { const x = (cupos || [])[i] || {}, d = PAS_BAL_DEF[i] || {}; return { nombre: (/^\s*balance\s+total\s*$/i.test(x.nombre || "") ? "Balance Integral" : x.nombre) || d.nombre || ("Balance " + (i + 1)), incluye: !balIncluyeViejo(x.incluye) ? x.incluye : (d.incluye || []), nitDesde: x.nitDesde !== undefined ? x.nitDesde : (d.nitDesde || "") }; }
const PAS_SC_DEF = { activo: true, nombre: "Balance Independiente", precio: 350, hasta: "2026-11-05T23:59:59-04:00", incluye: [] };
const PAS_DEF = { activo: true, precios: { sinMov: 30, enFecha: 50, fueraFecha: 60, premium: 95, fact: 20, eeffOtros: 780 }, diaDesde: 25, diaHasta: 31, diaCierre: 5, eeffGestion: String(new Date().getFullYear()), cupos: [{ precio: 250, capacidad: 40 }, { precio: 300, capacidad: 30 }, { precio: 380, capacidad: 30 }, { precio: 480, capacidad: 30 }, { precio: 780, capacidad: 500 }], destinoClaves: [] };
const PA_UI = { tab: "revision", cfg: null, qr: null, cupos: null };
async function renderPasarela() {
  el("v-pasarela").innerHTML = `<h1>Pasarela de pagos</h1><p class="lead"><span class="cx-spin"></span> Cargando…</p>`;
  const cfg = await loadConfigDoc();
  const p = cfg.pasarela || {};
  PA_UI.cfg = Object.assign(JSON.parse(JSON.stringify(PAS_DEF)), p, { precios: Object.assign({}, PAS_DEF.precios, p.precios || {}) });
  PA_UI.cupos = (PA_UI.cfg.cupos || []).map(c => Object.assign({}, c));
  PA_UI.premios = null;
  EEFF_DESDE = eeffDesdeDe(PA_UI.cfg);
  // Cada QR vive en su propio documento (config/qr_m50, config/qr_m60…) para no pasar el límite de 1 MB por documento
  PA_UI.qr = {};
  try { const q = await getDoc(doc(db, "config", "pasarelaQR")); if (q.exists()) Object.assign(PA_UI.qr, q.data()); } catch (e) {}
  try { const sn = await getDocs(collection(db, "config")); sn.docs.forEach(d => { if (/^qr_m\d+$/.test(d.id) && d.data().img) PA_UI.qr[d.id.slice(3)] = d.data().img; if (d.id === "qr_libre" && d.data().img) PA_UI.qr.libre = d.data().img; }); } catch (e) {}
  try { await recSync(); } catch (e) {}
  // El conteo por fase que usa la pasarela se corrige con lo que hay en las recepciones (solo admin)
  try { await eeffSincronizarConteo(PA_UI.cfg.eeffGestion); } catch (e) {}
  try { PA_UI.reservas = await eeffReservasScript(); } catch (e) { PA_UI.reservas = {}; }
  // No clientes registrados en la pasarela (plan sin contador): lista aparte de la Base de Datos
  try { const sn = await getDocs(collection(db, "noclientes")); PA_UI.noCli = sn.docs.map(d => Object.assign({ id: d.id }, d.data())).sort((a, b) => String(b.registradoISO || "").localeCompare(String(a.registradoISO || ""))); PA_UI.noCliErr = ""; }
  catch (e) { PA_UI.noCli = []; PA_UI.noCliErr = e.code || e.message; }
  paintPasarela();
}
function paMontos() {
  const c = PA_UI.cfg, o = [];
  const add = (m, uso) => { m = Math.round(Number(m) || 0); if (!m) return; const ex = o.find(x => x.m === m); if (ex) ex.uso += " · " + uso; else o.push({ m, uso }); };
  add(c.precios.sinMov, "Plan Básico (sin movimiento)"); add(c.precios.enFecha, "Plan Estándar del 25 al 30"); add(c.precios.fueraFecha, "Plan Estándar del 1 al 5");
  add(c.precios.premium, "Plan Premium"); add(c.precios.eeffOtros, "Balance · otros rubros");
  add(c.precios.fact, "Suscripción de facturación");
  // v168 · Los montos con descuento (referido 50 %, billetera, cashback, varios meses) usan el QR sin importe: no van aquí.
  const sc = Object.assign({}, PAS_SC_DEF, c.sinContador || {}); if (sc.activo !== false) add(sc.precio, "Balance Independiente");
  (PA_UI.cupos || []).forEach((x, i) => add(x.precio, "Balance · cupo " + (i + 1)));
  return o.sort((a, b) => a.m - b.m);
}
// ===== Balances por fase: tabla reutilizable (Pasarela editable · Dashboard y Reportes solo lectura) =====
let EEFF_RES = { t: 0, porPrecio: {}, lista: null };
async function eeffReservasScript() {
  if (Date.now() - EEFF_RES.t < 60000) return EEFF_RES.porPrecio;
  try {
    const url = await recibosUrlGet(); if (!url) return {};
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "pas_config" }) }).then(x => x.json());
    const m = {}; ((r && r.eeff && r.eeff.cupos) || []).forEach(c => { if (c.reservados) m[String(Math.round(c.precio))] = c.reservados; });
    // Quién reservó (necesita la sesión del panel; si el script aún no tiene esta función, se muestra solo la cantidad)
    let lista = null;
    try {
      const idToken = await auth.currentUser.getIdToken();
      const l = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "admin_reservas", idToken }) }).then(x => x.json());
      if (l && l.ok && Array.isArray(l.reservas)) lista = l.reservas;
    } catch (e) {}
    EEFF_RES = { t: Date.now(), porPrecio: m, lista };
  } catch (e) {}
  return EEFF_RES.porPrecio;
}
function eeffRecsPorPrecio(g) {
  const m = {};
  (RC.docs || []).forEach(r => {
    if (!recValida(r) || recCatDe(r) !== "eeff" || eeffGestionDe(r) !== String(g) || !eeffCuenta(r)) return;
    (m[eeffPrecioKey(r)] = m[eeffPrecioKey(r)] || []).push(r);
  });
  Object.values(m).forEach(l => l.sort((a, b) => (a.fechaISO || "").localeCompare(b.fechaISO || "")));
  return m;
}
async function eeffFasesCfg() {
  const cfg = await loadConfigDoc(), p = cfg.pasarela || {};
  EEFF_DESDE = eeffDesdeDe(p);
  return { gestion: String(p.eeffGestion || PAS_DEF.eeffGestion), cupos: (p.cupos && p.cupos.length ? p.cupos : PAS_DEF.cupos).map(c => Object.assign({}, c)),
           otros: Number((p.precios && p.precios.eeffOtros) || PAS_DEF.precios.eeffOtros), sc: Object.assign({}, PAS_SC_DEF, p.sinContador || {}) };
}
// opts: { editable, conMontos, dis }
function eeffFasesHTML(cupos, recs, reservas, opts) {
  opts = opts || {}; const conM = opts.conMontos !== false;
  const precios = cupos.map(x => String(Math.round(Number(x.precio) || 0)));
  const dup = precios.filter((p, i) => precios.indexOf(p) !== i);
  let tCap = 0, tVen = 0, tRes = 0, tProy = 0, tCob = 0, tPend = 0, activa = 0;
  const filas = cupos.map((x, i) => {
    const pr = Number(x.precio) || 0, cap = Number(x.capacidad) || 0, key = String(Math.round(pr));
    const lista = recs[key] || [], ven = lista.length, res = Number(reservas[key]) || 0;
    const libres = Math.max(0, cap - ven - res), proy = pr * cap, cob = pr * ven, pend = pr * libres;
    tCap += cap; tVen += ven; tRes += res; tProy += proy; tCob += cob; tPend += pend;
    const inf = balInfo(cupos, i);
    if (!activa && libres > 0 && !inf.nitDesde) activa = i + 1;
    const est = (libres > 0 && inf.nitDesde) ? '<span class="badge" style="background:#DDE7E1;color:#335">Solo NIT nuevos</span>' : libres <= 0 ? '<span class="badge" style="background:#B42318;color:#fff">Agotada</span>' : (activa === i + 1 ? '<span class="badge ok">Habilitada</span>' : '<span class="badge" style="background:#F2C94C;color:#5A4200">Próxima</span>');
    const celPr = opts.editable ? `<input class="pa-cp" data-i="${i}" data-k="precio" type="number" value="${escape(String(x.precio))}" style="width:80px" ${opts.dis || ""}>` : `<span class="mono">${money(pr)}</span>`;
    const celCap = opts.editable ? `<input class="pa-cp" data-i="${i}" data-k="capacidad" type="number" value="${escape(String(x.capacidad))}" style="width:70px" ${opts.dis || ""}>` : `<span class="mono">${cap}</span>`;
    const rl = (EEFF_RES.lista || []).filter(r => Math.round(Number(r.precio) || 0) === Math.round(pr));
    const hm = t => { try { return new Date(t).toLocaleString("es-BO", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }); } catch (e) { return ""; } };
    const detRes = rl.length ? `<tr class="ef-resdet" data-fase="${i}" style="display:none"><td colspan="${conM ? 11 : 7}" style="background:var(--panel2)"><table style="font-size:12.5px;margin:4px 0"><thead><tr><th>Cliente</th><th>NIT</th><th>Reservó</th><th>Estado</th></tr></thead><tbody>${rl.map(r => `<tr><td>${escape(r.cliente || "—")}</td><td class="mono">${escape(r.nit)}</td><td>${escape(hm(r.creado))}</td><td>${r.vigente ? `<span class="badge ok">Pagando · vence ${escape(hm(r.exp).split(" ").pop())}</span>` : '<span class="badge off">Venció sin completar el pago</span>'}</td></tr>`).join("")}</tbody></table><p class="note" style="margin:2px 0 4px">Las reservas vencidas se guardan 48 horas: sirven para llamar a quien no terminó de pagar.</p></td></tr>` : "";
    const detalle = detRes + `<tr class="ef-det" data-fase="${i}" style="display:none"><td colspan="${conM ? 11 : 7}" style="background:var(--panel2)">${lista.length ? `<table style="font-size:12.5px;margin:4px 0"><thead><tr><th>#</th><th>Fecha</th><th>N° Recep.</th><th>Cliente</th><th>NIT</th>${conM ? '<th style="text-align:right">Importe</th>' : ""}<th>Origen</th></tr></thead><tbody>${lista.map((r, k) => `<tr><td class="mono">${k + 1}</td><td class="mono">${escape(r.fecha || String(r.fechaISO || "").slice(0, 10))}</td><td class="mono">${escape(String(r.nroRecepcion || ""))}</td><td>${escape(r.clienteNombre || "")}</td><td class="mono">${escape(String(r.nit || ""))}</td>${conM ? `<td class="mono" style="text-align:right">${money(r.importe)}</td>` : ""}<td>${r.origen === "pasarela" ? "Pasarela" : "Panel"}</td></tr>`).join("")}</tbody></table>` : '<span class="note">Todavía nadie pagó en esta fase.</span>'}</td></tr>`;
    return `<tr><td><b>${escape(inf.nombre)}</b>${inf.nitDesde ? `<div class="note" style="margin:0">NIT desde ${escape(inf.nitDesde.split("-").reverse().join("/"))}</div>` : ""}</td><td>${celPr}</td><td>${celCap}</td>
      <td class="mono">${ven}${ven > cap ? ` <span class="note" style="color:#B42318">(+${ven - cap})</span>` : ""}</td><td class="mono">${res || 0}${rl.length ? ` <button class="mini ef-rver" data-fase="${i}">Ver${rl.length !== res ? " (" + rl.length + ")" : ""}</button>` : ""}</td><td class="mono">${libres}</td><td>${est}</td>
      ${conM ? `<td class="mono" style="text-align:right">${money(proy)}</td><td class="mono" style="text-align:right">${money(cob)}</td><td class="mono" style="text-align:right">${money(pend)}</td>` : ""}
      <td style="white-space:nowrap"><button class="mini ef-ver" data-fase="${i}" ${ven ? "" : "disabled"}>Ver (${ven})</button>${opts.editable && isAdmin() ? ` <button class="mini pa-del" data-i="${i}">Quitar</button>` : ""}</td></tr>` + detalle;
  }).join("");
  // Balance Independiente (no clientes, sin contador): precio fijo y sin cupos; se cuenta aparte
  const esInd = r => r.sinContador === true || r.clienteExterno === true || /\((NO CLIENTE|CLIENTE INACTIVO)\)|SIN CONTADOR/i.test(String(r.detalleServicio || ""));
  const ind = [].concat(...Object.values(recs)).filter(esInd).sort((a, b) => (a.fechaISO || "").localeCompare(b.fechaISO || ""));
  const recsF = {}; Object.keys(recs).forEach(k => { const l = recs[k].filter(r => !esInd(r)); if (l.length) recsF[k] = l; });
  const sc = Object.assign({}, PAS_SC_DEF, opts.sc || {}); if (/^\s*balance\s+sin\s+contador\s*$/i.test(sc.nombre || "")) sc.nombre = PAS_SC_DEF.nombre;
  const scT = Date.parse(sc.hasta || ""), scAbierto = sc.activo !== false && (isNaN(scT) || Date.now() <= scT);
  const indCob = ind.reduce((a, r) => a + (Number(r.importe) || 0), 0);
  const fIso = r => { const d = new Date(r.fechaISO || ""); return isNaN(d) ? escape(r.fecha || "") : d.toLocaleString("es-BO", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }); };
  const filaInd = (ind.length || sc.activo !== false) ? `<tr style="border-top:2px solid var(--line)"><td><b>${escape(sc.nombre)}</b><div class="note" style="margin:0">No clientes e inactivos</div></td><td><span class="mono">${money(sc.precio)}</span></td><td class="note">Sin límite</td>
      <td class="mono"><b>${ind.length}</b></td><td class="note">—</td><td class="note">—</td><td>${scAbierto ? `<span class="badge ok">Hasta ${escape(isNaN(scT) ? "" : new Date(scT).toLocaleDateString("es-BO", { day: "2-digit", month: "2-digit" }))}</span>` : '<span class="badge" style="background:#B42318;color:#fff">Cerrado</span>'}</td>
      ${conM ? `<td class="note" style="text-align:right">—</td><td class="mono" style="text-align:right">${money(indCob)}</td><td class="note" style="text-align:right">—</td>` : ""}
      <td style="white-space:nowrap"><button class="mini ef-ver" data-fase="ind" ${ind.length ? "" : "disabled"}>Ver (${ind.length})</button></td></tr>
    <tr class="ef-det" data-fase="ind" style="display:none"><td colspan="${conM ? 11 : 7}" style="background:var(--panel2)">${ind.length ? `<table style="font-size:12.5px;margin:4px 0"><thead><tr><th>#</th><th>Fecha</th><th>N° Recep.</th><th>Cliente</th><th>NIT</th><th>Celular</th>${conM ? '<th style="text-align:right">Importe</th>' : ""}<th>Estado del pago</th></tr></thead><tbody>${ind.map((r, k) => `<tr><td class="mono">${k + 1}</td><td class="mono">${fIso(r)}</td><td class="mono">${escape(String(r.nroRecepcion || ""))}</td><td><b>${escape(r.clienteNombre || "")}</b>${fichaOjo(r.nit)}</td><td class="mono">${escape(String(r.nit || ""))}</td><td class="mono">${escape(r.clienteCelular || "")}</td>${conM ? `<td class="mono" style="text-align:right">${money(r.importe)}</td>` : ""}<td>${(r.pasarela && r.pasarela.estado === "revision") ? '<span style="color:var(--warn);font-weight:600">En revisión</span>' : "Aprobado"}</td></tr>`).join("")}</tbody></table>` : '<span class="note">Todavía nadie pagó este balance.</span>'}</td></tr>
    <tr style="font-weight:700"><td colspan="3">Total general (fases + ${escape(sc.nombre)})</td><td class="mono">${tVen + ind.length}</td><td colspan="3"></td>${conM ? `<td></td><td class="mono" style="text-align:right">${money(tCob + indCob)}</td><td></td>` : ""}<td></td></tr>` : "";
  recs = recsF;
  const fuera = Object.keys(recs).filter(k => precios.indexOf(k) < 0);
  return `<div style="overflow:auto"><table style="font-size:13px"><thead><tr><th>Balance</th><th>Precio${opts.editable ? " (Bs)" : ""}</th><th>Cupos</th><th>Vendidos</th><th>Reservados</th><th>Libres</th><th>Estado</th>${conM ? '<th style="text-align:right">Ingreso proyectado</th><th style="text-align:right">Ya vendido</th><th style="text-align:right">Por vender</th>' : ""}<th></th></tr></thead><tbody>${filas}
    <tr style="font-weight:700;border-top:2px solid var(--line)"><td colspan="3">Total · ${tCap} cupos</td><td class="mono">${tVen}</td><td class="mono">${tRes}</td><td class="mono">${Math.max(0, tCap - tVen - tRes)}</td><td></td>${conM ? `<td class="mono" style="text-align:right">${money(tProy)}</td><td class="mono" style="text-align:right">${money(tCob)}</td><td class="mono" style="text-align:right">${money(tPend)}</td>` : ""}<td></td></tr>${filaInd}</tbody></table></div>
    <p class="note" style="margin:8px 0 0">Solo cuentan los balances recepcionados desde el ${escape(EEFF_DESDE.split("-").reverse().join("/"))} (se cambia en Balances y beneficios). Reservados = clientes que están pagando ahora en la pasarela (tienen 30 minutos). Toca «Ver» para la lista de quienes pagaron en cada fase.${conM ? " Ingreso proyectado = precio × cupos · Ya vendido = precio × vendidos · Por vender = precio × libres." : ""}</p>
    ${dup.length ? `<p class="msg err" style="margin:6px 0 0">Dos fases tienen el mismo precio (Bs ${escape(dup.join(", "))}). Cada fase debe tener un precio distinto para contar bien los cupos.</p>` : ""}
    ${fuera.length ? `<p class="note" style="margin:6px 0 0">Balances con precios que no son de ninguna fase (no ocupan cupos): ${fuera.map(k => `Bs ${escape(k)} × ${recs[k].length}`).join(" · ")}.</p>` : ""}`;
}
function eeffFasesEnlazar(raiz) {
  (raiz || document).querySelectorAll(".ef-rver").forEach(b => b.onclick = () => {
    const d = b.closest("table").querySelector(`.ef-resdet[data-fase="${b.dataset.fase}"]`); if (!d) return;
    const ab = d.style.display === "none"; d.style.display = ab ? "" : "none"; b.classList.toggle("on", ab);
  });
  (raiz || document).querySelectorAll(".ef-ver").forEach(b => b.onclick = () => {
    const d = b.closest("table").querySelector(`.ef-det[data-fase="${b.dataset.fase}"]`); if (!d) return;
    const ab = d.style.display === "none"; d.style.display = ab ? "" : "none"; b.classList.toggle("on", ab);
  });
}
// Bloque de solo lectura para Dashboard y Reportes financieros
async function eeffFasesBloque(contId, conMontos) {
  const box = el(contId); if (!box) return;
  try {
    const f = await eeffFasesCfg();
    const [res] = await Promise.all([eeffReservasScript(), recSync().catch(() => null)]);
    box.innerHTML = `<h3 style="margin:0 0 4px">Balances por fase · Gestión ${escape(f.gestion)}</h3><p class="note" style="margin:0 0 10px">Solo consulta. Los precios y cupos se cambian en Pasarela de pagos.</p>` + eeffFasesHTML(f.cupos, eeffRecsPorPrecio(f.gestion), res, { editable: false, conMontos, sc: f.sc });
    eeffFasesEnlazar(box);
  } catch (e) { box.innerHTML = '<p class="note">No se pudo cargar el cuadro de fases.</p>'; }
}
// ===== Recepción en el panel: ayuda de fases para Estados financieros =====
function eeffEstadoFases(cupos, recs, reservas, cliente) {
  let activa = null;
  const apNit = cliente ? recFechaISO(bdV(cliente, "fechaNit")) : "";
  const l = cupos.map((x, i) => {
    const pr = Number(x.precio) || 0, cap = Number(x.capacidad) || 0, key = String(Math.round(pr));
    const ven = (recs[key] || []).length, res = Number(reservas[key]) || 0, libres = Math.max(0, cap - ven - res);
    const inf = balInfo(cupos, i);
    const o = { n: i + 1, nombre: inf.nombre, nitDesde: inf.nitDesde, precio: pr, capacidad: cap, vendidos: ven, reservados: res, libres };
    if (!activa && libres > 0 && (!inf.nitDesde || (apNit && apNit >= inf.nitDesde))) activa = o;
    return o;
  });
  return { fases: l, activa };
}
function esRepartidorCli(c) { return !!c && /YANGO|PEDIDOS|TADA|DELIVERY|MTG|MILTHAGOR|PARTNER|REPARTID|FLOTA|UBER|INDRIVE/i.test((bdV(c, "brinda") || "") + " " + (bdV(c, "actP") || "")); }
let REC_FASE = null;
function recFechaISO(v) { const t = String(v || "").trim(); let m; if ((m = t.match(/^(\d{4})-(\d{2})-(\d{2})/))) return m[1] + "-" + m[2] + "-" + m[3]; if ((m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/))) return m[3] + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0"); return ""; }
async function recFaseCargar() {
  const box = el("r_fase"); if (!box) return;
  box.innerHTML = '<span class="note"><span class="cx-spin"></span> Revisando la fase habilitada…</span>';
  try {
    const f = await eeffFasesCfg();
    const [res] = await Promise.all([eeffReservasScript(), recSync().catch(() => null)]);
    REC_FASE = Object.assign(f, { recs: eeffRecsPorPrecio(f.gestion), res }, eeffEstadoFases(f.cupos, eeffRecsPorPrecio(f.gestion), res, recCli));
    // Por defecto, la gestión que se está recepcionando con fases (la misma de la pasarela)
    const pa = el("r_peranio"); if (pa && [...pa.options].some(o => o.value === String(f.gestion))) pa.value = String(f.gestion);
    recFasePintar(true);
  } catch (e) { box.innerHTML = '<span class="note">No se pudo revisar las fases.</span>'; }
}
function recFasePintar(autollenar) {
  const box = el("r_fase"); if (!box || !REC_FASE) return;
  if (REC_FASE.recs) Object.assign(REC_FASE, eeffEstadoFases(REC_FASE.cupos, REC_FASE.recs, REC_FASE.res || {}, recCli));
  const F = REC_FASE, gSel = el("r_peranio") ? String(el("r_peranio").value) : "", tot = el("r_total");
  const caja = (color, html) => `<div style="border:2px solid ${color};border-radius:10px;padding:10px 12px;font-size:13px;line-height:19px;margin-top:6px">${html}</div>`;
  if (gSel !== String(F.gestion)) { box.innerHTML = caja("var(--line)", `Las fases de balances son de la <b>gestión ${escape(F.gestion)}</b>. Para la gestión ${escape(gSel)} el monto es libre y no ocupa cupo.`); return; }
  const otros = recCli && !esRepartidorCli(recCli);
  const sugerido = otros ? F.otros : (F.activa ? F.activa.precio : 0);
  if (autollenar && tot && sugerido && (!tot.value || tot.dataset.auto === "1")) { tot.value = sugerido; tot.dataset.auto = "1"; }
  let html = otros
    ? `<b>Cliente de otro rubro (no repartidor):</b> precio de balance Bs ${escape(String(F.otros))}. No ocupa cupo de las fases.`
    : (F.activa ? `<b style="color:var(--ok)">${escape(F.activa.nombre)} habilitado · ${money(F.activa.precio)}</b> · quedan <b>${F.activa.libres}</b> de ${F.activa.capacidad} cupos${F.activa.reservados ? ` (${F.activa.reservados} ${F.activa.reservados === 1 ? "reservado" : "reservados"} ahora en la pasarela)` : ""}.`
      : '<b style="color:var(--bad,#B42318)">Todas las fases están agotadas.</b> Puedes agregar cupos en Pasarela de pagos.');
  // Validación del monto escrito
  const v = Math.round(Number(tot && tot.value) || 0);
  if (v && !otros) {
    const fz = F.fases.find(x => Math.round(x.precio) === v);
    if (!fz) html += `<div style="margin-top:6px;color:#93370D"><b>Atención:</b> Bs ${v} no es el precio de ninguna fase, así que este balance <b>no ocupará cupo</b>.</div>`;
    else if (fz.libres <= 0) html += `<div style="margin-top:6px;color:#B42318"><b>Atención:</b> el ${escape(fz.nombre)} (Bs ${v}) ya está agotado. Si lo registras, quedará por encima del cupo (+1).</div>`;
    else if (F.activa && fz.n !== F.activa.n) html += `<div style="margin-top:6px;color:#93370D"><b>Atención:</b> Bs ${v} es el precio del ${escape(fz.nombre)}, pero el habilitado para este cliente es el ${escape(F.activa.nombre)} (${money(F.activa.precio)}).</div>`;
  } else if (v && otros && v !== Math.round(F.otros)) {
    html += `<div style="margin-top:6px;color:#93370D"><b>Atención:</b> el precio de otros rubros es Bs ${escape(String(F.otros))}.</div>`;
  }
  box.innerHTML = caja(F.activa || otros ? "var(--ok)" : "#B42318", html);
}
// ===== Conteo de balances por fase (por precio) =====
// config/eeffConteo_<gestión> = { porPrecio: { "250": 40, "300": 3 }, total }
// Lo suma la pasarela al aprobar, lo suma el panel al registrar, y el admin lo recalcula desde las recepciones.
// Solo cuentan para las fases los balances recepcionados desde esta fecha (antes = pruebas)
let EEFF_DESDE = "2026-10-26";
function eeffDesdeDe(p) { p = p || {}; return String(p.contarDesde || (p.lanzamiento ? String(p.lanzamiento).slice(0, 10) : "") || "2026-10-26"); }
function eeffCuenta(r) { const f = String(r.fechaISO || r.fechaPago || ""); return !EEFF_DESDE || (f && f.slice(0, 10) >= EEFF_DESDE); }
function eeffGestionDe(r) { return String(recGestionEEFF(r) || r.periodoAnio || ""); }
function eeffPrecioKey(r) { return String(Math.round(Number(r.importe) || 0)); }
async function eeffContar(r, signo) {
  try {
    if (recCatDe(r) !== "eeff" || !eeffCuenta(r)) return;
    const g = eeffGestionDe(r); if (!g) return;
    // Solo si el conteo ya existe (lo crea el admin al abrir Pasarela con el total correcto)
    await updateDoc(doc(db, "config", "eeffConteo_" + g), new FieldPath("porPrecio", eeffPrecioKey(r)), increment(signo || 1), "total", increment(signo || 1), "actualizadoMs", Date.now());
  } catch (e) { console.warn("conteo eeff", e); }
}
function eeffConteoLocal(g) {
  const porPrecio = {}; let total = 0;
  (RC.docs || []).forEach(r => {
    if (!recValida(r) || recCatDe(r) !== "eeff" || eeffGestionDe(r) !== String(g) || !eeffCuenta(r)) return;
    const k = eeffPrecioKey(r); porPrecio[k] = (porPrecio[k] || 0) + 1; total++;
  });
  return { porPrecio, total };
}
async function eeffSincronizarConteo(g, forzar) {
  const local = eeffConteoLocal(g);
  let remoto = null; try { const d = await getDoc(doc(db, "config", "eeffConteo_" + g)); remoto = d.exists() ? d.data() : null; } catch (e) {}
  const igual = remoto && JSON.stringify(Object.entries(remoto.porPrecio || {}).filter(x => x[1]).sort()) === JSON.stringify(Object.entries(local.porPrecio).sort());
  if ((forzar || !igual) && isAdmin()) {
    await setDoc(doc(db, "config", "eeffConteo_" + g), { gestion: String(g), porPrecio: local.porPrecio, total: local.total, actualizadoMs: Date.now(), por: "panel" });
    return local;
  }
  return remoto || local;
}
// Pasarela → Premios → Cumpleaños: quién usó el mes sin cobro (con la foto de su documento) y quién cumple este mes según la BD
// ===== Referidos, billeteras (saldo de referidos + cashback), retiros y "Quiero ser cliente" =====
// Los datos viven en Firestore (referidos, billetera, retiros, prospectos) y se leen por el puente (admin_referidos).
async function paRefApi(datos) {
  const url = await recibosUrlGet(); if (!url) throw new Error("Falta la URL del puente en Configuración.");
  const idToken = await auth.currentUser.getIdToken();
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(Object.assign({ idToken }, datos)) }).then(x => x.json());
  if (!r.ok) throw new Error(r.error || "No se pudo completar.");
  return r;
}
async function paRefCargar() {
  PA_UI.refCargando = true;
  try { PA_UI.ref = await paRefApi({ action: "admin_referidos" }); PA_UI.refErr = ""; }
  catch (e) { PA_UI.refErr = e.message; PA_UI.ref = PA_UI.ref || null; }
  PA_UI.refCargando = false;
  paRefRepintar();
}
// La lista de referidos se ve en Pasarela → Premios y en Recepción → Referidos: repinta la que esté abierta
function paRefRepintar() {
  if (PA_UI.tab === "premios" && el("v-pasarela") && el("v-pasarela").querySelector("#pa_ref")) paintPasarela();
  if (recSubtab === "ref" && el("r_pane_ref")) paintRecepcion();
}
const REF_ESTADOS = { registrado: ["Registrado (aún no paga)", "off"], primer_pago: ["Pagó su 1er mes (premio pendiente)", "warn"], liberado: ["Premio entregado a la billetera", "ok"], anulado: ["Anulado", "off"] };
function paRefHTML(admin) {
  const R = PA_UI.ref;
  if (!R && !PA_UI.refCargando) setTimeout(paRefCargar, 0);
  const caja = (t, h) => `<div class="formcard" style="max-width:none;margin:0 0 16px" id="pa_ref"><h3 style="margin:0 0 6px">${t}</h3>${h}</div>`;
  if (!R) return caja("Referidos y billeteras", PA_UI.refErr ? `<p class="note" style="color:var(--danger)">No se pudo cargar: ${escape(PA_UI.refErr)}. <button class="mini" id="pa_refrel">Reintentar</button></p>` : `<p class="note"><span class="cx-spin"></span> Cargando referidos y billeteras…</p>`);
  const fch = iso => iso ? String(iso).slice(0, 10).split("-").reverse().join("/") : "";
  const wa = n => { n = String(n || "").replace(/\D/g, ""); return n ? "https://wa.me/" + (n.length === 8 ? "591" + n : n) : ""; };
  const refs = (R.referidos || []).slice().sort((a, b) => String(b.fechaPrimerPago || b.fechaRegistro || "").localeCompare(String(a.fechaPrimerPago || a.fechaRegistro || "")));
  const bill = (R.billeteras || []).filter(b => b.saldoRef || b.saldoCash || b.retenido).sort((a, b) => (b.saldoRef + b.saldoCash) - (a.saldoRef + a.saldoCash));
  const rets = (R.retiros || []).slice().sort((a, b) => String(b.fechaISO || "").localeCompare(String(a.fechaISO || "")));
  const pend = rets.filter(r => r.estado === "pendiente");
  // v166 · «Falta registrar» se decide contra la BD: si aún no se cargó (se abrió Pasarela sin pasar por Clientes/Recepción), cargarla primero
  if ((R.prospectos || []).length && !bdLoaded && !PA_UI.bdPidiendo) { PA_UI.bdPidiendo = true; bdEnsureLoaded(() => { PA_UI.bdPidiendo = false; paRefRepintar(); }); }
  const pros = (R.prospectos || []).slice().sort((a, b) => String(b.fechaISO || "").localeCompare(String(a.fechaISO || "")));
  const suma = k => bill.reduce((t, b) => t + (Number(b[k]) || 0), 0);
  const pc = R.pctCash || {};
  // Finanzas: lo que representan los referidos (sin los anulados)
  const vivos = refs.filter(r => r.estado === "primer_pago" || r.estado === "liberado");
  const sumR = (l, f) => l.reduce((s, r) => s + (Number(f(r)) || 0), 0);
  const fIngreso = sumR(vivos, r => r.pagoNuevo), fDesc = sumR(vivos, r => (Number(r.premio) || 0) - (Number(r.pagoNuevo) || 0));
  const fEntregado = sumR(vivos.filter(r => r.estado === "liberado"), r => r.premio), fPorEntregar = sumR(vivos.filter(r => r.estado === "primer_pago"), r => r.premio);
  const fRetPag = sumR(rets.filter(r => r.estado === "pagado"), r => r.monto), fRetPend = sumR(pend, r => r.monto);
  const porRef = {};
  refs.filter(r => r.estado !== "anulado").forEach(r => {
    const k = String(r.nitRef || r.codigo || ""); if (!k) return;
    const o = porRef[k] = porRef[k] || { nit: r.nitRef, nombre: r.nombreRef, codigo: r.codigo, n: 0, pag: 0, lib: 0, pend: 0, premios: 0, porCobrar: 0 };
    o.n++; if (r.estado !== "registrado") o.pag++;
    if (r.estado === "liberado") { o.lib++; o.premios += Number(r.premio) || 0; }
    if (r.estado === "primer_pago") { o.pend++; o.porCobrar += Number(r.premio) || 0; }
  });
  const saldoDe = nit => { const b = (R.billeteras || []).find(x => String(x.nit) === String(nit)); return b ? b.saldoRef : 0; };
  const refsTop = Object.values(porRef).sort((a, b) => b.n - a.n || b.premios - a.premios);
  const finHTML = `<h4 style="margin:14px 0 6px">Finanzas de referidos</h4>
    <div class="kpis"><div class="kpi"><div class="n">${refsTop.length}</div><div class="l">Clientes que refirieron</div></div>
      <div class="kpi"><div class="n">${money(fIngreso)}</div><div class="l">Cobrado a referidos (1er pago)</div></div>
      <div class="kpi"><div class="n">${money(fDesc)}</div><div class="l">Descuento otorgado</div></div>
      <div class="kpi"><div class="n">${money(fEntregado)}</div><div class="l">Premios cargados a billeteras</div></div>
      <div class="kpi"><div class="n" style="${fPorEntregar ? "color:var(--warn)" : ""}">${money(fPorEntregar)}</div><div class="l">Premios por cargar (falta su 2.º mes)</div></div>
      <div class="kpi"><div class="n">${money(fRetPag)}</div><div class="l">Retiros pagados en efectivo${fRetPend ? ` · ${money(fRetPend)} por pagar` : ""}</div></div></div>
    <p class="note" style="margin:6px 0 0">Saldo de referidos en billeteras (lo que debemos a los clientes): <b>${money(suma("saldoRef"))}</b>. Costo total del programa = descuento otorgado + premios cargados: <b>${money(fDesc + fEntregado)}</b>.</p>
    <h4 style="margin:14px 0 6px">Clientes que refirieron</h4>
    <div style="overflow:auto"><table style="font-size:13px"><thead><tr><th>Cliente</th><th>Código</th><th style="text-align:right">Referidos</th><th style="text-align:right">Ya pagaron</th><th style="text-align:right">Premios entregados</th><th style="text-align:right">Premios por cargar</th><th style="text-align:right">Saldo actual</th></tr></thead><tbody>
      ${refsTop.map(o => `<tr><td><b>${escape(o.nombre || "")}</b>${fichaOjo(o.nit)}<div class="note" style="margin:0">NIT ${escape(String(o.nit || ""))}</div></td><td class="mono">${escape(o.codigo || "")}</td><td style="text-align:right">${o.n}</td><td style="text-align:right">${o.pag}</td>
        <td style="text-align:right">${o.lib ? `${money(o.premios)} <span class="note">(${o.lib})</span>` : "—"}</td><td style="text-align:right">${o.pend ? `${money(o.porCobrar)} <span class="note">(${o.pend})</span>` : "—"}</td><td style="text-align:right">${money(saldoDe(o.nit))}</td></tr>`).join("") || `<tr><td colspan="7" class="note">Todavía nadie refirió.</td></tr>`}</tbody></table></div>`;
  return caja("Referidos y billeteras", `<p class="note" style="margin:0 0 10px">Código de cada cliente: <b>CONTAX-</b> + su Código de ID. El cliente <b>nuevo</b> paga el ${R.pctRef || 50}% de su primera declaración; quien lo refirió recibe en su billetera el precio de ese plan cuando el nuevo ya tiene <b>2 meses pagados</b>. Cashback: ${pc.estandar || 5}% (Estándar) y ${pc.premium || 10}% (Premium) de cada declaración pagada y verificada en la pasarela; solo para balances, no vence, se congela con la baja y se pierde a los 6 meses de baja. <button class="mini" id="pa_refrel">↻ Actualizar</button></p>
    <div class="kpis"><div class="kpi"><div class="n">${refs.filter(r => r.estado !== "anulado").length}</div><div class="l">Referidos</div></div>
      <div class="kpi"><div class="n">${refs.filter(r => r.estado === "primer_pago").length}</div><div class="l">Premio pendiente</div></div>
      <div class="kpi"><div class="n">${refs.filter(r => r.estado === "liberado").length}</div><div class="l">Premios entregados</div></div>
      <div class="kpi"><div class="n">${money(suma("saldoRef"))}</div><div class="l">Saldo de referidos</div></div>
      <div class="kpi"><div class="n">${money(suma("saldoCash"))}</div><div class="l">Cashback acumulado</div></div>
      <div class="kpi"><div class="n" style="${pend.length ? "color:var(--danger)" : ""}">${pend.length}</div><div class="l">Retiros por pagar</div></div></div>
    ${finHTML}
    ${pend.length ? `<h4 style="margin:14px 0 6px">Retiros en efectivo por pagar</h4><div style="overflow:auto"><table style="font-size:13px"><thead><tr><th>Fecha</th><th>Cliente</th><th>NIT</th><th>Celular</th><th style="text-align:right">Monto</th><th>Pagar a</th><th></th></tr></thead><tbody>
      ${pend.map(r => `<tr><td class="mono">${fch(r.fechaISO)}</td><td><b>${escape(r.nombre || "")}</b>${fichaOjo(r.nit)}</td><td class="mono">${escape(r.nit || "")}</td><td class="mono">${wa(r.celular) ? `<a href="${escape(wa(r.celular))}" target="_blank" rel="noopener">${escape(r.celular)}</a>` : ""}</td><td style="text-align:right"><b>${money(r.monto)}</b></td><td>${escape(r.cuenta || "")}</td>
        <td>${admin ? `<button class="mini pa-ret" data-id="${escape(r._id)}" data-ac="pagado">✓ Ya lo pagué</button> <button class="mini pa-ret" data-id="${escape(r._id)}" data-ac="rechazado">Rechazar</button>` : `<span class="note">Lo marca un Admin</span>`}</td></tr>`).join("")}</tbody></table></div>` : ""}
    <h4 style="margin:14px 0 6px">Referidos</h4>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 8px"><span class="note" style="margin:0">Asignar a mano:</span><input id="pa_rnit" class="mini" placeholder="NIT del cliente nuevo" style="width:170px"><input id="pa_rcod" class="mini" placeholder="Código (CONTAX-245)" style="width:170px"><button class="mini" id="pa_rasig">Asignar</button><span class="msg" id="pa_rmsg"></span></div>
    <div style="overflow:auto"><table style="font-size:13px"><thead><tr><th>Fecha</th><th>Cliente nuevo</th><th>NIT</th><th>Código</th><th>Lo refirió</th><th>Estado</th><th style="text-align:right">Pagó</th><th style="text-align:right">Premio</th><th></th></tr></thead><tbody>
      ${refs.map(r => { const e = REF_ESTADOS[r.estado] || [r.estado, "off"]; return `<tr><td class="mono">${fch(r.fechaPrimerPago || r.fechaRegistro)}</td><td><b>${escape(r.nombreNuevo || "")}</b>${fichaOjo(r.nitNuevo)}</td><td class="mono">${escape(r.nitNuevo || r._id)}</td><td class="mono">${escape(r.codigo || "")}</td><td>${escape(r.nombreRef || "")}${fichaOjo(r.nitRef)}</td>
        <td><span class="badge ${e[1]}">${escape(e[0])}</span></td><td style="text-align:right">${r.pagoNuevo != null ? money(r.pagoNuevo) : "—"}</td><td style="text-align:right">${r.premio ? money(r.premio) : "—"}</td>
        <td>${r.estado === "registrado" || r.estado === "primer_pago" ? `<button class="mini pa-ranul" data-nit="${escape(r.nitNuevo || r._id)}">Anular</button>` : ""}</td></tr>`; }).join("") || `<tr><td colspan="9" class="note">Todavía no hay referidos.</td></tr>`}</tbody></table></div>
    ${pros.length ? `<h4 style="margin:14px 0 6px">«Quiero ser cliente» (desde la pasarela)</h4><p class="note" style="margin:0 0 6px">Regístralos en la Base de Datos con el <b>mismo NIT</b>: si dejaron un código, el ${R.pctRef || 50}% se aplica solo en su primer pago.</p><div style="overflow:auto"><table style="font-size:13px"><thead><tr><th>Fecha</th><th>Nombre</th><th>NIT</th><th>Celular</th><th>Código</th><th>Estado</th></tr></thead><tbody>
      ${pros.map(x => `<tr><td class="mono">${fch(x.fechaISO)}</td><td><b>${escape(x.nombre || "")}</b></td><td class="mono">${escape(x.nit || x._id)}</td><td class="mono">${wa(x.celular) ? `<a href="${escape(wa(x.celular))}" target="_blank" rel="noopener">${escape(x.celular)}</a>` : ""}</td><td>${escape(x.codigo || "—")}${x.nombreRef ? `<div class="note" style="margin:0">${escape(x.nombreRef)}</div>` : ""}</td><td>${!bdLoaded ? `<span class="note">Revisando…</span>` : BD.some(c => fiNit(bdV(c, "nit")) === fiNit(x.nit || x._id)) ? `<span class="badge ok">Ya está en la BD</span>` : `<span class="badge warn">Falta registrar</span>`}</td></tr>`).join("")}</tbody></table></div>` : ""}
    <h4 style="margin:14px 0 6px">Billeteras con saldo</h4>
    <div style="overflow:auto"><table style="font-size:13px"><thead><tr><th>Cliente</th><th>NIT</th><th style="text-align:right">Referidos</th><th style="text-align:right">Cashback</th><th style="text-align:right">Retiro en proceso</th><th>Estado</th><th>Últimos movimientos</th><th></th></tr></thead><tbody>
      ${bill.map(b => `<tr><td><b>${escape(b.nombre || "")}</b>${fichaOjo(b.nit)}</td><td class="mono">${escape(b.nit)}</td><td style="text-align:right">${money(b.saldoRef)}</td><td style="text-align:right">${money(b.saldoCash)}</td><td style="text-align:right">${b.retenido ? money(b.retenido) : "—"}</td>
        <td>${b.inactivoDesde ? `<span class="badge warn" title="Cliente de baja desde ${fch(b.inactivoDesde)}">Cashback congelado</span>` : `<span class="badge ok">Activo</span>`}</td>
        <td style="font-size:12px">${(b.movs || []).slice(0, 3).map(m => `<div>${fch(m.f)} · ${escape(m.d || "")} <b>${money((Number(m.ref) || 0) + (Number(m.cash) || 0))}</b></div>`).join("")}</td>
        <td>${admin ? `<button class="mini pa-bajus" data-nit="${escape(b.nit)}" data-nom="${escape(b.nombre || "")}">Ajustar</button>` : ""}</td></tr>`).join("") || `<tr><td colspan="8" class="note">Ninguna billetera tiene saldo todavía.</td></tr>`}</tbody></table></div>`);
}
function paRefEnlazar(V) {
  const q = id => V.querySelector("#" + id);   // por si la lista está dibujada en las dos pestañas
  if (q("pa_refrel")) q("pa_refrel").onclick = () => { PA_UI.ref = null; PA_UI.refErr = ""; paRefRepintar(); };
  const hecho = () => { PA_UI.ref = null; paRefRepintar(); };
  V.querySelectorAll(".pa-ret").forEach(b => b.onclick = async () => {
    const pagar = b.dataset.ac === "pagado";
    const motivo = pagar ? "" : prompt("¿Por qué se rechaza? (el saldo vuelve a su billetera)");
    if (!pagar && motivo === null) return;
    if (pagar && !confirm("¿Confirmas que ya le pagaste este retiro?")) return;
    b.disabled = true;
    try { await paRefApi({ action: "admin_retiro", id: b.dataset.id, accion: b.dataset.ac, motivo }); hecho(); } catch (e) { alert(e.message); b.disabled = false; }
  });
  V.querySelectorAll(".pa-ranul").forEach(b => b.onclick = async () => {
    if (!confirm("¿Anular este referido? Ya no se aplicará el descuento ni el premio.")) return;
    b.disabled = true;
    try { await paRefApi({ action: "admin_ref_asignar", nit: b.dataset.nit, anular: true }); hecho(); } catch (e) { alert(e.message); b.disabled = false; }
  });
  if (q("pa_rasig")) q("pa_rasig").onclick = async () => {
    const m = q("pa_rmsg"); m.className = "msg"; m.textContent = "Asignando…";
    try { await paRefApi({ action: "admin_ref_asignar", nit: q("pa_rnit").value, codigo: q("pa_rcod").value }); hecho(); }
    catch (e) { m.className = "msg err"; m.textContent = e.message; }
  };
  V.querySelectorAll(".pa-bajus").forEach(b => b.onclick = async () => {
    const tipo = prompt("Ajustar la billetera de " + b.dataset.nom + ".\nEscribe R para saldo de referidos o C para cashback:", "R");
    if (!tipo) return;
    const monto = prompt("Monto a sumar (usa negativo para restar, ej. -20):"); if (!monto) return;
    const motivo = prompt("Motivo del ajuste:"); if (!motivo) return;
    try { await paRefApi({ action: "admin_billetera_ajuste", nit: b.dataset.nit, tipo: /^c/i.test(tipo) ? "cash" : "ref", monto: Number(String(monto).replace(",", ".")), motivo }); hecho(); } catch (e) { alert(e.message); }
  });
}
function paCumpleHTML(conCumple, canEdit) {
  const mes = new Date(Date.now() - 4 * 3600e3).getUTCMonth() + 1, anio = new Date(Date.now() - 4 * 3600e3).getUTCFullYear();
  const nac = t => { const m = String(t || "").match(/(\d{1,2})\s*[\/.\-]\s*(\d{1,2})\s*[\/.\-]\s*(\d{4})/); return m ? { d: +m[1], m: +m[2], y: +m[3] } : null; };
  const REV = [["pendiente", "Por revisar"], ["ok", "Revisado ✓"], ["sospechoso", "⚠️ Sospechoso"]];
  const usaron = new Set(conCumple.filter(r => Number(r.cumpleAnio) === anio).map(r => fiNit(r.nit)));
  const delMes = bdLoaded ? BD.filter(c => bdIsActivo(c)).map(c => ({ c, n: nac(bdV(c, "nacimiento")) })).filter(x => x.n && x.n.m === mes).sort((a, b) => a.n.d - b.n.d) : null;
  return `<div class="formcard" style="max-width:none;margin:0 0 16px"><h3 style="margin:0 0 6px">🎂 Mes de cumpleaños sin cobro</h3>
    <p class="note" style="margin:0 0 10px">Plan Estándar y Premium: una vez al año por NIT y por documento. La IA lee la fecha de nacimiento del C.I. o la licencia, revisa que el nombre sea del titular y que coincida con la fecha guardada en la Base de Datos. Revisa la foto y márcala; si es <b>sospechoso</b>, cóbrale el precio normal.</p>
    ${conCumple.length ? `<div style="overflow:auto"><table style="font-size:13px"><thead><tr><th>Fecha</th><th>N° Rec</th><th>Cliente</th><th>Documento</th><th>Nació</th><th>Período</th><th style="text-align:right">Precio normal</th><th>Foto</th><th>Revisión</th></tr></thead><tbody>
      ${conCumple.map(r => `<tr><td class="mono">${escape(r.fecha || "")}</td><td class="mono">${escape(String(r.nroRecepcion || ""))}</td><td><b>${escape(r.clienteNombre || "")}</b>${fichaOjo(r.nit)}<div class="note" style="margin:0">NIT ${escape(String(r.nit || ""))}</div></td>
        <td style="font-size:12px">${escape(r.cumpleTipoDoc || "")} ${escape(r.cumpleDoc || "")}<div class="note" style="margin:0">${escape(r.cumpleNombreDoc || "")}</div></td><td class="mono">${escape(r.cumpleFechaNac || "")}</td><td>${escape(r.mesRecepcion || "")}</td>
        <td class="mono" style="text-align:right">${money(r.cumplePrecioNormal || 0)}</td><td>${r.cumpleFotoUrl ? `<a href="${escape(r.cumpleFotoUrl)}" target="_blank" rel="noopener">Ver foto</a>` : "—"}</td>
        <td><select class="pa-cumrev" data-id="${escape(r.id)}" ${canEdit ? "" : "disabled"}>${REV.map(([k, t]) => `<option value="${k}" ${(r.cumpleRevision || "pendiente") === k ? "selected" : ""}>${t}</option>`).join("")}</select>${r.cumpleRevisadoPor ? `<div class="note" style="margin:0">${escape(r.cumpleRevisadoPor)}</div>` : ""}</td></tr>`).join("")}
      </tbody></table></div>` : `<p class="note">Todavía nadie usó el beneficio.</p>`}
    <h4 style="margin:14px 0 6px">Cumplen años en ${escape(REC_MESES_CAP[mes - 1].toLowerCase())} (clientes activos con fecha de nacimiento en la Base de Datos)</h4>
    ${delMes === null ? `<button class="mini" id="pa_cumbd">Ver la lista (carga la Base de Datos)</button>` : delMes.length ? `<div style="overflow:auto"><table style="font-size:13px"><thead><tr><th>Día</th><th>Cliente</th><th>NIT</th><th>Celular</th><th>Beneficio ${anio}</th></tr></thead><tbody>
      ${delMes.map(x => `<tr><td class="mono">${x.n.d}</td><td><b>${escape(bdV(x.c, "nombre") || bdV(x.c, "razon"))}</b>${fichaOjo(bdV(x.c, "nit"))}</td><td class="mono">${escape(bdV(x.c, "nit"))}</td><td class="mono">${escape(bdV(x.c, "celular") || "")}</td><td>${usaron.has(fiNit(bdV(x.c, "nit"))) ? '<span class="badge ok">Ya lo usó</span>' : '<span class="note" style="margin:0">Disponible</span>'}</td></tr>`).join("")}
      </tbody></table></div>` : `<p class="note">Ningún cliente activo con fecha de nacimiento en ${escape(REC_MESES_CAP[mes - 1].toLowerCase())}. La fecha se va llenando sola cuando los clientes suben su C.I. o licencia.</p>`}
  </div>`;
}
function paintPasarela() {
  const admin = isAdmin(), canEdit = canEditClientes();
  const todos = RC.docs || [];
  const pas = todos.filter(r => (r.origen === "pasarela" || r.pasarela) && fijoOk(r.nit));
  const revision = pas.filter(r => r.pasarela && r.pasarela.estado === "revision").sort((a, b) => (b.fechaISO || "").localeCompare(a.fechaISO || ""));
  const hoy = djHoy();
  const fechaLocal = iso => { const d = new Date(iso); return isNaN(d) ? "" : d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const deHoy = pas.filter(r => fechaLocal(r.fechaISO) === hoy || r.fechaPago === hoy);
  const c = PA_UI.cfg;
  const conteo = eeffConteoLocal(c.eeffGestion);
  const usadosEeff = conteo.total;
  const link = location.origin + location.pathname.replace(/[^/]*$/, "") + "pagos.html";
  const conPremio = todos.filter(r => r.premios && r.premios.length).sort((a, b) => (b.fechaISO || "").localeCompare(a.fechaISO || ""));
  const conCumple = todos.filter(r => r.cumple).sort((a, b) => (b.fechaISO || "").localeCompare(a.fechaISO || ""));
  const tabs = [["revision", `Pagos en revisión (${revision.length})`], ["ultimos", "Últimos pagos"], ["config", "Precios y cupos"], ["balances", "Balances y beneficios"], ["premios", `Premios (${conPremio.filter(r => !r.premiosEntregado).length} por entregar${conCumple.filter(r => (r.cumpleRevision || "pendiente") === "pendiente").length ? " · 🎂 " + conCumple.filter(r => (r.cumpleRevision || "pendiente") === "pendiente").length : ""})`], ["nocli", `No clientes (${(PA_UI.noCli || []).length})`], ["qr", "QR de pago"]];
  let body = "";
  if (PA_UI.tab === "revision") {
    body = `<p class="note" style="margin:0 0 10px">La IA no pudo confirmar estos comprobantes. Revisa la imagen y apruébalos (pasan a la lista que corresponde y se envía el correo) o recházalos.</p>
      <div style="overflow:auto"><table style="font-size:13px"><thead><tr><th>Fecha</th><th>Cliente</th><th>Servicio</th><th style="text-align:right">Esperado</th><th style="text-align:right">Leído</th><th>Motivo</th><th></th></tr></thead><tbody>
      ${revision.map(r => `<tr><td class="mono">${escape(r.fecha || "")}<div class="note" style="margin:0">N° ${escape(String(r.nroRecepcion || ""))}</div></td>
        <td><b>${escape(r.clienteNombre || "—")}</b>${fichaOjo(r.nit)}<div class="note" style="margin:0">NIT ${escape(String(r.nit || ""))}</div>${r.aperturaNit ? `<div class="note" style="margin:0">NIT abierto: <b>${escape(String(r.aperturaNit).slice(0, 10))}</b></div>` : ""}${r.balanceNombre ? `<div class="note" style="margin:0">${escape(r.balanceNombre)}</div>` : ""}</td>
        <td style="font-size:12px">${escape(r.detalleServicio || r.servicio || "")}<div class="note" style="margin:0">${escape(r.mesRecepcion || "")}</div></td>
        <td class="mono" style="text-align:right">${money(r.pasarela.montoEsperado)}</td><td class="mono" style="text-align:right">${money(r.pasarela.montoLeido)}</td>
        <td style="color:var(--warn);font-weight:600;font-size:12px">${escape((r.pasarela.motivos || []).join(", "))}</td>
        <td style="white-space:nowrap">${r.compUrl ? `<a class="mini" href="${escape(r.compUrl)}" target="_blank" rel="noopener">Ver comprobante</a> ` : ""}${canEdit ? `<button class="mini" data-aprobar="${r.id}" style="background:#2E7D5B;color:#fff;border-color:#2E7D5B">Aprobar</button> <button class="mini" data-rechazar="${r.id}">Rechazar</button>` : ""}</td></tr>`).join("") || `<tr><td colspan="7" class="note">No hay pagos en revisión. 🎉</td></tr>`}
      </tbody></table></div>`;
  } else if (PA_UI.tab === "ultimos") {
    const ult = pas.slice().sort((a, b) => (b.fechaISO || "").localeCompare(a.fechaISO || "")).slice(0, 60);
    const est = r => { const e = (r.pasarela && r.pasarela.estado) || "aprobado"; return e === "aprobado" ? `<span class="badge ok">Aprobado</span>` : e === "revision" ? `<span class="badge off" style="color:var(--warn)">En revisión</span>` : `<span class="badge danger">Rechazado</span>`; };
    body = `<div style="overflow:auto"><table style="font-size:13px"><thead><tr><th>Fecha</th><th>N° Rec</th><th>Cliente</th><th>Servicio</th><th style="text-align:right">Importe</th><th>Estado</th><th></th></tr></thead><tbody>
      ${ult.map(r => `<tr><td class="mono">${escape((r.fecha || "") + " " + (r.hora || ""))}</td><td class="mono">${escape(String(r.nroRecepcion || ""))}</td><td><b>${escape(r.clienteNombre || "")}</b>${fichaOjo(r.nit)}</td><td style="font-size:12px">${escape(r.detalleServicio || "")} · ${escape(r.mesRecepcion || "")}</td><td class="mono" style="text-align:right">${money(r.importe)}</td><td>${est(r)}</td><td>${r.compUrl ? `<a href="${escape(r.compUrl)}" target="_blank" rel="noopener">Comprobante</a>` : ""}</td></tr>`).join("") || `<tr><td colspan="7" class="note">Todavía no hay pagos por la pasarela.</td></tr>`}
      </tbody></table></div>`;
  } else if (PA_UI.tab === "config") {
    const dis = admin ? "" : "disabled";
    const n = (id, v, lbl) => `<div class="field"><label>${lbl}</label><input id="${id}" type="number" min="0" step="1" value="${escape(String(v))}" ${dis}></div>`;
    let acum = 0;
    body = `${admin ? "" : `<p class="note">Solo un administrador puede cambiar precios y cupos.</p>`}
      <div style="display:grid;grid-template-columns:minmax(0,1fr);gap:16px">
      <div class="formcard" style="max-width:none;margin:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:4px 28px;align-items:start"><div><h3 style="margin:0 0 10px">Declaración mensual</h3>
        <div class="grid2">${n("pa_sin", c.precios.sinMov, "Básico · sin movimiento (Bs)")}${n("pa_prem", c.precios.premium, "Premium · 101 a 200 facturas (Bs)")}</div>
        <div class="grid2">${n("pa_en", c.precios.enFecha, "Estándar en fecha (Bs)")}${n("pa_fuera", c.precios.fueraFecha, "Estándar recepción tardía (Bs)")}</div>
        <div class="grid2">${n("pa_d1", c.diaDesde, "Recepción en fecha desde el día")}${n("pa_cierre", c.diaCierre, "Recepción tardía hasta el día")}</div>
        <p class="note" style="margin:0">Del día ${escape(String(c.diaDesde))} a fin de mes se recibe el mes actual a precio normal; del 1 al ${escape(String(c.diaCierre))} el mes anterior con recepción tardía; en los demás días la recepción está cerrada. Los meses atrasados pagan la tarifa del momento. El plan Estándar es solo para repartidores; las demás unipersonales pagan Premium.</p>
        </div><div><h3 style="margin:0 0 10px">Suscripción de facturación</h3>
        <div class="grid2">${n("pa_fact", c.precios.fact, "Precio mensual (Bs)")}</div>
        </div><div><h3 style="margin:0 0 10px">Cuenta que recibe los pagos</h3>
        <div class="field"><label>Palabras que deben aparecer en el comprobante (separadas por coma)</label><input id="pa_dest" value="${escape((c.destinoClaves || []).join(", "))}" placeholder="Ej. CONTAX, 4417" ${dis}></div>
        <div class="grid2"><div class="field"><label>N° de cuenta</label><input id="pa_dcta" inputmode="numeric" value="${escape(c.destinoCuenta || "")}" placeholder="Ej. 4012345678" ${dis}></div>
        <div class="field"><label>Banco</label><input id="pa_dbanco" value="${escape(c.destinoBanco || "")}" placeholder="Ej. BNB, Banco Unión" ${dis}></div></div>
        <p class="note" style="margin:0">Se revisa el nombre del titular, el N° de cuenta (completo o los últimos 4 dígitos, aunque el banco los oculte con asteriscos) y el banco. Si el comprobante muestra otra cuenta u otro titular, el pago queda en revisión.</p>
        <label style="display:flex;gap:8px;align-items:center;margin-top:14px;font-weight:600"><input type="checkbox" id="pa_activo" ${c.activo ? "checked" : ""} ${dis} style="width:auto"> Pasarela activa (los clientes pueden pagar)</label>
        </div>
      </div>
      <div class="formcard" style="max-width:none;margin:0;min-width:0"><h3 style="margin:0 0 10px">Balances · fases</h3>
        <div class="grid2">${n("pa_gest", c.eeffGestion, "Gestión")}${n("pa_eeffo", c.precios.eeffOtros, "Otros rubros (Bs, sin fases)")}</div>
        <p class="note" style="margin:0 0 10px">Balances de esa gestión ya recepcionados: <b>${usadosEeff}</b>. Cada balance cuenta en la fase que tiene su mismo precio. Se habilita la primera fase que tenga cupos libres.</p>
        ${eeffFasesHTML(PA_UI.cupos, eeffRecsPorPrecio(c.eeffGestion), PA_UI.reservas || {}, { editable: true, conMontos: true, dis, sc: c.sinContador })}
        ${`            <p class="note" style="margin:6px 0 0"><b>¿Aumentar cupos de una fase agotada?</b> Sube el número de cupos y guarda: la fase se vuelve a abrir y pasa a ser la habilitada (porque es la primera con cupos libres) hasta que se llene de nuevo. Lo vendido en las otras fases no cambia.</p>`}
        ${admin ? `<button class="mini" id="pa_addcupo" style="margin-top:8px">+ Agregar fase</button>` : ""}
      </div></div>
      ${admin ? `<div style="margin-top:14px"><button class="btn" id="pa_save">Guardar configuración</button> <span class="msg" id="pa_msg"></span></div>` : ""}`;
  } else if (PA_UI.tab === "balances") {
    const dis = admin ? "" : "disabled";
    const ben = Object.assign({}, PAS_BEN_DEF, c.beneficios || {});
    const lz = String(c.lanzamiento || "2026-10-26T10:30:00-04:00");
    const lzLocal = lz.slice(0, 16);
    const ta = (id, l) => `<textarea id="${id}" rows="5" style="width:100%;font-size:13px" ${dis}>${escape((l || []).join("\n"))}</textarea>`;
    body = `${admin ? "" : `<p class="note">Solo un administrador puede cambiar esto.</p>`}
      <div class="formcard" style="max-width:none;margin:0 0 16px"><h3 style="margin:0 0 6px">Lanzamiento de la pasarela</h3>
        <p class="note" style="margin:0 0 8px">Antes de esta fecha y hora (Bolivia), los clientes ven una cuenta regresiva. Tú puedes probarla igual con <span class="mono">pagos.html?vista=previa</span>. Deja vacío para no mostrar cuenta regresiva.</p>
        <input id="pa_lanz" type="datetime-local" value="${escape(lzLocal)}" ${dis}>
        <div class="field" style="margin-top:10px;max-width:320px"><label>Contar balances para las fases desde</label><input id="pa_desde" type="date" value="${escape(eeffDesdeDe(c))}" ${dis}>
        <div class="note" style="margin-top:3px">Los balances recepcionados antes de esta fecha (pruebas o de otra campaña) no ocupan cupos.</div></div></div>
      <div class="formcard" style="max-width:none;margin:0 0 16px"><h3 style="margin:0 0 6px">Balances (estados financieros)</h3>
        <p class="note" style="margin:0 0 10px">Nombre que ve el cliente y qué incluye cada balance (una línea por punto). "NIT desde" limita el balance a clientes con NIT abierto desde esa fecha (déjalo vacío para todos).</p>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px">
        ${PA_UI.cupos.map((x, i) => { const inf = balInfo(PA_UI.cupos, i); return `<div style="border:1px solid var(--line);border-radius:10px;padding:10px">
          <div class="note" style="margin:0 0 4px">Fase ${i + 1} · Bs ${escape(String(x.precio))} · ${escape(String(x.capacidad))} cupos</div>
          <div class="field"><label>Nombre</label><input class="pa-bn" data-i="${i}" value="${escape(inf.nombre)}" ${dis}></div>
          <div class="field"><label>NIT desde (opcional)</label><input class="pa-bd" data-i="${i}" type="date" value="${escape(inf.nitDesde || "")}" ${dis}></div>
          <div class="field"><label>Qué incluye</label><textarea class="pa-bi" data-i="${i}" rows="4" style="width:100%;font-size:13px" ${dis}>${escape(inf.incluye.join("\n"))}</textarea></div></div>`; }).join("")}
        </div></div>
      ${(() => { const sc = Object.assign({}, PAS_SC_DEF, c.sinContador || {}); if (/^\s*balance\s+sin\s+contador\s*$/i.test(sc.nombre || "")) sc.nombre = PAS_SC_DEF.nombre; const hl = String(sc.hasta || "").slice(0, 16); return `<div class="formcard" style="max-width:none;margin:0 0 16px"><h3 style="margin:0 0 6px">Balance Independiente (no clientes e inactivos)</h3>
        <p class="note" style="margin:0 0 10px">Cuando alguien escribe un NIT que no está en la Base de Datos (o es cliente inactivo), la pasarela le ofrece el Balance Independiente: precio fijo, sin cupos, solo hasta la fecha límite. Se le pide nombre, C.I., celular y correo. La recepción llega marcada como <b>NO CLIENTE</b> para que lo registres en la Base de Datos.</p>
        <label style="display:flex;gap:8px;align-items:center;margin:0 0 10px;font-weight:600"><input type="checkbox" id="pa_sc_on" ${sc.activo !== false ? "checked" : ""} ${dis} style="width:auto"> Balance Independiente activo</label>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:4px 14px">
          <div class="field"><label>Nombre</label><input id="pa_sc_nom" value="${escape(sc.nombre || "")}" ${dis}></div>
          <div class="field"><label>Precio fijo (Bs)</label><input id="pa_sc_pr" type="number" min="0" step="1" value="${escape(String(sc.precio || ""))}" ${dis}></div>
          <div class="field"><label>Se puede pagar hasta (hora Bolivia)</label><input id="pa_sc_hasta" type="datetime-local" value="${escape(hl)}" ${dis}></div></div>
        <div class="field"><label>Qué incluye (vacío = lo mismo que el Balance Esencial)</label><textarea id="pa_sc_inc" rows="4" style="width:100%;font-size:13px" ${dis}>${escape((sc.incluye || []).join("\n"))}</textarea></div></div>`; })()}
      <div class="formcard" style="max-width:none;margin:0 0 16px"><h3 style="margin:0 0 6px">Beneficios de los planes</h3>
        <p class="note" style="margin:0 0 10px">Se muestran dentro de cada plan en la pasarela. Una línea por beneficio.</p>
        <div class="grid2" style="gap:12px">
          <div class="field"><label>Plan Básico (declaración sin movimiento)</label>${ta("pa_ben_basico", ben.basico)}</div>
          <div class="field"><label>Plan Estándar</label>${ta("pa_ben_estandar", ben.estandar)}</div>
          <div class="field"><label>Plan Premium</label>${ta("pa_ben_premium", ben.premium)}</div>
          <div class="field"><label>Suscripción Facturación</label>${ta("pa_ben_fact", ben.fact)}</div>
        </div></div>
      ${admin ? `<button class="btn" id="pa_save_bal">Guardar balances y beneficios</button> <span class="msg" id="pa_msg_bal"></span>` : ""}`;
  } else if (PA_UI.tab === "nocli") {
    const L = PA_UI.noCli || [];
    const est = x => x.estado === "pagado" ? `<span class="badge ok">Pagó</span>` : x.estado === "pago_en_revision" ? `<span class="badge off" style="color:var(--warn)">Pago en revisión</span>` : `<span class="badge off">Registrado, sin pagar</span>`;
    const fch = iso => { const d = new Date(iso); return isNaN(d) ? "" : d.toLocaleString("es-BO", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }); };
    const wa = x => { const n = String(x.celular || "").replace(/\D/g, ""); return n ? "https://wa.me/" + (n.length === 8 ? "591" + n : n) : ""; };
    body = `<p class="note" style="margin:0 0 10px">Personas que <b>no son clientes activos</b> (no clientes y clientes inactivos) y se registraron en la pasarela para el Balance Independiente. Están aparte de la Base de Datos de clientes. Los que se registraron y no pagaron son buenos para llamar.</p>
      ${PA_UI.noCliErr ? `<div class="formcard" style="max-width:none;border-color:var(--warn)"><b style="color:var(--warn)">No se pudo leer la lista (${escape(PA_UI.noCliErr)}).</b> <span class="note">Falta publicar las reglas de Firestore con la colección "noclientes".</span></div>` : ""}
      <div class="kpis"><div class="kpi"><div class="n">${L.length}</div><div class="l">Registrados</div></div><div class="kpi"><div class="n" style="color:var(--ok,#2E7D5B)">${L.filter(x => x.estado === "pagado").length}</div><div class="l">Pagaron</div></div><div class="kpi"><div class="n" style="color:var(--warn)">${L.filter(x => !x.estado || x.estado === "registrado").length}</div><div class="l">Sin pagar</div></div></div>
      <div style="overflow:auto"><table style="font-size:13px"><thead><tr><th>Registro</th><th>Nombre</th><th>NIT</th><th>C.I.</th><th>Celular</th><th>Correo</th><th>Foto NIT</th><th>NIT abierto</th><th>EEFF 2025</th><th>Fact. manuales</th><th>Usuario SIN</th><th>Contraseña SIN</th><th>Estado</th><th>N° Rec</th></tr></thead><tbody>
      ${L.map(x => `<tr><td class="mono">${escape(fch(x.registradoISO))}</td><td><b>${escape(x.nombre || "")}</b>${x.clienteInactivo ? `<div class="note" style="margin:0;color:var(--warn)">Cliente inactivo${x.codigoId ? " · ID " + escape(String(x.codigoId)) : ""}</div>` : ""}</td><td class="mono">${escape(x.nit || x.id)}</td><td class="mono">${escape(x.ci || "")}</td>
        <td class="mono">${wa(x) ? `<a href="${escape(wa(x))}" target="_blank" rel="noopener">${escape(x.celular)}</a>` : escape(x.celular || "")}</td><td>${escape(x.correo || "")}</td>
        <td>${x.nitFotoUrl ? `<a class="mini" href="${escape(x.nitFotoUrl)}" target="_blank" rel="noopener">Ver</a>` : "—"}</td>
        <td>${x.aperturaAntes2026 ? "Antes de 2026" : x.aperturaAntes2026 === false ? "En 2026" : "—"}</td>
        <td>${x.eeffAnteriorUrl ? `<a class="mini" href="${escape(x.eeffAnteriorUrl)}" target="_blank" rel="noopener">Ver</a>` : x.eeffAnteriorPendiente ? `<span style="color:var(--warn);font-weight:600">Pendiente (WhatsApp)</span>` : x.aperturaAntes2026 ? "—" : "No aplica"}</td>
        <td>${x.facturasManuales ? `<b style="color:var(--warn)">Sí</b>` : x.facturasManuales === false ? "No" : "—"}</td>
        <td class="mono">${escape(x.sinUsuario || "")}</td>
        <td class="mono">${x.sinClave ? (canEdit ? `<span class="nc-pw" data-pw="${escape(x.sinClave)}" style="cursor:pointer" title="Clic para ver">••••••</span>` : "••••••") : "—"}</td>
        <td>${est(x)}</td><td class="mono">${escape(String(x.nroRecepcion || ""))}</td></tr>`).join("") || `<tr><td colspan="14" class="note">Todavía no hay registros.</td></tr>`}
      </tbody></table></div>`;
  } else if (PA_UI.tab === "premios") {
    const dis = admin ? "" : "disabled";
    // Si lo guardado son los premios de ejemplo anteriores (p1 a p6), se proponen los nuevos (Pro y Total)
    const premViejos = c.premios && c.premios.length && c.premios.every(p => /^p[1-6]$/.test(p.id));
    PA_UI.premios = PA_UI.premios || JSON.parse(JSON.stringify(c.premios && c.premios.length && !premViejos ? c.premios : PAS_PREM_DEF));
    const nFases = PA_UI.cupos.length;
    const opt = (v, l, sel) => `<option value="${v}" ${String(sel) === String(v) ? "selected" : ""}>${l}</option>`;
    body = paRefHTML(admin) + paCumpleHTML(conCumple, canEdit) + `<div class="formcard" style="max-width:none;margin:0 0 16px"><h3 style="margin:0 0 6px">Ganadores</h3>
        <p class="note" style="margin:0 0 10px">Clientes que ganaron un premio al pagar por la pasarela. Marca "Entregado" cuando les hagas la devolución o les des el beneficio.</p>
        ${conPremio.length ? `<div style="overflow:auto"><table style="font-size:13px"><thead><tr><th>Fecha</th><th>N° Rec</th><th>Cliente</th><th>Celular</th><th>Servicio</th><th style="text-align:right">Pagó</th><th>Premio</th><th>Entregado</th></tr></thead><tbody>
          ${conPremio.map(r => `<tr><td class="mono">${escape(r.fecha || "")}</td><td class="mono">${escape(String(r.nroRecepcion || ""))}</td><td><b>${escape(r.clienteNombre || "")}</b>${fichaOjo(r.nit)}<div class="note" style="margin:0">NIT ${escape(String(r.nit || ""))}</div></td><td class="mono">${escape(r.clienteCelular || "")}</td>
            <td style="font-size:12px">${escape(r.balanceNombre || r.detalleServicio || r.servicio || "")}</td><td class="mono" style="text-align:right">${money(r.importe)}</td>
            <td>${r.premios.map(p => `<div><span class="badge ${p.tipo === "azar" ? "ok" : ""}">${p.tipo === "azar" ? "Azar" : "Fijo"}</span> <b>${escape(p.nombre)}</b></div>`).join("")}</td>
            <td><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" class="pa-ent" data-id="${escape(r.id)}" ${r.premiosEntregado ? "checked" : ""} ${canEdit ? "" : "disabled"} style="width:auto">${r.premiosEntregado ? `<span class="note" style="margin:0">${escape(r.premiosEntregadoPor || "")}</span>` : ""}</label></td></tr>`).join("")}
          </tbody></table></div>` : `<p class="note">Todavía no hay ganadores.</p>`}</div>
      <div class="formcard" style="max-width:none;margin:0"><h3 style="margin:0 0 6px">Premios configurados</h3>
        <p class="note" style="margin:0 0 10px"><b>Fijo:</b> lo reciben todos los que pagan ese servicio o balance. <b>Al azar:</b> se sortean de antemano los ganadores entre los próximos pagos (ej. 1 ganador entre 30 pagos); nadie sabe cuál pago gana, ni el equipo. Al completar los pagos se sortea otra ronda.</p>
        <div style="overflow:auto"><table style="font-size:13px"><thead><tr><th>Activo</th><th>Premio</th><th>Descripción</th><th>Servicio</th><th>Balance / plan</th><th>Tipo</th><th>Ganadores</th><th>Entre pagos</th><th></th></tr></thead><tbody>
        ${PA_UI.premios.map((p, i) => `<tr>
          <td><input type="checkbox" class="pm" data-i="${i}" data-k="activo" ${p.activo === false ? "" : "checked"} ${dis} style="width:auto"></td>
          <td><input class="pm" data-i="${i}" data-k="nombre" value="${escape(p.nombre || "")}" style="min-width:180px" ${dis}></td>
          <td><input class="pm" data-i="${i}" data-k="descripcion" value="${escape(p.descripcion || "")}" style="min-width:200px" ${dis}></td>
          <td><select class="pm" data-i="${i}" data-k="servicio" ${dis}>${opt("eeff", "Balances", p.servicio)}${opt("decl", "Declaraciones", p.servicio)}${opt("fact", "Facturación", p.servicio)}${opt("todos", "Todos", p.servicio)}</select></td>
          <td>${p.servicio === "eeff" ? `<select class="pm" data-i="${i}" data-k="fase" ${dis}>${opt(0, "Todos los balances", p.fase || 0)}${PA_UI.cupos.map((x, k) => opt(k + 1, escape(balInfo(PA_UI.cupos, k).nombre), p.fase)).join("")}</select>`
                : p.servicio === "decl" ? `<select class="pm" data-i="${i}" data-k="plan" ${dis}>${opt("", "Todos los planes", p.plan || "")}${opt("basico", "Básico", p.plan)}${opt("estandar", "Estándar", p.plan)}${opt("premium", "Premium", p.plan)}</select>` : "—"}</td>
          <td><select class="pm" data-i="${i}" data-k="tipo" ${dis}>${opt("fijo", "Fijo", p.tipo)}${opt("azar", "Al azar", p.tipo)}</select></td>
          <td>${p.tipo === "azar" ? `<input class="pm" data-i="${i}" data-k="ganadores" type="number" min="1" value="${escape(String(p.ganadores || 1))}" style="width:60px" ${dis}>` : "Todos"}</td>
          <td>${p.tipo === "azar" ? `<input class="pm" data-i="${i}" data-k="entre" type="number" min="1" value="${escape(String(p.entre || 30))}" style="width:70px" ${dis}>` : "—"}</td>
          <td>${admin ? `<button class="mini pm-del" data-i="${i}">Quitar</button>` : ""}</td></tr>`).join("")}
        </tbody></table></div>
        ${admin ? `<button class="mini" id="pm_add" style="margin-top:8px">+ Agregar premio</button>
        <div style="margin-top:12px"><button class="btn" id="pm_save">Guardar premios</button> <span class="msg" id="pm_msg"></span></div>` : ""}</div>`;
  } else {
    const ms = paMontos();
    body = `<div class="formcard" style="max-width:none;margin:0 0 14px"><h3 style="margin:0 0 6px">¿Qué QR ve el cliente?</h3>
        <p class="note" style="margin:0">Cada precio normal usa <b>su propio QR</b> (abajo). Los montos con descuento o fuera de lo normal (referido 50 %, pago con saldo de billetera o cashback, varios meses juntos) usan el <b>QR sin importe</b> y el cliente escribe el monto exacto.</p></div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:14px">
      ${(() => { const img = (PA_UI.qr || {}).libre; return `<div class="formcard" style="max-width:none;margin:0;display:flex;flex-direction:column;gap:8px;align-items:center;text-align:center;border-color:var(--accent)">
        <div style="font-family:Akshar,sans-serif;font-size:22px;font-weight:700">QR sin importe</div><div class="note" style="margin:0;min-height:32px">Para montos con descuento (referidos, billetera, cashback) o varios meses juntos.</div>
        ${img ? `<img src="${img}" alt="QR sin importe" style="width:150px;height:150px;object-fit:contain;border:1px solid var(--line);border-radius:10px;background:#fff">` : `<div style="width:150px;height:150px;border:2px dashed var(--line);border-radius:10px;display:flex;align-items:center;justify-content:center;color:var(--warn);font-weight:700;font-size:13px">Falta QR</div>`}
        ${admin ? `<label class="mini" style="cursor:pointer">${img ? "Cambiar QR" : "Subir QR"}<input type="file" accept="image/*" data-qr="libre" style="display:none"></label>` : ""}</div>`; })()}
      </div>
      <h4 style="margin:16px 0 8px">QR por importe</h4><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:14px">
      ${ms.map(x => { const img = (PA_UI.qr || {})["m" + x.m]; return `<div class="formcard" style="max-width:none;margin:0;display:flex;flex-direction:column;gap:8px;align-items:center;text-align:center">
        <div style="font-family:Akshar,sans-serif;font-size:26px;font-weight:700">Bs ${x.m}</div><div class="note" style="margin:0;min-height:32px">${escape(x.uso)}</div>
        ${img ? `<img src="${img}" alt="QR Bs ${x.m}" style="width:150px;height:150px;object-fit:contain;border:1px solid var(--line);border-radius:10px;background:#fff">` : `<div style="width:150px;height:150px;border:2px dashed var(--line);border-radius:10px;display:flex;align-items:center;justify-content:center;color:var(--warn);font-weight:700;font-size:13px">Falta QR</div>`}
        ${admin ? `<label class="mini" style="cursor:pointer">${img ? "Cambiar QR" : "Subir QR"}<input type="file" accept="image/*" data-qr="${x.m}" style="display:none"></label>` : ""}</div>`; }).join("")}
      </div>
      <div class="msg" id="pa_qrmsg"></div>`;
  }
  // v168 · Avisa si falta el QR de un precio normal o el QR sin importe (los montos con descuento no necesitan QR propio)
  const faltanQR = PA_UI.qr ? paMontos().filter(x => !PA_UI.qr["m" + x.m]).length + (PA_UI.qr.libre ? 0 : 1) : 0;
  el("v-pasarela").innerHTML = `<h1>Pasarela de pagos</h1>
    <div class="formcard" style="max-width:none;display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:14px">
      <div style="flex:1;min-width:240px"><div class="note" style="margin:0">Link para tus clientes</div><b class="mono" style="font-size:15px">${escape(link)}</b>
        <div class="note" style="margin:2px 0 0">Tip: con <span class="mono">?nit=NUMERO</span> al final, el NIT ya viene escrito.</div></div>
      <button class="mini" id="pa_copy">Copiar link</button><a class="mini" href="${escape(link)}" target="_blank" rel="noopener">Abrir como cliente</a>
      ${c.activo ? `<span class="badge ok">Activa</span>` : `<span class="badge danger">Pausada</span>`}
    </div>
    ${faltanQR ? `<div class="formcard" style="max-width:none;border-color:var(--warn);margin-bottom:14px"><b style="color:var(--warn)">Faltan ${faltanQR} QR.</b> <span class="note">Súbelos en la pestaña "QR de pago" para que los clientes puedan pagar esos montos.</span></div>` : ""}
    <div class="kpis"><div class="kpi"><div class="n">${deHoy.length}</div><div class="l">Pagos por la pasarela hoy</div></div>
      <div class="kpi"><div class="n">${deHoy.filter(r => (r.pasarela || {}).estado === "aprobado").length}</div><div class="l">Recepcionados solos hoy</div></div>
      <div class="kpi"><div class="n" style="color:var(--warn)">${revision.length}</div><div class="l">En revisión</div></div>
      ${(() => { const L = todos.filter(r => recValida(r) && (r.sinContador === true || r.clienteExterno === true || /\((NO CLIENTE|CLIENTE INACTIVO)\)/i.test(String(r.detalleServicio || "")))); const nm = (Object.assign({}, PAS_SC_DEF, c.sinContador || {}).nombre || "").replace(/^\s*balance\s+sin\s+contador\s*$/i, PAS_SC_DEF.nombre);
        return `<div class="kpi" style="cursor:pointer" id="pa_kind" title="Ver la lista en Precios y cupos"><div class="n">${L.length}</div><div class="l">${escape(nm)} pagados · ${money(L.reduce((a, r) => a + (Number(r.importe) || 0), 0))}</div></div>`; })()}</div>
    <div class="subtabs" id="patabs">${tabs.map(([k, l]) => `<button class="subtab ${PA_UI.tab === k ? "on" : ""}" data-tab="${k}">${l}</button>`).join("")}</div>${body}`;
  const V = el("v-pasarela");
  V.querySelectorAll("#patabs .subtab").forEach(b => b.onclick = () => { PA_UI.tab = b.dataset.tab; paintPasarela(); });
  el("pa_copy").onclick = () => { try { navigator.clipboard.writeText(link); el("pa_copy").textContent = "✓ Copiado"; } catch (e) {} };
  V.querySelectorAll("[data-aprobar]").forEach(b => b.onclick = () => paResolver(b.dataset.aprobar, true));
  if (el("pa_kind")) el("pa_kind").onclick = () => { PA_UI.tab = "config"; paintPasarela(); setTimeout(() => { const b = el("v-pasarela").querySelector('.ef-ver[data-fase="ind"]'); if (b && !b.disabled) { b.click(); b.scrollIntoView({ block: "center" }); } }, 50); };
  V.querySelectorAll(".nc-pw").forEach(sp => sp.onclick = () => { sp.textContent = sp.textContent === "••••••" ? sp.dataset.pw : "••••••"; });
  V.querySelectorAll("[data-rechazar]").forEach(b => b.onclick = () => paResolver(b.dataset.rechazar, false));
  // Balances y beneficios
  if (el("pa_save_bal")) el("pa_save_bal").onclick = async () => {
    const m = el("pa_msg_bal"); m.className = "msg"; m.textContent = "Guardando…";
    const lineas = t => String(t || "").split("\n").map(x => x.trim()).filter(Boolean);
    V.querySelectorAll(".pa-bn").forEach(i => { PA_UI.cupos[+i.dataset.i].nombre = i.value.trim(); });
    V.querySelectorAll(".pa-bd").forEach(i => { PA_UI.cupos[+i.dataset.i].nitDesde = i.value || ""; });
    V.querySelectorAll(".pa-bi").forEach(i => { PA_UI.cupos[+i.dataset.i].incluye = lineas(i.value); });
    const lz = el("pa_lanz").value ? el("pa_lanz").value + ":00-04:00" : "";
    const contarDesde = el("pa_desde").value || "";
    const beneficios = { basico: lineas(el("pa_ben_basico").value), estandar: lineas(el("pa_ben_estandar").value), premium: lineas(el("pa_ben_premium").value), fact: lineas(el("pa_ben_fact").value) };
    const sinContador = { activo: el("pa_sc_on").checked, nombre: el("pa_sc_nom").value.trim() || PAS_SC_DEF.nombre, precio: Number(el("pa_sc_pr").value) || 0,
      hasta: el("pa_sc_hasta").value ? el("pa_sc_hasta").value + ":59-04:00" : "", incluye: lineas(el("pa_sc_inc").value) };
    try {
      await setDoc(doc(db, "config", "app"), { pasarela: { cupos: PA_UI.cupos, beneficios, lanzamiento: lz, contarDesde, sinContador }, updatedAt: serverTimestamp() }, { merge: true });
      Object.assign(PA_UI.cfg, { cupos: PA_UI.cupos, beneficios, lanzamiento: lz, contarDesde, sinContador });
      EEFF_DESDE = eeffDesdeDe(PA_UI.cfg);
      try { await eeffSincronizarConteo(PA_UI.cfg.eeffGestion, true); } catch (e) {}
      paintPasarela(); const m2 = el("pa_msg_bal"); if (m2) { m2.className = "msg ok"; m2.textContent = "Guardado. Los clientes ya lo ven en la pasarela."; }
    } catch (e) { m.className = "msg err"; m.textContent = "No se pudo guardar: " + (e.code || e.message); }
  };
  // Premios
  V.querySelectorAll(".pm").forEach(i => i.onchange = () => {
    const p = PA_UI.premios[+i.dataset.i], k = i.dataset.k;
    p[k] = i.type === "checkbox" ? i.checked : (i.type === "number" || k === "fase") ? Number(i.value) || 0 : i.value;
    if (k === "servicio" || k === "tipo") paintPasarela();
  });
  V.querySelectorAll(".pm-del").forEach(b => b.onclick = () => { PA_UI.premios.splice(+b.dataset.i, 1); paintPasarela(); });
  if (el("pm_add")) el("pm_add").onclick = () => { PA_UI.premios.push({ id: "p" + Date.now().toString(36), nombre: "Nuevo premio", descripcion: "", servicio: "eeff", fase: 0, tipo: "fijo", ganadores: 1, entre: 30 }); paintPasarela(); };
  if (el("pm_save")) el("pm_save").onclick = async () => {
    const m = el("pm_msg"); m.className = "msg"; m.textContent = "Guardando…";
    try {
      await setDoc(doc(db, "config", "app"), { pasarela: { premios: PA_UI.premios }, updatedAt: serverTimestamp() }, { merge: true });
      PA_UI.cfg.premios = JSON.parse(JSON.stringify(PA_UI.premios));
      m.className = "msg ok"; m.textContent = "Guardado.";
    } catch (e) { m.className = "msg err"; m.textContent = "No se pudo guardar: " + (e.code || e.message); }
  };
  paRefEnlazar(V);
  V.querySelectorAll(".pa-cumrev").forEach(c => c.onchange = async () => {
    const quien = (ME && (ME.name || ME.email)) || "";
    const datos = { cumpleRevision: c.value, cumpleRevisadoPor: quien, cumpleRevisadoAt: Date.now(), _upd: Date.now() };
    try { await setDoc(doc(db, "recepciones", c.dataset.id), datos, { merge: true }); rcPoner(c.dataset.id, datos); paintPasarela(); }
    catch (e) { alert("No se pudo guardar: " + (e.code || e.message)); }
  });
  if (el("pa_cumbd")) el("pa_cumbd").onclick = () => { el("pa_cumbd").disabled = true; bdEnsureLoaded(() => paintPasarela()); };
  V.querySelectorAll(".pa-ent").forEach(c => c.onchange = async () => {
    const quien = (ME && (ME.name || ME.email)) || "";
    const datos = { premiosEntregado: c.checked, premiosEntregadoPor: c.checked ? quien : "", premiosEntregadoAt: c.checked ? Date.now() : 0, _upd: Date.now() };
    try { await setDoc(doc(db, "recepciones", c.dataset.id), datos, { merge: true }); rcPoner(c.dataset.id, datos); paintPasarela(); }
    catch (e) { alert("No se pudo guardar: " + (e.code || e.message)); c.checked = !c.checked; }
  });
  V.querySelectorAll(".pa-cp").forEach(i => i.onchange = () => { PA_UI.cupos[Number(i.dataset.i)][i.dataset.k] = Number(i.value) || 0; paintPasarela(); });
  eeffFasesEnlazar(V);
  V.querySelectorAll(".pa-del").forEach(b => b.onclick = () => { PA_UI.cupos.splice(Number(b.dataset.i), 1); paintPasarela(); });
  if (el("pa_addcupo")) el("pa_addcupo").onclick = () => { const u = PA_UI.cupos[PA_UI.cupos.length - 1]; PA_UI.cupos.push({ precio: u ? Number(u.precio) + 50 : 250, capacidad: 30 }); paintPasarela(); };
  if (el("pa_save")) el("pa_save").onclick = paGuardar;
  V.querySelectorAll("[data-qr]").forEach(inp => inp.onchange = async () => {
    const f = inp.files && inp.files[0]; if (!f) return;
    const m = el("pa_qrmsg"); m.className = "msg"; m.textContent = "Subiendo QR…";
    try {
      const data = await paQRImagen(f);
      const libre = inp.dataset.qr === "libre";
      await setDoc(doc(db, "config", libre ? "qr_libre" : "qr_m" + inp.dataset.qr), { img: data, monto: libre ? null : Number(inp.dataset.qr), updatedAt: serverTimestamp() });
      PA_UI.qr[libre ? "libre" : "m" + inp.dataset.qr] = data; paintPasarela();
    } catch (e) { m.className = "msg err"; m.textContent = "No se pudo guardar el QR: " + (e.code || e.message); }
  });
}
// Prepara la imagen del QR: fondo blanco (los PNG transparentes se verían negros) y tamaño liviano
function paQRImagen(file) {
  return new Promise((resolve, reject) => {
    if (!/^image\//.test(file.type)) { reject(new Error("Sube una imagen (PNG o JPG).")); return; }
    const fr = new FileReader();
    fr.onload = () => {
      const img = new Image();
      img.onload = () => {
        const intento = (max, cal) => {
          let w = img.width, h = img.height; const k = Math.min(1, max / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k);
          const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
          const cx = cv.getContext("2d"); cx.fillStyle = "#fff"; cx.fillRect(0, 0, w, h); cx.drawImage(img, 0, 0, w, h);
          return cv.toDataURL("image/jpeg", cal);
        };
        let d = intento(800, 0.9);
        if (d.length > 600000) d = intento(650, 0.85);
        if (d.length > 600000) d = intento(520, 0.8);
        if (d.length > 900000) { reject(new Error("La imagen es demasiado pesada. Recórtala solo al QR e intenta de nuevo.")); return; }
        resolve(d);
      };
      img.onerror = () => reject(new Error("No se pudo abrir la imagen."));
      img.src = fr.result;
    };
    fr.onerror = () => reject(new Error("No se pudo leer el archivo."));
    fr.readAsDataURL(file);
  });
}
async function paGuardar() {
  const m = el("pa_msg"); m.className = "msg"; m.textContent = "Guardando…";
  const v = id => Number(el(id).value) || 0;
  const pasarela = {
    activo: el("pa_activo").checked,
    precios: { sinMov: v("pa_sin"), enFecha: v("pa_en"), fueraFecha: v("pa_fuera"), premium: v("pa_prem"), fact: v("pa_fact"), eeffOtros: v("pa_eeffo") },
    diaDesde: v("pa_d1") || 25, diaHasta: 31, diaCierre: v("pa_cierre") || 5,
    eeffGestion: String(v("pa_gest") || new Date().getFullYear()),
    cupos: PA_UI.cupos.filter(x => Number(x.precio) > 0 && Number(x.capacidad) > 0),
    destinoClaves: el("pa_dest").value.split(",").map(x => x.trim()).filter(Boolean),
    destinoCuenta: (el("pa_dcta").value || "").replace(/[^\d]/g, ""), destinoBanco: (el("pa_dbanco").value || "").trim()
  };
  // Nombres de columnas de la Base de Datos, para que el script encuentre al cliente por NIT
  await new Promise(res => bdEnsureLoaded(() => res()));
  pasarela.campos = Object.assign({}, bdKey2Header || {});
  try {
    await setDoc(doc(db, "config", "app"), { pasarela, updatedAt: serverTimestamp() }, { merge: true });
    PA_UI.cfg = Object.assign(PA_UI.cfg, pasarela); PA_UI.cupos = pasarela.cupos.map(x => Object.assign({}, x));
    paintPasarela(); const m2 = el("pa_msg"); if (m2) { m2.className = "msg ok"; m2.textContent = "✓ Guardado. Los clientes ya ven los nuevos precios."; }
  } catch (e) { m.className = "msg err"; m.textContent = "No se pudo guardar: " + (e.code || e.message); }
}
async function paResolver(id, aprobar) {
  const r = (RC.docs || []).find(x => x.id === id); if (!r) return;
  let motivo = "";
  if (!aprobar) { motivo = prompt("Motivo del rechazo (se guardará en la recepción):", "Comprobante no válido"); if (motivo === null) return; }
  else if (!confirm(`¿Aprobar el pago de ${r.clienteNombre} (${money(r.importe)})?\nPasará a ${recCatDe(r) === "declaracion" ? "Declaraciones" : recCatDe(r) === "eeff" ? "EEFF" : "Facturación"} y se enviará la Orden de Recepción a su correo.`)) return;
  const pas = Object.assign({}, r.pasarela, { estado: aprobar ? "aprobado" : "rechazado", resueltoPor: (ME && (ME.name || ME.email)) || "", resueltoAt: Date.now(), motivoRechazo: motivo });
  const datos = { pasarela: pas, comentarios: aprobar ? "Pago por pasarela (aprobado manualmente)" : ("Pasarela rechazada: " + motivo), _upd: Date.now() };
  try {
    await setDoc(doc(db, "recepciones", id), datos, { merge: true });
    if (aprobar && r.pasarela && r.pasarela.estado !== "aprobado") { eeffContar(r, 1); bdEnsureLoaded(() => bdSuscActualizar(r)); }
    rcPoner(id, datos); LT_DATA = null; recepLoaded = false;
    tgcAviso({ tipo: aprobar ? "pago_ok" : "pago_no", recId: id, motivo });
    if (aprobar && r.clienteCorreo) {
      const ok = await postRecibo(Object.assign({}, r, datos));
      if (ok) { try { await setDoc(doc(db, "recepciones", id), { reciboEnviado: true, _upd: Date.now() }, { merge: true }); rcPoner(id, { reciboEnviado: true }); } catch (e) {} }
    }
    paintPasarela();
  } catch (e) { alert("No se pudo guardar: " + (e.code || e.message)); }
}

// ---------- FINANZAS · Reportes financieros (con importes; solo para quien tenga permiso) ----------
const RF_UI = { tab: "declaraciones" };
async function renderRepFinanzas() {
  el("v-repfinanzas").innerHTML = `<h1>Reportes financieros</h1><p class="lead"><span class="cx-spin"></span> Cargando…</p>`;
  await ltLoad();
  paintRepFinanzas();
}
function paintRepFinanzas() {
  const tabs = [["declaraciones", "Declaraciones"], ["eeff", "Estados Fin. (EEFF)"], ["facturacion", "Facturación"]];
  let body = "";
  if (RF_UI.tab === "declaraciones") {
    body = djResumenHTML(LT_DATA.filter(r => enListaTrabajo(r, "declaracion")), true);
  } else {
    const tipo = RF_UI.tab;
    const base = LT_DATA.filter(r => enListaTrabajo(r, tipo));
    const keyDe = r => tipo === "eeff" ? (recGestionEEFF(r) || "—") : (recPeriodoKey(r) || "—");
    const lbl = k => k === "—" ? "Sin dato" : tipo === "eeff" ? "Gestión " + k : recPeriodoTxt(k);
    const g = {}; base.forEach(r => { const k = keyDe(r); (g[k] = g[k] || []).push(r); });
    const sum = l => l.reduce((a, r) => a + (Number(r.importe) || 0), 0);
    const hecho = r => tipo === "eeff" ? (r.estadoTrabajo === "entregado") : (r.estadoFactura === "facturado");
    const keys = Object.keys(g).sort().reverse();
    body = `<div class="kpis">
        <div class="kpi"><div class="n">${base.length}</div><div class="l">Recepcionados</div></div>
        <div class="kpi"><div class="n" style="font-size:22px">${money(sum(base))}</div><div class="l">Total recepcionado</div></div>
        <div class="kpi"><div class="n" style="color:var(--ok)">${base.filter(hecho).length}</div><div class="l">${tipo === "eeff" ? "Entregados" : "Facturados"}</div></div>
      </div>
      <table><thead><tr><th>${tipo === "eeff" ? "Gestión" : "Mes"}</th><th style="text-align:right">Cantidad</th><th style="text-align:right">Total Bs</th><th style="text-align:right">${tipo === "eeff" ? "Entregados" : "Facturados"}</th></tr></thead>
      <tbody>${keys.map(k => `<tr><td><b>${escape(lbl(k))}</b></td><td class="mono" style="text-align:right">${g[k].length}</td><td class="mono" style="text-align:right">${money(sum(g[k]))}</td><td class="mono" style="text-align:right">${g[k].filter(hecho).length}</td></tr>`).join("") || `<tr><td colspan="4" class="note">Sin datos todavía.</td></tr>`}</tbody></table>`;
  }
  el("v-repfinanzas").innerHTML = `<h1>Reportes financieros</h1>
    <p class="note" style="margin:0 0 8px">Montos de lo recepcionado por lista. Esta pestaña solo la ven los roles con permiso (Usuarios → Permisos).</p>
    <div class="subtabs" id="rftabs">${tabs.map(([k, l]) => `<button class="subtab ${RF_UI.tab === k ? "on" : ""}" data-tab="${k}">${l}</button>`).join("")}</div>${RF_UI.tab === "eeff" ? '<div class="formcard" style="max-width:none;margin:0 0 16px" id="rf-fases"><p class="note"><span class="cx-spin"></span> Cargando balances por fase…</p></div>' : ""}${body}`;
  if (RF_UI.tab === "eeff") eeffFasesBloque("rf-fases", true);
  el("v-repfinanzas").querySelectorAll("#rftabs .subtab").forEach(b => b.onclick = () => { RF_UI.tab = b.dataset.tab; paintRepFinanzas(); });
  if (el("dj_agr")) el("dj_agr").onchange = e => { DJ_UI.agr = e.target.value; paintRepFinanzas(); };
}

// ---------- FACTURACIÓN (subpestañas) ----------
const FAC_UI = { tab: "pendientes", per: "", q: "", ycont: "CONTAX", yver: "faltan", ytipo: "", yfull: false, ymtipo: "", yord: "nombre", ydir: 1, yres: "dia", yresAb: false, yfilt: {} };
// ============================================================
//  Lista de facturación de repartidores (la de CONTROL · Facturas)
//  Se lee en vivo del Portal de repartidores (portal-nummeros) con la cuenta de CONTROL
//  del usuario (puente: admin_ctrl_sesion). Mismas filas e importes que en CONTROL:
//  semanas pendientes de pago + semanas pagadas «con retención» que aún deben factura.
//  CONTAX = cliente «Activo» de la Base de Datos (por celular o por nombre).
// ============================================================
const PORTAL_FB = { apiKey: "AIzaSyBh_NxhM5h6x--ZwxwoUCYf0yhW7Mt9k_A", authDomain: "portal-nummeros.firebaseapp.com", projectId: "portal-nummeros",
  storageBucket: "portal-nummeros.firebasestorage.app", messagingSenderId: "924886635369", appId: "1:924886635369:web:48f940d324d4dfb518e3f8" };
const YF = { app: null, auth: null, db: null, filas: null, at: 0, err: "", cargando: null };
async function yfConectar() {
  if (!YF.app) { YF.app = initializeApp(PORTAL_FB, "portalRepartidores"); YF.auth = getAuth(YF.app); YF.db = getFirestore(YF.app); }
  const yo = String((auth.currentUser && auth.currentUser.email) || "").toLowerCase();
  if (YF.auth.currentUser && String(YF.auth.currentUser.email).toLowerCase() === yo) return;
  const url = await recibosUrlGet(); if (!url) throw new Error("Falta la URL del puente en Configuración.");
  const idToken = await auth.currentUser.getIdToken();
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "admin_ctrl_sesion", idToken, reponer: false }) }).then(x => x.json());
  if (!r.ok) throw new Error(r.error || "No se pudo entrar a CONTROL.");
  await signInWithEmailAndPassword(YF.auth, r.correo, r.llave);
}
const yfUid = id => String(id == null ? "" : id).trim().replace(/[^a-zA-Z0-9._-]/g, "_");
const yfNorm = t => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase();
const yfPal = t => yfNorm(t).split(/[^A-Z]+/).filter(w => w.length >= 3);
const yfSemN = s => { const m = String(s || "").match(/(\d{1,2})\D*G?\D*(\d{2,4})?/i); return m ? (Number(m[2] ? (m[2].length === 2 ? "20" + m[2] : m[2]) : 0) * 100 + Number(m[1])) : 0; };
// BDYango (la misma hoja que lee CONTROL): nombre, NIT y teléfono por ID de Yango. Hay semanas sin nombre y ninguna guarda celular.
async function yfBDYango() {
  try {
    const url = await recibosUrlGet(), idToken = await auth.currentUser.getIdToken();
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "admin_ctrl_hoja", idToken, hoja: "bdyango" }) }).then(x => x.json());
    if (!r.ok) throw new Error(r.error || "BDYango");
    const m = {}, txt = v => String(v == null ? "" : v).trim();
    (r.hojas || []).forEach(h => {
      const enc = (h.filas[0] || []).map(t => yfNorm(t).trim()), c = re => enc.findIndex(t => re.test(t));
      const k = { id: c(/^ID\b/), nom: c(/^NOMBRE \(COMPLETO\)|^NOMBRE$/), ape: c(/^APELLIDO/), nit: c(/^NIT$/), tel: c(/^TELEFONO/) };
      if (k.id < 0) return;
      h.filas.slice(1).forEach(f => {
        const id = txt(f[k.id]).replace(/\.0+$/, ""); if (!/^\d{4,}$/.test(id)) return;
        const x = m[id] || (m[id] = {}), nombre = [k.nom >= 0 ? f[k.nom] : "", k.ape >= 0 ? f[k.ape] : ""].join(" ").replace(/\s+/g, " ").trim();
        const nit = k.nit >= 0 ? txt(f[k.nit]).replace(/\D/g, "") : "", tel = k.tel >= 0 ? txt(f[k.tel]).replace(/\D/g, "") : "";
        if (nombre) x.nombre = nombre; if (nit) x.nit = nit; if (tel) x.tel = tel;
      });
    });
    return m;
  } catch (e) { console.warn("BDYango:", e); return {}; }
}
// Pago sin factura (igual que CONTROL, sinFacturaTxt): vacío, «Pago Retenido» o «Falta factura»
function yfSinFactura(v) { const t = typeof v === "object" && v ? (v.numero || "") : String(v == null ? "" : v).trim(); return !t || /RETEN|FALTA/i.test(t); }
async function yfCargar(forzar) {
  if (!forzar && YF.filas && Date.now() - YF.at < 10 * 60e3) return YF.filas;
  if (YF.cargando) return YF.cargando;
  YF.cargando = (async () => {
    bdLoaded = false;   // la BD se relee: un cliente reactivado (pasarela u otra compañera) debe salir como CONTAX sin apretar F5
    await Promise.all([yfConectar(), new Promise(res => bdEnsureLoaded(() => res()))]);
    const [sem, fac, hist, bdy] = await Promise.all([
      getDocs(query(collection(YF.db, "semanas"), where("estado", "in", ["pendiente", "en_planilla"]))),   // como CONTROL: también los «Enviado a pagar»
      getDocs(collection(YF.db, "facturas")),
      getDocs(collection(YF.db, "historialPagos")),
      yfBDYango()
    ]);
    // Motivo / comentario de CONTAX por semana (emisionContax). Si las reglas aún no lo permiten, se sigue sin eso.
    const emiDe = {};
    try { (await getDocs(collection(YF.db, "emisionContax"))).forEach(d => { const x = d.data(); emiDe[String(x.id) + "|" + x.semana] = { _id: d.id, ...x }; }); YF.sinEmi = false; }
    catch (e) { YF.sinEmi = true; }
    YF.emitidas = fac.docs.map(d => ({ _id: d.id, ...d.data() })).filter(f => f.origen === "contax" && f.estado !== "anulada");
    YF.porAnular = fac.docs.map(d => ({ _id: d.id, ...d.data() })).filter(f => f.estado === "porAnular");
    // Factura vigente por ID de Yango y semana (la más reciente manda)
    const facDe = {};
    fac.docs.forEach(d => { const f = { _id: d.id, ...d.data() }; if (f.estado === "anulada") return; const t = f.subido && f.subido.seconds || 0;
      (f.semanas || []).forEach(sm => { const k = String(f.id) + "|" + sm, p = facDe[k]; if (!p || t > (p.subido && p.subido.seconds || 0)) facDe[k] = f; }); });
    // Clientes «Activos» de la Base de Datos → por NIT, celular y nombre (v165: solo ACTIVO)
    const act = BD.filter(r => yfNorm(bdV(r, "estado")) === "ACTIVO");
    // v153: también los dados de baja (por NIT o celular), porque lo que ya pagaron se les sigue emitiendo. Los activos mandan.
    const actSet = new Set(act), todosCli = BD.filter(r => !actSet.has(r)).concat(act);
    const porCel = {}, porNit = {}; todosCli.forEach(r => { const c = String(bdV(r, "celular")).replace(/\D/g, "").slice(-8); if (c.length === 8) porCel[c] = r; const n = fiNit(bdV(r, "nit")); if (n) porNit[n] = r; });
    const nomCli = act.map(r => ({ r, set: new Set(yfPal(bdV(r, "nombre") || bdV(r, "razon"))) }));
    const cacheCli = {};
    const clienteDe = (id, nombre, cel, nit) => {
      if (id in cacheCli) return cacheCli[id];
      const c8 = String(cel || "").replace(/\D/g, "").slice(-8); let r = (nit && porNit[nit]) || (c8.length === 8 ? porCel[c8] : null);
      if (!r) { const p = yfPal(nombre); if (p.length >= 2) { let l = nomCli.filter(x => p.every(w => x.set.has(w))); if (l.length > 1) l = l.filter(x => x.set.size === p.length); if (l.length >= 1 && l.every(x => x.set.size === l[0].set.size)) r = l[0].r; } }
      if (r) cacheCli[id] = r; return r || null;
    };
    YF.cliDe = (id, nombre) => { const y = bdy[id] || {}; return clienteDe(String(id), nombre || y.nombre || "", y.tel, y.nit); };
    // v153 · Cobertura: un pago cubre las facturas de las semanas cargadas en CONTROL hasta el mes de ese pago.
    // Mes cubierto = mes en que pagó, y además: facturación del mes M → M; declaración del período P → P+1 (se paga al mes siguiente).
    // Una semana se emite si el cliente tiene algún mes cubierto ≥ mes en que se cargó la semana (así, si paga hoy, también se emiten las atrasadas).
    // A los dados de baja solo se les sigue emitiendo si pagaron desde oct-2026 (sistema nuevo); los que dejaron de pagar antes ya no salen.
    const cubreMax = {};
    try {
      const mesBO = iso => { const t = Date.parse(iso || ""); return isNaN(t) ? "" : new Date(t - 4 * 3600e3).toISOString().slice(0, 7); };
      (await recSync()).forEach(r => {
        if (r.eliminado || r.tipoPago === "DEUDOR" || r.estadoDeuda === "con_deuda" || r.estado === "rechazado" || (r.pasarela && r.pasarela.estado === "rechazado")) return;
        const cat = recCatDe(r); if (cat !== "facturacion" && cat !== "declaracion") return;
        const per = recPeriodoKey(r), meses = [String(r.fechaPago || "").slice(0, 7), mesBO(r.fechaISO), per ? (cat === "facturacion" ? per : cmPerFact(per)) : ""].filter(m => /^\d{4}-\d{2}$/.test(m));
        const m = meses.sort().pop(); if (!m) return;
        [fiNit(r.nit), r.clienteId ? "id:" + String(r.clienteId).trim() : ""].filter(Boolean).forEach(k => { if (!cubreMax[k] || cubreMax[k] < m) cubreMax[k] = m; });
      });
      YF.sinCob = false;
    } catch (e) { YF.sinCob = true; }
    const cubreDe = cli => { if (!cli) return ""; const a = cubreMax[fiNit(bdV(cli, "nit"))] || "", b = cubreMax["id:" + String(bdV(cli, "codigoId") || "").trim()] || ""; return a > b ? a : b; };
    const mesDeTs = v => { const t = v && v.seconds ? v.seconds * 1000 : Date.parse(v || ""); return t && !isNaN(t) ? new Date(t - 4 * 3600e3).toISOString().slice(0, 7) : ""; };
    const filas = [], ya = {};
    const agregar = (id, nombre, cel, semana, importe, tipo, extra) => {
      id = String(id); const k = id + "|" + semana; if (ya[k] || !(Number(importe) > 0)) return; ya[k] = 1;
      const y = bdy[id] || {}; nombre = nombre || y.nombre || ""; cel = cel || y.tel || "";
      const f = facDe[k] || null, cli = clienteDe(id, nombre, cel, y.nit), emi = emiDe[k] || null;
      const estado = !f ? (cli ? (emi && emi.estado === "noSePudo" ? "noSePudo" : "porEmitir") : "falta") : f.origen === "contax" ? "contax" : f.estado === "aprobada" ? "aprobada" : f.estado === "recibida" ? "subida" : "observada";
      const mesCarga = (extra && extra.mesCarga) || "", cubre = cubreDe(cli);
      filas.push({ id, nombre: nombre || "", celular: cel || "", semana, importe: Number(importe) || 0, tipo, f, cli, contador: cli ? "CONTAX" : "OTRO", estado, emi,
        tiene: estado === "aprobada" || estado === "contax" || estado === "subida", mesCarga, cubre, cubierta: YF.sinCob || (!!cubre && cubre >= (mesCarga || "0000-00") && (actSet.has(cli) || cubre >= "2026-10")),
        desistida: !!(emi && emi.desistida), cliActivo: !!(cli && actSet.has(cli)), ...(extra || {}) });
    };
    sem.docs.forEach(d => { const x = d.data(); agregar(x.id, x.nombre, x.celular, x.semana, x.importe, x.estado === "en_planilla" ? "enviado" : "pendiente", { rango: x.rango || "", uid: x.uid || yfUid(x.id), mesCarga: mesDeTs(x.creado) }); });
    hist.docs.forEach(d => { const x = d.data(); let l = []; try { l = JSON.parse(x.filas || "[]"); } catch (e) {}
      const deHoja = x.origen === "hojaControl";   // semanas que deben factura según la hoja CONTROL, sin pago registrado
      l.forEach(h => { if (deHoja || yfSinFactura(h[6])) agregar(h[2], h[3], "", h[0], h[4], deHoja ? "hoja" : "retenido", { rango: h[1] || "", fechaPago: deHoja ? "" : (x.fecha || ""), uid: yfUid(h[2]), mesCarga: deHoja ? "" : mesDeTs(x.fecha) }); }); });
    filas.sort((a, b) => yfNorm(a.nombre).localeCompare(yfNorm(b.nombre)) || yfSemN(a.semana) - yfSemN(b.semana));
    YF.filas = filas; YF.at = Date.now(); YF.err = "";
    return filas;
  })();
  try { return await YF.cargando; } catch (e) { YF.err = e.message || String(e); throw e; } finally { YF.cargando = null; }
}
const fmtBsY = n => "Bs " + (Number(n) || 0).toLocaleString("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const YF_EST = { falta: ["#B4453C", "Falta factura"], porEmitir: ["#235347", "Por emitir"], noSePudo: ["#B4453C", "No se pudo emitir"], subida: ["#C77C2E", "Subida · por revisar"],
  observada: ["#B4453C", "Observada"], aprobada: ["#2E7D5B", "Emitida ✅"], contax: ["#2E7D5B", "Emitida por CONTAX ✅"] };
function yfChip(e) { const x = YF_EST[e] || ["#5E7A70", e]; return `<span style="display:inline-block;padding:2px 9px;border-radius:999px;font-size:12px;font-weight:600;color:#fff;background:${x[0]}">${escape(x[1])}</span>`; }
// «Marcar emitida»: CONTAX emitió la factura del repartidor → se crea en el Portal como «Emitida por CONTAX»
// (origen 'contax', estado 'aprobada', emitidaDesde 'panel'). CONTROL, el Portal y el repartidor la ven al instante.
// Un solo clic: registra en CONTROL (portal-nummeros/facturas) que CONTAX emitió la factura de esa semana, con el importe de la lista y la fecha de hoy
async function yfMarcarEmitida(clave, btn) {
  const x0 = (YF.filas || []).find(x => x.id + "|" + x.semana === clave); if (!x0 || x0.f) return;
  if (btn) { btn.disabled = true; btn.innerHTML = `<span class="cx-spin"></span>`; }
  try {
    await yfConectar();
    const quien = String(auth.currentUser.email || ""), fecha = new Date(Date.now() - 4 * 3600e3).toISOString().slice(0, 10), imp = Math.round(Number(x0.importe) * 100) / 100;
    const datos = { uid: x0.uid || yfUid(x0.id), id: x0.id, nombre: x0.nombre, semanas: [x0.semana], numero: "", importe: imp, fechaEmision: fecha,
      autorizacion: "", estado: "aprobada", origen: "contax", emitidaDesde: "panel", conPdf: false, nombreArchivo: "",
      subido: serverTimestamp(), revisado: serverTimestamp(), revisadoPor: quien, registradoPor: quien, motivo: "" };
    const ref = doc(collection(YF.db, "facturas"));
    await setDoc(ref, datos);
    x0.f = { _id: ref.id, ...datos, subido: { seconds: Math.floor(Date.now() / 1000) } }; x0.estado = "contax"; x0.tiene = true;
    (YF.emitidas = YF.emitidas || []).push(x0.f);
    try { await setDoc(doc(collection(db, "bdlog")), { fechaISO: new Date().toISOString(), accion: "factura_yango_emitida", nombre: x0.nombre, detalle: x0.semana + " · Bs " + imp, porUid: auth.currentUser.uid, porNombre: (ME && ME.name) || quien }); } catch (e) {}
    paintFacturacion();
  } catch (e) {
    if (btn) { btn.disabled = false; btn.textContent = "Marcar emitida"; }
    alert(/permission|insufficient/i.test(e.message || "") ? "Tu usuario de CONTROL no tiene permiso para registrar facturas (pide rol operador o admin)." : (e.message || String(e)));
  }
}
// «↶ Deshacer emitida» (v114): si se marcó por error, la factura de CONTAX pasa a `anulada` (no se borra; las reglas del Portal
// no dejan borrar facturas) con `revertida`, quién, cuándo y motivo. CONTROL y el Portal ignoran las anuladas, así que la
// semana vuelve a «Por emitir» en el Panel, en CONTROL y en «Mis facturas» del repartidor, sin cambiar nada en CONTROL.
async function yfDeshacerEmitida(clave, btn) {
  const x0 = (YF.filas || []).find(x => x.id + "|" + x.semana === clave); if (!x0 || !x0.f || x0.f.origen !== "contax" || !x0.f._id) return;
  const motivo = prompt(`¿Deshacer «Emitida por CONTAX» de ${x0.nombre || "ID " + x0.id} · semana ${String(x0.semana).replace(/G\d+$/, "")} · ${fmtBsY(x0.importe)}?\n\nVolverá a «Por emitir» en el Panel, en CONTROL y en el Portal del repartidor.\n\nEscribe el motivo (por ejemplo: se marcó por error):`, "Se marcó por error");
  if (motivo === null) return;
  if (btn) { btn.disabled = true; btn.innerHTML = `<span class="cx-spin"></span>`; }
  try {
    await yfConectar();
    const quien = String(auth.currentUser.email || ""), fid = x0.f._id;
    await updateDoc(doc(YF.db, "facturas", fid), { estado: "anulada", revertida: true, revertidaPor: quien, revertidaEn: serverTimestamp(), motivoReversion: String(motivo).trim().slice(0, 200) || "Se marcó por error" });
    try { await setDoc(doc(collection(db, "bdlog")), { fechaISO: new Date().toISOString(), accion: "factura_yango_revertida", nombre: x0.nombre, detalle: x0.semana + " · Bs " + x0.importe + " · " + (String(motivo).trim() || "Se marcó por error") + " · factura " + fid, porUid: auth.currentUser.uid, porNombre: (ME && ME.name) || quien }); } catch (e) {}
    YF.emitidas = (YF.emitidas || []).filter(f => f._id !== fid);
    x0.f = null; x0.tiene = false; x0.estado = x0.cli ? (x0.emi && x0.emi.estado === "noSePudo" ? "noSePudo" : "porEmitir") : "falta";
    paintFacturacion();
  } catch (e) {
    if (btn) { btn.disabled = false; btn.textContent = "↶ Deshacer emitida"; }
    alert(/permission|insufficient/i.test(e.message || "") ? "Tu usuario de CONTROL no tiene permiso para cambiar facturas (pide rol operador o admin)." : (e.message || String(e)));
  }
}
// «No se pudo emitir»: motivo + comentario por semana en portal-nummeros/emisionContax ({uid}_{semana}).
// El repartidor ve el motivo y el comentario en «Mis facturas» de su Portal; al equipo le sirve de seguimiento.
const YF_MOTIVOS = ["PEDIR CÓDIGO DE INGRESO", "PEDIR CÓDIGO SIAT", "FALTA DDJJ", "NIT INACTIVO", "CONTRASEÑA INCORRECTA PORTAL", "SIN ACTIVIDADES ECONÓMICAS", "CONTRASEÑA INCORRECTA SIAT"];
const yfQuien = mail => { const m = String(mail || "").toLowerCase(), u = USERS.find(x => String(x.email || "").toLowerCase() === m); return (u && (u.name || u.nombre)) || m.split("@")[0] || "—"; };
function yfNoEmitida(clave) {
  const x0 = (YF.filas || []).find(x => x.id + "|" + x.semana === clave); if (!x0) return;
  const otras = YF.filas.filter(x => x.id === x0.id && !x.f);
  const e0 = x0.emi || {};
  const bg = document.createElement("div");
  bg.style = "position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:110;display:flex;align-items:center;justify-content:center;padding:20px";
  bg.innerHTML = `<div style="background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:22px;width:520px;max-width:96vw;max-height:94vh;overflow:auto">
    <h3 style="margin:0 0 4px">No se pudo emitir / comentario</h3>
    <p style="color:var(--muted);margin:0 0 12px">${escape(x0.nombre)} · ID ${escape(x0.id)}</p>
    <label>Motivo</label>
    <select id="yn_mot"><option value="">Solo comentario (sin problema)</option>${YF_MOTIVOS.map(m => `<option ${e0.estado === "noSePudo" && e0.motivo === m ? "selected" : ""}>${escape(m)}</option>`).join("")}</select>
    <label style="margin-top:10px">Comentario</label>
    <textarea id="yn_com" rows="3" maxlength="300" placeholder="Ej.: le escribimos por WhatsApp el 03/11, quedó en mandar el código">${escape(e0.comentario || "")}</textarea>
    <label style="margin-top:10px">Semanas</label>
    <div id="yn_sem" style="display:grid;gap:4px;margin:4px 0 8px">${otras.map(x => `<label style="font-weight:400;display:flex;gap:8px;align-items:center;margin:0"><input type="checkbox" value="${escape(x.semana)}" checked> ${escape(String(x.semana).replace(/G\d+$/, ""))} · ${fmtBsY(x.importe)}</label>`).join("")}</div>
    <p class="note" style="margin:0 0 8px">Si eliges un motivo, el repartidor lo verá en su Portal junto con el comentario.</p>
    ${(e0.historial || []).length ? `<details style="margin:0 0 8px"><summary style="cursor:pointer;color:var(--muted)">Historial (${e0.historial.length})</summary>${e0.historial.slice().reverse().map(h => `<div style="font-size:12px;padding:3px 0;border-bottom:1px solid var(--line)"><b>${escape(h.motivo || "Comentario")}</b> · ${escape(h.comentario || "")} <span style="color:var(--muted)">— ${escape(yfQuien(h.por))}, ${escape(String(h.fechaISO || "").slice(0, 16).replace("T", " "))}</span></div>`).join("")}</details>` : ""}
    <p class="msg" id="yn_msg" style="min-height:18px"></p>
    <div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn ghost" id="yn_no">Cancelar</button><button class="btn" id="yn_ok">Guardar</button></div></div>`;
  document.body.appendChild(bg);
  const $ = id => bg.querySelector("#" + id), msg = $("yn_msg");
  $("yn_no").onclick = () => bg.remove();
  $("yn_ok").onclick = async () => {
    const motivo = $("yn_mot").value, comentario = $("yn_com").value.trim().slice(0, 300);
    const sem = [...bg.querySelectorAll("#yn_sem input:checked")].map(c => c.value);
    if (!sem.length) { msg.className = "msg err"; msg.textContent = "Marca al menos una semana."; return; }
    if (!motivo && !comentario) { msg.className = "msg err"; msg.textContent = "Elige un motivo o escribe un comentario."; return; }
    $("yn_ok").disabled = true; msg.className = "msg"; msg.innerHTML = `<span class="cx-spin"></span> Guardando…`;
    try {
      await yfConectar();
      const quien = String(auth.currentUser.email || ""), fechaISO = new Date().toISOString();
      for (const x of otras.filter(x => sem.includes(x.semana))) {
        const e = x.emi || {}, hist = (e.historial || []).concat([{ motivo, comentario, por: quien, fechaISO }]).slice(-20);
        const datos = { uid: x.uid || yfUid(x.id), id: x.id, nombre: x.nombre, semana: x.semana, estado: motivo ? "noSePudo" : "comentario",
          motivo, comentario, por: quien, porNombre: (ME && ME.name) || quien, fecha: serverTimestamp(), fechaISO, historial: hist };
        const idDoc = e._id || yfUid(x.id + "_" + x.semana);
        await setDoc(doc(YF.db, "emisionContax", idDoc), datos);
        x.emi = { _id: idDoc, ...datos }; x.estado = motivo ? "noSePudo" : "porEmitir";
      }
      try { await setDoc(doc(collection(db, "bdlog")), { fechaISO, accion: "factura_yango_no_emitida", nombre: x0.nombre, detalle: (motivo || "Comentario") + " · " + sem.join(", ") + (comentario ? " · " + comentario : ""), porUid: auth.currentUser.uid, porNombre: (ME && ME.name) || quien }); } catch (e) {}
      bg.remove(); paintFacturacion();
    } catch (e) { $("yn_ok").disabled = false; msg.className = "msg err"; msg.textContent = /permission|insufficient/i.test(e.message || "") ? "Todavía no se puede guardar: faltan publicar las reglas del Portal (emisionContax) o tu usuario de CONTROL no es operador/admin." : (e.message || String(e)); }
  };
}
// Facturas emitidas por CONTAX: cuántas por día y quién las marcó (de portal-nummeros/facturas, origen 'contax')
const yfDia = f => { const t = f.subido && f.subido.seconds; return t ? new Date(t * 1000 - 4 * 3600e3).toISOString().slice(0, 10) : (f.fechaEmision || ""); };
// Semana ISO (lunes a domingo) de un día AAAA-MM-DD → { k: "2026-46", txt: "Sem 46 · 09/11–15/11" }
function yfSemIso(d) {
  const t = new Date(d + "T12:00:00Z"), dia = (t.getUTCDay() + 6) % 7, lun = new Date(t - dia * 864e5), jue = new Date(+lun + 3 * 864e5);
  const a = jue.getUTCFullYear(), n = 1 + Math.floor((jue - Date.UTC(a, 0, 1)) / 864e5 / 7);
  const dom = new Date(+lun + 6 * 864e5), f = x => x.toISOString().slice(8, 10) + "/" + x.toISOString().slice(5, 7);
  return { k: a + "-" + String(n).padStart(2, "0"), txt: "Sem " + n + " · " + f(lun) + "–" + f(dom) };
}
function yfResumenEmitidas() {
  const l = (YF.emitidas || []).filter(f => yfDia(f));
  if (!l.length) return `<p style="color:var(--muted)">Todavía no hay facturas marcadas como emitidas.</p>`;
  const porSem = FAC_UI.yres === "semana", quien = f => yfQuien(f.registradoPor || f.revisadoPor);
  const fd = d => d.slice(8, 10) + "/" + d.slice(5, 7) + "/" + d.slice(0, 4);
  const clave = f => porSem ? yfSemIso(yfDia(f)).k : yfDia(f), txt = {};
  l.forEach(f => { const d = yfDia(f); txt[clave(f)] = porSem ? yfSemIso(d).txt : fd(d); });
  const per = [...new Set(l.map(quien))].sort();
  const filas = [...new Set(l.map(clave))].sort().reverse().slice(0, porSem ? 12 : 14);
  const de = (k, p) => l.filter(f => clave(f) === k && (p == null || quien(f) === p));
  const cli = a => new Set(a.map(f => String(f.id))).size;
  const celda = a => a.length ? `${a.length}<div style="font-size:11px;color:var(--muted)">${cli(a)} cli.</div>` : "";
  const btn = (k, t) => `<button class="btn ${FAC_UI.yres === k ? "" : "ghost"}" style="padding:4px 12px;font-size:12px" data-yfres="${k}">${t}</button>`;
  return `<div style="display:flex;gap:6px;margin:0 0 8px">${btn("dia", "Por día")}${btn("semana", "Por semana")}</div>
    <div style="overflow:auto"><table><thead><tr><th>${porSem ? "Semana" : "Día"}</th>${per.map(p => `<th style="text-align:right">${escape(p)}</th>`).join("")}<th style="text-align:right">Total</th></tr></thead><tbody>
    ${filas.map(k => `<tr><td class="mono">${escape(txt[k])}</td>${per.map(p => `<td class="mono" style="text-align:right">${celda(de(k, p))}</td>`).join("")}<td class="mono" style="text-align:right"><b>${celda(de(k))}</b></td></tr>`).join("")}
    <tr><td><b>Total (todo)</b></td>${per.map(p => `<td class="mono" style="text-align:right"><b>${celda(l.filter(f => quien(f) === p))}</b></td>`).join("")}<td class="mono" style="text-align:right"><b>${celda(l)}</b></td></tr>
  </tbody></table></div><p class="note" style="margin:6px 0 0">Cada celda: facturas y, debajo, a cuántos clientes distintos («cli.»).</p>`;
}
// Duplicadas de clientes CONTAX (las detecta la conciliación de CONTROL): las anula el equipo y al repartidor no se le avisa
async function yfYaAnulada(id, btn) {
  if (!confirm("¿Ya anulaste esta factura en Impuestos?")) return;
  btn.disabled = true;
  try {
    await yfConectar();
    const f = (YF.porAnular || []).find(x => x._id === id), quien = String(auth.currentUser.email || "");
    await updateDoc(doc(YF.db, "facturas", id), { estado: "anulada", anulada: serverTimestamp(), anuladaPor: quien });
    YF.porAnular = (YF.porAnular || []).filter(x => x._id !== id);
    try { await setDoc(doc(collection(db, "bdlog")), { fechaISO: new Date().toISOString(), accion: "factura_yango_duplicada_anulada", nombre: (f && f.nombre) || "", detalle: "N.º " + ((f && f.numero) || ""), porUid: auth.currentUser.uid, porNombre: (ME && ME.name) || quien }); } catch (e) {}
    paintFacturacion();
  } catch (e) {
    btn.disabled = false;
    alert(/permission|insufficient/i.test(e.message || "") ? "Tu usuario de CONTROL no tiene permiso (pide rol operador o admin)." : (e.message || String(e)));
  }
}
function yfPorAnularHTML(canEd, cred, fmtF) {
  const l = YF.porAnular || []; if (!l.length) return "";
  return `<div style="border:1px solid #B4453C;border-radius:12px;padding:12px 14px;margin:0 0 14px">
    <b style="color:#B4453C">Duplicadas por anular (${l.length})</b>
    <p class="note" style="margin:4px 0 10px">Facturas de clientes CONTAX emitidas de más. Anúlalas en Impuestos y márcalas aquí. Al repartidor no se le avisa.</p>
    <div style="overflow:auto"><table><thead><tr><th>Repartidor</th><th>Factura</th><th style="text-align:right">Importe</th><th>Motivo</th>${canEd ? "<th>Accesos SIN</th><th></th>" : ""}</tr></thead><tbody>
    ${l.map(f => `<tr><td><b>${escape(f.nombre || "—")}</b><div style="color:var(--muted);font-size:12px">ID ${escape(String(f.id || ""))}</div></td>
      <td class="mono">N.º ${escape(String(f.numero || "s/n"))} · ${fmtF(f.fechaEmision)}<div style="font-size:12px;color:var(--muted)">NIT ${escape(String(f.nitEmisor || "—"))}<br>${escape(String(f.autorizacion || ""))}</div></td>
      <td class="mono" style="text-align:right"><b>${fmtBsY(f.importe)}</b></td>
      <td style="font-size:13px;min-width:160px">${escape(f.detalle || "")}</td>
      ${canEd ? `<td>${cred(YF.cliDe(f.id, f.nombre))}</td><td><button class="btn" style="padding:4px 10px;font-size:12px" data-yfanu="${escape(f._id)}">Ya la anulé</button></td>` : ""}</tr>`).join("")}
    </tbody></table></div></div>`;
}
const yfProblema = x => x.estado === "noSePudo" || x.estado === "observada";
const yfEspera = () => YF.err ? `<p class="msg err">No se pudo leer la lista de CONTROL: ${escape(YF.err)}</p><button class="btn" id="yf_rec">Reintentar</button>`
  : !YF.filas ? `<p class="lead"><span class="cx-spin"></span> Trayendo la lista de facturación de CONTROL…</p>` : "";
// Facturas por mes: cuántas facturas emitió CONTAX a cada repartidor cliente (declaración y facturación), últimos 6 meses
function yfMesHTML() {
  const espera = yfEspera(); if (espera) return espera;
  const emi = (YF.emitidas || []).filter(f => /^\d{4}-\d{2}/.test(yfDia(f))), q = FAC_UI.q.toLowerCase(), t = FAC_UI.ymtipo;
  const mesDe = f => yfDia(f).slice(0, 7), hoy = new Date(Date.now() - 4 * 3600e3).toISOString().slice(0, 7);
  const meses = [...new Set(emi.map(mesDe).concat(hoy))].sort().slice(-6);
  const tipoDe = c => !c ? "No activo" : /FACTURACI/i.test(bdV(c, "suscriptor")) ? "Facturación" : "Declaración";
  const porId = {};
  const fila = (id, nombre) => { id = String(id); const x = porId[id] || (porId[id] = { id, nombre: "", m: {}, total: 0, bs: 0 }); if (!x.nombre && nombre) x.nombre = nombre; return x; };
  YF.filas.filter(x => x.contador === "CONTAX").forEach(x => fila(x.id, x.nombre));
  emi.forEach(f => { const x = fila(f.id, f.nombre), k = mesDe(f); x.m[k] = (x.m[k] || 0) + 1; x.total++; x.bs += Number(f.importe) || 0; });
  const todas = Object.values(porId); todas.forEach(x => { x.cli = YF.cliDe(x.id, x.nombre); x.tipo = tipoDe(x.cli); });
  const l = todas.filter(x => (!t || x.tipo === t) && (!q || [x.nombre, x.id, x.cli ? bdV(x.cli, "nit") : ""].join(" ").toLowerCase().includes(q)))
    .sort((a, b) => (b.m[hoy] || 0) - (a.m[hoy] || 0) || b.total - a.total || yfNorm(a.nombre).localeCompare(yfNorm(b.nombre)));
  const suma = k => l.reduce((s, x) => s + (x.m[k] || 0), 0), mesTxt = k => recPeriodoTxt(k), n = l.filter(x => x.m[hoy]).length, c = suma(hoy);
  const num = v => `<td class="mono" style="text-align:right">${v || `<span style="color:var(--muted)">0</span>`}</td>`;
  return `<p class="note" style="margin:0 0 10px">Facturas que CONTAX marcó como emitidas a cada repartidor, según el mes en que se marcaron. Salen los clientes de declaración y de facturación, aunque tengan 0. No cuentan las facturas que sube el propio repartidor.</p>
    <div class="kpis"><div class="kpi"><div class="n">${c}</div><div class="l">Facturas emitidas en ${escape(mesTxt(hoy))}</div></div>
      <div class="kpi"><div class="n">${n}</div><div class="l">Repartidores con factura este mes</div></div>
      <div class="kpi"><div class="n">${l.length}</div><div class="l">Repartidores en la lista</div></div></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px;align-items:center">
      <select id="yf_mtipo">${[["", "Declaración y facturación"], ["Declaración", "Solo declaración"], ["Facturación", "Solo facturación"], ["No activo", "Ya no activos"]].map(([k, v]) => `<option value="${k}" ${t === k ? "selected" : ""}>${v}</option>`).join("")}</select>
      <input id="fac_q" placeholder="Buscar nombre, ID o NIT…" value="${escape(FAC_UI.q)}" style="flex:1;min-width:200px">
      <button class="btn ghost" id="yf_rec">↻ Actualizar</button>
    </div>
    <div style="overflow:auto"><table><thead><tr><th>#</th><th>Repartidor</th><th>Suscripción</th>${meses.map(k => `<th style="text-align:right">${escape(mesTxt(k))}</th>`).join("")}<th style="text-align:right">Total</th><th style="text-align:right">Importe</th></tr></thead><tbody>
    ${l.map((x, i) => `<tr><td class="mono">${i + 1}</td><td><b>${escape(x.nombre || "—")}</b>${x.cli ? fichaOjo(bdV(x.cli, "nit")) : ""}<div style="color:var(--muted);font-size:12px">ID ${escape(x.id)}</div></td><td>${escape(x.tipo)}</td>${meses.map(k => num(x.m[k])).join("")}<td class="mono" style="text-align:right"><b>${x.total}</b></td><td class="mono" style="text-align:right">${fmtBsY(x.bs)}</td></tr>`).join("") || `<tr><td colspan="${meses.length + 5}" style="color:var(--muted)">Nadie con estos filtros.</td></tr>`}
    ${l.length ? `<tr><td></td><td colspan="2"><b>Total</b></td>${meses.map(k => `<td class="mono" style="text-align:right"><b>${suma(k)}</b></td>`).join("")}<td class="mono" style="text-align:right"><b>${l.reduce((s, x) => s + x.total, 0)}</b></td><td class="mono" style="text-align:right"><b>${fmtBsY(l.reduce((s, x) => s + x.bs, 0))}</b></td></tr>` : ""}
    </tbody></table></div>`;
}
function yfHTML() {
  const espera = yfEspera(); if (espera) return espera;
  const canEd = canEditClientes(), q = FAC_UI.q.toLowerCase();
  // v153: solo lo que CONTAX debe emitir = semanas cubiertas por un pago (aunque hoy esté de baja) y no desistidas
  const contax = YF.filas.filter(x => x.contador === "CONTAX");
  const todas = contax.filter(x => x.tiene || (x.cubierta && !x.desistida));
  const sinPago = contax.filter(x => !x.tiene && !x.cubierta && !x.desistida), desist = contax.filter(x => !x.tiene && x.desistida);
  const v = FAC_UI.yver, tp = FAC_UI.ytipo;
  // Portal de Impuestos = solo contraseña del portal; Desktop = tiene contraseña SIAT
  const yfTipo = x => !x.cli ? "" : bdV(x.cli, "passSiat") ? "desktop" : bdV(x.cli, "password") ? "portal" : "";
  const l = todas.filter(x => (!tp || yfTipo(x) === tp) && (v === "" || (v === "faltan" ? !x.tiene : v === "nosepudo" ? yfProblema(x) : v === "poremitir" ? x.estado === "porEmitir" : x.tiene))
    && (!q || [x.nombre, x.id, x.celular, x.semana, x.cli ? bdV(x.cli, "nit") : "", x.cli ? bdV(x.cli, "usuario") : "", x.cli ? bdV(x.cli, "correo") : ""].join(" ").toLowerCase().includes(q)));
  const fmtF = v => { if (!v) return ""; if (v.seconds) return new Date(v.seconds * 1000).toLocaleDateString("es-BO"); const m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})/); return escape(m ? m[3] + "/" + m[2] + "/" + m[1] : String(v)); };
  // Lo que CONTAX debe emitir: Total = Emitidas (desde el inicio) + Faltan + Con problema. Las que sube el repartidor no cuentan.
  const faltan = todas.filter(x => x.estado === "porEmitir"), problema = todas.filter(yfProblema), emitidas = (YF.emitidas || []).length;
  const hoy = new Date(Date.now() - 4 * 3600e3).toISOString().slice(0, 10);
  const hoyN = (YF.emitidas || []).filter(f => f.subido && f.subido.seconds && new Date(f.subido.seconds * 1000 - 4 * 3600e3).toISOString().slice(0, 10) === hoy).length;
  const nCli = a => new Set(a.map(x => String(x.id))).size;
  const kpi = (n, t, c, cl) => `<div class="kpi"><div class="n"${c ? ` style="color:${c}"` : ""}>${n}${cl != null ? `<span style="font-size:.5em;font-weight:600;color:var(--muted)"> · ${cl} ${cl === 1 ? "cliente" : "clientes"}</span>` : ""}</div><div class="l">${t}</div></div>`;
  const cred = c => {
    if (!c || !canEd) return "";
    return [["NIT", bdV(c, "nit")], ["Usuario", bdV(c, "usuario")], ["Contraseña", bdV(c, "password")], ["SIAT", bdV(c, "passSiat")]].filter(y => y[1])
      .map(([t, val]) => `<div style="display:flex;gap:4px;align-items:center;white-space:nowrap;font-size:12px"><span style="color:var(--muted)">${t}:</span> <b class="mono">${escape(val)}</b> <button class="mini yf-cp" type="button" data-v="${escape(val)}" title="Copiar">📋</button></div>`).join("");
  };
  const comentario = x => { const e = x.emi; if (!e || (!e.comentario && !e.motivo)) return "";
    return `${e.estado === "noSePudo" && e.motivo ? `<b style="color:#B4453C">${escape(e.motivo)}</b><br>` : ""}${escape(e.comentario || "")}<div style="color:var(--muted);font-size:11px">${escape(yfQuien(e.por))} · ${fmtF(e.fecha || e.fechaISO)}</div>`; };
  YF.vista = l; const nFil = Object.keys(FAC_UI.yfilt).filter(c => (FAC_UI.yfilt[c] || []).length).length, lf = yfFiltrar(l);
  return `<div id="yf_caja"${FAC_UI.yfull ? ` class="rec-full"` : ""}>
    <p class="note" style="margin:0 0 10px">Solo las facturas que CONTAX <b>debe emitir</b>: las de semanas cargadas en CONTROL hasta el mes que el cliente pagó (suscripción de facturación o declaración). Si después se dio de baja, lo ya pagado se le sigue emitiendo; las semanas de meses que no pagó no salen${sinPago.length ? ` (<b>${sinPago.length}</b> ahora, de ${nCliG(sinPago)} clientes)` : ""}. Copia los accesos para entrar al SIAT y luego marca la factura como emitida o explica por qué no se pudo; el repartidor verá el motivo en su Portal. Se actualiza cada 10 minutos.</p>
    ${yfPorAnularHTML(canEd, cred, fmtF)}
    ${yfDesistidasHTML(desist, canEd, fmtF)}
    ${YF.sinEmi ? `<p class="msg err" style="margin:0 0 10px">Los motivos y comentarios todavía no se pueden leer: faltan publicar las reglas del Portal de repartidores.</p>` : ""}
    <div class="kpis">${kpi(emitidas + faltan.length + problema.length, "Total que CONTAX debe emitir", "", nCli((YF.emitidas || []).concat(faltan, problema)))}${kpi(emitidas, "Emitidas · " + hoyN + " hoy", "var(--ok)", nCli(YF.emitidas || []))}${kpi(faltan.length, "Faltan emitir · " + fmtBsY(faltan.reduce((s, x) => s + x.importe, 0)), "", nCli(faltan))}${kpi(problema.length, "Con problema", "#B4453C", nCli(problema))}</div>
    <p class="note" style="margin:0 0 10px">Número grande = facturas; al lado, a cuántos clientes distintos corresponden. Total = Emitidas + Faltan emitir + Con problema. Emitidas cuenta desde que empezó el sistema, también las de semanas ya pagadas. No cuentan las facturas que sube el propio repartidor.</p>
    <details id="yf_res" style="margin:0 0 12px"${FAC_UI.yresAb ? " open" : ""}><summary style="cursor:pointer;font-weight:600">📊 Facturas emitidas por día, por semana y por persona</summary><div style="margin-top:8px">${yfResumenEmitidas()}</div></details>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px;align-items:center">
      <select id="yf_ver">${[["faltan", "Faltan y con problema"], ["poremitir", "Faltan emitir"], ["nosepudo", "Con problema"], ["con", "Con factura (semanas sin pagar)"], ["", "Todas"]].map(([k, t]) => `<option value="${k}" ${v === k ? "selected" : ""}>${t}</option>`).join("")}</select>
      <select id="yf_tipo">${[["", "Portal y Desktop"], ["portal", `Portal de Impuestos (${todas.filter(x => yfTipo(x) === "portal").length})`], ["desktop", `Desktop · SIAT (${todas.filter(x => yfTipo(x) === "desktop").length})`]].map(([k, t]) => `<option value="${k}" ${tp === k ? "selected" : ""}>${t}</option>`).join("")}</select>
      <input id="fac_q" placeholder="Buscar nombre, ID, celular, NIT, usuario, correo o semana…" value="${escape(FAC_UI.q)}" style="flex:1;min-width:200px">
      <button class="btn ghost" id="yf_rec">↻ Actualizar</button>
      <button class="btn ghost" id="yf_full">${FAC_UI.yfull ? "✕ Salir (Esc)" : "⛶ Pantalla completa"}</button>
    </div>
    <p style="color:var(--muted);font-size:13px;margin:0 0 6px">${lf.length} facturas · ${nCli(lf)} clientes · ${fmtBsY(lf.reduce((s, x) => s + x.importe, 0))} · toca un título para ordenar o ▾ para filtrar${nFil ? ` · <b>${nFil === 1 ? "1 columna filtrada" : nFil + " columnas filtradas"}</b> <a href="#" id="yf_sinf" style="color:#235347">Quitar filtros</a>` : ""}</p>
    ${yfTablaGrupos(lf, canEd, cred, comentario, fmtF)}</div>`;
}
const nCliG = a => new Set(a.map(x => String(x.id))).size;
// v153 · Desistir: CONTAX deja de intentar emitir esas semanas (el cliente no responde, no da acceso o no pagó el mes siguiente).
// Se guarda en emisionContax como «noSePudo» con desistida: true → el repartidor ve el motivo en su Portal; aquí salen en «Desistidas».
const YF_DESISTIR = ["No responde", "No nos da acceso / no manda el código", "No pagó el mes siguiente", "Pidió que no se emita", "Otro"];
function yfDesistidasHTML(l, canEd, fmtF) {
  if (!l.length) return "";
  const g = {}; l.forEach(x => (g[x.id] = g[x.id] || { id: x.id, nombre: x.nombre, l: [] }).l.push(x));
  const rep = l.filter(x => x.emi && x.emi.reportadoYango).length;
  return `<details style="margin:0 0 12px;border:1px solid var(--line);border-radius:10px;padding:8px 12px"><summary style="cursor:pointer;font-weight:600">🚫 Desistidas: ${l.length} facturas de ${Object.keys(g).length} clientes${rep ? ` · ${rep} ya reportadas a Yango` : ""}</summary>
    <p class="note" style="margin:8px 0">CONTAX dejó de intentar emitirlas. En enero, los que no nos dejaron trabajar se reportan a Yango con «📤 Reportar a Yango» (descarga la lista y los marca como reportados).</p>
    ${canEd ? `<div style="display:flex;gap:8px;margin:0 0 8px"><button class="btn" id="yf_repY" style="background:#B4453C;border-color:#B4453C;padding:6px 12px">📤 Reportar a Yango (marcados)</button></div>` : ""}
    <div style="overflow:auto;max-height:360px"><table style="font-size:12.5px"><thead><tr>${canEd ? '<th><input type="checkbox" id="yf_dsAll"></th>' : ""}<th>Repartidor</th><th>Semanas</th><th>Motivo</th><th>Quién / cuándo</th><th></th></tr></thead><tbody>
    ${Object.values(g).map(G => { const e = G.l[0].emi || {}; return `<tr>${canEd ? `<td><input type="checkbox" class="yf-ds" value="${escape(G.id)}"></td>` : ""}<td><b>${escape(G.nombre || "—")}</b><div style="color:var(--muted)">ID ${escape(G.id)}</div></td>
      <td>${G.l.map(x => escape(String(x.semana).replace(/G\d+$/, "")) + " · " + fmtBsY(x.importe)).join("<br>")}</td><td>${escape(String(e.motivo || "").replace(/^CONTAX desistió: /, ""))}${e.comentario ? `<div style="color:var(--muted)">${escape(e.comentario)}</div>` : ""}${e.reportadoYango ? `<div style="color:#B4453C;font-weight:600">Reportado a Yango ${escape(String(e.reportadoYango).slice(0, 10))}</div>` : ""}</td>
      <td style="color:var(--muted)">${escape(yfQuien(e.por))}<br>${fmtF(e.fecha || e.fechaISO)}</td><td>${canEd ? `<button class="mini" data-yfvol="${escape(G.id)}" title="Vuelve a la lista para emitir">↶ Volver</button>` : ""}</td></tr>`; }).join("")}
    </tbody></table></div></details>`;
}
function yfDesistir(clave) {
  const x0 = (YF.filas || []).find(x => x.id + "|" + x.semana === clave); if (!x0) return;
  const otras = YF.filas.filter(x => x.id === x0.id && !x.f && !x.desistida && x.cubierta);
  const bg = document.createElement("div");
  bg.style = "position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:110;display:flex;align-items:center;justify-content:center;padding:20px";
  bg.innerHTML = `<div style="background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:22px;width:520px;max-width:96vw;max-height:94vh;overflow:auto">
    <h3 style="margin:0 0 4px">Desistir de emitir</h3>
    <p style="color:var(--muted);margin:0 0 12px">${escape(x0.nombre)} · ID ${escape(x0.id)}. Estas facturas salen de la lista; el repartidor verá el motivo en su Portal.</p>
    <label>Motivo</label><select id="yd_mot">${YF_DESISTIR.map(m => `<option>${escape(m)}</option>`).join("")}</select>
    <label style="margin-top:10px">Comentario</label><textarea id="yd_com" rows="3" maxlength="300" placeholder="Ej.: le escribimos 3 veces por WhatsApp (05/12, 10/12, 15/12) y no respondió"></textarea>
    <label style="margin-top:10px">Semanas</label>
    <div id="yd_sem" style="display:grid;gap:4px;margin:4px 0 8px">${otras.map(x => `<label style="font-weight:400;display:flex;gap:8px;align-items:center;margin:0"><input type="checkbox" value="${escape(x.semana)}" checked> ${escape(String(x.semana).replace(/G\d+$/, ""))} · ${fmtBsY(x.importe)}</label>`).join("")}</div>
    <p class="msg" id="yd_msg" style="min-height:18px"></p>
    <div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn ghost" id="yd_no">Cancelar</button><button class="btn" id="yd_ok" style="background:#B4453C;border-color:#B4453C">Desistir</button></div></div>`;
  document.body.appendChild(bg);
  const $ = id => bg.querySelector("#" + id), msg = $("yd_msg");
  $("yd_no").onclick = () => bg.remove();
  $("yd_ok").onclick = async () => {
    const mot = $("yd_mot").value, comentario = $("yd_com").value.trim().slice(0, 300);
    const sem = [...bg.querySelectorAll("#yd_sem input:checked")].map(c => c.value);
    if (!sem.length) { msg.className = "msg err"; msg.textContent = "Marca al menos una semana."; return; }
    if (mot === "Otro" && !comentario) { msg.className = "msg err"; msg.textContent = "Escribe el motivo en el comentario."; return; }
    $("yd_ok").disabled = true; msg.className = "msg"; msg.innerHTML = `<span class="cx-spin"></span> Guardando…`;
    try {
      await yfConectar();
      const quien = String(auth.currentUser.email || ""), fechaISO = new Date().toISOString(), motivo = "CONTAX desistió: " + mot;
      for (const x of otras.filter(x => sem.includes(x.semana))) {
        const e = x.emi || {}, hist = (e.historial || []).concat([{ motivo, comentario, por: quien, fechaISO }]).slice(-20);
        const datos = { uid: x.uid || yfUid(x.id), id: x.id, nombre: x.nombre, semana: x.semana, estado: "noSePudo", desistida: true,
          motivo, comentario, por: quien, porNombre: (ME && ME.name) || quien, fecha: serverTimestamp(), fechaISO, historial: hist };
        const idDoc = e._id || yfUid(x.id + "_" + x.semana);
        await setDoc(doc(YF.db, "emisionContax", idDoc), datos);
        x.emi = { _id: idDoc, ...datos }; x.estado = "noSePudo"; x.desistida = true;
      }
      try { await setDoc(doc(collection(db, "bdlog")), { fechaISO, accion: "factura_yango_desistida", nombre: x0.nombre, detalle: mot + " · " + sem.join(", ") + (comentario ? " · " + comentario : ""), porUid: auth.currentUser.uid, porNombre: (ME && ME.name) || quien }); } catch (e) {}
      bg.remove(); paintFacturacion();
    } catch (e) { $("yd_ok").disabled = false; msg.className = "msg err"; msg.textContent = /permission|insufficient/i.test(e.message || "") ? "Tu usuario de CONTROL no es operador/admin." : (e.message || String(e)); }
  };
}
async function yfDesistidaVolver(id) {
  const l = (YF.filas || []).filter(x => x.id === id && x.desistida && x.emi && x.emi._id); if (!l.length) return;
  if (!confirm("¿Volver a poner en la lista para emitir las " + l.length + " facturas de " + (l[0].nombre || id) + "?")) return;
  await yfConectar();
  const quien = String(auth.currentUser.email || ""), fechaISO = new Date().toISOString();
  for (const x of l) { const up = { estado: "comentario", desistida: false, motivo: "", comentario: "Volvió a la lista para emitir", por: quien, fecha: serverTimestamp(), fechaISO, historial: (x.emi.historial || []).concat([{ motivo: "Volvió a la lista", comentario: "", por: quien, fechaISO }]).slice(-20) };
    await setDoc(doc(YF.db, "emisionContax", x.emi._id), up, { merge: true }); Object.assign(x.emi, up); x.desistida = false; x.estado = "porEmitir"; }
  try { await setDoc(doc(collection(db, "bdlog")), { fechaISO, accion: "factura_yango_desistida_vuelve", nombre: l[0].nombre, detalle: l.map(x => x.semana).join(", "), porUid: auth.currentUser.uid, porNombre: (ME && ME.name) || quien }); } catch (e) {}
  paintFacturacion();
}
async function yfReportarYango(ids) {
  const l = (YF.filas || []).filter(x => ids.includes(x.id) && x.desistida && x.emi && x.emi._id);
  if (!l.length) { alert("Marca al menos un repartidor de la lista de desistidas."); return; }
  const g = {}; l.forEach(x => (g[x.id] = g[x.id] || { id: x.id, nombre: x.nombre, cel: x.celular, nit: x.cli ? bdV(x.cli, "nit") : "", l: [] }).l.push(x));
  if (!confirm("Se descargará la lista de " + Object.keys(g).length + " repartidores para enviar a Yango y quedarán marcados como «Reportado a Yango».\n\n¿Continuar?")) return;
  const filas = [["ID Yango", "Nombre", "Celular", "NIT", "Semanas sin factura", "Importe total (Bs)", "Motivo", "Comentario"]]
    .concat(Object.values(g).map(G => [G.id, G.nombre, String(G.cel || "").replace(/^591/, ""), G.nit, G.l.map(x => String(x.semana).replace(/G\d+$/, "")).join(" "), G.l.reduce((s, x) => s + x.importe, 0).toFixed(2), String((G.l[0].emi || {}).motivo || "").replace(/^CONTAX desistió: /, ""), (G.l[0].emi || {}).comentario || ""]));
  const csv = "\ufeff" + filas.map(r => r.map(v => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"').join(";")).join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); a.download = "Reporte_a_Yango_" + todayISO() + ".csv"; a.click();
  await yfConectar(); const fechaISO = new Date().toISOString();
  for (const x of l) { await setDoc(doc(YF.db, "emisionContax", x.emi._id), { reportadoYango: fechaISO }, { merge: true }); x.emi.reportadoYango = fechaISO; }
  try { await setDoc(doc(collection(db, "bdlog")), { fechaISO, accion: "reporte_yango", nombre: "Facturación", detalle: Object.keys(g).length + " repartidores reportados a Yango: " + Object.values(g).map(G => G.nombre).join(", "), porUid: auth.currentUser.uid, porNombre: (ME && ME.name) || "" }); } catch (e) {}
  paintFacturacion();
}
// Lista agrupada: todas las facturas de un mismo cliente juntas (nombre y accesos una sola vez). Se ordena por los títulos.
const YF_ORD_EST = { porEmitir: 1, noSePudo: 2, observada: 3, revision: 4, preaprobada: 5, contax: 6, aprobada: 7 };
// v194 · Filtro por valores en los títulos de Facturas pendientes (como Google Sheets). FAC_UI.yfilt = { columna: [valores ocultos] }
const YF_COLS = { nombre: "Repartidor", semana: "Semana", importe: "Importe", estado: "Estado", com: "Comentarios" };
function yfValor(k, x, nom) {
  if (k === "nombre") return nom[String(x.id)] || "(Sin nombre)";
  if (k === "semana") return String(x.semana).replace(/G\d+$/, "");
  if (k === "importe") return fmtBsY(x.importe);
  if (k === "estado") return (YF_EST[x.estado] || [0, x.estado])[1] || "(Vacías)";
  const e = x.emi || {}; return String((e.estado === "noSePudo" && e.motivo ? e.motivo + " · " : "") + (e.comentario || "")).trim() || "(Vacías)";
}
function yfNombres(l) { const m = {}; l.forEach(x => { if (x.nombre && !m[String(x.id)]) m[String(x.id)] = x.nombre; }); return m; }
function yfFiltrar(l, menos) {
  const f = FAC_UI.yfilt || {}, ks = Object.keys(f).filter(k => k !== menos && f[k] && f[k].length); if (!ks.length) return l;
  const nom = yfNombres(l), oc = {}; ks.forEach(k => oc[k] = new Set(f[k]));
  return l.filter(x => ks.every(k => !oc[k].has(yfValor(k, x, nom))));
}
function yfAbrirFiltro(k, btn) {
  const base = yfFiltrar(YF.vista || [], k), nom = yfNombres(YF.vista || []), cuenta = {};
  base.forEach(x => { const v = yfValor(k, x, nom); cuenta[v] = (cuenta[v] || 0) + 1; });
  (FAC_UI.yfilt[k] || []).forEach(v => { if (!cuenta[v]) cuenta[v] = 0; });
  window.TablasNummeros.filtroValores(btn, { titulo: YF_COLS[k], cuenta, ocultos: FAC_UI.yfilt[k] || [],
    hayFiltros: Object.keys(FAC_UI.yfilt).some(c => (FAC_UI.yfilt[c] || []).length),
    alAceptar: oc => { FAC_UI.yfilt[k] = oc; paintFacturacion(); }, alQuitarTodo: () => { FAC_UI.yfilt = {}; paintFacturacion(); } });
}
function yfTablaGrupos(l, canEd, cred, comentario, fmtF) {
  const g = {}; l.forEach(x => (g[x.id] = g[x.id] || { id: x.id, l: [] }).l.push(x));
  const grupos = Object.values(g); grupos.forEach(G => { G.l.sort((a, b) => yfSemN(a.semana) - yfSemN(b.semana)); G.nombre = (G.l.find(x => x.nombre) || {}).nombre || ""; G.cli = G.l[0].cli;
    G.bs = G.l.reduce((s, x) => s + x.importe, 0); G.sem = yfSemN(G.l[0].semana); G.est = Math.min(...G.l.map(x => YF_ORD_EST[x.estado] || 9)); });
  const k = FAC_UI.yord, d = FAC_UI.ydir, porNom = (a, b) => yfNorm(a.nombre || "zzz").localeCompare(yfNorm(b.nombre || "zzz"));
  const cmp = { nombre: porNom, semana: (a, b) => a.sem - b.sem, importe: (a, b) => a.bs - b.bs, estado: (a, b) => a.est - b.est, cant: (a, b) => a.l.length - b.l.length }[k] || porNom;
  grupos.sort((a, b) => d * cmp(a, b) || porNom(a, b));
  const tfb = key => YF_COLS[key] ? `<button type="button" class="tf-btn${(FAC_UI.yfilt[key] || []).length ? " on" : ""}" data-yftf="${key}" title="Filtrar por valores">▾</button>` : "";
  const th = (key, t, der) => `<th data-yford="${key}" style="cursor:pointer;user-select:none;white-space:nowrap${der ? ";text-align:right" : ""}" title="Ordenar">${t} <span style="color:${k === key ? "var(--brand,#235347)" : "var(--muted)"}">${k === key ? (d > 0 ? "▲" : "▼") : "↕"}</span>${tfb(key)}</th>`;
  let n = 0; const vis = []; for (const G of grupos) { if (n >= 500) break; vis.push(G); n += G.l.length; }
  // Accesos SIN compactos debajo del nombre (2 por línea)
  const acc = c => !c || !canEd ? "" : `<div class="yf-acc">${[["NIT", bdV(c, "nit")], ["Usuario", bdV(c, "usuario")], ["Contraseña", bdV(c, "password")], ["SIAT", bdV(c, "passSiat")]].filter(y => y[1])
    .map(([t, val]) => `<span><em>${t}</em> <b class="mono">${escape(val)}</b><button class="mini yf-cp" type="button" data-v="${escape(val)}" title="Copiar">📋</button></span>`).join("")}</div>`;
  const filaHTML = (G, x, j, gi) => {
    const prim = j === 0, rs = G.l.length > 1 ? ` rowspan="${G.l.length}"` : "";
    return `<tr>
      ${prim ? `<td class="mono yf-n"${rs}>${gi + 1}</td><td class="yf-rep"${rs}><b>${escape(G.nombre || "—")}</b>${G.cli ? fichaOjo(bdV(G.cli, "nit")) : ""}${G.l.length > 1 ? ` <span class="yf-cant">${G.l.length} facturas · ${fmtBsY(G.bs)}</span>` : ""}<div style="color:var(--muted);font-size:12px">ID ${escape(G.id)}${x.celular ? " · " + escape(String(x.celular).replace(/^591/, "")) : ""}${G.cli ? " · " + escape(bdV(G.cli, "nombre")) : ""}</div>${acc(G.cli)}</td>` : ""}
      <td style="white-space:nowrap">${escape(String(x.semana).replace(/G\d+$/, ""))}${x.tipo === "retenido" ? `<div style="color:var(--muted);font-size:12px">Pagado sin factura</div>` : x.tipo === "enviado" ? `<div style="color:var(--muted);font-size:12px">Enviado a pagar</div>` : x.tipo === "hoja" ? `<div style="color:var(--muted);font-size:12px">Sistema anterior · sin pago registrado</div>` : ""}</td>
      <td class="mono" style="text-align:right;white-space:nowrap"><b>${fmtBsY(x.importe)}</b></td>
      <td>${yfChip(x.estado)}${x.f ? `<div class="mono" style="font-size:12px;margin-top:3px">${x.f.numero ? "N.º " + escape(String(x.f.numero)) + " · " : ""}${fmtF(x.f.fechaEmision)}${x.f.origen === "contax" ? `<br><span style="color:var(--muted)">por ${escape(yfQuien(x.f.registradoPor))}</span>` : ""}</div>` : ""}</td>
      <td style="font-size:13px;min-width:140px">${comentario(x)}</td>
      <td>${!x.f && canEd ? `<div style="display:flex;gap:6px;flex-wrap:nowrap"><button class="btn" style="padding:5px 10px;font-size:12px;white-space:nowrap" data-yfem="${escape(x.id + "|" + x.semana)}">Marcar emitida</button><button class="btn ghost" style="padding:5px 10px;font-size:12px;white-space:nowrap" data-yfno="${escape(x.id + "|" + x.semana)}">No se pudo ▾</button><button class="btn ghost" style="padding:5px 10px;font-size:12px;white-space:nowrap;color:#B4453C" data-yfdst="${escape(x.id + "|" + x.semana)}" title="Dejar de intentar emitir (no responde, no da acceso, no pagó el mes siguiente)">Desistir</button></div>${x.cli && !x.cliActivo ? `<div style="font-size:11px;color:#b7791f;margin-top:3px">De baja hoy: pagó hasta ${escape(recPeriodoTxt(x.cubre))}</div>` : ""}` : x.f && x.f.origen === "contax" && x.f._id && canEd ? `<button class="btn ghost" style="padding:5px 10px;font-size:12px;white-space:nowrap" data-yfdes="${escape(x.id + "|" + x.semana)}" title="Se marcó por error: vuelve a «Por emitir»">↶ Deshacer emitida</button>` : ""}</td></tr>`;
  };
  const css = `<style>
    .yf-tab{border-collapse:collapse;width:100%}
    .yf-tab tbody tr:hover{background:transparent}
    .yf-tab tbody.yf-g{border-top:2px solid #8EB69B}
    .yf-tab tbody.yf-g td{vertical-align:middle}
    .yf-tab tbody.yf-g:nth-of-type(even) td{background:rgba(142,182,155,.16)}
    .yf-tab tbody.yf-g:hover td{background:rgba(142,182,155,.30)}
    .yf-tab td.yf-n,.yf-tab td.yf-rep{vertical-align:top}
    .yf-tab td.yf-n{border-left:4px solid #235347;font-weight:700;color:#235347}
    html.dark .yf-tab td.yf-n{border-left-color:#8EB69B;color:#8EB69B}
    .yf-tab td.yf-rep{width:380px;min-width:300px;max-width:420px}
    .yf-cant{display:inline-block;padding:1px 8px;border-radius:999px;font-size:11px;font-weight:700;background:#235347;color:#DAF1DE;vertical-align:middle}
    .yf-acc{display:flex;flex-wrap:wrap;gap:3px 14px;margin-top:6px;font-size:12px}
    .yf-acc span{display:flex;gap:4px;align-items:center;max-width:100%}
    .yf-acc b{word-break:break-all}
    .yf-acc em{font-style:normal;color:var(--muted)}
    .yf-acc .mini{padding:0 4px;font-size:11px}
  </style>`;
  return `${css}<div style="overflow:auto"><table class="yf-tab" data-tbl-no><thead><tr>${th("cant", "#")}${th("nombre", canEd ? "Repartidor y accesos SIN (A-Z)" : "Repartidor (A-Z)")}${th("semana", "Semana")}${th("importe", "Importe", 1)}${th("estado", "Estado")}<th style="white-space:nowrap">Comentarios${tfb("com")}</th><th></th></tr></thead>
    ${vis.map((G, gi) => `<tbody class="yf-g">${G.l.map((x, j) => filaHTML(G, x, j, gi)).join("")}</tbody>`).join("") || `<tbody><tr><td colspan="7" style="color:var(--muted)">Nada con estos filtros. 🎉</td></tr></tbody>`}
    </table></div>${n < l.length ? `<p style="color:var(--muted)">Se muestran las primeras ${n} facturas; usa el buscador.</p>` : ""}`;
}
document.addEventListener("keydown", e => { if (e.key === "Escape" && FAC_UI.yfull && el("yf_caja") && !document.querySelector("#yn_mot")) { FAC_UI.yfull = false; paintFacturacion(); } });
async function renderFacturacion() {
  el("v-facturacion").innerHTML = `<h1>Facturación</h1><p class="lead"><span class="cx-spin"></span> Cargando…</p>`;
  await ltLoad();
  paintFacturacion();
}
function paintFacturacion() {
  const canEdit = canEditClientes();
  const todos = LT_DATA.filter(r => recCatDe(r) === "facturacion");
  const periodos = [...new Set(todos.map(recPeriodoKey).filter(Boolean))].sort().reverse();
  if (!FAC_UI.per) {
    const hoy = new Date(); const actual = hoy.getFullYear() + "-" + String(hoy.getMonth() + 1).padStart(2, "0");
    FAC_UI.per = periodos.includes(actual) ? actual : (periodos.find(k => k <= actual) || periodos[0] || "");
  }
  const q = FAC_UI.q.toLowerCase();
  const filtQ = l => (l = l.filter(r => fijoOk(r.nit)), q ? l.filter(r => [r.clienteNombre, r.nit, r.clienteCelular, r.detalleServicio, r.idcli, r.clienteId].join(" ").toLowerCase().includes(q)) : l);
  let body = "";
  if (FAC_UI.tab === "activos") {
    const list = filtQ(todos.filter(r => recPeriodoKey(r) === FAC_UI.per)).sort((a, b) => String(a.clienteNombre || "").localeCompare(String(b.clienteNombre || "")));
    const fact = list.filter(r => r.estadoFactura === "facturado").length;
    body = `
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px;align-items:center">
        <label style="margin:0">Mes:</label>
        <select id="fac_per">${periodos.map(k => `<option value="${k}" ${k === FAC_UI.per ? "selected" : ""}>${recPeriodoTxt(k)}</option>`).join("") || `<option value="">Sin datos</option>`}</select>
        <input id="fac_q" placeholder="Buscar suscriptor, NIT, celular…" value="${escape(FAC_UI.q)}" style="flex:1;min-width:200px">
      </div>
      <div class="kpis">
        <div class="kpi"><div class="n">${list.length}</div><div class="l">Pagaron la suscripción de facturación · ${escape(recPeriodoTxt(FAC_UI.per))}</div></div>
        <div class="kpi"><div class="n" style="color:var(--ok)">${fact}</div><div class="l">Marcados «Facturado»</div></div>
        <div class="kpi"><div class="n" style="color:var(--warn)">${list.length - fact}</div><div class="l">Sin marcar</div></div>
      </div>
      <p class="note" style="margin:0 0 10px">Cada fila es un pago de la suscripción de facturación de ese mes. «Facturado» se marca a mano en la columna Factura y no tiene relación con la lista de Repartidores Yango.</p>
      <div style="overflow:auto"><table><thead><tr><th>#</th><th>Suscriptor</th><th>Celular</th><th>Servicio</th><th>Fecha pago</th><th>Factura</th></tr></thead><tbody>
      ${list.map((r, i) => `<tr><td class="mono">${i + 1}</td>
        <td><b>${escape(r.clienteNombre || "—")}</b>${fichaOjo(r.nit)}<div style="color:var(--muted);font-size:12px">NIT ${escape(String(r.nit || "—"))}${r.clienteId ? " · ID " + escape(String(r.clienteId)) : ""}</div></td>
        <td>${escape(r.clienteCelular || "—")}</td>
        <td>${escape(r.detalleServicio || r.servicio || "—")}</td>
        <td class="mono">${escape(r.fechaPago || r.fecha || fmtFecha(r.fechaISO))}</td>
        <td>${ltFila(r, "estadoFactura", ESTADOS_FACTURA, canEdit)}</td></tr>`).join("") || `<tr><td colspan="6" style="color:var(--muted)">No hay suscriptores para este mes.</td></tr>`}
      </tbody></table></div>`;
  } else {
    body = FAC_UI.tab === "mes" ? yfMesHTML() : yfHTML();
    if ((!YF.filas || Date.now() - YF.at > 10 * 60e3) && !YF.err && !YF.cargando) yfCargar().then(() => { if (FAC_UI.tab !== "activos") paintFacturacion(); }, () => paintFacturacion());
  }
  const sc = el("yf_caja") ? el("yf_caja").scrollTop : 0;
  el("v-facturacion").innerHTML = `<h1>Facturación</h1>
    <div class="subtabs" id="factabs">
      <button class="subtab ${FAC_UI.tab === "pendientes" ? "on" : ""}" data-tab="pendientes">Facturas pendientes</button>
      <button class="subtab ${FAC_UI.tab === "mes" ? "on" : ""}" data-tab="mes">Facturas por mes</button>
      <button class="subtab ${FAC_UI.tab === "activos" ? "on" : ""}" data-tab="activos">Suscriptores Activos</button>
    </div>${body}`;
  if (el("yf_caja")) el("yf_caja").scrollTop = sc;
  el("v-facturacion").querySelectorAll("#factabs .subtab").forEach(b => b.onclick = () => { FAC_UI.tab = b.dataset.tab; paintFacturacion(); });
  if (el("yf_full")) el("yf_full").onclick = () => { FAC_UI.yfull = !FAC_UI.yfull; paintFacturacion(); };
  if (el("yf_cont")) el("yf_cont").onchange = e => { FAC_UI.ycont = e.target.value; paintFacturacion(); };
  if (el("yf_ver")) el("yf_ver").onchange = e => { FAC_UI.yver = e.target.value; paintFacturacion(); };
  if (el("yf_mtipo")) el("yf_mtipo").onchange = e => { FAC_UI.ymtipo = e.target.value; paintFacturacion(); };
  if (el("yf_tipo")) el("yf_tipo").onchange = e => { FAC_UI.ytipo = e.target.value; paintFacturacion(); };
  el("v-facturacion").querySelectorAll("[data-yford]").forEach(t => t.onclick = () => { const k = t.dataset.yford; if (FAC_UI.yord === k) FAC_UI.ydir = -FAC_UI.ydir; else { FAC_UI.yord = k; FAC_UI.ydir = k === "nombre" || k === "semana" ? 1 : -1; } paintFacturacion(); });
  el("v-facturacion").querySelectorAll("[data-yftf]").forEach(b => b.onclick = ev => { ev.stopPropagation(); ev.preventDefault(); yfAbrirFiltro(b.dataset.yftf, b); });
  if (el("yf_sinf")) el("yf_sinf").onclick = ev => { ev.preventDefault(); FAC_UI.yfilt = {}; paintFacturacion(); };
  el("v-facturacion").querySelectorAll("[data-yfres]").forEach(b => b.onclick = () => { FAC_UI.yres = b.dataset.yfres; FAC_UI.yresAb = true; paintFacturacion(); });
  if (el("yf_res")) el("yf_res").ontoggle = e => { FAC_UI.yresAb = e.target.open; };
  el("v-facturacion").querySelectorAll("[data-yfem]").forEach(b => b.onclick = () => yfMarcarEmitida(b.dataset.yfem, b));
  el("v-facturacion").querySelectorAll("[data-yfdes]").forEach(b => b.onclick = () => yfDeshacerEmitida(b.dataset.yfdes, b));
  el("v-facturacion").querySelectorAll("[data-yfno]").forEach(b => b.onclick = () => yfNoEmitida(b.dataset.yfno));
  el("v-facturacion").querySelectorAll("[data-yfdst]").forEach(b => b.onclick = () => yfDesistir(b.dataset.yfdst));
  el("v-facturacion").querySelectorAll("[data-yfvol]").forEach(b => b.onclick = () => yfDesistidaVolver(b.dataset.yfvol).catch(e => alert(e.message || e)));
  if (el("yf_dsAll")) el("yf_dsAll").onchange = e => el("v-facturacion").querySelectorAll(".yf-ds").forEach(c => c.checked = e.target.checked);
  if (el("yf_repY")) el("yf_repY").onclick = () => yfReportarYango([...el("v-facturacion").querySelectorAll(".yf-ds:checked")].map(c => c.value)).catch(e => alert(e.message || e));
  el("v-facturacion").querySelectorAll("[data-yfanu]").forEach(b => b.onclick = () => yfYaAnulada(b.dataset.yfanu, b));
  el("v-facturacion").querySelectorAll(".yf-cp").forEach(b => b.onclick = () => { try { navigator.clipboard.writeText(b.dataset.v); b.textContent = "✓"; setTimeout(() => { b.textContent = "📋"; }, 1200); } catch (e) {} });
  if (el("yf_rec")) el("yf_rec").onclick = () => { YF.err = ""; YF.filas = null; paintFacturacion(); yfCargar(true).then(() => paintFacturacion(), () => paintFacturacion()); };
  if (el("fac_per")) el("fac_per").onchange = e => { FAC_UI.per = e.target.value; paintFacturacion(); };
  if (el("fac_q")) el("fac_q").oninput = e => { FAC_UI.q = e.target.value; clearTimeout(FAC_UI._t); FAC_UI._t = setTimeout(() => { paintFacturacion(); const x = el("fac_q"); if (x) { x.focus(); x.setSelectionRange(x.value.length, x.value.length); } }, 250); };
  ltBindEstados(el("v-facturacion"), paintFacturacion);
}

// ============================================================
//  MÓDULO CALENDARIO (Operaciones) — agenda del equipo
//  Colección Firestore: "eventos"
// ============================================================
let EVENTOS = [], evLoaded = false, calYear = 0, calMonth = 0, calSubtab = "cal", calTarFiltro = "todas";
const EV_TIPOS = [
  ["tarea",       "Tarea",            "#235347"],
  ["vencimiento", "Vencimiento",      "#B4453C"],
  ["turno",       "Turno de atención","#2E7D5B"],
  ["clase",       "Clase / curso",    "#7A5AA6"],
  ["reunion",     "Reunión",          "#C77C2E"],
  ["otro",        "Otro",             "#5E7A70"]
];
function evColor(t) { const f = EV_TIPOS.find(x => x[0] === t); return f ? f[2] : "#5E7A70"; }
function evTipoLbl(t) { const f = EV_TIPOS.find(x => x[0] === t); return f ? f[1] : "Otro"; }
const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
const DIAS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

async function evLoad() {
  try {
    const snap = await getDocs(collection(db, "eventos"));
    EVENTOS = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    EVENTOS.sort((a, b) => (a.fechaISO + (a.hora || "")).localeCompare(b.fechaISO + (b.hora || "")));
    evLoaded = true;
  } catch (e) { EVENTOS = []; }
}
// Eventos que se repiten (como Google Calendar): diario, semanal, mensual o anual, desde su fecha y hasta «repiteHasta» (opcional).
// Cada vez que se termina una repetición se guarda en «hechas» { "aaaa-mm-dd": { por, at } }.
const EV_REPITE = [["", "No se repite"], ["diario", "Todos los días"], ["laboral", "De lunes a viernes"], ["semanal", "Cada semana (mismo día)"], ["mensual", "Cada mes (mismo día)"], ["anual", "Cada año"]];
function evDiaDe(iso) { const [y, m, d] = String(iso).split("-").map(Number); return new Date(y, m - 1, d); }
function evOcurre(e, iso) {
  if (!e.repite) return e.fechaISO === iso;
  if (!e.fechaISO || iso < e.fechaISO || (e.repiteHasta && iso > e.repiteHasta)) return false;
  const a = evDiaDe(e.fechaISO), b = evDiaDe(iso);
  if (e.repite === "diario") return true;
  if (e.repite === "laboral") return b.getDay() > 0 && b.getDay() < 6;
  if (e.repite === "semanal") return Math.round((b - a) / 86400000) % 7 === 0;
  // Mensual: el mismo día; si el mes es más corto (ej. 31), el último día del mes
  const ultimo = new Date(b.getFullYear(), b.getMonth() + 1, 0).getDate(), dia = Math.min(a.getDate(), ultimo);
  if (e.repite === "mensual") return b.getDate() === dia;
  if (e.repite === "anual") return b.getMonth() === a.getMonth() && b.getDate() === dia;
  return false;
}
function evHecha(e, iso) { return e.repite ? !!(e.hechas && e.hechas[iso]) : !!e.done; }
// v196 · Día hábil: sábados, domingos y feriados de Bolivia (nacionales + 24/09 Santa Cruz). Si un feriado fijo cae domingo, se descansa el lunes.
function evIso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function evMasDias(iso, n) { const d = evDiaDe(iso); d.setDate(d.getDate() + (Number(n) || 0)); return evIso(d); }
function evPascua(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1; return new Date(y, mes - 1, dia); }
const EV_FER = {};
function evFeriados(y) {
  if (EV_FER[y]) return EV_FER[y];
  const S = new Set();
  ["01-01", "01-22", "05-01", "06-21", "08-06", "09-24", "11-02", "12-25"].forEach(md => { const iso = y + "-" + md; S.add(iso); if (evDiaDe(iso).getDay() === 0) S.add(evMasDias(iso, 1)); });
  const pas = evIso(evPascua(y)); [-48, -47, -2, 60].forEach(n => S.add(evMasDias(pas, n))); // Carnaval (lunes y martes), Viernes Santo, Corpus Christi
  return (EV_FER[y] = S);
}
function evEsHabil(iso) { const d = evDiaDe(iso), w = d.getDay(); return w > 0 && w < 6 && !evFeriados(d.getFullYear()).has(iso); }
function evSigHabil(iso) { let x = iso, n = 0; while (!evEsHabil(x) && n++ < 15) x = evMasDias(x, 1); return x; }
// Fechas reales de una repetición: inicio y fecha límite (plazoDias después), corridas al siguiente día hábil si «habil»
function evRango(e, nominal) {
  const ini = e.habil ? evSigHabil(nominal) : nominal;
  let vence = e.plazoDias > 0 ? evMasDias(nominal, e.plazoDias) : ini;
  // Cada mes: el plazo es el mismo DÍA del mes (ej. del 25 al 30; en febrero, hasta el 28)
  if (e.plazoDias > 0 && e.repite === "mensual" && e.fechaISO) {
    const a = evDiaDe(e.fechaISO), b = evDiaDe(evMasDias(e.fechaISO, e.plazoDias)), n = evDiaDe(nominal);
    const meses = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth(), m0 = new Date(n.getFullYear(), n.getMonth() + meses, 1);
    vence = evIso(new Date(m0.getFullYear(), m0.getMonth(), Math.min(b.getDate(), new Date(m0.getFullYear(), m0.getMonth() + 1, 0).getDate())));
  }
  if (e.habil) vence = evSigHabil(vence);
  return { ini, vence: vence < ini ? ini : vence };
}
// Copias de cada repetición entre dos fechas (para el calendario y los próximos eventos).
// Entra si su plazo (inicio → fecha límite) toca el rango. fechaISO = inicio real, venceISO = fecha límite, _occ = día nominal (clave de «hechas»).
function evEntre(desde, hasta) {
  const out = [];
  EVENTOS.forEach(e => {
    if (!e.fechaISO) return;
    if (!e.repite) { const r = evRango(e, e.fechaISO); if (r.ini <= hasta && r.vence >= desde) out.push(Object.assign({}, e, { fechaISO: r.ini, venceISO: r.vence })); return; }
    const atras = evMasDias(desde, -((Number(e.plazoDias) || 0) + 10));
    for (let d = evDiaDe(atras > e.fechaISO ? atras : e.fechaISO), fin = evDiaDe(hasta); d <= fin; d.setDate(d.getDate() + 1)) {
      const iso = evIso(d);
      if (!evOcurre(e, iso)) continue;
      const r = evRango(e, iso); if (r.ini > hasta || r.vence < desde) continue;
      const h = (e.hechas || {})[iso]; out.push(Object.assign({}, e, { fechaISO: r.ini, venceISO: r.vence, _occ: iso, done: !!h, terminadoPor: h ? h.por : "", terminadoAt: h ? h.at : 0 }));
    }
  });
  return out.sort((a, b) => (a.fechaISO + (a.hora || "")).localeCompare(b.fechaISO + (b.hora || "")));
}
function evFechaTxt(iso) { return iso ? iso.split("-").reverse().join("/") : "—"; }
function evPlazoTxt(e) { return e.venceISO && e.venceISO !== e.fechaISO ? "Del " + evFechaTxt(e.fechaISO) + " al " + evFechaTxt(e.venceISO) : "Para el " + evFechaTxt(e.fechaISO); }
// Repinta lo que esté abierto después de terminar o reabrir una tarea
function evRepintar() {
  const vis = id => el(id) && el(id).offsetParent !== null;
  if (vis("v-ficha")) paintFicha(); else if (vis("v-calendario")) paintCalendario();
  if (vis("v-inicio")) inicioTareasPintar();
  if (el("av_cal")) avCalMostrar();
}
// Tarea que se repite: la repetición pendiente más antigua (desde hace 60 días) o la próxima
function evPendiente(e) {
  const d = new Date(); d.setDate(d.getDate() - 60); const desde = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const h = new Date(); h.setDate(h.getDate() + 400); const hasta = h.getFullYear() + "-" + String(h.getMonth() + 1).padStart(2, "0") + "-" + String(h.getDate()).padStart(2, "0");
  return evEntre(desde, hasta).find(x => x.id === e.id && !x.done) || null;
}
function evRepiteTxt(e) { const r = EV_REPITE.find(x => x[0] === e.repite); return e.repite && r ? "🔁 " + r[1] + (e.repiteHasta ? " hasta el " + e.repiteHasta.split("-").reverse().join("/") : "") : ""; }
// Enlace para copiarlo al Google Calendar propio (así avisa en el celular)
function evGoogleUrl(e) {
  const f = String(e.fechaISO).replace(/-/g, ""), sig = evDiaDe(e.fechaISO); sig.setDate(sig.getDate() + 1);
  const f2 = sig.getFullYear() + String(sig.getMonth() + 1).padStart(2, "0") + String(sig.getDate()).padStart(2, "0");
  let fechas = f + "/" + f2;
  if (e.hora) { const [h, m] = e.hora.split(":").map(Number), fin = h * 60 + m + 60; fechas = f + "T" + String(h).padStart(2, "0") + String(m).padStart(2, "0") + "00/" + f + "T" + String(Math.min(23, Math.floor(fin / 60))).padStart(2, "0") + String(fin >= 1440 ? 59 : fin % 60).padStart(2, "0") + "00"; }
  const regla = { diario: "FREQ=DAILY", laboral: "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR", semanal: "FREQ=WEEKLY", mensual: "FREQ=MONTHLY", anual: "FREQ=YEARLY" }[e.repite];
  const p = new URLSearchParams({ action: "TEMPLATE", text: e.titulo || "", dates: fechas, ctz: "America/La_Paz", details: [e.cliente ? "Cliente: " + e.cliente : "", e.nota || "", "Panel NUMMEROS"].filter(Boolean).join("\n") });
  if (regla) p.set("recur", "RRULE:" + regla + (e.repiteHasta ? ";UNTIL=" + e.repiteHasta.replace(/-/g, "") : ""));
  return "https://calendar.google.com/calendar/render?" + p.toString();
}
function todayISO() { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function isoOf(y, m, d) { return y + "-" + String(m + 1).padStart(2, "0") + "-" + String(d).padStart(2, "0"); }

async function renderCalendario() {
  el("v-calendario").innerHTML = `<h1>Calendario</h1><p class="lead"><span class="cx-spin"></span> Cargando agenda…</p>`;
  await evLoad();
  if (!calYear) { const d = new Date(); calYear = d.getFullYear(); calMonth = d.getMonth(); }
  paintCalendario();
}

function evFechaTs(t) { if (!t) return ""; try { const d = t.toDate ? t.toDate() : new Date(t.seconds ? t.seconds * 1000 : t); return isNaN(d) ? "" : d.toLocaleString("es-BO", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }); } catch (e) { return ""; } }
const EV_ICO_OK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>';
const EV_ICO_RE = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>';
async function evTerminar(id, terminar, occ) {
  const e = EVENTOS.find(x => x.id === id); if (!e) return;
  if (e.repite) {
    occ = occ || (evPendiente(e) || {})._occ; if (!occ) return;
    const h = Object.assign({}, e.hechas || {});
    if (terminar) h[occ] = { por: (ME && (ME.name || ME.email)) || "", at: Date.now() }; else delete h[occ];
    try { await updateDoc(doc(db, "eventos", id), { hechas: h }); e.hechas = h; evRepintar(); } catch (err) { alert("No se pudo actualizar: " + (err.code || err.message)); }
    return;
  }
  const datos = terminar
    ? { done: true, terminadoPor: (ME && (ME.name || ME.email)) || "", terminadoPorUid: (ME && ME.uid) || "", terminadoAt: Date.now() }
    : { done: false, terminadoPor: "", terminadoPorUid: "", terminadoAt: 0, reabiertoPor: (ME && (ME.name || ME.email)) || "", reabiertoAt: Date.now() };
  try { await setDoc(doc(db, "eventos", id), datos, { merge: true }); Object.assign(e, datos); evRepintar(); } catch (err) { alert("No se pudo actualizar: " + (err.code || err.message)); }
}
// Subpestañas Tareas pendientes / Tareas terminadas (registro de avance del equipo)
// Una tarea (para la lista del calendario y para la Ficha del cliente)
function calTareaFila(e, hechas, hoy) {
    const vencida = !hechas && e.fechaISO && (e.venceISO || e.fechaISO) < hoy;
    const paraMi = e.asignadoUid && ME && e.asignadoUid === ME.uid;
    return `<div class="ev-row" style="border-left:3px solid ${hechas ? "#2E7D5B" : vencida ? "#B4453C" : evColor("tarea")}">
      <div style="flex:1;min-width:0">
        <div style="font-weight:600;${hechas ? "opacity:.75" : ""}">${escape(e.titulo || "")}</div>
        ${e.asignadoUid ? `<div style="margin:3px 0"><span class="badge ${paraMi ? "danger" : "mut"}" style="display:inline-flex;align-items:center;gap:4px"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/></svg>Asignada a ${paraMi ? "ti" : escape(e.asignadoNombre || "—")}</span>${e.asignadoPor ? ` <span style="font-size:11.5px;color:var(--muted)">por ${escape(e.asignadoPor)}</span>` : ""}</div>` : ""}
        ${e.cliente ? `<div style="font-size:12px;color:var(--muted)">Cliente: ${escape(e.cliente)}${e.clienteNit ? " · NIT " + escape(e.clienteNit) : ""}</div>` : ""}
        ${e.nota ? `<div style="font-size:12.5px;margin-top:3px">${escape(e.nota)}</div>` : ""}
        <div style="font-size:12px;color:var(--muted);margin-top:5px">${escape(evPlazoTxt(e))}${vencida ? ' · <b style="color:#B4453C">Atrasada</b>' : ""}${e.repite ? " · " + escape(evRepiteTxt(e)) : ""}
          · Creada por <b>${escape(e.createdByNombre || "—")}</b>${evFechaTs(e.createdAt) ? " el " + escape(evFechaTs(e.createdAt)) : ""}${e.origen === "recepcion" ? " · desde Recepción" : ""}</div>
        ${hechas ? `<div style="font-size:12px;color:#2E7D5B;margin-top:2px">Terminada por <b>${escape(e.terminadoPor || "—")}</b>${e.terminadoAt ? " el " + escape(evFechaTs(e.terminadoAt)) : ""}</div>` : ""}
      </div>
      <div style="display:flex;gap:6px;flex-shrink:0;align-items:flex-start">
        ${hechas
          ? `<button class="mini ev-reab" data-id="${e.id}" data-occ="${e._occ || ""}" style="display:inline-flex;align-items:center;gap:5px">${EV_ICO_RE}Reabrir</button>`
          : `<button class="btn ev-term" data-id="${e.id}" data-occ="${e._occ || ""}" style="display:inline-flex;align-items:center;gap:6px;padding:6px 12px;background:#2E7D5B;border-color:#2E7D5B;color:#fff">${EV_ICO_OK}${escape(e.textoHecho || "Terminar")}</button>
             <button class="mini ev-edit" data-id="${e.id}">Editar</button>`}
      </div></div>`;
}
function calTareasHTML(hechas) {
  let L = EVENTOS.filter(e => e.tipo === "tarea" && !e.repite && !!e.done === hechas).map(e => { const r = evRango(e, e.fechaISO || ""); return Object.assign({}, e, { fechaISO: r.ini, venceISO: r.vence }); });
  // Tareas que se repiten: pendientes = su próxima repetición; terminadas = cada repetición hecha
  EVENTOS.filter(e => e.tipo === "tarea" && e.repite).forEach(e => {
    if (hechas) Object.keys(e.hechas || {}).forEach(iso => { const h = e.hechas[iso]; L.push(Object.assign({}, e, { fechaISO: iso, _occ: iso, done: true, terminadoPor: h.por, terminadoAt: h.at })); });
    else { const p = evPendiente(e); if (p) L.push(p); }
  });
  const uid = ME && ME.uid;
  const nMias = L.filter(e => e.asignadoUid === uid).length, nYo = L.filter(e => e.createdByUid === uid).length, nSin = L.filter(e => !e.asignadoUid).length;
  if (calTarFiltro === "mias") L = L.filter(e => e.asignadoUid === uid);
  else if (calTarFiltro === "creadas") L = L.filter(e => e.createdByUid === uid);
  else if (calTarFiltro === "sin") L = L.filter(e => !e.asignadoUid);
  if (hechas) L.sort((a, b) => (b.terminadoAt || 0) - (a.terminadoAt || 0)); else L.sort((a, b) => String(a.fechaISO).localeCompare(String(b.fechaISO)));
  const hoy = todayISO();
  const filas = L.map(e => calTareaFila(e, hechas, hoy)).join("");
  return `<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin:14px 0 10px">
      <p class="lead" style="margin:0">${hechas ? "Registro de todo lo que el equipo ya terminó, con quién lo hizo y cuándo." : "Tareas por hacer del equipo. Al terminar una, dale a Terminar y queda en el registro de Tareas terminadas."}</p>
      ${hechas ? "" : '<button class="btn" id="ev_newt">+ Nueva tarea</button>'}
    </div>
    <div class="subtabs" id="tarfil" style="margin:0 0 10px">
      <button class="subtab ${calTarFiltro === "todas" ? "on" : ""}" data-tf="todas">Todas</button>
      <button class="subtab ${calTarFiltro === "mias" ? "on" : ""}" data-tf="mias">Asignadas a mí (${nMias})</button>
      <button class="subtab ${calTarFiltro === "creadas" ? "on" : ""}" data-tf="creadas">Creadas por mí (${nYo})</button>
      <button class="subtab ${calTarFiltro === "sin" ? "on" : ""}" data-tf="sin">Sin asignar (${nSin})</button>
    </div>
    ${filas || `<p class="note">${hechas ? "No hay tareas terminadas en este filtro." : "No hay tareas pendientes en este filtro."}</p>`}`;
}

function paintCalendario() {
  const canEdit = canEditClientes() || true; // todo el equipo activo puede agendar
  const first = new Date(calYear, calMonth, 1);
  let startDow = (first.getDay() + 6) % 7; // lunes = 0
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const today = todayISO();
  const delMes = evEntre(isoOf(calYear, calMonth, 1), isoOf(calYear, calMonth, daysInMonth));

  const leyenda = EV_TIPOS.map(([k, l, c]) => `<span style="display:inline-flex;align-items:center;gap:5px;margin-right:12px;font-size:12px;color:var(--muted)"><span style="width:10px;height:10px;border-radius:3px;background:${c};display:inline-block"></span>${l}</span>`).join("");

  let cells = "";
  for (let i = 0; i < startDow; i++) cells += `<div class="cal-cell cal-empty"></div>`;
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = isoOf(calYear, calMonth, d);
    const evs = delMes.filter(e => e.fechaISO === iso || e.venceISO === iso);
    const isToday = iso === today;
    const chips = evs.slice(0, 3).map(e => `<div class="cal-chip" title="${escape((e.hora ? e.hora + ' · ' : '') + (e.titulo || ''))}" style="border-left:3px solid ${evColor(e.tipo)};${e.done ? 'opacity:.5;text-decoration:line-through' : ''}">${e.venceISO === iso && e.fechaISO !== iso ? '<b>Vence:</b> ' : ''}${e.hora ? `<b>${escape(e.hora)}</b> ` : ''}${escape(e.titulo || '')}</div>`).join("");
    const more = evs.length > 3 ? `<div class="cal-more">+${evs.length - 3} más</div>` : "";
    cells += `<div class="cal-cell${isToday ? ' cal-today' : ''}" data-day="${iso}">
      <div class="cal-dnum">${d}</div>${chips}${more}</div>`;
  }

  // Próximos eventos (desde hoy, 40 días)
  const limit = new Date(); limit.setDate(limit.getDate() + 40); const limitISO = limit.getFullYear() + "-" + String(limit.getMonth() + 1).padStart(2, "0") + "-" + String(limit.getDate()).padStart(2, "0");
  const prox = evEntre(today, limitISO).slice(0, 25);
  const proxRows = prox.map(e => `<div class="ev-row" style="border-left:3px solid ${evColor(e.tipo)}">
      <div style="flex:1;min-width:0">
        <div style="font-size:12px;color:var(--muted)">${escape(evPlazoTxt(e))}${e.hora ? ' · ' + escape(e.hora) : ''} · ${escape(evTipoLbl(e.tipo))}${e.habil ? ' · día hábil' : ''}</div>
        <div style="font-weight:600;${e.done ? 'opacity:.5;text-decoration:line-through' : ''}">${escape(e.titulo || '')}</div>
        ${e.cliente ? `<div style="font-size:12px;color:var(--muted)">${escape(e.cliente)}</div>` : ''}
        ${e.nota ? `<div style="font-size:12px;color:var(--muted)">${escape(e.nota)}</div>` : ''}
        ${e.repite ? `<div style="font-size:11.5px;color:var(--muted)">${escape(evRepiteTxt(e))}</div>` : ""}
        ${e.createdByNombre ? `<div style="font-size:11.5px;color:var(--muted)">Creado por ${escape(e.createdByNombre)}${e.done && e.terminadoPor ? " · Terminado por " + escape(e.terminadoPor) : ""}</div>` : ''}
      </div>
      <div style="display:flex;gap:4px;flex-shrink:0">
        <button class="mini ev-done" data-id="${e.id}" data-occ="${e._occ || ""}" title="Marcar hecho/pendiente">${e.done ? '↺' : '✓'}</button>
        <a class="mini" href="${escape(evGoogleUrl(e))}" target="_blank" rel="noopener" title="Copiar a mi Google Calendar (avisa en el celular)" style="text-decoration:none">📅 Google</a>
        <button class="mini ev-edit" data-id="${e.id}">Editar</button>
        <button class="mini ev-del" data-id="${e.id}" title="Eliminar">✕</button>
      </div>
    </div>`).join("");

  el("v-calendario").innerHTML = `
    <style>
      .cal-head{display:flex;align-items:center;gap:10px;margin:6px 0 10px}
      .cal-head h2{margin:0;font-size:19px;min-width:190px}
      .cal-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:6px}
      .cal-dow{font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);text-align:center;padding:4px 0;font-weight:600}
      .cal-cell{min-height:92px;background:var(--panel);border:1px solid var(--line);border-radius:9px;padding:5px 5px 4px;cursor:pointer;transition:.12s;overflow:hidden}
      .cal-cell:hover{border-color:var(--sage);box-shadow:0 2px 8px rgba(0,0,0,.06)}
      .cal-empty{background:transparent;border:none;cursor:default}
      .cal-today{outline:2px solid var(--green);outline-offset:-1px}
      .cal-dnum{font-size:12px;font-weight:700;color:var(--muted);margin-bottom:3px}
      .cal-today .cal-dnum{color:var(--green)}
      .cal-chip{font-size:11px;background:var(--panel2);border-radius:5px;padding:2px 5px;margin-bottom:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.35}
      .cal-more{font-size:10.5px;color:var(--muted);padding-left:3px}
      .ev-row{display:flex;gap:10px;align-items:flex-start;background:var(--panel);border:1px solid var(--line);border-radius:9px;padding:9px 11px;margin-bottom:7px}
      @media(max-width:900px){.cal-cell{min-height:70px}}
    </style>
    <div style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:10px">
      <div><h1 style="margin:0 0 2px">Calendario</h1><p class="lead" style="margin:0">Agenda compartida del equipo: tareas, vencimientos, turnos de atención, clases y reuniones.</p></div>
      <button class="btn" id="ev_new">+ Nuevo evento</button>
    </div>
    <div class="subtabs" id="caltabs" style="margin-top:12px">
      <button class="subtab ${calSubtab === "cal" ? "on" : ""}" data-ct="cal">Calendario</button>
      <button class="subtab ${calSubtab === "pend" ? "on" : ""}" data-ct="pend">Tareas pendientes (${EVENTOS.filter(e => e.tipo === "tarea" && !e.done).length})</button>
      <button class="subtab ${calSubtab === "hechas" ? "on" : ""}" data-ct="hechas">Tareas terminadas (${EVENTOS.filter(e => e.tipo === "tarea" && e.done).length})</button>
    </div>
    ${calSubtab !== "cal" ? calTareasHTML(calSubtab === "hechas") : `
    <div style="margin:14px 0">${leyenda}</div>
    <div class="cal-head">
      <button class="btn sec" id="cal_prev">‹</button>
      <h2>${MESES[calMonth]} ${calYear}</h2>
      <button class="btn sec" id="cal_next">›</button>
      <button class="btn sec" id="cal_today">Hoy</button>
    </div>
    <div class="cal-grid">${DIAS.map(d => `<div class="cal-dow">${d}</div>`).join("")}</div>
    <div class="cal-grid" style="margin-top:6px">${cells}</div>
    <h2 style="margin:26px 0 10px;font-size:17px">Próximos eventos</h2>
    ${proxRows || `<p class="note">No hay eventos próximos. Usa "+ Nuevo evento" o toca un día del calendario para agregar uno.</p>`}`}
  `;
  el("v-calendario").querySelectorAll("#caltabs .subtab").forEach(b => b.onclick = () => { calSubtab = b.dataset.ct; paintCalendario(); });
  el("v-calendario").querySelectorAll("#tarfil .subtab").forEach(b => b.onclick = () => { calTarFiltro = b.dataset.tf; paintCalendario(); });
  el("v-calendario").querySelectorAll(".ev-term").forEach(b => b.onclick = () => evTerminar(b.dataset.id, true, b.dataset.occ));
  el("v-calendario").querySelectorAll(".ev-reab").forEach(b => b.onclick = () => evTerminar(b.dataset.id, false, b.dataset.occ));
  if (el("ev_newt")) el("ev_newt").onclick = () => openEventoModal(null, todayISO());
  el("v-calendario").querySelectorAll(".ev-edit").forEach(b => b.onclick = () => { const e = EVENTOS.find(x => x.id === b.dataset.id); if (e) openEventoModal(e); });
  el("ev_new").onclick = () => openEventoModal(null, today);
  if (calSubtab !== "cal") return;

  el("cal_prev").onclick = () => { calMonth--; if (calMonth < 0) { calMonth = 11; calYear--; } paintCalendario(); };
  el("cal_next").onclick = () => { calMonth++; if (calMonth > 11) { calMonth = 0; calYear++; } paintCalendario(); };
  el("cal_today").onclick = () => { const d = new Date(); calYear = d.getFullYear(); calMonth = d.getMonth(); paintCalendario(); };
  el("ev_new").onclick = () => openEventoModal(null, today);
  el("v-calendario").querySelectorAll(".cal-cell[data-day]").forEach(c => c.onclick = () => openEventoModal(null, c.dataset.day));
  el("v-calendario").querySelectorAll(".ev-edit").forEach(b => b.onclick = () => { const e = EVENTOS.find(x => x.id === b.dataset.id); if (e) openEventoModal(e); });
  el("v-calendario").querySelectorAll(".ev-del").forEach(b => b.onclick = () => delEvento(b.dataset.id));
  el("v-calendario").querySelectorAll(".ev-done").forEach(b => b.onclick = async () => {
    const e = EVENTOS.find(x => x.id === b.dataset.id); if (!e) return;
    const occ = b.dataset.occ; evTerminar(e.id, !evHecha(e, occ || e.fechaISO), occ);
  });
}

// Opciones de cliente desde la Base de Datos: "NOMBRE — NIT 123"
function evCliOpts() { return BD.map(c => (bdV(c, "nombre") || bdV(c, "razon")) + (bdV(c, "nit") ? " — NIT " + bdV(c, "nit") : "")).filter(x => x.trim()).sort(); }
function evCliParse(v) {
  const t = String(v || "").trim(); const m = t.match(/^(.*?)\s+—\s+NIT\s+(\S+)\s*$/);
  if (m) { const c = BD.find(x => bdV(x, "nit") === m[2]); return { nombre: m[1].trim(), nit: m[2], bdId: c ? c._docid || "" : "" }; }
  const c = t ? BD.find(x => (bdV(x, "nombre") || bdV(x, "razon")).toUpperCase() === t.toUpperCase()) : null;
  return { nombre: t, nit: c ? bdV(c, "nit") : "", bdId: c ? c._docid || "" : "" };
}
function evAsignables() { return USERS.filter(u => u.active !== false && (u.name || u.email)).sort((a, b) => String(a.name || a.email).localeCompare(String(b.name || b.email))); }
function openEventoModal(e, fechaDefault) {
  const bg = document.createElement("div");
  bg.style = "position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:100;display:flex;align-items:center;justify-content:center;padding:20px";
  const clientesList = evCliOpts().map(o => `<option value="${escape(o)}">`).join("");
  const cliVal = e && e.cliente ? e.cliente + (e.clienteNit ? " — NIT " + e.clienteNit : "") : "";
  const asig = evAsignables();
  bg.innerHTML = `<div style="background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:24px;width:500px;max-width:96vw;max-height:92vh;overflow:auto">
    <h3 style="margin:0 0 14px">${e && e.id ? 'Editar' : 'Nuevo'} evento</h3>
    <div class="field"><label>Título</label><input id="ev_titulo" value="${e ? escape(e.titulo || '') : ''}" placeholder="Ej. Vencimiento IVA / Turno mañana / Clase de facturación"></div>
    <div class="grid2">
      <div class="field"><label>Fecha</label><input id="ev_fecha" type="date" value="${e ? escape(e.fechaISO || '') : (fechaDefault || todayISO())}"></div>
      <div class="field"><label>Hora (opcional)</label><input id="ev_hora" type="time" value="${e ? escape(e.hora || '') : ''}"></div>
    </div>
    <div class="field"><label>Tipo</label><select id="ev_tipo">${EV_TIPOS.map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select></div>
    <div class="grid2">
      <div class="field"><label>¿Se repite?</label><select id="ev_repite">${EV_REPITE.map(([k, l]) => `<option value="${k}" ${e && (e.repite || "") === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>
      <div class="field" id="ev_hasta_box" style="${e && e.repite ? "" : "display:none"}"><label>Repetir hasta (opcional)</label><input id="ev_hasta" type="date" value="${e ? escape(e.repiteHasta || "") : ""}"></div>
    </div>
    <div class="field"><label>Plazo hasta (opcional)</label><input id="ev_plazo" type="date" value="${e && e.plazoDias > 0 && e.fechaISO ? evMasDias(e.fechaISO, e.plazoDias) : ""}">
      <div class="note" style="margin:4px 0 0">Si la tarea se puede hacer en varios días (ej. del 1 al 5), pon aquí el último día. Si se repite, cada mes tiene el mismo plazo.</div></div>
    <label style="display:flex;gap:8px;align-items:center;cursor:pointer;margin:0 0 10px"><input type="checkbox" id="ev_habil" ${e && e.habil ? "checked" : ""} style="width:18px;height:18px;margin:0">Si cae sábado, domingo o feriado, pasarla al siguiente día hábil</label>
    <div class="field" style="background:var(--panel2);border:1px solid var(--line);border-radius:10px;padding:10px 12px">
      <label style="display:flex;gap:8px;align-items:center;cursor:pointer;margin:0;font-weight:600"><input type="checkbox" id="ev_insistir" ${e && e.insistir ? "checked" : ""} style="width:18px;height:18px;margin:0">Avisar con una ventana hasta que se marque como hecha</label>
      <div id="ev_insbox" style="${e && e.insistir ? "" : "display:none"}"><div class="note" style="margin:6px 0">Desde el día de inicio, la ventana sale al entrar al panel y cada 30 minutos.</div>
      <input id="ev_txthecho" value="${e ? escape(e.textoHecho || "") : ""}" placeholder="Texto del botón (ej. Pagado, Planilla enviada)"></div>
    </div>
    <div class="field"><label>Cliente (opcional)</label><input id="ev_cliente" list="ev_clist" value="${escape(cliVal)}" placeholder="Escribe o elige de la lista de la Base de Datos" autocomplete="off"><datalist id="ev_clist">${clientesList}</datalist>
      <div class="note" id="ev_clinote" style="margin:4px 0 0">Toca el campo o escribe para ver los clientes. Si eliges uno, la tarea aparece también en su Ficha del cliente.</div></div>
    <div class="field" style="background:var(--panel2);border:1px solid var(--line);border-radius:10px;padding:10px 12px">
      <label style="display:flex;gap:8px;align-items:center;cursor:pointer;margin:0;font-weight:600"><input type="checkbox" id="ev_asig_chk" ${e && e.asignadoUid ? "checked" : ""} style="width:18px;height:18px;margin:0">Asignar a alguien del equipo</label>
      <select id="ev_asig" style="margin-top:8px;${e && e.asignadoUid ? "" : "display:none"}"><option value="">— elegir a quién —</option>${asig.map(u => `<option value="${escape(u.uid)}" ${e && e.asignadoUid === u.uid ? "selected" : ""}>${escape(u.name || u.email)}${u.role ? " · " + escape(ROLE_LABELS[u.role] || u.role) : ""}</option>`).join("")}</select>
      <div class="note" style="margin:6px 0 0">La persona asignada la verá en sus tareas del panel y en el CRM.</div>
    </div>
    <div class="field"><label>Nota (opcional)</label><textarea id="ev_nota" style="min-height:70px">${e ? escape(e.nota || '') : ''}</textarea></div>
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px">
      <button class="btn sec" id="ev_cancel">Cancelar</button>
      <button class="btn" id="ev_save">Guardar</button>
    </div><div class="msg" id="ev_mmsg"></div></div>`;
  document.body.appendChild(bg);
  bg.querySelector("#ev_tipo").value = e ? (e.tipo || "tarea") : "tarea";
  bg.querySelector("#ev_repite").onchange = function () { bg.querySelector("#ev_hasta_box").style.display = this.value ? "" : "none"; };
  bg.querySelector("#ev_asig_chk").onchange = function () { bg.querySelector("#ev_asig").style.display = this.checked ? "" : "none"; };
  bg.querySelector("#ev_insistir").onchange = function () { bg.querySelector("#ev_insbox").style.display = this.checked ? "" : "none"; };
  // La lista de usuarios se carga si todavía no se abrió la pestaña Usuarios
  const pintarAsig = () => { const sel = bg.querySelector("#ev_asig"); if (!sel) return; const cur = sel.value || (e && e.asignadoUid) || "";
    sel.innerHTML = '<option value="">— elegir a quién —</option>' + evAsignables().map(u => `<option value="${escape(u.uid)}" ${cur === u.uid ? "selected" : ""}>${escape(u.name || u.email)}${u.role ? " · " + escape(ROLE_LABELS[u.role] || u.role) : ""}</option>`).join(""); };
  if (!USERS.length) { const sel = bg.querySelector("#ev_asig"); if (sel) sel.innerHTML = '<option value="">Cargando usuarios…</option>'; getDocs(collection(db, "users")).then(sn => { if (!USERS.length) sn.forEach(d => USERS.push({ ...d.data(), uid: d.id })); pintarAsig(); }).catch(pintarAsig); }
  // Si la Base de Datos aún no se cargó, se carga y se llena la lista
  if (!BD.length) bdEnsureLoaded(ok => { const dl = bg.querySelector("#ev_clist"); if (ok && dl) dl.innerHTML = evCliOpts().map(o => `<option value="${escape(o)}">`).join(""); });
  const close = () => bg.remove();
  bg.onclick = ev => { if (ev.target === bg) close(); };
  bg.querySelector("#ev_cancel").onclick = close;
  bg.querySelector("#ev_save").onclick = async () => {
    const titulo = bg.querySelector("#ev_titulo").value.trim();
    const fecha = bg.querySelector("#ev_fecha").value;
    const m = bg.querySelector("#ev_mmsg");
    if (!titulo) { m.className = "msg err"; m.textContent = "Ponle un título al evento."; return; }
    if (!fecha) { m.className = "msg err"; m.textContent = "Elige una fecha."; return; }
    const cli = evCliParse(bg.querySelector("#ev_cliente").value);
    const conAsig = bg.querySelector("#ev_asig_chk").checked, asigUid = conAsig ? bg.querySelector("#ev_asig").value : "";
    if (conAsig && !asigUid) { m.className = "msg err"; m.textContent = "Elige a quién asignar la tarea (o quita el check)."; return; }
    const au = asigUid ? (USERS.find(u => u.uid === asigUid) || {}) : null;
    const plazo = bg.querySelector("#ev_plazo").value;
    if (plazo && plazo < fecha) { m.className = "msg err"; m.textContent = "El plazo no puede ser antes de la fecha."; return; }
    const plazoDias = plazo ? Math.round((evDiaDe(plazo) - evDiaDe(fecha)) / 86400000) : 0;
    const insistir = bg.querySelector("#ev_insistir").checked;
    const item = {
      plazoDias, habil: bg.querySelector("#ev_habil").checked, insistir, textoHecho: insistir ? bg.querySelector("#ev_txthecho").value.trim() : "",
      titulo, fechaISO: fecha, hora: bg.querySelector("#ev_hora").value || "",
      tipo: bg.querySelector("#ev_tipo").value, cliente: cli.nombre, clienteNit: cli.nit, clienteBdId: cli.bdId,
      nota: bg.querySelector("#ev_nota").value.trim(), updatedAt: serverTimestamp(),
      repite: bg.querySelector("#ev_repite").value, repiteHasta: bg.querySelector("#ev_repite").value ? bg.querySelector("#ev_hasta").value : "",
      asignadoUid: asigUid, asignadoNombre: au ? (au.name || au.email || "") : "", asignadoEmail: au ? (au.email || "") : ""
    };
    if (asigUid && (!e || e.asignadoUid !== asigUid)) { item.asignadoPor = (ME && (ME.name || ME.email)) || ""; item.asignadoPorUid = (ME && ME.uid) || ""; item.asignadoAt = Date.now(); }
    const btn = bg.querySelector("#ev_save"); btn.disabled = true; btn.textContent = "Guardando…";
    try {
      if (e && e.id) await setDoc(doc(db, "eventos", e.id), item, { merge: true });
      else await setDoc(doc(collection(db, "eventos")), { ...item, done: false, createdByUid: ME.uid, createdByNombre: ME.name || ME.email, createdAt: serverTimestamp() });
      await evLoad(); close();
      if (el("v-calendario") && el("v-calendario").offsetParent !== null) paintCalendario();
      if (el("v-ficha") && el("v-ficha").offsetParent !== null) paintFicha();
    } catch (err) { btn.disabled = false; btn.textContent = "Guardar"; m.className = "msg err"; m.textContent = "Error: " + (err.code || err.message); }
  };
}
function delEvento(id) {
  const e = EVENTOS.find(x => x.id === id); if (!e) return;
  if (!confirm(`¿Eliminar el evento "${e.titulo}"?`)) return;
  deleteDoc(doc(db, "eventos", id)).then(async () => { await evLoad(); paintCalendario(); }).catch(() => alert("No se pudo eliminar."));
}


// ============================================================
//  MÓDULO ARQUEO (Operaciones) — conciliación de extracto bancario
//  Compara los movimientos del banco con los pagos registrados
//  en Recepción (colección "recepciones") por nombre, fecha e importe.
// ============================================================
let ARQ_ROWS = [], ARQ_HEADERS = [], ARQ_MAP = { fecha: -1, desc: -1, importe: -1 }, ARQ_RESULT = [];

function arqNorm(s) {
  return String(s == null ? "" : s).toLowerCase()
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
}
// Parsea importes en varios formatos: "1.234,56" / "1,234.56" / "1234.56" / "Bs 150,00"
function arqNum(v) {
  if (v == null) return NaN;
  let s = String(v).replace(/[^0-9.,-]/g, "").trim();
  if (!s) return NaN;
  const lastC = s.lastIndexOf(","), lastD = s.lastIndexOf(".");
  if (lastC > -1 && lastD > -1) {
    if (lastC > lastD) { s = s.replace(/\./g, "").replace(",", "."); }  // 1.234,56
    else { s = s.replace(/,/g, ""); }                                    // 1,234.56
  } else if (lastC > -1) {
    // solo comas: si hay 2 decimales tras la última coma => decimal
    s = (s.length - lastC - 1 === 2) ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  } else if (lastD > -1) {
    // solo puntos (formato boliviano): 3 dígitos tras el último punto => separador de miles
    if (s.length - lastD - 1 === 3) s = s.replace(/\./g, "");
  }
  const n = parseFloat(s);
  return isNaN(n) ? NaN : n;
}
// Normaliza fechas a YYYY-MM-DD desde dd/mm/yyyy, dd-mm-yyyy, yyyy-mm-dd, etc.
function arqDate(v) {
  if (v == null) return "";
  let s = String(v).trim();
  let m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (m) return m[1] + "-" + m[2].padStart(2, "0") + "-" + m[3].padStart(2, "0");
  m = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})/);
  if (m) { let y = m[3]; if (y.length === 2) y = "20" + y; return y + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0"); }
  return "";
}
function arqDaysDiff(a, b) {
  if (!a || !b) return 999;
  const da = new Date(a + "T00:00:00"), db = new Date(b + "T00:00:00");
  return Math.abs(Math.round((da - db) / 86400000));
}
// Parser CSV simple (comas o ; con comillas)
function arqParseCSV(text) {
  const delim = (text.split("\n")[0].split(";").length > text.split("\n")[0].split(",").length) ? ";" : ",";
  const rows = [];
  let row = [], cur = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
      else cur += c;
    } else {
      if (c === '"') q = true;
      else if (c === delim) { row.push(cur); cur = ""; }
      else if (c === "\n") { row.push(cur); rows.push(row); row = []; cur = ""; }
      else if (c === "\r") { }
      else cur += c;
    }
  }
  if (cur.length || row.length) { row.push(cur); rows.push(row); }
  return rows.filter(r => r.some(c => String(c).trim() !== ""));
}
// Carga SheetJS para leer .xlsx (bajo demanda)
let _xlsxLib = null;
async function arqLoadXLSX() {
  if (_xlsxLib) return _xlsxLib;
  await new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
    s.onload = res; s.onerror = rej; document.head.appendChild(s);
  });
  _xlsxLib = window.XLSX;
  return _xlsxLib;
}

async function renderArqueo() {
  el("v-arqueo").innerHTML = `
    <h1>Arqueo / Conciliación bancaria</h1>
    <p class="lead">Carga el extracto del banco y el sistema lo cruza con los pagos registrados en <b>Recepción</b> por nombre de cliente, fecha e importe.</p>
    <div class="formcard" style="margin-top:14px">
      <h3 style="margin:0 0 6px">1) Cargar extracto bancario</h3>
      <p class="note" style="margin:0 0 12px">Acepta archivos <b>.csv</b> o <b>.xlsx</b> exportados desde tu banca por internet.
      La primera fila debe tener los títulos de columna (Fecha, Descripción/Glosa, Importe/Crédito).</p>
      <input type="file" id="arq_file" accept=".csv,.xlsx,.xls" style="margin-bottom:8px">
      <div class="msg" id="arq_msg"></div>
    </div>
    <div id="arq_cfg"></div>
    <div id="arq_out"></div>`;
  el("arq_file").onchange = arqOnFile;
  // si ya había un resultado en memoria, re-pintar
  if (ARQ_ROWS.length) { arqRenderMap(); if (ARQ_RESULT.length) arqRenderResult(); }
}

async function arqOnFile(e) {
  const file = e.target.files[0]; if (!file) return;
  const msg = el("arq_msg"); msg.className = "msg"; msg.textContent = "Leyendo archivo…";
  try {
    let rows;
    if (/\.(xlsx|xls)$/i.test(file.name)) {
      const XLSX = await arqLoadXLSX();
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: "array" });
      const ws = wb.Sheets[wb.SheetNames[0]];
      rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: "" });
    } else {
      const text = await file.text();
      rows = arqParseCSV(text);
    }
    rows = rows.filter(r => r && r.some(c => String(c).trim() !== ""));
    if (rows.length < 2) { msg.className = "msg err"; msg.textContent = "El archivo no tiene filas suficientes."; return; }
    ARQ_HEADERS = rows[0].map(h => String(h).trim());
    ARQ_ROWS = rows.slice(1);
    ARQ_RESULT = [];
    // intento de auto-detección de columnas
    ARQ_MAP = { fecha: -1, desc: -1, importe: -1 };
    ARQ_HEADERS.forEach((h, i) => {
      const n = arqNorm(h);
      if (ARQ_MAP.fecha < 0 && /fecha|date|dia/.test(n)) ARQ_MAP.fecha = i;
      if (ARQ_MAP.desc < 0 && /descrip|glosa|detalle|concepto|referencia|beneficiario|ordenante|nombre/.test(n)) ARQ_MAP.desc = i;
      if (ARQ_MAP.importe < 0 && /importe|credito|abono|monto|haber|deposito|valor|ingreso/.test(n)) ARQ_MAP.importe = i;
    });
    msg.className = "msg ok"; msg.textContent = `✓ ${ARQ_ROWS.length} movimientos leídos. Revisa las columnas abajo.`;
    arqRenderMap();
  } catch (err) {
    msg.className = "msg err"; msg.textContent = "No se pudo leer el archivo: " + (err.message || err);
  }
}

function arqRenderMap() {
  const opts = (sel) => ARQ_HEADERS.map((h, i) => `<option value="${i}" ${i === sel ? "selected" : ""}>${escape(h || ("Columna " + (i + 1)))}</option>`).join("");
  const sample = ARQ_ROWS.slice(0, 4).map(r => `<tr>${ARQ_HEADERS.map((h, i) => `<td>${escape(String(r[i] == null ? "" : r[i]))}</td>`).join("")}</tr>`).join("");
  el("arq_cfg").innerHTML = `
    <div class="formcard">
      <h3 style="margin:0 0 6px">2) Indica qué columna es cada dato</h3>
      <div class="grid2" style="gap:14px">
        <div class="field"><label>Fecha</label><select id="arq_c_fecha"><option value="-1">—</option>${opts(ARQ_MAP.fecha)}</select></div>
        <div class="field"><label>Descripción / Glosa (nombre del cliente)</label><select id="arq_c_desc"><option value="-1">—</option>${opts(ARQ_MAP.desc)}</select></div>
      </div>
      <div class="grid2" style="gap:14px">
        <div class="field"><label>Importe (crédito / abono)</label><select id="arq_c_importe"><option value="-1">—</option>${opts(ARQ_MAP.importe)}</select></div>
        <div class="field"><label>Tolerancia de fecha</label><select id="arq_c_tol"><option value="0">Mismo día</option><option value="2">± 2 días</option><option value="3" selected>± 3 días</option><option value="7">± 7 días</option></select></div>
      </div>
      <div style="overflow:auto;margin:8px 0 12px"><table style="font-size:12px"><thead><tr>${ARQ_HEADERS.map(h => `<th>${escape(h)}</th>`).join("")}</tr></thead><tbody>${sample}</tbody></table></div>
      <button class="btn" id="arq_run">Conciliar con Recepción</button>
      <div class="msg" id="arq_runmsg"></div>
    </div>`;
  el("arq_c_fecha").value = ARQ_MAP.fecha; el("arq_c_desc").value = ARQ_MAP.desc; el("arq_c_importe").value = ARQ_MAP.importe;
  el("arq_run").onclick = arqRun;
}

async function arqRun() {
  ARQ_MAP.fecha = Number(el("arq_c_fecha").value);
  ARQ_MAP.desc = Number(el("arq_c_desc").value);
  ARQ_MAP.importe = Number(el("arq_c_importe").value);
  const tol = Number(el("arq_c_tol").value);
  const msg = el("arq_runmsg");
  if (ARQ_MAP.importe < 0) { msg.className = "msg err"; msg.textContent = "Elige al menos la columna de Importe."; return; }
  msg.className = "msg"; msg.textContent = "Cargando pagos de Recepción…";
  await recepLoad();
  // candidatos: pagos aún no conciliados
  const pagos = RECEP.map(r => ({ ...r, _imp: Number(r.importe) || 0, _nom: arqNorm(r.clienteNombre) }));

  ARQ_RESULT = ARQ_ROWS.map((row, idx) => {
    const imp = arqNum(row[ARQ_MAP.importe]);
    const fec = ARQ_MAP.fecha >= 0 ? arqDate(row[ARQ_MAP.fecha]) : "";
    const desc = ARQ_MAP.desc >= 0 ? String(row[ARQ_MAP.desc] || "") : "";
    const descN = arqNorm(desc);
    let matches = [];
    if (!isNaN(imp) && imp > 0) {
      pagos.forEach(p => {
        if (p.conciliado) return;
        const impOk = Math.abs(p._imp - imp) < 0.5;
        if (!impOk) return;
        const dd = fec ? arqDaysDiff(fec, p.fechaISO) : 0;
        const fecOk = !fec || dd <= tol;
        // nombre: alguna palabra del nombre (>=4 letras) aparece en la glosa
        let nomScore = 0;
        if (p._nom) {
          const words = p._nom.split(" ").filter(w => w.length >= 4);
          nomScore = words.filter(w => descN.includes(w)).length;
        }
        if (impOk && fecOk) {
          let score = 2 + (fec ? (tol - dd) : 0) + nomScore * 3;
          matches.push({ p, score, nomScore, dd });
        }
      });
      matches.sort((a, b) => b.score - a.score);
    }
    let estado = "sin", best = null;
    if (matches.length === 1) { estado = "ok"; best = matches[0]; }
    else if (matches.length > 1) {
      // si el mejor tiene coincidencia de nombre y es único en ese puntaje, lo tomamos
      if (matches[0].nomScore > 0 && matches[0].score > matches[1].score) { estado = "ok"; best = matches[0]; }
      else estado = "multi";
    }
    return { idx, imp, fec, desc, matches, estado, best, chosen: best ? best.p.id : "" };
  });

  const ok = ARQ_RESULT.filter(r => r.estado === "ok").length;
  const multi = ARQ_RESULT.filter(r => r.estado === "multi").length;
  const sin = ARQ_RESULT.filter(r => r.estado === "sin").length;
  msg.className = "msg ok"; msg.textContent = `✓ Conciliado: ${ok} · Varias opciones: ${multi} · Sin coincidencia: ${sin}`;
  arqRenderResult();
}

function arqRenderResult() {
  const canEdit = canEditClientes();
  const badge = { ok: '<span class="badge ok">Conciliado</span>', multi: '<span class="badge" style="background:#C77C2E;color:#fff">Varias opciones</span>', sin: '<span class="badge off">Sin coincidencia</span>' };
  const rows = ARQ_RESULT.map(r => {
    const pagosSel = RECEP.filter(p => Math.abs((Number(p.importe) || 0) - r.imp) < 50 || r.matches.some(m => m.p.id === p.id));
    const sel = canEdit ? `<select class="mini" data-arqsel="${r.idx}">
        <option value="">— sin asignar —</option>
        ${pagosSel.map(p => `<option value="${p.id}" ${r.chosen === p.id ? "selected" : ""}>${escape(p.clienteNombre || "?")} · ${money(p.importe)} · ${escape(fmtFecha(p.fechaISO))}</option>`).join("")}
      </select>` : (r.best ? escape(r.best.p.clienteNombre || "") : "—");
    return `<tr>
      <td class="mono">${escape(r.fec || "—")}</td>
      <td style="max-width:260px">${escape(r.desc || "—")}</td>
      <td class="mono" style="text-align:right">${isNaN(r.imp) ? "—" : money(r.imp)}</td>
      <td>${badge[r.estado]}</td>
      <td>${sel}</td>
      <td>${canEdit ? `<button class="mini" data-arqok="${r.idx}" ${r.chosen ? "" : "disabled"}>Marcar conciliado</button>` : ""}</td>
    </tr>`;
  }).join("");
  el("arq_out").innerHTML = `
    <div class="formcard">
      <h3 style="margin:0 0 6px">3) Resultado de la conciliación</h3>
      <p class="note" style="margin:0 0 10px">Revisa cada movimiento. Donde haya varias opciones, elige el pago correcto y pulsa <b>Marcar conciliado</b>. Esto marca el pago en Recepción como conciliado con el banco.</p>
      <div style="overflow:auto"><table>
        <thead><tr><th>Fecha banco</th><th>Descripción / Glosa</th><th style="text-align:right">Importe</th><th>Estado</th><th>Pago de Recepción</th><th></th></tr></thead>
        <tbody>${rows || `<tr><td colspan="6" style="color:var(--muted)">Sin movimientos.</td></tr>`}</tbody>
      </table></div>
    </div>`;
  el("arq_out").querySelectorAll("[data-arqsel]").forEach(s => s.onchange = () => {
    const r = ARQ_RESULT[Number(s.dataset.arqsel)]; if (r) { r.chosen = s.value; const b = el("arq_out").querySelector(`[data-arqok="${r.idx}"]`); if (b) b.disabled = !s.value; }
  });
  el("arq_out").querySelectorAll("[data-arqok]").forEach(b => b.onclick = async () => {
    const r = ARQ_RESULT[Number(b.dataset.arqok)]; if (!r || !r.chosen) return;
    b.disabled = true; b.textContent = "Guardando…";
    try {
      await setDoc(doc(db, "recepciones", r.chosen), { _upd: Date.now(), conciliado: true, conciliadoFechaBanco: r.fec || "", conciliadoGlosa: r.desc || "", conciliadoPorUid: ME.uid, conciliadoAt: serverTimestamp() }, { merge: true });
      const p = RECEP.find(x => x.id === r.chosen); if (p) p.conciliado = true;
      r.estado = "ok"; b.textContent = "✓ Conciliado"; b.classList.add("ok");
    } catch (e) { b.disabled = false; b.textContent = "Marcar conciliado"; alert("No se pudo guardar: " + (e.code || e.message)); }
  });
}


// ============================================================
//  MÓDULO IMPORTAR (Administración) — historial a Firestore
//  Lee un CSV/XLSX exportado de Google Sheets y lo guarda en
//  la colección "recepciones" (historial, declaraciones, EEFF…).
// ============================================================
let IMP_ROWS = [], IMP_HEADERS = [], IMP_MAP = {}, IMP_LASTLOTE = "";
const IMP_DESTINOS = [
  ["", "Recepción (historial de pagos)"],
  ["declaracion", "Declaraciones"],
  ["tramite", "Trámites"],
  ["eeff", "Estados Financieros (EEFF)"]
];
const IMP_CAMPOS = [
  ["nro", "Nro (correlativo)"],
  ["fecha", "Fecha"],
  ["hora", "Hora"],
  ["fechapago", "Fecha de pago"],
  ["nrorec", "N° Recepción"],
  ["nrocom", "N° Comprobante / Recibo"],
  ["cliente", "Cliente / Razón Social"],
  ["nit", "NIT"],
  ["idcli", "ID Cliente"],
  ["rubro", "Presta servicios a / Rubro"],
  ["celular", "Celular"],
  ["correo", "Correo"],
  ["servicio", "Servicio (SERVICIOS CONTAX)"],
  ["detalle", "Detalle / Tipo de servicio"],
  ["mesrec", "Mes a recepcionar"],
  ["anio", "Año"],
  ["mespago", "Mes de pago"],
  ["importe", "Total / Importe (Bs)"],
  ["metodo", "Forma de pago"],
  ["atencion", "Atención"],
  ["comentarios", "Comentarios"],
  ["estado", "Estado (opcional)"]
];
function impEstadoNorm(v) {
  const u = String(v == null ? "" : v).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  if (/entreg|termin|complet|listo|hecho|pagad|cobrad/.test(u)) return "entregado";
  if (/proces|curso|tramit|avanz/.test(u)) return "en_proceso";
  if (/pend|debe|falta/.test(u)) return "pendiente";
  return "";
}

async function renderImportar() {
  if (!isAdmin()) { el("v-importar").innerHTML = `<h1>Importar</h1><p class="lead">Esta sección es solo para administradores.</p>`; return; }
  el("v-importar").innerHTML = `
    <h1>Importar historial</h1>
    <p class="lead">Trae tu historial desde Google Sheets (o Excel) hacia la base del sistema (Firebase), para no empezar de cero. Lo importado aparece en Recepción, Dashboard y las listas correspondientes.</p>
    <div class="formcard">
      <h3 style="margin:0 0 6px">1) ¿Qué vas a importar?</h3>
      <div class="grid2">
        <div class="field"><label>Destino</label><select id="imp_destino">${IMP_DESTINOS.map(d => `<option value="${d[0]}">${d[1]}</option>`).join("")}</select></div>
        <div class="field"><label>Estado por defecto (si una fila no trae estado)</label><select id="imp_estado"><option value="entregado">Entregado (historial ya hecho)</option><option value="pendiente">Pendiente</option><option value="en_proceso">En proceso</option></select></div>
      </div>
      <p class="note" style="margin:0">Consejo: exporta tu hoja desde Google Sheets con <b>Archivo → Descargar → CSV</b> (o Excel .xlsx). La primera fila debe tener los títulos de columna.</p>
    </div>
    <div class="formcard">
      <h3 style="margin:0 0 6px">2) Sube el archivo (.csv o .xlsx)</h3>
      <input type="file" id="imp_file" accept=".csv,.xlsx,.xls">
      <div class="msg" id="imp_msg"></div>
    </div>
    <div id="imp_cfg"></div>
    <div id="imp_result"></div>`;
  el("imp_file").onchange = impOnFile;
}

async function impOnFile(e) {
  const file = e.target.files[0]; if (!file) return;
  const msg = el("imp_msg"); msg.className = "msg"; msg.textContent = "Leyendo archivo…";
  try {
    let rows;
    if (/\.(xlsx|xls)$/i.test(file.name)) {
      const XLSX = await arqLoadXLSX();
      const wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
      rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: "" });
    } else {
      rows = arqParseCSV(await file.text());
    }
    rows = rows.filter(r => r && r.some(c => String(c).trim() !== ""));
    if (rows.length < 2) { msg.className = "msg err"; msg.textContent = "El archivo no tiene filas suficientes."; return; }
    // La fila de títulos es la primera con 3 o más celdas llenas (salta títulos grandes tipo "Historial de…")
    let hi = rows.findIndex(r => r.filter(c => String(c).trim() !== "").length >= 3);
    if (hi < 0) hi = 0;
    IMP_HEADERS = rows[hi].map(h => String(h).trim());
    IMP_ROWS = rows.slice(hi + 1);
    IMP_MAP = {};
    IMP_HEADERS.forEach((h, i) => {
      const n = h.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
      if (IMP_MAP.nro == null && /^(nro|n°|no|numero|#)$/.test(n)) IMP_MAP.nro = i;
      else if (IMP_MAP.fechapago == null && /fecha\s*(de\s*)?pago/.test(n)) IMP_MAP.fechapago = i;
      else if (IMP_MAP.nrorec == null && /n.?\s*recep|nro.?\s*recep|numero\s*recep/.test(n)) IMP_MAP.nrorec = i;
      else if (IMP_MAP.nrocom == null && /comprob|recibo/.test(n)) IMP_MAP.nrocom = i;
      else if (IMP_MAP.fecha == null && /fecha|^dia$|date/.test(n)) IMP_MAP.fecha = i;
      else if (IMP_MAP.hora == null && /hora/.test(n)) IMP_MAP.hora = i;
      else if (IMP_MAP.nit == null && /\bnit\b/.test(n)) IMP_MAP.nit = i;
      else if (IMP_MAP.idcli == null && /\bid\b|id\s*cliente|codigo/.test(n)) IMP_MAP.idcli = i;
      else if (IMP_MAP.cliente == null && /cliente|nombre|razon/.test(n)) IMP_MAP.cliente = i;
      else if (IMP_MAP.rubro == null && /rubro|presta\s*servicio/.test(n)) IMP_MAP.rubro = i;
      else if (IMP_MAP.celular == null && /celular|telefono|cel|whatsapp|movil/.test(n)) IMP_MAP.celular = i;
      else if (IMP_MAP.correo == null && /correo|email|mail/.test(n)) IMP_MAP.correo = i;
      else if (IMP_MAP.detalle == null && /detalle/.test(n)) IMP_MAP.detalle = i;
      else if (IMP_MAP.servicio == null && /servicio|concepto|descrip/.test(n)) IMP_MAP.servicio = i;
      else if (IMP_MAP.mespago == null && /mes\s*de\s*pago|mes\s*pago/.test(n)) IMP_MAP.mespago = i;
      else if (IMP_MAP.mesrec == null && /\bmes\b|mes\s*recep|mes\s*declar/.test(n)) IMP_MAP.mesrec = i;
      else if (IMP_MAP.mespago == null && IMP_MAP.mesrec != null && /^mes$/.test(n)) IMP_MAP.mespago = i; // 2da columna "MES" = mes de pago
      else if (IMP_MAP.anio == null && /^a.?o$|year|gestion/.test(n)) IMP_MAP.anio = i;
      else if (IMP_MAP.importe == null && /importe|monto|total|precio|cobro/.test(n)) IMP_MAP.importe = i;
      else if (IMP_MAP.metodo == null && /metodo|forma|tipo\s*de\s*pago|transfer/.test(n)) IMP_MAP.metodo = i;
      else if (IMP_MAP.atencion == null && /atenci|atendi|responsable/.test(n)) IMP_MAP.atencion = i;
      else if (IMP_MAP.comentarios == null && /coment|observ|nota|referencia/.test(n)) IMP_MAP.comentarios = i;
      else if (IMP_MAP.estado == null && /estado|situacion|entreg/.test(n)) IMP_MAP.estado = i;
    });
    msg.className = "msg ok"; msg.textContent = `✓ ${IMP_ROWS.length} filas leídas. Revisa el emparejamiento de columnas abajo.`;
    impRenderCfg();
  } catch (err) { msg.className = "msg err"; msg.textContent = "No se pudo leer: " + (err.message || err); }
}

function impRenderCfg() {
  const opt = sel => `<option value="-1">— ninguna —</option>` + IMP_HEADERS.map((h, i) => `<option value="${i}" ${i === sel ? "selected" : ""}>${escape(h || ("Columna " + (i + 1)))}</option>`).join("");
  const sample = IMP_ROWS.slice(0, 5).map(r => `<tr>${IMP_HEADERS.map((h, i) => `<td>${escape(String(r[i] == null ? "" : r[i]))}</td>`).join("")}</tr>`).join("");
  el("imp_cfg").innerHTML = `
    <div class="formcard">
      <h3 style="margin:0 0 6px">3) Empareja las columnas</h3>
      <p class="note" style="margin:0 0 10px">Dile al sistema qué columna de tu archivo corresponde a cada dato. Lo que no tengas, déjalo en "ninguna".</p>
      <div class="grid3">
        ${IMP_CAMPOS.map(c => `<div class="field"><label>${c[1]}</label><select data-imp="${c[0]}">${opt(IMP_MAP[c[0]] == null ? -1 : IMP_MAP[c[0]])}</select></div>`).join("")}
      </div>
      <div style="overflow:auto;margin:6px 0 12px"><table style="font-size:11.5px"><thead><tr>${IMP_HEADERS.map(h => `<th>${escape(h)}</th>`).join("")}</tr></thead><tbody>${sample}</tbody></table></div>
      <p class="note" style="margin:0 0 10px">Vista previa de las primeras filas. La importación <b>no</b> envía recibos por correo; solo guarda el historial.</p>
      <div class="grid2" style="margin:0 0 10px">
        <div class="field"><label>Importar solo desde esta fecha (opcional)</label><input type="date" id="imp_desde"></div>
        <div class="field"><label>Modo</label><select id="imp_modo"><option value="agregar">Agregar a lo que ya hay</option><option value="reemplazar">REEMPLAZAR: borrar la(s) gestión(es) del archivo y subir este archivo</option></select></div>
        <div class="field"><label>Evitar duplicados (solo en modo Agregar)</label><label style="display:flex;gap:8px;align-items:center;font-weight:400"><input type="checkbox" id="imp_dedup" checked style="width:auto"> Saltar las filas que ya están en el sistema (misma fecha, hora, NIT y N° recepción)</label></div>
      </div>
      <button class="btn" id="imp_run">Importar ${IMP_ROWS.length} filas</button>
      <div class="msg" id="imp_runmsg"></div>
    </div>`;
  el("imp_cfg").querySelectorAll("[data-imp]").forEach(s => s.onchange = () => { IMP_MAP[s.dataset.imp] = Number(s.value); });
  el("imp_run").onclick = impRun;
}

async function impRun() {
  const msg = el("imp_runmsg");
  if (IMP_MAP.cliente == null || IMP_MAP.cliente < 0) { msg.className = "msg err"; msg.textContent = "Al menos empareja la columna de Cliente."; return; }
  const tipo = el("imp_destino").value;
  const estadoDef = el("imp_estado").value;
  const lote = "imp-" + Date.now();
  const get = (r, k) => {
    if (IMP_MAP[k] == null || IMP_MAP[k] < 0) return "";
    const v = r[IMP_MAP[k]];
    if (v == null) return "";
    if (typeof v === "number") {
      if (k === "fecha" || k === "fechapago") return impSerialFecha(v);
      if (k === "hora") return impSerialHora(v);
      if (k === "importe") return String(v);
      return String(v);
    }
    return String(v).trim();
  };
  const modo = (el("imp_modo") && el("imp_modo").value) || "agregar";
  // Construir documentos
  const docs = [];
  IMP_ROWS.forEach(r => {
    const nombre = get(r, "cliente");
    const impTxt = get(r, "importe");
    if (!nombre && !impTxt) return; // fila vacía
    const estRaw = get(r, "estado");
    const estado = impEstadoNorm(estRaw) || estadoDef;
    const servicio = get(r, "servicio");
    const detalle = get(r, "detalle");
    const metodo = get(r, "metodo");
    const nit = get(r, "nit");
    const fechaTxt = get(r, "fecha");
    docs.push({
      nro: get(r, "nro"),
      nroRecepcion: get(r, "nrorec"),
      nroComprobante: get(r, "nrocom"),
      fechaISO: arqDate(fechaTxt) || "",
      fecha: fechaTxt,
      hora: get(r, "hora"),
      clienteNombre: nombre,
      nit: nit,
      ultimoDigitoNit: nitUltimo(nit),
      clienteId: get(r, "idcli"),
      rubro: get(r, "rubro"),
      clienteCelular: get(r, "celular"),
      clienteCorreo: get(r, "correo"),
      servicio: servicio,
      servicioNombre: servicio,
      detalleServicio: detalle,
      mesRecepcion: get(r, "mesrec"),
      anio: get(r, "anio"),
      mesPago: get(r, "mespago"),
      fechaPago: arqDate(get(r, "fechapago")) || "",
      importe: arqNum(impTxt) || 0,
      metodoPago: metodo,
      tipoPago: metodo,
      atencion: get(r, "atencion"),
      comentarios: get(r, "comentarios"),
      tipo: tipo || recTipoDe(servicio, detalle),
      estado: estado,
      estadoDeuda: (/deudor/i.test(metodo) ? "con_deuda" : "sin_deuda"),
      reciboNro: get(r, "nrocom"),
      reciboEnviado: false,
      origen: "importado",
      importLote: lote,
      createdAt: serverTimestamp()
    });
  });
  if (!docs.length) { msg.className = "msg err"; msg.textContent = "No hay filas válidas para importar."; return; }
  const btn = el("imp_run"); btn.disabled = true;
  msg.className = "msg"; let done = 0;
  // Filtro por fecha "desde"
  const desde = (el("imp_desde") && el("imp_desde").value) || "";
  let porFecha = 0;
  if (desde) { const antes = docs.length; for (let i = docs.length - 1; i >= 0; i--) { if (!docs[i].fechaISO || docs[i].fechaISO.slice(0, 10) < desde) docs.splice(i, 1); } porFecha = antes - docs.length; }
  // Evitar duplicados: compara con lo que ya está en Firebase
  let repetidos = 0, borrados = 0;
  if (modo === "reemplazar" && docs.length) {
    const anios = [...new Set(docs.map(d => (d.fechaISO || "").slice(0, 4)).filter(Boolean))].sort();
    if (!anios.length) { msg.className = "msg err"; msg.textContent = "No se reconocen las fechas del archivo; no se puede reemplazar."; btn.disabled = false; return; }
    msg.textContent = "Revisando lo que hay en el sistema…";
    let aBorrar = [];
    try {
      const todos = await recSync(true);
      aBorrar = todos.filter(d => anios.includes(String(d.fechaISO || "").slice(0, 4)));
    } catch (e) { msg.className = "msg err"; msg.textContent = "No se pudo leer el sistema: " + (e.code || e.message); btn.disabled = false; return; }
    if (!confirm(`Vas a BORRAR ${aBorrar.length} recepciones de la gestión ${anios.join(", ")} y subir ${docs.length} del archivo.\n\nAntes se descargará un respaldo (.json) de lo borrado.\n\n¿Continuar?`)) { msg.textContent = "Cancelado. No se cambió nada."; btn.disabled = false; return; }
    // Respaldo
    try {
      const data = aBorrar.map(d => Object.assign({ _id: d.id }, d));
      const blob = new Blob([JSON.stringify(data, null, 1)], { type: "application/json" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `respaldo-recepciones-${anios.join("-")}-${new Date().toISOString().slice(0, 10)}.json`; document.body.appendChild(a); a.click(); a.remove();
    } catch (e) {}
    try {
      const CHd = 20;
      for (let i = 0; i < aBorrar.length; i += CHd) {
        const lote_ = aBorrar.slice(i, i + CHd);
        await Promise.all(lote_.map(d => deleteDoc(doc(db, "recepciones", d.id))));
        rcQuitar(lote_.map(d => d.id));
        borrados += Math.min(CHd, aBorrar.length - i);
        msg.textContent = `Borrando lo anterior… ${borrados}/${aBorrar.length}`;
      }
    } catch (e) { msg.className = "msg err"; msg.textContent = `Error al borrar (${borrados} borrados): ` + (e.code || e.message) + ". Tienes el respaldo descargado."; btn.disabled = false; return; }
  } else if (el("imp_dedup") && el("imp_dedup").checked && docs.length) {
    msg.textContent = "Revisando qué registros ya existen en el sistema…";
    try {
      const existentes = new Set((await recSync()).map(d => impClave(d)));
      const vistos = new Set();
      for (let i = docs.length - 1; i >= 0; i--) {
        const k = impClave(docs[i]);
        if (existentes.has(k) || vistos.has(k)) { docs.splice(i, 1); repetidos++; } else vistos.add(k);
      }
    } catch (e) { msg.className = "msg err"; msg.textContent = "No se pudo revisar duplicados: " + (e.code || e.message); btn.disabled = false; return; }
  }
  if (!docs.length) { msg.className = "msg ok"; msg.textContent = `No hay nada nuevo que importar (${repetidos} ya estaban en el sistema${porFecha ? `, ${porFecha} fuera de la fecha elegida` : ""}).`; btn.disabled = false; return; }
  try {
    const CH = 20;
    for (let i = 0; i < docs.length; i += CH) {
      const chunk = docs.slice(i, i + CH);
      await Promise.all(chunk.map(async d => { d._upd = Date.now(); const ref_ = doc(collection(db, "recepciones")); await setDoc(ref_, d); rcPoner(ref_.id, d); }));
      done += chunk.length;
      msg.textContent = `Importando… ${done}/${docs.length}`;
    }
    IMP_LASTLOTE = lote; recepLoaded = false; LT_DATA = null;
    msg.className = "msg ok"; msg.textContent = (borrados ? `Se reemplazaron ${borrados} registros anteriores. ` : "") + `✓ ${done} registros nuevos importados.` + (repetidos ? ` ${repetidos} ya estaban y se saltaron.` : "") + (porFecha ? ` ${porFecha} eran anteriores a la fecha elegida.` : "");
    el("imp_result").innerHTML = `<div class="formcard">
      <h3 style="margin:0 0 6px">Importación lista ✓</h3>
      <p class="note" style="margin:0 0 10px">Se importaron <b>${done}</b> registros al destino elegido. Ya aparecen en Recepción, Dashboard y las listas.
      Si algo salió mal, puedes deshacer SOLO esta importación (borra exactamente esos ${done} registros).</p>
      <button class="btn danger" id="imp_undo" style="background:var(--danger);border-color:var(--danger)">Deshacer esta importación</button>
      <div class="msg" id="imp_undomsg"></div>
    </div>`;
    el("imp_undo").onclick = () => impUndo(lote, done);
  } catch (e) { msg.className = "msg err"; msg.textContent = "Error al importar: " + (e.code || e.message) + ` (se guardaron ${done}).`; }
  btn.disabled = false;
}

// Fechas/horas que vienen de Excel como número de serie
function impSerialFecha(n) {
  const d = new Date(Math.round((Math.floor(n) - 25569) * 86400000));
  const y = d.getUTCFullYear(), m = String(d.getUTCMonth() + 1).padStart(2, "0"), dd = String(d.getUTCDate()).padStart(2, "0");
  return `${dd}/${m}/${y}`;
}
function impSerialHora(n) {
  let s = Math.round((n - Math.floor(n)) * 86400); if (s >= 86400) s = 0;
  const h = Math.floor(s / 3600), mi = String(Math.floor((s % 3600) / 60)).padStart(2, "0"), se = String(s % 60).padStart(2, "0");
  return `${h}:${mi}:${se}`;
}
// Clave para detectar si una recepción ya existe
function impClave(r) {
  const f = String(r.fechaISO || "").slice(0, 10);
  const h = String(r.hora || "").trim().replace(/^0(\d:)/, "$1");
  const nit = String(r.nit || "").replace(/\D/g, "");
  const nro = String(r.nroRecepcion || "").trim();
  return [f, h, nit, nro].join("|");
}

async function impUndo(lote, n) {
  const msg = el("imp_undomsg"); msg.className = "msg"; msg.textContent = "Deshaciendo…";
  try {
    const ids = (await recSync()).filter(d => d.importLote === lote).map(d => d.id);
    let done = 0;
    const CH = 20;
    for (let i = 0; i < ids.length; i += CH) {
      await Promise.all(ids.slice(i, i + CH).map(id => deleteDoc(doc(db, "recepciones", id))));
      rcQuitar(ids.slice(i, i + CH));
      done += Math.min(CH, ids.length - i);
      msg.textContent = `Deshaciendo… ${done}/${ids.length}`;
    }
    recepLoaded = false;
    msg.className = "msg ok"; msg.textContent = `✓ Importación deshecha (${done} registros eliminados).`;
    el("imp_undo").disabled = true;
  } catch (e) { msg.className = "msg err"; msg.textContent = "No se pudo deshacer: " + (e.code || e.message); }
}


function escape(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m])); }

/* ══════════ EQUIPO EN VIVO (v117) ══════════
   Burbujas de quién está conectado (como Google Sheets) y campanita con los cambios de hoy en la Base de
   Datos (bdlog). Colección «presencia/{uid}» de crm-contax: cada pestaña avisa «sigo aquí» cada 60 s; se ve
   conectado si avisó hace menos de 2,5 min. Lo que otra persona anota en bdlog sale como aviso abajo. */
const PRZ = { lista: [], log: [], recHoy: [], nuevas: 0, desde: 0, activo: false, sinPermiso: false, vista: "", titulo: "", tab: "equipo", rango: "hoy", buscar: "", hist: null, histRango: "" };
const PRZ_COL = ["#235347", "#8E5B2E", "#3A5A8C", "#7A3E6B", "#2E7D6B", "#8C3A3A", "#5B6B2E", "#4B4B8C"];
function przColor(t) { let h = 0; for (const c of String(t || "")) h = (h * 31 + c.charCodeAt(0)) % 9973; return PRZ_COL[h % PRZ_COL.length]; }
function przIni(n) { const p = String(n || "?").trim().split(/\s+/); return ((p[0] || "?").charAt(0) + (p[1] ? p[1].charAt(0) : "")).toUpperCase(); }
function przNom(x) { return x.nombre || String(x.correo || "").split("@")[0] || "Alguien"; }
function przHace(ms) { const m = Math.round((Date.now() - ms) / 60000); return m < 1 ? "ahora" : m < 60 ? "hace " + m + " min" : "hace " + Math.round(m / 60) + " h"; }
function przAcc(a) { const t = String(a || "").replace(/_/g, " ").trim(); return t ? t.charAt(0).toUpperCase() + t.slice(1) : ""; }
function przMs(t) { return t && t.toMillis ? t.toMillis() : 0; }
function przLatir(salio) {
  if (!ME || PRZ.sinPermiso) return;
  setDoc(doc(db, "presencia", ME.uid), { correo: String(ME.email || "").toLowerCase(), nombre: ME.name || "", pagina: PRZ.vista, titulo: PRZ.titulo, visto: serverTimestamp(), salio: !!salio })
    .catch(e => { if (/permission/i.test(e && (e.code || e.message))) PRZ.sinPermiso = true; else console.warn("Presencia:", e); });
}
function przVivos() { return PRZ.lista.filter(x => !x.salio && Date.now() - przMs(x.visto) < 150000); }
function przToast(t) {
  const d = document.createElement("div");
  d.textContent = t; d.setAttribute("role", "status");
  d.style.cssText = "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#0B2B26;color:#fff;padding:11px 18px;border-radius:12px;font-size:14px;z-index:9999;box-shadow:0 8px 24px rgba(0,0,0,.25);max-width:min(560px,calc(100vw - 32px))";
  document.body.appendChild(d); setTimeout(() => d.remove(), 6000);
}
function przBur(x, chico) {
  return `<span title="${escape(przNom(x) + " · " + (x.titulo || x.pagina || "") + " · " + przHace(przMs(x.visto)))}" style="width:${chico ? 28 : 30}px;height:${chico ? 28 : 30}px;border-radius:50%;display:inline-grid;place-items:center;flex:none;color:#fff;font-weight:700;font-size:12px;background:${przColor(x.correo)};border:2px solid var(--panel);${chico ? "" : "margin-left:-6px;"}${x.pagina === PRZ.vista ? "box-shadow:0 0 0 2px #8EB69B;" : ""}">${escape(przIni(przNom(x)))}</span>`;
}
function przPintar() {
  const box = el("przBox"); if (!box) return;
  const otros = przVivos().filter(x => x.uid !== ME.uid);
  box.innerHTML = otros.slice(0, 5).map(x => przBur(x)).join("") + (otros.length > 5 ? `<span style="margin-left:4px;font-size:12px;color:var(--muted)">+${otros.length - 5}</span>` : "");
  box.style.paddingLeft = otros.length ? "6px" : "0";
  // Número rojo de cada botón: lo de hoy que llegó después de la última vez que se abrió
  const ev = przEventos(PRZ.log, PRZ.recHoy);
  PRZ_TABS.forEach(t => {
    const b = el("przB_" + t.k); if (!b || t.k === "mios") return;
    const visto = przVisto(t.k), cant = ev.filter(e => e.tipo === t.k && e.ms > visto).length;
    let n = b.querySelector(".prz-n");
    if (cant) { if (!n) { n = document.createElement("span"); n.className = "prz-n"; n.style.cssText = "position:absolute;top:-4px;right:-4px;min-width:17px;height:17px;padding:0 4px;border-radius:999px;background:#C0392B;color:#fff;font:700 10px/17px sans-serif;text-align:center"; b.appendChild(n); } n.textContent = cant > 9 ? "9+" : cant; }
    else if (n) n.remove();
  });
}
// ---- v134: 4 botones de actividad: Pasarela · Portal del Cliente · Equipo · Mis cambios ----
const PRZ_TABS = [
  { k: "pasarela", titulo: "Pasarela de pagos", ayuda: "pagos que entran por la pasarela", svg: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19M6 15h4"/>' },
  { k: "portal", titulo: "Portal del Cliente", ayuda: "ingresos, documentos y retiros de los clientes", svg: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>' },
  { k: "equipo", titulo: "Equipo", ayuda: "quién está conectado y lo que hicieron los demás", svg: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>' },
  { k: "mios", titulo: "Mis cambios", ayuda: "solo lo que hiciste tú", svg: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>' }
];
function przVisto(k) { try { return Number(localStorage.getItem("prz_visto_" + k)) || 0; } catch (e) { return 0; } }
function przMarcarVisto(k) { try { localStorage.setItem("prz_visto_" + k, String(Date.now())); } catch (e) {} }
function przYo() { return (ME && (ME.name || ME.email)) || ""; }
function przEsYo(uid, nombre) { return (uid && ME && uid === ME.uid) || (!!nombre && !!przYo() && String(nombre).trim().toLowerCase() === przYo().trim().toLowerCase()); }
// Convierte bdlog + recepciones en una lista de hechos { tipo, ms, quien, texto, detalle, nit }
function przEventos(logs, recs) {
  const ev = [], visto = new Set();
  const quien = (uid, nom) => uid === "pasarela" ? "pasarela" : uid === "portal" ? "portal" : przEsYo(uid, nom) ? "mios" : "equipo";
  (logs || []).forEach(l => {
    const ms = Date.parse(l.fechaISO || ""); if (!ms) return;
    if (l.porUid === "pasarela" && l.accion === "cambio_suscriptor") return; // ya sale como «Pagó …»: no repetir
    ev.push({ tipo: quien(l.porUid, l.porNombre), ms, quien: l.porNombre || "—", uid: l.porUid || "", texto: [przAcc(l.accion), l.nombre].filter(Boolean).join(" · "),
      detalle: [l.estadoAnterior && l.estadoNuevo ? l.estadoAnterior + " → " + l.estadoNuevo : "", l.detalle].filter(Boolean).join(" · "), nit: "" });
  });
  const num = v => typeof v === "number" ? v : (v && v.toMillis ? v.toMillis() : Date.parse(v || "") || 0);
  (recs || []).forEach(r => {
    if (!r || visto.has(r.id)) return; visto.add(r.id);
    const cli = r.clienteNombre || "—", serv = [r.servicio, r.mesRecepcion].filter(Boolean).join(" · "), imp = "Bs " + (Number(r.importe) || 0), nit = r.nit || "";
    const ini = Date.parse(r.fechaISO || "");
    if (ini) {
      if (r.atencion === "PASARELA" || r.pasarela) {
        const est = r.pasarela && r.pasarela.estado;
        ev.push({ tipo: "pasarela", ms: ini, quien: "Pasarela", uid: "pasarela", texto: "Pagó " + cli, detalle: serv + " · " + imp + (est === "revision" ? " · ⏳ por revisar" : est === "rechazado" ? " · ✖ rechazado" : ""), nit });
      } else ev.push({ tipo: quien(r.registradoPorUid, r.registradoPorNombre), ms: ini, quien: r.registradoPorNombre || "—", uid: r.registradoPorUid || "", texto: "Recepcionó a " + cli, detalle: serv + " · " + imp + (r.tipoPago ? " · " + r.tipoPago : ""), nit });
    }
    const extra = (ms, por, txt, det) => { if (ms && por) ev.push({ tipo: quien("", por), ms, quien: por, uid: "", texto: txt, detalle: det, nit }); };
    if (r.pasarela && r.pasarela.resueltoAt) extra(num(r.pasarela.resueltoAt), r.pasarela.resueltoPor, (r.pasarela.estado === "aprobado" ? "Aprobó el pago de " : "Rechazó el pago de ") + cli, serv + " · " + imp + (r.pasarela.motivoRechazo ? " · " + r.pasarela.motivoRechazo : ""));
    extra(num(r.dj_editadoAt), r.dj_editadoPor, "Trabajó la declaración de " + cli, serv);
    extra(num(r.ee_editadoAt), r.ee_editadoPor, "Trabajó el balance de " + cli, serv);
    extra(num(r.periodoAt), r.periodoPor, "Corrigió el período de " + cli, (r.periodoAntes || "") + " → " + (r.mesRecepcion || ""));
    extra(num(r.eliminadoAt), r.eliminadoPor, "Eliminó la recepción de " + cli, serv + " · " + imp);
  });
  return ev.sort((a, b) => b.ms - a.ms);
}
// Historial de más días: bdlog del rango + recepciones de la copia local (no gasta lecturas de recepciones)
async function przCargarRango() {
  const dias = PRZ.rango === "30" ? 30 : 7, d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (dias - 1));
  const snap = await getDocs(query(collection(db, "bdlog"), where("fechaISO", ">=", d.toISOString()), orderBy("fechaISO", "desc"), limit(dias === 30 ? 1500 : 600)));
  const recs = (await recSync()).filter(r => { const m = Math.max(Date.parse(r.fechaISO || "") || 0, Number(r._upd) || 0); return m >= d.getTime(); });
  PRZ.hist = { logs: snap.docs.map(x => x.data()), recs, desde: d.getTime() }; PRZ.histRango = PRZ.rango;
}
function przVer(tab) {
  if (tab) PRZ.tab = tab;
  let w = el("przDrawer");
  if (!w) {
    w = document.createElement("div"); w.id = "przDrawer";
    w.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:9998;display:flex;justify-content:flex-end";
    w.onclick = ev => { if (ev.target === w || ev.target.closest("[data-x]")) w.remove(); };
    document.body.appendChild(w);
  }
  przMarcarVisto(PRZ.tab); przPintar();
  const t = PRZ_TABS.find(x => x.k === PRZ.tab) || PRZ_TABS[2];
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  const cargando = PRZ.rango !== "hoy" && PRZ.histRango !== PRZ.rango;
  const base = PRZ.rango === "hoy" ? przEventos(PRZ.log, PRZ.recHoy).filter(e => e.ms >= hoy.getTime())
    : (PRZ.hist && PRZ.histRango === PRZ.rango ? przEventos(PRZ.hist.logs, PRZ.recHoy.concat(PRZ.hist.recs)).filter(e => e.ms >= PRZ.hist.desde) : []);
  const b = recNormTxt(PRZ.buscar.trim());
  const lista = base.filter(e => e.tipo === t.k && (!b || recNormTxt([e.quien, e.texto, e.detalle, e.nit].join(" ")).includes(b)));
  const cuantos = k => base.filter(e => e.tipo === k).length;
  const cuando = ms => { const d = new Date(ms); return (ms >= hoy.getTime() ? "" : d.toLocaleDateString("es-BO", { day: "2-digit", month: "2-digit" }) + " ") + d.toLocaleTimeString("es-BO", { hour: "2-digit", minute: "2-digit" }); };
  const fila = (bur, tt, sub) => `<div style="display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px solid var(--line)">${bur}<div style="min-width:0"><div>${tt}</div><div style="color:var(--muted);font-size:12px">${sub}</div></div></div>`;
  const otros = przVivos().filter(x => x.uid !== ME.uid);
  const filas = lista.slice(0, 400).map(e => fila(przBur({ correo: e.uid || e.quien, nombre: e.quien }, true),
    (t.k === "mios" ? "" : `<b>${escape(e.quien)}</b> · `) + escape(e.texto) + fichaOjo(e.nit), escape(cuando(e.ms) + (e.detalle ? " · " + e.detalle : "")))).join("");
  w.innerHTML = `<div style="width:min(480px,100vw);height:100%;overflow:auto;background:var(--panel);padding:18px 20px;box-shadow:-8px 0 24px rgba(0,0,0,.2)">
    <div style="display:flex;align-items:center;margin-bottom:10px"><h2 style="margin:0;font-size:19px">Actividad</h2><button class="btn ghost" data-x style="margin-left:auto">Cerrar</button></div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">${PRZ_TABS.map(x => `<button class="mini" data-ptab="${x.k}" style="${x.k === t.k ? "background:#235347;color:#fff;border-color:#235347" : ""}">${escape(x.titulo)} <b>${cargando ? "…" : cuantos(x.k)}</b></button>`).join("")}</div>
    <div style="display:flex;gap:6px;margin-bottom:6px"><select id="przRango" class="mini" style="padding:7px"><option value="hoy"${PRZ.rango === "hoy" ? " selected" : ""}>Hoy</option><option value="7"${PRZ.rango === "7" ? " selected" : ""}>Últimos 7 días</option><option value="30"${PRZ.rango === "30" ? " selected" : ""}>Últimos 30 días</option></select>
      <input id="przBuscar" class="mini" style="padding:7px;flex:1;min-width:0" placeholder="Buscar cliente, persona o acción…" value="${escape(PRZ.buscar)}"></div>
    <p class="note" style="margin:0 0 8px">${escape(t.ayuda.charAt(0).toUpperCase() + t.ayuda.slice(1))}.${t.k === "portal" ? " Incluye los retiros que piden de su billetera (desde la versión 61 del puente)." : ""}</p>
    ${t.k === "equipo" ? `<h3 style="font-size:14px;margin:6px 0">Conectados ahora</h3>${otros.length ? otros.map(x => fila(przBur(x, true), `<b>${escape(przNom(x))}</b>`, escape((x.titulo || x.pagina || "") + " · " + przHace(przMs(x.visto))))).join("") : `<p style="color:var(--muted);margin:0 0 8px">Solo tú${PRZ.sinPermiso ? " (falta publicar la regla «presencia»)" : ""}.</p>`}<h3 style="font-size:14px;margin:14px 0 4px">Lo que hicieron los demás</h3>` : ""}
    ${cargando ? `<p class="lead"><span class="cx-spin"></span> Trayendo el historial…</p>` : filas || `<p style="color:var(--muted)">No hay nada ${PRZ.rango === "hoy" ? "hoy" : "en estos días"}${b ? " con esa búsqueda" : ""}.</p>`}
    ${lista.length > 400 ? `<p class="note">Se muestran los 400 más recientes. Usa el buscador.</p>` : ""}</div>`;
  w.querySelectorAll("[data-ptab]").forEach(x => x.onclick = () => przVer(x.dataset.ptab));
  w.querySelector("#przRango").onchange = ev => { PRZ.rango = ev.target.value; przVer(); };
  const bu = w.querySelector("#przBuscar");
  bu.oninput = () => { clearTimeout(PRZ._bt); PRZ._bt = setTimeout(() => { PRZ.buscar = bu.value; przVer(); const n = el("przBuscar"); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 300); };
  if (cargando) przCargarRango().then(() => { if (el("przDrawer")) przVer(); }).catch(e => { PRZ.rango = "hoy"; alert("No se pudo traer el historial: " + (e.code || e.message)); if (el("przDrawer")) przVer(); });
}
function przIniciar() {
  if (PRZ.activo || !ME) return;
  PRZ.activo = true; PRZ.desde = Date.now();
  try { avIniciar(); } catch (e) { console.warn("Avisos:", e); }
  const sp = document.querySelector(".topbar .sp");
  if (sp && !el("przBox")) {
    sp.insertAdjacentHTML("afterend", `<div id="przBox" style="display:flex;align-items:center"></div>` + PRZ_TABS.map(t => `<button id="przB_${t.k}" class="prz-btn" data-prz="${t.k}" title="${escape(t.titulo + ": " + t.ayuda)}" aria-label="${escape(t.titulo)}" style="position:relative;background:none;border:1px solid var(--line);border-radius:10px;width:36px;height:36px;display:grid;place-items:center;cursor:pointer;color:inherit;margin-left:6px"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${t.svg}</svg></button>`).join(""));
    document.querySelectorAll(".prz-btn").forEach(b => b.onclick = () => przVer(b.dataset.prz));
  }
  onSnapshot(collection(db, "presencia"), q => { PRZ.lista = q.docs.map(d => ({ uid: d.id, ...d.data() })); przPintar(); },
    e => { if (/permission/i.test(e && (e.code || e.message))) PRZ.sinPermiso = true; });
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  onSnapshot(query(collection(db, "bdlog"), where("fechaISO", ">=", hoy.toISOString()), orderBy("fechaISO", "desc"), limit(300)), q => {
    PRZ.log = q.docs.map(d => d.data());
    q.docChanges().forEach(c => {
      const l = c.doc.data();
      if (c.type === "added" && l.accion === "retiro_solicitado" && new Date(l.fechaISO).getTime() >= PRZ.desde - 5000) setTimeout(avRetRevisar, 1500);
      if (c.type !== "added" || c.doc.metadata.hasPendingWrites || l.porUid === ME.uid || new Date(l.fechaISO).getTime() < PRZ.desde - 5000) return;
      przToast("🔔 " + (l.porNombre || "Alguien") + ": " + [przAcc(l.accion), l.nombre, l.estadoNuevo].filter(Boolean).join(" · ").slice(0, 140));
    });
    przPintar();
  }, e => console.warn("bdlog en vivo:", e));
  // Recepciones creadas o cambiadas hoy (pasarela, registros del equipo, declaraciones…): solo lo de hoy
  let recPrimera = true;
  onSnapshot(query(collection(db, "recepciones"), where("_upd", ">=", hoy.getTime())), q => {
    PRZ.recHoy = q.docs.map(d => rcLimpio(d.id, d.data()));
    if (!recPrimera) q.docChanges().forEach(c => {
      if (c.type !== "added" || c.doc.metadata.hasPendingWrites) return;
      const r = c.doc.data();
      if (r.atencion === "PASARELA") przToast("💳 Pago por la pasarela: " + (r.clienteNombre || "") + " · " + (r.servicio || "") + " · Bs " + (r.importe || 0));
    });
    recPrimera = false;
    PRZ.recHoy.forEach(r => { if (!r.eliminado) rcPoner(r.id, r); });
    przPintar();
  }, e => console.warn("recepciones en vivo:", e));
  przLatir();
  setInterval(() => { if (!document.hidden) przLatir(); }, 60000);
  setInterval(przPintar, 30000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) przLatir(); });
  window.addEventListener("pagehide", () => przLatir(true));
}
/* ===== v166 · Avisos emergentes (pagos de la pasarela en revisión y retiros de billetera) =====
   Quién los recibe se marca en Usuarios (🔔), guardado en config/app.avisoRevision y avisoRetiro ({ uid: true }).
   · Pagos en revisión: escucha en vivo las recepciones con pasarela.estado == "revision". Si la ventana se cierra
     y siguen pendientes, vuelve a salir cada 5 minutos y al volver a la pestaña o cambiar de sección (pasado 1 min).
   · Retiros: al entrar y cuando llega un «retiro_solicitado» en bdlog, pide los retiros al puente (admin_referidos)
     y muestra los pendientes que esta persona aún no marcó «Ya avisé» (se recuerda en este navegador). */
const AVE = { rev: [], revIni: false, revCerradoMs: 0, retIni: false, retCargando: false };
const AV_REPETIR_MS = 5 * 60000;
function avRecibe(t) { return !!(ME && AVISOS_CFG[t] && AVISOS_CFG[t][ME.uid]); }
function avFechaHora(iso) { if (!iso) return ""; const d = new Date(iso); if (isNaN(d)) return String(iso); const p = n => String(n).padStart(2, "0"); return p(d.getDate()) + "/" + p(d.getMonth() + 1) + "/" + d.getFullYear() + " " + p(d.getHours()) + ":" + p(d.getMinutes()); }
function avBs(n) { return "Bs " + (Number(n) || 0).toLocaleString("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
// v196 · Tareas del calendario con «Avisar hasta que se marque como hecha»: ventana al entrar y cada 30 min mientras sigan pendientes.
// Si está asignada a alguien, solo le sale a esa persona. Antes de volver a mostrarla se recargan los eventos (otro pudo marcarla).
const AV_CAL = { ini: false, cerradoMs: 0 };
function avCalLista() { return evPorAtender(0).filter(e => e.insistir && (!e.asignadoUid || (ME && e.asignadoUid === ME.uid))); }
async function avCalRevisar(recargar) {
  if (document.hidden || el("av_cal") || Date.now() - AV_CAL.cerradoMs < 30 * 60000) return;
  if (recargar || !evLoaded) { if (evLoaded && !avCalLista().length) return; await evLoad(); }
  if (avCalLista().length) avCalMostrar();
}
function avCalMostrar() {
  const L = avCalLista();
  if (!L.length) { const w = el("av_cal"); if (w) w.remove(); return; }
  const bg = avVentana("av_cal", `<div style="padding:18px 20px">
    <div style="display:flex;gap:10px;align-items:flex-start"><div style="font-size:30px;line-height:1">📅</div><div style="flex:1"><h3 style="margin:0;color:#0B2B26">${L.length === 1 ? "Hay 1 tarea del calendario por hacer" : "Hay " + L.length + " tareas del calendario por hacer"}</h3>
      <p style="margin:4px 0 0;font-size:13px;color:#163832">Esta ventana vuelve a salir cada 30 minutos hasta que se marquen como hechas.</p></div></div>
    <div style="margin-top:12px">${L.map(e => { const [t, c] = evEstado(e); return `<div style="display:flex;gap:10px;align-items:center;border:1px solid #DAF1DE;border-left:4px solid ${c};border-radius:9px;padding:9px 11px;margin-bottom:7px">
      <div style="flex:1;min-width:0"><div style="font-weight:700">${escape(e.titulo || "")}</div><div style="font-size:12px;color:#163832"><b style="color:${c}">${escape(t)}</b> · ${escape(evPlazoTxt(e))}</div>${e.nota ? `<div style="font-size:12px;color:#163832;margin-top:2px">${escape(e.nota)}</div>` : ""}</div>
      <button class="btn avc-ok" data-id="${e.id}" data-occ="${e._occ || ""}" style="flex-shrink:0;background:#2E7D5B;border-color:#2E7D5B;color:#fff">✓ ${escape(e.textoHecho || "Hecho")}</button></div>`; }).join("")}</div>
    <div style="display:flex;justify-content:flex-end;margin-top:10px"><button class="btn sec" id="av_cal_x" style="border:1px solid #8EB69B">Recordar en 30 min</button></div></div>`);
  bg.querySelector("#av_cal_x").onclick = () => { AV_CAL.cerradoMs = Date.now(); bg.remove(); };
  bg.querySelectorAll(".avc-ok").forEach(b => b.onclick = () => { b.disabled = true; evTerminar(b.dataset.id, true, b.dataset.occ || undefined); });
}
function avIniciar() {
  if (!ME) return;
  if (!AV_CAL.ini) { AV_CAL.ini = true; setTimeout(() => avCalRevisar(false).catch(() => {}), 3000); setInterval(() => avCalRevisar(true).catch(() => {}), 5 * 60000); }
  if (avRecibe("revision") && !AVE.revIni) {
    AVE.revIni = true;
    onSnapshot(query(collection(db, "recepciones"), where("pasarela.estado", "==", "revision")), q => {
      const antes = new Set(AVE.rev.map(r => r.id));
      AVE.rev = q.docs.map(d => ({ id: d.id, ...d.data() })).filter(r => !r.eliminado).sort((a, b) => String(a.fechaISO || "").localeCompare(String(b.fechaISO || "")));
      if (!AVE.rev.length) { const w = el("av_rev"); if (w) w.remove(); return; }
      if (el("av_rev") || AVE.rev.some(r => !antes.has(r.id))) avRevMostrar();
    }, e => console.warn("Avisos (pagos en revisión):", e));
    setInterval(() => avRevQuizas(AV_REPETIR_MS), 30000);
    document.addEventListener("visibilitychange", () => avRevQuizas(60000));
  }
  if (avRecibe("retiro") && !AVE.retIni) { AVE.retIni = true; setTimeout(avRetRevisar, 4000); setInterval(avRetRevisar, 15 * 60000); }
}
// Vuelve a mostrar la ventana si siguen pagos en revisión y pasó «espera» desde que se cerró
function avRevQuizas(espera) {
  if (!AVE.revIni || !avRecibe("revision") || document.hidden || !AVE.rev.length || el("av_rev")) return;
  if (Date.now() - AVE.revCerradoMs < espera) return;
  avRevMostrar();
}
function avVentana(id, html) {
  let bg = el(id);
  if (!bg) { bg = document.createElement("div"); bg.id = id; bg.style = "position:fixed;inset:0;background:rgba(5,31,32,.6);z-index:" + (id === "av_ret" ? 201 : 200) + ";display:flex;align-items:center;justify-content:center;padding:20px"; document.body.appendChild(bg); }
  bg.innerHTML = `<div style="background:#fff;color:#051F20;border-radius:16px;max-width:620px;width:100%;max-height:90vh;overflow:auto;box-shadow:0 18px 50px rgba(0,0,0,.35);border-top:8px solid #235347">${html}</div>`;
  return bg;
}
function avRevMostrar() {
  if (!AVE.rev.length) return;
  const n = AVE.rev.length, total = AVE.rev.reduce((t, r) => t + (Number(r.importe) || 0), 0);
  const filas = AVE.rev.map(r => `<tr><td style="padding:6px 8px;border-bottom:1px solid #DAF1DE;white-space:nowrap">${escape(avFechaHora(r.fechaISO))}</td><td style="padding:6px 8px;border-bottom:1px solid #DAF1DE"><b>${escape(r.clienteNombre || "—")}</b><div style="font-size:12px;color:#235347">NIT ${escape(String(r.nit || "—"))}</div></td><td style="padding:6px 8px;border-bottom:1px solid #DAF1DE">${escape([r.servicio, r.detalleServicio].filter(Boolean).join(" · "))}</td><td style="padding:6px 8px;border-bottom:1px solid #DAF1DE;text-align:right;white-space:nowrap"><b>${avBs(r.importe)}</b></td></tr>`).join("");
  const bg = avVentana("av_rev", `<div style="padding:18px 20px">
    <div style="display:flex;gap:10px;align-items:flex-start"><div style="font-size:30px;line-height:1">⏳</div><div style="flex:1"><h3 style="margin:0;color:#0B2B26">${n === 1 ? "Hay 1 pago de la pasarela en revisión" : "Hay " + n + " pagos de la pasarela en revisión"}</h3>
      <p style="margin:4px 0 0;font-size:13px;color:#163832">Revísalos y apruébalos o recházalos en <b>Pasarela → Pagos en revisión</b>. Esta ventana vuelve a salir hasta que no quede ninguno.</p></div></div>
    <table data-tbl-no style="width:100%;border-collapse:collapse;font-size:13px;margin-top:12px"><thead><tr style="background:#0B2B26;color:#fff"><th style="padding:6px 8px;text-align:left">Fecha</th><th style="padding:6px 8px;text-align:left">Cliente</th><th style="padding:6px 8px;text-align:left">Servicio</th><th style="padding:6px 8px;text-align:right">Importe</th></tr></thead><tbody>${filas}</tbody>
      <tfoot><tr><td colspan="3" style="padding:6px 8px;text-align:right">Total</td><td style="padding:6px 8px;text-align:right"><b>${avBs(total)}</b></td></tr></tfoot></table>
    <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:14px">
      <button class="btn sec" id="av_rev_x" style="border:1px solid #8EB69B">Cerrar (recordar en 5 min)</button>
      <button class="btn" id="av_rev_ir">Ir a revisar</button></div></div>`);
  const cerrar = () => { AVE.revCerradoMs = Date.now(); bg.remove(); };
  bg.querySelector("#av_rev_x").onclick = cerrar;
  bg.querySelector("#av_rev_ir").onclick = () => {
    cerrar(); PA_UI.tab = "revision";
    const b = document.querySelector('nav.tabs button[data-v="pasarela"]');
    if (b) switchView("pasarela", b); else alert("Tu usuario no tiene acceso a la sección Pasarela. Pídele al administrador que te la habilite.");
  };
}
function avRetVistos() { try { return JSON.parse(localStorage.getItem("avRetVistos_" + ME.uid) || "[]"); } catch (e) { return []; } }
function avRetMarcar(id) { const v = avRetVistos(); if (v.indexOf(id) < 0) v.push(id); try { localStorage.setItem("avRetVistos_" + ME.uid, JSON.stringify(v.slice(-300))); } catch (e) {} }
async function avRetRevisar() {
  if (!avRecibe("retiro") || AVE.retCargando || el("av_ret")) return;
  AVE.retCargando = true;
  try {
    const R = await paRefApi({ action: "admin_referidos" });
    PA_UI.ref = R; try { paRefRepintar(); } catch (e) {}
    const vistos = avRetVistos();
    const pend = (R.retiros || []).filter(r => r.estado === "pendiente" && r._id && vistos.indexOf(r._id) < 0).sort((a, b) => String(a.fechaISO || "").localeCompare(String(b.fechaISO || "")));
    if (pend.length) avRetMostrar(pend);
  } catch (e) { console.warn("Avisos (retiros):", e.message || e); }
  AVE.retCargando = false;
}
function avRetTexto(r) {
  return "💸 *Solicitud de retiro de billetera*\nCliente: " + (r.nombre || "—") + "\nNIT: " + (r.nit || "—") + "\nCelular: " + (r.celular || "—") + "\nMonto a pagar: " + avBs(r.monto) + "\nCuenta / datos para el pago: " + (r.cuenta || "—") + "\nSolicitado: " + avFechaHora(r.fechaISO);
}
function avRetMostrar(lista) {
  const r = lista[0], quedan = lista.length - 1;
  const fila = (k, v, grande) => `<tr><td style="padding:8px 10px;color:#235347;font-size:13px;width:38%;border-bottom:1px solid #DAF1DE">${k}</td><td style="padding:8px 10px;border-bottom:1px solid #DAF1DE;${grande ? "font-size:24px;font-weight:800;color:#0B2B26" : "font-size:15px;font-weight:600"}">${v}</td></tr>`;
  const bg = avVentana("av_ret", `<div style="padding:18px 20px">
    <div style="background:#0B2B26;color:#DAF1DE;border-radius:12px;padding:12px 14px;display:flex;align-items:center;gap:10px"><div style="font-size:28px">💸</div><div><div style="font-size:18px;font-weight:800;color:#fff">Solicitud de retiro de billetera</div><div style="font-size:12px">NUMMEROS by CONTAX · saldo de referidos</div></div></div>
    <table data-tbl-no style="width:100%;border-collapse:collapse;margin-top:10px">
      ${fila("Cliente", escape(r.nombre || "—"))}${fila("NIT", escape(String(r.nit || "—")))}${fila("Celular", escape(String(r.celular || "—")))}
      ${fila("Monto a pagar", avBs(r.monto), true)}${fila("Cuenta / datos para el pago", escape(r.cuenta || "—").replace(/\n/g, "<br>"))}${fila("Solicitado", escape(avFechaHora(r.fechaISO)))}</table>
    <p style="font-size:12.5px;color:#163832;margin:10px 0 0">Saca captura y avisa al grupo. El pago se marca en <b>Pasarela → Premios → Referidos y billeteras</b>.${quedan ? ` <b>Hay ${quedan} retiro${quedan === 1 ? "" : "s"} más esperando.</b>` : ""}</p>
    <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:14px">
      <button class="btn sec" id="av_ret_x" style="border:1px solid #8EB69B">Cerrar</button>
      <button class="btn sec" id="av_ret_cp" style="border:1px solid #8EB69B">Copiar texto</button>
      <button class="btn" id="av_ret_ok">✓ Ya avisé al grupo</button></div></div>`);
  bg.querySelector("#av_ret_x").onclick = () => bg.remove();
  bg.querySelector("#av_ret_cp").onclick = async () => { const b = bg.querySelector("#av_ret_cp"); try { await navigator.clipboard.writeText(avRetTexto(r)); b.textContent = "✓ Copiado"; } catch (e) { prompt("Copia el texto:", avRetTexto(r)); } };
  bg.querySelector("#av_ret_ok").onclick = () => { avRetMarcar(r._id); bg.remove(); if (quedan) avRetMostrar(lista.slice(1)); };
}
function przPagina(v) {
  PRZ.vista = v; PRZ.titulo = (el("pgTitle") && el("pgTitle").textContent) || v;
  if (!PRZ.activo) przIniciar(); else { przLatir(); przPintar(); }
}

// ======================================================================
// v137 · Riders nuevos (trámite de NIT, Ciudadanía Digital, matrícula SEPREC y ROE)
// Reemplaza al Google Sheets "Registro_Riders_CONTAX_MTG". Colección `ridersNuevos` de crm-contax.
// Un rider NO es cliente hasta que se pulsa «Pasar a cliente»: ahí se crea (o se une) su ficha en
// `bdclientes` copiando los datos, sin volver a escribirlos. `clienteDocId` une el rider con su ficha.
// ======================================================================
const RID_COLL = "ridersNuevos";
const RID = { list: null, q: "", est: "", cli: "", rev: false, cargando: null };
const RID_PASOS = [["nitListo", "NIT"], ["ciudadania", "Ciud. digital"], ["matListo", "Matrícula"], ["roe", "ROE"]];
function ridDig(v) { return String(v == null ? "" : v).replace(/\D/g, ""); }
function ridCel(v) { const d = ridDig(v); return d.length >= 8 ? d.slice(-8) : d; }
function ridNorm(s) { return String(s || "").toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim(); }
// Fechas: se guardan como dd/mm/aaaa (igual que el Sheets y la BD)
function ridISO(dmy) { const m = String(dmy || "").trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); return m ? m[3] + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0") : ""; }
function ridDMY(iso) { const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[3] + "/" + m[2] + "/" + m[1] : ""; }
function ridHoy() { return ridDMY(todayISO()); }
function ridSi(v) { if (v === true) return true; return /^(si|sí|s|x|true|1|ok)$/i.test(String(v == null ? "" : v).trim()); }
function ridEstado(r) {
  if (r.nitListo && r.matListo && r.roe) return "Completado";
  if (r.fechaRecepcion || r.nitListo || r.nit || r.ciudadania || r.fechaPago || r.matListo || r.roe) return "En trámite";
  return "Pendiente de iniciar";
}
// v149 · El cobro es fijo (Bs 50): o está Pagado (50) o Pendiente (0). A los de octubre 2026 no se les cobró.
function ridCobra(r) { const iso = ridISO(r.fechaRecepcion); return !iso || iso.slice(0, 7) >= "2026-11"; }
function ridPagado(r) { return Number(r.pagado) >= 50; }
function ridPagoTxt(r) { return !ridCobra(r) ? "Gratis (octubre)" : ridPagado(r) ? "Pagado" : "Pendiente"; }
function ridSaldo(r) { return ridCobra(r) && !ridPagado(r) ? 50 : 0; }
// Avisos «Revisar»: datos repetidos o raros. No se corrige nada solo: el equipo decide.
function ridAvisos(r, todos) {
  const a = [], ci = ridDig(r.ci), nit = ridDig(r.nit), cel = ridCel(r.celular);
  if (!ci && !cel) a.push("Registro casi vacío: sin C.I. ni celular");
  else if (!ci) a.push("Falta el C.I.");
  if (r.nitListo && !nit) a.push("Dice «NIT listo» pero no tiene el número de NIT");
  if (nit && ci && nit.length >= 10 && nit.indexOf(ci) !== 0) a.push("El NIT no empieza con el C.I. (¿datos cruzados con otro rider?)");
  if (r.correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(r.correo).trim())) a.push("Correo con formato raro");
  const hoy = todayISO();
  [["fechaRecepcion", "recepción"], ["fechaNit", "apertura del NIT"], ["fechaPago", "pago de la matrícula"], ["fechaMat", "emisión de la matrícula"], ["fechaRoe", "habilitación del ROE"]].forEach(([k, t]) => {
    const iso = ridISO(r[k]); if (r[k] && !iso) a.push("Fecha de " + t + " mal escrita: " + r[k]); else if (iso && iso > hoy) a.push("Fecha de " + t + " en el futuro: " + r[k]);
  });
  const fr = ridISO(r.fechaRecepcion), fn = ridISO(r.fechaNit);
  if (fr && fn && new Date(fn) - new Date(fr) > 60 * 86400000) a.push("La recepción (" + r.fechaRecepcion + ") es más de 2 meses antes de la apertura del NIT (" + r.fechaNit + "): ¿fecha mal escrita?");
  (todos || []).forEach(o => {
    if (o.id === r.id) return;
    const rep = [];
    if (ci && ridDig(o.ci) === ci) rep.push("C.I.");
    if (nit && ridDig(o.nit) === nit) rep.push("NIT");
    if (cel && ridCel(o.celular) === cel) rep.push("celular");
    if (ci && ridDig(o.ci) !== ci && ridDig(o.nit).indexOf(ci) === 0) rep.push("C.I. (su NIT empieza con este C.I.)");
    if (rep.length) a.push("Mismo " + rep.join(", ") + " que " + (o.nombre || "otro rider"));
  });
  return a;
}
// Busca al rider en la Base de Datos de clientes: fuerte = mismo NIT o C.I.; débil = solo el celular
function ridEnBD(r) {
  const ci = ridDig(r.ci), nit = ridDig(r.nit), cel = ridCel(r.celular);
  if (r.clienteDocId) { const c = BD.find(x => x._docid === r.clienteDocId); if (c) return { c, tipo: "unido" }; }
  let c = BD.find(x => (nit && fiNit(bdV(x, "nit")) === nit) || (ci && ridDig(bdV(x, "ci")) === ci) || (ci && fiNit(bdV(x, "nit")).indexOf(ci) === 0 && fiNit(bdV(x, "nit")).length - ci.length <= 3));
  if (c) return { c, tipo: "fuerte" };
  c = cel ? BD.find(x => ridCel(bdV(x, "celular")) === cel) : null;
  return c ? { c, tipo: "celular" } : null;
}
async function ridCargar(forzar) {
  if (RID.list && !forzar) return RID.list;
  const sn = await getDocs(collection(db, RID_COLL));
  RID.list = sn.docs.map(d => Object.assign({ id: d.id }, d.data())).sort((a, b) => (Number(a.n) || 0) - (Number(b.n) || 0));
  return RID.list;
}
function ridBDFresca() { return new Promise(res => { try { bdLoadFirebase(() => res(), false); } catch (e) { res(); } }); }
async function renderRiders() {
  const v = el("v-riders"); if (!v) return;
  v.innerHTML = `<h1>Riders nuevos</h1><p class="lead"><span class="cx-spin"></span> Cargando…</p>`;
  try { await Promise.all([ridCargar(true), ridBDFresca()]); }
  catch (e) {
    const code = String((e && (e.code || e.message)) || e);
    v.innerHTML = `<h1>Riders nuevos</h1><div class="formcard" style="max-width:none;border-color:var(--warn)"><b style="color:var(--warn)">No se pudo leer la lista (${escape(code)}).</b>${/permission/i.test(code) ? ` <span class="note">Falta publicar las reglas de Firestore con la colección «ridersNuevos».</span>` : ""}</div>`;
    return;
  }
  paintRiders();
  ridAutoFichas().then(ridAutoRecepciones);
}
function ridPaso(ok, fecha, txt) {
  return `<span title="${escape(txt)}${fecha ? " · " + escape(fecha) : ""}" style="display:inline-block;white-space:nowrap;font-size:12px;padding:2px 7px;border-radius:20px;border:1px solid ${ok ? "#8EB69B" : "var(--line)"};background:${ok ? "rgba(142,182,155,.22)" : "transparent"};color:${ok ? "var(--txt)" : "var(--muted)"}">${ok ? "✓" : "—"}${fecha ? " " + escape(fecha.slice(0, 5)) : ""}</span>`;
}
function ridEstadoPill(e) {
  const c = e === "Completado" ? "#235347" : e === "En trámite" ? "#b7791f" : "#8a8f98";
  return `<span style="display:inline-block;white-space:nowrap;font-size:12px;font-weight:600;padding:2px 8px;border-radius:20px;color:#fff;background:${c}">${escape(e)}</span>`;
}
// v141 · Ficha de la BD de cada rider (todos son clientes). El estado sale SIEMPRE de la Base de Datos:
// si allí lo desactivan o cambian de estado, aquí se ve igual.
function ridFicha(r) { const e = ridEnBD(r); return e && e.tipo !== "celular" ? e.c : null; }
const RID_MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
function ridMesTxt(ym) { const m = String(ym || "").match(/^(\d{4})-(\d{2})$/); return m ? RID_MESES[Number(m[2]) - 1] + " " + m[1] : "Sin fecha"; }
// Columnas: k = clave, t = título, v = texto para ordenar y filtrar, h = cómo se ve, sel = filtro con lista
function ridColumnas() {
  const si = b => b ? "✓" : "—";
  return [
    { k: "num", t: "N.º", v: f => f.num, h: f => `<span class="mono">${f.num}</span>`, num: true },
    { k: "nombre", t: "Nombre", v: f => f.r.nombre || "", h: f => `<b>${escape(f.r.nombre || "—")}</b>${f.r.nit ? fichaOjo(f.r.nit) : ""}${f.av.length ? ` <span title="${escape(f.av.join("\n"))}" style="color:var(--danger);cursor:help">⚠</span>` : ""}` },
    { k: "ci", t: "C.I.", v: f => f.r.ci || "", h: f => `<span class="mono">${escape(f.r.ci || "—")}</span>` },
    { k: "celular", t: "Celular", v: f => f.r.celular || "", h: f => `<span class="mono">${escape(f.r.celular || "—")}</span>` },
    { k: "recep", t: "Recepción", v: f => ridISO(f.r.fechaRecepcion) || "", h: f => `<span class="mono">${escape(f.r.fechaRecepcion || "—")}</span>` },
    { k: "nitListo", t: "NIT listo", v: f => si(f.r.nitListo), h: f => ridPaso(f.r.nitListo, f.r.fechaNit, "NIT"), sel: true },
    { k: "nit", t: "N.º NIT", v: f => f.r.nit || "", h: f => `<span class="mono">${escape(f.r.nit || "—")}</span>` },
    { k: "correo", t: "Correo", v: f => f.r.correo || "", h: f => `<span class="mono" style="font-size:12px">${escape(f.r.correo || "—")}</span>` },
    // v146 · Contraseña siempre visible en la tabla (solo para quien puede editar clientes, igual que en la ficha)
    ...(canEditClientes() ? [{ k: "password", t: "Contraseña", v: f => f.r.password || "", h: f => `<span class="mono">${escape(f.r.password || "—")}</span>` }] : []),
    { k: "ciud", t: "Ciud. digital", v: f => si(f.r.ciudadania), h: f => ridPaso(f.r.ciudadania, "", "Ciudadanía Digital"), sel: true },
    { k: "mat", t: "Matrícula", v: f => si(f.r.matListo), h: f => ridPaso(f.r.matListo, f.r.fechaMat, "Matrícula") + (f.r.fechaPago ? `<div style="font-size:11px;color:var(--muted);margin-top:2px">pago ${escape(f.r.fechaPago)}</div>` : ""), sel: true },
    { k: "roe", t: "ROE", v: f => si(f.r.roe), h: f => ridPaso(f.r.roe, f.r.fechaRoe, "ROE"), sel: true },
    { k: "tramite", t: "Trámite", v: f => f.e, h: f => ridEstadoPill(f.e), sel: true },
    { k: "cliente", t: "Estado en la BD", v: f => f.estTxt, h: f => f.c ? `<span class="badge ${f.ei.cls}">${escape(f.ei.raw || "Sin estado")}</span>${bdV(f.c, "codigoId") ? `<div style="font-size:11px;color:var(--muted);margin-top:2px">Código ${escape(bdV(f.c, "codigoId"))}</div>` : ""}` : `<span class="badge off">${escape(f.estTxt)}</span>`, sel: true },
    { k: "pago", t: "Pago", v: f => ridPagoTxt(f.r), sel: true,
      h: f => { const t = ridPagoTxt(f.r), pg = t === "Pagado";
        return `${t === "Gratis (octubre)" ? '<span style="display:inline-block;white-space:nowrap;font-size:12px;font-weight:600;padding:2px 8px;border-radius:20px;color:#fff;background:#8a8f98">Bs 0 · Gratis (octubre)</span>' : `<span style="display:inline-block;white-space:nowrap;font-size:12px;font-weight:600;padding:2px 8px;border-radius:20px;color:#fff;background:${pg ? "#235347" : "var(--danger)"}">Bs ${pg ? RID_PAGO : 0} · ${t}</span>`}${pg && f.r.formaPago ? `<div style="font-size:11px;color:var(--muted);margin-top:2px;white-space:nowrap">${escape(f.r.formaPago)}${f.r.cuentaQR ? " · " + escape(f.r.cuentaQR) : ""}</div>` : ""}${f.r.recepcionNro ? `<div style="font-size:11px;color:#235347;white-space:nowrap">✓ Rec. N° ${escape(String(f.r.recepcionNro))} · ${escape(f.r.recepcionPeriodo || "")}</div>` : ""}${f.r.recepcionPrevia ? `<div style="font-size:11px;color:#b7791f;font-weight:600;white-space:nowrap" title="Ya tenía su declaración recepcionada: revisar si pagó aparte">⚠ Ya tenía Rec. N° ${escape(String(f.r.recepcionPrevia.nro || ""))} (Bs ${escape(String(f.r.recepcionPrevia.importe || ""))})</div>` : ""}`; } },
    { k: "fcobro", t: "Fecha de pago", v: f => ridISO(f.r.fechaCobro) || "", h: f => f.r.fechaCobro ? `<span class="mono">${escape(f.r.fechaCobro)}</span>` : '<span style="color:var(--muted)">—</span>' },
    { k: "obs", t: "Observaciones", v: f => f.r.obs || "", h: f => f.r.obs ? `<div class="rid-obs" title="${escape(f.r.obs)}">${escape(f.r.obs)}</div>` : "" }
  ];
}
function paintRiders() {
  const v = el("v-riders"); if (!v) return;
  const canEdit = canEditClientes(), L = RID.list || [];
  RID.colF = RID.colF || {}; RID.sort = RID.sort || { k: "recep", dir: 1 };
  // N.º automático: orden de recepción (la más antigua primero); sin fecha van al final
  const orden = L.slice().sort((a, b) => (ridISO(a.fechaRecepcion) || "9999") .localeCompare(ridISO(b.fechaRecepcion) || "9999") || String(a.creadoISO || "").localeCompare(String(b.creadoISO || "")) || (Number(a.n) || 0) - (Number(b.n) || 0));
  const numDe = {}; orden.forEach((r, i) => numDe[r.id] = i + 1);
  const filas = orden.map(r => {
    const c = ridFicha(r), ei = c ? bdEstadoInfo(c) : null;
    const estTxt = c ? (ei.raw || "Sin estado") : (r.desvinculadoISO ? "Desvinculado" : "Sin ficha en la BD");
    return { r, num: numDe[r.id], e: ridEstado(r), av: ridAvisos(r, L), c, ei, estTxt, activo: !!(c && ei.activo), saldo: ridSaldo(r), mes: (ridISO(r.fechaRecepcion) || "").slice(0, 7) };
  });
  const k = { total: filas.length, pend: 0, tram: 0, comp: 0, act: 0, inact: 0, sinf: 0, rev: 0, debe: 0 };
  filas.forEach(f => { if (f.e === "Completado") k.comp++; else if (f.e === "En trámite") k.tram++; else k.pend++; if (f.activo) k.act++; else if (f.c || f.r.desvinculadoISO) k.inact++; else k.sinf++; if (f.av.length) k.rev++; if (f.saldo > 0) k.debe++; });
  const COLS = ridColumnas();
  const q = ridNorm(RID.q);
  const vis = filas.filter(f => {
    if (!fijoOk(f.r.nit)) return false;
    if (RID.est && f.e !== RID.est) return false;
    if (RID.cli === "activo" && !f.activo) return false;
    if (RID.cli === "inactivo" && (f.activo || !(f.c || f.r.desvinculadoISO))) return false;
    if (RID.cli === "sinficha" && (f.c || f.r.desvinculadoISO)) return false;
    if (RID.cli === "debe" && !(f.saldo > 0)) return false;
    if (RID.mes && f.mes !== (RID.mes === "sin" ? "" : RID.mes)) return false;
    if (RID.rev && !f.av.length) return false;
    if (q) { const t = ridNorm([f.r.nombre, f.r.ci, f.r.celular, f.r.nit, f.r.correo, f.r.obs].join(" ")); if (q.split(" ").some(p => t.indexOf(p) < 0)) return false; }
    // Filtro de cada columna (independiente)
    for (const col of COLS) {
      const fv = RID.colF[col.k]; if (!fv) continue;
      const val = String(col.v(f));
      if (col.sel) { if (val !== fv) return false; }
      else if (ridNorm(val).indexOf(ridNorm(fv)) < 0 && ridDig(val).indexOf(ridDig(fv) || "§") < 0) return false;
    }
    return true;
  });
  const sc = COLS.find(c => c.k === RID.sort.k) || COLS[0];
  vis.sort((a, b) => { const x = sc.v(a), y = sc.v(b); const vx = x === "" || x === "—", vy = y === "" || y === "—"; if (vx !== vy) return vx ? 1 : -1; const r = sc.num ? (Number(x) || 0) - (Number(y) || 0) : String(x).localeCompare(String(y), "es", { numeric: true, sensitivity: "base" }); return r * RID.sort.dir || a.num - b.num; });
  const meses = [...new Set(filas.map(f => f.mes))].sort().reverse();
  const kpi = (n, l, attr, val, color) => `<div class="rid-kpi" data-rk="${attr}" data-rv="${val}" title="Ver en la lista"><div class="n"${color ? ` style="color:${color}"` : ""}>${n}</div><div class="l">${l}</div></div>`;
  const opcSel = col => [...new Set(filas.map(f => String(col.v(f))))].sort().map(o => `<option ${RID.colF[col.k] === o ? "selected" : ""}>${escape(o)}</option>`).join("");
  // v147 · «📌 Fijar nombre»: N.º y Nombre quedan fijos a la izquierda al mover la tabla de costado (se recuerda en este equipo)
  if (RID.fijo === undefined) { try { RID.fijo = localStorage.getItem("rid_fijo") !== "0"; } catch (e) { RID.fijo = true; } }
  const fx = col => RID.fijo && (col.k === "num" || col.k === "nombre") ? ` class="rid-fx rid-fx-${col.k}"` : "";
  const rows = vis.map((f, i) => `<tr${f.r.recepcionPrevia ? ' style="background:rgba(183,121,31,.13)"' : ""}>${COLS.map(col => `<td${fx(col)}>${col.k === "num" ? `<span class="mono">${i + 1}</span>` : col.h(f)}</td>`).join("")}
      <td style="white-space:nowrap;text-align:right">${docpPuede() ? `<button class="mini" data-rdoc="${escape(f.r.id)}" title="C.I., foto con C.I., NIT, matrícula, ROE">📎 Docs</button> ` : ""}${canEdit ? `<button class="mini" data-red="${escape(f.r.id)}">✎ Editar</button>${f.activo || (!f.c && !f.r.desvinculadoISO) ? ` <button class="mini" data-rdes="${escape(f.r.id)}" style="color:var(--danger)" title="Deja de ser cliente: su ficha de la BD pasa a INACTIVO. El registro queda en esta lista.">Desvincular</button>` : ""}` : ""}</td></tr>`).join("");
  const flecha = col => RID.sort.k === col.k ? (RID.sort.dir > 0 ? " ▲" : " ▼") : "";
  v.innerHTML = `<style>
    .rid-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:8px;margin-bottom:14px}
    .rid-kpi{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:8px 10px;cursor:pointer}
    .rid-kpi .n{font-size:19px;font-weight:800;font-variant-numeric:tabular-nums;line-height:1.1}.rid-kpi .l{color:var(--muted);font-size:11px;margin-top:2px;line-height:1.2}
    .main .rid-tabla thead th{background:#0B2B26;color:#fff;position:sticky;top:0;z-index:3;white-space:nowrap;padding:9px 10px}
    .main .rid-tabla thead th.ord{cursor:pointer;user-select:none}.main .rid-tabla thead th.ord:hover{background:#163832}
    .main .rid-tabla thead tr.flt th{background:#163832;top:35px;padding:5px 6px}
    .rid-tabla tr.flt input,.rid-tabla tr.flt select{width:100%;min-width:70px;padding:4px 6px;font-size:12px;border-radius:6px;border:1px solid #235347;background:#0B2B26;color:#fff;text-transform:none;letter-spacing:0;font-weight:400}
    .rid-tabla td{padding:8px 10px;vertical-align:top}
    .rid-tabla .rid-fx{position:sticky;z-index:2;background:var(--panel)}
    .rid-tabla .rid-fx-num{left:0}.rid-tabla .rid-fx-nombre{left:var(--rid-fx-l,40px);box-shadow:2px 0 0 var(--line)}
    .main .rid-tabla thead th.rid-fx{z-index:5}.main .rid-tabla thead tr:first-child th.rid-fx{background:#0B2B26}.main .rid-tabla thead tr.flt th.rid-fx{background:#163832}
    .rid-obs{max-width:260px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12px;color:var(--muted);cursor:help}
    .rid-tabla td{position:relative}.rid-obs:hover{position:absolute;z-index:6;right:8px;top:6px;max-width:360px;white-space:normal;background:var(--panel);color:var(--txt);border:1px solid var(--line);border-radius:8px;padding:8px 10px;box-shadow:0 8px 24px rgba(0,0,0,.2)}
    .rid-wrap{overflow:auto;max-height:70vh;border:1px solid var(--line);border-radius:10px}
    .rid-full{position:fixed;inset:0;z-index:90;background:var(--bg);padding:12px 16px;display:flex;flex-direction:column;gap:8px}
    .rid-full .rid-wrap{max-height:none;flex:1}
  </style>
    <h1>Riders nuevos</h1>
    <p class="lead">Trámite de los riders (NIT, Ciudadanía Digital, matrícula SEPREC y ROE). Todos son clientes: el «Estado en la BD» sale de la Base de Datos de clientes.</p>
    <div class="rid-kpis">
      ${kpi(k.total, "Riders", "", "")}
      ${kpi(k.pend, "Pendiente de iniciar", "est", "Pendiente de iniciar")}
      ${kpi(k.tram, "En trámite", "est", "En trámite", "#b7791f")}
      ${kpi(k.comp, "Completados", "est", "Completado", "#235347")}
      ${kpi(k.act, "Clientes activos", "cli", "activo", "#235347")}
      ${kpi(k.inact, "Inactivos o desvinculados", "cli", "inactivo")}
      ${kpi(k.sinf, "Sin ficha en la BD", "cli", "sinficha", "#b7791f")}
      ${kpi(k.debe, "Pendientes de pago", "cli", "debe", "var(--danger)")}
      ${kpi(k.rev, "Por revisar", "rev", "1", "var(--danger)")}
    </div>
    <div id="rid_zona" class="${RID.full ? "rid-full" : ""}">
    <div class="toolbar" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px">
      <input id="rid_q" placeholder="Buscar nombre, C.I., celular, NIT, correo…" value="${escape(RID.q)}" style="flex:1;min-width:200px">
      <select id="rid_mes"><option value="">Todos los meses de recepción</option>${meses.map(m => `<option value="${m || "sin"}" ${RID.mes === (m || "sin") ? "selected" : ""}>${escape(ridMesTxt(m))} (${filas.filter(f => f.mes === m).length})</option>`).join("")}</select>
      <select id="rid_est"><option value="">Todos los trámites</option>${["Pendiente de iniciar", "En trámite", "Completado"].map(s => `<option ${RID.est === s ? "selected" : ""}>${s}</option>`).join("")}</select>
      <select id="rid_cli"><option value="">Activos e inactivos</option><option value="activo" ${RID.cli === "activo" ? "selected" : ""}>Clientes activos</option><option value="inactivo" ${RID.cli === "inactivo" ? "selected" : ""}>Inactivos o desvinculados</option><option value="sinficha" ${RID.cli === "sinficha" ? "selected" : ""}>Sin ficha en la BD</option><option value="debe" ${RID.cli === "debe" ? "selected" : ""}>Pendientes de pago</option></select>
      <label style="display:flex;gap:6px;align-items:center;white-space:nowrap"><input type="checkbox" id="rid_rev" style="width:auto" ${RID.rev ? "checked" : ""}> Solo por revisar</label>
      <button class="btn sec" id="rid_limpiar" style="border:1px solid var(--line)" title="Quitar todos los filtros">✕ Filtros</button>
      <button class="btn sec" id="rid_fijo" style="border:1px solid ${RID.fijo ? "#235347" : "var(--line)"}${RID.fijo ? ";background:rgba(142,182,155,.22)" : ""}" title="Deja fija la columna Nombre al mover la tabla hacia los costados">📌 ${RID.fijo ? "Nombre fijo ✓" : "Fijar nombre"}</button>
      <button class="btn sec" id="rid_full" style="border:1px solid var(--line)">${RID.full ? "↙ Reducir" : "⛶ Ampliar lista"}</button>
      ${canEdit ? `<button class="btn" id="rid_nuevo">+ Nuevo rider</button>` : ""}
    </div>
    <div class="msg" id="rid_msg"></div>
    <div class="note" style="margin:0 0 4px">${vis.length} de ${filas.length} riders · toca un título para ordenar (A-Z / Z-A)</div>
    <div class="rid-wrap"><table class="rid-tabla"><thead>
      <tr>${COLS.map(col => `<th class="ord${RID.fijo && (col.k === "num" || col.k === "nombre") ? " rid-fx rid-fx-" + col.k : ""}" data-ord="${col.k}">${escape(col.t)}${flecha(col)}</th>`).join("")}<th></th></tr>
      <tr class="flt">${COLS.map(col => `<th${fx(col)}>${col.k === "num" ? "" : col.sel ? `<select data-cf="${col.k}"><option value="">Todos</option>${opcSel(col)}</select>` : `<input data-cf="${col.k}" value="${escape(RID.colF[col.k] || "")}" placeholder="Filtrar">`}</th>`).join("")}<th></th></tr>
    </thead>
    <tbody>${rows || `<tr><td colspan="${COLS.length + 1}" style="color:var(--muted)">${L.length ? "Ninguno coincide con los filtros." : "Todavía no hay riders. Usa «+ Nuevo rider»."}</td></tr>`}</tbody></table></div>
    </div>`;
  const re = () => paintRiders();
  const reFoco = sel => { const i = v.querySelector(sel); if (i) { i.focus(); try { i.setSelectionRange(i.value.length, i.value.length); } catch (e) {} } };
  let tq = null;
  el("rid_q").oninput = () => { clearTimeout(tq); tq = setTimeout(() => { RID.q = el("rid_q").value; re(); reFoco("#rid_q"); }, 300); };
  el("rid_mes").onchange = () => { RID.mes = el("rid_mes").value; re(); };
  el("rid_est").onchange = () => { RID.est = el("rid_est").value; re(); };
  el("rid_cli").onchange = () => { RID.cli = el("rid_cli").value; re(); };
  el("rid_rev").onchange = () => { RID.rev = el("rid_rev").checked; re(); };
  el("rid_limpiar").onclick = () => { RID.q = ""; RID.mes = ""; RID.est = ""; RID.cli = ""; RID.rev = false; RID.colF = {}; re(); };
  el("rid_full").onclick = () => { RID.full = !RID.full; re(); };
  el("rid_fijo").onclick = () => { RID.fijo = !RID.fijo; try { localStorage.setItem("rid_fijo", RID.fijo ? "1" : "0"); } catch (e) {} re(); };
  { const t0 = v.querySelector(".rid-tabla thead th.rid-fx-num"); if (t0) v.querySelector(".rid-tabla").style.setProperty("--rid-fx-l", t0.getBoundingClientRect().width + "px"); }
  if (!RID.escOk) { RID.escOk = true; document.addEventListener("keydown", ev => { if (ev.key === "Escape" && RID.full && el("rid_zona")) { RID.full = false; paintRiders(); } }); }
  v.querySelectorAll("[data-ord]").forEach(th => th.onclick = () => { const kk = th.dataset.ord; RID.sort = RID.sort.k === kk ? { k: kk, dir: -RID.sort.dir } : { k: kk, dir: 1 }; re(); });
  v.querySelectorAll("[data-cf]").forEach(inp => {
    const kk = inp.dataset.cf;
    if (inp.tagName === "SELECT") inp.onchange = () => { RID.colF[kk] = inp.value; re(); };
    else { let t2 = null; inp.oninput = () => { clearTimeout(t2); t2 = setTimeout(() => { RID.colF[kk] = inp.value; re(); reFoco(`[data-cf="${kk}"]`); }, 300); }; }
  });
  v.querySelectorAll("[data-rk]").forEach(b => b.onclick = () => {
    RID.est = ""; RID.cli = ""; RID.rev = false;
    if (b.dataset.rk === "est") RID.est = b.dataset.rv; if (b.dataset.rk === "cli") RID.cli = b.dataset.rv; if (b.dataset.rk === "rev") RID.rev = true;
    re();
  });
  if (el("rid_nuevo")) el("rid_nuevo").onclick = () => ridModal(null);
  v.querySelectorAll("[data-red]").forEach(b => b.onclick = () => ridModal(L.find(x => x.id === b.dataset.red)));
  v.querySelectorAll("[data-rdes]").forEach(b => b.onclick = () => ridDesvincular(L.find(x => x.id === b.dataset.rdes)));
  v.querySelectorAll("[data-rdoc]").forEach(b => b.onclick = () => { const r = L.find(x => x.id === b.dataset.rdoc); if (r) docpAbrir({ nit: r.nit, ci: r.ci, nombre: r.nombre }); });
}
function ridModal(r) {
  const canEdit = canEditClientes(), nuevo = !r;
  if (nuevo) r = { n: (RID.list || []).reduce((m, x) => Math.max(m, Number(x.n) || 0), 0) + 1, plataforma: "MILTHAGOR", fechaRecepcion: ridHoy(), monto: RID_PAGO, pagado: "" };
  // Fecha de recepción automática (hoy, o el día en que se registró) pero se puede cambiar
  else if (!r.fechaRecepcion && r.creadoISO && r.origen !== "sheets") r = Object.assign({}, r, { fechaRecepcion: ridDMY(r.creadoISO.slice(0, 10)) });
  const dis = canEdit ? "" : "disabled";
  const t = (id, lbl, val, extra) => `<div class="field"><label>${lbl}</label><input id="rm_${id}" value="${escape(val == null ? "" : val)}" ${dis} ${extra || ""}></div>`;
  const f = (id, lbl) => `<div class="field"><label>${lbl}</label><input id="rm_${id}" type="date" value="${escape(ridISO(r[id]))}" ${dis}>${r[id] && !ridISO(r[id]) ? `<span class="note" style="font-size:11px;color:var(--danger)">Antes decía «${escape(r[id])}»</span>` : ""}</div>`;
  const c = (id, lbl, fid) => `<label style="display:flex;gap:8px;align-items:center;font-weight:600;margin:6px 0"><input type="checkbox" id="rm_${id}" style="width:auto" ${r[id] ? "checked" : ""} ${dis} ${fid ? `data-fecha="rm_${fid}"` : ""}> ${lbl}</label>`;
  const av = nuevo ? [] : ridAvisos(r, RID.list || []);
  const bg = document.createElement("div");
  bg.style = "position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:100;display:flex;align-items:center;justify-content:center;padding:20px";
  bg.innerHTML = `<div class="formcard" style="max-width:760px;width:100%;max-height:92vh;overflow:auto;margin:0">
    <h3 style="margin:0 0 6px">${nuevo ? "Nuevo rider" : escape(r.nombre || "Rider")} ${nuevo ? "" : ridEstadoPill(ridEstado(r))}</h3>
    ${!nuevo && ridFicha(r) ? `<p class="note" style="margin:0 0 8px">Ficha en la Base de Datos: Código ${escape(bdV(ridFicha(r), "codigoId"))} · ${escape(bdV(ridFicha(r), "estado") || "sin estado")}. Los cambios de aquí también pasan a esa ficha.</p>` : ""}
    ${av.length ? `<div style="border:1px solid var(--danger);border-radius:8px;padding:8px 10px;margin-bottom:8px;font-size:13px"><b style="color:var(--danger)">⚠ Revisar</b><ul style="margin:4px 0 0 18px;padding:0">${av.map(x => `<li>${escape(x)}</li>`).join("")}</ul></div>` : ""}
    <h4 style="margin:8px 0 4px">Datos del rider</h4>
    <div class="grid3">${t("nombre", "Nombre completo", r.nombre)}${t("ci", "Cédula de identidad", r.ci)}${t("celular", "Teléfono / celular", r.celular)}</div>
    <div class="grid3">${f("fechaRecepcion", "Fecha de recepción (se pone sola; se puede cambiar)")}</div>
    <h4 style="margin:12px 0 4px">NIT</h4>
    ${c("nitListo", "NIT listo", "fechaNit")}
    <div class="grid3">${t("nit", "N.º de NIT", r.nit)}${f("fechaNit", "Fecha de apertura del NIT")}${t("correo", "Correo", r.correo)}</div>
    ${canEdit ? `<div class="grid3"><div class="field"><label>Contraseña (Impuestos)</label><input id="rm_password" type="password" value="${escape(r.password || "")}"><span class="reveal note" data-rev="rm_password" style="font-size:11px;cursor:pointer">mostrar</span></div></div>` : ""}
    ${c("ciudadania", "Ciudadanía Digital lista")}
    <h4 style="margin:12px 0 4px">Matrícula (SEPREC)</h4>
    <div class="grid3">${f("fechaPago", "Fecha de pago")}${f("fechaMat", "Fecha de emisión")}</div>
    ${c("matListo", "Matrícula lista", "fechaMat")}
    <h4 style="margin:12px 0 4px">ROE</h4>
    ${c("roe", "ROE habilitado", "fechaRoe")}
    <div class="grid3">${f("fechaRoe", "Fecha de habilitación del ROE")}</div>
    <h4 style="margin:12px 0 4px">Cobro (servicio de CONTAX: Bs ${RID_PAGO}) y observaciones</h4>
    <div class="grid3"><div class="field"><label>Pago (importe fijo Bs ${RID_PAGO}) <b style="color:var(--danger)">*</b></label><select id="rm_pagoEst" ${dis}>${nuevo ? '<option value="">— Elegir —</option>' : ""}<option value="pagado" ${!nuevo && ridPagado(r) ? "selected" : ""}>Pagado · Bs ${RID_PAGO}</option><option value="pendiente" ${!nuevo && !ridPagado(r) && ridCobra(r) ? "selected" : ""}>Pendiente · Bs 0</option>${!nuevo && !ridCobra(r) ? `<option value="gratis" ${!ridPagado(r) ? "selected" : ""}>Gratis (octubre) · Bs 0</option>` : ""}</select></div>
      <div class="field"><label>Mes a declarar (lo sugiere el sistema; se puede cambiar)</label><input id="rm_mesDeclarar" type="month" value="${escape(r.mesDeclarar || ridMesSug(r))}" ${dis}></div>
      <div class="field" id="rm_fcobroBox" style="${!nuevo && ridPagado(r) ? "" : "display:none"}"><label>Fecha de pago (se pone sola; se puede cambiar)</label><input id="rm_fechaCobro" type="date" value="${escape(ridISO(r.fechaCobro))}" ${dis}></div>
      <div class="field" id="rm_formaBox" style="${!nuevo && ridPagado(r) ? "" : "display:none"}"><label>Forma de pago <b style="color:var(--danger)">*</b></label><select id="rm_formaPago" ${dis}><option value="">— Elegir —</option>${["EFECTIVO", "QR"].map(o => `<option ${r.formaPago === o ? "selected" : ""}>${o}</option>`).join("")}</select></div>
      <div class="field" id="rm_cuentaBox" style="${r.formaPago === "QR" ? "" : "display:none"}"><label>¿A qué cuenta llegó el QR? <b style="color:var(--danger)">*</b></label><select id="rm_cuentaQR" ${dis}><option value="">— Elegir —</option>${RID_CUENTAS.map(o => `<option ${r.cuentaQR === o ? "selected" : ""}>${o}</option>`).join("")}</select></div></div>
    <div style="border:1px solid #b7791f;background:rgba(183,121,31,.10);border-radius:8px;padding:7px 10px;margin:2px 0 6px;font-size:13px">⚠ <b>El importe es fijo: Bs ${RID_PAGO}.</b> No se puede poner otro. Si pagó otro monto (por ejemplo Bs 180, que incluye Bs 130 de SEPREC), escríbelo en <b>Observaciones</b>.</div>
    <p class="note" style="margin:2px 0 8px">Los Bs ${RID_PAGO} cubren los trámites y su primera declaración. Si pagó también lo de SEPREC (Bs 130), anótalo en Observaciones: no se suma a lo nuestro.
      ${r.recepcionNro ? `<br><b style="color:#235347">✓ Recepción N° ${escape(String(r.recepcionNro))} registrada: Activación en Yango · declaración de ${escape(r.recepcionPeriodo || "")}.</b>` : r.recepcionPrevia ? `<br><b style="color:#b7791f">⚠ No se le hizo la recepción automática: ya tenía recepcionada su declaración de ${escape(r.recepcionPrevia.periodo || "")} (N° ${escape(String(r.recepcionPrevia.nro || ""))}, Bs ${escape(String(r.recepcionPrevia.importe || ""))}, ${escape(r.recepcionPrevia.tipoPago || "")}). Revisa si pagó aparte.</b>` : `<br>Al guardar como Pagado (con su correo), se registra sola la recepción «${RID_DETALLE}» del mes a declarar y le llega la Orden al correo, aunque todavía no tenga NIT.`}
      ${r.recepcionNro ? `<br>Si no abrió su NIT a tiempo, cambia el «Mes a declarar» (ej. de diciembre a enero) y guarda: su recepción se corrige sola.` : ""}</p>
    <div class="field"><label>Observaciones</label><textarea id="rm_obs" style="min-height:60px" ${dis}>${escape(r.obs || "")}</textarea></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
      ${canEdit ? `<button class="btn" id="rm_save">Guardar</button>` : ""}
      <button class="btn sec" id="rm_x" style="border:1px solid var(--line)">Cerrar</button>
      ${!nuevo && isAdmin() ? `<button class="btn sec" id="rm_del" style="border:1px solid var(--danger);color:var(--danger);margin-left:auto">Eliminar</button>` : ""}
    </div><div class="msg" id="rm_msg"></div></div>`;
  document.body.appendChild(bg);
  const $ = id => bg.querySelector("#rm_" + id);
  const sucio = { v: false };
  bg.querySelectorAll("input,textarea").forEach(i => i.addEventListener("input", () => sucio.v = true));
  const close = () => { if (sucio.v && canEdit && !confirm("Tienes cambios sin guardar. ¿Cerrar de todas formas?")) return; bg.remove(); };
  bg.onclick = ev => { if (ev.target === bg) close(); };
  $("x").onclick = close;
  bg.querySelectorAll("[data-rev]").forEach(s => s.onclick = () => { const i = bg.querySelector("#" + s.dataset.rev); i.type = i.type === "password" ? "text" : "password"; s.textContent = i.type === "password" ? "mostrar" : "ocultar"; });
  // Al marcar un paso sin fecha, se pone la de hoy
  bg.querySelectorAll("[data-fecha]").forEach(ch => ch.onchange = () => { sucio.v = true; const fi = bg.querySelector("#" + ch.dataset.fecha); if (ch.checked && fi && !fi.value) fi.value = todayISO(); });
  { const fr = $("fechaRecepcion"), md = $("mesDeclarar"); let manual = !!r.mesDeclarar; if (md) md.onchange = () => { manual = true; sucio.v = true; }; if (fr && md) fr.addEventListener("change", () => { if (!manual && fr.value) md.value = fr.value.slice(0, 7); }); }
  $("pagoEst").onchange = () => { sucio.v = true; const pg = $("pagoEst").value === "pagado"; $("formaBox").style.display = pg ? "" : "none"; $("fcobroBox").style.display = pg ? "" : "none"; if (pg && !$("fechaCobro").value) $("fechaCobro").value = todayISO(); $("cuentaBox").style.display = pg && $("formaPago").value === "QR" ? "" : "none"; };
  $("formaPago").onchange = () => { sucio.v = true; $("cuentaBox").style.display = $("formaPago").value === "QR" ? "" : "none"; };
  $("cuentaQR").onchange = () => { sucio.v = true; };
  if ($("del")) $("del").onclick = async () => {
    if (!confirm("¿Eliminar a " + (r.nombre || "este rider") + " de la lista de riders?\n\nNo se puede deshacer. Su ficha de cliente (si tiene) no se borra.")) return;
    try { await deleteDoc(doc(db, RID_COLL, r.id)); bdLog({ accion: "rider_eliminado", nombre: r.nombre || "", detalle: "Riders nuevos · N.º " + (r.n || "") }); RID.list = RID.list.filter(x => x.id !== r.id); bg.remove(); paintRiders(); }
    catch (e) { $("msg").className = "msg err"; $("msg").textContent = "No se pudo eliminar: " + (e.code || e.message); }
  };
  if ($("save")) $("save").onclick = async () => {
    const val = id => ($(id) ? String($(id).value || "").trim() : "");
    const dato = {
      n: r.n || 0, nombre: val("nombre").toUpperCase(), ci: val("ci"), celular: val("celular"),
      nit: val("nit"), correo: val("correo"), nitListo: $("nitListo").checked, ciudadania: $("ciudadania").checked, matListo: $("matListo").checked, roe: $("roe").checked,
      monto: RID_PAGO, pagado: val("pagoEst") === "pagado" ? RID_PAGO : 0, obs: val("obs")
    };
    ["fechaRecepcion", "fechaNit", "fechaPago", "fechaMat", "fechaRoe"].forEach(k => { const iso = val(k); dato[k] = iso ? ridDMY(iso) : (r[k] && !ridISO(r[k]) ? r[k] : ""); });
    if ($("password")) dato.password = val("password");
    dato.formaPago = dato.pagado ? val("formaPago") : "";
    dato.fechaCobro = dato.pagado ? ridDMY(val("fechaCobro") || todayISO()) : "";
    { const md = val("mesDeclarar"); const sug = ridMesSug(Object.assign({}, r, { fechaRecepcion: dato.fechaRecepcion })); dato.mesDeclarar = md && (md !== sug || r.mesDeclarar) ? md : ""; } dato.cuentaQR = dato.formaPago === "QR" ? val("cuentaQR") : "";
    const m = $("msg");
    if (dato.nombre.length < 3) { m.className = "msg err"; m.textContent = "Escribe el nombre completo."; return; }
    // v148 · Rider nuevo: el pago de Bs 50 es obligatorio (efectivo o QR, y a qué cuenta llegó el QR)
    if (!val("pagoEst")) { m.className = "msg err"; m.textContent = "Elige el pago: Pagado (Bs " + RID_PAGO + ") o Pendiente (Bs 0)."; return; }
    if ((nuevo || dato.pagado) && !ridCorreoOk(dato.correo)) { m.className = "msg err"; m.textContent = "El correo es obligatorio (y debe estar bien escrito): ahí le llega la Orden de Recepción."; return; }
    if (dato.pagado && !dato.formaPago) { m.className = "msg err"; m.textContent = "Elige la forma de pago: EFECTIVO o QR."; return; }
    if (dato.formaPago === "QR" && !dato.cuentaQR) { m.className = "msg err"; m.textContent = "Elige a qué cuenta llegó el QR (Banco Ganadero o cuenta de Sol)."; return; }
    // Avisar si ya existe otro rider o un cliente con el mismo C.I., NIT o celular
    if (nuevo) {
      const prueba = Object.assign({ id: "__nuevo" }, dato);
      const rep = ridAvisos(prueba, RID.list || []).filter(x => /^Mismo /.test(x));
      const bd = ridEnBD(prueba);
      const txt = rep.concat(bd ? ["Ya existe en la Base de Datos de clientes: " + (bdV(bd.c, "nombre") || bdV(bd.c, "razon")) + " (" + (bdV(bd.c, "estado") || "") + ")"] : []);
      if (txt.length && !confirm(txt.join("\n") + "\n\n¿Registrar de todas formas?")) return;
    }
    dato.estado = ridEstado(dato); dato._upd = Date.now(); dato.editadoPor = (ME && (ME.name || ME.email)) || ""; dato.editadoISO = new Date().toISOString();
    const id = nuevo ? "r_" + Date.now() : r.id;
    if (nuevo) { dato.creadoPor = dato.editadoPor; dato.creadoISO = dato.editadoISO; }
    $("save").disabled = true; m.className = "msg"; m.textContent = "Guardando…";
    try {
      await setDoc(doc(db, RID_COLL, id), dato, { merge: true });
      if (nuevo) bdLog({ accion: "rider_nuevo", nombre: dato.nombre, detalle: "Riders nuevos · N.º " + dato.n });
      else if (ridEstado(r) !== dato.estado) bdLog({ accion: "rider_estado", nombre: dato.nombre, estadoAnterior: ridEstado(r), estadoNuevo: dato.estado, detalle: "Riders nuevos · N.º " + dato.n });
      const i = RID.list.findIndex(x => x.id === id); const nueva = Object.assign({}, r, dato, { id });
      if (i >= 0) RID.list[i] = nueva; else RID.list.push(nueva);
      RID.list.sort((a, b) => (Number(a.n) || 0) - (Number(b.n) || 0));
      sucio.v = false; bg.remove();
      let extra = "";
      // v144 · Siempre: si no tiene ficha se crea (aunque falten C.I. y NIT); si ya tiene, los datos cambiados pasan a la ficha
      if (!nueva.desvinculadoISO) {
        try {
          await ridBDFresca();
          const c = ridFicha(nueva);
          if (!c) { const x = await ridAsegurarFicha(nueva); extra = x.tipo === "unido" ? " · unido a su ficha (Código " + x.codigo + ")" : " · ficha creada en la Base de Datos (Código " + x.codigo + ", ACTIVO)"; }
          else if (!nuevo) { const cam = await ridSyncFicha(r, nueva, c); if (cam.length) extra = " · también se actualizó en su ficha (Código " + bdV(c, "codigoId") + "): " + cam.join(", "); }
          const j = RID.list.findIndex(y => y.id === id); if (j >= 0) RID.list[j] = nueva;
        } catch (e) { extra = " · OJO: no se pudo actualizar su ficha en la Base de Datos (" + (e.message || e) + "). Se volverá a intentar sola al abrir esta pestaña."; }
      }
      if (nueva.recepcionId) { try { const sy = await ridSyncRecepcion(nueva); if (sy) extra += " · recepción N° " + sy.nro + " actualizada: " + sy.cam.join(", "); } catch (e) { extra += " · OJO: no se pudo actualizar su recepción (" + (e.message || e) + ")."; } }
      try { const rr = await ridRecepcionar(nueva); if (rr && rr.nro) extra += " · recepción N° " + rr.nro + " (" + RID_DETALLE + ", declaración de " + rr.periodo + ")" + (rr.enviado ? " enviada al correo" : ""); else if (rr && rr.previa) extra += " · ya tenía recepcionada su declaración de " + rr.periodo + ": no se hizo otra"; }
      catch (e) { extra += " · OJO: no se pudo registrar su recepción (" + (e.message || e) + "). Se volverá a intentar al abrir esta pestaña."; }
      const faltan = !ridDig(nueva.ci) && !ridDig(nueva.nit);
      if (faltan) setTimeout(() => alert("⚠️ " + nueva.nombre + " se guardó y tiene su ficha en la Base de Datos, pero FALTA su C.I. y su NIT.\n\nPídeselos y complétalos aquí: se pasarán solos a su ficha."), 50);
      paintRiders();
      const mm = el("rid_msg"); if (mm) { mm.className = "msg " + (faltan || /OJO/.test(extra) ? "err" : "ok"); mm.textContent = "✓ Guardado: " + dato.nombre + extra + (faltan ? " · ⚠️ Falta su C.I. y su NIT." : ""); }
    } catch (e) { $("save").disabled = false; m.className = "msg err"; m.textContent = "No se pudo guardar: " + (e.code || e.message); }
  };
}
// v142 · Todos los riders son clientes: cada rider debe tener su ficha en la BD.
// Si ya existe (mismo NIT o C.I., o el mismo nombre + mismo correo o celular) se UNE y se completan los datos vacíos;
// si no existe, se CREA como ACTIVO con los datos del rider. No cambia datos que la ficha ya tiene.
function ridProbable(r) {
  const toks = ridNorm(r.nombre).replace(/[^A-Z ]/g, " ").split(" ").filter(t => t.length > 2);
  const mail = String(r.correo || "").toLowerCase().trim(), cel = ridCel(r.celular);
  if (toks.length < 2) return null;
  return BD.find(c => {
    const bn = ridNorm(bdV(c, "nombre") || bdV(c, "razon")).replace(/[^A-Z ]/g, " ").split(" ");
    const hit = toks.filter(t => bn.includes(t)).length;
    if (hit < Math.min(3, toks.length)) return false;
    return (mail && [bdV(c, "correo"), bdV(c, "usuario")].some(x => String(x).toLowerCase().trim() === mail)) || (cel && ridCel(bdV(c, "celular")) === cel);
  }) || null;
}
// v144 · Al editar un rider que ya tiene ficha: los datos que cambiaron en la lista se copian a su ficha de la BD
async function ridSyncFicha(antes, r, c) {
  const H = k => (bdKey2Header && bdKey2Header[k]) || BD_KEY2LBL[k];
  const N = v => String(v == null ? "" : v).trim().toUpperCase();
  const fila = {}, cam = [];
  const pon = (k, v) => { if (N(bdV(c, k)) !== N(v)) { fila[H(k)] = v; cam.push(BD_KEY2LBL[k] || k); } };
  ["nombre", "ci", "nit", "celular", "correo", "password", "fechaNit"].forEach(k => {
    const v = r[k]; if (v === undefined || String(v).trim() === "" || N(v) === N(antes[k])) return;
    pon(k, v);
    // La razón social y el usuario se cambian solo si eran iguales al dato anterior (o estaban vacíos)
    if (k === "nombre" && (!bdV(c, "razon") || N(bdV(c, "razon")) === N(antes.nombre))) pon("razon", v);
    if (k === "correo" && (!bdV(c, "usuario") || N(bdV(c, "usuario")) === N(antes.correo))) pon("usuario", v);
  });
  if (!cam.length) return [];
  fila._riderId = r.id;
  if (!(await bdSave({}, "", fila, c._docid))) throw new Error("No se pudo guardar en la Base de Datos.");
  Object.assign(c, fila);
  bdLog({ accion: "rider_actualiza_ficha", nombre: bdV(c, "nombre") || r.nombre, detalle: "Riders nuevos · cambió: " + cam.filter(x => !/contrase/i.test(x)).join(", ") });
  return cam;
}
async function ridAsegurarFicha(r) {
  const H = k => (bdKey2Header && bdKey2Header[k]) || BD_KEY2LBL[k];
  const quien = (ME && (ME.name || ME.email)) || "", ahora = new Date().toISOString();
  const plat = String(r.plataforma || "MILTHAGOR").toUpperCase();
  const aporte = { nombre: r.nombre, razon: r.nombre, ci: r.ci, nit: r.nit, celular: r.celular, correo: r.correo, usuario: r.correo, password: r.password, fechaNit: r.fechaNit,
    brinda: /MILT?H?AGOR|MTG|YANGO/.test(plat) ? "YANGO" : plat, actP: "SERVICIOS DE DELIVERY", tipo: r.matListo ? "Empresa Unipersonal" : "",
    suscriptor: SUSC_DECL };   // v168 · todos los riders trabajan con nosotros como suscriptores de declaración
  const c = ridFicha(r) || ridProbable(r);
  if (c) {
    const vacios = Object.keys(aporte).filter(k => aporte[k] && !bdV(c, k));
    if (vacios.length) { const fila = {}; vacios.forEach(k => fila[H(k)] = aporte[k]); fila._riderId = r.id; if (!(await bdSave({}, "", fila, c._docid))) throw new Error("No se pudo guardar en la Base de Datos."); vacios.forEach(k => c[H(k)] = aporte[k]); }
    await setDoc(doc(db, RID_COLL, r.id), { clienteDocId: c._docid, clienteCodigo: bdV(c, "codigoId"), pasadoISO: ahora, pasadoPor: quien, _upd: Date.now() }, { merge: true });
    Object.assign(r, { clienteDocId: c._docid, clienteCodigo: bdV(c, "codigoId") });
    bdLog({ accion: "rider_unido", nombre: bdV(c, "nombre") || r.nombre, detalle: "Riders nuevos" + (vacios.length ? " · completó: " + vacios.map(k => BD_KEY2LBL[k]).join(", ") : "") });
    return { tipo: "unido", codigo: bdV(c, "codigoId") };
  }
  const fila = {};
  Object.keys(aporte).forEach(k => { if (aporte[k]) fila[H(k)] = aporte[k]; });
  fila[H("estado")] = "ACTIVO";
  const codigo = bdNextCodigo(); fila[H("codigoId")] = codigo;
  fila._altaISO = ahora; fila._altaDesde = "riders"; fila._riderId = r.id; fila._creadoPor = quien;
  const docid = "nuevo_" + Date.now() + "_" + Math.floor(Math.random() * 1000);
  if (!(await bdSave({}, "", fila, docid))) throw new Error("No se pudo guardar en la Base de Datos.");
  if (!BD.find(x => x._docid === docid)) BD.unshift(Object.assign({ _docid: docid }, fila));
  await setDoc(doc(db, RID_COLL, r.id), { clienteDocId: docid, clienteCodigo: codigo, pasadoISO: ahora, pasadoPor: quien, _upd: Date.now() }, { merge: true });
  Object.assign(r, { clienteDocId: docid, clienteCodigo: codigo });
  bdLog({ accion: "alta", nombre: r.nombre, estadoNuevo: "ACTIVO", detalle: "Creado desde Riders nuevos" });
  // Documentos personales guardados con su C.I.: pasan a la carpeta de su NIT (en segundo plano)
  if (fiNit(r.nit).length >= 5 && r.ci) docpApi({ action: "admin_docp_listar", clave: fiNit(r.nit), ci: r.ci, nombre: r.nombre }).catch(() => {});
  return { tipo: "creado", codigo };
}
// v145 · Sin botón: al abrir Riders, los que no tienen ficha en la BD se unen o se crean solos (también sin C.I. ni NIT).
// Antes de crear, se vuelve a leer el rider por si otra persona ya le creó la ficha al mismo tiempo.
let ridAutoCorriendo = false;
async function ridAutoFichas() {
  if (ridAutoCorriendo || !canEditClientes()) return;
  const L = (RID.list || []).filter(r => !ridFicha(r) && !r.desvinculadoISO && String(r.nombre || "").trim().length >= 3);
  if (!L.length) return;
  ridAutoCorriendo = true;
  const mm = el("rid_msg"); let u = 0, c = 0; const errores = [], hechos = [];
  try {
    for (const r of L) {
      try {
        const f = await getDoc(doc(db, RID_COLL, r.id));
        if (f.exists() && f.data().clienteDocId && BD.find(x => x._docid === f.data().clienteDocId)) { Object.assign(r, { clienteDocId: f.data().clienteDocId, clienteCodigo: f.data().clienteCodigo }); continue; }
        const x = await ridAsegurarFicha(r); if (x.tipo === "unido") u++; else c++;
        hechos.push(r.nombre + " (Código " + x.codigo + ")" + (!(ridDig(r.ci) || ridDig(r.nit)) ? " ⚠️ falta C.I. y NIT" : ""));
      } catch (e) { errores.push((r.nombre || "") + ": " + (e.code || e.message || e)); }
    }
  } finally { ridAutoCorriendo = false; }
  if (!hechos.length && !errores.length) return;
  paintRiders();
  const m2 = el("rid_msg"); if (m2) { m2.className = "msg " + (errores.length || /⚠️/.test(hechos.join()) ? "err" : "ok"); m2.textContent = (hechos.length ? "✓ Ficha en la Base de Datos (" + c + " creadas como ACTIVO, " + u + " unidas): " + hechos.join(" · ") + "." : "") + (errores.length ? " No se pudo con: " + errores.join(" · ") : ""); }
}
// v148 · Pago del rider y recepción automática «Activación en Yango».
// Cada rider paga Bs 50 (trámites + 1.ª declaración). Desde noviembre 2026, el rider con NIT, ficha y Bs 50 pagados
// recibe UNA recepción de declaración por el mes en que se recepcionó (noviembre → declaración de noviembre, que se hace en diciembre).
// Si ya tenía recepcionada la declaración de ese mes, no se hace otra: se marca «Ya tenía recepción» para revisar.
const RID_PAGO = 50, RID_DESDE = "2026-11", RID_CUENTAS = ["BANCO GANADERO", "CUENTA DE SOL"];
const RID_DETALLE = "Activación en Yango (Trámites + Declaración 50 Bs.)";
let ridRecCorriendo = false;
// v151 · Mes a declarar: el que eligieron en el formulario («mesDeclarar» AAAA-MM) o, si no, el mes en que se recepcionó al rider
function ridMesSug(r) { return (ridISO(r.fechaRecepcion) || todayISO()).slice(0, 7); }
function ridPeriodoDe(r) {
  const key = /^\d{4}-\d{2}$/.test(r.mesDeclarar || "") ? r.mesDeclarar : (ridISO(r.fechaRecepcion) || "").slice(0, 7);
  return key ? { key, mes: Number(key.slice(5, 7)), anio: key.slice(0, 4), texto: REC_MESES_CAP[Number(key.slice(5, 7)) - 1] + " " + key.slice(0, 4) } : null;
}
function ridCorreoOk(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || "").trim().split(/[\s,;]+/)[0]); }
let ridCfgAt = null;
async function ridAtencion() {
  if (!ridCfgAt) ridCfgAt = recListas(await loadConfigDoc()).atencion || [];
  const L = ridCfgAt;
  const yo = recNormTxt(String((ME && (ME.name || ME.email)) || "").split(/[\s@]/)[0]).replace(/[^A-Z]/g, "");
  return (yo && L.find(o => { const v = recNormTxt(o).replace(/[^A-Z]/g, ""); return v && (v === yo || v.startsWith(yo) || yo.startsWith(v)); })) || "RIDERS NUEVOS";
}
async function ridRecepcionar(r) {
  if (!r || !canEditClientes() || r.desvinculadoISO || r.recepcionId || r.recepcionPrevia) return null;
  const per = ridPeriodoDe(r);
  if (!per || !ridCobra(r) || !(Number(r.pagado) >= RID_PAGO) || !ridCorreoOk(r.correo)) return null;
  const c = ridFicha(r); if (!c) return null;
  // Por si otra persona ya lo hizo al mismo tiempo
  const f = await getDoc(doc(db, RID_COLL, r.id));
  if (f.exists() && (f.data().recepcionId || f.data().recepcionPrevia)) { Object.assign(r, { recepcionId: f.data().recepcionId, recepcionNro: f.data().recepcionNro, recepcionPeriodo: f.data().recepcionPeriodo, recepcionPrevia: f.data().recepcionPrevia }); return null; }
  const todas = await recSync().catch(() => RECEP);
  const nitR = fiNit(r.nit), codR = String(bdV(c, "codigoId") || "");
  const ya = (todas || []).find(x => !x.eliminado && x.estado !== "rechazado" && !(x.pasarela && x.pasarela.estado === "rechazado") && ((nitR.length >= 5 && fiNit(x.nit) === nitR) || (codR && String(x.clienteId || "") === codR)) && (x.tipo === "declaracion" || recCategoria(x.servicio, x.detalleServicio) === "declaracion") && recPeriodoKey(x) === per.key);
  const ahora = new Date(), quien = (ME && (ME.name || ME.email)) || "";
  if (ya) {
    const previa = { nro: ya.nroRecepcion || "", importe: Number(ya.importe) || 0, tipoPago: ya.tipoPago || "", periodo: per.texto, id: ya.id || "" };
    const nota = "⚠ Ya tenía recepcionada su declaración de " + per.texto + " (N° " + previa.nro + ", Bs " + previa.importe + ", " + previa.tipoPago + "): revisar si pagó aparte otros 50 Bs o si es lo que pagó en las oficinas de Yango por los trámites y la primera declaración.";
    const obs = r.obs && r.obs.indexOf("Ya tenía recepcionada") >= 0 ? r.obs : (r.obs ? r.obs + " · " : "") + nota;
    await setDoc(doc(db, RID_COLL, r.id), { recepcionPrevia: previa, obs, _upd: Date.now() }, { merge: true });
    Object.assign(r, { recepcionPrevia: previa, obs });
    return { previa: true, periodo: per.texto };
  }
  const nroRec = await recNextNum("nextRecep", 7048), nroCom = await recNextNum("nextRecibo", 7784);
  const nit = String(r.nit || "").trim(), fpISO = ridISO(r.fechaCobro) || ridISO(r.fechaRecepcion) || "";
  const rec = {
    nroRecepcion: nroRec, nroComprobante: nroCom,
    fechaISO: ahora.toISOString(), fecha: ridDMY(todayISO()), hora: ahora.toLocaleTimeString("es-BO", { hour12: false }), dia: recDiaSemana(ahora),
    clienteId: bdV(c, "codigoId"), clienteNombre: bdV(c, "nombre") || bdV(c, "razon") || r.nombre, nit, ultimoDigitoNit: nit.slice(-1),
    clienteCelular: bdV(c, "celular") || r.celular || "", clienteCorreo: String(r.correo || bdV(c, "correo") || "").trim().split(/[\s,;]+/)[0],
    tipoContribuyente: bdV(c, "tipo"), rubro: bdV(c, "brinda") || "YANGO", actividad: bdV(c, "actP"), aperturaNit: bdV(c, "fechaNit") || r.fechaNit || "", matriculaComercio: bdV(c, "estMat"),
    servicio: "DECLARACIÓN MENSUAL", servicioNombre: "DECLARACIÓN MENSUAL", detalleServicio: RID_DETALLE,
    mesRecepcion: per.texto, periodoTipo: "mes", periodoMes: per.mes, periodoAnio: per.anio, anio: per.anio,
    mesPago: fpISO ? REC_MESES_CAP[Number(fpISO.slice(5, 7)) - 1] + " " + fpISO.slice(0, 4) : "", fechaPago: fpISO,
    importe: RID_PAGO, tipoPago: r.formaPago || "EFECTIVO", atencion: await ridAtencion(),
    comentarios: "Activación en Yango: trámites + primera declaración (Riders nuevos, recepcionado el " + (r.fechaRecepcion || "") + ")." + (r.cuentaQR ? " QR a " + r.cuentaQR + "." : "") + (nit ? "" : " Se registró sin NIT: el NIT se completa solo cuando lo pongan en Riders nuevos.") + (/180|130|SEPREC/i.test(r.obs || "") ? " Pagó también Bs 130 para SEPREC (no es ingreso de CONTAX)." : ""),
    compBanco: r.cuentaQR || "", compNroOperacion: "", compDepositante: "",
    tipo: "declaracion", estado: "pendiente", estadoDeuda: "sin_deuda", reciboNro: String(nroCom), reciboEnviado: false,
    riderId: r.id, origen: "riders",
    registradoPorUid: (ME && ME.uid) || "", registradoPorNombre: quien, createdAt: serverTimestamp(), _upd: Date.now()
  };
  const ref = doc(collection(db, "recepciones")); await setDoc(ref, rec); rec.id = ref.id; rcPoner(ref.id, rec); LT_DATA = null;
  await setDoc(doc(db, RID_COLL, r.id), { recepcionId: ref.id, recepcionNro: nroRec, recepcionPeriodo: per.texto, recepcionISO: rec.fechaISO, formaPago: rec.tipoPago, _upd: Date.now() }, { merge: true });
  Object.assign(r, { recepcionId: ref.id, recepcionNro: nroRec, recepcionPeriodo: per.texto, formaPago: rec.tipoPago });
  RECEP.unshift(Object.assign({}, rec));
  bdSuscActualizar(rec);
  bdLog({ accion: "rider_recepcion", nombre: rec.clienteNombre, detalle: "Recepción N° " + nroRec + " · " + RID_DETALLE + " · " + per.texto + " · Bs " + RID_PAGO + " " + rec.tipoPago });
  let enviado = false;
  if (rec.clienteCorreo) { try { enviado = await Promise.race([postRecibo(rec), new Promise(res => setTimeout(() => res(false), 60000))]); } catch (e) {} if (enviado) { try { await setDoc(doc(db, "recepciones", ref.id), { reciboEnviado: true, _upd: Date.now() }, { merge: true }); } catch (e) {} } }
  return { nro: nroRec, periodo: per.texto, enviado };
}
// v151 · Si el rider ya tiene su recepción automática: el NIT que se pone después y el cambio de mes a declarar pasan a esa recepción
async function ridSyncRecepcion(r) {
  if (!r || !r.recepcionId || !canEditClientes()) return null;
  const sn = await getDoc(doc(db, "recepciones", r.recepcionId)); if (!sn.exists()) return null;
  const rec = Object.assign({ id: sn.id }, sn.data()); if (rec.eliminado) return null;
  const up = {}, cam = [], quien = (ME && (ME.name || ME.email)) || "";
  const nit = String(r.nit || "").trim();
  if (fiNit(nit).length >= 5 && fiNit(nit) !== fiNit(rec.nit)) { up.nit = nit; up.ultimoDigitoNit = nit.slice(-1); cam.push("NIT " + nit); }
  const per = ridPeriodoDe(r);
  if (per && per.key !== recPeriodoKey(rec)) {
    Object.assign(up, { mesRecepcion: per.texto, periodoTipo: "mes", periodoMes: per.mes, periodoAnio: per.anio, anio: per.anio,
      periodoAntes: rec.mesRecepcion || "—", periodoPor: quien, periodoAt: Date.now(), periodoMotivo: "Cambio del mes a declarar en Riders nuevos" });
    cam.push("mes a declarar " + (rec.mesRecepcion || "") + " → " + per.texto);
  }
  if (!cam.length) return null;
  up._upd = Date.now();
  await setDoc(doc(db, "recepciones", rec.id), up, { merge: true });
  rcPoner(rec.id, up); const i = RECEP.findIndex(x => x.id === rec.id); if (i >= 0) Object.assign(RECEP[i], up); LT_DATA = null;
  if (up.mesRecepcion) { await setDoc(doc(db, RID_COLL, r.id), { recepcionPeriodo: per.texto, _upd: Date.now() }, { merge: true }); r.recepcionPeriodo = per.texto;
    bdLog({ accion: "corrigio_periodo", nombre: rec.clienteNombre || r.nombre, estadoAnterior: up.periodoAntes, estadoNuevo: per.texto, detalle: "Recepción N° " + (rec.nroRecepcion || "") + " · desde Riders nuevos" }); }
  return { nro: rec.nroRecepcion, cam };
}
async function ridAutoRecepciones() {
  if (ridRecCorriendo || !canEditClientes()) return;
  const L = (RID.list || []).filter(r => ridPeriodoDe(r) && ridCobra(r) && !r.recepcionId && !r.recepcionPrevia && !r.desvinculadoISO && Number(r.pagado) >= RID_PAGO && ridCorreoOk(r.correo) && ridFicha(r));
  if (!L.length) return;
  ridRecCorriendo = true;
  const hechas = [], previas = [], errores = [];
  const mm = () => el("rid_msg");
  try {
    for (const r of L) {
      if (mm()) { mm().className = "msg"; mm().innerHTML = '<span class="cx-spin"></span> Registrando recepciones «Activación en Yango»: ' + (hechas.length + previas.length + errores.length + 1) + " de " + L.length + " · " + escape(r.nombre || ""); }
      try { const x = await ridRecepcionar(r); if (x && x.nro) hechas.push(r.nombre + " (N° " + x.nro + ")"); else if (x && x.previa) previas.push(r.nombre); }
      catch (e) { errores.push((r.nombre || "") + ": " + (e.code || e.message || e)); }
    }
  } finally { ridRecCorriendo = false; }
  paintRiders();
  if (mm()) { mm().className = "msg " + (errores.length || previas.length ? "err" : "ok"); mm().textContent = (hechas.length ? "✓ " + hechas.length + " recepciones «Activación en Yango» registradas: " + hechas.join(", ") + ". " : "") + (previas.length ? "⚠ " + previas.length + " ya tenían su declaración recepcionada (resaltados en amarillo): " + previas.join(", ") + ". " : "") + (errores.length ? "No se pudo con: " + errores.join(" · ") : ""); }
}
// «Desvincular»: deja de ser cliente. Su ficha de la BD pasa a INACTIVO y el registro queda en la lista.
// Para volver a activarlo se cambia el estado en la Base de Datos (y aquí se ve solo).
async function ridDesvincular(r) {
  if (!r || !canEditClientes()) return;
  const mm = el("rid_msg"), quien = (ME && (ME.name || ME.email)) || "", ahora = new Date().toISOString();
  try {
    await ridBDFresca();
    const c = ridFicha(r);
    if (c) {
      const H = k => (bdKey2Header && bdKey2Header[k]) || BD_KEY2LBL[k];
      const nom = bdV(c, "nombre") || bdV(c, "razon"), antes = bdV(c, "estado");
      if (!confirm("¿Desvincular a " + nom + " (Código " + bdV(c, "codigoId") + ")?\n\nSu ficha en la Base de Datos pasa de «" + (antes || "sin estado") + "» a «INACTIVO». No se borra nada: el registro queda en esta lista y en la Base de Datos.\nSi vuelve, se reactiva cambiando su estado en la Base de Datos.")) return;
      const fila = {}; fila[H("estado")] = "CLIENTE INACTIVO";
      if (!(await bdSave({}, "", fila, c._docid))) throw new Error("No se pudo guardar en la Base de Datos.");
      c[H("estado")] = "CLIENTE INACTIVO";
      bdLog({ accion: "cambio_estado", nombre: nom, estadoAnterior: antes, estadoNuevo: "CLIENTE INACTIVO", detalle: "Desvinculado desde Riders nuevos" });
    } else if (!confirm("¿Desvincular a " + (r.nombre || "este rider") + "?\n\nNo tiene ficha en la Base de Datos; solo quedará marcado como «Desvinculado» en esta lista (no se borra).")) return;
    await setDoc(doc(db, RID_COLL, r.id), { desvinculadoISO: ahora, desvinculadoPor: quien, _upd: Date.now() }, { merge: true });
    Object.assign(r, { desvinculadoISO: ahora, desvinculadoPor: quien });
    paintRiders(); const m2 = el("rid_msg"); if (m2) { m2.className = "msg ok"; m2.textContent = "✓ " + (r.nombre || "") + " quedó desvinculado" + (c ? " (INACTIVO en la Base de Datos)." : "."); }
  } catch (e) { if (mm) { mm.className = "msg err"; mm.textContent = "No se pudo desvincular: " + (e.code || e.message || e); } }
}

// ======================================================================
// v138 · Documentos personales (C.I. anverso/reverso o PDF, foto con su C.I., NIT, matrícula, ROE, otros)
// Se guardan en el Drive de CONTAX por el puente (acciones admin_docp_*, puente 62), no en Firebase.
// clave = NIT, o "CI-<número>" si todavía no tiene NIT. El cliente los ve en su Portal → Documentos.
// ======================================================================
const DOCP_SLOTS = [
  ["ci_anverso", "C.I. anverso", "Foto del frente del carnet"], ["ci_reverso", "C.I. reverso", "Foto de atrás del carnet"],
  ["ci_pdf", "C.I. en PDF", "Si tienes las dos caras en un solo PDF"], ["ci_selfie", "Foto con su C.I.", "La persona sosteniendo su carnet"],
  ["nit", "Certificado NIT", ""], ["matricula", "Matrícula de Comercio", ""], ["roe", "ROE", ""], ["otro", "Otro documento", "Se pueden subir varios"]
];
function docpPuede() { return !!(ME && ["admin", "supervisor", "editor", "cajero"].indexOf(ME.role) >= 0); }
async function docpApi(datos) {
  const url = await recibosUrlGet(); if (!url) throw new Error("Falta la URL del puente en Configuración.");
  const idToken = await auth.currentUser.getIdToken();
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(Object.assign({ idToken }, datos)) }).then(x => x.json());
  if (!r.ok) throw new Error(/accion_desconocida/.test(r.error || "") ? "El puente todavía no tiene la versión 64 (documentos personales y celular vinculado). Hay que publicarlo en Apps Script." : (r.error || "No se pudo completar."));
  return r;
}
function docpDataUrlBlob(du) { const m = du.match(/^data:([^;]+);base64,(.*)$/); const b = atob(m[2]), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new Blob([a], { type: m[1] }); }
function docpLeerPdf(f) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); }); }
// v140 · Celular vinculado: se escanea UNA vez (30 días). El puente guarda qué persona tiene abierta
// cada usuario (admin_docv_activo) y el celular muestra sola esa persona. docpVentana = ventana abierta ahora.
let docpVentana = null;
function docpActivo(clave, nombre) { return docpApi({ action: "admin_docv_activo", clave, nombre }).catch(() => ({ vinculados: 0 })); }
// p = { nit, ci, nombre }  (clientes: NIT de la BD; riders: su NIT o su C.I.)
function docpAbrir(p) {
  if (!docpPuede()) { alert("Tu rol no puede ver los documentos personales."); return; }
  const nit = fiNit(p.nit), ci = String(p.ci || "").toUpperCase().replace(/[^0-9A-Z]/g, "");
  const clave = nit.length >= 5 ? nit : (ci.length >= 5 ? "CI-" + ci : "");
  if (!clave) { alert("Primero carga el NIT o el C.I. de la persona."); return; }
  const nombre = String(p.nombre || "").trim();
  const bg = document.createElement("div");
  bg.style = "position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:130;display:flex;align-items:center;justify-content:center;padding:16px";
  bg.innerHTML = `<div class="formcard" style="max-width:820px;width:100%;max-height:94vh;overflow:auto;margin:0">
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><h3 style="margin:0 auto 0 0">📎 Documentos personales</h3><button class="mini" id="dp_vin" style="background:#235347;color:#fff;border-color:#235347">📱 Vincular mi celular</button><button class="mini" id="dp_qr" title="QR o enlace que vale 2 horas y sirve solo para esta persona (para mandarle al cliente por WhatsApp)">🔗 Enlace para el cliente</button><button class="mini" id="dp_x">✕ Cerrar</button></div>
    <div id="dp_vinest" class="note" style="margin:6px 0 0;display:none"></div>
    <div id="dp_qrbox" style="display:none;border:1px dashed #8EB69B;border-radius:10px;padding:12px;margin:8px 0"></div>
    <p class="note" style="margin:4px 0 10px"><b>${escape(nombre || "—")}</b> · ${nit.length >= 5 ? "NIT " + escape(nit) : "C.I. " + escape(ci) + " (todavía sin NIT)"}. Se guardan en el Drive de CONTAX${nit.length >= 5 ? " y el cliente los ve y descarga en su Portal (pestaña Documentos)" : "; cuando tenga NIT pasan solos a su carpeta"}. Fotos JPG/PNG o PDF, máximo 10 MB.</p>
    <div id="dp_box"><p class="note"><span class="cx-spin"></span> Cargando documentos…</p></div><div class="msg" id="dp_msg"></div></div>`;
  document.body.appendChild(bg);
  let docs = null, ocupado = false;
  let sondeo = null;
  const yoVentana = {}; docpVentana = yoVentana;
  const close = () => {
    if (ocupado && !confirm("Todavía se está subiendo un archivo. ¿Cerrar de todas formas?")) return;
    clearInterval(sondeo); bg.remove();
    // El celular vinculado vuelve a «esperando», salvo que ya se haya abierto la ventana de otra persona
    if (docpVentana === yoVentana) { docpVentana = null; setTimeout(() => { if (!docpVentana) docpActivo("", ""); }, 1200); }
  };
  // Revisa cada 6 s si llegó algo nuevo desde un celular (vinculado o con el enlace de 2 horas)
  const empezarSondeo = () => {
    if (sondeo) return;
    sondeo = setInterval(async () => {
      if (!document.body.contains(bg)) { clearInterval(sondeo); return; }
      if (ocupado || docs === null) return;
      try { const l = await docpApi({ action: "admin_docp_listar", clave, nombre }); const antes = (docs || []).map(d => d.id).join(), ahora = (l.documentos || []).map(d => d.id).join(); if (antes !== ahora) { const nuevos = (l.documentos || []).filter(d => !(docs || []).some(x => x.id === d.id)); docs = l.documentos || []; pintar(); if (nuevos.length) msg("📱 Llegó del celular: " + nuevos.map(d => d.tipoTxt).join(", ")); } } catch (e) {}
    }, 6000);
  };
  const vinEst = n => { const e = bg.querySelector("#dp_vinest"); if (!e) return; if (n > 0) { e.style.display = ""; e.innerHTML = "📱 <b>Tu celular vinculado ya muestra a " + escape(nombre || "esta persona") + "</b>. Saca las fotos desde ahí y aparecerán aquí solas."; } else e.style.display = "none"; };
  docpActivo(clave, nombre).then(r => { if (r.vinculados > 0 && document.body.contains(bg)) { vinEst(r.vinculados); empezarSondeo(); } });
  // Vincular el celular UNA vez: QR que vale 30 días y queda unido a mi usuario
  bg.querySelector("#dp_vin").onclick = async () => {
    const qb = bg.querySelector("#dp_qrbox"), b = bg.querySelector("#dp_vin");
    b.disabled = true; bg.querySelector("#dp_qr").disabled = false; qb.style.display = ""; qb.innerHTML = '<p class="note"><span class="cx-spin"></span> Preparando el QR…</p>';
    const fch = ms => ms ? new Date(ms).toLocaleDateString("es-BO") : "";
    const lista = cel => !cel.length ? "" : `<div style="margin-top:10px;border-top:1px solid var(--line);padding-top:8px"><b style="font-size:12px">Mis celulares vinculados</b>${cel.map(c => `<div style="display:flex;gap:8px;align-items:center;font-size:12px;margin-top:5px"><span>${c.usado ? "📱 " + escape(c.equipo || "Celular") : "⏳ QR todavía sin escanear"}</span><span style="color:var(--muted)">${c.usado ? "último uso " + escape(fch(c.ultimo)) + " · " : ""}vence ${escape(fch(c.vence))}</span><button class="mini" data-dvq="${escape(c.id)}" style="margin-left:auto;color:var(--danger)">Desvincular</button></div>`).join("")}</div>`;
    const conectarLista = () => qb.querySelectorAll("[data-dvq]").forEach(x => x.onclick = async () => {
      if (!confirm("¿Desvincular este celular? Dejará de recibir las personas que abras aquí.")) return;
      try { const r = await docpApi({ action: "admin_docv_quitar", id: x.dataset.dvq }); const l = qb.querySelector("#dp_vlista"); l.innerHTML = lista(r.celulares || []); conectarLista(); } catch (e) { msg(e.message, true); }
    });
    try {
      const r = await docpApi({ action: "admin_docv_qr" });
      const url = location.origin + "/docs-celular.html?v=" + r.token;
      qb.innerHTML = `<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><div id="dp_qrimg" style="background:#fff;padding:8px;border-radius:8px;line-height:0"></div>
        <div style="flex:1;min-width:220px"><b>Escanea este QR con TU celular (solo una vez)</b><p class="note" style="margin:4px 0 8px">Tu celular queda vinculado a tu usuario por <b>${escape(String(r.dias || 30))} días</b>. Desde ahí, cada vez que abras «📎 Documentos» de un cliente o rider, el celular cambia solo a esa persona: no hay que volver a escanear. Deja la página abierta en el celular (o guárdala en favoritos).</p>
        <button class="mini" id="dp_qrno">Ocultar QR</button></div></div><div id="dp_vlista">${lista(r.celulares || [])}</div>`;
      try { const QR = await escCargarQR(); new QR(qb.querySelector("#dp_qrimg"), { text: url, width: 190, height: 190, correctLevel: QR.CorrectLevel.M }); }
      catch (e) { qb.querySelector("#dp_qrimg").innerHTML = '<p class="note" style="line-height:1.4">No se pudo dibujar el QR.</p>'; }
      qb.querySelector("#dp_qrno").onclick = () => { qb.style.display = "none"; b.disabled = false; };
      conectarLista();
      docpActivo(clave, nombre); empezarSondeo();
    } catch (e) { qb.innerHTML = `<p class="msg err">${escape(e.message || String(e))}</p>`; }
    b.disabled = false;
  };
  // Enlace para el cliente: el puente da un código que vale 2 horas solo para esta persona (para mandarlo por WhatsApp)
  bg.querySelector("#dp_qr").onclick = async () => {
    const qb = bg.querySelector("#dp_qrbox"), b = bg.querySelector("#dp_qr");
    b.disabled = true; qb.style.display = ""; qb.innerHTML = '<p class="note"><span class="cx-spin"></span> Preparando el QR…</p>';
    try {
      const r = await docpApi({ action: "admin_docp_qr", clave, nombre });
      const url = location.origin + "/docs-celular.html?t=" + r.token;
      const hasta = new Date(Date.now() + (r.venceSeg || 7200) * 1000).toLocaleTimeString("es-BO", { hour: "2-digit", minute: "2-digit" });
      qb.innerHTML = `<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><div id="dp_qrimg" style="background:#fff;padding:8px;border-radius:8px;line-height:0"></div>
        <div style="flex:1;min-width:220px"><b>Enlace de un solo uso para ${escape(nombre || "esta persona")}</b><p class="note" style="margin:4px 0 8px">Para mandárselo al cliente por WhatsApp (o escanearlo con un celular que no es el tuyo). Se abre una página para sacar las fotos del C.I., la foto con el C.I., la matrícula, el ROE, etc. <b>No pide contraseña</b> y solo sirve para ${escape(nombre || "esta persona")}. Lo que suban aparece aquí solo. Vale hasta las <b>${escape(hasta)}</b>.</p>
        <button class="mini" id="dp_qrcopy">Copiar enlace</button> <button class="mini" id="dp_qrwa">Copiar mensaje para WhatsApp</button> <button class="mini" id="dp_qrno">Ocultar QR</button></div></div>`;
      try { const QR = await escCargarQR(); new QR(qb.querySelector("#dp_qrimg"), { text: url, width: 190, height: 190, correctLevel: QR.CorrectLevel.M }); }
      catch (e) { qb.querySelector("#dp_qrimg").innerHTML = '<p class="note" style="line-height:1.4">No se pudo dibujar el QR. Usa «Copiar enlace».</p>'; }
      const cp = (t, bt) => { try { navigator.clipboard.writeText(t); bt.textContent = "✓ Copiado"; } catch (e) { prompt("Copia este enlace:", t); } };
      qb.querySelector("#dp_qrcopy").onclick = e => cp(url, e.target);
      qb.querySelector("#dp_qrwa").onclick = e => cp(`Hola${nombre ? " " + nombre.split(" ")[0] : ""}, para completar tus documentos en CONTAX abre este enlace en tu celular y saca las fotos que pide (vale 2 horas):\n${url}`, e.target);
      qb.querySelector("#dp_qrno").onclick = () => { qb.style.display = "none"; b.disabled = false; };
      empezarSondeo();
    } catch (e) { qb.innerHTML = `<p class="msg err">${escape(e.message || String(e))}</p>`; b.disabled = false; }
  };
  bg.onclick = ev => { if (ev.target === bg) close(); };
  bg.querySelector("#dp_x").onclick = close;
  const msg = (t, err) => { const m = bg.querySelector("#dp_msg"); m.className = "msg " + (err ? "err" : "ok"); m.textContent = t; };
  const pintar = () => {
    const box = bg.querySelector("#dp_box");
    const fila = d => `<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:6px;font-size:12px"><span>${/pdf/.test(d.mime) ? "📄" : "🖼"} <b>${escape(d.nombre)}</b></span><span style="color:var(--muted)">${escape(new Date(d.fecha).toLocaleDateString("es-BO"))}${d.por ? " · " + escape(d.por) : ""} · ${d.kb} KB</span>
      <span style="margin-left:auto;display:flex;gap:4px"><button class="mini" data-dpver="${escape(d.id)}">Ver</button><button class="mini" data-dpbajar="${escape(d.id)}">Descargar</button>${ME.role === "admin" ? `<button class="mini" data-dpdel="${escape(d.id)}" style="color:var(--danger)">Borrar</button>` : ""}</span></div>`;
    box.innerHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px">${DOCP_SLOTS.map(([t, lbl, ayuda]) => {
      const mios = docs.filter(d => d.tipo === t), hay = mios.length > 0;
      return `<div style="border:1px solid ${hay ? "#8EB69B" : "var(--line)"};border-radius:10px;padding:10px;background:${hay ? "rgba(142,182,155,.10)" : "transparent"}">
        <div style="display:flex;gap:6px;align-items:center"><b>${hay ? "✓ " : ""}${escape(lbl)}</b></div>
        ${ayuda ? `<div class="note" style="font-size:11px">${escape(ayuda)}</div>` : ""}
        ${mios.map(fila).join("")}
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
          ${t === "ci_pdf" ? "" : `<label class="mini" style="cursor:pointer">📷 Tomar foto<input type="file" accept="image/*" capture="environment" data-dpsub="${t}" style="display:none"></label>`}
          <label class="mini" style="cursor:pointer">${hay && t !== "otro" ? "↺ Reemplazar" : "⬆ Subir archivo"}<input type="file" accept="${t === "ci_pdf" ? "application/pdf" : "image/jpeg,image/png,application/pdf"}" data-dpsub="${t}" style="display:none"></label>
        </div></div>`;
    }).join("")}</div>`;
    box.querySelectorAll("[data-dpsub]").forEach(inp => inp.onchange = async () => {
      const f = inp.files && inp.files[0]; inp.value = ""; if (!f || ocupado) return;
      const t = inp.dataset.dpsub, lbl = (DOCP_SLOTS.find(x => x[0] === t) || [])[1];
      if (t !== "otro" && docs.some(d => d.tipo === t) && !confirm("Ya hay un «" + lbl + "». ¿Reemplazarlo por el nuevo? (el anterior va a la papelera de Drive)")) return;
      let detalle = ""; if (t === "otro") { detalle = (prompt("¿Qué documento es? (ej. Licencia de conducir)") || "").trim(); }
      ocupado = true; msg("Subiendo " + lbl + "…");
      try {
        let du;
        if (/^image\//.test(f.type) || /\.(jpe?g|png|heic|webp)$/i.test(f.name)) du = await cxCompressImage(f, 1800, 0.82);
        else if (f.type === "application/pdf" || /\.pdf$/i.test(f.name)) { if (f.size > 10 * 1024 * 1024) throw new Error("El PDF pesa más de 10 MB."); du = await docpLeerPdf(f); if (!/^data:application\/pdf/.test(du)) du = du.replace(/^data:[^;]*;/, "data:application/pdf;"); }
        else throw new Error("Sube una foto (JPG o PNG) o un PDF.");
        const r = await docpApi({ action: "admin_docp_subir", clave, nombre, tipo: t, detalle, dataUrl: du });
        docs = r.documentos; pintar(); msg("✓ " + lbl + " guardado.");
      } catch (e) { msg(e.message || String(e), true); }
      ocupado = false;
    });
    const traer = async (id, b) => { const o = b.textContent; b.disabled = true; b.textContent = "Abriendo…"; try { return await docpApi({ action: "admin_docp_archivo", clave, id }); } finally { b.disabled = false; b.textContent = o; } };
    box.querySelectorAll("[data-dpver]").forEach(b => b.onclick = async () => {
      const w = window.open("", "_blank");
      try { const r = await traer(b.dataset.dpver, b); const u = URL.createObjectURL(docpDataUrlBlob(r.dataUrl)); if (w) w.location = u; else window.open(u, "_blank"); }
      catch (e) { if (w) w.close(); msg(e.message, true); }
    });
    box.querySelectorAll("[data-dpbajar]").forEach(b => b.onclick = async () => {
      try { const r = await traer(b.dataset.dpbajar, b); const a = document.createElement("a"); a.href = URL.createObjectURL(docpDataUrlBlob(r.dataUrl)); a.download = r.nombre; document.body.appendChild(a); a.click(); a.remove(); }
      catch (e) { msg(e.message, true); }
    });
    box.querySelectorAll("[data-dpdel]").forEach(b => b.onclick = async () => {
      const d = docs.find(x => x.id === b.dataset.dpdel); if (!d || !confirm("¿Borrar «" + d.nombre + "»?\n\nVa a la papelera de Drive de CONTAX (se puede recuperar durante 30 días).")) return;
      try { const r = await docpApi({ action: "admin_docp_borrar", clave, nombre, id: d.id }); docs = r.documentos; pintar(); msg("Borrado."); } catch (e) { msg(e.message, true); }
    });
  };
  docpApi({ action: "admin_docp_listar", clave, nombre, ci: nit.length >= 5 ? ci : "" })
    .then(r => { docs = r.documentos || []; pintar(); if (r.movidos) msg("✓ Se pasaron " + r.movidos + " documentos que estaban guardados con su C.I. a la carpeta de su NIT."); })
    .catch(e => { bg.querySelector("#dp_box").innerHTML = `<p class="msg err">${escape(e.message || String(e))}</p>`; });
}

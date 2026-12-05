// Aplica el modo claro/oscuro elegido antes de pintar, para que no parpadee.
// Va en un archivo aparte (no inline) para que la CSP pueda prohibir scripts inline.
try {
  var t = localStorage.getItem("feria.tema");
  if (t === "light" || t === "dark") document.documentElement.dataset.theme = t;
} catch (e) {}

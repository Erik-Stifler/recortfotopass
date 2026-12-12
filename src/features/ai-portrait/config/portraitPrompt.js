export function buildFormalPortraitPrompt({
  suitTone = 'azul marino o gris carbón',
  tieStyle = 'corbata sobria',
} = {}) {
  return [
    'Edita esta foto para convertirla en un retrato formal tipo carnet o pasaporte de alta calidad y máxima nitidez.',
    'Mejora la resolución, el detalle fino, el enfoque en los ojos y el cabello, y la limpieza general eliminando el ruido, la borrosidad o la compresión.',
    'Mantén exactamente los mismos rasgos faciales, expresión, cabello e identidad de la persona de forma natural y sin alterar su rostro.',
    'Conserva la textura natural de la piel, sin suavizado excesivo ni efecto plástico.',
    'Reemplaza el fondo por un fondo blanco puro y uniforme (#FFFFFF), con iluminación de estudio suave y pareja, sin sombras duras.',
    `Viste a la persona con un terno formal oscuro bien entallado (${suitTone}) sobre una camisa blanca de vestir con cuello y una ${tieStyle}.`,
    'Encuadre del pecho hacia arriba, centrado y mirando al frente.',
  ].join(' ');
}
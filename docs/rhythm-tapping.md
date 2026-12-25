# Toca el ritmo

Página `/rhythm`. Población: principiantes que ya distinguen pulso y silencio.
Objetivo observable: leer un patrón de dos compases de 4/4 y tocar cada nota en
su lugar.

Niveles: pulso, silencios de negra, blancas, corcheas y mezcla con silencio de
corchea. Cada uno se completa con tres patrones logrados, a cualquier velocidad
(60, 75 o 90 pulsos por minuto). Ninguno se bloquea.

## Cómo se evalúa

- Un toque está a tiempo a 100 ms o menos de su nota. Más lejos, hasta 250 ms o la
  mitad de la distancia entre notas, cuenta como adelantado o atrasado.
- Un patrón se logra sin notas faltantes ni toques de más, y con una de cada cinco
  notas fuera de tiempo como máximo.
- Sólo se mide el inicio de cada nota, no cuánto se sostiene.
- El mensaje explica un solo problema por ronda, en este orden: notas que faltan,
  toques de más y tiempo.

Los valores son iniciales y faltan por ajustar con estudiantes.

## Retraso del dispositivo

Los clics se programan en el reloj de audio y los toques usan la hora del evento.
Se descuenta la latencia que informa el navegador. Como algunos no la informan
bien, sobre todo con audífonos inalámbricos, «Ajustar» mide diez toques con el
clic y guarda la mediana. Ese ajuste incluye también la tendencia de la persona,
así que es una corrección práctica, no una medida exacta del equipo.

Si los toques salen parejos pero corridos por igual, la página sugiere ajustar.

El avance, la velocidad y el ajuste se guardan en `localStorage`
(`musicaula:rhythm`), también con cuenta.

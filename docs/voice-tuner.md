# Afinador de voz

Página `/tuner`. Objetivo observable: cantar una nota y sostenerla afinada dos
segundos. Alternativa sin micrófono: escuchar la nota de referencia e imitarla.

## Cómo separa la voz del ruido

1. Se piden al navegador `echoCancellation`, `noiseSuppression` y
   `autoGainControl` apagados: están pensados para llamadas y pueden atenuar una
   nota sostenida como si fuera ruido.
2. Al iniciar se mide el silencio durante 1.2 s. Ese espectro se resta de cada
   ventana antes de buscar el tono, y se adapta despacio cuando no hay voz.
3. El tono se busca por autocorrelación entre 65 y 1100 Hz.
4. Un sonido sólo cuenta como nota si se mantiene estable unos 120 ms; así se
   descartan golpes y casi toda el habla.

Si se oye una nota durante la medición, el filtro no se aplica y se avisa: de lo
contrario esa nota quedaría aprendida como ruido.

## Decisiones

- Afinada significa a 25 cents o menos (`IN_TUNE_CENTS`). Es un valor inicial
  por revisar con estudiantes.
- La nota objetivo vale en cualquier octava.
- El micrófono se apaga al detener, salir u ocultar la página. El audio no se
  guarda ni se envía.
- Abre en modo **Libre**, que muestra la nota más cercana a lo que se canta;
  **Practicar una nota** añade el objetivo.
- En el teléfono, la lectura y sus botones quedan fijos arriba mientras se
  escucha, para verlos al elegir y sostener una nota. El trazo va al final.

## Límites

- Sigue una sola voz. Otra persona cantando o música a un volumen parecido
  pueden confundirlo; alguien que habla cerca puede tapar la nota.
- No distingue tipos de voz ni quién canta.
- Las pruebas usan voces sintéticas; no sustituyen la prueba con personas.

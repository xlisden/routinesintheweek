# Seguimiento de Rutinas Semanales

¡Bienvenido a tu espacio personal para organizar y cumplir tus hábitos!  
Esta aplicación está pensada para ayudarte a llevar el control de tus rutinas de forma visual, rápida y sin complicaciones, directamente desde tu navegador de internet.

---

## ¿Cómo empezar a usarla?

No necesitas instalar nada ni crear una cuenta:
1. Abre la carpeta donde está guardada la aplicación.
2. Haz doble clic sobre el archivo **`index.html`**.
3. **Configura tu clave de 4 dígitos (solo la primera vez):**
   - La primera vez que abras la página en un navegador o dispositivo, te pedirá crear y confirmar una **clave de 4 dígitos numéricos**.
   - Las siguientes veces que entres desde ese mismo navegador, la página recordará que ya tienes una clave configurada y **solo te pedirá ingresarla para desbloquear y mostrar tu contenido** (además, tienes el botón **Bloquear** en la parte superior para volver a ocultar todo cuando quieras).
   - Si abres la página desde **otro dispositivo o un navegador distinto**, te pedirá configurar una clave nueva para ese navegador.
4. ¡Listo! Ya puedes empezar a organizar tu semana.

> **Nota importante sobre tus datos:** Tanto tu clave de 4 dígitos como todas las rutinas y tu progreso se guardan automáticamente en la memoria local (`localStorage`) de cada navegador. Si cierras la pestaña o apagas la computadora, todo seguirá ahí cuando vuelvas a abrirla en ese mismo navegador.

---

## Todo lo que puedes hacer

### 1. Vista semanal a tu medida (Lunes a Domingo)
- **Elige qué días quieres ver:** En la barra superior verás botones para cada día de la semana (**Lunes a Domingo**). Puedes encender o apagar cualquiera de ellos para concentrarte solo en los días que te interesan.
- **Atajos rápidos:**
  - **Todos (L-D):** Muestra la semana completa.
  - **L-V:** Muestra solo los días entre semana (Lunes a Viernes).
  - **S-D:** Muestra únicamente el fin de semana (Sábado y Domingo).
- **Viaja entre semanas:** Con las flechas `<` y `>` en la parte superior puedes revisar semanas pasadas o planificar semanas futuras, y con el botón **Hoy** regresas de inmediato a la semana actual.

---

### 2. Crear y personalizar tus rutinas
Al hacer clic en el botón **+ Nueva rutina** (o en el botón `+` dentro de la columna de cualquier día), puedes configurar:
- **Nombre y descripción:** Escribe qué hábito quieres realizar y agrega notas o pasos breves si lo necesitas.
- **Etiquetas (opcional):** Puedes asignarle ninguna, una o todas las etiquetas que quieras (por ejemplo: *Salud*, *Trabajo*, *Enfoque*, *Personal*) para identificar rápidamente de qué trata cada hábito.
- **¿Cuándo se repite?:**
  - **Todos los días:** Aparecerá de Lunes a Domingo.
  - **1 a N días específicos:** Tú eliges exactamente en qué día o combinación de días quieres realizarla (por ejemplo, solo los Martes, o Lunes, Miércoles y Viernes).
- **Inicio inteligente:** Las rutinas empiezan a contar a partir del día en que las creas (o en el día más cercano en que toque realizarlas). Nunca te aparecerán como "incumplidas" en días anteriores a su creación.
- **Color de resaltado:** Cada rutina lleva una franja de color en su borde izquierdo para distinguirla de un vistazo. Puedes elegir entre **6 tonos**:
  - **Púrpura** (`#573F61`)
  - **Pizarra** (`#2C2836`)
  - **Carmesí** (`#992D3C`)
  - **Ocre** (`#916B2C`)
  - **Verde Musgo** (`#50643C`)
  - **Frambuesa** (`#8C4256`)

---

### 3. Marcar rutinas como completadas
- Cada rutina funciona como una casilla de verificación (*check*).
- Cuando termines una actividad y la marques:
  1. **Su nombre se tachará** para indicar que ya está lista.
  2. **Se moverá automáticamente al final de la columna de ese día**, bajo la sección *Completadas*, dejando arriba únicamente lo que todavía tienes pendiente por hacer.
  3. **La barra de progreso** del día y de la semana se actualizará al instante.
- Si te equivocas al marcarla, solo vuelve a hacer clic en la casilla y regresará a tus pendientes.

---

### 4. Gestionar tus etiquetas
Haz clic en el botón **Etiquetas** en la parte superior (o en *Editar etiquetas* dentro de la ventana de nueva rutina) para abrir el panel de etiquetas:
- **Crear nuevas etiquetas:** Escribe el nombre que quieras y presiona **Crear**.
- **Cambiar el nombre:** Haz clic sobre el nombre de cualquier etiqueta existente y edítalo; el cambio se actualizará automáticamente en todas las rutinas que la tengan puesta.
- **Eliminar etiquetas:** Si ya no usas una etiqueta, bórrala con el ícono de papelera y se quitará limpiamente de tus rutinas.

---

### 5. Consultar tu Histórico de cumplimiento
¿Quieres saber qué tan constante has sido? Haz clic en el botón **Histórico**:
- Verás un resumen día por día con la fecha completa, indicando qué rutinas fueron **✓ Cumplidas** y cuáles quedaron como **✕ No cumplidas**.
- Incluye contadores totales y tu **porcentaje de efectividad**.
- Puedes filtrar la lista para ver:
  - Todas las rutinas, solo las cumplidas o solo las pendientes.
  - El historial de una rutina en particular.

---

### 6. Opciones para borrar rutinas
Sabemos que tus planes pueden cambiar. Por eso, al presionar el ícono de papelera dentro de una rutina, la aplicación te preguntará cómo prefieres borrarla:
1. **Solo en ese día:** Quita la rutina únicamente en esa fecha específica (por ejemplo, si ese día fue feriado o tuviste un imprevisto), sin afectar los demás días.
2. **De ahora en adelante:** Deja de mostrar la rutina desde esa fecha hacia el futuro, pero **conserva intacto todo tu historial de días anteriores**.
3. **General (Borrar por completo):** Elimina la rutina de todas las semanas y borra también todo su registro histórico.

Además, si en algún momento quieres empezar desde cero, tienes el botón **Limpiar todo** en la barra superior para borrar todas las rutinas y todo el historial con un solo clic (te pedirá confirmación antes de hacerlo para evitar accidentes).

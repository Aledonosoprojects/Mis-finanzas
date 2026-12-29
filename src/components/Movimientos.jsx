
function Movimientos({
  onAgregar,
  movimientoEditar,
  onGuardarEdicion,
  onCancelarEdicion,
}) {
  function handleSubmit(event) {
    event.preventDefault();

    const formulario = event.currentTarget;
    const elementos = formulario.elements;

    const movimiento = {
      id: movimientoEditar ? movimientoEditar.id : Date.now(),
      tipo: elementos.tipo.value,
      concepto: elementos.concepto.value.trim(),
      categoria: elementos.categoria.value,
      cantidad: Number(elementos.cantidad.value),
      fecha: elementos.fecha.value,
    };

    if (movimientoEditar) {
      onGuardarEdicion(movimiento);
    } else {
      onAgregar(movimiento);
    }

    formulario.reset();
  }

  return (
    <section className="panel">
      <h3>
        {movimientoEditar ? 'Editar movimiento' : 'Añadir movimiento'}
      </h3>

      <form
        key={movimientoEditar?.id ?? 'nuevo'}
        onSubmit={handleSubmit}
      >
        <label>Tipo de movimiento</label>
        <select
          name="tipo"
          defaultValue={movimientoEditar?.tipo ?? 'gasto'}
          required
        >
          <option value="gasto">Gasto</option>
          <option value="ingreso">Ingreso</option>
        </select>

        <label>Concepto</label>
        <input
          name="concepto"
          type="text"
          placeholder="Ej. Compra en Mercadona"
          defaultValue={movimientoEditar?.concepto ?? ''}
          required
        />

        <label>Categoría</label>
        <select
          name="categoria"
          defaultValue={movimientoEditar?.categoria ?? 'Alimentación'}
          required
        >
          <option value="Alimentación">Alimentación</option>
          <option value="Transporte">Transporte</option>
          <option value="Vivienda">Vivienda</option>
          <option value="Ocio">Ocio</option>
          <option value="Estudios">Estudios</option>
          <option value="Salud">Salud</option>
          <option value="Otros">Otros</option>
        </select>

        <label>Importe (€)</label>
        <input
          name="cantidad"
          type="number"
          min="0.01"
          step="0.01"
          placeholder="Ej. 25,50"
          defaultValue={movimientoEditar?.cantidad ?? ''}
          required
        />

        <label>Fecha</label>
        <input
          name="fecha"
          type="date"
          defaultValue={movimientoEditar?.fecha ?? ''}
          required
        />

        <button type="submit">
          {movimientoEditar ? 'Guardar cambios' : 'Añadir movimiento'}
        </button>

        {movimientoEditar && (
          <button
            type="button"
            className="cancel-button"
            onClick={onCancelarEdicion}
          >
            Cancelar edición
          </button>
        )}
      </form>
    </section>
  );
}

export default Movimientos;

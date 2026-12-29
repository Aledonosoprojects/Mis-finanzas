import { useState, useEffect } from 'react';

function Movimientos({
  onAgregar,
  movimientoEditar,
  onGuardarEdicion,
  onCancelarEdicion,
  categorias = [],
  cuentas = [],
}) {
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState(
    movimientoEditar?.categoria ?? categorias[0]?.nombre ?? ''
  );

  const [subcategoriaSeleccionada, setSubcategoriaSeleccionada] =
    useState(movimientoEditar?.subcategoria ?? '');

  const [cuentaSeleccionada, setCuentaSeleccionada] = useState(
    movimientoEditar?.cuentaId ?? cuentas[0]?.id ?? ''
  );

  useEffect(() => {
    setCategoriaSeleccionada(
      movimientoEditar?.categoria ?? categorias[0]?.nombre ?? ''
    );

    setSubcategoriaSeleccionada(movimientoEditar?.subcategoria ?? '');

    setCuentaSeleccionada(
      movimientoEditar?.cuentaId ?? cuentas[0]?.id ?? ''
    );
  }, [movimientoEditar, categorias, cuentas]);

  const categoriaActual = categorias.find(
    (categoria) => categoria.nombre === categoriaSeleccionada
  );

  const subcategoriasDisponibles =
    categoriaActual?.subcategorias || [];

  function handleSubmit(event) {
    event.preventDefault();

    const formulario = event.currentTarget;
    const elementos = formulario.elements;

    if (!cuentaSeleccionada) {
      alert('Selecciona una cuenta financiera.');
      return;
    }

    const movimiento = {
      id: movimientoEditar ? movimientoEditar.id : Date.now(),
      tipo: elementos.tipo.value,
      concepto: elementos.concepto.value.trim(),
      categoria: categoriaSeleccionada,
      subcategoria: subcategoriaSeleccionada,
      cuentaId: cuentaSeleccionada,
      cantidad: Number(elementos.cantidad.value),
      fecha: elementos.fecha.value,
    };

    if (movimientoEditar) {
      onGuardarEdicion(movimiento);
    } else {
      onAgregar(movimiento);
    }

    formulario.reset();
    setCategoriaSeleccionada(categorias[0]?.nombre ?? '');
    setSubcategoriaSeleccionada('');
    setCuentaSeleccionada(cuentas[0]?.id ?? '');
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

        <label>Cuenta financiera</label>
        <select
          name="cuenta"
          value={cuentaSeleccionada}
          onChange={(event) =>
            setCuentaSeleccionada(event.target.value)
          }
          required
        >
          <option value="">Selecciona una cuenta</option>

          {cuentas.map((cuenta) => (
            <option key={cuenta.id} value={cuenta.id}>
              {cuenta.icono || '💳'} {cuenta.nombre}
            </option>
          ))}
        </select>

        <label>Categoría</label>
        <select
          name="categoria"
          value={categoriaSeleccionada}
          onChange={(event) => {
            setCategoriaSeleccionada(event.target.value);
            setSubcategoriaSeleccionada('');
          }}
          required
        >
          <option value="">Selecciona una categoría</option>

          {categorias.map((categoria) => (
            <option key={categoria.id} value={categoria.nombre}>
              {categoria.icono} {categoria.nombre}
            </option>
          ))}
        </select>

        {subcategoriasDisponibles.length > 0 && (
          <>
            <label>Subcategoría</label>
            <select
              name="subcategoria"
              value={subcategoriaSeleccionada}
              onChange={(event) =>
                setSubcategoriaSeleccionada(event.target.value)
              }
            >
              <option value="">Sin subcategoría</option>

              {subcategoriasDisponibles.map((subcategoria) => (
                <option key={subcategoria} value={subcategoria}>
                  {subcategoria}
                </option>
              ))}
            </select>
          </>
        )}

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
          defaultValue={
            movimientoEditar?.fecha ??
            new Date().toISOString().slice(0, 10)
          }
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
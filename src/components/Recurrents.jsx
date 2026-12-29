
import { useState, useEffect } from 'react';

function fechaLocal() {
  const ahora = new Date();
  const anio = ahora.getFullYear();
  const mes = String(ahora.getMonth() + 1).padStart(2, '0');
  const dia = String(ahora.getDate()).padStart(2, '0');

  return `${anio}-${mes}-${dia}`;
}

function Recurrents({
  recurrentes,
  onGuardar,
  onEliminar,
  onAlternar,
  categorias = [],
  cuentas = [],
}) {
  const [editando, setEditando] = useState(null);
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState('');
  const [subcategoriaSeleccionada, setSubcategoriaSeleccionada] = useState('');
  const [cuentaSeleccionada, setCuentaSeleccionada] = useState('');

  useEffect(() => {
    setCategoriaSeleccionada(
      editando?.categoria ?? categorias[0]?.nombre ?? ''
    );
    setSubcategoriaSeleccionada(editando?.subcategoria ?? '');
    setCuentaSeleccionada(
      editando?.cuentaId ?? cuentas[0]?.id ?? ''
    );
  }, [editando, categorias, cuentas]);

  const categoriaActual = categorias.find(
    (categoria) => categoria.nombre === categoriaSeleccionada
  );

  const subcategoriasDisponibles =
    categoriaActual?.subcategorias || [];

  function cambiarCategoria(event) {
    setCategoriaSeleccionada(event.target.value);
    setSubcategoriaSeleccionada('');
  }

  function enviarFormulario(event) {
    event.preventDefault();

    const elementos = event.currentTarget.elements;

    const recurrencia = {
      id: editando?.id ?? Date.now(),
      concepto: elementos.concepto.value.trim(),
      tipo: elementos.tipo.value,
      categoria: categoriaSeleccionada,
      subcategoria: subcategoriaSeleccionada,
      cuentaId: cuentaSeleccionada,
      cantidad: Number(elementos.cantidad.value),
      frecuencia: elementos.frecuencia.value,
      proximaFecha: elementos.proximaFecha.value,
      activa: editando ? editando.activa : true,
    };

    onGuardar(recurrencia);
    setEditando(null);
    setCategoriaSeleccionada(categorias[0]?.nombre ?? '');
    setSubcategoriaSeleccionada('');
    setCuentaSeleccionada(cuentas[0]?.id ?? '');
    event.currentTarget.reset();
  }

  function comenzarEdicion(recurrencia) {
    setEditando(recurrencia);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function cancelarEdicion() {
    setEditando(null);
  }

  const formatoEuro = (cantidad) =>
    Number(cantidad).toLocaleString('es-ES', {
      style: 'currency',
      currency: 'EUR',
    });

  return (
    <div className="recurrents-page">
      <header className="topbar">
        <div>
          <h1>Gastos recurrentes</h1>
          <p>Controla los pagos e ingresos que se repiten.</p>
        </div>

        <span className="avatar">A</span>
      </header>

      <section className="panel">
        <h3>
          {editando ? 'Editar recurrencia' : 'Nueva recurrencia'}
        </h3>

        <form
          key={editando?.id ?? 'nueva-recurrencia'}
          onSubmit={enviarFormulario}
        >
          <label>Concepto</label>
          <input
            name="concepto"
            type="text"
            placeholder="Ej. Netflix, gimnasio, nómina..."
            defaultValue={editando?.concepto ?? ''}
            required
          />

          <label>Tipo</label>
          <select
            name="tipo"
            defaultValue={editando?.tipo ?? 'gasto'}
            required
          >
            <option value="gasto">Gasto</option>
            <option value="ingreso">Ingreso</option>
          </select>

          <label>Cuenta</label>
          <select
            name="cuenta"
            value={cuentaSeleccionada}
            onChange={(event) =>
              setCuentaSeleccionada(event.target.value)
            }
            required
          >
            {cuentas.map((cuenta) => (
              <option key={cuenta.id} value={cuenta.id}>
                {cuenta.icono} {cuenta.nombre}
              </option>
            ))}
          </select>

          <label>Categoría</label>
          <select
            name="categoria"
            value={categoriaSeleccionada}
            onChange={cambiarCategoria}
            required
          >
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
            placeholder="Ej. 12,99"
            defaultValue={editando?.cantidad ?? ''}
            required
          />

          <label>Frecuencia</label>
          <select
            name="frecuencia"
            defaultValue={editando?.frecuencia ?? 'mensual'}
            required
          >
            <option value="semanal">Semanal</option>
            <option value="mensual">Mensual</option>
            <option value="anual">Anual</option>
          </select>

          <label>Próxima fecha de cobro o pago</label>
          <input
            name="proximaFecha"
            type="date"
            defaultValue={editando?.proximaFecha ?? fechaLocal()}
            required
          />

          <button type="submit">
            {editando ? 'Guardar cambios' : 'Añadir recurrencia'}
          </button>

          {editando && (
            <button
              type="button"
              className="cancel-button"
              onClick={cancelarEdicion}
            >
              Cancelar edición
            </button>
          )}
        </form>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <h3>Tus recurrencias</h3>
          <span>{recurrentes.length} registradas</span>
        </div>

        {recurrentes.length === 0 ? (
          <p className="empty-message">
            Todavía no tienes pagos o ingresos recurrentes.
            Añade el primero en el formulario.
          </p>
        ) : (
          <div className="movement-list">
            {recurrentes
              .slice()
              .sort((a, b) =>
                a.proximaFecha.localeCompare(b.proximaFecha)
              )
              .map((recurrencia) => (
                <article className="movement" key={recurrencia.id}>
                  <div className="movement-info">
                    <div className="category-icon">
                      {recurrencia.tipo === 'ingreso' ? '↗️' : '🔁'}
                    </div>

                    <div className="movement-details">
                      <strong>{recurrencia.concepto}</strong>

                      <span>
                        {recurrencia.categoria}
                        {recurrencia.subcategoria
                          ? ` · ${recurrencia.subcategoria}`
                          : ''}
                        {' · '}
                        {recurrencia.frecuencia}
                      </span>

                      <small>
                        Cuenta: {
                          cuentas.find(
                            (cuenta) => cuenta.id === recurrencia.cuentaId
                          )?.nombre || cuentas[0]?.nombre || 'Cuenta principal'
                        }
                      </small>

                      <small>
                        Próxima fecha: {recurrencia.proximaFecha}
                        {!recurrencia.activa ? ' · Pausada' : ''}
                      </small>
                    </div>
                  </div>

                  <div className="movement-actions">
                    <strong
                      className={
                        recurrencia.tipo === 'ingreso'
                          ? 'income'
                          : 'expense'
                      }
                    >
                      {recurrencia.tipo === 'ingreso' ? '+' : '-'}
                      {formatoEuro(recurrencia.cantidad)}
                    </strong>

                    <button
                      type="button"
                      className="edit-button"
                      onClick={() => comenzarEdicion(recurrencia)}
                    >
                      Editar
                    </button>

                    <button
                      type="button"
                      className="edit-button"
                      onClick={() => onAlternar(recurrencia.id)}
                    >
                      {recurrencia.activa ? 'Pausar' : 'Reanudar'}
                    </button>

                    <button
                      type="button"
                      className="delete-button"
                      onClick={() => onEliminar(recurrencia.id)}
                    >
                      Eliminar
                    </button>
                  </div>
                </article>
              ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default Recurrents;


import { useState } from 'react';

const iconosDisponibles = [
  '🛒', '🚗', '🏠', '🎮', '📚', '💊', '📦',
  '🛍️', '✈️', '🍔', '☕', '🎬', '🎵', '💻',
  '📱', '💇', '🐶', '🏋️', '💡', '💳', '🎁',
];

function Categorias({ categorias, onGuardar, onEliminar }) {
  const [nombre, setNombre] = useState('');
  const [icono, setIcono] = useState('📦');
  const [subcategoria, setSubcategoria] = useState('');
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState('');
  const [editando, setEditando] = useState(null);

  function crearCategoria(event) {
    event.preventDefault();

    const nueva = {
      id: editando?.id ?? `categoria-${Date.now()}`,
      nombre: nombre.trim(),
      icono,
      subcategorias: editando?.subcategorias ?? [],
    };

    if (!nueva.nombre) return;

    onGuardar(nueva);
    setNombre('');
    setIcono('📦');
    setEditando(null);
  }

  function editarCategoria(categoria) {
    setEditando(categoria);
    setNombre(categoria.nombre);
    setIcono(categoria.icono);
  }

  function crearSubcategoria(event) {
    event.preventDefault();

    if (!subcategoria.trim() || !categoriaSeleccionada) return;

    const categoria = categorias.find(
      (c) => c.id === categoriaSeleccionada
    );

    if (!categoria) return;

    const nuevasSubcategorias = [
      ...(categoria.subcategorias || []),
      subcategoria.trim(),
    ];

    onGuardar({
      ...categoria,
      subcategorias: [...new Set(nuevasSubcategorias)],
    });

    setSubcategoria('');
  }

  function eliminarSubcategoria(categoria, nombreSubcategoria) {
    onGuardar({
      ...categoria,
      subcategorias: categoria.subcategorias.filter(
        (s) => s !== nombreSubcategoria
      ),
    });
  }

  return (
    <div className="budgets-page">
      <header className="topbar">
        <div>
          <h1>Categorías</h1>
          <p>Organiza tus gastos e ingresos a tu manera.</p>
        </div>
        <span className="avatar">A</span>
      </header>

      <section className="panel">
        <h3>{editando ? 'Editar categoría' : 'Crear categoría'}</h3>

        <form onSubmit={crearCategoria}>
          <label>Nombre de la categoría</label>
          <input
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej. Mascotas"
            required
          />

          <label>Icono</label>
          <div className="category-icon-picker">
            {iconosDisponibles.map((opcion) => (
              <button
                key={opcion}
                type="button"
                className={icono === opcion ? 'edit-button' : 'text-button'}
                onClick={() => setIcono(opcion)}
              >
                {opcion}
              </button>
            ))}
          </div>

          <button type="submit">
            {editando ? 'Guardar cambios' : 'Crear categoría'}
          </button>

          {editando && (
            <button
              type="button"
              className="cancel-button"
              onClick={() => {
                setEditando(null);
                setNombre('');
                setIcono('📦');
              }}
            >
              Cancelar
            </button>
          )}
        </form>
      </section>

      <section className="panel">
        <h3>Añadir subcategoría</h3>

        <form onSubmit={crearSubcategoria}>
          <label>Categoría principal</label>
          <select
            value={categoriaSeleccionada}
            onChange={(e) => setCategoriaSeleccionada(e.target.value)}
            required
          >
            <option value="">Selecciona una categoría</option>
            {categorias.map((categoria) => (
              <option key={categoria.id} value={categoria.id}>
                {categoria.icono} {categoria.nombre}
              </option>
            ))}
          </select>

          <label>Nombre de la subcategoría</label>
          <input
            value={subcategoria}
            onChange={(e) => setSubcategoria(e.target.value)}
            placeholder="Ej. Gasolina"
            required
          />

          <button type="submit">Añadir subcategoría</button>
        </form>
      </section>

      <section className="panel">
        <h3>Tus categorías</h3>

        {categorias.map((categoria) => (
          <article className="movement" key={categoria.id}>
            <div className="movement-info">
              <div className="category-icon">{categoria.icono}</div>
              <div className="movement-details">
                <strong>{categoria.nombre}</strong>
                <span>
                  {(categoria.subcategorias || []).length} subcategorías
                </span>
                {(categoria.subcategorias || []).map((sub) => (
                  <small key={sub}>
                    · {sub}{' '}
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => eliminarSubcategoria(categoria, sub)}
                    >
                      Eliminar
                    </button>
                  </small>
                ))}
              </div>
            </div>

            <div className="movement-actions">
              <button
                type="button"
                className="edit-button"
                onClick={() => editarCategoria(categoria)}
              >
                Editar
              </button>
              <button
                type="button"
                className="delete-button"
                onClick={() => onEliminar(categoria.id)}
              >
                Eliminar
              </button>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}

export default Categorias;

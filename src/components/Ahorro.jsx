
import { useState } from 'react';

function Ahorro({ objetivos, onGuardar, onEliminar }) {
  const [nombre, setNombre] = useState('');
  const [meta, setMeta] = useState('');
  const [ahorrado, setAhorrado] = useState('');
  const [objetivoEditar, setObjetivoEditar] = useState(null);

  const formatoEuro = (cantidad) =>
    Number(cantidad).toLocaleString('es-ES', {
      style: 'currency',
      currency: 'EUR',
    });

  function limpiarFormulario() {
    setNombre('');
    setMeta('');
    setAhorrado('');
    setObjetivoEditar(null);
  }

  function handleSubmit(event) {
    event.preventDefault();

    const objetivo = {
      id: objetivoEditar ? objetivoEditar.id : Date.now(),
      nombre: nombre.trim(),
      meta: Number(meta),
      ahorrado: Number(ahorrado),
    };

    onGuardar(objetivo);
    limpiarFormulario();
  }

  function empezarEdicion(objetivo) {
    setObjetivoEditar(objetivo);
    setNombre(objetivo.nombre);
    setMeta(String(objetivo.meta));
    setAhorrado(String(objetivo.ahorrado));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="savings-page">
      <header className="topbar">
        <div>
          <h1>Objetivos de ahorro</h1>
          <p>Define tus metas y controla cuánto te queda para conseguirlas.</p>
        </div>
        <span className="avatar">A</span>
      </header>

      <section className="panel savings-form-panel">
        <h3>{objetivoEditar ? 'Editar objetivo' : 'Crear nuevo objetivo'}</h3>
        <p className="savings-description">
          Establece cuánto quieres ahorrar y cuánto llevas conseguido.
        </p>

        <form className="savings-form" onSubmit={handleSubmit}>
          <div>
            <label>Nombre del objetivo</label>
            <input
              type="text"
              placeholder="Ej. Viaje a Italia"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
            />
          </div>

          <div>
            <label>Meta de ahorro (€)</label>
            <input
              type="number"
              min="0.01"
              step="0.01"
              placeholder="Ej. 1.000"
              value={meta}
              onChange={(e) => setMeta(e.target.value)}
              required
            />
          </div>

          <div>
            <label>Dinero ahorrado (€)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="Ej. 250"
              value={ahorrado}
              onChange={(e) => setAhorrado(e.target.value)}
              required
            />
          </div>

          <div className="savings-form-actions">
            <button type="submit">
              {objetivoEditar ? 'Guardar cambios' : 'Crear objetivo'}
            </button>

            {objetivoEditar && (
              <button
                type="button"
                className="cancel-button"
                onClick={limpiarFormulario}
              >
                Cancelar
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="savings-overview">
        <div className="savings-overview-card">
          <span>Objetivos creados</span>
          <strong>{objetivos.length}</strong>
        </div>

        <div className="savings-overview-card">
          <span>Total ahorrado</span>
          <strong className="income">
            {formatoEuro(
              objetivos.reduce((total, o) => total + Number(o.ahorrado), 0)
            )}
          </strong>
        </div>

        <div className="savings-overview-card">
          <span>Dinero que falta</span>
          <strong>
            {formatoEuro(
              objetivos.reduce(
                (total, o) =>
                  total + Math.max(Number(o.meta) - Number(o.ahorrado), 0),
                0
              )
            )}
          </strong>
        </div>
      </section>

      <section className="savings-list-section">
        <div className="panel-heading">
          <h3>Mis objetivos</h3>
          <span>{objetivos.length} objetivos</span>
        </div>

        {objetivos.length === 0 ? (
          <section className="panel">
            <p className="empty-message">
              Todavía no tienes objetivos de ahorro. ¡Crea el primero!
            </p>
          </section>
        ) : (
          <div className="savings-grid">
            {objetivos.map((objetivo) => {
              const porcentaje =
                Number(objetivo.meta) > 0
                  ? (Number(objetivo.ahorrado) / Number(objetivo.meta)) * 100
                  : 0;

              const completado = porcentaje >= 100;
              const restante = Math.max(
                Number(objetivo.meta) - Number(objetivo.ahorrado),
                0
              );

              return (
                <article className="panel savings-card" key={objetivo.id}>
                  <div className="savings-card-heading">
                    <div className="savings-card-icon">🎯</div>
                    {completado && (
                      <span className="savings-completed">¡Conseguido!</span>
                    )}
                  </div>

                  <h3>{objetivo.nombre}</h3>

                  <div className="savings-progress-info">
                    <strong>{formatoEuro(objetivo.ahorrado)}</strong>
                    <span>de {formatoEuro(objetivo.meta)}</span>
                  </div>

                  <div className="budget-progress">
                    <div
                      className="budget-progress-fill"
                      style={{ width: `${Math.min(porcentaje, 100)}%` }}
                    />
                  </div>

                  <div className="savings-percentage">
                    <strong>{Math.round(porcentaje)} %</strong>
                    <span>
                      {completado
                        ? 'Has alcanzado tu objetivo'
                        : `Te faltan ${formatoEuro(restante)}`}
                    </span>
                  </div>

                  <div className="savings-card-actions">
                    <button
                      className="edit-button"
                      onClick={() => empezarEdicion(objetivo)}
                    >
                      Editar
                    </button>

                    <button
                      className="delete-button"
                      onClick={() => {
                        if (
                          window.confirm(
                            '¿Seguro que quieres eliminar este objetivo?'
                          )
                        ) {
                          onEliminar(objetivo.id);

                          if (objetivoEditar?.id === objetivo.id) {
                            limpiarFormulario();
                          }
                        }
                      }}
                    >
                      Eliminar
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default Ahorro;

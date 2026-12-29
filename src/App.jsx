
import { useState, useEffect } from 'react';
import './App.css';
import Movimientos from './components/Movimientos';
import Presupuestos from './components/Presupuestos';
import Ahorro from './components/Ahorro';
import Estadisticas from './components/Estadisticas';

function App() {
  // MOVIMIENTOS GUARDADOS
  const [movimientos, setMovimientos] = useState(() => {
    try {
      const guardados = localStorage.getItem('mis-finanzas-movimientos');
      return guardados ? JSON.parse(guardados) : [];
    } catch {
      return [];
    }
  });

  // PRESUPUESTOS GUARDADOS
  const [presupuestos, setPresupuestos] = useState(() => {
    try {
      const guardados = localStorage.getItem('mis-finanzas-presupuestos');
      return guardados ? JSON.parse(guardados) : {};
    } catch {
      return {};
    }
  });

  // OBJETIVOS DE AHORRO GUARDADOS
  const [objetivos, setObjetivos] = useState(() => {
    try {
      const guardados = localStorage.getItem('mis-finanzas-objetivos');
      return guardados ? JSON.parse(guardados) : [];
    } catch {
      return [];
    }
  });

  const [movimientoEditar, setMovimientoEditar] = useState(null);
  const [seccion, setSeccion] = useState('resumen');

  // FILTROS
  const [busqueda, setBusqueda] = useState('');
  const [filtroTipo, setFiltroTipo] = useState('todos');
  const [filtroCategoria, setFiltroCategoria] = useState('todas');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');

  // GUARDAR DATOS AUTOMÁTICAMENTE
  useEffect(() => {
    localStorage.setItem(
      'mis-finanzas-movimientos',
      JSON.stringify(movimientos)
    );
  }, [movimientos]);

  useEffect(() => {
    localStorage.setItem(
      'mis-finanzas-presupuestos',
      JSON.stringify(presupuestos)
    );
  }, [presupuestos]);

  useEffect(() => {
    localStorage.setItem(
      'mis-finanzas-objetivos',
      JSON.stringify(objetivos)
    );
  }, [objetivos]);

  // AÑADIR MOVIMIENTO
  function agregarMovimiento(movimiento) {
    setMovimientos((anteriores) => [movimiento, ...anteriores]);
  }

  // GUARDAR EDICIÓN
  function guardarEdicion(movimientoActualizado) {
    setMovimientos((anteriores) =>
      anteriores.map((movimiento) =>
        movimiento.id === movimientoActualizado.id
          ? movimientoActualizado
          : movimiento
      )
    );

    setMovimientoEditar(null);
  }

  // ELIMINAR MOVIMIENTO
  function eliminarMovimiento(id) {
    const confirmar = window.confirm(
      '¿Seguro que quieres eliminar este movimiento?'
    );

    if (confirmar) {
      setMovimientos((anteriores) =>
        anteriores.filter((movimiento) => movimiento.id !== id)
      );

      if (movimientoEditar?.id === id) {
        setMovimientoEditar(null);
      }
    }
  }

  // ABRIR EDICIÓN SIN CAMBIAR DE SECCIÓN
  function editarMovimiento(movimiento) {
    setMovimientoEditar(movimiento);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // CAMBIAR PRESUPUESTO
  function cambiarPresupuesto(mes, categoria, cantidad) {
    setPresupuestos((anteriores) => ({
      ...anteriores,
      [mes]: {
        ...anteriores[mes],
        [categoria]: cantidad,
      },
    }));
  }

  // GUARDAR OBJETIVO DE AHORRO
  function guardarObjetivo(objetivo) {
    setObjetivos((anteriores) => {
      const existe = anteriores.some((o) => o.id === objetivo.id);

      if (existe) {
        return anteriores.map((o) =>
          o.id === objetivo.id ? objetivo : o
        );
      }

      return [...anteriores, objetivo];
    });
  }

  // ELIMINAR OBJETIVO
  function eliminarObjetivo(id) {
    setObjetivos((anteriores) =>
      anteriores.filter((objetivo) => objetivo.id !== id)
    );
  }

  // FECHA Y MES ACTUAL
  const fechaActual = new Date();

  const mesActual = [
    fechaActual.getFullYear(),
    String(fechaActual.getMonth() + 1).padStart(2, '0'),
  ].join('-');

  // MOVIMIENTOS DEL MES
  const movimientosMes = movimientos.filter(
    (movimiento) => movimiento.fecha?.startsWith(mesActual)
  );

  // INGRESOS
  const ingresos = movimientosMes
    .filter((movimiento) => movimiento.tipo === 'ingreso')
    .reduce(
      (total, movimiento) => total + Number(movimiento.cantidad),
      0
    );

  // GASTOS
  const gastos = movimientosMes
    .filter((movimiento) => movimiento.tipo === 'gasto')
    .reduce(
      (total, movimiento) => total + Number(movimiento.cantidad),
      0
    );

  // SALDO
  const saldo = ingresos - gastos;

  // FORMATO DE EUROS
  const formatoEuro = (cantidad) =>
    Number(cantidad).toLocaleString('es-ES', {
      style: 'currency',
      currency: 'EUR',
    });

  // ICONOS DE CATEGORÍAS
  const iconosCategorias = {
    Alimentación: '🛒',
    Transporte: '🚗',
    Vivienda: '🏠',
    Ocio: '🎮',
    Estudios: '📚',
    Salud: '💊',
    Otros: '📦',
  };

  // FILTRAR MOVIMIENTOS
  const movimientosFiltrados = movimientos.filter((movimiento) => {
    const texto = busqueda.toLowerCase();

    const coincideBusqueda =
      movimiento.concepto.toLowerCase().includes(texto) ||
      movimiento.categoria.toLowerCase().includes(texto);

    const coincideTipo =
      filtroTipo === 'todos' || movimiento.tipo === filtroTipo;

    const coincideCategoria =
      filtroCategoria === 'todas' ||
      movimiento.categoria === filtroCategoria;

    const coincideDesde =
      !fechaDesde || movimiento.fecha >= fechaDesde;

    const coincideHasta =
      !fechaHasta || movimiento.fecha <= fechaHasta;

    return (
      coincideBusqueda &&
      coincideTipo &&
      coincideCategoria &&
      coincideDesde &&
      coincideHasta
    );
  });

  // LIMPIAR FILTROS
  function limpiarFiltros() {
    setBusqueda('');
    setFiltroTipo('todos');
    setFiltroCategoria('todas');
    setFechaDesde('');
    setFechaHasta('');
  }

  // MOSTRAR MOVIMIENTO
  function mostrarMovimiento(movimiento) {
    return (
      <div className="movement" key={movimiento.id}>
        <div className="movement-info">
          <div className="category-icon">
            {iconosCategorias[movimiento.categoria] || '📦'}
          </div>

          <div className="movement-details">
            <strong>{movimiento.categoria}</strong>
            <span>{movimiento.concepto}</span>
            <small>{movimiento.fecha}</small>
          </div>
        </div>

        <div className="movement-actions">
          <strong
            className={
              movimiento.tipo === 'ingreso' ? 'income' : 'expense'
            }
          >
            {movimiento.tipo === 'ingreso' ? '+' : '-'}
            {formatoEuro(movimiento.cantidad)}
          </strong>

          <button
            type="button"
            className="edit-button"
            onClick={() => editarMovimiento(movimiento)}
          >
            Editar
          </button>

          <button
            type="button"
            className="delete-button"
            onClick={() => eliminarMovimiento(movimiento.id)}
          >
            Eliminar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      {/* MENÚ LATERAL */}
      <aside className="sidebar">
        <div className="logo">
          <span className="logo-icon">€</span>
          <h2>Mis Finanzas</h2>
        </div>

        <p className="menu-label">MENÚ PRINCIPAL</p>

        <nav>
          <a
            className={seccion === 'resumen' ? 'active' : ''}
            onClick={() => {
              setSeccion('resumen');
              setMovimientoEditar(null);
            }}
          >
            <span>▦</span> Resumen
          </a>

          <a
            className={seccion === 'movimientos' ? 'active' : ''}
            onClick={() => {
              setSeccion('movimientos');
              setMovimientoEditar(null);
            }}
          >
            <span>⇄</span> Movimientos
          </a>

          <a
            className={seccion === 'presupuestos' ? 'active' : ''}
            onClick={() => {
              setSeccion('presupuestos');
              setMovimientoEditar(null);
            }}
          >
            <span>▤</span> Presupuestos
          </a>

          <a
            className={seccion === 'ahorro' ? 'active' : ''}
            onClick={() => {
              setSeccion('ahorro');
              setMovimientoEditar(null);
            }}
          >
            <span>◎</span> Objetivos de ahorro
          </a>

          <a
            className={seccion === 'estadisticas' ? 'active' : ''}
            onClick={() => {
              setSeccion('estadisticas');
              setMovimientoEditar(null);
            }}
          >
            <span>▥</span> Estadísticas
          </a>
        </nav>

        <div className="sidebar-footer">
          <span>Tu dinero, bajo control.</span>
        </div>
      </aside>

      {/* CONTENIDO PRINCIPAL */}
      <main className="main-content">
        {/* RESUMEN */}
        {seccion === 'resumen' && (
          <>
            <header className="topbar">
              <div>
                <h1>Resumen</h1>
                <p>Este es el estado de tus finanzas este mes.</p>
              </div>

              <span className="avatar">A</span>
            </header>

            <section className="balance-card">
              <span>Saldo del mes</span>
              <h2>{formatoEuro(saldo)}</h2>
              <p>Ingresos menos gastos registrados este mes.</p>
            </section>

            <section className="stats">
              <div className="stat-card">
                <span>Ingresos del mes</span>
                <strong className="income">
                  {formatoEuro(ingresos)}
                </strong>
              </div>

              <div className="stat-card">
                <span>Gastos del mes</span>
                <strong className="expense">
                  {formatoEuro(gastos)}
                </strong>
              </div>

              <div className="stat-card">
                <span>Ahorro del mes</span>
                <strong>{formatoEuro(saldo)}</strong>
              </div>
            </section>

            <div className="content-grid">
              <Movimientos
                onAgregar={agregarMovimiento}
                movimientoEditar={movimientoEditar}
                onGuardarEdicion={guardarEdicion}
                onCancelarEdicion={() => setMovimientoEditar(null)}
              />

              <section className="panel">
                <div className="panel-heading">
                  <h3>Últimos movimientos</h3>

                  <button
                    className="text-button"
                    onClick={() => {
                      setSeccion('movimientos');
                      setMovimientoEditar(null);
                    }}
                  >
                    Ver todos
                  </button>
                </div>

                {movimientos.length === 0 ? (
                  <p className="empty-message">
                    Todavía no tienes movimientos registrados.
                  </p>
                ) : (
                  <div className="movement-list">
                    {movimientos.slice(0, 10).map(mostrarMovimiento)}
                  </div>
                )}
              </section>
            </div>
          </>
        )}

        {/* MOVIMIENTOS */}
        {seccion === 'movimientos' && (
          <>
            <header className="topbar">
              <div>
                <h1>Movimientos</h1>
                <p>Consulta y organiza todos tus ingresos y gastos.</p>
              </div>

              <span className="avatar">A</span>
            </header>

            {/* FORMULARIO DE ALTA Y EDICIÓN */}
            <Movimientos
              onAgregar={agregarMovimiento}
              movimientoEditar={movimientoEditar}
              onGuardarEdicion={guardarEdicion}
              onCancelarEdicion={() => setMovimientoEditar(null)}
            />

            <section className="movement-summary">
              <div className="movement-summary-card">
                <div className="summary-card-top">
                  <span className="summary-card-icon">⇄</span>
                  <span className="summary-card-label">
                    Movimientos registrados
                  </span>
                </div>

                <strong>{movimientosFiltrados.length}</strong>
                <small>Resultados de tu búsqueda</small>
              </div>

              <div className="movement-summary-card">
                <div className="summary-card-top">
                  <span className="summary-card-icon income-bg">↗</span>
                  <span className="summary-card-label">
                    Ingresos del mes
                  </span>
                </div>

                <strong className="income">
                  {formatoEuro(ingresos)}
                </strong>
                <small>Dinero que has recibido</small>
              </div>

              <div className="movement-summary-card">
                <div className="summary-card-top">
                  <span className="summary-card-icon expense-bg">↘</span>
                  <span className="summary-card-label">
                    Gastos del mes
                  </span>
                </div>

                <strong className="expense">
                  {formatoEuro(gastos)}
                </strong>
                <small>Dinero que has gastado</small>
              </div>
            </section>

            <section className="panel filters-panel">
              <div className="panel-heading">
                <h3>Buscar y filtrar</h3>

                <button
                  className="text-button"
                  onClick={limpiarFiltros}
                >
                  Limpiar filtros
                </button>
              </div>

              <div className="filters-grid">
                <div>
                  <label>Buscar movimiento</label>
                  <input
                    type="text"
                    placeholder="Ej. Mercadona, gasolina..."
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                  />
                </div>

                <div>
                  <label>Tipo</label>
                  <select
                    value={filtroTipo}
                    onChange={(e) => setFiltroTipo(e.target.value)}
                  >
                    <option value="todos">Todos</option>
                    <option value="ingreso">Ingresos</option>
                    <option value="gasto">Gastos</option>
                  </select>
                </div>

                <div>
                  <label>Categoría</label>
                  <select
                    value={filtroCategoria}
                    onChange={(e) => setFiltroCategoria(e.target.value)}
                  >
                    <option value="todas">Todas las categorías</option>

                    {Object.keys(iconosCategorias).map((categoria) => (
                      <option key={categoria} value={categoria}>
                        {categoria}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label>Desde</label>
                  <input
                    type="date"
                    value={fechaDesde}
                    onChange={(e) => setFechaDesde(e.target.value)}
                  />
                </div>

                <div>
                  <label>Hasta</label>
                  <input
                    type="date"
                    value={fechaHasta}
                    onChange={(e) => setFechaHasta(e.target.value)}
                  />
                </div>
              </div>
            </section>

            <section className="panel">
              <div className="panel-heading">
                <h3>Historial completo</h3>
                <span>{movimientosFiltrados.length} resultados</span>
              </div>

              {movimientosFiltrados.length === 0 ? (
                <p className="empty-message">
                  No hay movimientos que coincidan con los filtros.
                </p>
              ) : (
                <div className="movement-list">
                  {movimientosFiltrados.map(mostrarMovimiento)}
                </div>
              )}
            </section>
          </>
        )}

        {/* PRESUPUESTOS */}
        {seccion === 'presupuestos' && (
          <Presupuestos
            movimientos={movimientos}
            presupuestos={presupuestos}
            onCambiarPresupuesto={cambiarPresupuesto}
          />
        )}

        {/* OBJETIVOS DE AHORRO */}
        {seccion === 'ahorro' && (
          <Ahorro
            objetivos={objetivos}
            onGuardar={guardarObjetivo}
            onEliminar={eliminarObjetivo}
          />
        )}

        {/* ESTADÍSTICAS */}
        {seccion === 'estadisticas' && (
          <Estadisticas movimientos={movimientos} />
        )}
      </main>
    </div>
  );
}

export default App;

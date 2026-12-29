
import { useState, useEffect } from 'react';
import './App.css';

import Movimientos from './components/Movimientos';
import Presupuestos from './components/Presupuestos';
import Ahorro from './components/Ahorro';
import Estadisticas from './components/Estadisticas';
import Recurrents from './components/Recurrents';
import Calendario from './components/Calendario';
import Categorias from './components/Categorias';
import Cuentas from './components/Cuentas';

const categoriasIniciales = [
  { id: 'alimentacion', nombre: 'Alimentación', icono: '🛒', subcategorias: [] },
  { id: 'transporte', nombre: 'Transporte', icono: '🚗', subcategorias: [] },
  { id: 'vivienda', nombre: 'Vivienda', icono: '🏠', subcategorias: [] },
  { id: 'ocio', nombre: 'Ocio', icono: '🎮', subcategorias: [] },
  { id: 'estudios', nombre: 'Estudios', icono: '📚', subcategorias: [] },
  { id: 'salud', nombre: 'Salud', icono: '💊', subcategorias: [] },
  { id: 'otros', nombre: 'Otros', icono: '📦', subcategorias: [] },
];

const cuentaPrincipalInicial = {
  id: 'cuenta-principal',
  nombre: 'Cuenta principal',
  tipo: 'Banco',
  saldoInicial: 0,
  icono: '🏦',
};

function leerLocalStorage(clave, valorInicial) {
  try {
    const guardado = localStorage.getItem(clave);
    return guardado ? JSON.parse(guardado) : valorInicial;
  } catch {
    return valorInicial;
  }
}

function App() {
  const [movimientos, setMovimientos] = useState(() =>
    leerLocalStorage('mis-finanzas-movimientos', [])
  );

  const [presupuestos, setPresupuestos] = useState(() =>
    leerLocalStorage('mis-finanzas-presupuestos', {})
  );

  const [objetivos, setObjetivos] = useState(() =>
    leerLocalStorage('mis-finanzas-objetivos', [])
  );

  const [recurrentes, setRecurrentes] = useState(() =>
    leerLocalStorage('mis-finanzas-recurrentes', [])
  );

  const [categorias, setCategorias] = useState(() =>
    leerLocalStorage('mis-finanzas-categorias', categoriasIniciales)
  );

  const [cuentas, setCuentas] = useState(() => {
    const guardadas = leerLocalStorage('mis-finanzas-cuentas', null);

    return Array.isArray(guardadas) && guardadas.length > 0
      ? guardadas
      : [cuentaPrincipalInicial];
  });

  const [seccion, setSeccion] = useState('resumen');
  const [movimientoEditar, setMovimientoEditar] = useState(null);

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

  useEffect(() => {
    localStorage.setItem(
      'mis-finanzas-recurrentes',
      JSON.stringify(recurrentes)
    );
  }, [recurrentes]);

  useEffect(() => {
    localStorage.setItem(
      'mis-finanzas-categorias',
      JSON.stringify(categorias)
    );
  }, [categorias]);

  useEffect(() => {
    localStorage.setItem(
      'mis-finanzas-cuentas',
      JSON.stringify(cuentas)
    );
  }, [cuentas]);

  // ASIGNAR UNA CUENTA PREDETERMINADA A LOS REGISTROS ANTIGUOS
  useEffect(() => {
    setMovimientos((anteriores) =>
      anteriores.map((movimiento) =>
        movimiento.cuentaId
          ? movimiento
          : {
              ...movimiento,
              cuentaId: 'cuenta-principal',
            }
      )
    );

    setRecurrentes((anteriores) =>
      anteriores.map((recurrente) =>
        recurrente.cuentaId
          ? recurrente
          : {
              ...recurrente,
              cuentaId: 'cuenta-principal',
            }
      )
    );
  }, []);

  // PROCESAR MOVIMIENTOS RECURRENTES VENCIDOS
  useEffect(() => {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    const nuevos = [];

    const actualizados = recurrentes.map((r) => {
      if (r.pausada || r.activa === false || !r.proximaFecha) {
        return r;
      }

      const fecha = new Date(`${r.proximaFecha}T00:00:00`);
      let limite = 0;

      while (fecha <= hoy && limite < 500) {
        const fechaTexto = [
          fecha.getFullYear(),
          String(fecha.getMonth() + 1).padStart(2, '0'),
          String(fecha.getDate()).padStart(2, '0'),
        ].join('-');

        const id = `recurrente-${r.id}-${fechaTexto}`;

        if (
          !movimientos.some((m) => m.id === id) &&
          !nuevos.some((m) => m.id === id)
        ) {
          nuevos.push({
            id,
            tipo: r.tipo,
            concepto: r.concepto,
            categoria: r.categoria,
            subcategoria: r.subcategoria || '',
            cantidad: Number(r.cantidad),
            fecha: fechaTexto,
            recurrente: true,
            cuentaId: r.cuentaId || 'cuenta-principal',
          });
        }

        if (r.frecuencia === 'semanal') {
          fecha.setDate(fecha.getDate() + 7);
        } else if (r.frecuencia === 'anual') {
          fecha.setFullYear(fecha.getFullYear() + 1);
        } else {
          const dia = fecha.getDate();
          fecha.setDate(1);
          fecha.setMonth(fecha.getMonth() + 1);

          const ultimo = new Date(
            fecha.getFullYear(),
            fecha.getMonth() + 1,
            0
          ).getDate();

          fecha.setDate(Math.min(dia, ultimo));
        }

        limite++;
      }

      const proximaFecha = [
        fecha.getFullYear(),
        String(fecha.getMonth() + 1).padStart(2, '0'),
        String(fecha.getDate()).padStart(2, '0'),
      ].join('-');

      return { ...r, proximaFecha };
    });

    if (nuevos.length) {
      setMovimientos((anteriores) => [...nuevos, ...anteriores]);
    }

    if (JSON.stringify(actualizados) !== JSON.stringify(recurrentes)) {
      setRecurrentes(actualizados);
    }

    // Se ejecuta una sola vez al iniciar la aplicación.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // MOVIMIENTOS
  function agregarMovimiento(m) {
    setMovimientos((a) => [m, ...a]);
  }

  function guardarEdicion(m) {
    setMovimientos((a) =>
      a.map((x) => (x.id === m.id ? m : x))
    );

    setMovimientoEditar(null);
  }

  function eliminarMovimiento(id) {
    if (window.confirm('¿Seguro que quieres eliminar este movimiento?')) {
      setMovimientos((a) => a.filter((m) => m.id !== id));

      if (movimientoEditar?.id === id) {
        setMovimientoEditar(null);
      }
    }
  }

  function editarMovimiento(m) {
    setMovimientoEditar(m);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // PRESUPUESTOS
  function cambiarPresupuesto(mes, categoria, cantidad) {
    setPresupuestos((a) => ({
      ...a,
      [mes]: {
        ...a[mes],
        [categoria]: cantidad,
      },
    }));
  }

  // OBJETIVOS DE AHORRO
  function guardarObjetivo(o) {
    setObjetivos((a) =>
      a.some((x) => x.id === o.id)
        ? a.map((x) => (x.id === o.id ? o : x))
        : [...a, o]
    );
  }

  function eliminarObjetivo(id) {
    setObjetivos((a) => a.filter((o) => o.id !== id));
  }

  // MOVIMIENTOS RECURRENTES
  function guardarRecurrente(r) {
    setRecurrentes((a) =>
      a.some((x) => x.id === r.id)
        ? a.map((x) => (x.id === r.id ? r : x))
        : [...a, r]
    );
  }

  function eliminarRecurrente(id) {
    if (
      window.confirm(
        '¿Seguro que quieres eliminar este movimiento recurrente?'
      )
    ) {
      setRecurrentes((a) => a.filter((r) => r.id !== id));
    }
  }

  function pausarRecurrente(id) {
    setRecurrentes((a) =>
      a.map((r) =>
        r.id === id
          ? {
              ...r,
              pausada: !r.pausada,
              activa: r.pausada,
            }
          : r
      )
    );
  }

  // CATEGORÍAS
  function guardarCategoria(categoria) {
    setCategorias((a) =>
      a.some((x) => x.id === categoria.id)
        ? a.map((x) => (x.id === categoria.id ? categoria : x))
        : [...a, categoria]
    );
  }

  function eliminarCategoria(id) {
    const categoria = categorias.find((c) => c.id === id);

    const usada =
      movimientos.some((m) => m.categoria === categoria?.nombre) ||
      recurrentes.some((r) => r.categoria === categoria?.nombre);

    if (usada) {
      window.alert(
        'No puedes eliminar esta categoría porque está utilizada en movimientos o recurrentes.'
      );
      return;
    }

    if (window.confirm('¿Seguro que quieres eliminar esta categoría?')) {
      setCategorias((a) => a.filter((c) => c.id !== id));
    }
  }

  // CUENTAS FINANCIERAS
  function guardarCuenta(cuenta) {
    setCuentas((anteriores) =>
      anteriores.some((c) => c.id === cuenta.id)
        ? anteriores.map((c) => (c.id === cuenta.id ? cuenta : c))
        : [...anteriores, cuenta]
    );
  }

  function eliminarCuenta(id) {
    const tieneMovimientos = movimientos.some(
      (m) => m.cuentaId === id
    );

    const tieneRecurrentes = recurrentes.some(
      (r) => r.cuentaId === id
    );

    if (tieneMovimientos || tieneRecurrentes) {
      window.alert(
        'No puedes eliminar esta cuenta porque tiene movimientos o recurrencias asociados.'
      );
      return;
    }

    if (cuentas.length <= 1) {
      window.alert('Debes conservar al menos una cuenta.');
      return;
    }

    setCuentas((anteriores) =>
      anteriores.filter((cuenta) => cuenta.id !== id)
    );
  }

  // FECHA Y MES ACTUAL
  const fechaActual = new Date();

  const mesActual = [
    fechaActual.getFullYear(),
    String(fechaActual.getMonth() + 1).padStart(2, '0'),
  ].join('-');

  const movimientosMes = movimientos.filter((m) =>
    m.fecha?.startsWith(mesActual)
  );

  const ingresos = movimientosMes
    .filter((m) => m.tipo === 'ingreso')
    .reduce((t, m) => t + Number(m.cantidad), 0);

  const gastos = movimientosMes
    .filter((m) => m.tipo === 'gasto')
    .reduce((t, m) => t + Number(m.cantidad), 0);

  const saldo = ingresos - gastos;

  const formatoEuro = (n) =>
    Number(n).toLocaleString('es-ES', {
      style: 'currency',
      currency: 'EUR',
    });

  const iconosCategorias = Object.fromEntries(
    categorias.map((c) => [c.nombre, c.icono])
  );

  // FILTRAR MOVIMIENTOS
  const movimientosFiltrados = movimientos.filter((m) => {
    const texto = busqueda.toLowerCase();

    const coincideBusqueda =
      (m.concepto || '').toLowerCase().includes(texto) ||
      (m.categoria || '').toLowerCase().includes(texto) ||
      (m.subcategoria || '').toLowerCase().includes(texto);

    return (
      coincideBusqueda &&
      (filtroTipo === 'todos' || m.tipo === filtroTipo) &&
      (filtroCategoria === 'todas' || m.categoria === filtroCategoria) &&
      (!fechaDesde || m.fecha >= fechaDesde) &&
      (!fechaHasta || m.fecha <= fechaHasta)
    );
  });

  function limpiarFiltros() {
    setBusqueda('');
    setFiltroTipo('todos');
    setFiltroCategoria('todas');
    setFechaDesde('');
    setFechaHasta('');
  }

  // MOSTRAR MOVIMIENTO
  function mostrarMovimiento(m) {
    return (
      <div className="movement" key={m.id}>
        <div className="movement-info">
          <div className="category-icon">
            {iconosCategorias[m.categoria] || '📦'}
          </div>

          <div className="movement-details">
            <strong>{m.categoria}</strong>
            <span>{m.concepto}</span>

            {m.subcategoria && <small>{m.subcategoria}</small>}

            <small>
              {cuentas.find((c) => c.id === m.cuentaId)?.nombre ||
                'Cuenta principal'}
            </small>

            <small>{m.fecha}</small>
          </div>
        </div>

        <div className="movement-actions">
          <strong className={m.tipo === 'ingreso' ? 'income' : 'expense'}>
            {m.tipo === 'ingreso' ? '+' : '-'}
            {formatoEuro(m.cantidad)}
          </strong>

          <button
            type="button"
            className="edit-button"
            onClick={() => editarMovimiento(m)}
          >
            Editar
          </button>

          <button
            type="button"
            className="delete-button"
            onClick={() => eliminarMovimiento(m.id)}
          >
            Eliminar
          </button>
        </div>
      </div>
    );
  }

  function irA(nombre) {
    setSeccion(nombre);
    setMovimientoEditar(null);
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="logo">
          <span className="logo-icon">€</span>
          <h2>Mis Finanzas</h2>
        </div>

        <p className="menu-label">MENÚ PRINCIPAL</p>

        <nav>
          <a
            className={seccion === 'resumen' ? 'active' : ''}
            onClick={() => irA('resumen')}
          >
            <span>▦</span> Resumen
          </a>

          <a
            className={seccion === 'movimientos' ? 'active' : ''}
            onClick={() => irA('movimientos')}
          >
            <span>⇄</span> Movimientos
          </a>

          <a
            className={seccion === 'cuentas' ? 'active' : ''}
            onClick={() => irA('cuentas')}
          >
            <span>▣</span> Cuentas
          </a>

          <a
            className={seccion === 'presupuestos' ? 'active' : ''}
            onClick={() => irA('presupuestos')}
          >
            <span>▤</span> Presupuestos
          </a>

          <a
            className={seccion === 'ahorro' ? 'active' : ''}
            onClick={() => irA('ahorro')}
          >
            <span>◎</span> Objetivos de ahorro
          </a>

          <a
            className={seccion === 'estadisticas' ? 'active' : ''}
            onClick={() => irA('estadisticas')}
          >
            <span>▥</span> Estadísticas
          </a>

          <a
            className={seccion === 'recurrentes' ? 'active' : ''}
            onClick={() => irA('recurrentes')}
          >
            <span>↻</span> Recurrentes
          </a>

          <a
            className={seccion === 'calendario' ? 'active' : ''}
            onClick={() => irA('calendario')}
          >
            <span>▦</span> Calendario
          </a>

          <a
            className={seccion === 'categorias' ? 'active' : ''}
            onClick={() => irA('categorias')}
          >
            <span>▧</span> Categorías
          </a>
        </nav>

        <div className="sidebar-footer">
          <span>Tu dinero, bajo control.</span>
        </div>
      </aside>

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
                <strong className="income">{formatoEuro(ingresos)}</strong>
              </div>

              <div className="stat-card">
                <span>Gastos del mes</span>
                <strong className="expense">{formatoEuro(gastos)}</strong>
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
                categorias={categorias}
                cuentas={cuentas}
              />

              <section className="panel">
                <div className="panel-heading">
                  <h3>Últimos movimientos</h3>

                  <button
                    className="text-button"
                    onClick={() => irA('movimientos')}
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

            <Movimientos
              onAgregar={agregarMovimiento}
              movimientoEditar={movimientoEditar}
              onGuardarEdicion={guardarEdicion}
              onCancelarEdicion={() => setMovimientoEditar(null)}
              categorias={categorias}
              cuentas={cuentas}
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

                <strong className="income">{formatoEuro(ingresos)}</strong>
                <small>Dinero que has recibido</small>
              </div>

              <div className="movement-summary-card">
                <div className="summary-card-top">
                  <span className="summary-card-icon expense-bg">↘</span>
                  <span className="summary-card-label">
                    Gastos del mes
                  </span>
                </div>

                <strong className="expense">{formatoEuro(gastos)}</strong>
                <small>Dinero que has gastado</small>
              </div>
            </section>

            <section className="panel filters-panel">
              <div className="panel-heading">
                <h3>Buscar y filtrar</h3>

                <button className="text-button" onClick={limpiarFiltros}>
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

                    {categorias.map((c) => (
                      <option key={c.id} value={c.nombre}>
                        {c.nombre}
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

        {/* CUENTAS FINANCIERAS */}
        {seccion === 'cuentas' && (
          <Cuentas
            cuentas={cuentas}
            movimientos={movimientos}
            onGuardar={guardarCuenta}
            onEliminar={eliminarCuenta}
          />
        )}

        {/* PRESUPUESTOS */}
        {seccion === 'presupuestos' && (
          <Presupuestos
            movimientos={movimientos}
            presupuestos={presupuestos}
            onCambiarPresupuesto={cambiarPresupuesto}
            categorias={categorias}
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
          <Estadisticas
            movimientos={movimientos}
            categorias={categorias}
          />
        )}

        {/* RECURRENTES */}
        {seccion === 'recurrentes' && (
          <Recurrents
            recurrentes={recurrentes}
            onGuardar={guardarRecurrente}
            onEliminar={eliminarRecurrente}
            onAlternar={pausarRecurrente}
            categorias={categorias}
            cuentas={cuentas}
          />
        )}

        {/* CALENDARIO */}
        {seccion === 'calendario' && (
          <Calendario
            movimientos={movimientos}
            recurrentes={recurrentes}
          />
        )}

        {/* CATEGORÍAS */}
        {seccion === 'categorias' && (
          <Categorias
            categorias={categorias}
            onGuardar={guardarCategoria}
            onEliminar={eliminarCategoria}
          />
        )}
      </main>
    </div>
  );
}

export default App;

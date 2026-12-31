
import { useState, useEffect, useRef } from 'react';
import './App.css';

import Movimientos from './components/Movimientos';
import Presupuestos from './components/Presupuestos';
import Ahorro from './components/Ahorro';
import Estadisticas from './components/Estadisticas';
import Recurrents from './components/Recurrents';
import Calendario from './components/Calendario';
import Categorias from './components/Categorias';
import Cuentas from './components/Cuentas';
import Tutorial from './components/Tutorial';

import { supabase } from './lib/supabase';

import {
  cargarDatosUsuario,
  guardarMovimientoDB,
  eliminarMovimientoDB,
  guardarPresupuestoDB,
  guardarObjetivoDB,
  eliminarObjetivoDB,
  guardarRecurrenteDB,
  eliminarRecurrenteDB,
  guardarCategoriaDB,
  eliminarCategoriaDB,
  guardarCuentaDB,
  eliminarCuentaDB,
} from './lib/finanzasSupabase';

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

function App() {
  const [movimientos, setMovimientos] = useState([]);
  const [presupuestos, setPresupuestos] = useState({});
  const [objetivos, setObjetivos] = useState([]);
  const [recurrentes, setRecurrentes] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [cuentas, setCuentas] = useState([]);

  const [userId, setUserId] = useState(null);
  const [datosCargados, setDatosCargados] = useState(false);
  const [errorCarga, setErrorCarga] = useState('');
  const [mostrarTutorial, setMostrarTutorial] = useState(false);

  const procesadosRef = useRef(false);

  const [seccion, setSeccion] = useState('resumen');
  const [movimientoEditar, setMovimientoEditar] = useState(null);

  const [busqueda, setBusqueda] = useState('');
  const [filtroTipo, setFiltroTipo] = useState('todos');
  const [filtroCategoria, setFiltroCategoria] = useState('todas');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');

  // CARGAR LOS DATOS DEL USUARIO DESDE SUPABASE
  useEffect(() => {
    let activo = true;

    async function cargar() {
      try {
        const { data: { user }, error } = await supabase.auth.getUser();

        if (error) throw error;
        if (!user) throw new Error('No hay una sesión activa.');

        const datos = await cargarDatosUsuario(user.id, {
          cuentaPrincipalInicial,
          categoriasIniciales,
        });

        if (!activo) return;

        setUserId(user.id);

        // Mostrar el tutorial solamente a cuentas nuevas pendientes.
        setMostrarTutorial(
          user.user_metadata?.tutorial_pendiente === true &&
          user.user_metadata?.tutorial_completado !== true
        );

        setMovimientos(datos.movimientos || []);
        setPresupuestos(datos.presupuestos || {});
        setObjetivos(datos.objetivos || []);
        setRecurrentes(datos.recurrentes || []);
        setCategorias(datos.categorias || []);
        setCuentas(datos.cuentas || []);
        setDatosCargados(true);
      } catch (error) {
        console.error('Error cargando los datos:', error);
        if (activo) {
          setErrorCarga(
            'No se han podido cargar tus datos. Comprueba tu conexión e inténtalo de nuevo.'
          );
        }
      }
    }

    cargar();

    return () => {
      activo = false;
    };
  }, []);

  // PROCESAR RECURRENTES VENCIDOS Y GUARDARLOS EN SUPABASE
  useEffect(() => {
    if (!datosCargados || !userId || procesadosRef.current) return;

    procesadosRef.current = true;

    async function procesarRecurrentes() {
      try {
        const hoy = new Date();
        hoy.setHours(0, 0, 0, 0);

        let movimientosActuales = [...movimientos];
        let recurrentesActuales = [...recurrentes];
        let cambiosMovimientos = false;
        let cambiosRecurrentes = false;

        for (const r of recurrentesActuales) {
          if (r.pausada || r.activa === false || !r.proximaFecha) {
            continue;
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

            const existe = movimientosActuales.some(
              (m) => String(m.id) === String(id)
            );

            if (!existe) {
              const nuevo = {
                id,
                tipo: r.tipo,
                concepto: r.concepto,
                categoria: r.categoria,
                subcategoria: r.subcategoria || '',
                cantidad: Number(r.cantidad),
                fecha: fechaTexto,
                recurrente: true,
                cuentaId: r.cuentaId || 'cuenta-principal',
              };

              await guardarMovimientoDB(userId, nuevo);
              movimientosActuales = [nuevo, ...movimientosActuales];
              cambiosMovimientos = true;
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

          if (proximaFecha !== r.proximaFecha) {
            const actualizado = { ...r, proximaFecha };

            await guardarRecurrenteDB(userId, actualizado);

            recurrentesActuales = recurrentesActuales.map((item) =>
              item.id === r.id ? actualizado : item
            );

            cambiosRecurrentes = true;
          }
        }

        if (cambiosMovimientos) setMovimientos(movimientosActuales);
        if (cambiosRecurrentes) setRecurrentes(recurrentesActuales);
      } catch (error) {
        console.error('Error procesando recurrentes:', error);
        window.alert(
          'No se han podido actualizar algunos movimientos recurrentes. Vuelve a intentarlo más tarde.'
        );
      }
    }

    procesarRecurrentes();
  }, [datosCargados, userId]);

  // MOSTRAR ERRORES DE GUARDADO
  function mostrarError(error) {
    console.error('Error guardando datos:', error);
    window.alert(
      'No se ha podido guardar el cambio en la nube. Comprueba tu conexión e inténtalo de nuevo.'
    );
  }

  // MOVIMIENTOS
  async function agregarMovimiento(m) {
    try {
      const movimiento = {
        ...m,
        cuentaId: m.cuentaId || 'cuenta-principal',
      };

      await guardarMovimientoDB(userId, movimiento);
      setMovimientos((a) => [movimiento, ...a]);
    } catch (error) {
      mostrarError(error);
    }
  }

  async function guardarEdicion(m) {
    try {
      await guardarMovimientoDB(userId, m);
      setMovimientos((a) =>
        a.map((x) => (String(x.id) === String(m.id) ? m : x))
      );
      setMovimientoEditar(null);
    } catch (error) {
      mostrarError(error);
    }
  }

  async function eliminarMovimiento(id) {
    if (!window.confirm('¿Seguro que quieres eliminar este movimiento?')) return;

    try {
      await eliminarMovimientoDB(userId, id);
      setMovimientos((a) => a.filter((m) => String(m.id) !== String(id)));

      if (String(movimientoEditar?.id) === String(id)) {
        setMovimientoEditar(null);
      }
    } catch (error) {
      mostrarError(error);
    }
  }

  function editarMovimiento(m) {
    setMovimientoEditar(m);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // PRESUPUESTOS
  async function cambiarPresupuesto(mes, categoria, cantidad) {
    try {
      await guardarPresupuestoDB(userId, mes, categoria, cantidad);

      setPresupuestos((a) => ({
        ...a,
        [mes]: {
          ...a[mes],
          [categoria]: cantidad,
        },
      }));
    } catch (error) {
      mostrarError(error);
    }
  }

  // OBJETIVOS DE AHORRO
  async function guardarObjetivo(o) {
    try {
      await guardarObjetivoDB(userId, o);

      setObjetivos((a) =>
        a.some((x) => String(x.id) === String(o.id))
          ? a.map((x) => (String(x.id) === String(o.id) ? o : x))
          : [...a, o]
      );
    } catch (error) {
      mostrarError(error);
    }
  }

  async function eliminarObjetivo(id) {
    try {
      await eliminarObjetivoDB(userId, id);
      setObjetivos((a) => a.filter((o) => String(o.id) !== String(id)));
    } catch (error) {
      mostrarError(error);
    }
  }

  // MOVIMIENTOS RECURRENTES
  async function guardarRecurrente(r) {
    try {
      const recurrente = {
        ...r,
        cuentaId: r.cuentaId || 'cuenta-principal',
      };

      await guardarRecurrenteDB(userId, recurrente);

      setRecurrentes((a) =>
        a.some((x) => String(x.id) === String(r.id))
          ? a.map((x) => (String(x.id) === String(r.id) ? recurrente : x))
          : [...a, recurrente]
      );
    } catch (error) {
      mostrarError(error);
    }
  }

  async function eliminarRecurrente(id) {
    if (
      !window.confirm(
        '¿Seguro que quieres eliminar este movimiento recurrente?'
      )
    ) return;

    try {
      await eliminarRecurrenteDB(userId, id);
      setRecurrentes((a) => a.filter((r) => String(r.id) !== String(id)));
    } catch (error) {
      mostrarError(error);
    }
  }

  async function pausarRecurrente(id) {
    const actual = recurrentes.find((r) => String(r.id) === String(id));
    if (!actual) return;

    const actualizado = {
      ...actual,
      pausada: !actual.pausada,
      activa: Boolean(actual.pausada),
    };

    try {
      await guardarRecurrenteDB(userId, actualizado);
      setRecurrentes((a) =>
        a.map((r) => String(r.id) === String(id) ? actualizado : r)
      );
    } catch (error) {
      mostrarError(error);
    }
  }

  // CATEGORÍAS
  async function guardarCategoria(categoria) {
    try {
      await guardarCategoriaDB(userId, categoria);

      setCategorias((a) =>
        a.some((x) => String(x.id) === String(categoria.id))
          ? a.map((x) => String(x.id) === String(categoria.id) ? categoria : x)
          : [...a, categoria]
      );
    } catch (error) {
      mostrarError(error);
    }
  }

  async function eliminarCategoria(id) {
    const categoria = categorias.find((c) => String(c.id) === String(id));

    const usada =
      movimientos.some((m) => m.categoria === categoria?.nombre) ||
      recurrentes.some((r) => r.categoria === categoria?.nombre);

    if (usada) {
      window.alert(
        'No puedes eliminar esta categoría porque está utilizada en movimientos o recurrentes.'
      );
      return;
    }

    if (!window.confirm('¿Seguro que quieres eliminar esta categoría?')) return;

    try {
      await eliminarCategoriaDB(userId, id);
      setCategorias((a) => a.filter((c) => c.id !== id));
    } catch (error) {
      mostrarError(error);
    }
  }

  // CUENTAS FINANCIERAS
  async function guardarCuenta(cuenta) {
    try {
      await guardarCuentaDB(userId, cuenta);

      setCuentas((a) =>
        a.some((c) => String(c.id) === String(cuenta.id))
          ? a.map((c) => String(c.id) === String(cuenta.id) ? cuenta : c)
          : [...a, cuenta]
      );
    } catch (error) {
      mostrarError(error);
    }
  }

  async function eliminarCuenta(id) {
    const tieneMovimientos = movimientos.some(
      (m) => String(m.cuentaId) === String(id)
    );

    const tieneRecurrentes = recurrentes.some(
      (r) => String(r.cuentaId) === String(id)
    );

    if (tieneMovimientos || tieneRecurrentes) {
      window.alert(
        'No puedes eliminar esta cuenta porque tiene movimientos o recurrentes asociados.'
      );
      return;
    }

    if (cuentas.length <= 1) {
      window.alert('Debes conservar al menos una cuenta.');
      return;
    }

    try {
      await eliminarCuentaDB(userId, id);
      setCuentas((a) => a.filter((c) => String(c.id) !== String(id)));
    } catch (error) {
      mostrarError(error);
    }
  }

  // CARGA INICIAL
  if (!datosCargados) {
    return (
      <div className="app" style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '30px',
      }}>
        <div className="panel" style={{ maxWidth: '450px', textAlign: 'center' }}>
          <h2>{errorCarga ? 'No se han podido cargar tus datos' : 'Cargando tus finanzas...'}</h2>
          <p>
            {errorCarga || 'Estamos conectando con tu cuenta de forma segura.'}
          </p>
          {errorCarga && (
            <button type="button" onClick={() => window.location.reload()}>
              Volver a intentar
            </button>
          )}
        </div>
      </div>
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
              {cuentas.find((c) => c.id === m.cuentaId)?.nombre || 'Cuenta principal'}
            </small>
            <small>{m.fecha}</small>
          </div>
        </div>

        <div className="movement-actions">
          <strong className={m.tipo === 'ingreso' ? 'income' : 'expense'}>
            {m.tipo === 'ingreso' ? '+' : '-'}
            {formatoEuro(m.cantidad)}
          </strong>

          <button type="button" className="edit-button" onClick={() => editarMovimiento(m)}>
            Editar
          </button>

          <button type="button" className="delete-button" onClick={() => eliminarMovimiento(m.id)}>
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

  // FINALIZAR O SALTAR EL TUTORIAL
  async function finalizarTutorial() {
    const { data: { user: usuarioActual }, error: errorUsuario } =
      await supabase.auth.getUser();

    if (errorUsuario || !usuarioActual) {
      console.error('No se pudo obtener el usuario:', errorUsuario);
      return;
    }

    const { error } = await supabase.auth.updateUser({
      data: {
        ...(usuarioActual.user_metadata || {}),
        tutorial_pendiente: false,
        tutorial_completado: true,
      },
    });

    if (error) {
      console.error('Error guardando el tutorial:', error);
      return;
    }

    setMostrarTutorial(false);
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
          {[
            ['resumen', '▦', 'Resumen'],
            ['movimientos', '⇄', 'Movimientos'],
            ['cuentas', '▣', 'Cuentas'],
            ['presupuestos', '▤', 'Presupuestos'],
            ['ahorro', '◎', 'Objetivos de ahorro'],
            ['estadisticas', '▥', 'Estadísticas'],
            ['recurrentes', '↻', 'Recurrentes'],
            ['calendario', '▦', 'Calendario'],
            ['categorias', '▧', 'Categorías'],
          ].map(([id, icono, nombre]) => (
            <a
              key={id}
              className={seccion === id ? 'active' : ''}
              onClick={() => irA(id)}
            >
              <span>{icono}</span> {nombre}
            </a>
          ))}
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
                  <button className="text-button" onClick={() => irA('movimientos')}>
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
                  <span className="summary-card-label">Movimientos registrados</span>
                </div>
                <strong>{movimientosFiltrados.length}</strong>
                <small>Resultados de tu búsqueda</small>
              </div>

              <div className="movement-summary-card">
                <div className="summary-card-top">
                  <span className="summary-card-icon income-bg">↗</span>
                  <span className="summary-card-label">Ingresos del mes</span>
                </div>
                <strong className="income">{formatoEuro(ingresos)}</strong>
                <small>Dinero que has recibido</small>
              </div>

              <div className="movement-summary-card">
                <div className="summary-card-top">
                  <span className="summary-card-icon expense-bg">↘</span>
                  <span className="summary-card-label">Gastos del mes</span>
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
                  <select value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)}>
                    <option value="todos">Todos</option>
                    <option value="ingreso">Ingresos</option>
                    <option value="gasto">Gastos</option>
                  </select>
                </div>

                <div>
                  <label>Categoría</label>
                  <select value={filtroCategoria} onChange={(e) => setFiltroCategoria(e.target.value)}>
                    <option value="todas">Todas las categorías</option>
                    {categorias.map((c) => (
                      <option key={c.id} value={c.nombre}>{c.nombre}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label>Desde</label>
                  <input type="date" value={fechaDesde} onChange={(e) => setFechaDesde(e.target.value)} />
                </div>

                <div>
                  <label>Hasta</label>
                  <input type="date" value={fechaHasta} onChange={(e) => setFechaHasta(e.target.value)} />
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

        {/* CUENTAS */}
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

      {/* TUTORIAL DE BIENVENIDA */}
      {mostrarTutorial && (
        <Tutorial onFinish={finalizarTutorial} />
      )}
    </div>
  );
}

export default App;

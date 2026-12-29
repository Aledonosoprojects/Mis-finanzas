
import { useMemo, useState } from 'react';

function fechaTexto(fecha) {
  return [
    fecha.getFullYear(),
    String(fecha.getMonth() + 1).padStart(2, '0'),
    String(fecha.getDate()).padStart(2, '0'),
  ].join('-');
}

function avanzarFecha(fechaTextoActual, frecuencia) {
  const [anio, mes, dia] = fechaTextoActual.split('-').map(Number);
  const fecha = new Date(anio, mes - 1, dia);

  if (frecuencia === 'semanal') {
    fecha.setDate(fecha.getDate() + 7);
  } else if (frecuencia === 'mensual') {
    fecha.setDate(1);
    fecha.setMonth(fecha.getMonth() + 1);
    const ultimoDia = new Date(
      fecha.getFullYear(),
      fecha.getMonth() + 1,
      0
    ).getDate();
    fecha.setDate(Math.min(dia, ultimoDia));
  } else if (frecuencia === 'anual') {
    fecha.setFullYear(fecha.getFullYear() + 1);
    if (fecha.getMonth() !== mes - 1) {
      fecha.setDate(0);
    }
  }

  return fechaTexto(fecha);
}

function Calendario({ movimientos, recurrentes }) {
  const [mesSeleccionado, setMesSeleccionado] = useState(() => {
    const ahora = new Date();
    return `${ahora.getFullYear()}-${String(
      ahora.getMonth() + 1
    ).padStart(2, '0')}`;
  });

  const [diaSeleccionado, setDiaSeleccionado] = useState(null);

  const [anio, mes] = mesSeleccionado.split('-').map(Number);

  const formatoEuro = (cantidad) =>
    Number(cantidad).toLocaleString('es-ES', {
      style: 'currency',
      currency: 'EUR',
    });

  const nombreMes = new Date(anio, mes - 1, 1).toLocaleDateString(
    'es-ES',
    { month: 'long', year: 'numeric' }
  );

  // MOVIMIENTOS PREVISTOS Y YA REGISTRADOS
  const eventos = useMemo(() => {
    const inicioMes = `${mesSeleccionado}-01`;
    const ultimoDia = new Date(anio, mes, 0).getDate();
    const finMes = `${mesSeleccionado}-${String(ultimoDia).padStart(2, '0')}`;

    const registrados = movimientos
      .filter(
        (movimiento) =>
          movimiento.fecha >= inicioMes &&
          movimiento.fecha <= finMes
      )
      .map((movimiento) => ({
        ...movimiento,
        previsto: false,
      }));

    const previstos = [];

    recurrentes
      .filter((r) => r.activa && r.proximaFecha)
      .forEach((r) => {
        let fecha = r.proximaFecha;
        let contador = 0;

        while (fecha <= finMes && contador < 1200) {
          if (fecha >= inicioMes) {
            previstos.push({
              id: `previsto-${r.id}-${fecha}`,
              tipo: r.tipo,
              concepto: r.concepto,
              categoria: r.categoria,
              cantidad: Number(r.cantidad),
              fecha,
              previsto: true,
            });
          }

          fecha = avanzarFecha(fecha, r.frecuencia);
          contador++;
        }
      });

    return [...registrados, ...previstos].sort((a, b) =>
      a.fecha.localeCompare(b.fecha)
    );
  }, [movimientos, recurrentes, mesSeleccionado, anio]);

  const totalIngresos = eventos
    .filter((e) => e.tipo === 'ingreso')
    .reduce((total, e) => total + Number(e.cantidad), 0);

  const totalGastos = eventos
    .filter((e) => e.tipo === 'gasto')
    .reduce((total, e) => total + Number(e.cantidad), 0);

  const primerDia = new Date(anio, mes - 1, 1);
  const diasMes = new Date(anio, mes, 0).getDate();

  // LUNES COMO PRIMER DÍA DE LA SEMANA
  const huecosIniciales = (primerDia.getDay() + 6) % 7;

  const celdas = [
    ...Array(huecosIniciales).fill(null),
    ...Array.from({ length: diasMes }, (_, i) => i + 1),
  ];

  while (celdas.length % 7 !== 0) {
    celdas.push(null);
  }

  function cambiarMes(direccion) {
    const nuevaFecha = new Date(anio, mes - 1 + direccion, 1);

    setMesSeleccionado(
      `${nuevaFecha.getFullYear()}-${String(
        nuevaFecha.getMonth() + 1
      ).padStart(2, '0')}`
    );

    setDiaSeleccionado(null);
  }

  const eventosDia = diaSeleccionado
    ? eventos.filter((e) => e.fecha === diaSeleccionado)
    : [];

  return (
    <div className="calendar-page">
      <header className="topbar">
        <div>
          <h1>Calendario financiero</h1>
          <p>Consulta tus ingresos, gastos y próximos recibos.</p>
        </div>
        <span className="avatar">A</span>
      </header>

      <section className="budget-overview">
        <div className="budget-overview-card">
          <span>Ingresos previstos y registrados</span>
          <strong className="income">{formatoEuro(totalIngresos)}</strong>
        </div>

        <div className="budget-overview-card">
          <span>Gastos previstos y registrados</span>
          <strong className="expense">{formatoEuro(totalGastos)}</strong>
        </div>

        <div className="budget-overview-card">
          <span>Balance del mes</span>
          <strong
            className={
              totalIngresos - totalGastos < 0 ? 'expense' : 'income'
            }
          >
            {formatoEuro(totalIngresos - totalGastos)}
          </strong>
        </div>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <button
            type="button"
            className="text-button"
            onClick={() => cambiarMes(-1)}
          >
            ← Anterior
          </button>

          <h3 style={{ textTransform: 'capitalize' }}>{nombreMes}</h3>

          <button
            type="button"
            className="text-button"
            onClick={() => cambiarMes(1)}
          >
            Siguiente →
          </button>
        </div>

        <div className="calendar-grid">
          {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map(
            (dia) => (
              <div className="calendar-weekday" key={dia}>
                {dia}
              </div>
            )
          )}

          {celdas.map((dia, indice) => {
            if (!dia) {
              return (
                <div
                  className="calendar-day empty"
                  key={`hueco-${indice}`}
                />
              );
            }

            const fecha = `${mesSeleccionado}-${String(dia).padStart(
              2,
              '0'
            )}`;

            const delDia = eventos.filter((e) => e.fecha === fecha);
            const tieneGastos = delDia.some((e) => e.tipo === 'gasto');
            const tieneIngresos = delDia.some(
              (e) => e.tipo === 'ingreso'
            );

            return (
              <button
                type="button"
                key={fecha}
                className={`calendar-day ${
                  diaSeleccionado === fecha ? 'selected' : ''
                }`}
                onClick={() => setDiaSeleccionado(fecha)}
              >
                <span>{dia}</span>

                <div className="calendar-dots">
                  {tieneGastos && <i className="calendar-dot expense-dot" />}
                  {tieneIngresos && (
                    <i className="calendar-dot income-dot" />
                  )}
                </div>

                {delDia.length > 0 && (
                  <small>{delDia.length} mov.</small>
                )}
              </button>
            );
          })}
        </div>

        <div className="calendar-legend">
          <span><i className="calendar-dot expense-dot" /> Gastos</span>
          <span><i className="calendar-dot income-dot" /> Ingresos</span>
        </div>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <h3>
            {diaSeleccionado
              ? `Movimientos del ${diaSeleccionado}`
              : 'Selecciona un día'}
          </h3>
          {diaSeleccionado && (
            <button
              type="button"
              className="text-button"
              onClick={() => setDiaSeleccionado(null)}
            >
              Quitar selección
            </button>
          )}
        </div>

        {!diaSeleccionado ? (
          <p className="empty-message">
            Pulsa sobre cualquier día del calendario para consultar sus
            movimientos.
          </p>
        ) : eventosDia.length === 0 ? (
          <p className="empty-message">
            No hay movimientos previstos ni registrados para este día.
          </p>
        ) : (
          <div className="movement-list">
            {eventosDia.map((evento) => (
              <div className="movement" key={evento.id}>
                <div className="movement-info">
                  <div className="category-icon">
                    {evento.tipo === 'ingreso' ? '↗️' : '↘️'}
                  </div>

                  <div className="movement-details">
                    <strong>{evento.concepto}</strong>
                    <span>
                      {evento.categoria}
                      {evento.previsto ? ' · Previsto' : ' · Registrado'}
                    </span>
                  </div>
                </div>

                <strong
                  className={
                    evento.tipo === 'ingreso' ? 'income' : 'expense'
                  }
                >
                  {evento.tipo === 'ingreso' ? '+' : '-'}
                  {formatoEuro(evento.cantidad)}
                </strong>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default Calendario;

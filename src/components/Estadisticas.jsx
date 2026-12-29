
import { useState } from 'react';

const formatoEuro = (cantidad) =>
  Number(cantidad).toLocaleString('es-ES', {
    style: 'currency',
    currency: 'EUR',
  });

function Estadisticas({ movimientos, categorias = [] }) {
  const fechaActual = new Date();

  const mesInicial = [
    fechaActual.getFullYear(),
    String(fechaActual.getMonth() + 1).padStart(2, '0'),
  ].join('-');

  const [mes, setMes] = useState(mesInicial);

  const [anio, numeroMes] = mes.split('-').map(Number);

  const movimientosMes = movimientos.filter(
    (m) => m.fecha?.startsWith(mes)
  );

  const ingresos = movimientosMes
    .filter((m) => m.tipo === 'ingreso')
    .reduce((total, m) => total + Number(m.cantidad || 0), 0);

  const gastos = movimientosMes
    .filter((m) => m.tipo === 'gasto')
    .reduce((total, m) => total + Number(m.cantidad || 0), 0);

  const balance = ingresos - gastos;

  // EVOLUCIÓN DE LOS ÚLTIMOS SEIS MESES
  const meses = Array.from({ length: 6 }, (_, i) => {
    const fecha = new Date(anio, numeroMes - 1 - (5 - i), 1);

    const clave = [
      fecha.getFullYear(),
      String(fecha.getMonth() + 1).padStart(2, '0'),
    ].join('-');

    return {
      clave,
      nombre: fecha.toLocaleDateString('es-ES', {
        month: 'short',
      }),
      ingresos: movimientos
        .filter(
          (m) =>
            m.tipo === 'ingreso' &&
            m.fecha?.startsWith(clave)
        )
        .reduce(
          (total, m) => total + Number(m.cantidad || 0),
          0
        ),
      gastos: movimientos
        .filter(
          (m) =>
            m.tipo === 'gasto' &&
            m.fecha?.startsWith(clave)
        )
        .reduce(
          (total, m) => total + Number(m.cantidad || 0),
          0
        ),
    };
  });

  const maximoMensual = Math.max(
    1,
    ...meses.flatMap((m) => [m.ingresos, m.gastos])
  );

  // GASTOS POR CATEGORÍA
  const gastosCategorias = categorias
    .map((categoria) => {
      const movimientosCategoria = movimientosMes.filter(
        (m) =>
          m.tipo === 'gasto' &&
          m.categoria === categoria.nombre
      );

      const total = movimientosCategoria.reduce(
        (suma, m) => suma + Number(m.cantidad || 0),
        0
      );

      const subcategorias = (categoria.subcategorias || [])
        .map((subcategoria) => {
          const totalSubcategoria = movimientosCategoria
            .filter(
              (m) => m.subcategoria === subcategoria
            )
            .reduce(
              (suma, m) => suma + Number(m.cantidad || 0),
              0
            );

          return {
            nombre: subcategoria,
            total: totalSubcategoria,
          };
        })
        .filter((subcategoria) => subcategoria.total > 0)
        .sort((a, b) => b.total - a.total);

      return {
        ...categoria,
        total,
        subcategorias,
      };
    })
    .filter((categoria) => categoria.total > 0)
    .sort((a, b) => b.total - a.total);

  const mayorCategoria = gastosCategorias[0];

  const balanceMensual = meses.map((m) => ({
    ...m,
    balance: m.ingresos - m.gastos,
  }));

  return (
    <div className="statistics-page">
      <header className="topbar">
        <div>
          <h1>Estadísticas</h1>
          <p>Analiza tus ingresos, gastos y evolución financiera.</p>
        </div>
        <span className="avatar">A</span>
      </header>

      <section className="panel statistics-month">
        <div>
          <h3>Periodo de análisis</h3>
          <p>Selecciona el mes que quieres consultar.</p>
        </div>

        <input
          type="month"
          value={mes}
          onChange={(e) => setMes(e.target.value)}
        />
      </section>

      {/* RESUMEN GENERAL */}
      <section className="statistics-overview">
        <article className="statistics-card">
          <div className="statistics-card-top">
            <span className="statistics-card-icon income-icon">↙</span>
            <span>Ingresos del mes</span>
          </div>
          <strong className="income">{formatoEuro(ingresos)}</strong>
          <small>Dinero recibido</small>
        </article>

        <article className="statistics-card">
          <div className="statistics-card-top">
            <span className="statistics-card-icon expense-icon">↗</span>
            <span>Gastos del mes</span>
          </div>
          <strong className="expense">{formatoEuro(gastos)}</strong>
          <small>Dinero gastado</small>
        </article>

        <article className="statistics-card">
          <div className="statistics-card-top">
            <span className="statistics-card-icon balance-icon">€</span>
            <span>Balance del mes</span>
          </div>
          <strong className={balance >= 0 ? 'income' : 'expense'}>
            {formatoEuro(balance)}
          </strong>
          <small>
            {balance >= 0 ? 'Balance positivo' : 'Balance negativo'}
          </small>
        </article>
      </section>

      {/* EVOLUCIÓN MENSUAL */}
      <section className="panel statistics-chart-panel">
        <div className="statistics-heading">
          <div>
            <h3>Evolución de ingresos y gastos</h3>
            <p>Comparación de los últimos seis meses.</p>
          </div>
          <span className="statistics-heading-icon">▥</span>
        </div>

        <div className="chart-legend">
          <span><i className="legend-income" /> Ingresos</span>
          <span><i className="legend-expense" /> Gastos</span>
        </div>

        <div className="monthly-chart">
          {meses.map((m) => (
            <div className="monthly-chart-column" key={m.clave}>
              <div className="monthly-chart-tooltip">
                <span>+{formatoEuro(m.ingresos)}</span>
                <span>-{formatoEuro(m.gastos)}</span>
              </div>

              <div className="monthly-chart-bars">
                <div
                  className="monthly-bar income-bar"
                  style={{
                    height: `${(m.ingresos / maximoMensual) * 100}%`,
                  }}
                  title={`Ingresos: ${formatoEuro(m.ingresos)}`}
                />

                <div
                  className="monthly-bar expense-bar"
                  style={{
                    height: `${(m.gastos / maximoMensual) * 100}%`,
                  }}
                  title={`Gastos: ${formatoEuro(m.gastos)}`}
                />
              </div>

              <span className="monthly-chart-label">{m.nombre}</span>
            </div>
          ))}
        </div>
      </section>

      {/* GASTOS POR CATEGORÍA */}
      <section className="panel statistics-category-panel">
        <div className="statistics-heading">
          <div>
            <h3>Gastos por categoría</h3>
            <p>Descubre dónde se concentra tu dinero.</p>
          </div>
          <span className="statistics-heading-icon">◉</span>
        </div>

        <div className="category-total">
          <div>
            <span>Total de gastos</span>
            <strong>{formatoEuro(gastos)}</strong>
          </div>
          <span className="category-total-month">{mes}</span>
        </div>

        {gastosCategorias.length === 0 ? (
          <p className="statistics-empty">
            No tienes gastos registrados en este mes.
          </p>
        ) : (
          <div className="statistics-categories">
            {gastosCategorias.map((categoria) => {
              const porcentaje =
                gastos > 0
                  ? (categoria.total / gastos) * 100
                  : 0;

              return (
                <div
                  className="statistics-category"
                  key={categoria.id}
                >
                  <div className="statistics-category-heading">
                    <div className="statistics-category-name">
                      <span>{categoria.icono || '📦'}</span>
                      <strong>{categoria.nombre}</strong>
                    </div>

                    <div className="statistics-category-value">
                      <strong>{formatoEuro(categoria.total)}</strong>
                      <span>{Math.round(porcentaje)} %</span>
                    </div>
                  </div>

                  <div className="statistics-category-track">
                    <div
                      className="statistics-category-fill"
                      style={{ width: `${porcentaje}%` }}
                    />
                  </div>

                  {/* DESGLOSE POR SUBCATEGORÍAS */}
                  {categoria.subcategorias.length > 0 && (
                    <div className="statistics-subcategories">
                      {categoria.subcategorias.map((subcategoria) => {
                        const porcentajeSubcategoria =
                          categoria.total > 0
                            ? (subcategoria.total / categoria.total) * 100
                            : 0;

                        return (
                          <div
                            className="statistics-subcategory"
                            key={subcategoria.nombre}
                          >
                            <div>
                              <span>{subcategoria.nombre}</span>
                              <strong>
                                {formatoEuro(subcategoria.total)}
                              </strong>
                            </div>

                            <small>
                              {Math.round(porcentajeSubcategoria)} % de la categoría
                            </small>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* BALANCE DE SEIS MESES */}
      <section className="panel statistics-balance-panel">
        <div className="statistics-heading">
          <div>
            <h3>Balance de los últimos seis meses</h3>
            <p>Diferencia entre ingresos y gastos de cada mes.</p>
          </div>
          <span className="statistics-heading-icon">€</span>
        </div>

        <div className="statistics-balance-list">
          {balanceMensual.map((m) => (
            <div className="statistics-balance-row" key={m.clave}>
              <span>{m.nombre} {m.clave.slice(0, 4)}</span>
              <strong className={m.balance >= 0 ? 'income' : 'expense'}>
                {formatoEuro(m.balance)}
              </strong>
            </div>
          ))}
        </div>
      </section>

      {/* RESUMEN DEL MES */}
      <section className="panel statistics-highlight">
        <span className="statistics-highlight-icon">💡</span>
        <div>
          <h3>Tu resumen del mes</h3>

          {gastos === 0 ? (
            <p>
              Añade movimientos para obtener un análisis de tus gastos.
            </p>
          ) : (
            <p>
              {mayorCategoria
                ? `Tu categoría con mayor gasto es ${mayorCategoria.nombre}, con ${formatoEuro(mayorCategoria.total)}.`
                : 'Todavía no hay categorías de gasto para analizar.'}
              {' '}
              {balance >= 0
                ? `Has terminado el mes con un balance positivo de ${formatoEuro(balance)}.`
                : `Tus gastos superan tus ingresos en ${formatoEuro(Math.abs(balance))}.`}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

export default Estadisticas;

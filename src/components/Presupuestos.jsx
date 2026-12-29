
import { useState } from 'react';

function Presupuestos({
  movimientos,
  presupuestos,
  onCambiarPresupuesto,
  categorias = [],
}) {
  const fechaActual = new Date();

  const mesInicial = [
    fechaActual.getFullYear(),
    String(fechaActual.getMonth() + 1).padStart(2, '0'),
  ].join('-');

  const [mes, setMes] = useState(mesInicial);

  const formatoEuro = (cantidad) =>
    Number(cantidad).toLocaleString('es-ES', {
      style: 'currency',
      currency: 'EUR',
    });

  const gastosMes = movimientos.filter(
    (m) => m.tipo === 'gasto' && m.fecha?.startsWith(mes)
  );

  const totalPresupuestado = categorias.reduce(
    (total, categoria) =>
      total + (Number(presupuestos[mes]?.[categoria.nombre]) || 0),
    0
  );

  const totalGastado = gastosMes.reduce(
    (total, m) => total + Number(m.cantidad || 0),
    0
  );

  const porcentajeTotal =
    totalPresupuestado > 0
      ? (totalGastado / totalPresupuestado) * 100
      : 0;

  return (
    <div className="budgets-page">
      <header className="topbar">
        <div>
          <h1>Presupuestos</h1>
          <p>Organiza tus límites de gasto mensuales.</p>
        </div>
        <span className="avatar">A</span>
      </header>

      <section className="panel budget-month">
        <div>
          <h3>Mes de consulta</h3>
          <p>Selecciona el mes que quieres organizar.</p>
        </div>

        <input
          type="month"
          value={mes}
          onChange={(e) => setMes(e.target.value)}
        />
      </section>

      <section className="budget-overview">
        <div className="budget-overview-card">
          <span>Presupuesto total</span>
          <strong>{formatoEuro(totalPresupuestado)}</strong>
        </div>

        <div className="budget-overview-card">
          <span>Total gastado</span>
          <strong className="expense">{formatoEuro(totalGastado)}</strong>
        </div>

        <div className="budget-overview-card">
          <span>Disponible</span>
          <strong
            className={
              totalPresupuestado - totalGastado < 0
                ? 'expense'
                : 'income'
            }
          >
            {formatoEuro(totalPresupuestado - totalGastado)}
          </strong>
        </div>
      </section>

      <section className="panel budget-total-panel">
        <div className="panel-heading">
          <h3>Consumo del presupuesto</h3>
          <strong>{Math.round(porcentajeTotal)} %</strong>
        </div>

        <div className="budget-progress">
          <div
            className={
              porcentajeTotal > 100
                ? 'budget-progress-fill over'
                : 'budget-progress-fill'
            }
            style={{ width: `${Math.min(porcentajeTotal, 100)}%` }}
          />
        </div>

        <p className="budget-help">
          {totalPresupuestado === 0
            ? 'Introduce tus presupuestos para empezar a controlar tus gastos.'
            : porcentajeTotal > 100
              ? 'Has superado tu presupuesto mensual.'
              : `Has utilizado el ${Math.round(porcentajeTotal)} % de tu presupuesto.`}
        </p>
      </section>

      <section className="budget-categories">
        {categorias.map((categoria) => {
          const limite =
            Number(presupuestos[mes]?.[categoria.nombre]) || 0;

          const gastado = gastosMes
            .filter((m) => m.categoria === categoria.nombre)
            .reduce(
              (total, m) => total + Number(m.cantidad || 0),
              0
            );

          const porcentaje =
            limite > 0 ? (gastado / limite) * 100 : 0;

          const superado = limite > 0 && gastado > limite;

          const cercaDelLimite =
            limite > 0 && porcentaje >= 80 && !superado;

          return (
            <article
              className="panel budget-card"
              key={categoria.id}
            >
              <div className="budget-card-heading">
                <div className="budget-category-name">
                  <span className="budget-icon">
                    {categoria.icono || '📦'}
                  </span>
                  <strong>{categoria.nombre}</strong>
                </div>

                {superado && (
                  <span className="budget-warning">
                    Límite superado
                  </span>
                )}

                {cercaDelLimite && (
                  <span className="budget-near">
                    Cerca del límite
                  </span>
                )}
              </div>

              <label>Presupuesto mensual (€)</label>

              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="Ej. 250"
                value={presupuestos[mes]?.[categoria.nombre] ?? ''}
                onChange={(e) =>
                  onCambiarPresupuesto(
                    mes,
                    categoria.nombre,
                    e.target.value
                  )
                }
              />

              <div className="budget-card-numbers">
                <span>
                  Gastado: <strong>{formatoEuro(gastado)}</strong>
                </span>

                <span>
                  Presupuesto: <strong>{formatoEuro(limite)}</strong>
                </span>
              </div>

              <div className="budget-progress">
                <div
                  className={
                    superado
                      ? 'budget-progress-fill over'
                      : cercaDelLimite
                        ? 'budget-progress-fill near'
                        : 'budget-progress-fill'
                  }
                  style={{
                    width: `${Math.min(porcentaje, 100)}%`,
                  }}
                />
              </div>

              <p className="budget-remaining">
                {limite === 0
                  ? 'Establece un límite para esta categoría.'
                  : superado
                    ? `Te has pasado ${formatoEuro(gastado - limite)}`
                    : `Te quedan ${formatoEuro(limite - gastado)}`}
              </p>

              {(categoria.subcategorias || []).length > 0 && (
                <div className="budget-subcategories">
                  <p><strong>Subcategorías:</strong></p>

                  {categoria.subcategorias.map((subcategoria) => {
                    const gastadoSubcategoria = gastosMes
                      .filter(
                        (m) =>
                          m.categoria === categoria.nombre &&
                          m.subcategoria === subcategoria
                      )
                      .reduce(
                        (total, m) =>
                          total + Number(m.cantidad || 0),
                        0
                      );

                    return (
                      <div
                        className="budget-card-numbers"
                        key={subcategoria}
                      >
                        <span>{subcategoria}</span>
                        <strong>
                          {formatoEuro(gastadoSubcategoria)}
                        </strong>
                      </div>
                    );
                  })}
                </div>
              )}
            </article>
          );
        })}
      </section>
    </div>
  );
}

export default Presupuestos;

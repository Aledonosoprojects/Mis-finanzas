import { useState, useMemo } from 'react';

function formatoEuro(cantidad) {
  return Number(cantidad).toLocaleString('es-ES', {
    style: 'currency',
    currency: 'EUR',
  });
}

function Cuentas({ cuentas = [], movimientos = [], onGuardar, onEliminar }) {
  const [nombre, setNombre] = useState('');
  const [tipo, setTipo] = useState('Banco');
  const [saldoInicial, setSaldoInicial] = useState('0');
  const [icono, setIcono] = useState('🏦');
  const [editando, setEditando] = useState(null);

  const cuentasConSaldo = useMemo(() => {
    return cuentas.map((cuenta) => {
      const movimientosCuenta = movimientos.filter(
        (movimiento) => movimiento.cuentaId === cuenta.id
      );

      const ingresos = movimientosCuenta
        .filter((movimiento) => movimiento.tipo === 'ingreso')
        .reduce((total, movimiento) => total + Number(movimiento.cantidad), 0);

      const gastos = movimientosCuenta
        .filter((movimiento) => movimiento.tipo === 'gasto')
        .reduce((total, movimiento) => total + Number(movimiento.cantidad), 0);

      return {
        ...cuenta,
        ingresos,
        gastos,
        saldo: Number(cuenta.saldoInicial || 0) + ingresos - gastos,
        numeroMovimientos: movimientosCuenta.length,
      };
    });
  }, [cuentas, movimientos]);

  const patrimonioTotal = cuentasConSaldo.reduce(
    (total, cuenta) => total + cuenta.saldo,
    0
  );

  function limpiarFormulario() {
    setNombre('');
    setTipo('Banco');
    setSaldoInicial('0');
    setIcono('🏦');
    setEditando(null);
  }

  function guardarCuenta(event) {
    event.preventDefault();

    const nombreLimpio = nombre.trim();

    if (!nombreLimpio) {
      alert('Escribe un nombre para la cuenta.');
      return;
    }

    const nombreDuplicado = cuentas.some(
      (cuenta) =>
        cuenta.nombre.toLowerCase() === nombreLimpio.toLowerCase() &&
        cuenta.id !== editando?.id
    );

    if (nombreDuplicado) {
      alert('Ya existe una cuenta con ese nombre.');
      return;
    }

    const cuenta = {
      id: editando?.id ?? `cuenta-${Date.now()}`,
      nombre: nombreLimpio,
      tipo,
      saldoInicial: Number(saldoInicial),
      icono,
    };

    onGuardar(cuenta);
    limpiarFormulario();
  }

  function prepararEdicion(cuenta) {
    setEditando(cuenta);
    setNombre(cuenta.nombre);
    setTipo(cuenta.tipo);
    setSaldoInicial(String(cuenta.saldoInicial ?? 0));
    setIcono(cuenta.icono || '💳');

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function eliminarCuenta(cuenta) {
    if (cuenta.numeroMovimientos > 0) {
      alert(
        'No puedes eliminar esta cuenta porque tiene movimientos asociados. Primero debes cambiar esos movimientos a otra cuenta.'
      );
      return;
    }

    if (
      cuentas.length === 1
    ) {
      alert('Debes conservar al menos una cuenta financiera.');
      return;
    }

    if (
      window.confirm(`¿Seguro que quieres eliminar la cuenta "${cuenta.nombre}"?`)
    ) {
      onEliminar(cuenta.id);
    }
  }

  return (
    <div>
      <header className="topbar">
        <div>
          <h1>Cuentas financieras</h1>
          <p>Organiza tu dinero según dónde lo tienes.</p>
        </div>
      </header>

      <section className="balance-card">
        <span>Patrimonio total</span>
        <h2>{formatoEuro(patrimonioTotal)}</h2>
        <p>Suma del saldo actual de todas tus cuentas.</p>
      </section>

      <section className="panel">
        <h3>{editando ? 'Editar cuenta' : 'Añadir cuenta'}</h3>

        <form onSubmit={guardarCuenta}>
          <label>Nombre de la cuenta</label>
          <input
            type="text"
            value={nombre}
            onChange={(event) => setNombre(event.target.value)}
            placeholder="Ej. Banco Santander, Efectivo..."
            required
          />

          <label>Tipo de cuenta</label>
          <select
            value={tipo}
            onChange={(event) => setTipo(event.target.value)}
          >
            <option value="Banco">Cuenta bancaria</option>
            <option value="Efectivo">Efectivo</option>
            <option value="Ahorro">Cuenta de ahorro</option>
            <option value="Inversión">Inversión</option>
            <option value="Tarjeta">Tarjeta</option>
            <option value="Otro">Otro</option>
          </select>

          <label>Saldo inicial (€)</label>
          <input
            type="number"
            step="0.01"
            value={saldoInicial}
            onChange={(event) => setSaldoInicial(event.target.value)}
            required
          />

          <label>Icono</label>
          <select
            value={icono}
            onChange={(event) => setIcono(event.target.value)}
          >
            <option value="🏦">🏦 Banco</option>
            <option value="💳">💳 Tarjeta</option>
            <option value="💵">💵 Efectivo</option>
            <option value="🐷">🐷 Ahorro</option>
            <option value="📈">📈 Inversión</option>
            <option value="💰">💰 Dinero</option>
          </select>

          <button type="submit">
            {editando ? 'Guardar cambios' : 'Crear cuenta'}
          </button>

          {editando && (
            <button
              type="button"
              className="cancel-button"
              onClick={limpiarFormulario}
            >
              Cancelar edición
            </button>
          )}
        </form>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <h3>Mis cuentas</h3>
          <span>{cuentasConSaldo.length} cuentas</span>
        </div>

        {cuentasConSaldo.length === 0 ? (
          <p className="empty-message">
            Todavía no tienes cuentas financieras.
          </p>
        ) : (
          <div className="account-list">
            {cuentasConSaldo.map((cuenta) => (
              <article className="account-card" key={cuenta.id}>
                <div className="account-card-header">
                  <div className="category-icon">
                    {cuenta.icono || '💳'}
                  </div>

                  <div className="account-card-title">
                    <strong>{cuenta.nombre}</strong>
                    <small>{cuenta.tipo}</small>
                  </div>

                  <strong className={cuenta.saldo < 0 ? 'expense' : 'income'}>
                    {formatoEuro(cuenta.saldo)}
                  </strong>
                </div>

                <div className="account-card-details">
                  <span>Saldo inicial: {formatoEuro(cuenta.saldoInicial)}</span>
                  <span>Ingresos: {formatoEuro(cuenta.ingresos)}</span>
                  <span>Gastos: {formatoEuro(cuenta.gastos)}</span>
                  <span>{cuenta.numeroMovimientos} movimientos</span>
                </div>

                <div className="account-card-actions">
                  <button
                    type="button"
                    className="edit-button"
                    onClick={() => prepararEdicion(cuenta)}
                  >
                    Editar
                  </button>

                  <button
                    type="button"
                    className="delete-button"
                    onClick={() => eliminarCuenta(cuenta)}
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

export default Cuentas;


import { useState } from 'react';

const pasos = [
  {
    icono: '👋',
    titulo: '¡Bienvenido a Mis Finanzas!',
    texto: 'Vamos a enseñarte rápidamente cómo funciona la aplicación para que puedas empezar a controlar tu dinero desde el primer día.',
  },
  {
    icono: '📊',
    titulo: 'Tu resumen',
    texto: 'Aquí tienes una visión general de tus finanzas: ingresos, gastos y saldo del mes. Es el primer sitio que puedes consultar para saber cómo vas.',
  },
  {
    icono: '💸',
    titulo: 'Movimientos',
    texto: 'Añade todos los ingresos y gastos que tengas. Puedes indicar el importe, la fecha, la categoría y la cuenta. También puedes editar o eliminar movimientos.',
  },
  {
    icono: '🏦',
    titulo: 'Cuentas',
    texto: 'Organiza el dinero que tienes en tus distintas cuentas. Puedes crear cuentas y consultar los movimientos asociados a cada una.',
  },
  {
    icono: '🎯',
    titulo: 'Presupuestos',
    texto: 'Establece cuánto quieres gastar en cada categoría y controla si te estás acercando al límite que has marcado.',
  },
  {
    icono: '🐷',
    titulo: 'Objetivos de ahorro',
    texto: 'Crea objetivos para ahorrar para lo que quieras. Define cuánto dinero necesitas y lleva el seguimiento de tus metas.',
  },
  {
    icono: '📈',
    titulo: 'Estadísticas',
    texto: 'Consulta gráficos y datos para entender mejor en qué gastas tu dinero y cómo evolucionan tus finanzas.',
  },
  {
    icono: '🔁',
    titulo: 'Movimientos recurrentes',
    texto: 'Registra pagos o ingresos que se repiten, como el alquiler, una suscripción o tu nómina. Así podrás tenerlos organizados.',
  },
  {
    icono: '📅',
    titulo: 'Calendario',
    texto: 'Consulta tus movimientos y pagos recurrentes por fechas para tener una visión más clara de cuándo entra y sale el dinero.',
  },
  {
    icono: '🗂️',
    titulo: 'Categorías',
    texto: 'Organiza tus movimientos por categorías y crea las que necesites para adaptar la aplicación a tu forma de gestionar el dinero.',
  },
  {
    icono: '🚀',
    titulo: '¡Ya lo tienes!',
    texto: 'Eso es todo. Empieza añadiendo tus cuentas y tus primeros movimientos. ¡A partir de ahora tendrás tus finanzas mucho más controladas!',
  },
];

export default function Tutorial({ onFinish }) {
  const [pasoActual, setPasoActual] = useState(0);
  const paso = pasos[pasoActual];
  const ultimoPaso = pasoActual === pasos.length - 1;

  const botonPrincipal = {
    background: '#168653',
    color: '#fff',
    border: 'none',
    borderRadius: '10px',
    padding: '12px 20px',
    fontSize: '14px',
    fontWeight: 600,
    cursor: 'pointer',
  };

  const botonSecundario = {
    background: '#f1f5f2',
    color: '#34443a',
    border: 'none',
    borderRadius: '10px',
    padding: '12px 18px',
    fontSize: '14px',
    fontWeight: 600,
    cursor: 'pointer',
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutorial-titulo"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(12, 24, 18, 0.68)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '18px',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '480px',
          background: '#fff',
          borderRadius: '22px',
          padding: '30px',
          boxShadow: '0 20px 70px rgba(0,0,0,0.25)',
          textAlign: 'center',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '25px',
            color: '#718078',
            fontSize: '13px',
          }}
        >
          <strong>GUÍA DE INICIO</strong>
          <span>{pasoActual + 1} de {pasos.length}</span>
        </div>

        <div
          style={{
            height: '6px',
            background: '#edf2ee',
            borderRadius: '10px',
            overflow: 'hidden',
            marginBottom: '30px',
          }}
        >
          <div
            style={{
              width: `${((pasoActual + 1) / pasos.length) * 100}%`,
              height: '100%',
              background: '#168653',
              borderRadius: '10px',
              transition: 'width 0.25s ease',
            }}
          />
        </div>

        <div
          style={{
            width: '76px',
            height: '76px',
            borderRadius: '22px',
            background: '#eaf6ef',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '38px',
            margin: '0 auto 22px',
          }}
        >
          {paso.icono}
        </div>

        <h2
          id="tutorial-titulo"
          style={{
            color: '#17251d',
            fontSize: '24px',
            margin: '0 0 12px',
          }}
        >
          {paso.titulo}
        </h2>

        <p
          style={{
            color: '#647168',
            fontSize: '15px',
            lineHeight: 1.7,
            margin: '0 auto 30px',
            maxWidth: '370px',
          }}
        >
          {paso.texto}
        </p>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <button
            type="button"
            onClick={() => setPasoActual((actual) => actual - 1)}
            disabled={pasoActual === 0}
            style={{
              ...botonSecundario,
              visibility: pasoActual === 0 ? 'hidden' : 'visible',
            }}
          >
            Anterior
          </button>

          <button
            type="button"
            onClick={onFinish}
            style={{
              ...botonSecundario,
              padding: '12px 14px',
            }}
          >
            Saltar
          </button>

          <button
            type="button"
            onClick={() => {
              if (ultimoPaso) {
                onFinish();
              } else {
                setPasoActual((actual) => actual + 1);
              }
            }}
            style={botonPrincipal}
          >
            {ultimoPaso ? '¡Empezar!' : 'Siguiente'}
          </button>
        </div>
      </div>
    </div>
  );
}

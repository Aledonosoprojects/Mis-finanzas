
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

function Autenticacion({ children }) {
  const [sesion, setSesion] = useState(null);
  const [cargando, setCargando] = useState(true);

  const [modo, setModo] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmarPassword, setConfirmarPassword] = useState('');

  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [procesando, setProcesando] = useState(false);

  useEffect(() => {
    let activo = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((evento, nuevaSesion) => {
      if (!activo) return;

      setSesion(nuevaSesion);

      if (evento === 'PASSWORD_RECOVERY') {
        setModo('cambiar-password');
        setError('');
        setMensaje('Introduce tu nueva contraseña.');
      }
    });

    supabase.auth.getSession().then(({ data, error }) => {
      if (!activo) return;

      if (error) {
        setError('No se pudo comprobar la sesión.');
      }

      setSesion(data?.session ?? null);
      setCargando(false);
    });

    return () => {
      activo = false;
      subscription.unsubscribe();
    };
  }, []);

  function limpiarMensajes() {
    setError('');
    setMensaje('');
  }

  function cambiarModo(nuevoModo) {
    limpiarMensajes();
    setModo(nuevoModo);
    setPassword('');
    setConfirmarPassword('');
  }

  async function iniciarSesion(e) {
    e.preventDefault();
    limpiarMensajes();
    setProcesando(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        if (error.message.includes('Email not confirmed')) {
          setError('Debes confirmar tu correo electrónico antes de iniciar sesión.');
        } else {
          setError('Correo electrónico o contraseña incorrectos. Comprueba los datos e inténtalo de nuevo.');
        }
      }
    } catch {
      setError('No se ha podido conectar con el servicio. Inténtalo de nuevo.');
    } finally {
      setProcesando(false);
    }
  }

  async function crearCuenta(e) {
    e.preventDefault();
    limpiarMensajes();

    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    if (password !== confirmarPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setProcesando(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            tutorial_pendiente: true,
          },
        },
      });

      if (error) {
        setError(error.message);
      } else if (data.session) {
        setMensaje('Cuenta creada correctamente.');
      } else {
        setMensaje(
          'Cuenta creada. Revisa tu correo electrónico y pulsa el enlace de confirmación antes de iniciar sesión.'
        );
        setModo('login');
        setPassword('');
        setConfirmarPassword('');
      }
    } catch {
      setError('No se ha podido crear la cuenta. Inténtalo de nuevo.');
    } finally {
      setProcesando(false);
    }
  }

  async function recuperarPassword(e) {
    e.preventDefault();
    limpiarMensajes();

    if (!email.trim()) {
      setError('Introduce tu correo electrónico.');
      return;
    }

    setProcesando(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: window.location.origin,
        }
      );

      if (error) {
        setError(error.message);
      } else {
        setMensaje(
          'Si existe una cuenta con ese correo, recibirás un mensaje para restablecer tu contraseña. Revisa también la carpeta de spam.'
        );
      }
    } catch {
      setError('No se ha podido enviar el correo. Inténtalo de nuevo.');
    } finally {
      setProcesando(false);
    }
  }

  async function cambiarPassword(e) {
    e.preventDefault();
    limpiarMensajes();

    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    if (password !== confirmarPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setProcesando(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password,
      });

      if (error) {
        setError(error.message);
      } else {
        setMensaje('Contraseña actualizada correctamente.');
        setPassword('');
        setConfirmarPassword('');

        await supabase.auth.signOut();
        setSesion(null);
        setModo('login');
      }
    } catch {
      setError('No se ha podido cambiar la contraseña. Solicita un nuevo enlace de recuperación.');
    } finally {
      setProcesando(false);
    }
  }

  async function cerrarSesion() {
    limpiarMensajes();

    const { error } = await supabase.auth.signOut();

    if (error) {
      setError('No se pudo cerrar la sesión.');
    }
  }

  if (cargando) {
    return (
      <div style={estilos.fondo}>
        <p>Comprobando sesión...</p>
      </div>
    );
  }

  if (sesion && modo !== 'cambiar-password') {
    return (
      <>
        {children}
        <button
          type="button"
          onClick={cerrarSesion}
          style={estilos.cerrar}
        >
          Cerrar sesión
        </button>
      </>
    );
  }

  const esRegistro = modo === 'registro';
  const esRecuperacion = modo === 'recuperar';
  const esCambio = modo === 'cambiar-password';

  return (
    <div style={estilos.fondo}>
      <form
        onSubmit={
          esRegistro
            ? crearCuenta
            : esRecuperacion
              ? recuperarPassword
              : esCambio
                ? cambiarPassword
                : iniciarSesion
        }
        style={estilos.tarjeta}
      >
        <div style={estilos.icono}>€</div>

        <h1 style={estilos.titulo}>Mis Finanzas</h1>

        <p style={estilos.subtitulo}>
          {esRegistro
            ? 'Crea tu cuenta para empezar a gestionar tus finanzas.'
            : esRecuperacion
              ? 'Te enviaremos un enlace para recuperar tu contraseña.'
              : esCambio
                ? 'Elige una nueva contraseña para tu cuenta.'
                : 'Inicia sesión para acceder a tus finanzas.'}
        </p>

        {!esCambio && (
          <>
            <label style={estilos.label}>
              Correo electrónico
            </label>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Tu correo electrónico"
              required
              autoComplete="email"
              style={estilos.input}
            />
          </>
        )}

        {!esRecuperacion && (
          <>
            <label style={estilos.label}>
              {esCambio ? 'Nueva contraseña' : 'Contraseña'}
            </label>

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              required
              minLength={6}
              autoComplete={
                esCambio
                  ? 'new-password'
                  : esRegistro
                    ? 'new-password'
                    : 'current-password'
              }
              style={estilos.input}
            />
          </>
        )}

        {(esRegistro || esCambio) && (
          <>
            <label style={estilos.label}>
              Confirmar contraseña
            </label>

            <input
              type="password"
              value={confirmarPassword}
              onChange={(e) => setConfirmarPassword(e.target.value)}
              placeholder="Repite la contraseña"
              required
              minLength={6}
              autoComplete="new-password"
              style={estilos.input}
            />
          </>
        )}

        {error && (
          <p role="alert" style={estilos.error}>
            {error}
          </p>
        )}

        {mensaje && (
          <p role="status" style={estilos.mensaje}>
            {mensaje}
          </p>
        )}

        <button
          type="submit"
          disabled={procesando}
          style={{
            ...estilos.boton,
            opacity: procesando ? 0.7 : 1,
          }}
        >
          {procesando
            ? 'Procesando...'
            : esRegistro
              ? 'Crear cuenta'
              : esRecuperacion
                ? 'Enviar enlace de recuperación'
                : esCambio
                  ? 'Guardar nueva contraseña'
                  : 'Iniciar sesión'}
        </button>

        <div style={estilos.enlaces}>
          {modo === 'login' && (
            <>
              <button
                type="button"
                onClick={() => cambiarModo('recuperar')}
                style={estilos.enlace}
              >
                ¿Has olvidado tu contraseña?
              </button>

              <p style={estilos.textoEnlace}>
                ¿No tienes cuenta?{' '}
                <button
                  type="button"
                  onClick={() => cambiarModo('registro')}
                  style={estilos.enlace}
                >
                  Crear cuenta
                </button>
              </p>
            </>
          )}

          {modo !== 'login' && (
            <button
              type="button"
              onClick={() => cambiarModo('login')}
              style={estilos.enlace}
            >
              Volver a iniciar sesión
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

const estilos = {
  fondo: {
    minHeight: '100vh',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    background: '#f5f8f6',
    padding: '20px',
    fontFamily: 'Arial, sans-serif',
  },
  tarjeta: {
    width: '100%',
    maxWidth: '400px',
    padding: '35px',
    background: '#ffffff',
    borderRadius: '20px',
    boxShadow: '0 10px 35px rgba(0,0,0,0.07)',
    display: 'flex',
    flexDirection: 'column',
  },
  icono: {
    width: '48px',
    height: '48px',
    borderRadius: '14px',
    background: '#087f5b',
    color: '#ffffff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '28px',
    fontWeight: 'bold',
  },
  titulo: {
    margin: '22px 0 5px',
    color: '#172b24',
  },
  subtitulo: {
    color: '#718078',
    marginBottom: '25px',
    lineHeight: 1.5,
  },
  label: {
    fontSize: '14px',
    fontWeight: 'bold',
    marginBottom: '7px',
    color: '#263b32',
  },
  input: {
    padding: '13px',
    border: '1px solid #dce5df',
    borderRadius: '9px',
    marginBottom: '18px',
    fontSize: '15px',
    boxSizing: 'border-box',
    width: '100%',
  },
  boton: {
    padding: '14px',
    border: 'none',
    borderRadius: '9px',
    background: '#087f5b',
    color: '#ffffff',
    fontSize: '15px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  error: {
    color: '#c0392b',
    fontSize: '13px',
    marginBottom: '15px',
    lineHeight: 1.5,
  },
  mensaje: {
    color: '#087f5b',
    fontSize: '13px',
    marginBottom: '15px',
    lineHeight: 1.5,
  },
  enlaces: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '16px',
    marginTop: '22px',
  },
  enlace: {
    background: 'none',
    border: 'none',
    color: '#087f5b',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 'bold',
    padding: 0,
  },
  textoEnlace: {
    margin: 0,
    color: '#718078',
    fontSize: '14px',
  },
  cerrar: {
    position: 'fixed',
    top: '15px',
    right: '15px',
    padding: '9px 14px',
    borderRadius: '8px',
    border: '1px solid #dce5df',
    background: '#ffffff',
    cursor: 'pointer',
    zIndex: 1000,
  },
};

export default Autenticacion;

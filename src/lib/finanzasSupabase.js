
import { supabase } from './supabase';

// Comprobar errores devueltos por Supabase.
function comprobar(error) {
  if (error) {
    console.error('Error de Supabase:', error);
    throw error;
  }
}

// Cargar todos los datos pertenecientes al usuario.
export async function cargarDatosUsuario(userId, datosIniciales = {}) {
  const tablas = [
    'cuentas',
    'movimientos',
    'categorias',
    'presupuestos',
    'objetivos',
    'recurrentes',
  ];

  const resultados = await Promise.all(
    tablas.map((tabla) =>
      supabase
        .from(tabla)
        .select('*')
        .eq('user_id', userId)
    )
  );

  resultados.forEach((resultado) => comprobar(resultado.error));

  let [
    cuentasDB,
    movimientosDB,
    categoriasDB,
    presupuestosDB,
    objetivosDB,
    recurrentesDB,
  ] = resultados.map((resultado) => resultado.data || []);

  // Crear o actualizar la cuenta principal.
  if (cuentasDB.length === 0) {
    const cuentaBase = datosIniciales?.cuentaPrincipal || {};

    const cuenta = {
      id: String(cuentaBase.id || 'cuenta-principal'),
      nombre: cuentaBase.nombre || 'Cuenta principal',
      tipo: cuentaBase.tipo || 'Banco',
      saldoInicial: Number(cuentaBase.saldoInicial) || 0,
      icono: cuentaBase.icono || '🏦',
    };

    const registro = {
      id: cuenta.id,
      user_id: userId,
      nombre: cuenta.nombre,
      tipo: cuenta.tipo,
      saldo_inicial: cuenta.saldoInicial,
      icono: cuenta.icono,
    };

    const { error } = await supabase
      .from('cuentas')
      .upsert(registro, { onConflict: 'user_id,id' });

    comprobar(error);

    const { data, error: errorLectura } = await supabase
      .from('cuentas')
      .select('*')
      .eq('user_id', userId);

    comprobar(errorLectura);
    cuentasDB = data || [];
  }

  // Crear o actualizar las categorías iniciales.
  if (categoriasDB.length === 0) {
    const categoriasIniciales = Array.isArray(datosIniciales?.categorias)
      ? datosIniciales.categorias
      : [];

    if (categoriasIniciales.length > 0) {
      const registros = categoriasIniciales.map((categoria) => ({
        id: String(categoria.id),
        user_id: userId,
        nombre: categoria.nombre || 'Otros',
        icono: categoria.icono || '📦',
        subcategorias: categoria.subcategorias || [],
      }));

      const { error } = await supabase
        .from('categorias')
        .upsert(registros, { onConflict: 'user_id,id' });

      comprobar(error);

      const { data, error: errorLectura } = await supabase
        .from('categorias')
        .select('*')
        .eq('user_id', userId);

      comprobar(errorLectura);
      categoriasDB = data || [];
    }
  }

  // Convertir las cuentas de Supabase al formato de React.
  const cuentas = cuentasDB.map((cuenta) => ({
    id: String(cuenta.id),
    nombre: cuenta.nombre,
    tipo: cuenta.tipo,
    saldoInicial: Number(cuenta.saldo_inicial) || 0,
    icono: cuenta.icono || '🏦',
  }));

  // Convertir los movimientos al formato de React.
  const movimientos = movimientosDB.map((movimiento) => ({
    id: String(movimiento.id),
    tipo: movimiento.tipo,
    concepto: movimiento.descripcion || '',
    categoria: movimiento.categoria || '',
    subcategoria: movimiento.subcategoria || '',
    cantidad: Number(movimiento.cantidad) || 0,
    fecha: movimiento.fecha,
    cuentaId: movimiento.cuenta_id || cuentas[0]?.id,
  }));

  // Convertir las categorías al formato de React.
  const categorias = categoriasDB.map((categoria) => ({
    id: String(categoria.id),
    nombre: categoria.nombre,
    icono: categoria.icono || '📦',
    subcategorias: Array.isArray(categoria.subcategorias)
      ? categoria.subcategorias
      : [],
  }));

  // Reconstruir los presupuestos.
  const presupuestos = {};

  presupuestosDB.forEach((presupuesto) => {
    if (!presupuestos[presupuesto.mes]) {
      presupuestos[presupuesto.mes] = {};
    }

    presupuestos[presupuesto.mes][presupuesto.categoria] =
      Number(presupuesto.limite) || 0;
  });

  // Convertir los objetivos de ahorro.
  const objetivos = objetivosDB.map((objetivo) => ({
    id: String(objetivo.id),
    nombre: objetivo.nombre,
    meta: Number(objetivo.objetivo) || 0,
    ahorrado: Number(objetivo.ahorrado) || 0,
    fechaObjetivo: objetivo.fecha_objetivo || null,
  }));

  // Convertir los movimientos recurrentes.
  const recurrentes = recurrentesDB.map((recurrente) => ({
    id: String(recurrente.id),
    concepto: recurrente.nombre || '',
    tipo: recurrente.tipo,
    cantidad: Number(recurrente.cantidad) || 0,
    categoria: recurrente.categoria || '',
    subcategoria: recurrente.subcategoria || '',
    frecuencia: recurrente.frecuencia,
    proximaFecha: recurrente.fecha,
    cuentaId: recurrente.cuenta_id || cuentas[0]?.id,
    activa: recurrente.activa !== false,
    pausada: recurrente.pausada === true,
  }));

  return {
    cuentas,
    movimientos,
    categorias,
    presupuestos,
    objetivos,
    recurrentes,
  };
}

// Guardar o actualizar un movimiento.
export async function guardarMovimientoDB(userId, movimiento) {
  const registro = {
    id: String(movimiento.id),
    user_id: userId,
    tipo: movimiento.tipo,
    cantidad: Number(movimiento.cantidad) || 0,
    categoria: movimiento.categoria || '',
    subcategoria: movimiento.subcategoria || '',
    descripcion: movimiento.concepto || '',
    fecha: movimiento.fecha,
    cuenta_id: movimiento.cuentaId || null,
  };

  const { error } = await supabase
    .from('movimientos')
    .upsert(registro, { onConflict: 'user_id,id' });

  comprobar(error);
}

// Eliminar un movimiento.
export async function eliminarMovimientoDB(userId, id) {
  const { error } = await supabase
    .from('movimientos')
    .delete()
    .eq('user_id', userId)
    .eq('id', String(id));

  comprobar(error);
}

// Guardar o actualizar una cuenta.
export async function guardarCuentaDB(userId, cuenta) {
  const registro = {
    id: String(cuenta.id),
    user_id: userId,
    nombre: cuenta.nombre || 'Cuenta principal',
    tipo: cuenta.tipo || 'Banco',
    saldo_inicial: Number(cuenta.saldoInicial) || 0,
    icono: cuenta.icono || '🏦',
  };

  const { error } = await supabase
    .from('cuentas')
    .upsert(registro, { onConflict: 'user_id,id' });

  comprobar(error);
}

// Eliminar una cuenta.
export async function eliminarCuentaDB(userId, id) {
  const { error } = await supabase
    .from('cuentas')
    .delete()
    .eq('user_id', userId)
    .eq('id', String(id));

  comprobar(error);
}

// Guardar o actualizar una categoría.
export async function guardarCategoriaDB(userId, categoria) {
  const registro = {
    id: String(categoria.id),
    user_id: userId,
    nombre: categoria.nombre || 'Otros',
    icono: categoria.icono || '📦',
    subcategorias: categoria.subcategorias || [],
  };

  const { error } = await supabase
    .from('categorias')
    .upsert(registro, { onConflict: 'user_id,id' });

  comprobar(error);
}

// Eliminar una categoría.
export async function eliminarCategoriaDB(userId, id) {
  const { error } = await supabase
    .from('categorias')
    .delete()
    .eq('user_id', userId)
    .eq('id', String(id));

  comprobar(error);
}

// Guardar o actualizar un objetivo de ahorro.
export async function guardarObjetivoDB(userId, objetivo) {
  const registro = {
    id: String(objetivo.id),
    user_id: userId,
    nombre: objetivo.nombre,
    objetivo: Number(objetivo.meta) || 0,
    ahorrado: Number(objetivo.ahorrado) || 0,
    fecha_objetivo: objetivo.fechaObjetivo || null,
  };

  const { error } = await supabase
    .from('objetivos')
    .upsert(registro, { onConflict: 'user_id,id' });

  comprobar(error);
}

// Eliminar un objetivo.
export async function eliminarObjetivoDB(userId, id) {
  const { error } = await supabase
    .from('objetivos')
    .delete()
    .eq('user_id', userId)
    .eq('id', String(id));

  comprobar(error);
}

// Guardar o actualizar una recurrencia.
export async function guardarRecurrenteDB(userId, recurrente) {
  const registro = {
    id: String(recurrente.id),
    user_id: userId,
    nombre: recurrente.concepto || '',
    tipo: recurrente.tipo,
    cantidad: Number(recurrente.cantidad) || 0,
    categoria: recurrente.categoria || '',
    subcategoria: recurrente.subcategoria || '',
    frecuencia: recurrente.frecuencia,
    fecha: recurrente.proximaFecha,
    cuenta_id: recurrente.cuentaId || null,
    activa: recurrente.activa !== false,
    pausada: recurrente.pausada === true,
  };

  const { error } = await supabase
    .from('recurrentes')
    .upsert(registro, { onConflict: 'user_id,id' });

  comprobar(error);
}

// Eliminar una recurrencia.
export async function eliminarRecurrenteDB(userId, id) {
  const { error } = await supabase
    .from('recurrentes')
    .delete()
    .eq('user_id', userId)
    .eq('id', String(id));

  comprobar(error);
}

// Guardar o actualizar un presupuesto mensual.
export async function guardarPresupuestoDB(
  userId,
  mes,
  categoria,
  cantidad
) {
  const registro = {
    id: `${mes}::${categoria}`,
    user_id: userId,
    mes,
    categoria,
    limite: Number(cantidad) || 0,
  };

  const { error } = await supabase
    .from('presupuestos')
    .upsert(registro, { onConflict: 'user_id,id' });

  comprobar(error);
}

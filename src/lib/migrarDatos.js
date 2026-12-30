
import { supabase } from './supabase';

export async function migrarDatos(archivo) {
  // Comprobar que hay una sesión iniciada
  const {
    data: { user },
    error: errorUsuario,
  } = await supabase.auth.getUser();

  if (errorUsuario || !user) {
    throw new Error('No se ha encontrado una sesión activa.');
  }

  // Leer la copia de seguridad
  let copia;

  try {
    copia = JSON.parse(await archivo.text());
  } catch {
    throw new Error('El archivo de seguridad no es un JSON válido.');
  }

  const datos = {
    cuentas: copia['mis-finanzas-cuentas'] || [],
    movimientos: copia['mis-finanzas-movimientos'] || [],
    categorias: copia['mis-finanzas-categorias'] || [],
    presupuestos: copia['mis-finanzas-presupuestos'] || {},
    objetivos: copia['mis-finanzas-objetivos'] || [],
    recurrentes: copia['mis-finanzas-recurrentes'] || [],
  };

  // Eliminar duplicados por identificador
  function quitarDuplicados(lista) {
    return [
      ...new Map(
        lista.map((item) => [String(item.id), item])
      ).values(),
    ];
  }

  // Importar registros asociados al usuario conectado
  async function importar(tabla, filas) {
    if (!filas.length) return;

    const registros = quitarDuplicados(filas).map((fila) => ({
      ...fila,
      user_id: user.id,
    }));

    const { error } = await supabase
      .from(tabla)
      .upsert(registros, {
        onConflict: 'user_id,id',
      });

    if (error) {
      throw new Error(
        `Error importando ${tabla}: ${error.message}`
      );
    }
  }

  // 1. CUENTAS
  await importar(
    'cuentas',
    datos.cuentas.map((cuenta) => ({
      id: String(cuenta.id),
      nombre: cuenta.nombre,
      tipo: cuenta.tipo,
      saldo_inicial: Number(cuenta.saldoInicial || 0),
      icono: cuenta.icono || '🏦',
    }))
  );

  // 2. CATEGORÍAS
  await importar(
    'categorias',
    datos.categorias.map((categoria) => ({
      id: String(categoria.id),
      nombre: categoria.nombre,
      icono: categoria.icono || '📦',
      subcategorias: categoria.subcategorias || [],
    }))
  );

  // 3. MOVIMIENTOS
  await importar(
    'movimientos',
    datos.movimientos.map((movimiento) => ({
      id: String(movimiento.id),
      tipo: movimiento.tipo,
      cantidad: Number(movimiento.cantidad),
      categoria: movimiento.categoria,
      subcategoria: movimiento.subcategoria || '',
      descripcion: movimiento.concepto || '',
      fecha: movimiento.fecha,
      cuenta_id: movimiento.cuentaId
        ? String(movimiento.cuentaId)
        : null,
    }))
  );

  // 4. PRESUPUESTOS
  const presupuestos = Object.entries(datos.presupuestos)
    .flatMap(([mes, categorias]) =>
      Object.entries(categorias || {}).map(
        ([categoria, limite]) => ({
          id: `${mes}-${categoria}`,
          categoria,
          limite: Number(limite),
          mes,
        })
      )
    );

  await importar('presupuestos', presupuestos);

  // 5. OBJETIVOS
  await importar(
    'objetivos',
    datos.objetivos.map((objetivo) => ({
      id: String(objetivo.id),
      nombre: objetivo.nombre,
      objetivo: Number(
        objetivo.meta || objetivo.objetivo || 0
      ),
      ahorrado: Number(objetivo.ahorrado || 0),
      fecha_objetivo:
        objetivo.fechaObjetivo ||
        objetivo.fecha_objetivo ||
        null,
    }))
  );

  // 6. MOVIMIENTOS RECURRENTES
  await importar(
    'recurrentes',
    datos.recurrentes.map((recurrente) => ({
      id: String(recurrente.id),
      nombre:
        recurrente.concepto ||
        recurrente.nombre ||
        '',
      tipo: recurrente.tipo,
      cantidad: Number(recurrente.cantidad),
      categoria: recurrente.categoria,
      subcategoria: recurrente.subcategoria || '',
      frecuencia: recurrente.frecuencia,
      fecha:
        recurrente.proximaFecha ||
        recurrente.fecha,
      cuenta_id: recurrente.cuentaId
        ? String(recurrente.cuentaId)
        : null,
      activa: recurrente.activa !== false,
      pausada: Boolean(recurrente.pausada),
    }))
  );

  return {
    cuentas: quitarDuplicados(datos.cuentas).length,
    movimientos: quitarDuplicados(datos.movimientos).length,
    categorias: quitarDuplicados(datos.categorias).length,
    presupuestos: presupuestos.length,
    objetivos: datos.objetivos.length,
    recurrentes: quitarDuplicados(datos.recurrentes).length,
  };
}

// Constantes del Sistema de Fondo Revolvente

// Monto máximo permitido
export const MAX_AMOUNT = 75000;

// Mínimo de cotizaciones requeridas
export const MIN_QUOTES = 3;

// Roles del sistema
export const ROLES = {
  ADMIN: 'ADMIN',
  COMPRADOR_DSA: 'COMPRADOR_DSA',
  MIEMBRO_CAA: 'MIEMBRO_CAA',
  FINANZAS: 'FINANZAS',
  ALMACEN: 'ALMACEN',
  CONSULTA_DSA: 'CONSULTA_DSA',
} as const;

export const ROLE_LABELS: Record<string, string> = {
  ADMIN: 'Administrador',
  COMPRADOR_DSA: 'Comprador DSA',
  MIEMBRO_CAA: 'Miembro CAA',
  FINANZAS: 'Recursos Financieros',
  ALMACEN: 'Almacén',
  CONSULTA_DSA: 'Consulta DSA',
};

// Permisos por módulo
export const MODULE_PERMISSIONS = {
  DASHBOARD: ['ADMIN', 'COMPRADOR_DSA', 'CONSULTA_DSA'],
  SOLICITUDES: ['ADMIN', 'COMPRADOR_DSA', 'MIEMBRO_CAA', 'CONSULTA_DSA'],
  NUEVA_SOLICITUD: ['ADMIN', 'COMPRADOR_DSA'],
  PROVEEDORES: ['ADMIN', 'COMPRADOR_DSA'],
  COTIZACIONES: ['ADMIN', 'COMPRADOR_DSA'],
  HITOS: ['ADMIN', 'COMPRADOR_DSA', 'MIEMBRO_CAA', 'FINANZAS', 'ALMACEN', 'CONSULTA_DSA'],
  VALIDACION_FISCAL: ['ADMIN', 'FINANZAS'],
  REPORTES: ['ADMIN', 'COMPRADOR_DSA', 'MIEMBRO_CAA', 'FINANZAS', 'ALMACEN', 'CONSULTA_DSA'],
  ADMINISTRACION: ['ADMIN'],
};

// Estados del sistema
export const REQUEST_STATUS = {
  // Fase 1: Recepción y Validación Inicial
  RECEPCIONADO: 'RECEPCIONADO',
  EN_VALIDACION_INICIAL: 'EN_VALIDACION_INICIAL',
  VALIDADO_INICIALMENTE: 'VALIDADO_INICIALMENTE',
  RECHAZADO_INICIAL: 'RECHAZADO_INICIAL',
  
  // Fase 2: Autorización CAA
  EN_AUTORIZACION_CAA: 'EN_AUTORIZACION_CAA',
  AUTORIZADO_CAA: 'AUTORIZADO_CAA',
  RECHAZADO_CAA: 'RECHAZADO_CAA',
  
  // Fase 3: Estudio de Mercado / Cotización
  EN_COTIZACION: 'EN_COTIZACION',
  COTIZACIONES_COMPLETAS: 'COTIZACIONES_COMPLETAS',
  EN_SELECCION_PROVEEDOR: 'EN_SELECCION_PROVEEDOR',
  
  // Fase 4: Generación de Pedido
  ORDEN_COMPRA_GENERADA: 'ORDEN_COMPRA_GENERADA',
  ORDEN_COMPRA_ENVIADA: 'ORDEN_COMPRA_ENVIADA',
  
  // Fase 5: Entrega de Bienes
  EN_ENTREGA: 'EN_ENTREGA',
  ENTREGA_PARCIAL: 'ENTREGA_PARCIAL',
  ENTREGA_COMPLETA: 'ENTREGA_COMPLETA',
  
  // Fase 6: Validación Fiscal
  EN_VALIDACION_CFDI: 'EN_VALIDACION_CFDI',
  CFDI_VALIDADO: 'CFDI_VALIDADO',
  CFDI_RECHAZADO: 'CFDI_RECHAZADO',
  
  // Fase 7: Pago
  EN_PAGO: 'EN_PAGO',
  PAGO_PROCESADO: 'PAGO_PROCESADO',
  
  // Fase 8: Cierre
  CERRADO: 'CERRADO',
  CANCELADO: 'CANCELADO',
} as const;

// Fases del proceso
export const REQUEST_PHASES = {
  RECEPCION: 'RECEPCION',
  AUTORIZACION_CAA: 'AUTORIZACION_CAA',
  COTIZACION: 'COTIZACION',
  ORDEN_COMPRA: 'ORDEN_COMPRA',
  ENTREGA: 'ENTREGA',
  VALIDACION_FISCAL: 'VALIDACION_FISCAL',
  PAGO: 'PAGO',
  CIERRE: 'CIERRE',
} as const;

// Información de fases con colores
export const PHASE_INFO: Record<string, { name: string; color: string; bgColor: string; order: number }> = {
  RECEPCION: { name: 'Recepción y Validación', color: 'text-blue-600', bgColor: 'bg-blue-100', order: 1 },
  AUTORIZACION_CAA: { name: 'Autorización CAA', color: 'text-yellow-600', bgColor: 'bg-yellow-100', order: 2 },
  COTIZACION: { name: 'Estudio de Mercado', color: 'text-cyan-600', bgColor: 'bg-cyan-100', order: 3 },
  ORDEN_COMPRA: { name: 'Orden de Compra', color: 'text-orange-600', bgColor: 'bg-orange-100', order: 4 },
  ENTREGA: { name: 'Entrega de Bienes', color: 'text-green-600', bgColor: 'bg-green-100', order: 5 },
  VALIDACION_FISCAL: { name: 'Validación Fiscal', color: 'text-purple-600', bgColor: 'bg-purple-100', order: 6 },
  PAGO: { name: 'Pago', color: 'text-emerald-600', bgColor: 'bg-emerald-100', order: 7 },
  CIERRE: { name: 'Cierre', color: 'text-slate-600', bgColor: 'bg-slate-100', order: 8 },
};

// Labels de estados
export const STATUS_LABELS: Record<string, string> = {
  RECEPCIONADO: 'Recepcionado',
  EN_VALIDACION_INICIAL: 'En Validación Inicial',
  VALIDADO_INICIALMENTE: 'Validado Inicialmente',
  RECHAZADO_INICIAL: 'Rechazado Inicial',
  EN_AUTORIZACION_CAA: 'En Autorización CAA',
  AUTORIZADO_CAA: 'Autorizado por CAA',
  RECHAZADO_CAA: 'Rechazado por CAA',
  EN_COTIZACION: 'En Cotización',
  COTIZACIONES_COMPLETAS: 'Cotizaciones Completas',
  EN_SELECCION_PROVEEDOR: 'En Selección de Proveedor',
  ORDEN_COMPRA_GENERADA: 'Orden de Compra Generada',
  ORDEN_COMPRA_ENVIADA: 'Orden de Compra Enviada',
  EN_ENTREGA: 'En Entrega',
  ENTREGA_PARCIAL: 'Entrega Parcial',
  ENTREGA_COMPLETA: 'Entrega Completa',
  EN_VALIDACION_CFDI: 'En Validación CFDI',
  CFDI_VALIDADO: 'CFDI Validado',
  CFDI_RECHAZADO: 'CFDI Rechazado',
  EN_PAGO: 'En Pago',
  PAGO_PROCESADO: 'Pago Procesado',
  CERRADO: 'Cerrado',
  CANCELADO: 'Cancelado',
};

// Colores de estados
export const STATUS_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  RECEPCIONADO: { bg: 'bg-slate-100', text: 'text-slate-700', border: 'border-slate-300' },
  EN_VALIDACION_INICIAL: { bg: 'bg-blue-100', text: 'text-blue-700', border: 'border-blue-300' },
  VALIDADO_INICIALMENTE: { bg: 'bg-blue-100', text: 'text-blue-700', border: 'border-blue-300' },
  RECHAZADO_INICIAL: { bg: 'bg-red-100', text: 'text-red-700', border: 'border-red-300' },
  EN_AUTORIZACION_CAA: { bg: 'bg-yellow-100', text: 'text-yellow-700', border: 'border-yellow-300' },
  AUTORIZADO_CAA: { bg: 'bg-yellow-100', text: 'text-yellow-700', border: 'border-yellow-300' },
  RECHAZADO_CAA: { bg: 'bg-red-100', text: 'text-red-700', border: 'border-red-300' },
  EN_COTIZACION: { bg: 'bg-cyan-100', text: 'text-cyan-700', border: 'border-cyan-300' },
  COTIZACIONES_COMPLETAS: { bg: 'bg-cyan-100', text: 'text-cyan-700', border: 'border-cyan-300' },
  EN_SELECCION_PROVEEDOR: { bg: 'bg-cyan-100', text: 'text-cyan-700', border: 'border-cyan-300' },
  ORDEN_COMPRA_GENERADA: { bg: 'bg-orange-100', text: 'text-orange-700', border: 'border-orange-300' },
  ORDEN_COMPRA_ENVIADA: { bg: 'bg-orange-100', text: 'text-orange-700', border: 'border-orange-300' },
  EN_ENTREGA: { bg: 'bg-green-100', text: 'text-green-700', border: 'border-green-300' },
  ENTREGA_PARCIAL: { bg: 'bg-green-100', text: 'text-green-700', border: 'border-green-300' },
  ENTREGA_COMPLETA: { bg: 'bg-green-100', text: 'text-green-700', border: 'border-green-300' },
  EN_VALIDACION_CFDI: { bg: 'bg-purple-100', text: 'text-purple-700', border: 'border-purple-300' },
  CFDI_VALIDADO: { bg: 'bg-purple-100', text: 'text-purple-700', border: 'border-purple-300' },
  CFDI_RECHAZADO: { bg: 'bg-red-100', text: 'text-red-700', border: 'border-red-300' },
  EN_PAGO: { bg: 'bg-emerald-100', text: 'text-emerald-700', border: 'border-emerald-300' },
  PAGO_PROCESADO: { bg: 'bg-emerald-100', text: 'text-emerald-700', border: 'border-emerald-300' },
  CERRADO: { bg: 'bg-slate-100', text: 'text-slate-700', border: 'border-slate-300' },
  CANCELADO: { bg: 'bg-red-100', text: 'text-red-700', border: 'border-red-300' },
};

// Tipos de bienes/servicios
export const ASSET_TYPES = {
  MATERIAL: 'Material',
  SERVICIO: 'Servicio',
  EQUIPO: 'Equipo',
} as const;

// Hitos del proceso
export const MILESTONES = {
  // Fase 1: Recepción
  RECEPCION_OFICIO: { name: 'Recepción del Oficio', phase: 'RECEPCION' },
  VALIDACION_DOCUMENTACION: { name: 'Validación de Documentación', phase: 'RECEPCION' },
  ASIGNACION_COMPRADOR: { name: 'Asignación de Comprador', phase: 'RECEPCION' },
  
  // Fase 2: Autorización CAA
  ENVIO_CAA: { name: 'Envío a CAA', phase: 'AUTORIZACION_CAA' },
  REVISION_CAA: { name: 'Revisión CAA', phase: 'AUTORIZACION_CAA' },
  AUTORIZACION_CAA: { name: 'Autorización CAA', phase: 'AUTORIZACION_CAA' },
  RECHAZO_CAA: { name: 'Rechazo CAA', phase: 'AUTORIZACION_CAA' },
  
  // Fase 3: Cotización
  SOLICITUD_COTIZACIONES: { name: 'Solicitud de Cotizaciones', phase: 'COTIZACION' },
  RECEPCION_COTIZACION_1: { name: 'Recepción Cotización 1', phase: 'COTIZACION' },
  RECEPCION_COTIZACION_2: { name: 'Recepción Cotización 2', phase: 'COTIZACION' },
  RECEPCION_COTIZACION_3: { name: 'Recepción Cotización 3', phase: 'COTIZACION' },
  CUADRO_COMPARATIVO: { name: 'Cuadro Comparativo', phase: 'COTIZACION' },
  SELECCION_PROVEEDOR: { name: 'Selección de Proveedor', phase: 'COTIZACION' },
  
  // Fase 4: Orden de compra
  GENERACION_ORDEN: { name: 'Generación de Orden', phase: 'ORDEN_COMPRA' },
  ENVIO_ORDEN_PROVEEDOR: { name: 'Envío de Orden al Proveedor', phase: 'ORDEN_COMPRA' },
  CONFIRMACION_PROVEEDOR: { name: 'Confirmación del Proveedor', phase: 'ORDEN_COMPRA' },
  
  // Fase 5: Entrega
  SEGUIMIENTO_ENTREGA: { name: 'Seguimiento de Entrega', phase: 'ENTREGA' },
  RECEPCION_ALMACEN: { name: 'Recepción en Almacén', phase: 'ENTREGA' },
  VERIFICACION_CALIDAD: { name: 'Verificación de Calidad', phase: 'ENTREGA' },
  
  // Fase 6: Validación fiscal
  CARGA_CFDI: { name: 'Carga de CFDI', phase: 'VALIDACION_FISCAL' },
  VALIDACION_SAT: { name: 'Validación ante SAT', phase: 'VALIDACION_FISCAL' },
  CONFIRMACION_CFDI: { name: 'Confirmación de CFDI', phase: 'VALIDACION_FISCAL' },
  
  // Fase 7: Pago
  TRAMITE_PAGO: { name: 'Trámite de Pago', phase: 'PAGO' },
  AUTORIZACION_PAGO: { name: 'Autorización de Pago', phase: 'PAGO' },
  TRANSFERENCIA_REALIZADA: { name: 'Transferencia Realizada', phase: 'PAGO' },
  
  // Fase 8: Cierre
  COMPLEMENTO_PAGO: { name: 'Complemento de Pago', phase: 'CIERRE' },
  CIERRE_EXPEDIENTE: { name: 'Cierre de Expediente', phase: 'CIERRE' },
  ARCHIVADO: { name: 'Archivado', phase: 'CIERRE' },
} as const;

// Unidades de medida
export const UNITS = [
  'PZA', 'KG', 'L', 'M', 'M2', 'M3', 'SET', 'PAQUETE', 'CAJA', 'ROLLO', 'PAR', 'JUEGO', 'BOLSA', 'FRASCO', 'TUBO', 'CJ'
] as const;

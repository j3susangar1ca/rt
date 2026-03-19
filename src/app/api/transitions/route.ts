import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { RequestStatus, RequestPhase, MilestoneType } from '@prisma/client';

// Transiciones válidas según el estado actual
const VALID_TRANSITIONS: Record<string, { nextStatus: RequestStatus; nextPhase?: RequestPhase; milestone?: MilestoneType }[]> = {
  'RECEPCIONADO': [
    { nextStatus: 'EN_VALIDACION_INICIAL' as RequestStatus, nextPhase: 'RECEPCION' as RequestPhase },
    { nextStatus: 'CANCELADO' as RequestStatus }
  ],
  'EN_VALIDACION_INICIAL': [
    { nextStatus: 'VALIDADO_INICIALMENTE' as RequestStatus, milestone: 'VALIDACION_DOCUMENTACION' as MilestoneType },
    { nextStatus: 'RECHAZADO_INICIAL' as RequestStatus },
  ],
  'VALIDADO_INICIALMENTE': [
    { nextStatus: 'EN_AUTORIZACION_CAA' as RequestStatus, nextPhase: 'AUTORIZACION_CAA' as RequestPhase, milestone: 'ENVIO_CAA' as MilestoneType },
  ],
  'RECHAZADO_INICIAL': [
    { nextStatus: 'CANCELADO' as RequestStatus },
  ],
  'EN_AUTORIZACION_CAA': [
    { nextStatus: 'AUTORIZADO_CAA' as RequestStatus, milestone: 'AUTORIZACION_CAA' as MilestoneType },
    { nextStatus: 'RECHAZADO_CAA' as RequestStatus, milestone: 'RECHAZO_CAA' as MilestoneType },
  ],
  'AUTORIZADO_CAA': [
    { nextStatus: 'EN_COTIZACION' as RequestStatus, nextPhase: 'COTIZACION' as RequestPhase, milestone: 'SOLICITUD_COTIZACIONES' as MilestoneType },
  ],
  'RECHAZADO_CAA': [
    { nextStatus: 'CANCELADO' as RequestStatus },
  ],
  'EN_COTIZACION': [
    { nextStatus: 'COTIZACIONES_COMPLETAS' as RequestStatus },
  ],
  'COTIZACIONES_COMPLETAS': [
    { nextStatus: 'EN_SELECCION_PROVEEDOR' as RequestStatus, milestone: 'CUADRO_COMPARATIVO' as MilestoneType },
  ],
  'EN_SELECCION_PROVEEDOR': [
    { nextStatus: 'ORDEN_COMPRA_GENERADA' as RequestStatus, nextPhase: 'ORDEN_COMPRA' as RequestPhase, milestone: 'SELECCION_PROVEEDOR' as MilestoneType },
  ],
  'ORDEN_COMPRA_GENERADA': [
    { nextStatus: 'ORDEN_COMPRA_ENVIADA' as RequestStatus, milestone: 'ENVIO_ORDEN_PROVEEDOR' as MilestoneType },
  ],
  'ORDEN_COMPRA_ENVIADA': [
    { nextStatus: 'EN_ENTREGA' as RequestStatus, nextPhase: 'ENTREGA' as RequestPhase },
  ],
  'EN_ENTREGA': [
    { nextStatus: 'ENTREGA_PARCIAL' as RequestStatus },
    { nextStatus: 'ENTREGA_COMPLETA' as RequestStatus, milestone: 'RECEPCION_ALMACEN' as MilestoneType },
  ],
  'ENTREGA_PARCIAL': [
    { nextStatus: 'ENTREGA_COMPLETA' as RequestStatus, milestone: 'RECEPCION_ALMACEN' as MilestoneType },
  ],
  'ENTREGA_COMPLETA': [
    { nextStatus: 'EN_VALIDACION_CFDI' as RequestStatus, nextPhase: 'VALIDACION_FISCAL' as RequestPhase, milestone: 'CARGA_CFDI' as MilestoneType },
  ],
  'EN_VALIDACION_CFDI': [
    { nextStatus: 'CFDI_VALIDADO' as RequestStatus, milestone: 'VALIDACION_SAT' as MilestoneType },
    { nextStatus: 'CFDI_RECHAZADO' as RequestStatus },
  ],
  'CFDI_RECHAZADO': [
    { nextStatus: 'EN_VALIDACION_CFDI' as RequestStatus },
  ],
  'CFDI_VALIDADO': [
    { nextStatus: 'EN_PAGO' as RequestStatus, nextPhase: 'PAGO' as RequestPhase, milestone: 'TRAMITE_PAGO' as MilestoneType },
  ],
  'EN_PAGO': [
    { nextStatus: 'PAGO_PROCESADO' as RequestStatus, milestone: 'TRANSFERENCIA_REALIZADA' as MilestoneType },
  ],
  'PAGO_PROCESADO': [
    { nextStatus: 'CERRADO' as RequestStatus, nextPhase: 'CIERRE' as RequestPhase, milestone: 'CIERRE_EXPEDIENTE' as MilestoneType },
  ],
};

// GET - Obtener transiciones válidas para un estado
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') as RequestStatus;

    if (!status) {
      return NextResponse.json(VALID_TRANSITIONS);
    }

    const transitions = VALID_TRANSITIONS[status] || [];

    return NextResponse.json({
      currentStatus: status,
      availableTransitions: transitions
    });

  } catch (error) {
    console.error('Error al obtener transiciones:', error);
    return NextResponse.json(
      { error: 'Error al obtener transiciones' },
      { status: 500 }
    );
  }
}

// POST - Ejecutar transición de estado
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { requestId, newStatus, userId, notes } = body;

    if (!requestId || !newStatus || !userId) {
      return NextResponse.json(
        { error: 'ID de solicitud, nuevo estado y usuario son requeridos' },
        { status: 400 }
      );
    }

    // Obtener solicitud actual
    const currentRequest = await db.request.findUnique({
      where: { id: requestId }
    });

    if (!currentRequest) {
      return NextResponse.json(
        { error: 'Solicitud no encontrada' },
        { status: 404 }
      );
    }

    // Verificar si la transición es válida
    const validTransitions = VALID_TRANSITIONS[currentRequest.status] || [];
    const transition = validTransitions.find(t => t.nextStatus === newStatus);

    if (!transition) {
      return NextResponse.json(
        { error: `Transición no válida de ${currentRequest.status} a ${newStatus}` },
        { status: 400 }
      );
    }

    // Preparar datos de actualización
    const updateData: Record<string, unknown> = {
      status: newStatus,
    };

    if (transition.nextPhase) {
      updateData.phase = transition.nextPhase;
    }

    if (newStatus === 'CERRADO' || newStatus === 'CANCELADO') {
      updateData.closedAt = new Date();
    }

    // Actualizar solicitud
    const updatedRequest = await db.request.update({
      where: { id: requestId },
      data: updateData
    });

    // Crear transición de estado
    await db.stateTransition.create({
      data: {
        requestId,
        fromStatus: currentRequest.status,
        toStatus: newStatus,
        userId,
        notes
      }
    });

    // Crear hito si aplica
    if (transition.milestone) {
      await db.milestone.create({
        data: {
          requestId,
          type: transition.milestone,
          phase: transition.nextPhase || currentRequest.phase,
          completed: true,
          completedAt: new Date(),
          userId,
          notes
        }
      });
    }

    // Crear notificación
    await db.notification.create({
      data: {
        userId: currentRequest.createdById,
        type: 'STATUS_CHANGE',
        title: 'Cambio de Estado',
        message: `La solicitud ${currentRequest.folio} cambió a ${newStatus}`,
        requestId
      }
    });

    return NextResponse.json(updatedRequest);

  } catch (error) {
    console.error('Error al ejecutar transición:', error);
    return NextResponse.json(
      { error: 'Error al ejecutar transición' },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { MilestoneType, RequestPhase } from '@prisma/client';

// GET - Listar hitos
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const requestId = searchParams.get('requestId');

    if (!requestId) {
      return NextResponse.json(
        { error: 'ID de solicitud requerido' },
        { status: 400 }
      );
    }

    const milestones = await db.milestone.findMany({
      where: { requestId },
      include: {
        user: { select: { id: true, name: true, username: true } }
      },
      orderBy: { createdAt: 'asc' }
    });

    return NextResponse.json(milestones);

  } catch (error) {
    console.error('Error al obtener hitos:', error);
    return NextResponse.json(
      { error: 'Error al obtener hitos' },
      { status: 500 }
    );
  }
}

// POST - Registrar hito
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { requestId, type, notes, userId } = body;

    if (!requestId || !type || !userId) {
      return NextResponse.json(
        { error: 'Solicitud, tipo de hito y usuario son requeridos' },
        { status: 400 }
      );
    }

    // Determinar fase basada en el tipo de hito
    const phaseMap: Record<string, RequestPhase> = {
      'RECEPCION_OFICIO': 'RECEPCION',
      'VALIDACION_DOCUMENTACION': 'RECEPCION',
      'ASIGNACION_COMPRADOR': 'RECEPCION',
      'ENVIO_CAA': 'AUTORIZACION_CAA',
      'REVISION_CAA': 'AUTORIZACION_CAA',
      'AUTORIZACION_CAA': 'AUTORIZACION_CAA',
      'RECHAZO_CAA': 'AUTORIZACION_CAA',
      'SOLICITUD_COTIZACIONES': 'COTIZACION',
      'RECEPCION_COTIZACION_1': 'COTIZACION',
      'RECEPCION_COTIZACION_2': 'COTIZACION',
      'RECEPCION_COTIZACION_3': 'COTIZACION',
      'CUADRO_COMPARATIVO': 'COTIZACION',
      'SELECCION_PROVEEDOR': 'COTIZACION',
      'GENERACION_ORDEN': 'ORDEN_COMPRA',
      'ENVIO_ORDEN_PROVEEDOR': 'ORDEN_COMPRA',
      'CONFIRMACION_PROVEEDOR': 'ORDEN_COMPRA',
      'SEGUIMIENTO_ENTREGA': 'ENTREGA',
      'RECEPCION_ALMACEN': 'ENTREGA',
      'VERIFICACION_CALIDAD': 'ENTREGA',
      'CARGA_CFDI': 'VALIDACION_FISCAL',
      'VALIDACION_SAT': 'VALIDACION_FISCAL',
      'CONFIRMACION_CFDI': 'VALIDACION_FISCAL',
      'TRAMITE_PAGO': 'PAGO',
      'AUTORIZACION_PAGO': 'PAGO',
      'TRANSFERENCIA_REALIZADA': 'PAGO',
      'COMPLEMENTO_PAGO': 'CIERRE',
      'CIERRE_EXPEDIENTE': 'CIERRE',
      'ARCHIVADO': 'CIERRE',
    };

    const phase = phaseMap[type] || 'RECEPCION';

    // Crear o actualizar hito
    const milestone = await db.milestone.upsert({
      where: {
        requestId_type: {
          requestId,
          type: type as MilestoneType
        }
      },
      create: {
        requestId,
        type: type as MilestoneType,
        phase,
        completed: true,
        completedAt: new Date(),
        notes,
        userId
      },
      update: {
        completed: true,
        completedAt: new Date(),
        notes,
        userId
      },
      include: {
        user: { select: { id: true, name: true } }
      }
    });

    // Actualizar fase de la solicitud si es necesario
    await db.request.update({
      where: { id: requestId },
      data: { phase }
    });

    return NextResponse.json(milestone, { status: 201 });

  } catch (error) {
    console.error('Error al registrar hito:', error);
    return NextResponse.json(
      { error: 'Error al registrar hito' },
      { status: 500 }
    );
  }
}

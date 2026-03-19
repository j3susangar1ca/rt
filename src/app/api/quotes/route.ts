import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET - Listar cotizaciones
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const requestId = searchParams.get('requestId');

    const where: Record<string, unknown> = {};
    if (requestId) {
      where.requestId = requestId;
    }

    const quotes = await db.quote.findMany({
      where,
      include: {
        provider: true,
        request: {
          select: { folio: true, description: true }
        },
        approvedBy: { select: { id: true, name: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json(quotes);

  } catch (error) {
    console.error('Error al obtener cotizaciones:', error);
    return NextResponse.json(
      { error: 'Error al obtener cotizaciones' },
      { status: 500 }
    );
  }
}

// POST - Crear cotización
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      requestId,
      providerId,
      quoteNumber,
      description,
      totalAmount,
      deliveryDays,
      paymentTerms,
      validityDays,
      documentUrl
    } = body;

    // Validaciones
    if (!requestId || !providerId || !totalAmount) {
      return NextResponse.json(
        { error: 'Solicitud, proveedor y monto son requeridos' },
        { status: 400 }
      );
    }

    // Verificar que la solicitud existe y está en fase de cotización
    const solicitud = await db.request.findUnique({
      where: { id: requestId },
      include: { quotes: true }
    });

    if (!solicitud) {
      return NextResponse.json(
        { error: 'Solicitud no encontrada' },
        { status: 404 }
      );
    }

    // Crear cotización
    const quote = await db.quote.create({
      data: {
        requestId,
        providerId,
        quoteNumber,
        description,
        totalAmount,
        deliveryDays: deliveryDays || 0,
        paymentTerms,
        validityDays,
        documentUrl
      },
      include: {
        provider: true
      }
    });

    // Verificar si ya hay 3 cotizaciones
    const quotesCount = solicitud.quotes.length + 1;
    
    if (quotesCount >= 3) {
      // Actualizar estado de la solicitud
      await db.request.update({
        where: { id: requestId },
        data: { status: 'COTIZACIONES_COMPLETAS' }
      });

      // Crear hito
      await db.milestone.create({
        data: {
          requestId,
          type: 'RECEPCION_COTIZACION_3',
          phase: 'COTIZACION',
          completed: true,
          completedAt: new Date(),
          userId: 'system',
          notes: `Cotización recibida de ${quote.provider.businessName}`
        }
      });
    } else {
      // Crear hito individual
      const milestoneType = quotesCount === 1 ? 'RECEPCION_COTIZACION_1' : 'RECEPCION_COTIZACION_2';
      await db.milestone.create({
        data: {
          requestId,
          type: milestoneType,
          phase: 'COTIZACION',
          completed: true,
          completedAt: new Date(),
          userId: 'system',
          notes: `Cotización recibida de ${quote.provider.businessName}`
        }
      });
    }

    return NextResponse.json(quote, { status: 201 });

  } catch (error) {
    console.error('Error al crear cotización:', error);
    return NextResponse.json(
      { error: 'Error al crear cotización' },
      { status: 500 }
    );
  }
}

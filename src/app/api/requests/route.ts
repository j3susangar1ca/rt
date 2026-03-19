import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { RequestStatus, RequestPhase } from '@prisma/client';

// GET - Listar solicitudes
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || '';
    const phase = searchParams.get('phase') || '';
    const fiscalYear = searchParams.get('fiscalYear') || '';
    const userId = searchParams.get('userId') || '';
    const userRole = searchParams.get('userRole') || '';

    const skip = (page - 1) * limit;

    // Construir filtros
    const where: Record<string, unknown> = {};
    
    if (search) {
      where.OR = [
        { folio: { contains: search } },
        { requestingService: { contains: search } },
        { description: { contains: search } },
      ];
    }

    if (status) {
      where.status = status as RequestStatus;
    }

    if (phase) {
      where.phase = phase as RequestPhase;
    }

    if (fiscalYear) {
      where.fiscalYear = parseInt(fiscalYear);
    }

    // Filtrar por rol de usuario
    if (userRole === 'COMPRADOR_DSA' && userId) {
      where.OR = [
        { createdById: userId },
        { assignedToId: userId },
      ];
    }

    // Obtener total
    const total = await db.request.count({ where });

    // Obtener solicitudes
    const requests = await db.request.findMany({
      where,
      include: {
        createdBy: {
          select: { id: true, name: true, username: true, department: true }
        },
        assignedTo: {
          select: { id: true, name: true, username: true, department: true }
        },
        items: true,
        quotes: {
          select: { id: true, totalAmount: true, isSelected: true, provider: { select: { businessName: true } } }
        },
        milestones: {
          select: { id: true, type: true, completed: true, completedAt: true },
          orderBy: { createdAt: 'desc' },
          take: 5
        },
        _count: {
          select: { documents: true, quotes: true, milestones: true }
        }
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    });

    return NextResponse.json({
      requests,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Error al obtener solicitudes:', error);
    return NextResponse.json(
      { error: 'Error al obtener solicitudes' },
      { status: 500 }
    );
  }
}

// POST - Crear nueva solicitud
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      requestingService,
      officeNumber,
      description,
      assetType,
      fiscalYear,
      items,
      userId,
    } = body;

    // Validaciones
    if (!requestingService || !description || !items?.length) {
      return NextResponse.json(
        { error: 'Faltan campos requeridos' },
        { status: 400 }
      );
    }

    // Calcular monto total
    const totalAmount = items.reduce((sum: number, item: { subtotal: number }) => sum + item.subtotal, 0);

    // Verificar límite
    const exceedsLimit = totalAmount > 75000;

    // Verificar fraccionamiento (códigos de producto repetidos en el mismo ejercicio)
    const productCodes = items.map((item: { productCode?: string }) => item.productCode).filter(Boolean);
    let fragmentationAlert = false;
    let fragmentationDetails = null;

    if (productCodes.length > 0) {
      const existingItems = await db.requestItem.findMany({
        where: {
          productCode: { in: productCodes },
          request: { fiscalYear: fiscalYear || new Date().getFullYear() }
        },
        include: {
          request: { select: { folio: true } }
        }
      });

      if (existingItems.length > 0) {
        fragmentationAlert = true;
        fragmentationDetails = JSON.stringify(
          existingItems.map(item => ({
            productCode: item.productCode,
            folio: item.request.folio
          }))
        );
      }
    }

    // Generar folio
    const year = fiscalYear || new Date().getFullYear();
    const count = await db.request.count({
      where: { fiscalYear: year }
    });
    const folio = `DSA-${year}-${String(count + 1).padStart(3, '0')}`;

    // Crear solicitud
    const newRequest = await db.request.create({
      data: {
        folio,
        requestingService,
        officeNumber,
        description,
        assetType: assetType || 'MATERIAL',
        fiscalYear: year,
        totalAmount,
        exceedsLimit,
        fragmentationAlert,
        fragmentationDetails,
        status: 'RECEPCIONADO' as RequestStatus,
        phase: 'RECEPCION' as RequestPhase,
        createdById: userId,
        items: {
          create: items.map((item: { productCode?: string; description: string; quantity: number; unit: string; estimatedPrice: number; subtotal: number }) => ({
            productCode: item.productCode,
            description: item.description,
            quantity: item.quantity,
            unit: item.unit || 'PZA',
            estimatedPrice: item.estimatedPrice,
            subtotal: item.subtotal,
          }))
        }
      },
      include: {
        items: true,
        createdBy: { select: { id: true, name: true } }
      }
    });

    // Crear hito inicial
    await db.milestone.create({
      data: {
        requestId: newRequest.id,
        type: 'RECEPCION_OFICIO',
        phase: 'RECEPCION',
        completed: true,
        completedAt: new Date(),
        userId: userId,
        notes: 'Solicitud creada'
      }
    });

    // Crear transición de estado
    await db.stateTransition.create({
      data: {
        requestId: newRequest.id,
        fromStatus: null,
        toStatus: 'RECEPCIONADO',
        userId: userId,
        notes: 'Solicitud creada'
      }
    });

    return NextResponse.json(newRequest, { status: 201 });

  } catch (error) {
    console.error('Error al crear solicitud:', error);
    return NextResponse.json(
      { error: 'Error al crear solicitud' },
      { status: 500 }
    );
  }
}

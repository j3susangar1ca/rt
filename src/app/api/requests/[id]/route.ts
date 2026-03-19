import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { RequestStatus, RequestPhase } from '@prisma/client';

// GET - Obtener solicitud por ID
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const solicitud = await db.request.findUnique({
      where: { id },
      include: {
        createdBy: {
          select: { id: true, name: true, username: true, department: true, email: true }
        },
        assignedTo: {
          select: { id: true, name: true, username: true, department: true }
        },
        items: true,
        quotes: {
          include: {
            provider: true,
            approvedBy: { select: { id: true, name: true } }
          }
        },
        milestones: {
          include: {
            user: { select: { id: true, name: true } }
          },
          orderBy: { createdAt: 'asc' }
        },
        stateTransitions: {
          include: {
            user: { select: { id: true, name: true } }
          },
          orderBy: { createdAt: 'desc' }
        },
        documents: {
          include: {
            uploadedBy: { select: { id: true, name: true } }
          }
        },
        payments: true
      }
    });

    if (!solicitud) {
      return NextResponse.json(
        { error: 'Solicitud no encontrada' },
        { status: 404 }
      );
    }

    return NextResponse.json(solicitud);

  } catch (error) {
    console.error('Error al obtener solicitud:', error);
    return NextResponse.json(
      { error: 'Error al obtener solicitud' },
      { status: 500 }
    );
  }
}

// PUT - Actualizar solicitud
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const {
      requestingService,
      officeNumber,
      description,
      assetType,
      items,
      status,
      phase,
      assignedToId,
      userId,
      notes
    } = body;

    // Verificar si la solicitud existe
    const existingRequest = await db.request.findUnique({
      where: { id }
    });

    if (!existingRequest) {
      return NextResponse.json(
        { error: 'Solicitud no encontrada' },
        { status: 404 }
      );
    }

    // Verificar si está bloqueada
    if (existingRequest.isLocked && existingRequest.lockedBy !== userId) {
      return NextResponse.json(
        { error: 'La solicitud está siendo editada por otro usuario' },
        { status: 423 }
      );
    }

    // Preparar datos de actualización
    const updateData: Record<string, unknown> = {};

    if (requestingService) updateData.requestingService = requestingService;
    if (officeNumber !== undefined) updateData.officeNumber = officeNumber;
    if (description) updateData.description = description;
    if (assetType) updateData.assetType = assetType;
    if (assignedToId !== undefined) updateData.assignedToId = assignedToId;

    // Si se actualizan items
    if (items) {
      const totalAmount = items.reduce((sum: number, item: { subtotal: number }) => sum + item.subtotal, 0);
      updateData.totalAmount = totalAmount;
      updateData.exceedsLimit = totalAmount > 75000;

      // Eliminar items existentes y crear nuevos
      await db.requestItem.deleteMany({ where: { requestId: id } });
      await db.requestItem.createMany({
        data: items.map((item: { productCode?: string; description: string; quantity: number; unit: string; estimatedPrice: number; subtotal: number }) => ({
          requestId: id,
          productCode: item.productCode,
          description: item.description,
          quantity: item.quantity,
          unit: item.unit || 'PZA',
          estimatedPrice: item.estimatedPrice,
          subtotal: item.subtotal,
        }))
      });
    }

    // Si se cambia el estado
    if (status && status !== existingRequest.status) {
      updateData.status = status as RequestStatus;
      
      // Crear transición de estado
      await db.stateTransition.create({
        data: {
          requestId: id,
          fromStatus: existingRequest.status,
          toStatus: status as RequestStatus,
          userId: userId || 'system',
          notes: notes || 'Cambio de estado'
        }
      });

      // Crear notificación
      await db.notification.create({
        data: {
          userId: existingRequest.createdById,
          type: 'STATUS_CHANGE',
          title: 'Cambio de Estado',
          message: `La solicitud ${existingRequest.folio} cambió a ${status}`,
          requestId: id
        }
      });
    }

    // Si se cambia la fase
    if (phase) {
      updateData.phase = phase as RequestPhase;
    }

    // Si el estado es CERRADO o CANCELADO
    if (status === 'CERRADO' || status === 'CANCELADO') {
      updateData.closedAt = new Date();
    }

    // Actualizar solicitud
    const updatedRequest = await db.request.update({
      where: { id },
      data: updateData,
      include: {
        items: true,
        quotes: { include: { provider: true } },
        milestones: { include: { user: { select: { name: true } } } }
      }
    });

    return NextResponse.json(updatedRequest);

  } catch (error) {
    console.error('Error al actualizar solicitud:', error);
    return NextResponse.json(
      { error: 'Error al actualizar solicitud' },
      { status: 500 }
    );
  }
}

// DELETE - Eliminar solicitud
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Verificar si existe
    const existingRequest = await db.request.findUnique({
      where: { id }
    });

    if (!existingRequest) {
      return NextResponse.json(
        { error: 'Solicitud no encontrada' },
        { status: 404 }
      );
    }

    // Solo se pueden eliminar solicitudes en estado RECEPCIONADO
    if (existingRequest.status !== 'RECEPCIONADO') {
      return NextResponse.json(
        { error: 'Solo se pueden eliminar solicitudes en estado Recepcionado' },
        { status: 400 }
      );
    }

    // Eliminar solicitud (cascade eliminará items, quotes, etc.)
    await db.request.delete({ where: { id } });

    return NextResponse.json({ message: 'Solicitud eliminada correctamente' });

  } catch (error) {
    console.error('Error al eliminar solicitud:', error);
    return NextResponse.json(
      { error: 'Error al eliminar solicitud' },
      { status: 500 }
    );
  }
}

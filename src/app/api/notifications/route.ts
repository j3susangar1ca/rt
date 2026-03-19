import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET - Listar notificaciones
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const unreadOnly = searchParams.get('unreadOnly') === 'true';

    if (!userId) {
      return NextResponse.json(
        { error: 'ID de usuario requerido' },
        { status: 400 }
      );
    }

    const where: Record<string, unknown> = { userId };
    if (unreadOnly) {
      where.read = false;
    }

    const notifications = await db.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 50
    });

    const unreadCount = await db.notification.count({
      where: { userId, read: false }
    });

    return NextResponse.json({
      notifications,
      unreadCount
    });

  } catch (error) {
    console.error('Error al obtener notificaciones:', error);
    return NextResponse.json(
      { error: 'Error al obtener notificaciones' },
      { status: 500 }
    );
  }
}

// PUT - Marcar como leída
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, userId, markAllRead } = body;

    if (markAllRead && userId) {
      await db.notification.updateMany({
        where: { userId, read: false },
        data: { read: true, readAt: new Date() }
      });

      return NextResponse.json({ message: 'Todas las notificaciones marcadas como leídas' });
    }

    if (id) {
      await db.notification.update({
        where: { id },
        data: { read: true, readAt: new Date() }
      });

      return NextResponse.json({ message: 'Notificación marcada como leída' });
    }

    return NextResponse.json(
      { error: 'ID de notificación o userId requerido' },
      { status: 400 }
    );

  } catch (error) {
    console.error('Error al actualizar notificación:', error);
    return NextResponse.json(
      { error: 'Error al actualizar notificación' },
      { status: 500 }
    );
  }
}

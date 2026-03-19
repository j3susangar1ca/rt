import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { RequestStatus } from '@prisma/client';

// GET - Estadísticas del Dashboard
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const fiscalYear = searchParams.get('fiscalYear') || new Date().getFullYear().toString();

    const year = parseInt(fiscalYear);

    // Solicitudes activas (no cerradas ni canceladas)
    const activeRequests = await db.request.count({
      where: {
        fiscalYear: year,
        status: { notIn: ['CERRADO', 'CANCELADO'] }
      }
    });

    // Monto total ejercido
    const totalAmount = await db.request.aggregate({
      where: {
        fiscalYear: year,
        status: { notIn: ['CANCELADO'] }
      },
      _sum: {
        totalAmount: true
      }
    });

    // Solicitudes por estado
    const requestsByStatus = await db.request.groupBy({
      by: ['status'],
      where: { fiscalYear: year },
      _count: { id: true }
    });

    // Solicitudes por fase
    const requestsByPhase = await db.request.groupBy({
      by: ['phase'],
      where: { fiscalYear: year },
      _count: { id: true }
    });

    // Solicitudes en alerta (más de 7 días en el mismo estado)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const alertRequests = await db.request.count({
      where: {
        fiscalYear: year,
        status: { notIn: ['CERRADO', 'CANCELADO'] },
        updatedAt: { lt: sevenDaysAgo }
      }
    });

    // Tiempo promedio de ciclo (días desde creación hasta cierre)
    const closedRequests = await db.request.findMany({
      where: {
        fiscalYear: year,
        status: 'CERRADO',
        closedAt: { not: null }
      },
      select: {
        createdAt: true,
        closedAt: true
      }
    });

    let avgCycleTime = 0;
    if (closedRequests.length > 0) {
      const totalDays = closedRequests.reduce((acc, req) => {
        if (req.closedAt) {
          const days = Math.floor((req.closedAt.getTime() - req.createdAt.getTime()) / (1000 * 60 * 60 * 24));
          return acc + days;
        }
        return acc;
      }, 0);
      avgCycleTime = Math.round(totalDays / closedRequests.length);
    }

    // Solicitudes recientes
    const recentRequests = await db.request.findMany({
      where: { fiscalYear: year },
      include: {
        createdBy: { select: { name: true } },
        assignedTo: { select: { name: true } },
        _count: { select: { quotes: true, documents: true } }
      },
      orderBy: { createdAt: 'desc' },
      take: 10
    });

    // Total de solicitudes del ejercicio
    const totalRequests = await db.request.count({
      where: { fiscalYear: year }
    });

    // Cotizaciones pendientes de completar (menos de 3)
    const pendingQuotes = await db.request.findMany({
      where: {
        fiscalYear: year,
        status: 'EN_COTIZACION'
      },
      include: {
        _count: { select: { quotes: true } }
      }
    });

    const pendingQuotesCount = pendingQuotes.filter(r => r._count.quotes < 3).length;

    // Monto máximo permitido
    const maxAmount = 75000;
    const percentageUsed = totalAmount._sum.totalAmount 
      ? Math.min(100, (totalAmount._sum.totalAmount / maxAmount) * 100)
      : 0;

    return NextResponse.json({
      activeRequests,
      totalAmount: totalAmount._sum.totalAmount || 0,
      percentageUsed,
      maxAmount,
      avgCycleTime,
      alertRequests,
      totalRequests,
      pendingQuotesCount,
      requestsByStatus: requestsByStatus.map(r => ({
        status: r.status,
        count: r._count.id
      })),
      requestsByPhase: requestsByPhase.map(r => ({
        phase: r.phase,
        count: r._count.id
      })),
      recentRequests
    });

  } catch (error) {
    console.error('Error al obtener estadísticas:', error);
    return NextResponse.json(
      { error: 'Error al obtener estadísticas' },
      { status: 500 }
    );
  }
}

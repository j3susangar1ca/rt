import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET - Listar proveedores
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    const search = searchParams.get('search') || '';
    const category = searchParams.get('category') || '';
    const active = searchParams.get('active');

    const where: Record<string, unknown> = {};

    if (search) {
      where.OR = [
        { businessName: { contains: search } },
        { rfc: { contains: search } },
        { legalName: { contains: search } },
      ];
    }

    if (category) {
      where.category = category;
    }

    if (active !== null && active !== undefined) {
      where.active = active === 'true';
    }

    const providers = await db.provider.findMany({
      where,
      include: {
        _count: {
          select: { quotes: true }
        },
        quotes: {
          where: { isSelected: true },
          select: { id: true, request: { select: { folio: true, createdAt: true } } },
          take: 5,
          orderBy: { createdAt: 'desc' }
        }
      },
      orderBy: { businessName: 'asc' }
    });

    return NextResponse.json(providers);

  } catch (error) {
    console.error('Error al obtener proveedores:', error);
    return NextResponse.json(
      { error: 'Error al obtener proveedores' },
      { status: 500 }
    );
  }
}

// POST - Crear proveedor
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      businessName,
      rfc,
      legalName,
      address,
      phone,
      email,
      website,
      contactName,
      category,
      notes
    } = body;

    // Validaciones
    if (!businessName || !rfc) {
      return NextResponse.json(
        { error: 'Nombre comercial y RFC son requeridos' },
        { status: 400 }
      );
    }

    // Verificar RFC único
    const existingProvider = await db.provider.findUnique({
      where: { rfc }
    });

    if (existingProvider) {
      return NextResponse.json(
        { error: 'Ya existe un proveedor con ese RFC' },
        { status: 400 }
      );
    }

    // Validar formato RFC (básico)
    const rfcRegex = /^[A-ZÑ&]{3,4}\d{6}[A-V1-9][A-Z1-9][0-9A]$/i;
    if (!rfcRegex.test(rfc)) {
      return NextResponse.json(
        { error: 'Formato de RFC inválido' },
        { status: 400 }
      );
    }

    const provider = await db.provider.create({
      data: {
        businessName,
        rfc: rfc.toUpperCase(),
        legalName,
        address,
        phone,
        email,
        website,
        contactName,
        category,
        notes,
        active: true
      }
    });

    return NextResponse.json(provider, { status: 201 });

  } catch (error) {
    console.error('Error al crear proveedor:', error);
    return NextResponse.json(
      { error: 'Error al crear proveedor' },
      { status: 500 }
    );
  }
}

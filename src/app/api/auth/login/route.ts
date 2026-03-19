import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { UserRole } from '@prisma/client';
import crypto from 'crypto';

// Función simple para hash de contraseñas
function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

// Función para verificar contraseña
function verifyPassword(password: string, hash: string): boolean {
  return hashPassword(password) === hash;
}

// Función para generar un ID simple
function generateId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json();

    if (!username || !password) {
      return NextResponse.json(
        { error: 'Usuario y contraseña son requeridos' },
        { status: 400 }
      );
    }

    // Buscar usuario
    let user = await db.user.findUnique({
      where: { username }
    });

    // Si no existe el usuario admin, crear usuarios de demostración
    if (!user && username === 'admin') {
      // Crear usuarios de demostración
      const demoUsers = [
        { id: generateId(), username: 'admin', name: 'Administrador', email: 'admin@hcg.gob.mx', role: 'ADMIN' as UserRole, department: 'Sistemas' },
        { id: generateId(), username: 'comprador', name: 'María García', email: 'mgarcia@hcg.gob.mx', role: 'COMPRADOR_DSA' as UserRole, department: 'DSA' },
        { id: generateId(), username: 'caa', name: 'Carlos López', email: 'clopez@hcg.gob.mx', role: 'MIEMBRO_CAA' as UserRole, department: 'CAA' },
        { id: generateId(), username: 'finanzas', name: 'Ana Martínez', email: 'amartinez@hcg.gob.mx', role: 'FINANZAS' as UserRole, department: 'Finanzas' },
        { id: generateId(), username: 'almacen', name: 'Roberto Sánchez', email: 'rsanchez@hcg.gob.mx', role: 'ALMACEN' as UserRole, department: 'Almacén' },
        { id: generateId(), username: 'consulta', name: 'Laura Torres', email: 'ltorres@hcg.gob.mx', role: 'CONSULTA_DSA' as UserRole, department: 'DSA' },
      ];

      for (const u of demoUsers) {
        await db.user.create({
          data: {
            ...u,
            password: hashPassword('demo123'),
            active: true,
          }
        });
      }

      user = await db.user.findUnique({ where: { username } });
    }

    if (!user) {
      return NextResponse.json(
        { error: 'Usuario no encontrado' },
        { status: 401 }
      );
    }

    if (!user.active) {
      return NextResponse.json(
        { error: 'Usuario inactivo. Contacte al administrador.' },
        { status: 401 }
      );
    }

    if (!verifyPassword(password, user.password)) {
      return NextResponse.json(
        { error: 'Contraseña incorrecta' },
        { status: 401 }
      );
    }

    // Actualizar último login
    await db.user.update({
      where: { id: user.id },
      data: { lastLogin: new Date() }
    });

    // Retornar usuario sin contraseña
    const { password: _, ...userWithoutPassword } = user;

    return NextResponse.json({
      user: userWithoutPassword,
      message: 'Inicio de sesión exitoso'
    });

  } catch (error) {
    console.error('Error en login:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    message: 'API de autenticación - Fondo Revolvente HCG',
    demoUsers: [
      { username: 'admin', password: 'demo123', role: 'Administrador' },
      { username: 'comprador', password: 'demo123', role: 'Comprador DSA' },
      { username: 'caa', password: 'demo123', role: 'Miembro CAA' },
      { username: 'finanzas', password: 'demo123', role: 'Finanzas' },
      { username: 'almacen', password: 'demo123', role: 'Almacén' },
      { username: 'consulta', password: 'demo123', role: 'Consulta DSA' },
    ]
  });
}

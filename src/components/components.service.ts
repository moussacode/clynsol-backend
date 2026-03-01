import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { CreateComponentDto } from './dto/create-component.dto';
import { UpdateComponentDto } from './dto/update-component.dto';
import { FilterComponentDto } from './dto/filter-component.dto';
import { Component, Prisma, ComponentStatus } from '@prisma/client';
import { ComponentWithSupplier, ComponentStats } from './types/component.types';

@Injectable()
export class ComponentsService {
  constructor(private db: DatabaseService) {}

  // CREATE
  async create(
    createDto: CreateComponentDto,
    supplierId: number,
  ): Promise<ComponentWithSupplier> {
    const component = await this.db.component.create({
      data: {
        ...createDto,
        specs: createDto.specs as Prisma.InputJsonValue,
        supplierId,
        status: 'PENDING',
      },
      include: {
        supplier: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return component as ComponentWithSupplier;
  }

  // READ ALL
  async findAll(filters: FilterComponentDto): Promise<ComponentWithSupplier[]> {
    const { status, type, supplierId } = filters;

    const components = await this.db.component.findMany({
      where: {
        ...(status && { status: status as ComponentStatus }),
        ...(type && { type }),
        ...(supplierId && { supplierId: parseInt(supplierId) }),
      },
      include: {
        supplier: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return components as ComponentWithSupplier[];
  }

  // READ ALL FOR SUPPLIER
  async findAllForSupplier(
    supplierId: number,
    filters: FilterComponentDto,
  ): Promise<ComponentWithSupplier[]> {
    const { type } = filters;

    const [myComponents, approvedComponents] = await Promise.all([
      this.db.component.findMany({
        where: {
          supplierId,
          ...(type && { type }),
        },
        include: {
          supplier: {
            select: { id: true, name: true, email: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.db.component.findMany({
        where: {
          status: 'APPROVED',
          supplierId: { not: supplierId },
          ...(type && { type }),
        },
        include: {
          supplier: {
            select: { id: true, name: true, email: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return [...myComponents, ...approvedComponents] as ComponentWithSupplier[];
  }

  // READ ONE
  async findOne(id: number, user?: any): Promise<ComponentWithSupplier> {
    const component = await this.db.component.findUnique({
      where: { id },
      include: {
        supplier: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    if (!component) {
      throw new NotFoundException(`Composant #${id} non trouvé`);
    }

    // Vérifications de permissions
    if (!user || user.role === 'USER') {
      if (component.status !== 'APPROVED') {
        throw new ForbiddenException("Ce composant n'est pas accessible");
      }
    }

    if (user && user.role === 'FOURNISSEUR') {
      if (component.supplierId !== user.id && component.status !== 'APPROVED') {
        throw new ForbiddenException("Ce composant n'est pas accessible");
      }
    }

    return component as ComponentWithSupplier;
  }

  // UPDATE
  async update(
    id: number,
    updateDto: UpdateComponentDto,
    userId: number,
    userRole: string,
  ): Promise<ComponentWithSupplier> {
    const component = await this.db.component.findUnique({ where: { id } });

    if (!component) {
      throw new NotFoundException(`Composant #${id} non trouvé`);
    }

    // Vérifier les permissions
    if (userRole === 'FOURNISSEUR' && component.supplierId !== userId) {
      throw new ForbiddenException(
        'Vous ne pouvez modifier que vos propres composants',
      );
    }

    if (userRole === 'FOURNISSEUR' && component.status !== 'PENDING') {
      throw new ForbiddenException(
        'Impossible de modifier un composant déjà validé ou rejeté',
      );
    }

    const updated = await this.db.component.update({
      where: { id },
      data: {
        ...updateDto,
        ...(updateDto.specs && {
          specs: updateDto.specs as Prisma.InputJsonValue,
        }),
      },
      include: {
        supplier: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return updated as ComponentWithSupplier;
  }

  // DELETE
  async remove(
    id: number,
    userId: number,
    userRole: string,
  ): Promise<Component> {
    const component = await this.db.component.findUnique({ where: { id } });

    if (!component) {
      throw new NotFoundException(`Composant #${id} non trouvé`);
    }

    if (userRole === 'FOURNISSEUR' && component.supplierId !== userId) {
      throw new ForbiddenException(
        'Vous ne pouvez supprimer que vos propres composants',
      );
    }

    return this.db.component.delete({
      where: { id },
    });
  }

  // VALIDATE (Admin only)
  async validate(id: number): Promise<ComponentWithSupplier> {
    const component = await this.db.component.findUnique({ where: { id } });

    if (!component) {
      throw new NotFoundException(`Composant #${id} non trouvé`);
    }

    if (component.status === 'APPROVED') {
      throw new BadRequestException('Composant déjà validé');
    }

    const validated = await this.db.component.update({
      where: { id },
      data: {
        status: 'APPROVED',
        validatedAt: new Date(),
        rejectionReason: null,
      },
      include: {
        supplier: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return validated as ComponentWithSupplier;
  }

  // REJECT (Admin only)
  async reject(id: number, reason: string): Promise<ComponentWithSupplier> {
    const component = await this.db.component.findUnique({ where: { id } });

    if (!component) {
      throw new NotFoundException(`Composant #${id} non trouvé`);
    }

    if (component.status === 'REJECTED') {
      throw new BadRequestException('Composant déjà rejeté');
    }

    const rejected = await this.db.component.update({
      where: { id },
      data: {
        status: 'REJECTED',
        rejectionReason: reason,
      },
      include: {
        supplier: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return rejected as ComponentWithSupplier;
  }

  // Stats fournisseur
  async getSupplierStats(supplierId: number): Promise<ComponentStats> {
    const [total, pending, approved, rejected] = await Promise.all([
      this.db.component.count({ where: { supplierId } }),
      this.db.component.count({ where: { supplierId, status: 'PENDING' } }),
      this.db.component.count({ where: { supplierId, status: 'APPROVED' } }),
      this.db.component.count({ where: { supplierId, status: 'REJECTED' } }),
    ]);

    return { total, pending, approved, rejected };
  }
}

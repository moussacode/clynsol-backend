import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  ParseIntPipe,
  BadRequestException,
} from '@nestjs/common';
import { ComponentsService } from './components.service';
import { CreateComponentDto } from './dto/create-component.dto';
import { UpdateComponentDto } from './dto/update-component.dto';
import { FilterComponentDto } from './dto/filter-component.dto';
import { JwtAuthGuard } from '../auth/guard/jwt-auth.guard';
import { RolesGuard } from '../auth/guard/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Role, ComponentStatus } from '@prisma/client';

// Interface pour le user dans le décorateur @CurrentUser
interface UserPayload {
  sub: number;
  email: string;
  role: Role;
  name?: string;
}

@Controller('components')
@UseGuards(JwtAuthGuard, RolesGuard) // Appliquer les guards au niveau du contrôleur
export class ComponentsController {
  constructor(private readonly componentsService: ComponentsService) {}

  // ⚠️ IMPORTANT : Les routes spécifiques doivent être AVANT les routes paramétrées

  // STATS FOURNISSEUR - AVANT /:id
  @Get('supplier/stats')
  @Roles(Role.FOURNISSEUR, Role.ADMIN)
  async getStats(
    @CurrentUser() user: UserPayload,
    @Query('supplierId') supplierId?: string,
  ) {
    // Admin peut voir les stats de n'importe quel fournisseur
    // Fournisseur voit uniquement ses propres stats
    const targetId = user.role === Role.ADMIN && supplierId 
      ? parseInt(supplierId) 
      : user.sub;
    
    return this.componentsService.getSupplierStats(targetId);
  }

  // MY COMPONENTS - AVANT /:id
  @Get('my-components')
  @Roles(Role.FOURNISSEUR)
  async getMyComponents(
    @CurrentUser() user: UserPayload,
    @Query() filters: FilterComponentDto,
  ) {
    return this.componentsService.findAllForSupplier(user.sub, filters);
  }

  // PENDING COMPONENTS - AVANT /:id
  @Get('admin/pending')
  @Roles(Role.ADMIN)
  async getPendingComponents() {
    return this.componentsService.findAll({ status: ComponentStatus.PENDING });
  }

  // CREATE - Fournisseur ou Admin uniquement
  @Post()
  @Roles(Role.FOURNISSEUR, Role.ADMIN)
  async create(
    @Body() createComponentDto: CreateComponentDto,
    @CurrentUser() user: UserPayload,
  ) {
    return this.componentsService.create(createComponentDto, user.sub);
  }

  // READ ALL - Public (mais filtré selon le rôle)
  @Public()
  @Get()
  async findAll(
    @Query() filters: FilterComponentDto,
    @CurrentUser() user?: UserPayload, // Optionnel car route publique
  ) {
    // Visiteurs et utilisateurs normaux : voir uniquement les composants validés
    if (!user || user.role === Role.USER) {
      return this.componentsService.findAll({
        ...filters,
        status: ComponentStatus.APPROVED, // ✅ Utilise l'enum Prisma
      });
    }

    // Fournisseur : voir ses propres composants (tous statuts)
    if (user.role === Role.FOURNISSEUR && !filters.supplierId) {
      return this.componentsService.findAllForSupplier(user.sub, filters);
    }

    // Admin : voir tous les composants
    return this.componentsService.findAll(filters);
  }

  // READ ONE - Public pour les composants validés - APRÈS les routes spécifiques
  @Public()
  @Get(':id')
  async findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user?: UserPayload,
  ) {
    return this.componentsService.findOne(id, user);
  }

  // VALIDATE - Admin uniquement
  @Post(':id/validate')
  @Roles(Role.ADMIN)
  async validate(@Param('id', ParseIntPipe) id: number) {
    return this.componentsService.validate(id);
  }

  // REJECT - Admin uniquement
  @Post(':id/reject')
  @Roles(Role.ADMIN)
  async reject(
    @Param('id', ParseIntPipe) id: number,
    @Body('reason') reason: string,
  ) {
    if (!reason) {
      throw new BadRequestException('La raison du rejet est obligatoire');
    }
    return this.componentsService.reject(id, reason);
  }

  // UPDATE - Fournisseur (ses composants) ou Admin (tous)
  @Patch(':id')
  @Roles(Role.FOURNISSEUR, Role.ADMIN)
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateComponentDto: UpdateComponentDto,
    @CurrentUser() user: UserPayload,
  ) {
    return this.componentsService.update(
      id,
      updateComponentDto,
      user.sub,
      user.role,
    );
  }

  // DELETE - Fournisseur (ses composants) ou Admin (tous)
  @Delete(':id')
  @Roles(Role.FOURNISSEUR, Role.ADMIN)
  async remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: UserPayload,
  ) {
    return this.componentsService.remove(id, user.sub, user.role);
  }
}

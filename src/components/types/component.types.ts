import { Component, User } from '@prisma/client';
import { Prisma } from '@prisma/client';

// Type pour les specs (peut être n'importe quel objet JSON valide)
export type ComponentSpecs = Prisma.JsonValue;

// Type Component avec le bon type pour specs
export type ComponentWithSupplier = Omit<Component, 'specs'> & {
  specs: ComponentSpecs;
  supplier: Pick<User, 'id' | 'name' | 'email'>;
};

// Type pour les stats
export type ComponentStats = {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
};

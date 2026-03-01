// components/entities/component.entity.ts
import { Component as PrismaComponent, ComponentType, ComponentStatus } from '@prisma/client';

export { ComponentType, ComponentStatus };

// Types pour les spécifications
export type PanelSpecs = {
  power: number;
  voltage: number;
  efficiency: number;
  dimensions: string;
  technology: string;
  temperatureCoefficient: number;
  warranty: number;
};

export type BatterySpecs = {
  capacity: number;
  voltage: number;
  technology: string;
  lifespan: number;
  maxChargeCurrent: number;
  maxDischargeCurrent: number;
  dimensions: string;
};

export type InverterSpecs = {
  power: number;
  inputVoltage: number;
  outputVoltage: number;
  efficiency: number;
  type: string;
};

export type ComponentSpecs = PanelSpecs | BatterySpecs | InverterSpecs;

export class Component implements PrismaComponent {
  id: number;
  name: string;
  type: ComponentType;
  brand: string | null;
  model: string | null;
  specs: ComponentSpecs;
  images: string[];
  datasheet: string | null;
  status: ComponentStatus;
  rejectionReason: string | null;
  validatedAt: Date | null;
  supplierId: number;
  createdAt: Date;
  updatedAt: Date;
}

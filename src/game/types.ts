export type ToolId =
  | 'none'
  | 'grappling_device'
  | 'extendable_ladder';

export interface DropDefinition {
  id: string;
  label: string;
  textureKey: string;
  weight: number;
  width: number;
  height: number;
  bounce: number;
  drag: number;
  platform: boolean;
  unstable?: boolean;
  climbable?: boolean;
  heavy?: boolean;
  pickup?: boolean;
  rare?: boolean;
  toolId?: ToolId;
  grantsIcePicks?: boolean;
  grantsMagneticBoots?: boolean;
  grantsHeatShield?: boolean;
}

export interface RunSummary {
  won: boolean;
  heightMeters: number;
  timeRemaining: number;
  bestHeightMeters: number;
  bestTimeRemaining: number;
}

export interface SaveData {
  bestHeightMeters: number;
  bestTimeRemaining: number;
}

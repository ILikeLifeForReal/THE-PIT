import type { DropDefinition } from '../types';

export const COMMON_DROPS: DropDefinition[] = [
  { id: 'mattress', label: 'Mattress', textureKey: 'junk-mattress', weight: 12, width: 64, height: 18, bounce: 0.12, drag: 24, platform: true, unstable: true },
  { id: 'ladder', label: 'Ladder', textureKey: 'junk-ladder', weight: 7, width: 18, height: 72, bounce: 0.02, drag: 55, platform: true, climbable: true },
  { id: 'pallet', label: 'Pallet', textureKey: 'junk-pallet', weight: 14, width: 52, height: 16, bounce: 0.04, drag: 45, platform: true },
  { id: 'pipe', label: 'Pipe', textureKey: 'junk-pipe', weight: 10, width: 84, height: 14, bounce: 0.02, drag: 18, platform: true, unstable: true },
  { id: 'shopping_cart', label: 'Shopping Cart', textureKey: 'junk-cart', weight: 9, width: 40, height: 28, bounce: 0.05, drag: 30, platform: true, unstable: true },
  { id: 'boxes', label: 'Boxes', textureKey: 'junk-boxes', weight: 12, width: 34, height: 34, bounce: 0.06, drag: 40, platform: true, unstable: true },
  { id: 'scaffold', label: 'Broken Scaffold', textureKey: 'junk-scaffold', weight: 8, width: 80, height: 20, bounce: 0.01, drag: 55, platform: true },
  { id: 'fridge', label: 'Refrigerator', textureKey: 'junk-fridge', weight: 6, width: 32, height: 52, bounce: 0, drag: 80, platform: true, heavy: true },
  { id: 'chair', label: 'Chair', textureKey: 'junk-chair', weight: 10, width: 24, height: 24, bounce: 0.05, drag: 28, platform: true, unstable: true },
  { id: 'rope_bundle', label: 'Rope Bundle', textureKey: 'junk-rope', weight: 5, width: 22, height: 58, bounce: 0.01, drag: 30, platform: true, climbable: true },
  { id: 'barrel', label: 'Barrel', textureKey: 'junk-barrel', weight: 9, width: 24, height: 32, bounce: 0.07, drag: 36, platform: true, unstable: true },
];

export const RARE_DROPS: DropDefinition[] = [
  { id: 'grappling_device', label: 'Grappling Device', textureKey: 'rare-grapple', weight: 3, width: 22, height: 18, bounce: 0.03, drag: 60, platform: false, pickup: true, rare: true, toolId: 'grappling_device' },
  { id: 'heat_shield', label: 'Heat Shield', textureKey: 'rare-shield', weight: 3, width: 24, height: 24, bounce: 0.03, drag: 60, platform: false, pickup: true, rare: true, grantsHeatShield: true },
  { id: 'magnetic_boots', label: 'Magnetic Boots', textureKey: 'rare-boots', weight: 3, width: 20, height: 18, bounce: 0.03, drag: 60, platform: false, pickup: true, rare: true, grantsMagneticBoots: true },
  { id: 'extendable_ladder', label: 'Extendable Ladder', textureKey: 'rare-extend-ladder', weight: 2, width: 18, height: 28, bounce: 0.03, drag: 60, platform: false, pickup: true, rare: true, toolId: 'extendable_ladder' },
  { id: 'old_ice_picks', label: 'Old Ice Picks', textureKey: 'rare-ice-picks', weight: 4, width: 20, height: 14, bounce: 0.03, drag: 60, platform: false, pickup: true, rare: true, grantsIcePicks: true },
];

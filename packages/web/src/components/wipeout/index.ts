export { WipeoutCutBox } from './WipeoutCutBox.tsx';
export type {
  WipeoutCutBoxProps,
  WipeoutCutBoxVariant,
  WipeoutCutCorner,
  WipeoutCutBoxElement,
} from './WipeoutCutBox.tsx';

export { HudBrackets } from './HudBrackets.tsx';
export type { HudBracketsProps } from './HudBrackets.tsx';

export { TechBorderCorners } from './TechBorderCorners.tsx';
export type { TechBorderCornersProps } from './TechBorderCorners.tsx';

export { DottedMeter } from './DottedMeter.tsx';
export type { DottedMeterProps } from './DottedMeter.tsx';

export { DashedProgressBar } from './DashedProgressBar.tsx';
export type { DashedProgressBarProps } from './DashedProgressBar.tsx';

export {
  telemetrySound,
  playTelemetrySound,
  setSoundEnabled,
  isSoundEnabled,
  toggleSound,
  resetAudioContextForTesting,
} from './telemetry-sound.ts';
export type { TelemetrySoundType, SoundProfile } from './telemetry-sound.ts';

// Wipeout Enterprise Telemetry Layout Frame Components (Phase 13, LAY-01 - LAY-06)
export { WipeoutTopBar } from './layout/WipeoutTopBar.tsx';
export type { WipeoutTopBarProps } from './layout/WipeoutTopBar.tsx';

export { WipeoutNavBars, WIPEOUT_PRIMARY_TABS } from './layout/WipeoutNavBars.tsx';
export type { WipeoutNavBarsProps, WipeoutNavTab } from './layout/WipeoutNavBars.tsx';

export { WipeoutLeftSidebar } from './layout/WipeoutLeftSidebar.tsx';
export type { WipeoutLeftSidebarProps } from './layout/WipeoutLeftSidebar.tsx';

export { WipeoutTelemetryCluster } from './layout/WipeoutTelemetryCluster.tsx';
export type { WipeoutTelemetryClusterProps } from './layout/WipeoutTelemetryCluster.tsx';

export { WipeoutVesselHud } from './layout/WipeoutVesselHud.tsx';
export type { WipeoutVesselHudProps } from './layout/WipeoutVesselHud.tsx';

export { WipeoutBottomBar } from './layout/WipeoutBottomBar.tsx';
export type { WipeoutBottomBarProps } from './layout/WipeoutBottomBar.tsx';

export { WipeoutLayout } from './layout/WipeoutLayout.tsx';
export type { WipeoutLayoutProps } from './layout/WipeoutLayout.tsx';

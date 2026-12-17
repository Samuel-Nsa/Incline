// ═════════════════════════════════════════════
//  @geofiber/ui — public API
// ═════════════════════════════════════════════
export * from './constants';
export { PlannerProvider, usePlanner } from './store';
export type {
  PlannerContext,
  PlannerActions,
  ResultTab,
  ResultView,
  ChatMsg,
  ActiveModal,
  MeasureMode,
  MeasureUnit,
  MeasurementState,
  IconEditorState,
  OvertureToggles,
  EditingPlacemark,
} from './store';

// Layout components
export { HeaderBar } from './components/HeaderBar';
export { BottomDock } from './components/BottomDock';
export { MapLibreViewport } from './components/MapLibreViewport';
export type { LayerSet } from './components/MapLibreViewport';

// Panel + Modal components
export { CollapsiblePanel } from './components/CollapsiblePanel';
export { DraggableModal } from './components/DraggableModal';
export { RulerModal } from './components/RulerModal';
export { PlacemarkModal } from './components/PlacemarkModal';
export { IconSelectorModal } from './components/IconSelectorModal';
export { MobileBottomTabs } from './components/MobileBottomTabs';
export { MapControls } from './components/MapControls';

// Existing components
export { Toolbar } from './components/Toolbar';
export { ResultsPanel } from './components/ResultsPanel';
export { ExportMenu } from './components/ExportMenu';
export { MenuBar } from './components/MenuBar';
export { Compass } from './components/Compass';
export { NodePopup } from './components/NodePopup';
export { PlacemarkPopup } from './components/PlacemarkPopup';
export { Toast } from './components/Toast';
export type { ToastProps } from './components/Toast';

export { App } from './App';

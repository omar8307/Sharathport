/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useRef, useState } from 'react';
import { HudOverlay } from './components/HudOverlay';
import { HutModal } from './components/HutModal';
import { AutoWalkRequest, VillageCanvas } from './components/VillageCanvas';
import { CameraMode, HutDefinition, HutId } from './data/huts';

export default function App() {
  const [visitedHuts, setVisitedHuts] = useState<Set<HutId>>(() => new Set());
  const [cameraMode, setCameraMode] = useState<CameraMode>('TPP');
  const [activeHut, setActiveHut] = useState<HutDefinition | null>(null);
  const [nearbyHut, setNearbyHut] = useState<HutDefinition | null>(null);
  const [welcomeVisible, setWelcomeVisible] = useState(true);
  const [autoWalkRequest, setAutoWalkRequest] = useState<AutoWalkRequest | null>(null);

  const walkNonceRef = useRef(0);
  const playerStateRef = useRef({ x: 0, z: 2, yaw: Math.PI });
  const minimapDrawTriggerRef = useRef<(() => void) | null>(null);
  const dpadKeysRef = useRef<Record<string, boolean>>({});

  const handleOpenHut = useCallback((hut: HutDefinition) => {
    setActiveHut(hut);
    setVisitedHuts((prev) => {
      if (prev.has(hut.id)) return prev;
      const next = new Set(prev);
      next.add(hut.id);
      return next;
    });
  }, []);

  const handleCloseHut = useCallback(() => {
    setActiveHut(null);
  }, []);

  const handleSelectHutFromDock = useCallback((hut: HutDefinition) => {
    walkNonceRef.current += 1;
    setAutoWalkRequest({ hut, nonce: walkNonceRef.current });
  }, []);

  const handleVisitNextHut = useCallback((nextHut: HutDefinition) => {
    setActiveHut(null);
    walkNonceRef.current += 1;
    setAutoWalkRequest({ hut: nextHut, nonce: walkNonceRef.current });
  }, []);

  const handleToggleCamera = useCallback(() => {
    setCameraMode((prev) => (prev === 'TPP' ? 'FPP' : 'TPP'));
  }, []);

  const handlePlayerMove = useCallback((x: number, z: number, yaw: number) => {
    playerStateRef.current.x = x;
    playerStateRef.current.z = z;
    playerStateRef.current.yaw = yaw;
    minimapDrawTriggerRef.current?.();
  }, []);

  const handleEnterNearbyHut = useCallback(() => {
    if (nearbyHut) {
      handleOpenHut(nearbyHut);
    }
  }, [nearbyHut, handleOpenHut]);

  return (
    <div className="relative w-full h-screen overflow-hidden bg-light-surface">
      {/* 3D Village Viewport */}
      <div className="absolute inset-0 w-full h-full">
        <VillageCanvas
          cameraMode={cameraMode}
          activeHut={activeHut}
          autoWalkRequest={autoWalkRequest}
          dpadKeysRef={dpadKeysRef}
          onNearbyHutChange={setNearbyHut}
          onOpenHut={handleOpenHut}
          onToggleCamera={handleToggleCamera}
          onPlayerMove={handlePlayerMove}
        />
      </div>

      {/* HUD & Navigation Overlay */}
      <HudOverlay
        visitedHuts={visitedHuts}
        cameraMode={cameraMode}
        nearbyHut={nearbyHut}
        activeHut={activeHut}
        welcomeVisible={welcomeVisible}
        playerStateRef={playerStateRef}
        minimapDrawTriggerRef={minimapDrawTriggerRef}
        dpadKeysRef={dpadKeysRef}
        onDismissWelcome={() => setWelcomeVisible(false)}
        onToggleCamera={handleToggleCamera}
        onSelectHut={handleSelectHutFromDock}
        onEnterNearbyHut={handleEnterNearbyHut}
      />

      {/* Hut Interior CV Modal */}
      <HutModal
        hut={activeHut}
        onClose={handleCloseHut}
        onVisitNext={handleVisitNextHut}
      />
    </div>
  );
}

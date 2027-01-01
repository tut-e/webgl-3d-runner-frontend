import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

interface CameraRigProps {
  targetX: number;
  isShowroom: boolean;
  shakeIntensity: number;
}

export function CameraRig({
  targetX,
  isShowroom,
  shakeIntensity,
}: CameraRigProps) {
  const { camera, size } = useThree();
  const currentShake = useRef(0);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.1);
    const aspect = size.width / Math.max(size.height, 1);

    // Адаптивный коэффициент для узких вертикальных экранов (смартфонов)
    const isPortrait = aspect < 0.85;
    const portraitFactor = isPortrait
      ? THREE.MathUtils.clamp((0.85 - aspect) * 1.6, 0, 1)
      : 0;

    // Динамически расширяем угол обзора на узких экранах, чтобы помещались все 3 полосы
    if (camera instanceof THREE.PerspectiveCamera) {
      const targetFov = 48 + portraitFactor * 16; // до 64° на узких телефонах
      if (Math.abs(camera.fov - targetFov) > 0.1) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 8 * dt);
        camera.updateProjectionMatrix();
      }
    }

    if (shakeIntensity > currentShake.current) {
      currentShake.current = shakeIntensity;
    }
    currentShake.current = THREE.MathUtils.lerp(
      currentShake.current,
      0,
      10 * dt,
    );

    if (!isShowroom) {
      const desiredX = targetX * (0.35 + portraitFactor * 0.2);
      const desiredY = 3.6 + portraitFactor * 0.9;
      const desiredZ = 5.4 + portraitFactor * 1.8;

      const shakeX = (Math.random() - 0.5) * currentShake.current;
      const shakeY = (Math.random() - 0.5) * currentShake.current;

      camera.position.x =
        THREE.MathUtils.lerp(camera.position.x, desiredX, 6 * dt) + shakeX;
      camera.position.y =
        THREE.MathUtils.lerp(camera.position.y, desiredY, 6 * dt) + shakeY;
      camera.position.z = THREE.MathUtils.lerp(
        camera.position.z,
        desiredZ,
        6 * dt,
      );
      camera.lookAt(targetX * 0.25, 0.9, -4);
    }
  });

  return null;
}

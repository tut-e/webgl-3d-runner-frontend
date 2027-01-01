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
  const currentLookX = useRef(0);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.1);
    const aspect = size.width / Math.max(size.height, 1);

    // Коэффициент узкого портретного экрана (от 0 на десктопе до 1 на узких смартфонах)
    const portraitFactor =
      aspect < 0.9 ? THREE.MathUtils.clamp((0.9 - aspect) * 1.8, 0, 1) : 0;

    if (camera instanceof THREE.PerspectiveCamera) {
      const targetFov = 48 + portraitFactor * 18; // до 66° на узких экранах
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
      // На узких экранах камера сильнее сопровождает дрон по горизонтали, чтобы он не обрезался краем экрана
      const followStrength = 0.35 + portraitFactor * 0.45; // до 0.80 на телефонах
      const desiredX = targetX * followStrength;
      const desiredY = 3.6 + portraitFactor * 1.1;
      const desiredZ = 5.4 + portraitFactor * 3.1;

      const shakeX = (Math.random() - 0.5) * currentShake.current;
      const shakeY = (Math.random() - 0.5) * currentShake.current;

      camera.position.x =
        THREE.MathUtils.lerp(camera.position.x, desiredX, 7 * dt) + shakeX;
      camera.position.y =
        THREE.MathUtils.lerp(camera.position.y, desiredY, 7 * dt) + shakeY;
      camera.position.z = THREE.MathUtils.lerp(
        camera.position.z,
        desiredZ,
        7 * dt,
      );

      const targetLookX = targetX * (0.25 + portraitFactor * 0.45);
      currentLookX.current = THREE.MathUtils.lerp(
        currentLookX.current,
        targetLookX,
        7 * dt,
      );
      camera.lookAt(currentLookX.current, 0.9, -4);
    }
  });

  return null;
}

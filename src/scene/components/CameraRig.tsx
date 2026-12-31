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
  const { camera } = useThree();
  const currentShake = useRef(0);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.1);

    if (shakeIntensity > currentShake.current) {
      currentShake.current = shakeIntensity;
    }
    currentShake.current = THREE.MathUtils.lerp(
      currentShake.current,
      0,
      10 * dt,
    );

    if (!isShowroom) {
      // Камера слегка смещается вслед за дроном по оси X для эффекта скорости
      const desiredX = targetX * 0.35;
      const shakeX = (Math.random() - 0.5) * currentShake.current;
      const shakeY = (Math.random() - 0.5) * currentShake.current;

      camera.position.x =
        THREE.MathUtils.lerp(camera.position.x, desiredX, 6 * dt) + shakeX;
      camera.position.y =
        THREE.MathUtils.lerp(camera.position.y, 3.6, 6 * dt) + shakeY;
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, 5.4, 6 * dt);
      camera.lookAt(targetX * 0.2, 0.9, -4);
    }
  });

  return null;
}

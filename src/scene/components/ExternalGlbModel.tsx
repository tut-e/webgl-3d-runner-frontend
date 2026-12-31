import { useGLTF } from "@react-three/drei";

interface ExternalGlbModelProps {
  url: string;
  scale?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
}

// Загрузчик оптимизированных .glb моделей с поддержкой Draco-компрессии из коробки
export function ExternalGlbModel({
  url,
  scale = 1,
  position = new Array(3).fill(0) as [number, number, number],
  rotation = new Array(3).fill(0) as [number, number, number],
}: ExternalGlbModelProps) {
  const { scene } = useGLTF(url);

  return (
    <primitive
      object={scene}
      scale={scale}
      position={position}
      rotation={rotation}
      castShadow
      receiveShadow
    />
  );
}

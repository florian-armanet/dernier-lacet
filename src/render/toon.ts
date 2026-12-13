// Toon shading helpers for the drawn look: banded lighting and inverted-hull outlines.
import * as THREE from 'three';

/** Three light bands: shadow, mid-tone, lit. */
const gradientMap = (() => {
  const texture = new THREE.DataTexture(new Uint8Array([80, 170, 255]), 3, 1, THREE.RedFormat);
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.needsUpdate = true;
  return texture;
})();

const materials = new Map<string, THREE.MeshToonMaterial>();

/** Shared toon material for a colour. */
export function toon(color: THREE.ColorRepresentation): THREE.MeshToonMaterial {
  const key = new THREE.Color(color).getHexString();
  let material = materials.get(key);
  if (!material) {
    material = new THREE.MeshToonMaterial({ color, gradientMap });
    materials.set(key, material);
  }
  return material;
}

const outlineMaterial = new THREE.MeshBasicMaterial({ color: 0x1b1f24, side: THREE.BackSide });

/** Adds a dark inverted hull behind a mesh whose geometry is centred on its origin. */
export function addOutline(mesh: THREE.Mesh, scale = 1.12): THREE.Mesh {
  const hull = new THREE.Mesh(mesh.geometry, outlineMaterial);
  hull.scale.setScalar(scale);
  mesh.add(hull);
  return mesh;
}

/** Texture with centred text, for banners and roadside boards. */
export function textTexture(
  text: string,
  options: { width: number; height: number; color: string; background: string },
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = options.width;
  canvas.height = options.height;
  const context = canvas.getContext('2d')!;
  context.fillStyle = options.background;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = options.color;
  context.font = `800 ${Math.round(canvas.height * 0.6)}px system-ui, sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text, canvas.width / 2, canvas.height / 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

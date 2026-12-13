// The stage's road and its furniture: markings, roadside posts, distance boards,
// the flamme rouge and the finish line. World axes: a rider at distance d and
// lateral l stands at x = l, z = -d.
import * as THREE from 'three';
import { textTexture, toon } from './toon';

/** Road before the start, m. */
const LEAD_IN = 200;
/** Road past the finish line, m. */
const RUN_OUT = 1500;
const DASH_LENGTH = 3;
const DASH_SPACING = 12;
const POST_SPACING = 50;
/** Distances to go marked by a roadside board, m. */
const BOARDS = [500, 300, 200, 100];

export function createRoad(stageLength: number, roadWidth: number): THREE.Group {
  const group = new THREE.Group();
  const start = -LEAD_IN;
  const end = stageLength + RUN_OUT;
  const length = end - start;
  const centreZ = -(start + end) / 2;
  const half = roadWidth / 2;

  const grass = new THREE.Mesh(new THREE.PlaneGeometry(800, length + 800), toon(0x8cbf5f));
  grass.rotation.x = -Math.PI / 2;
  grass.position.set(0, -0.02, centreZ);
  grass.receiveShadow = true;
  group.add(grass);

  const road = new THREE.Mesh(new THREE.PlaneGeometry(roadWidth + 0.6, length), toon(0x5a5f66));
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, centreZ);
  road.receiveShadow = true;
  group.add(road);

  const paint = toon(0xf2f2ec);
  for (const side of [-1, 1]) {
    const edge = new THREE.Mesh(new THREE.PlaneGeometry(0.12, length), paint);
    edge.rotation.x = -Math.PI / 2;
    edge.position.set(side * (half - 0.1), 0.01, centreZ);
    edge.receiveShadow = true;
    group.add(edge);
  }

  const dashCount = Math.floor(length / DASH_SPACING);
  const dashes = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.12, DASH_LENGTH),
    paint,
    dashCount,
  );
  const matrix = new THREE.Matrix4();
  const flat = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
  for (let i = 0; i < dashCount; i++) {
    matrix.makeTranslation(0, 0.01, -(start + i * DASH_SPACING)).multiply(flat);
    dashes.setMatrixAt(i, matrix);
  }
  dashes.receiveShadow = true;
  group.add(dashes);

  group.add(roadsidePosts(start, end, half + 1.2));
  // On a short stage, markers that would stand before the start are left out.
  if (stageLength > 1000) group.add(flammeRouge(stageLength - 1000, half));
  for (const toGo of BOARDS) {
    if (stageLength > toGo) group.add(distanceBoard(stageLength - toGo, half, `${toGo} m`));
  }
  group.add(finishLine(stageLength, roadWidth));
  group.add(finishArch(stageLength, half));
  return group;
}

/** White roadside posts with a dark band, for a sense of speed. */
function roadsidePosts(start: number, end: number, offset: number): THREE.Group {
  const group = new THREE.Group();
  const first = Math.ceil(start / POST_SPACING);
  const last = Math.floor(end / POST_SPACING);
  const count = (last - first + 1) * 2;
  const posts = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.12, 1, 0.12),
    toon(0xf4f4f0),
    count,
  );
  const bands = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.13, 0.2, 0.13),
    toon(0x1b1f24),
    count,
  );
  const matrix = new THREE.Matrix4();
  let i = 0;
  for (let n = first; n <= last; n++) {
    for (const side of [-1, 1]) {
      const z = -n * POST_SPACING;
      posts.setMatrixAt(i, matrix.makeTranslation(side * offset, 0.5, z));
      bands.setMatrixAt(i, matrix.makeTranslation(side * offset, 0.82, z));
      i++;
    }
  }
  posts.castShadow = true;
  group.add(posts, bands);
  return group;
}

function arch(distance: number, half: number, color: THREE.ColorRepresentation): THREE.Group {
  const group = new THREE.Group();
  group.position.z = -distance;
  const material = toon(color);
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5.6, 0.3), material);
    post.position.set(side * (half + 0.8), 2.8, 0);
    post.castShadow = true;
    group.add(post);
  }
  return group;
}

function flammeRouge(distance: number, half: number): THREE.Group {
  const group = arch(distance, half, 0x3b4048);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(2 * half + 1.9, 0.2, 0.2), toon(0x3b4048));
  bar.position.y = 5.5;
  group.add(bar);
  const triangle = new THREE.Shape();
  triangle.moveTo(-1.2, 0);
  triangle.lineTo(1.2, 0);
  triangle.lineTo(0, -1.6);
  triangle.closePath();
  const flag = new THREE.Mesh(
    new THREE.ShapeGeometry(triangle),
    new THREE.MeshToonMaterial({ color: 0xd8312a, side: THREE.DoubleSide }),
  );
  flag.position.y = 5.4;
  flag.castShadow = true;
  group.add(flag);
  return group;
}

function finishArch(distance: number, half: number): THREE.Group {
  const group = arch(distance, half, 0x1f4e9c);
  const width = 2 * half + 1.9;
  const banner = new THREE.Mesh(new THREE.BoxGeometry(width, 1.2, 0.3), toon(0x1f4e9c));
  banner.position.y = 5.2;
  banner.castShadow = true;
  group.add(banner);
  const label = new THREE.Mesh(
    new THREE.PlaneGeometry(width - 0.4, 1),
    new THREE.MeshBasicMaterial({
      map: textTexture('ARRIVÉE', {
        width: 1024,
        height: 128,
        color: '#ffffff',
        background: '#1f4e9c',
      }),
    }),
  );
  label.position.set(0, 5.2, 0.16);
  group.add(label);
  return group;
}

/** Chequered strip whose far edge is the finish line. */
function finishLine(distance: number, roadWidth: number): THREE.Mesh {
  const columns = 32;
  const canvas = document.createElement('canvas');
  canvas.width = columns * 8;
  canvas.height = 16;
  const context = canvas.getContext('2d')!;
  for (let row = 0; row < 2; row++) {
    for (let column = 0; column < columns; column++) {
      context.fillStyle = (row + column) % 2 === 0 ? '#ffffff' : '#1b1f24';
      context.fillRect(column * 8, row * 8, 8, 8);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  const depth = (roadWidth / columns) * 2;
  const line = new THREE.Mesh(
    new THREE.PlaneGeometry(roadWidth, depth),
    new THREE.MeshToonMaterial({ map: texture }),
  );
  line.rotation.x = -Math.PI / 2;
  line.position.set(0, 0.015, -(distance - depth / 2));
  line.receiveShadow = true;
  return line;
}

function distanceBoard(distance: number, half: number, text: string): THREE.Group {
  const group = new THREE.Group();
  group.position.set(half + 1.6, 0, -distance);
  const pole = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2, 0.1), toon(0x3b4048));
  pole.position.y = 1;
  pole.castShadow = true;
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 0.7),
    new THREE.MeshBasicMaterial({
      map: textTexture(text, { width: 256, height: 128, color: '#1b1f24', background: '#ffd23f' }),
    }),
  );
  board.position.y = 2.2;
  group.add(pole, board);
  return group;
}

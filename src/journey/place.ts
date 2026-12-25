import * as THREE from "three";

/** `go` is how far along its path whatever moves in a world is. `play` brings the camera to where you use it. */
export type View = { go: number; eye: [number, number, number]; look: [number, number, number]; fov: number; play: number };
export type Moment = { time: number; mouse: { x: number; y: number }; w: number; h: number; ratio: number; calm: boolean };

/** A world other than the valley. */
export type Place = {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  /** How strongly bright things glow, if not as much as usual. */
  shine?: number;
  recolour(): void;
  update(view: View, moment: Moment): void;
  overlay(width: number, height: number, w: number, h: number): number[];
  pick?(x: number, y: number): number | null;
};

/** The CSS matrix that puts a flat element where `lay` puts it in the world. */
export function onScreen(camera: THREE.PerspectiveCamera, lay: THREE.Matrix4, w: number, h: number) {
  const screen = new THREE.Matrix4().set(w / 2, 0, 0, w / 2, 0, -h / 2, 0, h / 2, 0, 0, 0, 0, 0, 0, 0, 1);
  const { elements } = screen.multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse).multiply(lay);
  // Browsers won't draw something squashed completely flat.
  elements[10] = 1;
  return elements;
}

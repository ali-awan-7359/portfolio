import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

/** What every world is drawn with: the renderer, and how finely it draws. */
export function createFilm(canvas: HTMLCanvasElement) {
  const small = Math.min(innerWidth, innerHeight) < 700;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const target = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 });
  const film = new EffectComposer(renderer, target);
  const bloom = new UnrealBloomPass(new THREE.Vector2(2, 2), 0.34, 0.7, 0.92);
  // A glint off something polished can be hundreds of times brighter than white, and would glow over half the screen.
  const bright = bloom.materialHighPassFilter;
  bright.fragmentShader = bright.fragmentShader.replace("0.0, 65504.0", "0.0, 1.4");
  const lens = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
  film.addPass(lens);
  film.addPass(bloom);
  film.addPass(new OutputPass());

  const usual = Math.min(devicePixelRatio || 1, 1.5);
  // Very large screens stay under six million pixels, or the graphics card runs out of memory.
  const most = Math.sqrt(6e6 / Math.max(1, innerWidth * innerHeight));
  const finest = Math.max(usual, Math.min(Math.max(1.25, Math.min(devicePixelRatio || 1, 2)), most));
  // From finest to roughest: pixels drawn for each one on the page, how smooth edges are, and whether bright things glow.
  // Sharpness goes last, because a blurry picture is what people notice.
  const levels = [
    { ratio: finest, samples: 4, glow: !small },
    { ratio: usual, samples: 4, glow: !small },
    { ratio: usual, samples: 2, glow: !small },
    { ratio: usual, samples: 2, glow: false },
    { ratio: usual * 0.85, samples: 2, glow: false },
  ];
  let { ratio } = levels[1];
  bloom.enabled = levels[1].glow;

  return {
    renderer,
    small,
    levels: levels.length,
    /** The last level that keeps every pixel. */
    sharp: levels.findLastIndex((level) => level.ratio === usual),
    /** Trades sharpness for speed. 0 is the sharpest. */
    setLevel(level: number) {
      const { samples, glow } = levels[level];
      ratio = levels[level].ratio;
      bloom.enabled = glow;
      if (film.renderTarget1.samples === samples) return;
      for (const picture of [film.renderTarget1, film.renderTarget2]) {
        picture.samples = samples;
        picture.dispose();
      }
    },
    /** Follows the size of the canvas, and says what it is. */
    fit() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const size = renderer.getSize(new THREE.Vector2());
      if (size.x !== w || size.y !== h || renderer.getPixelRatio() !== ratio) {
        renderer.setPixelRatio(ratio);
        renderer.setSize(w, h, false);
        film.setPixelRatio(ratio);
        film.setSize(w, h);
      }
      return { w, h, ratio };
    },
    /** `shine` is how strongly bright things glow. */
    show(scene: THREE.Scene, camera: THREE.Camera, shine = 0.34) {
      bloom.strength = shine;
      lens.scene = scene;
      lens.camera = camera;
      film.render();
    },
    dispose() {
      film.dispose();
      target.dispose();
      renderer.dispose();
    },
  };
}

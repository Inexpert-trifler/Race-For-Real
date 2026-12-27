import * as THREE from "three";
import { applyGroundDetail } from "./ground-detail";
import { leafShading } from "./leaf-shading";

/**
 * Material clean-up for the scanned circuits (`Track_Model`, Sketchfab exports converted by build_track.py).
 *
 * The scans' materials come out of a sim-mod → 3ds Max → Sketchfab → glTF chain and often carry values no real
 * surface has: Monza's main asphalt is roughness 0.0 (a mirror that reflects the sky as a pale blue glare), its
 * darker asphalt metalness 0.5, and Yas Marina's merged atlas leaves metalness unset (glTF default 1.0). Almost
 * every alpha card is exported as BLEND, so thousands of overlapping leaves are depth-sorted per mesh rather than
 * per leaf and far ones show through near ones, and some fully opaque billboards are blended for no reason.
 *
 * Rules (a channel with its own texture keeps its authored values):
 * - metalness 0, except names that say metal (barriers, fences, posts), capped at 0.6;
 * - roughness at least 0.65; named ground (asphalt, grass, kerbs, gravel, concrete, paint) at least 0.8;
 * - a blended material whose own opacity is 1 is classified by its texture's alpha (most names are generic, e.g.
 *   `Sepang691Mtl_4`): an opaque texture → opaque; mostly hard-edged alpha (foliage, crowds, signs) → alpha-tested
 *   cut-out that writes depth; soft alpha (baked shadows, gradients, glass) stays blended. A model with KTX2 textures
 *   carries the result in the material's extras (`alphaKind`), worked out from the source image when it was converted.
 * - an alpha-tested, double-sided card (the converted circuits' trees, bushes, crowds and railings) gets the leaf
 *   shading (leaf-shading.ts): its own normal from both sides, matte, and its coverage kept at a distance.
 * - a converted circuit's ground with `extras.groundDetail` gets its detail texture as a world-tiled layer
 *   (ground-detail.ts).
 */

const METAL = /metal|steel|chrome|armco|rail|guard|post|pole|truss/i;
const GROUND = /asph|apsh|road|tarmac|grass|gras|terrain|ground|curb|kerb|cord|gravel|sand|concrete|runoff/i;
/**
 * Fences, nets and wire: sparse cut-outs. The leaf shading lifts alpha with distance to keep dense foliage from
 * thinning out, which would turn a catch fence of thin strands into a solid sheet far away, so they keep the plain test
 */
export const SPARSE_CUTOUT = /fence|chain|chian|wire|grate|cage|catch|mesh|(^|[^a-z])net([^a-z]|$)/i;

/** Blended texels (alpha between these) that make a texture "soft" rather than a cut-out */
const SOFT_LO = 0.15;
const SOFT_HI = 0.85;
/** At most this share of the transparent texels may be soft for a cut-out */
const MAX_SOFT_SHARE = 0.45;
/** At least this share of the visible texels must survive a 0.5 cut for a cut-out (else it would vanish) */
const MIN_KEPT_SHARE = 0.5;
const SAMPLE_PX = 128;

type AlphaKind = "opaque" | "cutout" | "soft";

const cleaned = new WeakSet<THREE.Material>();
const alphaKinds = new WeakMap<THREE.Texture, AlphaKind>();

// These GLBs packed opaque RGB atlases even for wire and leaf cards. Rebuild a mask once per
// atlas at load time. Never key the opaque material that shares the same image.
export function importedCircuitMaterials() {
  const materials = new Map<string, THREE.MeshStandardMaterial>();
  const masks = new Map<string, THREE.Texture>();
  // Replace the exporter's A/B/C placeholders without changing a shared atlas.
  function circuitMap(map: THREE.Texture, variant: string) {
    const canvas = document.createElement("canvas");
    const image = map.image as HTMLImageElement;
    const rails = variant === "tram";
    canvas.width = rails ? image.width : 512;
    canvas.height = rails ? image.height : 128;
    const ctx = canvas.getContext("2d")!;
    if (rails) {
      ctx.filter = "grayscale(100%)";
      ctx.drawImage(image, 0, 0);
    } else {
      ctx.fillStyle = "#18222d";
      ctx.fillRect(0, 0, 512, 128);
      ctx.fillStyle = variant === "b" ? "#23dce4" : variant === "c" ? "#eef2f6" : "#c4ec12";
      ctx.fillRect(0, 101, 512, 10);
      ctx.transform(1, 0, -0.35, 1, 0, 0);
      for (let x = 0; x < 600; x += 128) ctx.fillRect(x, 20, 65, 62);
    }
    const result = new THREE.CanvasTexture(canvas);
    result.colorSpace = THREE.SRGBColorSpace;
    result.flipY = map.flipY;
    result.wrapS = map.wrapS;
    result.wrapT = map.wrapT;
    result.channel = map.channel;
    result.offset.copy(map.offset);
    result.repeat.copy(map.repeat);
    result.rotation = map.rotation;
    return result;
  }
  function mask(map: THREE.Texture, wire: boolean) {
    const key = map.uuid + wire;
    const cached = masks.get(key);
    if (cached) return cached;
    const image = map.image as HTMLImageElement;
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(image, 0, 0);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const a = pixels.data;
    for (let i = 0; i < a.length; i += 4) {
      // Wire is light grey against a blue-black matte. Leaves need to keep darker greens.
      const brightness = wire ? Math.min(a[i], a[i+1], a[i+2]) : Math.max(a[i], a[i+1], a[i+2]);
      const alpha = Math.min(a[i+3], Math.max(0, brightness - (wire ? 48 : 15)) * 10);
      a[i] = a[i+1] = a[i+2] = alpha;
    }
    ctx.putImageData(pixels, 0, 0);
    const texture = new THREE.CanvasTexture(canvas);
    texture.flipY = map.flipY;
    texture.wrapS = map.wrapS;
    texture.wrapT = map.wrapT;
    texture.offset.copy(map.offset);
    texture.repeat.copy(map.repeat);
    texture.rotation = map.rotation;
    texture.channel = map.channel;
    masks.set(key, texture);
    return texture;
  }
  return (source: THREE.Material, name: string) => {
    if (!(source instanceof THREE.MeshStandardMaterial)) return source;
    const kind = /^gnd.*(road_common|road_unique|road-_)/i.test(name) ? "road"
      : /^gnd.*(kerb|curb|ripple)/i.test(name) ? "kerb"
      : /^gnd.*(grass|turf)/i.test(name) ? "grass"
      : /^gnd.*(gravel|sand)/i.test(name) ? "gravel"
      : /^gnd.*asphalt/i.test(name) ? "asphalt"
      : /^overlay.*(grid|line|paint|stripe)/i.test(name) ? "paint"
      : /fencewire|fence-wire|fence_metal_catch|fence-mat_metal_rail|chainlink|chain_link|wiremesh|catchfence|fence_mesh|alpha.*fence|fence.*alpha/i.test(name) ? "wire"
      : !/noalpha|trunk/i.test(name) && /alpha|crowd|treeline|foliage|tree_card|treediff|_tree-|leaves|_mesh_grid/i.test(name) ? "card"
      : /glass-|window_glass/i.test(name) ? (/^arc_.*window/i.test(name) ? "glazing" : "glass")
      : /branding_/i.test(name) ? "sign"
      : /armco|guardrail|galv_steel|metal_rail/i.test(name) ? "steel"
      : /concrete|cement|pitwall/i.test(name) ? "concrete" : "solid";
    const variant = /road_unique-tramtracks/i.test(name) ? "tram"
      : /branding_(?:concrete|billboard_[abc]|banners(?:_small)?)_base_([abc])_/i.exec(name)?.[1];
    const key = source.uuid + kind + (variant ?? "");
    const previous = materials.get(key);
    if (previous) return previous;
    const mat = source.clone();
    mat.name = kind + "_" + source.name;
    if (variant && mat.map?.image) {
      mat.map = circuitMap(mat.map, variant);
      if (variant !== "tram") mat.name = "circuit_banner";
    }
    if (mat.map) mat.map.colorSpace = THREE.SRGBColorSpace;
    for (const tex of [mat.normalMap, mat.roughnessMap, mat.metalnessMap]) {
      if (tex) tex.colorSpace = THREE.NoColorSpace;
    }
    mat.userData.importedRoad = kind === "road";
    if (kind === "paint") {
      mat.polygonOffset = true;
      mat.polygonOffsetFactor = -1;
      mat.polygonOffsetUnits = -1;
    }
    if (kind === "grass") mat.color.multiply(new THREE.Color(0xe4f4d9));
    mat.metalness = kind === "wire" ? 0.35 : 0;
    mat.roughness = kind === "glass" ? 0.25 : kind === "road" ? 0.76 : 0.86;
    // Opaque building windows reflect the environment without exposing hollow interiors.
    if (kind === "glazing") {
      mat.color.multiply(new THREE.Color(mat.map ? 0xc6d8eb : 0x66849b));
      mat.roughness = 0.23;
      mat.metalness = 0.24;
      mat.envMapIntensity = 1.25;
    }
    if (kind === "steel") {
      mat.metalness = 0.55;
      mat.roughness = 0.46;
    }
    if (kind === "concrete") mat.roughness = 0.94;
    if (kind === "solid" && !mat.map) mat.color.multiplyScalar(0.75);
    const cutout = kind === "wire" || kind === "card";
    mat.side = cutout || kind === "glass" ? THREE.DoubleSide : THREE.FrontSide;
    mat.transparent = kind === "glass";
    mat.depthWrite = !mat.transparent;
    if (mat.transparent) mat.opacity = 0.56;
    if (cutout && mat.map?.image) {
      mat.alphaMap = mask(mat.map, kind === "wire");
      mat.alphaTest = kind === "wire" ? 0.31 : 0.48;
    }
    materials.set(key, mat);
    return mat;
  };
}

function alphaKind(tex: THREE.Texture): AlphaKind {
  const cached = alphaKinds.get(tex);
  if (cached) return cached;
  let kind: AlphaKind = "soft";
  const image = tex.image as (CanvasImageSource & { width?: number; height?: number }) | undefined;
  if (typeof document !== "undefined" && image && image.width && image.height) {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = SAMPLE_PX;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (ctx) {
        ctx.drawImage(image, 0, 0, SAMPLE_PX, SAMPLE_PX);
        const px = ctx.getImageData(0, 0, SAMPLE_PX, SAMPLE_PX).data;
        let transparent = 0;
        let soft = 0;
        let visible = 0;
        let kept = 0;
        for (let i = 3; i < px.length; i += 4) {
          const a = px[i] / 255;
          if (a < 0.95) transparent++;
          if (a > SOFT_LO && a < SOFT_HI) soft++;
          if (a > 0.02) visible++;
          if (a >= 0.5) kept++;
        }
        if (transparent === 0) kind = "opaque";
        else if (soft / transparent <= MAX_SOFT_SHARE && kept / Math.max(visible, 1) >= MIN_KEPT_SHARE) kind = "cutout";
      }
    } catch {
      // unreadable image (tainted canvas): leave it blended
    }
  }
  alphaKinds.set(tex, kind);
  return kind;
}

export function cleanScanMaterial(mat: THREE.Material): void {
  if (cleaned.has(mat)) return;
  cleaned.add(mat);
  const std = mat as THREE.MeshStandardMaterial;
  if (!std.isMeshStandardMaterial) return;
  const name = mat.name ?? "";

  if (!std.metalnessMap) std.metalness = METAL.test(name) ? Math.min(std.metalness, 0.6) : 0;
  if (!std.roughnessMap) std.roughness = Math.max(std.roughness, GROUND.test(name) ? 0.8 : 0.65);

  if (std.transparent && std.map && std.opacity >= 0.99) {
    // A KTX2 texture has no pixels to read here: the converter stored its kind (scripts/tracks/ktx2-track-textures.mjs)
    const stored = std.userData.alphaKind as AlphaKind | undefined;
    const kind = stored === "opaque" || stored === "cutout" || stored === "soft" ? stored : alphaKind(std.map);
    if (kind === "opaque") {
      std.transparent = false;
      std.depthWrite = true;
    } else if (kind === "cutout") {
      std.transparent = false;
      std.alphaTest = Math.max(std.alphaTest, 0.5);
      std.depthWrite = true;
    }
  }
  const isGroundOverlay = typeof std.userData?.depthOffset === "number" || Boolean(std.userData?.decal);
  if (std.alphaTest > 0 && std.side === THREE.DoubleSide && !SPARSE_CUTOUT.test(name) && !isGroundOverlay) leafShading(std);
  applyGroundDetail(std);
  std.needsUpdate = true;
}

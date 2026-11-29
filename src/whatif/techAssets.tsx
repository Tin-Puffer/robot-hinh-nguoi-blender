/**
 * Loads CC0 Poly Haven models (public/models/<id>/<id>.gltf) and HDRIs
 * (public/hdri/*.hdr) for the 3D worlds. Rendering waits (delayRender) until
 * everything is loaded; models are cached per id and cloned per instance.
 */
import React, { useEffect, useMemo, useState } from "react";
import { cancelRender, continueRender, delayRender, staticFile } from "remotion";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import type { V3 } from "./techKit";

const modelCache = new Map<string, Promise<THREE.Group>>();
const hdrCache = new Map<string, Promise<THREE.DataTexture>>();
// already-loaded results, so a remounting scene can render on its first frame
const modelDone = new Map<string, THREE.Group>();
const hdrDone = new Map<string, THREE.DataTexture>();

export const loadModel = (id: string) => {
  if (!modelCache.has(id)) {
    modelCache.set(
      id,
      new GLTFLoader().loadAsync(staticFile(`models/${id}/${id}.gltf`)).then((g) => {
        g.scene.traverse((o) => {
          const m = o as THREE.Mesh;
          if (m.isMesh) {
            const mt = m.material as THREE.MeshStandardMaterial;
            if (mt && mt.map) mt.map.anisotropy = 8;
          }
        });
        modelDone.set(id, g.scene);
        return g.scene;
      }),
    );
  }
  return modelCache.get(id)!;
};

export const loadHdr = (file: string) => {
  if (!hdrCache.has(file)) {
    hdrCache.set(
      file,
      new RGBELoader().loadAsync(staticFile(`hdri/${file}`)).then((t) => {
        t.mapping = THREE.EquirectangularReflectionMapping;
        hdrDone.set(file, t);
        return t;
      }),
    );
  }
  return hdrCache.get(file)!;
};

export type Assets = { models: Record<string, THREE.Group>; hdr?: THREE.DataTexture };

/** Loads the given models (+ optional HDRI) and blocks rendering until ready. */
export const useAssets = (ids: string[], hdri?: string): Assets | null => {
  const ready = ids.every((id) => modelDone.has(id)) && (!hdri || hdrDone.has(hdri));
  const [assets, setAssets] = useState<Assets | null>(() =>
    ready ? { models: Object.fromEntries(ids.map((id) => [id, modelDone.get(id)!])), hdr: hdri ? hdrDone.get(hdri) : undefined } : null,
  );
  const [handle] = useState(() => (ready ? null : delayRender(`3D assets: ${ids.length} models`, { timeoutInMilliseconds: 120000 })));
  useEffect(() => {
    if (handle === null) return;
    Promise.all([Promise.all(ids.map(loadModel)), hdri ? loadHdr(hdri) : Promise.resolve(undefined)])
      .then(([list, hdr]) => {
        const models: Record<string, THREE.Group> = {};
        ids.forEach((id, k) => (models[id] = list[k]));
        setAssets({ models, hdr });
      })
      .catch((e) => cancelRender(e));
  }, []);
  // release the render only after the scene has re-rendered with the assets
  useEffect(() => {
    if (assets && handle !== null) requestAnimationFrame(() => continueRender(handle));
  }, [assets]);
  return assets;
};

/** One placed instance of a loaded model (Three.js coords, metres). */
export const Model: React.FC<{ a: Assets; id: string; p?: V3; r?: V3; s?: number | V3; tint?: string }> = ({ a, id, p = [0, 0, 0], r = [0, 0, 0], s = 1, tint }) => {
  const obj = useMemo(() => {
    const c = a.models[id].clone(true);
    if (tint) {
      c.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) {
          m.material = (m.material as THREE.MeshStandardMaterial).clone();
          (m.material as THREE.MeshStandardMaterial).color.multiply(new THREE.Color(tint));
        }
      });
    }
    return c;
  }, [a, id, tint]);
  const sc: V3 = typeof s === "number" ? [s, s, s] : s;
  return <primitive object={obj} position={p} rotation={r} scale={sc} />;
};

export const LAB_MODELS = [
  "steel_frame_shelves_01", "metal_office_desk", "modern_arm_chair_01", "desk_lamp_arm_01", "magnifying_glass_01",
  "industrial_microscope", "circuit_board", "retro_multimeter", "tool_cart", "modular_industrial_pipes_01",
  "modular_electric_cables", "potted_plant_01", "security_camera_01", "power_box_01", "hanging_industrial_lamp",
  "plastic_crate_01", "classic_laptop", "metal_tool_chest", "flood_lights",
];

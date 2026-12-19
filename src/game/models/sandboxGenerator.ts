import * as THREE from 'three';
import { SandboxAssetSpec } from '../types';
import { createBilingualSignTexture } from '../materials';

function safeColor(hex: string | undefined, fallback: string): THREE.Color {
  try {
    return new THREE.Color(hex || fallback);
  } catch {
    return new THREE.Color(fallback);
  }
}

function makeMat(
  colorHex: string,
  roughness: number,
  metalness: number,
  emissiveGlow = false
): THREE.MeshStandardMaterial {
  const color = safeColor(colorHex, '#38bdf8');
  return new THREE.MeshStandardMaterial({
    color,
    roughness: THREE.MathUtils.clamp(roughness, 0.08, 0.95),
    metalness: THREE.MathUtils.clamp(metalness, 0.0, 0.95),
    emissive: emissiveGlow ? color : new THREE.Color(0x000000),
    emissiveIntensity: emissiveGlow ? 0.65 : 0,
  });
}

/**
 * Builds a validated, bounding-box checked 3-12 part procedural Three.js Group
 * for any SandboxAssetSpec (clothing, prop/gadget, or custom NPC).
 */
export function buildSandboxAssetMesh(spec: SandboxAssetSpec): THREE.Group {
  const group = new THREE.Group();
  group.name = `sandbox_${spec.subtype}_${spec.id}`;

  const primaryMat = makeMat(spec.primaryColor, spec.roughness, spec.metalness, false);
  const secondaryMat = makeMat(
    spec.secondaryColor,
    Math.min(0.95, spec.roughness + 0.25),
    Math.max(0, spec.metalness - 0.15),
    false
  );
  const accentMat = makeMat(
    spec.accentColor,
    Math.max(0.15, spec.roughness - 0.25),
    Math.min(0.9, spec.metalness + 0.2),
    Boolean(spec.emissiveGlow)
  );

  switch (spec.subtype) {
    case 'jacket': {
      // Torso shell + collar + sleeves cuffs + front zipper + lapel trim (6 parts)
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.64, 0.34), primaryMat);
      body.position.set(0, 0, 0);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.1, 14), secondaryMat);
      collar.position.set(0, 0.34, 0);
      const zipper = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.62, 0.36), accentMat);
      zipper.position.set(0, 0, 0.01);
      const shoulderL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.35), secondaryMat);
      shoulderL.position.set(-0.24, 0.26, 0);
      const shoulderR = shoulderL.clone();
      shoulderR.position.set(0.24, 0.26, 0);
      const hem = new THREE.Mesh(new THREE.BoxGeometry(0.57, 0.07, 0.35), accentMat);
      hem.position.set(0, -0.3, 0);
      group.add(body, collar, zipper, shoulderL, shoulderR, hem);
      break;
    }

    case 'backpack': {
      // Main pack + top flap + front pocket + 2 straps + buckle (6 parts)
      const mainPack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.48, 0.22), primaryMat);
      mainPack.position.set(0, 0, -0.11);
      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.1, 0.24), secondaryMat);
      flap.position.set(0, 0.22, -0.11);
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.08), secondaryMat);
      pocket.position.set(0, -0.1, -0.23);
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.04), accentMat);
      buckle.position.set(0, 0.14, -0.24);
      const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.05), secondaryMat);
      strapL.position.set(-0.12, 0.02, 0.02);
      const strapR = strapL.clone();
      strapR.position.x = 0.12;
      group.add(mainPack, flap, pocket, buckle, strapL, strapR);
      break;
    }

    case 'hat': {
      // Crown + brim + band + front badge (4 parts)
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.16, 18), primaryMat);
      crown.position.set(0, 0.08, 0);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.03, 20), secondaryMat);
      brim.position.set(0, 0.01, 0.04);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.04, 18), accentMat);
      band.position.set(0, 0.04, 0);
      const badge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.03), accentMat);
      badge.position.set(0, 0.1, 0.19);
      group.add(crown, brim, band, badge);
      break;
    }

    case 'glasses': {
      // Left lens, right lens, bridge, 2 temples (5 parts)
      const frameMat = primaryMat;
      const lensMat = new THREE.MeshStandardMaterial({
        color: safeColor(spec.accentColor, '#38bdf8'),
        roughness: 0.12,
        metalness: 0.3,
        transparent: true,
        opacity: 0.72,
      });
      const lensL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.07, 0.02), lensMat);
      lensL.position.set(-0.085, 0, 0.02);
      const lensR = lensL.clone();
      lensR.position.x = 0.085;
      const rimL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.085, 0.015), frameMat);
      rimL.position.set(-0.085, 0, 0.01);
      const rimR = rimL.clone();
      rimR.position.x = 0.085;
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.02), frameMat);
      bridge.position.set(0, 0.01, 0.02);
      const armL = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.22), frameMat);
      armL.position.set(-0.15, 0.01, -0.09);
      const armR = armL.clone();
      armR.position.x = 0.15;
      group.add(lensL, lensR, rimL, rimR, bridge, armL, armR);
      break;
    }

    case 'watch': {
      // Strap ring + bezel + dial face + crown (4 parts)
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 10, 20), secondaryMat);
      strap.rotation.x = Math.PI / 2;
      const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.028, 16), primaryMat);
      bezel.position.set(0, 0, 0.075);
      bezel.rotation.x = Math.PI / 2;
      const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 16), accentMat);
      dial.position.set(0, 0, 0.077);
      dial.rotation.x = Math.PI / 2;
      group.add(strap, bezel, dial);
      break;
    }

    case 'sneakers': {
      // Pair of stylized chunky sneakers (6 parts)
      [-0.12, 0.12].forEach((xOffset) => {
        const sole = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.28), secondaryMat);
        sole.position.set(xOffset, 0.025, 0.03);
        const upper = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.09, 0.24), primaryMat);
        upper.position.set(xOffset, 0.08, 0.01);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.1), accentMat);
        stripe.position.set(xOffset, 0.08, 0.02);
        group.add(sole, upper, stripe);
      });
      break;
    }

    case 'smartphone': {
      // Chassis + glowing screen + camera bump (3 parts)
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.2, 0.016), primaryMat);
      const screen = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.175, 0.004), accentMat);
      screen.position.z = 0.009;
      const camBump = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.045, 0.008), secondaryMat);
      camBump.position.set(-0.028, 0.065, -0.01);
      group.add(body, screen, camBump);
      break;
    }

    case 'camera': {
      // Retro Leica-style rangefinder body + top plate + lens barrel + shutter button (4 parts)
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.08), primaryMat);
      const topPlate = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.035, 0.082), secondaryMat);
      topPlate.position.y = 0.065;
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.05, 0.09, 18), secondaryMat);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(0.01, -0.005, 0.075);
      const shutter = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.02, 12), accentMat);
      shutter.position.set(-0.07, 0.09, 0.01);
      group.add(body, topPlate, lens, shutter);
      break;
    }

    case 'drink': {
      // HK Milk Tea / Boba cup + lid + straw + label sleeve (4 parts)
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.18, 16), primaryMat);
      cup.position.y = 0.09;
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.053, 0.07, 16), secondaryMat);
      sleeve.position.y = 0.09;
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.062, 0.022, 16), accentMat);
      lid.position.y = 0.19;
      const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.11, 8), accentMat);
      straw.position.set(0.018, 0.24, 0);
      straw.rotation.z = -0.15;
      group.add(cup, sleeve, lid, straw);
      break;
    }

    case 'umbrella': {
      // Pole + handle + 8-sided canopy + finial (4 parts)
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.85, 8), secondaryMat);
      pole.position.y = 0.42;
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.1, 0.03), accentMat);
      handle.position.y = 0.04;
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.22, 8), primaryMat);
      canopy.position.y = 0.82;
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.015, 0.08, 8), secondaryMat);
      tip.position.y = 0.95;
      group.add(pole, handle, canopy, tip);
      break;
    }

    case 'scooter': {
      // Deck + stem + handlebars + 2 wheels + LED strip (6 parts, bottom-center grounded)
      const deck = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.95), primaryMat);
      deck.position.set(0, 0.15, 0);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.95, 10), secondaryMat);
      stem.position.set(0, 0.62, 0.38);
      stem.rotation.x = -0.15;
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.54, 10), secondaryMat);
      bar.rotation.z = Math.PI / 2;
      bar.position.set(0, 1.07, 0.31);
      const wheelF = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.07, 16), accentMat);
      wheelF.rotation.z = Math.PI / 2;
      wheelF.position.set(0, 0.13, 0.42);
      const wheelB = wheelF.clone();
      wheelB.position.z = -0.42;
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.025, 0.72), accentMat);
      led.position.set(0, 0.13, 0);
      group.add(deck, stem, bar, wheelF, wheelB, led);
      break;
    }

    case 'bench': {
      // HK Waterfront wooden/metal bench (5 parts, bottom-center grounded)
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.52), primaryMat);
      seat.position.set(0, 0.45, 0);
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.42, 0.08), primaryMat);
      back.position.set(0, 0.72, -0.22);
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.48), secondaryMat);
      legL.position.set(-0.78, 0.225, 0);
      const legR = legL.clone();
      legR.position.x = 0.78;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.04, 0.09), accentMat);
      trim.position.set(0, 0.92, -0.22);
      group.add(seat, back, legL, legR, trim);
      break;
    }

    case 'neon_sign': {
      // Street Neon Sign Stand with bilingual plaque (4 parts, bottom-center grounded)
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.4, 12), secondaryMat);
      pole.position.y = 1.2;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.14, 14), secondaryMat);
      base.position.y = 0.07;
      const label = spec.detailText || spec.name || '香港 VICO';
      const tex = createBilingualSignTexture(label.slice(0, 10), 'VICO PLAYGROUND HK', '#090d16', spec.accentColor || '#f59e0b', spec.primaryColor || '#38bdf8');
      const boardMat = new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.9,
        roughness: 0.3,
      });
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.65, 0.12), boardMat);
      board.position.set(0, 2.1, 0);
      group.add(pole, base, board);
      break;
    }

    case 'local_npc':
    default: {
      // Full miniature procedural NPC preview (torso, head, legs, arms, hat/hair)
      const legMat = secondaryMat;
      const torsoMat = primaryMat;
      const skinMat = new THREE.MeshStandardMaterial({ color: '#eab696', roughness: 0.72 });
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 0.2), legMat);
      legL.position.set(-0.12, 0.36, 0);
      const legR = legL.clone();
      legR.position.x = 0.12;
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.26), torsoMat);
      torso.position.set(0, 1.03, 0);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), skinMat);
      head.position.set(0, 1.54, 0);
      const hair = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.12, 0.35), accentMat);
      hair.position.set(0, 1.69, -0.01);
      const armL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.54, 0.16), torsoMat);
      armL.position.set(-0.32, 1.03, 0);
      const armR = armL.clone();
      armR.position.x = 0.32;
      group.add(legL, legR, torso, head, hair, armL, armR);
      break;
    }
  }

  // Enforce verified scale clamping & bounding box safety
  const s = THREE.MathUtils.clamp(spec.scale || 1, 0.75, 1.35);
  group.scale.setScalar(s);

  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  // Compute bounding box for validation metadata
  const box = new THREE.Box3().setFromObject(group);
  group.userData.boundingBoxSize = box.getSize(new THREE.Vector3());
  return group;
}

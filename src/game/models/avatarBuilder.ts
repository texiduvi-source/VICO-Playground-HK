import * as THREE from 'three';
import { SandboxAssetSpec } from '../types';
import { buildSandboxAssetMesh } from './sandboxGenerator';

export type GaitStyle =
  | 'confident_stride'
  | 'brisk_exec'
  | 'relaxed_stroll'
  | 'playful_bounce'
  | 'elder_steady'
  | 'jogger_spring'
  | 'graceful_sway';

export interface CharacterAppearance {
  skinColor: string;
  hairColor: string;
  shirtColor: string;
  pantsColor: string;
  shoeColor: string;
  hasBackpack?: boolean;
  backpackColor?: string;
  hasGlasses?: boolean;
  hasSuitcase?: boolean;
  isFemaleExec?: boolean;
  isFilipina?: boolean;
  gaitStyle?: GaitStyle;
  handItem?: 'phone' | 'coffee' | 'bag' | 'camera' | 'none';
}

export interface ArticulatedAvatar {
  root: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  headGroup: THREE.Group;
  hairBackGroup: THREE.Group;
  eyelidL: THREE.Mesh;
  eyelidR: THREE.Mesh;
  mouthMesh: THREE.Mesh;
  umbrellaGroup: THREE.Group;
  heldPhotoCam: THREE.Group;
  isFemaleExec: boolean;
  isFilipina: boolean;
  gaitStyle: GaitStyle;
  blinkTimer: number;
  anchors: {
    torso: THREE.Group;
    head: THREE.Group;
    eyes: THREE.Group;
    back: THREE.Group;
    wrist: THREE.Group;
    feet: THREE.Group;
    rightHand: THREE.Group;
  };
  applySandboxEquipment: (items: SandboxAssetSpec[]) => void;
  setUmbrellaOpen: (open: boolean) => void;
  setSmileState: (smiling: boolean) => void;
  applyGait: (elapsed: number, walkSpeed: number, phaseOffset?: number) => void;
  updateFaceAnimation: (dt: number, elapsed: number, isTalking: boolean, walkSpeed: number) => void;
  poseHoldingCamera: (active: boolean) => void;
  setSeatedPose: (seated: boolean) => void;
}

export function createArticulatedAvatar(
  appearance: CharacterAppearance,
  umbrellaColor = '#0ea5e9'
): ArticulatedAvatar {
  const root = new THREE.Group();
  const bodyContainer = new THREE.Group();
  root.add(bodyContainer);
  const isFemale = Boolean(appearance.isFemaleExec);
  const isFilipina = Boolean(appearance.isFilipina || appearance.skinColor.toLowerCase() === '#d99b72');
  const gaitStyle: GaitStyle =
    appearance.gaitStyle ||
    (isFilipina ? 'graceful_sway' : isFemale ? 'brisk_exec' : 'confident_stride');

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: appearance.skinColor,
    roughness: isFilipina ? 0.48 : 0.56,
    metalness: 0.02,
    clearcoat: isFilipina ? 0.14 : 0.06,
    clearcoatRoughness: 0.55,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: appearance.hairColor,
    roughness: isFilipina ? 0.42 : 0.68,
    metalness: 0.08,
  });
  const shirtMat = new THREE.MeshStandardMaterial({ color: appearance.shirtColor, roughness: 0.54 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: appearance.pantsColor, roughness: 0.68 });
  const shoeMat = new THREE.MeshPhysicalMaterial({
    color: appearance.shoeColor,
    roughness: 0.34,
    metalness: 0.08,
    clearcoat: 0.35,
  });
  const soleMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.65 });
  const trimMetalMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.85, roughness: 0.25 });

  // Sculpted Torso (tailored waist & rounded shoulders)
  const torsoW = isFemale ? 0.40 : 0.47;
  const torsoD = isFemale ? 0.23 : 0.27;
  const torsoMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(torsoW * 0.54, isFemale ? torsoW * 0.44 : torsoW * 0.50, 0.58, 12),
    shirtMat
  );
  torsoMesh.scale.set(1.06, 1.0, torsoD / (torsoW * 0.52));
  torsoMesh.position.y = 1.07;
  torsoMesh.castShadow = true;

  // Rounded shoulder caps for natural silhouette
  for (const sx of [-1, 1]) {
    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(isFemale ? 0.085 : 0.105, 10, 8), shirtMat);
    shoulderCap.position.set(sx * (isFemale ? 0.22 : 0.27), 1.31, 0);
    bodyContainer.add(shoulderCap);
  }

  // Waist belt + metallic buckle for executive realism
  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(isFemale ? 0.185 : 0.225, isFemale ? 0.195 : 0.23, 0.055, 12),
    new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.45, metalness: 0.25 })
  );
  belt.scale.set(1.12, 1, 0.68);
  belt.position.y = 0.81;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.03), trimMetalMat);
  buckle.position.set(0, 0.81, isFemale ? 0.135 : 0.16);
  bodyContainer.add(belt, buckle);

  if (isFemale) {
    // Sculpted blouse lapel, blazer collar & contoured hip/skirt
    const lapelMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.46 });
    const blouse = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.032), lapelMat);
    blouse.position.set(0, 1.18, torsoD / 2 + 0.014);
    const chestContour = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), shirtMat);
    chestContour.scale.set(1.55, 0.72, isFilipina ? 0.72 : 0.56);
    chestContour.position.set(0, 1.18, 0.085);
    const skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(isFilipina ? 0.205 : 0.195, isFilipina ? 0.275 : 0.25, isFilipina ? 0.28 : 0.34, 16),
      pantsMat
    );
    skirt.scale.set(1.08, 1, isFilipina ? 0.92 : 0.82);
    skirt.position.set(0, isFilipina ? 0.71 : 0.68, 0);
    // Subtle necklace pendant for Filipina/executive avatars
    const pendant = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.9, roughness: 0.2 }));
    pendant.position.set(0, 1.31, 0.11);
    bodyContainer.add(blouse, chestContour, skirt, pendant);
  } else {
    // Tailored collar button line & pocket square
    const buttonLine = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.42, 0.02), new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.4 }));
    buttonLine.position.set(0, 1.09, torsoD / 2 + 0.01);
    bodyContainer.add(buttonLine);
  }

  // Sculpted Neck
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.105, 0.12, 12), skinMat);
  collar.position.y = 1.39;

  // Hyperreal Head Group: contoured skull, cheeks, nose bridge, ears, eyebrows, blinking eyelids, smiling teeth & layered hair
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.56, 0);
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.158, 16, 14), skinMat);
  headMesh.scale.set(0.95, 1.08, 0.98);
  headMesh.castShadow = true;

  // Soft cheekbones & jaw contour (warmer/more marked on Filipina avatars)
  const cheekMat = new THREE.MeshStandardMaterial({
    color: isFilipina ? '#c97160' : isFemale ? '#d88c82' : appearance.skinColor,
    roughness: 0.55,
    transparent: isFilipina || isFemale,
    opacity: isFilipina ? 0.34 : isFemale ? 0.2 : 0.0,
  });
  const cheekL = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), cheekMat);
  cheekL.scale.set(1.1, 0.72, 0.65);
  cheekL.position.set(-0.088, -0.028, 0.128);
  const cheekR = cheekL.clone();
  cheekR.position.x = 0.088;

  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), skinMat);
  jaw.scale.set(0.92, 0.62, 0.9);
  jaw.position.set(0, -0.085, 0.03);

  // Sculpted Nose bridge & tip
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.072, 10), skinMat);
  nose.rotation.x = Math.PI * 0.44;
  nose.position.set(0, -0.012, 0.158);
  const earGeo = new THREE.SphereGeometry(0.034, 8, 8);
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.scale.set(0.55, 1.15, 0.72);
  earL.position.set(-0.152, 0.0, -0.005);
  const earR = earL.clone();
  earR.position.x = 0.152;
  if (isFemale || isFilipina) {
    const earringMat = new THREE.MeshStandardMaterial({ color: '#fde047', metalness: 0.92, roughness: 0.18 });
    const egL = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), earringMat);
    egL.position.set(-0.156, -0.04, 0.004);
    const egR = egL.clone();
    egR.position.x = 0.156;
    headGroup.add(egL, egR);
  }

  // Eyes (sclera + expressive dark/warm iris + highlight specular + arched brows + eyelashes + blinking eyelids)
  const scleraMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.2 });
  const irisMat = new THREE.MeshPhysicalMaterial({ color: isFilipina ? '#271710' : '#0f172a', roughness: 0.08, clearcoat: 1.0 });
  const glintMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const browMat = new THREE.MeshStandardMaterial({ color: appearance.hairColor, roughness: 0.75 });

  const eyeWhiteL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), scleraMat);
  eyeWhiteL.scale.set(1.18, 0.78, 0.55);
  eyeWhiteL.position.set(-0.064, 0.032, 0.138);
  const eyeWhiteR = eyeWhiteL.clone();
  eyeWhiteR.position.x = 0.064;

  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), irisMat);
  eyeL.position.set(-0.064, 0.032, 0.150);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.064;

  const glintL = new THREE.Mesh(new THREE.SphereGeometry(0.005, 6, 6), glintMat);
  glintL.position.set(-0.058, 0.038, 0.163);
  const glintR = glintL.clone();
  glintR.position.x = 0.070;

  const browL = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.011, 0.016), browMat);
  browL.position.set(-0.066, 0.066, 0.145);
  browL.rotation.z = 0.1;
  const browR = browL.clone();
  browR.position.x = 0.066;
  browR.rotation.z = -0.1;

  const eyelidL = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.048, 0.026), skinMat);
  eyelidL.position.set(-0.064, 0.034, 0.154);
  eyelidL.scale.y = 0.05;
  const eyelidR = eyelidL.clone();
  eyelidR.position.x = 0.064;

  // Expressive Lips & Smiling Teeth Mesh (widens and shows warm smile when talking/laughing)
  const mouthMat = new THREE.MeshStandardMaterial({
    color: isFilipina ? '#d94862' : isFemale ? '#be123c' : '#8b3a3a',
    roughness: 0.36,
  });
  const mouthMesh = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.022, 0.022), mouthMat);
  mouthMesh.position.set(0, -0.076, 0.142);

  const teethMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.068, 0.016, 0.016),
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.25 })
  );
  teethMesh.position.set(0, -0.074, 0.149);
  teethMesh.visible = isFilipina;

  // Layered Sculpted Hair + Hair Sway Back Group
  const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.168, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
  hairTop.scale.set(0.98, 1.06, 1.02);
  hairTop.position.set(0, 0.045, -0.012);
  const hairFringe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.062, 0.065), hairMat);
  hairFringe.position.set(0, 0.118, 0.125);
  hairFringe.rotation.x = 0.18;
  const hairSideL = new THREE.Mesh(new THREE.BoxGeometry(0.062, isFemale ? 0.34 : 0.18, 0.24), hairMat);
  hairSideL.position.set(-0.15, isFemale ? -0.02 : 0.05, -0.02);
  const hairSideR = hairSideL.clone();
  hairSideR.position.x = 0.15;

  const hairBackGroup = new THREE.Group();
  hairBackGroup.position.set(0, 0.06, -0.14);
  const hairBack = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, isFemale ? 0.19 : 0.14, isFemale ? 0.44 : 0.22, 12),
    hairMat
  );
  hairBack.scale.set(1.12, 1.0, 0.42);
  hairBack.position.set(0, isFemale ? -0.16 : -0.04, -0.02);
  hairBackGroup.add(hairBack);

  headGroup.add(
    headMesh,
    jaw,
    cheekL,
    cheekR,
    nose,
    earL,
    earR,
    eyeWhiteL,
    eyeWhiteR,
    eyeL,
    eyeR,
    glintL,
    glintR,
    browL,
    browR,
    eyelidL,
    eyelidR,
    mouthMesh,
    teethMesh,
    hairTop,
    hairFringe,
    hairSideL,
    hairSideR,
    hairBackGroup
  );

  // Optional default glasses
  if (appearance.hasGlasses) {
    const gMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.2, metalness: 0.8 });
    const gL = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.052, 0.02), gMat);
    gL.position.set(-0.064, 0.032, 0.165);
    const gR = gL.clone();
    gR.position.x = 0.064;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.014, 0.02), gMat);
    bridge.position.set(0, 0.036, 0.165);
    headGroup.add(gL, gR, bridge);
  }

  // Sculpted Multi-Part Legs (voluptuous rounded thigh + shaped calf + ankle for Filipina avatars)
  const makeLeg = (x: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.74, 0);
    const legMat = isFemale ? skinMat : pantsMat;

    const thighTopR = isFilipina ? 0.106 : isFemale ? 0.086 : 0.095;
    const thighBotR = isFilipina ? 0.082 : isFemale ? 0.068 : 0.082;
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(thighTopR, thighBotR, 0.34, 14), legMat);
    thigh.scale.set(isFilipina ? 1.06 : 1.0, 1.0, isFilipina ? 1.14 : 1.02);
    thigh.position.y = -0.17;
    thigh.castShadow = true;

    const knee = new THREE.Mesh(new THREE.SphereGeometry(thighBotR * 0.96, 10, 8), legMat);
    knee.position.set(0, -0.34, 0.012);

    const calf = new THREE.Mesh(
      new THREE.CylinderGeometry(isFilipina ? 0.078 : 0.068, isFilipina ? 0.048 : 0.054, 0.30, 14),
      legMat
    );
    calf.scale.set(isFilipina ? 1.04 : 0.98, 1.0, isFilipina ? 1.12 : 1.0);
    calf.position.set(0, -0.49, -0.008);
    calf.castShadow = true;

    const shoeUpper = new THREE.Mesh(
      new THREE.BoxGeometry(isFemale ? 0.135 : 0.175, 0.082, 0.25),
      shoeMat
    );
    shoeUpper.position.set(0, -0.665, 0.032);
    shoeUpper.castShadow = true;
    const shoeToe = new THREE.Mesh(
      new THREE.SphereGeometry(isFemale ? 0.068 : 0.086, 10, 8),
      shoeMat
    );
    shoeToe.scale.set(1.0, 0.56, 1.05);
    shoeToe.position.set(0, -0.675, 0.138);
    const shoeSole = new THREE.Mesh(
      new THREE.BoxGeometry(isFemale ? 0.145 : 0.185, 0.034, 0.265),
      soleMat
    );
    shoeSole.position.set(0, -0.718, 0.035);
    pivot.add(thigh, knee, calf, shoeUpper, shoeToe, shoeSole);
    return pivot;
  };
  const leftLeg = makeLeg(isFilipina ? -0.112 : isFemale ? -0.10 : -0.12);
  const rightLeg = makeLeg(isFilipina ? 0.112 : isFemale ? 0.10 : 0.12);

  // Sculpted Arms (sleeve + forearm + hand sphere)
  const makeArm = (x: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 1.32, 0);
    const armR = isFemale ? 0.056 : 0.068;
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(armR, armR * 0.9, 0.24, 10), shirtMat);
    sleeve.position.y = -0.12;
    sleeve.castShadow = true;
    const foreArm = new THREE.Mesh(new THREE.CylinderGeometry(armR * 0.82, armR * 0.68, 0.30, 10), skinMat);
    foreArm.position.y = -0.37;
    foreArm.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(armR * 0.78, 8, 8), skinMat);
    hand.position.y = -0.53;
    pivot.add(sleeve, foreArm, hand);
    return pivot;
  };
  const leftArm = makeArm(isFemale ? -0.26 : -0.31);
  const rightArm = makeArm(isFemale ? 0.26 : 0.31);

  // Optional Backpack
  if (appearance.hasBackpack) {
    const packMat = new THREE.MeshStandardMaterial({
      color: appearance.backpackColor || '#0284c7',
      roughness: 0.75,
    });
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.2), packMat);
    pack.position.set(0, 1.06, -0.22);
    pack.castShadow = true;
    bodyContainer.add(pack);
  }

  // Optional Rolling Carry-on Suitcase (for travellers/commuters)
  if (appearance.hasSuitcase) {
    const caseGroup = new THREE.Group();
    caseGroup.position.set(0.36, 0, -0.18);
    const caseBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.52, 0.34),
      new THREE.MeshStandardMaterial({ color: '#0369a1', roughness: 0.38, metalness: 0.3 })
    );
    caseBody.position.y = 0.32;
    caseBody.castShadow = true;
    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.36, 0.04),
      new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.7 })
    );
    handle.position.set(0, 0.72, 0.08);
    caseGroup.add(caseBody, handle);
    bodyContainer.add(caseGroup);
  }

  // Hand prop
  if (appearance.handItem && appearance.handItem !== 'none') {
    if (appearance.handItem === 'phone') {
      const phone = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.17, 0.015),
        new THREE.MeshStandardMaterial({ color: '#0f172a', emissive: '#38bdf8', emissiveIntensity: 0.4 })
      );
      phone.position.set(0, -0.54, 0.12);
      phone.rotation.x = -0.7;
      rightArm.add(phone);
    } else if (appearance.handItem === 'coffee') {
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.042, 0.15, 10),
        new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 })
      );
      cup.position.set(0, -0.54, 0.08);
      rightArm.add(cup);
    } else if (appearance.handItem === 'bag') {
      const bag = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.32, 0.24),
        new THREE.MeshStandardMaterial({ color: isFemale ? '#1e293b' : '#f59e0b', roughness: 0.55 })
      );
      bag.position.set(0.06, -0.58, 0.02);
      rightArm.add(bag);
    } else if (appearance.handItem === 'camera') {
      const cam = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.11, 0.08),
        new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.7, roughness: 0.3 })
      );
      cam.position.set(0, -0.52, 0.1);
      rightArm.add(cam);
    }
  }

  // 3D Photo Sequence Camera (shown when taking photo for tourists)
  const heldPhotoCam = new THREE.Group();
  heldPhotoCam.position.set(0, -0.52, 0.14);
  heldPhotoCam.visible = false;
  const camBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.14, 0.09),
    new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.75, roughness: 0.25 })
  );
  const camLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048, 0.052, 0.11, 14),
    new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.85, roughness: 0.2 })
  );
  camLens.rotation.x = Math.PI / 2;
  camLens.position.z = 0.08;
  heldPhotoCam.add(camBody, camLens);
  rightArm.add(heldPhotoCam);

  // Umbrella Group attached to leftArm
  const umbrellaGroup = new THREE.Group();
  umbrellaGroup.position.set(0, -0.5, 0.1);
  umbrellaGroup.visible = false;
  const uPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.95, 8),
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.7, roughness: 0.3 })
  );
  uPole.position.y = 0.45;
  const uCanopy = new THREE.Mesh(
    new THREE.ConeGeometry(0.62, 0.24, 8),
    new THREE.MeshStandardMaterial({ color: umbrellaColor, roughness: 0.45, side: THREE.DoubleSide })
  );
  uCanopy.position.y = 0.92;
  umbrellaGroup.add(uPole, uCanopy);
  leftArm.add(umbrellaGroup);

  // Attachment Bone Anchors
  const torsoAnchor = new THREE.Group();
  torsoAnchor.position.set(0, 1.05, 0);
  const headAnchor = new THREE.Group();
  headAnchor.position.set(0, 0.17, 0);
  headGroup.add(headAnchor);

  const eyesAnchor = new THREE.Group();
  eyesAnchor.position.set(0, 0.03, 0.165);
  headGroup.add(eyesAnchor);

  const backAnchor = new THREE.Group();
  backAnchor.position.set(0, 1.06, -0.15);

  const wristAnchor = new THREE.Group();
  wristAnchor.position.set(0, -0.45, 0);
  leftArm.add(wristAnchor);

  const feetAnchor = new THREE.Group();
  feetAnchor.position.set(0, 0, 0);

  const rightHandAnchor = new THREE.Group();
  rightHandAnchor.position.set(0, -0.53, 0.1);
  rightArm.add(rightHandAnchor);

  bodyContainer.add(
    torsoMesh,
    collar,
    headGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    torsoAnchor,
    backAnchor,
    feetAnchor
  );

  const anchors = {
    torso: torsoAnchor,
    head: headAnchor,
    eyes: eyesAnchor,
    back: backAnchor,
    wrist: wristAnchor,
    feet: feetAnchor,
    rightHand: rightHandAnchor,
  };

  const applySandboxEquipment = (items: SandboxAssetSpec[]) => {
    Object.values(anchors).forEach((anchorGroup) => {
      while (anchorGroup.children.length > 0) {
        anchorGroup.remove(anchorGroup.children[0]);
      }
    });
    for (const item of items) {
      const targetAnchor = anchors[item.anchor as keyof typeof anchors] || anchors.torso;
      const mesh = buildSandboxAssetMesh(item);
      targetAnchor.add(mesh);
    }
  };

  const setUmbrellaOpen = (open: boolean) => {
    umbrellaGroup.visible = open;
    if (open) leftArm.rotation.x = -0.95;
  };

  let blinkTimer = Math.random() * 3.5;
  let smiling = isFilipina;

  const setSmileState = (active: boolean) => {
    smiling = active || isFilipina;
    teethMesh.visible = smiling;
  };

  const applyGait = (elapsed: number, walkSpeed: number, phaseOffset = 0) => {
    const active = walkSpeed > 0.08;
    const t = elapsed * (gaitStyle === 'jogger_spring' ? 10.5 : gaitStyle === 'brisk_exec' ? 8.2 : gaitStyle === 'elder_steady' ? 4.8 : 6.4) + phaseOffset;
    if (!active) {
      const breath = Math.sin(elapsed * 2.1 + phaseOffset) * 0.012;
      bodyContainer.position.y = bodyContainer.position.y < -0.2 ? bodyContainer.position.y : breath;
      bodyContainer.rotation.z = Math.sin(elapsed * 1.1 + phaseOffset) * (gaitStyle === 'graceful_sway' ? 0.028 : 0.01);
      return;
    }
    const legAmp =
      gaitStyle === 'jogger_spring'
        ? 0.72
        : gaitStyle === 'brisk_exec'
        ? 0.56
        : gaitStyle === 'playful_bounce'
        ? 0.52
        : gaitStyle === 'elder_steady'
        ? 0.32
        : gaitStyle === 'graceful_sway'
        ? 0.44
        : 0.48;
    const armAmp = gaitStyle === 'brisk_exec' ? 0.45 : gaitStyle === 'elder_steady' ? 0.22 : 0.38;
    const swayZ = gaitStyle === 'graceful_sway' ? 0.068 : gaitStyle === 'playful_bounce' ? 0.052 : 0.024;
    const bounceY = Math.abs(Math.sin(t)) * (gaitStyle === 'jogger_spring' ? 0.07 : gaitStyle === 'playful_bounce' ? 0.045 : 0.025);

    const swing = Math.sin(t) * legAmp;
    leftLeg.rotation.x = swing;
    rightLeg.rotation.x = -swing;
    leftArm.rotation.x = -Math.sin(t) * armAmp;
    rightArm.rotation.x = Math.sin(t) * armAmp;
    bodyContainer.rotation.z = Math.sin(t) * swayZ;
    bodyContainer.rotation.y = Math.sin(t) * (gaitStyle === 'graceful_sway' ? 0.065 : 0.025);
    bodyContainer.position.y = bounceY;
  };

  const updateFaceAnimation = (dt: number, elapsed: number, isTalking: boolean, walkSpeed: number) => {
    // Periodic natural eye blinking
    blinkTimer -= dt;
    if (blinkTimer <= 0) {
      blinkTimer = 2.6 + Math.random() * 2.8;
    }
    const blinking = blinkTimer < 0.14;
    const lidScale = blinking ? 1.05 : 0.05;
    eyelidL.scale.y = lidScale;
    eyelidR.scale.y = lidScale;

    // Talking mouth lip-sync & cheerful smile (extra bright smile for Filipina NPCs when speaking funny English)
    const happyActive = smiling || (isFilipina && isTalking);
    teethMesh.visible = happyActive;
    if (isTalking) {
      mouthMesh.scale.y = (happyActive ? 1.25 : 0.9) + Math.abs(Math.sin(elapsed * 15)) * 1.65;
      mouthMesh.scale.x = happyActive ? 1.32 : 1.0;
      teethMesh.scale.y = 0.8 + Math.abs(Math.sin(elapsed * 15)) * 0.7;
      headGroup.rotation.z = isFilipina ? Math.sin(elapsed * 3.8) * 0.05 : 0;
    } else if (happyActive) {
      mouthMesh.scale.set(1.24, 1.15, 1.0);
      teethMesh.scale.y = 0.7;
      headGroup.rotation.z = 0;
    } else {
      mouthMesh.scale.set(1.0, 1.0, 1.0);
      headGroup.rotation.z = 0;
    }

    // Voluminous hair subtle bounce/sway when walking
    const swayAmt = walkSpeed > 0.1 ? Math.sin(elapsed * 8) * 0.095 : Math.sin(elapsed * 1.8) * 0.022;
    hairBackGroup.rotation.x = Math.abs(swayAmt) * 0.95 + (walkSpeed > 0.1 ? 0.08 : 0);
    hairBackGroup.rotation.z = swayAmt * 0.55;
  };

  const poseHoldingCamera = (active: boolean) => {
    heldPhotoCam.visible = active;
    if (active) {
      rightArm.rotation.x = -1.35;
      leftArm.rotation.x = -1.15;
    } else {
      rightArm.rotation.x = 0;
      leftArm.rotation.x = 0;
    }
  };

  const setSeatedPose = (seated: boolean) => {
    if (seated) {
      bodyContainer.position.y = -0.58;
      leftLeg.rotation.x = -Math.PI * 0.47;
      rightLeg.rotation.x = -Math.PI * 0.47;
      leftLeg.rotation.z = -0.24;
      rightLeg.rotation.z = 0.24;
      leftArm.rotation.x = -0.45;
      rightArm.rotation.x = -0.45;
    } else {
      bodyContainer.position.y = 0;
      leftLeg.rotation.x = 0;
      rightLeg.rotation.x = 0;
      leftLeg.rotation.z = 0;
      rightLeg.rotation.z = 0;
      leftArm.rotation.x = 0;
      rightArm.rotation.x = 0;
    }
  };

  return {
    root,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    headGroup,
    hairBackGroup,
    eyelidL,
    eyelidR,
    mouthMesh,
    umbrellaGroup,
    heldPhotoCam,
    isFemaleExec: isFemale,
    isFilipina,
    gaitStyle,
    blinkTimer,
    anchors,
    applySandboxEquipment,
    setUmbrellaOpen,
    setSmileState,
    applyGait,
    updateFaceAnimation,
    poseHoldingCamera,
    setSeatedPose,
  };
}

import * as THREE from 'three';

export interface StreetZoneChunk {
  id: string;
  label: string;
  centerX: number;
  centerZ: number;
  radius: number;
  group: THREE.Group;
}

export interface StreetExpansionResult {
  group: THREE.Group;
  chunks: StreetZoneChunk[];
  updateStreaming: (playerX: number, playerZ: number, forceShowAll?: boolean) => string;
}

export function buildExpandedStreetsAndDetails(
  asphaltMat: THREE.MeshStandardMaterial
): StreetExpansionResult {
  const group = new THREE.Group();
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.85 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.72 });
  const metalMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.4, metalness: 0.75 });
  const planterMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.8 });
  const foliageMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.9 });
  const lampGlowMat = new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fde047', emissiveIntensity: 1.4 });
  const binOrangeMat = new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.55 });
  const glassShelterMat = new THREE.MeshPhysicalMaterial({
    color: '#e0f2fe',
    roughness: 0.08,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });

  const makeStreetSegment = (
    target: THREE.Group,
    cx: number,
    cy: number,
    cz: number,
    len: number,
    width: number,
    horizontal: boolean
  ) => {
    const road = new THREE.Mesh(
      new THREE.BoxGeometry(horizontal ? len : width, 0.08, horizontal ? width : len),
      asphaltMat
    );
    road.position.set(cx, cy, cz);
    road.receiveShadow = true;
    target.add(road);

    for (const side of [-1, 1]) {
      const walk = new THREE.Mesh(
        new THREE.BoxGeometry(horizontal ? len : 2.1, 0.16, horizontal ? 2.1 : len),
        sidewalkMat
      );
      walk.position.set(
        horizontal ? cx : cx + side * (width * 0.5 + 1.05),
        cy + 0.06,
        horizontal ? cz + side * (width * 0.5 + 1.05) : cz
      );
      walk.receiveShadow = true;
      target.add(walk);
    }

    const dashCount = Math.max(2, Math.floor(len / 8));
    for (let i = 0; i < dashCount; i++) {
      const offset = -len * 0.44 + (i / Math.max(1, dashCount - 1)) * (len * 0.88);
      const dash = new THREE.Mesh(
        new THREE.PlaneGeometry(horizontal ? 3.2 : 0.28, horizontal ? 0.28 : 3.2),
        stripeMat
      );
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(horizontal ? cx + offset : cx, cy + 0.055, horizontal ? cz : cz + offset);
      target.add(dash);
    }

    // Hyperreal street props: HK iconic orange bins, bollards, planters & street lamps
    const propSteps = Math.max(2, Math.floor(len / 26));
    for (let p = 0; p < propSteps; p++) {
      const off = -len * 0.4 + (p / Math.max(1, propSteps - 1)) * (len * 0.8);
      const px = horizontal ? cx + off : cx + (p % 2 === 0 ? 1 : -1) * (width * 0.5 + 1.25);
      const pz = horizontal ? cz + (p % 2 === 0 ? 1 : -1) * (width * 0.5 + 1.25) : cz + off;

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 5.2, 8), metalMat);
      pole.position.set(px, cy + 2.6, pz);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.12, 0.35), lampGlowMat);
      head.position.set(px, cy + 5.2, pz);
      target.add(pole, head);

      const planter = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 1.1), planterMat);
      planter.position.set(px + (horizontal ? 2.1 : 0), cy + 0.35, pz + (horizontal ? 0 : 2.1));
      const shrub = new THREE.Mesh(new THREE.SphereGeometry(0.58, 10, 8), foliageMat);
      shrub.position.set(planter.position.x, cy + 0.9, planter.position.z);
      target.add(planter, shrub);

      if (p % 2 === 0) {
        const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.85, 10), binOrangeMat);
        bin.position.set(px - (horizontal ? 1.8 : 0), cy + 0.5, pz - (horizontal ? 0 : 1.8));
        target.add(bin);
      }
    }
  };

  // Detailed HK Bus Shelter upgrade helper (glass canopy, bench, route totem & LED ticker)
  const makeDetailedShelter = (target: THREE.Group, x: number, y: number, z: number, yaw: number) => {
    const sh = new THREE.Group();
    sh.position.set(x, y, z);
    sh.rotation.y = yaw;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.16, 1.85), metalMat);
    roof.position.set(0, 2.55, 0);
    const backGlass = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.35, 0.08), glassShelterMat);
    backGlass.position.set(0, 1.32, -0.82);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.35, 1.6), glassShelterMat);
    sideL.position.set(-2.22, 1.32, -0.05);
    const sideR = sideL.clone();
    sideR.position.x = 2.22;
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 0.55), metalMat);
    bench.position.set(0, 0.52, -0.45);
    const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 0.1), lampGlowMat);
    ledStrip.position.set(0, 2.38, 0.65);
    const totem = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.9, 8), binOrangeMat);
    totem.position.set(2.8, 1.45, 0.45);
    sh.add(roof, backGlass, sideL, sideR, bench, ledStrip, totem);
    target.add(sh);
  };

  // Zone 1: TST East & BYD Dealership Boulevard Expansion
  const tstEastGroup = new THREE.Group();
  makeStreetSegment(tstEastGroup, 162, 0.04, 16, 128, 10.5, true);
  makeStreetSegment(tstEastGroup, 212, 0.04, -18, 86, 9.5, false);
  makeStreetSegment(tstEastGroup, 162, 0.04, -44, 106, 9.0, true);
  makeDetailedShelter(tstEastGroup, 146, 0.14, 22.8, Math.PI);
  makeDetailedShelter(tstEastGroup, 184, 0.14, 22.8, Math.PI);
  group.add(tstEastGroup);

  // Zone 2: TST West & Deep-Water Ro-Ro Pier Access Boulevard
  const tstWestGroup = new THREE.Group();
  makeStreetSegment(tstWestGroup, -158, 0.04, 24, 92, 10.0, true);
  makeStreetSegment(tstWestGroup, -192, 0.04, 48, 56, 11.0, false);
  // Concrete Ro-Ro Pier Apron extending toward BYD Explorer No.1
  const roroApron = new THREE.Mesh(
    new THREE.BoxGeometry(28, 0.85, 22),
    new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.86 })
  );
  roroApron.position.set(-192, -0.05, 52);
  tstWestGroup.add(roroApron);
  makeDetailedShelter(tstWestGroup, -152, 0.14, 30.8, Math.PI);
  group.add(tstWestGroup);

  // Zone 3: Hong Kong Island Expanded Streets (Des Voeux West, Hennessy Extension, Repulse Bay Loop)
  const hkIslandWestGroup = new THREE.Group();
  makeStreetSegment(hkIslandWestGroup, -118, 0.22, 232, 110, 10.0, true);
  makeStreetSegment(hkIslandWestGroup, -138, 0.22, 268, 92, 9.5, false);
  makeDetailedShelter(hkIslandWestGroup, -112, 0.3, 239, Math.PI);
  group.add(hkIslandWestGroup);

  const hkIslandEastGroup = new THREE.Group();
  makeStreetSegment(hkIslandEastGroup, 268, 0.22, 224, 98, 9.8, true);
  makeStreetSegment(hkIslandEastGroup, 294, 0.22, 258, 86, 9.5, false);
  makeDetailedShelter(hkIslandEastGroup, 258, 0.3, 231, Math.PI);
  group.add(hkIslandEastGroup);

  const chunks: StreetZoneChunk[] = [
    { id: 'tst_east_byd', label: 'TST East · Concesionario BYD', centerX: 168, centerZ: -6, radius: 195, group: tstEastGroup },
    { id: 'tst_west_roro', label: 'Muelle Oeste · BYD Explorer Ro-Ro', centerX: -182, centerZ: 52, radius: 220, group: tstWestGroup },
    { id: 'hk_island_west', label: 'HK Island West · Sheung Wan', centerX: -124, centerZ: 248, radius: 220, group: hkIslandWestGroup },
    { id: 'hk_island_east', label: 'HK Island East · North Point Ext.', centerX: 278, centerZ: 238, radius: 235, group: hkIslandEastGroup },
  ];

  const updateStreaming = (playerX: number, playerZ: number, forceShowAll = false): string => {
    let activeZoneLabel = 'Tsim Sha Tsui · Victoria Harbour';
    let closest = Infinity;
    for (const chunk of chunks) {
      const dist = Math.hypot(playerX - chunk.centerX, playerZ - chunk.centerZ);
      chunk.group.visible = forceShowAll || dist <= chunk.radius;
      if (dist < closest && dist < 85) {
        closest = dist;
        activeZoneLabel = chunk.label;
      }
    }
    return activeZoneLabel;
  };

  return { group, chunks, updateStreaming };
}

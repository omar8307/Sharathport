import * as THREE from 'three';
import { HutDefinition } from '../data/huts';
import {
  createContactShadowTexture,
  createMeadowTexture,
  createSignTexture,
  createStoneTexture,
} from './materials';

export interface SharathRig {
  group: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
}

export interface VillageSceneObjects {
  hutMeshes: THREE.Object3D[];
  hutRings: Map<string, THREE.Mesh>;
  sharath: SharathRig;
  disposables: Array<{ dispose: () => void }>;
}

export function buildVillageWorld(
  scene: THREE.Scene,
  huts: HutDefinition[],
  maxAnisotropy: number
): VillageSceneObjects {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Procedural Textures
  const meadowTex = track(createMeadowTexture(maxAnisotropy));
  const plazaTex = track(createStoneTexture(maxAnisotropy, '#E6D8C3'));
  const pathTex = track(createStoneTexture(maxAnisotropy, '#DECBAE'));
  const contactShadowTex = track(createContactShadowTexture());

  // 1. Extended Meadow Ground (fast MeshLambertMaterial, blends into horizon fog)
  const groundGeo = track(new THREE.CircleGeometry(95, 40));
  const groundMat = track(
    new THREE.MeshLambertMaterial({
      map: meadowTex,
    })
  );
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // 2. Central Stone Plaza
  const plazaGroup = new THREE.Group();
  const plazaOuterGeo = track(new THREE.CylinderGeometry(5.3, 5.6, 0.14, 24));
  const plazaMat = track(
    new THREE.MeshLambertMaterial({
      map: plazaTex,
    })
  );
  const plazaOuter = new THREE.Mesh(plazaOuterGeo, plazaMat);
  plazaOuter.position.y = 0.07;
  plazaOuter.receiveShadow = true;
  plazaGroup.add(plazaOuter);

  const plazaTrimGeo = track(new THREE.RingGeometry(4.75, 5.15, 24));
  const plazaTrimMat = track(
    new THREE.MeshLambertMaterial({
      color: 0xc2b29c,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const plazaTrim = new THREE.Mesh(plazaTrimGeo, plazaTrimMat);
  plazaTrim.rotation.x = -Math.PI / 2;
  plazaTrim.position.y = 0.15;
  plazaTrim.receiveShadow = true;
  plazaGroup.add(plazaTrim);

  // Center Compass Sundial Plinth
  const plinthBaseGeo = track(new THREE.CylinderGeometry(0.95, 1.15, 0.28, 10));
  const plinthMat = track(new THREE.MeshLambertMaterial({ color: 0xb5a592 }));
  const plinthBase = new THREE.Mesh(plinthBaseGeo, plinthMat);
  plinthBase.position.y = 0.28;
  plinthBase.castShadow = true;
  plinthBase.receiveShadow = true;
  plazaGroup.add(plinthBase);

  const dialCapGeo = track(new THREE.CylinderGeometry(0.65, 0.72, 0.12, 10));
  const brassMat = track(
    new THREE.MeshPhongMaterial({ color: 0xc88a36, specular: 0xffe4b5, shininess: 70 })
  );
  const dialCap = new THREE.Mesh(dialCapGeo, brassMat);
  dialCap.position.y = 0.48;
  plazaGroup.add(dialCap);

  const pointerGeo = track(new THREE.ConeGeometry(0.12, 0.45, 4));
  const pointer = new THREE.Mesh(pointerGeo, brassMat);
  pointer.position.y = 0.75;
  plazaGroup.add(pointer);

  scene.add(plazaGroup);

  // 3. Stone Paths from Plaza to Each Hut
  const pathMat = track(
    new THREE.MeshLambertMaterial({
      map: pathTex,
    })
  );

  huts.forEach((hut) => {
    const dist = Math.hypot(hut.pos.x, hut.pos.z);
    const angle = Math.atan2(hut.pos.x, hut.pos.z);
    const pathGeo = track(new THREE.BoxGeometry(2.1, 0.08, dist - 2.6));
    const pathMesh = new THREE.Mesh(pathGeo, pathMat);
    pathMesh.position.set(hut.pos.x * 0.5, 0.04, hut.pos.z * 0.5);
    pathMesh.rotation.y = angle;
    pathMesh.receiveShadow = true;
    scene.add(pathMesh);
  });

  // 4. Build 5 Composite Huts
  const hutMeshes: THREE.Object3D[] = [];
  const hutRings = new Map<string, THREE.Mesh>();

  const sharedBaseMat = track(new THREE.MeshLambertMaterial({ color: 0xb5a592 }));
  const sharedWoodMat = track(new THREE.MeshLambertMaterial({ color: 0x4e3422 }));
  const sharedDoorMat = track(new THREE.MeshLambertMaterial({ color: 0x6c4730 }));
  const sharedWinGlowMat = track(
    new THREE.MeshLambertMaterial({
      color: 0xffdf9e,
      emissive: 0xffb84d,
      emissiveIntensity: 0.45,
    })
  );

  huts.forEach((hut) => {
    const { group, ring } = buildHutGroup(
      hut,
      maxAnisotropy,
      contactShadowTex,
      sharedBaseMat,
      sharedWoodMat,
      sharedDoorMat,
      sharedWinGlowMat,
      brassMat,
      track
    );
    scene.add(group);
    hutMeshes.push(group);
    hutRings.set(hut.id, ring);
  });

  // 5. Stylized Multi-Part Olive / Village Trees (shared geometries & materials)
  const treeCoords: Array<[number, number, number]> = [
    [-20, -16, 1.05],
    [-6, -20, 0.95],
    [6, -20, 1.12],
    [20, -14, 1.0],
    [22, 0, 1.08],
    [18, 16, 0.94],
    [-10, 20, 1.05],
    [-22, 12, 0.96],
    [-22, -4, 1.1],
    [-28, -22, 1.2],
    [26, -22, 1.15],
    [28, 14, 1.18],
    [-26, 20, 1.12],
    [0, -27, 1.15],
  ];

  const treeShared = {
    shadowGeo: track(new THREE.PlaneGeometry(3.4, 3.4)),
    shadowMat: track(
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.4,
      })
    ),
    barkMat: track(new THREE.MeshLambertMaterial({ color: 0x6e4e37 })),
    rootGeo: track(new THREE.CylinderGeometry(0.32, 0.48, 0.45, 6)),
    trunkGeo: track(new THREE.CylinderGeometry(0.2, 0.32, 2.1, 6)),
    foliageMainMat: track(new THREE.MeshLambertMaterial({ color: 0x567b48 })),
    foliageHighlightMat: track(new THREE.MeshLambertMaterial({ color: 0x688f57 })),
    mainCrownGeo: track(new THREE.DodecahedronGeometry(1.38, 0)),
    subCrown1Geo: track(new THREE.DodecahedronGeometry(0.95, 0)),
    subCrown2Geo: track(new THREE.DodecahedronGeometry(0.88, 0)),
  };

  treeCoords.forEach(([tx, tz, scale]) => {
    const treeGroup = buildTreeGroup(tx, tz, scale, treeShared);
    scene.add(treeGroup);
  });

  // 6. Natural Distant Perimeter Rolling Mounds & Decorative Boulders
  buildPerimeterNaturalBorder(scene, track);

  // 7. Build Sharath's Composite 3D Character
  const sharath = buildSharathCharacter(contactShadowTex, track);
  scene.add(sharath.group);

  return { hutMeshes, hutRings, sharath, disposables };
}

function buildHutGroup(
  hut: HutDefinition,
  maxAnisotropy: number,
  contactShadowTex: THREE.CanvasTexture,
  baseMat: THREE.Material,
  woodMat: THREE.Material,
  doorPanelMat: THREE.Material,
  winGlowMat: THREE.Material,
  brassMat: THREE.Material,
  track: <T extends { dispose: () => void }>(item: T) => T
): { group: THREE.Group; ring: THREE.Mesh } {
  const group = new THREE.Group();
  group.position.set(hut.pos.x, 0, hut.pos.z);
  group.rotation.y = hut.doorAngle;
  group.userData.hutId = hut.id;

  // Contact shadow disc
  const shadowGeo = track(new THREE.PlaneGeometry(8.6, 8.6));
  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    })
  );
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.02;
  group.add(shadowPlane);

  // 1. Stone Foundation
  const baseGeo = track(new THREE.CylinderGeometry(3.25, 3.48, 0.36, 8));
  const base = new THREE.Mesh(baseGeo, baseMat);
  base.position.y = 0.18;
  base.receiveShadow = true;
  base.userData.hutId = hut.id;
  group.add(base);

  // 2. Warm Cream Plaster Walls
  const wallMat = track(new THREE.MeshLambertMaterial({ color: hut.wallColor }));
  const wallGeo = track(new THREE.CylinderGeometry(2.6, 2.75, 2.6, 8));
  const wall = new THREE.Mesh(wallGeo, wallMat);
  wall.position.y = 1.66;
  wall.castShadow = true;
  wall.receiveShadow = true;
  wall.userData.hutId = hut.id;
  group.add(wall);

  // 3. Timber Eave Trim Ring
  const eaveGeo = track(new THREE.CylinderGeometry(2.92, 2.8, 0.18, 8));
  const eave = new THREE.Mesh(eaveGeo, woodMat);
  eave.position.y = 2.95;
  group.add(eave);

  // 4. Conical Roof
  const roofMat = track(new THREE.MeshLambertMaterial({ color: hut.roofColor }));
  const roofGeo = track(new THREE.ConeGeometry(3.52, 2.25, 8));
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.y = 4.08;
  roof.castShadow = true;
  roof.userData.hutId = hut.id;
  group.add(roof);

  // 5. Brass Roof Finial Cap
  const finialGeo = track(new THREE.SphereGeometry(0.22, 8, 8));
  const finial = new THREE.Mesh(finialGeo, brassMat);
  finial.position.y = 5.2;
  group.add(finial);

  // 6. Wooden Door Frame + Door Panel + Brass Handle (facing local +Z)
  const doorFrameGeo = track(new THREE.BoxGeometry(1.32, 2.02, 0.24));
  const doorFrame = new THREE.Mesh(doorFrameGeo, woodMat);
  doorFrame.position.set(0, 1.35, 2.58);
  doorFrame.userData.hutId = hut.id;
  group.add(doorFrame);

  const doorPanelGeo = track(new THREE.BoxGeometry(1.06, 1.82, 0.28));
  const doorPanel = new THREE.Mesh(doorPanelGeo, doorPanelMat);
  doorPanel.position.set(0, 1.28, 2.61);
  doorPanel.userData.hutId = hut.id;
  group.add(doorPanel);

  const knobGeo = track(new THREE.SphereGeometry(0.06, 6, 6));
  const knob = new THREE.Mesh(knobGeo, brassMat);
  knob.position.set(0.36, 1.22, 2.77);
  group.add(knob);

  // 7. Side Windows with warm amber interior glow
  const winFrameGeo = track(new THREE.BoxGeometry(0.18, 0.76, 0.76));
  const winPaneGeo = track(new THREE.BoxGeometry(0.22, 0.56, 0.56));
  [-1, 1].forEach((side) => {
    const frame = new THREE.Mesh(winFrameGeo, woodMat);
    frame.position.set(side * 2.56, 1.78, 0.35);
    frame.rotation.y = side * 0.15;
    group.add(frame);

    const pane = new THREE.Mesh(winPaneGeo, winGlowMat);
    pane.position.set(side * 2.58, 1.78, 0.35);
    pane.rotation.y = side * 0.15;
    group.add(pane);
  });

  // 8. Stone Threshold Step
  const stepGeo = track(new THREE.BoxGeometry(1.65, 0.16, 0.75));
  const step = new THREE.Mesh(stepGeo, baseMat);
  step.position.set(0, 0.08, 3.35);
  step.receiveShadow = true;
  group.add(step);

  // 9. Doorstep Proximity Ring
  const ringGeo = track(new THREE.RingGeometry(0.95, 1.28, 24));
  const ringMat = track(
    new THREE.MeshBasicMaterial({
      color: hut.roofColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    })
  );
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.09, 4.25);
  ring.userData.hutId = hut.id;
  group.add(ring);

  // 10. Floating Hut Sign Sprite
  const signTex = track(
    createSignTexture(`${hut.number} · ${hut.name}`, hut.accentHex, maxAnisotropy)
  );
  const spriteMat = track(new THREE.SpriteMaterial({ map: signTex, transparent: true }));
  const sprite = new THREE.Sprite(spriteMat);
  sprite.position.set(0, 5.75, 0);
  sprite.scale.set(4.5, 1.12, 1);
  sprite.userData.hutId = hut.id;
  group.add(sprite);

  return { group, ring };
}

function buildTreeGroup(
  x: number,
  z: number,
  scale: number,
  shared: {
    shadowGeo: THREE.BufferGeometry;
    shadowMat: THREE.Material;
    barkMat: THREE.Material;
    rootGeo: THREE.BufferGeometry;
    trunkGeo: THREE.BufferGeometry;
    foliageMainMat: THREE.Material;
    foliageHighlightMat: THREE.Material;
    mainCrownGeo: THREE.BufferGeometry;
    subCrown1Geo: THREE.BufferGeometry;
    subCrown2Geo: THREE.BufferGeometry;
  }
): THREE.Group {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);
  tree.scale.setScalar(scale);

  const shadow = new THREE.Mesh(shared.shadowGeo, shared.shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  tree.add(shadow);

  const root = new THREE.Mesh(shared.rootGeo, shared.barkMat);
  root.position.y = 0.22;
  tree.add(root);

  const trunk = new THREE.Mesh(shared.trunkGeo, shared.barkMat);
  trunk.position.y = 1.2;
  trunk.castShadow = true;
  tree.add(trunk);

  const mainCrown = new THREE.Mesh(shared.mainCrownGeo, shared.foliageMainMat);
  mainCrown.position.y = 2.95;
  mainCrown.castShadow = true;
  tree.add(mainCrown);

  const subCrown1 = new THREE.Mesh(shared.subCrown1Geo, shared.foliageHighlightMat);
  subCrown1.position.set(0.62, 2.55, 0.45);
  tree.add(subCrown1);

  const subCrown2 = new THREE.Mesh(shared.subCrown2Geo, shared.foliageMainMat);
  subCrown2.position.set(-0.58, 2.65, -0.35);
  tree.add(subCrown2);

  return tree;
}

function buildPerimeterNaturalBorder(
  scene: THREE.Scene,
  track: <T extends { dispose: () => void }>(item: T) => T
): void {
  const hillMat = track(new THREE.MeshLambertMaterial({ color: 0x87a36c }));
  const rockMat = track(new THREE.MeshLambertMaterial({ color: 0xa89b8d }));
  const hillGeo = track(new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2));
  const rockGeo = track(new THREE.DodecahedronGeometry(1, 0));

  const hillPositions: Array<[number, number, number, number]> = [
    [-34, -26, 10, 3.2],
    [0, -38, 14, 4.0],
    [35, -24, 11, 3.5],
    [38, 12, 12, 3.8],
    [-38, 14, 12, 3.6],
    [-18, 34, 13, 3.2],
    [22, 32, 11, 3.4],
  ];

  hillPositions.forEach(([hx, hz, radius, height]) => {
    const hill = new THREE.Mesh(hillGeo, hillMat);
    hill.position.set(hx, -0.2, hz);
    hill.scale.set(radius * 1.2, height, radius);
    hill.receiveShadow = true;
    scene.add(hill);
  });

  const rockCoords: Array<[number, number, number]> = [
    [-17, -19, 0.75],
    [16, -18, 0.9],
    [21, 9, 0.8],
    [-19, 13, 0.85],
    [9, 21, 0.7],
    [-9, 19, 0.65],
  ];

  rockCoords.forEach(([rx, rz, rs], i) => {
    const rock = new THREE.Mesh(rockGeo, rockMat);
    rock.position.set(rx, rs * 0.45, rz);
    rock.rotation.set(i * 0.7, i * 1.1, 0);
    rock.scale.set(rs * 1.2, rs * 0.75, rs);
    rock.receiveShadow = true;
    scene.add(rock);
  });
}

function buildSharathCharacter(
  contactShadowTex: THREE.CanvasTexture,
  track: <T extends { dispose: () => void }>(item: T) => T
): SharathRig {
  const group = new THREE.Group();

  const shadowGeo = track(new THREE.PlaneGeometry(1.4, 1.4));
  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.48,
    })
  );
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  const skinMat = track(new THREE.MeshLambertMaterial({ color: 0x9c6b4b }));
  const hairMat = track(new THREE.MeshLambertMaterial({ color: 0x161618 }));
  const jerseyMat = track(new THREE.MeshLambertMaterial({ color: 0x162442 }));
  const stripeMat = track(new THREE.MeshLambertMaterial({ color: 0xf5f7fa }));
  const pantsMat = track(new THREE.MeshLambertMaterial({ color: 0x92979e }));
  const shoeMat = track(new THREE.MeshLambertMaterial({ color: 0x1e2024 }));

  const pantGeo = track(new THREE.BoxGeometry(0.24, 0.78, 0.26));
  const shoeGeo = track(new THREE.BoxGeometry(0.25, 0.14, 0.34));

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.16, 0.85, 0);
  const lPant = new THREE.Mesh(pantGeo, pantsMat);
  lPant.position.y = -0.39;
  lPant.castShadow = true;
  const lShoe = new THREE.Mesh(shoeGeo, shoeMat);
  lShoe.position.set(0, -0.78, 0.04);
  leftLeg.add(lPant, lShoe);
  group.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.16, 0.85, 0);
  const rPant = new THREE.Mesh(pantGeo, pantsMat);
  rPant.position.y = -0.39;
  rPant.castShadow = true;
  const rShoe = new THREE.Mesh(shoeGeo, shoeMat);
  rShoe.position.set(0, -0.78, 0.04);
  rightLeg.add(rPant, rShoe);
  group.add(rightLeg);

  const torsoGeo = track(new THREE.BoxGeometry(0.58, 0.76, 0.32));
  const torso = new THREE.Mesh(torsoGeo, jerseyMat);
  torso.position.y = 1.24;
  torso.castShadow = true;
  group.add(torso);

  const crestGeo = track(new THREE.BoxGeometry(0.09, 0.11, 0.02));
  const crest = new THREE.Mesh(crestGeo, stripeMat);
  crest.position.set(0.14, 1.42, 0.17);

  const sponsorGeo = track(new THREE.BoxGeometry(0.34, 0.08, 0.02));
  const sponsorBar = new THREE.Mesh(sponsorGeo, stripeMat);
  sponsorBar.position.set(0, 1.24, 0.17);
  group.add(crest, sponsorBar);

  const sleeveGeo = track(new THREE.BoxGeometry(0.18, 0.62, 0.2));
  const stripeGeo = track(new THREE.BoxGeometry(0.05, 0.38, 0.21));
  const handGeo = track(new THREE.BoxGeometry(0.14, 0.14, 0.15));

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.39, 1.54, 0);
  const lSleeve = new THREE.Mesh(sleeveGeo, jerseyMat);
  lSleeve.position.y = -0.28;
  lSleeve.castShadow = true;
  const lStripe = new THREE.Mesh(stripeGeo, stripeMat);
  lStripe.position.y = -0.16;
  const lHand = new THREE.Mesh(handGeo, skinMat);
  lHand.position.y = -0.64;
  leftArm.add(lSleeve, lStripe, lHand);
  group.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.39, 1.54, 0);
  const rSleeve = new THREE.Mesh(sleeveGeo, jerseyMat);
  rSleeve.position.y = -0.28;
  rSleeve.castShadow = true;
  const rStripe = new THREE.Mesh(stripeGeo, stripeMat);
  rStripe.position.y = -0.16;
  const rHand = new THREE.Mesh(handGeo, skinMat);
  rHand.position.y = -0.64;
  rightArm.add(rSleeve, rStripe, rHand);
  group.add(rightArm);

  const headGeo = track(new THREE.BoxGeometry(0.4, 0.42, 0.4));
  const head = new THREE.Mesh(headGeo, skinMat);
  head.position.y = 1.86;
  head.castShadow = true;
  group.add(head);

  const mustacheGeo = track(new THREE.BoxGeometry(0.18, 0.045, 0.04));
  const mustache = new THREE.Mesh(mustacheGeo, hairMat);
  mustache.position.set(0, 1.77, 0.21);
  group.add(mustache);

  const eyeGeo = track(new THREE.BoxGeometry(0.05, 0.05, 0.03));
  const eyeL = new THREE.Mesh(eyeGeo, hairMat);
  eyeL.position.set(-0.09, 1.88, 0.2);
  const eyeR = new THREE.Mesh(eyeGeo, hairMat);
  eyeR.position.set(0.09, 1.88, 0.2);
  group.add(eyeL, eyeR);

  const curlGeo = track(new THREE.SphereGeometry(1, 8, 8));
  const curlOffsets: Array<[number, number, number, number]> = [
    [0, 2.12, 0, 0.24],
    [-0.15, 2.09, 0.05, 0.17],
    [0.15, 2.09, 0.05, 0.17],
    [-0.14, 2.07, -0.12, 0.17],
    [0.14, 2.07, -0.12, 0.17],
    [0, 2.08, -0.16, 0.19],
    [0, 2.13, 0.12, 0.16],
  ];
  curlOffsets.forEach(([cx, cy, cz, cr]) => {
    const puff = new THREE.Mesh(curlGeo, hairMat);
    puff.position.set(cx, cy, cz);
    puff.scale.setScalar(cr);
    group.add(puff);
  });

  return { group, leftLeg, rightLeg, leftArm, rightArm };
}

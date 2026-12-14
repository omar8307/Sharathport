export type HutId = 'profile' | 'education' | 'projects' | 'skills' | 'contact';

export type CameraMode = 'TPP' | 'FPP';

export interface HutDefinition {
  id: HutId;
  number: string;
  name: string;
  shortLabel: string;
  subtitle: string;
  icon: string;
  roofColor: number;
  wallColor: number;
  accentHex: string;
  pos: { x: number; z: number };
  doorAngle: number;
}

export const AVATAR_URL =
  'https://lh3.googleusercontent.com/aida/ALJJyrDj3fn9yXyrmMFKh0k-pOe43lAzbwMq_2UBP6Nz-HFeERFKhYuhNSd7l0kQ5k0eO75EUi5I8GDIwgwKnc3Q60ZeoC3U5GcYoUwvqbQQjg8ITrOpVowgndxmbLeovBvt9ru7vECFiK6LvKWuPvWEUNsqwOO4kThDKJ9TESncYRv9bHPJLENZbq6KKBgx9eLqSW1wSlAw_ZOx9lwh09UdcedbWE-RDo4ATAQ24lERH-qsBDaWto_S0X2qXg';

export const PROJECT_IMAGES = {
  lamborghini:
    'https://lh3.googleusercontent.com/aida/ALJJyrDj6Kc_AEjfuc0NWbt4avQNy3z6A0x7Ej2Fx5ES2GYArengsyWmzwjOSuvTroph07yuRQFU-en4II9y4ozuocuRgqHmfWsKtYXt4lnbPge742iuvCPt8Hh3SOu9GrVek27uUWOr8GpwlOPTPvAEpno0MKymv-MPfel6E9KvrN29iaXwiwo8DJSKLmFl0QXEBW8Z3JeL8DSv5qES46kfGT1uPB9-vru2g8kFE1D8cF2qsn69y9HHRVf43IhmliE',
  monster:
    'https://lh3.googleusercontent.com/aida/ALJJyrABM2bSn1jjgpN8YvywNKdE2CbHW5uKmouNENId19Z7Hu1vVeRbvQnGD7jSRdiyqYHBvvyXhPQEGI5mzgKT08oO4Z-uFU-l58QCEliQVwqxhaSJVQifUSpvinXeRV2sMmQuDdHdjtnXxqEf_NKzXjmEe8wtVdk1ZLLuDQTAu1asfu-RJ-LvXKj_alLSJt0FFfqc3wc2f2pnBW4aIDRvBhfUKNpvz3X8DNJ9YR8ZCkjEU9JB3VrN2YoKsho',
  travel:
    'https://lh3.googleusercontent.com/aida/ALJJyrBarARgYY6rcubSvFgv_WEGPADXnf32a9HJPVmH1xVj4ZoM-r-lGK5mBllBX7-sP7Oi3i5KjnECSW921i2yF8liwXEtfh6CDlpiQKKdbW6nUpvhlSYumTo8u0EUsxsv__rLvCPZYDz1Vz2yBPMgz5_JZ0v5TzwYG72vjzxiY53kmP8aXCyC7aGlnULjfIrt9kMDiLuWMuAyp_ctZBisIaHuc5ue33qJ5PXXag61dbisOPt57QK_MZa1O11hfCkU8HY',
};

export const HUTS: HutDefinition[] = [
  {
    id: 'profile',
    number: '01',
    name: 'Profile Hut',
    shortLabel: 'Profile',
    subtitle: 'The Studio Cabin · About R Sharath',
    icon: 'person',
    roofColor: 0xc85a32,
    wallColor: 0xfaf5ee,
    accentHex: '#C85A32',
    pos: { x: -12, z: -10 },
    doorAngle: Math.PI * 0.25,
  },
  {
    id: 'education',
    number: '02',
    name: 'Education Hut',
    shortLabel: 'Education',
    subtitle: 'The Scholar’s Lodge · Academic Milestones',
    icon: 'school',
    roofColor: 0x4b6b43,
    wallColor: 0xf8f3ec,
    accentHex: '#4B6B43',
    pos: { x: 12, z: -10 },
    doorAngle: -Math.PI * 0.25,
  },
  {
    id: 'projects',
    number: '03',
    name: 'Projects Hut',
    shortLabel: 'Projects',
    subtitle: 'The Concept Gallery · Selected Design Projects',
    icon: 'palette',
    roofColor: 0x162b52,
    wallColor: 0xfaf5ee,
    accentHex: '#162B52',
    pos: { x: 15, z: 6 },
    doorAngle: -Math.PI * 0.65,
  },
  {
    id: 'skills',
    number: '04',
    name: 'Skills Hut',
    shortLabel: 'Skills',
    subtitle: 'The Craft Workshop · Tools, Craft & Certifications',
    icon: 'build',
    roofColor: 0xd9822b,
    wallColor: 0xf8f3ec,
    accentHex: '#D9822B',
    pos: { x: 0, z: 16 },
    doorAngle: Math.PI,
  },
  {
    id: 'contact',
    number: '05',
    name: 'Contact Outpost',
    shortLabel: 'Contact',
    subtitle: 'The Signal Post · Reach Out & Connect',
    icon: 'mail',
    roofColor: 0x006578,
    wallColor: 0xfaf5ee,
    accentHex: '#006578',
    pos: { x: -15, z: 6 },
    doorAngle: Math.PI * 0.65,
  },
];

export const SKILLS_TOOLS = [
  'Figma',
  'Canva',
  'Adobe Photoshop',
  'Microsoft Excel',
];

export const SKILLS_CRAFT = [
  'UI/UX design concepts',
  'Visual hierarchy',
  'Typography',
  'Colour palettes',
  'Poster design',
  'Website layouts',
  'AI-assisted creative workflows',
];

export const SKILLS_CERTS = [
  'Microsoft Excel',
  'Canva',
  'Figma',
  'Adobe Photoshop',
];

export function getHutDoorPosition(hut: HutDefinition, distance = 4.4): { x: number; z: number } {
  return {
    x: hut.pos.x + Math.sin(hut.doorAngle) * distance,
    z: hut.pos.z + Math.cos(hut.doorAngle) * distance,
  };
}

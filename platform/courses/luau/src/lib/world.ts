export type UpgradeId = 'garden' | 'pond' | 'lookout';
export const WORLD_UPGRADES = [
  { id:'garden' as const, xp:100, name:{en:'Garden island',th:'เกาะสวน'}, description:{en:'A new island, connecting path and flower beds.',th:'เพิ่มเกาะ ทางเชื่อม และแปลงดอกไม้'} },
  { id:'pond' as const, xp:200, name:{en:'Blossom pond',th:'สระดอกไม้'}, description:{en:'A peaceful pond and floating petals on your home island.',th:'เพิ่มสระน้ำสงบและกลีบดอกไม้บนเกาะบ้าน'} },
  { id:'lookout' as const, xp:400, name:{en:'Stargazer tower',th:'หอดูดาว'}, description:{en:'A little tower with a turning star above the island.',th:'เพิ่มหอเล็กพร้อมดาวหมุนเหนือเกาะ'} },
];
export function canWalk(x:number,z:number,upgrades:readonly string[]) {
  if(!Number.isFinite(x)||!Number.isFinite(z))return false;
  const island=(Math.abs(x+9)<=2.8||Math.abs(x-9)<=2.8)&&Math.abs(z)<=3;
  const bridge=Math.abs(x)<=6.4&&Math.abs(z)<=1.2;
  const garden=upgrades.includes('garden')&&((Math.abs(x)<=4&&z>=-10&&z<=-6)||(Math.abs(x)<=1.1&&z>=-6&&z<=-1));
  return island||bridge||garden;
}

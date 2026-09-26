export type Hat = { style: string; color: string };
export type Prop = { shape: string; color: string; id?: string; position?: [number, number]; rotation?: number };
export type Cosmetics = { shirt: string; pants: string; hat: Hat | null; props: Prop[] };

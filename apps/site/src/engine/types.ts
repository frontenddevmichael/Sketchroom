export type Point3D = {
  x: number;
  y: number;
  z: number;
};

export type Point2D = {
  x: number;
  y: number;
};

export type BlockType =
  | "service"
  | "database"
  | "screen"
  | "api"
  | "queue"
  | "external";

export type BlockStatus = "committed" | "proposed";

export type BlockData = {
  id: string;
  name: string;
  type: BlockType;
  x: number;
  y: number;
  z: number;
  w: number;
  d: number;
  h: number;
  status: BlockStatus;
  accent?: boolean;
  hoverLift?: number;
};

export type PipeSegment = {
  from: Point3D;
  to: Point3D;
};

export type PipeData = {
  id: string;
  fromId: string;
  toId: string;
  label: string;
  status: BlockStatus;
  points: Point3D[];
};

export type ArmData = {
  base: Point3D;
  shoulder: Point3D;
  elbow: Point3D;
  wrist: Point3D;
  gripperZ: number;
  holdingBlockId?: string;
};

export type CursorData = {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  active: boolean;
  arcsRadius: number;
  color?: string;
};

export type TagData = {
  id: string;
  text: string;
  targetId: string;
  offset: Point3D;
};

export type SlabData = {
  w: number;
  d: number;
  h: number;
  gridCols: number;
  gridRows: number;
};

export type SceneData = {
  slab: SlabData;
  blocks: BlockData[];
  pipes: PipeData[];
  arm: ArmData;
  cursors: CursorData[];
  tags: TagData[];
  viewBox: { w: number; h: number };
};

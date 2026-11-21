import type { BlockType, Relation } from "./schema";

export type WarningCode =
  | "INVALID_METADATA"
  | "UNNAMED_BLOCK"
  | "DUPLICATE_NAME"
  | "UNKNOWN_CONNECTOR_END"
  | "ORPHAN_BLOCK"
  | "EMPTY_NOTE";

export type SpecWarning = {
  code: WarningCode;
  message: string;
  elementId?: string;
};

export type SpecComponent = {
  id: string;
  name: string;
  type: BlockType;
  responsibility: string | null;
  notes: string | null;
  owner: string | null;
  links: string[];
  connectionsIn: string[];
  connectionsOut: string[];
};

export type SpecConnection = {
  id: string;
  from: string;
  to: string;
  fromName: string;
  toName: string;
  rel: Relation;
};

export type SpecScreen = {
  id: string;
  name: string;
  responsibility: string | null;
};

export type SpecRequirement = {
  id: string;
  text: string;
};

export type SpecTask = {
  id: string;
  title: string;
  detail: string | null;
  derivedFrom: string;
};

export type SpecProposalItem = {
  id: string;
  kind: "block" | "connector" | "note";
  name: string;
  type: BlockType | null;
  rel: Relation | null;
  proposalId: string;
};

export type Spec = {
  components: SpecComponent[];
  connections: SpecConnection[];
  screens: SpecScreen[];
  requirements: SpecRequirement[];
  tasks: SpecTask[];
  proposed: SpecProposalItem[];
  warnings: SpecWarning[];
};

export type SpecMeta = {
  roomName: string;
};

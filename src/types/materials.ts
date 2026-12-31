export type MaterialKind = "note" | "video" | "link" | "text";
export type MaterialStatus = "published" | "scheduled" | "draft";

export interface Material {
  id: string;
  classId: string;
  title: string;
  topic: string;
  description: string;
  kind: MaterialKind;
  /** File name (note), URL (video, link) or the text itself. */
  content: string;
  sizeKb: number | null;
  status: MaterialStatus;
  publishOn: string | null; // YYYY-MM-DD, when scheduled
  updatedAt: string; // YYYY-MM-DD
}
export type MaterialInput = Omit<Material, "id" | "updatedAt">;

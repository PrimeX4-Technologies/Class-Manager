import { TODAY_ISO } from "@/lib/dates";
import type { Material, MaterialInput } from "@/types/materials";

// MOCK STORE. Real backend: database, private file storage, and role checks on every call.
const seed = (
  id: string,
  title: string,
  topic: string,
  kind: Material["kind"],
  sizeKb: number | null,
  status: Material["status"],
  updatedAt: string,
): Material => ({
  id,
  title,
  topic,
  kind,
  sizeKb,
  status,
  updatedAt,
  classId: "grade-10-maths",
  description: "",
  publishOn: null,
  content: kind === "video" ? "https://example.com/lesson" : `${title}.pdf`,
});
const g = globalThis as unknown as { __cmMaterials?: Material[] };
const rows = (g.__cmMaterials ??= [
  seed(
    "mat1",
    "Linear equations · worked examples",
    "Algebra",
    "note",
    1843,
    "published",
    "2026-12-16",
  ),
  seed(
    "mat2",
    "December revision worksheet",
    "Revision",
    "note",
    920,
    "published",
    "2026-12-14",
  ),
  seed(
    "mat3",
    "Factorisation lesson recording",
    "Algebra",
    "video",
    null,
    "published",
    "2026-12-12",
  ),
  seed(
    "mat4",
    "Geometry practice set 02",
    "Geometry",
    "note",
    2458,
    "draft",
    "2026-12-16",
  ),
  seed(
    "mat5",
    "Coordinate geometry formula sheet",
    "Geometry",
    "note",
    560,
    "draft",
    "2026-12-15",
  ),
]);

function problem(m: MaterialInput) {
  if (!m?.title?.trim()) return "title_required";
  if (!m.classId) return "class_required";
  if (!["note", "video", "link", "text"].includes(m.kind))
    return "kind_invalid";
  if (!m.content?.trim()) return "content_required";
  if (
    (m.kind === "video" || m.kind === "link") &&
    !/^https:\/\/\S+$/.test(m.content)
  )
    return "url_invalid";
  if (!["published", "scheduled", "draft"].includes(m.status))
    return "status_invalid";
  if (m.status === "scheduled" && !(m.publishOn && m.publishOn > TODAY_ISO))
    return "date_invalid";
  return null;
}

export const materials = {
  list: () => [...rows].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
  save(input: MaterialInput, id?: string) {
    const i = rows.findIndex((r) => r.id === id);
    if (id && i < 0) return null;
    const reason = problem(input);
    if (reason) return { error: "validation", reason };
    const row: Material = {
      ...input,
      title: input.title.trim(),
      id: id ?? `mat${Date.now()}`,
      updatedAt: TODAY_ISO,
    };
    if (id) rows[i] = row;
    else rows.push(row);
    return row;
  },
};

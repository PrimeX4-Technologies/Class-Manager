import type {
  Action,
  Feature,
  PermissionMap,
  PermissionStore,
  Scope,
} from "./types";

/** Pure helpers. Every function returns a new store, never mutates. */

export function effectiveMap(
  store: PermissionStore,
  scope: Scope,
): PermissionMap {
  if (scope.userId === "all") return store.roles[scope.role];
  return store.users[scope.userId] ?? store.roles[scope.role];
}

export const hasOverride = (store: PermissionStore, scope: Scope) =>
  scope.userId !== "all" && scope.userId in store.users;

function write(
  store: PermissionStore,
  scope: Scope,
  map: PermissionMap,
): PermissionStore {
  return scope.userId === "all"
    ? { ...store, roles: { ...store.roles, [scope.role]: map } }
    : { ...store, users: { ...store.users, [scope.userId]: map } };
}

export function toggle(
  store: PermissionStore,
  scope: Scope,
  key: string,
  action: Action,
): PermissionStore {
  const map = effectiveMap(store, scope);
  const cur = map[key] ?? [];
  const next = cur.includes(action)
    ? cur.filter((a) => a !== action)
    : [...cur, action];
  return write(store, scope, { ...map, [key]: next });
}

export function setAll(
  store: PermissionStore,
  scope: Scope,
  features: Feature[],
  on: boolean,
): PermissionStore {
  return write(
    store,
    scope,
    Object.fromEntries(features.map((f) => [f.key, on ? [...f.actions] : []])),
  );
}

export function resetUser(
  store: PermissionStore,
  userId: string,
): PermissionStore {
  const users = { ...store.users };
  delete users[userId];
  return { ...store, users };
}

/** A new feature starts with full access for the teacher and none for everyone else. */
export function addFeature(
  store: PermissionStore,
  feature: Feature,
): PermissionStore {
  return {
    ...store,
    roles: {
      ...store.roles,
      teacher: { ...store.roles.teacher, [feature.key]: [...feature.actions] },
    },
  };
}

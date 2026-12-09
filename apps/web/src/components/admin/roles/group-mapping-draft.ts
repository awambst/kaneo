import type { AdminGroupMappings } from "@/fetchers/admin/group-mapping-types";

export type GroupMappingDraftRow = { key: number; group: string; role: string };

export type GroupMappingDraft = {
  claim: string;
  rows: GroupMappingDraftRow[];
  nextKey: number;
};

const CLAIM_PATTERN = /^[^.\s]+(\.[^.\s]+)*$/;

export function toGroupMappingDraft(
  saved: AdminGroupMappings,
): GroupMappingDraft {
  return {
    claim: saved.claim,
    rows: saved.mappings.map((mapping, key) => ({ key, ...mapping })),
    nextKey: saved.mappings.length,
  };
}

export function addGroupMappingRow(
  draft: GroupMappingDraft,
  role: string,
): GroupMappingDraft {
  return {
    ...draft,
    rows: [...draft.rows, { key: draft.nextKey, group: "", role }],
    nextKey: draft.nextKey + 1,
  };
}

/** The request the draft saves; rows without a group are dropped. */
export function toGroupMappingsRequest(
  draft: GroupMappingDraft,
): AdminGroupMappings {
  return {
    claim: draft.claim.trim(),
    mappings: draft.rows
      .map((row) => ({ group: row.group.trim(), role: row.role }))
      .filter((mapping) => mapping.group !== ""),
  };
}

export function isGroupClaimValid(claim: string) {
  return CLAIM_PATTERN.test(claim.trim());
}

export function isGroupMappingDraftChanged(
  draft: GroupMappingDraft,
  saved: AdminGroupMappings,
) {
  const request = toGroupMappingsRequest(draft);
  return (
    request.claim !== saved.claim ||
    request.mappings.length !== saved.mappings.length ||
    request.mappings.some(
      (mapping, index) =>
        mapping.group !== saved.mappings[index]?.group ||
        mapping.role !== saved.mappings[index]?.role,
    )
  );
}

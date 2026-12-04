export type ActionState = {
  error?: string;
  success?: string;
  fieldErrors?: Record<string, string>;
  /** Development-only: surfaced when no email transport is configured. */
  devLink?: string;
  /** Identifier returned when a draft is saved. */
  draftId?: string;
};

export const initialActionState: ActionState = {};

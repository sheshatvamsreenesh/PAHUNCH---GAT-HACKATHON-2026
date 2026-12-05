/**
 * Demo identities for each portal.
 *
 * NOT AUTHENTICATION. The role picker on the home page only chooses
 * which mock user each portal shows. Replace with Supabase Auth and
 * row-level security; read the signed-in user's id from the session.
 */
export const DEMO_SESSION = {
  patientId: "p-ramesh",
  hospitalUserId: "u-sinha",
  hospitalId: "h-dhm",
  adminUserId: "u-tiwari",
} as const;

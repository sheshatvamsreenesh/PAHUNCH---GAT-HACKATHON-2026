import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { availabilityStatus, getAvailabilityMeta, notListedAvailabilityStatus, verificationStatus } from "../src/lib/status.ts";

describe("Workstream 1: Patient-friendly test availability labels", () => {
  it("maps every backend availability state to the required patient-facing label and tone", () => {
    assert.equal(getAvailabilityMeta("confirmed").label, "Available");
    assert.equal(getAvailabilityMeta("confirmed").tone, "teal");

    assert.equal(getAvailabilityMeta("unavailable").label, "Not available");
    assert.equal(getAvailabilityMeta("unavailable").tone, "danger");

    assert.equal(getAvailabilityMeta("awaiting").label, "Availability not confirmed");
    assert.equal(getAvailabilityMeta("awaiting").tone, "amber");

    assert.equal(getAvailabilityMeta("outdated").label, "Needs reconfirmation");
    assert.equal(getAvailabilityMeta("outdated").tone, "neutral");

    assert.equal(getAvailabilityMeta(undefined).label, "Not listed");
    assert.equal(getAvailabilityMeta(undefined).tone, "neutral");
    assert.equal(getAvailabilityMeta(null).label, "Not listed");
    assert.equal(getAvailabilityMeta(null).tone, "neutral");
  });

  it("keeps backend availability keys intact and separate from centre verification statuses", () => {
    assert.deepEqual(Object.keys(availabilityStatus).sort(), ["awaiting", "confirmed", "outdated", "unavailable"]);
    assert.equal(notListedAvailabilityStatus.key, "not-listed");
    assert.equal(verificationStatus.pending.label, "Not yet verified");
    assert.notEqual(verificationStatus.pending.label, getAvailabilityMeta("unavailable").label);
  });
});

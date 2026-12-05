import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { STRINGS } from "../src/i18n/strings.ts";

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");

describe("Eight-language dictionary", () => {
  const langs = Object.keys(STRINGS) as (keyof typeof STRINGS)[];
  const keys = Object.keys(STRINGS.hi);

  it("has all seven non-English languages", () => {
    assert.deepEqual([...langs].sort(), ["hi", "kn", "ml", "mr", "pa", "ta", "te"]);
  });

  it("every language translates every key (no missing entries)", () => {
    for (const l of langs) {
      const missing = keys.filter((k) => !STRINGS[l][k]?.trim());
      assert.deepEqual(missing, [], `${l} is missing ${missing.length} keys`);
      assert.equal(Object.keys(STRINGS[l]).length, keys.length, `${l} has a different key set`);
    }
  });

  it("keeps {placeholders} intact in every translation", () => {
    for (const l of langs) for (const k of keys) assert.equal(placeholders(STRINGS[l][k]), placeholders(k), `${l}: ${k}`);
  });

  it("uses the right script for each language", () => {
    const script: Record<string, RegExp> = { hi: /[ऀ-ॿ]/, mr: /[ऀ-ॿ]/, kn: /[ಀ-೿]/, te: /[ఀ-౿]/, ta: /[஀-௿]/, ml: /[ഀ-ൿ]/, pa: /[਀-੿]/ };
    for (const l of langs) assert.ok(script[l].test(STRINGS[l]["My tests"]), `${l} script`);
  });
});

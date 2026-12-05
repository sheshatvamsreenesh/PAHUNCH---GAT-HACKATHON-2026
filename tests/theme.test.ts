import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { isThemeMode, resolveTheme, THEME_STORAGE_KEY } from "../src/lib/theme-core.ts";

describe("Workstream 2: Theme system", () => {
  it("resolves light, dark, and system theme modes accurately", () => {
    assert.equal(THEME_STORAGE_KEY, "pahunch-theme");
    assert.equal(isThemeMode("light"), true);
    assert.equal(isThemeMode("dark"), true);
    assert.equal(isThemeMode("system"), true);
    assert.equal(isThemeMode("sepia"), false);

    assert.equal(resolveTheme("light", true), "light");
    assert.equal(resolveTheme("light", false), "light");
    assert.equal(resolveTheme("dark", true), "dark");
    assert.equal(resolveTheme("dark", false), "dark");
    assert.equal(resolveTheme("system", true), "dark");
    assert.equal(resolveTheme("system", false), "light");
  });

  it("includes anti-flash theme script in root layout and dark mode tokens in globals.css", () => {
    const layout = fs.readFileSync(path.join(process.cwd(), "src/app/layout.tsx"), "utf8");
    assert.match(layout, /pahunch-theme/);
    assert.match(layout, /ThemeProvider/);
    assert.match(layout, /suppressHydrationWarning/);

    const css = fs.readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
    assert.match(css, /:root\[data-theme="dark"\]/);
    assert.match(css, /--color-canvas:/);
    assert.match(css, /--color-on-ink:/);
  });
});

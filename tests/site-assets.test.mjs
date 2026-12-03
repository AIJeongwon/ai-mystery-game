import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { SITES } from "../public/js/data/sites/index.js";
import { ROOT } from "./_helpers.mjs";

test("등록된 현장이 참조하는 에셋 파일이 있다", () => {
  const assets = new Set();
  function collect(value) {
    if (typeof value === "string" && value.startsWith("/assets/")) assets.add(value);
    else if (value && typeof value === "object") Object.values(value).forEach(collect);
  }
  collect(SITES);
  assert.ok(assets.size > 0, "현장 데이터에서 에셋 참조를 찾지 못했다");
  for (const asset of assets) {
    assert.ok(fs.statSync(path.join(ROOT, "public", asset), { throwIfNoEntry: false })?.isFile(), asset);
  }
});

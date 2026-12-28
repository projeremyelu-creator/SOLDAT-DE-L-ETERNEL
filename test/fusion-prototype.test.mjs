import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
const debut = source.indexOf("const CLES_INTERDITES");
const fin = source.indexOf("\n}\n", source.indexOf("function fusion(a, b)")) + 3;
const fusion = new Function(source.slice(debut, fin) + "; return fusion;")();

test("fusion : une mise à jour ne peut pas modifier le prototype partagé", () => {
  try {
    for (const corps of [
      '{"__proto__":{"pollue":1}}',
      '{"constructor":{"prototype":{"pollue":1}}}',
      '{"a":{"__proto__":{"pollue":1}}}',
    ]) {
      fusion({ a: {} }, JSON.parse(corps));
      assert.equal({}.pollue, undefined, corps);
    }
  } finally {
    delete Object.prototype.pollue;
  }
});

test("fusion : les mises à jour ordinaires gardent leur comportement", () => {
  assert.deepEqual(
    fusion({ nom: "A", adresse: { ville: "Abidjan", pays: "CI" }, l: [1] }, { nom: "B", adresse: { ville: "Rome" }, l: [2] }),
    { nom: "B", adresse: { ville: "Rome", pays: "CI" }, l: [2] },
  );
});

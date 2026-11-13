import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { nodeSha256 } from "../runner/fsutil.ts";
import { RunStore } from "../runner/store.ts";
import { buildSampleRecords } from "../supabase/functions/publish-run/domain/sample.ts";

describe("shipped run store read after a new reader", () => {
  it("writes a spec and ledger, then a new RunStore reads the same records", async () => {
    const written = await buildSampleRecords(nodeSha256);
    const dir = await mkdtemp(join(tmpdir(), "s20-store-reread-"));
    try {
      const writer = new RunStore(dir);
      await writer.writeSpec(written.spec);
      await writer.writeLedger(written.ledger);
      const reader = new RunStore(dir);
      const spec = await reader.readSpec();
      const latest = await reader.latestLedger();
      expect(latest).not.toBeNull();
      expect(spec).toEqual(written.spec);
      expect(latest!.ledger).toEqual(written.ledger);
      expect(spec.experiment_digest).toBe(written.spec.experiment_digest);
      expect(latest!.ledger.run_id).toBe(written.ledger.run_id);
      expect(latest!.ledger.edition).toBe(written.ledger.edition);
      expect(latest!.ledger.kind).toBe(written.ledger.kind);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});

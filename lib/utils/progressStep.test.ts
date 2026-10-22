import { describe, expect, it } from "vitest";
import {
  PROGRESS_STEPS,
  describeStep,
  formatStepDate,
  getStepMeta,
  isProgressStep,
  stepLabel,
} from "./progressStep";

describe("progress steps", () => {
  it("lists every step and exposes metadata", () => {
    expect(PROGRESS_STEPS).toEqual(["inspected", "parts_ordered", "on_hold", "scheduled"]);
    expect(getStepMeta("inspected").label).toBe("Inspected");
  });

  it("validates step values", () => {
    expect(isProgressStep("scheduled")).toBe(true);
    expect(isProgressStep("unknown")).toBe(false);
    expect(isProgressStep(null)).toBe(false);
  });

  it("formats expected dates differently for schedules and parts", () => {
    expect(formatStepDate("parts_ordered", "2026-10-20T12:00:00.000Z")).toBe("Oct 20");
    expect(formatStepDate("scheduled", "2026-10-20T12:00:00.000Z")).toContain("Oct 20");
    expect(formatStepDate("scheduled", null)).toBeNull();
  });

  it("builds list labels and timeline sentences", () => {
    expect(stepLabel("parts_ordered", "2026-10-20T12:00:00.000Z")).toBe(
      "Parts ordered · Oct 20"
    );
    expect(stepLabel("on_hold")).toBe("Waiting / on hold");
    expect(describeStep("parts_ordered", "2026-10-20T12:00:00.000Z")).toBe(
      "ordered parts · expected Oct 20"
    );
    expect(describeStep("scheduled", "2026-10-20T12:00:00.000Z")).toContain(
      "scheduled the repair for"
    );
  });
});

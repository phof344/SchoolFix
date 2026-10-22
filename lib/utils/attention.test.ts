import { describe, expect, it } from "vitest";
import { countOnHold, needsAttention, type AttentionTicket } from "./attention";

const HOUR = 60 * 60 * 1000;
const now = Date.parse("2026-10-20T12:00:00.000Z");
const ago = (hours: number) => new Date(now - hours * HOUR).toISOString();

function ticket(overrides: Partial<AttentionTicket>): AttentionTicket {
  return {
    status: "pending",
    assigned_to: null,
    created_at: ago(1),
    updated_at: ago(1),
    progress_step: null,
    progress_step_at: null,
    ...overrides,
  };
}

describe("needsAttention", () => {
  it("flags unclaimed tickets older than a day", () => {
    const result = needsAttention([ticket({ created_at: ago(25) })], now);
    expect(result).toHaveLength(1);
    expect(result[0].reason).toBe("Unclaimed for over a day");
  });

  it("ignores fresh unclaimed tickets and claimed pending tickets", () => {
    expect(needsAttention([ticket({ created_at: ago(2) })], now)).toHaveLength(0);
    expect(
      needsAttention([ticket({ created_at: ago(30), assigned_to: "worker-1" })], now)
    ).toHaveLength(0);
  });

  it("flags assigned tickets without activity for 48 hours", () => {
    const result = needsAttention(
      [ticket({ status: "assigned", assigned_to: "w", updated_at: ago(49) })],
      now
    );
    expect(result[0].reason).toBe("Assigned but not started");
  });

  it("does not flag on-hold tickets", () => {
    const result = needsAttention(
      [
        ticket({
          status: "in_progress",
          assigned_to: "w",
          progress_step: "on_hold",
          updated_at: ago(1000),
        }),
      ],
      now
    );
    expect(result).toHaveLength(0);
  });

  it("flags overdue ordered parts using the expected date", () => {
    const result = needsAttention(
      [
        ticket({
          status: "in_progress",
          assigned_to: "w",
          progress_step: "parts_ordered",
          progress_step_at: ago(1),
        }),
      ],
      now
    );
    expect(result[0].reason).toBe("Parts overdue");
  });

  it("does not flag parts that are not due yet", () => {
    const result = needsAttention(
      [
        ticket({
          status: "in_progress",
          assigned_to: "w",
          progress_step: "parts_ordered",
          progress_step_at: new Date(now + HOUR).toISOString(),
        }),
      ],
      now
    );
    expect(result).toHaveLength(0);
  });

  it("flags missed scheduled repairs after 24 hours", () => {
    const result = needsAttention(
      [
        ticket({
          status: "in_progress",
          assigned_to: "w",
          progress_step: "scheduled",
          progress_step_at: ago(25),
        }),
      ],
      now
    );
    expect(result[0].reason).toBe("Missed schedule");
  });

  it("flags stale in-progress tickets and sorts oldest first", () => {
    const result = needsAttention(
      [
        ticket({ status: "in_progress", assigned_to: "w", updated_at: ago(80) }),
        ticket({ status: "in_progress", assigned_to: "w", updated_at: ago(200) }),
      ],
      now
    );
    expect(result.map((item) => item.reason)).toEqual([
      "No update in 3+ days",
      "No update in 3+ days",
    ]);
    expect(Date.parse(result[0].since)).toBeLessThan(Date.parse(result[1].since));
  });
});

describe("countOnHold", () => {
  it("counts only in-progress tickets on hold", () => {
    expect(
      countOnHold([
        ticket({ status: "in_progress", progress_step: "on_hold" }),
        ticket({ status: "in_progress", progress_step: "inspected" }),
        ticket({ status: "completed", progress_step: "on_hold" }),
      ])
    ).toBe(1);
  });
});

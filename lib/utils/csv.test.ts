import { describe, expect, it } from "vitest";
import { convertTicketsToCSV } from "./csv";

const base = {
  id: "t1",
  category: "electrical",
  location: "Room 1",
  description: "Light is out",
  status: "pending",
  reporter_id: "r1",
  created_at: "2026-10-20T12:00:00.000Z",
  updated_at: "2026-10-20T12:00:00.000Z",
};

describe("convertTicketsToCSV", () => {
  it("returns an empty string for no tickets", () => {
    expect(convertTicketsToCSV([])).toBe("");
  });

  it("quotes values and prefers reporter/assignee names", () => {
    const csv = convertTicketsToCSV([
      {
        ...base,
        description: 'Broken, "old" light\nsecond line',
        assigned_to: "w1",
        assignee: { full_name: "Worker One" },
        reporter: { email: "student@school.test" },
      },
    ]);
    const lines = csv.split("\n");
    expect(lines[0]).toContain("ID,Category");
    expect(lines[1]).toContain('"Broken  ""old"" light second line"');
    expect(lines[1]).toContain('"student@school.test"');
    expect(lines[1]).toContain('"Worker One"');
  });

  it("falls back to ids when profiles are missing", () => {
    const csv = convertTicketsToCSV([{ ...base, assigned_to: "w9" }]);
    expect(csv).toContain('"r1"');
    expect(csv).toContain('"w9"');
  });
});

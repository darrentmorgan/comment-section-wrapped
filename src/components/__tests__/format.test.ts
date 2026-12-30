import { describe, expect, it } from "vitest";
import { fmtDay, fmtDuration, fmtInt, fmtMoney, fmtMonth, pct } from "../format";

describe("fmtInt", () => {
  it("formats zero, small integers, and negatives", () => {
    expect(fmtInt(0)).toBe("0");
    expect(fmtInt(42)).toBe("42");
    expect(fmtInt(-1234)).toBe("-1,234");
  });

  it("adds thousands separators starting at 1,000", () => {
    expect(fmtInt(999)).toBe("999");
    expect(fmtInt(1000)).toBe("1,000");
    expect(fmtInt(1_234_567)).toBe("1,234,567");
  });

  it("rounds to the nearest integer before formatting", () => {
    expect(fmtInt(1.4)).toBe("1");
    expect(fmtInt(1.5)).toBe("2");
    expect(fmtInt(999.5)).toBe("1,000");
    expect(fmtInt(1234.6)).toBe("1,235");
  });
});

describe("fmtMoney", () => {
  it("uses four decimal places below $1", () => {
    expect(fmtMoney(0)).toBe("$0.0000");
    expect(fmtMoney(0.0012)).toBe("$0.0012");
    expect(fmtMoney(0.9999)).toBe("$0.9999");
  });

  it("switches from four to two decimal places at $1", () => {
    expect(fmtMoney(0.9999)).toBe("$0.9999");
    expect(fmtMoney(1)).toBe("$1.00");
    expect(fmtMoney(12.3)).toBe("$12.30");
    expect(fmtMoney(99.99)).toBe("$99.99");
  });

  it("switches to whole dollars with grouping at $100", () => {
    expect(fmtMoney(99.99)).toBe("$99.99");
    expect(fmtMoney(100)).toBe("$100");
    expect(fmtMoney(100.4)).toBe("$100");
    expect(fmtMoney(1234.6)).toBe("$1,235");
  });

  it("respects an explicit dp override, including 0", () => {
    expect(fmtMoney(1234.56, 0)).toBe("$1,235");
    expect(fmtMoney(1234.5, 2)).toBe("$1,234.50");
    expect(fmtMoney(0.01234, 3)).toBe("$0.012");
    expect(fmtMoney(0.5, 4)).toBe("$0.5000");
    expect(fmtMoney(150, 2)).toBe("$150.00");
  });
});

describe("fmtDuration", () => {
  it("formats durations under 90 seconds to one decimal place", () => {
    expect(fmtDuration(0)).toBe("0.0 sec");
    expect(fmtDuration(1_250)).toBe("1.3 sec");
    expect(fmtDuration(89_900)).toBe("89.9 sec");
    expect(fmtDuration(89_999)).toBe("90.0 sec");
  });

  it("switches to rounded minutes at 90 seconds", () => {
    expect(fmtDuration(90_000)).toBe("2 min");
    expect(fmtDuration(3_600_000)).toBe("60 min");
    expect(fmtDuration(89 * 60_000)).toBe("89 min");
    expect(fmtDuration(89.9 * 60_000)).toBe("90 min");
  });

  it("switches to hours with one decimal place at 90 minutes", () => {
    expect(fmtDuration(90 * 60_000)).toBe("1.5 hours");
    expect(fmtDuration(24 * 3_600_000)).toBe("24.0 hours");
    expect(fmtDuration(47.9 * 3_600_000)).toBe("47.9 hours");
    expect(fmtDuration(47.99 * 3_600_000)).toBe("48.0 hours");
  });

  it("switches to rounded days at 48 hours", () => {
    expect(fmtDuration(48 * 3_600_000)).toBe("2 days");
    expect(fmtDuration(60 * 3_600_000)).toBe("3 days");
    expect(fmtDuration(7 * 24 * 3_600_000)).toBe("7 days");
  });
});

describe("fmtMonth", () => {
  it("formats valid ISO dates as short month and quoted year", () => {
    // Mid-month timestamps keep these assertions independent of local timezone.
    expect(fmtMonth("2026-01-15T12:00:00Z")).toBe("Jan '26");
    expect(fmtMonth("2026-06-15T12:00:00Z")).toBe("Jun '26");
    expect(fmtMonth("2025-12-15T12:00:00Z")).toBe("Dec '25");
  });

  it("returns an empty string for invalid dates", () => {
    expect(fmtMonth("")).toBe("");
    expect(fmtMonth("not-a-date")).toBe("");
    expect(fmtMonth("2026-13-45")).toBe("");
  });
});

describe("fmtDay", () => {
  it("formats valid ISO dates as day, full month, and year in UTC", () => {
    expect(fmtDay("2026-10-14T12:00:00Z")).toBe("14 October 2026");
    expect(fmtDay("2026-01-01T00:00:00Z")).toBe("1 January 2026");
    expect(fmtDay("2026-10-14T23:59:59Z")).toBe("14 October 2026");
    expect(fmtDay("2026-10-14T23:00:00-05:00")).toBe("15 October 2026");
  });

  it("returns an empty string for invalid dates", () => {
    expect(fmtDay("")).toBe("");
    expect(fmtDay("not-a-date")).toBe("");
    expect(fmtDay("2026-13-45")).toBe("");
  });
});

describe("pct", () => {
  it("returns 0 when total is zero", () => {
    expect(pct(0, 0)).toBe(0);
    expect(pct(5, 0)).toBe(0);
    expect(pct(5, -0)).toBe(0);
  });

  it("computes percentages for non-zero totals", () => {
    expect(pct(0, 50)).toBe(0);
    expect(pct(25, 100)).toBe(25);
    expect(pct(1, 4)).toBe(25);
    expect(pct(50, 50)).toBe(100);
    expect(pct(1, 3)).toBeCloseTo(33.3333, 4);
    expect(pct(150, 100)).toBe(150);
  });
});

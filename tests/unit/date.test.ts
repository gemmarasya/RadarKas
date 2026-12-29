import { describe, it, expect } from "vitest";
import {
  toJakartaDate,
  startOfDayJakarta,
  endOfDayJakarta,
  startOfMonthStr,
  endOfMonthStr,
} from "@/lib/finance/date";

describe("toJakartaDate", () => {
  it("T-07: transaksi 00.30 WIB tanggal 1 masuk bulan baru", () => {
    // 2024-02-01 00:30 WIB = 2024-01-31 17:30 UTC
    const utcMidnight = "2024-01-31T17:30:00.000Z";
    expect(toJakartaDate(utcMidnight)).toBe("2024-02-01");
  });

  it("23:59 WIB masih hari yang sama", () => {
    // 2024-02-01 23:59 WIB = 2024-02-01 16:59 UTC
    const utc = "2024-02-01T16:59:00.000Z";
    expect(toJakartaDate(utc)).toBe("2024-02-01");
  });
});

describe("startOfDayJakarta / endOfDayJakarta", () => {
  it("batas hari mengandung offset +07:00", () => {
    const start = startOfDayJakarta("2024-02-01");
    const end = endOfDayJakarta("2024-02-01");
    expect(new Date(start).getTime()).toBeLessThan(new Date(end).getTime());
    // Start harus 2024-01-31T17:00:00Z
    expect(start).toBe("2024-01-31T17:00:00.000Z");
    // End harus 2024-02-01T16:59:59.999Z
    expect(end).toBe("2024-02-01T16:59:59.999Z");
  });
});

describe("startOfMonthStr / endOfMonthStr", () => {
  it("Januari 2024", () => {
    expect(startOfMonthStr(2024, 1)).toBe("2024-01-01");
    expect(endOfMonthStr(2024, 1)).toBe("2024-01-31");
  });

  it("Februari 2024 (tahun kabisat)", () => {
    expect(endOfMonthStr(2024, 2)).toBe("2024-02-29");
  });

  it("Februari 2023 (bukan kabisat)", () => {
    expect(endOfMonthStr(2023, 2)).toBe("2023-02-28");
  });

  it("Desember 2024", () => {
    expect(startOfMonthStr(2024, 12)).toBe("2024-12-01");
    expect(endOfMonthStr(2024, 12)).toBe("2024-12-31");
  });
});

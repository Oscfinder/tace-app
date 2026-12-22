import { test } from "node:test";
import assert from "node:assert/strict";
import { isValidPhone } from "./phone.ts";

test("accepts Nigerian numbers in local and international form", () => {
  for (const n of ["08012345678", "+2348012345678", "2348012345678", "+234 801 234 5678"]) {
    assert.equal(isValidPhone(n), true, n);
  }
});

test("accepts numbers from other countries", () => {
  for (const n of ["3435525352", "+1 343 552 5352", "+1 (343) 552-5352", "+44 7911 123456", "+233 24 123 4567", "+91 98765 43210"]) {
    assert.equal(isValidPhone(n), true, n);
  }
});

test("rejects things that cannot be a phone number", () => {
  for (const n of ["", "   ", "abc", "12345", "0801234567a", "+", "++2348012345678", "1234567890123456", "08012345678; drop table", "<script>"]) {
    assert.equal(isValidPhone(n), false, n);
  }
});

import { describe, expect, it } from "vitest";
import { assertLoopbackPorts, parseLocalStatus, safeLocalUrl } from "./local-config.mjs";

describe("CLI output confidentiality", () => {
  it("accepts status without logging or returning values through errors", () => {
    expect(parseLocalStatus('{"API_URL":"http://127.0.0.1:54321"}')).toEqual({
      API_URL: "http://127.0.0.1:54321",
    });
  });
  it.each([
    '{"secret":"SYNTHETIC_PRIVATE_VALUE',
    "SYNTHETIC_PRIVATE_VALUE",
    "null",
    "[]",
  ])("never reflects malformed CLI output", (input) => {
    expect(() => parseLocalStatus(input)).toThrow(
      "Unexpected local Supabase status format. No response contents were logged.",
    );
  });
  it.each([
    "SYNTHETIC_PRIVATE_VALUE",
    "http://user:SYNTHETIC_PRIVATE_VALUE@localhost",
    "https://remote.test",
    "http://localhost/?key=SYNTHETIC_PRIVATE_VALUE",
    null,
  ])("never reflects rejected URL contents", (input) => {
    expect(() => safeLocalUrl(input)).toThrow(
      "Refusing an invalid or nonlocal Supabase URL.",
    );
  });
  it("only prints a normalized local origin", () => {
    expect(safeLocalUrl("http://127.0.0.1:54323/")).toBe(
      "http://127.0.0.1:54323",
    );
  });
});

describe('actual Docker publication boundary', () => {
  it('accepts explicit loopback and unpublished internal ports', () => {
    expect(() => assertLoopbackPorts({ '80/tcp': [{ HostIp: '127.0.0.1' }, { HostIp: '::1' }], '81/tcp': null })).not.toThrow();
  });
  it.each(['0.0.0.0', '::', ''])('rejects wildcard/default binding %s even when the network has a loopback default', HostIp => {
    expect(() => assertLoopbackPorts({ '80/tcp': [{ HostIp }] })).toThrow('Nonlocal Docker port binding');
  });
});

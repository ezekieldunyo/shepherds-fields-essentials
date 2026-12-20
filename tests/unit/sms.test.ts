import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sendSms } from "@/lib/sms";

const fetchMock = vi.fn();
const reply = (status: number, body: unknown) =>
  fetchMock.mockResolvedValue(Response.json(body, { status }));

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("SMS_PROVIDER", "arkesel");
  vi.stubEnv("SMS_API_KEY", "test-key");
  vi.stubEnv("SMS_SENDER_ID", "SHEPHERDS");
});

afterEach(() => {
  fetchMock.mockReset();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("console provider", () => {
  it("prints the message and sends nothing", async () => {
    vi.stubEnv("SMS_PROVIDER", "console");
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    await sendSms("+233240146205", "Hello");
    expect(info.mock.calls[0]?.[0]).toContain("+233240146205");
    expect(info.mock.calls[0]?.[0]).toContain("Hello");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("arkesel provider", () => {
  it("sends the request Arkesel's v2 docs describe", async () => {
    reply(200, {
      status: "success",
      data: [{ recipient: "233240146205", id: "abc" }],
    });
    await sendSms("+233240146205", "Hello");
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("https://sms.arkesel.com/api/v2/sms/send");
    expect(init.method).toBe("POST");
    expect(init.headers["api-key"]).toBe("test-key");
    expect(JSON.parse(init.body)).toEqual({
      sender: "SHEPHERDS",
      message: "Hello",
      recipients: ["233240146205"],
    });
  });

  it("fails when Arkesel refuses, without leaking the key", async () => {
    reply(402, { status: "error", message: "Insufficient balance" });
    const error: Error = await sendSms("+233240146205", "Hello").then(
      () => expect.unreachable(),
      (e) => e,
    );
    expect(error.message).toContain("(402): Insufficient balance");
    expect(error.message).not.toContain("test-key");
  });

  it("fails on an invalid number, which Arkesel answers with success", async () => {
    reply(200, {
      status: "success",
      data: [{ "invalid numbers": ["233240146205"] }],
    });
    await expect(sendSms("+233240146205", "Hello")).rejects.toThrow("invalid");
  });

  it.each([
    ["no key", "SMS_API_KEY", ""],
    ["a sender name over 11 characters", "SMS_SENDER_ID", "SHEPHERDSFIELDS"],
  ])("doesn't call Arkesel with %s", async (_, name, value) => {
    vi.stubEnv(name, value);
    await expect(sendSms("+233240146205", "Hello")).rejects.toThrow(
      "SMS_API_KEY and SMS_SENDER_ID",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

it.each(["", "twilio"])("rejects SMS_PROVIDER=%j", async (name) => {
  vi.stubEnv("SMS_PROVIDER", name);
  await expect(sendSms("+233240146205", "Hello")).rejects.toThrow(
    "SMS_PROVIDER must be",
  );
});

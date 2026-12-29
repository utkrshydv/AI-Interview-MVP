import { beforeEach, describe, expect, test, vi } from "vitest";
import { clearTtsCache, speakWithGnani } from "../utils/speechSynthesis";
import { synthesizeSpeech } from "../services/speechApi";

vi.mock("../services/speechApi", () => ({
  synthesizeSpeech: vi.fn(),
}));

describe("speakWithGnani", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    clearTtsCache();
    URL.createObjectURL = vi.fn(() => "blob:mock-audio");
    URL.revokeObjectURL = vi.fn();
    window.speechSynthesis = {
      cancel: vi.fn(),
      speak: vi.fn(),
    };
    window.SpeechSynthesisUtterance = vi.fn(function (text) {
      this.text = text;
    });
  });

  test("detaches onerror before clearing audio src so fallback is not triggered on normal end", async () => {
    let instance;
    global.Audio = vi.fn(function () {
      instance = this;
      this.onended = null;
      this.onerror = null;
      this.pause = vi.fn();
      this.load = vi.fn();
      this.removeAttribute = vi.fn(() => {
        // Simulate Chromium firing error if handler were still attached
        this.onerror?.();
      });
      this.play = vi.fn(() => Promise.resolve());
    });

    synthesizeSpeech.mockResolvedValueOnce(
      new Blob(["RIFF"], { type: "audio/wav" })
    );

    const onEnd = vi.fn();
    const onFallback = vi.fn();

    await speakWithGnani("Welcome to the interview!", {
      language: "en-IN",
      onEnd,
      onFallback,
    });

    instance.onended();

    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(onFallback).not.toHaveBeenCalled();
    expect(window.speechSynthesis.speak).not.toHaveBeenCalled();
    expect(instance.removeAttribute).toHaveBeenCalledWith("src");
  });

  test("reuses cached audio blob when speaking the same text again", async () => {
    global.Audio = vi.fn(function () {
      this.onended = null;
      this.onerror = null;
      this.pause = vi.fn();
      this.load = vi.fn();
      this.removeAttribute = vi.fn();
      this.play = vi.fn(() => Promise.resolve());
    });

    synthesizeSpeech.mockResolvedValueOnce(
      new Blob(["RIFF"], { type: "audio/wav" })
    );

    await speakWithGnani("Explain Fast A P I.", { language: "en-IN" });
    await speakWithGnani("Explain Fast A P I.", { language: "en-IN" });

    expect(synthesizeSpeech).toHaveBeenCalledTimes(1);
  });
});

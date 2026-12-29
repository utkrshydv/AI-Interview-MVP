const TARGET_SAMPLE_RATE = 16000;

const writeString = (view, offset, str) => {
  for (let i = 0; i < str.length; i += 1) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
};

const encodePcmToWav = (samples, sampleRate) => {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  writeString(view, 0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(view, 8, "WAVE");
  writeString(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, "data");
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i += 1) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: "audio/wav" });
};

/**
 * Convert a browser MediaRecorder blob (e.g. WebM/Ogg) into a 16 kHz mono WAV
 * blob so Gnani.ai STT always receives a supported audio container.
 */
export const convertBlobToWav = async (blob) => {
  if (!blob) {
    return null;
  }
  if (blob.type === "audio/wav" || blob.type === "audio/x-wav") {
    return blob;
  }

  const AudioContextCtor =
    typeof window !== "undefined" &&
    (window.AudioContext || window.webkitAudioContext);
  if (!AudioContextCtor) {
    return blob;
  }

  const context = new AudioContextCtor();
  try {
    const arrayBuffer = await blob.arrayBuffer();
    const decoded = await context.decodeAudioData(arrayBuffer);

    let channelData;
    let outputRate = decoded.sampleRate;

    const OfflineCtor =
      window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (OfflineCtor && decoded.sampleRate !== TARGET_SAMPLE_RATE) {
      const length = Math.max(
        1,
        Math.ceil(decoded.duration * TARGET_SAMPLE_RATE)
      );
      const offline = new OfflineCtor(1, length, TARGET_SAMPLE_RATE);
      const source = offline.createBufferSource();
      source.buffer = decoded;
      source.connect(offline.destination);
      source.start(0);
      const rendered = await offline.startRendering();
      channelData = rendered.getChannelData(0);
      outputRate = TARGET_SAMPLE_RATE;
    } else {
      channelData = decoded.getChannelData(0);
    }

    return encodePcmToWav(channelData, outputRate);
  } catch (error) {
    return blob;
  } finally {
    if (typeof context.close === "function") {
      context.close().catch(() => {});
    }
  }
};

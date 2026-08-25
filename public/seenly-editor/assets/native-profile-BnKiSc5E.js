import { j as getGpuTier, k as calculateOverallTier, l as getMemoryTier, m as getCpuTier } from './compression-CJ8sFvs0.js';
import './index-D54wqBQf.js';

const HW_ENCODERS = {
  h264: ["h264_videotoolbox", "h264_nvenc", "h264_qsv", "h264_amf", "h264_vaapi"],
  h265: ["hevc_videotoolbox", "hevc_nvenc", "hevc_qsv", "hevc_amf", "hevc_vaapi"],
  vp9: ["vp9_qsv", "vp9_vaapi"],
  av1: ["av1_nvenc", "av1_qsv", "av1_amf", "av1_vaapi"]
};
const SW_ENCODERS = {
  h264: ["libx264"],
  h265: ["libx265"],
  vp9: ["libvpx-vp9", "libvpx"],
  av1: ["libsvtav1", "libaom-av1"]
};
function encodersToSupport(encoders) {
  const codecSupport = (codec) => {
    const hardware = HW_ENCODERS[codec].some((e) => encoders.includes(e));
    const supported = hardware || SW_ENCODERS[codec].some((e) => encoders.includes(e));
    return { hardware, supported };
  };
  return {
    h264: codecSupport("h264"),
    h265: codecSupport("h265"),
    vp9: codecSupport("vp9"),
    av1: codecSupport("av1")
  };
}
function osLabel(platform) {
  if (platform === "darwin") return "macOS";
  if (platform === "win32") return "Windows";
  if (platform === "linux") return "Linux";
  return platform;
}
function buildProfileFromNativeSpecs(info, benchmark) {
  const cores = info.cpu.logicalCores;
  const gb = Math.round(info.memory.totalBytes / 1024 ** 3);
  const renderer = info.gpus[0] ?? "Unknown";
  const encoding = encodersToSupport(info.encoders);
  const cpu = { cores, tier: getCpuTier(cores) };
  const memory = { gb, tier: getMemoryTier(gb) };
  const gpu = {
    vendor: renderer.split(/\s+/)[0] || "Unknown",
    renderer,
    tier: getGpuTier(renderer),
    hasHardwareEncoding: encoding.h264.hardware || encoding.h265.hardware
  };
  return {
    cpu,
    memory,
    gpu,
    encoding,
    benchmark,
    platform: { os: osLabel(info.platform), browser: "Electron", isMobile: false },
    overallTier: calculateOverallTier(cpu, memory, gpu)
  };
}

export { buildProfileFromNativeSpecs };

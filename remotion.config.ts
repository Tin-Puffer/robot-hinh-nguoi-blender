import { Config } from "@remotion/cli/config";

// Needed for WebGL (3D scenes) in headless Chrome on macOS.
Config.setChromiumOpenGlRenderer("angle");

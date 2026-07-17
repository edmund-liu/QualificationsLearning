/**
 * Webcam vision — roadmap extension point.
 *
 * Planned flow (Jarvis-style "the avatar can see"):
 *   1. The kiosk/widget captures webcam frames client-side (getUserMedia) and
 *      runs lightweight on-device presence detection so the avatar can greet
 *      people as they approach.
 *   2. On demand ("what am I holding?"), a single frame is posted to
 *      POST /api/vision as a JPEG data URL.
 *   3. The VisionProvider forwards the frame to the configured multimodal
 *      model (both Claude and OpenAI accept base64 images on the same APIs
 *      already used in lib/ai) and returns a description that is merged into
 *      the conversation context.
 *
 * The vision.enabled flag already exists in AppConfig and the admin panel;
 * implement this interface and wire it into app/api/chat to light it up.
 */

export interface VisionFrame {
  /** JPEG or PNG as a base64 data URL captured from the webcam */
  dataUrl: string;
  capturedAt: number;
}

export interface VisionProvider {
  id: string;
  describe(frame: VisionFrame, question?: string): Promise<string>;
}

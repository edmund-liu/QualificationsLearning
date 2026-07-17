import ChatExperience from "@/components/ChatExperience";

/**
 * Fullscreen kiosk mode for dedicated physical screens: attract screen,
 * tap-to-wake, spoken greeting and a hands-free voice loop.
 * Embed on other sites with: <iframe src="https://your-host/kiosk" />
 */
export default function KioskPage() {
  return <ChatExperience kiosk />;
}

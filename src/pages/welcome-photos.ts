import phoneSmile from "../assets/welcome/phone-smile.webp";
import womanSmile from "../assets/welcome/woman-smile.webp";
import bloodPressure from "../assets/welcome/blood-pressure.webp";
import friends from "../assets/welcome/friends.webp";

/**
 * Photos behind the sign-up welcome screen and the sign-in side panel, in
 * slideshow order. Unsplash License; credits in src/assets/welcome/CREDITS.md.
 * `position` is the CSS object-position that keeps faces in frame when a
 * narrow or wide screen crops the 4:5 photo.
 */
export const WELCOME_PHOTOS: { src: string; position: string }[] = [
  { src: phoneSmile, position: "55% 30%" },
  { src: womanSmile, position: "50% 35%" },
  { src: bloodPressure, position: "62% 35%" },
  { src: friends, position: "50% 30%" },
];

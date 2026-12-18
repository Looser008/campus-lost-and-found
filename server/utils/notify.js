import Notification from "../models/Notification.js";

export async function notify(userId, text, link = "") {
  try {
    await Notification.create({ user: userId, text: text.slice(0, 240), link });
  } catch (err) {
    console.error("Could not create notification:", err.message);
  }
}

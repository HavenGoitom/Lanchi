import type { UserDoc } from "../models/User";

export function publicUser(user: UserDoc) {
  return {
    id: String(user._id),
    name: user.name,
    phone: user.phone,
    telegramLinked: Boolean(user.telegramChatId),
    isBlocked: user.isBlocked,
    invalidCount: user.invalidCount,
    evidenceSaveMode: user.evidenceSaveMode,
    sosDefaultMode: user.sosDefaultMode,
    autoSendPolice: user.autoSendPolice,
    autoSendTraffic: user.autoSendTraffic,
    autoSendContactIds: user.autoSendContactIds.map(String),
  };
}

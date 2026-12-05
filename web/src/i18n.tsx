import {
  createContext, useContext, useEffect, useMemo, useRef, useState,
  type PointerEvent as ReactPointerEvent, type ReactNode,
} from "react";
import { Globe } from "lucide-react";

export type Language = "amharic" | "english";

type Dict = Record<string, string>;

const en: Dict = {
  // Auth
  "auth.login": "Log in",
  "auth.register": "Create account",
  "auth.loginTitle": "Welcome back",
  "auth.registerTitle": "A safe place starts here",
  "auth.loginSubtitle": "Sign in to pick up where you left off.",
  "auth.registerSubtitle": "Create your private Lanchy Safe account.",
  "auth.name": "Your name",
  "auth.namePlaceholder": "How should we call you?",
  "auth.phone": "Phone number",
  "auth.phonePlaceholder": "09…",
  "auth.fayda": "Fayda FAN number",
  "auth.faydaPlaceholder": "Your Fayda FAN number",
  "auth.faydaHint": "Numbers only, up to 16 digits.",
  "auth.password": "Password",
  "auth.passwordPlaceholder": "At least 8 characters",
  "auth.loginSubmit": "Log in safely",
  "auth.registerSubmit": "Create my account",
  "auth.busy": "One moment…",
  "auth.help": "We only save your login token in this browser.",
  "auth.storyEyebrow": "A gentler kind of support",
  "auth.storyTitle": "You deserve to feel safe.",
  "auth.storyBody": "Find a little support, connect with people you trust, and keep helpful tools close by.",
  "auth.privacy": "Your information stays private",
  "auth.foot": "You are in control. You can leave this page at any time.",
  "auth.invalidSubmit": "Please complete the highlighted requirements above.",
  "auth.emptyCredentials": "Enter your phone number and password.",
  // Password rules
  "pw.length": "At least 8 characters",
  "pw.upper": "One uppercase letter (A-Z)",
  "pw.lower": "One lowercase letter (a-z)",
  "pw.number": "One number (0-9)",
  "pw.special": "One special character (@ # $ ! % &)",
  // Quick exit
  "quickExit": "Quick exit",
  // Shell / nav
  "nav.home": "Home",
  "nav.contacts": "Trusted people",
  "nav.mekta": "Talk to Mekta",
  "nav.learn": "Learn & reflect",
  "nav.tools": "More tools",
  "shell.online": "Here for you",
  "shell.yourSpace": "YOUR SPACE",
  "shell.supportTitle": "Need a moment?",
  "shell.supportBody": "Take a breath. You are not alone.",
  "shell.talkMekta": "Talk with Mekta",
  "shell.myAccount": "My account",
  "shell.logout": "Log out",
  // Home
  "home.today": "YOUR SPACE · {date}",
  "home.hello": "Hi, {name}",
  "home.subtitle": "Take things one step at a time. We’re here with you.",
  "home.sosLabel": "SAFETY, WHEN YOU NEED IT",
  "home.sosTitle": "Need help right now?",
  "home.sosBody": "Share your location with your trusted people and nearby support services.",
  "home.sendSos": "Send SOS",
  "home.sendingSos": "Sending your SOS…",
  "home.locationOnlyShared": "Your location is only shared when you choose SOS.",
  "home.sectionEyebrow": "A FEW THINGS FOR YOU",
  "home.sectionTitle": "Start where you are",
  "home.seeAllTools": "See all tools",
  "home.mektaTag": "HERE TO LISTEN",
  "home.mektaTitle": "Talk with Mekta",
  "home.mektaBody": "A gentle, private space to share what’s on your mind.",
  "home.learnTag": "AT YOUR PACE",
  "home.learnTitle": "Learn & reflect",
  "home.learnBody": "Explore healthy relationships and common warning signs.",
  "home.peopleTag": "UP TO 5 PEOPLE",
  "home.peopleTitle": "Your trusted people",
  "home.peopleEmpty": "Choose people who make you feel safe.",
  "home.peopleSingular": "person in your circle",
  "home.peoplePlural": "people in your circle",
  "home.activity": "YOUR ACTIVITY",
  "home.recentTitle": "Recent SOS history",
  "home.viewHistory": "View history",
  "home.noSosYet": "No SOS activity yet. That's okay.",
  "home.noSosSub": "Your safety tools are here whenever you need them.",
  "home.callTrusted": "Call a trusted person",
  "home.sosConfirmTitle": "Send a safety alert?",
  "home.sosConfirmBody": "Your current location will be shared with your linked trusted people and nearby support services. You can choose to cancel.",
  "home.notNow": "Not now",
  "home.sosReceived": "Your SOS request was received.",
  "home.sosSent": "{sent} of {attempted} notifications sent.",
  "home.sosPolice": "Police contact: {phone}.",
  "home.needImmediate": "If you need immediate help, call a trusted person directly below or use your phone's emergency calling option.",
  "home.noLocation": "We couldn't get your location, so the SOS was not sent. Try again with location access, or call a trusted person below.",
  "home.locationUnavailable": "Location is unavailable in this browser. You can still call one of your trusted people below.",
  "home.linkTelegramFirst": "Link Telegram before sending an SOS. Use the Telegram link in your account to finish setup.",
  // History
  "history.safetyAlert": "Safety alert",
  // Contacts
  "contacts.eyebrow": "YOUR CIRCLE",
  "contacts.title": "Trusted people",
  "contacts.description": "Choose up to five people you trust. They'll be contacted if you send an SOS.",
  "contacts.circleTitle": "Your circle",
  "contacts.ofFive": "{count} of 5 people",
  "contacts.phoneNotAdded": "Phone not added",
  "contacts.linked": "Linked",
  "contacts.notLinked": "Not linked",
  "contacts.invite": "Invite on Telegram",
  "contacts.remove": "Remove",
  "contacts.emptyTitle": "Your circle starts with trust.",
  "contacts.emptyBody": "Add someone you feel safe with.",
  "contacts.addTitle": "Add someone",
  "contacts.addBody": "They can receive alerts through Telegram.",
  "contacts.theirName": "Their name",
  "contacts.namePlaceholder": "Name",
  "contacts.phoneOptional": "Phone number (optional)",
  "contacts.adding": "Adding…",
  "contacts.addSubmit": "Add to my circle",
  "contacts.savedNotice": "Contact saved. Share their Telegram invitation so they can receive alerts.",
  "contacts.inviteCopied": "Telegram invite copied. Send it to your trusted person.",
  "contacts.removeConfirm": "Remove {name} from your trusted people?",
  "contacts.footnote": "You can remove a contact any time.",
  // Telegram
  "telegram.eyebrow": "ONE MORE STEP",
  "telegram.title": "Connect Telegram",
  "telegram.description": "Your trusted people can receive your safety alerts when your Telegram account is linked.",
  "telegram.connectedTitle": "Telegram is connected",
  "telegram.connectedBody": "Your Telegram account is ready for safety alerts.",
  "telegram.linkTitle": "Link your Telegram",
  "telegram.linkBody": "Open the secure link below in Telegram to finish connecting your account.",
  "telegram.open": "Open Telegram",
  "telegram.copy": "Copy link",
  "telegram.copied": "Link copied",
  "telegram.creating": "Creating your secure link…",
  "telegram.note": "This link is single-use and expires after 24 hours.",
  // Chat (Mekta)
  "chat.eyebrow": "A PRIVATE MOMENT",
  "chat.title": "Talk with Mekta",
  "chat.subtitle": "A gentle space to untangle what’s on your mind.",
  "chat.greetingEn": "Hi, I’m Mekta. I’m here with you, and you can talk at your own pace.",
  "chat.greetingAm": "ሰላም፣ እኔ መክታ ነኝ። እዚህ ነኝ፣ እና በራስዎ ፍጥነት ማውራት ይችላሉ።",
  "chat.companionLabel": "MEKTA · YOUR SUPPORT COMPANION",
  "chat.startLabel": "You can start with…",
  "chat.suggestion1": "I’ve had a hard day",
  "chat.suggestion2": "I want to talk about a relationship",
  "chat.suggestion3": "I’m not sure what to do",
  "chat.suggestion1Am": "ዛሬ ከባድ ነው",
  "chat.suggestion2Am": "ስለ ግንኙነቴ ማውራት እፈልጋለሁ",
  "chat.suggestion3Am": "ምን ማድረግ እችላለሁ?",
  "chat.placeholderEn": "Write whatever feels okay…",
  "chat.placeholderAm": "እዚህ በደህና ይጻፉ…",
  "chat.sendAria": "Send message",
  "chat.composeTitle": "Conversation tips",
  "chat.footnote": "Mekta is not a therapist. If you’re in immediate danger, use SOS.",
  "chat.unavailable": "Support chat is unavailable right now.",
  // Learn
  "learn.eyebrow": "LEARN & REFLECT",
  "learn.title": "Learn & reflect",
  "learn.description": "Take a moment to explore healthy relationships and common warning signs.",
  "learn.risk": "Risk awareness",
  "learn.myths": "Myths & facts",
  "learn.next": "Next question",
  "learn.previous": "Previous question",
  "learn.submit": "Submit",
  "learn.true": "True",
  "learn.false": "False",
  "learn.skip": "Skip",
  "learn.finish": "Finish",
  "learn.restart": "Start again",
  "learn.done": "Well done for taking time to reflect.",
  "learn.preparing": "Preparing a thoughtful set of questions…",
  "learn.score": "Your quiz score: {score} / {total}",
  "learn.back": "Back",
  "learn.takeYourTime": "Take your time. There's no wrong pace.",
  "learn.canSkip": "You can skip any question.",
  "learn.reflect": "REFLECT",
  "learn.noQuestions": "No questions are available right now.",
  "learn.disclaimer": "This is a reflection tool, not a diagnosis. You decide what feels useful.",
  "learn.yes": "Yes",
  "learn.notSure": "I'm not sure",
  "auth.continueTelegram": "Continue linking Telegram",
  // Tools
  "tools.eyebrow": "MORE SUPPORT",
  "tools.title": "Your tools",
  "tools.description": "Private, practical ways to keep support close.",
  "tools.evidence": "My evidence",
  "tools.evidenceText": "Save images and recordings to your private space.",
  "tools.professionals": "Find a professional",
  "tools.professionalsText": "Explore mental health support in Addis Ababa.",
  "tools.drivers": "Driver reports",
  "tools.driversText": "Share or search a safety report about a ride.",
  "tools.settings": "Sharing settings",
  "tools.settingsText": "Choose what gets shared and with whom.",
  "tools.immediateTitle": "Need immediate help?",
  "tools.immediateBody": "Use SOS to share your location with your trusted people.",
  "tools.goSafety": "Go to safety tools",
  // Evidence
  "evidence.eyebrow": "PRIVATE TOOLS",
  "evidence.title": "My evidence",
  "evidence.description": "Keep important images and recordings in your own private media space.",
  "evidence.addTitle": "Add a file",
  "evidence.addBody": "Only you can view your saved evidence.",
  "evidence.image": "Image",
  "evidence.recording": "Recording",
  "evidence.chooseImage": "Choose an image file",
  "evidence.chooseAudio": "Choose an audio file",
  "evidence.imageTypes": "JPEG, PNG or WebP",
  "evidence.audioTypes": "Audio recordings",
  "evidence.saving": "Saving…",
  "evidence.save": "Save privately",
  "evidence.saved": "{kind} saved to your private evidence.",
  "evidence.uploadNote": "Uploads use private, authenticated storage.",
  "evidence.sharingTitle": "Sharing preferences",
  "evidence.sharingBody": "You're always in control.",
  "evidence.autoShare": "Save & share automatically",
  "evidence.autoShareSub": "Also send to the people selected below.",
  "evidence.police": "Share with police",
  "evidence.policeSub": "Only when location is included.",
  "evidence.traffic": "Share with traffic police",
  "evidence.trafficSub": "Uses the same test safety rules.",
  "evidence.trusted": "Trusted people",
  "evidence.loading": "Loading your settings…",
  "evidence.savedEyebrow": "YOUR PRIVATE SPACE",
  "evidence.savedTitle": "Saved files",
  "evidence.files": "{count} FILES",
  "evidence.audioRecording": "Audio recording",
  "evidence.viewAria": "View secure file",
  "evidence.deleteAria": "Delete evidence",
  "evidence.noFiles": "No files saved yet.",
  "evidence.noFilesSub": "Your evidence stays private to your account.",
  "evidence.deleteConfirm": "Delete this saved evidence?",
  // Professionals
  "prof.eyebrow": "SUPPORT IN ADDIS ABABA",
  "prof.title": "Find a professional",
  "prof.description": "Search for psychologists and psychiatrists. Check details with the provider before visiting.",
  "prof.searchPlaceholder": "Search a neighborhood, like Bole",
  "prof.searching": "Searching…",
  "prof.search": "Search",
  "prof.sourceNote": "Results are AI-assisted and based on public information. Always verify current details with the provider.",
  "prof.viewSource": "View source",
  "prof.emptyTitle": "A little help is a good place to start.",
  "prof.emptyBody": "Search by neighborhood to find public listings.",
  "prof.looking": "Looking for support…",
  "prof.lookingBody": "This can take a moment.",
  "prof.call": "Call",
  // Driver reports
  "drivers.eyebrow": "COMMUNITY SAFETY",
  "drivers.title": "Ride safety reports",
  "drivers.description": "Review approved reports by plate, or share a concern. Please keep reports factual.",
  "drivers.searchTitle": "Search by plate",
  "drivers.searchBody": "Only approved reports are shown.",
  "drivers.plate": "Plate number",
  "drivers.platePlaceholder": "AA-12345",
  "drivers.searchResults": "Search results will appear here.",
  "drivers.searchingReports": "Searching reports…",
  "drivers.shareTitle": "Share a report",
  "drivers.shareBody": "Reports may be reviewed before publishing.",
  "drivers.platform": "Platform",
  "drivers.driverName": "Driver name",
  "drivers.driverPlaceholder": "Name, if known",
  "drivers.whatHappened": "What happened?",
  "drivers.whatPlaceholder": "Share only what you know to be true.",
  "drivers.submit": "Submit for review",
  "drivers.submitted": "Report submitted. Its status is {status}.",
  // Account
  "account.eyebrow": "YOUR ACCOUNT",
  "account.title": "Your account",
  "account.description": "Your information and sharing choices stay in your hands.",
  "account.telegram": "Telegram",
  "account.connected": "Connected",
  "account.notConnected": "Not connected",
  "account.status": "Account status",
  "account.active": "Active",
  "account.limited": "Limited",
  "account.telegramConnection": "Telegram connection",
  "account.connectTelegram": "Connect Telegram",
  "account.signOutAll": "Sign out of all devices",
  "account.sharingTitle": "Sharing preferences",
  "account.sharingBody": "Evidence sharing is optional and can be changed anytime.",
  "account.autoEvidence": "Save & share evidence automatically",
  "account.autoEvidenceSub": "Files are also sent to selected recipients.",
  "account.police": "Police",
  "account.policeSub": "Share evidence when location is included.",
  "account.traffic": "Traffic police",
  "account.trafficSub": "Shares with test-mode protections.",
  "account.trusted": "Trusted people",
  "account.addTrustedFirst": "Add trusted people first to select them here.",
  "account.loading": "Loading your preferences…",
  "account.saved": "Your sharing preferences are saved.",
  // History page
  "history.eyebrow": "YOUR ACTIVITY",
  "history.title": "SOS history",
  "history.description": "A private record of the safety alerts sent from your account.",
  "history.emptyTitle": "No SOS activity yet.",
  "history.emptyBody": "This record is private to your account.",
  // Blocked
  "blocked.eyebrow": "ACCOUNT REVIEW",
  "blocked.title": "Your account is temporarily limited",
  "blocked.body": "You can still check your account status and request a review. A person on the support team will review your message.",
  "blocked.account": "Account",
  "blocked.invalidCount": "Invalid report count",
  "blocked.sent": "Your review request was sent. You can sign out or return later to check for updates.",
  "blocked.question": "What would you like the team to know?",
  "blocked.questionPlaceholder": "Please explain why you are requesting a review.",
  "blocked.sending": "Sending request…",
  "blocked.request": "Request a review",
  "blocked.signOut": "Sign out",
  // Loading
  "loading": "Getting your space ready…",
  // Language switcher
  "lang.english": "English",
  "lang.amharic": "አማርኛ",
  "lang.label": "Language",
  // Admin
  "admin.login": "Admin login",
  "admin.email": "Email",
  "admin.password": "Password",
  "admin.submit": "Log in",
  "admin.loggingIn": "Logging in…",
  "admin.brand": "Lanchy Safe admin",
  "admin.brandSub": "Manage the platform, review reports, and update settings.",
  "admin.overview": "Overview",
  "admin.people": "People",
  "admin.sosReviews": "SOS & reviews",
  "admin.appSettings": "App settings",
  "admin.researchPapers": "Research papers",
  "admin.driverReports": "Driver reports",
  "admin.questionnaires": "Questionnaires",
  "admin.telegramGroups": "Telegram groups",
  "admin.save": "Save",
  "admin.saving": "Saving…",
  "admin.addPaper": "Add research",
  "admin.paperTitle": "Paper title",
  "admin.paperTitlePlaceholder": "Research title",
  "admin.paperTextLabel": "Paste research text",
  "admin.paperTextPlaceholder": "Paste text here, or choose a PDF below.",
  "admin.paperPdf": "Or choose PDF",
  "admin.uploadResearch": "Upload research",
  "admin.researchLibrary": "Research library",
  "admin.deletePaper": "Delete paper",
  "admin.rebuild": "Rebuild",
  "admin.riskQ": "Rebuild risk questionnaire",
  "admin.mythsQ": "Rebuild myths quiz",
  "admin.linkGroup": "Link a Telegram group",
  "admin.linkGroupBody": "Add the bot to a group and use /register, then map the chat to a phone number here.",
  "admin.phone": "Phone number",
  "admin.chatId": "Telegram group chat ID",
  "admin.chatIdPlaceholder": "-100…",
  "admin.linkGroupBtn": "Link group",
  "admin.changePassword": "Change admin password",
  "admin.currentPassword": "Current password",
  "admin.newPassword": "New password",
  "admin.updatePassword": "Update password",
  "admin.logout": "Log out",
  "admin.rebuildQuestionnaires": "Rebuild questionnaires",
  "admin.rebuildBody": "Regenerate from the currently uploaded research and configured question count.",
  "admin.driversTitle": "Driver reports",
  "admin.driversBody": "Review reports before publishing them in the user app.",
  "admin.plate": "Plate",
  "admin.driver": "Driver",
  "admin.status": "Status",
  "admin.description": "Description",
  "admin.pending": "Pending",
  "admin.approved": "Approved",
  "admin.rejected": "Rejected",
};

const am: Dict = {
  "auth.login": "ግባ",
  "auth.register": "መለያ ፍጠር",
  "auth.loginTitle": "እንኳን ደህና መጡ",
  "auth.registerTitle": "ደህንነት ቦታ እዚህ ይጀምራል",
  "auth.loginSubtitle": "የቆሩበትን ቦታ ለመቀጠል ይግቡ።",
  "auth.registerSubtitle": "የግል የላንቺ ሴፍ መለያዎን ይፍጠሩ።",
  "auth.name": "ስምዎ",
  "auth.namePlaceholder": "እንዴት እንድናጠራዎት ይፈልጋሉ?",
  "auth.phone": "ስልክ ቁጥር",
  "auth.phonePlaceholder": "09…",
  "auth.fayda": "የፋይዳ ፋን ቁጥር",
  "auth.faydaPlaceholder": "የፋይዳ ፋን ቁጥርዎ",
  "auth.faydaHint": "ቁጥር ብቻ፣ እስከ 16 አሃዝ።",
  "auth.password": "የይለፍ ቃል",
  "auth.passwordPlaceholder": "ቢያንስ 8 ቁምፊዎች",
  "auth.loginSubmit": "በደህንነት ይግቡ",
  "auth.registerSubmit": "መለያዬን ፍጠር",
  "auth.busy": "አንድ ጊዜ…",
  "auth.help": "የመግቢያ ቃልዎን በዚህ ባውሰር ብቻ እንጠራዳለን።",
  "auth.storyEyebrow": "ተለዩ ድጋፍ",
  "auth.storyTitle": "ደህንነት መሰጠት ይገባዎታል።",
  "auth.storyBody": "ትንሽ ድጋፍ ይፈልጉ፣ የሚታመኑ ሰዎችን ያገናኙ፣ እና ጠቃሚ መሳሪያዎችን አብረዎት ይይዙ።",
  "auth.privacy": "መረጃዎ የግል ይቆያል",
  "auth.foot": "መቆጣጠርዎን ነዎት። በማንኛውም ጊዜ ይህን ገጽ ሊተዉ ይችላሉ።",
  "auth.invalidSubmit": "ከላይ የተመለከቱትን መስፈርቶች ይፈጽሙ።",
  "auth.emptyCredentials": "ስልክ ቁጥርዎን እና የይለፍ ቃልዎን ያስገቡ።",
  "pw.length": "ቢያንስ 8 ቁምፊዎች",
  "pw.upper": "አንድ ትልቅ ፊደል (A-Z)",
  "pw.lower": "አንድ ትንሽ ፊደል (a-z)",
  "pw.number": "አንድ ቁጥር (0-9)",
  "pw.special": "አንድ ልዩ ቁምፊ (@ # $ ! % &)",
  "quickExit": "ፈጣን ውጣ",
  "nav.home": "መነሻ",
  "nav.contacts": "የታመኑ ሰዎች",
  "nav.mekta": "ከመክታ ጋር ይናገሩ",
  "nav.learn": "ይማሩ እና ይያዙ",
  "nav.tools": "ተጨማሪ መሳሪያዎች",
  "shell.online": "ለእርስዎ እዚህ ነን",
  "shell.yourSpace": "የእርስዎ ቦታ",
  "shell.supportTitle": "ጊዜ ለማዳበር ይፈልጋሉ?",
  "shell.supportBody": "አንድ እንፈሱ። ብቻዎ አይደሉም።",
  "shell.talkMekta": "ከመክታ ጋር ይናገሩ",
  "shell.myAccount": "መለያዬ",
  "shell.logout": "ውጣ",
  "home.today": "የእርስዎ ቦታ · {date}",
  "home.hello": "ሰላም፣ {name}",
  "home.subtitle": "ነገሮችን በአንድ ደረጃ ይውሰዱ። እኛ ከእርስዎ ጋር እንደሆንን።",
  "home.sosLabel": "ደህንነት፣ ሲያስፈልግዎት",
  "home.sosTitle": "አሁን እርዳታ ይፈልጋሉ?",
  "home.sosBody": "አቀባዊዎን ከታመኑ ሰዎች እና ከአቅራቢ ድጋፍ አገልግሎቶች ጋር ያጋሩ።",
  "home.sendSos": "SOS ላክ",
  "home.sendingSos": "SOS እየተላከ ነው…",
  "home.locationOnlyShared": "አቀባዊዎት SOS ሲመርጡ ብቻ ይጋራል።",
  "home.sectionEyebrow": "ለእርስዎ ጥቂት ነገሮች",
  "home.sectionTitle": "በትክክለኛ ቦታ ይጀምሩ",
  "home.seeAllTools": "ሁሉንም መሳሪያዎች ይመልከቱ",
  "home.mektaTag": "ለማዳመጥ እዚህ",
  "home.mektaTitle": "ከመክታ ጋር ይናገሩ",
  "home.mektaBody": "በልዎ የሚሆን ቦታ የሚያስብበትን ያጋሩ።",
  "home.learnTag": "በፍጥነትዎ",
  "home.learnTitle": "ይማሩ እና ይያዙ",
  "home.learnBody": "ጤናማ ግንኙነቶችን እና የተለመዱ ማስጠንቀቅ ምልክቶችን ይመልከቱ።",
  "home.peopleTag": "እስከ 5 ሰዎች",
  "home.peopleTitle": "የታመኑዎ ሰዎች",
  "home.peopleEmpty": "ደህንነት የሚሰማባቸው ሰዎችን ይምረጡ።",
  "home.peopleSingular": "ሰው በክብዎ",
  "home.peoplePlural": "ሰዎች በክብዎ",
  "home.activity": "የእርስዎ እንቅስቃሴ",
  "home.recentTitle": "የቅርብ ጊዜ SOS ታሪክ",
  "home.viewHistory": "ታሪክ ይመልከቱ",
  "home.noSosYet": "እስካሁን ምንም SOS አልተደረገም። ይህ እርሴት ነው።",
  "home.noSosSub": "ደህንነት መሳሪያዎችዎ ሲያስፈልጉዎት እዚህ ናቸው።",
  "home.callTrusted": "የታመነ ሰውን ይደውሉ",
  "home.sosConfirmTitle": "ደህንነት ማወቂያ ላክ?",
  "home.sosConfirmBody": "የአሁኑ አቀባዊዎ ከተገናኙ የታመኑ ሰዎች እና ከአቅራቢ ድጋፍ አገልግሎቶች ጋር ይጋራል። መሰረዝ መረጭ ይችላሉ።",
  "home.notNow": "አሁን አይደለም",
  "home.sosReceived": "SOS ጥያቄዎ ተቀባይነት አግኝቷል።",
  "home.sosSent": "የተላኩ: {sent} ከ {attempted} ማሳወቂያዎች።",
  "home.sosPolice": "የፖሊስ ቁጥር: {phone}።",
  "home.needImmediate": "ወዲሁ ልክ እርዳታ ካለብዎት፣ ከታች ካሉ የታመኑ ሰዎች በቀጥታ ይደውሉ ወይም የስልክዎን የአደጋ ጥሪ አማራጭ ይጠቀሙ።",
  "home.noLocation": "አቀባዊዎን ማግኘት አልቻልንም፣ ስለዚህ SOS አልተላከም። አቀባዊ መዳረሻ ካለዎት እንደገና ይሞክሩ ወይም ከታች የታመነ ሰው ይደውሉ።",
  "home.locationUnavailable": "አቀባዊ በዚህ ባውሰር ላይ አይገኝም። ከታች ከታመኑዎ ሰዎች አንዱን ይደውሉ።",
  "home.linkTelegramFirst": "SOS ከመላክ በፊት ቴሌግራም ይገናኙ። ማጠናቀቅን ለማጠናቀቅ በመለያዎ ውስጥ ያለውን ቴሌግራም አገናኝ ይጠቀሙ።",
  "history.safetyAlert": "ደህንነት ማወቂያ",
  "contacts.eyebrow": "የእርስዎ ክብ",
  "contacts.title": "የታመኑ ሰዎች",
  "contacts.description": "እስከ አምስት የሚታመኑ ሰዎችን ይምረጡ። SOS ሲልኩ ይገናኙታል።",
  "contacts.circleTitle": "ክብዎ",
  "contacts.ofFive": "{count} ከ5 ሰዎች",
  "contacts.phoneNotAdded": "ስልክ አልተጨመረም",
  "contacts.linked": "ተገናኝቷል",
  "contacts.notLinked": "አልተገናኘም",
  "contacts.invite": "በቴሌግራም ግብዣ ላክ",
  "contacts.remove": "አጥፋ",
  "contacts.emptyTitle": "ክብዎ በእምነት ይጀምራል።",
  "contacts.emptyBody": "ደህንነት የሚሰማዎት ሰው ጨምር።",
  "contacts.addTitle": "ሰው ጨምር",
  "contacts.addBody": "በቴሌግራም ማሳወቂያ ሊቀበሉ ይችላሉ።",
  "contacts.theirName": "ስማቸው",
  "contacts.namePlaceholder": "ስም",
  "contacts.phoneOptional": "ስልክ ቁጥር (አማራጭ)",
  "contacts.adding": "እየተጨመረ ነው…",
  "contacts.addSubmit": "ወደ ክቤ ጨምር",
  "contacts.savedNotice": "አውራጅ ተቀምጧል። እነሱ ማሳወቂያ የሚቀበሉበት የቴሌግራም ግብዣዎታቸውን ያጋሩ።",
  "contacts.inviteCopied": "የቴሌግራም ግብዣ ተቀድቷል። ለታመኑዎ ሰው ይላኩት።",
  "contacts.removeConfirm": "{name} ከታመኑዎ ሰዎች ያስወግዱ?",
  "contacts.footnote": "አውራጅን በማንኛውም ጊዜ ሊያስወግዱ ይችላሉ።",
  "telegram.eyebrow": "አንድ ተጨማሪ ደረጃ",
  "telegram.title": "ቴሌግራም ይገናኙ",
  "telegram.description": "የቴሌግራም መለያዎ ሲገናኝ የታመኑዎ ሰዎች የደህንነት ማሳወቂያዎት ይቀበላሉ።",
  "telegram.connectedTitle": "ቴሌግራም ተገናኝቷል",
  "telegram.connectedBody": "የቴሌግራም መለያዎ ለደህንነት ማሳወቂያ ዝግጁ ነው።",
  "telegram.linkTitle": "ቴሌግራምዎን ይገናኙ",
  "telegram.linkBody": "መለያዎን ለማጠናቀቅ ከታች ያለውን ደህንነቱ የተጠበቀ አገናኝ በቴሌግራም ይክፈቱ።",
  "telegram.open": "ቴሌግራም ክፈት",
  "telegram.copy": "አገናኝ ቅዳ",
  "telegram.copied": "አገናኝ ተቀድቷል",
  "telegram.creating": "ደህንነቱ የተጠበቀ አገናኝ እየተፈጠረ ነው…",
  "telegram.note": "ይህ አገናኝ አንድ ጊዜ ብቻ ነው እና ከ24 ሰዓት በኋላ ይጠፋል።",
  "chat.eyebrow": "የግል ጊዜ",
  "chat.title": "ከመክታ ጋር ይናገሩ",
  "chat.subtitle": "በልዎ የሚሆን ቦታ የሚያስብበትን ያውጡ።",
  "chat.greetingEn": "Hi, I’m Mekta. I’m here with you, and you can talk at your own pace.",
  "chat.greetingAm": "ሰላም፣ እኔ መክታ ነኝ። እዚህ ነኝ፣ እና በራስዎ ፍጥነት ማውራት ይችላሉ።",
  "chat.companionLabel": "መክታ · የእርስዎ ድጋፍ ባልደረባ",
  "chat.startLabel": "ከነገ ይጀምሩ…",
  "chat.suggestion1": "I’ve had a hard day",
  "chat.suggestion2": "I want to talk about a relationship",
  "chat.suggestion3": "I’m not sure what to do",
  "chat.suggestion1Am": "ዛሬ ከባድ ነው",
  "chat.suggestion2Am": "ስለ ግንኙነቴ ማውራት እፈልጋለሁ",
  "chat.suggestion3Am": "ምን ማድረግ እችላለሁ?",
  "chat.placeholderEn": "Write whatever feels okay…",
  "chat.placeholderAm": "እዚህ በደህና ይጻፉ…",
  "chat.sendAria": "መልእክት ላክ",
  "chat.composeTitle": "የውይይት ጠቃሚ ምክሮች",
  "chat.footnote": "መክታ ሕክምና ባለሙያ አይደለም። አደጋ ውስጥ ካለዎት SOS ይጠቀሙ።",
  "chat.unavailable": "የድጋፍ ውይይት አሁን አይገኝም።",
  "learn.eyebrow": "ይማሩ እና ይያዙ",
  "learn.title": "ይማሩ እና ይያዙ",
  "learn.description": "ጤናማ ግንኙነቶችን እና የተለመዱ ማስጠንቀቅ ምልክቶችን ለመመልከት ጊዜ ይውሰዱ።",
  "learn.risk": "የአደጋ ብልህነት",
  "learn.myths": "አሳዳጊዎች እና እውነቶች",
  "learn.next": "ቀጣይ ጥያቄ",
  "learn.previous": "የቀዳሚ ጥያቄ",
  "learn.submit": "አስገባ",
  "learn.true": "እውነት",
  "learn.false": "ሐሰት",
  "learn.skip": "ዝለል",
  "learn.finish": "ጨርስ",
  "learn.restart": "እንደገና ጀምር",
  "learn.done": "ጥሩ ሥራ። ጊዜ ወስደው አሰቡበት።",
  "learn.preparing": "በግምገማ የተዘጋጀ የጥያቄ ስብስብ እየተዘጋጀ ነው…",
  "learn.score": "የፈተናዎ ውጤት፡ {score} / {total}",
  "learn.back": "ተመለስ",
  "learn.takeYourTime": "ጊዜዎን ይውሰዱ። የተሳሳተ ፍጥነት የለም።",
  "learn.canSkip": "ማንኛውንም ጥያቄ መዝለል ይችላሉ።",
  "learn.reflect": "ያስቡ",
  "learn.noQuestions": "አሁን ምንም ጥያቄ የለም።",
  "learn.disclaimer": "ይህ የማሰብ መሳሪያ ነው፣ ሕመም ማወቅ አይደለም። የተጠቃሚው ነው የሚመረጥበት።",
  "learn.yes": "አዎ",
  "learn.notSure": "እርግጠኛ አይደለሁም",
  "auth.continueTelegram": "ቴሌግራም መገናኘትን ይቀጥሉ",
  "tools.eyebrow": "ተጨማሪ ድጋፍ",
  "tools.title": "መሳሪያዎችዎ",
  "tools.description": "ድጋፍን አቅራቢነት ለመቆየት የግልና ተግባራዊ መንገዶች።",
  "tools.evidence": "የእኔ ማስረጃ",
  "tools.evidenceText": "ምስሎችን እና ድምፅ ቀረጻዎችን ወደ ባህሪዎ ቦታ ይቀመጡ።",
  "tools.professionals": "ባለሙያ ይፈልጉ",
  "tools.professionalsText": "በአዲስ አበባ የአእምሮ ጤና ድጋፍ ይመልከቱ።",
  "tools.drivers": "የነጂያ ሪፖርቶች",
  "tools.driversText": "ስለ ጉዞ ደህንነት ሪፖርት ያጋሩ ወይም ይፈልጉ።",
  "tools.settings": "የማጋራ ምርጫዎች",
  "tools.settingsText": "ምን እና ለማን ይጋራል ይምረጡ።",
  "tools.immediateTitle": "ወዲሁ ልክ እርዳታ ይፈልጋሉ?",
  "tools.immediateBody": "አቀባዊዎን ከታመኑዎ ሰዎች ጋር ለማጋራት SOS ይጠቀሙ።",
  "tools.goSafety": "ወደ ደህንነት መሳሪያዎች ይሂዱ",
  "evidence.eyebrow": "የግል መሳሪያዎች",
  "evidence.title": "የእኔ ማስረጃ",
  "evidence.description": "አስፈላጊ ምስሎችን እና ድምፅ ቀረጻዎችን በራስዎ የግል ሚዲያ ቦታ ይቀመጡ።",
  "evidence.addTitle": "ፋይል ጨምር",
  "evidence.addBody": "የተቀመጡ ማስረጃዎችዎን ራስዎ ብቻ ይመልከቱ።",
  "evidence.image": "ምስል",
  "evidence.recording": "ድምፅ ቀረጻ",
  "evidence.chooseImage": "የምስል ፋይል ይምረጡ",
  "evidence.chooseAudio": "የድምፅ ፋይል ይምረጡ",
  "evidence.imageTypes": "JPEG፣ PNG ወይም WebP",
  "evidence.audioTypes": "ድምፅ ቀረጻዎች",
  "evidence.saving": "እየተቀመጠ ነው…",
  "evidence.save": "በግልነት ይቀመጡ",
  "evidence.saved": "{kind} ወደ ባህሪዎ ማስረጃ ተቀምጧል።",
  "evidence.uploadNote": "ማውረጃዎች በግልና በማረጋገጫ የተጠበቀ ማከማቻ ይጠቀማሉ።",
  "evidence.sharingTitle": "የማጋራ ምርጫዎች",
  "evidence.sharingBody": "ሁልጊዜ ቁጥጥርዎን ነዎት።",
  "evidence.autoShare": "በራስ-ሰር ይቀመጡ እና ይጋሩ",
  "evidence.autoShareSub": "ከታች የተመረጡ ሰዎች ይላካሉ።",
  "evidence.police": "ለፖሊስ ይጋሩ",
  "evidence.policeSub": "አቀባዊ ሲካተት ብቻ።",
  "evidence.traffic": "ለትራፊክ ፖሊስ ይጋሩ",
  "evidence.trafficSub": "ተመሳሪ የሙከራ ደህንነት ደንቦችን ይጠቀማል።",
  "evidence.trusted": "የታመኑ ሰዎች",
  "evidence.loading": "ምርጫዎችዎ እየተጫኑ ነው…",
  "evidence.savedEyebrow": "የእርስዎ የግል ቦታ",
  "evidence.savedTitle": "የተቀመጡ ፋይሎች",
  "evidence.files": "{count} ፋይሎች",
  "evidence.audioRecording": "ድምፅ ቀረጻ",
  "evidence.viewAria": "ደህንነቱ የተጠበቀ ፋይል ይመልከቱ",
  "evidence.deleteAria": "ማስረጃውን ሰርዝ",
  "evidence.noFiles": "እስካሁን ምንም ፋይል አልተቀመጠም።",
  "evidence.noFilesSub": "ማስረጃዎ ብቻዎ በመለያዎ ይቆያል።",
  "evidence.deleteConfirm": "ይህን የተቀመጠ ማስረጃ ይሰርዙ?",
  "prof.eyebrow": "ድጋፍ በአዲስ አበባ",
  "prof.title": "ባለሙያ ይፈልጉ",
  "prof.description": "ሥነ ልቦና ባለሙያዎችን እና ሥነ ልቦና ሐኪሞችን ይፈልጉ። ከመጎብኘት በፊት ዝርዝሮችን ከአቅራቢው አረጋግጡ።",
  "prof.searchPlaceholder": "ክፍለ ከተማ ይፈልጉ፣ ለምሳሌ ቦሌ",
  "prof.searching": "እየተፈለገ ነው…",
  "prof.search": "ፈልግ",
  "prof.sourceNote": "ውጤቶች በAI የተደገፉ ናቸው እና በህዝብ መረጃ የተመሠረቱ ናቸው። የአሁኑ ዝርዝሮችን ከአቅራቢው ሁልጊዜ አረጋግጡ።",
  "prof.viewSource": "ምንጭ ይመልከቱ",
  "prof.emptyTitle": "ትንሽ እርዳታ ጥሩ መጀመሪያ ነው።",
  "prof.emptyBody": "የህዝብ ዝርዝሮችን ለማግኘት በክፍለ ከተማ ይፈልጉ።",
  "prof.looking": "ድጋፍ እየተፈለገ ነው…",
  "prof.lookingBody": "ይህ ትንሽ ጊዜ ይወስዳል።",
  "prof.call": "ደውል",
  "drivers.eyebrow": "የማህበረሰብ ደህንነት",
  "drivers.title": "የጉዞ ደህንነት ሪፖርቶች",
  "drivers.description": "የተጽደቁ ሪፖርቶችን በሳጥን ይመልከቱ ወይም ጥንካሬ ያጋሩ። ሪፖርቶችን እውነተኛ ይሁኑ።",
  "drivers.searchTitle": "በሳጥን ይፈልጉ",
  "drivers.searchBody": "የተጽደቁ ሪፖርቶች ብቻ ይታያሉ።",
  "drivers.plate": "የሳጥን ቁጥር",
  "drivers.platePlaceholder": "AA-12345",
  "drivers.searchResults": "የፍለጋ ውጤቶች እዚህ ይታያሉ።",
  "drivers.searchingReports": "ሪፖርቶች እየተፈለጉ ነው…",
  "drivers.shareTitle": "ሪፖርት ያጋሩ",
  "drivers.shareBody": "ሪፖርቶች ከመታተም በፊት ሊገመገሙ ይችላሉ።",
  "drivers.platform": "መድረክ",
  "drivers.driverName": "የነጂያ ስም",
  "drivers.driverPlaceholder": "ስም፣ ካውቀው",
  "drivers.whatHappened": "ምን ተከስቷል?",
  "drivers.whatPlaceholder": "እውነት የሚያውቁትን ብቻ ያጋሩ።",
  "drivers.submit": "ለግምገማ አስገባ",
  "drivers.submitted": "ሪፖርት ተልኳል። ሁኔታው: {status}።",
  "account.eyebrow": "መለያዎ",
  "account.title": "መለያዎ",
  "account.description": "መረጃዎ እና የማጋራ ምርጫዎዎች በእርስዎ እጅ ናቸው።",
  "account.telegram": "ቴሌግራም",
  "account.connected": "ተገናኝቷል",
  "account.notConnected": "አልተገናኘም",
  "account.status": "የመለያ ሁኔታ",
  "account.active": "ንቁ",
  "account.limited": "ተገደቧል",
  "account.telegramConnection": "የቴሌግራም ግንኙነት",
  "account.connectTelegram": "ቴሌግራም ይገናኙ",
  "account.signOutAll": "ከሁሉም መሳሪያዎች ውጣ",
  "account.sharingTitle": "የማጋራ ምርጫዎች",
  "account.sharingBody": "የማስረጃ ማጋራ በልበ ሲሆን በማንኛውም ጊዜ ሊቀየር ይችላል።",
  "account.autoEvidence": "የማስረጃ በራስ-ሰር ይቀመጡ እና ይጋሩ",
  "account.autoEvidenceSub": "ፋይሎች ለተመረጡ የተቀባይዎች ይላካሉ።",
  "account.police": "ፖሊስ",
  "account.policeSub": "አቀባዊ ሲካተት ማስረጃ ይጋራሉ።",
  "account.traffic": "ትራፊክ ፖሊስ",
  "account.trafficSub": "በሙከራ-ሁኔታ ንቅሎች ይጋራል።",
  "account.trusted": "የታመኑ ሰዎች",
  "account.addTrustedFirst": "ነገ በማጠናቀቅ ከመጀመርዎ በፊት የታመኑ ሰዎችን ጨምሩ።",
  "account.loading": "ምርጫዎችዎ እየተጫኑ ነው…",
  "account.saved": "የማጋራ ምርጫዎችዎ ተቀምጠዋል።",
  "history.eyebrow": "የእርስዎ እንቅስቃሴ",
  "history.title": "SOS ታሪክ",
  "history.description": "ከመለያዎ የተላኩ የደህንነት ማሳወቂያዎች የግል ምዝገባ።",
  "history.emptyTitle": "እስካሁን ምንም SOS አልተደረገም።",
  "history.emptyBody": "ይህ ምዝገባ ብቻዎ በመለያዎ ይቆያል።",
  "blocked.eyebrow": "የመለያ ግምገማ",
  "blocked.title": "መለያዎ በጊዜው ተገድደዋል",
  "blocked.body": "የመለያ ሁኔታዎን ማጣራት እና ግምገማ ማዘዝ ይችላሉ። በድጋፍ ቡድኑ ውስጥ ሰው መልእክትዎን ይገመገማል።",
  "blocked.account": "መለያ",
  "blocked.invalidCount": "የተሳሳተ ሪፖርት ብዛት",
  "blocked.sent": "የግምገማ ጥያቄዎ ተልኳል። ማዘጋጀት ወይም ለመቀጠል በኋላ ተመለስ ይችላሉ።",
  "blocked.question": "ለቡድኑ ምን ማሳወቅ ይፈልጋሉ?",
  "blocked.questionPlaceholder": "ለምን ግምገማ እያዘዙ እንደሆነ ይግለጹ።",
  "blocked.sending": "ጥያቄ እየተላከ ነው…",
  "blocked.request": "ግምገማ አዝኝ",
  "blocked.signOut": "ውጣ",
  "loading": "ቦታዎ እየተዘጋጀ ነው…",
  "lang.english": "English",
  "lang.amharic": "አማርኛ",
  "lang.label": "ቋንቋ",
  "admin.login": "የአድሚን ግባ",
  "admin.email": "ኢሜይል",
  "admin.password": "የይለፍ ቃል",
  "admin.submit": "ግባ",
  "admin.loggingIn": "እየተገባ ነው…",
  "admin.brand": "የላንቺ ሴፍ አድሚን",
  "admin.brandSub": "መድረኩን አስተዳድሩ፣ ሪፖርቶችን ይገመግሙ፣ እና ቅንብሮችን ያሻሽሉ።",
  "admin.overview": "ጠቅላላ እይታ",
  "admin.people": "ሰዎች",
  "admin.sosReviews": "SOS እና ግምገማዎች",
  "admin.appSettings": "የመተግበሪያ ቅንብሮች",
  "admin.researchPapers": "የምርምር ወቅቶች",
  "admin.driverReports": "የነጂያ ሪፖርቶች",
  "admin.questionnaires": "ጥያቄ ናሢዎች",
  "admin.telegramGroups": "የቴሌግራም ቡድኖች",
  "admin.save": "አስቀምጥ",
  "admin.saving": "እየተቀመጠ ነው…",
  "admin.addPaper": "ምርምር ጨምር",
  "admin.paperTitle": "የምርምር ርዕስ",
  "admin.paperTitlePlaceholder": "የምርምር ርዕስ",
  "admin.paperTextLabel": "የምርምር ጽሑፍ ያስገቡ",
  "admin.paperTextPlaceholder": "ጽሑፍ ያስገቡ ወይም ከታች PDF ይምረጡ።",
  "admin.paperPdf": "ወይም PDF ይምረጡ",
  "admin.uploadResearch": "ምርምር ይሰቀሉ",
  "admin.researchLibrary": "የምርምር ቤተ-መጻሕፍት",
  "admin.deletePaper": "ወቅቱን ሰርዝ",
  "admin.rebuild": "እንደገና ይገንቡ",
  "admin.riskQ": "የአደጋ ጥያቄ ናሢ እንደገና ይገንቡ",
  "admin.mythsQ": "የአሳዳጊ ፈተና እንደገና ይገንቡ",
  "admin.linkGroup": "የቴሌግራም ቡድን ይገናኙ",
  "admin.linkGroupBody": "ቦቱን ወደ ቡድን ጨምሩ እና /register ይጠቀሙ፣ ከዚያ ግቢውን ወደ ስልክ ቁጥር እዚህ ይያያዙ።",
  "admin.phone": "ስልክ ቁጥር",
  "admin.chatId": "የቴሌግራም ቡድን ግቢ ID",
  "admin.chatIdPlaceholder": "-100…",
  "admin.linkGroupBtn": "ቡድን ይገናኙ",
  "admin.changePassword": "የአድሚን የይለፍ ቃል ይቀይሩ",
  "admin.currentPassword": "የአሁን የይለፍ ቃል",
  "admin.newPassword": "አዲስ የይለፍ ቃል",
  "admin.updatePassword": "የይለፍ ቃሉን ያምሩ",
  "admin.logout": "ውጣ",
  "admin.rebuildQuestionnaires": "ጥያቄ ናሢዎችን እንደገና ይገንቡ",
  "admin.rebuildBody": "ከአሁን የተሰቀለ ምርምር እና ከተዋቀረ የጥያቄ ብዛት እንደገና ይፈጥሩ።",
  "admin.driversTitle": "የነጂያ ሪፖርቶች",
  "admin.driversBody": "በተጠቃሚ መተግበሪያ ውስጥ ከመታተም በፊት ሪፖርቶች ይገመግሙ።",
  "admin.plate": "ሳጥን",
  "admin.driver": "ነጂያ",
  "admin.status": "ሁኔታ",
  "admin.description": "መግለጫ",
  "admin.pending": "በጠባባቂ ላይ",
  "admin.approved": "ተጽድቋል",
  "admin.rejected": "ተውቷል",
};

const dictionaries: Record<Language, Dict> = { english: en, amharic: am };

function format(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    key in vars ? String(vars[key]) : match
  );
}

type FloatingPosition = { left: number; top: number };
type DragState = {
  pointerId: number;
  startX: number;
  startY: number;
  startLeft: number;
  startTop: number;
  moved: boolean;
};

const FLOATING_POSITION_KEY = "lanchy_language_position";

function getStoredFloatingPosition(): FloatingPosition | null {
  const saved = localStorage.getItem(FLOATING_POSITION_KEY);
  if (!saved) return null;

  try {
    const parsed: unknown = JSON.parse(saved);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "left" in parsed &&
      "top" in parsed &&
      typeof parsed.left === "number" &&
      Number.isFinite(parsed.left) &&
      typeof parsed.top === "number" &&
      Number.isFinite(parsed.top)
    ) {
      return { left: parsed.left, top: parsed.top };
    }
  } catch {
    return null;
  }
  return null;
}

interface LanguageContextValue {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

const STORAGE_KEY = "lanchy_language";

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = typeof localStorage !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
    return saved === "amharic" || saved === "english" ? saved : "english";
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, language);
  }, [language]);

  const value = useMemo<LanguageContextValue>(() => {
    const dict = dictionaries[language];
    return {
      language,
      setLanguage: setLanguageState,
      t: (key, vars) => format(dict[key] ?? en[key] ?? key, vars),
    };
  }, [language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return ctx;
}

export function FloatingLanguageSwitcher() {
  const { language, setLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<FloatingPosition | null>(getStoredFloatingPosition);
  const [dragging, setDragging] = useState(false);
  const fabRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef(false);

  function clampPosition(next: FloatingPosition): FloatingPosition {
    const fab = fabRef.current;
    const maxLeft = Math.max(0, window.innerWidth - (fab?.offsetWidth ?? 0));
    const maxTop = Math.max(0, window.innerHeight - (fab?.offsetHeight ?? 0));
    return {
      left: Math.min(maxLeft, Math.max(0, next.left)),
      top: Math.min(maxTop, Math.max(0, next.top)),
    };
  }

  useEffect(() => {
    if (!position) return;
    const bounded = clampPosition(position);
    if (bounded.left !== position.left || bounded.top !== position.top) {
      setPosition(bounded);
    }
  }, []);

  useEffect(() => {
    if (position) localStorage.setItem(FLOATING_POSITION_KEY, JSON.stringify(position));
  }, [position]);

  useEffect(() => {
    const handleResize = () => {
      setPosition((current) => current ? clampPosition(current) : null);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  function startDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    if (event.button !== 0) return;
    const fab = fabRef.current;
    if (!fab) return;
    const rect = fab.getBoundingClientRect();
    suppressClickRef.current = false;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startLeft: rect.left,
      startTop: rect.top,
      moved: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - drag.startX;
    const deltaY = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(deltaX, deltaY) < 5) return;
    drag.moved = true;
    setDragging(true);
    setPosition(clampPosition({
      left: drag.startLeft + deltaX,
      top: drag.startTop + deltaY,
    }));
  }

  function endDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (drag.moved) suppressClickRef.current = true;
    dragRef.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  return (
    <div
      ref={fabRef}
      className={`lang-fab${dragging ? " dragging" : ""}${position && position.left < 140 ? " menu-align-left" : ""}`}
      style={position ? { left: position.left, top: position.top, right: "auto", bottom: "auto" } : undefined}
    >
      {open && (
        <div className="lang-menu" role="menu">
          <button
            role="menuitem"
            className={language === "english" ? "lang-option active" : "lang-option"}
            onClick={() => { setLanguage("english"); setOpen(false); }}
          >
            English
          </button>
          <button
            role="menuitem"
            className={language === "amharic" ? "lang-option active" : "lang-option"}
            onClick={() => { setLanguage("amharic"); setOpen(false); }}
          >
            አማርኛ
          </button>
        </div>
      )}
      <button
        type="button"
        className={`lang-fab-button${dragging ? " dragging" : ""}`}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
        onClick={() => {
          if (suppressClickRef.current) {
            suppressClickRef.current = false;
            return;
          }
          setOpen((value) => !value);
        }}
        aria-label={t("lang.label")}
        title={t("lang.label")}
      >
        <Globe size={18} />
        <span>{language === "amharic" ? "አማ" : "EN"}</span>
      </button>
    </div>
  );
}

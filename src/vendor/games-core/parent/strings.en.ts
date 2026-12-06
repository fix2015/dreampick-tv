// Vendored from games-template/packages/core/src. Local changes are marked "DreamPick TV". Sync by hand.
/** Parent mode strings — English. */
export const EN: Record<string, string> = {
  // rounds
  "pm.warmup.title": "Warm-up time!", "pm.warmup.text": "{n} quick questions, then play!", "pm.warmup.start": "Start the warm-up", "pm.warmup.badge": "Warm-up {n}/{t}",
  "pm.check.title": "Brain break!", "pm.check.text": "You've been playing a while. {n} quick questions, then back to the game!", "pm.check.start": "Let's go", "pm.check.badge": "Brain break {n}/{t}",
  "pm.gate.text": "Grown-ups only: press and hold the button for 3 seconds.",
  "pm.ui.change": "Change", "pm.ui.grownUp": "Grown-up", "pm.ui.grownUpLabel": "Grown-up: skip this once (PIN)", "pm.ui.skipPin": "Enter the PIN to skip once", "pm.ui.progress": "Question {n} of {t}",
  "pm.end.warmup": "Great warm-up!", "pm.end.check": "Great thinking!", "pm.end.again": "Let's try a few more", "pm.end.capped": "Well done for trying!",
  "pm.end.text": "You got {s} out of {t} right first time. Time to play!", "pm.end.againText": "You got {s} out of {t} right first time. A few more questions — you can do it!",
  "pm.end.play": "Play!", "pm.end.more": "{n} more questions",
  // PIN
  "pm.pin.enter": "Enter the parent PIN", "pm.pin.new": "Choose a 4-digit PIN", "pm.pin.again": "Type the PIN again", "pm.pin.wrong": "That PIN isn't right", "pm.pin.mismatch": "The PINs didn't match — try again",
  "pm.pin.forgot": "Forgot PIN?", "pm.pin.section": "PIN", "pm.pin.set": "Set a PIN", "pm.pin.setSub": "Protects Parent mode and lets you skip a warm-up", "pm.pin.change": "Change PIN", "pm.pin.remove": "Remove PIN",
  "pm.pin.saved": "PIN saved", "pm.pin.removed": "PIN removed",
  "pm.forgot.title": "Forgot the PIN?", "pm.forgot.text": "Answer this grown-up question to remove the PIN and set a new one:", "pm.forgot.wrong": "Not right — {n} tries left",
  "pm.forgot.locked": "Too many tries. Please wait 5 minutes.", "pm.forgot.wait": "Too many tries. Try again in {m} min.",
  // area + settings
  "pm.area.title": "Parent mode", "pm.area.intro": "While Parent mode is on, your child answers a short warm-up before playing and a quick round every so often, with friendly explanations.",
  "pm.area.local": "Everything here — settings, PIN and report — is stored only on this device. Nothing is sent anywhere.",
  "pm.set.on": "Parent mode", "pm.set.onSub": "Warm-up before play, checkpoints while playing", "pm.set.rule": "To unlock play", "pm.set.ruleFinish": "Just finish", "pm.set.ruleN": "{n} right",
  "pm.set.interval": "Checkpoint every", "pm.set.size": "Questions per round", "pm.set.lock": "Lock settings behind PIN", "pm.set.lockSub": "Learning, Parent mode, sound and language need the PIN",
  "pm.set.lockNeedsPin": "Set a PIN first", "pm.set.summary": "{n} questions before play · every {m} min", "pm.set.off": "Off", "pm.set.onShort": "On", "pm.set.offShort": "Off",
  "pm.lock.title": "Locked by a parent", "pm.lock.sub": "Enter the PIN to change these settings",
  // report
  "pm.report.title": "Report", "pm.report.span": "Show", "pm.report.today": "Today", "pm.report.week": "This week", "pm.report.play": "play time", "pm.report.warmups": "warm-ups",
  "pm.report.checkpoints": "checkpoints", "pm.report.answered": "questions", "pm.report.correct": "right first time", "pm.report.streak": "days in a row",
  "pm.report.topics": "By topic", "pm.report.weakest": "Needs practice: {list}", "pm.report.wrong": "Recent mistakes", "pm.report.answered2": "answered {g}, correct {a}",
  "pm.report.empty": "No questions answered yet.", "pm.report.share": "Copy report", "pm.report.copied": "Report copied", "pm.report.copyFailed": "Couldn't copy the report",
  "pm.report.reset": "Reset report", "pm.report.resetHold": "Hold to reset", "pm.report.resetDone": "Report reset",
  "pm.report.skips": "Skipped by a grown-up", "pm.report.capped": "Unlocked after 2 extra rounds", "pm.report.skipsN": "Skipped by a grown-up: {n}", "pm.report.cappedN": "Unlocked after 2 extra rounds: {n}",
  "pm.report.local": "Stored only on this device.",
  "pm.dur.m": "{m} min", "pm.dur.hm": "{h} h {m} min",
};

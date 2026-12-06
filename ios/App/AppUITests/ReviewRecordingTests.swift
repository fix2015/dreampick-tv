import XCTest

/// App Review walkthrough for DreamPick TV, recorded by record-review-video.sh (Simulator: simctl recordVideo).
/// Flow: home screen → launch → pick a category → play a full game (10 picks: regular + mystery cards, reward popups,
///       "Keep Playing" prompts) → end screen with the collection → "Try Another Category" → back on the home screen.
/// The app is offline (no accounts, no backend), so there is no login / registration / account deletion.
final class ReviewRecordingTests: XCTestCase {
    let env = ProcessInfo.processInfo.environment
    lazy var bundleId = env["APP_BUNDLE_ID"] ?? "tv.dreampick.app"
    lazy var appName = env["APP_NAME"] ?? "DreamPick TV"
    lazy var app = XCUIApplication(bundleIdentifier: bundleId)
    let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")

    override func setUpWithError() throws {
        continueAfterFailure = true // a missed tap should not stop the recording
    }

    // MARK: - helpers
    func pause(_ s: Double = 1.0) { RunLoop.current.run(until: Date().addingTimeInterval(s)) }
    /// Waits until any of the elements exists; returns its index, or nil on timeout.
    @discardableResult func waitAny(_ elements: [XCUIElement], _ timeout: Double = 10) -> Int? {
        let deadline = Date().addingTimeInterval(timeout)
        repeat {
            if let i = elements.firstIndex(where: { $0.exists }) { return i }
            pause(0.3)
        } while Date() < deadline
        return nil
    }
    @discardableResult func tapIfExists(_ e: XCUIElement, _ timeout: Double = 3) -> Bool {
        guard e.waitForExistence(timeout: timeout) else { return false }
        e.tap(); pause(); return true
    }
    /// Screenshot + accessibility tree in the result bundle, so a failed run shows where the flow diverged.
    func checkpoint(_ name: String, tree: Bool = false) {
        XCTContext.runActivity(named: "checkpoint: \(name)") { activity in
            let shot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
            shot.name = name; shot.lifetime = .keepAlways; activity.add(shot)
            if tree {
                let dump = XCTAttachment(string: app.debugDescription)
                dump.name = "\(name).tree.txt"; dump.lifetime = .keepAlways; activity.add(dump)
            }
        }
    }
    /// Fails the test (but keeps recording) and attaches the screen + tree when an expected screen does not appear.
    @discardableResult func expect(_ e: XCUIElement, _ what: String, _ timeout: Double = 10) -> Bool {
        if e.waitForExistence(timeout: timeout) { return true }
        checkpoint("missing \(what)", tree: true)
        XCTFail("expected \(what)")
        return false
    }
    /// Button or link whose label equals `label` (case-insensitive) — or starts with / contains it.
    func button(_ label: String, prefix: Bool = false, contains: Bool = false) -> XCUIElement {
        let op = contains ? "CONTAINS[c]" : prefix ? "BEGINSWITH[c]" : "==[c]"
        let p = NSPredicate(format: "(elementType == %d OR elementType == %d) AND label \(op) %@",
                            XCUIElement.ElementType.button.rawValue, XCUIElement.ElementType.link.rawValue, label)
        return app.descendants(matching: .any).matching(p).firstMatch
    }
    /// Buttons of the web view from ONE accessibility snapshot — querying each element (`allElementsBoundByIndex` +
    /// `isHittable`) costs 20–30 s per screen in this animated page.
    func webButtons() -> [(label: String, frame: CGRect)] {
        guard let root = try? app.webViews.firstMatch.snapshot() else { return [] }
        let screen = app.frame
        var out: [(label: String, frame: CGRect)] = []
        func walk(_ e: XCUIElementSnapshot) {
            if e.elementType == .button, screen.contains(CGPoint(x: e.frame.midX, y: e.frame.midY)) { out.append((e.label, e.frame)) }
            e.children.forEach(walk)
        }
        walk(root)
        return out
    }
    func tap(_ frame: CGRect) {
        app.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: frame.midX, dy: frame.midY)).tap()
    }
    /// Taps the on-screen button whose label starts with `labelPrefix` (popups animate in/out; an exiting copy can linger).
    @discardableResult func tapVisible(_ labelPrefix: String) -> Bool {
        guard let b = webButtons().last(where: { $0.label.lowercased().hasPrefix(labelPrefix.lowercased()) }) else { return false }
        tap(b.frame); return true
    }
    func log(_ s: String) { XCTContext.runActivity(named: "\(Int(Date().timeIntervalSince(t0)))s \(s)") { _ in } }
    var t0 = Date()

    /// The answer cards of the current question (big buttons), left to right / top to bottom.
    func cards() -> [(label: String, frame: CGRect)] {
        webButtons()
            .filter { $0.frame.height > 100 && $0.frame.width > 60 }
            .sorted { ($0.frame.minY, $0.frame.minX) < ($1.frame.minY, $1.frame.minX) }
    }

    // MARK: - the walkthrough
    func testReviewWalkthrough() throws {
        // 0. Begin on the home screen and launch from the icon.
        app.terminate()
        XCUIDevice.shared.press(.home); pause(1)
        // tell record-review-video.sh where the video should start (Simulator: the test runs on the Mac, same disk)
        if let dir = env["MARKER_DIR"] {
            try? "\(Date().timeIntervalSince1970)".write(toFile: dir + "/home", atomically: true, encoding: .utf8)
        }
        pause(1.5)
        let icon = springboard.icons[appName]
        if icon.waitForExistence(timeout: 3) && !icon.isHittable { springboard.swipeLeft(); pause(1.5) }  // icon on page 2
        if icon.exists && icon.isHittable { icon.tap() } else { app.launch() }
        _ = app.wait(for: .runningForeground, timeout: 15)

        // 1. Category selection.
        let category = button("picks", contains: true)                // "<emoji> <name> <n> picks"
        guard expect(category, "category list on the home screen", 20) else { return }
        pause(3)
        checkpoint("home")
        app.swipeUp(); pause(1.5); app.swipeDown(); pause(1.5)
        // a full 10-question category (fewer questions make the video shorter than App Review's 2 minutes)
        let pet = button("Dream Pet", contains: true)
        (pet.exists ? pet : category).tap(); pause(2)

        // 2. A full game: pick a card, watch the countdown + reveal, collect the reward.
        let cont = button("Continue", prefix: true), keepPlaying = button("Keep Playing", prefix: true)
        let playAgain = button("Play Again", prefix: true)
        var picks = 0
        t0 = Date()
        for round in 0..<40 {
            let next = waitAny([playAgain, keepPlaying, cont], 2)
            log("round \(round): state \(next.map(String.init) ?? "question")")
            if next == 0 { break }                                        // end screen
            if next == 1 { pause(2); checkpoint("keep playing prompt"); log("keep playing tapped: \(tapVisible("Keep Playing"))"); pause(1.5); continue }
            if next == 2 { pause(2); log("continue tapped: \(tapVisible("Continue"))"); pause(1.5); continue }  // reward popup
            let options = cards()
            guard !options.isEmpty else {
                if round > 30 { checkpoint("no cards", tree: true); break }
                continue                                                  // still animating in
            }
            pause(1.5)                                                    // let the viewer read the question
            if picks == 0 { checkpoint("question") }
            // vary the picks so the mystery card (the last one) shows up too
            let card = options[[0, options.count - 1, 1][picks % 3] % options.count]
            tap(card.frame)
            picks += 1
            log("picked card \(picks) of \(options.count): \(card.label)")
            if picks == 1 { pause(2.5); checkpoint("countdown") }
            // countdown + reveal run on their own; the cards stay on screen (disabled) until the reward pops up
            if !cont.waitForExistence(timeout: 25) { log("no reward after pick \(picks)"); checkpoint("no reward after pick \(picks)", tree: true) }
            else if picks == 1 { pause(1); checkpoint("reward") }
        }
        XCTAssertGreaterThan(picks, 0, "no card was picked")

        // 3. End screen with the session's collection, then back to the categories.
        if expect(playAgain, "end screen", 30) {
            pause(3); checkpoint("end screen")
            app.swipeUp(); pause(2.5); app.swipeDown(); pause(1.5)
            tapIfExists(button("Try Another Category", prefix: true), 5)
            expect(category, "category list after the game")
            pause(3)
            checkpoint("back home")
        }
    }
}

import SwiftUI
import UIKit

struct ContentView: View {
    private enum Phase: Int {
        case idle = 0
        case kaslr = 1
        case exploit = 2
        case find = 3
        case remote = 4        // remotecall'ing... (1/3)
        case done = 5
        case failed = 6
        case remote2 = 7       // remotecall'ing... (2/3)
        case remote3 = 8       // remotecall'ing... (3/3)
    }

    @State private var phase: Phase = .idle

    private var title: String {
        switch phase {
        case .idle: return "do it"
        case .failed: return "failed — reboot and try again"
        case .kaslr: return "defeating kASLR..."
        case .exploit: return "running exploit..."
        case .find: return "finding SpringBoard..."
        case .remote: return "remotecalling... (1/3)"
        case .remote2: return "remotecalling... (2/3)"
        case .remote3: return "remotecalling... (3/3)"
        case .done: return "done!"
        }
    }

    private var isEnabled: Bool {
        phase == .idle || phase == .done || phase == .failed
    }

    private var isBlue: Bool {
        phase == .idle || phase == .done
    }

    var body: some View {
        VStack {
            Spacer()
            Button(action: run) {
                Text(title)
                    .foregroundColor(isBlue ? .blue : .primary)
            }
            .buttonStyle(.plain)
            .disabled(!isEnabled)
            Spacer()
        }
        .navigationTitle("Demo")
        .navigationBarTitleDisplayMode(.inline)
        .onAppear {
            if CommandLine.arguments.contains("--krw-self-test") {
                phase = .kaslr
                UIApplication.shared.isIdleTimerDisabled = true
                KRWSelfTestRun { passed in
                    DispatchQueue.main.async {
                        UIApplication.shared.isIdleTimerDisabled = false
                        phase = passed ? .done : .failed
                        exit(passed ? 0 : 1)
                    }
                }
                return
            }
            if CommandLine.arguments.contains("--rc-getpid-only") {
                phase = .kaslr
                UIApplication.shared.isIdleTimerDisabled = true
                RCGetPIDSelfTestRun { passed in
                    DispatchQueue.main.async {
                        UIApplication.shared.isIdleTimerDisabled = false
                        phase = passed ? .done : .failed
                        exit(passed ? 0 : 1)
                    }
                }
                return
            }
            if CommandLine.arguments.contains("--auto-run") {
                // Give the first frame a moment to render before starting.
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) {
                    run()
                }
            }
        }
    }

    private func run() {
        guard isEnabled else { return }
        phase = .kaslr
        // Long exploit phases: keep the display from sleeping mid-run.
        UIApplication.shared.isIdleTimerDisabled = true
        DemoPrepareSnowAssets()
        RemoteCallRun { newPhase in
            DispatchQueue.main.async {
                if let mapped = Phase(rawValue: Int(newPhase.rawValue)) {
                    phase = mapped
                    if mapped == .failed {
                        UIApplication.shared.isIdleTimerDisabled = false
                    } else if mapped == .done {
                        // Drop to the Home Screen so the SpringBoard overlay
                        // is what remains on screen, then exit the app.
                        DispatchQueue.main.asyncAfter(deadline: .now() + 1) {
                            UIApplication.shared.perform(
                                NSSelectorFromString("suspend"))
                            DispatchQueue.main.asyncAfter(
                                deadline: .now() + 0.5) {
                                exit(0)
                            }
                        }
                    }
                }
            }
        }
    }
}

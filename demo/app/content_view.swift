import SwiftUI
import UIKit

struct ContentView: View {
    private enum Phase: Int {
        case idle = 0
        case kaslr = 1
        case exploit = 2
        case find = 3
        case remote = 4
        case done = 5
        case failed = 6
        case remote2 = 7
        case remote3 = 8
    }

    @State private var phase: Phase = .idle

    private var status: String {
        switch phase {
        case .idle: return "READY"
        case .failed: return "FAILED — REBOOT AND TRY AGAIN"
        case .kaslr: return "DEFEATING KASLR..."
        case .exploit: return "RUNNING EXPLOIT..."
        case .find: return "FINDING SPRINGBOARD..."
        case .remote: return "REMOTE CALL 1/3"
        case .remote2: return "REMOTE CALL 2/3"
        case .remote3: return "REMOTE CALL 3/3"
        case .done: return "DONE"
        }
    }

    private var isEnabled: Bool {
        phase == .idle || phase == .done || phase == .failed
    }

    private var statusColor: Color {
        switch phase {
        case .failed: return .red
        case .done: return .green
        case .idle: return Color.white.opacity(0.65)
        default: return Color.white.opacity(0.9)
        }
    }

    var body: some View {
        ZStack {
            Color.black.ignoresSafeArea()

            VStack(spacing: 14) {
                Spacer()

                HStack(spacing: 10) {
                    Image(systemName: "snowflake")
                        .font(.system(size: 28, weight: .semibold))
                    Text("AIR SNOW")
                        .font(.system(size: 34, weight: .heavy,
                                      design: .rounded))
                }
                .foregroundStyle(.white)

                Text("TERMINUS · TARGET OVERLAY")
                    .font(.system(size: 10, weight: .semibold,
                                  design: .monospaced))
                    .tracking(1.8)
                    .foregroundStyle(Color.white.opacity(0.38))

                Spacer(minLength: 12)

                Text(status)
                    .font(.system(size: 13, weight: .semibold,
                                  design: .monospaced))
                    .foregroundStyle(statusColor)
                    .multilineTextAlignment(.center)
                    .lineLimit(2)

                if !isEnabled {
                    ProgressView()
                        .progressViewStyle(.circular)
                        .tint(.white)
                        .padding(.top, 2)
                }

                Button(action: run) {
                    Text("GO IT")
                        .font(.system(size: 22, weight: .heavy,
                                      design: .rounded))
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 18)
                        .background(
                            RoundedRectangle(cornerRadius: 18)
                                .fill(isEnabled ? Color.white
                                                : Color.white.opacity(0.12)))
                        .foregroundStyle(isEnabled ? Color.black
                                                   : Color.white.opacity(0.45))
                        .overlay(
                            RoundedRectangle(cornerRadius: 18)
                                .stroke(Color.white.opacity(isEnabled ? 0 : 0.15),
                                        lineWidth: 1))
                }
                .buttonStyle(.plain)
                .disabled(!isEnabled)
                .padding(.horizontal, 26)

                Text("iPhone18,4 · iOS 27.0.1")
                    .font(.system(size: 10, design: .monospaced))
                    .foregroundStyle(Color.white.opacity(0.28))
                    .padding(.bottom, 8)

                Spacer()
            }
        }
        .toolbar(.hidden, for: .navigationBar)
        .preferredColorScheme(.dark)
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

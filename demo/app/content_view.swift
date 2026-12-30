import SwiftUI
import UIKit

private enum InfoSheet: String, Identifiable {
    case settings
    case terminus
    case credits

    var id: String { rawValue }
}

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
    @State private var activeSheet: InfoSheet?

    private let menuColor = Color(white: 0.25).opacity(0.45)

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
        default: return Color.white.opacity(0.85)
        }
    }

    private var header: some View {
        VStack(alignment: .leading, spacing: 2) {
            HStack(alignment: .center, spacing: 9) {
                Image(systemName: "snowflake")
                    .font(.system(size: 34, weight: .bold))
                Text("Air Snow")
                    .font(.system(size: 42, weight: .heavy,
                                  design: .rounded))
                    .lineLimit(1)
                    .minimumScaleFactor(0.7)
            }
            .foregroundStyle(.white)

            Text("iPhone Air · iOS 27.0.1")
                .font(.system(size: 14, weight: .medium))
                .foregroundStyle(.white)

            Text("Powered by Terminus · Custom by @xiaohejs")
                .font(.system(size: 14, weight: .regular))
                .foregroundStyle(Color.white.opacity(0.6))
                .lineLimit(1)
                .minimumScaleFactor(0.7)
        }
    }

    private var actionMenu: some View {
        VStack(spacing: 0) {
            actionRow(icon: "gearshape", title: "Settings") {
                activeSheet = .settings
            }
            separator
            actionRow(icon: "terminal", title: "How It Works") {
                activeSheet = .terminus
            }
            separator
            actionRow(icon: "info.circle", title: "Credits") {
                activeSheet = .credits
            }
        }
        .background(menuColor)
        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
    }

    private var separator: some View {
        Rectangle()
            .fill(Color.white.opacity(0.25))
            .frame(height: 0.5)
            .padding(.horizontal, 10)
    }

    private func actionRow(icon: String, title: String,
                           action: @escaping () -> Void) -> some View {
        Button(action: action) {
            HStack(spacing: 12) {
                Image(systemName: icon)
                    .font(.system(size: 15, weight: .medium))
                    .frame(width: 20)
                Text(title)
                    .font(.system(size: 16, weight: .regular))
                Spacer()
                Image(systemName: "chevron.forward")
                    .font(.system(size: 14, weight: .regular))
                    .foregroundStyle(Color.white.opacity(0.6))
            }
            .foregroundStyle(.white)
            .padding(.horizontal, 20)
            .frame(height: 68)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
    }

    private var goButton: some View {
        Button(action: run) {
            HStack(spacing: 12) {
                Image(systemName: "snowflake")
                    .font(.system(size: 16, weight: .medium))
                Text("GO IT")
                    .font(.system(size: 18, weight: .semibold))
            }
            .foregroundStyle(.white)
            .frame(maxWidth: .infinity)
            .frame(height: 60)
            .background(menuColor)
            .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
        }
        .buttonStyle(.plain)
        .disabled(!isEnabled)
    }

    private var runningPanel: some View {
        VStack(spacing: 16) {
            Spacer()
            ProgressView()
                .progressViewStyle(.circular)
                .tint(.white)
                .scaleEffect(1.15)
            Text(status)
                .font(.system(size: 18, weight: .medium))
                .foregroundStyle(.white)
                .multilineTextAlignment(.center)
            Text("KEEP THIS APP OPEN")
                .font(.system(size: 11, weight: .semibold,
                              design: .monospaced))
                .tracking(1.3)
                .foregroundStyle(Color.white.opacity(0.5))
            Spacer()
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .padding(24)
        .background(menuColor)
        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
    }

    var body: some View {
        ZStack {
            GeometryReader { proxy in
                Image("SnowBackground")
                    .resizable()
                    .scaledToFill()
                    .frame(width: proxy.size.width,
                           height: proxy.size.height)
                    .clipped()
            }
            .ignoresSafeArea()

            Color.black.opacity(0.20)
                .ignoresSafeArea()

            VStack(alignment: .leading, spacing: 0) {
                header

                if isEnabled {
                    actionMenu
                        .padding(.top, 26)
                    Spacer(minLength: 20)
                    if phase == .failed {
                        Text(status)
                            .font(.system(size: 13, weight: .semibold,
                                          design: .monospaced))
                            .foregroundStyle(statusColor)
                            .multilineTextAlignment(.center)
                            .lineLimit(2)
                            .padding(.bottom, 14)
                    }
                    goButton
                } else {
                    runningPanel
                        .padding(.top, 26)
                }
            }
            .padding(.horizontal, 30)
            .padding(.top, 80)
            .padding(.bottom, 34)
            .frame(maxWidth: .infinity, maxHeight: .infinity,
                   alignment: .topLeading)
        }
        .toolbar(.hidden, for: .navigationBar)
        .preferredColorScheme(.dark)
        .sheet(item: $activeSheet) { sheet in
            InfoSheetView(sheet: sheet)
        }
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

private struct InfoSheetView: View {
    let sheet: InfoSheet
    @Environment(\.dismiss) private var dismiss

    private var title: String {
        switch sheet {
        case .settings: return "Settings"
        case .terminus: return "How It Works"
        case .credits: return "Credits"
        }
    }

    var body: some View {
        ZStack {
            Color.black.ignoresSafeArea()

            VStack(alignment: .leading, spacing: 18) {
                HStack {
                    Text(title)
                        .font(.system(size: 22, weight: .bold,
                                      design: .rounded))
                    Spacer()
                    Button("Close") {
                        dismiss()
                    }
                    .font(.system(size: 15, weight: .medium))
                }
                .foregroundStyle(.white)

                switch sheet {
                case .settings:
                    settingsContent
                case .terminus:
                    terminusContent
                case .credits:
                    creditsContent
                }

                Spacer()
            }
            .padding(24)
        }
        .preferredColorScheme(.dark)
    }

    private var settingsContent: some View {
        VStack(alignment: .leading, spacing: 14) {
            infoRow("MODE", "Snowflake")
            infoRow("COLUMNS", "8")
            infoRow("LAYERS", "8")
            infoRow("FALL", "16 s")
            infoRow("SPIN", "32 s")
            Text("Locked to the verified snow configuration.")
                .font(.system(size: 12, weight: .regular))
                .foregroundStyle(Color.white.opacity(0.5))
                .padding(.top, 4)
        }
    }

    private var terminusContent: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text("SpringBoard target overlay")
                .font(.system(size: 17, weight: .semibold))
                .foregroundStyle(.white)
            Text("Air Snow uses KASLR recovery, kernel read/write and SpringBoard RemoteCall to install its overlay. The snowflakes animate with Core Animation above SpringBoard.")
                .font(.system(size: 14, weight: .regular))
                .foregroundStyle(Color.white.opacity(0.75))
                .fixedSize(horizontal: false, vertical: true)
            Text("Terminus")
                .font(.system(size: 17, weight: .semibold))
                .foregroundStyle(.white)
                .padding(.top, 4)
            Text("Powered by Terminus · Custom by @xiaohejs")
                .font(.system(size: 14, weight: .regular))
                .foregroundStyle(Color.white.opacity(0.75))
        }
    }

    private var creditsContent: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text("Powered by Terminus · Custom by @xiaohejs")
                .font(.system(size: 16, weight: .semibold))
                .foregroundStyle(.white)
            Text("UI inspired by Dopamine by opa334.")
                .font(.system(size: 14, weight: .regular))
                .foregroundStyle(Color.white.opacity(0.7))
            Text("Background artwork from the Dopamine project (AGPL-3.0).")
                .font(.system(size: 14, weight: .regular))
                .foregroundStyle(Color.white.opacity(0.7))
            Text("Terminus by the Revealer Team.")
                .font(.system(size: 14, weight: .regular))
                .foregroundStyle(Color.white.opacity(0.7))
            Text("Version 2.0 (21)")
                .font(.system(size: 12, design: .monospaced))
                .foregroundStyle(Color.white.opacity(0.45))
                .padding(.top, 6)
        }
    }

    private func infoRow(_ label: String, _ value: String) -> some View {
        HStack {
            Text(label)
                .font(.system(size: 12, weight: .semibold,
                              design: .monospaced))
                .foregroundStyle(Color.white.opacity(0.55))
            Spacer()
            Text(value)
                .font(.system(size: 14, weight: .medium,
                              design: .monospaced))
                .foregroundStyle(.white)
        }
    }
}

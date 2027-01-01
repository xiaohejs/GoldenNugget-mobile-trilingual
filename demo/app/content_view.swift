import Combine
import SwiftUI
import UIKit

private enum InfoSheet: String, Identifiable {
    case settings
    case log
    case terminus
    case credits

    var id: String { rawValue }
}

private func Air120ReadLog() -> String {
    let path = NSHomeDirectory() + "/Documents/Demo.log"
    return (try? String(contentsOfFile: path, encoding: .utf8)) ?? ""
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
    @State private var logText = ""
    @State private var autoStarted = false

    private let menuColor = Color(white: 0.25).opacity(0.45)

    private var status: String {
        switch phase {
        case .idle: return "READY"
        case .failed: return "FAILED — CHECK LOG"
        case .kaslr: return "DEFEATING KASLR..."
        case .exploit: return "RUNNING EXPLOIT..."
        case .find: return "FINDING SPRINGBOARD..."
        case .remote: return "REMOTE CALL 1/3"
        case .remote2: return "REMOTE CALL 2/3"
        case .remote3: return "REMOTE CALL 3/3"
        case .done: return "120 HZ ENABLED"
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

    private var logTail: String {
        let lines = logText.components(separatedBy: .newlines)
            .filter { !$0.isEmpty }
        let tail = lines.suffix(10)
        return tail.isEmpty ? "Waiting for log..." : tail.joined(separator: "\n")
    }

    private var header: some View {
        VStack(alignment: .leading, spacing: 2) {
            HStack(alignment: .center, spacing: 9) {
                Image(systemName: "speedometer")
                    .font(.system(size: 32, weight: .bold))
                Text("Air 120Hz")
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
            actionRow(icon: "doc.text", title: "Log") {
                activeSheet = .log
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
            .frame(height: 64)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
    }

    private var logPanel: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text("LIVE LOG")
                    .font(.system(size: 11, weight: .semibold,
                                  design: .monospaced))
                    .tracking(1.4)
                    .foregroundStyle(Color.white.opacity(0.55))
                Spacer()
                Text(status)
                    .font(.system(size: 11, weight: .semibold,
                                  design: .monospaced))
                    .foregroundStyle(statusColor)
            }
            ScrollView {
                Text(logTail)
                    .font(.system(size: 10, design: .monospaced))
                    .foregroundStyle(Color.white.opacity(0.78))
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.bottom, 2)
            }
        }
        .frame(height: 150)
        .padding(14)
        .background(menuColor)
        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
    }

    private var goButton: some View {
        Button(action: run) {
            HStack(spacing: 12) {
                Image(systemName: "speedometer")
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

                actionMenu
                    .padding(.top, 24)

                logPanel
                    .padding(.top, 14)

                Spacer(minLength: 14)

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
            InfoSheetView(sheet: sheet, logText: logText)
        }
        .onReceive(Timer.publish(every: 0.4, on: .main,
                                 in: .common).autoconnect()) { _ in
            logText = Air120ReadLog()
        }
        .onAppear {
            logText = Air120ReadLog()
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
            if !autoStarted {
                autoStarted = true
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) {
                    run()
                }
            }
        }
    }

    private func run() {
        guard isEnabled else { return }
        phase = .kaslr
        // Keep the display on while the standalone 120 Hz tweak runs.
        UIApplication.shared.isIdleTimerDisabled = true
        RemoteCallRun { newPhase in
            DispatchQueue.main.async {
                if let mapped = Phase(rawValue: Int(newPhase.rawValue)) {
                    phase = mapped
                    if mapped == .failed || mapped == .done {
                        UIApplication.shared.isIdleTimerDisabled = false
                    }
                }
            }
        }
    }
}

private struct InfoSheetView: View {
    let sheet: InfoSheet
    let logText: String
    @Environment(\.dismiss) private var dismiss

    private var title: String {
        switch sheet {
        case .settings: return "Settings"
        case .log: return "Log"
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
                case .log:
                    logContent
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
            infoRow("FORCE 120 HZ", "Apps + Home Screen")
            infoRow("SETTING", "CA_FORCE_120HZ")
            infoRow("TARGET", "SpringBoard")
            infoRow("STATUS", "Applied automatically")
            Text("Close open apps once before checking 120 Hz. A respring restores the stock value.")
                .font(.system(size: 12, weight: .regular))
                .foregroundStyle(Color.white.opacity(0.5))
                .fixedSize(horizontal: false, vertical: true)
                .padding(.top, 4)
        }
    }

    private var logContent: some View {
        ScrollView {
            Text(logText.isEmpty ? "Waiting for log..." : logText)
                .font(.system(size: 10, design: .monospaced))
                .foregroundStyle(Color.white.opacity(0.8))
                .frame(maxWidth: .infinity, alignment: .leading)
                .textSelection(.enabled)
        }
    }

    private var terminusContent: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text("Standalone Force 120 Hz")
                .font(.system(size: 17, weight: .semibold))
                .foregroundStyle(.white)
            Text("Air 120Hz runs the same CA_FORCE_120HZ setup as Cyanide's Force 120 Hz tweak. SpringBoard gets the setting directly, while newly launched apps receive it through FrontBoard's environment.")
                .font(.system(size: 14, weight: .regular))
                .foregroundStyle(Color.white.opacity(0.75))
                .fixedSize(horizontal: false, vertical: true)
            Text("It is one-shot: nothing keeps running after the session. A respring restores stock. Apps that are already open keep their old rate until they are closed; iOS can still lower the rate for heat or Low Power Mode.")
                .font(.system(size: 14, weight: .regular))
                .foregroundStyle(Color.white.opacity(0.75))
                .fixedSize(horizontal: false, vertical: true)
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
            Text("Force 120 Hz implementation based on Cyanide by kolbicz; original work by elixss and SamZong233.")
                .font(.system(size: 14, weight: .regular))
                .foregroundStyle(Color.white.opacity(0.7))
                .fixedSize(horizontal: false, vertical: true)
            Text("UI inspired by Dopamine by opa334.")
                .font(.system(size: 14, weight: .regular))
                .foregroundStyle(Color.white.opacity(0.7))
            Text("Background artwork from the Dopamine project (AGPL-3.0).")
                .font(.system(size: 14, weight: .regular))
                .foregroundStyle(Color.white.opacity(0.7))
            Text("Terminus by the Revealer Team.")
                .font(.system(size: 14, weight: .regular))
                .foregroundStyle(Color.white.opacity(0.7))
            Text("Version 1.0 (1)")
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

import SwiftUI
import UIKit
import WebKit
import PhotosUI

struct ContentView: View {
    @Environment(\.colorScheme) private var colorScheme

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

    private enum StepState {
        case pending
        case active
        case done
        case failed
    }

    private struct LogEntry: Identifiable {
        let id = UUID()
        let text: String
    }

    @State private var phase: Phase = .idle
    @State private var lastActiveStep: Int = 0
    @State private var logs: [LogEntry] = []
    @State private var copied = false
    @State private var didSeedLog = false
    @State private var device = DemoDeviceMachine()
    @State private var build = DemoDeviceBuild()
    @State private var screen120 = UIScreen.main.maximumFramesPerSecond >= 120
    @State private var showSettings = false
    @State private var customIcon: UIImage? = loadCustomIcon()
    @State private var autoStarted = false
    @AppStorage("TerminusCustomText") private var customText = ""
    private let osVersion = UIDevice.current.systemVersion

    private let accent = Color(red: 0.14, green: 0.49, blue: 0.98)
    private let green = Color(red: 0.28, green: 0.86, blue: 0.43)
    private var cardColor: Color {
        colorScheme == .dark
            ? Color(red: 0.075, green: 0.08, blue: 0.10)
            : Color(red: 0.96, green: 0.97, blue: 0.99)
    }
    private var borderColor: Color {
        colorScheme == .dark
            ? Color.white.opacity(0.07) : Color.black.opacity(0.08)
    }
    private var primaryText: Color {
        colorScheme == .dark ? .white : .black
    }
    private var controlFill: Color {
        colorScheme == .dark
            ? Color.white.opacity(0.06) : Color.black.opacity(0.05)
    }
    private var disabledFill: Color {
        colorScheme == .dark
            ? Color.white.opacity(0.07) : Color.black.opacity(0.08)
    }
    private let logo: UIImage? = {
        guard let path = Bundle.main.path(forResource: "revealer_squircle",
                                          ofType: "png") else {
            return nil
        }
        return UIImage(contentsOfFile: path)
    }()

    private func L(_ english: String, _ chinese: String) -> String {
        english
    }

    private var effectiveCustomText: String {
        let trimmed = customText.trimmingCharacters(in: .whitespacesAndNewlines)
        return trimmed.isEmpty ? "Force 120 Hz" : trimmed
    }

    private var steps: [String] {
        ["KASLR", "Exploit", "SpringBoard", "RemoteCall", "Done"]
    }

    private var isRunning: Bool {
        phase == .kaslr || phase == .exploit || phase == .find ||
            phase == .remote || phase == .remote2 || phase == .remote3
    }

    private var buttonEnabled: Bool {
        phase == .idle || phase == .done || phase == .failed
    }

    private var runningStep: Int {
        switch phase {
        case .kaslr: return 0
        case .exploit: return 1
        case .find: return 2
        case .remote, .remote2, .remote3: return 3
        case .done: return 4
        default: return max(0, min(lastActiveStep, 4))
        }
    }

    private var statusText: String {
        switch phase {
        case .idle: return L("Idle", "待机")
        case .done: return L("Done", "完成")
        case .failed: return L("Failed", "失败")
        default: return L("Running", "运行中")
        }
    }

    private var statusColor: Color {
        switch phase {
        case .failed: return .red
        case .done: return green
        case .idle: return primaryText.opacity(0.55)
        default: return accent
        }
    }

    private var flowDescription: String {
        switch phase {
        case .idle:
            return L("Force 120 Hz starts automatically. You can run it again below.",
                     "自动开启 120 Hz，也可以点击下方按钮再次执行。")
        case .done:
            return L("120 Hz applied to apps. Close open apps once; the app stays alive for logs.",
                     "已对 App 开启 120 Hz；已打开的 App 请关闭重开；本 App 保持运行以便查看日志。")
        case .failed:
            return L("Run failed. Check the log and tap the button below to retry.",
                     "执行失败；查看日志后点击下方按钮重试。")
        default:
            return L("Running KASLR, kernel exploit and SpringBoard RemoteCall.",
                     "正在执行 KASLR、内核漏洞和 SpringBoard RemoteCall。")
        }
    }

    private var buttonTitle: String {
        switch phase {
        case .idle:
            return L("FORCE 120HZ · Start", "FORCE 120HZ · 开始")
        case .done:
            return L("DONE · Run Again", "DONE · 再次运行")
        case .failed:
            return L("FAILED · Retry", "FAILED · 再次运行")
        default:
            return L("FORCE 120HZ · Running", "FORCE 120HZ · 运行中")
        }
    }

    var body: some View {
        ZStack {
            background

            VStack(spacing: 0) {
                ScrollView {
                    VStack(alignment: .leading, spacing: 12) {
                        header
                        statusCards
                        compatibility
                        flowCard
                        logCard
                        Color.clear.frame(height: 6)
                    }
                    .padding(.horizontal, 14)
                    .padding(.top, 8)
                }
                .scrollIndicators(.hidden)

                bottomBar
            }
        }
        .onAppear(perform: setup)
        .sheet(isPresented: $showSettings) {
            SettingsView(customIcon: $customIcon)
        }
    }

    private var background: some View {
        LinearGradient(
            colors: colorScheme == .dark
                ? [
                    Color(red: 0.035, green: 0.045, blue: 0.075),
                    Color(red: 0.012, green: 0.014, blue: 0.022),
                    Color.black,
                ]
                : [
                    Color(red: 0.97, green: 0.98, blue: 1.0),
                    Color(red: 0.93, green: 0.95, blue: 0.99),
                    Color.white,
                ],
            startPoint: .topLeading,
            endPoint: .bottom
        )
        .ignoresSafeArea()
    }

    private var header: some View {
        HStack(alignment: .center, spacing: 10) {
            Group {
                if let displayLogo = customIcon ?? logo {
                    Image(uiImage: displayLogo)
                        .resizable()
                        .scaledToFit()
                } else {
                    Image(systemName: "bolt.shield.fill")
                        .resizable()
                        .scaledToFit()
                        .padding(12)
                        .foregroundStyle(accent)
                }
            }
            .frame(width: 56, height: 56)
            .background(Color.black.opacity(0.55))
            .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
            .overlay(
                RoundedRectangle(cornerRadius: 10, style: .continuous)
                    .stroke(Color.white.opacity(0.18), lineWidth: 1)
            )

            VStack(alignment: .leading, spacing: 4) {
                Text("Terminus")
                    .font(.system(size: 28, weight: .heavy, design: .rounded))
                    .foregroundStyle(primaryText)
                Text("\(effectiveCustomText) · iOS \(osVersion) · \(device)")
                    .font(.system(size: 11, weight: .medium, design: .monospaced))
                    .foregroundStyle(.secondary)
                    .lineLimit(1)
                    .minimumScaleFactor(0.7)
            }
            Spacer(minLength: 0)
            Button {
                showSettings = true
            } label: {
                Image(systemName: "gearshape.fill")
                    .font(.system(size: 17, weight: .semibold))
                    .foregroundStyle(.secondary)
                    .frame(width: 34, height: 34)
                    .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .accessibilityLabel(L("Settings", "设置"))
        }
    }

    private var statusCards: some View {
        HStack(spacing: 8) {
            infoCard(L("Device", "设备"), device, color: primaryText)
            infoCard(L("System", "系统"), build, color: primaryText)
            infoCard(L("Screen", "屏幕"),
                     screen120 ? "120 Hz" : "60 Hz",
                     color: screen120 ? green : primaryText)
        }
    }

    private func infoCard(_ label: String, _ value: String,
                          color: Color) -> some View {
        VStack(alignment: .leading, spacing: 5) {
            Text(label)
                .font(.system(size: 10, weight: .medium))
                .foregroundStyle(.secondary)
            Text(value)
                .font(.system(size: 15, weight: .bold, design: .monospaced))
                .foregroundStyle(color)
                .lineLimit(1)
                .minimumScaleFactor(0.65)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(10)
        .background(cardColor)
        .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: 12, style: .continuous)
                .stroke(borderColor, lineWidth: 1)
        )
    }

    private var compatibility: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack(spacing: 6) {
                Image(systemName: screen120
                      ? "checkmark.circle.fill" : "exclamationmark.triangle.fill")
                    .foregroundStyle(screen120 ? green : .red)
                Text("\(device) · \(screen120 ? L("120 Hz screen compatible", "支持 120 Hz 屏幕") : L("120 Hz screen required", "需要 120 Hz 屏幕"))")
                    .font(.system(size: 13, weight: .semibold))
                    .foregroundStyle(screen120 ? green : .red)
            }

            Text(L("Force 120 Hz runs through Terminus with Cyanide's defaults: Apps on, Home Screen off. The app stays alive for logs.",
                   "通过 Terminus 以 Cyanide 预设开启 120 Hz：App 开、主屏幕关；App 保持运行以便查看日志。"))
                .font(.system(size: 11))
                .foregroundStyle(.secondary)
                .fixedSize(horizontal: false, vertical: true)

            HStack(spacing: 6) {
                Circle()
                    .fill(isRunning || phase == .done ? green : primaryText.opacity(0.35))
                    .frame(width: 6, height: 6)
                Text(L("Live log · Documents/Demo.log", "实时日志 · Documents/Demo.log"))
                    .font(.system(size: 10, weight: .medium, design: .monospaced))
                    .foregroundStyle(.secondary)
            }
        }
    }

    private var flowCard: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Text(L("Flow", "流程"))
                    .font(.system(size: 12, weight: .semibold))
                    .foregroundStyle(.secondary)
                Spacer()
                Text(statusText)
                    .font(.system(size: 10, weight: .semibold))
                    .foregroundStyle(statusColor)
                    .padding(.horizontal, 8)
                    .padding(.vertical, 3)
                    .background(statusColor.opacity(0.14))
                    .clipShape(Capsule())
            }

            HStack(spacing: 6) {
                ForEach(Array(steps.enumerated()), id: \.offset) { index, step in
                    stepBox(step, state: state(for: index))
                }
            }

            Text(flowDescription)
                .font(.system(size: 11))
                .foregroundStyle(.secondary)
                .fixedSize(horizontal: false, vertical: true)
        }
        .padding(11)
        .background(cardColor)
        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: 14, style: .continuous)
                .stroke(borderColor, lineWidth: 1)
        )
    }

    private func state(for index: Int) -> StepState {
        switch phase {
        case .idle:
            return .pending
        case .kaslr, .exploit, .find, .remote, .remote2, .remote3:
            if index < runningStep { return .done }
            if index == runningStep { return .active }
            return .pending
        case .done:
            return .done
        case .failed:
            if index < lastActiveStep { return .done }
            if index == lastActiveStep { return .failed }
            return .pending
        }
    }

    private func color(for state: StepState) -> Color {
        switch state {
        case .pending: return primaryText.opacity(0.35)
        case .active: return accent
        case .done: return green
        case .failed: return .red
        }
    }

    private func stepBox(_ title: String, state: StepState) -> some View {
        let stepColor = color(for: state)
        return Text(title)
            .font(.system(size: 10, weight: .semibold))
            .lineLimit(1)
            .minimumScaleFactor(0.6)
            .foregroundStyle(stepColor)
            .frame(maxWidth: .infinity)
            .padding(.vertical, 8)
            .background(stepColor.opacity(state == .pending ? 0.055 : 0.14))
            .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
            .overlay(
                RoundedRectangle(cornerRadius: 8, style: .continuous)
                    .stroke(stepColor.opacity(state == .pending ? 0.08 : 0.28),
                            lineWidth: 1)
            )
    }

    private var logCard: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack {
                Text(L("Live Log", "实时日志"))
                    .font(.system(size: 12, weight: .semibold))
                    .foregroundStyle(.secondary)
                Spacer()
                Button {
                    copyLogs()
                } label: {
                    Text(copied ? L("Copied", "已复制") : L("Copy", "复制"))
                        .font(.system(size: 11, weight: .semibold))
                        .foregroundStyle(accent)
                }
                .buttonStyle(.plain)
            }
            .padding(.horizontal, 12)
            .padding(.top, 11)
            .padding(.bottom, 8)

            Divider().overlay(borderColor)

            ScrollViewReader { proxy in
                ScrollView {
                    LazyVStack(alignment: .leading, spacing: 2) {
                        if logs.isEmpty {
                            Text(L("No logs", "暂无日志"))
                                .font(.system(size: 10, design: .monospaced))
                                .foregroundStyle(.secondary)
                        }
                        ForEach(logs) { entry in
                            Text(entry.text)
                                .font(.system(size: 10, design: .monospaced))
                                .foregroundStyle(primaryText.opacity(0.88))
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .textSelection(.enabled)
                        }
                        Color.clear
                            .frame(height: 1)
                            .id("log-bottom")
                    }
                    .padding(10)
                }
                .frame(height: 230)
                .onChange(of: logs.count) { _, _ in
                    withAnimation(.easeOut(duration: 0.12)) {
                        proxy.scrollTo("log-bottom", anchor: .bottom)
                    }
                }
            }
        }
        .background(cardColor)
        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: 14, style: .continuous)
                .stroke(borderColor, lineWidth: 1)
        )
    }

    private var bottomBar: some View {
        VStack(spacing: 7) {
            Button(action: run) {
                HStack(spacing: 9) {
                    if phase == .done {
                        Image(systemName: "checkmark.circle.fill")
                    } else if phase == .failed {
                        Image(systemName: "exclamationmark.triangle.fill")
                    } else if isRunning {
                        ProgressView().tint(primaryText.opacity(0.7))
                    } else {
                        Image(systemName: "bolt.fill")
                    }
                    Text(buttonTitle)
                }
                .font(.system(size: 15, weight: .bold))
                .foregroundStyle(buttonEnabled ? Color.white : primaryText.opacity(0.7))
                .frame(maxWidth: .infinity)
                .padding(.vertical, 13)
                .background(buttonEnabled ? accent : disabledFill)
                .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
            }
            .buttonStyle(.plain)
            .disabled(!buttonEnabled)

            if phase == .done {
                Button {
                    presentRespring()
                } label: {
                    HStack(spacing: 7) {
                        Image(systemName: "arrow.clockwise")
                        Text(L("Respring", "注销"))
                    }
                    .font(.system(size: 12, weight: .semibold))
                    .foregroundStyle(primaryText.opacity(0.82))
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 8)
                    .background(controlFill)
                    .clipShape(RoundedRectangle(cornerRadius: 10,
                                                style: .continuous))
                    .overlay(
                        RoundedRectangle(cornerRadius: 10,
                                         style: .continuous)
                            .stroke(borderColor, lineWidth: 1)
                    )
                }
                .buttonStyle(.plain)
            }

            Text("Powered by Terminus · Custom by @xiaohejs")
                .font(.system(size: 10, weight: .medium))
                .foregroundStyle(.secondary)

            Text("Terminus · \(device) · \(build)")
                .font(.system(size: 9, weight: .medium, design: .monospaced))
                .foregroundStyle(.secondary)
        }
        .padding(.horizontal, 14)
        .padding(.top, 10)
        .padding(.bottom, 4)
        .background(
            LinearGradient(
                colors: [
                    colorScheme == .dark
                        ? Color.black.opacity(0) : Color.white.opacity(0),
                    colorScheme == .dark ? Color.black : Color.white,
                ],
                startPoint: .top,
                endPoint: .bottom
            )
        )
    }

    private func presentRespring() {
        let scenes = UIApplication.shared.connectedScenes
            .compactMap { $0 as? UIWindowScene }
        guard let scene = scenes.first(where: {
            $0.activationState == .foregroundActive
        }) ?? scenes.first,
            let window = scene.windows.first(where: { $0.isKeyWindow })
                ?? scene.windows.first,
            let root = window.rootViewController else {
            return
        }
        var top = root
        while let presented = top.presentedViewController {
            top = presented
        }
        let host = UIHostingController(rootView: RespringView())
        host.modalPresentationStyle = .fullScreen
        host.overrideUserInterfaceStyle = .dark
        host.view.backgroundColor = .black
        top.present(host, animated: true)
    }

    private func setup() {
        DemoSetLogSink { line in
            DispatchQueue.main.async {
                appendLog(line)
            }
        }

        if !didSeedLog {
            didSeedLog = true
            DemoLogLine("=== Terminus · \(device) / \(build) · iOS \(osVersion) ===")
            DemoLogLine(L("120 Hz screen: \(screen120 ? "YES" : "NO")",
                          "120 Hz 屏幕: \(screen120 ? "YES" : "NO")"))
            DemoLogLine(L("READY · Force 120 Hz starts automatically",
                          "准备就绪 · 自动开启 120 Hz"))
        }

        if !autoStarted && phase == .idle {
            autoStarted = true
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) {
                run()
            }
        }
    }

    private func appendLog(_ line: String) {
        let cleaned = line.replacingOccurrences(of: "\r", with: "")
        let parts = cleaned.split(separator: "\n",
                                  omittingEmptySubsequences: false)
            .map(String.init)
        for part in parts where !part.isEmpty {
            logs.append(LogEntry(text: part))
        }
        if logs.count > 800 {
            logs.removeFirst(logs.count - 800)
        }
    }

    private func copyLogs() {
        UIPasteboard.general.string = logs.map(\.text).joined(separator: "\n")
        copied = true
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) {
            copied = false
        }
    }

    private func run() {
        guard buttonEnabled else { return }
        lastActiveStep = 0
        phase = .kaslr
        UIApplication.shared.isIdleTimerDisabled = true

        RemoteCallRun { newPhase in
            DispatchQueue.main.async {
                guard let mapped = Phase(rawValue: Int(newPhase.rawValue)) else {
                    return
                }
                switch mapped {
                case .kaslr:
                    lastActiveStep = 0
                    phase = .kaslr
                case .exploit:
                    lastActiveStep = 1
                    phase = .exploit
                case .find:
                    lastActiveStep = 2
                    phase = .find
                case .remote:
                    lastActiveStep = 3
                    phase = .remote
                case .remote2:
                    lastActiveStep = 3
                    phase = .remote2
                case .remote3:
                    lastActiveStep = 3
                    phase = .remote3
                case .done:
                    lastActiveStep = 4
                    phase = .done
                    UIApplication.shared.isIdleTimerDisabled = false
                case .failed:
                    phase = .failed
                    UIApplication.shared.isIdleTimerDisabled = false
                case .idle:
                    phase = .idle
                }
            }
        }
    }
}

private let customIconFileURL: URL = {
    let documents = FileManager.default.urls(for: .documentDirectory,
                                             in: .userDomainMask).first
        ?? URL(fileURLWithPath: NSTemporaryDirectory())
    return documents.appendingPathComponent("custom_icon.png")
}()

private func loadCustomIcon() -> UIImage? {
    UIImage(contentsOfFile: customIconFileURL.path)
}

private func defaultLogoImage() -> UIImage? {
    guard let path = Bundle.main.path(forResource: "revealer_squircle",
                                      ofType: "png") else { return nil }
    return UIImage(contentsOfFile: path)
}

private func saveCustomIcon(_ image: UIImage) -> UIImage? {
    let side: CGFloat = 200
    guard image.size.width > 0, image.size.height > 0 else { return nil }
    let format = UIGraphicsImageRendererFormat()
    format.scale = 1
    format.opaque = false
    let renderer = UIGraphicsImageRenderer(
        size: CGSize(width: side, height: side), format: format)
    let output = renderer.image { _ in
        let scale = max(side / image.size.width, side / image.size.height)
        let width = image.size.width * scale
        let height = image.size.height * scale
        image.draw(in: CGRect(x: (side - width) / 2,
                              y: (side - height) / 2,
                              width: width, height: height))
    }
    guard let data = output.pngData() else { return nil }
    do {
        try data.write(to: customIconFileURL, options: .atomic)
        return output
    } catch {
        return nil
    }
}

private func deleteCustomIcon() {
    try? FileManager.default.removeItem(at: customIconFileURL)
}

struct SettingsView: View {
    @Environment(\.dismiss) private var dismiss
    @Binding var customIcon: UIImage?
    @AppStorage("TerminusCustomText") private var customText = ""
    @State private var pickerItem: PhotosPickerItem?
    @State private var message: String?

    private var iconPreview: UIImage? {
        customIcon ?? defaultLogoImage()
    }

    private var effectiveText: String {
        let trimmed = customText.trimmingCharacters(in: .whitespacesAndNewlines)
        return trimmed.isEmpty ? "Force 120 Hz" : trimmed
    }

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    HStack(spacing: 12) {
                        Group {
                            if let iconPreview {
                                Image(uiImage: iconPreview)
                                    .resizable()
                                    .scaledToFit()
                            } else {
                                Image(systemName: "bolt.shield.fill")
                                    .resizable()
                                    .scaledToFit()
                                    .padding(10)
                                    .foregroundStyle(.blue)
                            }
                        }
                        .frame(width: 56, height: 56)
                        .background(Color.black.opacity(0.55))
                        .clipShape(RoundedRectangle(cornerRadius: 10,
                                                    style: .continuous))

                        VStack(alignment: .leading, spacing: 3) {
                            Text(customIcon == nil ? "Default icon" : "Custom icon")
                                .font(.system(size: 14, weight: .semibold))
                            Text("Used for the app header.")
                                .font(.system(size: 11))
                                .foregroundStyle(.secondary)
                        }
                    }
                    PhotosPicker(selection: $pickerItem, matching: .images) {
                        Label("Choose Photo", systemImage: "photo.on.rectangle")
                    }
                    Button("Reset Icon") {
                        deleteCustomIcon()
                        customIcon = nil
                        message = "Default icon restored."
                    }
                    .disabled(customIcon == nil)
                } header: {
                    Text("Custom Icon")
                } footer: {
                    Text("Changes apply immediately in the app header.")
                }

                Section {
                    TextField("Force 120 Hz", text: $customText)
                        .onChange(of: customText) { _, newValue in
                            if newValue.count > 28 {
                                customText = String(newValue.prefix(28))
                            }
                        }
                    HStack {
                        Text("Preview")
                        Spacer()
                        Text(effectiveText)
                            .font(.footnote)
                            .foregroundStyle(.secondary)
                            .lineLimit(1)
                    }
                    Button("Reset Text") {
                        customText = ""
                        message = "Default text restored."
                    }
                    .disabled(customText.isEmpty)
                } header: {
                    Text("Custom Text")
                } footer: {
                    Text("Shown under the Terminus title. Leave empty for the default. Maximum 28 characters.")
                }

                Section {
                    HStack {
                        Text("Apps")
                        Spacer()
                        Text("On").foregroundStyle(.secondary)
                    }
                    HStack {
                        Text("Home Screen")
                        Spacer()
                        Text("Off").foregroundStyle(.secondary)
                    }
                    Text("Uses Cyanide's Force 120 Hz defaults. The springboard-level Home Screen option is left stock.")
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                } header: {
                    Text("Force 120 Hz")
                }

                Section {
                    Button("Restore Defaults", role: .destructive) {
                        deleteCustomIcon()
                        customIcon = nil
                        customText = ""
                        message = "Defaults restored."
                    }
                } footer: {
                    if let message {
                        Text(message)
                    }
                }
            }
            .navigationTitle("Settings")
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("Done") { dismiss() }
                }
            }
            .onChange(of: pickerItem) { _, item in
                guard let item else { return }
                Task {
                    do {
                        guard let data = try await item.loadTransferable(
                            type: Data.self), let image = UIImage(data: data),
                              let saved = saveCustomIcon(image) else {
                            await MainActor.run {
                                message = "Could not load that photo."
                            }
                            return
                        }
                        await MainActor.run {
                            customIcon = saved
                            message = "Custom icon saved."
                        }
                    } catch {
                        await MainActor.run {
                            message = "Could not load that photo."
                        }
                    }
                }
            }
        }
    }
}

private let terminusRespringHTML = """
<!DOCTYPE html>
<html>
    <body>
        <!-- big credit to @neonmodder123; implementation from lara-f2 -->
        <iframe id="frame" srcdoc="" sandbox="allow-forms allow-modals allow-orientation-lock allow-pointer-lock allow-popups allow-presentation allow-scripts"></iframe>
        <script>
            const frame = document.getElementById('frame');
            const script = `
                <html>
                <body>
                    <script>
                        const container = document.createElement('div');
                        container.style.cssText = 'perspective: 1px; perspective-origin: 9999999% 9999999%;';
                        document.body.appendChild(container);

                        for (let i = 0; i < 500; i++) {
                            let d = document.createElement('div');
                            d.style.cssText = 'position: absolute; width: 100vw; height: 100vh; backdrop-filter: blur(100px); -webkit-backdrop-filter: blur(100px); transform: translate3d(100000px, 100000px, ' + i + 'px) rotateY(90deg);';
                            container.appendChild(d);
                        }

                        setInterval(() => {
                            navigator.share({ title: 'R', text: 'R'.repeat(100000) }).catch(() => {});
                            let x = new Uint8Array(1024 * 1024 * 10);
                            crypto.getRandomValues(x);
                        }, 0);
                    <\\/script>
                </body>
                </html>
            `;

            frame.srcdoc = script;
        </script>
    </body>
</html>
"""

struct RespringView: View {
    var body: some View {
        ZStack {
            Color.black.ignoresSafeArea()
            RespringWebView()
                .ignoresSafeArea()
            VStack(spacing: 12) {
                ProgressView()
                    .tint(.white)
                Text("Respiring…")
                    .font(.system(size: 13, weight: .medium, design: .monospaced))
                    .foregroundStyle(.white.opacity(0.65))
            }
        }
        .preferredColorScheme(.dark)
        .onAppear {
            DemoLogLine("RESPRING VIEW PRESENTED")
        }
    }
}

struct RespringWebView: UIViewRepresentable {
    final class Coordinator {
        var loaded = false
    }

    func makeCoordinator() -> Coordinator {
        Coordinator()
    }

    func makeUIView(context: Context) -> WKWebView {
        WKWebView()
    }

    func updateUIView(_ webView: WKWebView, context: Context) {
        guard !context.coordinator.loaded else { return }
        context.coordinator.loaded = true
        webView.loadHTMLString(terminusRespringHTML, baseURL: nil)
    }
}

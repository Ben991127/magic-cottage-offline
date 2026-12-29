import SwiftUI
import WebKit

@main
struct MagicCottageApp: App {
    var body: some Scene {
        WindowGroup {
            CottageView()
                .background(Color(red: 0.16, green: 0.09, blue: 0.055).ignoresSafeArea())
                .preferredColorScheme(.dark)
        }
    }
}

private struct CottageView: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> CottageController {
        CottageController()
    }

    func updateUIViewController(_ controller: CottageController, context: Context) {
        // Resizing the window or opening the keyboard must not reload a draft.
    }
}

private final class CottageController: UIViewController, WKNavigationDelegate {
    private let entry = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "Cottage")
    private let exports = CottageExports()

    override func loadView() {
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .default()
        configuration.allowsInlineMediaPlayback = true
        // Music cues can start well after the performer presses Play.
        configuration.mediaTypesRequiringUserActionForPlayback = []

        let browser = WKWebView(frame: .zero, configuration: configuration)
        browser.navigationDelegate = self
        browser.isOpaque = false
        browser.backgroundColor = .clear
        browser.scrollView.contentInsetAdjustmentBehavior = .never
        browser.scrollView.bounces = false
        view = browser
        exports.presenter = self

        guard let entry else {
            showLoadError()
            return
        }
        browser.loadFileURL(entry, allowingReadAccessTo: entry.deletingLastPathComponent())
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
        guard let url = action.request.url else { return .cancel }
        if action.targetFrame?.isMainFrame == true, url.isFileURL,
           url.standardizedFileURL.path == entry?.standardizedFileURL.path {
            return .allow
        }
        guard action.sourceFrame.isMainFrame else { return .cancel }
        if action.shouldPerformDownload, url.scheme == "blob" {
            return .download
        }
        if action.navigationType == .linkActivated,
           let scheme = url.scheme?.lowercased(), ["https", "http"].contains(scheme),
           url.host != nil, url.user == nil, url.password == nil {
            UIApplication.shared.open(url, options: [:], completionHandler: nil)
        }
        return .cancel
    }

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
        download.delegate = exports
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        if (error as NSError).code != NSURLErrorCancelled { showLoadError() }
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        if let entry {
            webView.loadFileURL(entry, allowingReadAccessTo: entry.deletingLastPathComponent())
        }
    }

    private func showLoadError() {
        let message = UILabel()
        message.text = "小屋未能打开，请检查安装包内的离线资源。"
        message.numberOfLines = 0
        message.textAlignment = .center
        message.textColor = .white
        view = message
    }
}

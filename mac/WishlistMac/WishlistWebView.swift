import AppKit
import SwiftUI
import WebKit
import WidgetKit

/// Shows the wishlist website, built into the app, in the window.
struct WishlistWebView: NSViewRepresentable {

    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeNSView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(BundledFiles(), forURLScheme: BundledFiles.scheme)
        config.userContentController.add(context.coordinator, name: "wishlistWidget")

        let webView = WKWebView(frame: .zero, configuration: config)
        // A list the phone sent over Bluetooth goes to the page, which combines it with this one.
        context.coordinator.bluetooth.onReceive = { [weak webView] payload in
            guard let data = try? JSONSerialization.data(withJSONObject: payload, options: .fragmentsAllowed),
                let argument = String(data: data, encoding: .utf8)
            else { return }
            webView?.evaluateJavaScript("window.wishlistSync?.receive(\(argument))")
        }
        webView.navigationDelegate = context.coordinator
        webView.uiDelegate = context.coordinator
        webView.load(URLRequest(url: URL(string: "\(BundledFiles.scheme)://app/")!))
        return webView
    }

    func updateNSView(_ webView: WKWebView, context: Context) {}

    @MainActor
    final class Coordinator: NSObject, WKScriptMessageHandler, WKNavigationDelegate, WKUIDelegate,
        WKDownloadDelegate
    {
        let bluetooth = BluetoothSync()

        // The page sends the list after every change: a short one for the widget,
        // and the full one for the phone to sync with.
        func userContentController(
            _ controller: WKUserContentController, didReceive message: WKScriptMessage
        ) {
            guard let body = message.body as? [String: Any] else { return }
            if let wishes = body["wishes"] as? [Any],
                let data = try? JSONSerialization.data(withJSONObject: wishes)
            {
                WishStore.defaults.set(data, forKey: WishStore.key)
                WidgetCenter.shared.reloadAllTimelines()
            }
            if let sync = body["sync"] as? String {
                bluetooth.payload = Data(sync.utf8)
            }
        }

        // "Download backup" saves a file.
        func webView(
            _ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction
        ) async -> WKNavigationActionPolicy {
            navigationAction.shouldPerformDownload ? .download : .allow
        }

        func webView(
            _ webView: WKWebView, navigationAction: WKNavigationAction,
            didBecome download: WKDownload
        ) {
            download.delegate = self
        }

        func download(
            _ download: WKDownload, decideDestinationUsing response: URLResponse,
            suggestedFilename: String
        ) async -> URL? {
            let panel = NSSavePanel()
            panel.nameFieldStringValue = suggestedFilename
            return panel.runModal() == .OK ? panel.url : nil
        }

        // "Add photo" and "Restore backup" pick a file.
        func webView(
            _ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters,
            initiatedByFrame frame: WKFrameInfo
        ) async -> [URL]? {
            let panel = NSOpenPanel()
            panel.allowsMultipleSelection = parameters.allowsMultipleSelection
            panel.canChooseDirectories = false
            return panel.runModal() == .OK ? panel.urls : nil
        }
    }
}

/// Serves the built website from inside the app, at wishlist://app/.
final class BundledFiles: NSObject, WKURLSchemeHandler {
    static let scheme = "wishlist"

    private let root = Bundle.main.resourceURL!.appendingPathComponent("dist").standardizedFileURL

    private static let types = [
        "html": "text/html", "js": "text/javascript", "css": "text/css", "json": "application/json",
        "webmanifest": "application/manifest+json", "svg": "image/svg+xml", "png": "image/png",
        "jpg": "image/jpeg", "webp": "image/webp", "avif": "image/avif", "woff2": "font/woff2",
    ]

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return }
        let path = url.path.isEmpty || url.path == "/" ? "index.html" : String(url.path.dropFirst())
        let file = root.appendingPathComponent(path).standardizedFileURL

        // Never serve anything outside the website folder.
        guard file.path.hasPrefix(root.path + "/"), let data = try? Data(contentsOf: file) else {
            task.didReceive(
                HTTPURLResponse(url: url, statusCode: 404, httpVersion: "HTTP/1.1", headerFields: nil)!)
            task.didFinish()
            return
        }
        let type = Self.types[file.pathExtension.lowercased()] ?? "application/octet-stream"
        task.didReceive(
            HTTPURLResponse(
                url: url, statusCode: 200, httpVersion: "HTTP/1.1",
                headerFields: ["Content-Type": type, "Content-Length": String(data.count)])!)
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}

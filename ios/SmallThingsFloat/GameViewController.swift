import UIKit
import WebKit

/// Hosts the game. Everything it loads ships inside the app; it never touches the network.
final class GameViewController: UIViewController, WKNavigationDelegate, WKScriptMessageHandler {
    private static let saveKey = "save"
    private var webView: WKWebView!
    private let soft = UIImpactFeedbackGenerator(style: .soft)
    private let light = UIImpactFeedbackGenerator(style: .light)
    private let medium = UIImpactFeedbackGenerator(style: .medium)
    private let heavy = UIImpactFeedbackGenerator(style: .heavy)
    private let notice = UINotificationFeedbackGenerator()

    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { [.bottom] }

    override func viewDidLoad() {
        super.viewDidLoad()
        let night = UIColor(red: 0.02, green: 0.027, blue: 0.051, alpha: 1)
        view.backgroundColor = night

        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.userContentController.add(WeakHandler(self), name: "game")
        installSave(in: config.userContentController)

        webView = WKWebView(frame: view.bounds, configuration: config)
        webView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        webView.navigationDelegate = self
        webView.isOpaque = false
        webView.backgroundColor = night
        webView.scrollView.backgroundColor = night
        webView.scrollView.isScrollEnabled = false
        webView.scrollView.bounces = false
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.allowsLinkPreview = false
        view.addSubview(webView)
        load()
    }

    private func load() {
        guard let page = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "Web") else {
            assertionFailure("Web/index.html is missing from the app bundle")
            return
        }
        webView.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
    }

    /// Hands the saved progress to the page before any of its own code runs.
    private func installSave(in controller: WKUserContentController) {
        controller.removeAllUserScripts()
        guard let json = UserDefaults.standard.string(forKey: Self.saveKey),
              let data = json.data(using: .utf8),
              (try? JSONSerialization.jsonObject(with: data)) is [String: Any] else { return }
        controller.addUserScript(WKUserScript(source: "window.__SAVE = \(json);",
                                              injectionTime: .atDocumentStart, forMainFrameOnly: true))
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any] else { return }
        if let json = body["save"] as? String { UserDefaults.standard.set(json, forKey: Self.saveKey) }
        switch body["haptic"] as? String {
        case "soft": soft.impactOccurred(intensity: 0.6)
        case "light": light.impactOccurred(intensity: 0.7)
        case "medium": medium.impactOccurred()
        case "heavy": heavy.impactOccurred()
        case "success": notice.notificationOccurred(.success)
        default: break
        }
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(action.request.url?.isFileURL == true ? .allow : .cancel)
    }

    /// iOS can reclaim the page's memory in the background; pick up again from the last save.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        installSave(in: webView.configuration.userContentController)
        load()
    }
}

/// WKUserContentController keeps a strong reference to its handler; this breaks the cycle.
private final class WeakHandler: NSObject, WKScriptMessageHandler {
    weak var target: WKScriptMessageHandler?
    init(_ target: WKScriptMessageHandler) { self.target = target }
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        target?.userContentController(controller, didReceive: message)
    }
}

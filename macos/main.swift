import Cocoa
import WebKit
import UniformTypeIdentifiers

/// Serve i file dell'editor dal pacchetto dell'app: un'origine fissa mantiene stabili le mappe salvate.
final class WebFiles: NSObject, WKURLSchemeHandler {
    let root = Bundle.main.resourceURL!.appendingPathComponent("web").standardizedFileURL
    func webView(_ w: WKWebView, start task: WKURLSchemeTask) {
        let url = task.request.url!
        let file = root.appendingPathComponent(url.path == "/" ? "index.html" : url.path).standardizedFileURL
        guard file.path.hasPrefix(root.path + "/"), let data = try? Data(contentsOf: file) else {
            task.didFailWithError(URLError(.fileDoesNotExist)); return
        }
        let mime = ["html": "text/html", "css": "text/css", "js": "text/javascript"][file.pathExtension] ?? "application/octet-stream"
        task.didReceive(URLResponse(url: url, mimeType: mime, expectedContentLength: data.count, textEncodingName: "utf-8"))
        task.didReceive(data); task.didFinish()
    }
    func webView(_ w: WKWebView, stop task: WKURLSchemeTask) {}
}

final class App: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
    var window: NSWindow!, web: WKWebView!

    func applicationDidFinishLaunching(_ n: Notification) {
        let conf = WKWebViewConfiguration()
        conf.setURLSchemeHandler(WebFiles(), forURLScheme: "dedalo")
        web = WKWebView(frame: .zero, configuration: conf)
        web.navigationDelegate = self; web.uiDelegate = self
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1440, height: 900), styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        window.title = "Dedalo"; window.minSize = NSSize(width: 760, height: 560); window.appearance = NSAppearance(named: .darkAqua)
        window.contentView = web; window.center(); window.setFrameAutosaveName("Dedalo"); window.isReleasedWhenClosed = false
        window.makeKeyAndOrderFront(nil); window.makeFirstResponder(web); NSApp.activate(ignoringOtherApps: true)
        web.load(URLRequest(url: URL(string: "dedalo://app/")!))
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ a: NSApplication) -> Bool { true }

    // Solo le pagine dell'editor; i file generati passano dalla finestra di salvataggio.
    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if a.shouldPerformDownload { decisionHandler(.download) } else { decisionHandler(a.request.url?.scheme == "dedalo" ? .allow : .cancel) }
    }
    func webView(_ w: WKWebView, navigationAction: WKNavigationAction, didBecome d: WKDownload) { d.delegate = self }
    func download(_ d: WKDownload, decideDestinationUsing r: URLResponse, suggestedFilename name: String, completionHandler: @escaping (URL?) -> Void) {
        let p = NSSavePanel(); p.nameFieldStringValue = name; p.canCreateDirectories = true
        p.beginSheetModal(for: window) { ok in
            guard ok == .OK, let url = p.url else { return completionHandler(nil) }
            try? FileManager.default.removeItem(at: url) // sostituzione già confermata nel pannello
            completionHandler(url)
        }
    }
    func download(_ d: WKDownload, didFailWithError e: Error, resumeData: Data?) {
        if (e as NSError).code == NSURLErrorCancelled { return }
        let a = NSAlert(error: e); a.messageText = "Salvataggio non riuscito"; a.beginSheetModal(for: window)
    }
    func webView(_ w: WKWebView, runOpenPanelWith p: WKOpenPanelParameters, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        // Una mappa è un solo file JSON; gli asset di Unreal arrivano da più file o da una cartella.
        let o = NSOpenPanel(); o.allowsMultipleSelection = p.allowsMultipleSelection
        if p.allowsDirectories { o.canChooseDirectories = true; o.canChooseFiles = false; o.allowsMultipleSelection = false }
        else if !p.allowsMultipleSelection { o.allowedContentTypes = [.json] }
        o.beginSheetModal(for: window) { completionHandler($0 == .OK ? o.urls : nil) }
    }
}

func menuBar() -> NSMenu {
    let bar = NSMenu()
    func add(_ title: String, _ items: [(String, String, String)]) {
        let m = NSMenu(title: title), top = NSMenuItem(); top.submenu = m; bar.addItem(top)
        for (t, s, k) in items { m.addItem(t.isEmpty ? .separator() : NSMenuItem(title: t, action: Selector((s)), keyEquivalent: k)) }
    }
    add("Dedalo", [("Informazioni su Dedalo", "orderFrontStandardAboutPanel:", ""), ("", "", ""), ("Nascondi Dedalo", "hide:", "h"), ("", "", ""), ("Esci da Dedalo", "terminate:", "q")])
    add("Modifica", [("Annulla", "undo:", "z"), ("Ripeti", "redo:", "Z"), ("", "", ""), ("Taglia", "cut:", "x"), ("Copia", "copy:", "c"), ("Incolla", "paste:", "v"), ("Seleziona tutto", "selectAll:", "a")])
    add("Finestra", [("Riduci a icona", "performMiniaturize:", "m"), ("Chiudi", "performClose:", "w"), ("Schermo intero", "toggleFullScreen:", "")])
    return bar
}

let app = NSApplication.shared, delegate = App()
app.setActivationPolicy(.regular); app.delegate = delegate; app.mainMenu = menuBar(); app.run()

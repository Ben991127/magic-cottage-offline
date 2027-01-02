import UIKit
import WebKit

// The web client creates local Blob downloads for backups and CSV templates.
// Give Files a private copy, then remove our temporary copy even on cancellation.
@MainActor
final class CottageExports: NSObject, WKDownloadDelegate, UIDocumentPickerDelegate {
    weak var presenter: UIViewController?
    private var current: WKDownload?
    private var file: URL?

    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse,
                  suggestedFilename: String) async -> URL? {
        let name = (suggestedFilename as NSString).lastPathComponent
        guard current == nil,
              ["csv", "mcbak"].contains((name as NSString).pathExtension.lowercased()) else {
            showError()
            return nil
        }

        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        do {
            try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: false)
            current = download
            file = directory.appendingPathComponent(name)
            return file
        } catch {
            showError()
            return nil
        }
    }

    func downloadDidFinish(_ download: WKDownload) {
        guard current === download else { return }
        guard let file, let presenter, presenter.presentedViewController == nil else {
            cleanUp()
            showError()
            return
        }
        let picker = UIDocumentPickerViewController(forExporting: [file], asCopy: true)
        picker.delegate = self
        presenter.present(picker, animated: true)
    }

    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        guard current === download else { return }
        cleanUp()
        showError()
    }

    func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
        cleanUp()
    }

    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        cleanUp()
    }

    private func cleanUp() {
        if let file { try? FileManager.default.removeItem(at: file.deletingLastPathComponent()) }
        file = nil
        current = nil
    }

    private func showError() {
        guard let presenter, presenter.presentedViewController == nil else { return }
        let alert = UIAlertController(title: "未能导出文件", message: "请稍后重试，并确认设备有足够的存储空间。",
                                      preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "好", style: .default))
        presenter.present(alert, animated: true)
    }
}

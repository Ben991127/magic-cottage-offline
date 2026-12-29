package studio.magiccottage.offline;

import android.app.Activity;
import android.content.Intent;
import android.content.ClipData;
import java.util.ArrayList;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.io.BufferedOutputStream;
import android.util.Base64;

public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final int PICK_BOOK = 117, CREATE_BACKUP = 118;
    private final BackupWriter backup = new BackupWriter();
    private WebView web;
    private ValueCallback<Uri[]> pending;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(0xff321a0f);
        web = new WebView(this);
        web.setBackgroundColor(0xff321a0f);
        frame.addView(web);
        setContentView(frame);
        if (Build.VERSION.SDK_INT >= 35) {
            frame.setOnApplyWindowInsetsListener((view, wi) -> {
                Insets edges = wi.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(edges.left, edges.top, edges.right, edges.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        WebSettings config = web.getSettings();
        config.setJavaScriptEnabled(true);
        config.setDomStorageEnabled(true);
        config.setAllowFileAccess(false);
        config.setAllowContentAccess(false);
        // Cues can start minutes after the user pressed Play in the bundled show editor.
        config.setMediaPlaybackRequiresUserGesture(false);
        config.setTextZoom(100);
        web.setWebViewClient(new LocalFiles());
        web.addJavascriptInterface(backup, "CottageBackup");
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (pending != null) pending.onReceiveValue(null);
                pending = cb;
                boolean audio = false;
                for (String type : params.getAcceptTypes()) {
                    if (type.contains("audio/")) audio = true;
                }
                // Keep EPUB, plain text and files from providers with generic MIME types selectable.
                Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT)
                        .addCategory(Intent.CATEGORY_OPENABLE).setType(audio ? "audio/*" : "*/*");
                if (audio && params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) {
                    pick.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                }
                try {
                    startActivityForResult(pick, PICK_BOOK);
                } catch (android.content.ActivityNotFoundException ex) {
                    pending.onReceiveValue(null);
                    pending = null;
                }
                return true;
            }
        });
        web.loadUrl("https://" + HOST + "/index.html");
    }

    // Local assets are the only permitted resources. User-selected links open in a separate app.
    private final class LocalFiles extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (request.isForMainFrame() && ("https://" + HOST + "/index.html").equals(uri.toString())) return false;
            if (request.isForMainFrame() && request.hasGesture() && uri.getHost() != null
                    && !HOST.equalsIgnoreCase(uri.getHost()) && uri.getUserInfo() == null
                    && ("https".equals(uri.getScheme()) || "http".equals(uri.getScheme()))) {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE));
                } catch (android.content.ActivityNotFoundException | SecurityException ex) {
                    Toast.makeText(MainActivity.this, "没有可打开此链接的应用", Toast.LENGTH_SHORT).show();
                }
            }
            return true;
        }
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest request) {
            Uri uri = request.getUrl();
            String path = uri.getPath();
            if (HOST.equals(uri.getHost()) && "https".equals(uri.getScheme())
                    && uri.getUserInfo() == null && uri.getPort() == -1 && "GET".equals(request.getMethod())
                    && path != null && path.startsWith("/") && !path.contains("..")) {
                String file = path.substring(1);
                String mime = file.endsWith(".js") ? "application/javascript"
                        : file.endsWith(".css") ? "text/css"
                        : file.endsWith(".svg") ? "image/svg+xml"
                        : file.endsWith(".png") ? "image/png" : "text/html";
                try {
                    return new WebResourceResponse(mime, "UTF-8", getAssets().open(file));
                } catch (IOException ignored) {}
            }
            return new WebResourceResponse("text/plain", "UTF-8", 404, "Missing", null,
                    new ByteArrayInputStream(new byte[0]));
        }
    }

    // Only a document explicitly created through the Android picker is writable.
    // All file I/O runs on WebView's bridge thread in bounded chunks.
    public final class BackupWriter {
        private boolean choosing;
        private Uri target;
        private OutputStream output;
        private long remaining;

        @JavascriptInterface public synchronized boolean begin(String filename, long size) {
            if (choosing || target != null || size <= 0 || filename == null ||
                    !filename.matches("魔法小屋-[0-9]{8}-[0-9]{6}(?:-不含书籍和音乐|-不含书籍|-不含音乐|-待补文件)?\\.mcbak")) return false;
            choosing = true;
            remaining = size;
            runOnUiThread(() -> {
                if (!("https://" + HOST + "/index.html").equals(web.getUrl())) {
                    picked(null, true);
                    return;
                }
                Intent create = new Intent(Intent.ACTION_CREATE_DOCUMENT)
                        .addCategory(Intent.CATEGORY_OPENABLE)
                        .setType("application/octet-stream")
                        .putExtra(Intent.EXTRA_TITLE, filename);
                try {
                    startActivityForResult(create, CREATE_BACKUP);
                } catch (android.content.ActivityNotFoundException | SecurityException ex) {
                    picked(null, true);
                }
            });
            return true;
        }

        private synchronized void picked(Uri uri, boolean error) {
            if (!choosing) return;
            choosing = false;
            target = uri != null && "content".equals(uri.getScheme()) ? uri : null;
            int status = error ? -1 : target != null ? 1 : 0;
            web.evaluateJavascript("backup.destination(" + status + ")", null);
        }

        @JavascriptInterface public synchronized boolean append(String chunk) {
            if (target == null || chunk == null || chunk.length() > 262144) return false;
            try {
                byte[] bytes = Base64.decode(chunk, Base64.NO_WRAP);
                if (bytes.length == 0 || bytes.length > remaining) return false;
                if (output == null) {
                    OutputStream raw = getContentResolver().openOutputStream(target, "wt");
                    if (raw == null) return false;
                    output = new BufferedOutputStream(raw, 256 * 1024);
                }
                output.write(bytes);
                remaining -= bytes.length;
                return true;
            } catch (IOException | RuntimeException ex) {
                cancel();
                return false;
            }
        }

        @JavascriptInterface public synchronized boolean finish() {
            if (remaining != 0 || output == null) return false;
            try {
                output.close();
                return true;
            } catch (IOException | RuntimeException ex) {
                return false;
            } finally {
                target = null;
                output = null;
            }
        }

        @JavascriptInterface public synchronized void cancel() {
            try {
                if (output != null) output.close();
            } catch (IOException | RuntimeException ignored) {}
            output = null;
            target = null;
            choosing = false;
            remaining = 0;
        }
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request == CREATE_BACKUP) {
            Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
            backup.picked(uri, result == RESULT_OK && (uri == null || !"content".equals(uri.getScheme())));
            return;
        }
        if (request != PICK_BOOK || pending == null) return;
        ArrayList<Uri> files = new ArrayList<>();
        if (result == RESULT_OK && data != null) {
            ClipData selected = data.getClipData();
            int count = selected == null ? 1 : selected.getItemCount();
            for (int i = 0; i < count; i++) {
                Uri uri = selected == null ? data.getData() : selected.getItemAt(i).getUri();
                if (uri != null && "content".equals(uri.getScheme())) files.add(uri);
            }
        }
        pending.onReceiveValue(files.isEmpty() ? null : files.toArray(new Uri[0]));
        pending = null;
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("typeof goBack==='function' && goBack()", handled -> {
            if (!"true".equals(handled)) finish();
        });
    }

    @Override protected void onDestroy() {
        if (pending != null) pending.onReceiveValue(null);
        backup.cancel();
        web.destroy();
        super.onDestroy();
    }
}

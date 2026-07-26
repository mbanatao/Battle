package ph.com.batalla.battle;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import java.util.Locale;

public class MainActivity extends BridgeActivity {
    private static final String TRUSTED_SCHEME = "https";
    private static final String TRUSTED_HOST = "battletested.vercel.app";
    private static final String CUSTOM_SCHEME = "battle";
    private static final String CUSTOM_HOST = "open";

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        getWindow().setFlags(
            WindowManager.LayoutParams.FLAG_SECURE,
            WindowManager.LayoutParams.FLAG_SECURE
        );
        getWindow().setSoftInputMode(
            WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE
        );

        Bridge battleBridge = getBridge();
        if (battleBridge != null && battleBridge.getWebView() != null) {
            battleBridge
                .getWebView()
                .setWebViewClient(new TrustedNavigationClient(battleBridge, this));
        }

        getOnBackPressedDispatcher().addCallback(
            this,
            new OnBackPressedCallback(true) {
                @Override
                public void handleOnBackPressed() {
                    handleSafeBackNavigation();
                }
            }
        );

        handleDeepLinkIntent(getIntent());
    }

    @Override
    public void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleDeepLinkIntent(intent);
    }

    private void handleSafeBackNavigation() {
        Bridge battleBridge = getBridge();
        WebView webView = battleBridge == null ? null : battleBridge.getWebView();
        if (webView == null) {
            moveTaskToBack(true);
            return;
        }

        Uri currentUri = parseUri(webView.getUrl());
        String path = normalizePath(currentUri == null ? null : currentUri.getPath());

        if (path.startsWith("/dashboard/")) {
            loadTrustedPath("/dashboard");
            return;
        }

        if (path.equals("/dashboard")) {
            moveTaskToBack(true);
            return;
        }

        if (path.startsWith("/portal/") && !path.equals("/portal/login")) {
            loadTrustedPath("/portal");
            return;
        }

        if (path.equals("/portal")) {
            moveTaskToBack(true);
            return;
        }

        if (path.equals("/login") || path.equals("/portal/login")) {
            loadTrustedPath("/");
            return;
        }

        if (path.equals("/login/mfa") || path.equals("/auth/callback")) {
            loadTrustedPath("/login");
            return;
        }

        if (webView.canGoBack()) {
            webView.goBack();
            return;
        }

        moveTaskToBack(true);
    }

    private void handleDeepLinkIntent(Intent intent) {
        if (intent == null || !Intent.ACTION_VIEW.equals(intent.getAction())) {
            return;
        }

        Uri trustedUri = normalizeDeepLink(intent.getData());
        if (trustedUri == null) {
            return;
        }

        Bridge battleBridge = getBridge();
        WebView webView = battleBridge == null ? null : battleBridge.getWebView();
        if (webView == null) {
            return;
        }

        String target = trustedUri.toString();
        webView.post(() -> webView.loadUrl(target));
    }

    private void loadTrustedPath(String path) {
        Bridge battleBridge = getBridge();
        WebView webView = battleBridge == null ? null : battleBridge.getWebView();
        if (webView == null) {
            return;
        }

        Uri target = new Uri.Builder()
            .scheme(TRUSTED_SCHEME)
            .authority(TRUSTED_HOST)
            .path(normalizePath(path))
            .build();
        webView.loadUrl(target.toString());
    }

    private static Uri normalizeDeepLink(Uri incoming) {
        if (incoming == null) {
            return null;
        }

        String scheme = lower(incoming.getScheme());
        String host = lower(incoming.getHost());

        if (TRUSTED_SCHEME.equals(scheme) && TRUSTED_HOST.equals(host)) {
            return stripFragment(incoming);
        }

        if (CUSTOM_SCHEME.equals(scheme) && CUSTOM_HOST.equals(host)) {
            String path = normalizePath(incoming.getPath());
            if (!isSafePath(path)) {
                return null;
            }

            return new Uri.Builder()
                .scheme(TRUSTED_SCHEME)
                .authority(TRUSTED_HOST)
                .path(path)
                .encodedQuery(incoming.getEncodedQuery())
                .build();
        }

        return null;
    }

    private static Uri stripFragment(Uri incoming) {
        String path = normalizePath(incoming.getPath());
        if (!isSafePath(path)) {
            return null;
        }

        return new Uri.Builder()
            .scheme(TRUSTED_SCHEME)
            .authority(TRUSTED_HOST)
            .path(path)
            .encodedQuery(incoming.getEncodedQuery())
            .build();
    }

    private static boolean isSafePath(String path) {
        return path.startsWith("/") && !path.startsWith("//") && !path.contains("\\");
    }

    private static String normalizePath(String path) {
        if (path == null || path.isBlank()) {
            return "/";
        }

        return path.startsWith("/") ? path : "/" + path;
    }

    private static Uri parseUri(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }

        try {
            return Uri.parse(value);
        } catch (RuntimeException ignored) {
            return null;
        }
    }

    private static String lower(String value) {
        return value == null ? "" : value.toLowerCase(Locale.ROOT);
    }

    private static final class TrustedNavigationClient extends BridgeWebViewClient {
        private final Context context;

        TrustedNavigationClient(Bridge bridge, Context context) {
            super(bridge);
            this.context = context;
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return handleNavigation(view, request == null ? null : request.getUrl());
        }

        @Override
        @SuppressWarnings("deprecation")
        public boolean shouldOverrideUrlLoading(WebView view, String url) {
            return handleNavigation(view, parseUri(url));
        }

        private boolean handleNavigation(WebView view, Uri uri) {
            if (uri == null) {
                return true;
            }

            String scheme = lower(uri.getScheme());
            String host = lower(uri.getHost());

            if (TRUSTED_SCHEME.equals(scheme) && TRUSTED_HOST.equals(host)) {
                return super.shouldOverrideUrlLoading(view, uri.toString());
            }

            if (
                scheme.equals("https") ||
                scheme.equals("http") ||
                scheme.equals("mailto") ||
                scheme.equals("tel") ||
                scheme.equals("geo")
            ) {
                openExternal(uri);
            }

            return true;
        }

        private void openExternal(Uri uri) {
            try {
                Intent externalIntent = new Intent(Intent.ACTION_VIEW, uri);
                externalIntent.addCategory(Intent.CATEGORY_BROWSABLE);
                context.startActivity(externalIntent);
            } catch (RuntimeException ignored) {
                // Fail closed: unsupported or unsafe links remain outside the legal workspace.
            }
        }
    }
}

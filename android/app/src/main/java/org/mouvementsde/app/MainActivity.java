package org.mouvementsde.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.ClipDrawable;
import android.graphics.drawable.ColorDrawable;
import android.graphics.drawable.LayerDrawable;
import android.net.ConnectivityManager;
import android.net.NetworkInfo;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.DownloadListener;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;

/**
 * Application officielle du Mouvement Prophético-Apostolique Soldats de l'Éternel (SDE).
 * Accueil hors ligne embarqué + navigation intégrée du site mouvement-sde.org.
 */
public class MainActivity extends Activity {

    private static final String HOME = "file:///android_asset/www/index.html";
    private static final String OFFLINE = "file:///android_asset/www/offline.html";
    private static final String SITE_HOST = "mouvement-sde.org";
    private static final int FILE_REQ = 4242;

    private static final int NUIT = Color.parseColor("#14112B");
    private static final int OR = Color.parseColor("#D4AF37");
    private static final int IVOIRE = Color.parseColor("#FBF8F1");

    private WebView web;
    private LinearLayout siteBar;
    private TextView siteTitle;
    private ProgressBar progress;
    private ValueCallback<Uri[]> fileCallback;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(NUIT);
        getWindow().setNavigationBarColor(NUIT);

        float d = getResources().getDisplayMetrics().density;

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(NUIT);
        // Android 15+ : affichage bord à bord imposé -> le contenu évite les barres système
        root.setFitsSystemWindows(true);

        // Barre native affichée quand on navigue sur le site
        siteBar = new LinearLayout(this);
        siteBar.setOrientation(LinearLayout.HORIZONTAL);
        siteBar.setGravity(Gravity.CENTER_VERTICAL);
        siteBar.setBackgroundColor(NUIT);
        siteBar.setPadding((int) (4 * d), 0, (int) (4 * d), 0);
        siteBar.addView(barButton("←", d, new View.OnClickListener() {
            public void onClick(View v) { onBackPressed(); }
        }));
        siteTitle = new TextView(this);
        siteTitle.setTextColor(IVOIRE);
        siteTitle.setTextSize(15);
        siteTitle.setSingleLine(true);
        siteTitle.setTypeface(Typeface.SERIF, Typeface.BOLD);
        siteTitle.setText("mouvement-sde.org");
        siteBar.addView(siteTitle, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        siteBar.addView(barButton("↻", d, new View.OnClickListener() {
            public void onClick(View v) { web.reload(); }
        }));
        siteBar.addView(barButton("⌂", d, new View.OnClickListener() {
            public void onClick(View v) { goHome(); }
        }));
        siteBar.setVisibility(View.GONE);
        root.addView(siteBar, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, (int) (52 * d)));

        progress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progress.setMax(100);
        ClipDrawable clip = new ClipDrawable(new ColorDrawable(OR), Gravity.START, ClipDrawable.HORIZONTAL);
        LayerDrawable layers = new LayerDrawable(new android.graphics.drawable.Drawable[]{new ColorDrawable(NUIT), clip});
        layers.setId(0, android.R.id.background);
        layers.setId(1, android.R.id.progress);
        progress.setProgressDrawable(layers);
        progress.setVisibility(View.GONE);
        root.addView(progress, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, (int) (3 * d)));

        FrameLayout frame = new FrameLayout(this);
        web = new WebView(this);
        web.setBackgroundColor(NUIT);
        frame.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        root.addView(frame, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));

        setContentView(root);
        getWindow().setBackgroundDrawable(new ColorDrawable(NUIT));

        configureWebView();
        registerPredictiveBack();

        if (state != null && web.restoreState(state) != null) {
            return;
        }
        Uri data = getIntent() != null ? getIntent().getData() : null;
        if (data != null && isSite(data)) {
            web.loadUrl(data.toString());
        } else {
            web.loadUrl(HOME);
        }
    }

    private TextView barButton(String label, float d, View.OnClickListener l) {
        TextView b = new TextView(this);
        b.setText(label);
        b.setTextColor(OR);
        b.setTextSize(22);
        b.setGravity(Gravity.CENTER);
        b.setOnClickListener(l);
        b.setLayoutParams(new LinearLayout.LayoutParams((int) (48 * d), (int) (48 * d)));
        return b;
    }

    private void configureWebView() {
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(true);
        s.setSupportZoom(false);
        s.setCacheMode(isOnline() ? WebSettings.LOAD_DEFAULT : WebSettings.LOAD_CACHE_ELSE_NETWORK);
        s.setUserAgentString(s.getUserAgentString() + " SDEApp/1.1");

        CookieManager cm = CookieManager.getInstance();
        cm.setAcceptCookie(true);
        cm.setAcceptThirdPartyCookies(web, false);

        web.addJavascriptInterface(new Bridge(), "SDEApp");

        web.setWebViewClient(new WebViewClient() {
            // API 24+ (appelée à l'exécution sur les appareils récents)
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                return route(req.getUrl());
            }

            @SuppressWarnings("deprecation")
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return route(Uri.parse(url));
            }

            @Override
            public void onPageStarted(WebView view, String url, Bitmap favicon) {
                updateBar(url);
                progress.setVisibility(View.VISIBLE);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                progress.setVisibility(View.GONE);
                String t = view.getTitle();
                if (t != null && t.length() > 0 && !t.startsWith("http")) siteTitle.setText(t);
                CookieManager.getInstance().flush();
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError err) {
                if (req.isForMainFrame()) {
                    String failed = req.getUrl().toString();
                    view.loadUrl(OFFLINE + "?u=" + Uri.encode(failed));
                }
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int p) {
                progress.setProgress(p);
            }

            @Override
            public void onReceivedTitle(WebView view, String title) {
                if (title != null && !title.startsWith("http") && !title.startsWith("file")) siteTitle.setText(title);
            }

            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = cb;
                try {
                    startActivityForResult(params.createIntent(), FILE_REQ);
                } catch (ActivityNotFoundException e) {
                    fileCallback = null;
                    return false;
                }
                return true;
            }
        });

        web.setDownloadListener(new DownloadListener() {
            public void onDownloadStart(String url, String ua, String cd, String mime, long len) {
                openExternal(Uri.parse(url));
            }
        });
    }

    /** true = l'URL est gérée hors du WebView. */
    private boolean route(Uri uri) {
        String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase();
        if (scheme.equals("file") || scheme.equals("about") || scheme.equals("data")) return false;
        if ((scheme.equals("https") || scheme.equals("http")) && isSite(uri)) return false;
        if (scheme.equals("intent")) {
            try {
                Intent i = Intent.parseUri(uri.toString(), Intent.URI_INTENT_SCHEME);
                // Une page web ne doit jamais viser un composant précis de l'appareil
                i.addCategory(Intent.CATEGORY_BROWSABLE);
                i.setComponent(null);
                i.setSelector(null);
                i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(i);
            } catch (Exception e) {
                String fb = uri.toString().replaceAll(".*S\\.browser_fallback_url=([^;]+);.*", "$1");
                if (fb.startsWith("http")) openExternal(Uri.parse(Uri.decode(fb)));
            }
            return true;
        }
        openExternal(uri);
        return true;
    }

    private boolean isSite(Uri uri) {
        String h = uri.getHost();
        return h != null && (h.equals(SITE_HOST) || h.endsWith("." + SITE_HOST));
    }

    /** Seuls les liens ordinaires sortent de l'application. */
    private boolean schemeAutorise(Uri uri) {
        String s = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase();
        return s.equals("https") || s.equals("http") || s.equals("mailto") || s.equals("tel")
            || s.equals("sms") || s.equals("whatsapp") || s.equals("geo") || s.equals("market");
    }

    private void openExternal(Uri uri) {
        if (!schemeAutorise(uri)) return;
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, uri);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
        } catch (ActivityNotFoundException e) {
            android.widget.Toast.makeText(this, "Aucune application pour ouvrir ce lien.", android.widget.Toast.LENGTH_SHORT).show();
        }
    }

    private void updateBar(String url) {
        boolean local = url != null && url.startsWith("file:");
        siteBar.setVisibility(local ? View.GONE : View.VISIBLE);
        if (!local) siteTitle.setText("mouvement-sde.org");
    }

    private void goHome() {
        web.loadUrl(HOME);
        web.postDelayed(new Runnable() {
            public void run() { web.clearHistory(); }
        }, 600);
    }

    private boolean isOnline() {
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
            NetworkInfo ni = cm.getActiveNetworkInfo();
            return ni != null && ni.isConnected();
        } catch (Exception e) {
            return true;
        }
    }

    /**
     * Android 13+ : geste « retour » prédictif. Sur Android 16 (cible API 36),
     * onBackPressed() n'est plus appelé ; on enregistre un OnBackInvokedCallback
     * par réflexion (l'API n'existe pas dans le SDK de compilation minimal).
     */
    private void registerPredictiveBack() {
        if (android.os.Build.VERSION.SDK_INT < 33) return;
        try {
            final Class<?> cbClass = Class.forName("android.window.OnBackInvokedCallback");
            Object callback = java.lang.reflect.Proxy.newProxyInstance(
                cbClass.getClassLoader(), new Class<?>[]{cbClass},
                new java.lang.reflect.InvocationHandler() {
                    public Object invoke(Object proxy, java.lang.reflect.Method m, Object[] args) {
                        String n = m.getName();
                        if (n.equals("onBackInvoked")) { handleBack(); return null; }
                        if (n.equals("hashCode")) return System.identityHashCode(proxy);
                        if (n.equals("equals")) return proxy == args[0];
                        if (n.equals("toString")) return "SDEBackCallback";
                        return null;
                    }
                });
            Object dispatcher = getClass().getMethod("getOnBackInvokedDispatcher").invoke(this);
            Class<?> dClass = Class.forName("android.window.OnBackInvokedDispatcher");
            dClass.getMethod("registerOnBackInvokedCallback", int.class, cbClass).invoke(dispatcher, 0, callback);
        } catch (Throwable t) {
            // repli : onBackPressed() reste actif
        }
    }

    @Override
    public void onBackPressed() {
        handleBack();
    }

    private void handleBack() {
        String url = web.getUrl();
        if (url != null && url.startsWith(HOME)) {
            // Laisser la page d'accueil gérer ses onglets
            web.evaluateJavascript("window.sdeBack ? sdeBack() : 'exit'", new ValueCallback<String>() {
                public void onReceiveValue(String v) {
                    if (v == null || v.contains("exit")) finish();
                }
            });
            return;
        }
        if (web.canGoBack()) web.goBack();
        else goHome();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        Uri data = intent.getData();
        if (data != null && isSite(data)) web.loadUrl(data.toString());
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == FILE_REQ && fileCallback != null) {
            fileCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data));
            fileCallback = null;
            return;
        }
        super.onActivityResult(req, res, data);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onPause() {
        super.onPause();
        web.onPause();
        CookieManager.getInstance().flush();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    /** Pont JavaScript utilisé par l'accueil embarqué. */
    private class Bridge {
        @JavascriptInterface
        public void open(String url) {
            final Uri u = Uri.parse(url);
            runOnUiThread(new Runnable() {
                public void run() {
                    // Le pont est visible des pages web : aucun fichier local ne passe par ici
                    if (!schemeAutorise(u)) return;
                    if (!route(u)) web.loadUrl(u.toString());
                }
            });
        }

        @JavascriptInterface
        public void share(String text) {
            Intent i = new Intent(Intent.ACTION_SEND);
            i.setType("text/plain");
            i.putExtra(Intent.EXTRA_TEXT, text);
            startActivity(Intent.createChooser(i, "Partager"));
        }

        @JavascriptInterface
        public boolean online() {
            return isOnline();
        }

        @JavascriptInterface
        public String version() {
            return "1.1.1";
        }
    }
}

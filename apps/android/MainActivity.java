package io.ondza.player;

import android.app.*;
import android.content.*;
import android.net.Uri;
import android.os.Bundle;
import android.text.InputType;
import android.webkit.*;
import android.widget.EditText;
import java.net.URI;

public class MainActivity extends Activity {
    private WebView web;
    private ValueCallback<Uri[]> pending;
    private AlertDialog dialog;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        setContentView(web);
        web.setBackgroundColor(0xff100e15);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) {
                return !"https".equals(r.getUrl().getScheme());
            }
            @Override public void onReceivedError(WebView w, WebResourceRequest r, WebResourceError error) {
                if (r.isForMainFrame()) connect("Serveur inaccessible. Vérifiez l’adresse et la connexion.");
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView w, ValueCallback<Uri[]> result, FileChooserParams params) {
                if (pending != null) pending.onReceiveValue(null);
                pending = result;
                Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE);
                pick.setType("*/*");
                String[] types = params.getAcceptTypes();
                if (types.length > 0 && !types[0].isEmpty()) pick.putExtra(Intent.EXTRA_MIME_TYPES, types);
                try { startActivityForResult(pick, 7); }
                catch (ActivityNotFoundException ex) { pending = null; return false; }
                return true;
            }
        });
        connect("Entrez l’adresse HTTPS de votre serveur.");
    }

    private void connect(String message) {
        if (isFinishing() || (dialog != null && dialog.isShowing())) return;
        SharedPreferences prefs = getPreferences(MODE_PRIVATE);
        EditText url = new EditText(this);
        url.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        url.setHint("https://musique.exemple.fr");
        url.setText(prefs.getString("server", ""));
        dialog = new AlertDialog.Builder(this).setIcon(R.drawable.icon).setTitle("Ondza")
            .setMessage(message).setView(url).setPositiveButton("Ouvrir", null)
            .setNegativeButton("Quitter", (d, i) -> finish()).setCancelable(false).show();
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v -> {
            try {
                URI u = URI.create(url.getText().toString().trim());
                if (!"https".equalsIgnoreCase(u.getScheme()) || u.getHost() == null ||
                    u.getUserInfo() != null || u.getQuery() != null || u.getFragment() != null ||
                    !u.getPath().matches("/?")) throw new IllegalArgumentException();
                String address = "https://" + u.getRawAuthority();
                prefs.edit().putString("server", address).apply();
                dialog.dismiss();
                web.loadUrl(address + "/");
            } catch (IllegalArgumentException ex) { url.setError("Adresse HTTPS sans chemin requise"); }
        });
    }

    @Override protected void onActivityResult(int request, int code, Intent data) {
        super.onActivityResult(request, code, data);
        if (request == 7 && pending != null) {
            Uri file = code == RESULT_OK && data != null ? data.getData() : null;
            pending.onReceiveValue(file != null && "content".equals(file.getScheme()) ? new Uri[]{file} : null);
            pending = null;
        }
    }

    @Override public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else connect("Choisissez un serveur ou quittez Ondza.");
    }
}

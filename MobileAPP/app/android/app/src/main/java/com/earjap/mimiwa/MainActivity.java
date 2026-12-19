package com.earjap.mimiwa;

import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;

/**
 * 耳轮日语 · 离线壳。
 * 只做三件事：注册自研 Shell 插件；锁定 WebView 的媒体/存储/字号设置；
 * 把一个只认 https://localhost 的 WebViewClient 装上，外链一律拦掉（0 联网第二道保险）。
 */
public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // 自研插件：前台播放服务 + 锁屏控制 + 导出分享，必须在 super.onCreate 之前注册
        registerPlugin(ShellPlugin.class);
        super.onCreate(savedInstanceState);
        try {
            WebView wv = getBridge().getWebView();
            WebSettings s = wv.getSettings();
            s.setJavaScriptEnabled(true);
            s.setDomStorageEnabled(true);
            s.setDatabaseEnabled(true);
            s.setMediaPlaybackRequiresUserGesture(false);   // 10 分钟自动续播不能被手势策略拦
            s.setTextZoom(100);                              // 锁定字号，排版交给页面自己
            s.setAllowFileAccess(false);
            s.setAllowContentAccess(false);
            s.setAllowFileAccessFromFileURLs(false);
            s.setAllowUniversalAccessFromFileURLs(false);
            s.setGeolocationEnabled(false);
            s.setSupportMultipleWindows(false);
            s.setJavaScriptCanOpenWindowsAutomatically(false);
            s.setBuiltInZoomControls(false);
            s.setDisplayZoomControls(false);

            getBridge().setWebViewClient(new BridgeWebViewClient(getBridge()) {
                private boolean isLocal(Uri u) {
                    if (u == null) return false;
                    String sc = u.getScheme();
                    String h = u.getHost();
                    if (h == null || !"localhost".equals(h)) return false;
                    return "https".equals(sc) || "http".equals(sc) || "capacitor".equals(sc);
                }

                @Override
                public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                    return !isLocal(request.getUrl());
                }

                @Override
                @SuppressWarnings("deprecation")
                public boolean shouldOverrideUrlLoading(WebView view, String url) {
                    return !isLocal(Uri.parse(url));
                }
            });
        } catch (Throwable t) {
            // 兜底：个别 ROM 设置失败也不影响启动
        }
    }
}
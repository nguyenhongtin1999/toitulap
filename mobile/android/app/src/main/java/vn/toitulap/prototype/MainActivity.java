package vn.toitulap.prototype;

import android.os.Bundle;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Giao diện được thiết kế theo px như bản web: giữ cỡ chữ WebView 100% để cỡ chữ hệ thống
        // không phóng to chữ làm vỡ bố cục (bản web trên trình duyệt hiển thị như cũ).
        WebView webView = getBridge() != null ? getBridge().getWebView() : null;
        if (webView != null) webView.getSettings().setTextZoom(100);
    }
}

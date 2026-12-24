package toitulap.app;

import android.os.Bundle;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Giao diện được thiết kế theo px như bản web: giữ cỡ chữ WebView 100% để cỡ chữ hệ thống
        // không phóng to chữ làm vỡ bố cục (bản web trên trình duyệt hiển thị như cũ).
        WebView webView = getBridge() != null ? getBridge().getWebView() : null;
        if (webView != null) {
            webView.getSettings().setTextZoom(100);
            // Trang chưa tải xong thì nền vẫn là màu của màn hình khởi động, không chớp trắng. Tải xong thì về màu của app.
            webView.setBackgroundColor(getColor(R.color.launch_background));
            getBridge().addWebViewListener(new WebViewListener() {
                @Override
                public void onPageLoaded(WebView loaded) {
                    loaded.setBackgroundColor(getColor(R.color.app_background));
                }
            });
        }
    }
}

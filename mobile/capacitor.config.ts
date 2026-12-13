import type {CapacitorConfig} from '@capacitor/cli';
// Mã ứng dụng chính thức (không đổi được sau khi đăng lên cửa hàng).
// SocialLogin: chỉ bật Google; Apple bật khi làm bản iOS.
const config:CapacitorConfig={appId:'toitulap.app',appName:'Tôi Tự Lập',webDir:'dist',server:{androidScheme:'https',cleartext:false},android:{allowMixedContent:false,webContentsDebuggingEnabled:false},plugins:{CapacitorHttp:{enabled:false},SocialLogin:{providers:{google:true,apple:false,facebook:false,twitter:false}}}};
export default config;

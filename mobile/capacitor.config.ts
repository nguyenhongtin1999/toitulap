import type {CapacitorConfig} from '@capacitor/cli';
const config:CapacitorConfig={appId:'vn.toitulap.prototype',appName:'Tôi Tự Lập · Thử nghiệm',webDir:'dist',server:{androidScheme:'https',cleartext:false},android:{allowMixedContent:false,webContentsDebuggingEnabled:false},plugins:{CapacitorHttp:{enabled:false}}};
export default config;

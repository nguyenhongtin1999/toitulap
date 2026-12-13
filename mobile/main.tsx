/// <reference types="vite/client" />
import {createRoot} from 'react-dom/client';
import {Capacitor,registerPlugin} from '@capacitor/core';
import {App} from '@capacitor/app';
import {installNativeDownloads} from './native-downloads';
import {installLocalApi} from './local-api';
import {configureStoreEdition} from '../lib/store-edition-apply';
import {configureNativeApi,configureNativeGoogle} from '../lib/native-session';
import {installNativeMedia} from './native-media';
import {configureNativeEditorial} from '../lib/editorial-client';
import AppRoot from '../app/page';
import PrivacyPage from '../app/quyen-rieng-tu/page';
import DeletionPage from '../app/xoa-tai-khoan/page';
import {AppViewportGuard} from '../components/app-viewport-guard';
import './app-styles';
import './mobile.css';
// Bản Google Play (Android) rút gọn Sức khoẻ để đăng bằng tài khoản Cá nhân; iOS giữ bản đầy đủ.
configureStoreEdition(Capacitor.getPlatform()==='android'?'play':'full');
// Máy chủ tài khoản/cộng đồng (VITE_TTL_API_ORIGIN) và Web client ID cho đăng nhập Google (VITE_TTL_GOOGLE_WEB_CLIENT_ID)
// được truyền khi build trên máy của bạn; không lưu trong mã nguồn.
configureNativeApi(import.meta.env.VITE_TTL_API_ORIGIN);
configureNativeGoogle({registerPlugin,isPluginAvailable:name=>Capacitor.isPluginAvailable(name),webClientId:import.meta.env.VITE_TTL_GOOGLE_WEB_CLIENT_ID});
installLocalApi(configureNativeEditorial(import.meta.env.VITE_TTL_CONTENT_ORIGIN));
installNativeMedia();
installNativeDownloads();
try{document.documentElement.dataset.theme=localStorage.getItem('ttl-os-appearance')==='dark'?'dark':'light';}catch{}
if(Capacitor.isNativePlatform())void App.addListener('backButton',({canGoBack})=>{if(canGoBack)window.history.back();else void App.minimizeApp();});
// Nội dung biên tập tự đồng bộ khi mở lại app hoặc có mạng (lib/editorial-client). Sao lưu dữ liệu nằm ở
// Cài đặt › Dữ liệu của tôi; tệp tải xuống được chuyển sang bảng chia sẻ của hệ thống (native-downloads).
function NativeApp(){
 const path=window.location.pathname;
 return <><AppViewportGuard/>{path==='/quyen-rieng-tu'?<PrivacyPage/>:path==='/xoa-tai-khoan'?<DeletionPage/>:<AppRoot/>}</>;
}
createRoot(document.getElementById('root')!).render(<NativeApp/>);

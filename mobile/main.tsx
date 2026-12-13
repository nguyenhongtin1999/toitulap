/// <reference types="vite/client" />
import {createRoot} from 'react-dom/client';
import {useState,useSyncExternalStore} from 'react';
import {Capacitor,registerPlugin} from '@capacitor/core';
import {App} from '@capacitor/app';
import {Filesystem,Directory,Encoding} from '@capacitor/filesystem';
import {Share} from '@capacitor/share';
import {installLocalApi} from './local-api';
import {configureStoreEdition} from '../lib/store-edition-apply';
import {configureNativeApi,configureNativeGoogle,nativeApiOrigin} from '../lib/native-session';
import {installNativeMedia} from './native-media';
import {configureNativeEditorial,readEditorialSyncState,refreshEditorial,subscribeEditorialSyncState} from '../lib/editorial-client';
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
try{document.documentElement.dataset.theme=localStorage.getItem('ttl-os-appearance')==='dark'?'dark':'light';}catch{}
if(Capacitor.isNativePlatform())void App.addListener('backButton',({canGoBack})=>{if(canGoBack)window.history.back();else void App.minimizeApp();});
function Prototype(){const [message,setMessage]=useState(nativeApiOrigin()?'Bản thử Android':'Bản thử Android · Chế độ khách'),[busy,setBusy]=useState(false);
 const sync=useSyncExternalStore(subscribeEditorialSyncState,readEditorialSyncState);
 const localCopy=sync.revision?('bản đã lưu '+sync.revision):'bản có sẵn';
 const syncText=sync.phase==='checking'?'Đang kiểm tra nội dung…':sync.phase==='connected'?(sync.revision?'Nội dung đã đồng bộ · Bản '+sync.revision:'Chưa có nội dung mới'):sync.phase==='offline'?'Mất mạng · Dùng '+localCopy:sync.phase==='unavailable'?'Chưa kết nối được · Dùng '+localCopy:'Nội dung có sẵn';
 const backup=async()=>{setBusy(true);try{if(!Capacitor.isNativePlatform())throw new Error('Lưu tệp hệ thống cần chạy trong bản Android.');const data:Record<string,string>={};for(const name of ['ttl-guest-data-v1','ttl-life-device-v1:guest']){const value=localStorage.getItem(name);if(value!==null)data[name]=value;}const path='exports/toi-tu-lap-prototype-'+Date.now()+'.json';await Filesystem.writeFile({path,directory:Directory.Data,data:JSON.stringify({app:'Tôi Tự Lập',prototype:true,at:new Date().toISOString(),data},null,2),encoding:Encoding.UTF8,recursive:true});const {uri}=await Filesystem.getUri({path,directory:Directory.Data});setMessage('Đã tạo bản sao nội bộ. Bạn chọn nơi giữ trong bảng chia sẻ.');await Share.share({title:'Bản sao Tôi Tự Lập thử nghiệm',files:[uri]});}catch(error){setMessage(error instanceof Error?error.message:'Chưa lưu được tệp.');}finally{setBusy(false);}};
 return <><AppViewportGuard/>{window.location.pathname==='/quyen-rieng-tu'?<PrivacyPage/>:window.location.pathname==='/xoa-tai-khoan'?<DeletionPage/>:<AppRoot/>}<aside className="prototype-toolbar"><div className="prototype-status" role="status"><span>{message}</span><strong>{syncText}</strong></div><button type="button" className="prototype-sync" disabled={sync.phase==='checking'||sync.phase==='not-configured'} onClick={()=>refreshEditorial(true)}>Đồng bộ</button><button type="button" disabled={busy} onClick={()=>void backup()}>{busy?'Đang lưu…':'Giữ bản sao'}</button></aside></>;}
createRoot(document.getElementById('root')!).render(<Prototype/>);

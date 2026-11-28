import type {Metadata} from 'next';
import {PrivacyInformation} from '../../components/privacy-information';
export const metadata:Metadata={title:'Quyền riêng tư | Tôi Tự Lập',robots:{index:false,follow:false}};
export default function PrivacyPage(){return <main className="legal-document"><a className="legal-brand" href="/">← Tôi Tự Lập</a><PrivacyInformation standalone/></main>;}

import type {Metadata} from 'next';
import {TermsInformation} from '../../components/community-safety-ui';
export const metadata:Metadata={title:'Điều khoản sử dụng & Quy tắc cộng đồng | Tôi Tự Lập',robots:{index:false,follow:false}};
export default function TermsPage(){return <main className="legal-document"><a className="legal-brand" href="/">← Tôi Tự Lập</a><TermsInformation/></main>;}

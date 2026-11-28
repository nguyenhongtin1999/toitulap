import {PublicProfile} from '../../../components/public-profile';
export const metadata={title:'Trang cá nhân · Tôi Tự Lập',robots:{index:false,follow:false}};
export default async function UserPage({params}:{params:Promise<{id:string}>}){const {id}=await params;return <PublicProfile accountId={id}/>;}

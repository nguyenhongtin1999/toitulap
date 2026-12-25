import {PublicProfile,PublicProfileSoon} from '../../../components/public-profile';
import {COMMUNITY_OPEN} from '../../../lib/launch-locks';
export const metadata={title:'Trang cá nhân · Tôi Tự Lập',robots:{index:false,follow:false}};
export default async function UserPage({params}:{params:Promise<{id:string}>}){const {id}=await params;return COMMUNITY_OPEN?<PublicProfile accountId={id}/>:<PublicProfileSoon/>;}

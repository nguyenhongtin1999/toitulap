// Chạy một lần lúc khởi động bản Android, trước khi vẽ giao diện: lọc ngay tại chỗ các danh mục dùng chung
// để mọi nơi đọc chúng (lưới công cụ, tìm kiếm, gợi ý, Mẹo nhanh, Thư viện) đều thấy cùng một bản rút gọn.
import { HEALTH_APPS, HEALTH_GUIDES } from '../content/health-catalog';
import { QUICK_FIXES } from '../content/quick-fixes';
import { LIBRARY } from '../content/library-articles';
import { GUIDES } from '../content/guides';
import { APP_QUICK_ACTIONS } from './app-quick-actions';
import { INCIDENT_SEARCH_TOOLS } from './incident-search';
import { AREAS } from './self-score';
import { PLAY_RECORDS_APP, isPlayEdition, playKeepsArticle, playKeepsExploreGuide, playKeepsFix, playKeepsGuide, playKeepsHealthTool, setStoreEdition, type StoreEdition } from './store-edition';

function keepOnly<T>(list: T[], keep: (item: T) => boolean) { const kept = list.filter(keep); list.splice(0, list.length, ...kept); }

export function configureStoreEdition(next: StoreEdition) {
  if (next !== 'play' || isPlayEdition()) return;
  setStoreEdition('play');
  keepOnly(HEALTH_APPS, app => playKeepsHealthTool(app.id));
  const records = HEALTH_APPS.find(app => app.id === 'records');
  if (records) Object.assign(records, PLAY_RECORDS_APP);
  keepOnly(HEALTH_GUIDES, guide => playKeepsGuide(guide.id));
  for (const guide of HEALTH_GUIDES) if (!playKeepsHealthTool(guide.tool)) guide.tool = 'daily';
  keepOnly(QUICK_FIXES, fix => playKeepsFix(fix.ref));
  keepOnly(LIBRARY, article => playKeepsArticle(article.id));
  keepOnly(GUIDES, guide => playKeepsExploreGuide(guide.id));
  keepOnly(APP_QUICK_ACTIONS.health, action => action.id === 'daily');
  const tool = INCIDENT_SEARCH_TOOLS.find(t => t.id === 'health') as { description: string; keywords: string[] } | undefined;
  if (tool) { tool.description = 'Nhịp sống, cân nặng và giấc ngủ.'; tool.keywords = tool.keywords.filter(k => !['triệu chứng', 'đi khám', 'bảo hiểm y tế'].includes(k)); }
  const area = AREAS.find(a => a.key === 'health');
  if (area) area.tip = 'Ghi giờ ngủ đêm qua, cộng nước uống hoặc ghi cân nặng.';
}

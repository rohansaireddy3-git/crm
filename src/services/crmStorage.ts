import { SEED_CRM_DATA } from '../data/seedData';
import { CrmDataset } from '../types/crm';

const STORAGE_KEY = 'estateflow_ai_crm_v2';

export interface CrmRepository {
  load(): CrmDataset;
  save(data: CrmDataset): void;
  reset(): CrmDataset;
}

class LocalStorageCrmRepository implements CrmRepository {
  load(): CrmDataset {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        this.save(SEED_CRM_DATA);
        return structuredClone(SEED_CRM_DATA);
      }
      const parsed = JSON.parse(raw) as Partial<CrmDataset>;
      return {
        leads: Array.isArray(parsed.leads) ? parsed.leads : SEED_CRM_DATA.leads,
        properties: Array.isArray(parsed.properties) ? parsed.properties : SEED_CRM_DATA.properties,
        siteVisits: Array.isArray(parsed.siteVisits) ? parsed.siteVisits : SEED_CRM_DATA.siteVisits,
        bookings: Array.isArray(parsed.bookings) ? parsed.bookings : SEED_CRM_DATA.bookings,
        payments: Array.isArray(parsed.payments) ? parsed.payments : SEED_CRM_DATA.payments,
        team: Array.isArray(parsed.team) ? parsed.team : SEED_CRM_DATA.team,
        activities: Array.isArray(parsed.activities) ? parsed.activities : SEED_CRM_DATA.activities,
        dataQualityRules: Array.isArray(parsed.dataQualityRules)
          ? parsed.dataQualityRules
          : SEED_CRM_DATA.dataQualityRules,
        securityEvents: Array.isArray(parsed.securityEvents)
          ? parsed.securityEvents
          : SEED_CRM_DATA.securityEvents,
        accessControl: parsed.accessControl ?? SEED_CRM_DATA.accessControl,
        settings: parsed.settings ?? SEED_CRM_DATA.settings,
      };
    } catch {
      return structuredClone(SEED_CRM_DATA);
    }
  }

  save(data: CrmDataset): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore quota errors in restricted sandboxes
    }
  }

  reset(): CrmDataset {
    const fresh = structuredClone(SEED_CRM_DATA);
    this.save(fresh);
    return fresh;
  }
}

export const crmRepository: CrmRepository = new LocalStorageCrmRepository();

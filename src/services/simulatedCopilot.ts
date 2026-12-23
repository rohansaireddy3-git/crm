import { CrmDataset } from '../types/crm';
import { formatDateIN, formatINR, formatINRCompact, getTodayISO } from '../utils/formatters';

export interface CopilotResponse {
  answer: string;
  highlights: string[];
  actionLeadIds?: string[];
}

/**
 * SIMULATED AI COPILOT ENGINE (Prototype Mode)
 * -----------------------------------------------------------------------------
 * Intentionally separated from live LLM / Gemini Interactions API integration.
 * Evaluates natural-language sales queries deterministically against live
 * localStorage CRM data so prototype responses always reflect user edits.
 */
export function generateSimulatedCopilotResponse(
  query: string,
  data: CrmDataset
): CopilotResponse {
  const q = query.toLowerCase();
  const today = getTodayISO();

  // 1. Follow-up today / urgent follow-ups
  if (q.includes('follow up') || q.includes('follow-up') || q.includes('today')) {
    const dueLeads = data.leads.filter(
      (l) => l.nextFollowUp <= today && l.status !== 'BOOKED' && l.status !== 'LOST'
    );
    if (dueLeads.length === 0) {
      return {
        answer: 'All scheduled follow-ups through today are clear. Consider reviewing prospects in NEGOTIATION or SITE_VISIT stages to accelerate closures.',
        highlights: ['0 overdue follow-ups as of ' + formatDateIN(today)],
      };
    }
    return {
      answer: `You have ${dueLeads.length} priority leads due for follow-up today (${formatDateIN(today)}). Focus first on leads in NEGOTIATION and SITE_VISIT stages with higher ticket sizes.`,
      highlights: dueLeads
        .sort((a, b) => b.budget - a.budget)
        .slice(0, 6)
        .map(
          (l) =>
            `${l.customerName} (${l.status.replace('_', ' ')}) · ${l.interestedPropertyName} · ${formatINRCompact(l.budget)} · Rep: ${l.assignedRepName}`
        ),
      actionLeadIds: dueLeads.slice(0, 4).map((l) => l.id),
    };
  }

  // 2. Highest conversion rate representative
  if (q.includes('conversion') || q.includes('representative') || q.includes('top rep') || q.includes('best')) {
    const rankings = data.team
      .map((rep) => {
        const leads = data.leads.filter((l) => l.assignedRepId === rep.id);
        const bookings = data.bookings.filter(
          (b) => b.assignedRepId === rep.id && b.status !== 'Cancelled'
        );
        const revenue = bookings.reduce((s, b) => s + b.totalValue, 0);
        const rate = leads.length > 0 ? (bookings.length / leads.length) * 100 : 0;
        return { rep, leadsCount: leads.length, bookingsCount: bookings.length, revenue, rate };
      })
      .sort((a, b) => b.rate - a.rate || b.revenue - a.revenue);

    const top = rankings[0];
    return {
      answer: `${top.rep.name} (${top.rep.region}) leads the team with a ${top.rate.toFixed(1)}% lead-to-booking conversion rate (${top.bookingsCount} bookings out of ${top.leadsCount} assigned leads), generating ${formatINRCompact(top.revenue)} in closed deal value.`,
      highlights: rankings.map(
        (r, i) =>
          `#${i + 1} ${r.rep.name}: ${r.rate.toFixed(1)}% conv · ${r.bookingsCount} deals · ${formatINRCompact(r.revenue)}`
      ),
    };
  }

  // 3. Budget matching (detect lakh / crore / number, default 80 lakh)
  if (q.includes('budget') || q.includes('lakh') || q.includes('crore') || q.includes('matching') || q.includes('properties')) {
    let targetBudget = 8000000;
    const lakhMatch = q.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lakhs|l\b)/i);
    const crMatch = q.match(/(\d+(?:\.\d+)?)\s*(?:cr|crore|crores)/i);
    if (lakhMatch) targetBudget = parseFloat(lakhMatch[1]) * 100000;
    else if (crMatch) targetBudget = parseFloat(crMatch[1]) * 10000000;

    const matching = data.properties.filter(
      (p) => p.availableUnits > 0 && p.minPrice <= targetBudget * 1.1 && p.maxPrice >= targetBudget * 0.7
    );

    if (matching.length === 0) {
      return {
        answer: `No available projects currently fall near ${formatINRCompact(targetBudget)}. Consider expanding the budget window by 15% or checking upcoming launches.`,
        highlights: data.properties.map(
          (p) => `${p.projectName} (${p.city}): ${p.priceRangeLabel} · ${p.availableUnits} units left`
        ),
      };
    }

    return {
      answer: `Found ${matching.length} active projects with available inventory matching a ${formatINRCompact(targetBudget)} buyer budget:`,
      highlights: matching.map(
        (p) =>
          `${p.projectName} (${p.type}, ${p.city}) · ${p.priceRangeLabel} · ${p.availableUnits} units available (${p.configurations})`
      ),
    };
  }

  // 4. Lead sources generating most bookings
  if (q.includes('source') || q.includes('channel') || q.includes('marketing') || q.includes('roi')) {
    const sources = Array.from(new Set(data.leads.map((l) => l.source)));
    const stats = sources
      .map((src) => {
        const total = data.leads.filter((l) => l.source === src);
        const booked = total.filter((l) => l.status === 'BOOKED');
        const rate = total.length > 0 ? (booked.length / total.length) * 100 : 0;
        return { src, total: total.length, booked: booked.length, rate };
      })
      .sort((a, b) => b.booked - a.booked || b.rate - a.rate);

    const best = stats[0];
    return {
      answer: `${best.src} currently drives the highest booking volume (${best.booked} confirmed bookings from ${best.total} leads, ${best.rate.toFixed(1)}% conversion). Referral and Channel Partner inquiries also show strong closing efficiency.`,
      highlights: stats.map(
        (s) => `${s.src}: ${s.booked} bookings / ${s.total} leads (${s.rate.toFixed(1)}% conversion)`
      ),
    };
  }

  // 5. Stale / not contacted recently
  if (q.includes('not been contacted') || q.includes('stale') || q.includes('inactive') || q.includes('overdue')) {
    const refDate = new Date(today);
    const stale = data.leads
      .filter((l) => l.status !== 'BOOKED' && l.status !== 'LOST')
      .map((l) => {
        const diffDays = Math.round(
          (refDate.getTime() - new Date(l.lastContacted).getTime()) / (1000 * 60 * 60 * 24)
        );
        return { lead: l, diffDays };
      })
      .filter((item) => item.diffDays >= 7)
      .sort((a, b) => b.diffDays - a.diffDays);

    if (stale.length === 0) {
      return {
        answer: 'All active prospects have been contacted within the last 7 days.',
        highlights: ['Healthy engagement cadence across the active pipeline.'],
      };
    }

    return {
      answer: `Identified ${stale.length} active prospects with no recorded contact in the last 7+ days. Re-engaging them promptly prevents pipeline leakage:`,
      highlights: stale.map(
        ({ lead, diffDays }) =>
          `${lead.customerName}: ${diffDays} days since contact (Last: ${formatDateIN(lead.lastContacted)}) · ${lead.interestedPropertyName} · Rep: ${lead.assignedRepName}`
      ),
      actionLeadIds: stale.slice(0, 4).map((s) => s.lead.id),
    };
  }

  // 6. Payment / overdue collections query
  if (q.includes('payment') || q.includes('collection') || q.includes('revenue')) {
    const collected = data.payments.reduce((s, p) => s + p.paidAmount, 0);
    const overdue = data.payments.filter((p) => p.status === 'Overdue');
    const overdueSum = overdue.reduce((s, p) => s + p.outstandingAmount, 0);
    return {
      answer: `Total milestone collections stand at ${formatINR(collected)}. There are ${overdue.length} overdue accounts totaling ${formatINRCompact(overdueSum)}.`,
      highlights: overdue.map(
        (p) =>
          `${p.customerName} (${p.bookingId}): ${formatINRCompact(p.outstandingAmount)} overdue since ${formatDateIN(p.dueDate)} · ${p.milestone}`
      ),
    };
  }

  // Default holistic summary
  const activeDeals = data.leads.filter((l) =>
    ['SITE_VISIT', 'INTERESTED', 'NEGOTIATION'].includes(l.status)
  );
  const pipelineVal = activeDeals.reduce((s, l) => s + l.budget, 0);
  const totalRev = data.bookings
    .filter((b) => b.status !== 'Cancelled')
    .reduce((s, b) => s + b.totalValue, 0);

  return {
    answer: `Portfolio snapshot: You have ${data.leads.length} total leads, ${activeDeals.length} hot deals in Site Visit / Negotiation (${formatINRCompact(pipelineVal)} potential), and ${formatINRCompact(totalRev)} in closed bookings.`,
    highlights: [
      `Follow-ups due today: ${data.leads.filter((l) => l.nextFollowUp <= today && l.status !== 'BOOKED' && l.status !== 'LOST').length}`,
      `Upcoming scheduled site visits: ${data.siteVisits.filter((v) => v.status === 'Scheduled').length}`,
      `Overdue payment tranches: ${data.payments.filter((p) => p.status === 'Overdue').length}`,
    ],
    actionLeadIds: activeDeals.slice(0, 3).map((l) => l.id),
  };
}

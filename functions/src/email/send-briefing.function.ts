import { getFirestore } from 'firebase-admin/firestore';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as logger from 'firebase-functions/logger';
import { sendEmail } from '../shared/email';

interface IFounderRecommendation {
  resourceId: string;
  tier: 'most-relevant' | 'worth-knowing' | 'save-for-later';
  rationale: string;
}

interface ILocalResource {
  title: string;
  description: string;
  link?: string;
  email?: string;
  stage: string;
}

interface ILocalFounderProfile {
  stage: string;
  industries: string[];
  county: string;
  needs: string[];
}

interface IInvestorRecommendation {
  companyId: string;
  tier: 'most-aligned' | 'worth-watching' | 'adjacent';
  rationale: string;
}

interface ILocalCompany {
  name: string;
  description?: string;
  sector?: string;
  stage?: string;
  website?: string;
  isHiring?: boolean;
}

interface ILocalInvestorProfile {
  sectors: string[];
  stages: string[];
  geoCounties: string[];
  checkSize: string;
  lookingFor: string[];
}

function renderResourceTierSection(label: string, recs: Array<{ rec: IFounderRecommendation; resource: ILocalResource }>): string {
  if (recs.length === 0) {
    return '';
  }

  const cards = recs
    .map(({ rec, resource }) => {
      const actionLink = resource.link
        ? `<a href="${resource.link}" style="display:inline-block;margin-top:10px;padding:8px 16px;background:#111827;color:#fff;border-radius:6px;text-decoration:none;font-size:13px;font-weight:600;">Visit website →</a>`
        : resource.email
          ? `<a href="mailto:${resource.email}" style="display:inline-block;margin-top:10px;padding:8px 16px;border:1px solid #e5e7eb;color:#6b7280;border-radius:6px;text-decoration:none;font-size:13px;font-weight:600;">Get in touch</a>`
          : '';

      return `<div style="border:1px solid #e5e7eb;border-radius:12px;padding:20px 22px;margin-bottom:10px;background:#ffffff;">
  <div style="margin-bottom:10px;">
    <span style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#6b7280;background:#f3f4f6;padding:3px 8px;border-radius:5px;">${resource.stage}</span>
  </div>
  <h3 style="margin:0 0 8px;font-size:17px;font-weight:600;color:#111827;font-family:'Georgia',serif;">${resource.title}</h3>
  <p style="margin:0 0 12px;font-size:14px;color:#4b5563;line-height:1.6;">${resource.description}</p>
  <div style="padding:10px 12px;background:#f8fafc;border-left:3px solid #bae6fd;border-radius:0 6px 6px 0;margin-bottom:4px;">
    <span style="display:block;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.1em;color:#9ca3af;margin-bottom:4px;">Why this fits you</span>
    <p style="margin:0;font-size:13px;color:#6b7280;font-style:italic;line-height:1.55;">${rec.rationale}</p>
  </div>
  ${actionLink}
</div>`;
    })
    .join('');

  return `<h2 style="font-family:'Georgia',serif;font-size:15px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#9ca3af;margin:32px 0 14px;">${label}</h2>${cards}`;
}

function renderCompanyTierSection(label: string, recs: Array<{ rec: IInvestorRecommendation; company: ILocalCompany }>): string {
  if (recs.length === 0) {
    return '';
  }

  const cards = recs
    .map(({ rec, company }) => {
      const chips = [company.sector, company.stage, company.isHiring ? 'Hiring' : null]
        .filter(Boolean)
        .map((chip) => `<span style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#6b7280;background:#f3f4f6;padding:3px 8px;border-radius:5px;margin-right:4px;">${chip}</span>`)
        .join('');

      const actionLink = company.website
        ? `<a href="${company.website}" style="display:inline-block;margin-top:10px;padding:8px 16px;background:#111827;color:#fff;border-radius:6px;text-decoration:none;font-size:13px;font-weight:600;">Visit website →</a>`
        : '';

      return `<div style="border:1px solid #e5e7eb;border-radius:12px;padding:20px 22px;margin-bottom:10px;background:#ffffff;">
  <div style="margin-bottom:10px;">${chips}</div>
  <h3 style="margin:0 0 8px;font-size:17px;font-weight:600;color:#111827;font-family:'Georgia',serif;">${company.name}</h3>
  ${company.description ? `<p style="margin:0 0 12px;font-size:14px;color:#4b5563;line-height:1.6;">${company.description}</p>` : ''}
  <div style="padding:10px 12px;background:#f8fafc;border-left:3px solid #bae6fd;border-radius:0 6px 6px 0;margin-bottom:4px;">
    <span style="display:block;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.1em;color:#9ca3af;margin-bottom:4px;">Why this fits your thesis</span>
    <p style="margin:0;font-size:13px;color:#6b7280;font-style:italic;line-height:1.55;">${rec.rationale}</p>
  </div>
  ${actionLink}
</div>`;
    })
    .join('');

  return `<h2 style="font-family:'Georgia',serif;font-size:15px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#9ca3af;margin:32px 0 14px;">${label}</h2>${cards}`;
}

function checkSizeLabel(checkSize: string): string {
  const labels: Record<string, string> = {
    'lt50k': '< $50k',
    '50k-250k': '$50k – $250k',
    '250k-1m': '$250k – $1M',
    '1m-plus': '$1M+'
  };

  return labels[checkSize] ?? checkSize;
}

export const sendBriefingEmail = onCall<
  StartupState.API.SendBriefingEmail.IRequest,
  Promise<StartupState.API.SendBriefingEmail.IResponse>
>({ secrets: ['RESEND_API_KEY'] }, async (request) => {
  if (!request.auth?.uid) {
    throw new HttpsError('unauthenticated', 'Sign in to email your briefing');
  }

  const { sessionId, toEmail } = request.data;

  if (!sessionId || !toEmail) {
    throw new HttpsError('invalid-argument', 'Missing sessionId or toEmail');
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailRegex.test(toEmail)) {
    throw new HttpsError('invalid-argument', 'Invalid email address');
  }

  const db = getFirestore();
  const sessionSnap = await db.collection('sessions').doc(sessionId).get();

  if (!sessionSnap.exists) {
    throw new HttpsError('not-found', 'Session not found');
  }

  const session = sessionSnap.data()!;

  if (session['uid'] !== request.auth.uid) {
    throw new HttpsError('permission-denied', 'Can only email your own briefing');
  }

  const sessionSummary = (session['summary'] as string) ?? '';
  const shortId = sessionId.substring(0, 6).toUpperCase();
  const isInvestorSession = session['kind'] === 'investor';

  let htmlBody: string;
  let subject: string;
  let textBody: string;

  if (isInvestorSession) {
    const investorProfile: ILocalInvestorProfile = {
      sectors: (session['profileSnapshot']?.sectors as string[]) ?? [],
      stages: (session['profileSnapshot']?.stages as string[]) ?? [],
      geoCounties: (session['profileSnapshot']?.geoCounties as string[]) ?? [],
      checkSize: (session['profileSnapshot']?.checkSize as string) ?? '',
      lookingFor: (session['profileSnapshot']?.lookingFor as string[]) ?? []
    };
    const recommendations = (session['recommendations'] as IInvestorRecommendation[]) ?? [];

    const companyIds = recommendations.map((r) => r.companyId).filter(Boolean);
    const companyMap = new Map<string, ILocalCompany>();

    await Promise.all(
      companyIds.map(async (companyId) => {
        const companySnap = await db.collection('companies').doc(companyId).get();

        if (companySnap.exists) {
          companyMap.set(companyId, companySnap.data() as ILocalCompany);
        }
      })
    );

    const mostAligned = recommendations
      .filter((r) => r.tier === 'most-aligned')
      .map((rec) => ({ rec, company: companyMap.get(rec.companyId)! }))
      .filter((r) => r.company);

    const worthWatching = recommendations
      .filter((r) => r.tier === 'worth-watching')
      .map((rec) => ({ rec, company: companyMap.get(rec.companyId)! }))
      .filter((r) => r.company);

    const adjacent = recommendations
      .filter((r) => r.tier === 'adjacent')
      .map((rec) => ({ rec, company: companyMap.get(rec.companyId)! }))
      .filter((r) => r.company);

    const stagesLabel = investorProfile.stages.join(' / ');
    const sectorsLabel = investorProfile.sectors.slice(0, 2).join(' & ');

    subject = `Your Startup State Investor View — N°${shortId}`;
    textBody = `Your Startup State Investor View N°${shortId}\n\nSectors: ${investorProfile.sectors.join(', ')} | Stage: ${investorProfile.stages.join(', ')}\n\nView your full investor view at: http://startup.juanlizarazo.com/b/${sessionId}`;

    htmlBody = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:'Inter Tight','Helvetica Neue',sans-serif;">
<div style="max-width:680px;margin:40px auto;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 1px 24px rgba(0,0,0,0.06);">
  <div style="padding:32px 40px 24px;border-bottom:1px solid #f3f4f6;">
    <div style="display:flex;align-items:center;gap:10px;margin-bottom:4px;">
      <span style="font-family:'Georgia',serif;font-size:15px;font-weight:700;color:#111827;">Startup State</span>
      <span style="color:#9ca3af;">|</span>
      <span style="font-size:12px;color:#9ca3af;text-transform:uppercase;letter-spacing:0.14em;font-weight:600;">Investor View</span>
    </div>
    <p style="margin:0;font-size:12px;color:#9ca3af;font-family:'Courier New',monospace;letter-spacing:0.08em;">VIEW N°${shortId}</p>
  </div>

  <div style="padding:40px 40px 32px;">
    <h1 style="font-family:'Georgia',serif;font-size:28px;font-weight:700;color:#0f172a;margin:0 0 20px;line-height:1.2;letter-spacing:-0.02em;">
      Utah companies matching your ${stagesLabel} focus in ${sectorsLabel}.
    </h1>

    ${sessionSummary ? `<p style="font-size:14px;color:#6b7280;line-height:1.75;margin:0 0 32px;padding:14px 16px;background:#f8fafc;border-radius:8px;">${sessionSummary}</p>` : ''}

    <div style="padding:16px 18px;background:#f8fafc;border-radius:8px;margin-bottom:32px;">
      <p style="margin:0 0 8px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.12em;color:#9ca3af;">Based on your focus</p>
      <p style="margin:0;font-size:14px;color:#374151;line-height:1.6;">
        <strong>Sectors:</strong> ${investorProfile.sectors.length ? investorProfile.sectors.join(', ') : '—'} &nbsp;·&nbsp;
        <strong>Stage:</strong> ${investorProfile.stages.length ? investorProfile.stages.join(', ') : '—'} &nbsp;·&nbsp;
        <strong>Check size:</strong> ${checkSizeLabel(investorProfile.checkSize) || '—'} &nbsp;·&nbsp;
        <strong>Geography:</strong> ${investorProfile.geoCounties.length ? investorProfile.geoCounties.join(', ') : '—'}
      </p>
    </div>

    <h2 style="font-family:'Georgia',serif;font-size:18px;font-weight:600;color:#111827;margin:0 0 20px;letter-spacing:-0.01em;">Your Company Shortlist</h2>

    ${renderCompanyTierSection('Most Aligned', mostAligned)}
    ${renderCompanyTierSection('Worth Watching', worthWatching)}
    ${renderCompanyTierSection('Adjacent', adjacent)}
  </div>

  <div style="padding:24px 40px;border-top:1px solid #f3f4f6;text-align:center;">
    <p style="margin:0;font-size:12px;color:#9ca3af;line-height:1.6;">
      Sent from <a href="http://startup.juanlizarazo.com" style="color:#6b7280;">startup.juanlizarazo.com</a> · Utah's investor deal-flow platform
    </p>
  </div>
</div>
</body>
</html>`;
  } else {
    const profile: ILocalFounderProfile = {
      stage: (session['profileSnapshot']?.stage as string) ?? '',
      industries: (session['profileSnapshot']?.industries as string[]) ?? [],
      county: (session['profileSnapshot']?.county as string) ?? '',
      needs: (session['profileSnapshot']?.needs as string[]) ?? []
    };
    const recommendations = (session['recommendations'] as IFounderRecommendation[]) ?? [];

    const resourceIds = recommendations.map((r) => r.resourceId).filter(Boolean);
    const resourceMap = new Map<string, ILocalResource>();

    await Promise.all(
      resourceIds.map(async (resourceId) => {
        const resourceSnap = await db.collection('resources').doc(resourceId).get();

        if (resourceSnap.exists) {
          resourceMap.set(resourceId, resourceSnap.data() as ILocalResource);
        }
      })
    );

    const mostRelevant = recommendations
      .filter((r) => r.tier === 'most-relevant')
      .map((rec) => ({ rec, resource: resourceMap.get(rec.resourceId)! }))
      .filter((r) => r.resource);

    const worthKnowing = recommendations
      .filter((r) => r.tier === 'worth-knowing')
      .map((rec) => ({ rec, resource: resourceMap.get(rec.resourceId)! }))
      .filter((r) => r.resource);

    const saveForLater = recommendations
      .filter((r) => r.tier === 'save-for-later')
      .map((rec) => ({ rec, resource: resourceMap.get(rec.resourceId)! }))
      .filter((r) => r.resource);

    subject = `Your Startup State Blueprint — N°${shortId}`;
    textBody = `Your Startup State Blueprint N°${shortId}\n\nStage: ${profile.stage} | County: ${profile.county}\n\nView your full blueprint at: http://startup.juanlizarazo.com/b/${sessionId}`;

    htmlBody = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:'Inter Tight','Helvetica Neue',sans-serif;">
<div style="max-width:680px;margin:40px auto;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 1px 24px rgba(0,0,0,0.06);">
  <div style="padding:32px 40px 24px;border-bottom:1px solid #f3f4f6;">
    <div style="display:flex;align-items:center;gap:10px;margin-bottom:4px;">
      <span style="font-family:'Georgia',serif;font-size:15px;font-weight:700;color:#111827;">Startup State</span>
      <span style="color:#9ca3af;">|</span>
      <span style="font-size:12px;color:#9ca3af;text-transform:uppercase;letter-spacing:0.14em;font-weight:600;">Founder Blueprint</span>
    </div>
    <p style="margin:0;font-size:12px;color:#9ca3af;font-family:'Courier New',monospace;letter-spacing:0.08em;">BLUEPRINT N°${shortId}</p>
  </div>

  <div style="padding:40px 40px 32px;">
    <h1 style="font-family:'Georgia',serif;font-size:28px;font-weight:700;color:#0f172a;margin:0 0 20px;line-height:1.2;letter-spacing:-0.02em;">
      Your blueprint for a ${profile.stage ? profile.stage.toLowerCase() : 'early-stage'} startup${profile.county ? ` in ${profile.county} County` : ''}.
    </h1>

    ${sessionSummary ? `<p style="font-size:14px;color:#6b7280;line-height:1.75;margin:0 0 32px;padding:14px 16px;background:#f8fafc;border-radius:8px;">${sessionSummary}</p>` : ''}

    <div style="padding:16px 18px;background:#f8fafc;border-radius:8px;margin-bottom:32px;">
      <p style="margin:0 0 8px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.12em;color:#9ca3af;">Based on what you told us</p>
      <p style="margin:0;font-size:14px;color:#374151;line-height:1.6;">
        <strong>Stage:</strong> ${profile.stage || '—'} &nbsp;·&nbsp;
        <strong>Sectors:</strong> ${profile.industries.length ? profile.industries.join(', ') : '—'} &nbsp;·&nbsp;
        <strong>County:</strong> ${profile.county || '—'} &nbsp;·&nbsp;
        <strong>Needs:</strong> ${profile.needs.length ? profile.needs.join(', ') : '—'}
      </p>
    </div>

    <h2 style="font-family:'Georgia',serif;font-size:18px;font-weight:600;color:#111827;margin:0 0 20px;letter-spacing:-0.01em;">Your Recommended Resources</h2>

    ${renderResourceTierSection('Most Relevant', mostRelevant)}
    ${renderResourceTierSection('Worth Knowing', worthKnowing)}
    ${renderResourceTierSection('Save for Later', saveForLater)}
  </div>

  <div style="padding:24px 40px;border-top:1px solid #f3f4f6;text-align:center;">
    <p style="margin:0;font-size:12px;color:#9ca3af;line-height:1.6;">
      Sent from <a href="http://startup.juanlizarazo.com" style="color:#6b7280;">startup.juanlizarazo.com</a> · Utah's founder briefing platform
    </p>
  </div>
</div>
</body>
</html>`;
  }

  await sendEmail({
    to: toEmail,
    subject,
    html: htmlBody,
    text: textBody
  });

  logger.info('Briefing email sent', { uid: request.auth.uid, sessionId, toEmail, kind: session['kind'] });

  return { success: true };
});

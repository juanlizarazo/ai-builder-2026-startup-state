import { Timestamp, FieldValue } from '@google-cloud/firestore';

declare namespace StartupState.Firestore {

  namespace Resource {
    export type ResourceStatus = 'draft' | 'published';
    export type ResourceStage = 'Pre-Revenue' | 'Early Stage Growth' | 'Late Stage Growth' | 'All Stages';
    export type ResourceNeed = 'capital' | 'mentorship' | 'customers' | 'hiring' | 'legal' | 'space' | 'technical' | 'marketing';

    export interface IResource {
      id?: string;
      title: string;
      description: string;
      link?: string;
      email?: string;
      industries: string[];
      locations: string[];
      communities: string[];
      topics: string[];
      stage: ResourceStage;
      needs: ResourceNeed[];
      status: ResourceStatus;
      embedding?: number[];
      createdAt: Timestamp | FieldValue;
      updatedAt: Timestamp | FieldValue;
    }
  }

  namespace Profile {
    export type FounderStage = 'Pre-Revenue' | 'Early Stage Growth' | 'Late Stage Growth';
    export type FounderUrgency = 'fast' | 'steady' | 'exploring';

    export interface IProfile {
      id?: string;
      uid: string;
      stage: FounderStage;
      industries: string[];
      county: string;
      needs: string[];
      urgency: FounderUrgency;
      updatedAt: Timestamp | FieldValue;
    }
  }

  namespace Session {
    export interface IRecommendedResource {
      resourceId: string;
      tier: 'most-relevant' | 'worth-knowing' | 'save-for-later';
      rationale: string;
    }

    export interface ISession {
      id?: string;
      uid: string;
      profileSnapshot: Profile.IProfile;
      recommendations: IRecommendedResource[];
      summary?: string;
      createdAt: Timestamp | FieldValue;
    }
  }

  namespace User {
    export interface IUserProfile {
      id?: string;
      uid: string;
      email?: string;
      displayName?: string;
      isAnonymous: boolean;
      claimedCompanyIds: string[];
      createdAt: Timestamp | FieldValue;
    }
  }

  namespace Company {
    export type CompanyStage = 'Pre-Seed' | 'Seed' | 'Series A' | 'Series B' | 'Series C' | 'Series D+' | 'Bootstrapped';

    export interface IJobPosting {
      title: string;
      link?: string;
    }

    export interface ICompany {
      id?: string;
      name: string;
      website?: string;
      linkedin?: string;
      description?: string;
      address?: string;
      city?: string;
      county?: string;
      state?: string;
      lat?: number;
      lng?: number;
      stage?: CompanyStage;
      sector?: string;
      employeeCount?: string;
      yearFounded?: number;
      isHiring: boolean;
      jobPostings: IJobPosting[];
      photoUrls: string[];
      claimedBy?: string;
      updatedAt: Timestamp | FieldValue;
      createdAt: Timestamp | FieldValue;
    }
  }

  namespace Claim {
    export type ClaimStatus = 'pending' | 'pending_review' | 'approved' | 'rejected';

    export interface IClaim {
      id?: string;
      uid: string;
      companyId: string;
      claimerName: string;
      claimerRole: string;
      claimerEmail: string;
      verificationToken: string;
      tokenExpiresAt: Timestamp | FieldValue;
      status: ClaimStatus;
      createdAt: Timestamp | FieldValue;
      reviewedAt?: Timestamp | FieldValue;
    }
  }

  namespace Metric {
    export interface IMetric {
      id?: string;
      briefingsCount: number;
      updatedAt: Timestamp | FieldValue;
    }
  }

  namespace Mail {
    export interface IMailMessage {
      to: string | string[];
      message: {
        subject: string;
        html: string;
        text?: string;
      };
    }

    export interface IMail {
      id?: string;
      to: string;
      message: IMailMessage['message'];
      createdAt: Timestamp | FieldValue;
    }
  }

}
